package il.family.orladaat;

import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.BufferedInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Native Android in-app updater for Or LaDaat:
 * - Downloads updated OrLaDaat-Android.apk from allowlisted GitHub Releases or Google Drive URLs
 *   with live progress notifications back to JS.
 * - Verifies APK ZIP header ("PK") so HTML scan/warning pages are gracefully opened in browser.
 * - Handles Android 8+ "Install unknown apps" permission screen smoothly & launches Android's
 *   native system Package Installer ("Update") dialog via FileProvider!
 */
@CapacitorPlugin(name = "OrLaDaatUpdater")
public class OrLaDaatUpdaterPlugin extends Plugin {
    private static final String[] ALLOWED_HOSTS = new String[] {
        "github.com",
        "api.github.com",
        "objects.githubusercontent.com",
        "release-assets.githubusercontent.com",
        "github-releases.githubusercontent.com",
        "shaqedbs.github.io",
        "drive.google.com",
        "drive.usercontent.google.com",
        "doc-00-00-docs.googleusercontent.com",
        "googleusercontent.com"
    };

    private final ExecutorService downloadExecutor = Executors.newSingleThreadExecutor();
    private volatile boolean isDownloading = false;

    private boolean isHostAllowed(String urlStr) {
        try {
            URL u = new URL(urlStr);
            if (!"https".equalsIgnoreCase(u.getProtocol())) return false;
            String host = u.getHost();
            if (host == null) return false;
            String lower = host.toLowerCase(Locale.ROOT);
            for (String allowed : ALLOWED_HOSTS) {
                if (lower.equals(allowed) || lower.endsWith("." + allowed)) {
                    return true;
                }
            }
            return false;
        } catch (Exception e) {
            return false;
        }
    }

    private File getApkDestinationFile(Context ctx) {
        File dir = new File(ctx.getCacheDir(), "updates");
        if (!dir.exists()) {
            //noinspection ResultOfMethodCallIgnored
            dir.mkdirs();
        }
        return new File(dir, "OrLaDaat-Update.apk");
    }

    private boolean isValidApkFile(File file) {
        if (file == null || !file.exists() || file.length() < 100_000) return false;
        try (InputStream is = new BufferedInputStream(new java.io.FileInputStream(file))) {
            byte[] header = new byte[4];
            int n = is.read(header);
            return n == 4 && header[0] == 0x50 && header[1] == 0x4B && header[2] == 0x03 && header[3] == 0x04;
        } catch (Exception e) {
            return false;
        }
    }

    private void emitProgress(String stage, int percent, long downloadedBytes, long totalBytes) {
        JSObject ev = new JSObject();
        ev.put("stage", stage);
        ev.put("percent", percent);
        ev.put("downloadedBytes", downloadedBytes);
        ev.put("totalBytes", totalBytes);
        notifyListeners("downloadProgress", ev);
    }

    @PluginMethod
    public void getAppInfo(PluginCall call) {
        Context ctx = getContext();
        JSObject ret = new JSObject();
        try {
            PackageManager pm = ctx.getPackageManager();
            PackageInfo info = pm.getPackageInfo(ctx.getPackageName(), 0);
            ret.put("versionName", info.versionName != null ? info.versionName : "0.0.0");
            long vCode = Build.VERSION.SDK_INT >= Build.VERSION_CODES.P
                ? info.getLongVersionCode()
                : info.versionCode;
            ret.put("versionCode", vCode);
            boolean canInstall = Build.VERSION.SDK_INT < Build.VERSION_CODES.O || pm.canRequestPackageInstalls();
            ret.put("canInstallPackages", canInstall);
            ret.put("hasDownloadedApk", isValidApkFile(getApkDestinationFile(ctx)));
        } catch (Exception e) {
            ret.put("versionName", "0.0.0");
            ret.put("versionCode", 0);
            ret.put("canInstallPackages", true);
            ret.put("hasDownloadedApk", false);
        }
        call.resolve(ret);
    }

    @PluginMethod
    public void downloadAndInstallApk(PluginCall call) {
        String urlStr = call.getString("url", "");
        if (urlStr == null || urlStr.trim().isEmpty() || !isHostAllowed(urlStr.trim())) {
            JSObject ret = new JSObject();
            ret.put("ok", false);
            ret.put("status", "invalid_url");
            ret.put("error", "כתובת ההורדה אינה מאושרת.");
            call.resolve(ret);
            return;
        }
        if (isDownloading) {
            JSObject ret = new JSObject();
            ret.put("ok", false);
            ret.put("status", "busy");
            ret.put("error", "הורדה כבר נמצאת בתהליך...");
            call.resolve(ret);
            return;
        }

        final String initialUrl = urlStr.trim();
        final Context ctx = getContext();
        isDownloading = true;

        downloadExecutor.execute(() -> {
            HttpURLConnection conn = null;
            File tmpFile = new File(getApkDestinationFile(ctx).getParentFile(), "OrLaDaat-Update.apk.part");
            File destFile = getApkDestinationFile(ctx);
            try {
                emitProgress("connecting", 0, 0, 0);
                String currentUrl = initialUrl;
                int redirects = 0;

                while (redirects < 8) {
                    if (!isHostAllowed(currentUrl)) {
                        throw new SecurityException("Redirect to unapproved host blocked");
                    }
                    URL url = new URL(currentUrl);
                    conn = (HttpURLConnection) url.openConnection();
                    conn.setInstanceFollowRedirects(false);
                    conn.setConnectTimeout(15000);
                    conn.setReadTimeout(30000);
                    conn.setRequestProperty("User-Agent", "OrLaDaat-Android-Updater/1.0");
                    conn.setRequestProperty("Accept", "application/vnd.android.package-archive, application/octet-stream, */*");

                    int code = conn.getResponseCode();
                    if (code == HttpURLConnection.HTTP_MOVED_PERM
                        || code == HttpURLConnection.HTTP_MOVED_TEMP
                        || code == HttpURLConnection.HTTP_SEE_OTHER
                        || code == 307
                        || code == 308) {
                        String loc = conn.getHeaderField("Location");
                        conn.disconnect();
                        if (loc == null || loc.trim().isEmpty()) {
                            throw new IllegalStateException("Empty redirect location");
                        }
                        currentUrl = new URL(url, loc).toString();
                        redirects++;
                        continue;
                    }
                    break;
                }

                if (conn == null) {
                    throw new IllegalStateException("No connection opened");
                }
                int responseCode = conn.getResponseCode();
                if (responseCode < 200 || responseCode >= 300) {
                    throw new IllegalStateException("HTTP " + responseCode);
                }

                String contentType = conn.getContentType();
                if (contentType != null && contentType.toLowerCase(Locale.ROOT).contains("text/html")) {
                    JSObject ret = new JSObject();
                    ret.put("ok", false);
                    ret.put("status", "html_fallback");
                    ret.put("error", "הקישור דורש אישור הורדה בדפדפן.");
                    call.resolve(ret);
                    return;
                }

                long totalBytes = Build.VERSION.SDK_INT >= Build.VERSION_CODES.N
                    ? conn.getContentLengthLong()
                    : conn.getContentLength();

                try (
                    InputStream in = new BufferedInputStream(conn.getInputStream());
                    FileOutputStream out = new FileOutputStream(tmpFile)
                ) {
                    byte[] buffer = new byte[16384];
                    byte[] magicBuf = new byte[4];
                    int magicFilled = 0;
                    long downloaded = 0;
                    long lastEmitMs = 0;
                    boolean checkedMagic = false;
                    int read;
                    while ((read = in.read(buffer)) != -1) {
                        if (!checkedMagic && read > 0) {
                            int need = Math.min(read, 4 - magicFilled);
                            System.arraycopy(buffer, 0, magicBuf, magicFilled, need);
                            magicFilled += need;
                            if (magicFilled == 4) {
                                checkedMagic = true;
                                boolean isZip =
                                    magicBuf[0] == 0x50 &&
                                    magicBuf[1] == 0x4B &&
                                    magicBuf[2] == 0x03 &&
                                    magicBuf[3] == 0x04;
                                if (!isZip) {
                                    // Probably a Google Drive HTML confirmation page
                                    out.close();
                                    //noinspection ResultOfMethodCallIgnored
                                    tmpFile.delete();
                                    JSObject ret = new JSObject();
                                    ret.put("ok", false);
                                    ret.put("status", "html_fallback");
                                    ret.put("error", "הקישור החזיר עמוד אינטרנט במקום קובץ APK — נפתח בדפדפן להורדה.");
                                    call.resolve(ret);
                                    return;
                                }
                            }
                        }
                        out.write(buffer, 0, read);
                        downloaded += read;
                        long now = System.currentTimeMillis();
                        if (now - lastEmitMs >= 160) {
                            lastEmitMs = now;
                            int pct = totalBytes > 0 ? (int) Math.min(99, (downloaded * 100L) / totalBytes) : -1;
                            emitProgress("downloading", pct, downloaded, Math.max(0, totalBytes));
                        }
                    }
                    out.flush();
                    emitProgress("verifying", 100, downloaded, Math.max(downloaded, totalBytes));
                }

                if (!isValidApkFile(tmpFile)) {
                    //noinspection ResultOfMethodCallIgnored
                    tmpFile.delete();
                    JSObject ret = new JSObject();
                    ret.put("ok", false);
                    ret.put("status", "invalid_apk");
                    ret.put("error", "קובץ ההתקנה שירד אינו תקין — נסו להוריד מחדש או דרך הדפדפן.");
                    call.resolve(ret);
                    return;
                }

                if (destFile.exists()) {
                    //noinspection ResultOfMethodCallIgnored
                    destFile.delete();
                }
                if (!tmpFile.renameTo(destFile)) {
                    throw new IllegalStateException("Failed to move APK into cache/updates");
                }

                // Trigger native Android Package Installer (or request one-time permission on Android 8+)
                JSObject installRes = launchInstallerForFile(ctx, destFile);
                call.resolve(installRes);
            } catch (Exception e) {
                //noinspection ResultOfMethodCallIgnored
                tmpFile.delete();
                JSObject ret = new JSObject();
                ret.put("ok", false);
                ret.put("status", "error");
                ret.put("error", e.getMessage() != null ? e.getMessage() : "שגיאה בהורדת העדכון");
                call.resolve(ret);
            } finally {
                if (conn != null) {
                    try {
                        conn.disconnect();
                    } catch (Exception ignored) {
                    }
                }
                isDownloading = false;
            }
        });
    }

    @PluginMethod
    public void installDownloadedApk(PluginCall call) {
        Context ctx = getContext();
        File destFile = getApkDestinationFile(ctx);
        if (!isValidApkFile(destFile)) {
            JSObject ret = new JSObject();
            ret.put("ok", false);
            ret.put("status", "not_found");
            ret.put("error", "לא נמצא קובץ התקנה מוכן — לחצו שוב על הורדת העדכון.");
            call.resolve(ret);
            return;
        }
        call.resolve(launchInstallerForFile(ctx, destFile));
    }

    private JSObject launchInstallerForFile(Context ctx, File apkFile) {
        JSObject ret = new JSObject();
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                && !ctx.getPackageManager().canRequestPackageInstalls()) {
                Intent permIntent = new Intent(
                    Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                    Uri.parse("package:" + ctx.getPackageName())
                );
                permIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(permIntent);
                ret.put("ok", true);
                ret.put("status", "needs_permission");
                ret.put("apkReady", true);
                return ret;
            }

            Uri apkUri = FileProvider.getUriForFile(
                ctx,
                ctx.getPackageName() + ".fileprovider",
                apkFile
            );
            Intent installIntent = new Intent(Intent.ACTION_VIEW);
            installIntent.setDataAndType(apkUri, "application/vnd.android.package-archive");
            installIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(installIntent);
            emitProgress("installing", 100, apkFile.length(), apkFile.length());
            ret.put("ok", true);
            ret.put("status", "installer_launched");
            ret.put("apkReady", true);
            return ret;
        } catch (Exception e) {
            ret.put("ok", false);
            ret.put("status", "install_error");
            ret.put("error", e.getMessage() != null ? e.getMessage() : "לא הצלחנו לפתוח את מתקין האפליקציות.");
            return ret;
        }
    }

    @PluginMethod
    public void openExternalUrl(PluginCall call) {
        String urlStr = call.getString("url", "");
        if (urlStr == null || urlStr.trim().isEmpty() || !isHostAllowed(urlStr.trim())) {
            JSObject ret = new JSObject();
            ret.put("ok", false);
            call.resolve(ret);
            return;
        }
        try {
            Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(urlStr.trim()));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            JSObject ret = new JSObject();
            ret.put("ok", true);
            call.resolve(ret);
        } catch (Exception e) {
            JSObject ret = new JSObject();
            ret.put("ok", false);
            ret.put("error", e.getMessage() != null ? e.getMessage() : "לא הצלחנו לפתוח את הדפדפן.");
            call.resolve(ret);
        }
    }

    @Override
    protected void handleOnDestroy() {
        super.handleOnDestroy();
        try {
            downloadExecutor.shutdownNow();
        } catch (Exception ignored) {
        }
    }
}
