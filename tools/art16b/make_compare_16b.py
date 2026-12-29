from PIL import Image, ImageDraw, ImageFont
import pathlib
QA = pathlib.Path('/workspace/downloads/dungeon-blaze-16b/qa')
SH = QA / 'screenshots'
font_path = None
import glob
c = sorted(glob.glob('/usr/share/fonts/*/NotoSansCJKkr-Bold.*') + glob.glob('/usr/share/fonts/*/NotoSansCJKkr-Regular.*') + glob.glob('/usr/share/fonts/**/NotoSansCJKkr-*.ttf', recursive=True))
f = ImageFont.truetype(c[0], 20) if c else ImageFont.load_default()
fs = ImageFont.truetype(c[0], 15) if c else ImageFont.load_default()
items = [
    ('swordsman_16b.png', '검사 — 검파진 (sw_quake 4f · 448×252)'),
    ('spearman_16b.png', '창술사 — 천창 폭우 (sp_final 5f 288×512 + sp_rain)'),
    ('mage_16b.png', '마법사 — 빙결 감옥 (mg_frost 4f · 384×384)'),
    ('healer_16b.png', '힐러 — 신성 심판 (hl_judge 5f 336×448 + hl_bolt)'),
    ('gunner_16b.png', '거너 — 융단 폭격 (gn_bomb 5f 448×252 + gn_smoke)'),
]
cw, ch, cap = 640, 360, 34
cols, rows = 3, 2
W, H = cols * cw, rows * (ch + cap)
sheet = Image.new('RGB', (W, H), (14, 12, 28))
dr = ImageDraw.Draw(sheet)
for i, (fn, title) in enumerate(items):
    x = (i % cols) * cw; y = (i // cols) * (ch + cap)
    im = Image.open(SH / fn).convert('RGB').resize((cw, ch), Image.LANCZOS)
    sheet.paste(im, (x, y))
    dr.rectangle([x, y + ch, x + cw, y + ch + cap], fill=(24, 20, 44))
    dr.text((x + 10, y + ch + 5), title, fill=(255, 226, 140), font=f)
# 6번째 칸: 요약
x = 2 * cw; y = 1 * (ch + cap)
dr.rectangle([x, y, x + cw, y + ch + cap], fill=(20, 17, 40))
dr.text((x + 16, y + 16), 'DUNGEON BLAZE 1.6B — 5직업 스킬 VFX 시트 17종', fill=(255, 226, 140), font=f)
lines = [
    '검사: sw_moon(월광참) · sw_quake(검파진)   [천검폭풍 sw_aura/slash/final 유지]',
    '창술사: sp_thrust(연쇄 관통) · sp_vortex(창풍 소용돌이) · sp_rain/sp_final(천창 폭우)',
    '마법사: mg_cast/mg_fire(작열 화염구) · mg_frost(빙결 감옥)   [유성우 mt_impact/crater 유지]',
    '힐러: hl_strike(성광 강타) · hl_heal(치유의 빛) · hl_judge/hl_bolt(신성 심판)',
    '거너: gn_rail(철갑 관통탄) · gn_flame(화염 산탄) · gn_bomb/gn_smoke(융단 폭격)',
    '격투가(1.6A 유지): fb_hit/fb_aura/fb_lotus/fb_quake',
    '',
    '가산(lighter) 블렌드 + 충격파 링 + 스파크/파편 + 잔광 불티 다층 연출',
    '시트 로드 실패 시 기존 Canvas 2D 도형 폴백 (fallbacks QA PASS)',
]
for i, t in enumerate(lines):
    dr.text((x + 16, y + 52 + i * 26), t, fill=(225, 232, 250), font=fs)
out = QA / 'compare_5classes_vfx_16b.png'
sheet.save(out)
print(out, sheet.size)
