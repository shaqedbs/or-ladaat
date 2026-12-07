package il.family.orladaat;

import android.Manifest;
import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.media.PlaybackParams;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;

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

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

@CapacitorPlugin(
    name = "OrLaDaatSpeech",
    permissions = {
        @Permission(strings = { Manifest.permission.RECORD_AUDIO }, alias = "microphone")
    }
)
public class OrLaDaatSpeechPlugin extends Plugin {
    private static final String GOOGLE_TTS_PACKAGE = "com.google.android.tts";

    // Speech Recognition (STT)
    private SpeechRecognizer recognizer;
    private PluginCall activeListenCall;

    // Native Text-To-Speech (TTS) + MediaPlayer Fallback
    private final Object ttsLock = new Object();
    private TextToSpeech tts;
    private volatile boolean ttsReady = false;
    private volatile boolean ttsInitAttempted = false;
    private volatile String activeTtsEngine = "";
    private CountDownLatch ttsInitLatch = new CountDownLatch(1);

    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private final ExecutorService ttsExecutor = Executors.newSingleThreadExecutor();
    private final AtomicInteger speakGeneration = new AtomicInteger(0);

    private volatile PluginCall activeSpeakCall;
    private volatile String activeUtteranceId;
    private volatile boolean activeUtteranceStarted = false;
    private volatile boolean activeFallbackStarted = false;
    private Runnable activeStartWatchdog;
    private Runnable activeDoneWatchdog;

    private final Object playerLock = new Object();
    private MediaPlayer fallbackPlayer;
    private CountDownLatch activeFallbackLatch;

    private AudioFocusRequest audioFocusRequest;

    @Override
    public void load() {
        super.load();
        initTtsEngine(true);
    }

    // =========================================================================
    // NATIVE ANDROID TEXT-TO-SPEECH (TTS) — FIXES SILENT WEBVIEW ON TABLETS!
    // =========================================================================

    private boolean isPackageInstalled(String packageName) {
        try {
            getContext().getPackageManager().getPackageInfo(packageName, 0);
            return true;
        } catch (Exception ignored) {
            return false;
        }
    }

    private void initTtsEngine(boolean preferGoogle) {
        synchronized (ttsLock) {
            if (tts != null) {
                try {
                    tts.stop();
                    tts.shutdown();
                } catch (Exception ignored) {}
                tts = null;
            }
            ttsReady = false;
            ttsInitAttempted = true;
            ttsInitLatch = new CountDownLatch(1);
        }

        final Context appCtx = getContext().getApplicationContext();
        final boolean tryGoogle = preferGoogle && isPackageInstalled(GOOGLE_TTS_PACKAGE);

        TextToSpeech.OnInitListener listener = status -> {
            if (status == TextToSpeech.SUCCESS) {
                synchronized (ttsLock) {
                    if (tts != null) {
                        configureTtsAudioRouting(tts);
                        attachTtsListener(tts);
                        String engine = tryGoogle ? GOOGLE_TTS_PACKAGE : tts.getDefaultEngine();
                        activeTtsEngine = engine != null ? engine : "system";
                        ttsReady = true;
                    }
                    ttsInitLatch.countDown();
                }
            } else if (tryGoogle) {
                // Google TTS failed to bind — automatically retry with tablet's default engine!
                initTtsEngine(false);
            } else {
                synchronized (ttsLock) {
                    ttsReady = false;
                    activeTtsEngine = "";
                    ttsInitLatch.countDown();
                }
            }
        };

        try {
            TextToSpeech created = tryGoogle
                ? new TextToSpeech(appCtx, listener, GOOGLE_TTS_PACKAGE)
                : new TextToSpeech(appCtx, listener);
            synchronized (ttsLock) {
                tts = created;
            }
        } catch (Exception ex) {
            if (tryGoogle) {
                initTtsEngine(false);
            } else {
                synchronized (ttsLock) {
                    ttsReady = false;
                    ttsInitLatch.countDown();
                }
            }
        }
    }

    private void configureTtsAudioRouting(TextToSpeech engine) {
        try {
            AudioAttributes attrs = new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_MEDIA)
                .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                .build();
            engine.setAudioAttributes(attrs);
        } catch (Exception ignored) {}
    }

    private void attachTtsListener(TextToSpeech engine) {
        engine.setOnUtteranceProgressListener(new UtteranceProgressListener() {
            @Override
            public void onStart(String utteranceId) {
                if (utteranceId != null && utteranceId.equals(activeUtteranceId)) {
                    activeUtteranceStarted = true;
                    cancelStartWatchdog();
                }
            }

            @Override
            public void onDone(String utteranceId) {
                if (utteranceId != null && utteranceId.equals(activeUtteranceId)) {
                    resolveSpeakCall(utteranceId, true, false, false, null);
                }
            }

            @Override
            public void onError(String utteranceId) {
                handleTtsError(utteranceId, -1);
            }

            @Override
            public void onError(String utteranceId, int errorCode) {
                handleTtsError(utteranceId, errorCode);
            }

            @Override
            public void onStop(String utteranceId, boolean interrupted) {
                if (utteranceId != null && utteranceId.equals(activeUtteranceId)) {
                    resolveSpeakCall(utteranceId, false, true, false, null);
                }
            }
        });
    }

    private void handleTtsError(String utteranceId, int errorCode) {
        PluginCall pending;
        synchronized (ttsLock) {
            if (utteranceId == null || !utteranceId.equals(activeUtteranceId)) return;
            if (activeFallbackStarted) return;
            activeFallbackStarted = true;
            pending = activeSpeakCall;
        }
        if (pending == null) return;
        String text = pending.getString("text", "");
        String lang = pending.getString("lang", "he-IL");
        float rate = pending.getFloat("rate", 0.8f);
        float pitch = pending.getFloat("pitch", 1.0f);
        String voiceGender = pending.getString("voiceGender", "female");
        int gen = speakGeneration.get();
        cancelWatchdogs();
        ttsExecutor.execute(() -> playOnlineTtsFallback(pending, utteranceId, gen, text, lang, rate, pitch, voiceGender));
    }

    private void cancelStartWatchdog() {
        mainHandler.post(() -> {
            if (activeStartWatchdog != null) {
                mainHandler.removeCallbacks(activeStartWatchdog);
                activeStartWatchdog = null;
            }
        });
    }

    private void cancelWatchdogs() {
        mainHandler.post(() -> {
            if (activeStartWatchdog != null) {
                mainHandler.removeCallbacks(activeStartWatchdog);
                activeStartWatchdog = null;
            }
            if (activeDoneWatchdog != null) {
                mainHandler.removeCallbacks(activeDoneWatchdog);
                activeDoneWatchdog = null;
            }
        });
    }

    private void requestMediaAudioFocus() {
        try {
            AudioManager am = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
            if (am == null) return;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                AudioAttributes attrs = new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                    .build();
                audioFocusRequest = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
                    .setAudioAttributes(attrs)
                    .setAcceptsDelayedFocusGain(false)
                    .build();
                am.requestAudioFocus(audioFocusRequest);
            } else {
                am.requestAudioFocus(null, AudioManager.STREAM_MUSIC, AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK);
            }
        } catch (Exception ignored) {}
    }

    private void abandonMediaAudioFocus() {
        try {
            AudioManager am = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
            if (am == null) return;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                if (audioFocusRequest != null) {
                    am.abandonAudioFocusRequest(audioFocusRequest);
                    audioFocusRequest = null;
                }
            } else {
                am.abandonAudioFocus(null);
            }
        } catch (Exception ignored) {}
    }

    private void resolveSpeakCall(String utteranceId, boolean ok, boolean stopped, boolean usedFallback, String errorMsg) {
        cancelWatchdogs();
        PluginCall callToResolve = null;
        synchronized (ttsLock) {
            if (utteranceId == null || utteranceId.equals(activeUtteranceId)) {
                callToResolve = activeSpeakCall;
                activeSpeakCall = null;
                activeUtteranceId = null;
                activeUtteranceStarted = false;
                activeFallbackStarted = false;
            }
        }
        abandonMediaAudioFocus();
        if (callToResolve != null) {
            JSObject ret = new JSObject();
            ret.put("ok", ok);
            ret.put("stopped", stopped);
            ret.put("usedFallback", usedFallback);
            ret.put("engine", usedFallback ? "cloud-mp3-fallback" : activeTtsEngine);
            if (errorMsg != null) ret.put("error", errorMsg);
            callToResolve.resolve(ret);
        }
    }

    private void stopFallbackPlayer() {
        synchronized (playerLock) {
            if (activeFallbackLatch != null) {
                activeFallbackLatch.countDown();
                activeFallbackLatch = null;
            }
            if (fallbackPlayer != null) {
                try {
                    if (fallbackPlayer.isPlaying()) fallbackPlayer.stop();
                } catch (Exception ignored) {}
                try {
                    fallbackPlayer.reset();
                    fallbackPlayer.release();
                } catch (Exception ignored) {}
                fallbackPlayer = null;
            }
        }
    }

    private void stopActiveSpeechInternal() {
        speakGeneration.incrementAndGet();
        cancelWatchdogs();
        synchronized (ttsLock) {
            if (tts != null) {
                try {
                    tts.stop();
                } catch (Exception ignored) {}
            }
        }
        stopFallbackPlayer();
        resolveSpeakCall(null, false, true, false, null);
    }

    private boolean isHebrewLang(String lang) {
        if (lang == null) return false;
        String l = lang.toLowerCase(Locale.ROOT);
        return l.startsWith("he") || l.startsWith("iw");
    }

    private boolean isLocaleSupportedOnEngine(TextToSpeech engine, boolean hebrew, String langTag) {
        if (engine == null) return false;
        try {
            if (hebrew) {
                int r1 = engine.isLanguageAvailable(new Locale("he", "IL"));
                int r2 = engine.isLanguageAvailable(new Locale("iw", "IL"));
                int r3 = engine.isLanguageAvailable(new Locale("he"));
                if (r1 >= TextToSpeech.LANG_AVAILABLE || r2 >= TextToSpeech.LANG_AVAILABLE || r3 >= TextToSpeech.LANG_AVAILABLE) {
                    return true;
                }
            } else {
                Locale loc = "en-GB".equalsIgnoreCase(langTag) ? Locale.UK : Locale.US;
                int r1 = engine.isLanguageAvailable(loc);
                int r2 = engine.isLanguageAvailable(Locale.ENGLISH);
                if (r1 >= TextToSpeech.LANG_AVAILABLE || r2 >= TextToSpeech.LANG_AVAILABLE) {
                    return true;
                }
            }
            Set<Voice> voices = engine.getVoices();
            if (voices != null) {
                for (Voice v : voices) {
                    if (v == null || v.getLocale() == null) continue;
                    String vl = v.getLocale().getLanguage().toLowerCase(Locale.ROOT);
                    if (hebrew ? (vl.equals("he") || vl.equals("iw")) : vl.equals("en")) {
                        Set<String> feats = v.getFeatures();
                        boolean notInstalled = feats != null && feats.contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED);
                        if (!notInstalled) return true;
                    }
                }
            }
        } catch (Exception ignored) {}
        return false;
    }

    // Google Android TTS he-IL naming convention:
    //   hea = Female, heb = Male, hec = Female, hed = Male, hee = Female
    //   Wavenet/Standard A,C = Female; B,D = Male
    private boolean looksLikeMaleVoice(String nameLower) {
        if (nameLower == null || nameLower.isEmpty()) return false;
        if (nameLower.contains("female")) return false;
        return nameLower.contains("male")
            || nameLower.contains("-heb-")
            || nameLower.contains("-hed-")
            || nameLower.contains("wavenet-b")
            || nameLower.contains("wavenet-d")
            || nameLower.contains("standard-b")
            || nameLower.contains("standard-d")
            || nameLower.contains("-iom-")
            || nameLower.contains("-iol-")
            || nameLower.contains("-tpd-")
            || nameLower.contains("-gbb-")
            || nameLower.contains("-gbd-")
            || nameLower.contains("avri")
            || nameLower.contains("asaf")
            || nameLower.contains("daniel")
            || nameLower.contains("david")
            || nameLower.contains("mark")
            || nameLower.contains("george")
            || nameLower.contains("ryan")
            || nameLower.contains("chris")
            || nameLower.contains("guy");
    }

    private boolean looksLikeFemaleVoice(String nameLower) {
        if (nameLower == null || nameLower.isEmpty()) return false;
        return nameLower.contains("female")
            || nameLower.contains("-hea-")
            || nameLower.contains("-hec-")
            || nameLower.contains("-hee-")
            || nameLower.contains("wavenet-a")
            || nameLower.contains("wavenet-c")
            || nameLower.contains("standard-a")
            || nameLower.contains("standard-c")
            || nameLower.contains("-sfg-")
            || nameLower.contains("-tpf-")
            || nameLower.contains("-tpc-")
            || nameLower.contains("-iob-")
            || nameLower.contains("-gba-")
            || nameLower.contains("-gbc-")
            || nameLower.contains("hila")
            || nameLower.contains("carmit")
            || nameLower.contains("sara")
            || nameLower.contains("aviva")
            || nameLower.contains("aria")
            || nameLower.contains("jenny")
            || nameLower.contains("samantha")
            || nameLower.contains("hazel")
            || nameLower.contains("susan")
            || nameLower.contains("zira");
    }

    private static class VoicePickResult {
        boolean ready;
        boolean matchedRequestedGender;
        boolean chosenIsMale;
        boolean chosenIsFemale;
    }

    private VoicePickResult selectBestVoiceForLang(
        TextToSpeech engine,
        String langTag,
        String preferredVoiceName,
        String voiceGender,
        int voiceStyle
    ) {
        VoicePickResult result = new VoicePickResult();
        boolean hebrew = isHebrewLang(langTag);
        Locale targetLocale = hebrew
            ? new Locale("he", "IL")
            : ("en-GB".equalsIgnoreCase(langTag) ? Locale.UK : Locale.US);

        try {
            Set<Voice> voices = engine.getVoices();
            if (voices != null && !voices.isEmpty()) {
                Voice exactPreferred = null;
                List<Voice> genderLocal = new ArrayList<>();
                List<Voice> genderAny = new ArrayList<>();
                List<Voice> countryLocal = new ArrayList<>();
                List<Voice> anyLocal = new ArrayList<>();
                List<Voice> anyMatch = new ArrayList<>();

                boolean wantMale = "male".equalsIgnoreCase(voiceGender);
                boolean wantFemale = "female".equalsIgnoreCase(voiceGender);

                for (Voice v : voices) {
                    if (v == null || v.getLocale() == null) continue;
                    Set<String> feats = v.getFeatures();
                    if (feats != null && feats.contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)) {
                        continue;
                    }
                    String vl = v.getLocale().getLanguage().toLowerCase(Locale.ROOT);
                    boolean langMatches = hebrew ? (vl.equals("he") || vl.equals("iw")) : vl.equals("en");
                    if (!langMatches) continue;

                    if (preferredVoiceName != null && !preferredVoiceName.isEmpty() && preferredVoiceName.equals(v.getName())) {
                        exactPreferred = v;
                        break;
                    }
                    String nl = v.getName() != null ? v.getName().toLowerCase(Locale.ROOT) : "";
                    boolean isLocal = !v.isNetworkConnectionRequired();
                    boolean countryMatches = targetLocale.getCountry().equalsIgnoreCase(v.getLocale().getCountry());
                    boolean isM = looksLikeMaleVoice(nl);
                    boolean isF = looksLikeFemaleVoice(nl);
                    boolean genderOk = (wantMale && isM) || (wantFemale && isF);

                    if (genderOk && isLocal && (hebrew || countryMatches)) {
                        genderLocal.add(v);
                    } else if (genderOk) {
                        genderAny.add(v);
                    }
                    if (isLocal && countryMatches) {
                        countryLocal.add(v);
                    } else if (isLocal) {
                        anyLocal.add(v);
                    }
                    anyMatch.add(v);
                }

                Voice chosen = exactPreferred;
                boolean pickedFromGenderPool = false;
                if (chosen == null) {
                    List<Voice> pool;
                    if (!genderLocal.isEmpty()) {
                        pool = genderLocal;
                        pickedFromGenderPool = true;
                    } else if (!genderAny.isEmpty()) {
                        pool = genderAny;
                        pickedFromGenderPool = true;
                    } else if (!countryLocal.isEmpty()) {
                        pool = countryLocal;
                    } else if (!anyLocal.isEmpty()) {
                        pool = anyLocal;
                    } else {
                        pool = anyMatch;
                    }
                    if (!pool.isEmpty()) {
                        pool.sort((a, b) -> {
                            int q = Integer.compare(b.getQuality(), a.getQuality());
                            if (q != 0) return q;
                            return String.valueOf(a.getName()).compareTo(String.valueOf(b.getName()));
                        });
                        int idx = Math.abs(voiceStyle) % pool.size();
                        chosen = pool.get(idx);
                    }
                }

                if (chosen != null) {
                    int setRes = engine.setVoice(chosen);
                    if (setRes == TextToSpeech.SUCCESS) {
                        String cName = chosen.getName() != null ? chosen.getName().toLowerCase(Locale.ROOT) : "";
                        result.ready = true;
                        result.chosenIsMale = looksLikeMaleVoice(cName);
                        result.chosenIsFemale = looksLikeFemaleVoice(cName);
                        result.matchedRequestedGender = pickedFromGenderPool
                            || (wantMale && result.chosenIsMale)
                            || (wantFemale && result.chosenIsFemale);
                        return result;
                    }
                }
            }
        } catch (Exception ignored) {}

        // Fallback to setLanguage
        try {
            if (hebrew) {
                int r1 = engine.setLanguage(new Locale("he", "IL"));
                if (r1 >= TextToSpeech.LANG_AVAILABLE) { result.ready = true; return result; }
                int r2 = engine.setLanguage(new Locale("iw", "IL"));
                if (r2 >= TextToSpeech.LANG_AVAILABLE) { result.ready = true; return result; }
                int r3 = engine.setLanguage(new Locale("he"));
                result.ready = r3 >= TextToSpeech.LANG_AVAILABLE;
                return result;
            } else {
                int r1 = engine.setLanguage(targetLocale);
                if (r1 >= TextToSpeech.LANG_AVAILABLE) { result.ready = true; return result; }
                int r2 = engine.setLanguage(Locale.ENGLISH);
                result.ready = r2 >= TextToSpeech.LANG_AVAILABLE;
                return result;
            }
        } catch (Exception ignored) {
            return result;
        }
    }

    @PluginMethod
    public void speakText(PluginCall call) {
        final String text = call.getString("text", "").trim();
        final String lang = call.getString("lang", "he-IL");
        final float rate = Math.max(0.35f, Math.min(1.4f, call.getFloat("rate", 0.78f)));
        final float rawPitch = Math.max(0.55f, Math.min(1.48f, call.getFloat("pitch", 1.0f)));
        final String voiceName = call.getString("voiceName", "");
        final String voiceGender = call.getString("voiceGender", "female");
        final int voiceStyle = call.getInt("voiceStyle", 0);

        if (text.isEmpty()) {
            JSObject ret = new JSObject();
            ret.put("ok", false);
            call.resolve(ret);
            return;
        }

        stopActiveSpeechInternal();
        final int myGen = speakGeneration.incrementAndGet();
        final String myUtteranceId = "orladaat-" + UUID.randomUUID().toString();

        synchronized (ttsLock) {
            activeSpeakCall = call;
            activeUtteranceId = myUtteranceId;
            activeUtteranceStarted = false;
            activeFallbackStarted = false;
        }

        ttsExecutor.execute(() -> {
            if (myGen != speakGeneration.get()) return;

            if (!ttsInitAttempted) {
                initTtsEngine(true);
            }
            if (!ttsReady) {
                try {
                    ttsInitLatch.await(2500, TimeUnit.MILLISECONDS);
                } catch (InterruptedException ignored) {}
            }
            if (myGen != speakGeneration.get()) return;

            requestMediaAudioFocus();

            boolean nativeStarted = false;
            synchronized (ttsLock) {
                if (ttsReady && tts != null) {
                    VoicePickResult pick = selectBestVoiceForLang(tts, lang, voiceName, voiceGender, voiceStyle);
                    if (pick.ready) {
                        configureTtsAudioRouting(tts);
                        float effectivePitch = rawPitch;
                        boolean wantMale = "male".equalsIgnoreCase(voiceGender);
                        boolean wantFemale = "female".equalsIgnoreCase(voiceGender);
                        // Smart gender pitch compensation when device lacks a native voice of the requested gender!
                        if (!pick.matchedRequestedGender) {
                            if (wantMale && !pick.chosenIsMale) {
                                effectivePitch = Math.max(0.56f, Math.min(0.88f, rawPitch * 0.78f));
                            } else if (wantFemale && pick.chosenIsMale) {
                                effectivePitch = Math.max(1.12f, Math.min(1.46f, rawPitch * 1.24f));
                            }
                        }
                        tts.setSpeechRate(rate);
                        tts.setPitch(effectivePitch);
                        Bundle params = new Bundle();
                        params.putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME, 1.0f);
                        params.putInt(TextToSpeech.Engine.KEY_PARAM_STREAM, AudioManager.STREAM_MUSIC);
                        int res = tts.speak(text, TextToSpeech.QUEUE_FLUSH, params, myUtteranceId);
                        if (res == TextToSpeech.SUCCESS) {
                            nativeStarted = true;
                        }
                    }
                }
            }

            if (nativeStarted) {
                // Safety watchdog: if a broken tablet TTS service never starts speaking within 1.8s,
                // automatically switch to our native MediaPlayer MP3 fallback!
                final Runnable startGuard = () -> {
                    synchronized (ttsLock) {
                        if (myGen != speakGeneration.get() || activeUtteranceStarted || activeFallbackStarted) return;
                        activeFallbackStarted = true;
                        if (tts != null) {
                            try { tts.stop(); } catch (Exception ignored) {}
                        }
                    }
                    ttsExecutor.execute(() -> playOnlineTtsFallback(call, myUtteranceId, myGen, text, lang, rate, rawPitch, voiceGender));
                };
                activeStartWatchdog = startGuard;
                mainHandler.postDelayed(startGuard, 1800);

                // Generous completion guard so a missing onDone never locks speaking state forever
                long maxMs = Math.max(12000L, text.length() * 200L);
                final Runnable doneGuard = () -> {
                    if (myGen == speakGeneration.get() && myUtteranceId.equals(activeUtteranceId)) {
                        resolveSpeakCall(myUtteranceId, true, false, false, null);
                    }
                };
                activeDoneWatchdog = doneGuard;
                mainHandler.postDelayed(doneGuard, maxMs);
            } else {
                // Native TTS unavailable or missing language pack -> play directly via MediaPlayer MP3 fallback!
                playOnlineTtsFallback(call, myUtteranceId, myGen, text, lang, rate, rawPitch, voiceGender);
            }
        });
    }

    private List<String> splitForCloudTts(String text) {
        List<String> chunks = new ArrayList<>();
        String trimmed = text.trim();
        if (trimmed.length() <= 170) {
            chunks.add(trimmed);
            return chunks;
        }
        String[] words = trimmed.split("\\s+");
        StringBuilder cur = new StringBuilder();
        for (String w : words) {
            if (cur.length() + w.length() + 1 > 170 && cur.length() > 0) {
                chunks.add(cur.toString().trim());
                cur.setLength(0);
            }
            if (cur.length() > 0) cur.append(' ');
            cur.append(w);
        }
        if (cur.length() > 0) chunks.add(cur.toString().trim());
        return chunks;
    }

    private void playOnlineTtsFallback(
        PluginCall call,
        String utteranceId,
        int myGen,
        String text,
        String lang,
        float rate,
        float pitch,
        String voiceGender
    ) {
        if (myGen != speakGeneration.get()) return;
        cancelWatchdogs();

        String tl = isHebrewLang(lang) ? "he" : ("en-GB".equalsIgnoreCase(lang) ? "en-GB" : "en");
        List<String> chunks = splitForCloudTts(text);
        File cacheFile = new File(getContext().getCacheDir(), "orladaat_tts_fallback.mp3");

        try {
            for (String chunk : chunks) {
                if (myGen != speakGeneration.get()) return;
                String encoded = URLEncoder.encode(chunk, "UTF-8");
                String urlStr = "https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=" + tl + "&q=" + encoded;

                HttpURLConnection conn = (HttpURLConnection) new URL(urlStr).openConnection();
                conn.setRequestMethod("GET");
                conn.setConnectTimeout(6000);
                conn.setReadTimeout(8000);
                conn.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36");
                conn.setRequestProperty("Accept", "audio/mpeg,*/*");

                int code = conn.getResponseCode();
                if (code != 200) {
                    conn.disconnect();
                    resolveSpeakCall(utteranceId, false, false, true, "HTTP " + code);
                    return;
                }

                try (InputStream in = conn.getInputStream(); FileOutputStream out = new FileOutputStream(cacheFile)) {
                    byte[] buf = new byte[4096];
                    int n;
                    while ((n = in.read(buf)) > 0) {
                        if (myGen != speakGeneration.get()) {
                            conn.disconnect();
                            return;
                        }
                        out.write(buf, 0, n);
                    }
                } finally {
                    conn.disconnect();
                }

                if (myGen != speakGeneration.get()) return;

                CountDownLatch doneLatch = new CountDownLatch(1);
                final boolean[] playOk = { false };

                MediaPlayer mp = new MediaPlayer();
                mp.setAudioAttributes(
                    new AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_MEDIA)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                        .build()
                );
                mp.setDataSource(cacheFile.getAbsolutePath());
                mp.setVolume(1.0f, 1.0f);
                mp.setOnCompletionListener(m -> {
                    playOk[0] = true;
                    doneLatch.countDown();
                });
                mp.setOnErrorListener((m, what, extra) -> {
                    playOk[0] = false;
                    doneLatch.countDown();
                    return true;
                });
                mp.prepare();

                synchronized (playerLock) {
                    if (myGen != speakGeneration.get()) {
                        mp.release();
                        return;
                    }
                    stopFallbackPlayer();
                    fallbackPlayer = mp;
                    activeFallbackLatch = doneLatch;
                    // Apply child-friendly playback speed AND distinct gender/character pitch AFTER verifying generation
                    try {
                        float clampedSpeed = Math.max(0.65f, Math.min(1.25f, rate + 0.12f));
                        boolean wantMale = "male".equalsIgnoreCase(voiceGender);
                        // Google translate TTS base voice is female -> lower pitch clearly when male voice is chosen!
                        float fbPitch = wantMale
                            ? Math.max(0.68f, Math.min(0.90f, pitch * 0.80f))
                            : Math.max(0.88f, Math.min(1.26f, pitch));
                        PlaybackParams pp = mp.getPlaybackParams();
                        pp.setSpeed(clampedSpeed);
                        pp.setPitch(fbPitch);
                        mp.setPlaybackParams(pp);
                    } catch (Exception ignored) {}
                    try {
                        if (!mp.isPlaying()) mp.start();
                    } catch (Exception startEx) {
                        stopFallbackPlayer();
                        throw startEx;
                    }
                }
                doneLatch.await(20, TimeUnit.SECONDS);
                stopFallbackPlayer();

                if (!playOk[0] && myGen == speakGeneration.get()) {
                    resolveSpeakCall(utteranceId, false, false, true, "MediaPlayer playback failed");
                    return;
                }
            }

            if (myGen == speakGeneration.get()) {
                resolveSpeakCall(utteranceId, true, false, true, null);
            }
        } catch (Exception ex) {
            stopFallbackPlayer();
            if (myGen == speakGeneration.get()) {
                resolveSpeakCall(utteranceId, false, false, true, ex.getMessage());
            }
        }
    }

    @PluginMethod
    public void stopSpeaking(PluginCall call) {
        stopActiveSpeechInternal();
        call.resolve();
    }

    @PluginMethod
    public void getTtsStatus(PluginCall call) {
        ttsExecutor.execute(() -> {
            if (!ttsInitAttempted) {
                initTtsEngine(true);
            }
            if (!ttsReady) {
                try {
                    ttsInitLatch.await(1500, TimeUnit.MILLISECONDS);
                } catch (InterruptedException ignored) {}
            }

            boolean heOk = false;
            boolean enOk = false;
            int heCount = 0;
            int enCount = 0;
            int heFemaleCount = 0;
            int heMaleCount = 0;
            int enFemaleCount = 0;
            int enMaleCount = 0;
            JSArray voicesArr = new JSArray();

            synchronized (ttsLock) {
                if (ttsReady && tts != null) {
                    heOk = isLocaleSupportedOnEngine(tts, true, "he-IL");
                    enOk = isLocaleSupportedOnEngine(tts, false, "en-US");
                    try {
                        Set<Voice> voices = tts.getVoices();
                        if (voices != null) {
                            for (Voice v : voices) {
                                if (v == null || v.getLocale() == null) continue;
                                Set<String> feats = v.getFeatures();
                                if (feats != null && feats.contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)) continue;
                                String vl = v.getLocale().getLanguage().toLowerCase(Locale.ROOT);
                                String nl = v.getName() != null ? v.getName().toLowerCase(Locale.ROOT) : "";
                                if (vl.equals("he") || vl.equals("iw")) {
                                    heCount++;
                                    if (looksLikeFemaleVoice(nl)) heFemaleCount++;
                                    else if (looksLikeMaleVoice(nl)) heMaleCount++;
                                    JSObject vo = new JSObject();
                                    vo.put("name", v.getName());
                                    vo.put("lang", v.getLocale().toLanguageTag());
                                    vo.put("local", !v.isNetworkConnectionRequired());
                                    voicesArr.put(vo);
                                } else if (vl.equals("en")) {
                                    enCount++;
                                    if (looksLikeFemaleVoice(nl)) enFemaleCount++;
                                    else if (looksLikeMaleVoice(nl)) enMaleCount++;
                                    if (enCount <= 12) {
                                        JSObject vo = new JSObject();
                                        vo.put("name", v.getName());
                                        vo.put("lang", v.getLocale().toLanguageTag());
                                        vo.put("local", !v.isNetworkConnectionRequired());
                                        voicesArr.put(vo);
                                    }
                                }
                            }
                        }
                    } catch (Exception ignored) {}
                }
            }

            int volumePct = 100;
            boolean muted = false;
            try {
                AudioManager am = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
                if (am != null) {
                    int cur = am.getStreamVolume(AudioManager.STREAM_MUSIC);
                    int max = Math.max(1, am.getStreamMaxVolume(AudioManager.STREAM_MUSIC));
                    volumePct = Math.round((cur * 100f) / max);
                    muted = cur == 0;
                }
            } catch (Exception ignored) {}

            JSObject ret = new JSObject();
            ret.put("ready", ttsReady);
            ret.put("engine", activeTtsEngine);
            ret.put("hebrewSupported", heOk);
            ret.put("englishSupported", enOk);
            ret.put("hebrewVoiceCount", heCount);
            ret.put("englishVoiceCount", enCount);
            ret.put("hebrewFemaleCount", heFemaleCount);
            ret.put("hebrewMaleCount", heMaleCount);
            ret.put("englishFemaleCount", enFemaleCount);
            ret.put("englishMaleCount", enMaleCount);
            ret.put("mediaVolumePct", volumePct);
            ret.put("mediaMuted", muted);
            ret.put("voices", voicesArr);
            call.resolve(ret);
        });
    }

    @PluginMethod
    public void openTtsSettings(PluginCall call) {
        try {
            Intent intent = new Intent("com.android.settings.TTS_SETTINGS");
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            JSObject ret = new JSObject();
            ret.put("opened", true);
            call.resolve(ret);
        } catch (Exception ex) {
            try {
                Intent installIntent = new Intent(TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA);
                installIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(installIntent);
                JSObject ret = new JSObject();
                ret.put("opened", true);
                call.resolve(ret);
            } catch (Exception ex2) {
                call.reject("לא ניתן לפתוח את הגדרות הקול אוטומטית — היכנסו להגדרות המכשיר ← נגישות / שפה ← טקסט לדיבור.");
            }
        }
    }

    // =========================================================================
    // NATIVE ANDROID SPEECH RECOGNITION (MICROPHONE STT)
    // =========================================================================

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
        // Stop any active TTS readout before turning on the microphone!
        stopActiveSpeechInternal();

        final String lang = call.getString("lang", "en-US");
        final String prompt = call.getString("prompt", "Speak in English");
        final boolean forceIntent = Boolean.TRUE.equals(call.getBoolean("useDialog", false));

        if (!forceIntent && SpeechRecognizer.isRecognitionAvailable(getContext())) {
            getActivity().runOnUiThread(() -> {
                cleanupRecognizer();
                activeListenCall = call;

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
                            PluginCall pending = activeListenCall;
                            activeListenCall = null;
                            cleanupRecognizer();
                            if (pending == null) return;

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
                            PluginCall pending = activeListenCall;
                            activeListenCall = null;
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
                    activeListenCall = null;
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
                try {
                    recognizer.cancel();
                    recognizer.destroy();
                } catch (Exception ignored) {}
                recognizer = null;
            }
            if (activeListenCall != null) {
                PluginCall stale = activeListenCall;
                activeListenCall = null;
                try {
                    JSObject ret = new JSObject();
                    ret.put("stopped", true);
                    stale.resolve(ret);
                } catch (Exception ignored) {}
            }
            call.resolve();
        });
    }

    @PluginMethod
    public void exitApp(PluginCall call) {
        stopActiveSpeechInternal();
        call.resolve();
        Activity activity = getActivity();
        if (activity != null) {
            activity.runOnUiThread(() -> {
                try {
                    activity.finishAffinity();
                } catch (Exception ignored) {
                    activity.finish();
                }
            });
        }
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
        stopActiveSpeechInternal();
        synchronized (ttsLock) {
            if (tts != null) {
                try {
                    tts.shutdown();
                } catch (Exception ignored) {}
                tts = null;
            }
        }
        ttsExecutor.shutdownNow();
        if (getActivity() != null) {
            getActivity().runOnUiThread(this::cleanupRecognizer);
        }
        super.handleOnDestroy();
    }
}
