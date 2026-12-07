import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  CloudDownload,
  Download,
  ExternalLink,
  FolderOpen,
  Monitor,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import {
  detectUpdatePlatform,
  downloadAndInstallUpdate,
  formatBytesHe,
  openUpdateUrl,
  platformLabelHe,
  refreshWebPwaApp,
  retryInstallDownloadedAndroidApk,
  UPDATE_LINKS,
  type UpdateCheckResult,
  type UpdateDownloadResult,
  type UpdatePlatform,
  type UpdateProgress,
  type UpdateSource,
} from '../utils/appUpdater';
import { registerBackHandler } from '../utils/backNavigation';

interface UpdateCenterPanelProps {
  currentVersion: string;
  updateInfo: UpdateCheckResult | null;
  checking: boolean;
  onCheckNow: () => Promise<void>;
  compact?: boolean;
}

export const UpdateCenterPanel: React.FC<UpdateCenterPanelProps> = ({
  currentVersion,
  updateInfo,
  checking,
  onCheckNow,
  compact = false,
}) => {
  const platform: UpdatePlatform = detectUpdatePlatform();
  const [downloadingSource, setDownloadingSource] = useState<string | null>(null);
  const [progress, setProgress] = useState<UpdateProgress | null>(null);
  const [downloadResult, setDownloadResult] = useState<UpdateDownloadResult | null>(null);
  const [showOtherPlatforms, setShowOtherPlatforms] = useState(false);

  const effectiveInfo: UpdateCheckResult = updateInfo || {
    ok: true,
    hasUpdate: false,
    currentVersion,
    latestVersion: currentVersion,
    sourceUsed: 'none',
    releaseNotes: [],
    androidApkUrl: UPDATE_LINKS.githubReleasesPage,
    windowsExeUrl: UPDATE_LINKS.githubReleasesPage,
    releasePageUrl: UPDATE_LINKS.githubReleasesPage,
    googleDriveFolderUrl: UPDATE_LINKS.googleDriveFolderUrl,
    googleDriveApkUrl: UPDATE_LINKS.googleDriveApkUrl,
    googleDriveExeUrl: UPDATE_LINKS.googleDriveExeUrl,
    checkedAt: 0,
  };

  const handleDownload = async (source: UpdateSource, target: UpdatePlatform) => {
    setDownloadResult(null);
    setProgress({ stage: 'connecting', percent: 0, downloadedBytes: 0, totalBytes: 0 });
    setDownloadingSource(`${source}:${target}`);
    try {
      const res = await downloadAndInstallUpdate(effectiveInfo, source, target, (p) => {
        setProgress(p);
      });
      setDownloadResult(res);
    } finally {
      setDownloadingSource(null);
    }
  };

  const handleRetryAndroidInstall = async () => {
    const res = await retryInstallDownloadedAndroidApk();
    setDownloadResult(res);
  };

  const handleRefreshWeb = async () => {
    setDownloadResult(null);
    const res = await refreshWebPwaApp();
    setDownloadResult(res);
  };

  const isBusy = checking || downloadingSource !== null;
  const targetSizeText =
    platform === 'android'
      ? formatBytesHe(effectiveInfo.androidApkSizeBytes)
      : platform === 'windows'
        ? formatBytesHe(effectiveInfo.windowsExeSizeBytes)
        : '';

  const stageLabelHe = (stage: UpdateProgress['stage']): string => {
    if (stage === 'connecting') return 'מתחבר לשרת ההורדה...';
    if (stage === 'downloading') return 'מוריד קובץ התקנה...';
    if (stage === 'verifying') return 'בודק תקינות הקובץ...';
    return 'פותח את מתקין העדכון...';
  };

  return (
    <div className={`update-center-panel ${compact ? 'compact' : ''}`}>
      <div className="update-meta-strip">
        <div className="update-meta-pills">
          <span className="update-ver-pill">
            גרסה מותקנת: <strong dir="ltr">v{currentVersion}</strong>
          </span>
          <span className="update-platform-pill">
            {platform === 'android' ? <Smartphone size={14} /> : <Monitor size={14} />} {platformLabelHe(platform)}
          </span>
          {updateInfo?.checkedAt ? (
            <span className="update-checked-time">
              בדיקה אחרונה:{' '}
              {new Date(updateInfo.checkedAt).toLocaleTimeString('he-IL', {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
          ) : null}
        </div>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          disabled={isBusy}
          onClick={() => void onCheckNow()}
        >
          <RefreshCw size={15} className={checking ? 'spin' : ''} />
          {checking ? 'בודק ב-GitHub...' : 'בדוק עדכון עכשיו'}
        </button>
      </div>

      {updateInfo && !updateInfo.ok && updateInfo.errorHe && (
        <div className="update-status-card err" role="status">
          <strong>⚠️ {updateInfo.errorHe}</strong>
        </div>
      )}

      {updateInfo && updateInfo.ok && updateInfo.hasUpdate && (
        <div className="update-status-card available" role="status">
          <div className="update-status-head">
            <Sparkles size={20} />
            <div>
              <strong>
                🎉 גרסה חדשה זמינה להורדה: <span dir="ltr">v{updateInfo.latestVersion}</span>!
              </strong>
              <div className="update-status-sub">
                {updateInfo.releaseTitle || `שדרוג מ-v${currentVersion} ל-v${updateInfo.latestVersion}`}
                {targetSizeText ? ` · גודל הקובץ: ${targetSizeText}` : ''}
              </div>
            </div>
          </div>

          {updateInfo.releaseNotes.length > 0 && (
            <ul className="update-notes-list">
              {updateInfo.releaseNotes.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {updateInfo && updateInfo.ok && !updateInfo.hasUpdate && (
        <div className="update-status-card uptodate" role="status">
          <CheckCircle2 size={20} />
          <div>
            <strong>
              ✅ האפליקציה מעודכנת לגרסה האחרונה (<span dir="ltr">v{updateInfo.latestVersion}</span>)!
            </strong>
            <div className="update-status-sub">
              כל ההתקדמות, המטבעות והגדרות הילדים נשמרים אוטומטית בכל עדכון.
            </div>
          </div>
        </div>
      )}

      {/* LIVE DOWNLOAD PROGRESS BAR (Android APK & Windows EXE) */}
      {downloadingSource && progress && (
        <div className="update-progress-box" role="progressbar" aria-valuenow={Math.max(0, progress.percent)}>
          <div className="update-progress-head">
            <span>{stageLabelHe(progress.stage)}</span>
            <strong dir="ltr">
              {progress.percent >= 0 ? `${progress.percent}%` : '...'}
              {progress.downloadedBytes > 0
                ? ` (${formatBytesHe(progress.downloadedBytes)}${
                    progress.totalBytes > 0 ? ` / ${formatBytesHe(progress.totalBytes)}` : ''
                  })`
                : ''}
            </strong>
          </div>
          <div className="update-progress-track">
            <div
              className={`update-progress-fill ${progress.percent < 0 ? 'indeterminate' : ''}`}
              style={{ width: `${progress.percent >= 0 ? Math.max(6, progress.percent) : 45}%` }}
            />
          </div>
        </div>
      )}

      {/* RESULT FEEDBACK & ANDROID ONE-TIME PERMISSION HELPER */}
      {downloadResult && (
        <div
          className={`update-status-card ${
            downloadResult.status === 'error'
              ? 'err'
              : downloadResult.status === 'needs_permission'
                ? 'warn'
                : 'uptodate'
          }`}
          role="status"
        >
          <div>
            <strong>{downloadResult.messageHe}</strong>
            {downloadResult.status === 'needs_permission' && (
              <div style={{ marginTop: 10 }}>
                <button
                  type="button"
                  className="btn btn-accent btn-sm"
                  onClick={() => void handleRetryAndroidInstall()}
                >
                  <ShieldCheck size={16} /> 📦 התקן את הקובץ שירד עכשיו!
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* PRIMARY INSTALL / DOWNLOAD BUTTONS FOR CURRENT DEVICE */}
      <div className="update-actions-grid">
        {platform === 'android' && (
          <>
            <button
              type="button"
              className="btn btn-accent"
              disabled={isBusy}
              onClick={() => void handleDownload('github', 'android')}
            >
              <CloudDownload size={18} />
              {updateInfo?.hasUpdate
                ? `הורד והתקן v${updateInfo.latestVersion} מ-GitHub`
                : 'הורד והתקן APK אחרון מ-GitHub'}
            </button>
            <button
              type="button"
              className="btn btn-soft"
              disabled={isBusy}
              onClick={() => void handleDownload('drive', 'android')}
            >
              <Download size={17} /> הורד קובץ APK מ-Google Drive
            </button>
          </>
        )}

        {platform === 'windows' && (
          <>
            <button
              type="button"
              className="btn btn-accent"
              disabled={isBusy}
              onClick={() => void handleDownload('github', 'windows')}
            >
              <CloudDownload size={18} />
              {updateInfo?.hasUpdate
                ? `הורד והפעל עדכון v${updateInfo.latestVersion} מ-GitHub`
                : 'הורד והפעל התקנה מ-GitHub (.exe)'}
            </button>
            <button
              type="button"
              className="btn btn-soft"
              disabled={isBusy}
              onClick={() => void handleDownload('drive', 'windows')}
            >
              <Download size={17} /> הורד קובץ התקנה מ-Google Drive
            </button>
          </>
        )}

        {platform === 'web' && (
          <>
            <button
              type="button"
              className="btn btn-accent"
              disabled={isBusy}
              onClick={() => void handleRefreshWeb()}
            >
              <RefreshCw size={17} /> רענן לגרסה החדשה בדפדפן
            </button>
            <button
              type="button"
              className="btn btn-soft"
              disabled={isBusy}
              onClick={() => void handleDownload('github', 'android')}
            >
              <Smartphone size={17} /> הורד APK לאנדרואיד (GitHub)
            </button>
            <button
              type="button"
              className="btn btn-soft"
              disabled={isBusy}
              onClick={() => void handleDownload('github', 'windows')}
            >
              <Monitor size={17} /> הורד התקנה ל-Windows (GitHub)
            </button>
          </>
        )}
      </div>

      {/* DIRECT FOLDER / RELEASES LINKS & OTHER DEVICE DOWNLOADS */}
      <div className="update-links-footer">
        <button
          type="button"
          className="btn btn-outline btn-xs"
          onClick={() => void openUpdateUrl(effectiveInfo.googleDriveFolderUrl)}
        >
          <FolderOpen size={14} /> פתח תיקיית Google Drive
        </button>
        <button
          type="button"
          className="btn btn-outline btn-xs"
          onClick={() => void openUpdateUrl(effectiveInfo.releasePageUrl)}
        >
          <ExternalLink size={14} /> פתח עמוד GitHub Releases
        </button>
        {platform !== 'web' && (
          <button
            type="button"
            className="btn btn-outline btn-xs"
            onClick={() => setShowOtherPlatforms((v) => !v)}
          >
            {showOtherPlatforms ? 'הסתר קבצים למכשיר אחר' : 'הורד קובץ למכשיר אחר ▾'}
          </button>
        )}
      </div>

      {showOtherPlatforms && platform !== 'web' && (
        <div className="update-other-devices">
          {platform === 'android' ? (
            <>
              <button
                type="button"
                className="btn btn-soft btn-xs"
                disabled={isBusy}
                onClick={() => void handleDownload('github', 'windows')}
              >
                <Monitor size={14} /> קובץ Windows (.exe) מ-GitHub
              </button>
              <button
                type="button"
                className="btn btn-soft btn-xs"
                onClick={() => void openUpdateUrl(UPDATE_LINKS.googleDriveExeViewUrl)}
              >
                <Monitor size={14} /> קובץ Windows (.exe) מ-Drive
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="btn btn-soft btn-xs"
                disabled={isBusy}
                onClick={() => void handleDownload('github', 'android')}
              >
                <Smartphone size={14} /> קובץ Android (.apk) מ-GitHub
              </button>
              <button
                type="button"
                className="btn btn-soft btn-xs"
                onClick={() => void openUpdateUrl(UPDATE_LINKS.googleDriveApkViewUrl)}
              >
                <Smartphone size={14} /> קובץ Android (.apk) מ-Drive
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
};

interface UpdateModalProps {
  currentVersion: string;
  updateInfo: UpdateCheckResult | null;
  checking: boolean;
  onCheckNow: () => Promise<void>;
  onClose: () => void;
}

export const UpdateModal: React.FC<UpdateModalProps> = ({
  currentVersion,
  updateInfo,
  checking,
  onCheckNow,
  onClose,
}) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const unreg = registerBackHandler(() => {
      onClose();
      return true;
    });
    return () => {
      window.removeEventListener('keydown', onKey);
      unreg();
    };
  }, [onClose]);

  useEffect(() => {
    if (!updateInfo && !checking) {
      void onCheckNow();
    }
  }, [updateInfo, checking, onCheckNow]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card update-modal-card"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="עדכון אפליקציית אור לדעת"
      >
        <div className="modal-header">
          <div className="modal-title-row">
            <span className="topic-emoji-lg">🔄</span>
            <div>
              <div className="eyebrow-tag">מרכז העדכונים · GitHub ו-Google Drive</div>
              <h2>בדיקה והתקנת עדכון לאור לדעת</h2>
            </div>
          </div>
          <button type="button" className="icon-pill" onClick={onClose} aria-label="סגור">
            <X size={20} />
          </button>
        </div>

        <UpdateCenterPanel
          currentVersion={currentVersion}
          updateInfo={updateInfo}
          checking={checking}
          onCheckNow={onCheckNow}
        />
      </div>
    </div>
  );
};
