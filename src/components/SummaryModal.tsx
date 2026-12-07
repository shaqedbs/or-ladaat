import React, { useEffect } from 'react';
import { BookOpen, Lightbulb, Volume2, X } from 'lucide-react';
import type { CurriculumTopic } from '../types';
import { registerBackHandler } from '../utils/backNavigation';
import { speakEnglish, stopSpeaking } from '../utils/sound';
import { BidiMathText } from './BidiMathText';
import { StopSpeechButton } from './StopSpeechControl';

interface SummaryModalProps {
  topic: CurriculumTopic;
  englishAccent: 'en-US' | 'en-GB';
  onClose: () => void;
  onStartPractice?: () => void;
}

export const SummaryModal: React.FC<SummaryModalProps> = ({
  topic,
  englishAccent,
  onClose,
  onStartPractice,
}) => {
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
              <h2>{topic.summary.title}</h2>
            </div>
          </div>
          <div className="topbar-nav-group">
            {topic.subject === 'english' && <StopSpeechButton size="xs" label="עצור" alwaysShow={false} />}
            <button type="button" className="icon-pill" onClick={handleClose} aria-label="סגור">
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="summary-rules-list">
          {topic.summary.rules.map((rule, idx) => (
            <div key={idx} className="summary-rule-card">
              <h3>{rule.heading}</h3>
              <p>
                {isMathLike ? <BidiMathText text={rule.body} separateEquations={false} /> : rule.body}
              </p>
              {rule.example && (
                <div className="summary-example" dir={rule.exampleDir || (isMathLike ? 'rtl' : 'rtl')}>
                  <span>
                    {isMathLike ? (
                      <BidiMathText text={rule.example} separateEquations />
                    ) : (
                      rule.example
                    )}
                  </span>
                  {topic.subject === 'english' && (
                    <button
                      type="button"
                      className="audio-mini-btn"
                      onClick={() => speakEnglish(rule.example!.replace(/\|/g, '. '), englishAccent, false)}
                      title="השמע דוגמה"
                    >
                      <Volume2 size={16} />
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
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
            סגור
          </button>
        </div>
      </div>
    </div>
  );
};
