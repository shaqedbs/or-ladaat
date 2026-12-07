/**
 * Pleasant synthesized Web Audio sound effects (zero external mp3 failures!)
 * + 3-Layer Precision English & Hebrew Speech Synthesis:
 *   1. Android APK (Capacitor): Native Android `TextToSpeech` (USAGE_MEDIA / STREAM_MUSIC,
 *      Google/Samsung engine auto-selection, he/iw voice matching) + automatic native
 *      MediaPlayer MP3 fallback when a tablet lacks offline Hebrew/English voice packs!
 *   2. Windows Desktop (Electron) & Modern Browsers: Web Speech API (`window.speechSynthesis`)
 *      with paused-queue recovery (`resume()`) + voice selection.
 *   3. Web Fallback: Automatic `<audio>` MP3 speech fallback if a browser/WebView lacks
 *      `speechSynthesis` or fails silently!
 *   - Real timed pause on English fill-in-the-blank slots ("_____") so TTS NEVER spoils the answer!
 *   - Live reactive isSpeaking subscription + instant stopSpeaking() cancellation everywhere!
 *   - Hebrew nikud/phonetic pronunciation fixes (for Tehila!)
 */

import type { ChildId, ExternalTtsProvider, VoiceProfileId } from '../types';
import { prepareAccurateHebrewForTTS } from './hebrewSpeechDict';
import { getNativeSpeechPlugin } from './nativeSpeechBridge';

export interface VoiceProfileDef {
  id: VoiceProfileId;
  gender: 'female' | 'male';
  styleIndex: 0 | 1 | 2;
  nameHe: string;
  descHe: string;
  emoji: string;
  pitchHe: number;
  pitchEn: number;
  rateMult: number;
  googleCloudHe: string;
  googleCloudEn: string;
  openAiVoice: string;
}

/**
 * 6 Distinct Curated Narrator Voices — 3 Female + 3 Male!
 * Strictly separates Male vs Female system/Android voices (fixed Google he-IL codes:
 * hea/hec/hee = Female; heb/hed = Male!) AND applies distinct pitch + pacing character
 * with automatic pitch compensation when a device only has one local Hebrew voice.
 */
export const VOICE_PROFILES: VoiceProfileDef[] = [
  {
    id: 'female-warm',
    gender: 'female',
    styleIndex: 0,
    nameHe: 'יעל — מורה חמה וברורה',
    descHe: 'קול נשי טבעי, מאוזן וברור ללימוד יומיומי',
    emoji: '👩‍🏫',
    pitchHe: 1.02,
    pitchEn: 1.02,
    rateMult: 1.0,
    googleCloudHe: 'he-IL-Wavenet-A',
    googleCloudEn: 'en-US-Neural2-F',
    openAiVoice: 'nova',
  },
  {
    id: 'female-cheerful',
    gender: 'female',
    styleIndex: 1,
    nameHe: 'נועה — קול שמח וקצבי',
    descHe: 'קול נשי גבוה, שמח ואנרגטי — נהדר לתהילה ולהודיה!',
    emoji: '🌸',
    pitchHe: 1.24,
    pitchEn: 1.2,
    rateMult: 1.12,
    googleCloudHe: 'he-IL-Wavenet-C',
    googleCloudEn: 'en-US-Neural2-C',
    openAiVoice: 'shimmer',
  },
  {
    id: 'female-calm',
    gender: 'female',
    styleIndex: 2,
    nameHe: 'תמר — קול רך, רגוע ואיטי',
    descHe: 'קול נשי רך, רגוע ואיטי יותר להסברים ואנגלית',
    emoji: '🕊️',
    pitchHe: 0.89,
    pitchEn: 0.9,
    rateMult: 0.82,
    googleCloudHe: 'he-IL-Standard-A',
    googleCloudEn: 'en-US-Neural2-E',
    openAiVoice: 'coral',
  },
  {
    id: 'male-teacher',
    gender: 'male',
    styleIndex: 0,
    nameHe: 'דניאל — מורה ברור ומאוזן',
    descHe: 'קול גברי צלול, רגיל וידידותי להסברים ושאלות',
    emoji: '👨‍🏫',
    pitchHe: 0.96,
    pitchEn: 0.96,
    rateMult: 1.0,
    googleCloudHe: 'he-IL-Wavenet-B',
    googleCloudEn: 'en-US-Neural2-D',
    openAiVoice: 'echo',
  },
  {
    id: 'male-energetic',
    gender: 'male',
    styleIndex: 1,
    nameHe: 'איתמר — קול נמרץ וקצבי',
    descHe: 'קול גברי צעיר, מהיר ומעודד — נהדר לאליאב ולמשימות!',
    emoji: '🚀',
    pitchHe: 1.12,
    pitchEn: 1.1,
    rateMult: 1.14,
    googleCloudHe: 'he-IL-Wavenet-D',
    googleCloudEn: 'en-US-Neural2-J',
    openAiVoice: 'ash',
  },
  {
    id: 'male-storyteller',
    gender: 'male',
    styleIndex: 2,
    nameHe: 'יונתן — קול עמוק ואיטי',
    descHe: 'קול גברי עמוק, איטי וברור במיוחד לסיפורים והסברים',
    emoji: '📖',
    pitchHe: 0.74,
    pitchEn: 0.76,
    rateMult: 0.82,
    googleCloudHe: 'he-IL-Standard-B',
    googleCloudEn: 'en-US-Neural2-A',
    openAiVoice: 'onyx',
  },
];

export function getVoiceProfileDef(id?: VoiceProfileId): VoiceProfileDef {
  return VOICE_PROFILES.find((v) => v.id === id) || VOICE_PROFILES[0];
}

export function getDefaultVoiceForChild(childId: ChildId): VoiceProfileId {
  if (childId === 'eliav') return 'male-energetic';
  if (childId === 'tehila') return 'female-cheerful';
  return 'female-warm';
}

/**
 * Accurately classifies Android/Windows/macOS/Web TTS voice names by gender!
 * Google he-IL standard: hea/hec/hee & Wavenet-A/C = FEMALE; heb/hed & Wavenet-B/D = MALE.
 */
export function classifyVoiceGender(voiceName: string): 'male' | 'female' | 'unknown' {
  const n = (voiceName || '').toLowerCase();
  if (!n) return 'unknown';
  const femaleRe =
    /(female|-hea-|-hec-|-hee-|wavenet-a|wavenet-c|standard-a|standard-c|-sfg-|-tpf-|-tpc-|-iob-|-gba-|-gbc-|\b(hila|carmit|sara|aviva|zira|aria|jenny|samantha|hazel|susan)\b)/i;
  const maleRe =
    /(-heb-|-hed-|wavenet-b|wavenet-d|standard-b|standard-d|-iom-|-iol-|-tpd-|-gbb-|-gbd-|\b(avri|asaf|dan|david|daniel|guy|mark|george|ryan|chris|male)\b)/i;
  if (femaleRe.test(n)) return 'female';
  if (maleRe.test(n)) return 'male';
  return 'unknown';
}

export interface SpeechRuntimeConfig {
  englishRate: number;
  hebrewRate: number;
  englishVoiceName: string;
  hebrewVoiceName: string;
  voiceProfile: VoiceProfileId;
  externalTtsProvider: ExternalTtsProvider;
  externalTtsApiKey: string;
}

export interface TtsDiagnosticStatus {
  platform: 'android-native' | 'web-speech' | 'cloud-fallback';
  ready: boolean;
  engineLabel: string;
  hebrewSupported: boolean;
  englishSupported: boolean;
  hebrewVoiceCount?: number;
  hebrewFemaleCount?: number;
  hebrewMaleCount?: number;
  englishVoiceCount?: number;
  englishFemaleCount?: number;
  englishMaleCount?: number;
  mediaVolumePct?: number;
  mediaMuted?: boolean;
  canOpenDeviceSettings: boolean;
}

function getNativeTtsPlugin() {
  return getNativeSpeechPlugin();
}

let speechConfig: SpeechRuntimeConfig = {
  englishRate: 0.74,
  hebrewRate: 0.78,
  englishVoiceName: '',
  hebrewVoiceName: '',
  voiceProfile: 'female-warm',
  externalTtsProvider: 'builtin',
  externalTtsApiKey: '',
};

let speechSessionId = 0;
let speakingNow = false;
const speakingListeners = new Set<(speaking: boolean) => void>();
const pendingSpeechTimers: number[] = [];
let activeWebFallbackAudio: HTMLAudioElement | null = null;
let cachedNativeVoices: { name: string; lang: string }[] = [];

function clearPendingSpeechTimers(): void {
  while (pendingSpeechTimers.length > 0) {
    const id = pendingSpeechTimers.pop();
    if (id !== undefined) window.clearTimeout(id);
  }
}

function stopWebFallbackAudio(): void {
  if (activeWebFallbackAudio) {
    try {
      activeWebFallbackAudio.pause();
      activeWebFallbackAudio.src = '';
    } catch {
      // ignore
    }
    activeWebFallbackAudio = null;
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
    ...(partial.voiceProfile !== undefined ? { voiceProfile: partial.voiceProfile } : {}),
    ...(partial.externalTtsProvider !== undefined ? { externalTtsProvider: partial.externalTtsProvider } : {}),
    ...(partial.externalTtsApiKey !== undefined ? { externalTtsApiKey: partial.externalTtsApiKey } : {}),
  };
}

export function getAvailableVoices(langPrefix: 'en' | 'he'): { name: string; lang: string }[] {
  if (typeof window === 'undefined') return [];
  const native = getNativeTtsPlugin();
  if (native && cachedNativeVoices.length > 0) {
    return cachedNativeVoices.filter((v) => {
      const l = v.lang.toLowerCase();
      return langPrefix === 'he' ? l.startsWith('he') || l.startsWith('iw') : l.startsWith('en');
    });
  }
  if (!('speechSynthesis' in window)) return [];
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

export async function getTtsDiagnostics(): Promise<TtsDiagnosticStatus> {
  const native = getNativeTtsPlugin();
  if (native?.getTtsStatus) {
    try {
      const st = await native.getTtsStatus();
      if (Array.isArray(st.voices)) {
        cachedNativeVoices = st.voices.map((v) => ({ name: v.name, lang: v.lang }));
      }
      const engineName = st.engine?.includes('google')
        ? 'Android TTS (Google)'
        : st.engine?.includes('samsung')
          ? 'Android TTS (Samsung)'
          : st.engine
            ? `Android TTS (${st.engine})`
            : 'גיבוי קול ענן (Android Media)';
      return {
        platform: 'android-native',
        ready: st.ready,
        engineLabel: engineName,
        hebrewSupported: st.hebrewSupported,
        englishSupported: st.englishSupported,
        hebrewVoiceCount: st.hebrewVoiceCount,
        hebrewFemaleCount: st.hebrewFemaleCount,
        hebrewMaleCount: st.hebrewMaleCount,
        englishVoiceCount: st.englishVoiceCount,
        englishFemaleCount: st.englishFemaleCount,
        englishMaleCount: st.englishMaleCount,
        mediaVolumePct: st.mediaVolumePct,
        mediaMuted: st.mediaMuted,
        canOpenDeviceSettings: true,
      };
    } catch {
      return {
        platform: 'android-native',
        ready: true,
        engineLabel: 'מנוע קול Android מובנה',
        hebrewSupported: true,
        englishSupported: true,
        canOpenDeviceSettings: true,
      };
    }
  }

  const hasWebSpeech = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const heVoices = getAvailableVoices('he');
  const enVoices = getAvailableVoices('en');
  const heFemaleCount = heVoices.filter((v) => classifyVoiceGender(v.name) === 'female').length;
  const heMaleCount = heVoices.filter((v) => classifyVoiceGender(v.name) === 'male').length;
  const enFemaleCount = enVoices.filter((v) => classifyVoiceGender(v.name) === 'female').length;
  const enMaleCount = enVoices.filter((v) => classifyVoiceGender(v.name) === 'male').length;
  return {
    platform: hasWebSpeech ? 'web-speech' : 'cloud-fallback',
    ready: true,
    engineLabel: hasWebSpeech ? 'מנוע הקראה של המכשיר / דפדפן' : 'מנוע הקראה מקוון (גיבוי)',
    hebrewSupported: heVoices.length > 0 || hasWebSpeech,
    englishSupported: enVoices.length > 0 || hasWebSpeech,
    hebrewVoiceCount: heVoices.length,
    hebrewFemaleCount: heFemaleCount,
    hebrewMaleCount: heMaleCount,
    englishVoiceCount: enVoices.length,
    englishFemaleCount: enFemaleCount,
    englishMaleCount: enMaleCount,
    canOpenDeviceSettings: false,
  };
}

export async function openDeviceTtsSettings(): Promise<boolean> {
  const native = getNativeTtsPlugin();
  if (!native?.openTtsSettings) return false;
  try {
    const res = await native.openTtsSettings();
    return Boolean(res?.opened);
  } catch {
    return false;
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
  stopWebFallbackAudio();
  setSpeakingState(false);

  const native = getNativeTtsPlugin();
  if (native?.stopSpeaking) {
    native.stopSpeaking().catch(() => {});
  }

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

function splitForFallbackAudio(text: string): string[] {
  const trimmed = text.trim();
  if (trimmed.length <= 170) return [trimmed];
  const words = trimmed.split(/\s+/);
  const chunks: string[] = [];
  let cur = '';
  for (const w of words) {
    if (cur.length + w.length + 1 > 170 && cur.length > 0) {
      chunks.push(cur.trim());
      cur = w;
    } else {
      cur = cur ? `${cur} ${w}` : w;
    }
  }
  if (cur.trim()) chunks.push(cur.trim());
  return chunks;
}

/** Play crisp MP3 TTS via HTMLAudioElement as automatic fallback on silent WebViews/browsers */
function playWebCloudTtsFallback(
  text: string,
  lang: string,
  rate: number,
  mySession: number
): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || mySession !== speechSessionId) {
      resolve(false);
      return;
    }
    const tl = lang.toLowerCase().startsWith('he') || lang.toLowerCase().startsWith('iw')
      ? 'he'
      : lang.toLowerCase() === 'en-gb'
        ? 'en-GB'
        : 'en';
    const chunks = splitForFallbackAudio(text);

    const runChunk = (i: number) => {
      if (mySession !== speechSessionId) {
        resolve(false);
        return;
      }
      if (i >= chunks.length) {
        resolve(true);
        return;
      }
      const audio = new Audio();
      // no-referrer avoids Google TTS rejecting localhost/custom origins
      (audio as unknown as { referrerPolicy?: string }).referrerPolicy = 'no-referrer';
      audio.src = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(tl)}&q=${encodeURIComponent(chunks[i])}`;
      audio.volume = 1.0;
      try {
        audio.playbackRate = Math.max(0.65, Math.min(1.2, rate + 0.12));
      } catch {
        // ignore
      }
      activeWebFallbackAudio = audio;
      audio.onended = () => {
        if (activeWebFallbackAudio === audio) activeWebFallbackAudio = null;
        runChunk(i + 1);
      };
      audio.onerror = () => {
        if (activeWebFallbackAudio === audio) activeWebFallbackAudio = null;
        resolve(false);
      };
      audio.play().catch(() => {
        if (activeWebFallbackAudio === audio) activeWebFallbackAudio = null;
        resolve(false);
      });
    };

    runChunk(0);
  });
}

/** Speak a single utterance via Web Speech API with Chrome resume fix + silent-failure auto-fallback */
function speakSingleWebUtterance(
  text: string,
  lang: string,
  rate: number,
  pitch: number,
  chosenVoice: SpeechSynthesisVoice | undefined,
  mySession: number
): Promise<boolean> {
  return new Promise((resolve) => {
    if (mySession !== speechSessionId) {
      resolve(false);
      return;
    }
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      void playWebCloudTtsFallback(text, lang, rate, mySession).then(resolve);
      return;
    }

    let settled = false;
    let started = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      resolve(ok);
    };

    const triggerFallback = () => {
      if (settled || mySession !== speechSessionId) return;
      settled = true;
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
      void playWebCloudTtsFallback(text, lang, rate, mySession).then(resolve);
    };

    try {
      // Fix Chrome/Android paused speechSynthesis queue bug
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = lang;
      utter.rate = rate;
      utter.pitch = pitch;
      utter.volume = 1.0;
      if (chosenVoice) utter.voice = chosenVoice;

      utter.onstart = () => {
        started = true;
      };
      utter.onend = () => finish(true);
      utter.onerror = (ev) => {
        if (mySession !== speechSessionId) {
          finish(false);
          return;
        }
        // On cancelled/interrupted, don't fallback; on voice/synthesis error, auto-fallback!
        if (ev.error === 'canceled' || ev.error === 'interrupted') {
          finish(false);
        } else {
          triggerFallback();
        }
      };

      window.speechSynthesis.speak(utter);

      // Watchdog: if WebView/tablet silently ignores speechSynthesis.speak() without firing onstart,
      // automatically switch to audible MP3 fallback!
      const tid = window.setTimeout(() => {
        if (!started && !settled && mySession === speechSessionId) {
          // Only trigger fallback if speechSynthesis isn't actively speaking
          if (!window.speechSynthesis.speaking) {
            triggerFallback();
          }
        }
      }, 1500);
      pendingSpeechTimers.push(tid);
    } catch {
      triggerFallback();
    }
  });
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
 *   and inserts a clear ~850ms–1100ms timed pause so the child hears the exact gap
 *   WITHOUT ever spoiling the missing answer!
 * - Uses Native Android TextToSpeech (USAGE_MEDIA/STREAM_MUSIC) on Android APK tablets & phones!
 * - Tracks live speaking state so "⏹️ עצור הקראה" works instantly everywhere!
 */
export function speakEnglish(text: string, accent: 'en-US' | 'en-GB' = 'en-US', slow = false): boolean {
  if (typeof window === 'undefined') return false;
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

    const profile = getVoiceProfileDef(speechConfig.voiceProfile);
    const capturedEnVoiceName = speechConfig.englishVoiceName || '';
    const baseRate = (speechConfig.englishRate || 0.74) * profile.rateMult;
    const rate = slow ? Math.max(0.38, Math.min(0.54, baseRate * 0.62)) : Math.max(0.45, Math.min(1.08, baseRate));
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

    setSpeakingState(true);
    const native = getNativeTtsPlugin();

    // 0. OPTIONAL EXTERNAL NEURAL TTS (Google Cloud Neural2 / OpenAI TTS)
    if (speechConfig.externalTtsProvider !== 'builtin' && speechConfig.externalTtsApiKey.trim()) {
      void (async () => {
        try {
          for (const step of steps) {
            if (mySession !== speechSessionId) return;
            if (step.type === 'blank-pause') {
              await new Promise<void>((res) => {
                const tid = window.setTimeout(res, step.pauseMs || blankPauseMs);
                pendingSpeechTimers.push(tid);
              });
              continue;
            }
            const ok = await playExternalNeuralTts(step.text || '', accent, rate, profile, mySession);
            if (!ok && mySession === speechSessionId) {
              // Seamless fallback to local engine
              if (native?.speakText) {
                await native.speakText({
                  text: step.text || '',
                  lang: accent,
                  rate,
                  pitch: profile.pitchEn,
                  voiceName: capturedEnVoiceName,
                  voiceGender: profile.gender,
                  voiceStyle: profile.styleIndex,
                });
              } else {
                const picked = pickWebVoiceForProfile('en', accent, capturedEnVoiceName, profile, profile.pitchEn);
                await speakSingleWebUtterance(step.text || '', accent, rate, picked.effectivePitch, picked.voice, mySession);
              }
            }
          }
        } finally {
          if (mySession === speechSessionId) setSpeakingState(false);
        }
      })();
      return true;
    }

    // 1. NATIVE ANDROID APK PATH (bypasses silent Android WebView speechSynthesis!)
    if (native?.speakText) {
      void (async () => {
        try {
          for (const step of steps) {
            if (mySession !== speechSessionId) return;
            if (step.type === 'blank-pause') {
              await new Promise<void>((res) => {
                const tid = window.setTimeout(res, step.pauseMs || blankPauseMs);
                pendingSpeechTimers.push(tid);
              });
              continue;
            }
            const res = await native.speakText!({
              text: step.text || '',
              lang: accent,
              rate,
              pitch: profile.pitchEn,
              voiceName: speechConfig.englishVoiceName || '',
              voiceGender: profile.gender,
              voiceStyle: profile.styleIndex,
            });
            if (res?.stopped || mySession !== speechSessionId) return;
          }
        } finally {
          if (mySession === speechSessionId) setSpeakingState(false);
        }
      })();
      return true;
    }

    // 2. WEB / WINDOWS ELECTRON PATH (gender-matched voice + automatic silent-failure MP3 fallback)
    const pickedEn = pickWebVoiceForProfile('en', accent, speechConfig.englishVoiceName, profile, profile.pitchEn);

    void (async () => {
      try {
        for (const step of steps) {
          if (mySession !== speechSessionId) return;
          if (step.type === 'blank-pause') {
            await new Promise<void>((res) => {
              const tid = window.setTimeout(res, step.pauseMs || blankPauseMs);
              pendingSpeechTimers.push(tid);
            });
            continue;
          }
          await speakSingleWebUtterance(
            step.text || '',
            accent,
            rate,
            pickedEn.effectivePitch,
            pickedEn.voice,
            mySession
          );
        }
      } finally {
        if (mySession === speechSessionId) setSpeakingState(false);
      }
    })();

    return true;
  } catch {
    setSpeakingState(false);
    return false;
  }
}

function pickWebVoiceForProfile(
  langPrefix: 'he' | 'en',
  preferredLang: string,
  explicitName: string,
  profile: VoiceProfileDef,
  basePitch: number
): { voice: SpeechSynthesisVoice | undefined; effectivePitch: number; matchedGender: boolean } {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return { voice: undefined, effectivePitch: basePitch, matchedGender: false };
  }
  const voices = window.speechSynthesis.getVoices();
  if (explicitName) {
    const exact = voices.find((v) => v.name === explicitName);
    if (exact) {
      const det = classifyVoiceGender(exact.name);
      return { voice: exact, effectivePitch: basePitch, matchedGender: det === profile.gender };
    }
  }

  const matching = voices.filter((v) => {
    const l = v.lang.toLowerCase();
    return langPrefix === 'he' ? l.startsWith('he') || l.startsWith('iw') : l.startsWith('en');
  });
  if (matching.length === 0) {
    return { voice: undefined, effectivePitch: basePitch, matchedGender: false };
  }

  const genderPool = matching.filter((v) => classifyVoiceGender(v.name) === profile.gender);
  const accentPool =
    langPrefix === 'en'
      ? (genderPool.length > 0 ? genderPool : matching).filter((v) =>
          v.lang.toLowerCase().startsWith(preferredLang.toLowerCase())
        )
      : genderPool;

  const pool = accentPool.length > 0 ? accentPool : genderPool.length > 0 ? genderPool : matching;
  const chosen = pool[profile.styleIndex % pool.length] || pool[0];
  const detected = chosen ? classifyVoiceGender(chosen.name) : 'unknown';
  const matchedGender = genderPool.length > 0 && detected === profile.gender;

  let effectivePitch = basePitch;
  if (!matchedGender) {
    // Device only has opposite-gender or single neutral voice -> compensate pitch cleanly so voices sound distinct!
    if (profile.gender === 'male' && detected !== 'male') {
      effectivePitch = Math.max(0.56, Math.min(0.88, basePitch * 0.78));
    } else if (profile.gender === 'female' && detected === 'male') {
      effectivePitch = Math.max(1.12, Math.min(1.46, basePitch * 1.24));
    }
  }

  return { voice: chosen, effectivePitch, matchedGender };
}

/** Optional External High-Precision Neural TTS (Google Cloud Wavenet Hebrew / OpenAI TTS) */
async function playExternalNeuralTts(
  text: string,
  lang: string,
  rate: number,
  profile: VoiceProfileDef,
  mySession: number
): Promise<boolean> {
  const apiKey = speechConfig.externalTtsApiKey.trim();
  if (!apiKey || mySession !== speechSessionId) return false;

  try {
    let audioSrc = '';
    let revokeUrl = false;

    if (speechConfig.externalTtsProvider === 'google-cloud') {
      const isHe = lang.toLowerCase().startsWith('he') || lang.toLowerCase().startsWith('iw');
      const isGb = !isHe && lang.toLowerCase().startsWith('en-gb');
      const gbVoiceMap: Record<VoiceProfileId, string> = {
        'female-warm': 'en-GB-Neural2-A',
        'female-cheerful': 'en-GB-Neural2-C',
        'female-calm': 'en-GB-Neural2-F',
        'male-teacher': 'en-GB-Neural2-B',
        'male-energetic': 'en-GB-Neural2-D',
        'male-storyteller': 'en-GB-Neural2-B',
      };
      const voiceName = isHe ? profile.googleCloudHe : isGb ? gbVoiceMap[profile.id] : profile.googleCloudEn;
      const resp = await fetch(
        `https://texttospeech.googleapis.com/v1/text:synthesize?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            input: { text },
            voice: {
              languageCode: isHe ? 'he-IL' : isGb ? 'en-GB' : 'en-US',
              name: voiceName,
              ssmlGender: profile.gender === 'male' ? 'MALE' : 'FEMALE',
            },
            audioConfig: {
              audioEncoding: 'MP3',
              speakingRate: Math.max(0.6, Math.min(1.25, rate + 0.12)),
            },
          }),
        }
      );
      if (!resp.ok || mySession !== speechSessionId) return false;
      const data = (await resp.json()) as { audioContent?: string };
      if (!data.audioContent) return false;
      audioSrc = `data:audio/mp3;base64,${data.audioContent}`;
    } else if (speechConfig.externalTtsProvider === 'openai') {
      const resp = await fetch('https://api.openai.com/v1/audio/speech', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini-tts',
          voice: profile.openAiVoice,
          input: text,
          speed: Math.max(0.7, Math.min(1.2, rate + 0.14)),
        }),
      });
      if (!resp.ok || mySession !== speechSessionId) return false;
      const blob = await resp.blob();
      audioSrc = URL.createObjectURL(blob);
      revokeUrl = true;
    } else {
      return false;
    }

    if (mySession !== speechSessionId) {
      if (revokeUrl) URL.revokeObjectURL(audioSrc);
      return false;
    }

    return await new Promise<boolean>((resolve) => {
      const audio = new Audio(audioSrc);
      audio.volume = 1.0;
      activeWebFallbackAudio = audio;
      const done = (ok: boolean) => {
        if (activeWebFallbackAudio === audio) activeWebFallbackAudio = null;
        if (revokeUrl) URL.revokeObjectURL(audioSrc);
        resolve(ok);
      };
      audio.onended = () => done(true);
      audio.onerror = () => done(false);
      audio.play().catch(() => done(false));
    });
  } catch {
    return false;
  }
}

/** Play a local recorded audio URL tracked by stopSpeaking() so StopSpeechButton halts it immediately. */
export function playTrackedAudioUrl(url: string): boolean {
  if (typeof window === 'undefined' || !url) return false;
  try {
    stopSpeaking();
    const mySession = speechSessionId;
    const audio = new Audio(url);
    audio.volume = 1.0;
    activeWebFallbackAudio = audio;
    setSpeakingState(true);
    const finish = () => {
      if (activeWebFallbackAudio === audio) activeWebFallbackAudio = null;
      if (mySession === speechSessionId) setSpeakingState(false);
    };
    audio.onended = finish;
    audio.onerror = finish;
    audio.play().catch(finish);
    return true;
  } catch {
    return false;
  }
}

export function prepareHebrewForTTS(raw: string): string {
  return prepareAccurateHebrewForTTS(raw);
}

/** Speak clear, accurate, child-paced Hebrew audio (with Niqqud enrichment, 6 voice styles & Android/Windows support!) */
export function speakHebrew(text: string, slow = false): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const clean = prepareHebrewForTTS(text);
    if (!clean) return false;
    stopSpeaking();
    const mySession = speechSessionId;
    const profile = getVoiceProfileDef(speechConfig.voiceProfile);
    const capturedHeVoiceName = speechConfig.hebrewVoiceName || '';
    const baseRate = (speechConfig.hebrewRate || 0.78) * profile.rateMult;
    const rate = slow ? Math.max(0.45, Math.min(0.62, baseRate * 0.72)) : Math.max(0.5, Math.min(1.15, baseRate));

    setSpeakingState(true);
    const native = getNativeTtsPlugin();

    // 0. OPTIONAL EXTERNAL HIGH-PRECISION NEURAL HEBREW TTS (Google Cloud Wavenet / OpenAI)
    if (speechConfig.externalTtsProvider !== 'builtin' && speechConfig.externalTtsApiKey.trim()) {
      void (async () => {
        try {
          const ok = await playExternalNeuralTts(clean, 'he-IL', rate, profile, mySession);
          if (!ok && mySession === speechSessionId) {
            if (native?.speakText) {
              await native.speakText({
                text: clean,
                lang: 'he-IL',
                rate,
                pitch: profile.pitchHe,
                voiceName: capturedHeVoiceName,
                voiceGender: profile.gender,
                voiceStyle: profile.styleIndex,
              });
            } else {
              const picked = pickWebVoiceForProfile('he', 'he-IL', capturedHeVoiceName, profile, profile.pitchHe);
              await speakSingleWebUtterance(clean, 'he-IL', rate, picked.effectivePitch, picked.voice, mySession);
            }
          }
        } finally {
          if (mySession === speechSessionId) setSpeakingState(false);
        }
      })();
      return true;
    }

    // 1. NATIVE ANDROID APK PATH (bypasses silent Android WebView speechSynthesis!)
    if (native?.speakText) {
      void native
        .speakText({
          text: clean,
          lang: 'he-IL',
          rate,
          pitch: profile.pitchHe,
          voiceName: capturedHeVoiceName,
          voiceGender: profile.gender,
          voiceStyle: profile.styleIndex,
        })
        .catch(() => {})
        .finally(() => {
          if (mySession === speechSessionId) setSpeakingState(false);
        });
      return true;
    }

    // 2. WEB / WINDOWS ELECTRON PATH (gender-matched voice + automatic silent-failure MP3 fallback)
    const picked = pickWebVoiceForProfile('he', 'he-IL', capturedHeVoiceName, profile, profile.pitchHe);

    void speakSingleWebUtterance(clean, 'he-IL', rate, picked.effectivePitch, picked.voice, mySession).finally(() => {
      if (mySession === speechSessionId) setSpeakingState(false);
    });
    return true;
  } catch {
    setSpeakingState(false);
    return false;
  }
}

/** Preview a specific voice profile cleanly (bypasses any locked manual OS voice override!) */
export function previewVoiceProfile(
  profileId: VoiceProfileId,
  lang: 'he' | 'en' = 'he',
  sampleText?: string,
  accent: 'en-US' | 'en-GB' = 'en-US'
): boolean {
  const prevProfile = speechConfig.voiceProfile;
  const prevHe = speechConfig.hebrewVoiceName;
  const prevEn = speechConfig.englishVoiceName;
  speechConfig = {
    ...speechConfig,
    voiceProfile: profileId,
    hebrewVoiceName: '',
    englishVoiceName: '',
  };
  const def = getVoiceProfileDef(profileId);
  const ok =
    lang === 'en'
      ? speakEnglish(sampleText || 'Hello! Let us learn English together today!', accent, false)
      : speakHebrew(
          sampleText || `שלום! אני ${def.nameHe.split('—')[0].trim()}. נלמד יחד חשבון: 3/4 ועוד 1/4 שווה 1 שלם!`,
          false
        );
  // Restore active runtime settings right after launching preview utterance
  speechConfig = {
    ...speechConfig,
    voiceProfile: prevProfile,
    hebrewVoiceName: prevHe,
    englishVoiceName: prevEn,
  };
  return ok;
}

export {
  getSpeechPlatformLabel,
  isSpeechRecognitionSupported,
  listenEnglishSpeech,
  type SpeechListenOptions,
  type SpeechListenResult,
} from './speechEngine';

/** Fuzzy English speech matcher (checks transcript AND all alternatives, forgiving punctuation/case & tiny ASR quirks) */
export function compareSpokenEnglish(
  spokenOrAlts: string | string[],
  expected: string
): { match: boolean; similarity: number; bestSpoken: string } {
  const candidates = (Array.isArray(spokenOrAlts) ? spokenOrAlts : [spokenOrAlts]).filter(Boolean);
  const norm = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9\s']/g, '')
      .replace(/\s+/g, ' ')
      .trim();

  const b = norm(expected);
  if (!b || candidates.length === 0) return { match: false, similarity: 0, bestSpoken: candidates[0] || '' };
  const wordsB = b.split(' ');

  let bestSim = 0;
  let bestSpoken = candidates[0];

  for (const raw of candidates) {
    const a = norm(raw);
    if (!a) continue;
    if (a === b || a.includes(b) || b.includes(a)) {
      return { match: true, similarity: 1, bestSpoken: raw };
    }
    const wordsA = a.split(' ');
    let matchedWords = 0;
    for (const wb of wordsB) {
      const tol = wb.length >= 6 ? 2 : 1;
      if (wordsA.some((wa) => wa === wb || levenshtein(wa, wb) <= tol)) {
        matchedWords++;
      }
    }
    const sim = matchedWords / wordsB.length;
    if (sim > bestSim) {
      bestSim = sim;
      bestSpoken = raw;
    }
  }

  return { match: bestSim >= 0.7, similarity: bestSim, bestSpoken };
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
