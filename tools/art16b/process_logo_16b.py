import pathlib, numpy as np
from PIL import Image
from scipy import ndimage

RAW = pathlib.Path('/workspace/work/db16b/logo')
OUT = pathlib.Path('/workspace/work/db16b/out')
OUT.mkdir(parents=True, exist_ok=True)

def process(src, name, bright=0.92, sat=0.92, crop_thr=0.05):
    lg = Image.open(src).convert('RGB')
    a = np.asarray(lg).astype(np.float32)
    lum = a.max(axis=2)
    alpha_l = np.clip((lum - 8.0) / 60.0, 0.0, 1.0) ** 0.9
    core = lum > 78
    core = ndimage.binary_closing(core, structure=np.ones((3, 3)), iterations=5, border_value=0)
    core = ndimage.binary_fill_holes(core)
    core = ndimage.binary_opening(core, structure=np.ones((3, 3)), iterations=2)
    core_soft = ndimage.gaussian_filter(core.astype(np.float32), 1.5)
    alpha = np.maximum(alpha_l, np.clip(core_soft, 0, 1))
    a3 = alpha[..., None]
    rgb = np.where(a3 > 0.02, a / np.clip(a3, 0.02, 1.0), 0.0)
    rgb = np.clip(rgb, 0, 255)
    # 톤 다운: 밝기/채도 소폭 낮춰 배경에 녹아들게
    g = rgb.mean(axis=2, keepdims=True)
    rgb = (g + (rgb - g) * sat) * bright
    # 엣지 페더(외곽 글로우가 배경에 부드럽게)
    ys, xs = np.where(alpha > crop_thr)
    x0, x1, y0, y1 = max(0, xs.min() - 14), min(lg.width, xs.max() + 15), max(0, ys.min() - 14), min(lg.height, ys.max() + 15)
    out = np.dstack([np.clip(rgb, 0, 255), alpha * 255.0]).astype(np.uint8)
    logo = Image.fromarray(out, 'RGBA').crop((x0, y0, x1, y1))
    if logo.width > 1100:
        k = 1100 / logo.width
        logo = logo.resize((1100, int(round(logo.height * k))), Image.LANCZOS)
    logo.save(OUT / f'{name}.png')
    print(name, logo.size)
    return logo

def preview_screen(bg_path, logo, out, width_frac=0.42, top_frac=0.045, opacity=0.92):
    bg = Image.open(bg_path).convert('RGB').resize((1280, 720), Image.LANCZOS)
    b = np.asarray(bg).astype(np.float32) / 255.0
    lw = int(1280 * width_frac); lh = int(round(logo.height * lw / logo.width))
    l2 = logo.resize((lw, lh), Image.LANCZOS)
    la = np.asarray(l2).astype(np.float32) / 255.0
    fg = la[..., :3] * la[..., 3:4] * opacity
    x0 = (1280 - lw) // 2; y0 = int(720 * top_frac)
    sub = b[y0:y0 + lh, x0:x0 + lw]
    comp = 1.0 - (1.0 - sub) * (1.0 - fg)   # screen
    b[y0:y0 + lh, x0:x0 + lw] = comp
    Image.fromarray((np.clip(b, 0, 1) * 255).astype(np.uint8)).save(out, quality=92)
    print('preview', out, (lw, lh))

if __name__ == '__main__':
    splash = '/workspace/downloads/dungeon-blaze-16b/src/assets/splash.webp'
    for v in ['v1', 'v2']:
        lg = process(RAW / f'logo_16b_{v}.png', f'logo_16b_{v}_proc')
        preview_screen(splash, lg, OUT / f'title_logo_test_{v}.jpg', 0.42 if v == 'v1' else 0.56, 0.045 if v == 'v1' else 0.035)
