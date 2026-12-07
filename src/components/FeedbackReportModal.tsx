import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Bug, Camera, CheckCircle2, Send, Trash2, X } from 'lucide-react';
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
 * Captures a compact JPEG screenshot of the current visible viewport (max 680px wide)
 * so parents immediately see what the child saw — even on mobile & Cloud Sync!
 */
async function captureViewportScreenshot(): Promise<string | undefined> {
  if (typeof window === 'undefined' || typeof document === 'undefined') return undefined;
  try {
    const mod = await import('html2canvas');
    const html2canvas = mod.default;
    const rawCanvas = await html2canvas(document.body, {
      scale: Math.min(1, window.devicePixelRatio ? 1 : 1),
      useCORS: true,
      allowTaint: false,
      logging: false,
      x: window.scrollX,
      y: window.scrollY,
      width: window.innerWidth,
      height: window.innerHeight,
      windowWidth: window.innerWidth,
      windowHeight: window.innerHeight,
      ignoreElements: (el) =>
        el.classList?.contains('report-modal-backdrop') ||
        el.getAttribute?.('data-report-ignore') === 'true',
    });

    const maxW = 680;
    const ratio = rawCanvas.width > maxW ? maxW / rawCanvas.width : 1;
    const targetW = Math.max(1, Math.round(rawCanvas.width * ratio));
    const targetH = Math.max(1, Math.round(rawCanvas.height * ratio));

    const out = document.createElement('canvas');
    out.width = targetW;
    out.height = targetH;
    const ctx = out.getContext('2d');
    if (!ctx) return rawCanvas.toDataURL('image/jpeg', 0.6);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(rawCanvas, 0, 0, targetW, targetH);

    const dataUrl = out.toDataURL('image/jpeg', 0.62);
    // Safety cap: keep screenshots compact (~<180KB) for smooth localStorage & Firebase sync
    if (dataUrl.length > 220_000) {
      return out.toDataURL('image/jpeg', 0.42);
    }
    return dataUrl;
  } catch {
    return undefined;
  }
}

/**
 * Persistent ALWAYS-VISIBLE sticky top utility bar across EVERY screen of Or LaDaat!
 * - Stays pinned cleanly at the top-left (in RTL) without overlapping ANY text, numbers, or icons.
 * - Automatically captures a live screenshot + exact screen name, topic, and active question!
 */
export const FloatingFeedbackReportControl: React.FC<FeedbackReportModalProps> = ({
  context,
  appVersion,
  onSubmitReport,
}) => {
  const [open, setOpen] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [screenshotDataUrl, setScreenshotDataUrl] = useState<string | undefined>(undefined);
  const [category, setCategory] = useState<FeedbackCategory>('bug');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);
  const closeTimerRef = useRef<number | null>(null);

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const closeModal = useCallback(() => {
    clearCloseTimer();
    setSent(false);
    setOpen(false);
    setScreenshotDataUrl(undefined);
  }, [clearCloseTimer]);

  useEffect(() => () => clearCloseTimer(), [clearCloseTimer]);

  const openWithAutoScreenshot = useCallback(async () => {
    if (capturing) return;
    clearCloseTimer();
    setSent(false);
    setCapturing(true);
    const shot = await captureViewportScreenshot();
    setScreenshotDataUrl(shot);
    setCapturing(false);
    setOpen(true);
  }, [capturing, clearCloseTimer]);

  useEffect(() => {
    const onExternalTrigger = () => {
      void openWithAutoScreenshot();
    };
    window.addEventListener('orladaat:open-report', onExternalTrigger);
    return () => window.removeEventListener('orladaat:open-report', onExternalTrigger);
  }, [openWithAutoScreenshot]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeModal();
    };
    window.addEventListener('keydown', onKey);
    const unreg = registerBackHandler(() => {
      closeModal();
      return true;
    });
    return () => {
      window.removeEventListener('keydown', onKey);
      unreg();
    };
  }, [open, closeModal]);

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
      screenshotDataUrl,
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
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      setSent(false);
      setOpen(false);
      setScreenshotDataUrl(undefined);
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
          onClick={() => void openWithAutoScreenshot()}
          disabled={capturing}
          title="דווח על תקלה או הצע שיפור במסך הזה (מצלם מסך אוטומטית ושולח להורים!)"
        >
          {capturing ? <Camera size={15} /> : <Bug size={15} />}
          <span>{capturing ? 'מצלם מסך...' : 'דווח שגיאה / הצעה'}</span>
        </button>
      </div>

      {open && (
        <div
          className="modal-backdrop report-modal-backdrop"
          data-report-ignore="true"
          onClick={closeModal}
        >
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
                  <div className="eyebrow-tag">דיווח ישיר להורים (עם צילום מסך אוטומטי)</div>
                  <h2>דווח על שגיאה או הצעה לשיפור</h2>
                </div>
              </div>
              <button type="button" className="icon-pill" onClick={closeModal} aria-label="סגור">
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
                        `תודה ${childLabel}! הדיווח וצילום המסך נשמרו ונשלחו לאזור ההורים! 💛`,
                        `תודה ${childLabel}! הדיווח וצילום המסך נשמרו ונשלחו לאזור ההורים! 💛`
                      )
                    : 'תודה! הדיווח וצילום המסך נשמרו ונשלחו לאזור ההורים! 💛'}
                </h3>
                <p className="muted-note">אבא ואמא יראו בדיוק את המסך הזה, את צילום המסך ואת מה שכתבת ויוכלו לבדוק ולשפר!</p>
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

                {/* Auto-captured Screenshot Preview */}
                {screenshotDataUrl && (
                  <div className="report-screenshot-preview-box">
                    <div className="report-screenshot-head">
                      <span>📸 צילום מסך צורף אוטומטית!</span>
                      <button
                        type="button"
                        className="btn btn-soft btn-xs"
                        onClick={() => setScreenshotDataUrl(undefined)}
                      >
                        <Trash2 size={13} /> הסר צילום
                      </button>
                    </div>
                    <img
                      src={screenshotDataUrl}
                      alt="צילום המסך שצורף לדיווח"
                      className="report-screenshot-thumb"
                    />
                  </div>
                )}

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
                  <button type="button" className="btn btn-soft" onClick={closeModal}>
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
