package il.family.orladaat;

import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.content.pm.SigningInfo;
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
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.regex.Pattern;

/**
 * Native Android in-app updater for Or LaDaat:
 * - Downloads updated OrLaDaat-Android.apk strictly from allowlisted GitHub Releases or approved Google Drive paths
 *   with live progress notifications back to JS and per-hop redirect validation.
 * - Verifies APK ZIP header ("PK"), optional SHA-256 checksum, packageName, and signing certificate match
 *   against the currently installed app before invoking Android's system Package Installer.
 * - Handles Android 8+ "Install unknown apps" permission screen smoothly & launches Android's
 *   native system Package Installer ("Update") dialog via FileProvider!
 */
@CapacitorPlugin(name = "OrLaDaatUpdater")
public class OrLaDaatUpdaterPlugin extends Plugin {
    private static final String GITHUB_REPO_PREFIX = "/shaqedbs/or-ladaat/";
    private static final String GITHUB_RELEASES_PREFIX = "/shaqedbs/or-ladaat/releases/";
    private static final String DRIVE_FOLDER_PATH = "/drive/folders/1emT6SDD6XheN5uovvMV5V0iVSnYJSFOJ";
    private static final Set<String> APPROVED_DRIVE_FILE_IDS = new HashSet<>(Arrays.asList(
        "1OEhy9CulsQBHKkre2QhBwT8PBkbNxdE9",
        "1kTibHtikw1bwkszVIEr_0k5dyliQ3VFe"
    ));
    private static final Set<String> APPROVED_GITHUB_ASSET_HOSTS = new HashSet<>(Arrays.asList(
        "objects.githubusercontent.com",
        "release-assets.githubusercontent.com",
        "github-releases.githubusercontent.com"
    ));
    private static final Pattern DOCS_GOOGLEUSERCONTENT_PATTERN =
        Pattern.compile("^doc-[a-z0-9-]+-docs\\.googleusercontent\\.com$");
    private static final Pattern SHA256_HEX_PATTERN = Pattern.compile("^[a-f0-9]{64}$");

    private static final int MAX_REDIRECTS = 5;
    private static final long MAX_APK_BYTES = 200L * 1024L * 1024L;

    private final ExecutorService downloadExecutor = Executors.newSingleThreadExecutor();
    private volatile boolean isDownloading = false;

    private boolean isDownloadUrlAllowed(String urlStr) {
        try {
            URL u = new URL(urlStr);
            if (!"https".equalsIgnoreCase(u.getProtocol())) return false;
            String host = u.getHost();
            if (host == null) return false;
            String lowerHost = host.toLowerCase(Locale.ROOT);
            String path = u.getPath() != null ? u.getPath() : "";

            if ("github.com".equals(lowerHost)) {
                return path.startsWith(GITHUB_RELEASES_PREFIX);
            }
            if (APPROVED_GITHUB_ASSET_HOSTS.contains(lowerHost)) {
                return true;
            }
            if ("drive.google.com".equals(lowerHost)) {
                if (!"/uc".equals(path)) return false;
                Uri parsed = Uri.parse(urlStr);
                String id = parsed.getQueryParameter("id");
                return id != null && APPROVED_DRIVE_FILE_IDS.contains(id);
            }
            if ("drive.usercontent.google.com".equals(lowerHost)) {
                return path.startsWith("/download") || path.startsWith("/u/");
            }
            if (DOCS_GOOGLEUSERCONTENT_PATTERN.matcher(lowerHost).matches()) {
                return path.startsWith("/docs/securesc/");
            }
            return false;
        } catch (Exception e) {
            return false;
        }
    }

    private boolean isExternalUrlAllowed(String urlStr) {
        if (isDownloadUrlAllowed(urlStr)) return true;
        try {
            URL u = new URL(urlStr);
            if (!"https".equalsIgnoreCase(u.getProtocol())) return false;
            String host = u.getHost();
            if (host == null) return false;
            String lowerHost = host.toLowerCase(Locale.ROOT);
            String path = u.getPath() != null ? u.getPath() : "";

            if ("github.com".equals(lowerHost)) {
                return "/shaqedbs/or-ladaat".equals(path) || path.startsWith(GITHUB_REPO_PREFIX);
            }
            if ("shaqedbs.github.io".equals(lowerHost)) {
                return "/or-ladaat".equals(path) || path.startsWith("/or-ladaat/");
            }
            if ("drive.google.com".equals(lowerHost)) {
                if (DRIVE_FOLDER_PATH.equals(path)) return true;
                for (String fileId : APPROVED_DRIVE_FILE_IDS) {
                    String filePrefix = "/file/d/" + fileId;
                    if (filePrefix.equals(path) || path.startsWith(filePrefix + "/")) {
                        return true;
                    }
                }
                return false;
            }
            if ("aistudio.google.com".equals(lowerHost)) {
                return "/apikey".equals(path) || path.startsWith("/app/apikey");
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
        if (file == null || !file.exists() || file.length() < 100_000 || file.length() > MAX_APK_BYTES) {
            return false;
        }
        try (InputStream is = new BufferedInputStream(new FileInputStream(file))) {
            byte[] header = new byte[4];
            int n = is.read(header);
            return n == 4 && header[0] == 0x50 && header[1] == 0x4B && header[2] == 0x03 && header[3] == 0x04;
        } catch (Exception e) {
            return false;
        }
    }

    private static String bytesToHex(byte[] bytes) {
        StringBuilder sb = new StringBuilder(bytes.length * 2);
        for (byte b : bytes) {
            sb.append(String.format(Locale.ROOT, "%02x", b & 0xff));
        }
        return sb.toString();
    }

    private static String computeFileSha256(File file) throws Exception {
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        try (InputStream is = new BufferedInputStream(new FileInputStream(file))) {
            byte[] buf = new byte[16384];
            int read;
            while ((read = is.read(buf)) != -1) {
                digest.update(buf, 0, read);
            }
        }
        return bytesToHex(digest.digest());
    }

    @SuppressWarnings("deprecation")
    private Set<String> extractSigningCertDigests(PackageInfo info) {
        Set<String> digests = new HashSet<>();
        if (info == null) return digests;
        try {
            Signature[] sigs = null;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                SigningInfo signingInfo = info.signingInfo;
                if (signingInfo != null) {
                    sigs = signingInfo.hasMultipleSigners()
                        ? signingInfo.getApkContentsSigners()
                        : signingInfo.getSigningCertificateHistory();
                }
            }
            if ((sigs == null || sigs.length == 0) && info.signatures != null) {
                sigs = info.signatures;
            }
            if (sigs == null) return digests;
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            for (Signature sig : sigs) {
                if (sig != null) {
                    digests.add(bytesToHex(md.digest(sig.toByteArray())));
                    md.reset();
                }
            }
        } catch (Exception ignored) {
            digests.clear();
        }
        return digests;
    }

    @SuppressWarnings("deprecation")
    private boolean verifyApkPackageAndSignature(Context ctx, File apkFile) {
        try {
            PackageManager pm = ctx.getPackageManager();
            String expectedPackage = ctx.getPackageName();
            int primaryFlag = Build.VERSION.SDK_INT >= Build.VERSION_CODES.P
                ? PackageManager.GET_SIGNING_CERTIFICATES
                : PackageManager.GET_SIGNATURES;

            PackageInfo archiveInfo = pm.getPackageArchiveInfo(apkFile.getAbsolutePath(), primaryFlag);
            if (archiveInfo == null || !expectedPackage.equals(archiveInfo.packageName)) {
                return false;
            }
            PackageInfo installedInfo = pm.getPackageInfo(expectedPackage, primaryFlag);
            Set<String> installedCerts = extractSigningCertDigests(installedInfo);
            Set<String> archiveCerts = extractSigningCertDigests(archiveInfo);

            if ((installedCerts.isEmpty() || archiveCerts.isEmpty()) && Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                PackageInfo archiveLegacy = pm.getPackageArchiveInfo(apkFile.getAbsolutePath(), PackageManager.GET_SIGNATURES);
                PackageInfo installedLegacy = pm.getPackageInfo(expectedPackage, PackageManager.GET_SIGNATURES);
                if (archiveCerts.isEmpty()) archiveCerts = extractSigningCertDigests(archiveLegacy);
                if (installedCerts.isEmpty()) installedCerts = extractSigningCertDigests(installedLegacy);
            }

            if (installedCerts.isEmpty() || archiveCerts.isEmpty()) {
                return false;
            }
            return installedCerts.equals(archiveCerts);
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
            File cachedApk = getApkDestinationFile(ctx);
            ret.put("hasDownloadedApk", isValidApkFile(cachedApk) && verifyApkPackageAndSignature(ctx, cachedApk));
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
        if (urlStr == null || urlStr.trim().isEmpty() || !isDownloadUrlAllowed(urlStr.trim())) {
            JSObject ret = new JSObject();
            ret.put("ok", false);
            ret.put("status", "invalid_url");
            ret.put("error", "כתובת ההורדה אינה מאושרת.");
            call.resolve(ret);
            return;
        }
        String rawExpectedSha = call.getString("expectedSha256", "");
        final String expectedSha256 = rawExpectedSha != null ? rawExpectedSha.trim().toLowerCase(Locale.ROOT) : "";
        if (!expectedSha256.isEmpty() && !SHA256_HEX_PATTERN.matcher(expectedSha256).matches()) {
            JSObject ret = new JSObject();
            ret.put("ok", false);
            ret.put("status", "invalid_checksum");
            ret.put("error", "ערך SHA-256 שהועבר לאימות אינו תקין.");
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
            File destFile = getApkDestinationFile(ctx);
            File tmpFile = new File(destFile.getParentFile(), "OrLaDaat-Update.apk.part");
            try {
                emitProgress("connecting", 0, 0, 0);
                String currentUrl = initialUrl;
                int redirects = 0;

                while (true) {
                    if (!isDownloadUrlAllowed(currentUrl)) {
                        throw new SecurityException("Redirect to unapproved URL blocked");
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
                        if (redirects >= MAX_REDIRECTS) {
                            conn.disconnect();
                            throw new SecurityException("Too many redirects");
                        }
                        String loc = conn.getHeaderField("Location");
                        conn.disconnect();
                        if (loc == null || loc.trim().isEmpty()) {
                            throw new IllegalStateException("Empty redirect location");
                        }
                        currentUrl = new URL(url, loc).toString();
                        if (!isDownloadUrlAllowed(currentUrl)) {
                            throw new SecurityException("Redirect to unapproved URL blocked");
                        }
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
                if (totalBytes > MAX_APK_BYTES) {
                    throw new SecurityException("APK size exceeds maximum allowed limit");
                }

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
                        downloaded += read;
                        if (downloaded > MAX_APK_BYTES) {
                            throw new SecurityException("APK size exceeds maximum allowed limit");
                        }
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

                if (!expectedSha256.isEmpty()) {
                    String actualSha256 = computeFileSha256(tmpFile);
                    if (!MessageDigest.isEqual(
                        actualSha256.getBytes(java.nio.charset.StandardCharsets.UTF_8),
                        expectedSha256.getBytes(java.nio.charset.StandardCharsets.UTF_8)
                    )) {
                        //noinspection ResultOfMethodCallIgnored
                        tmpFile.delete();
                        JSObject ret = new JSObject();
                        ret.put("ok", false);
                        ret.put("status", "checksum_mismatch");
                        ret.put("error", "אימות חתימת הקובץ (SHA-256) נכשל — ההורדה נמחקה מטעמי אבטחה.");
                        call.resolve(ret);
                        return;
                    }
                }

                if (!verifyApkPackageAndSignature(ctx, tmpFile)) {
                    //noinspection ResultOfMethodCallIgnored
                    tmpFile.delete();
                    JSObject ret = new JSObject();
                    ret.put("ok", false);
                    ret.put("status", "signature_mismatch");
                    ret.put("error", "אימות זהות וחתימת ה-APK נכשל — הקובץ אינו חתום בתעודת אור לדעת ונמחק מטעמי אבטחה.");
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
        if (!verifyApkPackageAndSignature(ctx, destFile)) {
            //noinspection ResultOfMethodCallIgnored
            destFile.delete();
            JSObject ret = new JSObject();
            ret.put("ok", false);
            ret.put("status", "signature_mismatch");
            ret.put("error", "אימות חתימת ה-APK השמור נכשל — הקובץ נמחק מטעמי אבטחה. נסו להוריד מחדש.");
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
        if (urlStr == null || urlStr.trim().isEmpty() || !isExternalUrlAllowed(urlStr.trim())) {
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
