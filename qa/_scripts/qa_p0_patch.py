#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""던전 블레이즈 P0/P1 패치(v3.0.5-p0) QA — 테스트 결제·테스트 광고 잠금, QA 훅 제거, 기능 보존 검증.

사용: python3 qa/_scripts/qa_p0_patch.py all
결과: qa/qa_results_p0.json · qa/screenshots/{shop_locked,shop_items_locked,stamina_locked,combat_smoke}_1280x720.png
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
RES = QA / 'qa_results_p0.json'
ARGS = ['--no-sandbox', '--disable-gpu', '--disable-accelerated-2d-canvas', '--autoplay-policy=no-user-gesture-required']

SFX_SLOTS = ['ui_click', 'ui_confirm', 'attack_swing', 'hit_light', 'hit_heavy', 'skill_cast', 'jump_dodge',
             'player_hurt', 'enemy_ko', 'coin_drop', 'boss_roar', 'stage_clear']
BGM_SLOTS = ['hub', 'forest', 'cave', 'volcano', 'snow', 'desert', 'deepsea', 'sky', 'demon']
JOBS = ['swordsman', 'spearman', 'mage', 'healer', 'gunner', 'fighter']
FORBIDDEN = [
    '테스트 결제', '테스트 광고', '실광고 미연동', '전체 스테이지 해금', 'STAMINA_AD_SECONDS',
    'screen-ad', 'btn-ad-cancel', 'ad-fill', 'ad-count', 'ad-badge', 'test-pay',
    'adTimer', 'staminaAdAvailable', 'startStaminaAd', 'cancelStaminaAd',
    'window.__EW_VFX =', 'window.__EW_MF =', 'setMultiframeSprites', 'USE_MULTIFRAME_SPRITES', 'endward_mf', "q.get('mf')",
    'save.gems += pack.gems', 'save.gems += 300', 'save.starterPack = true', 'starterPack: true',
]
REMOVED_I18N = [
    "'전체 스테이지 해금 (테스트용)'", "'테스트 결제 (실결제 미연동)'", "'테스트 광고'", "'실광고 미연동'",
    "'충전 완료 (테스트 결제", "'스태미나 전체 초기화'", "'광고 취소 (보상 없음)'", "'광고 보고 전체 초기화':",
    "'오늘 1회 남음'", "'오늘 광고 초기화 사용 완료'", "'광고가 끝나면 스태미나가 가득 찹니다.'",
    "'오늘은 광고 초기화를 먼저 사용하세요'", "'내일 자정에 광고 초기화 1회가 다시 열려요'",
    "'광고를 취소했어요. 오늘 광고 초기화 기회는 그대로예요.'", "'초보자 패키지 지급 완료! 영웅 장비'",
    "'가방이 가득 차 영웅 장비 대신 보석 30개로 바꿔 드렸어요.'", "'는 팝업에서 바로 장착하세요.'",
]
NEW_I18N = [
    "'출시 준비 중':['Coming soon'",
    "'💎 보석 충전은 출시 준비 중이에요. 실제 결제가 연결되면 열립니다.'",
    "'🎁 패키지 구매는 출시 준비 중이에요. 실제 결제가 연결되면 열립니다.'",
    # v3.0.7: 광고 보상은 AdMob 실제 광고로 전환 — 안내 문구도 바뀌었다
    "'📺 광고 보고 전체 초기화':['📺 Watch an ad to refill'",
    "'광고를 끝까지 시청하면 스태미나가 가득 찹니다.'",
    "'광고를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.'",
    "'광고를 끝까지 시청해야 보상이 지급돼요.'",
    "'보석으로 스태미나를 가득 채울 수 있어요. ('",
]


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
    single_path = ROOT / 'index.html'
    single = single_path.read_text(encoding='utf-8')
    srcs = {name: (ROOT / 'src' / name).read_text(encoding='utf-8') for name in ['game.js', 'index.html', 'style.css', 'config.js']}
    build = (ROOT / 'tools' / 'build_single_3.py').read_text(encoding='utf-8')
    sz = single_path.stat().st_size
    out['size'] = {'index_bytes': sz, 'index_mib': round(sz / 1048576, 2), 'under_10m_decimal': sz <= 10_000_000,
                   'under_10mib': sz <= 10 * 1048576, 'headroom_bytes': 10_000_000 - sz,
                   'index_sha256': sha256(single_path)}
    out['forbidden_built'] = {t: single.count(t) for t in FORBIDDEN}
    out['forbidden_src'] = {t: sum(s.count(t) for s in srcs.values()) for t in FORBIDDEN}
    out['forbidden_all_zero'] = all(v == 0 for v in out['forbidden_built'].values()) and all(v == 0 for v in out['forbidden_src'].values())
    # 빌드가 주입하는 에셋 임베드만 남았는지: window.__EW_VFX / window.__EW_MF 단독 노출 0
    bare = re.findall(r'window\.__EW_(?:VFX|MF)(?!_EMBED|_SKILL_EMBED)', single)
    out['bare_hook_window_globals'] = bare
    out['bare_hook_zero'] = len(bare) == 0
    out['removed_i18n'] = {k: single.count(k) for k in REMOVED_I18N}
    out['removed_i18n_zero'] = all(v == 0 for v in out['removed_i18n'].values())
    out['new_i18n'] = {k: single.count(k) for k in NEW_I18N}
    out['new_i18n_ok'] = all(v >= 1 for v in out['new_i18n'].values())

    # 세이브 구조 유지
    out['save'] = {
        'key_v1': "const SAVE_KEY = 'dungeon-action-save-v1';" in single,
        'fields': {f: f in single.split('let save = {')[1].split('};')[0] for f in
                   ['chars: {}', 'unlocked: 0', 'cleared: {}', 'gems: 300', 'invCap: 40', 'gachaPity: 0',
                    'starterPack: false', 'materials: { ore: 0, crystal: 0, core: 0 }', 'special: { date: \'\', used: {} }',
                    'stamina: { cur: STAMINA_MAX, adDate: \'\', lastAt: Date.now() }', 'skillLv: {}', 'skillSlots: {}',
                    'attend: { lastDate: \'\', streak: 0 }', 'daily: null', 'mailClaimed: {}']},
    }
    out['save']['ok'] = out['save']['key_v1'] and all(out['save']['fields'].values())

    # 오디오: 실악기 BGM 9 · SFX 12 외부 참조 + 정지 훅 보존
    mb = re.search(r'window\.__EW_BGM_MANIFEST = (\{.*?\});', single, re.S)
    ms = re.search(r'window\.__EW_SFX_MANIFEST = (\{.*?\});', single, re.S)
    bgm = json.loads(mb.group(1)) if mb else {}
    sfx = json.loads(ms.group(1)) if ms else {}
    out['audio'] = {
        'bgm_keys': sorted(bgm.keys()), 'bgm_ok': sorted(bgm.keys()) == sorted(BGM_SLOTS),
        'bgm_files_external': bool(bgm) and all(v.get('file') == f'assets/audio/{k}.mp3' for k, v in bgm.items()),
        'sfx_keys': sorted(sfx.keys()), 'sfx_ok': sorted(sfx.keys()) == sorted(SFX_SLOTS),
        'sfx_files_external': bool(sfx) and all(v.get('file') == f'assets/audio/sfx/sfx_{k}.mp3' for k, v in sfx.items()),
        'no_audio_inline': ('data:audio/' not in single) and ('window.__EW_AUDIO_EMBED = {' not in single),
        'useSynthSfx_false': 'useSynthSfx: false' in single, 'useSynthBgm_false': 'useSynthBgm: false' in single,
        'stop_hooks': {k: (k in single) for k in ['pagehide', 'pageshow', 'beforeunload', 'freeze', 'visibilitychange',
                                                    'appStateChange', 'backButton', 'stopAllAudio', 'stopAllSfx',
                                                    'suspendForBackground']},
        'src_mp3': {k: (ROOT / 'src' / 'assets' / 'audio' / f'{k}.mp3').exists() for k in BGM_SLOTS},
        'src_sfx_mp3': {k: (ROOT / 'src' / 'assets' / 'audio' / 'sfx' / f'sfx_{k}.mp3').exists() for k in SFX_SLOTS},
    }
    out['audio']['ok'] = (out['audio']['bgm_ok'] and out['audio']['sfx_ok'] and out['audio']['bgm_files_external']
                          and out['audio']['sfx_files_external'] and out['audio']['no_audio_inline']
                          and out['audio']['useSynthSfx_false'] and out['audio']['useSynthBgm_false']
                          and all(out['audio']['stop_hooks'].values()) and all(out['audio']['src_mp3'].values())
                          and all(out['audio']['src_sfx_mp3'].values()))

    # 타격감·화면 흔들림·보스 연출 보존
    out['feel'] = {k: (k in single) for k in
                   ['function hitstop(sec)', 'const HITSTOP_MAX = 0.11', 'function bossSlowmo(sec)', 'const SHAKE_CAP = 16;',
                    'screenShake: true', 'id="btn-shake-toggle"', 'function showBossWarn(', 'id="boss-warn"',
                    'id="boss-hp"', 'function drawBossDanger()', 'bossSlowmo(0.45)']}
    out['feel_ok'] = all(out['feel'].values())

    # 멀티프레임 임베드(에셋) 보존 + mfEnabled 고정 true
    emb_mf = re.search(r'window\.__EW_MF_EMBED = \{(.*?)\n\};', single, re.S)
    emb_sk = re.search(r'window\.__EW_MF_SKILL_EMBED = \{(.*?)\n\};', single, re.S)
    emb_vfx = re.search(r'window\.__EW_VFX_EMBED = \{(.*?)\n\};', single, re.S)
    job_keys = lambda m: sorted(re.findall(r'^(\w+): ', m.group(1), re.M)) if m else []
    vfx_keys = lambda m: re.findall(r"^'([\w-]+)': 'data:", m.group(1), re.M) if m else []
    out['embeds'] = {'mf_jobs': job_keys(emb_mf), 'skill_jobs': job_keys(emb_sk), 'vfx_count': len(vfx_keys(emb_vfx)),
                     'mf_ok': job_keys(emb_mf) == sorted(JOBS) and job_keys(emb_sk) == sorted(JOBS),
                     'vfx_ok': len(vfx_keys(emb_vfx)) == 26}
    out['mf_fixed_true'] = 'function mfEnabled() { return true; }' in single

    # 상점·광고 잠금 코드 (지급 로직 0)
    gp_block = single.split("const gp = $('gem-packs')")[1].split('const items = [')[0]
    shop_fn = single.split('function renderShop()')[1].split('function reviveWithGems()')[0]
    out['lock_code'] = {
        'gem_pack_no_grant': ('save.gems' not in gp_block) and ('persist()' not in gp_block),
        'gem_pack_notice': '출시 준비 중' in gp_block and 'release-prep' in gp_block,
        'starter_pack_locked': 'locked: true' in shop_fn and 'save.starterPack' not in shop_fn and 'makeItem(gachaTier(), { rarity: 3 })' not in shop_fn,
        'locked_notice_only': "if (it.locked) { AudioSys.sfx('click'); renderShop(); return; }" in shop_fn,
        # v3.0.7: 광고 보상 버튼은 AdMob 보상형 광고로 연결 — 잠금 안내 함수·가짜 5초 타이머는 없다
        'ad_wired': 'AdSys.rewardStamina' in single and 'function lockedAdNotice' not in single and 'startStaminaAd' not in single
                    and 'onRewardedVideoAdReward' in single,
        'paid_gem_refill_kept': "function paidStaminaRefill() {\n  if (staminaCur() >= STAMINA_MAX) { renderStamina(); return; }\n  if (save.gems < STAMINA_REFILL_GEMS)" in single,
    }
    out['lock_code_ok'] = all(out['lock_code'].values())
    out['build_guard_ok'] = ('P0/P1 가드' in build) and ("'window.__EW_VFX ='" in build) and ("'테스트 결제'" in build)

    out['pass'] = bool(out['size']['under_10m_decimal'] and out['forbidden_all_zero'] and out['bare_hook_zero']
                       and out['removed_i18n_zero'] and out['new_i18n_ok'] and out['save']['ok'] and out['audio']['ok']
                       and out['feel_ok'] and out['embeds']['mf_ok'] and out['embeds']['vfx_ok'] and out['mf_fixed_true']
                       and out['lock_code_ok'] and out['build_guard_ok'])
    res['checks']['p0_static'] = out
    res['errors'] = [e for e in res.get('errors', []) if not e.startswith('p0_static')]
    save_res(res)
    print('p0_static pass', out['pass'], 'size', sz, '| fail parts:',
          [k for k in ['forbidden_all_zero', 'bare_hook_zero', 'removed_i18n_zero', 'new_i18n_ok', 'mf_fixed_true',
                       'lock_code_ok', 'feel_ok', 'build_guard_ok'] if not out[k]],
          '| save', out['save']['ok'], '| audio', out['audio']['ok'], '| embeds', out['embeds'])
    return out


# ---------------------------------------------------------------- QA hooks + ?mf=0
def run_hooks(p):
    res = load_res()
    out = {}
    srv, port = start_server(ROOT / 'www')
    base = f'http://127.0.0.1:{port}/'

    # 1) 일반 로드: window 훅 미노출 + 멀티프레임 정상 로드
    b, ctx, page, errs = new_page(p)
    page.goto(base + 'index.html', wait_until='load'); page.wait_for_timeout(1300)
    out['plain'] = page.evaluate(r"""() => ({
        hooks: { vfx: typeof window.__EW_VFX, mf: typeof window.__EW_MF,
                 setMultiframeSprites: typeof window.setMultiframeSprites,
                 USE_MULTIFRAME_SPRITES: typeof window.USE_MULTIFRAME_SPRITES,
                 ownVfx: Object.prototype.hasOwnProperty.call(window, '__EW_VFX'),
                 ownMf: Object.prototype.hasOwnProperty.call(window, '__EW_MF'),
                 ownSet: Object.prototype.hasOwnProperty.call(window, 'setMultiframeSprites') },
        adFns: { startStaminaAd: typeof startStaminaAd, cancelStaminaAd: typeof cancelStaminaAd, staminaAdAvailable: typeof staminaAdAvailable },
        dom: { screenAdNull: document.getElementById('screen-ad') === null, btnAdCancelNull: document.getElementById('btn-ad-cancel') === null,
               adFillNull: document.getElementById('ad-fill') === null },
        mfEnabled: mfEnabled(),
        mfImgs: Object.fromEntries(Object.keys(MF_SHEETS).map(j => [j, mfImg(j) ? mfImg(j).naturalWidth : 0])),
        skImgs: Object.fromEntries(Object.keys(MF_SKILL_DEFS).map(j => [j, mfSkillImg(j) ? mfSkillImg(j).naturalWidth : 0])),
        vfxReady: Object.keys(VFX_SHEETS).filter(k => vfxReady(k)).length, vfxTotal: Object.keys(VFX_SHEETS).length,
        saveKey: SAVE_KEY })""")
    out['errors_plain'] = list(errs)
    b.close()

    # 2) ?mf=0 + localStorage endward_mf=0 + window.USE_MULTIFRAME_SPRITES=false 로 조작 시도 → 무시(항상 멀티프레임)
    init = "try{localStorage.setItem('endward_mf','0');}catch(e){} window.USE_MULTIFRAME_SPRITES = false;"
    b, ctx, page, errs = new_page(p, init_script=init)
    page.goto(base + 'index.html?mf=0', wait_until='load'); page.wait_for_timeout(1300)
    out['mf0_initial'] = page.evaluate(r"""() => ({ mfEnabled: mfEnabled(), mf: typeof window.__EW_MF,
        setMultiframeSprites: typeof window.setMultiframeSprites, useFlagInjected: window.USE_MULTIFRAME_SPRITES,
        ls: localStorage.getItem('endward_mf'),
        img: Object.fromEntries(Object.keys(MF_SHEETS).map(j => [j, mfImg(j) ? mfImg(j).naturalWidth : 0])) })""")
    to_hub(page)
    page.locator('#tile-dungeon').click(); page.wait_for_timeout(600)
    page.locator('.world-card').nth(0).click(); page.wait_for_timeout(500)
    page.locator('#btn-start-solo').click(); page.wait_for_timeout(1800)
    out['mf0_game'] = page.evaluate(r"""() => ({ screen: G.screen, mfEnabled: mfEnabled(),
        recTotal: MF_REC.total, clips: [...new Set(MF_REC.rows.map(r => r.clip))].sort(),
        mfState: Object.fromEntries(Object.keys(MF_STATE).map(j => [j, MF_STATE[j].status])),
        ls: localStorage.getItem('endward_mf'), mf: typeof window.__EW_MF })""")
    out['errors_mf0'] = list(errs)
    b.close()
    srv.shutdown()

    pl = out['plain']
    hk = pl['hooks']; af = pl['adFns']; dm = pl['dom']
    hk_types = {k: hk[k] for k in ['vfx', 'mf', 'setMultiframeSprites', 'USE_MULTIFRAME_SPRITES']}
    out['pass'] = bool(
        all(v == 'undefined' for v in hk_types.values()) and not hk['ownVfx'] and not hk['ownMf'] and not hk['ownSet']
        and all(v == 'undefined' for v in af.values())
        and dm['screenAdNull'] and dm['btnAdCancelNull'] and dm['adFillNull']
        and pl['mfEnabled'] is True and all(v > 0 for v in pl['mfImgs'].values()) and all(v > 0 for v in pl['skImgs'].values())
        and pl['vfxReady'] == pl['vfxTotal'] and pl['vfxTotal'] == 26
        and pl['saveKey'] == 'dungeon-action-save-v1'
        and out['mf0_initial']['mfEnabled'] is True and out['mf0_initial']['mf'] == 'undefined' and out['mf0_initial']['setMultiframeSprites'] == 'undefined'
        and all(v > 0 for v in out['mf0_initial']['img'].values()) and out['mf0_initial']['ls'] == '0'
        and out['mf0_game']['screen'] == 'game' and out['mf0_game']['mfEnabled'] is True and out['mf0_game']['recTotal'] > 0
        and out['mf0_game']['ls'] == '0' and out['mf0_game']['mf'] == 'undefined'
        and all(v == 'ok' for v in out['mf0_game']['mfState'].values())
        and len(errs) == 0 and len(out['errors_plain']) == 0)
    res['checks']['p0_hooks'] = out
    res.setdefault('errors', []).extend([f'p0_hooks: {e}' for e in out['errors_plain'] + out['errors_mf0']])
    save_res(res)
    print('p0_hooks pass', out['pass'], '| plain hooks', hk, '| mf0', out['mf0_game'])
    return out


# ---------------------------------------------------------------- shop + stamina + settings
def run_shop(p):
    res = load_res()
    out = {}
    srv, port = start_server(ROOT / 'www')
    base = f'http://127.0.0.1:{port}/'
    b, ctx, page, errs = new_page(p)
    page.goto(base + 'index.html', wait_until='load'); page.wait_for_timeout(1300)
    to_hub(page)
    page.locator('#tile-shop').click(); page.wait_for_timeout(500)

    # 상점 렌더 상태
    out['shop_open'] = page.evaluate(r"""() => {
        const txt = el => el.innerText.split('\n').map(s => s.trim()).filter(Boolean).join(' | ');
        return { shopVisible: !document.getElementById('screen-shop').classList.contains('hidden'),
                 header: document.querySelectorAll('#screen-shop h3')[1].innerText,
                 packs: [...document.querySelectorAll('#gem-packs .shop-card')].map(x => ({ txt: txt(x), locked: x.classList.contains('locked'),
                        dataLocked: x.dataset.locked, aria: x.getAttribute('aria-disabled'), disabled: x.disabled })),
                 items: [...document.querySelectorAll('#shop-items .shop-card')].map(x => ({ txt: txt(x), locked: x.classList.contains('locked'),
                        dataLocked: x.dataset.locked || null, disabled: x.disabled, once: !!x.querySelector('.shop-lock') })),
                 allShopText: document.getElementById('screen-shop').innerText };
    }""")
    # 스크린샷 1) 상단: 보석 충전 섹션 '출시 준비 중' 잠금 (클릭 전 깨끗한 상태)
    page.evaluate("() => { document.getElementById('shop-body').scrollTop = 0; }")
    page.wait_for_timeout(200)
    page.screenshot(path=str(SHOTS / 'shop_locked_1280x720.png'))

    # 잠금 버튼 클릭 → 지급 0 검증
    before = page.evaluate("() => ({ gems: save.gems, starterPack: save.starterPack, inv: shopChar().inventory.length, gold: shopChar().gold, cap: invCap(), ls: localStorage.getItem(SAVE_KEY) })")
    pack_clicks = []
    for i in range(4):
        page.locator('#gem-packs .shop-card').nth(i).click(); page.wait_for_timeout(180)
        pack_clicks.append(page.evaluate("() => ({ gems: save.gems, lsGems: JSON.parse(localStorage.getItem(SAVE_KEY)).gems, msg: document.getElementById('shop-msg').textContent, revealHidden: document.getElementById('gacha-reveal').classList.contains('hidden') })"))
    page.locator('#shop-items .shop-card', has_text='초보자 패키지').click(); page.wait_for_timeout(300)
    after_pack = page.evaluate("() => ({ gems: save.gems, starterPack: save.starterPack, inv: shopChar().inventory.length, gold: shopChar().gold, cap: invCap(), lsGems: JSON.parse(localStorage.getItem(SAVE_KEY)).gems, lsStarter: JSON.parse(localStorage.getItem(SAVE_KEY)).starterPack, msg: document.getElementById('shop-msg').textContent, revealHidden: document.getElementById('gacha-reveal').classList.contains('hidden') })")
    out['grant_test'] = {'before': before, 'pack_clicks': pack_clicks, 'after_starter': after_pack}
    out['grant_blocked'] = bool(
        all(c['gems'] == before['gems'] and c['lsGems'] == before['gems'] and '출시 준비 중' in c['msg'] and c['revealHidden'] for c in pack_clicks)
        and after_pack['gems'] == before['gems'] and after_pack['lsGems'] == before['gems']
        and after_pack['starterPack'] is False and after_pack['lsStarter'] is False
        and after_pack['inv'] == before['inv'] and after_pack['gold'] == before['gold'] and after_pack['cap'] == before['cap']
        and '출시 준비 중' in after_pack['msg'] and after_pack['revealHidden'] is True)

    # 스크린샷 2) 하단: 패키지·편의 (초보자 패키지 '출시 준비 중' + 클릭 안내 메시지)
    page.evaluate("() => { const sb = document.getElementById('shop-body'); sb.scrollTop = sb.scrollHeight; }")
    page.wait_for_timeout(200)
    page.screenshot(path=str(SHOTS / 'shop_items_locked_1280x720.png'))
    page.evaluate("() => { document.getElementById('shop-body').scrollTop = 0; }")

    # 정상 재화 결제(보석 소비) 아이템·뽑기 보존 확인
    page.evaluate("() => { save.gems = 500; persist(); renderShop(); }"); page.wait_for_timeout(200)
    page.locator('#shop-items .shop-card', has_text='골드 주머니').click(); page.wait_for_timeout(200)
    after_gold = page.evaluate("() => ({ gems: save.gems, gold: shopChar().gold, msg: document.getElementById('shop-msg').textContent })")
    page.locator('#shop-items .shop-card', has_text='가방 확장').click(); page.wait_for_timeout(200)
    after_cap = page.evaluate("() => ({ gems: save.gems, cap: invCap(), msg: document.getElementById('shop-msg').textContent })")
    inv_before_gacha = page.evaluate("() => shopChar().inventory.length")
    page.locator('#btn-gacha-1').click(); page.wait_for_timeout(300)
    after_gacha = page.evaluate("() => ({ gems: save.gems, inv: shopChar().inventory.length, revealVisible: !document.getElementById('gacha-reveal').classList.contains('hidden'), lastGacha: lastGacha.length })")
    page.wait_for_timeout(1600)
    page.evaluate("() => { if (typeof closeGachaReveal === 'function') closeGachaReveal(); }"); page.wait_for_timeout(200)
    out['legit_shop'] = {'after_gold': after_gold, 'after_cap': after_cap, 'after_gacha': after_gacha, 'inv_before_gacha': inv_before_gacha}
    out['legit_ok'] = bool(after_gold['gems'] == 450 and after_gold['gold'] == before['gold'] + 5000
                           and after_cap['gems'] == 350 and after_cap['cap'] == before['cap'] + 20
                           and after_gacha['gems'] == 320 and after_gacha['inv'] == inv_before_gacha + 1 and after_gacha['lastGacha'] == 1)
    page.locator('#btn-shop-close').click(); page.wait_for_timeout(400)

    # ---- 스태미나 팝업: 광고 초기화 잠금 (눌러도 지급 0) + 보석 초기화 보존
    page.evaluate("() => { save.stamina.cur = 20; save.stamina.lastAt = Date.now(); save.stamina.adDate = ''; save.gems = 300; persist(); }")
    page.locator('#hub-stamina').click(); page.wait_for_timeout(400)
    out['stamina_ui'] = page.evaluate(r"""() => { const ad = document.getElementById('btn-stamina-ad'), paid = document.getElementById('btn-stamina-paid');
        return { visible: !document.getElementById('screen-stamina').classList.contains('hidden'),
                 cur: save.stamina.cur,
                 adText: ad.textContent, adLocked: ad.classList.contains('locked'), adDisabled: ad.disabled,
                 adNote: document.getElementById('stamina-ad-note').textContent,
                 paidText: paid.textContent, paidDisabled: paid.disabled, paidNote: document.getElementById('stamina-paid-note').textContent,
                 screenAdNull: document.getElementById('screen-ad') === null }; }""")
    page.screenshot(path=str(SHOTS / 'stamina_locked_1280x720.png'))
    page.locator('#btn-stamina-ad').click()
    page.wait_for_timeout(6500)   # 광고가 없는 웹 미리보기: 지연 지급이 일어나는지 확인(지급 0 이어야 함)
    out['stamina_after_ad_click'] = page.evaluate(r"""() => ({ cur: save.stamina.cur, adDate: save.stamina.adDate,
        msg: document.getElementById('stamina-msg').textContent, adTimerType: typeof adTimer,
        visible: !document.getElementById('screen-stamina').classList.contains('hidden'),
        screenAdNull: document.getElementById('screen-ad') === null, gems: save.gems })""")
    page.locator('#btn-stamina-paid').click(); page.wait_for_timeout(500)
    out['stamina_after_paid'] = page.evaluate(r"""() => ({ cur: save.stamina.cur, gems: save.gems,
        lsGems: JSON.parse(localStorage.getItem(SAVE_KEY)).gems, lsCur: JSON.parse(localStorage.getItem(SAVE_KEY)).stamina.cur })""")
    page.locator('#btn-stamina-close').click(); page.wait_for_timeout(300)

    # v3.0.7: 광고 플러그인이 없는 웹 미리보기 → 버튼은 활성, 눌러도 지급 없이 '불러오지 못했어요' 안내
    out['ad_blocked'] = bool(
        (not out['stamina_ui']['adLocked']) and out['stamina_ui']['adDisabled'] is False
        and '광고 보고 전체 초기화' in out['stamina_ui']['adText']
        and '끝까지 시청' in out['stamina_ui']['adNote'] and out['stamina_ui']['paidDisabled'] is False
        and out['stamina_after_ad_click']['cur'] == 20 and out['stamina_after_ad_click']['adDate'] == ''
        and '광고를 불러오지 못했어요' in out['stamina_after_ad_click']['msg'] and out['stamina_after_ad_click']['adTimerType'] == 'undefined'
        and out['stamina_after_ad_click']['visible'] and out['stamina_after_ad_click']['screenAdNull'] and out['stamina_after_ad_click']['gems'] == 300)
    out['paid_refill_ok'] = bool(out['stamina_after_paid']['cur'] == 100 and out['stamina_after_paid']['gems'] == 270
                                 and out['stamina_after_paid']['lsGems'] == 270 and out['stamina_after_paid']['lsCur'] == 100)

    # ---- 설정: 테스트 해금 버튼 없음 + 흔들림 토글 보존
    page.locator('#qf-settings').click(); page.wait_for_timeout(350)   # 허브 빠른 메뉴의 설정
    out['settings'] = page.evaluate(r"""() => { const s = document.getElementById('screen-settings');
        return { visible: !s.classList.contains('hidden'),
                 btnTexts: [...s.querySelectorAll('button')].map(b => b.innerText.trim()),
                 hasShake: !!document.getElementById('btn-shake-toggle'), hasLabel: !!document.getElementById('shake-toggle-label'),
                 hasUnlockTest: s.innerText.includes('해금') || s.innerText.includes('테스트'),
                 text: s.innerText }; }""")
    page.locator('#btn-settings-close').click(); page.wait_for_timeout(250)

    out['shop_ui_ok'] = bool(
        out['shop_open']['shopVisible'] and '출시 준비 중' in out['shop_open']['header']
        and len(out['shop_open']['packs']) == 4
        and all(pk['locked'] and pk['dataLocked'] == 'release-prep' and pk['disabled'] is False
                and '출시 준비 중' in pk['txt'] and '₩' in pk['txt'] and '테스트' not in pk['txt'] for pk in out['shop_open']['packs'])
        and any(it['locked'] and '초보자 패키지' in it['txt'] and '₩3,300' in it['txt'] and '출시 준비 중' in it['txt'] for it in out['shop_open']['items'])
        and '테스트' not in out['shop_open']['allShopText'] and '실결제' not in out['shop_open']['allShopText'])
    out['settings_ok'] = bool(out['settings']['visible'] and out['settings']['hasShake'] and not out['settings']['hasUnlockTest'])
    out['errors'] = list(errs)
    out['pass'] = bool(out['shop_ui_ok'] and out['grant_blocked'] and out['legit_ok'] and out['ad_blocked']
                       and out['paid_refill_ok'] and out['settings_ok'] and len(errs) == 0)
    res['checks']['p0_shop'] = out
    res.setdefault('errors', []).extend([f'p0_shop: {e}' for e in errs])
    save_res(res)
    print('p0_shop pass', out['pass'], '| ui', out['shop_ui_ok'], 'grant_blocked', out['grant_blocked'], 'legit', out['legit_ok'],
          'ad_blocked', out['ad_blocked'], 'paid', out['paid_refill_ok'], 'settings', out['settings_ok'], 'errs', len(errs))
    b.close()
    srv.shutdown()
    return out


# ---------------------------------------------------------------- combat smoke + audio hooks
def run_combat(p):
    res = load_res()
    out = {}
    srv, port = start_server(ROOT / 'www')
    base = f'http://127.0.0.1:{port}/'
    b, ctx, page, errs = new_page(p)
    resp = {}
    page.on('response', lambda r: resp.__setitem__(r.url.split('/')[-1], r.status) if r.url.endswith('.mp3') else None)
    page.goto(base + 'index.html', wait_until='load'); page.wait_for_timeout(1200)
    to_hub(page)
    page.locator('#tile-dungeon').click(); page.wait_for_timeout(600)
    page.locator('.world-card').nth(0).click(); page.wait_for_timeout(500)
    page.locator('#btn-start-solo').click(); page.wait_for_timeout(1800)
    out['enter_game'] = page.evaluate(r"""() => ({ screen: G.screen, stage: G.stage && G.stage.name, enemies: G.enemies.length,
        mfEnabled: mfEnabled(), recTotal: MF_REC.total, mf: typeof window.__EW_MF, vfx: typeof window.__EW_VFX,
        trackKey: AudioSys.trackKey, bgmPlaying: AudioSys.trackAudio ? !AudioSys.trackAudio.paused : null,
        bgmSrc: AudioSys.trackAudio ? AudioSys.trackAudio.getAttribute('src') : null,
        sfxManifest: Object.keys(window.__EW_SFX_MANIFEST || {}).length, bgmManifest: Object.keys(window.__EW_BGM_MANIFEST || {}).length,
        useSynthSfx: AudioSys.useSynthSfx, useSynthBgm: AudioSys.useSynthBgm })""")
    page.wait_for_timeout(700)

    # 실제 입력(J 공격 유지 → K 스킬)으로 전투 스모크
    setup = page.evaluate(r"""() => { const p = G.player, e = G.enemies.find(x => x.hp > 0);
        if (e) { e.x = p.x + 70; e.y = p.y; }
        G.hitstop = 0; G.shake = 0; p.mp = 999; p.cd = [0, 0, 0];
        return { px: p.x, enemyHp: e ? e.hp : null, enemyMax: e ? e.maxHp : null }; }""")
    page.keyboard.down('j'); page.wait_for_timeout(600); page.keyboard.up('j')
    page.wait_for_timeout(120)
    page.keyboard.press('k'); page.wait_for_timeout(120)
    out['combat'] = page.evaluate(r"""() => { const p = G.player;
        return { screen: G.screen, hurt: G.enemies.filter(e => e.hp < e.maxHp).length, kills: G.kills || 0, combo: G.combo || 0,
                 hitstop: +(G.hitstop || 0).toFixed(4), shake: +(G.shake || 0).toFixed(2),
                 animKind: p.anim ? p.anim.kind : null, animFx: p.anim ? (p.anim.fx || null) : null,
                 clips: [...new Set(MF_REC.rows.map(r => r.clip))].sort(), recTotal: MF_REC.total,
                 effects: G.effects.length, projectiles: G.projectiles.length, texts: G.texts.length,
                 mp: p.mp, cd: p.cd.map(x => +x.toFixed(2)) }; }""")
    page.screenshot(path=str(SHOTS / 'combat_smoke_1280x720.png'))

    # 오디오 정지 훅 (BGM + SFX) — v3.0.5 그대로 보존 확인
    out['hooks'] = page.evaluate(r"""async () => {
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
        AudioSys.stopAllAudio();
        o.stopAllAudio = { active: AudioSys.activeSfx.size, sfxPlaying: anySfxPlaying(), bgmPaused: AudioSys.trackAudio.paused, trackKey: AudioSys.trackKey };
        return o; }""")
    out['mp3_responses'] = dict(resp)
    out['errors'] = list(errs)
    b.close()
    srv.shutdown()

    eg = out['enter_game']; cb = out['combat']; hk = out['hooks']
    out['pass'] = bool(
        eg['screen'] == 'game' and eg['enemies'] > 0 and eg['mfEnabled'] is True and eg['recTotal'] > 0
        and eg['mf'] == 'undefined' and eg['vfx'] == 'undefined' and eg['bgmPlaying'] is True
        and eg['sfxManifest'] == 12 and eg['bgmManifest'] == 9 and eg['useSynthSfx'] is False and eg['useSynthBgm'] is False
        and (eg['bgmSrc'] or '').endswith('.mp3')
        and cb['screen'] == 'game' and (cb['hurt'] > 0 or cb['kills'] > 0 or cb['combo'] > 0)
        and 'attack' in cb['clips']
        and hk['sfx_active_before'] >= 2 and hk['sfx_playing_before'] is True and hk['bgm_playing_before'] is True
        and hk['pagehide']['active'] == 0 and hk['pagehide']['sfxPlaying'] is False and hk['pagehide']['bgmPaused'] is True and hk['pagehide']['wasPlaying'] is True
        and hk['pageshow']['bgmResumed'] is True
        and hk['blur']['active'] == 0 and hk['blur']['sfxPlaying'] is False and hk['blur']['bgmPaused'] is True and hk['focus']['bgmResumed'] is True
        and hk['visibility']['active'] == 0 and hk['visibility']['sfxPlaying'] is False and hk['visibility']['bgmPaused'] is True and hk['visibility_resumed']['bgmResumed'] is True
        and hk['beforeunload']['active'] == 0 and hk['beforeunload']['sfxPlaying'] is False and hk['beforeunload']['bgmPaused'] is True
        and hk['freeze']['active'] == 0 and hk['freeze']['sfxPlaying'] is False and hk['freeze']['bgmPaused'] is True and hk['freeze_resumed']['bgmResumed'] is True
        and hk['stopAllAudio']['active'] == 0 and hk['stopAllAudio']['sfxPlaying'] is False and hk['stopAllAudio']['bgmPaused'] is True
        and hk['stopAllAudio']['trackKey'] is None
        and len(errs) == 0)
    res['checks']['p0_combat'] = out
    res.setdefault('errors', []).extend([f'p0_combat: {e}' for e in errs])
    save_res(res)
    print('p0_combat pass', out['pass'], '| enter', eg['screen'], eg['trackKey'], '| combat', cb,
          '| hook pagehide', hk['pagehide'], '| errs', len(errs))
    return out


def finalize():
    res = load_res()
    checks = res.get('checks', {})
    parts = {k: bool(checks.get(k, {}).get('pass')) for k in ['p0_static', 'p0_hooks', 'p0_shop', 'p0_combat']}
    res['summary_p0'] = {'parts': parts, 'passed': sum(parts.values()), 'total': len(parts), 'all_pass': all(parts.values())}
    save_res(res)
    print('SUMMARY', res['summary_p0'])
    return res['summary_p0']['all_pass']


def main():
    what = sys.argv[1] if len(sys.argv) > 1 else 'all'
    if what in ('static', 'all'):
        run_static()
    if what == 'static':
        return 0 if finalize() else 1
    with sync_playwright() as p:
        if what in ('hooks', 'all'):
            run_hooks(p)
        if what in ('shop', 'all'):
            run_shop(p)
        if what in ('combat', 'all'):
            run_combat(p)
    return 0 if finalize() else 1


if __name__ == '__main__':
    sys.exit(main())
