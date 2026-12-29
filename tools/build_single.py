#!/usr/bin/env python3
"""던전 블레이즈 (DUNGEON BLAZE) 1.6A단계 — 단독 실행본(index.html) 재조립.

원본 backup/index.html (df939f7 · 수정 안 함) 을 바탕으로:
  0) 타이틀: <title> 교체 · #title-logo 전용 로고 이미지(logo_16a.webp) 삽입 · CSS 추가 · 타이틀 푸터에 격투가 추가
  1) 인라인 config.js / game.js / style.css(스킬 이름표 3규칙) 교체
  2) 멀티프레임 시트 6종(13f) + 스킬 포즈 시트 6종(5f) + 스킬 아이콘 18종 + VFX 시트 9종(1.55 5 + 1.6A 격투가 4)을
     window.__EW_MF_EMBED / __EW_MF_SKILL_EMBED / __EW_HQ_EXTRA / __EW_VFX_EMBED 로 주입
  3) 선명도 개선 에셋(스플래시·배경 8종·몬스터 15종·fx 12종)의 --imgN data URL 교체
"""
import base64 as _b64
import base64, pathlib, re, json

ROOT = pathlib.Path(__file__).resolve().parents[1]
ORIG = ROOT / 'backup' / 'index.html'
CONFIG = ROOT / 'src' / 'config.js'
GAME = ROOT / 'src' / 'game.js'
CSS = ROOT / 'src' / 'style.css'
ORIG_CSS = ROOT / 'backup' / 'src' / 'style.css'
SPR = ROOT / 'src' / 'assets' / 'sprites'
HQ = ROOT / 'src' / 'assets' / 'hq'
VFX = ROOT / 'src' / 'assets' / 'vfx'
ASSETS = ROOT / 'src' / 'assets'
OUT = ROOT / 'index.html'
JOBS = ['swordsman', 'spearman', 'mage', 'healer', 'gunner', 'fighter']
VFX_KEYS = ['sw_aura', 'sw_slash', 'sw_final', 'mt_impact', 'mt_crater', 'fb_hit', 'fb_aura', 'fb_lotus', 'fb_quake',
            'sw_moon', 'sw_quake', 'sp_thrust', 'sp_vortex', 'sp_rain', 'sp_final', 'mg_cast', 'mg_fire', 'mg_frost',
            'hl_strike', 'hl_heal', 'hl_judge', 'hl_bolt', 'gn_rail', 'gn_flame', 'gn_bomb', 'gn_smoke']

OLD_TITLE = '<title>ENDWARD — 끝을 향한 4인 파티 액션</title>'
NEW_TITLE = '<title>던전 블레이즈 (DUNGEON BLAZE) — 끝을 향한 4인 파티 액션</title>'
TITLE_LOGO_HTML = '<div id="title-logo"><img id="title-logo-img" src="__LOGO16B__" alt="DUNGEON BLAZE"></div>\n      '
TITLE_LOGO_CSS = (
    '\n/* 1.6B: 영문 전용 타이틀 워드마크(DUNGEON BLAZE) — 어두운 던전 스플래시 배경에 스크린 블렌딩으로 녹아들게 */\n'
    '#title-logo{position:absolute;z-index:2;top:2.2%;left:50%;transform:translateX(-50%);width:56%;pointer-events:none}\n'
    '#title-logo img{display:block;width:100%;height:auto;opacity:.94;mix-blend-mode:screen;-webkit-mask-image:radial-gradient(ellipse 78% 84% at 50% 50%,#000 58%,transparent 100%);mask-image:radial-gradient(ellipse 78% 84% at 50% 50%,#000 58%,transparent 100%)}\n'
)
OLD_FOOT = '검사 · 창술사 · 마법사 · 힐러 · 거너 — 8던전 × 5스테이지, 총 40스테이지'
NEW_FOOT = '검사 · 창술사 · 마법사 · 힐러 · 거너 · 격투가 — 8던전 × 5스테이지, 총 40스테이지'
CSS_16A = (
    '\n/* ===== 1.6A: 6직업 선택 카드 레이아웃 (1280×720 · 412×915 강제 가로 공통) ===== */\n'
    '#job-cards{gap:7px}\n'
    '.job-plate{display:flex;flex-direction:column;align-items:center;min-height:146px}\n'
    '.job-en{font-size:9.5px;letter-spacing:1.1px;white-space:nowrap;max-width:100%}\n'
    '.job-short{font-size:10.5px;line-height:1.34;min-height:42px;max-height:42px;margin-top:2px;overflow:hidden;word-break:keep-all}\n'
    '.job-plate .role{font-size:10.5px;letter-spacing:-.2px;white-space:nowrap;max-width:100%}\n'
    '.job-plate .lv{margin-top:auto}\n'
    '\n'
    '/* ===== 1.6A: 6직업 상세 패널 압축 ===== */\n'
    '/* ===== 1.6A: 6직업 상세 패널 압축 — 스킬 3종·컬러 커스터마이징·시작 버튼까지 스크롤 없이 표시 ===== */\n'
    '#job-detail{gap:4px;padding:9px 13px}\n'
    '#job-detail h3{font-size:23px}\n'
    '.job-role{font-size:12px;line-height:1.15}\n'
    '.job-desc2{font-size:11.5px;line-height:1.36}\n'
    '#job-detail .stat-bars{gap:2px}\n'
    '#job-detail .stat-row{font-size:11.5px;line-height:1.15}\n'
    '#job-detail .skill-title{margin-top:0;font-size:12px}\n'
    '#job-detail .skill-card{padding:4px 2px}\n'
    '#job-detail .skill-card img{width:28px;height:28px}\n'
    '#job-detail .skill-card b{font-size:11px}\n'
    '#job-detail .skill-card small{font-size:8.5px}\n'
    '#job-detail .color-custom{gap:2px}\n'
    '#job-detail .color-row>span{font-size:11px}\n'
    '#job-detail .swatch{width:14px;height:14px}\n'
    '#job-detail .job-start{padding:7px 8px;font-size:16px}\n'
)


def replace_script_block(html, marker, new_inner):
    """marker 가 들어 있는 <script> ... </script> 블록의 내부를 new_inner 로 교체."""
    mi = html.find(marker)
    assert mi > 0, f'marker not found: {marker[:40]}'
    s = html.rfind('<script>', 0, mi)
    e = html.find('</script>', mi)
    assert s > 0 and e > mi
    return html[:s] + '<script>\n' + new_inner + '\n</script>' + html[e + len('</script>'):]


def b64_webp(path):
    return 'data:image/webp;base64,' + base64.b64encode(path.read_bytes()).decode('ascii')


def main():
    html = ORIG.read_text(encoding='utf-8')
    cfg = CONFIG.read_text(encoding='utf-8')
    game = GAME.read_text(encoding='utf-8')
    css = CSS.read_text(encoding='utf-8')

    # 0) 타이틀 리브랜딩 (헤드 타이틀 · 텍스트 로고 · CSS)
    assert OLD_TITLE in html, 'old title not found'
    html = html.replace(OLD_TITLE, NEW_TITLE, 1)
    old_bg = '<img id="title-bg" src="" alt="">\n      '
    assert old_bg in html, 'title-bg img not found'
    html = html.replace(old_bg, old_bg + TITLE_LOGO_HTML, 1)
    sj0 = html.find('</style>')
    assert sj0 > 0
    html = html[:sj0] + TITLE_LOGO_CSS + CSS_16A + html[sj0:]
    assert OLD_FOOT in html, 'title-foot not found'
    html = html.replace(OLD_FOOT, NEW_FOOT, 1)
    assert '__LOGO16B__' in html
    html = html.replace('__LOGO16B__', b64_webp(ASSETS / 'logo_16b.webp'), 1)

    # 1) style.css: 단독본 <style> = ':root{--img...}' + (주석·빈줄 제거·이미지 var 치환된) style.css
    #    → 수정된 style.css 의 변경(스킬 이름표/스킬 카드)을 같은 규칙에 직접 적용한다.
    si = html.find('<style>'); sj = html.find('</style>', si)
    assert si > 0 and sj > si
    st = html[si + len('<style>'):sj]
    css_reps = [
        (r'\.skill-btn \.sk-name\{position:absolute;left:50%;transform:translateX\(-50%\);bottom:5px;margin:0;z-index:2;\s*'
         r'background:rgba\(5,3,15,\.78\);border-radius:9px;padding:1px 7px;font-size:10\.5px;white-space:nowrap;max-width:96%\}',
         '.skill-btn .sk-name{position:absolute;left:50%;transform:translateX(-50%);bottom:5px;margin:0;z-index:2;\n'
         'background:rgba(5,3,15,.78);border-radius:9px;padding:1px 5px;font-size:10px;letter-spacing:-.2px;white-space:nowrap;max-width:calc(100% - 8px);overflow:hidden;text-overflow:clip}'),
        (r'\.skill-card b\{display:block;font-size:12px;color:#fff\}',
         '.skill-card b{display:block;font-size:11.5px;line-height:1.15;color:#fff;word-break:keep-all}'),
        (r'\.skill-card small\{font-size:10px;color:#9ae6ff\}',
         '.skill-card small{font-size:9px;letter-spacing:-.3px;white-space:nowrap;color:#9ae6ff}'),
    ]
    st_new = st
    for pat, rep in css_reps:
        st_new, n = re.subn(pat, lambda m: rep, st_new, count=1)
        assert n == 1, f'standalone css rule not found: {pat[:40]}'
    html = html[:si + len('<style>')] + st_new + html[sj:]

    # 2) config.js 블록 교체
    html = replace_script_block(html, 'const BALANCE = {', cfg)

    # 3) __EW_MF_EMBED 블록 교체 (13f + 스킬 포즈 + 스킬 아이콘 + 1.55 VFX 시트)
    embed13, embedSk, embedIcon = {}, {}, {}
    t13 = tsk = tic = 0
    for j in JOBS:
        b = (SPR / f'{j}_sheet.webp').read_bytes(); t13 += len(b)
        embed13[j] = 'data:image/webp;base64,' + base64.b64encode(b).decode('ascii')
        b2 = (SPR / f'{j}_skills_sheet.webp').read_bytes(); tsk += len(b2)
        embedSk[j] = 'data:image/webp;base64,' + base64.b64encode(b2).decode('ascii')
        for k in (1, 2, 3):
            b3 = (HQ / f'sk-{j}-{k}.png').read_bytes(); tic += len(b3)
            embedIcon[f'sk-{j}-{k}'] = 'data:image/png;base64,' + base64.b64encode(b3).decode('ascii')
    embedVfx, tvfx = {}, 0
    for k in VFX_KEYS:
        bv = (VFX / f'{k}.webp').read_bytes(); tvfx += len(bv)
        embedVfx[k] = 'data:image/webp;base64,' + base64.b64encode(bv).decode('ascii')
    # 1.6A: backup HQ_SRC 에 없는 격투가 10x6 폴백 시트·무기(건틀릿) 이미지도 __EW_HQ_EXTRA 로 주입
    for k, fn in [('sheet-fighter', 'sheet-fighter.webp'), ('weapon-fighter', 'weapon-fighter.webp'), ('icon-fist', 'icon-fist.png')]:
        pth = HQ / fn
        mime = 'image/png' if fn.endswith('.png') else 'image/webp'
        embedIcon[k] = f'data:{mime};base64,' + base64.b64encode(pth.read_bytes()).decode('ascii')
        tic += pth.stat().st_size
    parts13 = ',\n'.join(f"{j}: '{embed13[j]}'" for j in JOBS)
    partsSk = ',\n'.join(f"{j}: '{embedSk[j]}'" for j in JOBS)
    partsIc = ',\n'.join(f"'{k}': '{v}'" for k, v in embedIcon.items())
    partsVfx = ',\n'.join(f"'{k}': '{v}'" for k, v in embedVfx.items())
    embed_script = (
        "/* 던전 블레이즈 2단계 — 단독 실행본 인라인 임베드: 13f 시트 6종 + 스킬 전용 포즈 시트 6종 + 스킬 아이콘 18종 + 격투가 주먹 아이콘 + VFX 시트 26종 */\n"
        f"window.__EW_MF_EMBED = {{\n{parts13}\n}};\n"
        f"window.__EW_MF_SKILL_EMBED = {{\n{partsSk}\n}};\n"
        f"window.__EW_HQ_EXTRA = {{\n{partsIc}\n}};\n"
        f"window.__EW_VFX_EMBED = {{\n{partsVfx}\n}};"
    )
    html = replace_script_block(html, 'window.__EW_MF_EMBED', embed_script)

    # 4) game.js 블록 교체 (HQ_SRC 블록만 원본 cssVarImg() 형으로 되돌림)
    m_sa = re.search(r'const HQ_SRC = \{.*?\};', html, re.S)
    m_sr = re.search(r'const HQ_SRC = \{.*?\};', game, re.S)
    assert m_sa and m_sr, 'HQ_SRC block not found'
    game_standalone = game[:m_sr.start()] + m_sa.group(0) + game[m_sr.end():]
    assert 'cssVarImg(' in m_sa.group(0)
    mi = html.find('/* ENDWARD (엔드워드) — 게임 엔진')
    assert mi > 0
    s = html.rfind('<script>', 0, mi)
    e = html.find('</script>', mi)
    assert s > 0 and e > mi
    html = html[:s] + '<script>\n' + game_standalone + '\n' + html[e:]

    # 5) 선명도 개선 에셋 — --imgN data URL 교체
    mp = {k: int(n) for k, n in re.findall(r"'([\w-]+)':cssVarImg\((\d+)\)", m_sa.group(0))}
    upgraded = {'__splash__': (0, ASSETS / 'splash.webp')}
    for key, n in mp.items():
        if key.startswith(('bg-', 'mob-', 'fx-')):
            p = HQ / f'{key}.webp'
            if p.exists() and key not in upgraded:
                upgraded[key] = (n, p)
    rep_count = 0
    total_up = 0
    for key, (n, p) in upgraded.items():
        url = b64_webp(p)
        total_up += len(url)
        pat = re.compile(r'--img%d:url\("data:image/[a-z]+;base64,[^"]+"\)' % n)
        new_s, cnt = pat.subn(lambda m: f'--img{n}:url("{url}")', html, count=1)
        assert cnt == 1, f'--img{n} not found for {key}'
        html = new_s
        rep_count += 1

    OUT.write_text(html, encoding='utf-8')
    sz = OUT.stat().st_size
    print('built', OUT, f'{sz:,} B ({sz / 1048576:.2f} MiB)')
    print(f'  embed: 13f={t13:,} B  skills={tsk:,} B  icons={tic:,} B  vfx={tvfx:,} B')
    print(f'  upgraded imgs: {rep_count} keys, data-url bytes={total_up:,}')


if __name__ == '__main__':
    main()
