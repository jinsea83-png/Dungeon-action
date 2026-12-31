package com.dungeonblaze.game;

import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;

/**
 * 《던전 블레이즈 (DUNGEON BLAZE)》 — Android 앱 진입점 + BGM 즉시 정지 훅
 *
 * 공통 규칙(배경음이 있는 모든 앱): 뒤로가기·백그라운드 전환 시 BGM 이 즉시 정지해야 한다.
 *  - 1차: game.js 의 웹 이벤트 리스너(visibilitychange·pagehide·blur·beforeunload·freeze)
 *  - 2차: game.js 의 Capacitor App 리스너(appStateChange·backButton) → AudioSys.suspendForBackground()
 *  - 3차(이 클래스): onPause/onStop/onDestroy 에서 WebView 에 직접 evaluateJavascript 로
 *    AudioSys.suspendForBackground() 호출 + pagehide/blur 이벤트 발송 + <audio>/<video> pause.
 *  - 복귀(onResume): window focus 이벤트 → game.js 의 focus 리스너가 AudioSys.resumeFromBackground() 호출
 *    (v3.0.7: 보상형·전면 광고가 떠 있으면 AudioSys._adBlockResume 가 복귀를 막고, 광고가 닫힌 뒤 AdSys 가 복구한다).
 * 어떤 예외가 나도 액티비티 생명주기는 절대 깨지지 않게 모두 try/catch 로 감싼다.
 */
public class MainActivity extends BridgeActivity {

    private static final String PAUSE_AUDIO_JS =
        "(function(){try{"
            + "if(typeof AudioSys!=='undefined'&&AudioSys&&AudioSys.suspendForBackground){AudioSys.suspendForBackground();}"
            + "window.dispatchEvent(new Event('pagehide'));"
            + "window.dispatchEvent(new Event('blur'));"
            + "var m=document.querySelectorAll('audio,video');"
            + "for(var i=0;i<m.length;i++){try{m[i].pause()}catch(e){}}"
        + "}catch(e){}})();";

    private static final String RESUME_AUDIO_JS =
        "(function(){try{window.dispatchEvent(new Event('focus'));}catch(e){}})();";

    private void evalJs(String js) {
        try {
            if (getBridge() == null) return;
            WebView webView = getBridge().getWebView();
            if (webView != null) webView.evaluateJavascript(js, null);
        } catch (Exception ignored) {
            // Never let an audio hook break the activity lifecycle.
        }
    }

    private void pauseWebAudio() { evalJs(PAUSE_AUDIO_JS); }

    private void resumeWebAudio() { evalJs(RESUME_AUDIO_JS); }

    @Override
    public void onPause() {
        pauseWebAudio();
        super.onPause();
    }

    @Override
    public void onStop() {
        pauseWebAudio();
        super.onStop();
    }

    @Override
    public void onResume() {
        super.onResume();
        resumeWebAudio();
    }

    @Override
    public void onDestroy() {
        pauseWebAudio();
        super.onDestroy();
    }
}
