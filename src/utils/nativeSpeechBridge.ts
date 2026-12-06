import { Capacitor, registerPlugin } from '@capacitor/core';

export interface OrLaDaatSpeechPluginInterface {
  // Native Android Text-To-Speech (TTS)
  speakText: (opts: {
    text: string;
    lang: string;
    rate: number;
    pitch: number;
    voiceName?: string;
    voiceGender?: 'female' | 'male';
    voiceStyle?: number;
  }) => Promise<{
    ok: boolean;
    stopped?: boolean;
    usedFallback?: boolean;
    engine?: string;
    error?: string;
  }>;
  stopSpeaking: () => Promise<void>;
  getTtsStatus: () => Promise<{
    ready: boolean;
    engine: string;
    hebrewSupported: boolean;
    englishSupported: boolean;
    hebrewVoiceCount: number;
    englishVoiceCount: number;
    hebrewFemaleCount?: number;
    hebrewMaleCount?: number;
    englishFemaleCount?: number;
    englishMaleCount?: number;
    mediaVolumePct: number;
    mediaMuted: boolean;
    voices?: { name: string; lang: string; local: boolean }[];
  }>;
  openTtsSettings: () => Promise<{ opened: boolean }>;

  // Native Android Speech Recognition (STT)
  isAvailable: () => Promise<{
    available: boolean;
    serviceAvailable?: boolean;
    intentAvailable?: boolean;
  }>;
  startListening: (opts: {
    lang: string;
    prompt?: string;
    useDialog?: boolean;
  }) => Promise<{
    transcript: string;
    alternatives?: string[];
    confidence?: number;
  }>;
  stopListening: () => Promise<void>;
  exitApp?: () => Promise<void>;
  addListener: (
    eventName: string,
    listenerFunc: (data: Record<string, unknown>) => void
  ) => Promise<{ remove: () => Promise<void> }>;
}

/**
 * Official Capacitor 7 plugin proxy — reads native Android PluginHeaders injected
 * by BridgeActivity and routes calls directly to OrLaDaatSpeechPlugin.java!
 */
export const OrLaDaatSpeech = registerPlugin<OrLaDaatSpeechPluginInterface>('OrLaDaatSpeech');

/**
 * Returns the native OrLaDaatSpeech plugin ONLY when running on a real native
 * Capacitor platform (Android APK) where the Java plugin is registered.
 */
export function getNativeSpeechPlugin(): OrLaDaatSpeechPluginInterface | null {
  if (typeof window === 'undefined') return null;
  try {
    if (Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('OrLaDaatSpeech')) {
      return OrLaDaatSpeech;
    }
  } catch {
    // Web / Electron fallback
  }
  return null;
}
