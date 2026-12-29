#!/usr/bin/env python3
"""2단계 — 격투가 기본 공격 버튼 전용 주먹/건틀릿 아이콘 가공.
입력: art/icon_fist_raw.png (images CLI 생성, 1024x1024 RGB 검은 배경)
출력: src/assets/hq/icon-fist.png (128x128 RGBA, 검은 배경 → 휘도 소프트 알파 + 중앙 정사각 크롭)
"""
import pathlib
from PIL import Image
import numpy as np

ROOT = pathlib.Path(__file__).resolve().parents[2]
SRC = ROOT / 'art' / 'icon_fist_raw.png'
OUT = ROOT / 'src' / 'assets' / 'hq' / 'icon-fist.png'

im = Image.open(SRC).convert('RGB')
a = np.asarray(im).astype(np.float32) / 255.0
mx = a.max(axis=2)
lum = 0.299 * a[:, :, 0] + 0.587 * a[:, :, 1] + 0.114 * a[:, :, 2]
alpha = np.clip((lum - 0.045) / 0.16, 0, 1) * np.clip((mx - 0.045) / 0.10, 0, 1)   # 검은 배경 → 투명, 불꽃 글로우는 반투명
ys, xs = np.where(alpha > 0.15)
y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
half = max(x1 - x0, y1 - y0) / 2 * 1.06
x0 = int(max(0, cx - half)); x1 = int(min(im.width, cx + half)); y0 = int(max(0, cy - half)); y1 = int(min(im.height, cy + half))
rgba = np.dstack([(a * 255).astype(np.uint8), (alpha * 255).astype(np.uint8)])
out = Image.fromarray(rgba, 'RGBA').crop((x0, y0, x1, y1)).resize((128, 128), Image.LANCZOS)
out.save(OUT)
print('saved', OUT, out.size)
