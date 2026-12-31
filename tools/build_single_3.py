#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""던전 블레이즈 (DUNGEON BLAZE) 3단계 — 단독 실행본(index.html) 재조립.

src/ 를 단일 소스로 삼아 모든 이미지·코드를 data URL 로 인라인한다.
  1) <style>  : :root --imgN(data URL) + style.css (url(assets/..) → var(--imgN))
  2) config.js / game.js(HQ_SRC → cssVarImg) / 임베드 스크립트(MF·스킬시트·HQ_EXTRA·VFX)
  3) assets/audio/tracks.js 자리에 BGM 슬롯 매니페스트(__EW_BGM_MANIFEST, 경로·볼륨·루프 메타데이터만) 생성
     — 실악기 MP3 9종(11.09 MiB)은 base64 인라인하지 않는다(v3.0.4): 외부 파일 assets/audio/<key>.mp3 로 재생하고
       tools/prepare_www.py 가 www/assets/audio/ 로 함께 복사한다. (index.html ≤ 10,000,000 B 유지)
  4) 이전 단계 단독본은 backup/index.html 로 1회 보존한다.
"""
import base64
import json
import os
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
            rel = f'assets/hq/sk-{j}-{i}.webp'
            if rel in path_to_n:
                # v3.0.5: :root --imgN 과 같은 파일은 base64 를 중복 인라인하지 않고 cssVarImg(n) 로 참조 (128 KB 절감)
                emb_hq[f'sk-{j}-{i}'] = f'cssVarImg({path_to_n[rel]})'
            else:
                u = data_url(SRC / rel); emb_hq[f'sk-{j}-{i}'] = "'" + u + "'"; t_hq += len(u)
    for k in VFX_KEYS:
        u = data_url(SRC / 'assets/vfx' / f'{k}.webp'); emb_vfx[k] = u; t_vfx += len(u)

    def dict_block(name, d, paren=False, raw=False):
        if raw:
            body = ',\n'.join(f"'{k}': {v}" for k, v in d.items())
        else:
            body = ',\n'.join(f"'{k}': '{v}'" if not paren else f"{k}: '{v}'" for k, v in d.items())
        return f'window.{name} = {{\n{body}\n}};'

    embed_script = (
        '/* 던전 블레이즈 3단계 — 단독 실행본 인라인 임베드: 13f 시트 6종 + 스킬 전용 포즈 시트 6종 + 스킬 아이콘 18종(WebP) + '
        '격투가 주먹 아이콘 + VFX 시트 26종 */\n' +
        dict_block('__EW_MF_EMBED', emb_mf, paren=True) + '\n' +
        dict_block('__EW_MF_SKILL_EMBED', emb_sk, paren=True) + '\n' +
        dict_block('__EW_HQ_EXTRA', emb_hq, raw=True) + '\n' +
        dict_block('__EW_VFX_EMBED', emb_vfx)
    )

    # ---------- 4) BGM 슬롯(실제 악기 MP3) — 외부 파일 참조 방식(v3.0.4) ----------
    # MP3 9종(11.09 MiB)은 base64 로 인라인하지 않는다(10MB 제한 보호).
    # __EW_BGM_MANIFEST 에 경로·볼륨·루프 메타데이터만 기록하고, 게임은 assets/audio/<key>.mp3 를 <audio> 로 직접 재생한다.
    audio_dir = SRC / 'assets' / 'audio'
    manifest = {}
    slots, connected = {}, None
    tj = audio_dir / 'tracks.json'
    if tj.exists():
        try:
            td = json.loads(tj.read_text(encoding='utf-8'))
            slots = td.get('slots') or {}
            connected = td.get('connected')
        except Exception:
            slots, connected = {}, None
    keys = list(slots.keys()) if connected is None else [k for k in slots if k in set(connected)]
    for key in keys:
        info = slots[key]
        mp3 = audio_dir / f'{key}.mp3'
        if mp3.exists():
            manifest[key] = {'file': info.get('file', f'assets/audio/{key}.mp3'),
                             'volume': info.get('volume', 0.55), 'loop': info.get('loop', True)}
    audio_script = ('/* 던전 블레이즈 — 실악기 BGM 슬롯(외부 파일 참조). MP3 는 index.html 에 인라인하지 않고\n'
                    '   assets/audio/<key>.mp3 로 함께 배포된다(www/assets/audio/ · APK assets/public/assets/audio/).\n'
                    '   합성 BGM 은 useSynthBgm=false 로 꺼져 있다. */\n'
                    'window.__EW_BGM_MANIFEST = ' + json.dumps(manifest, ensure_ascii=False) + ';\n'
                    'window.__EW_AUDIO_EMBED = window.__EW_AUDIO_EMBED || {};\n')

    # ---------- 4-2) SFX 슬롯(실악기 MP3 12종) — 외부 파일 참조 방식(v3.0.5) ----------
    # src/assets/audio/sfx/sfx_<slot>.mp3 를 assets/audio/sfx/ 외부 파일로 참조한다(base64 인라인 0 B).
    sfx_dir = audio_dir / 'sfx'
    SFX_VOL = {'ui_click': 0.55, 'ui_confirm': 0.70, 'attack_swing': 0.60, 'hit_light': 0.60, 'hit_heavy': 0.80,
               'skill_cast': 0.70, 'jump_dodge': 0.55, 'player_hurt': 0.75, 'enemy_ko': 0.65, 'coin_drop': 0.60,
               'boss_roar': 0.90, 'stage_clear': 0.85}
    sfx_manifest = {}
    if sfx_dir.exists():
        for mp3 in sorted(sfx_dir.glob('sfx_*.mp3')):
            slot = mp3.stem[4:]
            sfx_manifest[slot] = {'file': f'assets/audio/sfx/{mp3.name}', 'volume': SFX_VOL.get(slot, 0.6)}
    audio_script += ('/* 던전 블레이즈 v3.0.5 — 실악기 MP3 SFX 슬롯 12종(외부 파일 참조). 합성 SFX 는 useSynthSfx=false 로 꺼져 있다. */\n'
                     'window.__EW_SFX_MANIFEST = ' + json.dumps(sfx_manifest, ensure_ascii=False) + ';\n')

    # ---------- 4-3) AdMob 광고 단위 모드 (v3.0.7) ----------
    # 기본(release) 빌드: 실제 광고 단위 ID + isTesting:false (프로덕션).
    # 테스트 빌드는 DB_ADMOB_TEST_UNITS=1 일 때만: Google 공식 샘플 광고 단위 ID 사용(광고 클릭 정책 보호).
    # App ID(ca-app-pub-3736330351683946~9941764037)는 AndroidManifest.xml 의 APPLICATION_ID meta-data 로 들어간다.
    ad_test_env = os.environ.get('DB_ADMOB_TEST_UNITS', '').strip() == '1'
    ad_script = ('/* 던전 블레이즈 v3.0.7 — AdMob 광고 단위 모드. false = 실제 단위 ID(프로덕션) · true = Google 샘플 단위(테스트 빌드) */\n'
                 'window.__EW_AD_TEST_UNITS = ' + ('true' if ad_test_env else 'false') + ';\n')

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
         '<script>\n' + ad_script + cfg + '\n</script>\n' +
         '<script>\n' + embed_script + '\n</script>\n' +
         '<script>\n' + audio_script + '</script>\n' +
         '<script>\n' + game_standalone + '\n</script>')

    assert 'data:audio/' not in html, 'MP3 base64 인라인 금지 규칙 위반(data:audio/ 발견)'
    assert 'window.__EW_AUDIO_EMBED = {' not in html, 'MP3 base64 인라인 금지 규칙 위반(__EW_AUDIO_EMBED 객체)'
    assert len(sfx_manifest) == 12, f'SFX 슬롯 12종이어야 합니다(현재 {len(sfx_manifest)}종) — src/assets/audio/sfx/sfx_*.mp3 확인'
    assert "'sk-swordsman-1': 'data:" not in html, 'v3.0.5 HQ_EXTRA 중복 인라인 제거 실패'

    for bad in ['테스트 결제', '테스트 광고', '실광고 미연동', '전체 스테이지 해금', 'STAMINA_AD_SECONDS', 'screen-ad',
                'btn-ad-cancel', 'window.__EW_VFX =', 'window.__EW_MF =', 'setMultiframeSprites', 'USE_MULTIFRAME_SPRITES',
                'endward_mf', "q.get('mf')", 'save.gems += pack.gems', 'save.gems += 300']:
        assert bad not in html, f'P0/P1 가드 위반 — 단독본에 금지 문자열이 남아 있습니다: {bad}'

    # ---------- v3.0.7 AdMob 가드 ----------
    # 실제 단위 ID 3종은 항상 단독본에 있어야 하고(프로덕션 기본값), 테스트 플래그는 기본 false 다.
    assert ('window.__EW_AD_TEST_UNITS = ' + ('true' if ad_test_env else 'false') + ';') in html, 'AdMob 단위 모드 플래그 주입 실패'
    for unit in ['ca-app-pub-3736330351683946/5619375646', 'ca-app-pub-3736330351683946/6618285058', 'ca-app-pub-3736330351683946/9175477274']:
        assert unit in html, f'실제 AdMob 광고 단위 ID 누락: {unit}'
    assert 'initializeForTesting' not in html and 'testingDevices' not in html, 'AdMob 기기 테스트 등록 옵션이 단독본에 들어가면 안 됩니다'
    assert "'onRewardedVideoAdReward'" in html, '보상형 Rewarded 콜백 경로 누락'
    assert 'function lockedAdNotice' not in html, 'v3.0.7: 광고 잠금 안내 함수가 남아 있습니다'

    OUT.write_text(html, encoding='utf-8')
    sz = OUT.stat().st_size
    print(f'[ok] {OUT.name}: {sz:,} B ({sz / 1048576:.2f} MiB)  — 10 MiB 이하: {sz <= 10 * 1048576} · 10,000,000 이하: {sz <= 10_000_000}')
    print(f'     :root 이미지 {len(order)}종 data URL {total_img:,} B')
    print(f'     임베드 MF {t_mf:,} · 스킬시트 {t_sk:,} · HQ_EXTRA {t_hq:,} · VFX {t_vfx:,} B · BGM 슬롯 {len(manifest)}개 · SFX 슬롯 {len(sfx_manifest)}개(외부 파일 참조, base64 인라인 0 B)')
    print('     BGM manifest keys: ' + ', '.join(manifest.keys()))
    return 0 if sz <= 10_000_000 else 1


if __name__ == '__main__':
    sys.exit(main())
