#!/usr/bin/env python3
"""여성 격투가 시트 JSON(2F) → src/game.js 의 MF_SHEETS / MF_SKILL_DEFS fighter 항목 동기화."""
import json, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parents[2]
GAME = ROOT / 'src' / 'game.js'
SPR = ROOT / 'src' / 'assets' / 'sprites'

def def_from_json(j):
    return {k: j[k] for k in ('image', 'imageW', 'imageH', 'refH', 'clips', 'frames')}

s = GAME.read_text(encoding='utf-8')
for name, fn in [('MF_SHEETS', 'fighter_sheet.json'), ('MF_SKILL_DEFS', 'fighter_skills_sheet.json')]:
    m = re.search(r'const ' + name + r' = (\{.*?\});', s, re.S)
    assert m, name
    obj = json.loads(m.group(1))
    obj['fighter'] = def_from_json(json.loads((SPR / fn).read_text(encoding='utf-8')))
    new = 'const ' + name + ' = ' + json.dumps(obj, ensure_ascii=False, separators=(',', ':')) + ';'
    s = s[:m.start()] + new + s[m.end():]
GAME.write_text(s, encoding='utf-8')
print('synced MF_SHEETS / MF_SKILL_DEFS fighter →', GAME)
