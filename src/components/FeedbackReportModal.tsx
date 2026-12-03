import React, { useEffect, useState } from 'react';
import { Bug, CheckCircle2, Send, X } from 'lucide-react';
import type { FeedbackCategory, ScreenReportContext, UserFeedbackReport } from '../types';
import { registerBackHandler } from '../utils/backNavigation';
import { g } from '../utils/hebrew';

interface FeedbackReportModalProps {
  context: ScreenReportContext;
  appVersion: string;
  onSubmitReport: (report: UserFeedbackReport) => void;
}

const CATEGORIES: { id: FeedbackCategory; emoji: string; label: string }[] = [
  { id: 'bug', emoji: '🐞', label: 'משהו לא עובד / תקלה' },
  { id: 'question-unclear', emoji: '❓', label: 'שאלה / תשובה לא ברורה' },
  { id: 'audio-mic', emoji: '🔊', label: 'בעיית קול או מיקרופון' },
  { id: 'idea', emoji: '💡', label: 'הצעה לשיפור או שינוי' },
];

function detectPlatformLabel(): string {
  if (typeof window === 'undefined') return 'Web';
  const w = window as unknown as {
    orLaDaatDesktop?: { isElectron?: boolean };
    Capacitor?: { isNativePlatform?: () => boolean; getPlatform?: () => string };
    androidBridge?: unknown;
  };
  if (w.androidBridge || (w.Capacitor?.isNativePlatform?.() && w.Capacitor?.getPlatform?.() === 'android')) {
    return 'Android (APK)';
  }
  if (w.orLaDaatDesktop?.isElectron) return 'Windows Desktop (.exe)';
  if (/android/i.test(navigator.userAgent)) return 'Android Browser';
  return 'Web Browser';
}

/**
 * Persistent subtle utility bar visible on EVERY screen of Or LaDaat!
 * Automatically captures exact screen name, child profile, subject/topic, AND the exact
 * active question on screen, then delivers the report directly to Parent Zone (and Cloud Sync!).
 */
export const FloatingFeedbackReportControl: React.FC<FeedbackReportModalProps> = ({
  context,
  appVersion,
  onSubmitReport,
}) => {
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<FeedbackCategory>('bug');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!open) return;
    return registerBackHandler(() => {
      setOpen(false);
      return true;
    });
  }, [open]);

  const isMale = context.childId === 'eliav';
  const childLabel = context.childName || 'משתמש';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = message.trim();
    if (!clean) return;

    const now = Date.now();
    const report: UserFeedbackReport = {
      id: `rep_${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      childId: context.childId || 'guest',
      childName: childLabel,
      childGrade: context.childGrade,
      screenId: context.screenId,
      screenLabel: context.screenLabel,
      subject: context.subject,
      topicId: context.topicId,
      topicTitle: context.topicTitle,
      questionSnapshot: context.questionSnapshot,
      category,
      message: clean,
      appVersion,
      platform: detectPlatformLabel(),
      viewport: typeof window !== 'undefined' ? `${window.innerWidth}x${window.innerHeight}` : '',
      createdAt: now,
      updatedAt: now,
      status: 'new',
    };

    onSubmitReport(report);
    setSent(true);
    setMessage('');
    window.setTimeout(() => {
      setSent(false);
      setOpen(false);
    }, 1800);
  };

  return (
    <>
      <div className="app-utility-bar" role="region" aria-label="סרגל כלים ודיווח">
        <span className="app-utility-brand">
          🌟 אור לדעת <small dir="ltr">v{appVersion}</small>
          <span className="app-utility-screen-tag">· {context.screenLabel}</span>
        </span>
        <button
          type="button"
          className="app-report-btn"
          onClick={() => {
            setSent(false);
            setOpen(true);
          }}
          title="דווח על תקלה או הצע שיפור במסך הזה (מגיע להורים!)"
        >
          <Bug size={15} />
          <span>דווח שגיאה / הצעה</span>
        </button>
      </div>

      {open && (
        <div className="modal-backdrop" onClick={() => setOpen(false)}>
          <div
            className="modal-card report-modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="modal-header">
              <div className="modal-title-row">
                <span className="topic-emoji-lg">🛠️</span>
                <div>
                  <div className="eyebrow-tag">דיווח ישיר להורים</div>
                  <h2>דווח על שגיאה או הצעה לשיפור</h2>
                </div>
              </div>
              <button type="button" className="icon-pill" onClick={() => setOpen(false)} aria-label="סגור">
                <X size={20} />
              </button>
            </div>

            {sent ? (
              <div className="report-sent-box">
                <CheckCircle2 size={46} />
                <h3>
                  {context.childId
                    ? g(
                        isMale ? 'male' : 'female',
                        `תודה ${childLabel}! הדיווח נשמר ונשלח לאזור ההורים! 💛`,
                        `תודה ${childLabel}! הדיווח נשמר ונשלח לאזור ההורים! 💛`
                      )
                    : 'תודה! הדיווח נשמר ונשלח לאזור ההורים! 💛'}
                </h3>
                <p className="muted-note">אבא ואמא יראו בדיוק את המסך הזה ואת מה שכתבת ויוכלו לבדוק ולשפר!</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="report-form">
                {/* Auto-captured context strip */}
                <div className="report-context-strip">
                  <div>
                    <strong>📍 מסך שנשמר אוטומטית:</strong> {context.screenLabel}
                  </div>
                  {context.topicTitle && (
                    <div>
                      <strong>📚 נושא:</strong> {context.topicTitle}
                    </div>
                  )}
                  {context.questionSnapshot && (
                    <div className="report-q-preview">
                      <strong>📝 השאלה שמוצגת כרגע:</strong> {context.questionSnapshot.promptHe}
                      {context.questionSnapshot.stimulus && (
                        <span className="math-ltr-inline" dir="ltr" style={{ marginInlineStart: 6 }}>
                          {context.questionSnapshot.stimulus}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div>
                  <span className="field-title">מה סוג הדיווח?</span>
                  <div className="report-cat-grid">
                    {CATEGORIES.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        className={`report-cat-chip ${category === cat.id ? 'active' : ''}`}
                        onClick={() => setCategory(cat.id)}
                      >
                        <span>{cat.emoji}</span>
                        <span>{cat.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <label className="field-label">
                  {context.childId
                    ? g(
                        isMale ? 'male' : 'female',
                        `ספר לנו במילים שלך מה ראית, מה לא עבד, או מה היית רוצה לשנות:`,
                        `ספרי לנו במילים שלך מה ראית, מה לא עבד, או מה היית רוצה לשנות:`
                      )
                    : 'כתבו מה ראיתם, מה לא עובד, או מה תרצו לשפר:'}
                  <textarea
                    className="text-area"
                    rows={4}
                    required
                    placeholder="למשל: התרגיל חזר על עצמו / לא הבנתי את השאלה / כפתור מסוים לא הגיב / היה כיף אם..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    autoFocus
                  />
                </label>

                <div className="modal-actions">
                  <button type="submit" className="btn btn-primary" disabled={!message.trim()}>
                    <Send size={16} /> שלח דיווח להורים
                  </button>
                  <button type="button" className="btn btn-soft" onClick={() => setOpen(false)}>
                    ביטול
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
};
