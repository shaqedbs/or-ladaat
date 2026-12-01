import { stripNikud } from './hebrew';

/**
 * Pleasant synthesized Web Audio sound effects (zero external mp3 failures!)
 * + Web Speech API English & Hebrew pronunciation (normal & slow speed)
 * + Web Speech Recognition for optional microphone speaking practice
 */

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
  effect: 'correct' | 'gentle-try' | 'hint' | 'celebrate' | 'click' | 'coin',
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
      case 'click':
        playTone(440, 0, 0.05, 'sine', 0.05);
        break;
    }
  } catch {
    // AudioContext may be blocked before user gesture
  }
}

export function stopSpeaking(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}

export function speakEnglish(text: string, accent: 'en-US' | 'en-GB' = 'en-US', slow = false): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = accent;
    utter.rate = slow ? 0.65 : 0.92;
    utter.pitch = 1.02;
    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find((v) => v.lang.toLowerCase().startsWith(accent.toLowerCase())) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('en'));
    if (preferred) utter.voice = preferred;
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    return false;
  }
}

/** Speak clear, warm Hebrew audio (automatically strips nikud so TTS pronounces naturally!) */
export function speakHebrew(text: string, slow = false): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  try {
    const clean = stripNikud(text).replace(/\p{Extended_Pictographic}/gu, '').trim();
    if (!clean) return false;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = 'he-IL';
    utter.rate = slow ? 0.72 : 0.9;
    utter.pitch = 1.06;
    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find((v) => v.lang.toLowerCase().startsWith('he')) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('iw'));
    if (preferred) utter.voice = preferred;
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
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
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}
