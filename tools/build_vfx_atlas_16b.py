#!/usr/bin/env python3
"""DUNGEON BLAZE 1.6B — 5직업 13스킬 신규 VFX 아틀라스 빌더.

art/vfx16b_raw/ 의 images CLI 생성 프레임(검은 배경, 1344x756 / 1024x1024 / 864x1152 / 756x1344)을
  - 시트별 고정 프레임 규격(가로 스트립 WebP, 프레임 비율 = 원본 캔버스 비율 유지)으로 패킹
  - 같은 시트의 프레임은 같은 프레이밍/스케일을 유지해 애니메이션 크기 변화가 살아 있도록 함
    (크롭 없음. 캔버스 비율이 다른 프레임은 시트 프레임에 하단/중앙 정렬 contain-fit)
  - key_add: 검은 배경 노이즈(0~3)만 제거한 RGB 유지 → 가산(lighter)/스크린(screen) 합성용
  - src/assets/vfx/<key>.webp + vfx_16b.json
기존 1.55/1.6A 시트(sw_aura/sw_slash/sw_final/mt_impact/mt_crater/fb_*)는 건드리지 않는다.
"""
import json, pathlib
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parents[1]
RAW = ROOT / 'art' / 'vfx16b_raw'
OUT = ROOT / 'src' / 'assets' / 'vfx'
OUT.mkdir(parents=True, exist_ok=True)
QA = ROOT / 'qa'
QA.mkdir(parents=True, exist_ok=True)

# key, frames, frameW, frameH, quality, align('bottom'|'center'), mode
SPECS = [
    ('sw_moon',   4, 448, 252, 62, 'center', 'add'),   # 16:9 가로
    ('sw_quake',  4, 448, 252, 60, 'bottom', 'add'),
    ('sp_thrust', 4, 448, 252, 62, 'center', 'add'),
    ('sp_vortex', 4, 384, 384, 56, 'center', 'add'),   # 1:1
    ('sp_rain',   3, 320, 320, 62, 'bottom', 'add'),
    ('sp_final',  5, 288, 512, 62, 'bottom', 'add'),   # 9:16 세로
    ('mg_cast',   3, 224, 224, 60, 'center', 'add'),
    ('mg_fire',   4, 384, 384, 58, 'center', 'add'),
    ('mg_frost',  4, 384, 384, 56, 'bottom', 'add'),
    ('hl_strike', 4, 448, 252, 62, 'center', 'add'),
    ('hl_heal',   4, 384, 384, 60, 'bottom', 'add'),
    ('hl_judge',  5, 336, 448, 62, 'bottom', 'add'),   # 3:4 세로
    ('hl_bolt',   3, 288, 384, 62, 'bottom', 'add'),
    ('gn_rail',   4, 448, 252, 62, 'center', 'add'),
    ('gn_flame',  4, 448, 252, 62, 'center', 'add'),
    ('gn_bomb',   5, 448, 252, 62, 'bottom', 'add'),
    ('gn_smoke',  3, 256, 256, 58, 'bottom', 'add'),
]


def fit_frame(im, fw, fh, align):
    """원본 프레임을 시트 프레임 규격에 맞춘다. 비율이 같으면 꽉 채워 리사이즈, 다르면 contain-fit(하단/중앙 정렬)."""
    sw, sh = im.size
    if abs(sw / sh - fw / fh) < 0.01:
        return im.resize((fw, fh), Image.LANCZOS)
    sc = min(fw / sw, fh / sh)
    nw, nh = max(1, int(round(sw * sc))), max(1, int(round(sh * sc)))
    r = im.resize((nw, nh), Image.LANCZOS)
    canvas = Image.new('RGB', (fw, fh), (0, 0, 0))
    x0 = (fw - nw) // 2
    y0 = fh - nh if align == 'bottom' else (fh - nh) // 2
    canvas.paste(r, (x0, y0))
    return canvas


def load_frames(key, n, fw, fh, align):
    out = []
    for i in range(n):
        raw = Image.open(RAW / f'{key}_f{i}.png').convert('RGB')
        out.append(fit_frame(raw, fw, fh, align))
    return out


def key_add(im):
    a = np.asarray(im).astype(np.float32)
    a = np.clip((a - 3.0) * (255.0 / 252.0), 0, 255).astype(np.uint8)
    return Image.fromarray(a, 'RGB')


def build(specs=None):
    specs = specs or SPECS
    meta = {}
    total = 0
    preview_rows = []
    for key, n, fw, fh, q, align, mode in specs:
        frames = load_frames(key, n, fw, fh, align)
        W = fw * n
        canvas = Image.new('RGB', (W, fh), (0, 0, 0))
        for i, im in enumerate(frames):
            canvas.paste(key_add(im), (i * fw, 0))
        path = OUT / f'{key}.webp'
        canvas.save(path, 'WEBP', quality=q, method=6)
        sz = path.stat().st_size
        total += sz
        meta[key] = {'file': f'assets/vfx/{key}.webp', 'w': W, 'h': fh, 'cols': n, 'rows': 1,
                     'frames': n, 'frameW': fw, 'frameH': fh, 'mode': mode}
        preview_rows.append((key, frames, sz, fw, fh))
        print(f'{key:10s} {n}f {fw}x{fh}  {W:4d}x{fh}  {sz:>8,} B  ({mode}, q{q}, {align})')
    (OUT / 'vfx_16b.json').write_text(json.dumps({'version': 'dungeon-blaze-1.6b', 'sheets': meta}, ensure_ascii=False, indent=1), encoding='utf-8')
    print('total', f'{total:,} B ({total / 1024:.1f} KB)')
    return meta, total, preview_rows


def make_preview(preview_rows, out_path):
    cell_h = 132; pad = 8; label_w = 104
    rows_px = [int(round(cell_h * r[4] / r[3])) for r in preview_rows]
    maxw = 0
    for r, hpx in zip(preview_rows, rows_px):
        wpx = int(round(hpx * r[3] / r[4]))
        maxw = max(maxw, label_w + len(r[1]) * (wpx + pad) + pad)
    Hp = pad + sum(hpx + pad + 16 for hpx in rows_px)
    prev = Image.new('RGB', (maxw, Hp), (16, 14, 30))
    dr = ImageDraw.Draw(prev)
    try:
        font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 12)
    except Exception:
        font = ImageFont.load_default()
    y = pad
    for (key, frames, sz, fw, fh), hpx in zip(preview_rows, rows_px):
        wpx = int(round(hpx * fw / fh))
        dr.text((pad, y + hpx // 2 - 12), f'{key}\n{sz // 1024}KB\n{fw}x{fh}', fill=(255, 220, 120), font=font)
        for i, im in enumerate(frames):
            x = label_w + i * (wpx + pad)
            prev.paste(im.resize((wpx, hpx), Image.LANCZOS), (x, y))
        y += hpx + pad + 16
    prev.save(out_path)
    print('preview ->', out_path, prev.size)


if __name__ == '__main__':
    meta, total, rows = build()
    make_preview(rows, QA / 'vfx_preview_16b.png')
