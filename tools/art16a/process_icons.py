#!/usr/bin/env python3
"""격투가 스킬 아이콘 3종 → 96x96 RGBA 원형 배지 (원본 아이콘과 동일 규격)."""
import pathlib
import numpy as np
from PIL import Image

W = pathlib.Path('/workspace/work/db16a/raw')
DST = pathlib.Path('/workspace/downloads/dungeon-blaze-16a/src/assets/hq')

for i in (1, 2, 3):
    im = Image.open(W / f'icon_fighter_{i}.png').convert('RGB')
    a = np.asarray(im).astype(np.int16)
    # 배지(어두운 남색 disc + 금빛 테) vs 밝은 회색 배경: 배경은 R,G,B 모두 밝고 채도 낮음
    mn = a.min(axis=2); mx = a.max(axis=2)
    sat = mx - mn
    fg = (mn < 150) | (sat > 55)
    ys, xs = np.where(fg)
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    side = max(x1 - x0 + 1, y1 - y0 + 1)
    half = side / 2 + 2
    box = (int(round(cx - half)), int(round(cy - half)), int(round(cx + half)), int(round(cy + half)))
    crop = im.crop(box).resize((96, 96), Image.LANCZOS).convert('RGBA')
    # 원형 알파 마스크 (반지름 48, 경계 1px AA)
    yy, xx = np.mgrid[0:96, 0:96]
    rr = np.hypot(xx - 47.5, yy - 47.5)
    alpha = np.clip(48.4 - rr, 0, 1) * 255
    arr = np.asarray(crop).copy()
    arr[..., 3] = np.minimum(arr[..., 3], alpha.astype(np.uint8))
    out = Image.fromarray(arr, 'RGBA')
    out.save(DST / f'sk-fighter-{i}.png')
    print(f'sk-fighter-{i}.png', box, (side, side), (DST / f'sk-fighter-{i}.png').stat().st_size, 'B')
