import React, { useEffect, useState } from 'react';
import { Check, Mic2, Settings, Volume2, X } from 'lucide-react';
import type { ChildProfile, VoiceProfileId } from '../types';
import { registerBackHandler } from '../utils/backNavigation';
import { g } from '../utils/hebrew';
import {
  getDefaultVoiceForChild,
  getTtsDiagnostics,
  openDeviceTtsSettings,
  previewVoiceProfile,
  stopSpeaking,
  subscribeVoicesChanged,
  VOICE_PROFILES,
  type TtsDiagnosticStatus,
} from '../utils/sound';
import { StopSpeechButton } from './StopSpeechControl';

interface VoicePickerModalProps {
  child: ChildProfile;
  englishAccent: 'en-US' | 'en-GB';
  fallbackVoice?: VoiceProfileId;
  onSelectVoice: (voiceId: VoiceProfileId) => void;
  onClose: () => void;
}

export const VoicePickerModal: React.FC<VoicePickerModalProps> = ({
  child,
  englishAccent,
  fallbackVoice,
  onSelectVoice,
  onClose,
}) => {
  const isKinder = child.grade === 0 || child.id === 'tehila';
  const activeVoice: VoiceProfileId = child.voiceProfile || fallbackVoice || getDefaultVoiceForChild(child.id);
  const [diag, setDiag] = useState<TtsDiagnosticStatus | null>(null);
  const [previewingId, setPreviewingId] = useState<VoiceProfileId | null>(null);

  useEffect(() => () => stopSpeaking(), []);

  useEffect(() => {
    let mounted = true;
    const refreshDiag = () => {
      void getTtsDiagnostics().then((status) => {
        if (mounted) setDiag(status);
      });
    };
    refreshDiag();
    const unsubVoices = subscribeVoicesChanged(refreshDiag);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopSpeaking();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    const unreg = registerBackHandler(() => {
      stopSpeaking();
      onClose();
      return true;
    });
    return () => {
      mounted = false;
      unsubVoices();
      window.removeEventListener('keydown', onKey);
      unreg();
    };
  }, [onClose]);

  const handleClose = () => {
    stopSpeaking();
    onClose();
  };

  const handlePreview = (id: VoiceProfileId, lang: 'he' | 'en') => {
    setPreviewingId(id);
    const sampleHe = isKinder
      ? `שָׁלוֹם תְּהִילָּה! כֵּיף לִלְמֹד וּלְשַׂחֵק אִתָּךְ הַיּוֹם!`
      : `שלום ${child.name}! נלמד יחד בכיף: שלושת רבעי ועוד רבע שווה אחד שלם!`;
    const sampleEn = `Hello ${child.id === 'eliav' ? 'Eliav' : child.id === 'hodaya' ? 'Hodaya' : 'Tehila'}! Let us learn English together!`;
    previewVoiceProfile(id, lang, lang === 'he' ? sampleHe : sampleEn, englishAccent);
  };

  const missingLocalHebrewVoice =
    diag !== null &&
    ((typeof diag.hebrewVoiceCount === 'number' && diag.hebrewVoiceCount === 0) || !diag.hebrewSupported);

  const singleLocalHebrewVoice =
    diag && typeof diag.hebrewVoiceCount === 'number' && diag.hebrewVoiceCount > 0 && diag.hebrewVoiceCount <= 1;

  return (
    <div className="modal-backdrop" onClick={handleClose}>
      <div
        className="modal-card voice-picker-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`בחירת קול קריינות אישי ל${child.name}`}
      >
        <div className="modal-header">
          <div className="modal-title-row">
            <span className="topic-emoji-lg">🎙️</span>
            <div>
              <div className="eyebrow-tag">
                {isKinder ? 'קול הַקְּרִיָּה שֶׁלִּי' : `קול קריינות אישי — ${child.name}`}
              </div>
              <h2>
                {isKinder
                  ? 'בִּחֲרִי אֶת הַקּוֹל שֶׁהֲכִי כֵּיף לָךְ לִשְׁמֹעַ!'
                  : g(child, 'בחר את קול הקריינות האישי שלך', 'בחרי את קול הקריינות האישי שלך')}
              </h2>
            </div>
          </div>
          <div className="chip-row">
            <StopSpeechButton size="sm" label="עצור" />
            <button type="button" className="icon-pill" onClick={handleClose} aria-label="סגור">
              <X size={20} />
            </button>
          </div>
        </div>

        <p className="muted-note" style={{ marginTop: 0 }}>
          {isKinder
            ? 'לַחֲצִי עַל 🔊 כְּדֵי לִשְׁמֹעַ כָּל קוֹל, וְאָז לַחֲצִי עַל הַכַּרְטִיס שֶׁאָהַבְתְּ!'
            : 'הבחירה נשמרת במיוחד עבורך ולא משנה את הקול של האחים שלך! לחצו על 🔊 כדי לשמוע כל דמות בעברית או באנגלית.'}
        </p>

        {diag && (
          <div
            className={missingLocalHebrewVoice ? 'inline-warn' : 'voice-diag-strip'}
            role={missingLocalHebrewVoice ? 'alert' : undefined}
          >
            <Mic2 size={15} />
            <span>
              {missingLocalHebrewVoice
                ? diag.canOpenDeviceSettings
                  ? '⚠️ לא נמצאה חבילת קול עברי מותקנת במכשיר — לחצו על "הורדת קולות במכשיר" כדי להתקין קול עברי (Google TTS) להקראה ברורה גם ללא אינטרנט.'
                  : '⚠️ לא נמצאה חבילת קול עברי מותקנת במערכת — ב-Windows פתחו: הגדרות ← זמן ושפה ← דיבור (או שפה ואזור) ← הוסיפו חבילת קול בעברית והפעילו מחדש. בינתיים האפליקציה מפעילה גיבוי הקראה מקוון כשיש אינטרנט.'
                : typeof diag.hebrewFemaleCount === 'number' && typeof diag.hebrewMaleCount === 'number'
                  ? diag.hebrewFemaleCount > 0 && diag.hebrewMaleCount > 0
                    ? `✓ במכשיר זמינים ${diag.hebrewFemaleCount} קולות נקבה ו-${diag.hebrewMaleCount} קולות זכר בעברית!`
                    : singleLocalHebrewVoice
                      ? 'במכשיר מותקן כרגע קול עברי אחד — האפליקציה משנה גובה וקצב לכל דמות. להפרדה טבעית עוד יותר, ניתן להוריד קולות עברית נוספים בהגדרות המכשיר.'
                      : `מנוע קול פעיל: ${diag.engineLabel}`
                  : `מנוע קול פעיל: ${diag.engineLabel}`}
            </span>
            {diag.canOpenDeviceSettings && (
              <button
                type="button"
                className="btn btn-soft btn-xs"
                onClick={() => void openDeviceTtsSettings()}
              >
                <Settings size={13} /> הורדת קולות במכשיר
              </button>
            )}
          </div>
        )}

        <div className="voice-modal-groups">
          {(['female', 'male'] as const).map((gKind) => (
            <div key={gKind} className="voice-gender-group">
              <div className="voice-gender-title">
                {gKind === 'female' ? '👩 קולות נקבה (3 סגנונות שונים)' : '👨 קולות זכר (3 סגנונות שונים)'}
              </div>
              <div className="voice-profiles-grid">
                {VOICE_PROFILES.filter((vp) => vp.gender === gKind).map((vp) => {
                  const isSelected = activeVoice === vp.id;
                  const isPreview = previewingId === vp.id;
                  return (
                    <div
                      key={vp.id}
                      className={`voice-profile-card ${isSelected ? 'active' : ''} ${isPreview ? 'previewing' : ''}`}
                    >
                      <button
                        type="button"
                        className="voice-profile-select-btn"
                        onClick={() => {
                          onSelectVoice(vp.id);
                          handlePreview(vp.id, 'he');
                        }}
                      >
                        <span className="voice-profile-emoji">{vp.emoji}</span>
                        <div className="voice-profile-text">
                          <strong>{vp.nameHe}</strong>
                          <small>{vp.descHe}</small>
                        </div>
                        {isSelected && (
                          <span className="voice-active-pill">
                            <Check size={13} /> הקול שלי
                          </span>
                        )}
                      </button>
                      <div className="voice-preview-actions">
                        <button
                          type="button"
                          className="btn btn-soft btn-xs"
                          onClick={() => handlePreview(vp.id, 'he')}
                        >
                          <Volume2 size={13} /> עברית
                        </button>
                        {!isKinder && (
                          <button
                            type="button"
                            className="btn btn-soft btn-xs"
                            onClick={() => handlePreview(vp.id, 'en')}
                          >
                            <Volume2 size={13} /> English
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="modal-actions">
          <button type="button" className="btn btn-primary" onClick={handleClose}>
            <Check size={16} /> {isKinder ? 'סִיַּמְתִּי! כֵּיף!' : 'שמור וסגור'}
          </button>
        </div>
      </div>
    </div>
  );
};
