#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""《던전 블레이즈 (DUNGEON BLAZE)》 — Capacitor webDir(www/) 준비 (v3.0.4 외부 BGM 참조).

저장소 루트의 단독 실행본 index.html(9.99 MB, 모든 이미지·코드 인라인)을
그대로 www/index.html 로 복사하고, 실악기 BGM MP3 9종(src/assets/audio/*.mp3)을
www/assets/audio/ 로 함께 복사한다. (index.html 안에는 base64 인라인하지 않음)
"""
import json
import pathlib
import re
import shutil
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / 'index.html'
DST_DIR = ROOT / 'www'
DST = DST_DIR / 'index.html'
AUDIO_SRC = ROOT / 'src' / 'assets' / 'audio'
AUDIO_DST = DST_DIR / 'assets' / 'audio'

def main():
    if not SRC.exists():
        print(f'[ERROR] {SRC} 없음'); sys.exit(1)
    DST_DIR.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(SRC, DST)
    size = DST.stat().st_size
    data = DST.read_bytes()
    assert b'<title>' in data
    assert b'ENDWARD' not in data and '엔드워드'.encode('utf-8') not in data, '구 이름이 단독본에 남아 있음'
    assert b'data:audio/' not in data, '단독 index.html 에 MP3 base64 인라인 발견'

    # __EW_BGM_MANIFEST 에서 외부 참조 파일 목록을 읽어 그대로 복사한다.
    m = re.search(rb'window\.__EW_BGM_MANIFEST = (\{.*?\});', data, re.S)
    assert m, '__EW_BGM_MANIFEST 없음'
    manifest = json.loads(m.group(1).decode('utf-8'))
    AUDIO_DST.mkdir(parents=True, exist_ok=True)
    copied, total = [], 0
    for key, info in manifest.items():
        rel = info.get('file', f'assets/audio/{key}.mp3')
        assert rel.startswith('assets/audio/'), rel
        name = rel.split('/')[-1]
        src = AUDIO_SRC / name
        if not src.exists():
            print(f'[ERROR] MP3 없음: {src}'); sys.exit(1)
        shutil.copyfile(src, AUDIO_DST / name)
        copied.append(name)
        total += src.stat().st_size
    # 매니페스트에 없는 이전 MP3 는 www 에서 제거
    for old in AUDIO_DST.glob('*.mp3'):
        if old.name not in copied:
            old.unlink()
    print(f'[ok] www/index.html — {size:,} B')
    print(f'[ok] www/assets/audio/ — MP3 {len(copied)}종 {total:,} B: ' + ', '.join(copied))

    # ---------- v3.0.5: SFX 슬롯 12종(외부 파일 assets/audio/sfx/*.mp3) ----------
    m2 = re.search(rb'window\.__EW_SFX_MANIFEST = (\{.*?\});', data, re.S)
    assert m2, '__EW_SFX_MANIFEST 없음'
    sfx_manifest = json.loads(m2.group(1).decode('utf-8'))
    SFX_SRC = AUDIO_SRC / 'sfx'
    SFX_DST = AUDIO_DST / 'sfx'
    SFX_DST.mkdir(parents=True, exist_ok=True)
    sfx_copied, sfx_total = [], 0
    for key, info in sfx_manifest.items():
        rel = info.get('file', f'assets/audio/sfx/sfx_{key}.mp3')
        assert rel.startswith('assets/audio/sfx/'), rel
        name = rel.split('/')[-1]
        src = SFX_SRC / name
        if not src.exists():
            print(f'[ERROR] SFX MP3 없음: {src}'); sys.exit(1)
        shutil.copyfile(src, SFX_DST / name)
        sfx_copied.append(name)
        sfx_total += src.stat().st_size
    for old in SFX_DST.glob('*.mp3'):
        if old.name not in sfx_copied:
            old.unlink()
    print(f'[ok] www/assets/audio/sfx/ — SFX MP3 {len(sfx_copied)}종 {sfx_total:,} B: ' + ', '.join(sfx_copied))

if __name__ == '__main__':
    main()
