package il.family.orladaat;

import android.graphics.Color;
import android.media.AudioManager;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.webkit.WebSettings;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(OrLaDaatSpeechPlugin.class);
        registerPlugin(OrLaDaatUpdaterPlugin.class);
        super.onCreate(savedInstanceState);

        // Route hardware volume keys to Media stream (used by TTS & sound effects)
        setVolumeControlStream(AudioManager.STREAM_MUSIC);

        // Enforce uniform edge-to-edge across Android 10-16 (API 29-36), then pad the
        // root content view by systemBars + displayCutout + IME so the WebView NEVER
        // draws behind the top status bar, camera notch, or bottom Samsung/Android
        // navigation buttons (Home / Back / Recents), and NEVER double-pads on <= API 34!
        int warmBg = Color.parseColor("#FAF8F3");
        if (getWindow() != null) {
            WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
            applyLegacyBarColors(warmBg);
            View decor = getWindow().getDecorView();
            decor.setBackgroundColor(warmBg);
            WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(getWindow(), decor);
            if (controller != null) {
                controller.setAppearanceLightStatusBars(true);
                controller.setAppearanceLightNavigationBars(true);
            }
        }

        View contentRoot = findViewById(android.R.id.content);
        if (contentRoot != null) {
            contentRoot.setBackgroundColor(warmBg);
            ViewCompat.setOnApplyWindowInsetsListener(contentRoot, (view, windowInsets) -> {
                Insets bars = windowInsets.getInsets(
                    WindowInsetsCompat.Type.systemBars()
                        | WindowInsetsCompat.Type.displayCutout()
                        | WindowInsetsCompat.Type.ime()
                );
                view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return WindowInsetsCompat.CONSUMED;
            });
            ViewCompat.requestApplyInsets(contentRoot);
        }

        // Intercept Android system Back button & swipe-back gesture (Android 7-16 / predictive back).
        // Delegates to React so Back closes modals, navigates to the previous screen, and on the
        // Welcome screen opens an "Are you sure you want to exit?" confirmation dialog!
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView webView = (bridge != null) ? bridge.getWebView() : null;
                if (webView != null) {
                    webView.evaluateJavascript(
                        "(function(){ try { return typeof window.__orLaDaatHandleBack === 'function' ? !!window.__orLaDaatHandleBack() : false; } catch(e) { return false; } })();",
                        result -> {
                            if (!"true".equals(result)) {
                                finish();
                            }
                        }
                    );
                } else {
                    finish();
                }
            }
        });

        // Allow programmatic audio playback (e.g., Tehila greetings & auto-readouts) inside WebView
        if (this.bridge != null && this.bridge.getWebView() != null) {
            WebView webView = this.bridge.getWebView();
            WebSettings settings = webView.getSettings();
            if (settings != null) {
                settings.setMediaPlaybackRequiresUserGesture(false);
            }
        }
    }

    @SuppressWarnings("deprecation")
    private void applyLegacyBarColors(int color) {
        if (Build.VERSION.SDK_INT < 35 && getWindow() != null) {
            getWindow().setStatusBarColor(color);
            getWindow().setNavigationBarColor(color);
        }
    }
}
