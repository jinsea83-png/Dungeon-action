#!/usr/bin/env python3
"""DUNGEON BLAZE 1.6A — 격투가 신규 VFX 스프라이트 시트 아틀라스 빌더.

art/vfx16a_raw/ 의 images CLI 생성 프레임(1024x1024, 순수 검은 배경)을
가산 혼합(lighter)용 RGB WebP 가로 스트립으로 패킹해 src/assets/vfx/*.webp + vfx_16a.json 을 만든다.
빌더 규칙은 1.55 tools/build_vfx_atlas.py 와 동일(key_add: 검은 배경 노이즈만 제거).
"""
import json, pathlib
import numpy as np
from PIL import Image, ImageDraw

ROOT = pathlib.Path(__file__).resolve().parents[1]
RAW = ROOT / 'art' / 'vfx16a_raw'
OUT = ROOT / 'src' / 'assets' / 'vfx'
OUT.mkdir(parents=True, exist_ok=True)
QA = ROOT / 'qa'
QA.mkdir(parents=True, exist_ok=True)

# key, frame count, frame size, mode, quality
SPECS = [
    ('fb_hit',   4, 320, 'add', 78),
    ('fb_aura',  4, 384, 'add', 76),
    ('fb_lotus', 5, 512, 'add', 80),
    ('fb_quake', 3, 384, 'add', 76),
]


def load_frames(key, n, size):
    out = []
    for i in range(n):
        im = Image.open(RAW / f'{key}_f{i}.png').convert('RGB').resize((size, size), Image.LANCZOS)
        out.append(im)
    return out


def key_add(im):
    a = np.asarray(im).astype(np.float32)
    a = np.clip((a - 3.0) * (255.0 / 252.0), 0, 255).astype(np.uint8)
    return Image.fromarray(a, 'RGB')


def build():
    meta = {}
    total = 0
    preview_rows = []
    for key, n, size, mode, q in SPECS:
        frames = load_frames(key, n, size)
        W = size * n
        canvas = Image.new('RGB', (W, size), (0, 0, 0))
        for i, im in enumerate(frames):
            canvas.paste(key_add(im), (i * size, 0))
        path = OUT / f'{key}.webp'
        canvas.save(path, 'WEBP', quality=q, method=6)
        sz = path.stat().st_size
        total += sz
        meta[key] = {'file': f'assets/vfx/{key}.webp', 'w': W, 'h': size, 'cols': n, 'rows': 1,
                     'frames': n, 'frameW': size, 'frameH': size, 'mode': mode}
        preview_rows.append((key, frames, sz, mode))
        print(f'{key:10s} {n}f {size}x{size}  {W}x{size}  {sz:>8,} B  ({mode})')
    (OUT / 'vfx_16a.json').write_text(json.dumps({'version': 'dungeon-blaze-1.6a', 'sheets': meta}, ensure_ascii=False, indent=1), encoding='utf-8')
    print('total', f'{total:,} B ({total / 1024:.1f} KB)')

    cell = 224; pad = 12; label_w = 150
    cols = max(n for _, n, _, _, _ in SPECS)
    Wp = label_w + cols * (cell + pad) + pad
    Hp = pad + len(SPECS) * (cell + pad + 18)
    prev = Image.new('RGB', (Wp, Hp), (16, 14, 30))
    dr = ImageDraw.Draw(prev)
    y = pad
    for key, frames, sz, mode in preview_rows:
        dr.text((pad, y + cell // 2 - 8), key, fill=(255, 220, 120))
        for i, im in enumerate(frames):
            x = label_w + i * (cell + pad)
            prev.paste(im.resize((cell, cell), Image.LANCZOS), (x, y))
        y += cell + pad + 18
    prev.save(QA / 'vfx_preview_16a.png')
    print('preview ->', QA / 'vfx_preview_16a.png')


if __name__ == '__main__':
    build()
