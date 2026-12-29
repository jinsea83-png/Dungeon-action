#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""《던전 블레이즈 (DUNGEON BLAZE)》 — Capacitor webDir(www/) 준비.

저장소 루트의 단독 실행본 index.html(9.39 MiB, 모든 이미지·코드 인라인)을
그대로 www/index.html 로 복사한다. 외부 파일 요청이 없어 오프라인으로 동작한다.
"""
import pathlib, shutil, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / 'index.html'
DST_DIR = ROOT / 'www'
DST = DST_DIR / 'index.html'

def main():
    if not SRC.exists():
        print(f'[ERROR] {SRC} 없음'); sys.exit(1)
    DST_DIR.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(SRC, DST)
    size = DST.stat().st_size
    data = DST.read_bytes()
    assert b'<title>' in data
    assert b'ENDWARD' not in data and '엔드워드'.encode('utf-8') not in data, '구 이름이 단독본에 남아 있음'
    print(f'[ok] www/index.html — {size:,} B')

if __name__ == '__main__':
    main()
