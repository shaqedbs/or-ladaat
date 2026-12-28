import React, { useEffect, useState } from 'react';
import { Square } from 'lucide-react';
import {
  isCurrentlySpeaking,
  isSoundEnabled,
  stopSpeaking,
  subscribeSoundEnabled,
  subscribeSpeaking,
} from '../utils/sound';

function useIsSpeaking(): boolean {
  const [speaking, setSpeaking] = useState<boolean>(() => isCurrentlySpeaking());
  useEffect(() => subscribeSpeaking(setSpeaking), []);
  return speaking;
}

function useSoundEnabled(): boolean {
  const [enabled, setEnabled] = useState<boolean>(() => isSoundEnabled());
  useEffect(() => subscribeSoundEnabled(setEnabled), []);
  return enabled;
}

interface StopSpeechButtonProps {
  size?: 'xs' | 'sm' | 'md';
  label?: string;
  alwaysShow?: boolean;
}

export const StopSpeechButton: React.FC<StopSpeechButtonProps> = ({
  size = 'sm',
  label = 'עצור הקראה',
  alwaysShow = true,
}) => {
  const speaking = useIsSpeaking();
  const soundEnabled = useSoundEnabled();
  if (!speaking && (!soundEnabled || !alwaysShow)) return null;

  const sizeClass = size === 'xs' ? 'btn-xs' : size === 'md' ? '' : 'btn-sm';

  return (
    <button
      type="button"
      className={`btn btn-stop-speech ${sizeClass} ${speaking ? 'is-speaking' : 'is-idle'}`}
      onClick={() => stopSpeaking()}
      aria-label="עצור הקראה קולית"
      title={speaking ? 'עצור את ההקראה הקולית עכשיו' : 'עצור הקראה קולית'}
    >
      <Square size={size === 'xs' ? 12 : 14} fill="currentColor" /> {label}
    </button>
  );
};

/** Global floating stop pill shown on ANY screen whenever TTS audio is actively speaking */
export const FloatingStopSpeechBar: React.FC = () => {
  const speaking = useIsSpeaking();
  if (!speaking) return null;

  return (
    <div className="floating-stop-speech" role="status" aria-live="polite">
      <span className="speaking-wave" aria-hidden="true">
        🔊
      </span>
      <button
        type="button"
        className="btn btn-stop-speech is-speaking btn-sm"
        onClick={() => stopSpeaking()}
      >
        <Square size={14} fill="currentColor" /> עצור הקראה
      </button>
    </div>
  );
};
