#!/usr/bin/env python3
"""던전 블레이즈 (DUNGEON BLAZE) 2F — 여성 격투가 전면 교체 Playwright 종합 QA.
사용: python3 qa_stage2f.py main|icon|monsters|skills|depth|sharp|fallbacks|bgm|portrait|female|all
결과는 qa/qa_results_2f.json 에 키 병합 저장된다."""
import os, sys, json, pathlib, threading, functools, http.server, socketserver, glob as _glob, re
_W = pathlib.Path(__file__).resolve().parents[4] / 'work'
os.environ['LD_LIBRARY_PATH'] = f'{_W}/chromium_libs:{_W}/mock/libs/usr/lib/x86_64-linux-gnu'
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont
import numpy as np

_KFONT = sorted(_glob.glob('/usr/share/fonts/*/NotoSansCJKkr-Regular.*') + _glob.glob('/usr/share/fonts/**/NotoSansCJKkr-*.ttf', recursive=True))


def _font(sz):
    try:
        return ImageFont.truetype(_KFONT[0], sz) if _KFONT else ImageFont.load_default()
    except Exception:
        return ImageFont.load_default()


ROOT = pathlib.Path(__file__).resolve().parents[2]
QA = ROOT / 'qa'
SHOTS = QA / 'screenshots'
SHOTS.mkdir(parents=True, exist_ok=True)
RES = QA / 'qa_results_2f.json'
STANDALONE = 'file://' + str(ROOT / 'index.html')
PREVBASE = 'file://' + str(ROOT.parent / 'dungeon-blaze-2' / 'index.html')
BASE = ROOT.parent / 'dungeon-blaze-2'
ARGS = ['--no-sandbox', '--disable-gpu', '--disable-accelerated-2d-canvas', '--autoplay-policy=no-user-gesture-required']
JOBS = ['swordsman', 'spearman', 'mage', 'healer', 'gunner', 'fighter']
FIGHTER_I = 5
VFX_16B = ['sw_moon', 'sw_quake', 'sp_thrust', 'sp_vortex', 'sp_rain', 'sp_final', 'mg_cast', 'mg_fire', 'mg_frost',
           'hl_strike', 'hl_heal', 'hl_judge', 'hl_bolt', 'gn_rail', 'gn_flame', 'gn_bomb', 'gn_smoke']

SPAWN_TARGETS_JS = """() => {
  const p = G.player;
  G.enemies = [];
  const tpl = { type: 'slime', color: '#d92b3b' };
  const mk = (dx, dy) => { const e = Object.assign({}, tpl, {
      name: '테스트 표적', sprite: getEnemySprite('slime', '#d92b3b'),
      x: p.x + p.dir * dx, y: Math.max(LANE_TOP + 20, Math.min(LANE_BOT - 10, p.y + dy)),
      hp: 99999, maxHp: 99999, atk: 1, speed: 0, scale: 0.9, exp: 0, fly: false, ranged: false, elite: false, physImmune: false,
      dir: -1, state: 'chase', atkT: 99, windup: 0, windupDur: 0.34, atkAnim: 0, flash: 0, kbx: 0, slowT: 0, walkT: 0,
      boss: false, midboss: false, face: -1, moveBlend: 0, seed: Math.random() * 9, hurtT: 0, deathT: 0, skillCd: 99, skillIdx: 0,
      chargeTele: 0, chargeT: 0, castT: 0, jumpT: 0, stunT: 0, bindT: 0 });
    G.enemies.push(e); return e; };
  [110, 210, 300, 420].forEach((dx, i) => mk(dx, (i - 1.5) * 18));
  return G.enemies.length;
}"""

VFX_PROBE_INIT = """window.__vfxCalls = {}; window.__fxSeen = new Set();
(function tick() { try {
  if (typeof G !== 'undefined' && G && G.effects) for (const e of G.effects) window.__fxSeen.add(e.kind + (e.fx ? ':' + e.fx : ''));
  if (typeof vfxReady === 'function' && !window.__vfxWrapped) { window.__vfxWrapped = true;
    const orig = drawVfxSheet;
    drawVfxSheet = function(key, ...rest) { window.__vfxCalls[key] = (window.__vfxCalls[key] || 0) + 1; return orig(key, ...rest); };
  }
} catch (e) {} requestAnimationFrame(tick); })();"""

WAIT_PAUSE_JS = """([kind, pt, timeout]) => new Promise(res => {
  const t0 = performance.now();
  const check = () => {
    try {
      const hit = (G.effects || []).find(e => e.kind === kind && e.t >= 0 && (e.t / e.life) >= pt);
      if (hit) { G.paused = true; res({ ok: true, p: +(hit.t / hit.life).toFixed(2) }); return; }
    } catch (e) {}
    if (performance.now() - t0 > timeout) { G.paused = true; res({ ok: false }); return; }
    requestAnimationFrame(check);
  };
  check();
})"""


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def start_server(directory):
    handler = functools.partial(QuietHandler, directory=str(directory))

    class Server(socketserver.ThreadingTCPServer):
        allow_reuse_address = True
        daemon_threads = True
    srv = Server(('127.0.0.1', 0), handler)
    port = srv.server_address[1]
    t = threading.Thread(target=srv.serve_forever, daemon=True); t.start()
    return srv, port


def load_res():
    if RES.exists():
        try:
            return json.loads(RES.read_text(encoding='utf-8'))
        except Exception:
            pass
    return {'checks': {}, 'errors': {}}


def save_res(res):
    RES.write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding='utf-8')


def open_page(p, url, w=1280, h=720, mobile=False, init=None):
    browser = p.chromium.launch(args=ARGS)
    kw = dict(viewport={'width': w, 'height': h}, locale='ko-KR')
    if mobile:
        kw.update(is_mobile=True, has_touch=True, device_scale_factor=2)
    ctx = browser.new_context(**kw)
    page = ctx.new_page()
    errors = []
    page.on('console', lambda m: errors.append('console.error: ' + m.text) if (m.type == 'error' and 'Failed to load resource' not in m.text) else None)
    page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    if init:
        page.add_init_script(init)
    page.goto(url, wait_until='load')
    page.wait_for_timeout(1400)
    return browser, ctx, page, errors


def start_class(page, job_i, w=1280, h=720, click_xy=None):
    if click_xy:
        page.mouse.click(*click_xy)
    else:
        page.mouse.click(w // 2, int(h * 0.58))
    page.wait_for_timeout(1000)
    page.locator('.job-card').nth(job_i).dblclick(); page.wait_for_timeout(1000)
    page.locator('.world-card').nth(0).click(); page.wait_for_timeout(700)
    page.locator('#btn-start-solo').click(); page.wait_for_timeout(1500)


# ---------------------------------------------------------------- main
def run_main(p):
    res = load_res()
    b, ctx, page, errs = open_page(p, STANDALONE, init=VFX_PROBE_INIT)
    info = page.evaluate("""() => {
      const rect = id => { const e = document.getElementById(id); if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; };
      const logo = document.getElementById('title-logo-img');
      const lcs = logo ? getComputedStyle(logo) : null;
      return {
        title: document.title,
        logo: logo ? [logo.naturalWidth, logo.naturalHeight, logo.complete, (logo.src || '').slice(0, 22)] : null,
        logoBlend: lcs ? [lcs.mixBlendMode, lcs.opacity] : null,
        logoRect: rect('title-logo'), loadingRect: rect('title-loading'), startRect: rect('title-start'), footRect: rect('title-foot'),
        brandOld: document.body.innerText.includes('END' + 'WARD') || document.body.innerText.includes('엔드' + '워드'),
        foot: document.getElementById('title-foot').textContent,
        jobs: JOBS.map(j => j.id + ':' + j.name),
        mfState: Object.fromEntries(Object.entries(__EW_MF.state).map(([k, v]) => [k, v.status + ' ' + v.w + 'x' + v.h])),
        skState: Object.fromEntries(Object.entries(__EW_MF.skillState).map(([k, v]) => [k, v.status + ' ' + v.w + 'x' + v.h])),
        vfxState: Object.fromEntries(Object.entries(VFX_STATE).map(([k, v]) => [k, v.status + ' ' + v.w + 'x' + v.h])),
        titleBg: (() => { const im = document.getElementById('title-bg'); return [im.naturalWidth, im.naturalHeight]; })(),
        depth: [depthAt(LANE_TOP), depthAt((LANE_TOP + LANE_BOT) / 2), depthAt(LANE_BOT)],
        smooth: ctx.imageSmoothingQuality, renderScale: RENDER_SCALE, stageScale: +STAGE_SCALE.toFixed(3),
      };
    }""")
    res['checks']['main_boot'] = info
    page.screenshot(path=str(SHOTS / 'title_2f_1280x720.png'))
    page.mouse.click(640, 420); page.wait_for_timeout(1300)
    page.screenshot(path=str(SHOTS / 'job_select_6classes_2f.png'))
    jc = page.evaluate("""() => {
      const cards = [...document.querySelectorAll('.job-card')];
      const rects = cards.map(c => { const r = c.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; });
      const overlaps = [];
      for (let i=0;i<rects.length;i++) for (let j=i+1;j<rects.length;j++) { const a=rects[i], b=rects[j];
        if (a[0] < b[0]+b[2] && b[0] < a[0]+a[2] && a[1] < b[1]+b[3] && b[1] < a[1]+a[3]) overlaps.push([cards[i].querySelector('h3').textContent, cards[j].querySelector('h3').textContent]); }
      const plates = cards.map(c => { const p = c.querySelector('.job-plate'); return [p.scrollWidth > p.clientWidth + 1, p.scrollHeight > p.clientHeight + 1]; });
      const left = document.getElementById('job-left').getBoundingClientRect(), det = document.getElementById('job-detail').getBoundingClientRect();
      const stage = document.getElementById('stage16x9');
      return { n: cards.length, names: cards.map(c => c.querySelector('h3').textContent), namesEn: cards.map(c => c.querySelector('.job-en').textContent),
        rects, overlaps, plates, detRect: [Math.round(det.x), Math.round(det.y), Math.round(det.width), Math.round(det.height)],
        leftRect: [Math.round(left.x), Math.round(left.y), Math.round(left.width), Math.round(left.height)],
        cardsInsideLeft: cards.every(c => { const r = c.getBoundingClientRect(); return r.x >= left.x - 1 && r.x + r.width <= left.x + left.width + 1 && r.y >= left.y - 1 && r.bottom <= det.bottom + 1; }),
        detInsideViewport: det.x + det.width <= innerWidth && det.y >= 0 && det.bottom <= innerHeight,
        stageScroll: [stage.scrollWidth, stage.clientWidth, stage.scrollHeight, stage.clientHeight],
        docOverflowX: document.documentElement.scrollWidth > innerWidth };
    }""")
    res['checks']['job_select_6classes'] = jc
    per_job = []
    for ji in range(6):
        page.locator('.job-card').nth(ji).click(); page.wait_for_timeout(450)
        per_job.append(page.evaluate("""() => { const d = document.getElementById('job-detail'); const bb = document.getElementById('btn-job-ok').getBoundingClientRect();
          const sr = document.getElementById('stage16x9').getBoundingClientRect();
          return { h3: d.querySelector('h3').textContent, skills: [...d.querySelectorAll('.skill-card b')].map(e => e.textContent),
                   overflow: [d.scrollWidth > d.clientWidth + 1, d.scrollHeight > d.clientHeight + 1],
                   btnInside: bb.y >= sr.y && bb.bottom <= sr.bottom + 0.5 && bb.x > d.getBoundingClientRect().x - 1 && bb.right <= sr.right + 0.5 }; }"""))
    res['checks']['job_detail_all6'] = per_job
    # 검사(0)로 전투 시작 → 스킬 버튼 라벨 확인
    start_class(page, 0)
    page.evaluate("() => { G.player.mp = 999; G.player.cd = [0, 0, 0]; }")
    page.evaluate(SPAWN_TARGETS_JS); page.wait_for_timeout(140)
    page.screenshot(path=str(SHOTS / 'swordsman_combat_2f_1280x720.png'))
    lbl = page.evaluate("""() => { const out = {};
      for (let i = 1; i <= 3; i++) { const b = document.querySelector('#btn-skill' + i + ' .sk-name'); out['skill' + i] = [b.textContent, b.scrollWidth > b.clientWidth + 1, Math.round(b.getBoundingClientRect().width)]; }
      out.screen = G.screen; out.job = G.job.id; out.enemies = G.enemies.length; out.smooth = ctx.imageSmoothingQuality;
      out.vfxReadyCount = Object.values(VFX_STATE).filter(v => v.status === 'ok').length; out.vfxTotal = Object.keys(VFX_STATE).length;
      return out; }""")
    res['checks']['combat_start_swordsman'] = lbl
    res['errors']['main'] = errs
    b.close()

    # ?mf=0 롤백 스위치 (검사)
    b, ctx, page, errs = open_page(p, STANDALONE + '?mf=0', init=VFX_PROBE_INIT)
    res['checks']['rollback_mf0_enabled'] = page.evaluate("() => mfEnabled()")
    start_class(page, 0)
    page.evaluate("() => { __EW_MF.rec.rows.length = 0; __EW_MF.rec.total = 0; G.player.mp = 999; G.player.cd = [0, 0, 0]; }")
    page.evaluate(SPAWN_TARGETS_JS); page.wait_for_timeout(120)
    page.locator('#btn-skill1').click(); page.wait_for_timeout(600)
    page.screenshot(path=str(SHOTS / 'rollback_mf0_swordsman_2f.png'))
    rb = page.evaluate("""() => ({enabled: mfEnabled(), rec_total_after_skill: __EW_MF.rec.total,
      sheet10x6: (() => { const im = heroSheetSource('swordsman'); return !!(im && im.naturalWidth > 0); })(),
      vfxCall: Object.assign({}, window.__vfxCalls), screen: G.screen, job: G.job.id})""")
    rb['pass'] = (rb['enabled'] is False) and rb['rec_total_after_skill'] == 0 and rb['sheet10x6'] and rb['screen'] == 'game' and rb.get('vfxCall', {}).get('sw_moon', 0) > 0
    res['checks']['rollback_mf0'] = rb
    res['errors']['rollback_mf0'] = errs
    b.close()

    # 정적 검사
    src_game = (ROOT / 'src' / 'game.js').read_text(encoding='utf-8')
    src_cfg = (ROOT / 'src' / 'config.js').read_text(encoding='utf-8')
    single = (ROOT / 'index.html').read_text(encoding='utf-8')
    src_idx = (ROOT / 'src' / 'index.html').read_text(encoding='utf-8')
    manifest = json.loads((ROOT / 'src' / 'manifest.webmanifest').read_text(encoding='utf-8'))
    pk = json.loads((ROOT / 'src' / 'package.json').read_text(encoding='utf-8'))
    st = {}
    st['title_strings'] = {
        'index_title': '던전 블레이즈 (DUNGEON BLAZE)' in single.split('</title>')[0],
        'src_index_title': '던전 블레이즈 (DUNGEON BLAZE)' in src_idx.split('</title>')[0],
        'manifest_name': manifest.get('name'), 'manifest_short': manifest.get('short_name'), 'package_desc': pk.get('description'),
        'logo_img_single': 'id="title-logo-img"' in single and 'data:image/webp;base64' in single[single.find('id="title-logo-img"'):single.find('id="title-logo-img"') + 260],
        'logo_img_src': 'id="title-logo-img"' in src_idx and 'assets/logo_16b.webp' in src_idx,
        'logo_alt': 'alt="DUNGEON BLAZE"' in src_idx and 'alt="DUNGEON BLAZE"' in single,
        'foot_has_fighter': '격투가' in src_idx.split('id="title-foot"')[1][:120] and '격투가' in single.split('id="title-foot"')[1][:120],
        'old_brand_in_single': ('엔드' + '워드') in single or ('END' + 'WARD') in single,
        'old_brand_in_src_ui': any(w in (src_game + src_idx) for w in ['엔드' + '워드', 'END' + 'WARD']),
        'endward_mf_rollback_key_kept': "localStorage.getItem('endward_mf')" in src_game and 'endward_mf' in single,
    }
    st['six_jobs'] = {
        'job_ids': [m.group(1) for m in re.finditer(r"\{ id:'(\w+)', name:", src_cfg)],
        'fighter_in_cfg': "id:'fighter', name:'격투가'" in src_cfg,
        'fighter_skills': all(k in src_cfg for k in ['질풍연격', '파쇄격', '홍련폭쇄권', 'galeCombo', 'crushQuake', 'lotusFist']),
        'fighter_mf_embed': "fighter: 'data:image/webp;base64" in single,
        'fighter_icons_embed': "'sk-fighter-1': 'data:image/png;base64" in single and "'sk-fighter-3': 'data:image/png;base64" in single,
        'sheet_fighter_embed': "'sheet-fighter': 'data:image/webp;base64" in single,
        'weapon_fighter_embed': "'weapon-fighter': 'data:image/webp;base64" in single,
    }
    st['depth_code'] = {
        'depthAt_uniform': 'const depthAt = y => 1;' in src_game,
        'no_078_depth': '0.78 + clamp((y - LANE_TOP)' not in src_game,
        'single_has_uniform': 'const depthAt = y => 1;' in single,
    }
    st['sharpness_code'] = {
        'smoothing_reapply_in_fitstage': "ctx.imageSmoothingQuality = 'high';" in src_game.split('function fitStage()')[1].split('addEventListener')[0],
        'dpr_cap3': 'Math.min(3, window.devicePixelRatio || 1)' in src_game,
        'render_scale_cap3': 'Math.min(3.0, Math.max(1.5, STAGE_SCALE * dpr))' in src_game,
    }
    st['vfx_code'] = {
        'vfx_155_sheets': all(k in src_game for k in ['sw_aura', 'sw_slash', 'sw_final', 'mt_impact', 'mt_crater']),
        'vfx_16a_sheets': all(k in src_game for k in ['fb_hit', 'fb_aura', 'fb_lotus', 'fb_quake']),
        'vfx_16b_sheets': all((k + ':') in src_game for k in VFX_16B),
        'single_embed_vfx_16b': all(("'" + k + "': 'data:image/webp;base64") in single for k in VFX_16B),
        'single_embed_vfx_total': sum(1 for k in (['sw_aura', 'sw_slash', 'sw_final', 'mt_impact', 'mt_crater', 'fb_hit', 'fb_aura', 'fb_lotus', 'fb_quake'] + VFX_16B) if ("'" + k + "': 'data:image/webp;base64") in single),
        'sheets_meta_files': all((ROOT / 'src' / 'assets' / 'vfx' / f'{k}.webp').exists() for k in VFX_16B),
    }
    banned = ['\ubb38\ubcf4\ub77c', '\uc624\uc11d\uc9c4', 'ohseog' + 'jin', 'moon' + 'bola', '3300' + '-3774', '3300' + '3774', '\ud558\uc900', '/' + 'workspace', '/' + 'home/', 'pick' + 'le', 'Pick' + 'le',
              '\uc774\ud074\ub9bd\uc2a4', 'Eclipse ' + 'Souls', '\uc5d4\ub4dc' + '\uc6cc\ub4dc']
    scan_files = [ROOT / 'index.html', ROOT / 'src' / 'game.js', ROOT / 'src' / 'config.js', ROOT / 'src' / 'style.css', ROOT / 'src' / 'index.html',
                  ROOT / 'src' / 'server.js', ROOT / 'src' / 'package.json', ROOT / 'src' / 'manifest.webmanifest', ROOT / 'README_2F.md', ROOT / 'qa' / 'report_2f.md']
    hits = {}
    for f in scan_files:
        if not f.exists():
            continue
        t = f.read_text(encoding='utf-8', errors='ignore')
        for w in banned:
            if w in t:
                hits.setdefault(str(f.relative_to(ROOT)), []).append(w)
    st['forbidden_words'] = {'count': sum(len(v) for v in hits.values()), 'hits': hits, 'files_scanned': len(scan_files)}
    sz = (ROOT / 'index.html').stat().st_size
    st['size'] = {'index_bytes': sz, 'index_mib': round(sz / 1048576, 2), 'under_10mb': sz <= 10 * 1024 * 1024, 'under_10mb_decimal': sz <= 10_000_000}
    # 2단계 정적 검사: 몬스터 15종 전용 리그 + 종별 포즈 15분기 + 사망 파편/플래시 + 격투가 주먹 아이콘
    MOB15 = ['slime','goblin','wolf','bat','skeleton','cultist','brute','treant','crystalgolem','magmaimp','yeti','mummy','octopus','harpy','demonimp']
    stage2 = {
      'mob_sprite_files': all((ROOT / 'src' / 'assets' / 'hq' / f'mob-{t}.webp').exists() for t in MOB15),
      'mob_rig_defs_in_game': all(((f"'mob-{t}': {{ face:") in src_game or (f"RIGS['mob-{t}'] = {{ face:") in src_game) for t in MOB15),
      'old_rig_aliases_removed': ('RIGS[\'mob-treant\'] = RIGS[\'mob-brute\']' not in src_game and 'RIGS[\'mob-octopus\'] = RIGS[\'mob-slime\']' not in src_game
                                  and 'RIGS[\'mob-harpy\'] = RIGS[\'mob-bat\']' not in src_game),
      'limb_channels': all(k in src_game for k in ["case 'limbA'", "case 'limbB'", "case 'limbC'", "case 'limbD'"]),
      'flash_silhouette': ('flash: fl' in src_game and "fg.fillStyle = '#ffffff'" in src_game and 'pose.flashK' in src_game),
      'death_pose_fn': 'function enemyDeathPose(' in src_game and 'function monsterDeathFx(' in src_game,
      'shard_particle': "if (pt.shape === 'shard')" in src_game,
      'aura_fn': 'function drawEnemyAura(' in src_game,
      'pose_cases_15': sum(1 for t in ['slime','goblin','skeleton','brute','wolf','bat','cultist','wraith','treant','crystalgolem','magmaimp','yeti','mummy','octopus','harpy','demonimp'] if re.search(r"case '" + t + r"':", src_game)) >= 15,
      'icon_fist_src': (HQ := ROOT / 'src' / 'assets' / 'hq') and (HQ / 'icon-fist.png').exists(),
      'icon_fist_in_src_hqsrc': "'icon-fist':'assets/hq/icon-fist.png'" in src_game,
      'icon_fist_embed_single': "'icon-fist': 'data:image/png;base64" in single,
      'attack_icon_fighter_branch': "G.job.weapon === 'glove' || G.job.id === 'fighter') ? 'icon-fist' : 'icon-slash'" in src_game,
      'single_has_rigs_15': all(((f"'mob-{t}': {{ face:") in single or (f"RIGS['mob-{t}'] = {{ face:") in single) for t in MOB15),
      'single_has_death_pose': 'function enemyDeathPose(' in single and 'function monsterDeathFx(' in single,
    }
    stage2['pass'] = all(bool(v) for v in stage2.values())
    st['stage2'] = stage2
    # ---- 2F: 여성 격투가 전면 교체 정적 검증 ----
    import base64 as _b64, hashlib as _hl
    from PIL import Image as _PI
    SPRD = ROOT / 'src' / 'assets' / 'sprites'; HQD = ROOT / 'src' / 'assets' / 'hq'
    shj = json.loads((SPRD / 'fighter_sheet.json').read_text(encoding='utf-8'))
    skj = json.loads((SPRD / 'fighter_skills_sheet.json').read_text(encoding='utf-8'))
    sh_im = _PI.open(SPRD / 'fighter_sheet.webp').convert('RGBA')
    sk_im = _PI.open(SPRD / 'fighter_skills_sheet.webp').convert('RGBA')
    x106 = _PI.open(HQD / 'sheet-fighter.webp').convert('RGBA')
    def _halo(im, thr=25, mrb_min=130, a_min=40):
        arr = np.asarray(im).astype(np.int16); r, g, b, a = arr[..., 0], arr[..., 1], arr[..., 2], arr[..., 3]
        mrb = np.minimum(r, b); d = mrb - g
        return int(((a > a_min) & (d > thr) & (mrb > mrb_min)).sum())
    mf13 = json.loads(re.search(r'const MF_SHEETS = (\{.*?\});', src_game, re.S).group(1))
    mfsk = json.loads(re.search(r'const MF_SKILL_DEFS = (\{.*?\});', src_game, re.S).group(1))
    def _embed_bytes(html, start_marker, end_marker, key):
        blk = html[html.find(start_marker):html.find(end_marker)]
        m = re.search(r"['\"]?" + re.escape(key) + r"['\"]?: '(data:image/[a-z]+;base64,[^']+)'", blk)
        return _b64.b64decode(m.group(1).split(',', 1)[1]) if m else b''
    e13 = _embed_bytes(single, 'window.__EW_MF_EMBED', 'window.__EW_MF_SKILL_EMBED', 'fighter')
    esk = _embed_bytes(single, 'window.__EW_MF_SKILL_EMBED', 'window.__EW_HQ_EXTRA', 'fighter')
    e10 = _embed_bytes(single, 'window.__EW_HQ_EXTRA', 'window.__EW_VFX_EMBED', 'sheet-fighter')
    m_img0 = re.search(r'--img0:url\("(data:image/webp;base64,[^"]+)"\)', single)
    esp = _b64.b64decode(m_img0.group(1).split(',', 1)[1]) if m_img0 else b''
    def _bottom_ok(imobj, frames):
        bad = []
        for f in frames:
            c = np.asarray(imobj.crop((f['x'], f['y'], f['x'] + f['w'], f['y'] + f['h'])).split()[3])
            rows = np.where((c > 24).any(axis=1))[0]
            if len(rows) == 0 or (f['h'] - 1 - rows.max()) > 2: bad.append(f['i'])
        return bad
    def _ax_err(imobj, frames, mode):
        out = []
        for f in frames:
            a = np.asarray(imobj.crop((f['x'], f['y'], f['x'] + f['w'], f['y'] + f['h'])).split()[3]).astype(np.float32)
            if mode == 'centroid':
                col = a.sum(axis=0); cx = float((col * (np.arange(a.shape[1]) + 0.5)).sum() / max(col.sum(), 1.0))
            else:
                ys = np.where((a > 96).any(axis=1))[0]; y1 = ys.max(); y0 = ys.min(); H = y1 - y0 + 1
                sub = a[max(0, y1 - int(H * 0.08)):y1 + 1]; cs = sub.sum(axis=0)
                cx = float((cs * (np.arange(a.shape[1]) + 0.5)).sum() / max(cs.sum(), 1.0))
            out.append(round(abs(cx - f['ax']), 2))
        return max(out) if out else 0
    changed = []
    for f in sorted((ROOT / 'src').rglob('*')):
        if f.is_file():
            bfile = BASE / f.relative_to(ROOT)
            if (not bfile.exists()) or bfile.read_bytes() != f.read_bytes(): changed.append(str(f.relative_to(ROOT)))
    expected_changed = {'src/assets/sprites/fighter_sheet.webp', 'src/assets/sprites/fighter_sheet.json',
                        'src/assets/sprites/fighter_skills_sheet.webp', 'src/assets/sprites/fighter_skills_sheet.json',
                        'src/assets/hq/sheet-fighter.webp', 'src/assets/splash.webp', 'src/game.js'}
    f2 = {
        'sheet_sizes': {'fighter_sheet': list(sh_im.size), 'fighter_skills_sheet': list(sk_im.size), 'sheet10x6': list(x106.size)},
        'sheet_bytes': {'fighter_sheet': (SPRD / 'fighter_sheet.webp').stat().st_size, 'fighter_skills_sheet': (SPRD / 'fighter_skills_sheet.webp').stat().st_size,
                        'sheet10x6': (HQD / 'sheet-fighter.webp').stat().st_size, 'splash': (ROOT / 'src' / 'assets' / 'splash.webp').stat().st_size},
        'frames13': len(shj['frames']), 'frames_sk': len(skj['frames']),
        'clips13': {k: len(v['frames']) for k, v in shj['clips'].items()},
        'clips_sk': {k: len(v['frames']) for k, v in skj['clips'].items()},
        'clips13_ok': (len(shj['clips']['idle']['frames']) == 2 and len(shj['clips']['run']['frames']) == 6 and len(shj['clips']['attack']['frames']) == 3
                       and len(shj['clips']['dash']['frames']) == 1 and len(shj['clips']['hit']['frames']) == 1),
        'clips_sk_ok': (len(skj['clips']['sk1']['frames']) == 2 and len(skj['clips']['sk2']['frames']) == 1 and len(skj['clips']['sk3']['frames']) == 2),
        'mf_game_matches_json': (mf13['fighter']['imageW'] == shj['imageW'] and mf13['fighter']['imageH'] == shj['imageH']
                                 and mf13['fighter']['frames'] == shj['frames'] and mfsk['fighter']['frames'] == skj['frames']
                                 and mfsk['fighter']['imageW'] == skj['imageW'] and mf13['fighter']['imageW'] == sh_im.size[0]),
        'embed_sheets_match_files': {'13f': e13 == (SPRD / 'fighter_sheet.webp').read_bytes(), 'skills': esk == (SPRD / 'fighter_skills_sheet.webp').read_bytes(),
                                     'sheet10x6': e10 == (HQD / 'sheet-fighter.webp').read_bytes(), 'splash': esp == (ROOT / 'src' / 'assets' / 'splash.webp').read_bytes()},
        'magenta_halo': {'fighter_sheet': _halo(sh_im), 'fighter_skills_sheet': _halo(sk_im), 'sheet10x6': _halo(x106)},
        'feet_baseline_bad_frames': {'13f': _bottom_ok(sh_im, shj['frames']), 'skills': _bottom_ok(sk_im, skj['frames'])},
        'anchor_ax_max_err_px': {'13f': _ax_err(sh_im, shj['frames'], 'centroid'), 'skills': _ax_err(sk_im, skj['frames'], 'feet')},
        'changed_src_files': changed,
        'only_expected_src_changed': set(changed) == expected_changed,
    }
    f2['pass'] = bool(f2['clips13_ok'] and f2['clips_sk_ok'] and f2['frames13'] == 13 and f2['frames_sk'] == 5 and f2['mf_game_matches_json']
                      and all(f2['embed_sheets_match_files'].values()) and sum(f2['magenta_halo'].values()) == 0
                      and not f2['feet_baseline_bad_frames']['13f'] and not f2['feet_baseline_bad_frames']['skills']
                      and f2['anchor_ax_max_err_px']['13f'] <= 1.0 and f2['anchor_ax_max_err_px']['skills'] <= 1.0
                      and f2['only_expected_src_changed'])
    st['female_2f'] = f2
    res['checks']['static'] = st
    res['checks']['main_pass'] = bool(
        info['logo'] and info['logo'][0] > 0 and not info['brandOld'] and len(info['jobs']) == 6
        and info['logoBlend'] == ['screen', '0.94']
        and jc['n'] == 6 and not jc['overlaps'] and all(not a and not b for a, b in jc['plates']) and jc['cardsInsideLeft'] and not jc['docOverflowX']
        and all((not any(j['overflow'])) and j['btnInside'] for j in per_job)
        and per_job[0]['skills'] == ['월광참', '검파진', '천검폭풍']
        and lbl['job'] == 'swordsman' and not any(v[1] for k, v in lbl.items() if k.startswith('skill'))
        and lbl['vfxReadyCount'] == lbl['vfxTotal'] == 26
        and rb['pass'] and st['forbidden_words']['count'] == 0 and st['size']['under_10mb']
        and not st['title_strings']['old_brand_in_single'] and st['vfx_code']['single_embed_vfx_16b']
        and st['vfx_code']['single_embed_vfx_total'] == 26 and len(errs) == 0
        and st['female_2f']['pass'] and st['size']['under_10mb_decimal'])
    save_res(res)
    print('main done. pass', res['checks']['main_pass'], 'errors', len(errs), 'rb', rb.get('pass'), 'static banned', st['forbidden_words']['count'], 'size', st['size'])


# ---------------------------------------------------------------- skills
# 18스킬(5직업 15 + 격투가 3): 기대 anim.fx · 호출되어야 할 VFX 시트 · 관측되어야 할 효과 kind
SKILL_SPEC = {
    'swordsman': [('월광참', 'moonRift', ['sw_moon'], ['moonRift'], None),
                  ('검파진', 'swordQuake', ['sw_quake'], ['swordQuake'], ('swordQuake', 0.35, 'swordsman_2f.png')),
                  ('천검폭풍', 'swordStorm', ['sw_aura', 'sw_slash', 'sw_final'], ['swordStormAura', 'swordStormSlash', 'swordStormFinal'], ('swordStormFinal', 0.32, None))],
    'spearman': [('연쇄 관통', 'thrustCombo', ['sp_thrust'], ['spearThrust'], None),
                 ('창풍 소용돌이', 'spearVortex', ['sp_vortex'], ['spearVortex'], None),
                 ('천창 폭우', 'spearRain', ['sp_rain', 'sp_final'], ['rain:spearRain', 'spearStick', 'spearRainFinal'], ('spearRainFinal', 0.42, 'spearman_2f.png'))],
    'mage': [('작열 화염구', 'fireball', ['mg_cast', 'mg_fire'], ['fireCast', 'fireBurst'], None),
             ('빙결 감옥', 'frostPrison', ['mg_frost'], ['frostPrison'], ('frostPrison', 0.42, 'mage_2f.png')),
             ('유성우', 'meteor', ['mt_impact', 'mt_crater'], ['rain:meteor', 'crater', 'meteorFinal'], ('meteorFinal', 0.35, None))],
    'healer': [('성광 강타', 'holyStrike', ['hl_strike'], ['holyStrike'], None),
               ('치유의 빛', 'healBloom', ['hl_heal'], ['healBloom'], None),
               ('신성 심판', 'holyJudgment', ['hl_judge', 'hl_bolt'], ['holyJudgment', 'holyBolt'], ('holyJudgment', 0.45, 'healer_2f.png'))],
    'gunner': [('철갑 관통탄', 'railPierce', ['gn_rail'], ['railBeam'], None),
               ('화염 산탄', 'flameShotgun', ['gn_flame'], ['flameCone'], None),
               ('융단 폭격', 'bomb', ['gn_bomb', 'gn_smoke'], ['rain:bomb', 'smokeCrater', 'bombFinal'], ('bombFinal', 0.45, 'gunner_2f.png'))],
    'fighter': [('질풍연격', 'galeCombo', ['fb_hit'], ['galeHit'], None),
                ('파쇄격', 'crushQuake', ['fb_quake'], ['crushQuake'], None),
                ('홍련폭쇄권', 'lotusFist', ['fb_aura', 'fb_hit', 'fb_lotus'], ['lotusAura', 'lotusHit', 'lotusFinal'], ('lotusFinal', 0.45, 'fighter_2f.png'))],
}


def run_skills(p):
    res = load_res()
    errs_all = []
    table = []
    for ci, job in enumerate(JOBS):
        b, ctx, page, errs = open_page(p, STANDALONE, init=VFX_PROBE_INIT)
        start_class(page, ci)
        for idx, (name, fx, vfx_keys, seen_keys, rep) in enumerate(SKILL_SPEC[job]):
            page.evaluate("() => { window.__vfxCalls = {}; window.__fxSeen.clear(); G.player.mp = 999; G.player.cd = [0, 0, 0]; G.hitstop = 0; G.effects.length = 0; G.paused = false; }")
            page.evaluate(SPAWN_TARGETS_JS); page.wait_for_timeout(140)
            before = page.evaluate("() => Math.round(G.enemies.reduce((a, e) => a + e.hp, 0))")
            page.locator(f'#btn-skill{idx + 1}').click()
            page.wait_for_timeout(300)
            snap = page.evaluate("""() => ({ anim: G.player.anim ? G.player.anim.fx : null, cinema: !!G.cinema, mp: Math.round(G.player.mp),
               cd: +G.player.cd.reduce((a, c) => a + c, 0).toFixed(1) })""")
            prefix = f'{job}_skill{idx + 1}_2f'
            page.screenshot(path=str(SHOTS / f'{prefix}_a.png'))
            page.wait_for_timeout(500)
            page.screenshot(path=str(SHOTS / f'{prefix}_b.png'))
            # 기대 VFX 시트가 모두 호출될 때까지 대기 (최대 6초)
            for _ in range(40):
                v = page.evaluate("(ks) => ks.filter(k => (window.__vfxCalls[k] || 0) > 0).length", vfx_keys)
                if v >= len(vfx_keys):
                    break
                page.wait_for_timeout(150)
            for _ in range(40):
                s = page.evaluate("(ks) => ks.filter(k => window.__fxSeen.has(k)).length", seen_keys)
                if s >= len(seen_keys):
                    break
                page.wait_for_timeout(150)
            page.wait_for_timeout(350)
            after = page.evaluate("""() => ({ vfx: Object.assign({}, window.__vfxCalls), fxSeen: [...window.__fxSeen],
               hpAfter: Math.round(G.enemies.reduce((a, e) => a + e.hp, 0)), screen: G.screen,
               skillRec: [...new Set(__EW_MF.rec.rows.filter(r => r.sk && r.job === G.job.id).map(r => r.clip + ':' + r.frame))] })""")
            page.screenshot(path=str(SHOTS / f'{prefix}_c.png'))
            dmg = before - after['hpAfter']
            pass_ = (dmg > 0 and snap['anim'] == fx and all(after['vfx'].get(k, 0) > 0 for k in vfx_keys)
                     and all(s in after['fxSeen'] for s in seen_keys))
            row = {'job': job, 'job_i': ci, 'idx': idx, 'skill': name, 'fx': fx, 'snap': snap, 'damage': dmg,
                   'vfx': after['vfx'], 'fxSeen': after['fxSeen'], 'skillRec': after['skillRec'], 'pass': pass_}
            res['checks'][f'skill_{job}_{idx + 1}'] = row
            table.append(row)
            print(f'{job} skill{idx + 1} {name}: pass={pass_} dmg={dmg} anim={snap["anim"]} vfx={after["vfx"]} seen={after["fxSeen"]}', flush=True)
            # 대표 컷 (정밀 일시정지 캡처 → qa/screenshots/<job>_16b.png)
            if rep:
                kind, pt, shot = rep
                page.wait_for_timeout(1400)   # 이전 스킬 잔여 정리
                page.evaluate("() => { G.player.mp = 999; G.player.cd = [0, 0, 0]; G.hitstop = 0; G.effects.length = 0; G.paused = false; }")
                page.evaluate(SPAWN_TARGETS_JS); page.wait_for_timeout(140)
                page.locator(f'#btn-skill{idx + 1}').click()
                r = page.evaluate(WAIT_PAUSE_JS, [kind, pt, 4500])
                page.wait_for_timeout(120)
                if shot:
                    page.screenshot(path=str(SHOTS / shot))
                page.evaluate("() => { G.paused = false; }")
                row['rep_shot'] = {'kind': kind, 'pt': pt, 'file': shot, 'ok': r.get('ok'), 'p': r.get('p')}
                print(f'  rep shot {shot} ok={r}', flush=True)
            page.wait_for_timeout(900)
        res['errors'][f'skills_{job}'] = errs
        errs_all += errs
        res['checks']['skills_table'] = [{k: r[k] for k in ('job', 'idx', 'skill', 'fx', 'damage', 'vfx', 'fxSeen', 'pass')} for r in table]
        save_res(res)
        b.close()
    res['checks']['skills_table'] = [{k: r[k] for k in ('job', 'idx', 'skill', 'fx', 'damage', 'vfx', 'fxSeen', 'pass')} for r in table]
    res['checks']['skills_all_pass'] = bool(len(table) == 18 and all(r['pass'] for r in table) and len(errs_all) == 0)
    save_res(res)
    print('skills_all_pass', res['checks']['skills_all_pass'], 'errors', len(errs_all))


# ---------------------------------------------------------------- depth
def bbox_of_diff(blank_path, pathB, x0, x1, thr=60, min_px=2, y_min=150, y_max=720):
    a = np.asarray(Image.open(blank_path).convert('RGB')).astype(np.int16)
    b = np.asarray(Image.open(pathB).convert('RGB')).astype(np.int16)
    d = np.abs(a - b).max(axis=2)[y_min:y_max, x0:x1]
    rows = np.where((d > thr).sum(axis=1) >= min_px)[0] + y_min
    if len(rows) == 0:
        return None
    r0, r1 = int(rows[0]), int(rows[-1])
    cols = np.where((d[r0 - y_min:r1 - y_min + 1] > thr).sum(axis=0) >= min_px)[0]
    return {'y0': r0, 'y1': r1, 'h': r1 - r0 + 1, 'x0': x0 + int(cols.min()), 'x1': x0 + int(cols.max())}


def _shot(page, path):
    page.evaluate("() => { G.paused = true; G.shake = 0; }")
    page.wait_for_timeout(60)
    page.screenshot(path=str(path))


def run_depth(p):
    res = load_res()
    b, ctx, page, errs = open_page(p, STANDALONE)
    start_class(page, FIGHTER_I)
    page.evaluate("""() => { G.paused = true; G.effects.length = 0; G.particles.length = 0; G.enemies = []; G.drops = []; G.projectiles = []; G.time = 7.0; G.shake = 0;
      const t = document.getElementById('toast'); if (t) { t.style.opacity = 0; t.textContent = ''; }
      window.__px = G.player.x + 400; window.__cam = G.player.x + 400 - 480; G.player.x = window.__px; G.camX = window.__cam;
      G.player.moveBlend = 0; G.player.walkT = 0; G.player.anim = null; G.player.hurtT = 0; G.player.atkAnim = 0;
      drawBackground = () => { ctx.fillStyle = '#101018'; ctx.fillRect(0, 0, 960, 540); };
      drawForeground = () => {}; drawImageProps = () => {}; drawStageProps = () => {}; drawSubStructures = () => {}; drawPropImg = () => false;
      render(); }""")
    page.wait_for_timeout(120)
    page.evaluate("() => { G.player.x = -9000; G.camX = window.__cam; }")
    page.wait_for_timeout(120)
    blank = SHOTS / '_depth_2f_blank.png'; _shot(page, blank)
    page.evaluate("() => { G.player.x = window.__px; G.camX = window.__cam; G.player.y = LANE_TOP + 4; }")
    page.wait_for_timeout(120)
    pa = SHOTS / '_depth_2f_top.png'; _shot(page, pa)
    page.evaluate("() => { G.player.y = LANE_BOT - 4; }")
    page.wait_for_timeout(120)
    pb = SHOTS / '_depth_2f_bot.png'; _shot(page, pb)
    hero_screen_x = page.evaluate("() => G.player.x - G.camX")
    r16 = page.evaluate("() => ({depthTop: depthAt(LANE_TOP), depthBot: depthAt(LANE_BOT), depthMid: depthAt((LANE_TOP + LANE_BOT) / 2), lane: [LANE_TOP, LANE_BOT], renderScale: RENDER_SCALE, job: G.job.id})")
    b.close()
    W, H = Image.open(pa).size
    scale = W / 960.0
    hb = [bbox_of_diff(blank, pa, int((hero_screen_x - 90) * scale), int((hero_screen_x + 90) * scale), y_min=200, y_max=490),
          bbox_of_diff(blank, pb, int((hero_screen_x - 90) * scale), int((hero_screen_x + 90) * scale), y_min=490, y_max=715)]
    r16['hero_px'] = hb
    ratio = None
    if len(hb) >= 2 and hb[0] and hb[-1]:
        top, bot = hb[0]['h'], hb[-1]['h']
        ratio = {'top_px': top, 'bot_px': bot, 'ratio_bot_over_top': round(bot / top, 4), 'pct_change': round((bot - top) / top * 100, 2)}
    out = {'build_2f_fighter': r16, 'fighter': ratio,
           'pass': bool(ratio and abs(ratio['pct_change']) <= 1.0 and abs(r16['depthTop'] - r16['depthBot']) < 1e-9)}
    res['checks']['depth'] = out
    res['errors']['depth'] = errs
    save_res(res)
    for f in ['_depth_2f_blank.png', '_depth_2f_top.png', '_depth_2f_bot.png']:
        try:
            (SHOTS / f).unlink()
        except Exception:
            pass
    print('depth:', json.dumps({k: out[k] for k in ['fighter', 'pass']}, ensure_ascii=False))


# ---------------------------------------------------------------- sharp
def laplacian_var(path, box=None):
    im0 = Image.open(path).convert('L')
    if box:
        im0 = im0.crop(box)
    im = np.asarray(im0).astype(np.float32)
    lap = (-4 * im[1:-1, 1:-1] + im[:-2, 1:-1] + im[2:, 1:-1] + im[1:-1, :-2] + im[1:-1, 2:])
    return float(lap.var())


def run_sharp(p):
    res = load_res()
    PLAY_BOX = (290, 190, 900, 660)
    metrics = {}
    errs_all = []
    imgs = {}
    for tag, url in [('base', PREVBASE), ('2f', STANDALONE)]:
        b, ctx, page, errs = open_page(p, url)
        title = SHOTS / f'_pair_{tag}_title.png'; page.screenshot(path=str(title))
        start_class(page, 0)
        page.evaluate("() => { G.enemies = []; G.effects = []; G.particles = []; G.time = 5.0; }")
        page.wait_for_timeout(500)
        combat = SHOTS / f'_pair_{tag}_combat.png'; page.screenshot(path=str(combat))
        metrics[tag] = {'title_lap_var': round(laplacian_var(title), 1), 'combat_lap_var': round(laplacian_var(combat, PLAY_BOX), 1)}
        imgs[tag] = (title, combat)
        errs_all += errs
        b.close()
    metrics['improvement'] = {'title_x': round(metrics['2f']['title_lap_var'] / metrics['base']['title_lap_var'], 2),
                              'combat_x': round(metrics['2f']['combat_lap_var'] / metrics['base']['combat_lap_var'], 2)}
    metrics['pass'] = bool(metrics['improvement']['title_x'] >= 0.95 and metrics['improvement']['combat_x'] >= 0.95)
    metrics['errors'] = errs_all
    W, H = 1280, 720
    sheet = Image.new('RGB', (W, H + 60), (14, 12, 28))
    dr = ImageDraw.Draw(sheet); fnt = _font(14)
    tB = Image.open(imgs['base'][0]).convert('RGB'); t2 = Image.open(imgs['2f'][0]).convert('RGB')
    half = W // 2
    sheet.paste(tB.resize((half, 360), Image.LANCZOS), (0, 28))
    sheet.paste(t2.resize((half, 360), Image.LANCZOS), (half, 28))
    dr.text((8, 6), f"2 BASE TITLE sharpness={metrics['base']['title_lap_var']}", fill=(200, 215, 255), font=fnt)
    dr.text((half + 8, 6), f"2F TITLE (female brawler + EN wordmark) sharpness={metrics['2f']['title_lap_var']}", fill=(255, 225, 130), font=fnt)
    cB = Image.open(imgs['base'][1]).convert('RGB'); c2 = Image.open(imgs['2f'][1]).convert('RGB')
    y0 = 28 + 360 + 28
    sheet.paste(cB.resize((half, 360), Image.LANCZOS), (0, y0))
    sheet.paste(c2.resize((half, 360), Image.LANCZOS), (half, y0))
    dr.text((8, y0 - 20), f"2 BASE IN-GAME sharpness(HUD-excl)={metrics['base']['combat_lap_var']}", fill=(200, 215, 255), font=fnt)
    dr.text((half + 8, y0 - 20), f"2F IN-GAME sharpness(HUD-excl)={metrics['2f']['combat_lap_var']}", fill=(255, 225, 130), font=fnt)
    sheet.save(QA / 'compare_sharpness_2_vs_2f.png')
    res['checks']['sharpness'] = metrics
    save_res(res)
    for k in imgs:
        for f in imgs[k]:
            try:
                pathlib.Path(f).unlink()
            except Exception:
                pass
    print('sharpness:', json.dumps({k: metrics[k] for k in ['base', '2f', 'improvement', 'pass']}, ensure_ascii=False))


# ---------------------------------------------------------------- fallbacks (src HTTP)
def run_fallbacks(p):
    res = load_res()
    srv, port = start_server(ROOT / 'src')
    base = f'http://127.0.0.1:{port}/index.html'
    try:
        b, ctx, page, errs = open_page(p, base, init=VFX_PROBE_INIT)
        st = page.evaluate("""() => ({
          mfState: Object.fromEntries(Object.entries(__EW_MF.state).map(([k, v]) => [k, v.status + ' ' + v.w + 'x' + v.h])),
          skState: Object.fromEntries(Object.entries(__EW_MF.skillState).map(([k, v]) => [k, v.status + ' ' + v.w + 'x' + v.h])),
          vfx: Object.fromEntries(Object.entries(VFX_STATE).map(([k, v]) => [k, v.status + ' ' + v.w + 'x' + v.h])),
          logo: (() => { const im = document.getElementById('title-logo-img'); return [im.naturalWidth, im.naturalHeight]; })(),
          title: document.title })""")
        start_class(page, 0)
        page.evaluate("() => { G.player.mp = 999; G.player.cd = [0,0,0]; G.hitstop = 0; }")
        page.evaluate(SPAWN_TARGETS_JS); page.wait_for_timeout(100)
        page.locator('#btn-skill1').click(); page.wait_for_timeout(700)
        page.screenshot(path=str(SHOTS / 'src_http_swordsman_skill1_2f.png'))
        for _ in range(30):
            if page.evaluate("() => (window.__vfxCalls.sw_moon || 0) > 0"):
                break
            page.wait_for_timeout(150)
        st['vfx_calls'] = page.evaluate("() => Object.assign({}, window.__vfxCalls)")
        st['pass'] = (all(v.startswith('ok') for v in st['mfState'].values()) and all(v.startswith('ok') for v in st['skState'].values())
                      and all(v.startswith('ok') for v in st['vfx'].values()) and st['logo'][0] == 1100
                      and st['vfx_calls'].get('sw_moon', 0) > 0)
        res['checks']['src_http'] = st; res['errors']['src_http'] = errs
        print('src_http pass:', st['pass'], 'vfx keys ok:', sum(1 for v in st['vfx'].values() if v.startswith('ok')), 'calls', st['vfx_calls'], 'errors', len(errs), flush=True)
        b.close()

        # VFX 이미지 로드 실패 → Canvas 도형 폴백 (검사 월광참·검파진)
        b, ctx, page, errs = open_page(p, base, init=VFX_PROBE_INIT)
        page.route('**/assets/vfx/*.webp', lambda r: r.abort())
        page.reload(wait_until='load'); page.wait_for_timeout(1500)
        start_class(page, 0)
        page.evaluate("() => { G.player.mp = 999; G.player.cd = [0,0,0]; G.hitstop = 0; }")
        page.evaluate(SPAWN_TARGETS_JS); page.wait_for_timeout(100)
        page.locator('#btn-skill1').click(); page.wait_for_timeout(500)
        page.locator('#btn-skill2').click(); page.wait_for_timeout(700)
        page.screenshot(path=str(SHOTS / 'vfx_missing_fallback_swordsman_2f.png'))
        vf = page.evaluate("() => ({vfxStates: Object.fromEntries(Object.entries(VFX_STATE).map(([k, v]) => [k, v.status])), screen: G.screen, fxSeen: [...window.__fxSeen], vfxCalls: Object.assign({}, window.__vfxCalls)})")
        vf['pass'] = (vf['screen'] == 'game' and all(v == 'error' for v in vf['vfxStates'].values())
                      and not vf['vfxCalls'].get('sw_moon') and not vf['vfxCalls'].get('sw_quake')
                      and 'moonRift' in vf['fxSeen'] and 'swordQuake' in vf['fxSeen'])
        res['checks']['vfx_missing_canvas_fallback'] = vf
        res['errors']['vfx_missing'] = errs
        print('vfx_missing_canvas_fallback pass:', vf['pass'], vf['fxSeen'], 'errs', len(errs), flush=True)
        b.close()

        # 스킬 시트 로드 실패 → 13f attack 폴백 (격투가)
        b, ctx, page, errs = open_page(p, base, init=VFX_PROBE_INIT)
        page.route('**/*_skills_sheet.webp', lambda r: r.abort())
        page.reload(wait_until='load'); page.wait_for_timeout(1500)
        start_class(page, FIGHTER_I)
        page.evaluate("() => { __EW_MF.rec.rows.length = 0; __EW_MF.rec.last = ''; G.player.mp = 999; G.player.cd = [0,0,0]; }")
        page.evaluate(SPAWN_TARGETS_JS); page.wait_for_timeout(100)
        page.locator('#btn-skill1').click(); page.wait_for_timeout(500)
        rec = page.evaluate("() => ({all: [...new Set(__EW_MF.rec.rows.map(r => r.job + ':' + r.clip + ':' + r.frame))], total: __EW_MF.rec.total, screen: G.screen})")
        res['checks']['skill_sheet_missing_fallback'] = {'rec': rec, 'used_attack_clip': any(':attack:' in x for x in rec['all']), 'screen': rec['screen'],
                                                          'pass': any('fighter:attack:' in x for x in rec['all'])}
        res['errors']['skill_sheet_missing'] = errs
        print('skill_sheet_missing pass:', res['checks']['skill_sheet_missing_fallback']['pass'], rec['all'][:6], 'errs', len(errs), flush=True)
        b.close()

        # 13f + 스킬 시트 모두 실패 → 10x6 폴백 (격투가)
        b, ctx, page, errs = open_page(p, base, init=VFX_PROBE_INIT)
        page.route('**/*_sheet.webp', lambda r: r.abort())
        page.reload(wait_until='load'); page.wait_for_timeout(1500)
        start_class(page, FIGHTER_I)
        page.evaluate("() => { G.player.mp = 999; G.player.cd = [0,0,0]; }")
        page.locator('#btn-skill1').click(); page.wait_for_timeout(400)
        fb = {'rec_total': page.evaluate("() => __EW_MF.rec.total"), 'screen': page.evaluate("() => G.screen"),
              'sheet_fallback_drawn': page.evaluate("() => { const im = heroSheetSource('fighter'); return !!(im && im.naturalWidth > 0); }")}
        fb['pass'] = fb['rec_total'] == 0 and fb['sheet_fallback_drawn'] and fb['screen'] == 'game'
        res['checks']['all_mf_sheet_missing_fallback'] = fb
        res['errors']['all_mf_sheet_missing'] = errs
        print('all_mf_sheet_missing pass:', fb['pass'], fb, 'errs', len(errs), flush=True)
        b.close()

        # 10x6 시트까지 실패 → 관절 리그 폴백 (격투가)
        b, ctx, page, errs = open_page(p, base, init=VFX_PROBE_INIT)
        page.route('**/*_sheet.webp', lambda r: r.abort())
        page.route('**/sheet-*.webp', lambda r: r.abort())
        page.reload(wait_until='load'); page.wait_for_timeout(1500)
        start_class(page, FIGHTER_I)
        page.evaluate("() => { G.player.mp = 999; G.player.cd = [0,0,0]; }")
        page.locator('#btn-skill2').click(); page.wait_for_timeout(400)
        rig = {'rec_total': page.evaluate("() => __EW_MF.rec.total"), 'sheet_missing': page.evaluate("() => heroSheetSource('fighter') === null"), 'screen': page.evaluate("() => G.screen")}
        rig['pass'] = rig['rec_total'] == 0 and rig['sheet_missing'] and rig['screen'] == 'game'
        res['checks']['rig_fallback'] = rig
        res['errors']['rig_fallback'] = errs
        print('rig_fallback pass:', rig['pass'], rig, 'errs', len(errs), flush=True)
        b.close()
    finally:
        srv.shutdown()
    keys = ['src_http', 'vfx_missing_canvas_fallback', 'skill_sheet_missing_fallback', 'all_mf_sheet_missing_fallback', 'rig_fallback']
    res['checks']['fallbacks_pass'] = all(res['checks'].get(k, {}).get('pass') for k in keys)
    save_res(res)
    print('fallbacks_pass', res['checks']['fallbacks_pass'])


# ---------------------------------------------------------------- bgm / portrait (회귀)
def run_bgm(p):
    res = load_res()
    cap_init = """window.__capL = {}; window.Capacitor = { registerPlugin: () => ({ addListener: (ev, cb) => { window.__capL[ev] = cb; return { remove(){} }; } }) };"""
    b, ctx, page, errs = open_page(p, STANDALONE, init=cap_init)
    start_class(page, 0)
    page.wait_for_timeout(600)
    bgm = {}
    bgm['ctx_before'] = page.evaluate("() => AudioSys.ctx ? AudioSys.ctx.state : null")
    bgm['cap_listeners'] = page.evaluate("() => Object.keys(window.__capL)")
    for ev, dispatch in [('blur', "window.dispatchEvent(new Event('blur'))"),
                         ('pagehide', "window.dispatchEvent(new Event('pagehide'))"),
                         ('beforeunload', "window.dispatchEvent(new Event('beforeunload'))"),
                         ('freeze', "document.dispatchEvent(new Event('freeze'))"),
                         ('visibilitychange_hidden', "Object.defineProperty(document, 'hidden', {value: true, configurable: true}); document.dispatchEvent(new Event('visibilitychange'))")]:
        page.evaluate("() => AudioSys.resumeFromBackground()"); page.wait_for_timeout(120)
        s0 = page.evaluate("() => AudioSys.ctx.state")
        page.evaluate(dispatch); page.wait_for_timeout(150)
        s1 = page.evaluate("() => AudioSys.ctx.state")
        bgm[ev] = [s0, s1]
        if ev == 'visibilitychange_hidden':
            page.evaluate("() => { Object.defineProperty(document, 'hidden', {value: false, configurable: true}); }")
    for ev, js in [('cap_appStateChange', "window.__capL.appStateChange({isActive:false})"),
                   ('cap_backButton', "window.__capL.backButton()")]:
        page.evaluate("() => AudioSys.resumeFromBackground()"); page.wait_for_timeout(120)
        s0 = page.evaluate("() => AudioSys.ctx.state")
        page.evaluate(js); page.wait_for_timeout(150)
        s1 = page.evaluate("() => AudioSys.ctx.state")
        bgm[ev] = [s0, s1]
    page.evaluate("() => AudioSys.resumeFromBackground()"); page.wait_for_timeout(150)
    bgm['resume_after'] = page.evaluate("() => AudioSys.ctx.state")
    bgm['pass'] = all(v[1] != 'running' for k, v in bgm.items() if isinstance(v, list))
    bgm['resume_ok'] = bgm['resume_after'] == 'running'
    res['checks']['bgm'] = bgm
    res['errors']['bgm'] = errs
    b.close()
    save_res(res)
    print('bgm:', bgm['pass'], bgm['resume_ok'], {k: v for k, v in bgm.items() if isinstance(v, list)}, 'errors', len(errs))


def run_portrait(p):
    res = load_res()
    b, ctx, page, errs = open_page(p, STANDALONE, w=412, h=915, mobile=True, init=VFX_PROBE_INIT)
    page.screenshot(path=str(SHOTS / 'portrait_412x915_title_2f.png'))
    page.mouse.click(206, 520); page.wait_for_timeout(1400)
    page.locator('.job-card').nth(FIGHTER_I).click(); page.wait_for_timeout(600)
    page.screenshot(path=str(SHOTS / 'portrait_412x915_job_select_2f.png'))
    jc = page.evaluate("""() => {
      const cards = [...document.querySelectorAll('.job-card')];
      const rects = cards.map(c => { const r = c.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; });
      const overlaps = [];
      for (let i=0;i<rects.length;i++) for (let j=i+1;j<rects.length;j++) { const a=rects[i], b=rects[j];
        if (a[0] < b[0]+b[2] && b[0] < a[0]+a[2] && a[1] < b[1]+b[3] && b[1] < a[1]+a[3]) overlaps.push([i, j]); }
      const plates = cards.map(c => { const p = c.querySelector('.job-plate'); return [p.scrollWidth > p.clientWidth + 1, p.scrollHeight > p.clientHeight + 1]; });
      const stage = document.getElementById('stage16x9'); const sr = stage.getBoundingClientRect();
      const d = document.getElementById('job-detail');
      return { n: cards.length, names: cards.map(c => c.querySelector('h3').textContent), overlaps, plates,
        detailOverflow: [d.scrollWidth > d.clientWidth + 1, d.scrollHeight > d.clientHeight + 1],
        stage: [Math.round(sr.x), Math.round(sr.y), Math.round(sr.width), Math.round(sr.height)], inner: [innerWidth, innerHeight],
        cardsInStage: cards.every(c => { const r = c.getBoundingClientRect(); return r.x >= sr.x - 2 && r.y >= sr.y - 2 && r.right <= sr.right + 2 && r.bottom <= sr.bottom + 2; }) };
    }""")
    page.locator('.job-card').nth(FIGHTER_I).dblclick(); page.wait_for_timeout(1100)
    page.locator('.world-card').nth(0).click(); page.wait_for_timeout(800)
    page.locator('#btn-start-solo').click(); page.wait_for_timeout(1600)
    page.evaluate("() => { G.player.mp = 999; G.player.cd = [0,0,0]; G.hitstop = 0; }")
    page.evaluate(SPAWN_TARGETS_JS); page.wait_for_timeout(100)
    page.locator('#btn-skill1').click(); page.wait_for_timeout(400)
    page.screenshot(path=str(SHOTS / 'portrait_412x915_fighter_skill1_2f.png'))
    st = page.evaluate("""() => {
      const stage = document.getElementById('stage16x9'); const sr = stage.getBoundingClientRect();
      const btns = [1,2,3].map(i => { const b = document.querySelector('#btn-skill' + i + ' .sk-name'); return [b.textContent, b.scrollWidth > b.clientWidth + 1]; });
      return {screen: G.screen, inner: [innerWidth, innerHeight], dpr: window.devicePixelRatio, renderScale: RENDER_SCALE,
        canvas: [canvas.width, canvas.height], job: G.job.id, stage: [Math.round(sr.x), Math.round(sr.y), Math.round(sr.width), Math.round(sr.height)], btns,
        vfxCall: Object.assign({}, window.__vfxCalls)};
    }""")
    out = {'job_select': jc, 'game': st,
           'pass': bool(jc['n'] == 6 and not jc['overlaps'] and all(not a and not b for a, b in jc['plates']) and jc['cardsInStage']
                        and not any(jc['detailOverflow'])
                        and st['screen'] == 'game' and st['job'] == 'fighter' and not any(b[1] for b in st['btns'])
                        and st['vfxCall'].get('fb_hit', 0) > 0)}
    res['checks']['portrait'] = out
    res['errors']['portrait'] = errs
    b.close()
    save_res(res)
    print('portrait pass:', out['pass'], json.dumps(st, ensure_ascii=False), 'errors', len(errs))


# ---------------------------------------------------------------- stage2: attack icon
ICON_JS = """() => {
  const b = document.getElementById('btn-atk'); const bg = b.style.backgroundImage || '';
  const extra = (window.__EW_HQ_EXTRA && window.__EW_HQ_EXTRA['icon-fist']) || '';
  const slash = hqSrc('icon-slash') || '';
  const im = hqImg('icon-fist');
  return { job: G.job.id, weapon: G.job.weapon, label: b.querySelector('.sk-name').textContent,
    bgIsFist: extra.length > 0 && bg.indexOf(extra) > 0, bgIsSlash: slash.length > 0 && bg.indexOf(slash) > 0,
    bgHead: bg.slice(0, 46), iconLoaded: !!(im && im.naturalWidth > 0), iconNatural: im ? [im.naturalWidth, im.naturalHeight] : [0, 0] };
}"""

def run_icon(p):
    res = load_res()
    out = {}
    errs_all = []
    b, ctx, page, errs = open_page(p, STANDALONE)
    page.mouse.click(640, 420); page.wait_for_timeout(900)
    for ji, job in enumerate(JOBS):
        page.locator('.job-card').nth(ji).click(); page.wait_for_timeout(350)
        page.locator('#btn-job-ok').click(); page.wait_for_timeout(600)
        page.locator('.world-card').nth(0).click(); page.wait_for_timeout(600)
        page.locator('#btn-start-solo').click(); page.wait_for_timeout(1100)
        row = page.evaluate(ICON_JS)
        is_fighter = job == 'fighter'
        row['pass'] = bool(row['label'] == '공격' and row['iconLoaded'] and row['iconNatural'] == [128, 128]
                           and (row['bgIsFist'] and not row['bgIsSlash'] if is_fighter else (row['bgIsSlash'] and not row['bgIsFist'])))
        out[job] = row
        if is_fighter:
            page.evaluate("() => { G.paused = true; G.enemies = []; G.effects = []; }")
            page.wait_for_timeout(120)
            page.screenshot(path=str(SHOTS / 'fighter_attack_btn_2f.png'), clip={'x': 946, 'y': 478, 'width': 334, 'height': 242})
        # 직업 선택으로 복귀
        page.evaluate("() => { G.paused = false; G.screen = 'job'; show('screen-job'); buildJobCards(); }")
        page.wait_for_timeout(500)
    errs_all += errs
    b.close()
    out['pass'] = all(v['pass'] for k, v in out.items() if isinstance(v, dict))
    res['checks']['attack_icon'] = out
    res['errors']['icon'] = errs_all
    save_res(res)
    print('attack_icon pass:', out['pass'], {k: (v['bgIsFist'], v['bgIsSlash'], v['pass']) for k, v in out.items() if isinstance(v, dict)})
    print('errors', len(errs_all))

# ---------------------------------------------------------------- stage2: monsters 15종
MOB15 = ['slime','goblin','wolf','bat','skeleton','cultist','brute','treant','crystalgolem','magmaimp','yeti','mummy','octopus','harpy','demonimp']
MOB_COLORS = {'slime':'#5cc95c','goblin':'#6aa84f','wolf':'#8a8aa8','bat':'#8a6ad9','skeleton':'#d9d9c9','cultist':'#8a7ae0','brute':'#7aa84f','treant':'#4fae5d','crystalgolem':'#48b6e8','magmaimp':'#ff6a2f','yeti':'#a8d8f2','mummy':'#d9b86a','octopus':'#2fc9b8','harpy':'#c8c8d8','demonimp':'#c86a8a'}

POSE_PROBE_JS = """(types) => {
  const out = {};
  const mk = (t) => { const cfg = ENEMY_TYPES[t] || {scale:1};
    return { type:t, name:t, color:'#888888', named:false, x:480, y:430, hp:99999, maxHp:99999, atk:1, speed:0, scale:(cfg.scale||1),
      exp:0, fly:!!cfg.fly, ranged:!!cfg.ranged, elite:false, physImmune:false, dir:-1, state:'chase', atkT:99, windup:0, windupDur:0.34,
      atkAnim:0, flash:0, kbx:0, slowT:0, walkT:2.2, boss:false, midboss:false, face:-1, moveBlend:0, seed:1.7, hurtT:0, deathT:0,
      skillCd:99, skillIdx:0, chargeTele:0, chargeT:0, castT:0, jumpT:0 }; };
  const keys = ['squashX','squashY','rot','wing','tail','limbA','limbB','limbC','limbD','bob','lean','lunge','jump','head','armF','armB','legF','legB','flashK','glow','armFx'];
  const snap = (t, setup, time) => { const oldT = G.time; G.time = time; const e = mk(t); e.walkT = 2.2 + (t.length % 5) * 0.31; setup(e); const p = enemyPose(e); G.time = oldT;
    const o = {}; keys.forEach(k => o[k] = +(p[k] || 0).toFixed(4)); return o; };
  const diff = (a, b, kk) => { let d = 0; kk.forEach(k => { d += Math.abs((a[k]||0) - (b[k]||0)); }); return +d.toFixed(4); };
  const K_ALL = keys.filter(k => k !== 'flashK');
  const K_MOVE = ['squashX','squashY','bob','lean','armF','armB','legF','legB','wing','tail','limbA','limbB','limbC','limbD','head','jump','lunge'];
  for (const t of types) {
    const idleA = snap(t, () => {}, 10.0);
    const idleB = snap(t, () => {}, 10.45);
    const walkA = snap(t, e => { e.moveBlend = 1; e.walkT = 2.6; }, 10.0);
    const walkB = snap(t, e => { e.moveBlend = 1; e.walkT = 3.1; }, 10.45);
    const windup = snap(t, e => { e.windup = 0.14; }, 10.0);
    const atk = snap(t, e => { e.atkAnim = 0.14; }, 10.0);
    const hurt = snap(t, e => { e.hurtT = 0.14; e.flash = 0.09; }, 10.0);
    const death = snap(t, e => { e.hp = 0; e.deathT = 0.32; }, 10.0);
    const rig = RIGS['mob-' + t];
    const others = types.filter(x => x !== t).map(x => RIGS['mob-' + x]);
    out[t] = {
      rigDefined: !!rig, rigUnique: !!rig && others.every(o => o !== rig), rigParts: rig ? rig.parts.map(p => p[0]) : [],
      idleAlive: diff(idleA, idleB, K_MOVE) > 0.02, idleDelta: diff(idleA, idleB, K_MOVE),
      walkDelta: diff(idleA, walkA, K_MOVE), walkAlive: diff(walkA, walkB, K_MOVE) > 0.15,
      windupDelta: diff(idleA, windup, K_ALL), atkDelta: diff(idleA, atk, K_ALL),
      hurtDelta: diff(idleA, hurt, K_ALL), hurtFlash: hurt.flashK > 0.5,
      deathDelta: diff(idleA, death, K_ALL), deathRot: death.rot, deathSquashY: death.squashY,
    };
  }
  return out;
}"""

LIVE_SETUP_JS = """(types) => {
  const p = G.player;
  G.enemies = [];
  const cols = %s;
  types.forEach((t, i) => {
    const cfg = ENEMY_TYPES[t];
    const gx = p.x + 34 + (i %% 3) * 66, gy = Math.max(LANE_TOP + 26, Math.min(LANE_BOT - 14, p.y + ((i %% 5) - 2) * 28 + (i %% 2 ? 10 : -10)));
    G.enemies.push({ type:t, name:t, color:cols[t], named:false, sprite:null, x:gx, y:gy, hp:999999, maxHp:999999, atk:1, speed:cfg.speed,
      scale:cfg.scale, exp:0, fly:!!cfg.fly, ranged:!!cfg.ranged, elite:false, physImmune:false, dir:-1, state:'chase', atkT:rand(0.2, 1.0), windup:0, windupDur:0.34,
      atkAnim:0, flash:0, kbx:0, slowT:0, walkT:Math.random()*4, boss:false, midboss:false, face:-1, moveBlend:0, seed:Math.random()*9,
      hurtT:0, deathT:0, skillCd:99, skillIdx:0, chargeTele:0, chargeT:0, castT:0, jumpT:0 });
  });
  window.__obs = {}; window.__collect = true; window.__shardMax = 0;
  if (!window.__collector) { window.__collector = true;
    (function tick() {
      try {
        if (window.__collect) {
          for (const e of (G.enemies || [])) {
            const o = window.__obs[e.type] = window.__obs[e.type] || { idle:0, walk:0, windup:0, atk:0, hurt:0, flash:0, death:0, frames:0 };
            o.frames++;
            if (e.hp <= 0) o.death++;
            else { if (e.windup > 0) o.windup++; if (e.atkAnim > 0) o.atk++; if (e.hurtT > 0) o.hurt++; if (e.flash > 0) o.flash++;
              if ((e.moveBlend || 0) > 0.25) o.walk++; else if (!(e.windup > 0) && !(e.atkAnim > 0)) o.idle++; }
          }
          const sc = (G.particles || []).filter(pt => pt.shape === 'shard').length;
          if (sc > window.__shardMax) window.__shardMax = sc;
        }
      } catch (err) {}
      requestAnimationFrame(tick);
    })();
  }
  G.paused = false;
  return G.enemies.length;
}""" % json.dumps(MOB_COLORS)

def run_monsters(p):
    res = load_res()
    b, ctx, page, errs = open_page(p, STANDALONE, init=VFX_PROBE_INIT)
    start_class(page, FIGHTER_I)
    page.evaluate("() => { G.player.hp = calcStats(G.job, G.player.ch).maxHp; G.player.mp = 999999; G.paused = true; }")
    poses = page.evaluate(POSE_PROBE_JS, MOB15)
    # 상태 판정 요약
    summary = {}
    for t, r in poses.items():
        r['pass'] = bool(r['rigDefined'] and r['rigUnique'] and r['idleAlive'] and r['walkDelta'] > 0.05 and r['walkAlive']
                          and r['windupDelta'] > 0.05 and r['atkDelta'] > 0.05 and r['hurtDelta'] > 0.05 and r['hurtFlash']
                          and r['deathDelta'] > 0.05 and (abs(r['deathRot']) > 0.1 or r['deathSquashY'] < 0.92))
        summary[t] = r['pass']
    res['checks']['monster_poses'] = poses
    res['checks']['monster_poses_pass'] = all(summary.values())
    print('monster poses:', summary, 'all', all(summary.values()), flush=True)

    # 실전 관찰: 15종 동시 스폰 → 이동/대기/공격(예고·타격)/피격/플래시 → 처치(사망)까지
    page.evaluate("() => { G.paused = false; G.player.mp = 999999; G.player.cd = [0,0,0]; G.kills = 0; }")
    n = page.evaluate(LIVE_SETUP_JS, MOB15)
    # 1단계: 공격을 참고 4초 관찰 — 15종 모두 접근(이동) 후 예고→공격 모션을 보이게 한다
    for i in range(8):
        page.wait_for_timeout(500)
        page.evaluate("() => { G.player.hp = calcStats(G.job, G.player.ch).maxHp; G.player.mp = 999999; if (G.enemies.every(e => e.hp <= 0 || e.hp > 1000)) {} }")
    # 2단계: 기본공격(J) 3초 — 피격(흰 실루엣 플래시·뒤로 젖힘) 관찰
    page.keyboard.down('KeyJ')
    for i in range(6):
        page.wait_for_timeout(500)
        page.evaluate("() => { G.player.hp = calcStats(G.job, G.player.ch).maxHp; G.player.mp = 999999; }")
    page.keyboard.up('KeyJ')
    obs_mid = page.evaluate("() => JSON.parse(JSON.stringify(window.__obs))")
    # 처치 유도: 적 체력 1로 낮추고 스킬 연타
    page.evaluate("() => { G.enemies.forEach(e => { e.hp = 1; }); G.player.mp = 999999; G.player.cd = [0,0,0]; }")
    for k in range(4):
        for si in (2, 3, 1):
            page.evaluate("() => { G.player.mp = 999999; G.player.cd = [0,0,0]; G.player.hp = calcStats(G.job, G.player.ch).maxHp; }")
            page.locator(f'#btn-skill{si}').click()
            page.wait_for_timeout(450)
        page.wait_for_timeout(500)
    page.wait_for_timeout(700)
    obs = page.evaluate("() => ({obs: JSON.parse(JSON.stringify(window.__obs)), shardMax: window.__shardMax, kills: G.kills, enemiesAlive: G.enemies.filter(e => e.hp > 0).length})")
    page.evaluate("() => { window.__collect = false; }")
    # 생존 중 수집(중반) + 최종(사망 포함) 합산
    merged = {}
    for t in MOB15:
        a = obs_mid.get(t, {}); c = obs['obs'].get(t, {})
        merged[t] = {k: (a.get(k, 0) + c.get(k, 0)) for k in ['idle', 'walk', 'windup', 'atk', 'hurt', 'flash', 'death', 'frames']}
    live = {'spawned': n, 'per_type': merged,
            'types_observed': sum(1 for t in MOB15 if merged[t]['frames'] > 0),
            'types_idle': sum(1 for t in MOB15 if merged[t]['idle'] > 0),
            'types_walk': sum(1 for t in MOB15 if merged[t]['walk'] > 0),
            'types_windup': sum(1 for t in MOB15 if merged[t]['windup'] > 0),
            'types_atk': sum(1 for t in MOB15 if merged[t]['atk'] > 0),
            'types_hurt': sum(1 for t in MOB15 if merged[t]['hurt'] > 0),
            'types_flash': sum(1 for t in MOB15 if merged[t]['flash'] > 0),
            'types_death': sum(1 for t in MOB15 if merged[t]['death'] > 0),
            'shard_particles_peak': obs['shardMax'], 'kills': obs['kills'],
            'errs': errs[:5]}
    live['pass'] = bool(live['types_observed'] == 15 and live['types_idle'] == 15 and live['types_windup'] >= 12 and live['types_atk'] >= 12
                        and live['types_hurt'] >= 12 and live['types_flash'] >= 12 and live['types_death'] >= 8
                        and live['shard_particles_peak'] > 0 and live['kills'] >= 8 and len(errs) == 0)
    res['checks']['monster_live'] = live
    res['errors']['monsters'] = errs
    save_res(res)
    print('monster live:', {k: live[k] for k in live if k not in ('per_type', 'errs')}, 'errs', len(errs), flush=True)
    print('per-type:', json.dumps(merged, ensure_ascii=False))
    b.close()


# ---------------------------------------------------------------- female 2F (여성 격투가 전면 교체 실측)
def run_female(p):
    res = load_res()
    # (A) 타이틀: 6인 스플래시 — 격투가 1명만 교체 확인 + 로고 블렌딩·선명도 유지
    b, ctx, page, errs_t = open_page(p, STANDALONE)
    new_title = SHOTS / 'title_2f_1280x720.png'
    page.screenshot(path=str(new_title))
    tinfo = page.evaluate("""() => { const l = document.getElementById('title-logo-img'); const cs = getComputedStyle(l);
      const bg = document.getElementById('title-bg');
      return { blend: cs.mixBlendMode, opacity: cs.opacity, logoNatural: [l.naturalWidth, l.naturalHeight],
               bgNatural: [bg.naturalWidth, bg.naturalHeight], title: document.title,
               foot: document.getElementById('title-foot').textContent }; }""")
    b.close()
    base_title = SHOTS / '_female_base_title.png'
    b, ctx, page, errs_b = open_page(p, PREVBASE)
    page.screenshot(path=str(base_title))
    b.close()
    lap_base = laplacian_var(base_title); lap_new = laplacian_var(new_title)
    try: base_title.unlink()
    except Exception: pass
    sp_new = np.asarray(Image.open(ROOT / 'src' / 'assets' / 'splash.webp').convert('RGB')).astype(np.int16)
    sp_base = np.asarray(Image.open(BASE / 'src' / 'assets' / 'splash.webp').convert('RGB')).astype(np.int16)
    d = np.abs(sp_new - sp_base).max(axis=2)
    strong = d > 40
    ys, xs = np.where(strong)
    zone = np.zeros_like(strong); zone[320:720, 820:1080] = True
    outside = strong & ~zone
    splash = {
        'mean_abs_diff': round(float(d.mean()), 2),
        'strong_px': int(strong.sum()),
        'strong_bbox': [int(xs.min()), int(xs.max()), int(ys.min()), int(ys.max())] if len(xs) else None,
        'strong_outside_fighter_zone': int(outside.sum()),
        'frac_strong': round(float(strong.mean()), 4),
        'mean_diff_other5_left': round(float(d[:, :820].mean()), 2),
        'mean_diff_doors_top': round(float(d[:320, :].mean()), 2),
        'mean_diff_gunner_right': round(float(d[:, 1080:].mean()), 2),
        'sharp_title_base': round(lap_base, 1), 'sharp_title_2f': round(lap_new, 1),
        'sharp_ratio': round(lap_new / lap_base, 3),
        'logo_blend': tinfo['blend'], 'logo_opacity': tinfo['opacity'],
        'logo_natural': tinfo['logoNatural'], 'splash_natural': tinfo['bgNatural'],
        'title': tinfo['title'], 'foot': tinfo['foot'],
    }
    splash['pass'] = bool(splash['strong_outside_fighter_zone'] == 0 and splash['frac_strong'] < 0.02
                          and splash['sharp_ratio'] >= 0.95 and splash['mean_diff_other5_left'] < 4.0
                          and splash['logo_blend'] == 'screen' and float(splash['logo_opacity']) >= 0.9
                          and splash['logo_natural'] == [1100, 275] and splash['splash_natural'] == [1280, 720])
    res['checks']['female_splash'] = splash
    res['errors']['female_splash'] = errs_t + errs_b

    # (B) 직업 선택 화면: 격투가 카드/프리뷰 = 여성 격투가 + 겹침·잘림 0
    b, ctx, page, errs = open_page(p, STANDALONE, init=VFX_PROBE_INIT)
    page.mouse.click(640, 420); page.wait_for_timeout(1300)
    page.locator('.job-card').nth(FIGHTER_I).click(); page.wait_for_timeout(500)
    page.screenshot(path=str(SHOTS / 'job_select_6classes_2f.png'))
    page.locator('.job-card').nth(FIGHTER_I).screenshot(path=str(SHOTS / 'fighter_card_2f.png'))
    jc = page.evaluate("""() => {
      const cards = [...document.querySelectorAll('.job-card')];
      const rects = cards.map(c => { const r = c.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; });
      const overlaps = [];
      for (let i=0;i<rects.length;i++) for (let j=i+1;j<rects.length;j++) { const a=rects[i], b=rects[j];
        if (a[0] < b[0]+b[2] && b[0] < a[0]+a[2] && a[1] < b[1]+b[3] && b[1] < a[1]+a[3]) overlaps.push([cards[i].querySelector('h3').textContent, cards[j].querySelector('h3').textContent]); }
      const plates = cards.map(c => { const p = c.querySelector('.job-plate'); return [p.scrollWidth > p.clientWidth + 1, p.scrollHeight > p.clientHeight + 1]; });
      const left = document.getElementById('job-left').getBoundingClientRect(), det = document.getElementById('job-detail').getBoundingClientRect();
      const d = document.getElementById('job-detail'); const bb = document.getElementById('btn-job-ok').getBoundingClientRect();
      const sr = document.getElementById('stage16x9').getBoundingClientRect();
      const cv = cards[5].querySelector('canvas');
      return { n: cards.length, names: cards.map(c => c.querySelector('h3').textContent), namesEn: cards.map(c => c.querySelector('.job-en').textContent),
        rects, overlaps, plates,
        detRect: [Math.round(det.x), Math.round(det.y), Math.round(det.width), Math.round(det.height)],
        cardsInsideLeft: cards.every(c => { const r = c.getBoundingClientRect(); return r.x >= left.x - 1 && r.x + r.width <= left.x + left.width + 1 && r.y >= left.y - 1 && r.bottom <= det.bottom + 1; }),
        detInsideViewport: det.x + det.width <= innerWidth && det.y >= 0 && det.bottom <= innerHeight,
        docOverflowX: document.documentElement.scrollWidth > innerWidth,
        fighterDetail: { h3: d.querySelector('h3').textContent, role: d.querySelector('.job-role').textContent,
          skills: [...d.querySelectorAll('.skill-card b')].map(e => e.textContent),
          icons: [...d.querySelectorAll('.skill-card img')].map(e => [e.naturalWidth, e.naturalHeight]),
          overflow: [d.scrollWidth > d.clientWidth + 1, d.scrollHeight > d.clientHeight + 1],
          btnInside: bb.y >= sr.y && bb.bottom <= sr.bottom + 0.5 && bb.x > det.x - 1 && bb.right <= sr.right + 0.5 },
        fighterCanvas: [cv.width, cv.height, !!cards[5].querySelector('canvas')] };
    }""")
    jc['pass'] = bool(jc['n'] == 6 and not jc['overlaps'] and all(not a and not b for a, b in jc['plates']) and jc['cardsInsideLeft']
                      and jc['detInsideViewport'] and not jc['docOverflowX'] and jc['fighterDetail']['skills'] == ['질풍연격', '파쇄격', '홍련폭쇄권']
                      and all(not x for x in jc['fighterDetail']['overflow']) and jc['fighterDetail']['btnInside']
                      and all(w == 96 and h == 96 for w, h in jc['fighterDetail']['icons']))
    res['checks']['female_job_select'] = jc

    # (C) 전투: 여성 격투가 스프라이트 실사용 클립 기록 + 스킬 컷
    page.locator('.job-card').nth(FIGHTER_I).dblclick(); page.wait_for_timeout(1000)
    page.locator('.world-card').nth(0).click(); page.wait_for_timeout(700)
    page.locator('#btn-start-solo').click(); page.wait_for_timeout(1500)
    page.evaluate("() => { __EW_MF.rec.rows.length = 0; __EW_MF.rec.total = 0; __EW_MF.rec.last = ''; G.player.mp = 999; G.player.cd = [0,0,0]; G.hitstop = 0; G.time = 1.0; }")
    page.evaluate(SPAWN_TARGETS_JS); page.wait_for_timeout(700)
    page.screenshot(path=str(SHOTS / 'fighter_idle_2f.png'))
    page.keyboard.down('ArrowRight'); page.wait_for_timeout(420); page.keyboard.up('ArrowRight'); page.wait_for_timeout(100)
    page.screenshot(path=str(SHOTS / 'fighter_run_2f.png'))
    for _ in range(2):
        page.keyboard.press('KeyJ'); page.wait_for_timeout(220)
    page.wait_for_timeout(500)
    page.keyboard.press('Space'); page.wait_for_timeout(70)
    page.screenshot(path=str(SHOTS / 'fighter_dash_2f.png')); page.wait_for_timeout(450)
    page.evaluate("() => { G.player.hurtT = 0.22; }"); page.wait_for_timeout(80); page.wait_for_timeout(400)
    for si in (1, 2, 3):
        page.evaluate("() => { G.player.mp = 999; G.player.cd = [0,0,0]; G.hitstop = 0; G.effects.length = 0; }")
        page.evaluate(SPAWN_TARGETS_JS); page.wait_for_timeout(120)
        page.locator(f'#btn-skill{si}').click()
        page.wait_for_timeout(280); page.screenshot(path=str(SHOTS / f'fighter_skill{si}_2f_a.png'))
        page.wait_for_timeout(360); page.screenshot(path=str(SHOTS / f'fighter_skill{si}_2f_b.png'))
        page.wait_for_timeout(700); page.screenshot(path=str(SHOTS / f'fighter_skill{si}_2f_c.png'))
        page.wait_for_timeout(500)
    rec = page.evaluate("""() => { const rows = __EW_MF.rec.rows.filter(r => r.job === 'fighter');
      return { total: __EW_MF.rec.total, clips: [...new Set(rows.map(r => r.clip))].sort(), frames: [...new Set(rows.map(r => r.clip + ':' + r.frame))],
               skillRec: [...new Set(rows.filter(r => r.sk).map(r => r.clip + ':' + r.frame))],
               state: Object.assign({}, __EW_MF.state.fighter), skillState: Object.assign({}, __EW_MF.skillState.fighter),
               screen: G.screen, job: G.job.id, h3: document.querySelector('#job-detail h3') ? document.querySelector('#job-detail h3').textContent : null,
               btnAtk: document.getElementById('btn-atk').querySelector('.sk-name').textContent }; }""")
    rec['clips_expected'] = ['attack', 'dash', 'hit', 'idle', 'run', 'sk1', 'sk2', 'sk3']
    rec['pass'] = bool(rec['job'] == 'fighter' and all(c in rec['clips'] for c in rec['clips_expected'])
                       and rec['state'].get('status') == 'ok' and rec['state'].get('w') == 1846 and rec['skillState'].get('w') == 1583
                       and all(x in rec['skillRec'] for x in ['sk1:0', 'sk1:1', 'sk2:2', 'sk3:3', 'sk3:4']) and len(errs) == 0)
    res['checks']['female_combat_clips'] = rec
    res['errors']['female_combat'] = errs
    b.close()

    # (D) 좌우 반전 · 발 기준선 정렬 (배경 단색화 후 실루엣 실측)
    b, ctx, page, errs_d = open_page(p, STANDALONE)
    start_class(page, FIGHTER_I)
    common = """() => { G.paused = true; G.effects.length = 0; G.particles.length = 0; G.enemies = []; G.drops = []; G.projectiles = []; G.time = 7.0; G.shake = 0;
      const t = document.getElementById('toast'); if (t) { t.style.opacity = 0; t.textContent = ''; }
      window.__px = G.player.x + 300; window.__cam = window.__px - 480; G.player.x = window.__px; G.camX = window.__cam;
      G.player.y = 415; G.player.moveBlend = 0; G.player.walkT = 0; G.player.anim = null; G.player.hurtT = 0; G.player.atkAnim = 0; G.player.dir = 1; G.player.dashT = 0;
      drawBackground = () => { ctx.fillStyle = '#101018'; ctx.fillRect(0, 0, 960, 540); };
      drawForeground = () => {}; drawImageProps = () => {}; drawStageProps = () => {}; drawSubStructures = () => {}; drawPropImg = () => false;
      render(); }"""
    page.evaluate(common)
    page.wait_for_timeout(120)
    px = page.evaluate("() => window.__px"); py = page.evaluate("() => G.player.y")
    page.evaluate("() => { G.player.x = -9000; render(); }"); page.wait_for_timeout(100)
    blank = SHOTS / '_flip_blank.png'; _shot(page, blank)
    page.evaluate("() => { G.player.x = window.__px; G.camX = window.__cam; G.player.dir = 1; render(); }"); page.wait_for_timeout(100)
    pplus = SHOTS / '_flip_plus.png'; _shot(page, pplus)
    page.evaluate("() => { G.player.dir = -1; render(); }"); page.wait_for_timeout(100)
    pminus = SHOTS / '_flip_minus.png'; _shot(page, pminus)
    b.close()
    W, H = Image.open(pplus).size
    sc = W / 960.0
    camX = page_cam if False else None
    px_s = 480.0 * sc; py_s = py * sc      # 플레이어 논리 화면 x = px - camX = 480 (고정 카메라)
    x0 = int(px_s - 150 * sc); x1 = int(px_s + 150 * sc)
    def _sil(path):
        a = np.asarray(Image.open(blank).convert('RGB')).astype(np.int16)
        bb = np.asarray(Image.open(path).convert('RGB')).astype(np.int16)
        dm = np.abs(a - bb).max(axis=2)[150:, x0:x1]
        m = dm > 36
        rows = np.where(m.sum(axis=1) >= 2)[0]; cols = np.where(m.sum(axis=0) >= 2)[0]
        if len(rows) == 0: return None
        y0 = 150 + int(rows.min()); y1 = 150 + int(rows.max()); cx0 = x0 + int(cols.min()); cx1 = x0 + int(cols.max())
        hh = y1 - y0 + 1
        sub = m[(rows.min() + int(hh * 0.92)):rows.max() + 1]
        cs = sub.sum(axis=0).astype(np.float64)
        cx = x0 + float((cs * (np.arange(cs.shape[0]) + 0.5)).sum() / max(cs.sum(), 1.0))
        return {'x0': cx0, 'x1': cx1, 'w': cx1 - cx0 + 1, 'y0': y0, 'y1': y1, 'h': y1 - y0 + 1, 'foot_cx': round(cx, 1)}
    sp = _sil(pplus); sm = _sil(pminus)
    # 비교 이미지 (시각 증거)
    comp = Image.new('RGB', (2 * 460, 500), (12, 12, 22))
    for k, pp in enumerate((pplus, pminus)):
        im = Image.open(pp).convert('RGB').crop((int(px_s - 153), int(py_s - 200), int(px_s + 153), int(py_s + 33))).resize((460, 350), Image.LANCZOS)
        comp.paste(im, (k * 460, 0))
    dr = ImageDraw.Draw(comp); fn = _font(15)
    for k, (lab, ss) in enumerate((('dir = +1 (right)', sp), ('dir = -1 (flipped left)', sm))):
        dr.text((k * 460 + 10, 356), lab, fill=(255, 225, 130), font=fn)
        if ss: dr.text((k * 460 + 10, 378), f"silhouette w={ss['w']} h={ss['h']}  bottom y={ss['y1']}  foot cx={ss['foot_cx']}", fill=(190, 205, 235), font=fn)
    dr.line([460, 0, 460, 420], fill=(60, 70, 100), width=2)
    comp.save(SHOTS / 'fighter_flip_check_2f.png')
    symmetry = {
        'plus': sp, 'minus': sm, 'player_screen_x': round(px_s, 1), 'player_screen_y': round(py_s, 1),
        'foot_mirror_err_px': round(abs((sp['foot_cx'] - px_s) + (sm['foot_cx'] - px_s)), 2) if sp and sm else None,
        'width_diff_px': abs(sp['w'] - sm['w']) if sp and sm else None,
        'bottom_diff_px': abs(sp['y1'] - sm['y1']) if sp and sm else None,
        'bottom_vs_ground_px': {'plus': round(sp['y1'] - py_s, 1), 'minus': round(sm['y1'] - py_s, 1)} if sp and sm else None,
        'height_diff_px': abs(sp['h'] - sm['h']) if sp and sm else None,
    }
    symmetry['pass'] = bool(sp and sm and symmetry['foot_mirror_err_px'] <= 2.5 and symmetry['width_diff_px'] <= 2
                            and symmetry['bottom_diff_px'] <= 1 and symmetry['height_diff_px'] <= 2
                            and abs(symmetry['bottom_vs_ground_px']['plus']) <= 8 and abs(symmetry['bottom_vs_ground_px']['minus']) <= 8)
    res['checks']['female_flip_anchor'] = symmetry
    res['errors']['female_flip'] = errs_d
    for f in ('_flip_blank.png', '_flip_plus.png', '_flip_minus.png'):
        try: (SHOTS / f).unlink()
        except Exception: pass
    res['checks']['female_pass'] = bool(splash['pass'] and jc['pass'] and rec['pass'] and symmetry['pass'])
    save_res(res)
    print('female: splash', splash['pass'], 'job_select', jc['pass'], 'combat_clips', rec['pass'], 'flip_anchor', symmetry['pass'], '->', res['checks']['female_pass'])
    print('  splash diff', {k: splash[k] for k in ('strong_px', 'strong_bbox', 'strong_outside_fighter_zone', 'sharp_ratio', 'mean_diff_other5_left')})
    print('  clips', rec['clips'], rec['skillRec'], rec['state'], rec['skillState'])
    print('  flip', symmetry)


if __name__ == '__main__':
    mode = sys.argv[1] if len(sys.argv) > 1 else 'main'
    with sync_playwright() as p:
        if mode == 'all':
            for m in ['main', 'icon', 'monsters', 'skills', 'depth', 'sharp', 'fallbacks', 'bgm', 'portrait', 'female']:
                print('===', m); globals()['run_' + m](p)
        elif mode == 'icon': run_icon(p)
        elif mode == 'monsters': run_monsters(p)
        elif mode == 'main': run_main(p)
        elif mode == 'skills': run_skills(p)
        elif mode == 'depth': run_depth(p)
        elif mode == 'sharp': run_sharp(p)
        elif mode == 'fallbacks': run_fallbacks(p)
        elif mode == 'bgm': run_bgm(p)
        elif mode == 'portrait': run_portrait(p)
        elif mode == 'female': run_female(p)
        else: raise SystemExit('unknown mode')
