import { Capacitor, registerPlugin } from '@capacitor/core';

export type UpdatePlatform = 'android' | 'windows' | 'web';
export type UpdateSource = 'github' | 'drive';

export interface UpdateProgress {
  stage: 'connecting' | 'downloading' | 'verifying' | 'installing';
  percent: number;
  downloadedBytes: number;
  totalBytes: number;
}

export interface UpdateCheckResult {
  ok: boolean;
  hasUpdate: boolean;
  currentVersion: string;
  latestVersion: string;
  sourceUsed: 'github' | 'pages-manifest' | 'none';
  publishedAt?: string;
  releaseTitle?: string;
  releaseNotes: string[];
  androidApkUrl: string;
  androidApkSizeBytes?: number;
  windowsExeUrl: string;
  windowsExeSizeBytes?: number;
  releasePageUrl: string;
  googleDriveFolderUrl: string;
  googleDriveApkUrl: string;
  googleDriveExeUrl: string;
  checkedAt: number;
  errorHe?: string;
}

export interface UpdateDownloadResult {
  ok: boolean;
  status:
    | 'installer_launched'
    | 'needs_permission'
    | 'downloaded'
    | 'opened_browser'
    | 'pwa_reloading'
    | 'error';
  messageHe: string;
  savedPath?: string;
}

interface OrLaDaatUpdaterPluginInterface {
  getAppInfo: () => Promise<{
    versionName: string;
    versionCode: number;
    canInstallPackages: boolean;
    hasDownloadedApk: boolean;
  }>;
  downloadAndInstallApk: (opts: { url: string; fileName?: string }) => Promise<{
    ok: boolean;
    status?: string;
    apkReady?: boolean;
    error?: string;
  }>;
  installDownloadedApk: () => Promise<{
    ok: boolean;
    status?: string;
    apkReady?: boolean;
    error?: string;
  }>;
  openExternalUrl: (opts: { url: string }) => Promise<{ ok: boolean; error?: string }>;
  addListener: (
    eventName: string,
    listenerFunc: (data: Record<string, unknown>) => void
  ) => Promise<{ remove: () => Promise<void> }>;
}

interface DesktopUpdaterBridge {
  isElectron?: boolean;
  platform?: string;
  downloadAndRunUpdate?: (payload: {
    url: string;
    fileName?: string;
    autoLaunch?: boolean;
  }) => Promise<{ ok: boolean; status?: string; savedPath?: string; error?: string }>;
  openExternalUrl?: (url: string) => Promise<{ ok: boolean }>;
  onUpdateProgress?: (cb: (data: UpdateProgress) => void) => () => void;
}

const OrLaDaatUpdater = registerPlugin<OrLaDaatUpdaterPluginInterface>('OrLaDaatUpdater');

export const UPDATE_LINKS = {
  githubRepo: 'shaqedbs/or-ladaat',
  githubLatestApi: 'https://api.github.com/repos/shaqedbs/or-ladaat/releases/latest',
  githubReleasesPage: 'https://github.com/shaqedbs/or-ladaat/releases/latest',
  pagesManifestUrl: 'https://shaqedbs.github.io/or-ladaat/version.json',
  googleDriveFolderUrl: 'https://drive.google.com/drive/folders/1emT6SDD6XheN5uovvMV5V0iVSnYJSFOJ',
  googleDriveApkUrl: 'https://drive.google.com/uc?export=download&id=1OEhy9CulsQBHKkre2QhBwT8PBkbNxdE9',
  googleDriveExeUrl: 'https://drive.google.com/uc?export=download&id=1kTibHtikw1bwkszVIEr_0k5dyliQ3VFe',
  googleDriveApkViewUrl: 'https://drive.google.com/file/d/1OEhy9CulsQBHKkre2QhBwT8PBkbNxdE9/view',
  googleDriveExeViewUrl: 'https://drive.google.com/file/d/1kTibHtikw1bwkszVIEr_0k5dyliQ3VFe/view',
} as const;

function getNativeAndroidUpdater(): OrLaDaatUpdaterPluginInterface | null {
  if (typeof window === 'undefined') return null;
  try {
    if (Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('OrLaDaatUpdater')) {
      return OrLaDaatUpdater;
    }
  } catch {
    // Web / Electron
  }
  return null;
}

function getDesktopUpdater(): DesktopUpdaterBridge | null {
  if (typeof window === 'undefined') return null;
  const b = (window as unknown as { orLaDaatDesktop?: DesktopUpdaterBridge }).orLaDaatDesktop;
  return b?.isElectron ? b : null;
}

export function detectUpdatePlatform(): UpdatePlatform {
  if (typeof window === 'undefined') return 'web';
  try {
    if (Capacitor.isNativePlatform()) return 'android';
  } catch {
    // ignore
  }
  if (getDesktopUpdater()?.isElectron) return 'windows';
  return 'web';
}

export function platformLabelHe(platform: UpdatePlatform): string {
  if (platform === 'android') return 'Android (APK)';
  if (platform === 'windows') return 'מחשב Windows (.exe)';
  return 'דפדפן (Web / PWA)';
}

export function cleanVersion(v: string): string {
  return String(v || '')
    .trim()
    .replace(/^v/i, '')
    .split(/[-+]/)[0]
    .trim();
}

/** Returns >0 if a > b, <0 if a < b, 0 if equal. */
export function compareSemver(a: string, b: string): number {
  const pa = cleanVersion(a)
    .split('.')
    .map((n) => parseInt(n, 10) || 0);
  const pb = cleanVersion(b)
    .split('.')
    .map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < len; i++) {
    const va = pa[i] ?? 0;
    const vb = pb[i] ?? 0;
    if (va !== vb) return va - vb;
  }
  return 0;
}

export function formatBytesHe(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.round(bytes / 1024)} KB`;
}

function parseReleaseNotes(body: string): string[] {
  return String(body || '')
    .split(/\r?\n/)
    .map((line) =>
      line
        .trim()
        .replace(/^[-*•]\s+/, '')
        .replace(/\*\*/g, '')
        .replace(/`/g, '')
        .trim()
    )
    .filter((line) => line.length >= 6 && !line.startsWith('#'))
    .slice(0, 7);
}

async function fetchJsonWithTimeout<T>(url: string, headers: Record<string, string>, timeoutMs = 8500): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'GET',
      headers,
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return (await res.json()) as T;
  } finally {
    window.clearTimeout(timer);
  }
}

interface GitHubReleasePayload {
  tag_name?: string;
  name?: string;
  body?: string;
  published_at?: string;
  html_url?: string;
  assets?: { name?: string; browser_download_url?: string; size?: number }[];
}

interface PagesManifestPayload {
  version?: string;
  publishedAt?: string;
  releaseTitle?: string;
  releaseNotesHe?: string[];
  androidApkUrl?: string;
  windowsExeUrl?: string;
  releasePageUrl?: string;
  googleDriveFolderUrl?: string;
  googleDriveApkUrl?: string;
  googleDriveExeUrl?: string;
}

interface ParsedReleaseCandidate {
  version: string;
  source: 'github' | 'pages-manifest';
  publishedAt?: string;
  releaseTitle?: string;
  releaseNotes: string[];
  androidApkUrl: string;
  androidApkSizeBytes?: number;
  windowsExeUrl: string;
  windowsExeSizeBytes?: number;
  releasePageUrl: string;
  googleDriveFolderUrl: string;
  googleDriveApkUrl: string;
  googleDriveExeUrl: string;
}

/**
 * Checks BOTH GitHub Releases API and the fast GitHub Pages manifest (`version.json`)
 * in parallel and picks the freshest valid version available!
 */
export async function checkForAppUpdate(currentVersion: string): Promise<UpdateCheckResult> {
  const now = Date.now();
  const cleanCurrent = cleanVersion(currentVersion);

  const fallbackUrls = {
    androidApkUrl: `${UPDATE_LINKS.githubReleasesPage}`,
    windowsExeUrl: `${UPDATE_LINKS.githubReleasesPage}`,
    releasePageUrl: UPDATE_LINKS.githubReleasesPage,
    googleDriveFolderUrl: UPDATE_LINKS.googleDriveFolderUrl,
    googleDriveApkUrl: UPDATE_LINKS.googleDriveApkUrl,
    googleDriveExeUrl: UPDATE_LINKS.googleDriveExeUrl,
  };

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      ok: false,
      hasUpdate: false,
      currentVersion: cleanCurrent,
      latestVersion: cleanCurrent,
      sourceUsed: 'none',
      releaseNotes: [],
      ...fallbackUrls,
      checkedAt: now,
      errorHe: 'אין חיבור אינטרנט כרגע — התחברו לרשת ונסו שוב לבדוק עדכונים.',
    };
  }

  const candidates: ParsedReleaseCandidate[] = [];

  try {
    const gh = await fetchJsonWithTimeout<GitHubReleasePayload>(
      UPDATE_LINKS.githubLatestApi,
      { Accept: 'application/vnd.github+json' },
      8500
    );
    if (gh?.tag_name) {
      const ver = cleanVersion(gh.tag_name || '');
      if (ver) {
        const assets = Array.isArray(gh.assets) ? gh.assets : [];
        const apkAsset = assets.find((a) => String(a.name || '').toLowerCase().endsWith('.apk'));
        const exeAsset = assets.find((a) => String(a.name || '').toLowerCase().endsWith('.exe'));
        candidates.push({
          version: ver,
          source: 'github',
          publishedAt: gh.published_at,
          releaseTitle: gh.name || `גרסה ${ver}`,
          releaseNotes: parseReleaseNotes(gh.body || ''),
          androidApkUrl:
            apkAsset?.browser_download_url ||
            `https://github.com/${UPDATE_LINKS.githubRepo}/releases/download/v${ver}/OrLaDaat-Android.apk`,
          androidApkSizeBytes: apkAsset?.size,
          windowsExeUrl:
            exeAsset?.browser_download_url ||
            `https://github.com/${UPDATE_LINKS.githubRepo}/releases/download/v${ver}/OrLaDaat-Setup-Windows-x64.exe`,
          windowsExeSizeBytes: exeAsset?.size,
          releasePageUrl: gh.html_url || UPDATE_LINKS.githubReleasesPage,
          googleDriveFolderUrl: UPDATE_LINKS.googleDriveFolderUrl,
          googleDriveApkUrl: UPDATE_LINKS.googleDriveApkUrl,
          googleDriveExeUrl: UPDATE_LINKS.googleDriveExeUrl,
        });
      }
    }
  } catch {
    // Fallback to fast rate-limit-free GitHub Pages version.json manifest below
  }

  if (candidates.length === 0) {
    try {
      const m = await fetchJsonWithTimeout<PagesManifestPayload>(
        `${UPDATE_LINKS.pagesManifestUrl}?t=${now}`,
        { Accept: 'application/json' },
        7000
      );
      if (m?.version) {
        const ver = cleanVersion(m.version || '');
        if (ver) {
          candidates.push({
            version: ver,
            source: 'pages-manifest',
            publishedAt: m.publishedAt,
            releaseTitle: m.releaseTitle || `גרסה ${ver}`,
            releaseNotes: Array.isArray(m.releaseNotesHe) ? m.releaseNotesHe : [],
            androidApkUrl:
              m.androidApkUrl ||
              `https://github.com/${UPDATE_LINKS.githubRepo}/releases/download/v${ver}/OrLaDaat-Android.apk`,
            windowsExeUrl:
              m.windowsExeUrl ||
              `https://github.com/${UPDATE_LINKS.githubRepo}/releases/download/v${ver}/OrLaDaat-Setup-Windows-x64.exe`,
            releasePageUrl: m.releasePageUrl || UPDATE_LINKS.githubReleasesPage,
            googleDriveFolderUrl: m.googleDriveFolderUrl || UPDATE_LINKS.googleDriveFolderUrl,
            googleDriveApkUrl: m.googleDriveApkUrl || UPDATE_LINKS.googleDriveApkUrl,
            googleDriveExeUrl: m.googleDriveExeUrl || UPDATE_LINKS.googleDriveExeUrl,
          });
        }
      }
    } catch {
      // handled below
    }
  }

  if (candidates.length === 0) {
    return {
      ok: false,
      hasUpdate: false,
      currentVersion: cleanCurrent,
      latestVersion: cleanCurrent,
      sourceUsed: 'none',
      releaseNotes: [],
      ...fallbackUrls,
      checkedAt: now,
      errorHe: 'לא הצלחנו ליצור קשר עם GitHub כרגע. ניתן עדיין לפתוח ישירות את תיקיית Google Drive או את עמוד GitHub למטה.',
    };
  }

  // Pick highest semver; on tie prefer GitHub API (includes exact asset sizes & live notes)
  candidates.sort((a, b) => {
    const cmp = compareSemver(b.version, a.version);
    if (cmp !== 0) return cmp;
    return a.source === 'github' ? -1 : 1;
  });

  const best = candidates[0];
  return {
    ok: true,
    hasUpdate: compareSemver(best.version, cleanCurrent) > 0,
    currentVersion: cleanCurrent,
    latestVersion: best.version,
    sourceUsed: best.source,
    publishedAt: best.publishedAt,
    releaseTitle: best.releaseTitle,
    releaseNotes: best.releaseNotes,
    androidApkUrl: best.androidApkUrl,
    androidApkSizeBytes: best.androidApkSizeBytes,
    windowsExeUrl: best.windowsExeUrl,
    windowsExeSizeBytes: best.windowsExeSizeBytes,
    releasePageUrl: best.releasePageUrl,
    googleDriveFolderUrl: best.googleDriveFolderUrl,
    googleDriveApkUrl: best.googleDriveApkUrl,
    googleDriveExeUrl: best.googleDriveExeUrl,
    checkedAt: now,
  };
}

export async function openUpdateUrl(url: string): Promise<void> {
  const clean = String(url || '').trim();
  if (!clean) return;
  const androidPlugin = getNativeAndroidUpdater();
  if (androidPlugin) {
    try {
      const res = await androidPlugin.openExternalUrl({ url: clean });
      if (res?.ok) return;
    } catch {
      // fall through
    }
  }
  const desktop = getDesktopUpdater();
  if (desktop?.openExternalUrl) {
    try {
      const res = await desktop.openExternalUrl(clean);
      if (res?.ok) return;
    } catch {
      // fall through
    }
  }
  window.open(clean, '_blank', 'noopener,noreferrer');
}

export async function refreshWebPwaApp(): Promise<UpdateDownloadResult> {
  try {
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.update().catch(() => {})));
    }
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k.startsWith('or-ladaat-')).map((k) => caches.delete(k)));
    }
  } catch {
    // ignore
  }
  window.setTimeout(() => {
    window.location.reload();
  }, 350);
  return {
    ok: true,
    status: 'pwa_reloading',
    messageHe: 'מרענן את האפליקציה ומוריד את הגרסה החדשה בדפדפן...',
  };
}

export async function retryInstallDownloadedAndroidApk(): Promise<UpdateDownloadResult> {
  const androidPlugin = getNativeAndroidUpdater();
  if (!androidPlugin) {
    return { ok: false, status: 'error', messageHe: 'זמין רק באפליקציית האנדרואיד.' };
  }
  try {
    const res = await androidPlugin.installDownloadedApk();
    if (res.ok && res.status === 'installer_launched') {
      return {
        ok: true,
        status: 'installer_launched',
        messageHe: 'נפתח חלון העדכון של אנדרואיד! לחצו על "עדכן" (Update) כדי להשלים את ההתקנה.',
      };
    }
    if (res.ok && res.status === 'needs_permission') {
      return {
        ok: true,
        status: 'needs_permission',
        messageHe:
          'נפתח מסך ההרשאה של אנדרואיד: הפעילו את המתג "אפשר ממקור זה" עבור אור לדעת, חזרו אחורה ולחצו על "התקן את הקובץ שירד עכשיו".',
      };
    }
    return {
      ok: false,
      status: 'error',
      messageHe: res.error || 'לא הצלחנו לפתוח את מתקין הקובץ — נסו להוריד שוב.',
    };
  } catch {
    return { ok: false, status: 'error', messageHe: 'שגיאה בפתיחת מתקין אנדרואיד.' };
  }
}

/**
 * Downloads & launches the installer natively on Android / Windows (with live progress!),
 * or opens the direct download link cleanly on Web / when Google Drive requires browser confirmation.
 */
export async function downloadAndInstallUpdate(
  info: UpdateCheckResult,
  source: UpdateSource,
  targetPlatform: UpdatePlatform,
  onProgress?: (p: UpdateProgress) => void
): Promise<UpdateDownloadResult> {
  const runningPlatform = detectUpdatePlatform();

  // 1) Native Android in-app APK downloader & Package Installer launcher
  if (runningPlatform === 'android' && targetPlatform === 'android') {
    const androidPlugin = getNativeAndroidUpdater();
    const apkUrl = source === 'github' ? info.androidApkUrl : info.googleDriveApkUrl;
    if (androidPlugin) {
      let listenerHandle: { remove: () => Promise<void> } | null = null;
      try {
        if (onProgress) {
          listenerHandle = await androidPlugin.addListener('downloadProgress', (ev) => {
            onProgress({
              stage: (ev.stage as UpdateProgress['stage']) || 'downloading',
              percent: Number(ev.percent ?? -1),
              downloadedBytes: Number(ev.downloadedBytes ?? 0),
              totalBytes: Number(ev.totalBytes ?? 0),
            });
          });
        }
        const res = await androidPlugin.downloadAndInstallApk({
          url: apkUrl,
          fileName: 'OrLaDaat-Android.apk',
        });
        if (res.ok && res.status === 'installer_launched') {
          return {
            ok: true,
            status: 'installer_launched',
            messageHe: 'הקובץ ירד בהצלחה ונפתח חלון העדכון! לחצו על "עדכן" (Update) — כל הנתונים נשמרים.',
          };
        }
        if (res.ok && res.status === 'needs_permission') {
          return {
            ok: true,
            status: 'needs_permission',
            messageHe:
              'הקובץ ירד ומוכן! פעם אחת בלבד יש להפעיל במסך שנפתח את "אפשר ממקור זה", לחזור לאפליקציה וללחוץ "📦 התקן את הקובץ שירד עכשיו".',
          };
        }
        if (res.status === 'html_fallback') {
          await openUpdateUrl(source === 'drive' ? UPDATE_LINKS.googleDriveApkViewUrl : info.releasePageUrl);
          return {
            ok: true,
            status: 'opened_browser',
            messageHe: 'נפתח קישור ההורדה בדפדפן — לחצו על הורדה ולאחר מכן פתחו את קובץ ה-APK כדי לעדכן.',
          };
        }
        return {
          ok: false,
          status: 'error',
          messageHe: res.error || 'לא הצלחנו להוריד את העדכון בתוך האפליקציה — ניתן לנסות דרך Google Drive או GitHub.',
        };
      } catch {
        // Fallback cleanly to opening external download URL
        await openUpdateUrl(apkUrl);
        return {
          ok: true,
          status: 'opened_browser',
          messageHe: 'נפתח קישור ההורדה בדפדפן — לאחר ההורדה פתחו את הקובץ ולחצו "עדכן".',
        };
      } finally {
        if (listenerHandle) {
          listenerHandle.remove().catch(() => {});
        }
      }
    }
  }

  // 1b) Explicit Web/PWA refresh target
  if (targetPlatform === 'web') {
    return refreshWebPwaApp();
  }

  // 2) Native Windows Electron in-app downloader & NSIS Setup launcher
  const desktop = getDesktopUpdater();
  if (runningPlatform === 'windows' && desktop?.downloadAndRunUpdate) {
    const isExeTarget = targetPlatform === 'windows';
    const fileUrl = isExeTarget
      ? source === 'github'
        ? info.windowsExeUrl
        : UPDATE_LINKS.googleDriveExeViewUrl
      : source === 'github'
        ? info.androidApkUrl
        : info.googleDriveApkUrl;

    // Large 95MB .exe on Google Drive always shows Drive's virus-scan confirm screen -> open browser directly
    if (source === 'drive' && isExeTarget) {
      await openUpdateUrl(UPDATE_LINKS.googleDriveExeViewUrl);
      return {
        ok: true,
        status: 'opened_browser',
        messageHe: 'נפתח קובץ ההתקנה ב-Google Drive — לחצו על "הורד בכל זאת" והריצו את קובץ ההתקנה שירד.',
      };
    }

    const unsubscribe = onProgress && desktop.onUpdateProgress ? desktop.onUpdateProgress(onProgress) : null;
    try {
      const res = await desktop.downloadAndRunUpdate({
        url: fileUrl,
        fileName: isExeTarget ? 'OrLaDaat-Setup-Windows-x64.exe' : 'OrLaDaat-Android.apk',
        autoLaunch: isExeTarget,
      });
      if (res.ok && res.status === 'installer_launched') {
        return {
          ok: true,
          status: 'installer_launched',
          savedPath: res.savedPath,
          messageHe: 'קובץ ההתקנה ירד ואשף העדכון נפתח! האפליקציה תיסגר אוטומטית כדי שהעדכון יסתיים חלק.',
        };
      }
      if (res.ok && res.status === 'downloaded') {
        return {
          ok: true,
          status: 'downloaded',
          savedPath: res.savedPath,
          messageHe: `הקובץ נשמר בתיקיית ההורדות (${res.savedPath || ''}) ונפתח בסייר הקבצים!`,
        };
      }
      if (res.status === 'html_fallback') {
        await openUpdateUrl(source === 'drive' ? UPDATE_LINKS.googleDriveFolderUrl : info.releasePageUrl);
        return {
          ok: true,
          status: 'opened_browser',
          messageHe: 'נפתח קישור ההורדה בדפדפן כדי להשלים את ההורדה.',
        };
      }
      return {
        ok: false,
        status: 'error',
        messageHe: res.error || 'ההורדה נכשלה — ניתן להוריד ישירות מהקישורים ל-GitHub או ל-Google Drive.',
      };
    } finally {
      if (unsubscribe) unsubscribe();
    }
  }

  // 3) Web / PWA: trigger direct file download or open Drive page
  const directUrl =
    targetPlatform === 'android'
      ? source === 'github'
        ? info.androidApkUrl
        : UPDATE_LINKS.googleDriveApkViewUrl
      : source === 'github'
        ? info.windowsExeUrl
        : UPDATE_LINKS.googleDriveExeViewUrl;

  await openUpdateUrl(directUrl);
  return {
    ok: true,
    status: 'opened_browser',
    messageHe:
      targetPlatform === 'android'
        ? 'התחילה הורדת קובץ האנדרואיד (OrLaDaat-Android.apk) — פתחו אותו בסיום ההורדה ולחצו "עדכן".'
        : 'התחילה הורדת קובץ ה-Windows (.exe) — הריצו אותו בסיום ההורדה כדי לעדכן את האפליקציה.',
  };
}
