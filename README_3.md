# 던전 블레이즈 (DUNGEON BLAZE) — 3단계: 던파 모바일 레퍼런스 메뉴 개편 + 타이틀 로딩 정리

> **3단계(메뉴 개편)**: `타이틀 → 직업/캐릭터 선택 → 메인 로비 허브 → 던전 출격(월드→스테이지)` 구조 + 「장비 · 가방」「스킬」「상점 · 보상」 대형 타일(4× 슈퍼샘플링 한글 베이크) + 상단 퀵메뉴(출석·미션·우편함·설정) + 타이틀 로딩 게이지 바 정리 + BGM 실제 악기 MP3 슬롯(기본 무음).
> 기준: `main` 커밋 `5729fcb3…`(2F 완료본). 직업 6종(검사·창술사·마법사·힐러·거너·격투가), 8던전 × 5스테이지 = 총 40스테이지, 최대 4인 파티. 전투 엔진·몬스터 15종·18스킬 VFX·금빛 주먹 버튼·세이브 100% 유지.

## 저장소 구성

| 경로 | 내용 |
|---|---|
| `index.html` | **단독 실행본** (9,998,340 B = 9.54 MiB, 모든 이미지·코드 인라인, 외부 파일 없음) — APK `www/index.html` 로 그대로 들어간다 (2026-12-30 v3.0.3 반영) |
| `src/` | 소스 빌드 (`src/index.html` + `config.js`·`game.js`·`style.css`·`server.js` + `assets/`) |
| `src/assets/hub/` | 허브 대형 타일 4종 `tile-{dungeon,gear,skill,shop}.webp` (444×456, 한글 4× 슈퍼샘플 베이크) |
| `src/assets/audio/` | **BGM 실제 악기 MP3 슬롯** — `tracks.json`(슬롯 정의) · `tracks.js`(`__EW_BGM_MANIFEST`) · `README.md`(연결 방법) |
| `tools/art3_menu/` | 타일 베이크 빌더 `build_tiles.py` + 원본 일러스트 `raw/` + 미리보기 `preview/` |
| `tools/build_single_3.py` | `src/` → 단독 `index.html` 재조립(이미지 data URL·시트 임베드·BGM 매니페스트·`backup/index_2f.html` 1회 보존) |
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
- `src/assets/audio/` 에 `tracks.json`·`tracks.js`·`README.md` — `<key>.mp3` 를 넣고 `python3 tools/build_single_3.py` 실행 시 매니페스트·base64 자동 임베드.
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

## 검증 요약 (상세: `qa/report_menu.md`, 데이터: `qa/qa_results_menu.json`)

- **QA 7개 묶음 전부 PASS**: `static` · `title_loading` · `hub` · `combat` · `bgm` · `portrait` · `readability` · 콘솔/페이지 에러 0건.
- 대표 스크린샷: `qa/screenshots/title_menu_1280x720.png` · `lobby_hub_1280x720.png` · `dungeon_select_1280x720.png` · `combat_check_1280x720.png` · `portrait_412x915_lobby.png` (+ 스킬·출석·미션·우편함·상점·인벤토리·파이터 허브).
- 가독성: §4 전→후 비교표 (타일 제목 표시 35.67px · 닉 32px · 전투력 37.33px · 대비 9.45~16.75:1 · 터치 타겟 296×305 / 77×53 / 116×48).
- 용량: 단독 `index.html` **9,912,533 B (9.45 MiB)** ≤ 10,000,000 B. 타일 4종 추가분은 스킬 아이콘 18종 PNG→WebP(q92) 재포장으로 상쇄(보정② 썸네일 1종 교체로 +64,975 B).
- 한계: 실제 MP3 미투입(무음 WAV 슬롯 테스트로만 검증) · 2인 파티 서버 실접속 QA 미수행.

## 빌드

```bash
cd downloads/dungeon-blaze-3-menu
python3 tools/art3_menu/build_tiles.py     # (선택) 허브 타일 4종 재베이크
python3 tools/build_single_3.py            # src/ → 단독 index.html
python3 qa/_scripts/qa_stage3_menu.py all  # Playwright QA + 스크린샷
```
