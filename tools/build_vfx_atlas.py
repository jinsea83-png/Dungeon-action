#!/usr/bin/env python3
"""DUNGEON BLAZE 1.55단계 — 신규 VFX 스프라이트 시트 아틀라스 빌더.

art/vfx_raw/ 의 images CLI 생성 프레임(1024x1024, 순수 검은 배경)을
  - 가산 혼합(lighter)용: 검은 배경 그대로 RGB WebP(알파 없음) → 가로 스트립
  - 지면 데칼용(mt_crater): 휘도 → 알파 키잉(unpremultiply) RGBA WebP → 가로 스트립
로 패킹해 src/assets/vfx/*.webp + vfx_155.json 을 만든다.
"""
import json, pathlib, io
import numpy as np
from PIL import Image, ImageDraw

ROOT = pathlib.Path(__file__).resolve().parents[1]
RAW = ROOT / 'art' / 'vfx_raw'
OUT = ROOT / 'src' / 'assets' / 'vfx'
OUT.mkdir(parents=True, exist_ok=True)
QA = ROOT / 'qa'
QA.mkdir(parents=True, exist_ok=True)

# key, frame count, frame size, mode('add'|'decal'), quality
SPECS = [
    ('sw_aura',   4, 384, 'add',   76),
    ('sw_slash',  4, 320, 'add',   78),
    ('sw_final',  5, 512, 'add',   80),
    ('mt_impact', 5, 512, 'add',   80),
    ('mt_crater', 3, 384, 'add',   76),   # 검은 배경 RGB → 'screen' 블렌드로 지면에 합성(알파본 301KB→70KB)
]


def load_frames(key, n, size):
    out = []
    for i in range(n):
        im = Image.open(RAW / f'{key}_f{i}.png').convert('RGB').resize((size, size), Image.LANCZOS)
        out.append(im)
    return out


def key_add(im):
    """검은 배경 → 그대로 RGB. 배경 노이즈(0~4)만 제거."""
    a = np.asarray(im).astype(np.float32)
    a = np.clip((a - 3.0) * (255.0 / 252.0), 0, 255).astype(np.uint8)
    return Image.fromarray(a, 'RGB')


def key_decal(im):
    """검은 배경 → 알파 키잉(unpremultiplied RGB)."""
    a = np.asarray(im).astype(np.float32) / 255.0
    mx = a.max(axis=2)
    # 저휘도 노이즈 제거 + 부드러운 알파 램프
    alpha = np.clip((mx - 0.035) / 0.80, 0, 1) ** 0.85
    rgb = np.zeros_like(a)
    nz = alpha > 1e-4
    rgb[nz] = np.clip(a[nz] / np.maximum(alpha[nz, None], 1e-4), 0, 1)
    out = np.dstack([rgb, alpha])
    return Image.fromarray((out * 255.0 + 0.5).astype(np.uint8), 'RGBA')


def build():
    meta = {}
    total = 0
    preview_rows = []
    for key, n, size, mode, q in SPECS:
        frames = load_frames(key, n, size)
        W = size * n
        canvas = Image.new('RGB' if mode == 'add' else 'RGBA', (W, size), (0, 0, 0, 0) if mode != 'add' else (0, 0, 0))
        for i, im in enumerate(frames):
            out_im = key_add(im) if mode == 'add' else key_decal(im)
            canvas.paste(out_im, (i * size, 0))
        path = OUT / f'{key}.webp'
        canvas.save(path, 'WEBP', quality=q, method=6)
        sz = path.stat().st_size
        total += sz
        meta[key] = {
            'file': f'assets/vfx/{key}.webp', 'w': W, 'h': size, 'cols': n, 'rows': 1,
            'frames': n, 'frameW': size, 'frameH': size, 'mode': mode,
        }
        preview_rows.append((key, frames, sz, mode))
        print(f'{key:10s} {n}f {size}x{size}  {W}x{size}  {sz:>8,} B  ({mode})')
    (OUT / 'vfx_155.json').write_text(json.dumps({'version': 'dungeon-blaze-1.55', 'sheets': meta}, ensure_ascii=False, indent=1), encoding='utf-8')
    print('total', f'{total:,} B ({total / 1024:.1f} KB)')

    # 미리보기: 각 시트를 프레임별로 한 줄씩, 어두운 체크 배경 위에 표시
    cell = 224
    pad = 12
    label_w = 150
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
            thumb = im.resize((cell, cell), Image.LANCZOS)
            if key == 'mt_crater':
                # 지면 위 screen 합성 미리보기
                bg = np.full((cell, cell, 3), (46, 38, 34), np.float32) / 255.0
                fg = np.asarray(thumb).astype(np.float32) / 255.0
                comp = 1.0 - (1.0 - bg) * (1.0 - fg)
                prev.paste(Image.fromarray((comp * 255).astype(np.uint8)), (x, y))
            else:
                prev.paste(thumb, (x, y))
        y += cell + pad + 18
    prev.save(QA / 'vfx_preview_155.png')
    print('preview ->', QA / 'vfx_preview_155.png')


if __name__ == '__main__':
    build()
