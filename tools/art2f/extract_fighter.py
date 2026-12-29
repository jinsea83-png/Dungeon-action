#!/usr/bin/env python3
"""던전 블레이즈 1.6A — 격투가(fighter) 크로마키(마젠타) → 알파 추출 · 프레임 분리.
1단계(13f)·1.5단계(스킬 5f) 추출 파이프라인 그대로 사용."""
import json, pathlib
import numpy as np
from PIL import Image
from scipy import ndimage

W = pathlib.Path('/workspace/work/db2f')
RAW = W / 'raw'
OUT = W / 'frames' / 'fighter'
OUT.mkdir(parents=True, exist_ok=True)


def key_magenta(rgb, bg):
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    mrb = np.minimum(r, b)
    d = mrb - g
    t1 = np.clip((mrb - 170.0) / 70.0, 0.0, 1.0)
    t2 = np.clip(1.0 - (g - 25.0) / 95.0, 0.0, 1.0)
    t3 = np.clip((d - 70.0) / 90.0, 0.0, 1.0)
    bgness = t1 * t2 * t3
    bgness = np.where(bgness >= 0.93, 1.0, bgness)
    alpha = 1.0 - bgness
    a3 = np.clip(alpha, 0.0, 1.0)[..., None]
    safe = np.clip(a3, 0.2, 1.0)
    fg = (rgb - (1.0 - a3) * bg) / safe
    fg = np.where(a3 >= 0.2, fg, rgb * 0.45)
    fg = np.clip(fg, 0.0, 255.0)
    fr, fgc, fb = fg[..., 0], fg[..., 1], fg[..., 2]
    spill = np.minimum(fr - fgc, fb - fgc)
    edge_w = 1.0 - np.clip((alpha - 0.55) / 0.42, 0.0, 1.0)
    spill = np.where(spill > 12.0, spill * 0.88 * edge_w, 0.0)
    fg[..., 0] = fr - spill
    fg[..., 2] = fb - spill
    fg = np.clip(fg, 0.0, 255.0)
    out = np.zeros(rgb.shape[:2] + (4,), dtype=np.uint8)
    out[..., :3] = fg.astype(np.uint8)
    out[..., 3] = (np.clip(alpha, 0, 1) * 255.0 + 0.5).astype(np.uint8)
    return out



def despill_magenta(rgba, thr=10.0):
    """마젠타 크로마키 잔여 헤일로 제거 — 분홍/자주빛 스필을 따뜻한 주황·금빛으로 치환."""
    rgb = rgba[..., :3].astype(np.float32)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    mrb = np.minimum(r, b)
    sp = np.maximum(mrb - g - thr, 0.0)
    nb = b - sp * 0.98
    ng = g + sp * 0.22
    out = np.zeros_like(rgba)
    out[..., :3] = np.clip(np.stack([r, ng, nb], axis=-1), 0, 255).astype(np.uint8)
    out[..., 3] = rgba[..., 3]
    return out

def extract(path, expect, min_area=1500):
    im = Image.open(path).convert('RGB')
    arr = np.asarray(im).astype(np.float32)
    H, Wd = arr.shape[:2]
    corners = np.concatenate([arr[:12, :12].reshape(-1, 3), arr[:12, -12:].reshape(-1, 3),
                              arr[-12:, :12].reshape(-1, 3), arr[-12:, -12:].reshape(-1, 3)])
    bg = np.median(corners, axis=0)
    rgba = key_magenta(arr, bg)
    mask = rgba[..., 3] > 128
    mask = ndimage.binary_opening(mask, structure=np.ones((2, 2)))
    lab, n = ndimage.label(mask, structure=np.ones((3, 3)))
    sizes = ndimage.sum(mask, lab, range(1, n + 1))
    comps = []
    for i in range(n):
        if sizes[i] < 30:
            continue
        ys, xs = np.where(lab == i + 1)
        comps.append({'lbl': i + 1, 'area': int(sizes[i]), 'x0': int(xs.min()), 'x1': int(xs.max()),
                      'y0': int(ys.min()), 'y1': int(ys.max())})
    by_area = sorted(comps, key=lambda c: -c['area'])
    mains = [c for c in by_area if c['area'] >= min_area][:expect]
    assert len(mains) == expect, f'{path.name}: mains {len(mains)} != expect {expect}'
    mains.sort(key=lambda c: (c['x0'] + c['x1']) / 2)
    for m in mains:
        m['parts'] = []
    used = {m['lbl'] for m in mains}
    for c in comps:
        if c['lbl'] in used:
            continue
        cx = (c['x0'] + c['x1']) / 2
        best, bd = None, 1e9
        for m in mains:
            pad = 130
            dx = 0 if m['x0'] - pad <= cx <= m['x1'] + pad else min(abs(cx - m['x0']), abs(cx - m['x1']))
            if dx < bd:
                bd, best = dx, m
        if best is not None and bd <= 130:
            best['parts'].append(c)
            used.add(c['lbl'])
    frames = []
    for m in mains:
        x0, x1, y0, y1 = m['x0'], m['x1'], m['y0'], m['y1']
        for p in m['parts']:
            x0 = min(x0, max(p['x0'], x0 - 70)); x1 = max(x1, min(p['x1'], x1 + 70))
            y0 = min(y0, max(p['y0'], y0 - 70)); y1 = max(y1, min(p['y1'], y1 + 70))
        pad = 5
        x0p, y0p = max(0, x0 - pad), max(0, y0 - pad)
        x1p, y1p = min(Wd - 1, x1 + pad), min(H - 1, y1 + pad)
        sub = rgba[y0p:y1p + 1, x0p:x1p + 1].copy()
        keep = np.zeros(sub.shape[:2], dtype=bool)
        for lbl in [m['lbl']] + [p['lbl'] for p in m['parts']]:
            keep |= (lab[y0p:y1p + 1, x0p:x1p + 1] == lbl)
        keep = ndimage.binary_dilation(keep, iterations=2)
        sub[..., 3] = np.where(keep, sub[..., 3], 0)
        sub = despill_magenta(sub)
        sub[..., 3] = np.where(keep, sub[..., 3], 0)
        frames.append(sub)
    return frames, bg


# key → (raw file, expect)
SHEETS = {
    'idle': ('fighter_idle_v1.png', 2),
    'run': ('fighter_run_a_v1.png', 3),
    'run2': ('fighter_run_b_v1.png', 3),
    'attack': ('fighter_attack_v1.png', 3),
    'dash': ('fighter_dash_v1.png', 1),
    'hit': ('fighter_hit_v1.png', 1),
    'sk12': ('fighter_sk12_v1.png', 3),
    'sk3': ('fighter_sk3_v1.png', 2),
}

meta = {}
for key, (fname, expect) in SHEETS.items():
    frames, bg = extract(RAW / fname, expect)
    meta[key] = {'file': fname, 'bg': [int(v) for v in bg], 'count': len(frames), 'frames': []}
    for i, sub in enumerate(frames):
        ys, xs = np.where(sub[..., 3] > 40)
        bb = [int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())]
        name = f'{key}_{i}.png'
        Image.fromarray(sub, 'RGBA').save(OUT / name)
        meta[key]['frames'].append({'w': int(sub.shape[1]), 'h': int(sub.shape[0]), 'bbox': bb,
                                    'bodyW': int(bb[2] - bb[0] + 1), 'bodyH': int(bb[3] - bb[1] + 1)})
    print(key, meta[key]['count'], [(f['bodyW'], f['bodyH']) for f in meta[key]['frames']])
(W / 'frames' / 'frames_meta_fighter.json').write_text(json.dumps(meta, ensure_ascii=False, indent=1))
print('done')
