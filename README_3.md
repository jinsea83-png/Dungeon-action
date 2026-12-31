# 던전 블레이즈 (DUNGEON BLAZE) — 3단계: 던파 모바일 레퍼런스 메뉴 개편 + 타이틀 로딩 정리

> **3단계(메뉴 개편)**: `타이틀 → 직업/캐릭터 선택 → 메인 로비 허브 → 던전 출격(월드→스테이지)` 구조 + 「장비 · 가방」「스킬」「상점 · 보상」 대형 타일(4× 슈퍼샘플링 한글 베이크) + 상단 퀵메뉴(출석·미션·우편함·설정) + 타이틀 로딩 게이지 바 정리 + **실악기 BGM MP3 9종 연결(v3.0.4 · 외부 파일 `assets/audio/*.mp3` 참조, `AudioSys.useSynthBgm=false` 유지)**.
> 기준: `main` 커밋 `5729fcb3…`(2F 완료본). 직업 6종(검사·창술사·마법사·힐러·거너·격투가), 8던전 × 5스테이지 = 총 40스테이지, 최대 4인 파티. 전투 엔진·몬스터 15종·18스킬 VFX·금빛 주먹 버튼·세이브 100% 유지.

## 저장소 구성

| 경로 | 내용 |
|---|---|
| `index.html` | **단독 실행본** (9,882,092 B = 9.42 MiB, 이미지·코드 인라인 · BGM MP3 9종은 `assets/audio/*.mp3`, SFX MP3 12종은 `assets/audio/sfx/*.mp3` 외부 참조) — APK `www/index.html` 로 그대로 들어간다 (2026-12-30 v3.0.5 반영) |
| `src/` | 소스 빌드 (`src/index.html` + `config.js`·`game.js`·`style.css`·`server.js` + `assets/`) |
| `src/assets/hub/` | 허브 대형 타일 4종 `tile-{dungeon,gear,skill,shop}.webp` (444×456, 한글 4× 슈퍼샘플 베이크) |
| `src/assets/audio/sfx/` | **SFX 실제 악기 MP3 12종** (v3.0.5) — `sfx_ui_click·ui_confirm·attack_swing·hit_light·hit_heavy·skill_cast·jump_dodge·player_hurt·enemy_ko·coin_drop·boss_roar·stage_clear` `.mp3`(합계 158,892 B, 44.1 kHz/2ch/128 kbps CBR) · `README.md` |
| `src/assets/audio/` | **BGM 실제 악기 MP3 9종** — `hub·forest·cave·volcano·snow·desert·deepsea·sky·demon` `.mp3`(합계 11,626,485 B) · `tracks.json`(슬롯 정의·`connected` 9키) · `tracks.js`(`__EW_BGM_MANIFEST`) · `README.md`(연결 방법) |
| `tools/art3_menu/` | 타일 베이크 빌더 `build_tiles.py` + 원본 일러스트 `raw/` + 미리보기 `preview/` |
| `tools/build_single_3.py` | `src/` → 단독 `index.html` 재조립(이미지 data URL·시트 임베드·BGM 매니페스트 9키만 기록·MP3 base64 인라인 금지·`backup/index_2f.html` 1회 보존) |
| `tools/prepare_www.py` | `www/index.html` + `www/assets/audio/*.mp3` 9종 준비 (`__EW_BGM_MANIFEST` 의 파일 목록을 그대로 복사) |
| `qa/` | `report_menu.md` · `qa_results_menu.json` · `_scripts/qa_stage3_menu.py` · `screenshots/` |
| `backup/index_2f.html` | 이전 단계(2F) 단독본 — 전→후 비교/폴백 기준 |
| `resources/`, `capacitor.config.ts`, `package.json` | Android 패키징 설정(이전 단계 그대로) |

## 3단계 변경 요약

### ① 타이틀 로딩 게이지 바 정리
- `#title-loading` 의 가짜 1.6초 CSS 애니메이션(`@keyframes title-load`) 제거. `#title-loading`·`#title-start` 모두 기본 `hidden`.
- `initTitleLoading()` 이 부팅 시 미완료 `<img>` 를 검사해 **실제로 기다리는 동안에만** 게이지 바를 표시(진행률 = 로드 수), 완료 **즉시** 숨기고 `▶ 화면을 눌러 시작` 표시 + `G.titleReady=true`. 2.5초 안전장치. `titleReady` 전에는 타이틀 클릭/Enter 무시.
- 단독 실행본은 이미지가 전부 인라인이라 로딩 바가 **아예 나타나지 않는다**.

### ② 메인 로비 허브 (`#screen-hub`, 960×540 스테이지 · 가로 16:9)
- 좌/중앙: 선택한 영웅 전신 프리뷰(`#hub-hero-canvas` 440×380 CSS, 13f 시트 idle 호흡 + 회전 마법진) · 이름표(닉네임 24px · 직업/Lv · **전투력** 28px · EXP 바 · `⭐ n/40 · 🏆 m/120`) · `직업 변경`.
- 우측 2×2 대형 타일(222×229 스테이지 px = 1280×720 표시 296×305): **`던전 출격`** → 기존 8던전×5스테이지 월드/스테이지 선택(`#screen-lobby`, 우상단 `← 로비` 로 복귀) · **`장비 · 가방`** → 기존 인벤토리/장착 모달 · **`스킬`** → 스킬 정보/강화/슬롯 장착 · **`상점 · 보상`** → 기존 상점/뽑기/보석 모달.
- 타일은 풀블리드 일러스트 + **4× 슈퍼샘플링(1776×1824 → LANCZOS)으로 한글을 이미지에 직접 베이크** — CSS 텍스트 오버레이·`-webkit-text-stroke` 없음, `aria-label` 유지.
- 상단 퀵메뉴(소형 아이콘 예외): **`출석` · `미션` · `우편함` · `설정(⚙️)`** + ⚡스태미나 · 🪙골드 · 💎보석. 받을 것이 있으면 빨간 점.
- 흐름: 결과/사망/나가기/던전 선택의 `← 로비` → 모두 허브로 복귀. 직업 선택 화면은 허브에서 들어오면 `← 로비로` 표시.

### ③ 스킬 정보 · 강화 · 장착 (`#screen-skill`)
- 6직업 18스킬의 기존 데이터·아이콘·설명 표시. **강화**: `400 + Lv×350` 골드, 최대 Lv.10, **레벨당 위력 +8%** (`save.skillLv`).
- **슬롯 장착**: `K / L / ;` 3슬롯 — 선택한 스킬을 슬롯에 누르면 교체 장착(`save.skillSlots`). 전투 `useSkill(slot)`·HUD 스킬 이름·쿨다운·전용 포즈가 슬롯 매핑을 따름.

### ④ 출석 · 미션 · 우편함
- 출석: 7일 주기 보상, 하루 1회 연속 출석(`save.attend`). 미션: 일일 4종(입장·클리어·강화·뽑기), 달성 시 보상(`save.daily`). 우편함: 2통(환영 보상·3단계 기념), 받기(`save.mailClaimed`).

### ⑤ 공통 음악 규칙 (BGM 기본 무음 + MP3 슬롯)
- `AudioSys.useSynthBgm = false` — 합성(오실레이터) BGM 은 기본 무음. `startBgm()` 은 `window.__EW_BGM_MANIFEST` 에 실제 음원 슬롯이 있을 때만 `<audio>` 로 재생.
- `src/assets/audio/` 에 `tracks.json`·`tracks.js`·`README.md` + 실악기 MP3 9종 — v3.0.4 부터 **외부 파일 참조**: 빌드가 `__EW_BGM_MANIFEST`(경로·볼륨·루프 9키)만 기록하고 base64 인라인은 하지 않는다. `prepare_www.py` 가 `www/assets/audio/` 로 MP3 를 함께 복사한다.
- BGM 즉시 정지 훅 유지(웹 5종 `visibilitychange`·`pagehide`·`blur`·`beforeunload`·`freeze` + Capacitor 2종 `appStateChange`·`backButton` → `AudioSys.suspendForBackground()`) — 이제 `<audio>` 트랙도 함께 pause/재개.

### ⑥ 유지 항목 (회귀 0건)
- `depthAt = y => 1` (0.00%) · 영문 전용 `DUNGEON BLAZE` 워드마크 + `mix-blend-mode: screen` · 구 이름 UI 노출 0 · 금지어 0 · `412×915` 강제 가로(회전 안내 오버레이 없음) · 화면 이동/확대 차단 · 콘솔/페이지 에러 0 · 전투 엔진·몬스터 15종 전용 리그·18스킬 VFX·거너/격투가 포함 6직업 시트·세이브 키/구조.

## 3단계 보정 2건 (2026-12-30)

- **① 타이틀 시작 문구 위치**: `#title-start` 가 flex 중앙 정렬 때문에 마법사·힐러 위를 가리던 문제 → `position:absolute; left:50%; bottom:1.6%; transform:translateX(-50%)` 로 화면 하단 바닥 중앙에 고정(20px stage = 1280×720 표시 26.67px, 이중 그림자 + `#screen-title::after` 하단 그라데이션 강화). `#title-foot` 은 `bottom:.25%; font-size:10px` 로 문구 아래로. 실루엣 최하단(≈y 675~678) 보다 문구 잉크(681~703)가 아래 → 겹침 0.
- **② 던전 선택 `설원 요새` `"얼음"` 조각**: 원인은 `thumb-snow.jpg`(200×127)가 옛 UI 목업 크롭이라 우측에 이웃 패널의 `얼음` 라벨이 베이크된 것 → 클린 원본 `bg-snow.webp` 의 성곽 영역 `(250,0)-(1024,470)` 을 560×340 으로 크롭해 `src/assets/hq/thumb-snow.jpg` 교체(62,788 B, q88). 경로·키·카드 CSS 변경 0.
- 상세: `qa/report_menu.md` §0 · 캡처: `downloads/db-3-fixed-*.png`

## v3.0.1 (versionCode 4) — 던전 월드 썸네일 3종 교체 (2026-12-30)

- **③ 나머지 썸네일 3종**: `thumb-forest.jpg`·`thumb-cave.jpg`·`thumb-volcano.jpg`(200px 목업 크롭, 테두리·별·글자 조각 베이크)를 보정②와 같은 방식으로 클린 배경 원본에서 재크롭 → LANCZOS 560×340 · JPEG q76(optimize+progressive).
  - `bg-forest.webp` `(37,0)-(986,576)` → 36,922 B · `bg-cave.webp` `(37,0)-(986,576)` → 31,237 B · `bg-volcano.webp` `(224,20)-(1024,506)` → 27,758 B.
  - `index.html` 9,912,533 B → **9,993,733 B (9.53 MiB, ≤ 10,000,000 B)** · QA 7/7 PASS · 캡처 `downloads/db-3-fixed-dungeon-select-v301.png`.
  - 경로·키·CSS·그리드·`thumb-snow.jpg` 변경 0.

## v3.0.2 (versionCode 5) — 몬스터 좌우 방향(`face`) 전수 대조·수정 (2026-12-30)

- `src/game.js` `RIGS[...].face`(스프라이트 원본이 바라보는 방향, -1 왼쪽 / +1 오른쪽)를 `src/assets/hq/mob-*.webp` 15종 원본과 한 종씩 눈으로 대조.
- **`mob-cultist`: `face: 1 → -1`** — 후드·눈·지팡이가 왼쪽을 보는 원본. 같은 리그를 공유하는 마력 망령(`mob-wraith`)과 술사가 플레이어 쪽을 볼 때 좌우가 뒤집혀 그려지던 버그 수정.
- **`mob-bat`: `face: 1 → -1`** — 머리·송곳니가 3/4 왼쪽을 향하는 원본. 수정 전에는 오른쪽에서 다가올 때 플레이어 반대쪽을 보고 있었다.
- 나머지 13종(`goblin`·`skeleton`·`brute`·`wolf`·`slime`·`treant`·`crystalgolem`·`magmaimp`·`yeti`·`mummy`·`octopus`·`harpy`·`demonimp`)은 원본 방향과 일치 → 유지(슬라임·문어는 정면 대칭형이라 좌우 의미 없음).
- 단독 `index.html` **9,993,735 B (9.53 MiB, ≤ 10,000,000 B)** · QA 7/7 PASS · errors 0 · 캡처 `downloads/db-3-fixed-wraith-v302.png`.

## v3.0.3 (versionCode 6) — 월드·스테이지 선택 UI/파티 로비 가독성 수정 (2026-12-30)

- **① `← 로비`(`#btn-back-hub`) 버튼**: `src/style.css` 에 규칙이 아예 없어 브라우저 기본 회색 버튼으로 뜨던 문제. `#lobby-nav #btn-back-hub` 를 `#btn-lobby-back` 과 같은 금색 계열(2px #ffd76a 테두리 · 10px 라운드 · 15px/800 · 8px 16px 패딩 · hover)로 부여. 전수 점검에서 함께 발견한 **`⚙️ 설정`(`#btn-settings-lobby`, `.lobby-action` 기본형에 색·배경 누락)** 도 파랑 계열로 채움. `font:800 15px inherit` 처럼 무효인 `font` 단축 6곳을 개별 속성으로 교체(글자 크기가 13.3px Arial 로 떨어지던 문제).
- **② 하단 파티·방 설정 텍스트 잘림**: `#lobby-bottom` 고정 높이 150px 안에 `#party-panel` 내용(스크롤 147px > 표시 128px)과 `#stage-detail`(228px > 128px)이 overflow:hidden 으로 잘리던 문제. 하단 바를 **184px** 로 넓히고(그만큼 난이도 버튼·스테이지 카드 압축) 패널 폭 182→226px, 입력·버튼 높이 28px 고정, **`::placeholder` 색 `#b9aee6` 명시**(입력 배경 `#0a0f28` 대비 9.4:1), 글자 11.5px·줄간격 1.42. 파티 로비 오버플로 0, `#stage-detail` 은 `overflow-y:auto` 로 스크롤 가능.
- **③ 방 만들기 `undefined`**: Capacitor 앱은 `https://localhost` 로 서빙돼 `Net.available` 이 true 로 오판 → `WebViewLocalServer` 가 `index.html`(HTML 200)을 돌려주고 `res.json().catch(()=>({}))` 가 삼켜 `방 코드 undefined` 가 출력되던 문제. `Net` 에 Content-Type `application/json` 확인·파싱 실패 즉시 오프라인 오류 처리, `window.Capacitor.isNativePlatform()` 이면 파티 서버 없음으로 판단, `createRoom`/`joinRoom` 에서 `roomId`(영문·숫자 2~10자)·`playerId` 를 엄격 검증하고 실패 시 오프라인 안내 문구("현재 앱(오프라인) 버전에서는 멀티 파티 서버가 연결되어 있지 않습니다. 혼자 플레이는 바로 가능합니다.")만 표시. `joinRoomStream` 도 빈 값이면 SSE 를 열지 않음. 별도 서버는 `window.DB_PARTY_SERVER` 로 지정 가능.
- 단독 `index.html` **9,998,340 B (9.54 MiB, ≤ 10,000,000 B)** · `qa_stage3_menu.py all` 7/7 PASS · 신규 `qa/_scripts/qa_v303_ui_party.py` 6/6 PASS (가상 뷰포트 960×412·412×915·884×1104, Capacitor/정적 http 모의, 전 메뉴 버튼 전수, 실제 `server.js` 방 생성·입장) · 캡처 `downloads/db-3-fixed-world-v303.png` · `db-3-fixed-stage-v303.png` · `db-3-fixed-room-v303.png`.

## v3.0.4 (versionCode 7) — 실악기 BGM 9종 연결 (외부 파일 참조) · 이전 세이브 호환 검증 (2026-12-30)

- **수신 음원 9종**: 2026-12-30 09:59 수신 폴더의 `0-hub.mp3` … `3-demon.mp3` → `src/assets/audio/<key>.mp3` 로 복사. `5-SHA256SUMS.txt` 대조 **9/9 일치**. 합계 **11,626,485 B (11.09 MiB)** · 44.1 kHz 스테레오 128 kbps CBR · 77.0~84.5 s.
- **10MB 제한 보호(핵심)**: MP3 는 단독 `index.html` 에 base64 인라인하지 않았다. `tools/build_single_3.py` 를 외부 참조 모드로 변경 —
  `window.__EW_BGM_MANIFEST = { hub: {file:"assets/audio/hub.mp3", volume:0.5, loop:true}, forest: {...0.55}, … }` **9키 메타데이터만 기록**, `window.__EW_AUDIO_EMBED` 는 빈 객체로 남기고 `data:audio/` 가 있으면 빌드 실패(assert).
  `tracks.json` `connected` 9키(`hub·forest·cave·volcano·snow·desert·deepsea·sky·demon`) · `tracks.js` 도 같은 매니페스트로 갱신.
- **배포 위치 3곳**: `src/assets/audio/*.mp3`(저장소) · `www/assets/audio/*.mp3`(`tools/prepare_www.py` 가 `__EW_BGM_MANIFEST` 파일 목록대로 복사) · `android/app/src/main/assets/public/assets/audio/*.mp3`(`npx cap sync android`, APK 내부).
- **재생 경로(기존 코드 그대로 동작)**: `AudioSys._playTrack(key)` 가 `__EW_AUDIO_EMBED`(비어 있음) → `man.file`(`assets/audio/<key>.mp3`) 순으로 `<audio>` `src` 를 잡는다. `AudioSys.useSynthBgm = false` 유지(합성 BGM 금지). 타이틀→허브(`gotoHub`)에서 `hub`, 던전 월드 선택·전투 진입에서 해당 던전 키(`DUNGEONS[id].bgm`)로 전환. 웹 5종·Capacitor 2종 백그라운드/뒤로가기 즉시 정지 훅은 변경 없음(`<audio>` pause + WebAudio suspend).
- **버전**: `package.json` `3.0.4` / `androidVersionCode 7` · `android/app/build.gradle` `versionName "3.0.4"` / `versionCode 7` (이전 `3.0.3`/`6`).
- **QA 신규 BGM(`checks.bgm`)**: `prepare_www.py` 로 만든 `www/` 를 HTTP 로 서빙해 검증 — 매니페스트 9키·`useSynthBgm=false`·`__EW_AUDIO_EMBED` 빈 객체 · 9파일 `fetch` 200 OK·`audio/mpeg`·바이트 수 일치 · 허브 진입 시 `trackKey='hub'`·`src=assets/audio/hub.mp3`·`paused=false`·`readyState=4`·`duration=81.0`·`loop=true` (미디어 Range 요청 206) · `pagehide`/`blur`/`visibilitychange(hidden)`/`beforeunload`/`freeze` 각각 **즉시 pause** → 복귀 이어서 재생 · 어둠의 숲 진입 시 `trackKey='forest'`·`forest.mp3`·`duration=77.5` · 종료 후 허브 복귀 시 `hub` 로 전환 · 콘솔/페이지 에러 0.
- **QA 신규 세이브 호환(`checks.save_compat`)**: git 이력의 **v3.0.3 단독 실행본(`ec62aec:index.html`, 9,998,340 B)** 에서 실제로 만든 세이브(클리어 0~6번·`unlocked 7`·`Lv.17`·`gold 24,680`·`gems 1,234`·장비 2종 장착(무기 +2)·인벤 9칸·재료·스킬 Lv/슬롯·출석 streak 3·우편 수령)를 v3.0.4 에 주입 → **진행도·재화·장비·인벤토리·스킬·출석·우편 기록 전 항목 동일(유실 0·누락 키 0)** · 허브 UI `테스터 / Lv.17 / 24,680 / 1,234 / ⭐ 8/40 · 🏆 13/120` 일치 · v3.0.4 에서 `persist()` 후 새로고침(재주입 없음)에도 동일. `SAVE_KEY = dungeon-action-save-v1` 유지.
- **회귀**: `qa_stage3_menu.py all` 8/8 PASS(기존 7묶음 + `save_compat`) · `qa_v303_ui_party.py` 6/6 PASS · 에러 0.
- 단독 `index.html` **9,999,069 B (9.54 MiB, ≤ 10,000,000 B, 여유 931 B)** · MP3 base64 인라인 0 B.
- **APK**: `downloads/dungeon-blaze-3-menu.apk` **27,407,183 B (26.14 MiB)** · 엔트리 **456** · `zipfile.testzip()=None` · SHA-256 `1291d3e10a57287f8d965c9e142f9dc588b5256899ba9db127279f2ce0bb9a34`.
  - `aapt dump badging`: `package com.dungeonblaze.game` · `versionCode 7` · `versionName 3.0.4` · label `던전 블레이즈` (이전 `v3.0.3`: 같은 패키지 · `versionCode 6` · `3.0.3`).
  - `apksigner verify --print-certs`: v1/v2 서명 검증 통과 · 서명 인증서 SHA-256 **`f53cf2a1b2cd227c4c9acde7f6a4d92726edf761db06cedf76d4c2bffaa2ef46`**(CN=Android Debug) — v3.0.3 백업 APK(`work/db-3/backup-v303-dungeon-blaze-3-menu.apk`)와 **동일** → 덮어쓰기 업데이트 시 앱 데이터(localStorage 세이브) 유지.
  - APK 내부: `assets/public/index.html` 9,999,069 B(매니페스트 9키 · `data:audio/` 0) + `assets/public/assets/audio/{hub,forest,cave,volcano,snow,desert,deepsea,sky,demon}.mp3` 9종(압축 저장 · 원본과 바이트 동일). 구 APK는 `work/db-3/backup-v303-dungeon-blaze-3-menu.apk` 로 백업.
- **미검증 한계**: 실기기(갤럭시 폴드7) 설치·청음 미수행 · MP3 루프 경계 청음 미검증(제작 노트 기준 2.0 s 크로스페이드 접합) · 하드웨어 뒤로가기 버튼 실동작 미검증(소스 훅·Capacitor 모의까지) · 단독 `index.html` 만 따로 옮길 때는 `assets/audio/` 폴더를 동반해야 함.

## v3.0.5 (versionCode 8) — 실악기 SFX 12종 · 타격감(히트스톱/슬로우모션/화면 흔들림) · 보스전 연출 (2026-12-30)

- **실악기 SFX 12종(외부 파일 참조)**: `src/assets/audio/sfx/sfx_<slot>.mp3` 12종(합계 158,892 B, 44.1 kHz·2ch·128 kbps CBR)을 `music` 명령으로 만든 실악기 원본에서 온셋/원샷 구간으로 추출. 빌드가 `window.__EW_SFX_MANIFEST`(경로·볼륨 12키)만 기록하고 base64 인라인 0 B — `AudioSys.useSynthSfx = false`(합성 SFX 기본 OFF, 폴백은 명시적으로 켤 때만). `AudioSys.sfx(기존 이름)` 호출부는 그대로 두고 `SFX_ALIAS` 로 12슬롯에 매핑. `prepare_www.py` 가 `www/assets/audio/sfx/` 로 12종을 함께 복사.
- **백그라운드 즉시 정지**: `AudioSys._sfxPool`(슬롯별 `<audio>` 풀 ≤6) 과 `activeSfx Set` 으로 재생 중 SFX 를 추적, `stopAllSfx()`·`stopAllAudio()` 추가. `suspendForBackground()` 가 BGM pause 와 함께 SFX 를 즉시 정지(웹 5종 훅), Capacitor `backButton` 은 `stopAllAudio()`(BGM+SFX 완전 정지).
- **히트스톱**: 일반 30ms / 크리티컬·스킬 타격 65ms / 스킬 마무리 90~100ms / 보스 처치 100ms. 상한 `HITSTOP_MAX = 0.11s`, 실시간 감소(게임 시계·쿨다운은 0.12배로 함께 흘러 꼬임 없음), 스테이지 시작·허브 복귀 시 초기화.
- **보스 처치 슬로우모션**: `G.slowmo = 0.45s` · `G.slowScale = 0.35`(상한 0.55s) — 보스 처치 순간 히트스톱 100ms 뒤 이어지고 `sfx_stage_clear.mp3` 는 `stageClear()` 의 `clear` 슬롯으로 재생.
- **화면 흔들림**: 상한 `SHAKE_CAP = 16`(렌더 시 `Math.min(G.shake, 16)`), 설정 화면에 `화면 흔들림` 토글(기본 ON · `save.screenShake`, 기존 세이브에 없으면 ON).
- **보스전 연출**: 보스/중간보스 등장 시 `WARNING` 경고 배너(`#boss-warn`, 2.2~2.4초) + `sfx_boss_roar.mp3` + 카메라 흔들림 동기화. 보스 HP 바 18px·2px 테두리·% 숫자(`#boss-hp`)·저체력(30% 이하) `rage` 펄스. 붉은 텔레그래프 링/돌진 레인 위에 화면 가장자리 경고 비네트 + 시작 플래시(`drawBossDanger`). 토스트 위치를 152px 로 내려 보스 HP 바와 겹침 0.
- **10MB 보호**: `HQ_EXTRA` 18종이 `:root --imgN` 과 같은 파일이라 base64 중복 인라인(128,028 B)을 `cssVarImg(n)` 참조로 바꿔 회수 → 단독 `index.html` **9,882,092 B (9.42 MiB, 여유 117,908 B)** → 눈검수 UI 보정 3건 반영 후 **9,885,550 B (여유 114,450 B)**.
- **눈검수 UI 보정 3건** (v3.0.5 배포 전 반영):
  - ① 상단 중앙 스테이지 제목: `#stage-title`·`#objective` `white-space:nowrap` 1줄 고정 + `fitStageTitle()` 이 좌우 HUD(파티 프레임 `#party-frames`·우상단 버튼 `#top-right`) 사이 여유(≈390 logical px)에 맞춰 폰트를 자동 축소(23px→18px, 최소 13px)하고 340px 를 넘치면 `translateX` 로 가운데 정렬. 배경 랜드마크 위 **진행도 보석(다이아, `drawSubStructures`)** 이 상단 중앙 HUD 와 겹치면 HUD 아래로 내려 그림 → 보스 스테이지 제목·목표·진행 다이아 겹침 **0건**(1280×720 · 844×390).
  - ② 보스 목표 문구 조사: `koHasBatchim`·`koJosa`(한글 완성형 음절 종성 판별) 추가 — `보스 {이름}을(를) 처치하세요!` → `보스 고블린 대장 그루크를 처치하세요!`, 중간보스도 `이(가)` → `이/가`(예: `고블린 투사장이`·`수정 수호자가`). 보스 8종·중간보스 8종 전수 확인, i18n 사전에 `을/를 처치하세요!` · `이/가 기다리고 있습니다!` 키 추가.
  - ③ 하단 중앙 자원 표시: `#exp-bar` 와 자식 `span` 에 `white-space:nowrap; flex:none` → `EXP Lv.1`·`🪙 1,234,567 · 💎 98,765` 도 한 줄 유지(줄바꿈 0).
- **QA**: 신규 `qa/_scripts/qa_v305_sfx.py all`(static·audio·combat·save_compat 4묶음 PASS, 콘솔/페이지 에러 0) + 신규 `qa/_scripts/qa_v305_ui_fix.py`(UI 보정 3건 · 1280×720·844×390 · `qa_results_v305_ui_fix.json`, 보스 WARNING 캡처 `downloads/db-v305-fixed-boss.png`) + 기존 `qa_stage3_menu.py` 8묶음(static·title_loading·hub·combat·bgm·save_compat·portrait·readability) PASS + `qa_v303_ui_party.py` 6/6 PASS.
- **v3.0.4 세이브 호환**: git 이력의 v3.0.4 단독 실행본(`65da7fe:index.html`, 9,999,069 B)에서 만든 17키 세이브(진행도·재화·장비·인벤·스킬·출석·우편·스태미나 등)를 v3.0.5 에 주입 → 17키 전부 동일(유실 0) · 새 키 `screenShake` 기본 ON 보충 · `persist()` 후에도 유지.
- **APK**: `downloads/dungeon-blaze-3-menu.apk` **27,489,252 B (26.22 MiB)** · 엔트리 468 · `zipfile.testzip()=None` · SHA-256 `bb45090ae29bcb4247f423a0fc5f55cc8ef46e63e9b7cc1af24702eea26fb973` (v3.0.4 백업 `work/db-3/backup-v304-dungeon-blaze-3-menu.apk`, 27,407,183 B).
  - `aapt dump badging`: `package com.dungeonblaze.game` · `versionCode 8` · `versionName 3.0.5` · label `던전 블레이즈`.
  - `apksigner verify --print-certs`: 서명 인증서 SHA-256 `f53cf2a1b2cd227c4c9acde7f6a4d92726edf761db06cedf76d4c2bffaa2ef46`(CN=Android Debug) — v3.0.4 백업 APK와 **동일** → 덮어쓰기 업데이트 시 세이브 유지.
  - APK 내부: `assets/public/index.html` 9,885,550 B(로컬 단독본과 바이트 동일 · `data:audio/` 0) + `assets/public/assets/audio/*.mp3` 9종 + `assets/public/assets/audio/sfx/sfx_*.mp3` 12종(원본과 바이트 동일) · `MainActivity` onPause/onStop/onDestroy 훅 유지 · `FLAG_SECURE` 없음.
  - 미검증 한계: 실기기(갤럭시 폴드7) 설치·청음 미수행 · SFX 12종 청음·볼륨 밸런스 미검증(파형·스펙트럴 실측만) · 하드웨어 뒤로가기 실동작 미검증(소스 훅·Capacitor 모의까지).

## v3.0.6 (versionCode 9) — P0·P1 보안/QA 훅 정리 패치 (2026-12-30~31)

- **입력**: 외부 제작 파트너 피클이 전달한 ③ 패치 패키지 — `1-dungeon-blaze-p0.patch`(86,928 B, SHA-256 `464ea4b8…`, `690fba4` 기준 6파일 `index.html·src/config.js·src/game.js·src/index.html·src/style.css·tools/build_single_3.py`) + `0-dungeon-blaze-p0-patch.zip`(단독 `index.html` 9,881,697 B, SHA-256 `71810d4b687981bcd23adaed86c52da2494bde6332e97f48ba572fa8e3922c1c`) + `2-CHANGELOG_p0-2.md` + `3-SHA256SUMS-3.txt` + 캡처 3장(수신 폴더 `received/`).
- **적용**: `690fba4` 클린 체크아웃에 `git apply --check` 통과 → 적용 → `python3 tools/build_single_3.py` 재빌드 결과가 패키지 `index.html` 과 **바이트 동일**(9,881,697 B · `71810d4b…`), 소스 5파일도 zip 스냅샷과 바이트 동일.
- **패치 내용(9항목)**: ① 상점 보석 충전 4종 무결제 지급(`save.gems += pack.gems`) 삭제 → 잠금 카드(`출시 준비 중`, 지급 0·저장 0) ② 초보자 패키지 ₩3,300 무결제 지급 삭제 → `locked: true` 잠금 카드 ③ `📺 테스트 광고 (실광고 미연동)` 5초 카운트다운·`#screen-ad`·`adTimer`·`startStaminaAd`/`cancelStaminaAd`·`STAMINA_AD_SECONDS` 전량 삭제 → 잠금 버튼+안내만 ④ 잔존 i18n 키 `'🔓 전체 스테이지 해금 (테스트용)'` 삭제 ⑤ `window.__EW_VFX` 전역 노출 삭제 ⑥ `window.__EW_MF`·`setMultiframeSprites`·`USE_MULTIFRAME_SPRITES`·`?mf=0`·`localStorage 'endward_mf'` 삭제 → `mfEnabled()` 상수 `true` ⑦ `paidStaminaRefill()` 광고 우선 조건 제거(보석 30 차감만) ⑧ `src/style.css` `test-pay`·광고 화면 CSS 삭제, 잠금 카드·버튼 스타일 추가 ⑨ `tools/build_single_3.py` 빌드 가드(테스트 결제·테스트 광고·전체 스테이지 해금·`STAMINA_AD_SECONDS`·`screen-ad`·`btn-ad-cancel`·`window.__EW_VFX =`·`window.__EW_MF =`·`setMultiframeSprites`·`USE_MULTIFRAME_SPRITES`·`endward_mf`·`q.get('mf')`·무결제 지급식 잔존 시 빌드 실패). i18n 삭제 17키·추가 5키(한/영/일/중 4개 언어).
- **보존**: 세이브 필드 14종(`stamina.adDate`·`starterPack` 구세이브 호환 유지), BGM 9·SFX 12 외부 mp3(원본 바이트 무변경, base64 인라인 0), 정지 훅 11종·히트스톱·슬로우모션·화면 흔들림·보스 연출 코드 그대로.
- **사전 보안 스캔**: 단독 `index.html` 의 `eyJ…` 정규식 매치 31건 중 29건은 `data:image/…;base64,…` 데이터 URI 내부(base64 알파벳 연속 구간 ≥1,000자, 예: 338,428 오프셋 `--img3:url("data:image/jpeg;base64,`)이고 2건은 키 핸들러 코드 `e.code === 'KeyJ'` 일부 — JWT/시크릿 0건. 시크릿 패턴(`AIza…`·`sk-…`·`ghp_…`·`xoxb-…`·`PRIVATE KEY`·`eyJhbGciOi` 등) 0건. 저장소 내 가족 실명 0건(기존 `qa_stage3_menu.py` 의 금지어 오탐 검사용 문자열 제외).
- **QA**: 신규 `qa/_scripts/qa_p0_patch.py all` → `qa/qa_results_p0.json` **4/4 PASS** (`p0_static`·`p0_hooks`·`p0_shop`·`p0_combat`, 콘솔/페이지 에러 0 — 금지 문자열 25종 0건, 훅 전부 `undefined`, 팩 4종·패키지 클릭 후 보석·localStorage 불변, 광고 버튼 클릭 후 6.5초 대기해도 스태미나 20·`adDate` 불변, 정상 재화 결제 3종·보석 30 스태미나 초기화 정상, 키 입력 전투·정지 훅 7종 동작). 회귀: `qa_v305_sfx.py all` 4/4 PASS · `qa_stage3_menu.py all` 8/8 PASS · `qa_v303_ui_party.py` 6/6 PASS · `qa_v305_ui_fix.py` PASS(제목 1줄·조사·자원 1줄·진행 다이아 겹침 0). 스크린샷 `qa/screenshots/{shop_locked,shop_items_locked,stamina_locked,combat_smoke}_1280x720.png`.
- **버전**: `package.json` `3.0.6` / `androidVersionCode 9` · `android/app/build.gradle` `versionName "3.0.6"` / `versionCode 9` (이전 `3.0.5`/`8`).
- **APK**: `downloads/dungeon-blaze-v305-p0.apk` **27,487,896 B (26.21 MiB)** · 엔트리 468 · `zipfile.testzip()=None` · SHA-256 `ecd2b2935a4dc5ba8e8bd3883da4bc534c1cb3d11104c5cc4912688978994d93` (v3.0.5 APK `downloads/dungeon-blaze-3-menu.apk` 27,489,252 B 는 그대로 유지).
  - `aapt dump badging`: `com.dungeonblaze.game` · versionCode 9 · versionName 3.0.6 · label `던전 블레이즈`.
  - `apksigner verify --print-certs`: 서명 인증서 SHA-256 `f53cf2a1b2cd227c4c9acde7f6a4d92726edf761db06cedf76d4c2bffaa2ef46`(CN=Android Debug) — v3.0.4·v3.0.5 와 동일 → 덮어쓰기 업데이트 시 세이브 유지.
  - APK 내부: `assets/public/index.html` 9,881,697 B(패치 단독본과 바이트 동일 · `data:audio/` 0) + `assets/public/assets/audio/*.mp3` 9종 + `…/audio/sfx/*.mp3` 12종(원본과 바이트 동일 21/21).
  - 빌드 방법: 이 저장소에는 `.github/workflows` 가 없다(`gh api …/actions/workflows` → `total_count: 0`, runs 0). v3.0.4·v3.0.5 와 같이 `work/db-3/apk-repo/android` 에서 로컬 Gradle `assembleDebug`(JDK 21 · Android SDK 로컬 경로, `--offline`)로 빌드했고 `www/` → `android/app/src/main/assets/public/` 는 수동 반영(cap sync 는 이 환경 Node `os.userInfo` 문제로 미사용). 로그 `work/db-3/gradle-build-v306.log`.
  - **메모(이번 작업에서 건드리지 않음)**: `application-debuggable`(manifest `android:debuggable=true`, 디버그 빌드 기본) 유지 — ① release 전환 작업에서 다룰 항목.
  - 미검증 한계: 폴드7 실기기 설치·실행 미수행, 실결제·실광고 SDK 미연동(잠금 상태만 검증), 구세이브(광고로 스태미나를 채우던 세이브) 실기기 마이그레이션 미확인(웹 로컬스토리지 주입으로만 확인).

## v3.0.7 (versionCode 10) — AdMob SDK 연동(보상형·전면·배너) · 확률 공개 링크 · 태블릿 비율 검수 (2026-12-31)

### ① AdMob 연동 (`@capacitor-community/admob` 7.2.0 · Capacitor 7)
- **App ID**: `ca-app-pub-3736330351683946~9941764037` — `AndroidManifest.xml` 의 `com.google.android.gms.ads.APPLICATION_ID` meta-data (release 기본 = 실제 App ID, `DB_ADMOB_TEST_UNITS=1` 테스트 빌드만 Google 샘플 App ID).
- **광고 단위**(`src/config.js` `AD_UNITS`): 보상형 `…/5619375646`(스태미나 전체 초기화) · 전면 `…/6618285058`(스테이지 전환) · 배너 `…/9175477274`(메인 로비 하단).
- **프로덕션 기본값**: `initialize({})` + 각 요청 `isTesting:false`. 기기 테스트 등록 옵션(`initializeForTesting`·`testingDevices`·`setTestDeviceIds`)은 쓰지 않는다(빌드 가드가 단독본에 들어오면 실패). 테스트 빌드만 Google 공식 샘플 단위를 쓰도록 빌드 플래그(`window.__EW_AD_TEST_UNITS`, `tools/build_single_3.py` 의 `DB_ADMOB_TEST_UNITS=1`)로 분리.
- **보상형(핵심 안전 규칙)**: `Rewarded` 콜백(`onRewardedVideoAdReward`)이 온 순간에만 `afterStaminaRefill()` 로 스태미나를 가득 채운다. 로드 실패·표시 실패·중도 닫기(`Dismissed`)에는 **지급 0** + 안내("광고를 불러오지 못했어요. 잠시 후 다시 시도해 주세요." / "광고를 끝까지 시청해야 보상이 지급돼요."). 중복 Reward 이벤트도 1회만 지급. 보상형 진행 중에는 버튼이 '광고 불러오는 중…'으로 잠긴다.
- **전면**: 스테이지 클리어 2회마다 1회 준비(`onStageCleared`) → 결과 화면의 `로비로`·`다음 스테이지` 를 누를 때 표시하고, 닫힌 뒤 원래 이동(`gotoHub`/`startGame`)을 이어서 실행. 광고가 없거나 실패하면 즉시 이동(게임 흐름을 막지 않음).
- **배너**: 메인 로비(허브)에서만 표시. `bannerAdSizeChanged` 의 높이를 스테이지 좌표로 환산해(`--ad-banner-h`) 허브 하단 UI 가 가리지 않게 자리를 비운다. 허브를 떠나면 `hideBanner`.
- **BGM/SFX 정지 연동**: 보상형·전면이 화면에 뜨기 직전 `suspendForBackground()` 로 즉시 정지하고, 닫히면 **앱이 포그라운드일 때만** 복귀(`AudioSys._adBlockResume`). 백그라운드로 나간 채 닫히면 복귀하지 않는다(기존 규칙 유지).
- 광고가 없는 환경(웹 미리보기)에서는 버튼이 활성 상태로 남고 눌러도 지급 없이 안내만 한다.
- 보석 충전·초보자 패키지는 Google Play Billing 전이므로 **'출시 준비 중' 잠금 유지**(변경 0).

### ② 확률형 아이템 확률 공개 (게임산업법 제33조 등)
- 상점 **장비 뽑기**(`#gacha-rates` 옆)와 대장간 **장비 강화** 화면에 **`확률 보기 ↗`** 버튼(`#btn-rates-gacha`·`#btn-rates-forge`) → `openRates()`.
- 링크: **`https://jinguni.com/rates/dungeon-blaze/`** (2026-12-31 HTTP 200 확인 · 게임별 전용 페이지). 허브 `jinguni.com/rates/#dungeonblaze` 도 호환.
- **인앱 브라우저**: Android 는 `@capacitor/browser` 7.0.5 의 Chrome Custom Tab(`Browser.open`)으로 연다 → 상단 ✕ 로 닫으면 브라우저 액티비티만 끝나고 게임 액티비티·WebView 상태가 그대로 복귀한다(재로딩·상태 유실 없음). 복귀 시 BGM 재개는 `appStateChange` 와 `browserFinished` 두 경로에서 보장한다. 플러그인이 없으면 웹 `window.open(_blank)` → 외부 URL 이동 순으로 폴백.
- 뽑기 안내에 현재 수치를 그대로 노출: 일반 20% · 고급 35% · 희귀 28% · 영웅 13% · 전설 4% · 30회 천장 전설 보장(현재 n/30) + `10연차 영웅 이상 1개 보장 · 30회째 전설 확정`. 강화 화면은 단계별 성공률(100/100/100/90/80/70/60/50/40/30%)을 이미 표시.
- 대만(번체) 고정 문구 `此為機會中獎商品，消費者購買或參與活動不代表即可獲得特定商品。` — 번체(`zh`/`zh-TW`) 언어에서 `#gacha-legal` 로 노출(다국어 확장 자리 유지).

### ③ 태블릿·폴더블 비율 검수 (`qa/_scripts/qa_v307_tablet.py`)
- 뷰포트 5종(840×960 · 884×1104 · 768×1024 · 1024×768 · 1280×800)에서 타이틀·허브·상점/뽑기·대장간·전투 캡처: `qa/screenshots/v307_tablet_<w>x<h>_<screen>.png`.
- 결과 **TABLET PASS** — 가로 넘침(`scrollWidth > innerWidth`) 0 · 패널 화면 밖 0 · nowrap 텍스트 잘림 0 · 확률 문구/확률 보기 버튼 겹침 0 · 콘솔 에러 0.
- 세로(840×960·884×1104·768×1024)는 기존 설계대로 90° 회전한 가로 화면으로 표시된다(휴대폰과 동일 규칙, 방향 안내 오버레이 없음). 1024×768·1280×800 가로는 레터박스만 생기고 UI 비율 정상.
- 이번 검수에서 `#gacha-rates`·`.rates-note` 에 `word-break:keep-all` 을 넣어 '가 방 0/40' 처럼 한글 단어 중간에서 줄바꿈되던 것을 고쳤다.

### ④ 빌드·검증
- 버전: `package.json` `3.0.7`/`androidVersionCode 10` · `android/app/build.gradle` `versionName "3.0.7"`/`versionCode 10`.
- **릴리스 서명**: `downloads/jinguni-release-upload.jks`(금고 named secret) · 인증서 SHA-256 `FA:92:6F:0B:23:EC:94:9C:DB:8C:56:1A:80:5F:65:0B:84:7E:C7:50:FE:89:58:B2:20:67:42:89:F6:9A:7F:5C` (v3.0.6 release 와 동일 → 덮어쓰기 업데이트 시 세이브 유지).
- 빌드 환경 메모: 이 셸은 `RLIMIT_DATA` 2GB 라 Gradle 기본 힙(1536m)에서 D8 덱싱 중 JVM 이 죽었다 → `android/gradle.properties` 를 `-Xmx1152m -XX:MaxMetaspaceSize=384m -XX:+UseSerialGC` + `org.gradle.workers.max=1` 로 낮춰 해결(`work/db-3/gradle-build-v307-final.log`). `npx cap sync android` 는 로컬 shim(`os.userInfo` 패치)로 정상 동작.
- QA: 신규 `qa/_scripts/qa_v307_admob.py` **5/5 PASS**(ad_static·ad_rewarded·ad_fullscreen·ad_no_plugin·ad_rates — 보상형 성공/로드실패/표시실패/중도닫기/중복보상, 전면·배너·BGM 정지·복귀, 확률 링크·번체 문구) + 신규 `qa_v307_tablet.py` PASS. 회귀: `qa_stage3_menu.py all` 8/8 · `qa_p0_patch.py all` 4/4(광고 잠금 → AdMob 기대값으로 갱신) · `qa_v305_sfx.py all` 4/4 · `qa_v305_ui_fix.py` PASS · `qa_v303_ui_party.py` 6/6, 콘솔/페이지 에러 0.
- 단독 `index.html` **9,901,298 B (9.44 MiB, 10,000,000 이하 · 여유 98,702 B)** · APK 내 `assets/public/index.html` 바이트 동일 · MP3 21종 원본 유지 · MP3 base64 인라인 0.
- APK: `downloads/dungeon-blaze-v307-admob-release.apk` **30,168,336 B (28.77 MiB)** · SHA-256 `69e1afa5613ad347147ee69adfb37a8c6c59cb442be41e7dd2cc2b8d9afece1f` · 엔트리 543 · `zipfile.testzip()==None` · `assets/public/index.html` 9,901,298 B(저장소 단독본과 바이트 동일) · MP3 21종 원본 유지 · `com.dungeonblaze.game` · `versionCode 10`/`versionName 3.0.7` · `allowBackup=false` · `debuggable` 없음 · AdMob `APPLICATION_ID` meta-data(`…~9941764037`) · `BrowserControllerActivity`+CustomTabsService query 포함 · 권한 INTERNET·ACCESS_NETWORK_STATE·AD_ID 등 · Capacitor 플러그인 3종(admob·app·browser).
- **미검증 한계**: 실기기(폴드7) 설치·확인 불가(이 환경에 연결된 기기·에뮬레이터 없음) → Custom Tab ✕ 닫기 후 인게임 복귀는 ①플러그인 소스(Custom Tab 실행 액티비티 종료 → 게임 액티비티 onResume), ②APK 내 액티비티·query 등록, ③JS 모의 브리지 테스트(Browser.open 호출 후 게임 상태 유지 + 앱 비활성 시 BGM 정지·복귀 시 재개)로만 확인했다. AdMob 실제 광고 게재(계정 검토·결제 프로필·스토어 연결 전)와 실기기 광고 노출·BGM 정지 타이밍도 미검증.
- 실패 시 안내 문구(우아한 실패): "광고를 불러오지 못했어요. 잠시 후 다시 시도해 주세요." — 스토어 미연결·결제 프로필 미입력으로 광고가 아직 안 뜨는 상태에서도 게임 진행을 막지 않는다.

## 검증 요약 (상세: `qa/report_menu.md`, 데이터: `qa/qa_results_menu.json`)

- **QA 8개 묶음 전부 PASS**: `static` · `title_loading` · `hub` · `combat` · `bgm` · `save_compat` · `portrait` · `readability` · 콘솔/페이지 에러 0건.
- 대표 스크린샷: `qa/screenshots/title_menu_1280x720.png` · `lobby_hub_1280x720.png` · `dungeon_select_1280x720.png` · `combat_check_1280x720.png` · `portrait_412x915_lobby.png` (+ 스킬·출석·미션·우편함·상점·인벤토리·파이터 허브).
- 가독성: §4 전→후 비교표 (타일 제목 표시 35.67px · 닉 32px · 전투력 37.33px · 대비 9.45~16.75:1 · 터치 타겟 296×305 / 77×53 / 116×48).
- 용량: 단독 `index.html` **9,912,533 B (9.45 MiB)** ≤ 10,000,000 B. 타일 4종 추가분은 스킬 아이콘 18종 PNG→WebP(q92) 재포장으로 상쇄(보정② 썸네일 1종 교체로 +64,975 B).
- 한계: 실제 MP3 미투입(무음 WAV 슬롯 테스트로만 검증) · 2인 파티 서버 실접속 QA 미수행.

## 빌드

```bash
cd downloads/dungeon-blaze-3-menu
python3 tools/art3_menu/build_tiles.py     # (선택) 허브 타일 4종 재베이크
python3 tools/build_single_3.py            # src/ → 단독 index.html (BGM 매니페스트 9키 · MP3 인라인 0)
python3 tools/prepare_www.py               # www/index.html + www/assets/audio/*.mp3 9종
python3 qa/_scripts/qa_stage3_menu.py all  # Playwright QA(8묶음: static·title_loading·hub·combat·bgm·save_compat·portrait·readability) + 스크린샷
```
