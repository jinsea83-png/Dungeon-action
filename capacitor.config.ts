import type { CapacitorConfig } from '@capacitor/cli';

/**
 * 《던전 블레이즈 (DUNGEON BLAZE)》 — Android APK 패키징 설정 (Capacitor 7)
 * - webDir: www/ (tools/prepare_www.py 가 단독 실행본 index.html 을 그대로 복사한다. 외부 파일 없음 · 오프라인)
 * - 가로 고정: ① AndroidManifest.xml MainActivity android:screenOrientation="sensorLandscape"
 *              (tools/android-configure.py 가 자동 패치)
 *              ② 세로 상태면 JS(fitStage)가 90° 회전해 강제 가로 렌더
 * - BGM 즉시 정지: game.js 의 웹 5이벤트(blur·pagehide·beforeunload·freeze·visibilitychange) +
 *              Capacitor App(appStateChange·backButton) + MainActivity.onPause/onStop/onResume 훅
 */
const config: CapacitorConfig = {
  appId: 'com.dungeonblaze.game',
  appName: '던전 블레이즈',
  webDir: 'www',
  backgroundColor: '#0d0a1e',
  android: {
    allowMixedContent: false,
    backgroundColor: '#0d0a1e',
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  server: {
    androidScheme: 'https',
  },
};

export default config;
