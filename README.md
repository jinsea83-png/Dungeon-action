# 던전 블레이즈 (DUNGEON BLAZE) — 횡스크롤 파티 액션 RPG

> **3단계(최신)**: 던파 모바일풍 메뉴 개편 + 타이틀 로딩 정리 — 자세한 내용은 [`README_3.md`](README_3.md) · 단독 실행본 `index.html` 9,912,533 B (9.45 MiB) · `versionName 3.0.0` / `versionCode 3`
>
> (아래 본문은 2F 단계 기록 — 3단계 변경 요약·검증은 `README_3.md` / `qa/report_menu.md` 참조)

> **2F**: 격투가(BRAWLER) 여성 캐릭터로 전면 교체 · 1.6B VFX 26종 · 스테이지 2 몬스터 15종 전용 리그
> 기준: 2단계 완료본 → 2F 작업본. 직업 6종(검사·창술사·마법사·힐러·거너·격투가), 8던전 × 5스테이지 = 총 40스테이지, 최대 4인 파티.
> 이전 단계의 프로젝트 명칭은 UI·문서에서 모두 제거됐다(내부 저장 키 `endward_mf` · 스프라이트 JSON 메타데이터 `version`/`note` 만 예약 값으로 유지).

## 저장소 구성

| 경로 | 내용 |
|---|---|
| `index.html` | **단독 실행본** (9,848,388 B = 9.39 MiB, 모든 이미지·코드 인라인, 외부 파일 없음) — 이 파일이 APK `www/index.html` 로 그대로 들어간다 |
| `src/` | 소스 빌드 (`src/index.html` + `config.js`·`game.js`·`style.css`·`server.js` + `assets/`) — `cd src && node server.js` 또는 `python3 -m http.server` |
| `tools/` | 빌드/아트 파이프라인 보관(`art2f/` 등) + `prepare_www.py`(www 준비) · `android-configure.py`(Android 후처리) · `android/MainActivity.java`(BGM 정지 훅 템플릿) |
| `qa/` | `report_2f.md` · `qa_results_2f.json` · `_scripts/qa_stage2f.py` · `preview_female_fighter_sheet.png` |
| `resources/` | Android 아이콘/스플래시 마스터 (`icon.png` 1024² · `splash.png` 1280×720 · `splash_icon.png` 투명 1024²) |
| `capacitor.config.ts` · `package.json` | Capacitor 7 Android 패키징 설정 (`appId com.dungeonblaze.game`, `appName 던전 블레이즈`, `webDir www`) |
| `.github/workflows/android-apk.yml` | push(`main`) 시 디버그 APK 빌드 → 아티팩트 업로드 |

## Android APK (Capacitor 7)

- 앱 정보: 패키지 **`com.dungeonblaze.game`** · 앱 이름 **`던전 블레이즈`** · `versionName 2.0.0` · `versionCode 2` · `minSdk 23` · `targetSdk 35`
- 가로 고정: `AndroidManifest.xml` MainActivity `android:screenOrientation="sensorLandscape"` (+ `tools/android-configure.py`) · 세로 상태면 JS `fitStage` 가 90° 강제 가로 렌더
- 몰입형 전체화면: `values/styles.xml` — `windowFullscreen`, 노치 `shortEdges`, 상태바/내비바 `#0a0818`, 배경 `#0d0a1e`
- 스플래시: `drawable-land-*/splash.png`(16:9) · `drawable-port-*/splash.png`(9:16) · `drawable/splash.png`(정사각 폴백) · Android 12+ 시스템 스플래시는 단색 배경 + 투명 아이콘(`splash_icon.png`) → 인앱 타이틀 화면으로 전환
- **BGM 즉시 정지(공통 규칙)**: `game.js` 의 웹 5이벤트(`visibilitychange hidden`·`pagehide`·`blur`·`beforeunload`·`freeze`) + Capacitor App(`appStateChange`·`backButton`) + `MainActivity.onPause/onStop/onDestroy` 의 WebView `evaluateJavascript`(`AudioSys.suspendForBackground()` + `pagehide`/`blur` + `<audio>/<video>` pause), `onResume` → `focus` 이벤트로 `resumeFromBackground()`
- BGM 은 **WebAudio 합성음**이다(외부 음원 파일 없음 — `AudioSys` 가 오실레이터/노이즈로 즉석 합성).

### 로컬 빌드 절차 (JDK 21 + Android SDK 35)
```bash
export JAVA_HOME=<jdk21> ANDROID_HOME=<android-sdk> ANDROID_SDK_ROOT=<android-sdk>
export PATH="$JAVA_HOME/bin:$PATH"
npm install --no-audit --no-fund
python3 tools/prepare_www.py                # index.html → www/index.html
npx cap add android                         # 최초 1회 (android/ 는 .gitignore)
npx cap sync android
printf 'sdk.dir=%s\n' "$ANDROID_HOME" > android/local.properties
python3 tools/android-configure.py          # 매니페스트·테마·아이콘·스플래시·MainActivity 훅
cd android && ./gradlew assembleDebug --no-daemon
# 결과: android/app/build/outputs/apk/debug/app-debug.apk
```

## 2F 변경 요약

### ① 6인 타이틀 / 스플래시 — 격투가 1명만 여성 격투가로 교체
- 기존 6인 스플래시(검사·창술사·마법사·힐러·거너·격투가 + 8개 문 배경)에서 **5번째 격투가 1명만** 매력적이고 역동적인 여성 격투가로 교체.
- 나머지 5직업(검사·창술사·마법사·힐러·거너), 8개 문, 고딕 홀·스톰 배경, 구도·화풍·색감은 그대로.
  - 스플래시 교체 diff: 강한 차이 픽셀 6,461개(전체의 0.70%)가 모두 격투가 영역(x 889~1033, y 352~560) 안 — **격투가 영역 밖 강한 diff 0건**.
- 영문 전용 `DUNGEON BLAZE` 워드마크(`logo_16b.webp`, 1100×275)와 `mix-blend-mode: screen` 블렌딩 그대로 유지.

### ② 직업 선택 화면 카드 & 프리뷰
- 격투가 카드 프리뷰(13f 시트 idle 2프레임 호흡 재생)와 10×6 폴백 시트(`sheet-fighter.webp`)를 여성 격투가로 교체.
- 6직업 카드 겹침 0 · 플레이트/상세 패널 넘침 0 · 시작 버튼 잘림 0 (`jobs` QA PASS).

### ③ 인게임 멀티프레임 스프라이트 시트 — 총 18f 전부 여성 격투가
- 기본 시트 **13f**: `idle` 2f · `run` 6f · `attack` 3f · `dash` 1f · `hit` 1f → `src/assets/sprites/fighter_sheet.webp` (1846×733, 299,992 B)
- 스킬 포즈 **5f**: `sk1` 질풍연격 2f · `sk2` 파쇄격 1f · `sk3` 홍련폭쇄권 2f → `src/assets/sprites/fighter_skills_sheet.webp` (1583×447, 183,978 B)
- 10×6 폴백 시트: `src/assets/hq/sheet-fighter.webp` (900×648, 131,788 B)
- `src/game.js` 의 `MF_SHEETS.fighter` · `MF_SKILL_DEFS.fighter` 를 새 시트 매니페스트로 동기화.
- 캐릭터 디자인: 짙은 적갈색 하이 포니테일 + 주황 머리띠 리본, 호박빛 눈, 소매 없는 차콜 도복 상의(주황 테두리)·주황 허리띠, 금빛 건틀릿, 차콜 카고 바지, 갈색 부츠.
- **마젠타/크로마키 잔여 헤일로 0건** (`despill_magenta()` 후처리): 3개 시트 모두 해당 픽셀 **0**.

### ④ 유지 항목 (회귀 0건)
- 격투가 스킬 3종 VFX(`fb_hit`/`fb_aura`/`fb_lotus`/`fb_quake`) · 96×96 스킬 아이콘 3종 · 금빛 주먹 기본 공격 아이콘(`icon-fist.png`) · 무기(건틀릿) 이미지 그대로.
- 5직업 15스킬 VFX · 몬스터 15종 전용 리그/애니메이션 · `depthAt=1` · BGM 즉시 정지 · `?mf=0` 롤백 · `412×915` 강제 가로 · 구 이름 0건 · 금지어 0건.

### ⑤ 용량
- 단독 `index.html`: **9,848,388 B (9.39 MiB)** — 10 MiB / 10,000,000 B 이하 ✓.

## 즉시 원복 스위치 (2단계 그대로)
| 방법 | 사용법 | 결과 |
|---|---|---|
| URL | `index.html?mf=0` (`?mf=1` 복원) | 13f·스킬 시트 미사용 → 10×6 시트/리그 |
| 전역 | `window.USE_MULTIFRAME_SPRITES = false` | 다음 프레임부터 10×6 시트 |
| 런타임 | `setMultiframeSprites(false)` | localStorage(`'endward_mf'`, 내부 예약 키 유지) + 전역 동시 반영 |
| 스킬 시트만 차단 | `*_skills_sheet.webp` 미로드 | 13f `attack` 클립 폴백 |
| 13f 도 실패 | `*_sheet.webp` 차단 | 10×6 `sheet-*.webp` |
| 10×6 도 실패 | `sheet-*.webp` 차단 | 관절 리그 |
| VFX 시트 끄기 | `assets/vfx/*.webp` 미로드 | Canvas 도형 VFX 폴백 |

## 검증 요약 (상세: `qa/report_2f.md`, 데이터: `qa/qa_results_2f.json`)
- **여성 격투가 교체 실측 PASS**: 스플래시 교체 영역 격리 · 타이틀 선명도 ×1.055 · 직업 선택 6카드/상세 넘침 0 · 실전 8클립 전부 여성 시트로 기록 · 18프레임 발 기준선·앵커 오차 ≤0.04px · 좌우 반전 대칭 오차 0.1px.
- **18스킬 18/18 PASS** · 깊이 0.00% · 선명도 인게임 ×1.00 · 폴백 5/5 · BGM 7/7 · 412×915 · `?mf=0` · 공격 아이콘 유지 · 몬스터 15종 회귀 PASS · 금지어 0 · 구 이름 0.
- 한계: 2인 파티 서버 실접속 QA 는 미수행.
