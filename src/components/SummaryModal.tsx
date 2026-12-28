import React, { useEffect, useState } from 'react';
import { BookOpen, Lightbulb, Volume2, VolumeX, X } from 'lucide-react';
import type { CurriculumTopic } from '../types';
import { registerBackHandler } from '../utils/backNavigation';
import { isSoundEnabled, speakEnglish, stopSpeaking, subscribeSoundEnabled } from '../utils/sound';
import { BidiMathText } from './BidiMathText';
import { StopSpeechButton } from './StopSpeechControl';

interface SummaryModalProps {
  topic: CurriculumTopic;
  englishAccent: 'en-US' | 'en-GB';
  soundEnabled?: boolean;
  onClose: () => void;
  onStartPractice?: () => void;
}

const hasHebrew = (text: string): boolean => /[\u0590-\u05FF]/.test(text);

export const SummaryModal: React.FC<SummaryModalProps> = ({
  topic,
  englishAccent,
  soundEnabled,
  onClose,
  onStartPractice,
}) => {
  const [globalSoundEnabled, setGlobalSoundEnabled] = useState<boolean>(() => isSoundEnabled());
  useEffect(() => subscribeSoundEnabled(setGlobalSoundEnabled), []);
  const effectiveSoundEnabled = soundEnabled ?? globalSoundEnabled;

  useEffect(() => () => stopSpeaking(), []);

  const handleClose = () => {
    stopSpeaking();
    onClose();
  };

  useEffect(() => {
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
      window.removeEventListener('keydown', onKey);
      unreg();
    };
  }, [onClose]);

  const isMathLike = topic.subject === 'math' || topic.subject === 'geometry';

  const renderRuleExample = (example: string, resolvedDir: 'ltr' | 'rtl'): React.ReactNode => {
    if (!isMathLike) {
      return example;
    }
    if (resolvedDir === 'ltr' && !hasHebrew(example)) {
      if (example.includes('|')) {
        const parts = example
          .split('|')
          .map((part) => part.trim())
          .filter(Boolean);
        return (
          <span dir="ltr" style={{ direction: 'ltr', unicodeBidi: 'isolate' }}>
            {parts.map((part, i) => (
              <React.Fragment key={i}>
                {i > 0 && ' | '}
                <BidiMathText text={part} separateEquations={false} />
              </React.Fragment>
            ))}
          </span>
        );
      }
      return <BidiMathText text={example} separateEquations={false} />;
    }
    return <BidiMathText text={example} separateEquations />;
  };

  return (
    <div className="modal-backdrop" onClick={handleClose}>
      <div className="modal-card summary-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="modal-header">
          <div className="modal-title-row">
            <span className="topic-emoji-lg">{topic.icon}</span>
            <div>
              <div className="eyebrow-tag">
                <BookOpen size={14} /> דף סיכום וכללי מפתח
              </div>
              <h2>
                {isMathLike ? (
                  <BidiMathText text={topic.summary.title} separateEquations={false} />
                ) : (
                  topic.summary.title
                )}
              </h2>
            </div>
          </div>
          <div className="topbar-nav-group">
            {topic.subject === 'english' && <StopSpeechButton size="xs" label="עצירה" alwaysShow={false} />}
            <button type="button" className="icon-pill" onClick={handleClose} aria-label="סגירה">
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="summary-rules-list">
          {topic.summary.rules.map((rule, idx) => {
            const resolvedExampleDir: 'ltr' | 'rtl' | undefined = rule.example
              ? rule.exampleDir ??
                (hasHebrew(rule.example) ? 'rtl' : isMathLike || topic.subject === 'english' ? 'ltr' : 'rtl')
              : undefined;
            return (
              <div key={idx} className="summary-rule-card">
                <h3>
                  {isMathLike ? <BidiMathText text={rule.heading} separateEquations={false} /> : rule.heading}
                </h3>
                <p>
                  {isMathLike ? <BidiMathText text={rule.body} separateEquations={false} /> : rule.body}
                </p>
                {rule.example && resolvedExampleDir && (
                  <div className="summary-example" dir={resolvedExampleDir}>
                    <span>{renderRuleExample(rule.example, resolvedExampleDir)}</span>
                    {topic.subject === 'english' && (
                      <button
                        type="button"
                        className="audio-mini-btn"
                        disabled={!effectiveSoundEnabled}
                        onClick={() => {
                          if (!effectiveSoundEnabled) return;
                          speakEnglish(rule.example!.replace(/\|/g, '. '), englishAccent, false);
                        }}
                        title={effectiveSoundEnabled ? 'השמעת דוגמה' : 'השמע מושתק'}
                        aria-label={effectiveSoundEnabled ? 'השמעת דוגמה' : 'השמע מושתק'}
                      >
                        {effectiveSoundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="summary-tip-box">
          <Lightbulb size={20} />
          <span>
            <strong>טיפ זהב: </strong>
            {isMathLike ? <BidiMathText text={topic.summary.tip} separateEquations={false} /> : topic.summary.tip}
          </span>
        </div>

        <div className="modal-actions">
          {onStartPractice && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                stopSpeaking();
                onStartPractice();
              }}
            >
              מעולה! בואו נתרגל את הנושא ←
            </button>
          )}
          <button type="button" className="btn btn-soft" onClick={handleClose}>
            סגירה
          </button>
        </div>
      </div>
    </div>
  );
};
