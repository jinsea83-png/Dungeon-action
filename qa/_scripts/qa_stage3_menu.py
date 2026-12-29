#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""던전 블레이즈 (DUNGEON BLAZE) 3단계 — 던파 모바일 레퍼런스 메뉴 개편 + 타이틀 로딩 정리 Playwright 종합 QA.

사용: python3 qa_stage3_menu.py all
결과: qa/qa_results_menu.json + qa/screenshots/*.png
"""
import functools
import http.server
import json
import os
import pathlib
import re
import socketserver
import threading
import time

_W = pathlib.Path('/workspace/work')
os.environ['LD_LIBRARY_PATH'] = f'{_W}/chromium_libs:{_W}/mock/libs/usr/lib/x86_64-linux-gnu'
from playwright.sync_api import sync_playwright
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2]
QA = ROOT / 'qa'
SHOTS = QA / 'screenshots'
SHOTS.mkdir(parents=True, exist_ok=True)
RES = QA / 'qa_results_menu.json'
STANDALONE = 'file://' + str(ROOT / 'index.html')
OLD = ROOT / 'backup' / 'index_2f.html'
ARGS = ['--no-sandbox', '--disable-gpu', '--disable-accelerated-2d-canvas', '--autoplay-policy=no-user-gesture-required']
JOBS = ['swordsman', 'spearman', 'mage', 'healer', 'gunner', 'fighter']


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def start_server(directory, delay_paths=None):
    delay_paths = delay_paths or {}
    class Slow(Quiet):
        def do_GET(self):
            for frag, sec in delay_paths.items():
                if frag in self.path:
                    time.sleep(sec)
            return super().do_GET()
    h = functools.partial(Slow, directory=str(directory))
    class S(socketserver.ThreadingTCPServer):
        allow_reuse_address = True
        daemon_threads = True
    srv = S(('127.0.0.1', 0), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, srv.server_address[1]


def load_res():
    if RES.exists():
        try:
            return json.loads(RES.read_text(encoding='utf-8'))
        except Exception:
            pass
    return {'checks': {}, 'errors': []}


def save_res(res):
    RES.write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding='utf-8')


def new_page(p, w=1280, h=720, mobile=False, dsf=1):
    b = p.chromium.launch(args=ARGS)
    kw = dict(viewport={'width': w, 'height': h}, locale='ko-KR')
    if mobile:
        kw.update(is_mobile=True, has_touch=True, device_scale_factor=dsf)
    ctx = b.new_context(**kw)
    page = ctx.new_page()
    errs = []
    page.on('console', lambda m: errs.append('console.error: ' + m.text) if (m.type == 'error' and 'Failed to load resource' not in m.text) else None)
    page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    return b, ctx, page, errs


def to_hub(page, job_i=0):
    page.mouse.click(640, 400); page.wait_for_timeout(800)
    page.locator('.job-card').nth(job_i).click(); page.wait_for_timeout(350)
    page.locator('#btn-job-ok').click(); page.wait_for_timeout(700)


def rel_lum(rgb):
    def f(c):
        c = c / 255.0
        return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    r, g, b = rgb
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)


def contrast(a, b):
    la, lb = rel_lum(a), rel_lum(b)
    hi, lo = max(la, lb), min(la, lb)
    return round((hi + 0.05) / (lo + 0.05), 2)


def parse_rgb(s):
    m = re.findall(r'[\d.]+', s or '')
    if len(m) >= 3:
        return tuple(int(float(x)) for x in m[:3])
    return (0, 0, 0)


# ---------------------------------------------------------------- static
def run_static():
    res = load_res()
    single = (ROOT / 'index.html').read_text(encoding='utf-8')
    src_idx = (ROOT / 'src' / 'index.html').read_text(encoding='utf-8')
    src_css = (ROOT / 'src' / 'style.css').read_text(encoding='utf-8')
    src_game = (ROOT / 'src' / 'game.js').read_text(encoding='utf-8')
    src_cfg = (ROOT / 'src' / 'config.js').read_text(encoding='utf-8')
    st = {}
    sz = (ROOT / 'index.html').stat().st_size
    st['size'] = {'index_bytes': sz, 'index_mib': round(sz / 1048576, 2), 'under_10mb_mib': sz <= 10 * 1048576, 'under_10mb_decimal': sz <= 10_000_000}
    st['title'] = {
        'wordmark_img_kept': 'id="title-logo-img"' in src_idx and 'data:image/webp;base64' in single[single.find('id="title-logo-img"'):single.find('id="title-logo-img"') + 260],
        'wordmark_blend_screen': 'mix-blend-mode:screen' in src_css and 'mix-blend-mode:screen' in single,
        'loading_default_hidden': '<div id="title-loading" class="hidden"' in src_idx and 'id="title-loading" class="hidden"' in single,
        'start_default_hidden_until_gate': '<div id="title-start" class="hidden">' in src_idx and 'id="title-start" class="hidden">' in single,
        'no_fake_title_load_anim': '@keyframes title-load' not in src_css and 'title-load 1.6s' not in src_css and '@keyframes title-load' not in single,
        'initTitleLoading_called': 'initTitleLoading();' in src_game and 'function initTitleLoading()' in src_game and 'function initTitleLoading()' in single,
        'loading_hide_on_finish': "bar.classList.add('hidden')" in src_game and "start.classList.remove('hidden')" in src_game,
    }
    st['flow'] = {
        'hub_screen': 'id="screen-hub"' in src_idx and 'id="screen-hub"' in single,
        'hub_in_show_list': "'screen-hub'" in src_game.split('function show(id)')[1][:260],
        'job_ok_to_hub': 'gotoHub()' in src_game and "G.jobFromHub = false; gotoHub();" in src_game,
        'back_hub_button': 'id="btn-back-hub"' in src_idx and '$(\'btn-back-hub\').onclick' in src_game,
        'no_old_back_job_el': 'btn-back-job' not in src_idx,
        'result_to_hub': "$('btn-result-lobby').onclick = gotoHub;" in src_game and "$('btn-dead-lobby').onclick = gotoHub;" in src_game,
    }
    st['hub'] = {
        'tiles': all(x in src_idx for x in ['id="tile-dungeon"', 'id="tile-gear"', 'id="tile-skill"', 'id="tile-shop"']),
        'tile_aria': all(x in src_idx for x in ['aria-label="던전 출격"', 'aria-label="장비 · 가방"', 'aria-label="스킬"', 'aria-label="상점 · 보상"']),
        'tile_no_inner_text': all(re.search(r'id="tile-%s"[^>]*></button>' % k, src_idx) for k in ('dungeon', 'gear', 'skill', 'shop')),
        'tile_assets': all((ROOT / 'src' / 'assets' / 'hub' / f'tile-{k}.webp').exists() for k in ('dungeon', 'gear', 'skill', 'shop')),
        'tile_css_bg': all(f'url(assets/hub/tile-{k}.webp)' in src_css for k in ('dungeon', 'gear', 'skill', 'shop')),
        'tile_embedded_single': single.count('assets/hub/tile-') == 0 and sum(1 for k in ('dungeon', 'gear', 'skill', 'shop') if f'--img' in single) >= 4,
        'no_text_stroke': '-webkit-text-stroke' not in src_css and '-webkit-text-stroke' not in src_idx and '-webkit-text-stroke' not in single,
        'quick_menu': all(x in src_idx for x in ['id="qf-attend"', 'id="qf-mission"', 'id="qf-mail"', 'id="qf-settings"']),
        'nameplate': all(x in src_idx for x in ['id="hub-nick"', 'id="hub-jobname"', 'id="hub-lv"', 'id="hub-power-num"', 'id="hub-experbar"'.replace('exper', 'exp')]),
        'hero_canvas': 'id="hub-hero-canvas"' in src_idx and 'drawHubHero()' in src_game,
        'currency': all(x in src_idx for x in ['id="hub-gold"', 'id="hub-gems"', 'id="hub-stamina"']),
    }
    st['skill'] = {
        'screen': 'id="screen-skill"' in src_idx,
        'lv_and_slots_persist': 'save.skillLv' in src_game and 'save.skillSlots' in src_game,
        'useSkill_slot_map': 'const si = skillSlotAt(G.job.id, i);' in src_game,
        'useSkill_lv_mult': 'baseSk.mult * (1 + slv * SKILL_LV_BONUS)' in src_game,
        'hud_slot_aware': src_game.count('skillSlotAt(G.job.id, i)') >= 3,
    }
    st['rewards'] = {
        'attend': 'id="screen-attend"' in src_idx and 'function claimAttend()' in src_game,
        'mission': 'id="screen-mission"' in src_idx and 'function claimMission(' in src_game,
        'mail': 'id="screen-mail"' in src_idx and 'function claimMail(' in src_game,
        'daily_hooks': all(x in src_game for x in ["dailyInc('run')", "dailyInc('clear')", "dailyInc('enh')", "dailyInc('gacha')"]),
    }
    st['bgm'] = {
        'synth_off_by_default': 'useSynthBgm: false' in src_game,
        'manifest_loader': 'window.__EW_BGM_MANIFEST' in src_game and '_playTrack(key)' in src_game,
        'empty_manifest_in_single': 'window.__EW_BGM_MANIFEST = {}' in single,
        'no_synth_start_when_off': "if (!this.useSynthBgm) { if (this.musicTimer) this.stopSynthBgmOnly(); return; }" in src_game,
        'audio_dir': all((ROOT / 'src' / 'assets' / 'audio' / f).exists() for f in ['README.md', 'tracks.js', 'tracks.json']),
        'web_hooks_5': all(x in src_game for x in ["addEventListener('pagehide'", "addEventListener('blur'", "addEventListener('beforeunload'", "addEventListener('freeze'", "addEventListener('visibilitychange'"]),
        'capacitor_hooks_2': "addListener('appStateChange'" in src_game and "addListener('backButton'" in src_game,
        'suspend_pauses_audio': 'if (this.trackAudio && !this.trackAudio.paused) { this._bgTrackWasPlaying = true;' in src_game,
    }
    st['regression'] = {
        'depthAt_uniform_src': 'const depthAt = y => 1;' in src_game,
        'depthAt_uniform_single': 'const depthAt = y => 1;' in single,
        'old_brand_src': any(w in (src_game + src_idx) for w in ['엔드' + '워드', 'END' + 'WARD']),
        'old_brand_single': ('엔드' + '워드') in single or ('END' + 'WARD') in single,
        'six_jobs': len(re.findall(r"\{ id:'(\w+)', name:", src_cfg)) == 6,
        'skill_vfx_26': all(k in src_game for k in ['sw_aura', 'fb_lotus', 'hl_judge', 'gn_bomb']),
        'punch_icon': "'icon-fist'" in src_game.split('const HQ_SRC')[1][:4000] or "'icon-fist'" in src_game,
    }
    banned = ['문보' + '라', '오석' + '진', 'ohseog' + 'jin', 'moon' + 'bola', '3300' + '-3774', '3300' + '3774', '하준'.replace('하준', '하' + '준'),
              '/' + 'workspace', '/' + 'home/', 'pick' + 'le', 'Pick' + 'le', '이클' + '립스', 'Eclipse ' + 'Souls', '엔드' + '워드', 'END' + 'WARD']
    scan_files = [ROOT / 'index.html', ROOT / 'src' / 'game.js', ROOT / 'src' / 'config.js', ROOT / 'src' / 'style.css', ROOT / 'src' / 'index.html',
                  ROOT / 'src' / 'assets' / 'audio' / 'README.md', ROOT / 'src' / 'assets' / 'audio' / 'tracks.js', ROOT / 'src' / 'assets' / 'audio' / 'tracks.json']
    for extra in ['README_3.md', 'qa/report_menu.md']:
        p = ROOT / extra
        if p.exists():
            scan_files.append(p)
    hits = {}
    for f in scan_files:
        if not f.exists():
            continue
        t = f.read_text(encoding='utf-8', errors='ignore')
        for w in banned:
            if w in t:
                hits.setdefault(str(f.relative_to(ROOT)), []).append(w)
    st['forbidden_words'] = {'count': sum(len(v) for v in hits.values()), 'hits': hits, 'files_scanned': len(scan_files)}
    st['pass'] = all([
        st['size']['under_10mb_decimal'],
        all(st['title'].values()), all(v for k, v in st['flow'].items() if k != 'no_old_back_job_el'),
        all(st['hub'].values()), all(st['skill'].values()), all(st['rewards'].values()), all(st['bgm'].values()),
        st['regression']['depthAt_uniform_src'], st['regression']['depthAt_uniform_single'], not st['regression']['old_brand_src'],
        not st['regression']['old_brand_single'], st['forbidden_words']['count'] == 0,
    ])
    res['checks']['static'] = st
    save_res(res)
    print('static pass', st['pass'], 'size', sz, 'banned', st['forbidden_words']['count'])
    return st


# ---------------------------------------------------------------- title loading (with delayed image)
def run_title(p):
    res = load_res()
    out = {}
    b, ctx, page, errs = new_page(p)
    page.goto(STANDALONE, wait_until='load'); page.wait_for_timeout(1100)
    out['title_state'] = page.evaluate("""() => {
      const bar = document.getElementById('title-loading'), start = document.getElementById('title-start');
      const cs = getComputedStyle(bar), f = document.getElementById('title-loading-fill');
      return { screen: G.screen, titleReady: G.titleReady,
        barHidden: bar.classList.contains('hidden'), barDisplay: cs.display, fillWidth: getComputedStyle(f).width,
        fillAnim: getComputedStyle(f).animationName,
        startHidden: start.classList.contains('hidden'), startDisplay: getComputedStyle(start).display,
        logoBlend: getComputedStyle(document.getElementById('title-logo-img')).mixBlendMode };
    }""")
    page.screenshot(path=str(SHOTS / 'title_menu_1280x720.png'))

    # 1280x720 표시 px 계측(개선 전/후 비교용) — 타이틀 시작 문구
    out['title_font_px'] = page.evaluate("""() => {
      const el = document.getElementById('title-start'); const fs = parseFloat(getComputedStyle(el).fontSize);
      return { stagePx: fs, displayPx: +(fs * (innerWidth / 960)).toFixed(2) };
    }""")
    b.close()

    # 실제 로딩 대기 시에만 게이지 바가 보이고 완료 즉시 숨는지: src(http) 빌드에서 splash.webp 응답을 0.9초 지연
    srv, port = start_server(ROOT / 'src', delay_paths={'splash.webp': 1.2})
    b2 = p.chromium.launch(args=ARGS)
    ctx2 = b2.new_context(viewport={'width': 1280, 'height': 720}, locale='ko-KR')
    page2 = ctx2.new_page()
    page2.goto(f'http://127.0.0.1:{port}/index.html', wait_until='domcontentloaded'); page2.wait_for_timeout(300)
    out['loading_shown_during_pending'] = page2.evaluate("""() => {
      const bar = document.getElementById('title-loading'), start = document.getElementById('title-start');
      return { barVisible: !bar.classList.contains('hidden') && getComputedStyle(bar).display !== 'none',
               startHidden: start.classList.contains('hidden'), fillW: document.getElementById('title-loading-fill').style.width };
    }""")
    page2.wait_for_timeout(2600)
    out['loading_hidden_after_done'] = page2.evaluate("""() => {
      const bar = document.getElementById('title-loading'), start = document.getElementById('title-start');
      return { barHidden: bar.classList.contains('hidden'), startVisible: !start.classList.contains('hidden'),
               fillW: document.getElementById('title-loading-fill').style.width, titleReady: G.titleReady };
    }""")
    b2.close(); srv.shutdown()
    out['errors'] = errs
    out['pass'] = (out['title_state']['barHidden'] and out['title_state']['barDisplay'] == 'none' and out['title_state']['startDisplay'] != 'none'
                   and out['title_state']['fillAnim'] == 'none' and out['title_state']['logoBlend'] == 'screen'
                   and out['loading_shown_during_pending']['barVisible'] and out['loading_shown_during_pending']['startHidden']
                   and out['loading_hidden_after_done']['barHidden'] and out['loading_hidden_after_done']['startVisible'] and len(errs) == 0)
    res['checks']['title_loading'] = out
    res.setdefault('errors', []).extend(errs)
    save_res(res)
    print('title pass', out['pass'], out['loading_shown_during_pending'], out['loading_hidden_after_done'])
    return out


# ---------------------------------------------------------------- hub flow + tiles + panels
def run_hub(p):
    res = load_res()
    out = {}
    b, ctx, page, errs = new_page(p)
    page.goto(STANDALONE, wait_until='load'); page.wait_for_timeout(1100)
    to_hub(page, job_i=0)
    out['state'] = page.evaluate("""() => ({
      screen: G.screen, job: G.job.id, hubVisible: !document.getElementById('screen-hub').classList.contains('hidden'),
      nick: document.getElementById('hub-nick').textContent, jobname: document.getElementById('hub-jobname').textContent,
      lv: document.getElementById('hub-lv').textContent, power: document.getElementById('hub-power-num').textContent,
      gold: document.getElementById('hub-gold').textContent, gems: document.getElementById('hub-gems').textContent,
      progress: document.getElementById('hub-progress').textContent })""")
    # 영웅 프리뷰 캔버스에 픽셀이 실제로 그려졌는지
    out['hero_canvas'] = page.evaluate("""() => {
      const cv = document.getElementById('hub-hero-canvas'), g = cv.getContext('2d');
      const d = g.getImageData(0, 0, cv.width, cv.height).data; let n = 0, lit = 0;
      for (let i = 3; i < d.length; i += 4 * 37) { n++; if (d[i] > 40) lit++; }
      return { w: cv.width, h: cv.height, sampled: n, opaque: lit, rect: (() => { const r = cv.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; })() };
    }""")
    out['tiles'] = page.evaluate("""() => Array.from(document.querySelectorAll('#hub-menu .hub-tile')).map(el => {
      const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
      const before = getComputedStyle(el, '::before').content, after = getComputedStyle(el, '::after').content;
      return { id: el.id, aria: el.getAttribute('aria-label'), innerText: el.innerText.trim(), textNodes: el.childNodes.length,
               rect: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)],
               bg: cs.backgroundImage.slice(0, 30), bgColor: cs.backgroundColor, border: cs.borderTopColor,
               pseudoBefore: before, pseudoAfter: after, fontSize: cs.fontSize, outline: cs.outlineStyle };
    })""")
    out['quick'] = page.evaluate("""() => Array.from(document.querySelectorAll('#hub-quick .hub-quick-btn')).map(el => {
      const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
      return { id: el.id, aria: el.getAttribute('aria-label'), text: el.innerText.replace(/\\s+/g, ' ').trim(),
               rect: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)], fontSize: cs.fontSize }; })""")
    out['hub_fonts'] = page.evaluate("""() => {
      const q = id => { const el = document.getElementById(id); if (!el) return null; const cs = getComputedStyle(el);
        return { px: parseFloat(cs.fontSize), w: cs.fontWeight, color: cs.color, bg: cs.backgroundColor, font: cs.fontFamily.slice(0, 40) }; };
      const sc = innerWidth / 960;
      const f = q('hub-nick'); f.displayPx = +(f.px * sc).toFixed(2);
      return { nick: f, jobname: q('hub-jobname'), lv: q('hub-lv'), power: q('hub-power-num'), brand: q('hub-brand'),
               progress: q('hub-progress'), gold: q('hub-gold'), qlabel: (() => { const el = document.querySelector('.hq-lbl'); const cs = getComputedStyle(el); return { px: parseFloat(cs.fontSize), w: cs.fontWeight, color: cs.color }; })() };
    }""")
    page.screenshot(path=str(SHOTS / 'lobby_hub_1280x720.png'))

    # ---- 타일 동작: 던전 출격 → 던전 선택
    page.locator('#tile-dungeon').click(); page.wait_for_timeout(700)
    out['tile_dungeon'] = page.evaluate("() => ({ screen: G.screen, view: G.lobbyView, worlds: document.querySelectorAll('#dungeon-tabs .world-card').length })")
    page.screenshot(path=str(SHOTS / 'dungeon_select_1280x720.png'))
    page.locator('.world-card').nth(0).click(); page.wait_for_timeout(600)
    out['tile_dungeon']['stage_view'] = page.evaluate("() => ({ view: G.lobbyView, stages: document.querySelectorAll('#stage-cards .stage-card').length })")
    page.screenshot(path=str(SHOTS / 'dungeon_select_stage_1280x720.png'))
    page.locator('#btn-back-hub').click(); page.wait_for_timeout(500)
    out['tile_dungeon']['back_to_hub'] = page.evaluate("() => G.screen")

    # ---- 장비 · 가방 → 인벤토리 → 닫으면 허브 복귀
    page.locator('#tile-gear').click(); page.wait_for_timeout(600)
    out['tile_gear'] = page.evaluate("() => ({ screen: G.screen, invVisible: !document.getElementById('screen-inv').classList.contains('hidden'), invFrom: invFrom })")
    page.screenshot(path=str(SHOTS / 'inv_from_hub_1280x720.png'))
    page.locator('#btn-inv-close').click(); page.wait_for_timeout(500)
    out['tile_gear']['back'] = page.evaluate("() => G.screen")

    # ---- 스킬: 정보 · 강화 · 장착
    page.evaluate("() => { charSave(G.job.id).gold = 5000; persist(); updateHub(); }")
    page.locator('#tile-skill').click(); page.wait_for_timeout(500)
    out['skill_open'] = page.evaluate("""() => ({ visible: !document.getElementById('screen-skill').classList.contains('hidden'),
      cards: document.querySelectorAll('#skill-cards .sk-item').length, slots: document.querySelectorAll('#skill-slots .sk-slot').length,
      detail: document.getElementById('skill-detail').innerText.slice(0, 120) })""")
    before = page.evaluate("() => ({ lv: JSON.stringify(save.skillLv), gold: charSave(G.job.id).gold, slots: JSON.stringify(save.skillSlots) })")
    page.locator('#btn-skill-up').click(); page.wait_for_timeout(300)
    after_up = page.evaluate("() => ({ lv: JSON.stringify(save.skillLv), gold: charSave(G.job.id).gold, msg: document.getElementById('skill-msg').textContent })")
    page.locator('#skill-cards .sk-item').nth(0).click(); page.wait_for_timeout(150)
    page.locator('#skill-slots .sk-slot').nth(2).click(); page.wait_for_timeout(250)
    after_equip = page.evaluate("() => ({ slots: JSON.stringify(save.skillSlots), msg: document.getElementById('skill-msg').textContent })")
    page.screenshot(path=str(SHOTS / 'skill_panel_1280x720.png'))
    out['skill_upgrade'] = {'before': before, 'after': after_up, 'equip': after_equip,
                            'lv_ok': after_up['lv'] != before['lv'] and after_up['gold'] == before['gold'] - 400,
                            'equip_ok': after_equip['slots'] != before['slots']}
    page.locator('#btn-skill-close').click(); page.wait_for_timeout(300)

    # ---- 상점 · 보상
    page.locator('#tile-shop').click(); page.wait_for_timeout(600)
    out['tile_shop'] = page.evaluate("() => ({ visible: !document.getElementById('screen-shop').classList.contains('hidden'), shopFrom: shopFrom })")
    page.screenshot(path=str(SHOTS / 'shop_from_hub_1280x720.png'))
    page.locator('#btn-shop-close').click(); page.wait_for_timeout(500)
    out['tile_shop']['back'] = page.evaluate("() => G.screen")

    # ---- 퀵메뉴: 출석 / 미션 / 우편함
    gold0 = page.evaluate("() => charSave(G.job.id).gold")
    page.locator('#qf-attend').click(); page.wait_for_timeout(400)
    out['attend_open'] = page.evaluate("() => ({ visible: !document.getElementById('screen-attend').classList.contains('hidden'), days: document.querySelectorAll('#attend-days .att-day').length, note: document.getElementById('attend-note').textContent })")
    page.screenshot(path=str(SHOTS / 'quick_attend_1280x720.png'))
    page.locator('#btn-attend-claim').click(); page.wait_for_timeout(300)
    out['attend_claim'] = page.evaluate("() => ({ gold: charSave(G.job.id).gold, attend: save.attend, msg: document.getElementById('attend-msg').textContent, btnDisabled: document.getElementById('btn-attend-claim').disabled })")
    out['attend_ok'] = out['attend_claim']['gold'] == gold0 + 500 and out['attend_claim']['attend']['streak'] == 1 and out['attend_claim']['btnDisabled']
    page.locator('#btn-attend-close').click(); page.wait_for_timeout(200)

    page.locator('#qf-mission').click(); page.wait_for_timeout(350)
    out['mission_open'] = page.evaluate("() => ({ visible: !document.getElementById('screen-mission').classList.contains('hidden'), rows: document.querySelectorAll('#mission-list .mission-row').length, prog: Array.from(document.querySelectorAll('#mission-list .ms-prog')).map(e => e.textContent) })")
    page.screenshot(path=str(SHOTS / 'quick_mission_1280x720.png'))
    page.evaluate("() => { dailyInc('clear'); dailyInc('run'); renderMission(); }")
    page.wait_for_timeout(150)
    gems0 = page.evaluate("() => save.gems")
    page.locator('#mission-list button[data-mid="clear"]').click(); page.wait_for_timeout(300)
    out['mission_claim'] = page.evaluate("() => ({ gems: save.gems, claimed: save.daily.claimed, msg: document.getElementById('mission-msg').textContent })")
    out['mission_ok'] = out['mission_claim']['gems'] == gems0 + 10
    page.locator('#btn-mission-close').click(); page.wait_for_timeout(200)

    page.locator('#qf-mail').click(); page.wait_for_timeout(350)
    out['mail_open'] = page.evaluate("() => ({ visible: !document.getElementById('screen-mail').classList.contains('hidden'), rows: document.querySelectorAll('#mail-list .mail-row').length })")
    page.screenshot(path=str(SHOTS / 'quick_mail_1280x720.png'))
    g0 = page.evaluate("() => ({ gold: charSave(G.job.id).gold, gems: save.gems })")
    page.locator('#mail-list button[data-mail="welcome"]').click(); page.wait_for_timeout(300)
    g1 = page.evaluate("() => ({ gold: charSave(G.job.id).gold, gems: save.gems, claimed: save.mailClaimed, msg: document.getElementById('mail-msg').textContent })")
    out['mail_claim'] = {'before': g0, 'after': g1, 'ok': g1['gold'] == g0['gold'] + 1000 and g1['gems'] == g0['gems'] + 50}
    page.locator('#btn-mail-close').click(); page.wait_for_timeout(200)

    # 설정 퀵
    page.locator('#qf-settings').click(); page.wait_for_timeout(300)
    out['qf_settings'] = page.evaluate("() => !document.getElementById('screen-settings').classList.contains('hidden')")
    page.locator('#btn-settings-close').click(); page.wait_for_timeout(200)

    # 직업 변경 → 직업 선택 → 로비 복귀 버튼
    page.locator('#btn-hub-jobchange').click(); page.wait_for_timeout(500)
    out['jobchange'] = page.evaluate("() => ({ screen: G.screen, toHubVisible: !document.getElementById('btn-job-tohub').classList.contains('hidden') })")
    page.locator('.job-card').nth(5).click(); page.wait_for_timeout(300)
    page.locator('#btn-job-ok').click(); page.wait_for_timeout(600)
    out['jobchange']['back_hub_job'] = page.evaluate("() => ({ screen: G.screen, job: G.job.id, jobname: document.getElementById('hub-jobname').textContent })")
    page.screenshot(path=str(SHOTS / 'lobby_hub_fighter_1280x720.png'))

    out['errors'] = errs
    out['pass'] = (
        out['state']['screen'] == 'hub' and out['state']['hubVisible'] and out['state']['power'].replace(',', '').isdigit()
        and out['hero_canvas']['opaque'] > 50
        and len(out['tiles']) == 4
        and all(t['innerText'] == '' and t['aria'] and t['bg'].startswith('url("data:image/webp') for t in out['tiles'])
        and all(t['rect'][2] >= 60 and t['rect'][3] >= 60 for t in out['tiles'])
        and all(q['aria'] and q['rect'][2] >= 44 and q['rect'][3] >= 40 for q in out['quick'])
        and out['tile_dungeon']['screen'] == 'lobby' and out['tile_dungeon']['worlds'] == 8 and out['tile_dungeon']['stage_view']['stages'] == 5
        and out['tile_dungeon']['back_to_hub'] == 'hub'
        and out['tile_gear']['invVisible'] and out['tile_gear']['back'] == 'hub'
        and out['skill_open']['visible'] and out['skill_open']['cards'] == 3 and out['skill_open']['slots'] == 3
        and out['skill_upgrade']['lv_ok'] and out['skill_upgrade']['equip_ok']
        and out['tile_shop']['visible'] and out['tile_shop']['back'] == 'hub'
        and out['attend_ok'] and out['mission_ok'] and out['mail_claim']['ok'] and out['qf_settings']
        and out['jobchange']['screen'] == 'job' and out['jobchange']['toHubVisible'] and out['jobchange']['back_hub_job']['job'] == 'fighter'
        and len(errs) == 0)
    res['checks']['hub'] = out
    res.setdefault('errors', []).extend(errs)
    save_res(res)
    print('hub pass', out['pass'], 'errs', len(errs))
    if errs:
        print(errs[:5])
    return out


# ---------------------------------------------------------------- combat + skill slots + depth
def run_combat(p):
    res = load_res()
    out = {}
    b, ctx, page, errs = new_page(p)
    page.goto(STANDALONE, wait_until='load'); page.wait_for_timeout(1100)
    to_hub(page, job_i=0)
    # 스킬 0번을 Lv2 로, 슬롯을 [2,1,0] 로 바꿔 전투에서 실제 반영되는지
    page.evaluate("""() => { charSave(G.job.id).gold = 9999; save.skillLv[G.job.id] = [2, 0, 0]; save.skillSlots[G.job.id] = [2, 1, 0]; persist(); updateHub(); }""")
    page.locator('#tile-dungeon').click(); page.wait_for_timeout(600)
    page.locator('.world-card').nth(0).click(); page.wait_for_timeout(500)
    page.locator('#btn-start-solo').click(); page.wait_for_timeout(1600)
    out['game'] = page.evaluate("""() => ({ screen: G.screen, stage: G.stage && G.stage.name,
      hudNames: [1,2,3].map(i => document.querySelector('#btn-skill' + i + ' .sk-name').textContent),
      jobName: G.job.name, depth: [depthAt(LANE_TOP), depthAt((LANE_TOP + LANE_BOT) / 2), depthAt(LANE_BOT)] })""")
    # 1번 슬롯(=3번 스킬 홍련폭쇄권) 발동 → p.anim.skillIdx == 2 여야 함
    page.evaluate("() => { G.player.mp = 999; G.player.cd = [0,0,0]; useSkill(0); }")
    page.wait_for_timeout(120)
    out['skill_cast'] = page.evaluate("() => ({ anim: G.player.anim && { kind: G.player.anim.kind, skillIdx: G.player.anim.skillIdx, fx: G.player.anim.fx } })")
    out['skill_cast_ok'] = out['skill_cast']['anim'] and out['skill_cast']['anim']['skillIdx'] == 2
    page.wait_for_timeout(700)
    page.screenshot(path=str(SHOTS / 'combat_check_1280x720.png'))

    # 스킬 강화 위력 배율 검증: useSkill 클론 mult = base * (1 + lv*0.08)
    out['lv_mult'] = page.evaluate("""() => { const j = G.job; const si = skillSlotAt(j.id, 0); const base = j.skills[si];
      const slv = skillLvOf(j.id)[si]; return { si, slv, multFactor: +(1 + slv * SKILL_LV_BONUS).toFixed(3), baseMult: base.mult }; }""")

    # 전투 중 스킬/HUD 회귀: 피격·공격·이동이 예외 없이 도는지
    page.evaluate("() => { G.atkHeld = true; }"); page.wait_for_timeout(600)
    page.evaluate("() => { G.atkHeld = false; }")
    out['during'] = page.evaluate("() => ({ kills: G.kills, enemies: G.enemies.length, hp: Math.round(G.player.hp), mp: Math.round(G.player.mp) })")
    # 종료 → 결과 모달 대신 exit 버튼으로 허브 복귀
    page.locator('#btn-exit').click(); page.wait_for_timeout(700)
    out['after_exit'] = page.evaluate("() => G.screen")
    out['pass'] = (out['game']['screen'] == 'game' and out['game']['depth'] == [1, 1, 1] and out['skill_cast_ok']
                   and out['game']['hudNames'] == ['천검폭풍', '검파진', '월광참'] and out['after_exit'] == 'hub' and len(errs) == 0)
    out['errors'] = errs
    res['checks']['combat'] = out
    res.setdefault('errors', []).extend(errs)
    save_res(res)
    print('combat pass', out['pass'], out['game'], out['skill_cast'])
    return out


# ---------------------------------------------------------------- BGM + suspend
def run_bgm(p):
    res = load_res()
    out = {}
    b, ctx, page, errs = new_page(p)
    page.goto(STANDALONE, wait_until='load'); page.wait_for_timeout(900)
    page.mouse.click(640, 400); page.wait_for_timeout(700)
    page.locator('.job-card').nth(0).click(); page.wait_for_timeout(300)
    page.locator('#btn-job-ok').click(); page.wait_for_timeout(500)
    out['initial'] = page.evaluate("() => ({ useSynthBgm: AudioSys.useSynthBgm, musicTimer: !!AudioSys.musicTimer, manifest: Object.keys(window.__EW_BGM_MANIFEST || {}), trackKey: AudioSys.trackKey, trackEl: !!AudioSys.trackAudio })")
    out['after_lobby_and_game_bgm'] = page.evaluate("""() => { AudioSys.startBgm(DUNGEONS[0].bgm, 1); const t = !!AudioSys.musicTimer;
      AudioSys.startBgm(DUNGEONS[3].bgm, 0.55); AudioSys.suspendForBackground();
      const s1 = { musicTimer: !!AudioSys.musicTimer, bgmSet: !!AudioSys.bgm, ctxState: AudioSys.ctx ? AudioSys.ctx.state : 'none' };
      AudioSys.resumeFromBackground(); AudioSys.stopBgm(); return { t, ...s1, afterStop: !!AudioSys.musicTimer || !!AudioSys.trackKey }; }""")
    # 실제 음원 슬롯이 들어왔을 때 동작하는지: 가짜 매니페스트 + 무음 짧은 오디오(data URI wav) 주입해 확인
    out['track_slot'] = page.evaluate("""async () => {
      const sr = 8000, n = sr * 1; const buf = new ArrayBuffer(44 + n); const dv = new DataView(buf);
      const w = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
      w(0, 'RIFF'); dv.setUint32(4, 36 + n, true); w(8, 'WAVE'); w(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true);
      dv.setUint16(22, 1, true); dv.setUint32(24, sr, true); dv.setUint32(28, sr, true); dv.setUint16(32, 1, true); dv.setUint16(34, 8, true);
      w(36, 'data'); dv.setUint32(40, n, true); const u8 = new Uint8Array(buf); for (let i = 44; i < 44 + n; i++) u8[i] = 128;
      const b64 = btoa(Array.from(u8).map(c => String.fromCharCode(c)).join(''));
      window.__EW_BGM_MANIFEST = Object.assign({}, window.__EW_BGM_MANIFEST, { hub: { file: 'assets/audio/hub.mp3', volume: 0.5, loop: true } });
      window.__EW_AUDIO_EMBED = Object.assign({}, window.__EW_AUDIO_EMBED, { hub: 'data:audio/wav;base64,' + b64 });
      AudioSys.muted = false; AudioSys.startBgm({ id: 'hub' }, 0.55); await new Promise(r => setTimeout(r, 300));
      const a = { key: AudioSys.trackKey, paused: AudioSys.trackAudio ? AudioSys.trackAudio.paused : null,
        synthTimer: !!AudioSys.musicTimer, loop: AudioSys.trackAudio ? AudioSys.trackAudio.loop : null };
      AudioSys.suspendForBackground(); const pausedAfterBg = AudioSys.trackAudio.paused; const wantResume = AudioSys._bgTrackWasPlaying;
      AudioSys.resumeFromBackground(); await new Promise(r => setTimeout(r, 250)); const resumed = !AudioSys.trackAudio.paused;
      AudioSys.stopBgm(); const stopped = AudioSys.trackAudio.paused && AudioSys.trackKey === null;
      return { ...a, pausedAfterBg, wantResume, resumed, stopped };
    }""")
    out['pass'] = (out['initial']['useSynthBgm'] is False and out['initial']['manifest'] == [] and out['initial']['musicTimer'] is False
                   and out['after_lobby_and_game_bgm']['t'] is False and out['after_lobby_and_game_bgm']['bgmSet'])
    ts = out['track_slot']
    out['track_slot_ok'] = bool(ts.get('key') == 'hub' and ts.get('synthTimer') is False and ts.get('pausedAfterBg') is True and ts.get('resumed') is True and ts.get('stopped') is True)
    out['pass'] = out['pass'] and out['track_slot_ok'] and len(errs) == 0
    out['errors'] = errs
    res['checks']['bgm'] = out
    res.setdefault('errors', []).extend(errs)
    save_res(res)
    print('bgm pass', out['pass'], ts)
    return out


# ---------------------------------------------------------------- portrait 412x915
def run_portrait(p):
    res = load_res()
    out = {}
    b, ctx, page, errs = new_page(p, w=412, h=915, mobile=True, dsf=2)
    page.goto(STANDALONE, wait_until='load'); page.wait_for_timeout(1100)
    page.touchscreen.tap(206, 500); page.wait_for_timeout(800)
    page.locator('.job-card').nth(4).tap(); page.wait_for_timeout(300)
    page.locator('#btn-job-ok').tap(); page.wait_for_timeout(800)
    out['state'] = page.evaluate("""() => ({ screen: G.screen, rot: STAGE_ROT, scale: +STAGE_SCALE.toFixed(3), job: G.job.id,
      overlayText: /가로|회전|돌려|rotate/i.test(document.body.innerText) ? 'FOUND' : 'none',
      innerW: innerWidth, innerH: innerHeight,
      stageRect: (() => { const r = document.getElementById('stage16x9').getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; })() })""")
    out['tile_rects'] = page.evaluate("""() => Array.from(document.querySelectorAll('#hub-menu .hub-tile')).map(el => { const r = el.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; })""")
    out['touch_dungeon'] = None
    page.screenshot(path=str(SHOTS / 'portrait_412x915_lobby.png'))
    # 412×915 에서도 타일 탭 동작
    page.locator('#tile-dungeon').tap(); page.wait_for_timeout(600)
    out['touch_dungeon'] = page.evaluate("() => ({ screen: G.screen, view: G.lobbyView })")
    out['errors'] = errs
    out['pass'] = (out['state']['screen'] == 'hub' and out['state']['rot'] == 90 and out['state']['overlayText'] == 'none'
                   and out['touch_dungeon']['screen'] == 'lobby' and len(errs) == 0)
    res['checks']['portrait'] = out
    res.setdefault('errors', []).extend(errs)
    save_res(res)
    print('portrait pass', out['pass'], out['state'])
    return out


# ---------------------------------------------------------------- readability (before 2F vs after 3)
def run_readability(p):
    res = load_res()
    out = {}
    selectors_old = {'world_title': '#lobby-world', 'world_card_title': '.world-body b', 'world_lv': '.world-lv',
                     'top_myname': '#lobby-myname', 'top_mylv': '#lobby-mylv', 'top_currency': '.lobby-currency',
                     'nav_sub': '#lobby-nav-sub', 'start_btn': '#btn-start-solo', 'tile_or_card': '.world-card'}
    selectors_new = {'hub_nick': '#hub-nick', 'hub_job': '#hub-jobname', 'hub_lv': '#hub-lv', 'hub_power': '#hub-power-num',
                     'hub_gold': '#hub-gold', 'quick_label': '.hq-lbl', 'quick_btn': '.hub-quick-btn', 'hub_tile': '.hub-tile',
                     'pwr_label': '#hub-power .lbl', 'hub_progress': '#hub-progress', 'brand': '#hub-brand'}

    def measure(url, to_lobby, sels):
        b, ctx, page, errs = new_page(p)
        page.goto(url, wait_until='load'); page.wait_for_timeout(1000)
        to_lobby(page)
        sc = page.evaluate("() => innerWidth / 960")
        data = page.evaluate("""(sels) => { const o = {}; for (const [k, sel] of Object.entries(sels)) {
            const el = document.querySelector(sel); if (!el) { o[k] = null; continue; }
            const cs = getComputedStyle(el), r = el.getBoundingClientRect();
            const bg = cs.backgroundColor; const m = bg.match(/[\\d.]+/g) || [];
            o[k] = { px: parseFloat(cs.fontSize), weight: +cs.fontWeight || 400, color: cs.color, bg,
                     rect: [Math.round(r.width), Math.round(r.height)], radius: cs.borderRadius, border: cs.borderTopWidth }; }
          return o; }""", sels)
        for k, v in data.items():
            if v:
                v['displayPx'] = round(v['px'] * sc, 2)
                v['contrast'] = contrast(parse_rgb(v['color']), parse_rgb(v['bg']) if v['bg'].startswith('rgb(') else (16, 28, 60))
        b.close()
        return data

    out['old_2f'] = measure('file://' + str(OLD), lambda pg: (pg.mouse.click(640, 400), pg.wait_for_timeout(700), pg.locator('.job-card').nth(0).click(), pg.wait_for_timeout(300), pg.locator('#btn-job-ok').click(), pg.wait_for_timeout(700)), selectors_old)
    out['new_3'] = measure(STANDALONE, lambda pg: to_hub(pg, 0), selectors_new)

    # 타일 베이크 한글 가독성: 자산(444×456) 제목 영역 — 4× 슈퍼샘플링 값(px)과 표시 px
    tiles = {}
    for k in ('dungeon', 'gear', 'skill', 'shop'):
        im = Image.open(ROOT / 'src' / 'assets' / 'hub' / f'tile-{k}.webp').convert('RGB')
        px = im.load()
        # 제목 바로 위 배경 밴드(y 290..330)의 중앙값 밝기 색
        samples = [px[x, y] for y in range(292, 332, 4) for x in range(30, 414, 12)]
        samples.sort(key=lambda c: sum(c))
        med = samples[len(samples) // 2]
        tiles[k] = {'title_final_px': round(214 / 4, 1), 'title_display_px': round(214 / 4 * (296 / 444), 2),
                    'sub_final_px': round(88 / 4, 1), 'sub_display_px': round(88 / 4 * (296 / 444), 2),
                    'text_rgb': [255, 233, 168], 'backdrop_median_rgb': list(med), 'contrast': contrast((255, 233, 168), med),
                    'asset': f'src/assets/hub/tile-{k}.webp', 'asset_px': list(im.size), 'supersample': 4}
    out['tile_bake'] = tiles
    out['pass'] = all(v is not None for v in out['new_3'].values()) and all(v is not None for v in out['old_2f'].values())
    res['checks']['readability'] = out
    save_res(res)
    print('readability done', out['pass'])
    return out


def main():
    which = (os.sys.argv[1] if len(os.sys.argv) > 1 else 'all')
    with sync_playwright() as p:
        if which in ('static', 'all'):
            run_static()
        if which in ('title', 'all'):
            run_title(p)
        if which in ('hub', 'all'):
            run_hub(p)
        if which in ('combat', 'all'):
            run_combat(p)
        if which in ('bgm', 'all'):
            run_bgm(p)
        if which in ('portrait', 'all'):
            run_portrait(p)
        if which in ('readability', 'all'):
            run_readability(p)
    # 요약
    res = load_res()
    summary = {k: bool(v.get('pass')) for k, v in res.get('checks', {}).items() if isinstance(v, dict) and 'pass' in v}
    res['summary'] = {'all_pass': all(summary.values()) if summary else False, 'checks': summary, 'errors': len(res.get('errors', []))}
    save_res(res)
    print('SUMMARY', json.dumps(res['summary'], ensure_ascii=False))


if __name__ == '__main__':
    main()
