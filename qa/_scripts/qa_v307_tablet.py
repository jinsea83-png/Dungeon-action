#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""던전 블레이즈 v3.0.7 — 태블릿·폴더블 비율 검수 (타이틀 · 상점/뽑기 · 대장간 강화 · 전투).

뷰포트: 840×960(폴드7 펼침 근사) · 884×1104 · 768×1024(태블릿 세로) · 1024×768(태블릿 가로) · 1280×800
검사: 가로 넘침(scrollWidth > innerWidth), 화면 밖으로 나간 패널, 잘린 텍스트(nowrap 요소 overflow), 주요 요소 겹침.

사용: python3 qa/_scripts/qa_v307_tablet.py
결과: qa/qa_results_v307_tablet.json · qa/screenshots/v307_tablet_<w>x<h>_<screen>.png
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
RES = QA / 'qa_results_v307_tablet.json'
ARGS = ['--no-sandbox', '--disable-gpu', '--disable-accelerated-2d-canvas', '--autoplay-policy=no-user-gesture-required']

VIEWPORTS = [(840, 960), (884, 1104), (768, 1024), (1024, 768), (1280, 800)]

MEASURE = r"""
() => {
  const vw = window.innerWidth, vh = window.innerHeight;
  const docW = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth);
  const docH = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight);
  const stage = document.getElementById('stage16x9');
  const sr = stage ? stage.getBoundingClientRect() : null;
  const visible = el => { const s = getComputedStyle(el); return s.display !== 'none' && s.visibility !== 'hidden' && el.offsetParent !== null; };
  // 잘린 텍스트: nowrap 인데 내용이 넘치는 요소
  const clipped = [];
  document.querySelectorAll('#stage16x9 *').forEach(el => {
    if (!visible(el) || !el.firstChild || el.firstChild.nodeType !== 3) return;
    const s = getComputedStyle(el);
    if (s.whiteSpace !== 'nowrap' && s.overflow !== 'hidden') return;
    if (el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0) {
      clipped.push({ id: el.id || el.className || el.tagName, sw: el.scrollWidth, cw: el.clientWidth, txt: (el.textContent || '').trim().slice(0, 40) });
    }
  });
  // 화면 밖으로 나간 패널(모달) — 회전 스테이지 안의 요소는 스테이지 좌표로 판단
  const outPanels = [];
  document.querySelectorAll('.panel, #screen-shop .shop-panel, #screen-forge .forge-panel, #screen-skill .skill-panel').forEach(el => {
    if (!visible(el)) return;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    if (sr && (r.left < sr.left - 2 || r.right > sr.right + 2 || r.top < sr.top - 2 || r.bottom > sr.bottom + 2)) {
      outPanels.push({ id: el.className, r: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)] });
    }
  });
  // 편집 영역(스테이지) 기준 실제 사용 비율 — 좌우 과도한 여백 판단
  const cover = sr ? { w: Math.round(sr.width), h: Math.round(sr.height), vw, vh,
                       fillX: +(sr.width / vw).toFixed(3), fillY: +(sr.height / vh).toFixed(3) } : null;
  return { vw, vh, docW, docH, overflowX: docW > vw + 1, overflowY: docH > vh + 1,
           stage: sr ? [Math.round(sr.left), Math.round(sr.top), Math.round(sr.width), Math.round(sr.height)] : null,
           cover, clipped: clipped.slice(0, 12), outPanels: outPanels.slice(0, 6),
           portraitRot: window.STAGE_ROT || 0, scale: window.STAGE_SCALE || 1 };
}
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


def shot(page, name):
    p = SHOTS / f'v307_tablet_{name}.png'
    page.screenshot(path=str(p))
    return str(p.relative_to(ROOT))


def to_hub(page):
    page.mouse.click(page.viewport_size['width'] / 2, page.viewport_size['height'] * 0.6)
    page.wait_for_timeout(800)
    page.locator('.job-card').nth(0).click(); page.wait_for_timeout(350)
    page.locator('#btn-job-ok').click(); page.wait_for_timeout(900)


def run():
    res = {'viewports': {}, 'errors': []}
    srv, port = start_server(ROOT / 'www')
    base = f'http://127.0.0.1:{port}/'
    with sync_playwright() as p:
        for (w, h) in VIEWPORTS:
            key = f'{w}x{h}'
            b = p.chromium.launch(args=ARGS)
            ctx = b.new_context(viewport={'width': w, 'height': h}, locale='ko-KR')
            page = ctx.new_page()
            errs = []
            page.on('console', lambda m: errs.append('console.error: ' + m.text) if (m.type == 'error' and 'Failed to load resource' not in m.text) else None)
            page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
            page.goto(base + 'index.html', wait_until='load'); page.wait_for_timeout(1400)
            v = {}
            v['title'] = {'shot': shot(page, f'{key}_title'), 'm': page.evaluate(MEASURE),
                          'texts': page.evaluate("() => ({ start: getComputedStyle(document.getElementById('title-start')).display, logoW: Math.round(document.getElementById('title-logo-img').getBoundingClientRect().width) })")}
            to_hub(page)
            v['hub'] = {'shot': shot(page, f'{key}_hub'), 'm': page.evaluate(MEASURE)}
            page.locator('#tile-shop').click(); page.wait_for_timeout(600)
            v['shop'] = {'shot': shot(page, f'{key}_shop_gacha'), 'm': page.evaluate(MEASURE),
                         'rates': page.evaluate("() => { const r = document.getElementById('gacha-rates').getBoundingClientRect(); const b = document.getElementById('btn-rates-gacha').getBoundingClientRect(); const p = document.querySelector('.shop-panel').getBoundingClientRect(); return { ratesRect: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)], btnRect: [Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)], panel: [Math.round(p.left), Math.round(p.top), Math.round(p.right), Math.round(p.bottom)], overlapRatesBtn: !(r.right <= b.left || b.right <= r.left || r.bottom <= b.top || b.bottom <= r.top) }; }")}
            page.locator('#btn-shop-close').click(); page.wait_for_timeout(300)
            page.locator('#tile-gear').click(); page.wait_for_timeout(500)
            page.locator('#btn-inv-forge').click(); page.wait_for_timeout(600)
            v['forge'] = {'shot': shot(page, f'{key}_forge'), 'm': page.evaluate(MEASURE),
                          'btn': page.evaluate("() => { const b = document.getElementById('btn-rates-forge'); const r = b.getBoundingClientRect(); const p = document.querySelector('.forge-panel').getBoundingClientRect(); return { rect: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)], panel: [Math.round(p.left), Math.round(p.top), Math.round(p.right), Math.round(p.bottom)], inside: r.left >= p.left - 2 && r.right <= p.right + 2 }; }")}
            page.locator('#btn-forge-close').click(); page.wait_for_timeout(300)
            page.locator('#tile-dungeon').click(); page.wait_for_timeout(600)
            page.locator('.world-card').nth(0).click(); page.wait_for_timeout(500)
            page.locator('#btn-start-solo').click(); page.wait_for_timeout(2000)
            v['combat'] = {'shot': shot(page, f'{key}_combat'), 'm': page.evaluate(MEASURE),
                           'hud': page.evaluate("() => { const ids = ['stage-title', 'objective', 'party-frames', 'top-right', 'exp-bar']; const out = {}; ids.forEach(id => { const el = document.getElementById(id); if (!el) return; const r = el.getBoundingClientRect(); out[id] = [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]; }); return out; }")}
            v['errors'] = list(errs)
            res['viewports'][key] = v
            b.close()
    srv.shutdown()

    # 판정: 가로 넘침 0 · 패널 화면 밖 0 · 심한 텍스트 잘림 0 · 뽑기 확률/버튼 겹침 0
    fail = []
    for key, v in res['viewports'].items():
        for scr in ('title', 'hub', 'shop', 'forge', 'combat'):
            m = v[scr]['m']
            if m['overflowX']:
                fail.append(f'{key} {scr}: overflowX {m["docW"]}>{m["vw"]}')
            if v[scr]['m']['outPanels']:
                fail.append(f'{key} {scr}: outPanels {v[scr]["m"]["outPanels"]}')
            clipped = [c for c in m['clipped'] if c['cw'] > 0 and (c['sw'] - c['cw']) > 8]
            if clipped:
                fail.append(f'{key} {scr}: clipped {clipped[:3]}')
        if v['shop']['rates']['overlapRatesBtn']:
            fail.append(f'{key} shop: 확률 문구와 확률 보기 버튼 겹침')
        if not v['forge']['btn']['inside']:
            fail.append(f'{key} forge: 확률 보기 버튼이 패널 밖')
        if v['errors']:
            fail.append(f'{key}: errors {v["errors"]}')
    res['fails'] = fail
    res['pass'] = len(fail) == 0
    RES.write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding='utf-8')
    for key, v in res['viewports'].items():
        print(key, 'stage', v['title']['m']['stage'], 'scale', v['title']['m']['scale'], 'rot', v['title']['m']['portraitRot'],
              '| shop rates', v['shop']['rates']['ratesRect'], 'btn', v['shop']['rates']['btnRect'])
    print('TABLET PASS' if res['pass'] else 'TABLET FAIL', res['pass'], '| fails:', fail[:12])
    return res['pass']


if __name__ == '__main__':
    raise SystemExit(0 if run() else 1)
