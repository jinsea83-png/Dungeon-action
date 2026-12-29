#!/usr/bin/env python3
"""1.6A 타이틀 — 6인 스플래시(1280x720 WebP) + 전용 로고 이미지(RGBA WebP) 가공.

로고 원본은 순수 검은 배경 + 불꽃 글로우 → 알파 추출:
  - 휘도 기반 소프트 알파(글로우/불꽃 가장자리) + 엠블럼 내부 채움(binary_closing + fill_holes)으로
    어두운 방패 내부는 불투명 유지.
"""
import pathlib
import numpy as np
from PIL import Image
from scipy import ndimage

W = pathlib.Path('/workspace/work/db16a/raw')
ROOT = pathlib.Path('/workspace/downloads/dungeon-blaze-16a')
ASSETS = ROOT / 'src' / 'assets'
ART = ROOT / 'art'

# ---------- 1) 스플래시 ----------
sp = Image.open(W / 'splash_16a_v1.png').convert('RGB').resize((1280, 720), Image.LANCZOS)
sp.save(ASSETS / 'splash.webp', 'WEBP', quality=84, method=6)
sp.save(ART / 'splash_src_16a.png')
print('splash', (ASSETS / 'splash.webp').stat().st_size, 'B')

# ---------- 2) 로고 ----------
lg = Image.open(W / 'logo_16a_v1.png').convert('RGB')
a = np.asarray(lg).astype(np.float32)
lum = a.max(axis=2)
# 소프트 알파: 검은 배경(<=6) 0, 60 이상 1
alpha_l = np.clip((lum - 6.0) / 54.0, 0.0, 1.0)
# 엠블럼(방패·문자·검) 내부 채움: 밝은 코어를 닫힘 연산 후 구멍 채움
core = lum > 70
core = ndimage.binary_closing(core, structure=np.ones((3, 3)), iterations=6, border_value=0)
core = ndimage.binary_fill_holes(core)
core = ndimage.binary_opening(core, structure=np.ones((3, 3)), iterations=2)
core_soft = ndimage.gaussian_filter(core.astype(np.float32), 1.6)
alpha = np.maximum(alpha_l, np.clip(core_soft, 0, 1))
# 언블렌드: 검은 배경 위 합성색 P = alpha * C → C = P / alpha
a3 = alpha[..., None]
rgb = np.where(a3 > 0.02, a / np.clip(a3, 0.02, 1.0), 0.0)
rgb = np.clip(rgb, 0, 255)
out = np.dstack([rgb, alpha * 255.0]).astype(np.uint8)
logo = Image.fromarray(out, 'RGBA')
# bbox 크롭 (여유 8px)
ys, xs = np.where(alpha > 0.03)
x0, x1, y0, y1 = max(0, xs.min() - 8), min(logo.width, xs.max() + 9), max(0, ys.min() - 8), min(logo.height, ys.max() + 9)
logo = logo.crop((x0, y0, x1, y1))
print('logo crop', (x0, y0, x1, y1), 'size', logo.size)
# 표시 크기용으로 최대 폭 1100px
if logo.width > 1100:
    k = 1100 / logo.width
    logo = logo.resize((1100, int(round(logo.height * k))), Image.LANCZOS)
logo.save(ASSETS / 'logo_16a.webp', 'WEBP', quality=90, method=6, alpha_quality=92)
logo.save(ART / 'logo_16a_src.png')
print('logo', logo.size, (ASSETS / 'logo_16a.webp').stat().st_size, 'B')

# 미리보기 합성: 스플래시 위 상단 중앙에 로고 배치 (1280x720)
prev = sp.convert('RGBA')
lw = 600
lh = int(round(logo.height * lw / logo.width))
lg2 = logo.resize((lw, lh), Image.LANCZOS)
prev.alpha_composite(lg2, ((1280 - lw) // 2, 8))
prev.convert('RGB').save('/workspace/work/db16a/out/title_preview.jpg', quality=90)
print('preview /workspace/work/db16a/out/title_preview.jpg', (lw, lh))
