const { app, BrowserWindow, ipcMain, session } = require('electron');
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
