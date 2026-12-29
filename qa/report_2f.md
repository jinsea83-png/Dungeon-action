# 던전 블레이즈 (DUNGEON BLAZE) 2F단계 QA 리포트 — 격투가(BRAWLER) 여성 캐릭터 전면 교체

- 검증일: 2026-12-29
- 대상: `downloads/dungeon-blaze-2f/index.html` (단독 실행본, 9,848,388 B = 9.39 MiB) 및 `downloads/dungeon-blaze-2f/src/` (소스 빌드)
- 기준본: `downloads/dungeon-blaze-2/` (2단계 완료본, 무변경 보존)
- QA 스크립트: `qa/_scripts/qa_stage2f.py` (Playwright/Chromium 1280×720 · 412×915 모바일 강제 가로)
- 대표 이미지/GIF 스크립트: `qa/_scripts/make_media_2f.py`
- 결과 데이터: `qa/qa_results_2f.json`

## 1. 산출물 체크리스트

| 산출물 | 경로 | 크기 |
|---|---|---|
| 단독 실행본 | `index.html` | 9,848,388 B (9.39 MiB, ≤10,000,000 B) |
| 코어 ZIP | `dungeon-blaze-2f-core.zip` | ≤10 MB (용량·해시는 §6) |
| 여성 격투가 13f 시트 | `src/assets/sprites/fighter_sheet.webp` + `.json` | 1846×733 · 299,992 B |
| 여성 격투가 스킬 5f 시트 | `src/assets/sprites/fighter_skills_sheet.webp` + `.json` | 1583×447 · 183,978 B |
| 10×6 폴백 시트 | `src/assets/hq/sheet-fighter.webp` | 900×648 · 131,788 B |
| 6인 스플래시 | `src/assets/splash.webp` (원본 PNG `art/splash_src_2f.png`) | 1280×720 · 153,632 B |
| 시트 미리보기 | `qa/preview_female_fighter_sheet.png` | 1980×680 · 714,758 B |
| 여성 격투가 시연 GIF | `qa/female_fighter_demo.gif` | 52f · 640×360 · 7,381,826 B |
| 타이틀 스크린샷 | `qa/screenshots/title_2f_1280x720.png` | 1280×720 |
| 6직업 선택 스크린샷 | `qa/screenshots/job_select_6classes_2f.png` | 1280×720 (격투가 선택·상세 표시) |
| 격투가 카드 단독 컷 | `qa/screenshots/fighter_card_2f.png` | 카드 요소 캡처 |
| 격투가 전투 대표컷 | `qa/screenshots/fighter_female_combat_2f.png` | 1280×720 (궁극기 홍련폭쇄권 발동) |
| 좌우 반전·발 기준선 비교 | `qa/screenshots/fighter_flip_check_2f.png` | dir=+1 / dir=−1 실루엣 비교 |
| 부가 스크린샷 | `fighter_{idle,run,dash}_2f.png`, `fighter_skill{1,2,3}_2f_a/b/c.png`, `fighter_2f.png`, `{5직업}_2f.png`, `portrait_412x915_{title,job_select,fighter_skill1}_2f.png`, `rollback_mf0_swordsman_2f.png`, `src_http_swordsman_skill1_2f.png`, `vfx_missing_fallback_swordsman_2f.png`, `fighter_attack_btn_2f.png` | `qa/screenshots/` |
| 선명도 비교 | `qa/compare_sharpness_2_vs_2f.png` | 1280×780 |
| 원본·파이프라인 보관 | `art/raw2f/*`(images CLI 생성 9장: 포즈 시트 8 + 스플래시 1) · `art/frames/fighter/*`(18f) + `frames_meta_fighter.json` · `tools/art2f/*` | `art/`, `tools/` |

> 이전 단계(`155`·`16a`·`16b`·`2`)의 리포트·결과 JSON·미디어는 `qa/_history/` 로 옮겨 보존했다. `qa/` 최상위에는 2F 산출물만 둔다.

## 2. 신규 아트 제작 기록 (여성 격투가)

- **원본 생성**: `images` CLI(이미지 생성·편집).
  - 포즈 시트 8장(1344×756, 순수 마젠타 #FF00FF 크로마키): `art/raw2f/fighter_idle_v1.png`(2포즈) · `fighter_run_a_v1.png`(3) · `fighter_run_b_v1.png`(3) · `fighter_attack_v1.png`(3) · `fighter_dash_v1.png`(1) · `fighter_hit_v1.png`(1) · `fighter_sk12_v1.png`(3) · `fighter_sk3_v1.png`(2) = **18포즈**.
  - 첫 `idle` 시트를 캐릭터 기준 레퍼런스(`--edit`)로 7장을 연속 생성해 얼굴·헤어·복장·비율·화풍을 일관되게 유지.
  - 스플래시 1장: 기존 2단계 스플래시(`art/splash_src_16a.png`, 1280×720)를 `--edit` 기준으로 **격투가 1명만** 여성으로 교체 → `art/raw2f/splash_2f_v1.png` (1280×720).
- **캐릭터 디자인**: 짙은 적갈색 하이 포니테일 + 주황 머리띠 리본, 호박빛 눈, 소매 없는 차콜 도복 상의(주황 테두리)·주황 허리띠, 금빛 건틀릿, 차콜 카고 바지, 갈색 부츠. 기존 격투가(주황 머리띠·주황 띠·금빛 건틀릿·차콜 복장)의 정체성과 다른 5직업 화풍을 그대로 잇는다.
- **프레임 추출**: `tools/art2f/extract_fighter.py` — 마젠타 크로마키 키잉(`key_magenta`, 16a와 동일 로직) + **`despill_magenta()` 후처리 신규 추가**(크로마키 분홍 스필을 따뜻한 주황·금빛으로 치환: `min(R,B)−G` 초과분만큼 B↓·G↑). 연결요소 기준으로 주요 인물 컴포넌트와 효과 파트를 분리해 18프레임 PNG(`art/frames/fighter/`) 생성.
- **시트 조립**: `tools/art2f/build_fighter_atlas.py` — 1단계/1.6A 파이프라인의 좌표계(`refH=384`, 프레임 크롭 = 알파 bbox, 발 기준선 = 프레임 하단, `ax` = 13f는 알파 무게중심·스킬은 하단 8% 발 앵커) 그대로 사용.
  - 스킬 시트 배율 추정의 `band_body_h_arr(band)` 기본값을 0.20 → 0.50 으로 보강: 여성 격투가의 벌린 발 스탠스에서 중앙 20% 밴드가 두 부츠 사이 공백에 걸려 추정이 1px로 무너지던 문제를 해결(13f·스킬 모두 정상 산출). 스킬 배율 `scaleFactor 0.6255`.
- **10×6 폴백 시트**: `tools/art2f/build_sheet10x6.py` — 추출 프레임으로 `sheet-fighter.webp`(900×648) 재생성.
- **매니페스트 동기화**: `tools/art2f/sync_game_manifests.py` — `src/game.js` 의 `MF_SHEETS.fighter`·`MF_SKILL_DEFS.fighter` 를 새 JSON과 일치시켰다(단독본은 `tools/build_single.py` 로 재조립).
- **스플래시 가공**: `art/raw2f/splash_2f_v1.png` → 1280×720 LANCZOS → `src/assets/splash.webp` (q84, 153,632 B) · `art/splash_src_2f.png` 저장.
- **유지 확인**: VFX 4종(`fb_*`)·스킬 아이콘 3종(`sk-fighter-1..3.png`)·`icon-fist.png`·`weapon-fighter.webp`·`logo_16b.webp` 및 5직업·몬스터·배경 에셋은 **바이트 단위 무변경**(§3.13 changed_src_files).

### 2.1 13f 시트 프레임 좌표 (`fighter_sheet.webp` 1846×733)

| # | clip | w×h | ax | # | clip | w×h | ax |
|---|---|---|---|---|---|---|---|
| 0 | idle | 247×384 | 119.6 | 7 | run | 257×325 | 144.9 |
| 1 | idle | 240×385 | 118.0 | 8 | attack | 212×333 | 102.9 |
| 2 | run | 224×320 | 123.3 | 9 | attack | 228×331 | 107.7 |
| 3 | run | 198×337 | 93.9 | 10 | attack | 251×330 | 112.8 |
| 4 | run | 244×331 | 136.1 | 11 | dash | 397×254 | 254.7 |
| 5 | run | 219×335 | 115.0 | 12 | hit | 237×307 | 105.5 |
| 6 | run | 204×331 | 95.5 | | | | |

### 2.2 스킬 포즈 5f 좌표 (`fighter_skills_sheet.webp` 1583×447, scaleFactor 0.6255)

| # | clip | w×h | ax | 비고 |
|---|---|---|---|---|
| 0 | sk1 | 352×367 | 131.9 | 질풍연격 a |
| 1 | sk1 | 307×372 | 125.4 | 질풍연격 b |
| 2 | sk2 | 279×350 | 145.5 | 파쇄격 (지면 강타 충격파) |
| 3 | sk3 | 256×435 | 81.2 | 홍련폭쇄권 a (상승 훅 + 화염 소용돌이) |
| 4 | sk3 | 353×367 | 144.8 | 홍련폭쇄권 b (최종 폭발) |

## 3. QA 결과 요약

| 항목 | 결과 | 핵심 수치 |
|---|---|---|
| main (부팅·타이틀·직업선택·전투시작·`?mf=0`·정적검사) | **PASS** | errors 0 · banned 0 · 9.39 MiB |
| female (스플래시 교체·직업선택·실전 클립·좌우반전/발 기준선) | **PASS** | 4/4 세부 PASS · errors 0 |
| skills (6직업 18스킬 실발동) | **PASS** | 18/18 PASS · errors 0 |
| depth (균일 스케일) | **PASS** | 164 px / 164 px (0.00%) |
| sharpness (타이틀·인게임) | **PASS** | 1370.5 (×1.00) · 111.1 (×1.00) |
| fallbacks (src HTTP + 시트/VFX 차단 5종) | **PASS** | 5/5 PASS · errors 0 |
| bgm (즉시 정지 7이벤트) | **PASS** | 7/7 suspended · resume ok |
| portrait (412×915 강제 가로, 격투가로 검증) | **PASS** | 카드 겹침 0 · 상세 넘침 0 · 스킬 라벨 잘림 0 |
| attack_icon (2단계 주먹 아이콘 회귀) | **PASS** | 격투가=fist 128×128 · 5직업=slash |
| monsters (15종 전용 리그 회귀) | **PASS** | pose 15/15 · live PASS · errors 0 |

### 3.1 타이틀 / 6인 스플래시 (`female_splash`)
- 타이틀: `document.title` = `던전 블레이즈 (DUNGEON BLAZE) — 끝을 향한 4인 파티 액션`, 푸터 `검사 · 창술사 · 마법사 · 힐러 · 거너 · 격투가 — 8던전 × 5스테이지, 총 40스테이지`.
- 로고: `#title-logo-img` natural **1100×275**, 배치 rect `[282, 16, 717, 179]`, `mix-blend-mode: screen`, opacity 0.94 — **영문 전용 `DUNGEON BLAZE` 워드마크 + screen 블렌딩 유지**.
- 스플래시 `#title-bg` natural **1280×720**.
- 교체 격리(새 `splash.webp` vs 2단계 `splash.webp`, 1280×720):
  - 평균 절대차 4.36 (WebP 재인코딩 미세 오차), 강한 차이(>40) **6,461 px = 전체의 0.70%**, bbox **[x 889~1033, y 352~560]** — 전부 격투가 상체·머리·팔 영역.
  - **격투가 영역(x 820~1080, y 320~720) 밖 강한 diff = 0 px** → 나머지 5직업·8개 문·배경·구도 변화 없음.
  - 영역별 평균차: 왼쪽 5직업 일대 3.50 · 상단 8문 2.99 · 오른쪽 거너 일대 3.16 (모두 재인코딩 수준).
- 선명도(Laplacian variance): 타이틀 2단계 1330.7 → **2F 1403.9 (×1.055)** — 교체 후에도 선명도 유지/상승.

### 3.2 직업 선택 화면 (`female_job_select`, 1280×720)
- 카드 6장: 검사·창술사·마법사·힐러·거너·**격투가**(SWORDSMAN · SPEARWOMAN · MAGE · HEALER · GUNNER · **BRAWLER**).
- **겹침 0쌍** · 카드 플레이트 가로/세로 넘침 6장 모두 0 · 카드 6장 모두 `#job-left` 내부 · 상세 패널 뷰포트 내부 · 문서 가로 넘침 없음.
- 격투가 선택 상세: `격투가 BRAWLER`, `근접 · 연타 · Lv.1`, 스킬 카드 `질풍연격 / 파쇄격 / 홍련폭쇄권`, 아이콘 3종 모두 **96×96**, 상세 패널 넘침 `[false, false]`, 시작 버튼 카드 내부(`btnInside true`).
- 격투가 카드 프리뷰(캔버스 190×205) = 새 13f 시트 `idle` 프레임(여성 격투가) — `fighter_card_2f.png` 참조.
- 격투가로 412×915(강제 가로)에서도 카드 6장 겹침 0 · 플레이트 넘침 0 · 상세 넘침 0 · 시작 버튼 정상.

### 3.3 인게임 18f · 실사용 클립 (`female_combat_clips`, `static.female_2f`)
- 격투가로 전투 진입 후 상태 기록 `__EW_MF.rec`:
  - **관측 클립(8종 전부)**: `attack`, `dash`, `hit`, `idle`, `run`, `sk1`, `sk2`, `sk3` — 13f·스킬 5f 전 클립이 여성 시트에서 재생됨.
  - **스킬 포즈 기록**: `sk1:0`, `sk1:1`, `sk2:2`, `sk3:3`, `sk3:4` (5f 전부).
  - 로드 상태: `__EW_MF.state.fighter = ok 1846×733`, `__EW_MF.skillState.fighter = ok 1583×447`.
  - 공격 버튼 라벨 `공격` 유지(주먹 아이콘).
- 정적:
  - 13f 프레임 13개 · 클립 `idle 2 / run 6 / attack 3 / dash 1 / hit 1`; 스킬 5f · 클립 `sk1 2 / sk2 1 / sk3 2`.
  - `src/game.js`의 `MF_SHEETS.fighter` · `MF_SKILL_DEFS.fighter` 가 새 JSON 과 **동일**(imageW/H·clips·frames 전부 일치).
  - 단독 `index.html` 임베드가 새 파일 바이트와 **정확히 일치**: `__EW_MF_EMBED.fighter` ↔ `fighter_sheet.webp`, `__EW_MF_SKILL_EMBED.fighter` ↔ `fighter_skills_sheet.webp`, `__EW_HQ_EXTRA['sheet-fighter']` ↔ `sheet-fighter.webp`, `--img0` ↔ `splash.webp` (4/4 true).
  - **마젠타/크로마키 잔여 헤일로**: `alpha>40 & (min(R,B)−G)>25 & min(R,B)>130` → `fighter_sheet` **0** · `fighter_skills_sheet` **0** · `sheet10x6` **0** (기준 2단계 남성 시트는 5,276 / 8,525 / 862).
  - **발 기준선**: 프레임 알파 최하단이 프레임 하단에서 2px 이내가 아닌 프레임 → 13f 0개 · 스킬 0개.
  - **앵커(ax) 정합**: 매니페스트 `ax`와 WebP 실측 앵커 차이 최대 13f 0.04px · 스킬 0.04px.
  - `src/` 에서 기준본 대비 바뀐 파일은 정확히 7개: `src/assets/sprites/fighter_sheet.{webp,json}`, `fighter_skills_sheet.{webp,json}`, `src/assets/hq/sheet-fighter.webp`, `src/assets/splash.webp`, `src/game.js`(fighter 매니페스트만 갱신) → **그 외 전부 바이트 동일**(VFX·아이콘·주먹 아이콘·무기·로고·5직업·몬스터·배경 등).

### 3.4 좌우 반전 · 발 기준선 정렬 (배경 단색화 실루엣 실측, `female_flip_anchor`)
| 항목 | dir=+1 (오른쪽) | dir=−1 (반전 왼쪽) | 판정 |
|---|---|---|---|
| 실루엣 크기 | 103×165 px | 103×165 px | 폭·높이 차 0 px |
| 실루엣 최하단 y | 550 px | 550 px | 차 0 px, 지면(y=553.3) 대비 −3.3 px(짙은 외곽선 미검출분) |
| 하단 8% 발 무게중심 x | 643.5 px | 636.4 px | 플레이어 화면 x=640 기준 **거울 대칭 오차 0.1 px** |
- 비교 이미지: `qa/screenshots/fighter_flip_check_2f.png`. `drawHeroMF` 는 `scale(dir<0?−1:1)` 후 `−f.ax*s, −f.h*s` 에 그려 반전 축이 앵커(ax), 프레임 하단이 발 기준선이 된다 — 실측이 이를 확인.

### 3.5 스킬 실발동 — 6직업 18/18 PASS
| 직업 | 스킬 | 피해 | anim.fx | VFX 시트 호출 | 효과 kind(fxSeen) | 판정 |
|---|---|---|---|---|---|---|
| 격투가 | 질풍연격 | 242 | galeCombo | `fb_hit` 54 | galeHit, hitfx:cut | PASS |
| 격투가 | 파쇄격 | 248 | crushQuake | `fb_quake` 23 | crushQuake, hitfx:stun | PASS |
| 격투가 | 홍련폭쇄권(궁극기) | 681 | lotusFist | `fb_aura` 44 · `fb_hit` 126 · `fb_lotus` 10 | lotusAura, lotusHit, hitfx:cut, lotusFinal, hitfx:xcut | PASS |
| 검사 | 월광참 / 검파진 / 천검폭풍 | 295 / 276 / 608 | moonRift / swordQuake / swordStorm | `sw_moon` · `sw_quake` · `sw_aura`+`sw_slash`+`sw_final` | PASS | PASS |
| 창술사 | 연쇄 관통 / 창풍 소용돌이 / 천창 폭우 | 345 / 270 / 2587 | thrustCombo / spearVortex / spearRain | `sp_thrust` · `sp_vortex` · `sp_rain`+`sp_final` | PASS | PASS |
| 마법사 | 작열 화염구 / 빙결 감옥 / 유성우 | 845 / 362 / 3437 | fireball / frostPrison / meteor | `mg_fire`+`mg_cast` · `mg_frost` · `mt_crater`+`mt_impact` | PASS | PASS |
| 힐러 | 성광 강타 / 치유의 빛 / 신성 심판 | 233 / 98 / 683 | holyStrike / healBloom / holyJudgment | `hl_strike` · `hl_heal` · `hl_judge`+`hl_bolt` | PASS | PASS |
| 거너 | 철갑 관통탄 / 화염 산탄 / 융단 폭격 | 291 / 349 / 2730 | railPierce / flameShotgun / bomb | `gn_rail` · `gn_flame` · `gn_smoke`+`gn_bomb` | PASS | PASS |
- 격투가 궁극기 대표컷 `qa/screenshots/fighter_2f.png` (홍련 개화 폭발). 전투 HUD 스킬 버튼 라벨 `질풍연격 / 파쇄격 / 홍련폭쇄권` 잘림 0.
- **VFX 4종(`fb_hit/fb_aura/fb_lotus/fb_quake`)·스킬 아이콘 3종·주먹 아이콘은 기준본과 바이트 동일**하게 유지된 상태에서 18/18 통과.

### 3.6 깊이 원근 (`depth`)
- 격투가 대기 자세 실루엣 높이(1280×720, thr=60, 배경 단색화): 상단 레인 **164 px** / 하단 레인 **164 px** → 변화 **0.00%**.
- `depthAt(LANE_TOP)=1`, `depthAt(LANE_MID)=1`, `depthAt(LANE_BOT)=1` (`const depthAt = y => 1;`).

### 3.7 선명도 (Laplacian variance, `compare_sharpness_2_vs_2f.png`)
| 화면 | 2단계(기준) | 2F | 배율 |
|---|---|---|---|
| 타이틀(로고 + 6인 스플래시) | 1372.6 | **1370.5** | ×1.00 |
| 인게임 전투(HUD 제외) | 111.0 | **111.1** | ×1.00 |

### 3.8 폴백·롤백 (src HTTP 서버 경유, 5/5 PASS · `?mf=0` PASS)
| 케이스 | 결과 |
|---|---|
| src HTTP 정상 로드(6직업 13f·스킬·VFX 26종·로고·아이콘·10×6 시트 상대경로) | PASS — 13f·스킬 6직업 ok · VFX 26 ok · `sw_moon` 44 호출 · errors 0 |
| `*_skills_sheet.webp` 차단 → 13f `attack` 클립 | PASS — 기록 `fighter:attack:8`, `fighter:attack:9` |
| `*_sheet.webp` 차단(13f+스킬) → 10×6 `sheet-fighter.webp` | PASS — `rec_total 0`, `heroSheetSource('fighter')` 로드됨 |
| `sheet-*.webp` 까지 차단 → 관절 리그 | PASS — `rec_total 0`, `heroSheetSource('fighter')===null`, 화면 유지 |
| `assets/vfx/*.webp` 차단 → Canvas 도형 폴백 | PASS — VFX 26종 error, `drawVfxSheet` 0, `moonRift`·`swordQuake` 실행 |
- `?mf=0`: `mfEnabled()===false`, 스킬 사용 후 `__EW_MF.rec.total===0`, 10×6 시트 로드, 화면 `game`, errors 0.

### 3.9 BGM 즉시 정지 (회귀)
- 웹 5이벤트(`blur`, `pagehide`, `beforeunload`, `freeze`, `visibilitychange hidden`) + Capacitor 2이벤트(`appStateChange`, `backButton`) 모두 `running → suspended` (**7/7**), 복귀 `resumeFromBackground()` 후 `running`. errors 0.

### 3.10 412×915 강제 가로 (격투가로 검증)
- 스테이지 rect `[0, 91, 412, 732]`(회전 강제 가로), DPR 2, canvas `[1465, 824]`.
- 직업 선택: 카드 6장 모두 스테이지 내부, 겹침 0, 플레이트 넘침 0, 상세 넘침 0.
- 격투가로 전투 진입 → 질풍연격 발동: `screen==='game'`, `job==='fighter'`, `vfxCall.fb_hit 54`, 스킬 버튼 라벨 3종 잘림 0, errors 0.

### 3.11 공격 아이콘 (2단계 기능 회귀)
- 격투가: `icon-fist`(128×128) 적용 · `icon-slash` 미사용 · 라벨 `공격`. 나머지 5직업: `icon-slash` 유지 · `icon-fist` 미사용. 6/6 PASS.

### 3.12 몬스터 15종 (2단계 기능 회귀)
- 전용 리그 포즈 검사 **15/15 PASS** (리그 유일성 · idle/walk/windup/atk/hurt/flash/death).
- 실전 관찰: 15종 동시 스폰 → idle 15 · walk 12 · windup 15 · atk 15 · hurt 13 · flash 13 · death 15 · 사망 파편 최대 63개 · **15킬** · errors 0.

### 3.13 정적 검사
- 타이틀 문자열(단독·src·manifest·package) 정상, `logo_16b.webp` · `alt="DUNGEON BLAZE"` 유지, 푸터에 `격투가`, 구 이름 단독본·src UI **0건**.
- 금지어 스캔(10개 파일: `index.html`, `src/game.js`, `config.js`, `style.css`, `src/index.html`, `server.js`, `package.json`, `manifest.webmanifest`, `README_2F.md`, `qa/report_2f.md`) **0건**.
- `index.html` **9,848,388 B** (9.39 MiB) → 10 MiB ✓ · 10,000,000 B ✓.

## 4. 회귀 체크리스트 (2단계 필수 기준)
| 기준 | 상태 | 근거 |
|---|---|---|
| 격투가 스킬 VFX 4종 · 아이콘 3종 · 주먹 아이콘 유지 | 유지 | changed_src_files 7개 외 바이트 동일 · 스킬 실발동 PASS · attack_icon PASS |
| 5직업 15스킬 VFX | 유지 | skills 15/15 PASS |
| 몬스터 15종 전용 리그/애니메이션 | 유지 | poses 15/15 · live PASS |
| Y/Z 깊이 원근 제거(`depthAt = y => 1`) | 유지 | 실측 0.00% · 코드 확인 |
| `imageSmoothingQuality='high'` 선명도 | 유지 | 타이틀 ×1.00 · 인게임 ×1.00 |
| BGM 즉시 정지(웹 5 + Capacitor 2) | 유지 | 7/7 suspended |
| 412×915 강제 가로 | 정상 | portrait PASS |
| `?mf=0` 롤백 | 정상 | rollback PASS |
| 콘솔/페이지 에러 0건 | 정상 | 전 섹션 errors 0 |
| 구 이름 0건 · 금지어 0건 | 정상 | 0건 |
| 단독 `index.html` 10 MB 이하 | 정상 | 9.39 MiB (9,848,388 B) |

## 5. 한계·비고
- 파티(서버) 멀티플레이 2인 실접속 QA는 이전 단계와 동일하게 미수행.
- 스플래시는 `images --edit` 로 격투가만 교체했다. 스플래시 파일 전체가 WebP q84 로 재인코딩되며, 격투가 영역 밖 평균 절대차는 3~3.5(재인코딩 오차)이고 강한 차이 픽셀은 0건이다.
- 스프라이트 외곽선의 짙은 적갈색 테두리는 크로마키 스필 제거 후 남는 어두운 외곽선으로, 기존 5직업 시트의 검은 외곽선과 같은 역할이다. 분홍/자주빛 잔여 헤일로는 0건이다.
- `dash` 프레임은 뒤꿈치 화염 궤적이 왼쪽으로 길게 뻗어 가로가 넓다(397×254, `ax` 254.7) — 좌우 반전 시에도 앵커 기준으로 정렬된다(§3.4).
- 격투가 스탯·스킬 수치·텍스트(직업명 `격투가`, 영문 `BRAWLER`, 스킬명/설명)는 변경하지 않았다.

## 6. ZIP · 해시
- `dungeon-blaze-2f-core.zip`: 8,243,396 B (7.86 MiB) · 191개 항목 — `README_2F.md`, `src/` 전체(164개), `tools/` 전체, `qa/report_2f.md`, `qa/qa_results_2f.json`, `qa/_scripts/qa_stage2f.py`, `qa/_scripts/make_media_2f.py`, `qa/preview_female_fighter_sheet.png`. 10 MB 이하 ✓ (분리 에셋 zip 불필요).
- 단독 실행본 `index.html` 9,848,388 B — 2단계 9,918,642 B 대비 −70,254 B.
- 각 파일 SHA-256: `downloads/dungeon-blaze-2f-SHA256SUMS.txt` (`sha256sum -c` 검증용, zip 자신의 해시 포함).
