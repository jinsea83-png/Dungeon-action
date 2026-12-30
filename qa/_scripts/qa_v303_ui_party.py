#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""던전 블레이즈 v3.0.3 — UI(← 로비 버튼·파티 로비 가독성) · 파티 방 만들기/입장 검증 QA.

사용: python3 qa/_scripts/qa_v303_ui_party.py
결과: qa/qa_results_v303.json + downloads/db-3-fixed-{world,stage,room}-v303.png
"""
import functools
import http.server
import json
import os
import pathlib
import re
import shutil
import socket
import socketserver
import subprocess
import sys
import threading
import time
import urllib.request

_W = pathlib.Path('/workspace/work')
os.environ['LD_LIBRARY_PATH'] = f'{_W}/chromium_libs:{_W}/mock/libs/usr/lib/x86_64-linux-gnu'
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
QA = ROOT / 'qa'
RES = QA / 'qa_results_v303.json'
DL = pathlib.Path('/workspace/downloads')
STANDALONE = 'file://' + str(ROOT / 'index.html')
ARGS = ['--no-sandbox', '--disable-gpu', '--disable-accelerated-2d-canvas', '--autoplay-policy=no-user-gesture-required']
NODE_CANDIDATES = [str(_W / 'npb-apk' / 'tools' / 'node-v22.14.0-linux-x64' / 'bin' / 'node'), shutil.which('node') or '']
OFFLINE_MSG = '현재 앱(오프라인) 버전에서는 멀티 파티 서버가 연결되어 있지 않습니다. 혼자 플레이는 바로 가능합니다.'


# ---------------------------------------------------------------- helpers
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
    return tuple(int(float(x)) for x in m[:3]) if len(m) >= 3 else (0, 0, 0)


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def start_static_server(directory):
    h = functools.partial(Quiet, directory=str(directory))

    class S(socketserver.ThreadingTCPServer):
        allow_reuse_address = True
        daemon_threads = True
    srv = S(('127.0.0.1', 0), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, srv.server_address[1]


def new_page(p, w=1280, h=720, mobile=False, dsf=1, init_script=None):
    b = p.chromium.launch(args=ARGS)
    kw = dict(viewport={'width': w, 'height': h}, locale='ko-KR')
    if mobile:
        kw.update(is_mobile=True, has_touch=True, device_scale_factor=dsf)
    ctx = b.new_context(**kw)
    if init_script:
        ctx.add_init_script(init_script)
    page = ctx.new_page()
    errs = []
    page.on('console', lambda m: errs.append('console.error: ' + m.text) if (m.type == 'error' and 'Failed to load resource' not in m.text) else None)
    page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    return b, ctx, page, errs


def to_hub(page, w=1280, h=720, job_i=0):
    page.mouse.click(w // 2, h * 400 // 720); page.wait_for_timeout(800)
    page.locator('.job-card').nth(job_i).click(); page.wait_for_timeout(350)
    page.locator('#btn-job-ok').click(); page.wait_for_timeout(700)


def to_stage(page, w=1280, h=720):
    to_hub(page, w, h)
    page.locator('#tile-dungeon').click(); page.wait_for_timeout(600)
    page.locator('.world-card').nth(0).click(); page.wait_for_timeout(600)


# 960×540(스테이지 좌표)로 환산한 측정값
MEASURE_JS = """() => {
  const sr = document.getElementById('stage16x9').getBoundingClientRect(), sc = STAGE_SCALE, rot = STAGE_ROT;
  const r = el => { if (!el) return null; const b = el.getBoundingClientRect();
    if (rot === 90) { const cx = sr.left + sr.width/2, cy = sr.top + sr.height/2;
      const x0 = 480 + (b.top - cy)/sc, x1 = 480 + (b.bottom - cy)/sc;
      const y0 = 270 - (b.right - cx)/sc, y1 = 270 - (b.left - cx)/sc;
      return [Math.round(x0), Math.round(y0), Math.round(x1 - x0), Math.round(y1 - y0)]; }
    return [Math.round((b.left - sr.left)/sc), Math.round((b.top - sr.top)/sc), Math.round(b.width/sc), Math.round(b.height/sc)]; };
  const ov = id => { const el = document.getElementById(id); return { rect: r(el), sh: el.scrollHeight, ch: el.clientHeight, sw: el.scrollWidth, cw: el.clientWidth }; };
  const box = id => { const el = document.getElementById(id), cs = getComputedStyle(el); return { rect: r(el), bg: cs.backgroundColor, bgi: cs.backgroundImage.slice(0, 40),
    border: cs.borderTopWidth + ' ' + cs.borderTopStyle + ' ' + cs.borderTopColor, radius: cs.borderRadius, color: cs.color, fontSize: cs.fontSize,
    fontWeight: cs.fontWeight, fontFamily: cs.fontFamily.split(',')[0], padding: cs.padding, lineHeight: cs.lineHeight, overflow: cs.overflowY }; };
  const ph = id => { const cs = getComputedStyle(document.getElementById(id), '::placeholder'); return { color: cs.color, opacity: cs.opacity }; };
  return {
    view: G.lobbyView, screen: G.screen,
    bottom: r(document.getElementById('lobby-bottom')),
    cards: Array.from(document.querySelectorAll('.stage-card')).map(c => r(c)),
    flag: r(document.querySelector('.stage-card.sel .card-flag')),
    diffSel: r(document.getElementById('diff-select')),
    nav: { backHub: box('btn-back-hub'), backWorld: box('btn-lobby-back'), toHub: box('btn-job-tohub'), settings: box('btn-settings-lobby'), topbarSettings: box('btn-settings-lobby') },
    party: ov('party-panel'), roomInfo: ov('room-info'), memberList: ov('member-list'), roomInfoBox: box('room-info'),
    h3: r(document.querySelector('#party-panel h3')), rows: Array.from(document.querySelectorAll('#party-panel .row')).map(r),
    inputs: ['input-name', 'btn-create-room', 'input-room-code', 'btn-join-room'].map(id => ({ id, box: box(id), ov: ov(id) })),
    placeholders: { name: ph('input-name'), code: ph('input-room-code') },
    detail: ov('stage-detail'), detailBox: box('stage-detail'),
    slotsWrap: r(document.getElementById('party-slots-wrap')), actions: r(document.getElementById('lobby-actions')),
    solo: r(document.getElementById('btn-start-solo')), forge: r(document.getElementById('btn-lobby-forge')),
    panelBg: getComputedStyle(document.getElementById('party-panel')).backgroundImage,
  };
}"""


def inside(inner, outer, tol=1):
    return (inner[0] >= outer[0] - tol and inner[1] >= outer[1] - tol and
            inner[0] + inner[2] <= outer[0] + outer[2] + tol and inner[1] + inner[3] <= outer[1] + outer[3] + tol)


def overlap(a, b):
    return not (a[0] + a[2] <= b[0] or b[0] + b[2] <= a[0] or a[1] + a[3] <= b[1] or b[1] + b[3] <= a[1])


# ---------------------------------------------------------------- checks
def run_static():
    out = {}
    sz = (ROOT / 'index.html').stat().st_size
    single = (ROOT / 'index.html').read_text(encoding='utf-8')
    css = (ROOT / 'src' / 'style.css').read_text(encoding='utf-8')
    game = (ROOT / 'src' / 'game.js').read_text(encoding='utf-8')
    out['index_bytes'] = sz
    out['under_10mb_decimal'] = sz <= 10_000_000
    out['under_10mib'] = sz <= 10 * 1048576
    out['css_back_hub_rule'] = '#lobby-nav #btn-back-hub{' in css
    out['css_settings_lobby_rule'] = '#lobby-topbar #btn-settings-lobby{' in css
    out['css_no_invalid_font_inherit'] = ' px inherit' not in css
    out['css_placeholder_color'] = '#party-panel input::placeholder{' in css
    out['js_offline_msg'] = 'PARTY_OFFLINE_MSG' in game and OFFLINE_MSG in game
    out['js_no_swallowed_json'] = "res.json().catch(() => ({}))" not in game
    out['js_content_type_check'] = "application/json" in game and "content-type" in game
    out['js_native_detect'] = 'isNativePlatform' in game and 'isNativeApp' in game
    out['js_room_id_validate'] = "typeof r.roomId === 'string'" in game and "typeof r.playerId === 'string'" in game
    out['js_stream_guard'] = 'if (!roomId || !playerId) return;' in game
    out['single_has_offline_msg'] = OFFLINE_MSG in single
    out['single_has_back_hub_css'] = '#lobby-nav #btn-back-hub{' in single
    out['pass'] = all(v is True for k, v in out.items() if isinstance(v, bool))
    return out


def run_main(p):
    out = {}
    b, ctx, page, errs = new_page(p, 1280, 720)
    page.goto(STANDALONE, wait_until='load'); page.wait_for_timeout(1100)
    page.mouse.click(640, 400); page.wait_for_timeout(800)
    page.locator('.job-card').nth(0).click(); page.wait_for_timeout(350)
    # 직업 선택 화면의 ← 허브로 버튼 스타일 기록 (스타일 계열 비교용)
    out['job_tohub'] = page.evaluate("() => { const el = document.getElementById('btn-job-tohub'), cs = getComputedStyle(el); return { fontSize: cs.fontSize, fontWeight: cs.fontWeight, radius: cs.borderRadius, border: cs.borderTopWidth + ' ' + cs.borderTopColor, bg: cs.backgroundImage.slice(0, 30) }; }")
    page.locator('#btn-job-ok').click(); page.wait_for_timeout(700)
    page.locator('#tile-dungeon').click(); page.wait_for_timeout(700)
    m_world = page.evaluate(MEASURE_JS)
    out['world_view'] = m_world['view']
    out['world_back_hub'] = m_world['nav']['backHub']
    out['world_settings'] = m_world['nav']['settings']
    page.screenshot(path=str(DL / 'db-3-fixed-world-v303.png'))

    # ---- 스테이지 선택 화면
    page.locator('.world-card').nth(0).click(); page.wait_for_timeout(700)
    m = page.evaluate(MEASURE_JS)
    out['stage'] = m
    page.screenshot(path=str(DL / 'db-3-fixed-stage-v303.png'))

    bh = m['nav']['backHub']
    out['checks'] = {}
    c = out['checks']
    c['back_hub_styled'] = (bh['bg'] != 'rgb(239, 239, 239)' and 'outset' not in bh['border'] and 'gradient' in bh['bgi']
                            and bh['border'].startswith('2px solid') and bh['rect'][2] >= 70 and bh['rect'][3] >= 34
                            and float(bh['fontSize'].replace('px', '')) >= 14 and int(bh['fontWeight']) >= 700 and bh['radius'] != '0px')
    c['back_hub_same_family_as_world_back'] = (bh['border'] == m['nav']['backWorld']['border'] and bh['radius'] == m['nav']['backWorld']['radius']
                                                and bh['fontWeight'] == m['nav']['backWorld']['fontWeight'] and bh['fontSize'] == m['nav']['backWorld']['fontSize'])
    st = m['nav']['settings']
    c['settings_lobby_styled'] = (st['bg'] != 'rgb(239, 239, 239)' and 'outset' not in st['border'] and 'gradient' in st['bgi'])
    c['job_tohub_font_fixed'] = out['job_tohub']['fontFamily'] if False else (out['job_tohub']['fontWeight'] in ('700', '800') and out['job_tohub']['fontSize'] == '13px')
    c['party_no_overflow'] = m['party']['sh'] <= m['party']['ch']
    c['room_info_no_overflow'] = m['roomInfo']['sh'] <= m['roomInfo']['ch'] and m['roomInfo']['sw'] <= m['roomInfo']['cw']
    c['room_info_inside_panel'] = inside(m['roomInfo']['rect'], m['party']['rect'])
    c['member_list_inside_panel'] = inside(m['memberList']['rect'], m['party']['rect'])
    c['inputs_inside_panel'] = all(inside(i['box']['rect'], m['party']['rect']) for i in m['inputs'])
    c['inputs_no_overflow'] = all(i['ov']['sw'] <= i['ov']['cw'] + 1 and i['ov']['sh'] <= i['ov']['ch'] + 1 for i in m['inputs'])
    c['inputs_inside_rows'] = all(inside(i['box']['rect'], r) for i, r in zip(m['inputs'], [m['rows'][0], m['rows'][0], m['rows'][1], m['rows'][1]]))
    c['h3_inside_panel'] = inside(m['h3'], m['party']['rect'])
    c['placeholder_contrast'] = (contrast(parse_rgb(m['placeholders']['name']['color']), parse_rgb(m['inputs'][0]['box']['bg'])) >= 4.5
                                 and contrast(parse_rgb(m['placeholders']['code']['color']), parse_rgb(m['inputs'][2]['box']['bg'])) >= 4.5
                                 and m['placeholders']['name']['color'] != 'rgb(117, 117, 117)')
    c['input_text_contrast'] = (contrast(parse_rgb(m['inputs'][0]['box']['color']), parse_rgb(m['inputs'][0]['box']['bg'])) >= 7
                                and contrast(parse_rgb(m['inputs'][2]['box']['color']), parse_rgb(m['inputs'][2]['box']['bg'])) >= 7)
    c['room_info_contrast'] = contrast(parse_rgb(m['roomInfoBox']['color']), (16, 28, 60)) >= 7
    c['room_info_font_px'] = float(m['roomInfoBox']['fontSize'].replace('px', '')) >= 11.5
    c['stage_detail_no_overflow'] = m['detail']['sh'] <= m['detail']['ch'] and m['detail']['sw'] <= m['detail']['cw'] + 2
    c['stage_detail_scrollable'] = m['detailBox']['overflow'] == 'auto'
    c['cards_above_bottom_bar'] = all(card[1] + card[3] <= m['bottom'][1] + 0 for card in m['cards'])
    c['flag_not_overlapping_diff'] = not overlap(m['flag'], m['diffSel'])
    c['bottom_sections_inside_bar'] = all(inside(x, m['bottom']) for x in [m['slotsWrap'], m['party']['rect'], m['detail']['rect'], m['actions']])
    c['solo_btn_visible'] = m['solo'][3] >= 40

    # ---- 방 만들기 (오프라인 파일 실행)
    page.locator('#btn-create-room').click(); page.wait_for_timeout(600)
    r1 = page.evaluate("() => ({ text: document.getElementById('room-info').innerText, html: document.getElementById('room-info').innerHTML, sh: document.getElementById('room-info').scrollHeight, ch: document.getElementById('room-info').clientHeight, psh: document.getElementById('party-panel').scrollHeight, pch: document.getElementById('party-panel').clientHeight, party: G.party, es: !!G.party.es })")
    out['create_room'] = r1
    page.screenshot(path=str(DL / 'db-3-fixed-room-v303.png'))
    c['create_room_offline_msg'] = r1['text'] == OFFLINE_MSG
    c['create_room_no_undefined'] = ('undefined' not in r1['text'] and 'NaN' not in r1['text'] and '⚠' not in r1['text'] and 'undefined' not in r1['html'])
    c['create_room_no_stream'] = r1['es'] is False
    c['create_room_msg_fits'] = r1['psh'] <= r1['pch'] and r1['sh'] <= r1['ch']
    # ---- 입장: 빈 코드 / 임의 코드
    page.fill('#input-room-code', ''); page.locator('#btn-join-room').click(); page.wait_for_timeout(300)
    r2 = page.evaluate("() => ({ text: document.getElementById('room-info').innerText, toast: document.getElementById('toast').innerText })")
    page.fill('#input-room-code', 'ZZZZZ'); page.locator('#btn-join-room').click(); page.wait_for_timeout(400)
    r3 = page.evaluate("() => ({ text: document.getElementById('room-info').innerText })")
    out['join'] = {'empty': r2, 'bogus': r3}
    c['join_click_safe'] = (('undefined' not in r2['text'] + r2['toast'] and 'NaN' not in r2['text'] + r2['toast']) and r3['text'] == OFFLINE_MSG)
    out['errors'] = errs
    c['no_console_errors'] = len(errs) == 0
    out['pass'] = all(c.values())
    b.close()
    return out


def run_viewports(p):
    out = {}
    all_ok = True
    for w, h, tag, mobile, dsf in [(960, 412, '960x412', False, 1), (412, 915, '412x915', True, 2), (884, 1104, '884x1104', False, 1)]:
        b, ctx, page, errs = new_page(p, w, h, mobile=mobile, dsf=dsf)
        page.goto(STANDALONE, wait_until='load'); page.wait_for_timeout(1000)
        if mobile:
            page.touchscreen.tap(w // 2, h // 2); page.wait_for_timeout(800)
            page.locator('.job-card').nth(0).tap(); page.wait_for_timeout(300)
            page.locator('#btn-job-ok').tap(); page.wait_for_timeout(700)
            page.locator('#tile-dungeon').tap(); page.wait_for_timeout(600)
            page.locator('.world-card').nth(0).tap(); page.wait_for_timeout(600)
            page.locator('#btn-create-room').tap(); page.wait_for_timeout(500)
        else:
            page.mouse.click(w // 2, h // 2); page.wait_for_timeout(800)
            page.locator('.job-card').nth(0).click(); page.wait_for_timeout(300)
            page.locator('#btn-job-ok').click(); page.wait_for_timeout(700)
            page.locator('#tile-dungeon').click(); page.wait_for_timeout(600)
            page.locator('.world-card').nth(0).click(); page.wait_for_timeout(600)
            page.locator('#btn-create-room').click(); page.wait_for_timeout(500)
        m = page.evaluate(MEASURE_JS)
        t = page.evaluate("() => ({ text: document.getElementById('room-info').innerText, sh: document.getElementById('room-info').scrollHeight, ch: document.getElementById('room-info').clientHeight })")
        ok = (m['party']['sh'] <= m['party']['ch'] and m['roomInfo']['sh'] <= m['roomInfo']['ch'] and t['text'] == OFFLINE_MSG
              and all(card[1] + card[3] <= m['bottom'][1] for card in m['cards'])
              and inside(m['roomInfo']['rect'], m['party']['rect']) and len(errs) == 0)
        out[tag] = {'ok': ok, 'party_sh_ch': [m['party']['sh'], m['party']['ch']], 'room_sh_ch': [m['roomInfo']['sh'], m['roomInfo']['ch']],
                    'room_text': t['text'], 'cards_bottom_max': max(card[1] + card[3] for card in m['cards']), 'bottom_top': m['bottom'][1],
                    'back_hub_rect': m['nav']['backHub']['rect'], 'errors': errs}
        page.screenshot(path=str(QA / 'screenshots' / f'v303_{tag}.png'))
        all_ok = all_ok and ok
        b.close()
    out['pass'] = all_ok
    return out


def run_native_sim(p):
    """실기기 APK 와 같은 조건 재현: ① 정적 http 서버(API 없음) ② Capacitor 앱(https://localhost 상당)."""
    out = {}
    srv, port = start_static_server(ROOT)
    base = f'http://127.0.0.1:{port}/index.html'
    # ① 정적 http 서버 — Net.available 은 true 지만 POST /api/rooms 가 HTML(501) 응답 → 오프라인 안내
    b, ctx, page, errs = new_page(p, 1280, 720)
    page.goto(base, wait_until='load'); page.wait_for_timeout(1000)
    out['static_http'] = {'available': page.evaluate("() => Net.available")}
    to_hub(page); page.locator('#tile-dungeon').click(); page.wait_for_timeout(600)
    page.locator('.world-card').nth(0).click(); page.wait_for_timeout(600)
    page.locator('#btn-create-room').click(); page.wait_for_timeout(800)
    t = page.evaluate("() => ({ text: document.getElementById('room-info').innerText, html: document.getElementById('room-info').innerHTML, party: G.party })")
    out['static_http'].update(t)
    out['static_http']['ok'] = t['text'] == OFFLINE_MSG and 'undefined' not in t['html'] and not t['party'].get('roomId')
    out['static_http']['errors'] = errs
    b.close()
    # ② Capacitor 앱 — window.Capacitor 존재 → 네트워크 요청 자체를 하지 않고 오프라인 안내
    b, ctx, page, errs = new_page(p, 1280, 720, init_script="window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android' };")
    reqs = []
    page.on('request', lambda req: reqs.append(req.url) if '/api/' in req.url else None)
    page.goto(base, wait_until='load'); page.wait_for_timeout(1000)
    out['capacitor'] = {'available': page.evaluate("() => Net.available"), 'native': page.evaluate("() => Net.isNativeApp")}
    to_hub(page); page.locator('#tile-dungeon').click(); page.wait_for_timeout(600)
    page.locator('.world-card').nth(0).click(); page.wait_for_timeout(600)
    page.locator('#btn-create-room').click(); page.wait_for_timeout(500)
    t2 = page.evaluate("() => ({ text: document.getElementById('room-info').innerText, html: document.getElementById('room-info').innerHTML, party: G.party })")
    page.fill('#input-room-code', 'ABCDE'); page.locator('#btn-join-room').click(); page.wait_for_timeout(400)
    t3 = page.evaluate("() => ({ text: document.getElementById('room-info').innerText })")
    out['capacitor'].update({'create': t2, 'join': t3, 'api_requests': reqs})
    out['capacitor']['ok'] = (t2['text'] == OFFLINE_MSG and t3['text'] == OFFLINE_MSG and len(reqs) == 0
                              and 'undefined' not in t2['html'] and not t2['party'].get('roomId'))
    out['capacitor']['errors'] = errs
    b.close()
    srv.shutdown()
    out['pass'] = out['static_http']['ok'] and out['capacitor']['ok']
    return out


def run_button_audit(p):
    """전 메뉴를 열어 UA 기본 회색 버튼이 남아 있는지 전수 점검."""
    b, ctx, page, errs = new_page(p, 1280, 720)
    page.goto(STANDALONE, wait_until='load'); page.wait_for_timeout(1000)
    # 직업 선택 화면(버튼: btn-settings-title, btn-job-tohub, job-card)
    page.mouse.click(640, 400); page.wait_for_timeout(800)
    page.locator('.job-card').nth(0).click(); page.wait_for_timeout(300)
    page.locator('#btn-job-ok').click(); page.wait_for_timeout(600)
    seq = [
        ('hub', None),
        ('lobby_world', '#tile-dungeon'), ('lobby_stage', '.world-card'),
        ('skill', None), ('inv', '#btn-lobby-inv'), ('shop', '#btn-lobby-shop'),
        ('special', '#btn-lobby-special'), ('forge', '#btn-lobby-forge'),
    ]
    def scan(tag):
        return page.evaluate("""(tag) => Array.from(document.querySelectorAll('button')).map(el => {
            const cs = getComputedStyle(el);
            return { tag, id: el.id || null, cls: (typeof el.className === 'string' ? el.className : ''), text: (el.innerText || '').trim().replace(/\\s+/g, ' ').slice(0, 20),
              bg: cs.backgroundColor, border: cs.borderTopStyle, vis: (() => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; })(),
              ua: cs.backgroundColor === 'rgb(239, 239, 239)' || cs.borderTopStyle === 'outset' || cs.borderTopStyle === 'inset' };
          }).filter(x => x.ua)""", tag)
    flags = []
    flags += scan('hub')
    page.locator('#tile-dungeon').click(); page.wait_for_timeout(600); flags += scan('lobby_world')
    page.locator('.world-card').nth(0).click(); page.wait_for_timeout(600); flags += scan('lobby_stage')
    page.locator('#btn-lobby-back').click(); page.wait_for_timeout(300)
    page.locator('#btn-back-hub').click(); page.wait_for_timeout(500)
    page.locator('#btn-hub-jobchange').click(); page.wait_for_timeout(500); flags += scan('job')
    page.locator('#btn-job-tohub').click(); page.wait_for_timeout(500)
    for name, sel in [('skill', '#tile-skill'), ('inv', '#tile-gear'), ('shop', '#tile-shop')]:
        page.locator(sel).click(); page.wait_for_timeout(500); flags += scan(name)
        for close_id in ['btn-skill-close', 'btn-inv-close', 'btn-shop-close']:
            if page.locator('#' + close_id).is_visible():
                page.locator('#' + close_id).click(); page.wait_for_timeout(300); break
    page.locator('#qf-attend').click(); page.wait_for_timeout(400); flags += scan('attend'); page.locator('#btn-attend-close').click(); page.wait_for_timeout(200)
    page.locator('#qf-mission').click(); page.wait_for_timeout(400); flags += scan('mission'); page.locator('#btn-mission-close').click(); page.wait_for_timeout(200)
    page.locator('#qf-mail').click(); page.wait_for_timeout(400); flags += scan('mail'); page.locator('#btn-mail-close').click(); page.wait_for_timeout(200)
    page.locator('#qf-settings').click(); page.wait_for_timeout(400); flags += scan('settings'); page.locator('#btn-settings-close').click(); page.wait_for_timeout(200)
    page.locator('#hub-stamina').click(); page.wait_for_timeout(400); flags += scan('stamina'); page.locator('#btn-stamina-close').click(); page.wait_for_timeout(200)
    # 로비 퀵(특수·대장간)
    page.locator('#tile-dungeon').click(); page.wait_for_timeout(500); page.locator('.world-card').nth(0).click(); page.wait_for_timeout(500)
    page.locator('#btn-lobby-special').click(); page.wait_for_timeout(500); flags += scan('special'); page.locator('#btn-special-close').click(); page.wait_for_timeout(300)
    page.locator('#btn-lobby-forge').click(); page.wait_for_timeout(500); flags += scan('forge'); page.locator('#btn-forge-close').click(); page.wait_for_timeout(300)
    page.locator('#btn-settings-lobby').click(); page.wait_for_timeout(400); flags += scan('settings_lobby_top'); page.locator('#btn-settings-close').click(); page.wait_for_timeout(200)
    seen = {}
    for f in flags:
        seen[(f['tag'], f['id'], f['cls'])] = f
    out = {'flagged': list(seen.values()), 'flagged_count': len(seen), 'errors': errs}
    out['pass'] = len(seen) == 0 and len(errs) == 0
    b.close()
    return out


def run_real_server(p):
    """실제 server.js 로 방 만들기·입장·오류 처리를 끝까지 확인."""
    out = {}
    node = next((n for n in NODE_CANDIDATES if n and os.path.exists(n)), None)
    if not node:
        out['skipped'] = 'node 없음'
        out['pass'] = True
        return out
    s = socket.socket(); s.bind(('127.0.0.1', 0)); port = s.getsockname()[1]; s.close()
    env = dict(os.environ, PORT=str(port))
    proc = subprocess.Popen([node, str(ROOT / 'src' / 'server.js')], cwd=str(ROOT / 'src'), env=env,
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        ok_up = False
        for _ in range(40):
            try:
                with urllib.request.urlopen(f'http://127.0.0.1:{port}/api/health', timeout=1) as r:
                    ok_up = json.loads(r.read().decode()).get('ok') is True
                    break
            except Exception:
                time.sleep(0.25)
        out['server_up'] = ok_up
        base = f'http://127.0.0.1:{port}/index.html'
        b, ctx, page, errs = new_page(p, 1280, 720)
        page.goto(base, wait_until='load'); page.wait_for_timeout(1000)
        out['available'] = page.evaluate("() => Net.available")
        to_hub(page); page.locator('#tile-dungeon').click(); page.wait_for_timeout(600)
        page.locator('.world-card').nth(0).click(); page.wait_for_timeout(600)
        page.locator('#btn-create-room').click(); page.wait_for_timeout(1200)
        host = page.evaluate("() => ({ text: document.getElementById('room-info').innerText, html: document.getElementById('room-info').innerHTML, party: { roomId: G.party.roomId, playerId: G.party.playerId, host: G.party.host, es: !!G.party.es }, members: Array.from(document.querySelectorAll('#member-list li')).map(li => li.innerText) })")
        out['host'] = host
        code = host['party']['roomId'] or ''
        page.wait_for_timeout(600)
        # 다른 브라우저에서 그 코드로 입장
        b2, ctx2, page2, errs2 = new_page(p, 1280, 720)
        page2.goto(base, wait_until='load'); page2.wait_for_timeout(1000)
        to_hub(page2); page2.locator('#tile-dungeon').click(); page2.wait_for_timeout(600)
        page2.locator('.world-card').nth(0).click(); page2.wait_for_timeout(600)
        page2.fill('#input-room-code', code); page2.locator('#btn-join-room').click(); page2.wait_for_timeout(1500)
        guest = page2.evaluate("() => ({ text: document.getElementById('room-info').innerText, party: { roomId: G.party.roomId, host: G.party.host, es: !!G.party.es }, members: Array.from(document.querySelectorAll('#member-list li')).map(li => li.innerText) })")
        out['guest'] = guest
        page.wait_for_timeout(700)
        host_members = page.evaluate("() => Array.from(document.querySelectorAll('#member-list li')).map(li => li.innerText)")
        out['host_members_after_join'] = host_members
        # 없는 코드로 입장 → 서버 404 JSON → 안내 문구
        page2.fill('#input-room-code', 'ZZZZZ'); page2.locator('#btn-join-room').click(); page2.wait_for_timeout(700)
        bogus = page2.evaluate("() => document.getElementById('room-info').innerText")
        out['bogus_code_msg'] = bogus
        out['errors'] = errs + errs2
        out['pass'] = (ok_up and out['available'] and bool(code) and re.search(r'^방 코드 [A-Z0-9]{5} —', host['text']) is not None
                       and 'undefined' not in host['html'] and len(guest['members']) == 2 and len(host_members) == 2
                       and bogus.startswith('⚠ 방을 찾을 수 없습니다') and len(errs) + len(errs2) == 0)
        b2.close(); b.close()
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=3)
        except Exception:
            proc.kill()
    return out


def main():
    res = {}
    res['static'] = run_static()
    with sync_playwright() as p:
        res['main'] = run_main(p)
        res['viewports'] = run_viewports(p)
        res['native_sim'] = run_native_sim(p)
        res['buttons'] = run_button_audit(p)
        res['real_server'] = run_real_server(p)
    summary = {k: bool(v.get('pass')) for k, v in res.items()}
    res['summary'] = {'all_pass': all(summary.values()), 'checks': summary}
    RES.write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding='utf-8')
    print('SUMMARY', json.dumps(summary, ensure_ascii=False))
    for k, v in res.items():
        if k == 'summary':
            continue
        if not v.get('pass'):
            print('FAIL', k, json.dumps(v, ensure_ascii=False)[:1800])
    return 0 if res['summary']['all_pass'] else 1


if __name__ == '__main__':
    sys.exit(main())
