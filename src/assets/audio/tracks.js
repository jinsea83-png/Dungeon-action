/* 던전 블레이즈 (DUNGEON BLAZE) — 실제 악기 BGM 슬롯 매니페스트 (v3.0.4 · 9종 연결).
   실악기 MP3 9종을 외부 파일 assets/audio/<key>.mp3 로 재생한다 — 단독 index.html 안에 base64 인라인하지 않는다.
   빌드(tools/build_single_3.py)는 tracks.json 의 slots·connected 를 읽어 같은 매니페스트를 주입한다.
   키: hub(타이틀·메인 로비·던전 선택) · forest · cave · volcano · snow · desert · deepsea · sky · demon (던전별) */
window.__EW_BGM_MANIFEST = {
  hub:     { file: 'assets/audio/hub.mp3',     volume: 0.5,  loop: true },
  forest:  { file: 'assets/audio/forest.mp3',  volume: 0.55, loop: true },
  cave:    { file: 'assets/audio/cave.mp3',    volume: 0.55, loop: true },
  volcano: { file: 'assets/audio/volcano.mp3', volume: 0.55, loop: true },
  snow:    { file: 'assets/audio/snow.mp3',    volume: 0.55, loop: true },
  desert:  { file: 'assets/audio/desert.mp3',  volume: 0.55, loop: true },
  deepsea: { file: 'assets/audio/deepsea.mp3', volume: 0.55, loop: true },
  sky:     { file: 'assets/audio/sky.mp3',     volume: 0.55, loop: true },
  demon:   { file: 'assets/audio/demon.mp3',   volume: 0.55, loop: true }
};
