#!/usr/bin/env python3
"""DUNGEON BLAZE 1.55단계 — 선명도 개선 HQ 에셋 빌더.

- 타이틀 스플래시: 320x180 → 1280x720 (images CLI 재제작, 기존 ENDWARD 로고 제거) → src/assets/splash.webp
- 던전 배경 8종: 320x180 → 1152x648 (images CLI 업스케일) → src/assets/hq/bg-*.webp
- 몬스터 15종: 104px → 2배 Lanczos + 언샤프 → src/assets/hq/mob-*.webp (q72, alpha_quality 40)
- fx 소재(운석 등): 2배 Lanczos + 언샤프 → src/assets/hq/fx-*.webp
"""
import json, pathlib, glob
from PIL import Image, ImageFilter

ROOT = pathlib.Path(__file__).resolve().parents[1]
HQ = ROOT / 'src' / 'assets' / 'hq'
HQ_ORIG = ROOT / 'backup' / 'src' / 'assets' / 'hq'   # 1.5단계 원본(스케일 전) — 재실행 멱등성용
ORIG_HQ = HQ_ORIG
ASSETS = ROOT / 'src' / 'assets'
ART = ROOT / 'art'
STATS = {}


def enc_webp(im, path, **kw):
    im.save(path, 'WEBP', method=6, **kw)
    return path.stat().st_size


def main():
    # 1) splash
    old = ASSETS / 'splash.jpg'
    sp = Image.open(ART / 'vfx_raw' / 'splash_v1.png').convert('RGB').resize((1280, 720), Image.LANCZOS)
    out_sp = ASSETS / 'splash.webp'
    sz = enc_webp(sp, out_sp, quality=78)
    STATS['splash'] = {'before': [320, 180, old.stat().st_size if old.exists() else 0], 'after': [1280, 720, sz]}
    if old.exists():
        old.unlink()
    print('splash 1280x720', sz)

    # 2) backgrounds
    for p in sorted((ART / 'bg_raw').glob('bg-*.png')):
        name = p.stem
        im = Image.open(p).convert('RGB').resize((1024, 576), Image.LANCZOS)
        out = HQ / f'{name}.webp'
        oldp = HQ / f'{name}.jpg'
        sz = enc_webp(im, out, quality=74)
        STATS[name] = {'before': [320, 180, (ORIG_HQ / f'{name}.jpg').stat().st_size if (ORIG_HQ / f'{name}.jpg').exists() else 0], 'after': [im.width, im.height, sz]}
        if oldp.exists():
            oldp.unlink()
        print(name, f'{im.width}x{im.height}', sz)

    # 3) mobs 2x
    def up2(im):
        w, h = im.size
        return im.resize((w * 2, h * 2), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=1.2, percent=70, threshold=2))

    for pat in ('mob-*.webp', 'fx-*.webp'):
        for p in sorted(HQ_ORIG.glob(pat)):
            im = Image.open(p).convert('RGBA')
            before = list(im.size) + [p.stat().st_size]
            o = up2(im)
            out = HQ / p.name
            sz = enc_webp(o, out, quality=70, alpha_quality=30)
            STATS[p.stem] = {'before': before, 'after': list(o.size) + [sz]}

    (ART / 'sharpness_155_stats.json').write_text(json.dumps(STATS, ensure_ascii=False, indent=1), encoding='utf-8')
    print('done; stats ->', ART / 'sharpness_155_stats.json')


if __name__ == '__main__':
    main()
