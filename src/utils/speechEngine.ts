/**
 * Unified 3-Platform Real Microphone & English Speech Recognition Engine:
 * 1. Android Mobile / Tablet (Capacitor APK): Native Android `OrLaDaatSpeech` (SpeechRecognizer + runtime RECORD_AUDIO + dialog fallback)
 * 2. Windows Desktop (Electron .exe): Real PC Microphone (`getUserMedia`) + live VU level meter + self-playback + Windows SAPI (`SetInputToWaveFile`) + permanent disk-cached local Neural OpenAI Whisper (`Xenova/whisper-tiny.en`)
 * 3. Web Browser (Chrome / Edge / Firefox): Native Web Speech API + live `getUserMedia` level meter (with Whisper fallback on browsers without Web Speech)
 */

import { getNativeSpeechPlugin, type OrLaDaatSpeechPluginInterface } from './nativeSpeechBridge';

export interface SpeechListenResult {
  transcript: string;
  alternatives?: string[];
  confidence: number;
  engine?: 'android-native' | 'windows-sapi' | 'whisper-local' | 'web-speech';
  recordedAudioUrl?: string;
}

export interface SpeechListenOptions {
  accent?: 'en-US' | 'en-GB';
  expectedText?: string;
  onLevel?: (level: number) => void;
  onPartial?: (text: string) => void;
  onStatus?: (statusMsg: string) => void;
  onRecordedAudioUrl?: (url: string) => void;
}

interface ElectronDesktopBridge {
  platform?: string;
  isElectron?: boolean;
  recognizeWav?: (payload: {
    wavBase64: string;
    lang: string;
    expectedPhrases?: string[];
  }) => Promise<{
    ok: boolean;
    transcript?: string;
    alternatives?: string[];
    confidence?: number;
    reason?: string;
  }>;
  fetchModelCached?: (url: string) => Promise<{
    ok: boolean;
    status: number;
    contentType?: string;
    data?: Uint8Array;
  }>;
}

interface WebSpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult:
    | ((e: {
        results: ArrayLike<{ isFinal?: boolean } & ArrayLike<{ transcript: string; confidence: number }>>;
      }) => void)
    | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}

function getElectronBridge(): ElectronDesktopBridge | null {
  if (typeof window === 'undefined') return null;
  const b = (window as unknown as { orLaDaatDesktop?: ElectronDesktopBridge }).orLaDaatDesktop;
  return b?.isElectron ? b : null;
}

function getAndroidSpeechPlugin(): OrLaDaatSpeechPluginInterface | null {
  return getNativeSpeechPlugin();
}

function getWebSpeechCtor(): (new () => WebSpeechRecognitionLike) | null {
  if (typeof window === 'undefined') return null;
  // Never invoke broken Chromium webkitSpeechRecognition inside Electron desktop!
  if (getElectronBridge()) return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => WebSpeechRecognitionLike;
    webkitSpeechRecognition?: new () => WebSpeechRecognitionLike;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function getSpeechPlatformLabel(): string {
  if (getAndroidSpeechPlugin()) return 'מיקרופון Android (זיהוי דיבור מובנה)';
  if (getElectronBridge()) return 'מיקרופון מחשב Windows (זיהוי דיבור מקומי)';
  if (getWebSpeechCtor()) return 'מיקרופון דפדפן (Web Speech)';
  return 'מיקרופון מכשיר (זיהוי דיבור מקומי)';
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  if (getAndroidSpeechPlugin()) return true;
  if (getElectronBridge()) return true;
  if (getWebSpeechCtor()) return true;
  return Boolean(navigator.mediaDevices?.getUserMedia);
}

// =========================================================================
// PCM 16kHz CAPTURE + WAV ENCODER FOR WINDOWS ELECTRON & FALLBACK BROWSERS
// =========================================================================

function downsampleTo16k(input: Float32Array, inputSampleRate: number): Float32Array {
  if (inputSampleRate === 16000) return input;
  const ratio = inputSampleRate / 16000;
  const outLen = Math.max(1, Math.round(input.length / ratio));
  const out = new Float32Array(outLen);
  let outIdx = 0;
  let inPos = 0;
  while (outIdx < outLen) {
    const nextInPos = Math.min(input.length, Math.round((outIdx + 1) * ratio));
    let sum = 0;
    let count = 0;
    for (let i = inPos; i < nextInPos; i++) {
      sum += input[i];
      count++;
    }
    out[outIdx] = count > 0 ? sum / count : 0;
    outIdx++;
    inPos = nextInPos;
  }
  return out;
}

function encodeWav16kMono(samples: Float32Array): Uint8Array {
  const sampleRate = 16000;
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const writeStr = (off: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, samples.length * 2, true);
  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }
  return new Uint8Array(buffer);
}

function uint8ToBase64(bytes: Uint8Array): string {
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

// =========================================================================
// ON-DEVICE NEURAL WHISPER (Xenova/whisper-tiny.en) — ZERO-BLOAT LOCAL ENGINE
// =========================================================================

type WhisperPipeline = (
  audio: Float32Array,
  opts?: Record<string, unknown>
) => Promise<{ text?: string }>;

let cachedWhisperPromise: Promise<WhisperPipeline> | null = null;
let electronFetchPatched = false;

function ensureElectronCachedFetch() {
  const bridge = getElectronBridge();
  if (!bridge?.fetchModelCached || electronFetchPatched) return;
  electronFetchPatched = true;
  const origFetch = window.fetch.bind(window);
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const isModelHost =
      url.startsWith('https://huggingface.co/') ||
      url.startsWith('https://cdn-lfs.hf.co/') ||
      url.startsWith('https://cdn-lfs-us-1.hf.co/') ||
      (url.startsWith('https://cdn.jsdelivr.net/npm/onnxruntime-web') && !init?.method);
    if (isModelHost && (!init?.method || init.method === 'GET')) {
      try {
        const res = await bridge.fetchModelCached!(url);
        if (res?.ok && res.data) {
          const copy = new Uint8Array(res.data.byteLength);
          copy.set(res.data);
          return new Response(copy.buffer, {
            status: 200,
            headers: { 'content-type': res.contentType || 'application/octet-stream' },
          });
        }
      } catch {
        // fall through to normal fetch
      }
    }
    return origFetch(input, init);
  };
}

async function getWhisperPipeline(onStatus?: (msg: string) => void): Promise<WhisperPipeline> {
  if (cachedWhisperPromise) return cachedWhisperPromise;

  cachedWhisperPromise = (async () => {
    ensureElectronCachedFetch();
    onStatus?.('מכין מנוע זיהוי דיבור באנגלית למחשב (הכנה חד-פעמית)...');

    const cdnUrl = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.5.1/dist/transformers.min.js';
    const mod = (await import(/* @vite-ignore */ cdnUrl)) as {
      env: {
        allowLocalModels: boolean;
        useBrowserCache: boolean;
        backends?: { onnx?: { wasm?: { numThreads?: number; proxy?: boolean } } };
      };
      pipeline: (
        task: string,
        model: string,
        opts?: Record<string, unknown>
      ) => Promise<WhisperPipeline>;
    };

    mod.env.allowLocalModels = false;
    // On Electron file:// origin Cache API isn't supported; we use Electron disk cache via fetchModelCached!
    mod.env.useBrowserCache = !getElectronBridge() && typeof window !== 'undefined' && 'caches' in window;
    if (mod.env.backends?.onnx?.wasm) {
      mod.env.backends.onnx.wasm.numThreads = 1;
      mod.env.backends.onnx.wasm.proxy = false;
    }

    const pipe = await mod.pipeline('automatic-speech-recognition', 'Xenova/whisper-tiny.en', {
      dtype: 'q8',
      device: 'wasm',
      progress_callback: (info: { status?: string; progress?: number }) => {
        if (info?.status === 'progress' && typeof info.progress === 'number') {
          const pct = Math.min(99, Math.max(1, Math.round(info.progress)));
          onStatus?.(`מכין מנוע זיהוי דיבור באנגלית למחשב (חד-פעמי)... ${pct}%`);
        }
      },
    });
    return pipe;
  })().catch((err) => {
    cachedWhisperPromise = null;
    throw err;
  });

  return cachedWhisperPromise;
}

// =========================================================================
// MAIN CROSS-PLATFORM LISTEN FUNCTION
// =========================================================================

export function listenEnglishSpeech(
  accentOrOpts: 'en-US' | 'en-GB' | SpeechListenOptions = 'en-US',
  onResult: (res: SpeechListenResult) => void,
  onError: (msg: string) => void,
  onEnd?: () => void
): (abort?: boolean) => void {
  const opts: SpeechListenOptions =
    typeof accentOrOpts === 'string' ? { accent: accentOrOpts } : accentOrOpts || {};
  const accent = opts.accent || 'en-US';

  // -----------------------------------------------------------------------
  // PATH 1: ANDROID CAPACITOR NATIVE SpeechRecognizer (100% Real Mobile Mic!)
  // -----------------------------------------------------------------------
  const androidPlugin = getAndroidSpeechPlugin();
  if (androidPlugin) {
    let cancelled = false;
    const handles: { remove: () => void }[] = [];

    const cleanupListeners = () => {
      for (const h of handles) {
        try {
          h.remove();
        } catch {
          // ignore
        }
      }
      handles.length = 0;
    };

    (async () => {
      try {
        if (androidPlugin.addListener) {
          const h1 = await androidPlugin.addListener('speechRms', (ev) => {
            if (!cancelled && typeof ev.level === 'number') opts.onLevel?.(ev.level);
          });
          if (cancelled) {
            try { h1.remove(); } catch { /* ignore */ }
            return;
          }
          handles.push(h1);
          const h2 = await androidPlugin.addListener('speechPartial', (ev) => {
            if (!cancelled && typeof ev.text === 'string') opts.onPartial?.(ev.text);
          });
          if (cancelled) {
            try { h2.remove(); } catch { /* ignore */ }
            cleanupListeners();
            return;
          }
          handles.push(h2);
          const h3 = await androidPlugin.addListener('speechState', (ev) => {
            if (cancelled) return;
            if (ev.status === 'ready') opts.onStatus?.('🎙️ המיקרופון פתוח — אמרו את המשפט באנגלית!');
            else if (ev.status === 'processing') opts.onStatus?.('⏳ מזהה את ההגייה...');
          });
          if (cancelled) {
            try { h3.remove(); } catch { /* ignore */ }
            cleanupListeners();
            return;
          }
          handles.push(h3);
        }

        if (cancelled) {
          cleanupListeners();
          return;
        }

        opts.onStatus?.('🎙️ מפעיל מיקרופון...');
        const res = await androidPlugin.startListening({
          lang: accent,
          prompt: opts.expectedText ? `Say: ${opts.expectedText}` : 'Speak in English',
        });
        if (!cancelled && res?.transcript) {
          onResult({
            transcript: res.transcript.trim(),
            alternatives: Array.isArray(res.alternatives) ? res.alternatives : [res.transcript.trim()],
            confidence: res.confidence || 0.88,
            engine: 'android-native',
          });
        }
      } catch (err) {
        if (!cancelled) {
          const msg = err instanceof Error ? err.message : String(err || '');
          onError(msg || 'לא נשמע קול ברור — נסו לדבר קרוב וברור למיקרופון!');
        }
      } finally {
        cleanupListeners();
        opts.onLevel?.(0);
        if (!cancelled) onEnd?.();
      }
    })();

    return () => {
      cancelled = true;
      cleanupListeners();
      opts.onLevel?.(0);
      androidPlugin.stopListening().catch(() => {});
      onEnd?.();
    };
  }

  // -----------------------------------------------------------------------
  // PATH 2: WEB BROWSER NATIVE SpeechRecognition (Chrome / Edge on HTTPS)
  // -----------------------------------------------------------------------
  const WebCtor = getWebSpeechCtor();
  if (WebCtor) {
    let stopped = false;
    let levelStream: MediaStream | null = null;
    let levelCtx: AudioContext | null = null;
    let levelRaf = 0;

    const stopMeter = () => {
      if (levelRaf) cancelAnimationFrame(levelRaf);
      levelRaf = 0;
      levelStream?.getTracks().forEach((t) => t.stop());
      levelStream = null;
      levelCtx?.close().catch(() => {});
      levelCtx = null;
      opts.onLevel?.(0);
    };

    // Start lightweight mic level meter in parallel so child sees real audio bars!
    if (opts.onLevel && navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia({ audio: true })
        .then((stream) => {
          if (stopped) {
            stream.getTracks().forEach((t) => t.stop());
            return;
          }
          levelStream = stream;
          const AudioCtx =
            window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          levelCtx = new AudioCtx();
          const src = levelCtx.createMediaStreamSource(stream);
          const analyser = levelCtx.createAnalyser();
          analyser.fftSize = 256;
          src.connect(analyser);
          const data = new Uint8Array(analyser.frequencyBinCount);
          const tick = () => {
            if (stopped) return;
            analyser.getByteTimeDomainData(data);
            let sum = 0;
            for (let i = 0; i < data.length; i++) {
              const v = (data[i] - 128) / 128;
              sum += v * v;
            }
            const rms = Math.sqrt(sum / data.length);
            opts.onLevel?.(Math.min(1, rms * 5.2));
            levelRaf = requestAnimationFrame(tick);
          };
          tick();
        })
        .catch(() => {
          // SpeechRecognition still works even if meter stream fails
        });
    }

    try {
      const rec = new WebCtor();
      rec.lang = accent;
      rec.interimResults = true;
      rec.maxAlternatives = 5;

      let gotFinal = false;

      rec.onresult = (event) => {
        const resObj = event.results?.[event.results.length - 1];
        if (!resObj) return;
        const first = resObj[0];
        if (!first) return;
        if (!resObj.isFinal) {
          opts.onPartial?.(first.transcript.trim());
          return;
        }
        gotFinal = true;
        const alternatives: string[] = [];
        for (let i = 0; i < resObj.length; i++) {
          const t = resObj[i]?.transcript?.trim();
          if (t && !alternatives.includes(t)) alternatives.push(t);
        }
        onResult({
          transcript: first.transcript.trim(),
          alternatives,
          confidence: first.confidence || 0.88,
          engine: 'web-speech',
        });
      };

      rec.onerror = (event) => {
        if (stopped) return;
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          onError('יש לאשר גישה למיקרופון בדפדפן (בסמל המנעול בשורת הכתובת).');
        } else if (event.error === 'no-speech') {
          onError('לא נשמע קול — נסו לדבר קרוב וברור למיקרופון.');
        } else if (event.error === 'audio-capture') {
          onError('לא זוהה מיקרופון מחובר במחשב.');
        } else if (event.error !== 'aborted') {
          onError('לא הצלחנו לקלוט הפעם, אפשר לנסות שוב!');
        }
      };

      rec.onend = () => {
        stopMeter();
        if (!stopped) {
          stopped = true;
          if (!gotFinal) {
            // Let error handler message stand if already emitted
          }
          onEnd?.();
        }
      };

      opts.onStatus?.('🎙️ המיקרופון פתוח — דברו עכשיו באנגלית!');
      rec.start();
      return () => {
        stopped = true;
        stopMeter();
        try {
          rec.stop();
        } catch {
          // ignore
        }
        onEnd?.();
      };
    } catch {
      stopMeter();
      onError('שגיאה בהפעלת המיקרופון.');
      onEnd?.();
      return () => {};
    }
  }

  // -----------------------------------------------------------------------
  // PATH 3: WINDOWS ELECTRON DESKTOP (REAL PC MIC + SAPI + OFFLINE WHISPER!)
  // -----------------------------------------------------------------------
  if (!navigator.mediaDevices?.getUserMedia) {
    onError('המיקרופון אינו זמין במכשיר זה.');
    onEnd?.();
    return () => {};
  }

  let finished = false;
  let canceledByUnmount = false;
  let stream: MediaStream | null = null;
  let audioCtx: AudioContext | null = null;
  let processor: ScriptProcessorNode | null = null;
  let maxTimer: number | null = null;
  const chunks: Float32Array[] = [];
  let sampleRate = 48000;
  let peakRms = 0;
  let heardVoiceAt = 0;
  let lastVoiceAt = 0;

  const teardownAudio = () => {
    if (maxTimer) {
      window.clearTimeout(maxTimer);
      maxTimer = null;
    }
    if (processor) {
      processor.onaudioprocess = null;
      try {
        processor.disconnect();
      } catch {
        // ignore
      }
      processor = null;
    }
    stream?.getTracks().forEach((t) => t.stop());
    stream = null;
    audioCtx?.close().catch(() => {});
    audioCtx = null;
    opts.onLevel?.(0);
  };

  const processRecordedAudio = async () => {
    if (finished) return;
    finished = true;
    teardownAudio();
    if (canceledByUnmount) {
      onEnd?.();
      return;
    }

    const totalSamples = chunks.reduce((acc, c) => acc + c.length, 0);
    if (totalSamples < sampleRate * 0.2 || peakRms < 0.01) {
      onError(
        'המיקרופון במחשב לא קלט קול — ודאו שהמיקרופון מחובר, לא מושתק בהגדרות Windows, ודברו קרוב וברור אליו!'
      );
      onEnd?.();
      return;
    }

    const merged = new Float32Array(totalSamples);
    let offset = 0;
    for (const c of chunks) {
      merged.set(c, offset);
      offset += c.length;
    }

    const pcm16k = downsampleTo16k(merged, sampleRate);
    const wavBytes = encodeWav16kMono(pcm16k);
    const wavCopy = new Uint8Array(wavBytes.byteLength);
    wavCopy.set(wavBytes);
    const blob = new Blob([wavCopy.buffer], { type: 'audio/wav' });
    const recordedAudioUrl = URL.createObjectURL(blob);
    opts.onRecordedAudioUrl?.(recordedAudioUrl);

    const bridge = getElectronBridge();

    // Step 3A: Try instant offline Windows SAPI first when running in Windows Electron
    if (bridge?.recognizeWav) {
      opts.onStatus?.('⏳ מזהה את הדיבור באנגלית...');
      try {
        const expectedPhrases: string[] = [];
        if (opts.expectedText) {
          expectedPhrases.push(opts.expectedText);
          const words = opts.expectedText.split(/\s+/).filter((w) => w.length >= 2);
          if (words.length > 1) expectedPhrases.push(...words);
        }
        const sapiRes = await bridge.recognizeWav({
          wavBase64: uint8ToBase64(wavBytes),
          lang: accent,
          expectedPhrases,
        });
        if (canceledByUnmount) {
          URL.revokeObjectURL(recordedAudioUrl);
          return;
        }
        if (sapiRes?.ok && sapiRes.transcript && sapiRes.transcript.trim().length > 0) {
          const text = sapiRes.transcript.trim();
          onResult({
            transcript: text,
            alternatives: sapiRes.alternatives || [text],
            confidence: sapiRes.confidence || 0.85,
            engine: 'windows-sapi',
            recordedAudioUrl,
          });
          onEnd?.();
          return;
        }
      } catch {
        // seamlessly continue to local neural Whisper!
      }
    }

    if (canceledByUnmount) {
      URL.revokeObjectURL(recordedAudioUrl);
      return;
    }

    // Step 3B: Universal Neural OpenAI Whisper (works on 100% of Hebrew & English Windows PCs!)
    try {
      const transcriber = await getWhisperPipeline(opts.onStatus);
      if (canceledByUnmount) {
        URL.revokeObjectURL(recordedAudioUrl);
        return;
      }
      opts.onStatus?.('🧠 מנתח את ההגייה באנגלית...');
      const out = await transcriber(pcm16k);
      if (canceledByUnmount) {
        URL.revokeObjectURL(recordedAudioUrl);
        return;
      }
      const rawText = (out?.text || '')
        .replace(/\[.*?\]|\(.*?\)/g, '')
        .replace(/\s+/g, ' ')
        .trim();

      if (rawText && /[a-zA-Z]/.test(rawText)) {
        onResult({
          transcript: rawText,
          alternatives: [rawText],
          confidence: 0.9,
          engine: 'whisper-local',
          recordedAudioUrl,
        });
      } else {
        onError('קלטנו קול מהמיקרופון אך לא זוהתה מילה ברורה באנגלית — נסו לומר שוב לאט וברור!');
      }
    } catch {
      if (!canceledByUnmount) {
        onError(
          'הקלטנו את הקול שלך בהצלחה (אפשר לשמוע למטה!), אך מנוע הזיהוי זקוק לחיבור אינטרנט בהפעלה הראשונה להורדה חד-פעמית.'
        );
      }
    } finally {
      if (!canceledByUnmount) onEnd?.();
    }
  };

  (async () => {
    try {
      opts.onStatus?.('🎙️ פותח מיקרופון...');
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      if (finished || canceledByUnmount) {
        teardownAudio();
        return;
      }

      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      audioCtx = new AudioCtx();
      sampleRate = audioCtx.sampleRate || 48000;
      const source = audioCtx.createMediaStreamSource(stream);
      processor = audioCtx.createScriptProcessor(4096, 1, 1);

      opts.onStatus?.('🎙️ המיקרופון פעיל — אמרו עכשיו באנגלית! (או לחצו שוב לסיום)');

      processor.onaudioprocess = (ev) => {
        if (finished || canceledByUnmount) return;
        const input = ev.inputBuffer.getChannelData(0);
        const copy = new Float32Array(input.length);
        copy.set(input);
        chunks.push(copy);

        let sum = 0;
        for (let i = 0; i < input.length; i++) sum += input[i] * input[i];
        const rms = Math.sqrt(sum / input.length);
        if (rms > peakRms) peakRms = rms;
        opts.onLevel?.(Math.min(1, rms * 5.8));

        const now = Date.now();
        if (rms > 0.024) {
          if (!heardVoiceAt) heardVoiceAt = now;
          lastVoiceAt = now;
        } else if (heardVoiceAt && now - lastVoiceAt > 1150 && now - heardVoiceAt > 500) {
          // Child finished speaking — automatically finalize!
          void processRecordedAudio();
        }
      };

      // Connect through muted gain so no speaker feedback echo occurs!
      const silentGain = audioCtx.createGain();
      silentGain.gain.value = 0;
      source.connect(processor);
      processor.connect(silentGain);
      silentGain.connect(audioCtx.destination);

      // Safety auto-stop after 6.5 seconds
      maxTimer = window.setTimeout(() => {
        void processRecordedAudio();
      }, 6500);
    } catch (err) {
      teardownAudio();
      if (!canceledByUnmount) {
        const name = err instanceof Error ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          onError('הגישה למיקרופון נחסמה — יש לאשר גישה למיקרופון בהגדרות הפרטיות של Windows.');
        } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          onError('לא נמצא מיקרופון מחובר במחשב — חברו מיקרופון או אוזניות ונסו שוב.');
        } else {
          onError('שגיאה בהפעלת המיקרופון במחשב. בדקו את הגדרות השמע ונסו שוב.');
        }
        onEnd?.();
      }
    }
  })();

  // Calling stop(true) aborts without transcribing (used on unmount / next word);
  // calling stop() / stop(false) finalizes & recognizes whatever was spoken so far!
  return (abort = false) => {
    if (abort) {
      canceledByUnmount = true;
      finished = true;
      teardownAudio();
      return;
    }
    if (!finished) {
      if (chunks.length > 0 && peakRms >= 0.01) {
        void processRecordedAudio();
      } else {
        canceledByUnmount = true;
        finished = true;
        teardownAudio();
        onEnd?.();
      }
    }
  };
}
