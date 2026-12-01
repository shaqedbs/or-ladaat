import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  ArrowRight,
  BarChart3,
  Cloud,
  Copy,
  Download,
  Home,
  KeyRound,
  Lock,
  QrCode,
  RefreshCw,
  Settings,
  Sparkles,
  Target,
  Trash2,
  Upload,
} from 'lucide-react';
import { getTopicsBySubject } from '../data/curriculum';
import { createExamPlan, matchTopicsFromSyllabus } from '../engine/examPrep';
import type { AppState, ChildId, CloudProvider, ExamPlan, Subject, SyncStatus } from '../types';
import { formatHebrewDate, getChildSubjects, gradeEstimateDescription, gradeLabel, subjectLabel } from '../utils/hebrew';
import { createInitialAppState, decodePairingCode, encodePairingCode, mergeAppStates } from '../utils/storage';

interface ParentZoneProps {
  state: AppState;
  syncStatus: SyncStatus;
  syncMessage: string;
  onUpdateState: (updater: (prev: AppState) => AppState) => void;
  onTriggerSync: () => Promise<void>;
  onClose: () => void;
  onSwitchChild: () => void;
}

type ParentTab = 'reports' | 'exams' | 'goals' | 'sync' | 'ai';

export const ParentZone: React.FC<ParentZoneProps> = ({
  state,
  syncStatus,
  syncMessage,
  onUpdateState,
  onTriggerSync,
  onClose,
  onSwitchChild,
}) => {
  const [unlocked, setUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [tab, setTab] = useState<ParentTab>('reports');
  const [reportChild, setReportChild] = useState<ChildId>('eliav');

  // Exam creator state
  const [examChild, setExamChild] = useState<ChildId>('eliav');
  const [examSub, setExamSub] = useState<Subject>('math');
  const [examTitle, setExamTitle] = useState('');
  const [examDate, setExamDate] = useState(() => {
    const d = new Date(Date.now() + 5 * 86400000);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });
  const [examSyllabus, setExamSyllabus] = useState('');
  const [examSavedMsg, setExamSavedMsg] = useState('');

  // Settings / Sync state
  const [newPin, setNewPin] = useState('');
  const [provider, setProvider] = useState<CloudProvider>(state.settings.sync.provider);
  const [fbUrl, setFbUrl] = useState(state.settings.sync.firebaseUrl);
  const [familyCode, setFamilyCode] = useState(state.settings.sync.familyCode || 'eliav-hodaya');
  const [sbUrl, setSbUrl] = useState(state.settings.sync.supabaseUrl);
  const [sbKey, setSbKey] = useState(state.settings.sync.supabaseAnonKey);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [pairingInput, setPairingInput] = useState('');
  const [pairingNotice, setPairingNotice] = useState('');
  const [geminiKey, setGeminiKey] = useState(state.settings.geminiApiKey);
  const [copiedMsg, setCopiedMsg] = useState('');

  const pairingCode =
    state.settings.sync.provider !== 'none'
      ? encodePairingCode(state.settings.sync, state.settings.geminiApiKey)
      : '';

  useEffect(() => {
    if (!pairingCode) return;
    let active = true;
    QRCode.toDataURL(pairingCode, { width: 220, margin: 2 })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [pairingCode]);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === state.settings.parentPin) {
      setUnlocked(true);
      setPinError('');
    } else {
      setPinError('קוד שגוי — נסו שוב (קוד ברירת המחדל הראשוני הוא 1234)');
    }
  };

  if (!unlocked) {
    return (
      <div className="subpage-wrap">
        <header className="subpage-header">
          <div className="topbar-nav-group">
            <button type="button" className="btn btn-outline btn-sm btn-home-switch" onClick={onSwitchChild}>
              <Home size={16} /> תפריט ראשי
            </button>
            <button type="button" className="btn btn-soft btn-sm" onClick={onClose}>
              <ArrowRight size={16} /> חזרה
            </button>
          </div>
          <div className="subpage-title">
            <Lock size={20} />
            <h1>אזור הורים מוגן</h1>
          </div>
          <div />
        </header>
        <main className="subpage-main narrow">
          <form className="card-panel pin-card" onSubmit={handleUnlock}>
            <div className="pin-icon">🔒</div>
            <h2>כניסה לאזור ההורים</h2>
            <p className="muted-note">הזינו את קוד ה-PIN (קוד ראשוני: 1234 — ניתן לשנות מיד אחרי הכניסה).</p>
            <input
              type="password"
              inputMode="numeric"
              maxLength={8}
              dir="ltr"
              className="big-answer-input"
              placeholder="••••"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              autoFocus
            />
            {pinError && <div className="inline-warn">{pinError}</div>}
            <button type="submit" className="btn btn-primary btn-lg">
              כניסה
            </button>
          </form>
        </main>
      </div>
    );
  }

  const child = state.profiles[reportChild];

  const handleAssignExam = (e: React.FormEvent) => {
    e.preventDefault();
    const targetChild = state.profiles[examChild];
    const matched = matchTopicsFromSyllabus(examSub, examSyllabus, targetChild.grade);
    const topicIds = matched.length
      ? matched
      : getTopicsBySubject(examSub)
          .filter((t) => t.grade === targetChild.grade)
          .slice(0, 3)
          .map((t) => t.id);

    const plan = createExamPlan({
      childId: examChild,
      subject: examSub,
      title: examTitle || `מבחן ב${subjectLabel(examSub)}`,
      examDateIso: examDate,
      syllabusText: examSyllabus,
      topicIds,
      createdBy: 'parent',
    });

    onUpdateState((prev) => ({
      ...prev,
      exams: { ...prev.exams, [plan.id]: plan },
    }));
    setExamTitle('');
    setExamSyllabus('');
    setExamSavedMsg(`המבחן "${plan.title}" נשמר ויופיע מיד במסך הבית של ${targetChild.name}!`);
  };

  const handleSaveSync = async (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        sync: {
          ...prev.settings.sync,
          provider,
          firebaseUrl: fbUrl.trim(),
          familyCode: familyCode.trim() || 'eliav-hodaya',
          supabaseUrl: sbUrl.trim(),
          supabaseAnonKey: sbKey.trim(),
        },
        updatedAt: Date.now(),
      },
    }));
    setTimeout(() => {
      onTriggerSync();
    }, 150);
  };

  const handleApplyPairing = () => {
    const decoded = decodePairingCode(pairingInput);
    if (!decoded) {
      setPairingNotice('קוד הצימוד אינו תקין — ודאו שהעתקתם את כל הקוד שמתחיל ב-ORLADAAT:');
      return;
    }
    setProvider(decoded.sync.provider);
    setFbUrl(decoded.sync.firebaseUrl);
    setFamilyCode(decoded.sync.familyCode);
    setSbUrl(decoded.sync.supabaseUrl);
    setSbKey(decoded.sync.supabaseAnonKey);
    if (decoded.geminiApiKey) setGeminiKey(decoded.geminiApiKey);

    onUpdateState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        geminiApiKey: decoded.geminiApiKey || prev.settings.geminiApiKey,
        sync: decoded.sync,
        updatedAt: Date.now(),
      },
    }));
    setPairingInput('');
    setPairingNotice('המכשיר חובר בהצלחה לענן המשפחתי! מסנכרן נתונים עכשיו...');
    setTimeout(() => onTriggerSync(), 200);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `or-ladaat-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as AppState;
        if (parsed.profiles?.eliav && parsed.profiles?.hodaya) {
          onUpdateState(() => mergeAppStates(createInitialAppState(), parsed));
          setPairingNotice('הגיבוי שוחזר ומוזג בהצלחה (כולל שמירה על פרופיל תהילה)!');
        }
      } catch {
        setPairingNotice('קובץ הגיבוי אינו תקין.');
      }
    };
    reader.readAsText(file);
  };

  const copyText = (txt: string, label: string) => {
    navigator.clipboard?.writeText(txt).then(() => {
      setCopiedMsg(`${label} הועתק!`);
      setTimeout(() => setCopiedMsg(''), 2500);
    });
  };

  const resetDiagnostic = (cid: ChildId, sub: Subject) => {
    onUpdateState((prev) => {
      const target = prev.profiles[cid];
      return {
        ...prev,
        profiles: {
          ...prev.profiles,
          [cid]: {
            ...target,
            diagnostics: {
              ...target.diagnostics,
              [sub]: {
                subject: sub,
                status: 'not-started',
                currentEstGrade: target.grade,
                strandEstimates: {},
                answers: [],
                recommendedTopicIds: [],
                strengths: [],
                areasToGrow: [],
                updatedAt: Date.now(),
              },
            },
            updatedAt: Date.now(),
          },
        },
      };
    });
  };

  const firebaseRulesSnippet = `{
  "rules": {
    "or_ladaat_families": {
      "$familyHash": {
        ".read": true,
        ".write": true
      }
    }
  }
}`;

  const supabaseSqlSnippet = `create table if not exists or_ladaat_sync (
  family_hash text primary key,
  payload jsonb not null,
  updated_at timestamptz default now()
);
alter table or_ladaat_sync enable row level security;
create policy "or_ladaat_rw" on or_ladaat_sync for all using (true) with check (true);`;

  const childSubjects = getChildSubjects(child);

  return (
    <div className="subpage-wrap">
      <header className="subpage-header">
        <div className="topbar-nav-group">
          <button type="button" className="btn btn-outline btn-sm btn-home-switch" onClick={onSwitchChild}>
            <Home size={16} /> תפריט ראשי
          </button>
          <button type="button" className="btn btn-soft btn-sm" onClick={onClose}>
            <ArrowRight size={16} /> יציאה מאזור ההורים
          </button>
        </div>
        <div className="subpage-title">
          <Settings size={21} />
          <h1>אזור הורים — מעקב, מבחנים וסנכרון ענן</h1>
        </div>
        <button type="button" className="btn btn-soft btn-sm" onClick={onTriggerSync}>
          <RefreshCw size={15} className={syncStatus === 'syncing' ? 'spin' : ''} /> סנכרן עכשיו
        </button>
      </header>

      <main className="subpage-main">
        <div className="section-switch-bar wrap">
          <button type="button" className={`seg-btn ${tab === 'reports' ? 'active' : ''}`} onClick={() => setTab('reports')}>
            <BarChart3 size={16} /> דוחות ומיפוי
          </button>
          <button type="button" className={`seg-btn ${tab === 'exams' ? 'active' : ''}`} onClick={() => setTab('exams')}>
            <Target size={16} /> הגדרת מבחנים
          </button>
          <button type="button" className={`seg-btn ${tab === 'goals' ? 'active' : ''}`} onClick={() => setTab('goals')}>
            <KeyRound size={16} /> יעדים והגדרות
          </button>
          <button type="button" className={`seg-btn ${tab === 'sync' ? 'active' : ''}`} onClick={() => setTab('sync')}>
            <Cloud size={16} /> סנכרון בין מכשירים
          </button>
          <button type="button" className={`seg-btn ${tab === 'ai' ? 'active' : ''}`} onClick={() => setTab('ai')}>
            <Sparkles size={16} /> בינה מלאכותית (אופציונלי)
          </button>
        </div>

        {/* TAB 1: REPORTS */}
        {tab === 'reports' && (
          <div className="games-stack">
            <div className="child-switch-row">
              {(['eliav', 'hodaya', 'tehila'] as ChildId[]).map((cid) => (
                <button
                  key={cid}
                  type="button"
                  className={`filter-pill ${reportChild === cid ? 'active' : ''}`}
                  onClick={() => setReportChild(cid)}
                >
                  {state.profiles[cid].name} ({gradeLabel(state.profiles[cid].grade)})
                </button>
              ))}
            </div>

            <section className="card-panel">
              <h2>תמונת מצב — {child.name}</h2>
              <div className="parent-kpi-grid">
                <div className="kpi-box">
                  <span>תרגילים היום</span>
                  <strong>
                    {child.todayExercises} / {child.dailyGoalCount}
                  </strong>
                </div>
                <div className="kpi-box">
                  <span>רצף ימים</span>
                  <strong>🔥 {child.streakDays} ימים</strong>
                </div>
                <div className="kpi-box">
                  <span>סך אימונים שהושלמו</span>
                  <strong>{child.sessions.length}</strong>
                </div>
                {child.id === 'tehila' ? (
                  <div className="kpi-box">
                    <span>אותיות ומילים שנכתבו</span>
                    <strong>✏️ {child.tracedLetters?.length || 0}</strong>
                  </div>
                ) : (
                  <div className="kpi-box">
                    <span>נקודות ניסיון (XP)</span>
                    <strong>⭐ {child.xp}</strong>
                  </div>
                )}
              </div>

              <div className="diag-report-grid">
                {childSubjects.map((sub) => {
                  const d = child.diagnostics[sub];
                  if (!d) return null;
                  return (
                    <div key={sub} className="diag-report-card">
                      <div className="diag-report-head">
                        <h3>{subjectLabel(sub)}</h3>
                        <button
                          type="button"
                          className="btn btn-soft btn-xs"
                          onClick={() => resetDiagnostic(child.id, sub)}
                        >
                          אפס אבחון
                        </button>
                      </div>
                      {d.status === 'completed' ? (
                        <>
                          <p>
                            <strong>רמה מאובחנת:</strong> {gradeEstimateDescription(d.currentEstGrade, child.grade)}
                          </p>
                          <p>
                            <strong>חוזקות:</strong> {d.strengths.join(', ') || '—'}
                          </p>
                          <p>
                            <strong>נקודות לחיזוק:</strong> {d.areasToGrow.join(', ') || 'הכל מאוזן!'}
                          </p>
                        </>
                      ) : (
                        <p className="muted-note">
                          {d.status === 'in-progress'
                            ? `אבחון באמצע (${d.answers.length} שאלות הושלמו).`
                            : 'האבחון הראשוני טרם בוצע.'}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="card-panel">
              <h3>מיפוי שליטה לפי נושאים</h3>
              {childSubjects.map((sub) => {
                const topics = getTopicsBySubject(sub);
                const practiced = topics.filter((t) => child.mastery[t.id]);
                return (
                  <div key={sub} className="mastery-group">
                    <h4>{subjectLabel(sub)}</h4>
                    {practiced.length === 0 ? (
                      <p className="muted-note">עדיין לא תורגלו נושאים במקצוע זה.</p>
                    ) : (
                      <div className="mastery-bars">
                        {practiced.map((t) => {
                          const m = child.mastery[t.id];
                          return (
                            <div key={t.id} className="mastery-bar-row">
                              <div className="mastery-bar-label">
                                <span>
                                  {t.icon} {t.title} ({gradeLabel(t.grade)})
                                </span>
                                <strong>
                                  {m.score}% ({m.correct}/{m.attempts})
                                </strong>
                              </div>
                              <div className="progress-track">
                                <div className="progress-fill" style={{ width: `${m.score}%` }} />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </section>
          </div>
        )}

        {/* TAB 2: ASSIGN EXAMS */}
        {tab === 'exams' && (
          <div className="games-stack">
            <form className="card-panel" onSubmit={handleAssignExam}>
              <h2>הגדרת משימת הכנה למבחן עבור אליאב או הודיה</h2>
              <p className="muted-note">המבחן שתגדירו כאן יופיע אוטומטית על כרטיס הילד במסך הפתיחה ובמסך הבית!</p>
              <div className="form-grid-2">
                <label className="field-label">
                  עבור מי המבחן?
                  <select className="text-input" value={examChild} onChange={(e) => setExamChild(e.target.value as ChildId)}>
                    <option value="eliav">אליאב (כיתה ו׳)</option>
                    <option value="hodaya">הודיה (כיתה ד׳)</option>
                  </select>
                </label>
                <label className="field-label">
                  מקצוע
                  <select className="text-input" value={examSub} onChange={(e) => setExamSub(e.target.value as Subject)}>
                    <option value="math">חשבון וגאומטריה</option>
                    <option value="english">אנגלית</option>
                  </select>
                </label>
                <label className="field-label">
                  כותרת המבחן
                  <input
                    type="text"
                    className="text-input"
                    placeholder="למשל: מבחן מסכם מחצית א׳"
                    value={examTitle}
                    onChange={(e) => setExamTitle(e.target.value)}
                    required
                  />
                </label>
                <label className="field-label">
                  תאריך המבחן
                  <input
                    type="date"
                    className="text-input"
                    value={examDate}
                    onChange={(e) => setExamDate(e.target.value)}
                    required
                  />
                </label>
              </div>
              <label className="field-label">
                פירוט חומר המבחן (האפליקציה תתאים אוטומטית נושאים ותבנה תוכנית יומית!)
                <textarea
                  className="text-area"
                  rows={3}
                  placeholder="למשל: שברים פשוטים, שטח משולש, אחוזים..."
                  value={examSyllabus}
                  onChange={(e) => setExamSyllabus(e.target.value)}
                />
              </label>
              {examSavedMsg && <div className="info-banner">{examSavedMsg}</div>}
              <button type="submit" className="btn btn-primary">
                שמור ושלח לילד/ה
              </button>
            </form>

            <section className="card-panel">
              <h3>מבחנים קיימים ({Object.keys(state.exams).length})</h3>
              {Object.values(state.exams).length === 0 ? (
                <p className="muted-note">אין מבחנים מוגדרים כרגע.</p>
              ) : (
                <div className="study-days-list">
                  {Object.values(state.exams).map((ex: ExamPlan) => (
                    <div key={ex.id} className="study-day-row">
                      <div className="day-badge">{state.profiles[ex.childId].name}</div>
                      <div className="day-info">
                        <strong>
                          {ex.title} ({subjectLabel(ex.subject)})
                        </strong>
                        <div className="day-topics-list">
                          תאריך: {formatHebrewDate(ex.examDateIso)} · {ex.topicIds.length} נושאים
                        </div>
                      </div>
                      <button
                        type="button"
                        className="icon-pill"
                        onClick={() =>
                          onUpdateState((prev) => {
                            const next = { ...prev.exams };
                            delete next[ex.id];
                            return { ...prev, exams: next };
                          })
                        }
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 3: GOALS & SETTINGS */}
        {tab === 'goals' && (
          <div className="games-stack">
            <section className="card-panel">
              <h2>יעד יומי גמיש לכל ילד</h2>
              <div className="form-grid-2">
                {(['eliav', 'hodaya', 'tehila'] as ChildId[]).map((cid) => (
                  <label key={cid} className="field-label">
                    יעד תרגילים יומי ל{state.profiles[cid].name} ({gradeLabel(state.profiles[cid].grade)})
                    <input
                      type="number"
                      min={3}
                      max={40}
                      className="text-input"
                      value={state.profiles[cid].dailyGoalCount}
                      onChange={(e) => {
                        const val = Math.max(3, Math.min(40, Number(e.target.value) || 8));
                        onUpdateState((prev) => ({
                          ...prev,
                          profiles: {
                            ...prev.profiles,
                            [cid]: { ...prev.profiles[cid], dailyGoalCount: val, updatedAt: Date.now() },
                          },
                        }));
                      }}
                    />
                  </label>
                ))}
              </div>
            </section>

            <section className="card-panel">
              <h2>הגדרות קול, אנגלית וקוד PIN</h2>
              <div className="form-grid-2">
                <label className="field-label">
                  מבטא הקראה באנגלית
                  <select
                    className="text-input"
                    value={state.settings.englishAccent}
                    onChange={(e) =>
                      onUpdateState((prev) => ({
                        ...prev,
                        settings: {
                          ...prev.settings,
                          englishAccent: e.target.value as 'en-US' | 'en-GB',
                          updatedAt: Date.now(),
                        },
                      }))
                    }
                  >
                    <option value="en-US">אנגלית אמריקאית (US)</option>
                    <option value="en-GB">אנגלית בריטית (UK)</option>
                  </select>
                </label>

                <label className="field-label">
                  תרגול דיבור במיקרופון
                  <select
                    className="text-input"
                    value={state.settings.speechMicEnabled ? 'on' : 'off'}
                    onChange={(e) =>
                      onUpdateState((prev) => ({
                        ...prev,
                        settings: {
                          ...prev.settings,
                          speechMicEnabled: e.target.value === 'on',
                          updatedAt: Date.now(),
                        },
                      }))
                    }
                  >
                    <option value="on">מופעל</option>
                    <option value="off">כבוי</option>
                  </select>
                </label>
              </div>

              <div className="pin-change-row">
                <label className="field-label">
                  שינוי קוד PIN להורים (4–8 ספרות)
                  <input
                    type="password"
                    inputMode="numeric"
                    className="text-input"
                    placeholder="קוד חדש..."
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value)}
                  />
                </label>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={newPin.trim().length < 4}
                  onClick={() => {
                    onUpdateState((prev) => ({
                      ...prev,
                      settings: { ...prev.settings, parentPin: newPin.trim(), updatedAt: Date.now() },
                    }));
                    setNewPin('');
                    setCopiedMsg('קוד ה-PIN עודכן בהצלחה!');
                    setTimeout(() => setCopiedMsg(''), 2500);
                  }}
                >
                  עדכן PIN
                </button>
              </div>
              {copiedMsg && <div className="info-banner">{copiedMsg}</div>}
            </section>
          </div>
        )}

        {/* TAB 4: CLOUD SYNC & CROSS-DEVICE PAIRING */}
        {tab === 'sync' && (
          <div className="games-stack">
            <form className="card-panel" onSubmit={handleSaveSync}>
              <h2>☁️ סנכרון אוטומטי בענן בין מחשב Windows לנייד Android</h2>
              <p className="muted-note">
                חיבור חד-פעמי לענן חינמי (Firebase או Supabase) שומר את כל ההתקדמות של אליאב והודיה אוטומטית — גם אם הם לומדים בו-זמנית משני מכשירים שונים!
              </p>

              <div className="form-grid-2">
                <label className="field-label">
                  ספק ענן חינמי
                  <select
                    className="text-input"
                    value={provider}
                    onChange={(e) => setProvider(e.target.value as CloudProvider)}
                  >
                    <option value="none">ללא ענן (שמירה מקומית בלבד)</option>
                    <option value="firebase-rtdb">Firebase Realtime Database (הכי פשוט — כתובת אחת!)</option>
                    <option value="supabase">Supabase (חינמי וקבוע)</option>
                  </select>
                </label>

                <label className="field-label">
                  קוד משפחה סודי (זהה בכל המכשירים שלכם)
                  <input
                    type="text"
                    dir="ltr"
                    className="text-input"
                    placeholder="eliav-hodaya-5786"
                    value={familyCode}
                    onChange={(e) => setFamilyCode(e.target.value)}
                  />
                </label>
              </div>

              {provider === 'firebase-rtdb' && (
                <div className="cloud-guide-box">
                  <label className="field-label">
                    כתובת Firebase Realtime Database URL
                    <input
                      type="url"
                      dir="ltr"
                      className="text-input"
                      placeholder="https://my-family-app-default-rtdb.europe-west1.firebasedatabase.app"
                      value={fbUrl}
                      onChange={(e) => setFbUrl(e.target.value)}
                      required
                    />
                  </label>
                  <details className="guide-details">
                    <summary>📖 מדריך הקמה מהיר ב-2 דקות (בחינם לתמיד)</summary>
                    <ol>
                      <li>נכנסים אל <code>console.firebase.google.com</code> ולוחצים <strong>Add project</strong>.</li>
                      <li>בתפריט בצד לוחצים <strong>Build → Realtime Database → Create Database</strong> (אפשר לבחור אזור Europe).</li>
                      <li>מעתיקים את כתובת ה-URL שמתחילה ב-<code>https://...firebasedatabase.app</code> ומדביקים למעלה.</li>
                      <li>בלשונית <strong>Rules</strong> ב-Firebase מדביקים את הכלל הבא ולוחצים Publish (כדי שלא יפוג אחרי 30 יום):</li>
                    </ol>
                    <div className="code-copy-box" dir="ltr">
                      <pre>{firebaseRulesSnippet}</pre>
                      <button
                        type="button"
                        className="btn btn-soft btn-xs"
                        onClick={() => copyText(firebaseRulesSnippet, 'כללי Firebase')}
                      >
                        <Copy size={14} /> העתק
                      </button>
                    </div>
                  </details>
                </div>
              )}

              {provider === 'supabase' && (
                <div className="cloud-guide-box">
                  <div className="form-grid-2">
                    <label className="field-label">
                      Supabase Project URL
                      <input
                        type="url"
                        dir="ltr"
                        className="text-input"
                        placeholder="https://xxxx.supabase.co"
                        value={sbUrl}
                        onChange={(e) => setSbUrl(e.target.value)}
                        required
                      />
                    </label>
                    <label className="field-label">
                      Supabase Anon Key
                      <input
                        type="password"
                        dir="ltr"
                        className="text-input"
                        placeholder="eyJhbGciOi..."
                        value={sbKey}
                        onChange={(e) => setSbKey(e.target.value)}
                        required
                      />
                    </label>
                  </div>
                  <details className="guide-details">
                    <summary>📖 פקודת SQL חד-פעמית ל-Supabase SQL Editor</summary>
                    <div className="code-copy-box" dir="ltr">
                      <pre>{supabaseSqlSnippet}</pre>
                      <button
                        type="button"
                        className="btn btn-soft btn-xs"
                        onClick={() => copyText(supabaseSqlSnippet, 'פקודת SQL')}
                      >
                        <Copy size={14} /> העתק
                      </button>
                    </div>
                  </details>
                </div>
              )}

              <div className="sync-action-row" style={{ marginTop: 14 }}>
                <button type="submit" className="btn btn-primary">
                  <Cloud size={16} /> שמור והפעל סנכרון ענן
                </button>
                <span className="muted-note">
                  סטטוס:{' '}
                  <strong>
                    {syncMessage ||
                      (syncStatus === 'unconfigured'
                        ? 'שמירה מקומית בלבד (טרם חובר ענן)'
                        : syncStatus === 'synced'
                          ? 'מסונכרן לענן ✓'
                          : syncStatus === 'offline'
                            ? 'אופליין — יסתנכרן בחיבור'
                            : 'מוכן')}
                  </strong>
                </span>
              </div>
              {copiedMsg && <div className="info-banner">{copiedMsg}</div>}
            </form>

            {/* Quick Device Pairing via QR / Code */}
            <section className="card-panel">
              <h3>
                <QrCode size={18} /> חיבור מהיר של מכשיר נוסף (מחשב ↔ אנדרואיד)
              </h3>
              {pairingCode ? (
                <div className="pairing-grid">
                  {qrDataUrl && <img src={qrDataUrl} alt="QR קוד לחיבור מכשיר" className="qr-image" />}
                  <div>
                    <p>
                      אחרי שהגדרתם את הענן במכשיר אחד, העתיקו את קוד הצימוד ושלחו לעצמכם (למשל בוואטסאפ) כדי להדביק בטלפון/טאבלט של הילדים — והוא יסתנכרן מיד!
                    </p>
                    <button
                      type="button"
                      className="btn btn-soft btn-sm"
                      onClick={() => copyText(pairingCode, 'קוד צימוד')}
                    >
                      <Copy size={15} /> העתק קוד צימוד למכשיר נוסף
                    </button>
                  </div>
                </div>
              ) : (
                <p className="muted-note">הגדירו למעלה חיבור ענן כדי להפיק קוד QR וקוד צימוד מהיר למכשירים נוספים.</p>
              )}

              <div className="pairing-paste-row">
                <input
                  type="text"
                  dir="ltr"
                  className="text-input"
                  placeholder="הדביקו כאן קוד צימוד ממכשיר אחר (ORLADAAT:...)"
                  value={pairingInput}
                  onChange={(e) => setPairingInput(e.target.value)}
                />
                <button type="button" className="btn btn-primary btn-sm" onClick={handleApplyPairing} disabled={!pairingInput.trim()}>
                  חבר מכשיר
                </button>
              </div>
              {pairingNotice && <div className="info-banner">{pairingNotice}</div>}
            </section>

            {/* Offline JSON Backup */}
            <section className="card-panel">
              <h3>💾 גיבוי ושחזור מקומי (קובץ JSON)</h3>
              <div className="sync-action-row">
                <button type="button" className="btn btn-soft btn-sm" onClick={handleExportJson}>
                  <Download size={16} /> הורד קובץ גיבוי
                </button>
                <label className="btn btn-soft btn-sm file-btn">
                  <Upload size={16} /> שחזר מקובץ גיבוי
                  <input type="file" accept=".json" hidden onChange={handleImportJson} />
                </label>
              </div>
            </section>
          </div>
        )}

        {/* TAB 5: OPTIONAL GEMINI AI */}
        {tab === 'ai' && (
          <section className="card-panel">
            <h2>✨ חיבור אופציונלי ל-Gemini AI</h2>
            <p className="muted-note">
              האפליקציה עובדת <strong>בצורה מלאה וחינמית גם בלי AI</strong> בעזרת מנוע השאלות הדינמי המובנה! אם תרצו להוסיף יכולת ניתוח חופשי של דפי מבחן ויצירת שאלות והסברים מותאמים אישית, אפשר להדביק כאן מפתח חינמי מ-Google AI Studio.
            </p>
            <label className="field-label">
              Gemini API Key (נשמר בצורה מקומית ומסתנכרן בין המכשירים שלכם)
              <input
                type="password"
                dir="ltr"
                className="text-input"
                placeholder="AIzaSy..."
                value={geminiKey}
                onChange={(e) => setGeminiKey(e.target.value)}
              />
            </label>
            <div className="sync-action-row">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  onUpdateState((prev) => ({
                    ...prev,
                    settings: { ...prev.settings, geminiApiKey: geminiKey.trim(), updatedAt: Date.now() },
                  }));
                  setCopiedMsg(geminiKey.trim() ? 'מפתח ה-AI נשמר והופעל!' : 'חיבור ה-AI כובה (המנוע המובנה פעיל).');
                  setTimeout(() => setCopiedMsg(''), 3000);
                }}
              >
                שמור הגדרת AI
              </button>
            </div>
            {copiedMsg && <div className="info-banner">{copiedMsg}</div>}
          </section>
        )}
      </main>
    </div>
  );
};
