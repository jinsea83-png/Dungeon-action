#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""던전 블레이즈 v3.0.5 — 눈검수 UI 보정 3건 QA.

① 상단 중앙 스테이지 제목 2줄 줄바꿈 → 1줄 고정 + 좌우 HUD 겹침 0 (폰트 자동 축소)
② 보스 목표 문구 '을(를)' → 받침 판별 조사(을/를 · 이/가)
③ 하단 중앙 자원 표시(💎 300 등) 줄바꿈 방지(nowrap)

사용: python3 qa/_scripts/qa_v305_ui_fix.py
결과: qa/qa_results_v305_ui_fix.json · qa/screenshots/v305_fixed_*.png · downloads/db-v305-fixed-boss.png
"""
import functools
import http.server
import json
import os
import pathlib
import socketserver
import threading

os.environ['LD_LIBRARY_PATH'] = '/workspace/work/chromium_libs:/workspace/work/mock/libs/usr/lib/x86_64-linux-gnu'
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
QA = ROOT / 'qa'
SHOTS = QA / 'screenshots'
SHOTS.mkdir(parents=True, exist_ok=True)
RES = QA / 'qa_results_v305_ui_fix.json'
BOSS_PNG = pathlib.Path('/workspace/downloads/db-v305-fixed-boss.png')
ARGS = ['--no-sandbox', '--disable-gpu', '--disable-accelerated-2d-canvas', '--autoplay-policy=no-user-gesture-required']


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def start_server(directory):
    h = functools.partial(Quiet, directory=str(directory))

    class S(socketserver.ThreadingTCPServer):
        allow_reuse_address = True
        daemon_threads = True
    srv = S(('127.0.0.1', 0), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, srv.server_address[1]


def new_page(p, w=1280, h=720):
    b = p.chromium.launch(args=ARGS)
    ctx = b.new_context(viewport={'width': w, 'height': h}, locale='ko-KR')
    page = ctx.new_page()
    errs = []
    page.on('console', lambda m: errs.append('console.error: ' + m.text) if (m.type == 'error' and 'Failed to load resource' not in m.text) else None)
    page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    return b, ctx, page, errs


def to_hub(page):
    vp = page.viewport_size or {'width': 1280, 'height': 720}
    page.mouse.click(vp['width'] / 2, vp['height'] * 0.55); page.wait_for_timeout(800)
    page.locator('.job-card').nth(0).click(); page.wait_for_timeout(350)
    page.locator('#btn-job-ok').click(); page.wait_for_timeout(700)


MEASURE_JS = """() => {
  const textRect = el => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect(); };
  const lineCount = el => { const r = document.createRange(); r.selectNodeContents(el); return r.getClientRects().length; };
  const overlap = (a, b) => !(a.right <= b.left + 0.5 || a.left >= b.right - 0.5 || a.bottom <= b.top + 0.5 || a.top >= b.bottom - 0.5);
  const title = document.getElementById('stage-title'), obj = document.getElementById('objective');
  const tr = textRect(title), or = textRect(obj);
  const pf = document.getElementById('party-frames').getBoundingClientRect();
  const tp = document.getElementById('top-right').getBoundingClientRect();
  const wb = document.getElementById('wave-bar').getBoundingClientRect();
  const gold = document.getElementById('gold-label'), expL = document.getElementById('exp-label'), expP = document.getElementById('exp-pct');
  const gr = textRect(gold), el = textRect(expL), ep = textRect(expP);
  const eb = document.getElementById('exp-bar').getBoundingClientRect();
  return {
    titleText: title.textContent, titleFs: getComputedStyle(title).fontSize, titleWhiteSpace: getComputedStyle(title).whiteSpace,
    titleLines: lineCount(title), titleScrollH: title.scrollHeight, titleClientH: title.clientHeight,
    titleRect: [tr.left, tr.top, tr.right, tr.bottom].map(v => +v.toFixed(1)),
    titleOverlapParty: overlap(tr, pf), titleOverlapTopRight: overlap(tr, tp), titleOverlapWaveBar: overlap(tr, wb),
    titleOverlapObjective: overlap(tr, or), titleAboveObjective: tr.bottom <= or.top + 0.5,
    titleGapParty: +(tr.left - pf.right).toFixed(1), titleGapTopRight: +(tp.left - tr.right).toFixed(1),
    titleData: { fs: title.dataset.fs, tw: title.dataset.tw, avail: title.dataset.avail },
    objectiveText: obj.textContent, objectiveLines: lineCount(obj), objectiveWhiteSpace: getComputedStyle(obj).whiteSpace,
    objectiveHasPlaceholder: /[을를이]\\(를\\)|[이가]\\(가\\)/.test(obj.textContent), objectiveOverlapWaveBar: overlap(or, wb),
    goldText: gold.textContent, goldLines: lineCount(gold), goldWhiteSpace: getComputedStyle(gold).whiteSpace,
    expLabelText: expL.textContent, expLabelLines: lineCount(expL), expLabelWhiteSpace: getComputedStyle(expL).whiteSpace,
    expPctLines: lineCount(expP), expBarWhiteSpace: getComputedStyle(document.getElementById('exp-bar')).whiteSpace,
    goldRect: [gr.left, gr.top, gr.right, gr.bottom].map(v => +v.toFixed(1)),
    expLabelRect: [el.left, el.top, el.right, el.bottom].map(v => +v.toFixed(1)),
    expBarRect: [eb.left, eb.top, eb.right, eb.bottom].map(v => +v.toFixed(1)),
    expTrackH: document.getElementById('exp-track').getBoundingClientRect().height,
    goldSingleLineH: gr.height, expLabelSingleLineH: el.height,
  };
}"""

# 캔버스 진행도 보석(translate(gx,gy)+rotate(PI/4)) 위치를 한 프레임 동안 수집해 상단 HUD 텍스트/바와 겹침 검사
GEMS_JS = """() => {
  const P = CanvasRenderingContext2D.prototype, ot = P.translate, orot = P.rotate;
  const gems = []; let lastT = null;
  P.translate = function(x, y) { lastT = [x, y]; return ot.call(this, x, y); };
  P.rotate = function(a) { if (lastT && Math.abs(a - Math.PI / 4) < 1e-6) gems.push(lastT.slice()); return orot.call(this, a); };
  render();
  P.translate = ot; P.rotate = orot;
  const st = document.getElementById('stage16x9').getBoundingClientRect(), sc = st.width / 960;
  const rectL = r => [(r.left - st.left) / sc, (r.top - st.top) / sc, (r.right - st.left) / sc, (r.bottom - st.top) / sc];
  const blocks = [];
  ['stage-title', 'objective'].forEach(id => { const r = document.createRange(); r.selectNodeContents(document.getElementById(id)); const b = r.getBoundingClientRect(); if (b.width) blocks.push({ id, r: rectL(b) }); });
  ['wave-bar', 'boss-bar'].forEach(id => { const e = document.getElementById(id); if (!e || e.classList.contains('hidden') || getComputedStyle(e).display === 'none') return; blocks.push({ id, r: rectL(e.getBoundingClientRect()) }); });
  const hits = [];
  gems.forEach(([x, y]) => { const g = [x - 8.6, y - 8.6, x + 8.6, y + 8.6];
    blocks.forEach(bk => { if (!(g[2] <= bk.r[0] || g[0] >= bk.r[2] || g[3] <= bk.r[1] || g[1] >= bk.r[3])) hits.push({ gem: [+x.toFixed(1), +y.toFixed(1)], hud: bk.id }); }); });
  return { gems: gems.map(([x, y]) => [+x.toFixed(1), +y.toFixed(1)]), hits, blocks: blocks.map(bk => ({ id: bk.id, r: bk.r.map(v => +v.toFixed(1)) })) };
}"""

# 보스/중간보스 전 이름에 대한 조사 판별 결과(JS 받침 규칙과 별개로 기대값)
EXPECT_BOSS_PARTICLE = {
    '고블린 대장 그루크': '를', '수정 골렘 카르자': '를', '화산의 군주 이그니스': '를', '서리 기사 발두르': '를',
    '모래의 왕 아누비스': '를', '심해의 여왕 네레이아': '를', '폭풍의 선장 제피르': '를', '마왕 아스모데우스': '를',
}
EXPECT_MID_PARTICLE = {
    '고블린 투사장': '이', '수정 수호자': '가', '용암 투사': '가', '서리 술사장': '이',
    '태양 대사제': '가', '심해 파수꾼': '이', '폭풍 부선장': '이', '마왕군 대장군': '이',
}


def run(p, w=1280, h=720, tag='1280x720'):
    out = {}
    srv, port = start_server(ROOT / 'www')
    base = f'http://127.0.0.1:{port}/'
    b, ctx, page, errs = new_page(p, w, h)
    page.goto(base + 'index.html', wait_until='load'); page.wait_for_timeout(1100)
    to_hub(page)
    page.evaluate("() => { window.__qaHurt = hurtPlayer; hurtPlayer = () => {}; save.unlocked = 40; persist(); }")

    # ---- ① 제목: 보스 스테이지(어둠의 숲 5 — 고블린 대장 그루크 · 노멀) → WARNING 장면
    page.evaluate("() => startGame(4, 0)")
    page.wait_for_timeout(900)
    page.evaluate("""() => { const last = G.gates[G.gates.length - 1];
        G.gates.forEach((g, i) => { if (i < G.gates.length - 1) g.cleared = true; });
        last.spawned = false; last.cleared = false;
        G.player.x = last.x - 420; G.camX = Math.max(0, G.player.x - 400);
        G.enemies.forEach(e => { if (!e.boss) e.hp = 0; }); }""")
    page.wait_for_timeout(260)
    out['boss'] = page.evaluate(MEASURE_JS)
    out['boss_gems'] = page.evaluate(GEMS_JS)
    out['boss_warn_visible'] = page.evaluate("() => !document.getElementById('boss-warn').classList.contains('hidden')")
    out['boss_name'] = page.evaluate("() => document.getElementById('boss-name').textContent")
    if tag == '1280x720':
        page.screenshot(path=str(SHOTS / 'v305_fixed_boss_warning_1280x720.png'))
        page.screenshot(path=str(BOSS_PNG))
    else:
        page.screenshot(path=str(SHOTS / f'v305_fixed_boss_warning_{tag}.png'))

    # ---- ③ 자원 표시: 큰 숫자(🪙 1,234,567 · 💎 98,765)로도 한 줄 유지
    out['boss_big'] = page.evaluate("""() => { const ch = charSave(G.job.id); ch.gold = 1234567; save.gems = 98765; updateHud(); return null; }""") or page.evaluate(MEASURE_JS)
    out['boss_big_gems'] = page.evaluate(GEMS_JS)
    page.wait_for_timeout(150)

    # ---- ② 중간보스(어둠의 숲 3, sub 2) — '이(가)' → 받침 판별
    page.evaluate("() => startGame(2, 0)")
    page.wait_for_timeout(900)
    out['mid'] = page.evaluate(MEASURE_JS)
    out['mid_gems'] = page.evaluate(GEMS_JS)
    if tag == '1280x720':
        page.screenshot(path=str(SHOTS / 'v305_fixed_midboss_1280x720.png'))

    # ---- 일반 스테이지(어둠의 숲 1) 제목
    page.evaluate("() => startGame(0, 0)")
    page.wait_for_timeout(900)
    out['normal'] = page.evaluate(MEASURE_JS)
    out['normal_gems'] = page.evaluate(GEMS_JS)
    if tag == '1280x720':
        page.screenshot(path=str(SHOTS / 'v305_fixed_stage1_1280x720.png'))

    # ---- 조사 함수 전수 검사(보스 8 + 중간보스 8 + 엣지)
    out['josa'] = page.evaluate("""() => {
        const bosses = DUNGEONS.filter(d => d.boss && d.boss.name).map(d => d.boss.name);
        const mids = Object.values(MIDBOSS_NAMES);
        const res = { bosses: {}, mids: {}, edge: {} };
        bosses.forEach(n => { res.bosses[n] = koJosa(n, '을', '를'); });
        mids.forEach(n => { res.mids[n] = koJosa(n, '이', '가'); });
        [['테스터','을/를'],['왕','을'],['가','를'],['한글','을'],['ABC','를'],['123','를'],['','를']].forEach(([w]) => { res.edge[w || '(빈)'] = koJosa(w, '을', '를'); });
        res.hasBatchim = { '그루크': koHasBatchim('그루크'), '투사장': koHasBatchim('투사장'), '수호자': koHasBatchim('수호자'), '몰드': koHasBatchim('몰드'), '발두르': koHasBatchim('발두르') };
        return res; }""")

    # ---- 보스 스테이지 8개 던전 목표 문구 전수(직접 startGame 각 던전 보스 스테이지)
    out['boss_objectives'] = page.evaluate("""() => {
        const res = {}; save.stamina.cur = 999;
        for (let d = 0; d < DUNGEONS.length; d++) { const idx = d * 5 + 4; if (idx > save.unlocked) continue;
            startGame(idx, 0); res[DUNGEONS[d].id] = { title: document.getElementById('stage-title').textContent,
                objective: document.getElementById('objective').textContent }; }
        return res; }""")
    out['errors'] = list(errs)
    b.close(); srv.shutdown()
    return out


def main():
    with sync_playwright() as p:
        out = {'vp_1280x720': run(p, 1280, 720, '1280x720'), 'vp_844x390': run(p, 844, 390, '844x390')}
    res = {'checks': {'v305_ui_fix': out}}

    # ---- 판정
    fails = []
    for tag, o in out.items():
        for key in ('boss', 'boss_big', 'mid', 'normal'):
            m = o[key]
            if m['titleWhiteSpace'] != 'nowrap':
                fails.append(f'{tag}.{key}: title white-space {m["titleWhiteSpace"]}')
            if m['titleLines'] != 1:
                fails.append(f'{tag}.{key}: title lines {m["titleLines"]}')
            if m['titleOverlapParty'] or m['titleOverlapTopRight'] or m['titleOverlapWaveBar'] or m['titleOverlapObjective']:
                fails.append(f'{tag}.{key}: title overlap party/topright/wave/objective '
                             f'{m["titleOverlapParty"]}/{m["titleOverlapTopRight"]}/{m["titleOverlapWaveBar"]}/{m["titleOverlapObjective"]}')
            if not m['titleAboveObjective']:
                fails.append(f'{tag}.{key}: title not above objective')
            if m['objectiveLines'] != 1 or m['objectiveOverlapWaveBar']:
                fails.append(f'{tag}.{key}: objective lines {m["objectiveLines"]} overlapWB {m["objectiveOverlapWaveBar"]}')
            if m['objectiveHasPlaceholder']:
                fails.append(f'{tag}.{key}: objective placeholder particle → {m["objectiveText"]}')
            if m['goldLines'] != 1 or m['expLabelLines'] != 1 or m['expPctLines'] != 1:
                fails.append(f'{tag}.{key}: resource wrap gold {m["goldLines"]} exp {m["expLabelLines"]} pct {m["expPctLines"]}')
            if m['goldWhiteSpace'] != 'nowrap' or m['expLabelWhiteSpace'] != 'nowrap' or m['expBarWhiteSpace'] != 'nowrap':
                fails.append(f'{tag}.{key}: resource white-space not nowrap')
        for gk in ('boss_gems', 'boss_big_gems', 'mid_gems', 'normal_gems'):
            if o[gk]['hits']:
                fails.append(f'{tag}.{gk}: canvas progress gem overlaps HUD → {o[gk]["hits"]}')
        if o['boss']['objectiveText'] != '보스 고블린 대장 그루크를 처치하세요!':
            fails.append(f'{tag}: boss objective unexpected → {o["boss"]["objectiveText"]}')
        if o['mid']['objectiveText'] != '⚔ 중간보스 고블린 투사장이 기다리고 있습니다!':
            fails.append(f'{tag}: mid objective unexpected → {o["mid"]["objectiveText"]}')
        if '💎 98,765' not in o['boss_big']['goldText'] or '🪙 1,234,567' not in o['boss_big']['goldText']:
            fails.append(f'{tag}: big resource text → {o["boss_big"]["goldText"]}')
        if not o['boss_warn_visible'] or o['boss_name'] != '👹 고블린 대장 그루크':
            fails.append(f'{tag}: boss warn/name {o["boss_warn_visible"]} {o["boss_name"]}')
        if o['errors']:
            fails.append(f'{tag}: console/page errors {o["errors"]}')
    o0 = out['vp_1280x720']
    for n, exp in EXPECT_BOSS_PARTICLE.items():
        if o0['josa']['bosses'].get(n) != exp:
            fails.append(f'josa boss {n}: {o0["josa"]["bosses"].get(n)} != {exp}')
    for n, exp in EXPECT_MID_PARTICLE.items():
        if o0['josa']['mids'].get(n) != exp:
            fails.append(f'josa mid {n}: {o0["josa"]["mids"].get(n)} != {exp}')
    if o0['josa']['edge'].get('테스터') != '를' or o0['josa']['edge'].get('왕') != '을' or o0['josa']['edge'].get('한글') != '을' or o0['josa']['edge'].get('ABC') != '를':
        fails.append(f'josa edge {o0["josa"]["edge"]}')
    for did, v in o0['boss_objectives'].items():
        if '(를)' in v['objective'] or '(가)' in v['objective'] or not v['objective'].endswith('를 처치하세요!'):
            fails.append(f'boss objective {did}: {v["objective"]}')
        if '(를)' in v['title'] or '(가)' in v['title']:
            fails.append(f'boss title {did}: {v["title"]}')

    res['fails'] = fails
    res['pass'] = len(fails) == 0
    RES.write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding='utf-8')
    print('v305_ui_fix pass', res['pass'], 'fails', len(fails))
    for f in fails[:20]:
        print('  FAIL', f)
    print('boss:', json.dumps({k: o0['boss'][k] for k in ('titleText', 'titleFs', 'titleLines', 'titleRect', 'titleGapParty', 'titleGapTopRight', 'titleData', 'objectiveText', 'goldText')}, ensure_ascii=False))
    print('big :', json.dumps({k: o0['boss_big'][k] for k in ('goldText', 'goldLines', 'goldRect', 'expLabelText', 'expLabelLines', 'expLabelRect', 'expPctLines')}, ensure_ascii=False))
    print('mid :', json.dumps({k: o0['mid'][k] for k in ('titleText', 'titleFs', 'titleLines', 'objectiveText')}, ensure_ascii=False))
    print('844x390 boss title:', json.dumps({k: out['vp_844x390']['boss'][k] for k in ('titleFs', 'titleLines', 'titleOverlapParty', 'titleOverlapTopRight', 'titleGapParty', 'titleGapTopRight')}, ensure_ascii=False))
    print('boss objectives:', json.dumps({k: v['objective'] for k, v in o0['boss_objectives'].items()}, ensure_ascii=False))
    print('gems boss:', json.dumps(o0['boss_gems'], ensure_ascii=False))
    print('gems mid :', json.dumps(o0['mid_gems'], ensure_ascii=False))
    print('gems norm:', json.dumps(o0['normal_gems'], ensure_ascii=False))
    print('josa:', json.dumps(o0['josa'], ensure_ascii=False))
    return 0 if res['pass'] else 1


if __name__ == '__main__':
    raise SystemExit(main())
