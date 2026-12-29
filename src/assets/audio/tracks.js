/* 던전 블레이즈 (DUNGEON BLAZE) — 실제 악기 BGM 슬롯 매니페스트.
   지금은 연결된 MP3 가 없어 비어 있다(기본 무음 — 합성 BGM 도 꺼져 있음).
   실제 악기 MP3 를 이 폴더에 넣고 tracks.json / 이 파일에 키를 추가하면
   타이틀·로비·전투의 startBgm(key) 이 그대로 해당 MP3 를 재생한다.
   예) window.__EW_BGM_MANIFEST.hub = { file: 'assets/audio/hub.mp3', volume: 0.5, loop: true };
   키: hub(메인 로비·던전 선택) · forest · cave · volcano · snow · desert · deepsea · sky · demon (던전별) */
window.__EW_BGM_MANIFEST = window.__EW_BGM_MANIFEST || {};
