const { app, BrowserWindow, ipcMain, session, shell } = require('electron');
const { spawn } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');

/**
 * Runs Windows' built-in .NET System.Speech.Recognition.SpeechRecognitionEngine
 * directly on a 16kHz PCM WAV recorded from the PC microphone!
 * Works 100% offline whenever Windows has an English Speech Recognizer pack installed.
 */
function recognizeWavWindowsSapi({ wavBase64, lang = 'en-US', expectedPhrases = [] }) {
  return new Promise((resolve) => {
    if (process.platform !== 'win32') {
      resolve({ ok: false, reason: 'NOT_WINDOWS' });
      return;
    }
    const tmpDir = os.tmpdir();
    const id = `orladaat_asr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const wavPath = path.join(tmpDir, `${id}.wav`);
    const phrasesPath = path.join(tmpDir, `${id}.json`);

    try {
      fs.writeFileSync(wavPath, Buffer.from(wavBase64, 'base64'));
      const cleanPhrases = Array.isArray(expectedPhrases)
        ? expectedPhrases
            .map((p) => String(p || '').replace(/[^a-zA-Z0-9\s'-]/g, ' ').replace(/\s+/g, ' ').trim())
            .filter((p) => p.length > 0)
            .slice(0, 24)
        : [];
      fs.writeFileSync(phrasesPath, JSON.stringify(cleanPhrases), 'utf8');
    } catch (err) {
      resolve({ ok: false, reason: 'WRITE_ERROR', detail: String(err) });
      return;
    }

    const psScript = `
$ErrorActionPreference = 'Stop'
try {
  Add-Type -AssemblyName System.Speech
  $installed = [System.Speech.Recognition.SpeechRecognitionEngine]::InstalledRecognizers()
  $recInfo = $installed | Where-Object { $_.Culture.Name -eq '${lang}' } | Select-Object -First 1
  if (-not $recInfo) {
    $recInfo = $installed | Where-Object { $_.Culture.Name -like 'en-*' } | Select-Object -First 1
  }
  if (-not $recInfo) {
    Write-Output (@{ ok = $false; reason = 'NO_EN_RECOGNIZER' } | ConvertTo-Json -Compress)
    exit 0
  }

  $engine = New-Object System.Speech.Recognition.SpeechRecognitionEngine($recInfo)
  $dict = New-Object System.Speech.Recognition.DictationGrammar
  $engine.LoadGrammar($dict)

  $phrases = Get-Content -Raw -Encoding UTF8 '${phrasesPath.replace(/'/g, "''")}' | ConvertFrom-Json
  if ($phrases -and $phrases.Count -gt 0) {
    $choices = New-Object System.Speech.Recognition.Choices
    foreach ($p in $phrases) {
      if ($p -and $p.Trim().Length -gt 0) { $choices.Add($p.Trim()) }
    }
    $gb = New-Object System.Speech.Recognition.GrammarBuilder
    $gb.Culture = $recInfo.Culture
    $gb.Append($choices)
    $phraseGram = New-Object System.Speech.Recognition.Grammar($gb)
    $phraseGram.Weight = 0.65
    $engine.LoadGrammar($phraseGram)
  }

  $engine.SetInputToWaveFile('${wavPath.replace(/'/g, "''")}')
  $res = $engine.Recognize([TimeSpan]::FromSeconds(8))
  $engine.Dispose()

  if ($res -and $res.Text) {
    $alts = @($res.Text)
    foreach ($a in $res.Alternates) {
      if ($a.Text -and ($alts -notcontains $a.Text)) { $alts += $a.Text }
    }
    Write-Output (@{
      ok = $true
      transcript = $res.Text
      alternatives = $alts
      confidence = [Math]::Round($res.Confidence, 3)
      engine = 'windows-sapi'
    } | ConvertTo-Json -Compress)
  } else {
    Write-Output (@{ ok = $false; reason = 'NO_MATCH' } | ConvertTo-Json -Compress)
  }
} catch {
  Write-Output (@{ ok = $false; reason = 'PS_ERROR'; detail = $_.Exception.Message } | ConvertTo-Json -Compress)
}
`;

    let stdout = '';
    const child = spawn(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', psScript],
      { windowsHide: true }
    );

    const timer = setTimeout(() => {
      try {
        child.kill();
      } catch {
        // ignore
      }
      cleanup();
      resolve({ ok: false, reason: 'TIMEOUT' });
    }, 12000);

    const cleanup = () => {
      clearTimeout(timer);
      try {
        fs.unlinkSync(wavPath);
      } catch {
        // ignore
      }
      try {
        fs.unlinkSync(phrasesPath);
      } catch {
        // ignore
      }
    };

    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString('utf8');
    });

    child.on('error', (err) => {
      cleanup();
      resolve({ ok: false, reason: 'SPAWN_ERROR', detail: String(err) });
    });

    child.on('close', () => {
      cleanup();
      const lines = stdout
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      const lastJson = [...lines].reverse().find((l) => l.startsWith('{') && l.endsWith('}'));
      if (!lastJson) {
        resolve({ ok: false, reason: 'EMPTY_OUTPUT' });
        return;
      }
      try {
        resolve(JSON.parse(lastJson));
      } catch {
        resolve({ ok: false, reason: 'PARSE_ERROR' });
      }
    });
  });
}

/**
 * Persistent disk cache for offline on-device Whisper speech model files on Windows/macOS/Linux Electron!
 * Solves Electron's `file://` Cache API restriction cleanly while preserving localStorage origin.
 */
async function fetchModelCached(url) {
  const allowedHosts = ['huggingface.co', 'cdn-lfs.hf.co', 'cdn-lfs-us-1.hf.co', 'cdn.jsdelivr.net'];
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return { ok: false, status: 400 };
  }
  const hostOk = allowedHosts.some((h) => parsed.hostname === h || parsed.hostname.endsWith(`.${h}`));
  if (!hostOk) {
    return { ok: false, status: 403 };
  }

  const cacheDir = path.join(app.getPath('userData'), 'whisper-cache');
  fs.mkdirSync(cacheDir, { recursive: true });
  const key = crypto.createHash('sha256').update(url).digest('hex');
  const dataFile = path.join(cacheDir, `${key}.bin`);
  const metaFile = path.join(cacheDir, `${key}.json`);

  if (fs.existsSync(dataFile) && fs.existsSync(metaFile)) {
    try {
      const meta = JSON.parse(fs.readFileSync(metaFile, 'utf8'));
      const buf = fs.readFileSync(dataFile);
      return { ok: true, status: 200, contentType: meta.contentType || 'application/octet-stream', data: new Uint8Array(buf) };
    } catch {
      // re-fetch if corrupted
    }
  }

  try {
    const resp = await fetch(url, { redirect: 'follow' });
    if (!resp.ok) {
      return { ok: false, status: resp.status };
    }
    const arrayBuf = await resp.arrayBuffer();
    const contentType = resp.headers.get('content-type') || 'application/octet-stream';
    const buf = Buffer.from(arrayBuf);
    try {
      fs.writeFileSync(dataFile, buf);
      fs.writeFileSync(metaFile, JSON.stringify({ url, contentType, cachedAt: Date.now() }), 'utf8');
    } catch {
      // ignore cache write failure
    }
    return { ok: true, status: 200, contentType, data: new Uint8Array(buf) };
  } catch (err) {
    return { ok: false, status: 0, error: String(err) };
  }
}

const APPROVED_UPDATE_HOSTS = [
  'github.com',
  'api.github.com',
  'objects.githubusercontent.com',
  'release-assets.githubusercontent.com',
  'github-releases.githubusercontent.com',
  'shaqedbs.github.io',
  'drive.google.com',
  'drive.usercontent.google.com',
  'googleusercontent.com',
  'aistudio.google.com',
];

function isApprovedExternalUrl(rawUrl) {
  try {
    const parsed = new URL(String(rawUrl || '').trim());
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return APPROVED_UPDATE_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
  } catch {
    return false;
  }
}

async function downloadAndRunUpdate(sender, payload) {
  const url = String(payload?.url || '').trim();
  const rawName = String(payload?.fileName || 'OrLaDaat-Setup-Windows-x64.exe').trim();
  const safeName = rawName.replace(/[^a-zA-Z0-9._-]/g, '_') || 'OrLaDaat-Update.exe';
  const autoLaunch = payload?.autoLaunch !== false;

  if (!isApprovedExternalUrl(url)) {
    return { ok: false, status: 'invalid_url', error: 'כתובת ההורדה אינה מאושרת.' };
  }

  const sendProgress = (stage, percent, downloadedBytes, totalBytes) => {
    try {
      if (sender && !sender.isDestroyed()) {
        sender.send('orladaat:update-progress', { stage, percent, downloadedBytes, totalBytes });
      }
    } catch {
      // ignore
    }
  };

  let destDir;
  try {
    destDir = app.getPath('downloads');
    fs.mkdirSync(destDir, { recursive: true });
  } catch {
    destDir = os.tmpdir();
  }
  const destPath = path.join(destDir, safeName);
  const tmpPath = `${destPath}.part`;

  try {
    sendProgress('connecting', 0, 0, 0);
    const resp = await fetch(url, {
      redirect: 'follow',
      headers: { 'User-Agent': 'OrLaDaat-Desktop-Updater/1.0' },
    });
    if (!resp.ok) {
      return { ok: false, status: 'error', error: `שגיאת הורדה (${resp.status})` };
    }
    const contentType = (resp.headers.get('content-type') || '').toLowerCase();
    if (contentType.includes('text/html')) {
      return { ok: false, status: 'html_fallback', error: 'הקישור דורש אישור הורדה בדפדפן.' };
    }

    const totalBytes = Number(resp.headers.get('content-length') || 0);
    const reader = resp.body && typeof resp.body.getReader === 'function' ? resp.body.getReader() : null;
    if (!reader) {
      return { ok: false, status: 'error', error: 'זרם הורדה לא זמין.' };
    }

    const outStream = fs.createWriteStream(tmpPath);
    let downloaded = 0;
    let checkedHeader = false;
    let lastEmit = 0;
    const expectExe = safeName.toLowerCase().endsWith('.exe');
    const expectApk = safeName.toLowerCase().endsWith('.apk');

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!value || value.length === 0) continue;
        const buf = Buffer.from(value);
        if (!checkedHeader && buf.length >= 4) {
          checkedHeader = true;
          if (expectExe && !(buf[0] === 0x4d && buf[1] === 0x5a)) {
            outStream.destroy();
            try { fs.unlinkSync(tmpPath); } catch { /* ignore */ }
            return { ok: false, status: 'html_fallback', error: 'הקישור החזיר עמוד דפדפן — נפתח בדפדפן להורדה.' };
          }
          if (expectApk && !(buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04)) {
            outStream.destroy();
            try { fs.unlinkSync(tmpPath); } catch { /* ignore */ }
            return { ok: false, status: 'html_fallback', error: 'הקישור החזיר עמוד דפדפן — נפתח בדפדפן להורדה.' };
          }
        }
        outStream.write(buf);
        downloaded += buf.length;
        const now = Date.now();
        if (now - lastEmit >= 160) {
          lastEmit = now;
          const pct = totalBytes > 0 ? Math.min(99, Math.round((downloaded * 100) / totalBytes)) : -1;
          sendProgress('downloading', pct, downloaded, totalBytes);
        }
      }
      await new Promise((resolve, reject) => {
        outStream.end((err) => (err ? reject(err) : resolve()));
      });
    } catch (streamErr) {
      outStream.destroy();
      try { fs.unlinkSync(tmpPath); } catch { /* ignore */ }
      throw streamErr;
    }

    sendProgress('verifying', 100, downloaded, Math.max(downloaded, totalBytes));
    try {
      if (fs.existsSync(destPath)) fs.unlinkSync(destPath);
    } catch {
      // ignore
    }
    fs.renameSync(tmpPath, destPath);

    if (autoLaunch && expectExe && process.platform === 'win32') {
      sendProgress('installing', 100, downloaded, Math.max(downloaded, totalBytes));
      const openErr = await shell.openPath(destPath);
      if (openErr) {
        shell.showItemInFolder(destPath);
        return { ok: true, status: 'downloaded', savedPath: destPath };
      }
      // Give the NSIS wizard a brief moment to appear, then exit smoothly so files aren't locked during update
      setTimeout(() => {
        try {
          app.quit();
        } catch {
          // ignore
        }
      }, 1500);
      return { ok: true, status: 'installer_launched', savedPath: destPath };
    }

    shell.showItemInFolder(destPath);
    return { ok: true, status: 'downloaded', savedPath: destPath };
  } catch (err) {
    try { fs.unlinkSync(tmpPath); } catch { /* ignore */ }
    return { ok: false, status: 'error', error: String(err && err.message ? err.message : err) };
  }
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 840,
    minWidth: 380,
    minHeight: 620,
    title: 'אור לדעת — מסע הלמידה של אליאב, הודיה ותהילה',
    icon: path.join(__dirname, '..', 'build-resources', 'icon.png'),
    autoHideMenuBar: true,
    backgroundColor: '#FAF8F3',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // Open target="_blank" links cleanly in the user's system browser
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isApprovedExternalUrl(url)) {
      shell.openExternal(url).catch(() => {});
    }
    return { action: 'deny' };
  });

  // Grant microphone permissions seamlessly (both request & check handlers!) for English Speaking Studio
  const allowedPerms = new Set(['media', 'audioCapture', 'microphone', 'notifications']);
  session.defaultSession.setPermissionRequestHandler((_webContents, permission, callback) => {
    callback(allowedPerms.has(permission));
  });
  session.defaultSession.setPermissionCheckHandler((_webContents, permission) => {
    return allowedPerms.has(permission);
  });

  win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
}

app.whenReady().then(() => {
  ipcMain.handle('orladaat:recognize-wav', (_ev, payload) => recognizeWavWindowsSapi(payload || {}));
  ipcMain.handle('orladaat:fetch-model-cached', (_ev, url) => fetchModelCached(url));
  ipcMain.handle('orladaat:download-update', (ev, payload) => downloadAndRunUpdate(ev.sender, payload || {}));
  ipcMain.handle('orladaat:open-external-url', async (_ev, url) => {
    if (!isApprovedExternalUrl(url)) return { ok: false };
    await shell.openExternal(String(url).trim());
    return { ok: true };
  });
  ipcMain.handle('orladaat:exit-app', () => {
    app.quit();
  });

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
