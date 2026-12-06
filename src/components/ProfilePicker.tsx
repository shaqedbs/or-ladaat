import React from 'react';
import { Cloud, CloudDownload, CloudOff, Download, Lock, RefreshCw, Sparkles, Volume2, VolumeX } from 'lucide-react';
import type { AppState, ChildId, SyncStatus } from '../types';
import type { UpdateCheckResult } from '../utils/appUpdater';
import { daysUntil, getChildRank, getDailyQuote, gradeLabel } from '../utils/hebrew';
import { speakHebrew } from '../utils/sound';
import { ChildAvatar } from './Avatars';
import { SmileyBadge } from './SmileyBadge';

interface ProfilePickerProps {
  state: AppState;
  syncStatus: SyncStatus;
  canInstallPwa: boolean;
  updateInfo?: UpdateCheckResult | null;
  checkingUpdate?: boolean;
  onSelectChild: (id: ChildId) => void;
  onOpenParent: () => void;
  onToggleSound: () => void;
  onTriggerSync: () => void;
  onInstallPwa: () => void;
  onOpenUpdateModal?: () => void;
}

export const ProfilePicker: React.FC<ProfilePickerProps> = ({
  state,
  syncStatus,
  canInstallPwa,
  updateInfo,
  checkingUpdate,
  onSelectChild,
  onOpenParent,
  onToggleSound,
  onTriggerSync,
  onInstallPwa,
  onOpenUpdateModal,
}) => {
  const quote = getDailyQuote();
  const children: ChildId[] = ['eliav', 'hodaya', 'tehila'];
  const unreadReportsCount = (state.feedbackReports || []).filter((r) => r.status === 'new').length;
  const hasUpdate = Boolean(updateInfo?.ok && updateInfo.hasUpdate);

  const renderSyncBadge = () => {
    if (syncStatus === 'syncing') {
      return (
        <span className="sync-pill syncing">
          <RefreshCw size={14} className="spin" /> מסנכרן...
        </span>
      );
    }
    if (syncStatus === 'synced') {
      return (
        <button type="button" className="sync-pill synced" onClick={onTriggerSync} title="סנכרן עכשיו">
          <Cloud size={14} /> מסונכרן לענן ✓
        </button>
      );
    }
    if (syncStatus === 'offline') {
      return (
        <span className="sync-pill offline">
          <CloudOff size={14} /> מצב אופליין (יישמר בחיבור)
        </span>
      );
    }
    if (syncStatus === 'error') {
      return (
        <button type="button" className="sync-pill error" onClick={onOpenParent}>
          <CloudOff size={14} /> שגיאת סנכרון — בדקו בהורים
        </button>
      );
    }
    return (
      <button type="button" className="sync-pill local" onClick={onOpenParent}>
        <Cloud size={14} /> חיבור ענן בין מכשירים (בהגדרות הורים)
      </button>
    );
  };

  return (
    <div className="welcome-page">
      <header className="welcome-topbar">
        <div className="brand-chip">
          <img src="./assets/icon-192.png" alt="אור לדעת" className="brand-logo-img" />
          <div>
            <div className="brand-name">אור לדעת</div>
            <div className="brand-sub">אליאב · הודיה · תהילה</div>
          </div>
        </div>

        <div className="welcome-actions">
          {renderSyncBadge()}
          {canInstallPwa && (
            <button type="button" className="btn btn-soft btn-sm" onClick={onInstallPwa}>
              <Download size={16} /> התקן אפליקציה
            </button>
          )}
          {onOpenUpdateModal && (
            <button
              type="button"
              className={`btn btn-sm ${hasUpdate ? 'btn-update-available' : 'btn-soft'}`}
              onClick={onOpenUpdateModal}
              title="בדיקה והורדת עדכון אפליקציה מ-GitHub או Google Drive"
            >
              {hasUpdate ? (
                <>
                  <CloudDownload size={15} /> עדכון חדש <span dir="ltr">v{updateInfo?.latestVersion}</span>
                </>
              ) : (
                <>
                  <RefreshCw size={14} className={checkingUpdate ? 'spin' : ''} /> עדכונים
                </>
              )}
            </button>
          )}
          <button
            type="button"
            className="icon-pill"
            onClick={onToggleSound}
            title={state.settings.soundEnabled ? 'השתק צלילים' : 'הפעל צלילים'}
            aria-label="השתק או הפעל צלילים"
          >
            {state.settings.soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
          <button type="button" className="btn btn-outline btn-sm" onClick={onOpenParent}>
            <Lock size={15} /> אזור הורים
            {unreadReportsCount > 0 && <span className="unread-badge-dot">{unreadReportsCount}</span>}
          </button>
        </div>
      </header>

      <main className="welcome-main">
        {hasUpdate && onOpenUpdateModal && (
          <div className="welcome-update-strip" role="status">
            <span>
              🎉 זמין עדכון חדש לאור לדעת (<strong dir="ltr">v{updateInfo?.latestVersion}</strong>) ב-GitHub וב-Google Drive!
            </span>
            <button type="button" className="btn btn-accent btn-xs" onClick={onOpenUpdateModal}>
              <CloudDownload size={14} /> הורד והתקן עכשיו
            </button>
          </div>
        )}

        <div className="welcome-hero-copy">
          <h1>שלום! מי מתחיל ללמוד עכשיו?</h1>
          <p>בחרו את התמונה והשם שלכם וצאו למסע למידה שמח, רגוע ומותאם בדיוק בשבילכם.</p>
        </div>

        <section className="profile-grid profile-grid-3" aria-label="בחירת פרופיל">
          {children.map((id) => {
            const child = state.profiles[id];
            const rank = getChildRank(child);
            const isTehila = id === 'tehila';
            const upcomingExams = Object.values(state.exams).filter(
              (e) => e.childId === id && daysUntil(e.examDateIso) >= 0
            );
            const mathDone = child.diagnostics.math?.status === 'completed';
            const geoDone = child.diagnostics.geometry?.status === 'completed';
            const engDone = child.diagnostics.english?.status === 'completed';
            const hebDone = child.diagnostics.hebrew?.status === 'completed';

            return (
              <button
                key={id}
                type="button"
                className={`profile-card profile-${id}`}
                onClick={() => {
                  if (isTehila && state.settings.soundEnabled) {
                    speakHebrew('שלום תהילה! בואי נשחק ונלמד לקרוא ולכתוב!');
                  }
                  onSelectChild(id);
                }}
              >
                <div className="profile-card-glow" />
                <div className="profile-avatar-wrap">
                  <ChildAvatar avatarId={child.avatarId} frameId={child.frameId} size={108} alt={child.name} />
                  {child.activeSmileyId && (
                    <span className="profile-smiley-pin">
                      <SmileyBadge smileyId={child.activeSmileyId} size={38} />
                    </span>
                  )}
                </div>
                <div className="profile-name">{isTehila ? 'תְּהִילָּה' : child.name}</div>
                <div className="profile-grade">
                  {gradeLabel(child.grade)} · {rank.title}
                </div>

                <div className="profile-meta-row">
                  <span className="meta-chip">⭐ {child.xp} נק׳</span>
                  <span className="meta-chip">🪙 {child.coins} מטבעות</span>
                  {child.streakDays > 0 && <span className="meta-chip">🔥 {child.streakDays} ימים</span>}
                </div>

                <div className="profile-status-row">
                  {isTehila ? (
                    <>
                      <span className={`mini-status ${hebDone ? 'done' : ''}`}>
                        📖 קְרִיאָה {hebDone ? '✓ מותאם' : '· היכרות'}
                      </span>
                      <span className="mini-status done">✏️ כְּתִיבָה</span>
                      <span className="mini-status done">🔢 חֶשְׁבּוֹן</span>
                    </>
                  ) : (
                    <>
                      <span className={`mini-status ${mathDone ? 'done' : ''}`}>
                        🔢 חשבון {mathDone ? '✓' : '· היכרות'}
                      </span>
                      <span className={`mini-status ${geoDone ? 'done' : ''}`}>
                        📐 גאומטריה {geoDone ? '✓' : '· היכרות'}
                      </span>
                      <span className={`mini-status ${engDone ? 'done' : ''}`}>
                        🔤 אנגלית {engDone ? '✓' : '· היכרות'}
                      </span>
                    </>
                  )}
                </div>

                {(child.parentNotes || []).some((n) => !n.seen) && (
                  <div className="profile-gift-tag">💌 יש לך הפתעה מההורים!</div>
                )}

                {upcomingExams.length > 0 && (
                  <div className="profile-exam-tag">
                    🎯 יש {upcomingExams.length === 1 ? 'מבחן קרוב להכנה!' : `${upcomingExams.length} מבחנים להכנה!`}
                  </div>
                )}

                <span className="profile-cta">
                  {isTehila
                    ? '🌟 בּוֹאִי נְשַׂחֵק וְנִלְמַד ←'
                    : child.gender === 'male'
                      ? 'בוא נתחיל ללמוד ←'
                      : 'בואי נתחיל ללמוד ←'}
                </span>
              </button>
            );
          })}
        </section>

        <aside className="wisdom-banner">
          <Sparkles size={18} className="wisdom-icon" />
          <div>
            <div className="wisdom-text">״{quote.text}״</div>
            <div className="wisdom-source">{quote.source}</div>
          </div>
        </aside>
      </main>
    </div>
  );
};
