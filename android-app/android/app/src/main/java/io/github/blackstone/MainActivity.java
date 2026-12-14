package io.github.blackstone;

import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.view.Display;
import android.view.InputDevice;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.WindowManager;
import android.webkit.WebView;

import androidx.activity.OnBackPressedCallback;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private long lastPadButton = 0;

    private static final long IDLE_DEFAULT = 10 * 60_000L;

    private static final long WEB_PAUSE_AFTER = 2500L;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private long lastInput = SystemClock.uptimeMillis();
    private long idleMs = IDLE_DEFAULT;
    private int holds = 0;
    private boolean keptOn = false;
    private boolean paused = false;
    private boolean checkPending = false;
    private boolean webPaused = false;
    private final Runnable awakeCheck = () -> { checkPending = false; applyAwake(); };
    private final Runnable webPause = this::pauseWeb;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(BlackstoneNativePlugin.class);
        super.onCreate(savedInstanceState);

        if (android.os.Build.MODEL != null && android.os.Build.MODEL.toLowerCase(java.util.Locale.ROOT).contains("thor")) {
            setRequestedOrientation(android.content.pm.ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);
        }
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        hideSystemBars();
        pinRefreshRate();
        applyAwake();

        WebView wv = getBridge() != null ? getBridge().getWebView() : null;
        if (wv != null) {
            wv.getSettings().setMediaPlaybackRequiresUserGesture(false);
            wv.getSettings().setUseWideViewPort(true);
            wv.getSettings().setLoadWithOverviewMode(true);
            wv.getSettings().setSupportZoom(false);
            wv.setBackgroundColor(0xFF0B0B14);
        }

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (SystemClock.uptimeMillis() - lastPadButton < 200) return;
                sendKey("Escape", 27);
            }
        });
    }

    @Override
    public void onResume() {
        paused = false;
        lastInput = SystemClock.uptimeMillis();
        ui.removeCallbacks(webPause);
        resumeWeb();
        super.onResume();
        applyAwake();
    }

    @Override
    public void onPause() {
        super.onPause();
        paused = true;
        applyAwake();
        ui.removeCallbacks(webPause);
        ui.postDelayed(webPause, WEB_PAUSE_AFTER);
    }

    @Override
    public void onDestroy() {
        ui.removeCallbacksAndMessages(null);

        if (webPaused) { WebView wv = getBridge() != null ? getBridge().getWebView() : null; if (wv != null) { try { wv.resumeTimers(); } catch (RuntimeException ignored) {} } webPaused = false; }
        super.onDestroy();
    }

    private void pauseWeb() {
        if (!paused || webPaused) return;
        if (BlackstoneNativePlugin.topStaysUp) return;
        WebView wv = getBridge() != null ? getBridge().getWebView() : null;
        if (wv == null) return;

        try { wv.onPause(); if (!BlackstoneNativePlugin.bottomStaysUp) wv.pauseTimers(); webPaused = true; } catch (RuntimeException ignored) {}
    }

    private void resumeWeb() {
        WebView wv = getBridge() != null ? getBridge().getWebView() : null;
        if (wv == null) { webPaused = false; return; }
        try { if (webPaused) wv.onResume(); wv.resumeTimers(); } catch (RuntimeException ignored) {}
        webPaused = false;
    }

    void noteInput() {
        lastInput = SystemClock.uptimeMillis();
        if (!keptOn && !paused) applyAwake();
    }

    void setIdleMinutes(int minutes) {
        final long ms = minutes > 0 ? Math.min(minutes, 240) * 60_000L : IDLE_DEFAULT;
        ui.post(() -> { idleMs = ms; ui.removeCallbacks(awakeCheck); checkPending = false; applyAwake(); });
    }

    void holdAwake(boolean on) {
        ui.post(() -> { holds = Math.max(0, holds + (on ? 1 : -1)); if (!on) lastInput = SystemClock.uptimeMillis(); applyAwake(); });
    }

    private void applyAwake() {
        long now = SystemClock.uptimeMillis(), left = idleMs - (now - lastInput);
        boolean on = !paused && (holds > 0 || left > 0);
        if (on != keptOn) {
            keptOn = on;
            try {
                if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            } catch (RuntimeException ignored) {}
        }
        if (on && holds == 0 && !checkPending) { checkPending = true; ui.postDelayed(awakeCheck, Math.max(1000L, left)); }
    }

    private void pinRefreshRate() {
        try {
            Display d = getWindowManager().getDefaultDisplay();
            Display.Mode cur = d.getMode(), best = null;
            for (Display.Mode m : d.getSupportedModes()) {
                if (m.getPhysicalWidth() != cur.getPhysicalWidth() || m.getPhysicalHeight() != cur.getPhysicalHeight()) continue;
                float hz = m.getRefreshRate();
                if (hz > 58f && hz < 62f) { best = m; break; }
            }
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            if (best != null) lp.preferredDisplayModeId = best.getModeId();
            lp.preferredRefreshRate = 60f;
            getWindow().setAttributes(lp);
        } catch (Throwable ignored) {

        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideSystemBars();
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent e) {
        noteInput();
        int src = e.getSource();
        boolean pad = (src & InputDevice.SOURCE_GAMEPAD) == InputDevice.SOURCE_GAMEPAD
                || (src & InputDevice.SOURCE_JOYSTICK) == InputDevice.SOURCE_JOYSTICK;
        if (pad && (KeyEvent.isGamepadButton(e.getKeyCode()) || e.getKeyCode() == KeyEvent.KEYCODE_BACK)) {
            lastPadButton = SystemClock.uptimeMillis();
            super.dispatchKeyEvent(e);
            return true;
        }
        return super.dispatchKeyEvent(e);
    }

    @Override
    public boolean dispatchTouchEvent(MotionEvent e) {
        noteInput();
        return super.dispatchTouchEvent(e);
    }

    @Override
    public boolean dispatchGenericMotionEvent(MotionEvent e) {
        noteInput();
        return super.dispatchGenericMotionEvent(e);
    }

    private void hideSystemBars() {
        WindowInsetsControllerCompat c = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        c.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        c.hide(WindowInsetsCompat.Type.systemBars());
    }

    private void sendKey(String key, int code) {
        if (getBridge() == null || getBridge().getWebView() == null) return;
        String ev = "{key:'" + key + "',code:'" + key + "',keyCode:" + code + ",which:" + code + ",bubbles:true,cancelable:true}";
        String js = "(function(){var t=document.activeElement||document.body;"
                + "t.dispatchEvent(new KeyboardEvent('keydown'," + ev + "));"
                + "t.dispatchEvent(new KeyboardEvent('keyup'," + ev + "));})();";
        getBridge().getWebView().evaluateJavascript(js, null);
    }
}
