package il.family.orladaat;

import android.media.AudioManager;
import android.os.Bundle;
import android.webkit.WebSettings;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(OrLaDaatSpeechPlugin.class);
        super.onCreate(savedInstanceState);

        // Route hardware volume keys to Media stream (used by TTS & sound effects)
        setVolumeControlStream(AudioManager.STREAM_MUSIC);

        // Allow programmatic audio playback (e.g., Tehila greetings & auto-readouts) inside WebView
        if (this.bridge != null && this.bridge.getWebView() != null) {
            WebView webView = this.bridge.getWebView();
            WebSettings settings = webView.getSettings();
            if (settings != null) {
                settings.setMediaPlaybackRequiresUserGesture(false);
            }
        }
    }
}
