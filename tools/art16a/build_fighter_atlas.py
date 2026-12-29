#!/usr/bin/env python3
"""던전 블레이즈 1.6A — 격투가(fighter) 13f 아틀라스 + 스킬 5f 아틀라스 조립.
1단계 build_atlas.py · 1.5단계 build_skill_atlas.py 파이프라인을 그대로 따른다."""
import json, pathlib, glob
import numpy as np
from PIL import Image, ImageDraw, ImageFont

W = pathlib.Path('/workspace/work/db16a')
FRAMES = W / 'frames' / 'fighter'
DST = pathlib.Path('/workspace/downloads/dungeon-blaze-16a/src/assets/sprites')
QA = pathlib.Path('/workspace/downloads/dungeon-blaze-16a/qa')
DST.mkdir(parents=True, exist_ok=True); QA.mkdir(parents=True, exist_ok=True)

REF_H = 384
PAD = 6
MAX_W = 2048
TARGET = {'idle': 1.00, 'run': 0.86, 'run2': 0.86, 'attack': 0.86, 'dash': 0.66, 'hit': 0.80}
CLIP_OF = {'idle': 'idle', 'run': 'run', 'run2': 'run', 'attack': 'attack', 'dash': 'dash', 'hit': 'hit'}
PLAN = [('idle', 0), ('idle', 1),
        ('run', 0), ('run', 1), ('run', 2), ('run2', 0), ('run2', 1), ('run2', 2),
        ('attack', 0), ('attack', 1), ('attack', 2),
        ('dash', 0), ('hit', 0)]
CLIPS13 = {
    'idle':   {'fps': 2.2, 'loop': True,  'frames': [0, 1]},
    'run':    {'fps': 14,  'loop': True,  'frames': [2, 3, 4, 5, 6, 7]},
    'attack': {'fps': 10,  'loop': False, 'frames': [8, 9, 10], 'cuts': [0.28, 0.62]},
    'dash':   {'fps': 8,   'loop': False, 'frames': [11]},
    'hit':    {'fps': 8,   'loop': False, 'frames': [12]},
}
CLIPS_SK = {
    'sk1': {'fps': 12, 'loop': False, 'frames': [0, 1], 'cuts': [0.42]},
    'sk2': {'fps': 10, 'loop': False, 'frames': [2]},
    'sk3': {'fps': 8,  'loop': False, 'frames': [3, 4], 'cuts': [0.45]},
}


def shelf_pack(items, max_w, pad):
    order = sorted(range(len(items)), key=lambda i: -items[i]['h'])
    shelves = []
    x = pad; y = pad; cur = []
    for i in order:
        it = items[i]
        if cur and x + it['w'] + pad > max_w:
            sh = max(items[j]['h'] for j in cur)
            shelves.append((cur, y, sh)); y += sh + pad; cur = []; x = pad
        it['x'] = x; it['y'] = y; x += it['w'] + pad; cur.append(i)
    if cur:
        sh = max(items[j]['h'] for j in cur)
        shelves.append((cur, y, sh)); y += sh + pad
    total_w = max(it['x'] + it['w'] for it in items) + pad
    total_h = y
    return total_w, total_h


def band_body_h_arr(a, band=0.20, gap_frac=0.06):
    m = a > 110
    ys, xs = np.where(m)
    y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
    H = y1 - y0 + 1; Wd = x1 - x0 + 1
    bandrows = m[max(y0, y1 - int(H * 0.10)):y1 + 1]
    cs = bandrows.sum(axis=0)
    fx = float((cs * (np.arange(m.shape[1]) + 0.5)).sum() / max(cs.sum(), 1))
    lo = int(max(x0, fx - Wd * band)); hi = int(min(x1, fx + Wd * band))
    rows = m[:, lo:hi + 1].sum(axis=1) >= max(2, int((hi - lo + 1) * 0.10))
    maxgap = int(H * gap_frac); y = y1; top = y1; gap = 0
    while y >= y0:
        if rows[y]:
            top = y; gap = 0
        else:
            gap += 1
            if gap > maxgap:
                break
        y -= 1
    return int(y1 - top + 1)


def feet_anchor(im):
    a = np.asarray(im)[..., 3].astype(np.float32)
    m = a > 96
    ys, xs = np.where(m)
    y1 = ys.max(); y0 = ys.min(); H = y1 - y0 + 1
    sub = a[max(0, y1 - int(H * 0.08)):y1 + 1]
    cs = sub.sum(axis=0)
    return float((cs * (np.arange(im.width) + 0.5)).sum() / max(cs.sum(), 1.0))


def build_13f():
    scale = {}
    for key, tgt in TARGET.items():
        n = {'idle': 2, 'run': 3, 'run2': 3, 'attack': 3, 'dash': 1, 'hit': 1}[key]
        hs = []
        for i in range(n):
            im = Image.open(FRAMES / f'{key}_{i}.png').convert('RGBA')
            a = np.asarray(im)[..., 3]
            ys = np.where((a > 24).any(axis=1))[0]
            hs.append(int(ys.max() - ys.min() + 1))
        base = hs[0] if key == 'idle' else float(np.median(hs))
        scale[key] = (REF_H * tgt) / base
    frames = []
    for idx, (key, i) in enumerate(PLAN):
        im = Image.open(FRAMES / f'{key}_{i}.png').convert('RGBA')
        k = scale[key]
        w, h = max(1, int(round(im.width * k))), max(1, int(round(im.height * k)))
        im = im.resize((w, h), Image.LANCZOS)
        a = np.asarray(im)[..., 3]
        ys, xs = np.where(a > 24)
        x0, x1, y0, y1 = int(xs.min()), int(xs.max()), int(ys.min()), int(ys.max())
        crop = im.crop((x0, y0, x1 + 1, y1 + 1))
        cw, ch = crop.width, crop.height
        sa = np.asarray(crop)[..., 3].astype(np.float32)
        col = sa.sum(axis=0)
        cx = float((col * (np.arange(cw) + 0.5)).sum() / max(col.sum(), 1.0))
        frames.append({'i': idx, 'clip': CLIP_OF[key], 'sheet': key, 'src_i': i, 'img': crop,
                       'w': cw, 'h': ch, 'ax': round(cx, 1)})
    tw, th = shelf_pack(frames, MAX_W, PAD)
    atlas = Image.new('RGBA', (tw, th), (0, 0, 0, 0))
    for f in frames:
        atlas.alpha_composite(f['img'], (f['x'], f['y']))
    return atlas, frames, tw, th, scale


def build_skills():
    # 13f idle 기준 밴드 높이로 스킬 프레임 배율 보정 (1.5단계 build_skill_atlas 와 동일 로직)
    idle_band = []
    for i in (0, 1):
        im = Image.open(FRAMES / f'idle_{i}.png').convert('RGBA')
        a = np.asarray(im)[..., 3]
        ys = np.where((a > 24).any(axis=1))[0]
        raw_h = ys.max() - ys.min() + 1
        idle_band.append(band_body_h_arr(a))
    # 13f 시트에서 idle 높이는 REF_H
    a0 = np.asarray(Image.open(FRAMES / 'idle_0.png').convert('RGBA'))[..., 3]
    ys0 = np.where((a0 > 24).any(axis=1))[0]
    s_idle = REF_H / float(ys0.max() - ys0.min() + 1)
    ib_valid = [v for v in idle_band if v > 60]
    target_body = float(np.median(ib_valid if ib_valid else idle_band)) * s_idle * 0.95
    vals = []
    sk_imgs = []
    for idx in range(5):
        im = Image.open(FRAMES / f'sk_{idx}.png').convert('RGBA') if (FRAMES / f'sk_{idx}.png').exists() else None
        sk_imgs.append(im)
    # sk12 → sk_0,1,2 · sk3 → sk_3,4
    src = [(('sk12', 0), 'sk1'), (('sk12', 1), 'sk1'), (('sk12', 2), 'sk2'), (('sk3', 0), 'sk3'), (('sk3', 1), 'sk3')]
    ims = [Image.open(FRAMES / f'{k}_{i}.png').convert('RGBA') for (k, i), _ in src]
    for im in ims:
        vals.append(band_body_h_arr(np.asarray(im)[..., 3]))
    valid = [v for v in vals if v > 60]
    robust = [v for v in valid if v <= min(valid) * 1.35]
    body_est = float(np.median(robust)) if robust else float(min(valid))
    factor = target_body / body_est
    print('skills: idle_band', idle_band, 's_idle', round(s_idle, 4), 'target', round(target_body, 1), 'band', vals, 'est', body_est, 'factor', round(factor, 4))
    frames = []
    for idx, im in enumerate(ims):
        w, h = max(1, int(round(im.width * factor))), max(1, int(round(im.height * factor)))
        im = im.resize((w, h), Image.LANCZOS)
        a = np.asarray(im)[..., 3]
        ys, xs = np.where(a > 24)
        x0, x1, y0, y1 = int(xs.min()), int(xs.max()), int(ys.min()), int(ys.max())
        crop = im.crop((x0, y0, x1 + 1, y1 + 1))
        ax = feet_anchor(crop)
        frames.append({'i': idx, 'clip': src[idx][1], 'img': crop, 'w': crop.width, 'h': crop.height, 'ax': round(ax, 1)})
    tw, th = shelf_pack(frames, MAX_W, PAD)
    atlas = Image.new('RGBA', (tw, th), (0, 0, 0, 0))
    for f in frames:
        atlas.alpha_composite(f['img'], (f['x'], f['y']))
    return atlas, frames, tw, th, factor


def main():
    atlas, frames, tw, th, sc = build_13f()
    webp = DST / 'fighter_sheet.webp'
    atlas.save(webp, 'WEBP', quality=82, method=6, alpha_quality=85)
    manifest = {
        'version': 'endward-stage1-1.0', 'job': 'fighter', 'image': 'assets/sprites/fighter_sheet.webp',
        'imageW': tw, 'imageH': th, 'refH': REF_H,
        'note': 'DUNGEON BLAZE 1.6A 격투가 멀티프레임 시트 — idle2 / run6 / attack3 / dash1 / hit1 (13f)',
        'clips': CLIPS13,
        'frames': [{'i': f['i'], 'clip': f['clip'], 'x': f['x'], 'y': f['y'], 'w': f['w'], 'h': f['h'], 'ax': f['ax']} for f in frames],
    }
    (DST / 'fighter_sheet.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=1), encoding='utf-8')
    print(f'13f atlas {tw}x{th}  webp {webp.stat().st_size:,} B  scales {[(k, round(v, 3)) for k, v in sc.items()]}')
    for f in frames:
        print(f"   #{f['i']:02d} {f['clip']:6s} {f['w']:3d}x{f['h']:3d} @({f['x']},{f['y']}) ax={f['ax']:.1f}")

    satlas, sframes, sw, sh, factor = build_skills()
    sweb = DST / 'fighter_skills_sheet.webp'
    satlas.save(sweb, 'WEBP', quality=84, method=6, alpha_quality=88)
    smanifest = {
        'version': 'endward-stage15-1.0', 'job': 'fighter', 'image': 'assets/sprites/fighter_skills_sheet.webp',
        'imageW': sw, 'imageH': sh, 'refH': REF_H,
        'note': 'DUNGEON BLAZE 1.6A 격투가 스킬 전용 포즈 시트 — sk1 2f · sk2 1f · sk3 2f (5f)',
        'scaleFactor': round(factor, 4), 'clips': CLIPS_SK,
        'frames': [{'i': f['i'], 'clip': f['clip'], 'x': f['x'], 'y': f['y'], 'w': f['w'], 'h': f['h'], 'ax': f['ax']} for f in sframes],
    }
    (DST / 'fighter_skills_sheet.json').write_text(json.dumps(smanifest, ensure_ascii=False, indent=1), encoding='utf-8')
    print(f'skills atlas {sw}x{sh}  webp {sweb.stat().st_size:,} B')
    for f in sframes:
        print(f"   #{f['i']:02d} {f['clip']:4s} {f['w']:3d}x{f['h']:3d} @({f['x']},{f['y']}) ax={f['ax']:.1f}")


if __name__ == '__main__':
    main()
