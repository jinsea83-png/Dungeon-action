#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""던전 블레이즈 v3.0.7 AdMob SDK 연동 QA — 보상형/전면/배너 배선·보상 지급 조건·BGM 정지 검증.

Capacitor 네이티브 브리지(window.Capacitor.Plugins.AdMob)를 페이지 로드 전에 모의 주입해
실기기 없이도 JS 배선을 실제 이벤트 순서대로 확인한다.

사용: python3 qa/_scripts/qa_v307_admob.py all
결과: qa/qa_results_v307_admob.json · qa/screenshots/v307_admob_*_1280x720.png
"""
import functools
import hashlib
import http.server
import json
import os
import pathlib
import re
import socketserver
import sys
import threading

os.environ['LD_LIBRARY_PATH'] = '/workspace/work/chromium_libs:/workspace/work/mock/libs/usr/lib/x86_64-linux-gnu'
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
QA = ROOT / 'qa'
SHOTS = QA / 'screenshots'
SHOTS.mkdir(parents=True, exist_ok=True)
RES = QA / 'qa_results_v307_admob.json'
ARGS = ['--no-sandbox', '--disable-gpu', '--disable-accelerated-2d-canvas', '--autoplay-policy=no-user-gesture-required']

APP_ID = 'ca-app-pub-3736330351683946~9941764037'
U_REWARD = 'ca-app-pub-3736330351683946/5619375646'
U_INTER = 'ca-app-pub-3736330351683946/6618285058'
U_BANNER = 'ca-app-pub-3736330351683946/9175477274'
S_REWARD = 'ca-app-pub-3940256099942544/5224354917'
S_INTER = 'ca-app-pub-3940256099942544/1033173712'
S_BANNER = 'ca-app-pub-3940256099942544/6300978111'

# Capacitor 네이티브 브리지 모의 — 실제 플러그인과 같은 메서드/이벤트 이름을 쓴다.
BRIDGE_STUB = r"""
(function () {
  const calls = [], listeners = {};
  const emit = (name, payload) => { (listeners[name] || []).forEach(fn => { try { fn(payload || {}); } catch (e) {} }); };
  const later = (ms, fn) => setTimeout(fn, ms);
  const state = { mode: 'ok', reward: null };
  const AdMob = {
    initialize: (o) => { calls.push(['initialize', o || {}]); return Promise.resolve(); },
    addListener: (name, cb) => { (listeners[name] = listeners[name] || []).push(cb); return Promise.resolve({ remove() {} }); },
    prepareRewardVideoAd: (o) => {
      calls.push(['prepareRewardVideoAd', o || {}]);
      if (state.mode === 'load_fail') return Promise.reject(new Error('no fill'));
      return Promise.resolve({ adUnitId: o.adId });
    },
    showRewardVideoAd: () => {
      calls.push(['showRewardVideoAd', {}]);
      if (state.mode === 'show_fail') return Promise.reject(new Error('show failed'));
      later(150, () => emit('onRewardedVideoAdShowed', {}));
      if (state.mode === 'early_close') { later(500, () => emit('onRewardedVideoAdDismissed', {})); }
      else {
        later(420, () => emit('onRewardedVideoAdReward', { type: 'Stamina', amount: 1 }));
        later(560, () => emit('onRewardedVideoAdDismissed', {}));
      }
      return new Promise(() => {});   // 네이티브는 보상 시점에 resolve 되지만 JS 는 결과를 쓰지 않는다
    },
    prepareInterstitial: (o) => {
      calls.push(['prepareInterstitial', o || {}]);
      if (state.mode === 'load_fail') return Promise.reject(new Error('no fill'));
      return Promise.resolve({ adUnitId: o.adId });
    },
    showInterstitial: () => {
      calls.push(['showInterstitial', {}]);
      later(120, () => emit('interstitialAdShowed', {}));
      later(360, () => emit('interstitialAdDismissed', {}));
      return Promise.resolve();
    },
    showBanner: (o) => {
      calls.push(['showBanner', o || {}]);
      later(80, () => emit('bannerAdSizeChanged', { width: 320, height: 50 }));
      later(90, () => emit('bannerAdLoaded', {}));
      return Promise.resolve();
    },
    hideBanner: () => { calls.push(['hideBanner', {}]); later(40, () => emit('bannerAdSizeChanged', { width: 0, height: 0 })); return Promise.resolve(); },
    resumeBanner: () => { calls.push(['resumeBanner', {}]); return Promise.resolve(); },
    removeBanner: () => { calls.push(['removeBanner', {}]); return Promise.resolve(); },
  };
  window.__AD = { calls, emit, state, listeners,
    count: (m) => calls.filter(c => c[0] === m).length,
    last: (m) => { const a = calls.filter(c => c[0] === m); return a.length ? a[a.length - 1][1] : null; },
    reset: () => { calls.length = 0; } };
  window.Capacitor = {
    isNativePlatform: () => true, getPlatform: () => 'android', Plugins: { AdMob },
    PluginHeaders: [{ name: 'AdMob', methods: [] }],
  };
})();
"""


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
    page.locator('#btn-job-ok').click(); page.wait_for_timeout(900)


# ---------------------------------------------------------------- static
def run_static():
    res = load_res()
    out = {}
    single_path = ROOT / 'index.html'
    single = single_path.read_text(encoding='utf-8')
    game = (ROOT / 'src' / 'game.js').read_text(encoding='utf-8')
    cfg = (ROOT / 'src' / 'config.js').read_text(encoding='utf-8')
    build = (ROOT / 'tools' / 'build_single_3.py').read_text(encoding='utf-8')
    conf = (ROOT / 'tools' / 'android-configure.py').read_text(encoding='utf-8')
    sz = single_path.stat().st_size
    out['size'] = {'index_bytes': sz, 'under_10m_decimal': sz <= 10_000_000, 'headroom': 10_000_000 - sz,
                   'sha256': hashlib.sha256(single_path.read_bytes()).hexdigest()}
    out['units'] = {
        'rewarded': U_REWARD in single and U_REWARD in cfg,
        'interstitial': U_INTER in single and U_INTER in cfg,
        'banner': U_BANNER in single and U_BANNER in cfg,
        'sample_rewarded': S_REWARD in single,
        'sample_interstitial': S_INTER in single,
        'sample_banner': S_BANNER in single,
        'app_id_configure': APP_ID in conf,
        'sample_app_id_configure': 'ca-app-pub-3940256099942544~3347511713' in conf,
        'label_apply': "'com.google.android.gms.ads.APPLICATION_ID'" in conf,
    }
    out['prod_default'] = ('window.__EW_AD_TEST_UNITS = false;' in single) and ("os.environ.get('DB_ADMOB_TEST_UNITS'" in build)
    out['no_device_testing'] = ('initializeForTesting' not in single) and ('testingDevices' not in single) and ('setTestDeviceIds' not in single)
    out['reward_only_on_callback'] = ("'onRewardedVideoAdReward'" in game) and ('_onRewarded()' in game) and \
                                     ('if (!r || r.granted) return;' in game) and ("afterStaminaRefill('📺 광고 시청 완료!" in game)
    out['no_free_grant_paths'] = ('setTimeout(() => afterStaminaRefill' not in game) and ('STAMINA_AD_SECONDS' not in single) \
                                 and ('startStaminaAd' not in single) and ('function lockedAdNotice' not in single)
    out['wiring'] = {
        'button': "$('btn-stamina-ad').onclick = () => AdSys.rewardStamina();" in game,
        'screen_hook': 'AdSys.onScreen(id);' in game,
        'clear_hook': 'AdSys.onStageCleared();' in game,
        'interstitial_then': 'AdSys.interstitialThen(gotoHub)' in game and "AdSys.interstitialThen(() => {" in game,
    }
    out['audio_block'] = ('_adBlockResume' in game) and ('if (this._adBlockResume) return;' in game) and ('_pauseAudioForAd()' in game) and ('_resumeAudioAfterAd()' in game)
    out['banner_reserve'] = ('_reserveBanner' in game) and ('ad-banner-on' in game) and ('#screen-hub.ad-banner-on' in (ROOT / 'src' / 'style.css').read_text(encoding='utf-8'))
    out['ad_i18n'] = all(k in game for k in ["'📺 광고 보고 전체 초기화'", "'광고를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.'",
                                             "'광고를 끝까지 시청해야 보상이 지급돼요.'", "'광고를 끝까지 시청하면 스태미나가 가득 찹니다.'"])
    out['build_guard'] = ('v3.0.7 AdMob 가드' in build) and ("assert 'initializeForTesting' not in html" in build)
    out['pass'] = bool(out['size']['under_10m_decimal'] and all(v for k, v in out['units'].items())
                       and out['prod_default'] and out['no_device_testing'] and out['reward_only_on_callback']
                       and out['no_free_grant_paths'] and all(out['wiring'].values()) and out['audio_block']
                       and out['banner_reserve'] and out['ad_i18n'] and out['build_guard'])
    res['checks']['ad_static'] = out
    save_res(res)
    print('ad_static pass', out['pass'], '| size', sz, '| units', out['units'], '| wiring', out['wiring'])
    return out


# ---------------------------------------------------------------- rewarded
def run_rewarded(p):
    res = load_res()
    out = {}
    srv, port = start_server(ROOT / 'www')
    base = f'http://127.0.0.1:{port}/'
    b, ctx, page, errs = new_page(p, init_script=BRIDGE_STUB)
    page.goto(base + 'index.html', wait_until='load'); page.wait_for_timeout(1200)
    to_hub(page)
    page.wait_for_timeout(500)
    out['banner_on_hub'] = page.evaluate(r"""() => ({ calls: __AD.count('showBanner'),
        arg: __AD.last('showBanner'), adBannerOn: document.getElementById('screen-hub').classList.contains('ad-banner-on'),
        varH: document.documentElement.style.getPropertyValue('--ad-banner-h') })""")
    page.screenshot(path=str(SHOTS / 'v307_admob_hub_banner_1280x720.png'))

    # 스태미나를 20 으로 낮추고 팝업 열기
    page.evaluate("() => { save.stamina.cur = 20; save.stamina.lastAt = Date.now(); save.gems = 300; persist(); renderStamina(); }")
    page.locator('#hub-stamina').click(); page.wait_for_timeout(400)
    page.evaluate("() => __AD.reset()")
    out['ui_before'] = page.evaluate(r"""() => { const ad = document.getElementById('btn-stamina-ad');
        return { text: ad.textContent, disabled: ad.disabled, locked: ad.classList.contains('locked'),
                 note: document.getElementById('stamina-ad-note').textContent, cur: save.stamina.cur }; }""")

    # ① 성공: prepare → show → Showed(광고 표시·BGM 정지) → Reward(지급) → Dismissed(BGM 복귀)
    page.locator('#btn-stamina-ad').click()
    page.wait_for_timeout(260)
    out['during_ad'] = page.evaluate(r"""() => ({ calls: __AD.calls.map(c => c[0]), shown: __AD.count('showRewardVideoAd'),
        prepareArg: __AD.last('prepareRewardVideoAd'), showing: AdSys.isShowingAd(), bgmPaused: AudioSys.trackAudio ? AudioSys.trackAudio.paused : null,
        blockResume: AudioSys._adBlockResume, cur: save.stamina.cur, busy: AdSys.rewardBusy() })""")
    page.wait_for_timeout(500)
    out['after_reward'] = page.evaluate(r"""() => ({ cur: save.stamina.cur, lsCur: JSON.parse(localStorage.getItem(SAVE_KEY)).stamina.cur,
        gems: save.gems, msg: document.getElementById('stamina-msg').textContent, toast: document.querySelectorAll('.toast').length })""")
    page.wait_for_timeout(500)
    out['after_dismiss'] = page.evaluate(r"""() => ({ showing: AdSys.isShowingAd(), blockResume: AudioSys._adBlockResume,
        bgmPaused: AudioSys.trackAudio ? AudioSys.trackAudio.paused : null, grantedFlag: AdSys._reward === null,
        cur: save.stamina.cur, adDisabled: document.getElementById('btn-stamina-ad').disabled })""")
    page.screenshot(path=str(SHOTS / 'v307_admob_rewarded_done_1280x720.png'))

    # ② 실패: 광고 로드 실패 → 지급 0
    page.evaluate("() => { save.stamina.cur = 30; save.stamina.lastAt = Date.now(); persist(); renderStamina(); __AD.state.mode = 'load_fail'; __AD.reset(); }")
    page.locator('#btn-stamina-ad').click(); page.wait_for_timeout(600)
    out['load_fail'] = page.evaluate(r"""() => ({ cur: save.stamina.cur, msg: document.getElementById('stamina-msg').textContent,
        prepare: __AD.count('prepareRewardVideoAd'), shown: __AD.count('showRewardVideoAd'), busy: AdSys.rewardBusy(),
        disabled: document.getElementById('btn-stamina-ad').disabled, showing: AdSys.isShowingAd() })""")

    # ③ 표시 실패: prepare 성공 → show reject → 지급 0
    page.evaluate("() => { save.stamina.cur = 40; persist(); renderStamina(); __AD.state.mode = 'show_fail'; __AD.reset(); }")
    page.locator('#btn-stamina-ad').click(); page.wait_for_timeout(700)
    out['show_fail'] = page.evaluate(r"""() => ({ cur: save.stamina.cur, msg: document.getElementById('stamina-msg').textContent,
        shown: __AD.count('showRewardVideoAd'), showing: AdSys.isShowingAd(), blockResume: AudioSys._adBlockResume,
        bgmPaused: AudioSys.trackAudio ? AudioSys.trackAudio.paused : null })""")

    # ④ 중도 닫기: Showed → Dismissed (Reward 없음) → 지급 0 + 안내
    page.evaluate("() => { save.stamina.cur = 50; persist(); renderStamina(); __AD.state.mode = 'early_close'; __AD.reset(); }")
    page.locator('#btn-stamina-ad').click(); page.wait_for_timeout(900)
    out['early_close'] = page.evaluate(r"""() => ({ cur: save.stamina.cur, msg: document.getElementById('stamina-msg').textContent,
        showing: AdSys.isShowingAd(), blockResume: AudioSys._adBlockResume,
        bgmPaused: AudioSys.trackAudio ? AudioSys.trackAudio.paused : null })""")

    # ⑤ 중복 Reward 이벤트에도 1회만 지급
    page.evaluate("() => { save.stamina.cur = 10; persist(); renderStamina(); __AD.state.mode = 'ok'; __AD.reset(); }")
    page.locator('#btn-stamina-ad').click(); page.wait_for_timeout(480)
    page.evaluate("() => { __AD.emit('onRewardedVideoAdReward', { type: 'Stamina', amount: 1 }); __AD.emit('onRewardedVideoAdReward', { type: 'Stamina', amount: 1 }); }")
    page.wait_for_timeout(500)
    out['double_reward'] = page.evaluate(r"""() => ({ cur: save.stamina.cur, gems: save.gems,
        lsRaw: JSON.parse(localStorage.getItem(SAVE_KEY)).stamina.cur })""")

    out['errors'] = list(errs)
    b.close()
    srv.shutdown()

    ui = out['ui_before']; da = out['during_ad']; ar = out['after_reward']; ad = out['after_dismiss']
    lf = out['load_fail']; sf = out['show_fail']; ec = out['early_close']; dr = out['double_reward']; bo = out['banner_on_hub']
    out['pass'] = bool(
        bo['calls'] == 1 and bo['arg'] and bo['arg'].get('adId') == U_BANNER and bo['arg'].get('position') == 'BOTTOM_CENTER'
        and bo['arg'].get('isTesting') is False and bo['adBannerOn'] is True and float(bo['varH'].replace('px', '') or 0) > 10
        and ui['locked'] is False and ui['disabled'] is False and '광고 보고 전체 초기화' in ui['text'] and '끝까지 시청' in ui['note']
        and da['shown'] == 1 and da['prepareArg'] and da['prepareArg'].get('adId') == U_REWARD and da['prepareArg'].get('isTesting') is False
        and da['showing'] is True and da['bgmPaused'] is True and da['blockResume'] is True and da['busy'] is True
        and ar['cur'] == 100 and ar['lsCur'] == 100 and ar['gems'] == 300
        and ad['showing'] is False and ad['blockResume'] is False and ad['bgmPaused'] is False and ad['cur'] == 100 and ad['adDisabled'] is True
        and lf['cur'] == 30 and '광고를 불러오지 못했어요' in lf['msg'] and lf['shown'] == 0 and lf['busy'] is False and lf['disabled'] is False
        and sf['cur'] == 40 and '광고를 불러오지 못했어요' in sf['msg'] and sf['showing'] is False and sf['blockResume'] is False and sf['bgmPaused'] is False
        and ec['cur'] == 50 and '끝까지 시청해야' in ec['msg'] and ec['showing'] is False and ec['blockResume'] is False and ec['bgmPaused'] is False
        and dr['cur'] == 100 and dr['lsRaw'] == 100 and dr['gems'] == 300
        and len(errs) == 0)
    res['checks']['ad_rewarded'] = out
    res.setdefault('errors', []).extend([f'ad_rewarded: {e}' for e in errs])
    save_res(res)
    print('ad_rewarded pass', out['pass'], '| during', {k: da[k] for k in ('shown', 'showing', 'bgmPaused', 'busy')},
          '| after', {k: ar[k] for k in ('cur', 'lsCur')}, '| fail', lf['msg'], sf['msg'], ec['msg'], '| double', dr['cur'])
    return out


# ---------------------------------------------------------------- interstitial + banner hide
def run_fullscreen(p):
    res = load_res()
    out = {}
    srv, port = start_server(ROOT / 'www')
    base = f'http://127.0.0.1:{port}/'
    b, ctx, page, errs = new_page(p, init_script=BRIDGE_STUB)
    page.goto(base + 'index.html', wait_until='load'); page.wait_for_timeout(1200)
    to_hub(page)
    page.wait_for_timeout(400)
    # 허브를 떠나면 배너를 숨긴다
    page.locator('#tile-dungeon').click(); page.wait_for_timeout(600)
    out['banner_hidden'] = page.evaluate(r"""() => ({ hide: __AD.count('hideBanner'), adBannerOn: document.getElementById('screen-hub').classList.contains('ad-banner-on'),
        varH: document.documentElement.style.getPropertyValue('--ad-banner-h') })""")
    page.locator('.world-card').nth(0).click(); page.wait_for_timeout(500)
    page.locator('#btn-start-solo').click(); page.wait_for_timeout(1600)

    # 전면: 클리어 2회마다 prepare → 결과 '로비로' 에서 표시 후 이동
    page.evaluate("() => __AD.reset()")
    page.evaluate("() => { AdSys.onStageCleared(); }"); page.wait_for_timeout(300)
    out['first_clear'] = page.evaluate("() => ({ prepare: __AD.count('prepareInterstitial'), ready: AdSys._interstitialReady })")
    page.evaluate("() => { AdSys.onStageCleared(); }"); page.wait_for_timeout(500)
    out['second_clear'] = page.evaluate("() => ({ prepare: __AD.count('prepareInterstitial'), ready: AdSys._interstitialReady, arg: __AD.last('prepareInterstitial') })")

    page.evaluate("() => { G.screen = 'result'; show('screen-result'); AudioSys.startBgm(window.__EW_BGM_MANIFEST.hub ? { id: 'hub' } : null, 0.55); }")
    page.wait_for_timeout(600)
    out['bgm_before_interstitial'] = page.evaluate("() => ({ paused: AudioSys.trackAudio ? AudioSys.trackAudio.paused : null, key: AudioSys.trackKey })")
    page.locator('#btn-result-lobby').click()
    page.wait_for_timeout(180)
    out['interstitial_showing'] = page.evaluate(r"""() => ({ show: __AD.count('showInterstitial'), showing: AdSys.isShowingAd(),
        bgmPaused: AudioSys.trackAudio ? AudioSys.trackAudio.paused : null, blockResume: AudioSys._adBlockResume, screen: G.screen })""")
    page.wait_for_timeout(700)
    out['interstitial_done'] = page.evaluate(r"""() => ({ screen: G.screen, hubVisible: !document.getElementById('screen-hub').classList.contains('hidden'),
        showing: AdSys.isShowingAd(), blockResume: AudioSys._adBlockResume, bgmPaused: AudioSys.trackAudio ? AudioSys.trackAudio.paused : null,
        banner: __AD.count('showBanner') + __AD.count('resumeBanner') })""")
    page.screenshot(path=str(SHOTS / 'v307_admob_hub_after_interstitial_1280x720.png'))
    out['errors'] = list(errs)
    b.close()
    srv.shutdown()

    bh = out['banner_hidden']; fc = out['first_clear']; sc = out['second_clear']; bs = out['bgm_before_interstitial']
    si = out['interstitial_showing']; sd = out['interstitial_done']
    out['pass'] = bool(
        bh['hide'] >= 1 and bh['adBannerOn'] is False and (bh['varH'] or '') in ('', '0', '0.0px')
        and fc['prepare'] == 0 and fc['ready'] is False
        and sc['prepare'] == 1 and sc['ready'] is True and sc['arg'] and sc['arg'].get('adId') == U_INTER and sc['arg'].get('isTesting') is False
        and bs['paused'] is False
        and si['show'] == 1 and si['showing'] is True and si['bgmPaused'] is True and si['blockResume'] is True and si['screen'] == 'result'
        and sd['screen'] == 'hub' and sd['hubVisible'] is True and sd['showing'] is False and sd['blockResume'] is False
        and sd['bgmPaused'] is False and sd['banner'] >= 1
        and len(errs) == 0)
    res['checks']['ad_fullscreen'] = out
    res.setdefault('errors', []).extend([f'ad_fullscreen: {e}' for e in errs])
    save_res(res)
    print('ad_fullscreen pass', out['pass'], '| first', fc, '| second', sc['prepare'], '| showing', si, '| done', sd)
    return out


# ---------------------------------------------------------------- 미지원 환경(웹 미리보기)
def run_no_plugin(p):
    res = load_res()
    out = {}
    srv, port = start_server(ROOT / 'www')
    base = f'http://127.0.0.1:{port}/'
    b, ctx, page, errs = new_page(p)   # 브리지 없음 = 웹 미리보기
    page.goto(base + 'index.html', wait_until='load'); page.wait_for_timeout(1200)
    to_hub(page)
    page.wait_for_timeout(400)
    out['hub'] = page.evaluate("() => ({ plugin: !!AdSys.plugin(), adBannerOn: document.getElementById('screen-hub').classList.contains('ad-banner-on') })")
    page.evaluate("() => { save.stamina.cur = 20; persist(); renderStamina(); }")
    page.locator('#hub-stamina').click(); page.wait_for_timeout(300)
    page.locator('#btn-stamina-ad').click(); page.wait_for_timeout(800)
    out['click'] = page.evaluate(r"""() => ({ cur: save.stamina.cur, msg: document.getElementById('stamina-msg').textContent,
        busy: AdSys.rewardBusy(), showing: AdSys.isShowingAd(), disabled: document.getElementById('btn-stamina-ad').disabled })""")
    out['errors'] = list(errs)
    b.close()
    srv.shutdown()
    h = out['hub']; c = out['click']
    out['pass'] = bool(h['plugin'] is False and h['adBannerOn'] is False
                       and c['cur'] == 20 and '광고를 불러오지 못했어요' in c['msg'] and c['busy'] is False
                       and c['showing'] is False and c['disabled'] is False and len(errs) == 0)
    res['checks']['ad_no_plugin'] = out
    res.setdefault('errors', []).extend([f'ad_no_plugin: {e}' for e in errs])
    save_res(res)
    print('ad_no_plugin pass', out['pass'], '| hub', h, '| click', c)
    return out


# ---------------------------------------------------------------- 확률 공개(게임산업법 제33조) 링크
RATES_URL = 'https://jinguni.com/rates/dungeon-blaze/'
TW_NOTICE = '此為機會中獎商品，消費者購買或參與活動不代表即可獲得特定商品。'


def run_rates(p):
    res = load_res()
    out = {}
    single = (ROOT / 'index.html').read_text(encoding='utf-8')
    idx = (ROOT / 'src' / 'index.html').read_text(encoding='utf-8')
    game = (ROOT / 'src' / 'game.js').read_text(encoding='utf-8')
    out['static'] = {
        'url': RATES_URL in single and RATES_URL in game,
        'gacha_button': 'id="btn-rates-gacha"' in idx and "$('btn-rates-gacha').onclick" in game,
        'forge_button': 'id="btn-rates-forge"' in idx and "$('btn-rates-forge').onclick" in game,
        'tw_notice': TW_NOTICE in single and 'RATES_TW_NOTICE' in game,
        'fallback': 'window.location.href = RATES_URL;' in game,
        'browser_plugin': "const B = cap.Plugins.Browser;" in game and "B.open({ url: RATES_URL" in game and 'browserPlugin()' in game,
        'rates_in_notice': all(x in game for x in ['GACHA_WEIGHTS', '30회 천장 전설 보장', '10연차 영웅 이상 1개 보장']),
    }
    srv, port = start_server(ROOT / 'www')
    base = f'http://127.0.0.1:{port}/'
    b, ctx, page, errs = new_page(p)
    page.goto(base + 'index.html', wait_until='load'); page.wait_for_timeout(1200)
    to_hub(page)
    page.locator('#tile-shop').click(); page.wait_for_timeout(500)
    page.evaluate("() => { window.__OPENED = []; window.open = (u, t, f) => { window.__OPENED.push([u, t, f]); return { closed: false }; }; }")
    out['shop'] = page.evaluate(r"""() => ({ rates: document.getElementById('gacha-rates').textContent,
        note: document.getElementById('gacha-rates-note').textContent,
        linkVisible: !!document.getElementById('btn-rates-gacha').offsetParent }) """)
    page.locator('#btn-rates-gacha').click(); page.wait_for_timeout(250)
    out['gacha_click'] = page.evaluate("() => window.__OPENED.slice()")
    page.screenshot(path=str(SHOTS / 'v307_rates_gacha_1280x720.png'))
    # 번체(zh) 모드 고정 문구
    page.evaluate("() => { save.lang = 'zh'; applyLanguage(); renderShop(); }"); page.wait_for_timeout(300)
    out['zh'] = page.evaluate(r"""() => { const el = document.getElementById('gacha-legal');
        return { visible: !el.classList.contains('hidden'), text: el.textContent, lang: document.documentElement.lang }; }""")
    page.screenshot(path=str(SHOTS / 'v307_rates_zh_1280x720.png'))
    page.evaluate("() => { save.lang = 'ko'; applyLanguage(); renderShop(); }"); page.wait_for_timeout(300)
    out['ko_legal'] = page.evaluate("() => ({ hidden: document.getElementById('gacha-legal').classList.contains('hidden') })")
    page.locator('#btn-shop-close').click(); page.wait_for_timeout(300)
    # 대장간 강화 화면 링크
    page.locator('#tile-gear').click(); page.wait_for_timeout(500)
    page.locator('#btn-inv-forge').click(); page.wait_for_timeout(500)
    out['forge'] = page.evaluate(r"""() => { const b = document.getElementById('btn-rates-forge');
        return { visible: !!(b && b.offsetParent), forgeVisible: !document.getElementById('screen-forge').classList.contains('hidden'),
                 detail: document.getElementById('forge-enhance-detail').innerText.slice(0, 160) }; }""")
    page.evaluate("() => { window.__OPENED = []; }")
    page.locator('#btn-rates-forge').click(); page.wait_for_timeout(250)
    out['forge_click'] = page.evaluate("() => window.__OPENED.slice()")
    page.screenshot(path=str(SHOTS / 'v307_rates_forge_1280x720.png'))

    # Capacitor + @capacitor/browser(Custom Tab) 모의 — 인앱 브라우저로 열고, 닫으면 게임으로 복귀(오디오 규칙 포함)
    BR = BRIDGE_STUB.replace("Plugins: { AdMob }", "Plugins: { AdMob, Browser: { open: (o) => { window.__BROWSER = window.__BROWSER || []; window.__BROWSER.push(o); return Promise.resolve(); } } }")
    b2, ctx2, page2, errs2 = new_page(p, init_script=BR)
    page2.goto(base + 'index.html', wait_until='load'); page2.wait_for_timeout(1200)
    to_hub(page2)
    page2.wait_for_timeout(400)
    page2.locator('#tile-shop').click(); page2.wait_for_timeout(500)
    page2.evaluate("() => { window.__OPENED = []; window.open = (u, t, f) => { window.__OPENED.push([u, t, f]); return { closed: false }; }; }")
    page2.locator('#btn-rates-gacha').click(); page2.wait_for_timeout(350)
    out['native_browser'] = page2.evaluate(r"""() => ({ pluginCalls: window.__BROWSER || [], windowOpens: window.__OPENED,
        url: location.href, shopVisible: !document.getElementById('screen-shop').classList.contains('hidden'), screen: G.screen })""")
    # Custom Tab 진입(앱 비활성) → BGM 정지, 닫기(활성 복귀) → BGM 재개 + 게임 상태 유지
    page2.evaluate("() => { AudioSys.startBgm({ id: 'hub' }, 0.55); }"); page2.wait_for_timeout(700)
    out['tab_bgm'] = page2.evaluate("() => ({ playing: AudioSys.trackAudio ? !AudioSys.trackAudio.paused : null, key: AudioSys.trackKey })")
    page2.evaluate("() => { AdSys._appActive = false; AudioSys.suspendForBackground(); window.dispatchEvent(new Event('blur')); }"); page2.wait_for_timeout(300)
    out['tab_paused'] = page2.evaluate("() => ({ paused: AudioSys.trackAudio ? AudioSys.trackAudio.paused : null })")
    page2.evaluate("() => { AdSys._appActive = true; AudioSys.resumeFromBackground(); window.dispatchEvent(new Event('focus')); }"); page2.wait_for_timeout(400)
    out['tab_resumed'] = page2.evaluate(r"""() => ({ paused: AudioSys.trackAudio ? AudioSys.trackAudio.paused : null,
        screen: G.screen, shopVisible: !document.getElementById('screen-shop').classList.contains('hidden'),
        gems: save.gems, url: location.href })""")
    page2.screenshot(path=str(SHOTS / 'v307_rates_native_back_1280x720.png'))
    out['errors2'] = list(errs2)
    b2.close()

    out['errors'] = list(errs)
    b.close(); srv.shutdown()

    st = out['static']; sp = out['shop']; gc = out['gacha_click']; zh = out['zh']; fg = out['forge']; fc = out['forge_click']
    nb = out['native_browser']; tb = out['tab_bgm']; tp = out['tab_paused']; tr = out['tab_resumed']
    out['pass'] = bool(all(st.values())
                       and sp['linkVisible'] and '일반 20%' in sp['rates'] and '고급 35%' in sp['rates'] and '희귀 28%' in sp['rates']
                       and '영웅 13%' in sp['rates'] and '전설 4%' in sp['rates'] and '30회 천장' in sp['rates']
                       and '10연차 영웅 이상 1개 보장' in sp['note'] and '30회째 전설 확정' in sp['note']
                       and len(gc) == 1 and gc[0][0] == RATES_URL and gc[0][1] == '_blank' and 'noopener' in gc[0][2]
                       and len(nb['pluginCalls']) == 1 and nb['pluginCalls'][0].get('url') == RATES_URL and nb['windowOpens'] == []
                       and nb['shopVisible'] is True
                       and tb['playing'] is True and tp['paused'] is True and tr['paused'] is False
                       and tr['shopVisible'] is True and tr['gems'] == 300 and tr['url'].endswith('/index.html')
                       and zh['visible'] is True and TW_NOTICE in zh['text'] and zh['lang'] == 'zh-CN'
                       and out['ko_legal']['hidden'] is True
                       and fg['visible'] and fg['forgeVisible']
                       and len(fc) == 1 and fc[0][0] == RATES_URL
                       and len(errs) == 0 and len(errs2) == 0)
    res['checks']['ad_rates'] = out
    res.setdefault('errors', []).extend([f'ad_rates: {e}' for e in errs])
    save_res(res)
    print('ad_rates pass', out['pass'], '| static', st, '| shop', sp['rates'][:80], '| click', gc, '| zh', zh['visible'], '| forge', fg['visible'], fc)
    return out


def finalize():
    res = load_res()
    checks = res.get('checks', {})
    parts = {k: bool(checks.get(k, {}).get('pass')) for k in ['ad_static', 'ad_rewarded', 'ad_fullscreen', 'ad_no_plugin', 'ad_rates']}
    res['summary_v307_admob'] = {'parts': parts, 'passed': sum(parts.values()), 'total': len(parts), 'all_pass': all(parts.values())}
    save_res(res)
    print('SUMMARY', res['summary_v307_admob'])
    return res['summary_v307_admob']['all_pass']


def main():
    what = sys.argv[1] if len(sys.argv) > 1 else 'all'
    if what in ('static', 'all'):
        run_static()
    if what == 'static':
        return 0 if finalize() else 1
    with sync_playwright() as p:
        if what in ('rewarded', 'all'):
            run_rewarded(p)
        if what in ('fullscreen', 'all'):
            run_fullscreen(p)
        if what in ('noplugin', 'all'):
            run_no_plugin(p)
        if what in ('rates', 'all'):
            run_rates(p)
    return 0 if finalize() else 1


if __name__ == '__main__':
    sys.exit(main())
