# 《던전 블레이즈 (DUNGEON BLAZE)》 3단계 — 던파 모바일 레퍼런스 메뉴 개편 + 타이틀 로딩 정리 리포트

- 작업 폴더: `downloads/dungeon-blaze-3-menu/`
- 베이스: GitHub 저장소 `main` 커밋 `5729fcb3485a4c055df813a06bd94b0a2f5339da`(2F 완료본) — `downloads/dungeon-blaze-3-base/main.zip` 에서 `downloads/dungeon-blaze-3-menu/` 로 전개. `downloads/dungeon-blaze-2f/` 등 이전 폴더 무변경.
- 이전 단계 단독본은 `backup/index_2f.html` 로 보존 (전→후 비교·회귀 기준).
- 결과: **단독 실행본 `index.html` 9,847,558 B (9.39 MiB, ≤ 10,000,000 B)** · 콘솔/페이지 에러 **0건** · QA 7개 묶음 전부 PASS (`qa/qa_results_menu.json`).
- **2026-12-30 3단계 보정 2건 반영**(아래 §0) → 단독 `index.html` **9,912,533 B (9.45 MiB)** · QA 7개 묶음 PASS · errors 0.

---

## 0. 3단계 보정 2건 (2026-12-30)

### 보정 ① — 타이틀 시작 문구가 캐릭터 위를 가림 → 화면 하단 바닥 중앙으로 이동

| | 보정 전 | 보정 후 |
|---|---|---|
| 원인 | `.screen` 의 flex column 중앙 정렬(`justify-content:center`) 때문에 인플로우 자식인 `#title-start` 가 화면 중앙(마법사 모자·지팡이·힐러 위)에 표시. 로딩 바를 숨긴 뒤에도 시작 문구만 남아 중앙에 떠 있었음 | — |
| 위치 | `position:relative; margin-top:1.6%; margin-bottom:4.5%` (중앙) | `position:absolute; left:50%; bottom:1.6%; transform:translateX(-50%)` — 화면 하단 바닥 중앙 |
| 크기 | `font-size:26px`(stage) = 1280×720 표시 34.67px | `font-size:20px`(stage) = 1280×720 표시 **26.67px** · `line-height:1.1` · `white-space:nowrap` |
| 대비 | `text-shadow:0 2px 8px #000` | `text-shadow:0 2px 6px #000, 0 0 14px rgba(0,0,0,.95), 0 1px 0 #000` + `#screen-title::after` 하단 그라데이션 강화(transparent 60% → `rgba(5,3,15,.80)` 86% → `rgba(5,3,15,.93)`) |
| 푸터 | `bottom:3%; font-size:13px` | `bottom:.25%; font-size:10px; line-height:1.1; white-space:nowrap` — 시작 문구 아래로 |

- 실측(1280×720 표시 px, 스크린샷 픽셀 분석): 시작 문구 잉크 행 **y 681~703**(x 528~753), 푸터 잉크 **y ≈706~716**. 캐릭터 실루엣 최하단은 중앙 x 650~690의 마법사 부츠 끝 **≈ y 675~678**(`splash.webp` 원본 픽셀) → **문구와 실루엣 겹침 0 px**.
- 로딩 게이지 바 로직은 변경 없음(단독 실행본은 실제 대기 없음 → `barHidden=true, display:none`; 지연 로딩 시에만 표시 후 완료 즉시 숨김). QA `title_loading` PASS.
- DOM(`<div id="title-start" class="hidden">`·`<div id="title-loading" class="hidden">`)·`initTitleLoading()`·`G.titleReady` 가드는 그대로.

### 보정 ② — 던전 선택 `설원 요새` 카드 우측 `"얼음"` 글자 조각 제거

- **원인**: 월드 카드 썸네일은 `DUNGEON_THUMB.snow → thumb-snow.jpg`(200×127). 이 파일이 옛 UI 목업에서 잘라낸 크롭이라 **오른쪽 ~20px 에 이웃 패널의 `얼음` 라벨 버튼**이, 위쪽에는 다른 글자 윗부분이, 모서리에는 목업 카드 라운드 테두리가 베이크된 상태였음. 카드 썸네일 컨테이너(≈219×130 stage)는 `background-size:cover; background-position:center` 로 이미지 가로를 꽉 채워 **크롭·포지션 조정으로는 우측 조각을 숨길 수 없음** → 배경 교체.
- **수정**: 같은 월드의 클린 배경 원본 `src/assets/hq/bg-snow.webp`(1024×576, 텍스트 0건)에서 설원 성곽 중심 `(250,0)-(1024,470)` 크롭 → LANCZOS **560×340** → `src/assets/hq/thumb-snow.jpg` (**62,788 B**, JPEG q88). 해상도가 200×127 → 560×340 로 올라가 카드 표시도 선명해졌다.
- 카드 라벨·클릭 영역·그리드·CSS·`game.js` 변경 0 (파일 경로·키 `thumb-snow` 그대로 → `build_single_3.py` 가 `:root --imgN` data URL 자동 재임베드).
- **검증**: `downloads/db-3-fixed-dungeon-select.png` 카드 4 `설원 요새` 우측 `얼음` 0건 · 베이크 텍스트 0건. 다른 7개 월드 카드·라벨·정렬 변화 없음.
- 참고: 나머지 3개 썸네일(`thumb-forest.jpg`·`thumb-cave.jpg`·`thumb-volcano.jpg`)도 같은 목업 크롭 유래라 모서리 라운드 테두리·하단 별 조각·윗글자 잘림이 일부 베이크되어 있으나, **요청 범위(설원 요새) 밖이라 이번에는 손대지 않았다.**

### 보정 ③ — 나머지 3개 월드 썸네일(`어둠의 숲`·`수정 동굴`·`용암 화산`) 클린 크롭 교체 · v3.0.1 (versionCode 4)

사용자 요청 `"교체"`. 보정②와 같은 방식(클린 배경 원본 `bg-*.webp` → LANCZOS 560×340 → JPEG)으로 3종 교체.

| 월드 | 원본 | 크롭 좌표 (x0,y0)-(x1,y1) | 결과 파일 | 크기 |
|---|---|---|---|---|
| 어둠의 숲 | `bg-forest.webp` (1024×576) | (37,0)-(986,576) 949×576 (전체 높이, 가로 중앙) | `thumb-forest.jpg` 560×340 | 36,922 B (q76) |
| 수정 동굴 | `bg-cave.webp` (1024×576) | (37,0)-(986,576) 949×576 (전체 높이, 가로 중앙) | `thumb-cave.jpg` 560×340 | 31,237 B (q76) |
| 용암 화산 | `bg-volcano.webp` (1024×576) | (224,20)-(1024,506) 800×486 (분화구·용암 폭포·횃불 기둥·깃발) | `thumb-volcano.jpg` 560×340 | 27,758 B (q76) |

- 기존 200×121 / 200×100 / 200×127 목업 크롭(라운드 테두리·하단 별·윗글자 조각 베이크)을 제거. 베이크 텍스트 0건.
- 파일 경로·키(`DUNGEON_THUMB`)·CSS·클릭 영역·그리드·`thumb-snow.jpg` 변경 0.
- 용량: 썸네일 3종 합계 35,020 B → 95,917 B(+60,897 B, base64 +81,200 B) → 단독 `index.html` **9,993,733 B (9.53 MiB, ≤ 10,000,000 B)**. 상한(10,000,000 B)에 여유가 6,267 B 남아 JPEG 품질은 q88 대신 q76(optimize+progressive)으로 낮췄고, 카드 표시(≈290×170 stage)에서 q88과 육안 차이 없음.
- `package.json` `version` 3.0.0 → **3.0.1**, `androidVersionCode` 3 → **4**.
- **검증**: `qa_stage3_menu.py all` 7/7 PASS · 에러 0건 · 캡처 `downloads/db-3-fixed-dungeon-select-v301.png` — 상위 카드 4종(`어둠의 숲`·`수정 동굴`·`용암 화산`·`설원 요새`) 모두 베이크 텍스트·테두리·별 조각 0.

### 보정 ④ — 몬스터 좌우 방향(`face`) 전수 대조·수정 · v3.0.2 (versionCode 5)

`src/game.js` 의 `RIGS[...].face` 는 스프라이트 원본이 바라보는 방향(-1 왼쪽 / +1 오른쪽)이고, `drawRig3D` 는 `rig.face × (u-piv)` 로 부위 폴리곤을 접어 `yaw`(플레이어를 향한 쪽)로 뒤집는다. 이 값이 원본과 반대면 "플레이어를 향할 때" 원본이 좌우 반전돼 보인다.

`src/assets/hq/mob-*.webp` 15종을 한 장씩 직접 열어 원본이 바라보는 쪽을 확인한 결과:

| RIGS 키 | 원본에서 본 방향 | 수정 전 face | 수정 후 face | 비고 |
|---|---|---|---|---|
| `mob-goblin` | 왼쪽 (얼굴·무기 왼쪽) | -1 | -1 | 유지 |
| `mob-skeleton` | 왼쪽 (머리·검 왼쪽) | -1 | -1 | 유지 |
| `mob-brute` | 왼쪽 (머리·철퇴 왼쪽) | -1 | -1 | 유지 |
| `mob-cultist` / `mob-wraith` | 왼쪽 (후드·눈·지팡이 왼쪽) | **1** | **-1** | **수정** (망령은 같은 리그 공유 → 함께 고침) |
| `mob-wolf` | 왼쪽 (머리·송곳니 왼쪽) | -1 | -1 | 유지 |
| `mob-bat` | 왼쪽 3/4 (머리·송곳니 왼쪽 아래) | **1** | **-1** | **수정** — 수정 전 오른쪽에서 다가올 때 머리가 오른쪽(플레이어 반대)을 봄 |
| `mob-slime` | 정면 대칭 | -1 | -1 | 애매(정면형) — 좌우 반전해도 시각 차이 없음 |
| `mob-treant` | 왼쪽 (얼굴·팔 왼쪽) | -1 | -1 | 유지 |
| `mob-crystalgolem` | 왼쪽 (머리·팔 왼쪽) | -1 | -1 | 유지 |
| `mob-magmaimp` | 왼쪽 (머리 왼쪽·꼬리 오른쪽) | -1 | -1 | 유지 |
| `mob-yeti` | 왼쪽 (머리 왼쪽·등가시 오른쪽) | -1 | -1 | 유지 |
| `mob-mummy` | 왼쪽 (머리·팔 왼쪽) | -1 | -1 | 유지 |
| `mob-octopus` | 정면에 가까움 (머리 위 통, 촉수 좌우 대칭) | -1 | -1 | 애매(정면형) — 유지 |
| `mob-harpy` | 왼쪽 (머리 왼쪽·날개 오른쪽) | -1 | -1 | 유지 |
| `mob-demonimp` | 왼쪽 (머리 왼쪽·꼬리 오른쪽) | -1 | -1 | 유지 |

- `package.json` `version` 3.0.1 → **3.0.2**, `androidVersionCode` 4 → **5** · Android Gradle `versionName "3.0.2"` / `versionCode 5`.
- 단독 `index.html` 9,993,733 B → **9,993,735 B (9.53 MiB, ≤ 10,000,000 B)**.
- **검증**: `qa_stage3_menu.py all` 7/7 PASS · 에러 0건 · 전투 중 마력 망령이 왼쪽의 플레이어를 향해 서 있는 장면 `downloads/db-3-fixed-wraith-v302.png` (e.face=-1, e.yaw=π 확인 · 플레이어를 망령 오른쪽으로 옮기면 yaw=0으로 돌아 우측을 향함).

### 보정 ⑤ — 월드·스테이지 선택 UI/파티 로비 가독성 · v3.0.3 (versionCode 6)

사용자 피드백 3건: "던블 월드 선택하는 화면에서 로비 버튼 뭐야? 버튼 형태도 안잡혀있고" / "월드 선택하고 스테이지 선택화면 하단의 파티설정이랑 방설정하는 곳 텍스트가 다 안보임" / "그리고 방만들기 하면 undefined뜸".

1. **`#btn-back-hub` 스타일 누락** — 실측(수정 전): `rgb(239,239,239)` 배경 · `2px outset` · 57×27 · 13.33px Arial(회색 기본 버튼). `src/style.css` 에 `#lobby-nav #btn-back-hub{…}` 추가(2px solid #ffd76a · radius 10px · 15px/800 · padding 8px 16px · 82×38) → `#btn-lobby-back` 과 동일 계열. 전 버튼 전수 점검에서 `#btn-settings-lobby`(배경·테두리·글자색 없음)도 같은 현상 → 파랑 계열로 채움. `font:800 15px inherit` 형식의 무효 `font` 단축 6곳을 개별 속성으로 정정.
2. **하단 파티 로비 텍스트 잘림** — 실측(수정 전 960×540): `#party-panel` scrollHeight 147 vs clientHeight 128, `#stage-detail` 228 vs 128 → `overflow:hidden` 으로 `#room-info` 둘째 줄·`#member-list`(높이 0)·스테이지 정보가 잘렸고 `::placeholder` 는 지정 색 없음. 하단 바 150→184px, 패널 182→226px, 입력/버튼 28px 고정, `#party-panel input::placeholder{color:#b9aee6}`(대비 9.4:1), 입력 글자 #fff(대비 17:1), `#room-info` 11.5px/#e2d8ff. 난이도 버튼·카드를 압축해(카드 높이 194→168, 하단 바 위 6px 여유, 선택 깃발과 난이도 버튼 겹침 0). 수정 후: 파티 패널 166=166, 오프라인 안내 3줄(49px)까지 166=166, `#stage-detail` 은 `overflow-y:auto`.
3. **방 만들기 undefined** — `Net.available` 이 `location.protocol.startsWith('http')` 뿐이어서 Capacitor(`https://localhost`)에서 true → `POST /api/rooms` 가 HTML 200(`index.html`) → `res.json().catch(()=>({}))` → `r.roomId` undefined → `방 코드 undefined`. `Net.post` 가 Content-Type `application/json` 여부로 파티 서버 유무를 판단하고 실패 시 `PARTY_OFFLINE_MSG` 로 안내, `window.Capacitor.isNativePlatform()` 이면 요청 없이 오프라인 처리, `createRoom()`·`joinRoom()` 은 `roomId`(/^[A-Z0-9]{2,10}$/)·`playerId` 검증 실패 시 같은 안내만 표시. 실제 `server.js` 방 생성/2인 입장/없는 코드 오류(404 JSON)까지 통과.

| 검증 | 결과 |
|---|---|
| `qa_stage3_menu.py all` | `static`·`title_loading`·`hub`·`combat`·`bgm`·`portrait`·`readability` **7/7 PASS** · 오류 0 |
| `qa_v303_ui_party.py` (신규) | `static`·`main`·`viewports`·`native_sim`·`buttons`·`real_server` **6/6 PASS** |
| 전 메뉴 버튼 점검 | UA 기본 회색 버튼 **0건** (타이틀·직업·허브·로비 월드/스테이지·스킬·가방·상점·특수던전·대장간·출석·미션·우편함·설정·스태미나) |
| 단독 `index.html` | **9,998,340 B (9.54 MiB)** ≤ 10,000,000 B |
| 캡처 | `downloads/db-3-fixed-world-v303.png` · `db-3-fixed-stage-v303.png` · `db-3-fixed-room-v303.png` |

### 보정 후 검증 요지

| 항목 | 값 |
|---|---|
| 단독 `index.html` | 보정② 후 **9,912,533 B** → 보정③ 후 **9,993,733 B (9.53 MiB)** ≤ 10,000,000 B (원본 9,847,558 B 대비 보정② +64,975 B · 보정③ +81,200 B) |
| QA (`qa_stage3_menu.py all`) | `static`·`title_loading`·`hub`·`combat`·`bgm`·`portrait`·`readability` **7/7 PASS** · 콘솔/페이지 에러 **0건** |
| 대표 캡처 | `downloads/db-3-fixed-title.png` · `db-3-fixed-lobby.png` · `db-3-fixed-dungeon-select.png` · `db-3-fixed-combat.png` (1280×720) · `db-3-fixed-portrait.png` (412×915 강제 가로) |

---

## 1. 이번 단계에서 반영한 것 (요약)

| # | 필수 항목 | 결과 |
|---|---|---|
| 1 | 타이틀 로딩 게이지 바 정리 | 가짜 1.6초 CSS 애니메이션 제거. `#title-loading`·`#title-start` 모두 기본 숨김 → **실제로 기다리는 이미지가 있을 때만** 게이지 바를 보여주고(진행률 = 로드된 이미지 수), 완료 **즉시**(50ms) 바를 숨기고 `▶ 화면을 눌러 시작` 표시. 안전장치 2.5초. |
| 2 | 던파 모바일 레퍼런스 메뉴 구조 | `타이틀 → 직업/캐릭터 선택 → 메인 로비 허브(#screen-hub) → 던전 출격(월드 선택 → 스테이지)` / 허브에서 장비·가방 · 스킬 · 상점·보상 연결 / 상단 퀵메뉴 출석·미션·우편함·설정 + 골드/보석/스태미나. 기존 전투 엔진·몬스터 15종·6직업 18스킬 VFX·금빛 주먹 버튼·세이브 키/구조 그대로(필드만 추가). |
| 3 | 던파 모바일 기준 가독성 비교·측정 | 아래 §4 전→후 px/비율 비교표 (Playwright 실측 + 타일 베이크 실측). |
| 4 | 공통 음악 규칙 | 합성(오실레이터) BGM **기본 무음**(`AudioSys.useSynthBgm=false`). `src/assets/audio/` 에 실제 악기 MP3 슬롯 로더(`tracks.json`·`tracks.js`·`README.md`) 준비 — MP3 를 넣고 빌드하면 매니페스트에 자동 등재되어 재생. BGM 즉시 정지 훅(웹 5종 + Capacitor 2종) 유지 + `<audio>` 트랙도 함께 pause. |
| 5 | 회귀 기준 | `depthAt = y => 1` (0.00%) · 영문 전용 `DUNGEON BLAZE` 워드마크 + `mix-blend-mode: screen` 유지 · 구 이름 UI 노출 0건 · 금지어 0건 · `412×915` 강제 가로(회전 안내 오버레이 없음) · 화면 이동/확대 차단 유지 · 콘솔/페이지 에러 0 · `index.html` 9,847,558 B · `dungeon-blaze-3-menu-core.zip` ≤ 10 MB. |

---

## 2. 타이틀 로딩 게이지 바 정리

| | 개선 전 (2F) | 개선 후 (3단계) |
|---|---|---|
| DOM | `<div id="title-loading">`(항상 표시) + `<div id="title-start">`(항상 표시) | 둘 다 `class="hidden"` 로 시작, `initTitleLoading()` 이 결정 |
| CSS | `#title-loading-fill{animation:title-load 1.6s ease-out forwards}` — 화면과 무관하게 1.6초 재생 후 **영원히 남음** | `animation` 제거, `width` 는 실제 진행률(`transition .1s linear`) |
| 동작 | 실제 로딩이 필요 없어도 노란 바가 1.6초 차오른 뒤 `▶ 화면을 눌러 시작` 위에 그대로 남음 | 대기 중인 `<img>` 가 없으면 **바를 아예 표시하지 않음**. 미완료 이미지가 있을 때만 표시 → `load` 가 모두 끝나면 `width:100%` 후 **50ms 뒤 숨김** + 시작 안내 표시 + `G.titleReady=true` |
| 시작 가드 | — | `G.titleReady === false` 동안 타이틀 클릭/Enter/Space 무시 |
| 안전장치 | — | 이미지가 2.5초 넘게 지연돼도 시작 허용(로딩 바 숨김) |

실측(Playwright, `qa_results_menu.json → checks.title_loading`):

- 단독 실행본 1280×720: `barHidden=true, barDisplay=none, fill animationName='none', startDisplay≠none, titleReady=true` → **노란 바 없음** (`qa/screenshots/title_menu_1280x720.png`).
- `src`(HTTP) 빌드에서 `splash.webp` 응답을 1.2초 지연: 300ms 시점 `barVisible=true, startHidden=true, fill=0%` → 완료 후 `barHidden=true, startVisible=true, fill=100%, titleReady=true`. **필요할 때만 보이고 완료 즉시 사라짐**.

---

## 3. 던파 모바일 레퍼런스 메뉴 구조 개편

### 3-1. 화면 흐름

```
[타이틀 #screen-title]  ▶ 화면을 눌러 시작
        │  (로딩 게이트 통과 후에만)
        ▼
[직업/캐릭터 선택 #screen-job]  6직업 카드 · 상세(스탯·대표 스킬 3종·컬러) · "⚔ 이 클래스로 시작 ▶"
        │  카드 두 번 누르기 또는 시작 버튼 → gotoHub()
        ▼
[메인 로비 허브 #screen-hub]  ◀── 결과/사망/나가기·던전 선택의 「← 로비」 로 항상 복귀
   ├─ 좌/중앙 : 선택한 영웅 전신 프리뷰(canvas 440×380, 13f 시트 idle 2프레임 호흡 + 회전 마법진)
   │            + 이름표(닉네임·직업·Lv·전투력·EXP 바·진행 ⭐/40·🏆/120) + [직업 변경]
   ├─ 우측 2×2 대형 타일(풀블리드 이미지 + 베이크 한글, aria-label):
   │      [던전 출격]   → gotoLobby('world') : 기존 8던전 × 5스테이지 = 40스테이지 월드/스테이지 선택
   │      [장비 · 가방] → openInventory('hub') : 기존 인벤토리/장착/가방 모달 (닫으면 허브 복귀)
   │      [스킬]        → openSkill() : 6직업 18스킬 정보 · 강화 · 슬롯 장착 (신규, 기존 스킬 데이터 사용)
   │      [상점 · 보상] → openShop('hub') : 기존 상점/뽑기/보석/패키지 모달 (닫으면 허브 복귀)
   └─ 상단 퀵메뉴(소형 아이콘 예외 — CSS 라벨 허용): [출석] [미션] [우편함] [설정 ⚙️] + ⚡스태미나 · 🪙골드 · 💎보석
```

- 던전 선택 화면(`#screen-lobby`, 기존 월드/스테이지 뷰)은 그대로 두고, 우측 상단 「← 직업 변경」 버튼을 **「← 로비」(`#btn-back-hub`)** 로 바꿔 허브로 돌아오게 했다. 특수 던전·대장간·파티 로비·스테이지 카드·난이도 등 기존 동작 변화 없음.
- 직업 선택 화면은 허브에서 「직업 변경」으로 들어왔을 때만 「← 로비로」(`#btn-job-tohub`)가 보인다(타이틀 최초 진입 때는 숨김).

### 3-2. 메인 로비 허브 (`#screen-hub`, 무대 960×540 · 16:9)

| 영역 | 위치(스테이지 px) | 내용 |
|---|---|---|
| 상단바 `#hub-topbar` | 0,0 · 960×46 | 좌: `DUNGEON BLAZE` + `메인 로비` / 우: 퀵메뉴 4개(58×40) → ⚡스태미나(⇢스태미나 팝업) · 🪙골드 · 💎보석 (높이 30 pill) |
| 이름표 `#hub-nameplate` | 14,58 · 252×135 | 닉네임(24px) · 직업(15px)+Lv(14px) · `전투력` 라벨(13.5px)+숫자(28px, 골드) · EXP 바(8px) · `⭐ n/40 · 🏆 m/120` |
| 영웅 프리뷰 `#hub-hero-canvas` | 좌/중앙, CSS 440×380(백킹 880×760) | `drawHubHero()` — 하단 마법진 글로우 + 회전 링 2겹 + `drawSheetFrameMF()` idle 2프레임 호흡(높이 300). 시트 로드 전엔 10×6 폴백. 2F 유산으로 거너 대기 프레임 0·1 원본이 저해상도여서 거너만 고해상도 정지 조준 프레임(8) 사용 |
| `직업 변경` | 14, 하단 | `#screen-job` 으로 (돌아올 때 `← 로비로` 표시) |
| 메뉴 그리드 `#hub-menu` | 494,58 → 948,526 · 454×468, gap 10 | 2×2, 타일 222×229 (1280×720 표시 296×305) |

**대형 타일 4종 — 풀블리드 아트워크 + 4× 슈퍼샘플링 한글 직접 베이크**

| 타일 | 파일 | 제목(베이크) | 부제(베이크) | 자산 |
|---|---|---|---|---|
| 던전 출격 | `src/assets/hub/tile-dungeon.webp` | 던전 출격 | 8던전 · 40스테이지 | 444×456 · 30,392 B |
| 장비 · 가방 | `src/assets/hub/tile-gear.webp` | 장비 · 가방 | 장착 · 강화 · 제작 | 444×456 · 32,376 B |
| 스킬 | `src/assets/hub/tile-skill.webp` | 스킬 | 6직업 18스킬 | 444×456 · 33,796 B |
| 상점 · 보상 | `src/assets/hub/tile-shop.webp` | 상점 · 보상 | 뽑기 · 보석 · 패키지 | 444×456 · 37,042 B |

- 일러스트는 `images` 도구로 새로 생성(다크 판타지 · 남보라/금빛 팔레트, 텍스트 없음) → `tools/art3_menu/build_tiles.py` 가 **1776×1824(4×)** 캔버스에 배경 크롭·하단 어둠 그라데이션·제목(Noto Serif CJK KR 214px + 13px 외곽선 + 4px faux-bold + 상단 하이라이트)·부제(Noto Sans CJK KR 88px + 장식 바)·금빛 내부 프레임을 렌더한 뒤 **LANCZOS 로 4×→1× 다운샘플**해 444×456 WebP(q84)로 저장.
- **HTML/CSS 텍스트 오버레이 0 · `-webkit-text-stroke` 0** (정적 검사 `no_text_stroke`, `tile_no_inner_text`). 버튼은 빈 `<button aria-label="…">` 이며 `innerText === ''`, `::before/::after content = none`, 배경은 `url("data:image/webp;…")`. 접근성 이름은 `aria-label` + `title`, i18n 사전에도 번역 등록.

### 3-3. 스킬 화면 `#screen-skill` (정보 · 강화 · 장착)

- 좌측: 현재 직업의 3스킬 카드(아이콘·이름·MP/쿨·`Lv.N`) — 기존 `JOBS[].skills` 와 96×96 스킬 아이콘 사용.
- 우측: 선택 스킬 상세(설명·현재 위력 ×·기본 대비 강화 %·다음 레벨 위력·MP·쿨·타격 수·현재 장착 슬롯) + **「⚡ 스킬 강화 (Lv.N → N+1) · 🪙 비용」** — `400 + Lv×350` 골드, 최대 Lv.10, **레벨당 위력 +8%**.
- 하단: **스킬 슬롯 3개(`K` / `L` / `;`)** — 선택한 스킬을 슬롯에 누르면 장착(서로 자리 교체). 슬롯 순서는 `save.skillSlots[jobId]`, 강화 레벨은 `save.skillLv[jobId]` 로 저장(기존 세이브에 키만 추가 — 기존 데이터 보존).
- 전투 반영: `useSkill(slot)` 이 슬롯→스킬 인덱스로 변환해 `mult × (1 + lv×0.08)` 클론을 사용, `p.anim.skillIdx` 도 실제 스킬 인덱스(전용 포즈 시트가 맞는 스킬을 그림). HUD 스킬 버튼 이름·쿨다운도 슬롯 매핑을 따름. QA: 슬롯 `[2,1,0]` + Lv2 로 바꾼 뒤 전투 HUD 가 `천검폭풍 / 검파진 / 월광참` 로 표시되고 1번 슬롯 발동 시 `anim.skillIdx === 2`, `fx === swordStorm` 확인.

### 3-4. 출석 · 미션 · 우편함 (허브 퀵메뉴)

- **출석 `#screen-attend`** — 7일 주기 보상(🪙500 → 💎10 → 🧪포션×3 → 🪙1,500 → 🪨5 → 🔮3 → 💎50). 하루 1회 「오늘 출석 체크」, 연속 출석(`save.attend.lastDate/streak`) 계산, 오늘 받은/지난 날 표시. 받은 뒤 버튼 비활성.
- **미션 `#screen-mission`** — 일일 4종(던전 입장 1회 🪙500 · 스테이지 클리어 1회 💎10 · 장비·스킬 강화 1회 🪨3 · 장비 뽑기 1회 🔮2). 진행도는 `save.daily`(날짜 바뀌면 자정 초기화)에 `spendStamina→run`, 스테이지 클리어→`clear`, 강화(대장간 성공·스킬 강화)→`enh`, 뽑기→`gacha` 훅으로 누적. 달성 시 「받기」 → 보상 지급.
- **우편함 `#screen-mail`** — 2통(신규 모험가 환영 보상 🪙1,000·💎50·🧪5 / 3단계 메뉴 개편 기념 💎100·🪨5·🔮3). 「받기」 → 보상 지급 + `받음`(`save.mailClaimed`).
- 허브 퀵메뉴에 받을 것이 있으면 빨간 점(`.hq-dot`) 표시: 출석 오늘 미체크 / 미션 수령 가능 / 우편 미수령.

### 3-5. 세이브 데이터 보존

- `SAVE_KEY = 'dungeon-action-save-v1'` 그대로. 기존 필드(`chars`, `unlocked`, `cleared`, `gems`, `materials`, `stamina`, `special`…) 변경 없음.
- 새로 추가한 필드는 `skillLv`, `skillSlots`, `attend`, `daily`, `mailClaimed` 5개뿐이며, 모두 없으면 기본값으로 자동 초기화한다. 기존 세이브를 불러왔을 때 2F 시점 진행도·레벨·장비·인벤토리가 그대로 동작한다(QA 는 새 컨텍스트에서 각 항목을 초기화 후 검증).

---

## 4. 던파 모바일 레퍼런스 가독성 — 전→후 px / 비율 비교표

**기준 정리**: 던전앤파이터 모바일은 타이틀 → 캐릭터/직업 선택 → 마을(로비) 허브 구조이며, 마을 HUD 는 아이콘 중심의 소형 메뉴(출처: `gamedesignernawe.tistory.com/215` UI/UX 참고 글, `mobiinside.co.kr/2022/05/27/df-mobile-interview/` — "마을 HUD 를 햄버거 메뉴 형태로 최적화, 좌우 엄지 조작 최적화"). 픽셀 값은 공개 자료에 수치가 없어 **플랫폼·접근성 기준**을 레퍼런스 수치로 사용했다: 터치 타겟 ≥ 48dp/48px(Android Material·NULI, iOS 44pt), WCAG 본문 대비 ≥ 4.5:1, 모바일 게임 버튼 라벨 ≥ 16pt(≈42px @1080p) · 본문 ≥ 14pt(`idaddy.kr` 게임 UI 가이드). 아래 '개선 전/후' 는 모두 **1280×720 화면에 실제 표시되는 px**(스테이지 px × 1.333)로 Playwright `getComputedStyle`/`getBoundingClientRect` 실측값이다 (`qa_results_menu.json → checks.readability`).

| 항목 | 던파 모바일 레퍼런스 기준 | 개선 전 (2F 로비) | 개선 후 (3단계 허브) | 판정 |
|---|---|---|---|---|
| 메뉴 흐름 | 타이틀 → 캐릭터/직업 선택 → 마을 허브 | 타이틀 → 직업 선택 → 월드 선택 | 타이틀 → 직업/캐릭터 선택 → **메인 로비 허브** → 던전 출격 | PASS |
| 메인 콘텐츠 버튼 제목 | 30~40px (큰 일러스트 버튼) | 월드 카드 제목 21px → **표시 28.0px**, weight 700 | 타일 베이크 제목 53.5px(444 자산) → **표시 35.67px**, Serif + 13/4px 이중 외곽선(4×) | PASS |
| 버튼 부제 | 14~18px | 카드 메타 12.5px → **16.7px** | 타일 베이크 부제 22px → **표시 14.67px** | PASS |
| 프로필 닉네임 | 22~26px | `#lobby-myname` 14px → **18.67px**, w700 | `#hub-nick` 24px → **32.0px**, w900 | PASS |
| 직업 · 레벨 | 13~15px | `#lobby-mylv` 10.5px → **14.0px**, w700 | 직업 15px → **20.0px** w800 / Lv 14px → **18.67px** w900 | PASS |
| 전투력 | 24~30px 요약 숫자 | 없음 | 숫자 28px → **37.33px** w900 · 라벨 13.5px → 18.0px w800 | PASS(신규) |
| 재화 표시 | 14~16px · 높이 36~40px | 13.5px → 18.0px w900 · 높이 **33px** | 14px → **18.67px** w900 · 높이 **40px** (+21%) | PASS |
| 퀵메뉴(소형 아이콘) | 아이콘+라벨 12~14px | 없음(텍스트 버튼 15px→20px) | 라벨 11px → **14.67px** w800 · 아이콘 17px → 22.7px · 버튼 77×53px | PASS |
| 화면 최상위 라벨 | 18~22px | `#lobby-world` 19px → **25.33px** | `#hub-brand` 16px → **21.33px** w900 (+`메인 로비` 12px → 16px) | PASS |
| 부가 진행 정보 | 12~14px | `#lobby-mylv`/topbar 10.5~14px → 14~18.7px | `#hub-progress` 12.5px → **16.67px** w800 | PASS |
| 글씨 굵기 | 700~900 | 700~900 | **800~900** + 타일 제목 Serif faux-bold(4× 스트로크 13px 외곽선 + 4px 본문 보강) | PASS |
| 명도 대비 | WCAG ≥ 4.5:1 | #fff/#101c3c **16.75:1** · #9ae6ff **12.08:1** | 닉 #fff/#0c122e **16.75:1** · 전투력 #ffd76a **12.11:1** · 직업 #ffe9b0 **13.99:1** · Lv #8fe38f **10.81:1** · 퀵 라벨 #ffeec2 **14.57:1** · 타일 베이크 제목 #ffe9a8 vs 실측 배경 **9.45~12.20:1**(4종) | PASS |
| 게이지 두께 | 얇고 또렷한 8~14px | 타이틀 로딩 바 **14px(가짜 1.6s, 항상 표시)** · EXP 6px · 스태미나 미니 7px | 타이틀 로딩 바 14px — **필요할 때만 표시·완료 즉시 숨김** · 허브 EXP 8px → **10.67px**(+33%) · 스태미나 미니 7px 유지 | PASS |
| 여백 비율 | 화면 가장자리 ~1~2% · 요소 간 8~16px | 월드 그리드 좌우 14px(1.46%) · 상단 104px(19.3%) · gap 12px(2.2%) | 타일 그리드 우측 12px(**1.25%**) · 상단 58px(**10.7%**) · gap 10px(1.85%) · 타일 내부 텍스트 좌측 여백 84/1776 = **4.7%** · 하단 70/1824 = **3.8%** | PASS |
| 터치 타겟 | ≥ 48dp(≈48px) / 44pt | 월드 카드 299×273 · 하단 텍스트 버튼 높이 ~33px | 타일 **296×305** · 퀵 버튼 **77×53** · `직업 변경` **116×48** · 골드 pill 88×40 | PASS |
| 캐릭터 프리뷰 | 좌/중앙 전신 | 상단 36px 아바타뿐 | 좌/중앙 **440×380 CSS(표시 587×507)** canvas 전신 + 마법진, 이름표 336×179 | PASS |

- 허브 폰트 실측(`checks.hub.hub_fonts`): 닉 24px/900, 직업 15px/800, Lv 14px/900, 전투력 28px/900, 브랜드 16px/900, 진행 12.5px/800, 골드 14px/900, 퀵 라벨 11px/800 — 1280×720 표시 px 는 각 ×1.333.
- 타일 베이크 실측(`checks.readability.tile_bake`): 4종 모두 자산 444×456, 제목 53.5px·부제 22px(4× 렌더 214px·88px), 제목색 (255,233,168) vs 배경 중앙값 대비 9.45 / 11.17 / 11.36 / 12.20 : 1.
- 보정 메모: 거너 대기 프레임(0·1)은 2F 유산 자산 자체가 저해상도여서, 허브 프리뷰에서만 고해상도 정지 조준 프레임(8)을 사용(전투 애니메이션은 기존 그대로). 영웅 높이는 300px 로 조정해 이름표(하단 y≈192)와 겹치지 않게 했다.

---

## 5. BGM 슬롯 안내 (전 게임 공통 음악 규칙)

- **기본 무음**: `AudioSys.useSynthBgm = false`. `AudioSys.startBgm()` 은 (1) `window.__EW_BGM_MANIFEST` 에 실제 음원 슬롯이 있으면 그 트랙을 `<audio>` 로 재생하고, (2) 없으면 **아무것도 재생하지 않는다**. 기존 합성 BGM 코드는 `_startSynthBgm()` 으로 분리해 디버그 스위치를 켰을 때만 돈다.
- **슬롯 폴더**: `src/assets/audio/`
  - `tracks.json` — 슬롯 정의(키: `hub`(메인 로비·던전 선택), `forest` `cave` `volcano` `snow` `desert` `deepsea` `sky` `demon`(던전별)): `file` / `volume` / `loop`.
  - `tracks.js` — `window.__EW_BGM_MANIFEST` 초기값(현재 빈 객체).
  - `README.md` — MP3 넣는 법(파일명 `<key>.mp3` → `python3 tools/build_single_3.py` → 단독 실행본에 매니페스트·base64 자동 임베드).
- **빌드 연동**: `tools/build_single_3.py` 가 `src/assets/audio/*.mp3` 존재 시 `window.__EW_BGM_MANIFEST` 와 `window.__EW_AUDIO_EMBED`(data:audio/mpeg;base64)를 `index.html` 에 넣는다. 현재는 MP3 가 없어 매니페스트가 비어 있고 **무음**(오류·콘솔 경고 없음).
- **즉시 정지 훅 유지(웹 5종 + Capacitor 2종)**: `visibilitychange(hidden)` · `pagehide` · `blur` · `beforeunload` · `freeze` → `AudioSys.suspendForBackground()`, `App.appStateChange(isActive=false)` · `backButton` → 같은 함수. `suspendForBackground()` 는 WebAudio `suspend()` 와 함께 **`<audio>` 트랙을 즉시 pause**(`_bgTrackWasPlaying`) 하고 `resumeFromBackground()`/`focus` 에서 이어서 재생한다. `stopBgm()` 도 트랙 정지 포함.
- QA(`checks.bgm`): 합성 BGM 시작 요청 후에도 `musicTimer=false`, 매니페스트 빈 배열. 테스트용 무음 WAV 를 `hub` 슬롯에 주입했을 때 `trackKey='hub'`, 백그라운드에서 `paused=true` → 복귀 `resumed=true` → `stopBgm()` 후 `paused && trackKey=null` 확인.

---

## 6. QA 상세 (`qa/qa_results_menu.json`, 스크립트 `qa/_scripts/qa_stage3_menu.py`)

| 묶음 | 주요 검사 | 결과 |
|---|---|---|
| `static` | 크기 9,847,558 B ≤ 10,000,000 · 타이틀 로딩 기본 숨김/가짜 애니메이션 제거/`initTitleLoading` 호출 · 허브·타일 4종·aria-label·타일 내부 텍스트 0 · CSS 텍스트 스트로크 0 · 스킬/보상 패널·훅 · BGM 기본 무음·훅 7종 · `depthAt=y=>1`(src·단독) · 구 이름 0 · 금지어 0 | **PASS** |
| `title_loading` | 단독: 바 숨김·`animationName=none`·워드마크 `mix-blend-mode: screen`·시작 문구 표시 / 지연 로딩: 대기 중 표시 → 완료 후 즉시 숨김 | **PASS** |
| `hub` | 타이틀→직업→허브 진입, 이름표 값(닉·직업·Lv·전투력 720·골드·보석·진행), 영웅 캔버스 픽셀 5,630/18,076 샘플, 타일 4종 `innerText=''`+aria+webp 배경+296×305, 퀵 4종 77×53, 타일 4개 동작(던전 8월드→5스테이지→`← 로비`, 가방→복귀, 스킬→강화(−400골드·Lv1·메시지)·슬롯 장착 `[0,1,2]→[2,1,0]`, 상점→복귀), 출석(+500·연속1·버튼 비활성), 미션(4행·클리어 받기 +10보석), 우편(+1,000골드·+50보석), 설정, 직업 변경(격투가로 복귀) | **PASS** |
| `combat` | 허브→던전 출격→어둠의 숲 1 입구 시작, `depthAt=[1,1,1]`, 슬롯 `[2,1,0]`+Lv2 반영 HUD 이름 `천검폭풍/검파진/월광참`, 1번 슬롯 발동 `skillIdx=2, fx=swordStorm`, 기본 공격·이동 정상, ✕ → 허브 복귀 | **PASS** |
| `bgm` | 위 §5 | **PASS** |
| `portrait` | 412×915 모바일(DPR2): `STAGE_ROT=90`, 회전 안내 오버레이 없음, 허브 표시(거너), 타일 탭 → 던전 선택 | **PASS** |
| `readability` | §4 실측값 수집 (2F 백업 vs 3단계) · 타일 베이크 대비 | **PASS** |

- 콘솔/페이지 에러(단독·src·모바일·BGM·전투 전체): **0건**.
- 대표 스크린샷(`qa/screenshots/`): `title_menu_1280x720.png`, `lobby_hub_1280x720.png`, `dungeon_select_1280x720.png`, `combat_check_1280x720.png`, `portrait_412x915_lobby.png` + 추가 `skill_panel_1280x720.png`, `quick_attend_1280x720.png`, `quick_mission_1280x720.png`, `quick_mail_1280x720.png`, `shop_from_hub_1280x720.png`, `inv_from_hub_1280x720.png`, `dungeon_select_stage_1280x720.png`, `lobby_hub_fighter_1280x720.png`.

### 용량

| 파일 | 크기 | 비고 |
|---|---|---|
| `index.html` (단독) | **9,847,558 B (9.39 MiB)** | 2F 9,848,388 B 대비 −830 B. 타일 4종(132 KB→base64 176 KB)을 넣고도 96×96 스킬 아이콘 18종을 PNG→WebP(q92, 375,882 B→96,000 B)로 재포장해 상쇄 |
| `dungeon-blaze-3-menu-core.zip` | 아래 SHA 파일 참조 | 이전 단계 core zip 구성(README·src·tools·qa 문서/스크립트) 그대로, ≤ 10 MB |
| `:root` 임베드 | 104종 · 3,152,960 B | 기존 81종 + 허브 타일 4·bg-demon(CSS) + 스킬아이콘 18(webp) |
| 임베드 시트 | MF 13f 2,766,002 · 스킬시트 1,597,562 · HQ_EXTRA 128,442 · VFX 1,292,346 B | 2F 와 동일 자산(MF/스킬/VFX) |

### 빌드

```
cd downloads/dungeon-blaze-3-menu
python3 tools/art3_menu/build_tiles.py    # (선택) 허브 타일 4종 재베이크 — tools/art3_menu/raw/*.png 사용
python3 tools/build_single_3.py           # src/ → 단독 index.html (backup/index_2f.html 1회 보존)
python3 qa/_scripts/qa_stage3_menu.py all # Playwright QA + 스크린샷
```

### 한계 · 미검증

- 실제 악기 MP3 는 아직 제공되지 않아 **실음원 재생은 무음 WAV 슬롯 테스트로만 검증**했다(실제 MP3 파일 재생은 파일 투입 후 확인 필요).
- 2인 파티 서버 실접속 QA 는 이번에도 미수행(기존과 동일한 범위).
- `tools/android/MainActivity.java` 템플릿은 저장소에 포함돼 있지 않아(`android/` gitignore) 이번 단계에서 수정하지 않았다. Java 훅은 그대로 `AudioSys.suspendForBackground()` 를 호출하며, 그 함수가 이제 `<audio>` 트랙까지 함께 정지시킨다.

---

## 7. v3.0.4 — 실악기 BGM 9종 외부 파일 연결 · 이전 세이브 호환 QA (2026-12-30)

- **음원**: `src/assets/audio/{hub,forest,cave,volcano,snow,desert,deepsea,sky,demon}.mp3` 9종 · 합계 11,626,485 B (11.09 MiB) · `5-SHA256SUMS.txt` 9/9 일치.
- **외부 참조(10MB 제한 보호)**: `tools/build_single_3.py` 가 `__EW_BGM_MANIFEST` 9키(`file`·`volume`·`loop`)만 기록하고 MP3 는 base64 인라인 0 B(`data:audio/` assert). 단독 `index.html` **9,999,069 B (9.54 MiB, ≤ 10,000,000 B)**.
- **배포**: `src/assets/audio/*.mp3` → `tools/prepare_www.py` 로 `www/assets/audio/*.mp3` → `npx cap sync android` 로 `android/app/src/main/assets/public/assets/audio/*.mp3` → APK 내부.
- **QA `checks.bgm`** (`www/` HTTP 서빙):
  - `initial`: `useSynthBgm=false`, `musicTimer=false`, 매니페스트 9키, `__EW_AUDIO_EMBED` 빈 객체.
  - `files`: 9종 모두 `fetch` 200 · `audio/mpeg` · 바이트 수 일치(허브 1,297,130 … 데몬 1,305,071).
  - `lobby`: 허브 진입 → `trackKey='hub'` · `src='assets/audio/hub.mp3'` · `paused=false` · `readyState=4` · `duration=81.0` · `loop=true` · `volume=0.4` (0.5×0.8) · `musicTimer=false`.
  - `hooks`: `playing_before=true` → `pagehide` pause(wasPlaying) → `pageshow` 재생 · `blur` pause → `focus` 재생 · `visibilitychange(hidden)` pause → 복귀 재생 · `beforeunload` pause → `focus` 재생 · `freeze` pause → `focus` 재생 (모두 즉시 pause·복귀 성공).
  - `world_select`/`forest`: 어둠의 숲 선택·전투 진입 → `trackKey='forest'` · `src='assets/audio/forest.mp3'` · `paused=false` · `duration=77.5` · `loop=true` · `musicTimer=false`; 미디어 Range 응답 `hub.mp3`/`forest.mp3` 206(정상).
  - `back_hub`: ✕ 종료 → 허브 복귀 시 `hub` 로 전환·재생.
- **QA `checks.save_compat`** (v3.0.3 `ec62aec:index.html` → v3.0.4):
  - v3.0.3 에서 만든 세이브: `cleared {0:2,1:1,2:0,3:2,4:1,5:0,6:0}`, `unlocked 7`, `diff 1`, `chars.swordsman {level:17, exp:340, gold:24680, equip: 무기(r2,tier6,+2)·방어구(r2,tier6), inventory 9칸}`, `gems 1234`, `gachaPity 2`, `name '테스터'`, `materials {12,5,1}`, `skillLv [3,1,0]`, `skillSlots [2,0,1]`, `attend {lastDate:'2026-12-29', streak:3}`, `daily`, `mailClaimed {welcome:true}`, `stamina.cur 17`, `invCap 50`, `lang 'ko'`.
  - v3.0.4 로드 직후 in-memory·localStorage 저장본: 위 16개 항목 **전부 동일**(`load_vs_v303` all true · `missing_keys []` · `added_keys []`) · 스태미나 비감소.
  - 허브 UI: `hub-nick '테스터'` · `hub-lv 'Lv.17'` · `hub-gold 24,680` · `hub-gems 1,234` · `hub-progress '⭐ 8/40 · 🏆 13/120'`(= save.cleared/unlocked 로 계산한 기대값) · 장착 무기(+2, r2) · 방어구(r2) · 인벤 9칸 유지.
  - `persist()` 후 새로고침(세이브 재주입 없음): v3.0.3 세이브와 다시 비교해 전 항목 동일(`reload_vs_v303` all true).
  - `SAVE_KEY='dungeon-action-save-v1'` 동일 · 콘솔/페이지 에러 0.
- **회귀**: `qa_stage3_menu.py all` → `static` · `title_loading` · `hub` · `combat` · `bgm` · `save_compat` · `portrait` · `readability` **8/8 PASS**, errors 0. `qa_v303_ui_party.py` → `static` · `main` · `viewports` · `native_sim` · `buttons` · `real_server` **6/6 PASS**.
- **스크린샷**: `qa/screenshots/bgm_forest_1280x720.png` (어둠의 숲 전투 + forest.mp3 재생 상태).
