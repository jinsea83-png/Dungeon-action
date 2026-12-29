#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""던전 블레이즈 3단계 — 메인 로비 허브 대형 메뉴 타일 4종 베이크 빌더.

· 최종 자산: src/assets/hub/tile-<key>.webp  (444×456 = 960×540 스테이지의 222×228 타일 ×2)
· 한글 제목/부제는 **4× 슈퍼샘플링**(1776×1824 캔버스에 렌더 → LANCZOS 다운샘플)으로 직접 베이크.
  → HTML/CSS 텍스트 오버레이·-webkit-text-stroke 없음. 버튼에는 aria-label 만 둔다.
"""
import pathlib
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = pathlib.Path(__file__).resolve().parents[2]
HUB = ROOT / 'src' / 'assets' / 'hub'
RAW = ROOT / 'tools' / 'art3_menu' / 'raw'
PREV = ROOT / 'tools' / 'art3_menu' / 'preview'
FONT_SANS = '/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.ttf'
SERIF = '/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Regular.ttf'

W, H = 444, 456            # 최종 자산 크기(px)
SS = 4                     # 슈퍼샘플링 배율
CW, CH = W * SS, H * SS    # 1776 × 1824

TILES = [
    dict(key='dungeon', raw='raw_tile_dungeon.png', title='던전 출격', sub='8던전 · 40스테이지',
         focus=(0.55, 0.5), accents=((255, 226, 140), (176, 108, 255))),
    dict(key='gear', raw='raw_tile_gear.png', title='장비 · 가방', sub='장착 · 강화 · 제작',
         focus=(0.5, 0.42), accents=((255, 226, 140), (255, 154, 92))),
    dict(key='skill', raw='raw_tile_skill.png', title='스킬', sub='6직업 18스킬',
         focus=(0.5, 0.45), accents=((154, 230, 255), (255, 226, 140))),
    dict(key='shop', raw='raw_tile_shop.png', title='상점 · 보상', sub='뽑기 · 보석 · 패키지',
         focus=(0.5, 0.45), accents=((255, 226, 140), (122, 224, 255))),
]


def cover_crop(im, tw, th, focus=(0.5, 0.5)):
    iw, ih = im.size
    sc = max(tw / iw, th / ih)
    nw, nh = int(round(iw * sc)), int(round(ih * sc))
    im2 = im.resize((nw, nh), Image.LANCZOS)
    ox = int(round((nw - tw) * focus[0])); oy = int(round((nh - th) * focus[1]))
    return im2.crop((ox, oy, ox + tw, oy + th))


def gradient_mask(w, h, y0, y1, a0, a1, col=(6, 4, 18)):
    """위→아래 알파 그라데이션 오버레이 레이어"""
    g = Image.new('L', (1, h))
    px = g.load()
    for y in range(h):
        t = min(1.0, max(0.0, (y - y0) / max(1, (y1 - y0))))
        t = t * t * (3 - 2 * t)
        px[0, y] = int(round(a0 + (a1 - a0) * t))
    g = g.resize((w, h))
    layer = Image.new('RGBA', (w, h), col + (0,))
    layer.putalpha(g)
    return layer


def bake(t):
    raw = Image.open(RAW / t['raw']).convert('RGB')
    base = cover_crop(raw, CW, CH, t['focus']).convert('RGBA')

    # 1) 위쪽 비네트 + 아래쪽 텍스트 존 어둠(가독성)
    top = gradient_mask(CW, CH, 0, int(CH * 0.22), 110, 0)
    base = Image.alpha_composite(base, top)
    bot = gradient_mask(CW, CH, int(CH * 0.52), int(CH * 0.93), 0, 236)
    base = Image.alpha_composite(base, bot)

    # 2) 제목·부제 텍스트(4× 해상도에서 렌더) — bbox 기준으로 아래쪽에 정확히 정렬
    d = ImageDraw.Draw(base)
    tx = 84
    maxw = CW - tx - 76
    tsize = 214
    while True:
        f_title = ImageFont.truetype(SERIF, tsize)
        tb = d.textbbox((0, 0), t['title'], font=f_title, stroke_width=13)
        if tb[2] - tb[0] <= maxw or tsize <= 120:
            break
        tsize -= 6
    f_sub = ImageFont.truetype(FONT_SANS, 88)
    sb = d.textbbox((0, 0), t['sub'], font=f_sub, stroke_width=11)
    sub_bottom = CH - 70
    sub_top = sub_bottom - (sb[3] - sb[1])
    sub_y = sub_top - sb[1]
    title_bottom = sub_top - 46
    title_y = title_bottom - tb[3]

    # 외곽 글로우(어두운 그림자)
    glow = Image.new('RGBA', (CW, CH), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.text((tx - tb[0], title_y), t['title'], font=f_title, fill=(0, 0, 0, 220), stroke_width=26, stroke_fill=(0, 0, 0, 220))
    glow = glow.filter(ImageFilter.GaussianBlur(18))
    base = Image.alpha_composite(base, glow)
    d = ImageDraw.Draw(base)
    d.text((tx - tb[0], title_y), t['title'], font=f_title, fill=(26, 14, 2, 255), stroke_width=13, stroke_fill=(26, 14, 2, 255))
    d.text((tx - tb[0], title_y), t['title'], font=f_title, fill=(255, 233, 168, 255), stroke_width=4, stroke_fill=(255, 233, 168, 255))
    # 금빛 그라데이션 하이라이트(제목 위쪽 절반에 밝은 오버레이)
    hi = Image.new('RGBA', (CW, CH), (0, 0, 0, 0))
    hd = ImageDraw.Draw(hi)
    hd.text((tx - tb[0], title_y - 4), t['title'], font=f_title, fill=(255, 252, 236, 150))
    m = Image.new('L', (CW, CH), 0)
    md = ImageDraw.Draw(m)
    md.rectangle((0, title_y, CW, title_y + int((tb[3] - tb[1]) * 0.46)), fill=255)
    m = m.filter(ImageFilter.GaussianBlur(10))
    hi.putalpha(Image.composite(hi.getchannel('A'), Image.new('L', (CW, CH), 0), m))
    base = Image.alpha_composite(base, hi)

    # 부제 — 왼쪽 금빛 장식 바 + 텍스트
    d = ImageDraw.Draw(base)
    d.rounded_rectangle((tx, sub_top + 10, tx + 12, sub_bottom - 2), radius=6, fill=(255, 215, 106, 255),
                        outline=(60, 34, 6, 255), width=3)
    sx = tx + 38 - sb[0]
    d.text((sx, sub_y), t['sub'], font=f_sub, fill=(8, 5, 16, 235), stroke_width=11, stroke_fill=(8, 5, 16, 235))
    d.text((sx, sub_y), t['sub'], font=f_sub, fill=(243, 233, 210, 255), stroke_width=3, stroke_fill=(243, 233, 210, 255))

    # 3) 금빛 내부 프레임(둥근 모서리 없이 CSS border-radius 로 클립) — 안쪽 14px(4×)=3.5px
    fr = Image.new('RGBA', (CW, CH), (0, 0, 0, 0))
    fd = ImageDraw.Draw(fr)
    inset = 12
    for k in range(10):
        a = int(220 - k * 16)
        col = (255, 214, 106, max(0, a))
        fd.rounded_rectangle((inset + k, inset + k, CW - inset - k, CH - inset - k), radius=44 - k * 2, outline=col, width=2)
    inner = (inset + 12, inset + 12, CW - inset - 12, CH - inset - 12)
    fd.rounded_rectangle(inner, radius=34, outline=(255, 240, 190, 120), width=2)
    base = Image.alpha_composite(base, fr)

    # 4) 4× → 1× LANCZOS 다운샘플
    out = base.convert('RGB').resize((W, H), Image.LANCZOS)
    out_path = HUB / f"tile-{t['key']}.webp"
    out.save(out_path, 'WEBP', quality=84, method=6)
    # 미리보기용 PNG(2×)도 남긴다
    out.resize((W * 2, H * 2), Image.LANCZOS).save(PREV / f"tile-{t['key']}_preview.png")
    print(f"[ok] {out_path.name} {out.size} {out_path.stat().st_size:,} B")


def main():
    for t in TILES:
        bake(t)


if __name__ == '__main__':
    main()
