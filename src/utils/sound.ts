/**
 * Pleasant synthesized Web Audio sound effects (zero external mp3 failures!)
 * + Precision English & Hebrew Speech Synthesis with:
 *   - Slower child-friendly defaults + configurable rates & device voices
 *   - Real timed pause on English fill-in-the-blank slots ("_____") so TTS NEVER spoils the answer!
 *   - Live reactive isSpeaking subscription + instant stopSpeaking() cancellation
 *   - Hebrew nikud/phonetic pronunciation fixes (for Tehila!)
 * + Web Speech Recognition for optional microphone speaking practice
 */

export interface SpeechRuntimeConfig {
  englishRate: number;
  hebrewRate: number;
  englishVoiceName: string;
  hebrewVoiceName: string;
}

let speechConfig: SpeechRuntimeConfig = {
  englishRate: 0.74,
  hebrewRate: 0.78,
  englishVoiceName: '',
  hebrewVoiceName: '',
};

let speechSessionId = 0;
let speakingNow = false;
const speakingListeners = new Set<(speaking: boolean) => void>();
const pendingSpeechTimers: number[] = [];

function clearPendingSpeechTimers(): void {
  while (pendingSpeechTimers.length > 0) {
    const id = pendingSpeechTimers.pop();
    if (id !== undefined) window.clearTimeout(id);
  }
}

function setSpeakingState(val: boolean): void {
  if (speakingNow === val) return;
  speakingNow = val;
  speakingListeners.forEach((fn) => fn(val));
}

export function isCurrentlySpeaking(): boolean {
  return speakingNow;
}

export function subscribeSpeaking(listener: (speaking: boolean) => void): () => void {
  speakingListeners.add(listener);
  listener(speakingNow);
  return () => {
    speakingListeners.delete(listener);
  };
}

export function configureSpeechSettings(partial: Partial<SpeechRuntimeConfig>): void {
  speechConfig = {
    ...speechConfig,
    ...(partial.englishRate !== undefined ? { englishRate: Math.max(0.45, Math.min(1.0, partial.englishRate)) } : {}),
    ...(partial.hebrewRate !== undefined ? { hebrewRate: Math.max(0.5, Math.min(1.0, partial.hebrewRate)) } : {}),
    ...(partial.englishVoiceName !== undefined ? { englishVoiceName: partial.englishVoiceName } : {}),
    ...(partial.hebrewVoiceName !== undefined ? { hebrewVoiceName: partial.hebrewVoiceName } : {}),
  };
}

export function getAvailableVoices(langPrefix: 'en' | 'he'): { name: string; lang: string }[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  try {
    const voices = window.speechSynthesis.getVoices();
    return voices
      .filter((v) => {
        const l = v.lang.toLowerCase();
        return langPrefix === 'he' ? l.startsWith('he') || l.startsWith('iw') : l.startsWith('en');
      })
      .map((v) => ({ name: v.name, lang: v.lang }));
  } catch {
    return [];
  }
}

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctor) {
      audioCtx = new Ctor();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  startOffset: number,
  duration: number,
  type: OscillatorType = 'sine',
  volume = 0.12
) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playSound(
  effect: 'correct' | 'gentle-try' | 'hint' | 'celebrate' | 'click' | 'coin' | 'pop' | 'magic',
  enabled: boolean
): void {
  if (!enabled) return;
  try {
    switch (effect) {
      case 'correct':
        playTone(523.25, 0, 0.16, 'triangle', 0.13);
        playTone(659.25, 0.09, 0.18, 'triangle', 0.13);
        playTone(783.99, 0.18, 0.28, 'sine', 0.14);
        break;
      case 'gentle-try':
        playTone(392.0, 0, 0.18, 'sine', 0.09);
        playTone(349.23, 0.14, 0.24, 'sine', 0.08);
        break;
      case 'hint':
        playTone(587.33, 0, 0.15, 'sine', 0.09);
        playTone(739.99, 0.1, 0.18, 'sine', 0.08);
        break;
      case 'coin':
        playTone(987.77, 0, 0.09, 'sine', 0.1);
        playTone(1318.51, 0.07, 0.2, 'sine', 0.11);
        break;
      case 'celebrate':
        playTone(523.25, 0, 0.14, 'triangle', 0.13);
        playTone(659.25, 0.11, 0.14, 'triangle', 0.13);
        playTone(783.99, 0.22, 0.14, 'triangle', 0.13);
        playTone(1046.5, 0.34, 0.45, 'sine', 0.15);
        break;
      case 'pop':
        playTone(460, 0, 0.07, 'sine', 0.1);
        playTone(690, 0.04, 0.09, 'triangle', 0.09);
        break;
      case 'magic':
        playTone(587.33, 0, 0.12, 'sine', 0.09);
        playTone(783.99, 0.08, 0.14, 'sine', 0.1);
        playTone(1046.5, 0.16, 0.16, 'triangle', 0.11);
        playTone(1318.51, 0.25, 0.28, 'sine', 0.1);
        break;
      case 'click':
        playTone(440, 0, 0.05, 'sine', 0.05);
        break;
    }
  } catch {
    // AudioContext may be blocked before user gesture
  }
}

export function stopSpeaking(): void {
  speechSessionId++;
  clearPendingSpeechTimers();
  setSpeakingState(false);
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}

interface SpeechStep {
  type: 'speak' | 'blank-pause';
  text?: string;
  pauseMs?: number;
}

/**
 * Child-friendly English pronunciation:
 * - Normal speed defaults to 0.74, slow turtle mode uses ~0.46
 * - Whenever text contains a fill-in-the-blank ("___" / "_____"), it SKIPS the missing word
 *   and inserts a clear ~750ms–950ms timed pause (+ subtle soft cue) so the child hears the exact gap
 *   WITHOUT ever spoiling the missing answer!
 * - Tracks live speaking state so "⏹️ עצור הקראה" works instantly everywhere!
 */
export function speakEnglish(text: string, accent: 'en-US' | 'en-GB' = 'en-US', slow = false): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  try {
    const clean = text
      .replace(/\p{Extended_Pictographic}/gu, '')
      .replace(/→/g, ' , ')
      .replace(/\s*—\s*/g, ', ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!clean) return false;

    stopSpeaking();
    const mySession = speechSessionId;

    const baseRate = speechConfig.englishRate || 0.74;
    const rate = slow ? Math.max(0.36, Math.min(0.48, baseRate * 0.6)) : baseRate;
    const blankPauseMs = slow ? 1100 : 850;

    // Build sequential speech + blank-pause steps
    const steps: SpeechStep[] = [];
    const hasBlank = /__+/.test(clean);

    if (hasBlank) {
      const parts = clean.split(/(__+)/);
      for (const part of parts) {
        if (!part) continue;
        if (/^__+$/.test(part)) {
          steps.push({ type: 'blank-pause', pauseMs: blankPauseMs });
        } else {
          const t = part.replace(/^[,.\s]+|[\s]+$/g, '').trim();
          if (t && /[a-zA-Z0-9]/.test(t)) {
            steps.push({ type: 'speak', text: t });
          }
        }
      }
    } else if (slow && clean.split(' ').length >= 5) {
      const chunks = clean
        .split(/([,.;!?])|\s+(?=(?:and|but|or|because|with|in|on|at|to|for)\b)/i)
        .filter((c) => c && c.trim().length > 0);
      for (const chunk of chunks) {
        const t = chunk.trim();
        if (t && !/^[,.;!?]$/.test(t)) {
          steps.push({ type: 'speak', text: t });
        }
      }
    } else {
      steps.push({ type: 'speak', text: clean });
    }

    if (steps.length === 0) return false;

    const voices = window.speechSynthesis.getVoices();
    const chosenVoice =
      (speechConfig.englishVoiceName
        ? voices.find((v) => v.name === speechConfig.englishVoiceName)
        : undefined) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(accent.toLowerCase()) && /google|natural|aria|jenny|samantha|daniel/i.test(v.name)) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(accent.toLowerCase())) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('en'));

    setSpeakingState(true);

    const runStep = (idx: number) => {
      if (mySession !== speechSessionId) return;
      if (idx >= steps.length) {
        setSpeakingState(false);
        return;
      }
      const step = steps[idx];
      if (step.type === 'blank-pause') {
        const tid = window.setTimeout(() => runStep(idx + 1), step.pauseMs || blankPauseMs);
        pendingSpeechTimers.push(tid);
        return;
      }
      const utter = new SpeechSynthesisUtterance(step.text || '');
      utter.lang = accent;
      utter.rate = rate;
      utter.pitch = 1.0;
      if (chosenVoice) utter.voice = chosenVoice;
      utter.onend = () => {
        if (mySession !== speechSessionId) return;
        runStep(idx + 1);
      };
      utter.onerror = () => {
        if (mySession !== speechSessionId) return;
        setSpeakingState(false);
      };
      window.speechSynthesis.speak(utter);
    };

    runStep(0);
    return true;
  } catch {
    setSpeakingState(false);
    return false;
  }
}

/**
 * Precision Hebrew TTS preprocessor — fixes Android & Windows Hebrew mispronunciations!
 */
const SINGLE_LETTER_SPOKEN: Record<string, string> = {
  א: 'אָלֶף',
  ב: 'בֵּת',
  ג: 'גִּימֶל',
  ד: 'דָּאלֶת',
  ה: 'הֵיי',
  ו: 'וָאו',
  ז: 'זַיִן',
  ח: 'חֵת',
  ט: 'טֵת',
  י: 'יוֹד',
  כ: 'כַּף',
  ל: 'לָאמֶד',
  מ: 'מֵם',
  נ: 'נוּן',
  ס: 'סָאמֶךְ',
  ע: 'עַיִן',
  פ: 'פֵּיי',
  צ: 'צָאדִי',
  ק: 'קוֹף',
  ר: 'רֵישׁ',
  ש: 'שִׁין',
  ת: 'תָּאו',
  ך: 'כַּף סוֹפִית',
  ם: 'מֵם סוֹפִית',
  ן: 'נוּן סוֹפִית',
  ף: 'פֵּיי סוֹפִית',
  ץ: 'צָאדִי סוֹפִית',
};

const HEBREW_TTS_FIXES: [RegExp, string][] = [
  [/א[׳']\s*[–-]\s*ת[׳']/g, 'מֵאָלֶף עַד תָּאו'],
  [/האות\s+בית\b/g, 'הָאוֹת בֵּת'],
  [/האות\s+דלת\b/g, 'הָאוֹת דָּאלֶת'],
  [/האות\s+הא\b/g, 'הָאוֹת הֵיי'],
  [/האות\s+וו\b/g, 'הָאוֹת וָאו'],
  [/האות\s+חית\b/g, 'הָאוֹת חֵת'],
  [/האות\s+טית\b/g, 'הָאוֹת טֵת'],
  [/האות\s+למד\b/g, 'הָאוֹת לָאמֶד'],
  [/האות\s+סמך\b/g, 'הָאוֹת סָאמֶךְ'],
  [/האות\s+פא\b/g, 'הָאוֹת פֵּיי'],
  [/האות\s+צדי\b/g, 'הָאוֹת צָאדִי'],
  [/האות\s+תו\b/g, 'הָאוֹת תָּאו'],
  [/(^|[\s"״(])ספר(?=[\s"״.,!?)]|$)/g, '$1סֵפֶר'],
  [/(^|[\s"״(])חלה(?=[\s"״.,!?)]|$)/g, '$1חַלָּה'],
  [/(^|[\s"״(])פרח(?=[\s"״.,!?)]|$)/g, '$1פֶּרַח'],
  [/(^|[\s"״(])שבת(?=[\s"״.,!?)]|$)/g, '$1שַׁבָּת'],
  [/(^|[\s"״(])דג(?=[\s"״.,!?)]|$)/g, '$1דָּג'],
  [/(^|[\s"״(])גן(?=[\s"״.,!?)]|$)/g, '$1גַּן'],
  [/(^|[\s"״(])נר(?=[\s"״.,!?)]|$)/g, '$1נֵר'],
  [/(^|[\s"״(])לב(?=[\s"״.,!?)]|$)/g, '$1לֵב'],
  [/(^|[\s"״(])עץ(?=[\s"״.,!?)]|$)/g, '$1עֵץ'],
  [/(^|[\s"״(])מלך(?=[\s"״.,!?)]|$)/g, '$1מֶלֶךְ'],
  [/(^|[\s"״(])כלב(?=[\s"״.,!?)]|$)/g, '$1כֶּלֶב'],
  [/(^|[\s"״(])תהילה(?=[\s"״.,!?)]|$)/g, '$1תְּהִילָּה'],
  [/(^|[\s"״(])אליאב(?=[\s"״.,!?)]|$)/g, '$1אֱלִיאָב'],
  [/(^|[\s"״(])הודיה(?=[\s"״.,!?)]|$)/g, '$1הוֹדָיָה'],
  [/\s*\+\s*/g, ' וְעוֹד '],
  [/\s*=\s*/g, ' שָׁוֶה '],
  [/[→←↓↑•·|]/g, ', '],
  [/\s*—\s*/g, ', '],
  [/["״]/g, ''],
];

export function prepareHebrewForTTS(raw: string): string {
  let clean = raw.replace(/\p{Extended_Pictographic}/gu, '').replace(/\uFE0F/g, '').trim();
  if (!clean) return '';

  const bare = clean.replace(/[\u0591-\u05C7]/g, '');
  if (clean.length === 1 && SINGLE_LETTER_SPOKEN[clean]) {
    return `הָאוֹת ${SINGLE_LETTER_SPOKEN[clean]}`;
  }
  if (bare.length === 1 && clean.length > 1) {
    return clean;
  }

  clean = clean.replace(/א[׳']\s*[–-]\s*ת[׳']/g, 'מֵאָלֶף עַד תָּאו');
  clean = clean.replace(/([א-ת])[׳']/g, (_m: string, ch: string) => SINGLE_LETTER_SPOKEN[ch] || ch);
  for (const [pattern, replacement] of HEBREW_TTS_FIXES) {
    clean = clean.replace(pattern, replacement);
  }
  return clean.replace(/\s+/g, ' ').trim();
}

/** Speak clear, accurate, child-paced Hebrew audio (with reactive speaking state for instant stop!) */
export function speakHebrew(text: string, slow = false): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  try {
    const clean = prepareHebrewForTTS(text);
    if (!clean) return false;
    stopSpeaking();
    const mySession = speechSessionId;
    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = 'he-IL';
    const baseRate = speechConfig.hebrewRate || 0.78;
    utter.rate = slow ? Math.max(0.45, Math.min(0.58, baseRate * 0.7)) : baseRate;
    utter.pitch = 1.03;

    const voices = window.speechSynthesis.getVoices();
    const preferred =
      (speechConfig.hebrewVoiceName
        ? voices.find((v) => v.name === speechConfig.hebrewVoiceName)
        : undefined) ||
      voices.find((v) => (v.lang.toLowerCase().startsWith('he') || v.lang.toLowerCase().startsWith('iw')) && /google|hila|avri|carmit|natural/i.test(v.name)) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('he')) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('iw'));
    if (preferred) utter.voice = preferred;

    setSpeakingState(true);
    utter.onend = () => {
      if (mySession === speechSessionId) setSpeakingState(false);
    };
    utter.onerror = () => {
      if (mySession === speechSessionId) setSpeakingState(false);
    };
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    setSpeakingState(false);
    return false;
  }
}

export interface SpeechListenResult {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string; confidence: number }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function listenEnglishSpeech(
  accent: 'en-US' | 'en-GB' = 'en-US',
  onResult: (res: SpeechListenResult) => void,
  onError: (msg: string) => void,
  onEnd?: () => void
): () => void {
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
  if (!Ctor) {
    onError('זיהוי דיבור במיקרופון אינו נתמך במכשיר זה — אפשר להאזין ולתרגל בקול!');
    onEnd?.();
    return () => {};
  }

  try {
    const rec = new Ctor();
    rec.lang = accent;
    rec.interimResults = false;
    rec.maxAlternatives = 3;

    rec.onresult = (event) => {
      const first = event.results?.[0]?.[0];
      if (first) {
        onResult({ transcript: first.transcript.trim(), confidence: first.confidence || 0.85 });
      }
    };

    rec.onerror = (event) => {
      if (event.error === 'not-allowed') {
        onError('יש לאשר גישה למיקרופון בהגדרות המכשיר או הדפדפן.');
      } else if (event.error === 'no-speech') {
        onError('לא נשמע קול — נסו לדבר קרוב וברור למיקרופון.');
      } else {
        onError('לא הצלחנו לקלוט הפעם, אפשר לנסות שוב!');
      }
    };

    rec.onend = () => {
      onEnd?.();
    };

    rec.start();
    return () => {
      try {
        rec.stop();
      } catch {
        // ignore
      }
    };
  } catch {
    onError('שגיאה בהפעלת המיקרופון.');
    onEnd?.();
    return () => {};
  }
}

/** Fuzzy English speech matcher (forgiving of punctuation, case & tiny recognition quirks) */
export function compareSpokenEnglish(spoken: string, expected: string): { match: boolean; similarity: number } {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9\s']/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  const a = norm(spoken);
  const b = norm(expected);
  if (!a || !b) return { match: false, similarity: 0 };
  if (a === b || a.includes(b) || b.includes(a)) return { match: true, similarity: 1 };

  const wordsA = a.split(' ');
  const wordsB = b.split(' ');
  let matchedWords = 0;
  for (const wb of wordsB) {
    if (wordsA.some((wa) => wa === wb || levenshtein(wa, wb) <= 1)) {
      matchedWords++;
    }
  }
  const sim = matchedWords / wordsB.length;
  return { match: sim >= 0.72, similarity: sim };
}

function levenshtein(a: string, b: string): number {
  const dp: number[][] = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  for (let i = 0; i <= a.length; i++) dp[i][0] = i;
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[a.length][b.length];
}
