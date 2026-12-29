# BGM 슬롯 안내 — 실제 악기 MP3 연결 방법

전 게임 공통 음악 규칙에 따라 **WebAudio 합성(오실레이터) BGM 은 기본 무음**이다(`AudioSys.useSynthBgm = false`).
실제 악기로 녹음된 MP3 를 이 폴더에 넣으면 빌드(`tools/build_single_3.py`)가 자동으로 감지해
`window.__EW_BGM_MANIFEST` / `window.__EW_AUDIO_EMBED` 에 넣고, 게임은 그 트랙을 재생한다.

## 1) 슬롯 키 (파일 이름 = `<key>.mp3`)

| key | 재생 시점 | 비고 |
|---|---|---|
| `hub` | 메인 로비 허브 · 던전 선택 화면 · 타이틀 | 잔잔한 마을/로비 테마 |
| `forest` `cave` `volcano` `snow` `desert` `deepsea` `sky` `demon` | 해당 던전 입장(전투) | 던전별 테마 |

## 2) 추가하는 방법

1. MP3 를 `src/assets/audio/<key>.mp3` 로 복사한다. (예: `src/assets/audio/hub.mp3`)
2. `python3 tools/build_single_3.py` 실행 → 단독 `index.html` 에 자동 임베드(매니페스트·base64).
   - 단독 실행본에는 `window.__EW_BGM_MANIFEST = { hub: {file:'assets/audio/hub.mp3', volume:.5, loop:true}, ... }`
     와 `window.__AUDIO_EMBED` 가 들어간다.
   - MP3 가 없으면 매니페스트가 비어 있어 **무음**으로 동작한다(오류·콘솔 경고 없음).
3. 파일 이름을 바꾸려면 `tracks.json` 의 `slots.<key>.file` / `volume` / `loop` 을 수정한다.

## 3) 즉시 정지 훅 (변경 없음)

- 웹 5종: `visibilitychange(hidden)` · `pagehide` · `blur` · `beforeunload` · `freeze` → `AudioSys.suspendForBackground()`
- Capacitor 2종: `App.appStateChange(isActive=false)` · `backButton` → 같은 `suspendForBackground()`
- `suspendForBackground()` 는 **WebAudio 를 suspend 하고 `<audio>` 트랙도 즉시 pause** 한다. 복귀(`focus`/`resumeFromBackground`) 시 이어서 재생.
- SFX(타격·스킬 효과음)는 기존 WebAudio 합성 그대로 유지된다(규칙 대상은 배경음악).
