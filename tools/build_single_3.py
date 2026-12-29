#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""던전 블레이즈 (DUNGEON BLAZE) 3단계 — 단독 실행본(index.html) 재조립.

src/ 를 단일 소스로 삼아 모든 이미지·코드를 data URL 로 인라인한다.
  1) <style>  : :root --imgN(data URL) + style.css (url(assets/..) → var(--imgN))
  2) config.js / game.js(HQ_SRC → cssVarImg) / 임베드 스크립트(MF·스킬시트·HQ_EXTRA·VFX)
  3) assets/audio/tracks.js 자리에 BGM 슬롯 매니페스트 + (MP3 가 있으면) __EW_AUDIO_EMBED 생성
  4) 이전 단계 단독본은 backup/index.html 로 1회 보존한다.
"""
import base64
import json
import pathlib
import re
import shutil
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
SRC = ROOT / 'src'
OUT = ROOT / 'index.html'
BACKUP = ROOT / 'backup' / 'index_2f.html'

JOBS = ['swordsman', 'spearman', 'mage', 'healer', 'gunner', 'fighter']
HQX_KEYS = []   # sheet-fighter · weapon-fighter · icon-fist 는 HQ_SRC(--imgN) 로 들어가므로 HQ_EXTRA 중복 제거
VFX_KEYS = ['sw_aura', 'sw_slash', 'sw_final', 'mt_impact', 'mt_crater', 'fb_hit', 'fb_aura', 'fb_lotus', 'fb_quake',
            'sw_moon', 'sw_quake', 'sp_thrust', 'sp_vortex', 'sp_rain', 'sp_final', 'mg_cast', 'mg_fire', 'mg_frost',
            'hl_strike', 'hl_heal', 'hl_judge', 'hl_bolt', 'gn_rail', 'gn_flame', 'gn_bomb', 'gn_smoke']

MIME = {'.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png'}


def data_url(path: pathlib.Path) -> str:
    mime = MIME[path.suffix.lower()]
    return f'data:{mime};base64,' + base64.b64encode(path.read_bytes()).decode('ascii')


def main():
    if OUT.exists() and not BACKUP.exists():
        BACKUP.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(OUT, BACKUP)
        print('[ok] 이전 단계 단독본 보존 →', BACKUP.relative_to(ROOT))
    old = BACKUP.read_text(encoding='utf-8') if BACKUP.exists() else ''

    m = re.search(r'<link rel="icon" href="(data:image/[^"]+)">', old)
    assert m, '이전 단독본에서 favicon data URL 을 찾지 못했습니다'
    favicon_url = m.group(1)
    m = re.search(r'<link rel="apple-touch-icon" href="(data:image/[^"]+)">', old)
    assert m, '이전 단독본에서 apple-touch-icon data URL 을 찾지 못했습니다'
    apple_url = m.group(1)

    html = (SRC / 'index.html').read_text(encoding='utf-8')
    css = (SRC / 'style.css').read_text(encoding='utf-8')
    cfg = (SRC / 'config.js').read_text(encoding='utf-8')
    game = (SRC / 'game.js').read_text(encoding='utf-8')

    # ---------- 1) 이미지 매핑: :root --imgN ----------
    path_to_n, order = {}, []

    def get_n(rel):
        if rel not in path_to_n:
            path_to_n[rel] = len(order)
            order.append(rel)
        return path_to_n[rel]

    css_out = re.sub(r'url\((assets/[^)\'"]+)\)', lambda mm: 'var(--img%d)' % get_n(mm.group(1)), css)
    assert 'url(assets/' not in css_out, 'CSS 에 치환되지 않은 url(assets/..) 가 남아 있습니다'

    # ---------- HQ_SRC → cssVarImg(n) ----------
    mh = re.search(r'const HQ_SRC = \{.*?\};', game, re.S)
    assert mh, 'game.js HQ_SRC 블록 없음'
    src_pairs = re.findall(r"'([\w-]+)':'(assets/[^']+)'", mh.group(0))
    assert len(src_pairs) >= 70, len(src_pairs)
    lines, hq_lines = [], []
    for k, p in src_pairs:
        n = get_n(p)
        hq_lines.append(f"'{k}':cssVarImg({n})")
    hq_block = 'const HQ_SRC = {\n' + ',\n'.join(hq_lines) + '\n};'
    game_standalone = game[:mh.start()] + hq_block + game[mh.end():]
    assert 'assets/hq/' not in game_standalone.split('const HQ_SRC')[1].split('};')[0]

    # ---------- 2) data URL 목록 ----------
    root_parts = []
    total_img = 0
    for rel in order:
        p = SRC / rel
        assert p.exists(), f'에셋 없음: {rel}'
        u = data_url(p)
        total_img += len(u)
        root_parts.append(f'--img{path_to_n[rel]}:url("{u}")')
    root_css = ':root{' + ';'.join(root_parts) + '}'

    # ---------- 3) 임베드 스크립트 ----------
    emb = {}
    t_mf = t_sk = t_hq = t_vfx = 0
    emb_mf, emb_sk, emb_hq, emb_vfx = {}, {}, {}, {}
    for j in JOBS:
        u = data_url(SRC / 'assets/sprites' / f'{j}_sheet.webp'); emb_mf[j] = u; t_mf += len(u)
        u = data_url(SRC / 'assets/sprites' / f'{j}_skills_sheet.webp'); emb_sk[j] = u; t_sk += len(u)
        for i in (1, 2, 3):
            u = data_url(SRC / 'assets/hq' / f'sk-{j}-{i}.webp'); emb_hq[f'sk-{j}-{i}'] = u; t_hq += len(u)
    for k in VFX_KEYS:
        u = data_url(SRC / 'assets/vfx' / f'{k}.webp'); emb_vfx[k] = u; t_vfx += len(u)

    def dict_block(name, d, paren=False):
        body = ',\n'.join(f"'{k}': '{v}'" if not paren else f"{k}: '{v}'" for k, v in d.items())
        return f'window.{name} = {{\n{body}\n}};'

    embed_script = (
        '/* 던전 블레이즈 3단계 — 단독 실행본 인라인 임베드: 13f 시트 6종 + 스킬 전용 포즈 시트 6종 + 스킬 아이콘 18종(WebP) + '
        '격투가 주먹 아이콘 + VFX 시트 26종 */\n' +
        dict_block('__EW_MF_EMBED', emb_mf, paren=True) + '\n' +
        dict_block('__EW_MF_SKILL_EMBED', emb_sk, paren=True) + '\n' +
        dict_block('__EW_HQ_EXTRA', emb_hq) + '\n' +
        dict_block('__EW_VFX_EMBED', emb_vfx)
    )

    # ---------- 4) BGM 슬롯(실제 악기 MP3) ----------
    audio_dir = SRC / 'assets' / 'audio'
    manifest, audio_embed = {}, {}
    slots = {}
    tj = audio_dir / 'tracks.json'
    if tj.exists():
        try:
            slots = (json.loads(tj.read_text(encoding='utf-8')).get('slots') or {})
        except Exception:
            slots = {}
    for key, info in slots.items():
        mp3 = audio_dir / f'{key}.mp3'
        if mp3.exists():
            manifest[key] = {'file': info.get('file', f'assets/audio/{key}.mp3'),
                             'volume': info.get('volume', 0.55), 'loop': info.get('loop', True)}
            audio_embed[key] = 'data:audio/mpeg;base64,' + base64.b64encode(mp3.read_bytes()).decode('ascii')
    audio_script = ('/* 던전 블레이즈 — 실제 악기 BGM 슬롯. MP3 가 src/assets/audio/ 에 있으면 빌드가 여기에 채운다.\n'
                    '   지금은 비어 있음 = 기본 무음(합성 BGM 도 useSynthBgm=false 로 꺼져 있음). */\n'
                    'window.__EW_BGM_MANIFEST = ' + json.dumps(manifest, ensure_ascii=False) + ';\n' +
                    ('window.__EW_AUDIO_EMBED = ' + json.dumps(audio_embed) + ';\n' if audio_embed else 'window.__EW_AUDIO_EMBED = window.__EW_AUDIO_EMBED || {};\n'))

    # ---------- 5) HTML 조립 ----------
    script0 = ("function cssVarImg(n){var v=getComputedStyle(document.documentElement).getPropertyValue('--img'+n).trim();return v.slice(5,-2);}\n"
               "document.getElementById('title-bg').src=cssVarImg(0);")

    def sub1(old_s, new_s):
        nonlocal html
        assert html.count(old_s) == 1, f'치환 대상 1개가 아님({html.count(old_s)}): {old_s[:70]}'
        html = html.replace(old_s, new_s, 1)

    sub1('<link rel="icon" href="assets/favicon.png">', f'<link rel="icon" href="{favicon_url}">')
    sub1('<link rel="apple-touch-icon" href="assets/icon-192.png">', f'<link rel="apple-touch-icon" href="{apple_url}">')
    sub1('<link rel="manifest" href="manifest.webmanifest">\n', '')
    sub1('<link rel="stylesheet" href="style.css">', '<style>\n' + root_css + '\n' + css_out + '\n</style>')
    sub1('<img id="title-bg" src="assets/splash.webp" alt="">', '<img id="title-bg" src="" alt="">')
    sub1('<img id="title-logo-img" src="assets/logo_16b.webp" alt="DUNGEON BLAZE">',
         f'<img id="title-logo-img" src="{data_url(SRC / "assets" / "logo_16b.webp")}" alt="DUNGEON BLAZE">')
    sub1('<script src="assets/audio/tracks.js"></script>\n<script src="config.js"></script>\n<script src="game.js"></script>',
         '<script>\n' + script0 + '\n</script>\n' +
         '<script>\n' + cfg + '\n</script>\n' +
         '<script>\n' + embed_script + '\n</script>\n' +
         '<script>\n' + audio_script + '</script>\n' +
         '<script>\n' + game_standalone + '\n</script>')

    OUT.write_text(html, encoding='utf-8')
    sz = OUT.stat().st_size
    print(f'[ok] {OUT.name}: {sz:,} B ({sz / 1048576:.2f} MiB)  — 10 MiB 이하: {sz <= 10 * 1048576} · 10,000,000 이하: {sz <= 10_000_000}')
    print(f'     :root 이미지 {len(order)}종 data URL {total_img:,} B')
    print(f'     임베드 MF {t_mf:,} · 스킬시트 {t_sk:,} · HQ_EXTRA {t_hq:,} · VFX {t_vfx:,} B · BGM 슬롯 {len(manifest)}개')
    return 0 if sz <= 10 * 1024 * 1024 else 1


if __name__ == '__main__':
    sys.exit(main())
