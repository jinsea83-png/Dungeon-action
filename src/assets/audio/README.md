# BGM 슬롯 안내 — 실제 악기 MP3 9종 연결 (v3.0.4 · 외부 파일 참조)

전 게임 공통 음악 규칙에 따라 **WebAudio 합성(오실레이터) BGM 은 기본 무음**이다(`AudioSys.useSynthBgm = false`).
v3.0.4 에서 실제 악기로 녹음된 **MP3 9종(합계 11,626,485 B = 11.09 MiB)** 을 연결했다.
**단독 `index.html` 안에 base64 로 인라인하지 않는다** — 9곡 합계가 11.09 MiB 라 10MB 제한(≤ 10,000,000 B)을 넘기 때문이다.
대신 `window.__EW_BGM_MANIFEST` 에 **경로·볼륨·루프 메타데이터만** 기록하고, 게임은 `<audio>` 로 `assets/audio/<key>.mp3` 를 직접 재생한다.

## 1) 슬롯 키 (파일 이름 = `<key>.mp3`) — 9종 연결 완료

| key | 재생 시점 | 파일 | 용량 | 길이 |
|---|---|---|---|---|
| `hub` | 타이틀 · 메인 로비 허브 · 던전 선택 화면 | `hub.mp3` | 1,297,130 B | 81.0 s |
| `forest` | 어둠의 숲 | `forest.mp3` | 1,241,122 B | 77.5 s |
| `cave` | 수정 동굴 | `cave.mp3` | 1,233,175 B | 77.0 s |
| `volcano` | 용암 화산 | `volcano.mp3` | 1,353,129 B | 84.5 s |
| `snow` | 설원 요새 | `snow.mp3` | 1,345,194 B | 84.0 s |
| `desert` | 사막 유적 | `desert.mp3` | 1,281,240 B | 80.0 s |
| `deepsea` | 심해 신전 | `deepsea.mp3` | 1,249,060 B | 78.0 s |
| `sky` | 하늘 섬 | `sky.mp3` | 1,321,364 B | 82.5 s |
| `demon` | 마왕성 | `demon.mp3` | 1,305,071 B | 81.5 s |

- 볼륨: `hub` 0.5 · 던전 8종 0.55 (전투 강도 1 미만이면 ×0.8) · 모두 `loop: true`.
- 배포 위치(같은 9파일이 3곳에 있다):
  1. `src/assets/audio/*.mp3` — 소스(저장소 원본, `tracks.json` · `tracks.js` 와 같은 폴더)
  2. `www/assets/audio/*.mp3` — Capacitor webDir (`tools/prepare_www.py` 가 `index.html` 과 함께 복사)
  3. `android/app/src/main/assets/public/assets/audio/*.mp3` — APK 내부 (`npx cap sync android` 후)

## 2) 빌드 흐름

```bash
python3 tools/build_single_3.py   # src/ → 단독 index.html (매니페스트 9키만 기록, MP3 base64 인라인 0)
python3 tools/prepare_www.py      # index.html → www/ + src/assets/audio/*.mp3 → www/assets/audio/
npx cap sync android              # www/ → android/app/src/main/assets/public/ (index.html + assets/audio/*.mp3)
cd android && ./gradlew assembleDebug
```

- `tools/build_single_3.py` 는 `tracks.json` 의 `slots` 와 `connected` 를 읽어 `connected` 에 있고 파일이 있는 슬롯만
  `window.__EW_BGM_MANIFEST = { "hub": {"file": "assets/audio/hub.mp3", "volume": 0.5, "loop": true}, ... }` 로 기록한다.
  `window.__EW_AUDIO_EMBED` 는 빈 객체(`window.__EW_AUDIO_EMBED || {}`)로만 남고 `data:audio/` 가 있으면 빌드가 실패한다.
- 단독 `index.html` 만 따로 옮길 때는 **`assets/audio/` 폴더를 index.html 과 같은 위치에 같이 둬야** 소리가 난다(상대경로).

## 3) 즉시 정지 훅 (변경 없음)

- 웹 5종: `visibilitychange(hidden)` · `pagehide` · `blur` · `beforeunload` · `freeze` → `AudioSys.suspendForBackground()`
- Capacitor 2종: `App.appStateChange(isActive=false)` · `backButton` → 같은 `suspendForBackground()`
- `suspendForBackground()` 는 **WebAudio 를 suspend 하고 `<audio>` 트랙도 즉시 pause** 한다. 복귀(`focus`/`resumeFromBackground`) 시 이어서 재생.
- SFX(타격·스킬 효과음)는 기존 WebAudio 합성 그대로 유지된다(규칙 대상은 배경음악).
