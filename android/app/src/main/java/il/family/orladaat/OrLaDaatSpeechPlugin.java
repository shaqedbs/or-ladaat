package il.family.orladaat;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;

import androidx.activity.result.ActivityResult;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.util.ArrayList;

@CapacitorPlugin(
    name = "OrLaDaatSpeech",
    permissions = {
        @Permission(strings = { Manifest.permission.RECORD_AUDIO }, alias = "microphone")
    }
)
public class OrLaDaatSpeechPlugin extends Plugin {
    private SpeechRecognizer recognizer;
    private PluginCall activeCall;

    @PluginMethod
    public void isAvailable(PluginCall call) {
        boolean serviceAvailable = SpeechRecognizer.isRecognitionAvailable(getContext());
        Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        PackageManager pm = getContext().getPackageManager();
        boolean intentAvailable = !pm.queryIntentActivities(intent, 0).isEmpty();

        JSObject ret = new JSObject();
        ret.put("available", serviceAvailable || intentAvailable);
        ret.put("serviceAvailable", serviceAvailable);
        ret.put("intentAvailable", intentAvailable);
        call.resolve(ret);
    }

    @PluginMethod
    public void startListening(PluginCall call) {
        if (getPermissionState("microphone") != PermissionState.GRANTED) {
            requestPermissionForAlias("microphone", call, "microphonePermsCallback");
            return;
        }
        beginListeningInternal(call);
    }

    @PermissionCallback
    private void microphonePermsCallback(PluginCall call) {
        if (getPermissionState("microphone") == PermissionState.GRANTED) {
            beginListeningInternal(call);
        } else {
            call.reject("יש לאשר גישה למיקרופון בהגדרות הטלפון כדי לתרגל דיבור באנגלית.");
        }
    }

    private void beginListeningInternal(PluginCall call) {
        final String lang = call.getString("lang", "en-US");
        final String prompt = call.getString("prompt", "Speak in English");
        final boolean forceIntent = Boolean.TRUE.equals(call.getBoolean("useDialog", false));

        if (!forceIntent && SpeechRecognizer.isRecognitionAvailable(getContext())) {
            getActivity().runOnUiThread(() -> {
                cleanupRecognizer();
                activeCall = call;

                try {
                    recognizer = SpeechRecognizer.createSpeechRecognizer(getContext());
                    recognizer.setRecognitionListener(new RecognitionListener() {
                        @Override
                        public void onReadyForSpeech(Bundle params) {
                            JSObject ev = new JSObject();
                            ev.put("status", "ready");
                            notifyListeners("speechState", ev);
                        }

                        @Override
                        public void onBeginningOfSpeech() {
                            JSObject ev = new JSObject();
                            ev.put("status", "speaking");
                            notifyListeners("speechState", ev);
                        }

                        @Override
                        public void onRmsChanged(float rmsdB) {
                            // Normalize Android RMS dB (-2..12) to 0..1
                            float level = Math.max(0f, Math.min(1f, (rmsdB + 2f) / 12f));
                            JSObject ev = new JSObject();
                            ev.put("level", level);
                            notifyListeners("speechRms", ev);
                        }

                        @Override
                        public void onBufferReceived(byte[] buffer) {}

                        @Override
                        public void onEndOfSpeech() {
                            JSObject ev = new JSObject();
                            ev.put("status", "processing");
                            notifyListeners("speechState", ev);
                        }

                        @Override
                        public void onError(int error) {
                            PluginCall pending = activeCall;
                            activeCall = null;
                            cleanupRecognizer();
                            if (pending == null) return;

                            // On certain ROMs (Samsung/Xiaomi), background client error works smoothly via system dialog fallback!
                            if (error == SpeechRecognizer.ERROR_CLIENT || error == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS) {
                                launchDialogFallback(pending, lang, prompt);
                                return;
                            }

                            String msg;
                            if (error == SpeechRecognizer.ERROR_NO_MATCH || error == SpeechRecognizer.ERROR_SPEECH_TIMEOUT) {
                                msg = "לא נשמע קול ברור — נסו לדבר קרוב וברור למיקרופון!";
                            } else if (error == SpeechRecognizer.ERROR_NETWORK || error == SpeechRecognizer.ERROR_NETWORK_TIMEOUT) {
                                msg = "זיהוי הדיבור בטלפון זקוק לחיבור אינטרנט (או חבילת אנגלית לאופליין בהגדרות Google).";
                            } else if (error == SpeechRecognizer.ERROR_AUDIO) {
                                msg = "שגיאה בקליטת המיקרופון — בדקו שאפליקציה אחרת לא תופסת את המיקרופון.";
                            } else {
                                msg = "לא הצלחנו לזהות הפעם, אפשר לנסות שוב!";
                            }
                            pending.reject(msg);
                        }

                        @Override
                        public void onResults(Bundle results) {
                            PluginCall pending = activeCall;
                            activeCall = null;
                            cleanupRecognizer();
                            if (pending == null) return;

                            ArrayList<String> matches = results != null
                                ? results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                                : null;
                            float[] scores = results != null
                                ? results.getFloatArray(SpeechRecognizer.CONFIDENCE_SCORES)
                                : null;

                            if (matches == null || matches.isEmpty()) {
                                pending.reject("לא נשמע קול ברור — נסו לדבר קרוב וברור למיקרופון!");
                                return;
                            }

                            JSArray altArr = new JSArray();
                            for (String m : matches) altArr.put(m);

                            JSObject ret = new JSObject();
                            ret.put("transcript", matches.get(0));
                            ret.put("alternatives", altArr);
                            ret.put("confidence", (scores != null && scores.length > 0 && scores[0] > 0) ? scores[0] : 0.88f);
                            pending.resolve(ret);
                        }

                        @Override
                        public void onPartialResults(Bundle partialResults) {
                            ArrayList<String> partial = partialResults != null
                                ? partialResults.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                                : null;
                            if (partial != null && !partial.isEmpty()) {
                                JSObject ev = new JSObject();
                                ev.put("text", partial.get(0));
                                notifyListeners("speechPartial", ev);
                            }
                        }

                        @Override
                        public void onEvent(int eventType, Bundle params) {}
                    });

                    Intent intent = buildRecognizerIntent(lang, prompt);
                    recognizer.startListening(intent);
                } catch (Exception ex) {
                    activeCall = null;
                    cleanupRecognizer();
                    launchDialogFallback(call, lang, prompt);
                }
            });
        } else {
            launchDialogFallback(call, lang, prompt);
        }
    }

    private Intent buildRecognizerIntent(String lang, String prompt) {
        Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, lang);
        intent.putExtra(RecognizerIntent.EXTRA_ONLY_RETURN_LANGUAGE_PREFERENCE, false);
        intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
        intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 5);
        intent.putExtra(RecognizerIntent.EXTRA_PROMPT, prompt);
        intent.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 1500L);
        return intent;
    }

    private void launchDialogFallback(PluginCall call, String lang, String prompt) {
        try {
            Intent intent = buildRecognizerIntent(lang, prompt);
            startActivityForResult(call, intent, "handleSpeechDialogResult");
        } catch (Exception ex) {
            call.reject("שירות זיהוי הדיבור של Google אינו מופעל במכשיר זה.");
        }
    }

    @ActivityCallback
    private void handleSpeechDialogResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result.getResultCode() == Activity.RESULT_OK && result.getData() != null) {
            ArrayList<String> matches = result.getData().getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
            if (matches != null && !matches.isEmpty()) {
                JSArray altArr = new JSArray();
                for (String m : matches) altArr.put(m);
                JSObject ret = new JSObject();
                ret.put("transcript", matches.get(0));
                ret.put("alternatives", altArr);
                ret.put("confidence", 0.9f);
                call.resolve(ret);
                return;
            }
        }
        call.reject("לא נקלט דיבור — אפשר לנסות שוב!");
    }

    @PluginMethod
    public void stopListening(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            if (recognizer != null) {
                try {
                    recognizer.stopListening();
                } catch (Exception ignored) {}
            }
            call.resolve();
        });
    }

    private void cleanupRecognizer() {
        if (recognizer != null) {
            try {
                recognizer.destroy();
            } catch (Exception ignored) {}
            recognizer = null;
        }
    }

    @Override
    protected void handleOnDestroy() {
        if (getActivity() != null) {
            getActivity().runOnUiThread(this::cleanupRecognizer);
        }
        super.handleOnDestroy();
    }
}
