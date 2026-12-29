#!/usr/bin/env python3
"""qa/preview_fighter_sheet.png — 격투가 13f 시트 + 스킬 포즈 5f + 스킬 아이콘 3종 미리보기."""
import json, pathlib, glob
from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path('/workspace/downloads/dungeon-blaze-2f')
SPR = ROOT / 'src' / 'assets' / 'sprites'
HQ = ROOT / 'src' / 'assets' / 'hq'
QA = ROOT / 'qa'
_f = sorted(glob.glob('/usr/share/fonts/pickle-hwp/NotoSansCJKkr-*.ttf'))
FONT = _f[0] if _f else None

def font(sz):
    try: return ImageFont.truetype(FONT, sz)
    except Exception: return ImageFont.load_default()

sh = json.loads((SPR / 'fighter_sheet.json').read_text(encoding='utf-8'))
sk = json.loads((SPR / 'fighter_skills_sheet.json').read_text(encoding='utf-8'))
aim = Image.open(SPR / 'fighter_sheet.webp').convert('RGBA')
ask = Image.open(SPR / 'fighter_skills_sheet.webp').convert('RGBA')

W = 1980
row1_h, row2_h, head_h, foot_h = 250, 310, 64, 30
H = head_h + row1_h + 26 + row2_h + foot_h
out = Image.new('RGB', (W, H), (12, 13, 26))
d = ImageDraw.Draw(out)
d.text((22, 14), '던전 블레이즈 2F · 여성 격투가 (BRAWLER)', font=font(26), fill=(255, 216, 120), stroke_width=1, stroke_fill=(255, 216, 120))
d.text((520, 22), '13f 기본 동작 (idle 2 · run 6 · attack 3 · dash 1 · hit 1)  +  스킬 포즈 5f (sk1 2 · sk2 1 · sk3 2)  +  스킬 아이콘 3종 (96×96)', font=font(15), fill=(186, 198, 230))

# ---- Row 1: 13f ----
sc = 0.50
bw, bh = 150, 210
x0, y0 = 20, head_h
labels13 = {0: 'idle 0', 1: 'idle 1', 2: 'run 0', 3: 'run 1', 4: 'run 2', 5: 'run 3', 6: 'run 4', 7: 'run 5',
            8: 'attack 0', 9: 'attack 1', 10: 'attack 2', 11: 'dash', 12: 'hit'}
fps13 = {0: '2.2fps', 1: '2.2fps', 11: '8fps', 12: '8fps'}
for i, f in enumerate(sh['frames']):
    bx = x0 + i * (bw + 4)
    d.rectangle([bx, y0, bx + bw - 1, y0 + bh + 20], fill=(19, 24, 42), outline=(48, 62, 86))
    crop = aim.crop((f['x'], f['y'], f['x'] + f['w'], f['y'] + f['h']))
    cw, ch = max(1, int(f['w'] * sc)), max(1, int(f['h'] * sc))
    crop = crop.resize((cw, ch), Image.LANCZOS)
    base = y0 + bh - 6
    px = int(bx + bw / 2 - f['ax'] * sc); py = base - ch
    out.paste(crop, (px, py), crop)
    d.line([bx + 6, base, bx + bw - 7, base], fill=(70, 200, 130), width=1)
    d.line([bx + bw // 2, base - 6, bx + bw // 2, base + 6], fill=(255, 196, 60), width=2)
    d.text((bx + 6, y0 + 4), f"#{f['i']} {labels13[f['i']]}", font=font(13), fill=(232, 240, 252))
    d.text((bx + 6, y0 + bh + 30 - 22), f"{f['w']}×{f['h']}  {fps13.get(f['i'], '')}", font=font(11), fill=(120, 138, 164))

# ---- Row 2: skills 5f ----
sc2 = 0.54
bw2, bh2 = 218, 286
y2 = head_h + row1_h + 20
d.text((20, y2 - 20), '스킬 전용 포즈 시트 (fighter_skills_sheet.webp · 5f) — sk1 2f · sk2 1f · sk3 2f', font=font(14), fill=(255, 216, 120))
labels_sk = {0: 'sk1 a  · 질풍연격', 1: 'sk1 b  · 질풍연격', 2: 'sk2  · 파쇄격', 3: 'sk3 a  · 홍련폭쇄권', 4: 'sk3 b  · 홍련폭쇄권'}
for i, f in enumerate(sk['frames']):
    bx = 20 + i * (bw2 + 6)
    d.rectangle([bx, y2, bx + bw2 - 1, y2 + bh2 - 1], fill=(19, 24, 42), outline=(48, 62, 86))
    crop = ask.crop((f['x'], f['y'], f['x'] + f['w'], f['y'] + f['h']))
    cw, ch = max(1, int(f['w'] * sc2)), max(1, int(f['h'] * sc2))
    crop = crop.resize((cw, ch), Image.LANCZOS)
    base = y2 + bh2 - 10
    px = int(bx + bw2 / 2 - f['ax'] * sc2); py = base - ch
    out.paste(crop, (px, py), crop)
    d.line([bx + 6, base, bx + bw2 - 7, base], fill=(70, 200, 130), width=1)
    d.line([bx + bw2 // 2, base - 6, bx + bw2 // 2, base + 6], fill=(255, 196, 60), width=2)
    d.text((bx + 6, y2 + 4), labels_sk[f['i']], font=font(13), fill=(232, 240, 252))
    d.text((bx + 6, y2 + bh2 - 18), f"{f['w']}×{f['h']}", font=font(11), fill=(120, 138, 164))

# ---- Row 2 right: icons ----
ix = 20 + 5 * (bw2 + 6) + 16
ic_names = ['질풍연격 (skill 1)', '파쇄격 (skill 2)', '홍련폭쇄권 (ultimate)']
ic_sub = ['sk-fighter-1.png · 96×96', 'sk-fighter-2.png · 96×96', 'sk-fighter-3.png · 96×96']
d.text((ix, y2 - 20), '스킬 아이콘 3종 (96×96, 확대 표시)', font=font(14), fill=(255, 216, 120))
for k in range(3):
    ic = Image.open(HQ / f'sk-fighter-{k + 1}.png').convert('RGBA')
    bx = ix + k * 176
    d.rectangle([bx, y2, bx + 168, y2 + bh2 - 1], fill=(19, 24, 42), outline=(48, 62, 86))
    big = ic.resize((120, 120), Image.LANCZOS)
    out.paste(big, (bx + 24, y2 + 28), big)
    d.text((bx + 8, y2 + 4), ic_names[k], font=font(14), fill=(232, 240, 252))
    d.text((bx + 8, y2 + 152), ic_sub[k], font=font(11), fill=(140, 155, 185))
    out.paste(ic, (bx + 10, y2 + 176), ic)
    d.text((bx + 112, y2 + 190), '실제\n96px\n크기', font=font(11), fill=(140, 155, 185))

d.text((20, H - 24), '초록선 = 발 기준선, 노란 눈금 = 앵커(ax). 모든 시트/아이콘은 2F src/assets/sprites·hq 에서 직접 로드.', font=font(12), fill=(140, 150, 175))
out.save(QA / 'preview_female_fighter_sheet.png')
print('preview', out.size, (QA / 'preview_female_fighter_sheet.png').stat().st_size, 'B')
