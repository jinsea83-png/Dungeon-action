#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""던전 블레이즈 v3.0.5 — 실악기 MP3 SFX 12종 + 타격감(히트스톱·슬로우모션·화면 흔들림) + 보스전 연출 QA.

사용: python3 qa/_scripts/qa_v305_sfx.py all
결과: qa/qa_results_v305.json · qa/screenshots/v305_*.png
"""
import functools
import hashlib
import http.server
import json
import os
import pathlib
import re
import socketserver
import subprocess
import sys
import tempfile
import threading
import time
import zipfile

os.environ['LD_LIBRARY_PATH'] = '/workspace/work/chromium_libs:/workspace/work/mock/libs/usr/lib/x86_64-linux-gnu'
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
QA = ROOT / 'qa'
SHOTS = QA / 'screenshots'
SHOTS.mkdir(parents=True, exist_ok=True)
RES = QA / 'qa_results_v305.json'
BASE_ZIP = ROOT.parent.parent / 'dungeon-blaze-305-base' / 'main.zip'
ARGS = ['--no-sandbox', '--disable-gpu', '--disable-accelerated-2d-canvas', '--autoplay-policy=no-user-gesture-required']
SLOTS = ['ui_click', 'ui_confirm', 'attack_swing', 'hit_light', 'hit_heavy', 'skill_cast', 'jump_dodge',
         'player_hurt', 'enemy_ko', 'coin_drop', 'boss_roar', 'stage_clear']
TRIGGERS = {'ui_click': 'click', 'ui_confirm': 'equip', 'attack_swing': 'swing', 'hit_light': 'hit',
            'hit_heavy': 'crit', 'skill_cast': 'magic', 'jump_dodge': 'dash', 'player_hurt': 'hurt',
            'enemy_ko': 'die', 'coin_drop': 'pickup', 'boss_roar': 'roar', 'stage_clear': 'clear'}
# 기대값(빌드 시점 실측): 파일명 → (바이트, 길이 s)
EXPECT = {'ui_click': (3974, 0.175), 'ui_confirm': (8574, 0.450), 'attack_swing': (6904, 0.341),
          'hit_light': (6483, 0.320), 'hit_heavy': (8573, 0.465), 'skill_cast': (15261, 0.870),
          'jump_dodge': (7320, 0.380), 'player_hurt': (8575, 0.445), 'enemy_ko': (8572, 0.460),
          'coin_drop': (8574, 0.470), 'boss_roar': (28636, 1.720), 'stage_clear': (47446, 2.880)}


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


def load_res():
    if RES.exists():
        try:
            return json.loads(RES.read_text(encoding='utf-8'))
        except Exception:
            pass
    return {'checks': {}, 'errors': []}


def save_res(res):
    RES.write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding='utf-8')


def new_page(p, w=1280, h=720, init_script=None):
    b = p.chromium.launch(args=ARGS)
    ctx = b.new_context(viewport={'width': w, 'height': h}, locale='ko-KR')
    if init_script:
        ctx.add_init_script(init_script)
    page = ctx.new_page()
    errs = []
    page.on('console', lambda m: errs.append('console.error: ' + m.text) if (m.type == 'error' and 'Failed to load resource' not in m.text) else None)
    page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    return b, ctx, page, errs


def to_hub(page):
    page.mouse.click(640, 400); page.wait_for_timeout(800)
    page.locator('.job-card').nth(0).click(); page.wait_for_timeout(350)
    page.locator('#btn-job-ok').click(); page.wait_for_timeout(800)


def sha256(path):
    return hashlib.sha256(pathlib.Path(path).read_bytes()).hexdigest()


# ---------------------------------------------------------------- static
def run_static():
    res = load_res()
    out = {}
    single = (ROOT / 'index.html').read_text(encoding='utf-8')
    src_game = (ROOT / 'src' / 'game.js').read_text(encoding='utf-8')
    src_css = (ROOT / 'src' / 'style.css').read_text(encoding='utf-8')
    src_idx = (ROOT / 'src' / 'index.html').read_text(encoding='utf-8')
    sz = (ROOT / 'index.html').stat().st_size
    out['size'] = {'index_bytes': sz, 'index_mib': round(sz / 1048576, 2), 'under_10m_decimal': sz <= 10_000_000,
                   'headroom_bytes': 10_000_000 - sz}
    m = re.search(r'window\.__EW_SFX_MANIFEST = (\{.*?\});', single, re.S)
    man = json.loads(m.group(1)) if m else None
    out['manifest_keys'] = sorted(man.keys()) if man else None
    out['manifest_files_ok'] = bool(man) and all(man[k]['file'] == f'assets/audio/sfx/sfx_{k}.mp3' for k in SLOTS)
    out['manifest_volumes_ok'] = bool(man) and all(0.4 <= man[k]['volume'] <= 1.0 for k in SLOTS)
    out['no_audio_inline'] = ('data:audio/' not in single) and ('window.__EW_AUDIO_EMBED = {' not in single)
    out['src_sfx_files'] = {k: (ROOT / 'src' / 'assets' / 'audio' / 'sfx' / f'sfx_{k}.mp3').exists()
                            for k in SLOTS}
    out['src_sfx_all_12'] = all(out['src_sfx_files'].values())
    out['src_sfx_bytes_ok'] = out['src_sfx_all_12'] and all(
        (ROOT / 'src' / 'assets' / 'audio' / 'sfx' / f'sfx_{k}.mp3').stat().st_size == EXPECT[k][0] for k in SLOTS)
    out['code'] = {
        'useSynthSfx_false': 'useSynthSfx: false' in src_game and 'useSynthSfx: false' in single,
        'alias_12_slots': all(f"'{k}'" in src_game.split('const SFX_ALIAS = {')[1].split('};')[0] for k in SLOTS),
        'playSfxFile': '_playSfxFile(slot)' in src_game and 'window.__EW_SFX_MANIFEST' in src_game,
        'activeSfx_set': 'activeSfx: new Set()' in src_game and 'const set = this.activeSfx; set.add(a);' in src_game,
        'stopAllSfx': 'stopAllSfx()' in src_game,
        'stopAllAudio': 'stopAllAudio()' in src_game and 'stopAllAudio()' in single,
        'suspend_stops_sfx': 'this.stopAllSfx();   // v3.0.5' in src_game,
        'backButton_stopAllAudio': "backButton', () => { AudioSys.stopAllAudio(); }" in src_game,
        'hitstop_helper': 'function hitstop(sec)' in src_game and 'HITSTOP_MAX' in src_game,
        'hitstop_normal_30ms': "heavy ? 0.065 : 0.03" in src_game,
        'boss_slowmo': 'function bossSlowmo(sec)' in src_game and 'bossSlowmo(0.45)' in src_game,
        'slowmo_in_update': 'if (G.slowmo > 0)' in src_game and 'G.slowScale || 0.35' in src_game,
        'shake_cap': 'const SHAKE_CAP = 16;' in src_game and 'Math.min(G.shake, SHAKE_CAP)' in src_game,
        'shake_toggle_save': 'screenShake: true' in src_game and 'save.screenShake !== false' in src_game,
        'shake_toggle_ui': 'btn-shake-toggle' in src_idx and 'btn-shake-toggle' in src_game and '#btn-shake-toggle' in src_css,
        'boss_warn': 'showBossWarn(' in src_game and 'id="boss-warn"' in src_idx and '#boss-warn' in src_css,
        'boss_hp_text': 'id="boss-hp"' in src_idx and 'updateBossBar(e)' in src_game,
        'boss_rage': "classList.toggle('rage'" in src_game and '#boss-bar.rage' in src_css,
        'drawBossDanger': 'function drawBossDanger()' in src_game and 'drawBossDanger();' in src_game,
        'hq_extra_dedupe': 'cssVarImg(' in single.split('window.__EW_HQ_EXTRA = {')[1].split('};')[0],
    }
    out['pass'] = bool(out['size']['under_10m_decimal'] and out['manifest_keys'] == sorted(SLOTS)
                       and out['manifest_files_ok'] and out['manifest_volumes_ok'] and out['no_audio_inline']
                       and out['src_sfx_all_12'] and out['src_sfx_bytes_ok'] and all(out['code'].values()))
    res['checks']['v305_static'] = out
    res['errors'] = [e for e in res.get('errors', []) if not e.startswith('v305')]
    save_res(res)
    print('v305_static pass', out['pass'], 'size', sz, 'headroom', out['size']['headroom_bytes'],
          'code_fail', [k for k, v in out['code'].items() if not v])
    return out


# ---------------------------------------------------------------- audio load + trigger + background
def run_audio(p):
    res = load_res()
    out = {}
    prep = subprocess.run([sys.executable, str(ROOT / 'tools' / 'prepare_www.py')], capture_output=True, text=True)
    out['prepare_www'] = {'code': prep.returncode, 'lines': prep.stdout.strip().splitlines()}
    srv, port = start_server(ROOT / 'www')
    base = f'http://127.0.0.1:{port}/'

    # Capacitor 모의(앱 상태/뒤로가기 훅 캡처) 를 부트 전에 심는다
    cap_mock = """
      window.__capListeners = {};
      window.Capacitor = { isNativePlatform: () => true, Plugins: { App: { addListener: (ev, cb) => { window.__capListeners[ev] = cb; return { remove() {} }; } } } };
    """
    b, ctx, page, errs = new_page(p, init_script=cap_mock)
    resp = {}
    page.on('response', lambda r: resp.__setitem__(r.url.split('/')[-1], r.status) if r.url.endswith('.mp3') else None)
    page.goto(base + 'index.html', wait_until='load'); page.wait_for_timeout(1100)
    out['initial'] = page.evaluate("""() => ({ useSynthSfx: AudioSys.useSynthSfx, useSynthBgm: AudioSys.useSynthBgm,
        manifest: Object.keys(window.__EW_SFX_MANIFEST || {}), capHooks: Object.keys(window.__capListeners || {}) })""")
    out['fetch'] = page.evaluate("""async (keys) => { const o = {};
        for (const k of keys) { try { const r = await fetch(window.__EW_SFX_MANIFEST[k].file);
          const buf = await r.arrayBuffer(); o[k] = { status: r.status, ok: r.ok, type: r.headers.get('content-type'), bytes: buf.byteLength }; }
          catch (e) { o[k] = { error: String(e) }; } } return o; }""", SLOTS)

    # 타이틀 → 허브
    to_hub(page)
    out['hub'] = page.evaluate("""() => ({ screen: G.screen, trackKey: AudioSys.trackKey, bgmPaused: AudioSys.trackAudio ? AudioSys.trackAudio.paused : null })""")

    # 12슬롯 직접 로드·재생
    out['slots'] = page.evaluate("""async (slots) => { const o = {};
        AudioSys.stopAllSfx();
        for (const s of slots) {
          const ok = AudioSys._playSfxFile(s);
          await new Promise(r => setTimeout(r, 90));
          const a = (AudioSys._sfxPool[s] || [])[0];
          const atPlay = { paused: a ? a.paused : null, activeHas: a ? AudioSys.activeSfx.has(a) : false, src: a ? a.getAttribute('src') : null };
          for (let i = 0; i < 80 && a && a.readyState < 2; i++) await new Promise(r => setTimeout(r, 25));
          o[s] = { play_ret: ok, pool: (AudioSys._sfxPool[s] || []).length, src: atPlay.src,
                   paused: atPlay.paused, activeHas: atPlay.activeHas, readyState: a ? a.readyState : null,
                   duration: a ? +(+a.duration).toFixed(3) : null, volume: a ? +a.volume.toFixed(2) : null };
        }
        return o; }""", SLOTS)
    out['slots_stop'] = page.evaluate("""() => { AudioSys.stopAllSfx(); return { active: AudioSys.activeSfx.size,
        anyPlaying: Object.values(AudioSys._sfxPool).some(arr => arr.some(a => !a.paused)) }; }""")

    # 게임 진입 → 12개 레거시 효과음 이름으로 실제 트리거 (슬롯 12/12)
    page.locator('#tile-dungeon').click(); page.wait_for_timeout(600)
    page.locator('.world-card').nth(0).click(); page.wait_for_timeout(500)
    page.locator('#btn-start-solo').click(); page.wait_for_timeout(1600)
    out['game'] = page.evaluate("() => ({ screen: G.screen, trackKey: AudioSys.trackKey, bgmPaused: AudioSys.trackAudio ? AudioSys.trackAudio.paused : null })")
    out['triggers'] = page.evaluate("""async (pairs) => { const o = {};
        AudioSys.stopAllSfx(); AudioSys._sfxLast = {};
        for (const [slot, name] of pairs) {
          AudioSys._sfxLast = {};
          AudioSys.sfx(name);
          await new Promise(r => setTimeout(r, 40));
          const playing = [...AudioSys.activeSfx].map(a => a.getAttribute('src').split('/').pop());
          o[slot] = { alias: name, playing, hit: playing.includes('sfx_' + slot + '.mp3') };
        }
        return o; }""", [[k, TRIGGERS[k]] for k in SLOTS])
    page.screenshot(path=str(SHOTS / 'v305_combat_1280x720.png'))

    # 백그라운드/뒤로가기 즉시 정지 훅 (BGM + SFX)
    out['hooks'] = page.evaluate("""async () => {
        const wait = ms => new Promise(r => setTimeout(r, ms));
        const a = AudioSys.trackAudio; const o = {}; const pool = AudioSys._sfxPool;
        const anySfxPlaying = () => Object.values(pool).some(arr => arr.some(x => !x.paused));
        AudioSys.stopAllSfx();
        AudioSys.sfx('roar'); AudioSys.sfx('clear'); await wait(60);
        o.sfx_active_before = AudioSys.activeSfx.size; o.sfx_playing_before = anySfxPlaying();
        o.bgm_playing_before = !a.paused;
        window.dispatchEvent(new Event('pagehide'));
        o.pagehide = { active: AudioSys.activeSfx.size, sfxPlaying: anySfxPlaying(), bgmPaused: a.paused, wasPlaying: AudioSys._bgTrackWasPlaying };
        window.dispatchEvent(new Event('pageshow')); await wait(180);
        o.pageshow = { bgmResumed: !a.paused };
        AudioSys.sfx('roar'); await wait(40);
        window.dispatchEvent(new Event('blur'));
        o.blur = { active: AudioSys.activeSfx.size, sfxPlaying: anySfxPlaying(), bgmPaused: a.paused };
        window.dispatchEvent(new Event('focus')); await wait(180); o.focus = { bgmResumed: !a.paused };
        AudioSys.sfx('roar'); await wait(40);
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
        document.dispatchEvent(new Event('visibilitychange'));
        o.visibility = { active: AudioSys.activeSfx.size, sfxPlaying: anySfxPlaying(), bgmPaused: a.paused };
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
        document.dispatchEvent(new Event('visibilitychange')); await wait(180); o.visibility_resumed = { bgmResumed: !a.paused };
        AudioSys.sfx('roar'); await wait(40);
        window.dispatchEvent(new Event('beforeunload'));
        o.beforeunload = { active: AudioSys.activeSfx.size, sfxPlaying: anySfxPlaying(), bgmPaused: a.paused };
        window.dispatchEvent(new Event('focus')); await wait(180);
        AudioSys.sfx('roar'); await wait(40);
        document.dispatchEvent(new Event('freeze'));
        o.freeze = { active: AudioSys.activeSfx.size, sfxPlaying: anySfxPlaying(), bgmPaused: a.paused };
        window.dispatchEvent(new Event('focus')); await wait(180); o.freeze_resumed = { bgmResumed: !a.paused };
        // Capacitor: appStateChange(false) → BGM+SFX 정지, (true) → BGM 재개
        AudioSys.sfx('roar'); await wait(40);
        const cap = window.__capListeners || {};
        if (cap.appStateChange) cap.appStateChange({ isActive: false });
        o.capBackground = { active: AudioSys.activeSfx.size, sfxPlaying: anySfxPlaying(), bgmPaused: a.paused, hasListener: !!cap.appStateChange };
        if (cap.appStateChange) cap.appStateChange({ isActive: true }); await wait(180);
        o.capResume = { bgmResumed: !a.paused };
        // backButton → stopAllAudio(): BGM + SFX 완전 정지
        AudioSys.sfx('roar'); await wait(40);
        if (cap.backButton) cap.backButton();
        o.capBack = { active: AudioSys.activeSfx.size, sfxPlaying: anySfxPlaying(), bgmPaused: a.paused, trackKey: AudioSys.trackKey,
                      hasListener: !!cap.backButton };
        // stopAllAudio 직접 호출
        AudioSys.startBgm({ id: 'forest' }, 1); AudioSys.sfx('roar'); await wait(200);
        const before = { bgm: !AudioSys.trackAudio.paused, active: AudioSys.activeSfx.size, key: AudioSys.trackKey };
        AudioSys.stopAllAudio();
        o.stopAllAudio = { before, active: AudioSys.activeSfx.size, sfxPlaying: anySfxPlaying(), bgmPaused: AudioSys.trackAudio.paused, trackKey: AudioSys.trackKey };
        return o; }""")
    out['mp3_responses'] = dict(resp)
    out['errors'] = list(errs)
    b.close(); srv.shutdown()

    fs = out['fetch']; sl = out['slots']; tr = out['triggers']; hk = out['hooks']
    out['pass'] = bool(
        out['initial']['useSynthSfx'] is False and out['initial']['useSynthBgm'] is False
        and out['initial']['manifest'] == sorted(SLOTS)
        and all(fs.get(k, {}).get('status') == 200 and fs.get(k, {}).get('ok') and str(fs.get(k, {}).get('type', '')).startswith('audio/mpeg')
                and fs.get(k, {}).get('bytes') == EXPECT[k][0] for k in SLOTS)
        and all(sl[k]['play_ret'] is True and sl[k]['pool'] >= 1 and (sl[k]['src'] or '').endswith(f'assets/audio/sfx/sfx_{k}.mp3')
                and sl[k]['readyState'] >= 2 and sl[k]['paused'] is False and sl[k]['activeHas'] is True
                and abs((sl[k]['duration'] or 0) - EXPECT[k][1]) <= 0.06 for k in SLOTS)
        and out['slots_stop']['active'] == 0 and out['slots_stop']['anyPlaying'] is False
        and all(tr[k]['hit'] is True for k in SLOTS)
        and hk['sfx_active_before'] >= 2 and hk['sfx_playing_before'] is True and hk['bgm_playing_before'] is True
        and hk['pagehide']['active'] == 0 and hk['pagehide']['sfxPlaying'] is False and hk['pagehide']['bgmPaused'] is True and hk['pagehide']['wasPlaying'] is True
        and hk['pageshow']['bgmResumed'] is True
        and hk['blur']['active'] == 0 and hk['blur']['sfxPlaying'] is False and hk['blur']['bgmPaused'] is True and hk['focus']['bgmResumed'] is True
        and hk['visibility']['active'] == 0 and hk['visibility']['sfxPlaying'] is False and hk['visibility']['bgmPaused'] is True and hk['visibility_resumed']['bgmResumed'] is True
        and hk['beforeunload']['active'] == 0 and hk['beforeunload']['sfxPlaying'] is False and hk['beforeunload']['bgmPaused'] is True
        and hk['freeze']['active'] == 0 and hk['freeze']['sfxPlaying'] is False and hk['freeze']['bgmPaused'] is True and hk['freeze_resumed']['bgmResumed'] is True
        and hk['capBackground']['hasListener'] is True and hk['capBackground']['active'] == 0 and hk['capBackground']['bgmPaused'] is True and hk['capResume']['bgmResumed'] is True
        and hk['capBack']['hasListener'] is True and hk['capBack']['active'] == 0 and hk['capBack']['bgmPaused'] is True and hk['capBack']['trackKey'] is None
        and hk['stopAllAudio']['before']['bgm'] is True and hk['stopAllAudio']['before']['active'] >= 1
        and hk['stopAllAudio']['active'] == 0 and hk['stopAllAudio']['sfxPlaying'] is False and hk['stopAllAudio']['bgmPaused'] is True
        and hk['stopAllAudio']['trackKey'] is None
        and len(errs) == 0)
    res['checks']['v305_audio'] = out
    res.setdefault('errors', []).extend([f'v305_audio: {e}' for e in errs])
    save_res(res)
    print('v305_audio pass', out['pass'], 'triggers', sum(1 for k in SLOTS if tr[k]['hit']), '/12',
          'hooks pagehide', hk['pagehide'], 'capBack', hk['capBack'])
    return out


# ---------------------------------------------------------------- combat feel + boss presentation + settings
def run_combat(p):
    res = load_res()
    out = {}
    srv, port = start_server(ROOT / 'www')
    base = f'http://127.0.0.1:{port}/'
    b, ctx, page, errs = new_page(p)
    page.goto(base + 'index.html', wait_until='load'); page.wait_for_timeout(1100)
    to_hub(page)
    page.locator('#tile-dungeon').click(); page.wait_for_timeout(600)
    page.locator('.world-card').nth(0).click(); page.wait_for_timeout(500)
    page.locator('#btn-start-solo').click(); page.wait_for_timeout(1600)
    out['game'] = page.evaluate("() => ({ screen: G.screen, enemies: G.enemies.length, hitstop: G.hitstop, slowmo: G.slowmo, shake: G.shake })")

    # ---- 설정: 화면 흔들림 토글
    page.locator('#btn-settings-hud').click(); page.wait_for_timeout(300)
    out['settings_ui'] = page.evaluate("""() => { const b = document.getElementById('btn-shake-toggle'), l = document.getElementById('shake-toggle-label');
        return { visible: !document.getElementById('screen-settings').classList.contains('hidden'),
                 hasBtn: !!b, label: l ? l.textContent : null, sel: b ? b.classList.contains('sel') : null,
                 saveVal: save.screenShake, tilted: document.getElementById('screen-settings').querySelector('h3:nth-of-type(2)') ? 'ok' : 'check' }; }""")
    page.screenshot(path=str(SHOTS / 'v305_settings_shake_1280x720.png'))
    page.locator('#btn-shake-toggle').click(); page.wait_for_timeout(200)
    out['settings_off'] = page.evaluate("""() => ({ label: document.getElementById('shake-toggle-label').textContent,
        sel: document.getElementById('btn-shake-toggle').classList.contains('sel'), saveVal: save.screenShake,
        stored: JSON.parse(localStorage.getItem(SAVE_KEY)).screenShake })""")
    page.locator('#btn-shake-toggle').click(); page.wait_for_timeout(200)
    out['settings_on'] = page.evaluate("""() => ({ label: document.getElementById('shake-toggle-label').textContent,
        sel: document.getElementById('btn-shake-toggle').classList.contains('sel'), saveVal: save.screenShake })""")
    page.locator('#btn-settings-close').click(); page.wait_for_timeout(250)
    out['after_settings'] = page.evaluate("() => ({ paused: G.paused, screen: G.screen })")

    # ---- 화면 흔들림 on/off 렌더 비교 (ctx.translate 스파이)
    out['shake_render'] = page.evaluate("""() => {
        const proto = CanvasRenderingContext2D.prototype, orig = proto.translate; let calls = [];
        proto.translate = function(x, y) { calls.push([+x.toFixed(3), +y.toFixed(3)]); return orig.call(this, x, y); };
        save.screenShake = true; G.shake = 16; calls = []; render(); const on = calls.slice(0, 3); const onN = calls.length;
        save.screenShake = false; G.shake = 16; calls = []; render(); const off = calls.slice(0, 3); const offN = calls.length;
        save.screenShake = true; G.shake = 0; proto.translate = orig;
        const isShake = c => c && (Math.abs(c[0]) > 0.05 || Math.abs(c[1]) > 0.05) && Math.abs(c[0]) <= 8.001 && Math.abs(c[1]) <= 4.801;
        return { onFirst: on[0], onN, offFirst: off[0], offN, onHasShakeTranslate: on.some(isShake), offHasShakeTranslate: off.some(isShake) }; }""")

    # ---- 히트스톱: 일반 30ms / 스킬·크리티컬 65ms / 보스 처치 100ms + 슬로우모션 0.45s
    out['hitstop_normal'] = page.evaluate("""() => { const e = G.enemies.find(x => x.hp > 0 && !x.physImmune); if (!e) return { err: 'no enemy' };
        const r0 = Math.random; Math.random = () => 0.99; G.hitstop = 0; G.slowmo = 0;
        damageEnemy(e, 0.01, { dmgType: 'physical' }); const hs = G.hitstop; Math.random = r0;
        return { hitstop: +hs.toFixed(4), alive: e.hp > 0 }; }""")
    out['hitstop_skill'] = page.evaluate("""() => { const e = G.enemies.find(x => x.hp > 0 && !x.physImmune); if (!e) return { err: 'no enemy' };
        const r0 = Math.random; Math.random = () => 0.99; G.hitstop = 0;
        damageEnemy(e, 0.01, { dmgType: 'skill' }); const hs = G.hitstop; Math.random = r0;
        return { hitstop: +hs.toFixed(4) }; }""")
    out['hitstop_decay'] = page.evaluate("""() => { const p = G.player; G.hitstop = 0.1; G.slowmo = 0; p.cd[0] = 5;
        const t0 = G.time, c0 = p.cd[0];
        update(0.05); update(0.05);   // 100ms 실시간(프레임 상한 50ms × 2) = 히트스톱 0.1 소진
        const t1 = G.time, c1 = p.cd[0], hsAfter = G.hitstop;
        update(0.05);                 // 히트스톱 종료 후에는 정상 속도로 진행
        const t2 = G.time, c2 = p.cd[0]; p.cd[0] = 0;
        return { dtimeHitstop: +(t1 - t0).toFixed(4), cdDropHitstop: +(c0 - c1).toFixed(4), hsAfter: +hsAfter.toFixed(4),
                 dtimeAfter: +(t2 - t1).toFixed(4), cdDropAfter: +(c1 - c2).toFixed(4), ratioHitstop: +((t1 - t0) / 0.1).toFixed(3) }; }""")
    out['hitstop_realtime'] = page.evaluate("""async () => { G.hitstop = 0.1; const t0 = G.time;
        await new Promise(r => setTimeout(r, 600)); return { hsAfter600: +G.hitstop.toFixed(4), timeAdvanced: +(G.time - t0).toFixed(3) }; }""")
    out['hitstop_cap'] = page.evaluate("""async () => { G.hitstop = 9; await new Promise(r => setTimeout(r, 40));
        const capped = G.hitstop; G.hitstop = 0; return { after40ms: +capped.toFixed(4) }; }""")

    # ---- 스킬 발동 + 타격 순간 스크린샷 (히트스톱/흔들림 연출)
    out['skill_cast'] = page.evaluate("""() => { const p = G.player; p.mp = 999; p.cd = [0, 0, 0]; useSkill(1); return { hitstop: +G.hitstop.toFixed(4), shake: G.shake, anim: p.anim && p.anim.fx }; }""")
    page.wait_for_timeout(420)
    page.screenshot(path=str(SHOTS / 'v305_skill_hitstop_1280x720.png'))
    page.wait_for_timeout(900)

    # ---- 보스 스테이지(스테이지 5) 진입 → 보스 등장 경고 배너 + roar SFX + 흔들림 + HP 바
    page.evaluate("() => { window.__qaHurt = hurtPlayer; hurtPlayer = () => {}; }")   # QA 중 피격으로 사망·화면 전환되지 않게
    page.evaluate("() => { save.unlocked = 4; persist(); startGame(4, 0); }")
    page.wait_for_timeout(1000)
    out['boss_stage'] = page.evaluate("() => ({ screen: G.screen, stage: G.stage && G.stage.name, bossStage: !!(G.stage && G.stage.bossStage), gates: G.gates.length })")
    page.evaluate("""() => { const last = G.gates[G.gates.length - 1];
        G.gates.forEach((g, i) => { if (i < G.gates.length - 1) g.cleared = true; });
        last.spawned = false; last.cleared = false;
        G.player.x = last.x - 420; G.camX = Math.max(0, G.player.x - 400);
        G.enemies.forEach(e => { if (!e.boss) e.hp = 0; }); }""")
    page.wait_for_timeout(260)
    out['boss_spawn'] = page.evaluate("""() => { const warn = document.getElementById('boss-warn'); const bar = document.getElementById('boss-bar');
        const br = G.bossRef; const act = [...AudioSys.activeSfx].map(a => a.getAttribute('src').split('/').pop());
        return { boss: br && { name: br.name, hp: br.maxHp, boss: br.boss }, warnHidden: warn.classList.contains('hidden'),
                 warnName: document.getElementById('boss-warn-name').textContent, barHidden: bar.classList.contains('hidden'),
                 bossName: document.getElementById('boss-name').textContent, hpText: document.getElementById('boss-hp').textContent,
                 fillWidth: document.getElementById('boss-fill').style.width, shake: +G.shake.toFixed(1), activeSfx: act,
                 roarPlaying: act.includes('sfx_boss_roar.mp3'), warnOpacity: getComputedStyle(warn.querySelector('.bw-band')).opacity }; }""")
    page.screenshot(path=str(SHOTS / 'v305_boss_warning_1280x720.png'))

    # 경고 배너 자동 숨김 확인(2.4초) → 배너가 사라진 뒤의 보스 HP 바·텔레그래프 장면을 캡처
    page.wait_for_timeout(2500)
    out['warn_autohide'] = page.evaluate("() => document.getElementById('boss-warn').classList.contains('hidden')")
    out['telegraph_after_warn'] = page.evaluate("() => ({ screen: G.screen, bossAlive: !!(G.bossRef && G.bossRef.hp > 0) })")

    # 보스 HP 20% → 위험 펄스(rage) + % 숫자
    out['boss_rage'] = page.evaluate("""() => { const br = G.bossRef; br.hp = br.maxHp * 0.2; updateBossBar(br);
        return { hpText: document.getElementById('boss-hp').textContent, fillWidth: document.getElementById('boss-fill').style.width,
                 rage: document.getElementById('boss-bar').classList.contains('rage') }; }""")

    # 붉은 텔레그래프 링 + 화면 가장자리 경고 비네트(플래시) — 같은 프레임(시계 고정)에서 코너 픽셀 비교
    out['telegraph'] = page.evaluate("""() => {
        const probe = () => { const c = document.getElementById('game').getContext('2d');
            const d = c.getImageData(6, 6, 1, 1).data; return [d[0], d[1], d[2], d[3]]; };
        const tSave = G.time; G.time = 0.0654; G.shake = 0;   // 비네트 펄스 최대(사인=1) 시점으로 고정
        const allFx = G.effects; G.effects = allFx.filter(ef => ef.kind !== 'telegraph' && ef.kind !== 'chargeTele');   // 보스가 이미 띄운 예고는 잠시 제외
        render(); const before = probe();
        G.effects.push({ kind: 'telegraph', x: G.player.x, y: G.player.y, t: 0.4, life: 0.8, color: '#ff5c3c', r: 118, atk: 20 });
        render(); const during = probe();
        G.effects = allFx; G.time = tSave;
        return { before, during, cornerRedUp: during[0] > before[0] + 20, redMinusBlueUp: (during[0] - during[2]) > (before[0] - before[2]) + 20 }; }""")
    out['telegraph_live'] = page.evaluate("""() => { G.effects.push({ kind: 'telegraph', x: G.player.x + 70, y: G.player.y, t: 0, life: 0.8, color: '#ff5c3c', r: 118, atk: 20 });
        return true; }""")
    page.wait_for_timeout(200)
    out['telegraph_active'] = page.evaluate("() => G.effects.some(ef => ef.kind === 'telegraph')")
    page.wait_for_timeout(160)
    page.screenshot(path=str(SHOTS / 'v305_boss_telegraph_1280x720.png'))
    page.evaluate("() => { hurtPlayer = window.__qaHurt; }")

    # 피격 무효화 해제 후 ---- 보스 처치: 히트스톱 100ms + 슬로우모션 0.45s(배율 0.35) — 프레임 단위 시뮬레이션으로 실측
    out['boss_kill_slowmo'] = page.evaluate("""() => { const b = G.bossRef; G.hitstop = 0; G.slowmo = 0;
        G.enemies.forEach(e => { if (e !== b && e.hp > 0) e.hp = 999999; });   // 다른 몹은 남겨 결과 화면 전환 방지
        b.hp = 1; b.maxHp = 1000;
        const r0 = Math.random; Math.random = () => 0.99;
        damageEnemy(b, 99999, { dmgType: 'physical' });
        Math.random = r0;
        const hs = G.hitstop, sm = G.slowmo, sc = G.slowScale, cleared = G.cleared;
        const barHidden = document.getElementById('boss-bar').classList.contains('hidden');
        const barRage = document.getElementById('boss-bar').classList.contains('rage');
        const t0 = G.time; for (let i = 0; i < 4; i++) update(0.05);   // 200ms: 히트스톱 0.1(2프레임) + 슬로우모 2프레임
        const t1 = G.time, sm200 = G.slowmo;
        for (let i = 0; i < 8; i++) update(0.05);                      // 추가 400ms → 슬로우모 0.45 소진
        const t2 = G.time, smEnd = G.slowmo;
        return { hitstop: +hs.toFixed(4), slowmo: +sm.toFixed(3), slowScale: sc, cleared, barHidden, barRage,
                 dtime200: +(t1 - t0).toFixed(4), slowmoAfter200: +sm200.toFixed(4),
                 dtime600: +(t2 - t0).toFixed(4), slowmoAfter600: +smEnd.toFixed(4) }; }""")
    out['errors'] = list(errs)
    b.close(); srv.shutdown()

    hs, sk, dc, rt, cap, bs, br, tg, sr, bk = (out['hitstop_normal'], out['hitstop_skill'], out['hitstop_decay'], out['hitstop_realtime'],
                                              out['hitstop_cap'], out['boss_spawn'], out['boss_rage'], out['telegraph'],
                                              out['shake_render'], out['boss_kill_slowmo'])
    out['pass'] = bool(
        out['settings_ui']['visible'] and out['settings_ui']['hasBtn'] and out['settings_ui']['sel'] is True
        and out['settings_ui']['label'] == '화면 흔들림: 켜짐' and out['settings_ui']['saveVal'] is True
        and out['settings_off']['label'] == '화면 흔들림: 꺼짐' and out['settings_off']['sel'] is False
        and out['settings_off']['saveVal'] is False and out['settings_off']['stored'] is False
        and out['settings_on']['label'] == '화면 흔들림: 켜짐' and out['settings_on']['saveVal'] is True
        and out['after_settings']['paused'] is False
        and sr['onHasShakeTranslate'] is True and sr['offHasShakeTranslate'] is False
        and abs(hs.get('hitstop', 0) - 0.03) < 1e-6 and abs(sk.get('hitstop', 0) - 0.065) < 1e-6
        and dc['hsAfter'] == 0 and abs(dc['dtimeHitstop'] - 0.012) < 0.002 and abs(dc['cdDropHitstop'] - 0.012) < 0.002
        and abs(dc['dtimeAfter'] - 0.05) < 0.002 and abs(dc['cdDropAfter'] - 0.05) < 0.002
        and rt['hsAfter600'] == 0 and rt['timeAdvanced'] > 0.2
        and cap['after40ms'] <= 0.11 + 1e-6
        and out['boss_stage']['bossStage'] is True
        and bs['boss'] and bs['boss']['boss'] is True and bs['warnHidden'] is False and bool(bs['warnName'])
        and bs['barHidden'] is False and bs['hpText'] == '100%' and bs['roarPlaying'] is True and bs['shake'] > 0
        and br['rage'] is True and br['hpText'] == '20%'
        and tg['cornerRedUp'] is True and out['telegraph_active'] is True
        and out['warn_autohide'] is True
        and abs(bk['hitstop'] - 0.1) < 1e-6 and abs(bk['slowmo'] - 0.45) < 1e-6 and bk['slowScale'] == 0.35
        and bk['barHidden'] is True and bk['barRage'] is False and bk['cleared'] is False
        and bk['dtime200'] < 0.07 and abs(bk['slowmoAfter200'] - 0.25) < 0.01
        and bk['slowmoAfter600'] == 0 and bk['dtime600'] < 0.35
        and len(errs) == 0)
    res['checks']['v305_combat'] = out
    res.setdefault('errors', []).extend([f'v305_combat: {e}' for e in errs])
    save_res(res)
    print('v305_combat pass', out['pass'], 'hitstop', hs, sk, 'decay', dc, 'rt', rt, 'cap', cap,
          'warn', bs.get('warnHidden'), bs.get('roarPlaying'), 'rage', br, 'tele', tg, 'shake', sr, 'bossKill', bk)
    if errs:
        print(errs[:5])
    return out


# ---------------------------------------------------------------- v3.0.4 → v3.0.5 세이브 호환
def run_save_compat(p):
    res = load_res()
    out = {}
    tmp = pathlib.Path(tempfile.mkdtemp(prefix='db305_base_'))
    if not BASE_ZIP.exists():
        out['skipped'] = f'base zip 없음: {BASE_ZIP}'
        res['checks']['v305_save_compat'] = out
        save_res(res)
        print('save_compat skipped', out)
        return out
    with zipfile.ZipFile(BASE_ZIP) as z:
        (tmp / 'index.html').write_bytes(z.read('Dungeon-action-main/index.html'))
    out['base_index_bytes'] = (tmp / 'index.html').stat().st_size
    old_srv, old_port = start_server(tmp)
    new_srv, new_port = start_server(ROOT / 'www')

    b1, c1, pg1, e1 = new_page(p)
    pg1.goto(f'http://127.0.0.1:{old_port}/index.html', wait_until='load'); pg1.wait_for_timeout(1100)
    to_hub(pg1)
    save_str = pg1.evaluate("""() => {
      const ch = charSave(G.job.id);
      save.cleared = {0:2, 1:1, 2:0, 3:2, 4:1, 5:0, 6:0}; save.unlocked = 7; save.diff = 1;
      ch.level = 17; ch.exp = 340; ch.gold = 24680;
      const slots = ['weapon', 'armor', 'acc'];
      for (let i = 0; i < 6; i++) ch.inventory.push(makeItem(6, { rarity: 2, slot: slots[i % 3], setId: 1 }));
      ch.inventory.push(makeItem(5, { rarity: 3, slot: 'weapon', setId: 0 }));
      ch.inventory.push(makeItem(4, { rarity: 1, slot: 'armor', setId: 0 }));
      ch.inventory.push(makeItem(3, { rarity: 2, slot: 'acc', setId: 1 }));
      ch.inventory.push(makePotion()); ch.inventory.push(makePotion());
      equipItem(ch, ch.inventory.find(i => i.slot === 'weapon'));
      equipItem(ch, ch.inventory.find(i => i.slot === 'armor'));
      ch.equip.weapon.plus = 2;
      save.gems = 1234; save.gachaPity = 2; save.name = '테스터'; save.starterPack = true;
      save.materials = { ore: 12, crystal: 5, core: 1 };
      save.skillLv[G.job.id] = [3, 1, 0]; save.skillSlots[G.job.id] = [2, 0, 1];
      save.attend = { lastDate: '2026-12-29', streak: 3 };
      const d = new Date(), t = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      save.daily = { date: t, run: 2, clear: 1, enh: 0, gacha: 0, claimed: {} };
      save.mailClaimed = { welcome: true };
      save.stamina = { cur: 17, adDate: '2026-12-29', lastAt: Date.now() };
      save.invCap = 50; save.lang = 'ko';
      persist();
      return localStorage.getItem('dungeon-action-save-v1');
    }""")
    out['v304_save_keys'] = sorted(json.loads(save_str).keys())
    out['v304_has_screenShake'] = 'screenShake' in json.loads(save_str)
    b1.close(); old_srv.shutdown()

    b2, c2, pg2, e2 = new_page(p)
    c2.add_init_script("if (!sessionStorage.getItem('__db_seeded')) { localStorage.setItem('dungeon-action-save-v1', %s); sessionStorage.setItem('__db_seeded', '1'); }" % json.dumps(save_str))
    pg2.goto(f'http://127.0.0.1:{new_port}/index.html', wait_until='load'); pg2.wait_for_timeout(500)
    out['after_load'] = pg2.evaluate("""() => ({ mem: JSON.parse(JSON.stringify(save)), stored: JSON.parse(localStorage.getItem('dungeon-action-save-v1')), key: SAVE_KEY })""")
    to_hub(pg2)
    out['hub_ui'] = pg2.evaluate("""() => ({ screen: G.screen, job: G.job.id, nick: document.getElementById('hub-nick').textContent,
        lv: document.getElementById('hub-lv').textContent, gold: document.getElementById('hub-gold').textContent,
        gems: document.getElementById('hub-gems').textContent, progress: document.getElementById('hub-progress').textContent,
        screenShake: save.screenShake, shakeToggleSel: document.getElementById('btn-shake-toggle').classList.contains('sel') })""")
    pg2.locator('#qf-settings').click(); pg2.wait_for_timeout(250)
    out['settings_label_on'] = pg2.evaluate("() => document.getElementById('shake-toggle-label').textContent")
    pg2.locator('#btn-settings-close').click(); pg2.wait_for_timeout(150)
    out['after_persist'] = pg2.evaluate("""() => { persist(); return JSON.parse(localStorage.getItem('dungeon-action-save-v1')); }""")
    out['errors'] = list(e1) + list(e2)
    b2.close(); new_srv.shutdown()

    old = json.loads(save_str)
    mem = out['after_load']['mem']
    cmp_keys = ['unlocked', 'cleared', 'gems', 'gachaPity', 'name', 'diff', 'materials', 'skillLv', 'skillSlots',
                'attend', 'mailClaimed', 'invCap', 'starterPack', 'lang', 'chars', 'daily', 'stamina']
    out['equal_keys'] = {k: (json.dumps(old.get(k), sort_keys=True) == json.dumps(mem.get(k), sort_keys=True)) for k in cmp_keys}
    out['new_key_default_on'] = mem.get('screenShake') is True
    out['persist_keeps_all'] = all(json.dumps(old.get(k), sort_keys=True) == json.dumps(out['after_persist'].get(k), sort_keys=True) for k in cmp_keys)
    out['pass'] = bool(all(out['equal_keys'].values()) and out['new_key_default_on'] and out['persist_keeps_all']
                       and out['hub_ui']['nick'] == '테스터' and out['hub_ui']['screenShake'] is True
                       and out['hub_ui']['shakeToggleSel'] is True and out['settings_label_on'] == '화면 흔들림: 켜짐'
                       and len(out['errors']) == 0)
    res['checks']['v305_save_compat'] = out
    res.setdefault('errors', []).extend([f'v305_save_compat: {e}' for e in out['errors']])
    save_res(res)
    print('v305_save_compat pass', out['pass'], 'equal', all(out['equal_keys'].values()), 'default_on', out['new_key_default_on'], out['hub_ui'])
    return out


def main():
    which = sys.argv[1] if len(sys.argv) > 1 else 'all'
    with sync_playwright() as p:
        if which in ('static', 'all'):
            run_static()
        if which in ('audio', 'all'):
            run_audio(p)
        if which in ('combat', 'all'):
            run_combat(p)
        if which in ('save', 'all'):
            run_save_compat(p)
    res = load_res()
    summary = {k: bool(v.get('pass')) for k, v in res.get('checks', {}).items() if k.startswith('v305') and isinstance(v, dict) and 'pass' in v}
    res['summary_v305'] = {'all_pass': all(summary.values()) if summary else False, 'checks': summary}
    save_res(res)
    print('SUMMARY v305', json.dumps(res['summary_v305'], ensure_ascii=False))


if __name__ == '__main__':
    main()
