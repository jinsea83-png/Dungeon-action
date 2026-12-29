#!/usr/bin/env python3
"""격투가 10x6 폴백 시트(assets/hq/sheet-fighter.webp) — ?mf=0 롤백/10x6 폴백 경로용.
행: idle(0) walk(1) atk(2) skill(3) hurt(4) death(5), 열 10칸. 모든 칸에 추출 프레임을 배치."""
import pathlib
from PIL import Image

FR = pathlib.Path('/workspace/work/db16a/frames/fighter')
DST = pathlib.Path('/workspace/downloads/dungeon-blaze-16a/src/assets/hq')
CW, CH = 90, 108
ROWS = [
    ['idle_0', 'idle_1'],
    ['run_0', 'run_1', 'run_2', 'run2_0', 'run2_1', 'run2_2'],
    ['attack_0', 'attack_1', 'attack_2'],
    ['sk12_0', 'sk12_1', 'sk3_0', 'sk3_1', 'sk12_2'],
    ['hit_0'],
    ['hit_0'],
]
sheet = Image.new('RGBA', (CW * 10, CH * 6), (0, 0, 0, 0))
for r, names in enumerate(ROWS):
    for c in range(10):
        nm = names[c % len(names)]
        im = Image.open(FR / f'{nm}.png').convert('RGBA')
        # 캐릭터 높이 = 셀 높이의 0.75(기존 10x6 시트 규격), 하단 정렬·가로 중앙
        target_h = int(CH * 0.75)
        k = target_h / im.height
        if im.width * k > CW - 2:
            k = (CW - 2) / im.width
        w, h = max(1, int(round(im.width * k))), max(1, int(round(im.height * k)))
        im2 = im.resize((w, h), Image.LANCZOS)
        sheet.alpha_composite(im2, (c * CW + (CW - w) // 2, r * CH + (CH - h)))
out = DST / 'sheet-fighter.webp'
sheet.save(out, 'WEBP', quality=82, method=6, alpha_quality=85)
print('sheet-fighter', sheet.size, out.stat().st_size, 'B')
