const { app, BrowserWindow, dialog, Menu, shell, nativeImage, globalShortcut, ipcMain, screen } = require('electron');
const path = require('path');
const http = require('http');
const fs = require('fs');
const os = require('os');
const crypto = require('crypto');
const zlib = require('zlib');
const { spawn, execFile } = require('child_process');

// Persistent Crash & Bug Logger -> chi-log.txt next to chi.exe (fallback: userData)
const CHI_LOG_FILE = (() => {
  try {
    const exeDir = path.dirname(process.execPath);
    const candidate = path.join(exeDir, 'chi-log.txt');
    fs.appendFileSync(candidate, '');
    return candidate;
  } catch {
    return path.join(os.tmpdir(), 'chi-log.txt');
  }
})();

function appendChiLog(level, source, message, extra = '') {
  try {
    try {
      const st = fs.existsSync(CHI_LOG_FILE) ? fs.statSync(CHI_LOG_FILE) : null;
      if (st && st.size > 2 * 1024 * 1024) {
        const tail = fs.readFileSync(CHI_LOG_FILE, 'utf8').slice(-512 * 1024);
        fs.writeFileSync(CHI_LOG_FILE, '[LOG ROTATED]\n' + tail, 'utf8');
      }
    } catch {}
    const ts = new Date().toISOString();
    const extraStr = extra ? ` | ${String(extra).replace(/\r?\n/g, ' ').slice(0, 1200)}` : '';
    fs.appendFileSync(CHI_LOG_FILE, `[${ts}] [${String(level || 'INFO').toUpperCase()}] [${source || 'app'}] ${String(message || '')}${extraStr}\n`, 'utf8');
  } catch {}
}

process.on('uncaughtException', (err) => {
  appendChiLog('FATAL', 'main', err?.message || String(err), err?.stack || '');
});
process.on('unhandledRejection', (reason) => {
  appendChiLog('ERROR', 'main-promise', reason?.message || String(reason), reason?.stack || '');
});
appendChiLog('INFO', 'boot', `Chi starting | electron=${process.versions.electron} chromium=${process.versions.chrome} ramGB=${Math.round(os.totalmem() / 1073741824)} log=${CHI_LOG_FILE}`);

// Use stable native DirectX 12 / WebGPU on discrete GPU, enable GPU rasterization & accelerated 2D canvas, allow autoplay (avoid broken Windows Vulkan/zero-copy flags)
app.commandLine.appendSwitch('enable-features', 'WebGPU');
app.commandLine.appendSwitch('force_high_performance_gpu');
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('enable-accelerated-2d-canvas');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
const bootRamGb = Math.max(2, Math.ceil(os.totalmem() / 1073741824));
const v8HeapMb = bootRamGb <= 8 ? 1024 : (bootRamGb <= 16 ? 1536 : (bootRamGb <= 24 ? 2048 : 3072));
app.commandLine.appendSwitch('js-flags', `--max-old-space-size=${v8HeapMb}`);

const WWW_DIR = path.join(__dirname, 'www');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.wasm': 'application/wasm',
  '.ttf': 'font/ttf',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.mp4': 'video/mp4',
  '.m4v': 'video/mp4',
  '.mov': 'video/quicktime',
  '.mkv': 'video/x-matroska',
  '.avi': 'video/x-msvideo',
  '.webm': 'video/webm',
  '.webp': 'image/webp',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.flac': 'audio/flac',
  '.aac': 'audio/aac',
  '.m4a': 'audio/mp4',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.obj': 'text/plain; charset=utf-8',
  '.mtl': 'text/plain; charset=utf-8',
  '.chi': 'application/json; charset=utf-8',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json'
};

let server = null;
let mainWindow = null;
let cachedSysInfo = null;
let cachedFonts = null;
let engineProc = null;
let enginePort = 0;
const exportSessions = new Map();
let exportSeq = 0;

// ---- Server-side Native Dialog In-Flight Lock (Prevents Double Dialog on Cancel) ----
let activeDialogLock = false;
let lastDialogClosedAt = 0;
let lastDialogTag = '';

async function withDialogLock(tag, fn, busyFallback) {
  const now = Date.now();
  if (activeDialogLock || (lastDialogTag === tag && now - lastDialogClosedAt < 350)) {
    return typeof busyFallback === 'function' ? busyFallback() : busyFallback;
  }
  activeDialogLock = true;
  try {
    return await fn();
  } finally {
    activeDialogLock = false;
    lastDialogTag = tag;
    lastDialogClosedAt = Date.now();
  }
}

// ---- Persistent Recent Projects (userData/recent-projects.json, max 12) ----
const MAX_RECENT_PROJECTS = 12;

function getRecentProjectsFile() {
  try {
    return path.join(app.getPath('userData'), 'recent-projects.json');
  } catch {
    return path.join(os.tmpdir(), 'chi-recent-projects.json');
  }
}

function loadRecentProjects() {
  try {
    const fp = getRecentProjectsFile();
    if (!fs.existsSync(fp)) return [];
    const raw = JSON.parse(fs.readFileSync(fp, 'utf8'));
    if (!Array.isArray(raw)) return [];
    const seen = new Set();
    const out = [];
    for (const entry of raw) {
      const p = typeof entry === 'string' ? entry.trim() : String(entry?.path || '').trim();
      if (!p) continue;
      const key = process.platform === 'win32' ? p.toLowerCase() : p;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({
        path: p,
        name: (typeof entry === 'object' && entry?.name) ? String(entry.name) : path.basename(p),
        updatedAt: (typeof entry === 'object' && entry?.updatedAt) ? String(entry.updatedAt) : new Date().toISOString(),
      });
      if (out.length >= MAX_RECENT_PROJECTS) break;
    }
    return out;
  } catch {
    return [];
  }
}

function saveRecentProjects(list) {
  try {
    const fp = getRecentProjectsFile();
    fs.mkdirSync(path.dirname(fp), { recursive: true });
    fs.writeFileSync(fp, JSON.stringify(list.slice(0, MAX_RECENT_PROJECTS), null, 2), 'utf8');
  } catch {}
}

function addRecentProject(filePath) {
  const p = String(filePath || '').trim();
  if (!p) return loadRecentProjects();
  const key = process.platform === 'win32' ? p.toLowerCase() : p;
  const cur = loadRecentProjects().filter((it) => (process.platform === 'win32' ? it.path.toLowerCase() : it.path) !== key);
  const next = [{ path: p, name: path.basename(p), updatedAt: new Date().toISOString() }, ...cur].slice(0, MAX_RECENT_PROJECTS);
  saveRecentProjects(next);
  return next;
}

function clearRecentProjects() {
  saveRecentProjects([]);
  return [];
}

function getProcessMemSummary() {
  try {
    const procs = app.getAppMetrics().map((m) => `${m.type}:${Math.round((m.memory?.workingSetSize || 0) / 1024)}MB`).join(' ');
    const freeGb = (os.freemem() / 1073741824).toFixed(1);
    const totalGb = (os.totalmem() / 1073741824).toFixed(1);
    return `${procs} | SysFree:${freeGb}/${totalGb}GB`;
  } catch { return ''; }
}

function startRustEngine() {
  return new Promise((resolve) => {
    const binName = process.platform === 'win32' ? 'chi-engine.exe' : 'chi-engine';
    const engineBin = path.join(__dirname, binName);
    if (!fs.existsSync(engineBin)) {
      resolve(0);
      return;
    }
    let settled = false;
    const finish = (p) => {
      if (!settled) { settled = true; resolve(p); }
    };
    try {
      const child = spawn(engineBin, [], {
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'pipe']
      });
      engineProc = child;
      let buf = '';
      child.stdout.on('data', (chunk) => {
        buf += chunk.toString('utf8');
        const m = buf.match(/CHI_ENGINE_READY\s+port=(\d+)/);
        if (m) {
          enginePort = parseInt(m[1], 10) || 0;
          finish(enginePort);
        }
      });
      child.on('exit', () => {
        if (engineProc === child) { engineProc = null; enginePort = 0; }
        finish(0);
      });
      child.on('error', () => finish(0));
      setTimeout(() => finish(enginePort), 4500);
    } catch {
      finish(0);
    }
  });
}

function stopRustEngine() {
  if (engineProc) {
    try { engineProc.kill(); } catch {}
    engineProc = null;
    enginePort = 0;
  }
}

function extractProjectArg(argv) {
  for (const a of (argv || []).slice(1)) {
    if (!a || a.startsWith('-')) continue;
    const low = a.toLowerCase();
    if ((low.endsWith('.chi') || low.endsWith('.gproj')) && fs.existsSync(a)) {
      return path.resolve(a);
    }
  }
  return null;
}

let pendingProjectPath = extractProjectArg(process.argv);

async function registerChiExtensionWindows() {
  if (process.platform !== 'win32') return { ok: false, error: 'Windows only' };
  const exe = process.execPath;
  const cmd = `"${exe}" "%1"`;
  const extIcoPath = path.join(__dirname, 'chi-ext.ico');
  const icoPath = fs.existsSync(extIcoPath) ? extIcoPath : path.join(__dirname, 'chi.ico');
  const steps = [
    ['add', 'HKCU\\Software\\Classes\\.chi', '/ve', '/d', 'chi.project', '/f'],
    ['add', 'HKCU\\Software\\Classes\\chi.project', '/ve', '/d', 'chi Video Project', '/f'],
    ['add', 'HKCU\\Software\\Classes\\chi.project\\DefaultIcon', '/ve', '/d', fs.existsSync(icoPath) ? `"${icoPath}"` : `"${exe}",0`, '/f'],
    ['add', 'HKCU\\Software\\Classes\\chi.project\\shell\\open\\command', '/ve', '/d', cmd, '/f'],
  ];
  for (const args of steps) {
    const res = await runCmdCapture('reg', args);
    if (!res.ok) {
      return { ok: false, error: res.stderr.toString('utf8').trim() || 'Registry write failed' };
    }
  }
  return { ok: true, exe };
}

const STD_VF_AXIS_NAMES = {
  wght: 'Weight', wdth: 'Width', slnt: 'Slant', ital: 'Italic', opsz: 'Optical Size',
  GRAD: 'Grade', CASL: 'Casual', CRSV: 'Cursive', MONO: 'Monospace', SOFT: 'Softness', WONK: 'Wonky',
  XOPQ: 'Thick Stroke', YOPQ: 'Thin Stroke', XTRA: 'Counter Width', YTAS: 'Ascender Height',
  YTDE: 'Descender Depth', YTLC: 'Lowercase Height', YTUC: 'Uppercase Height', FLAR: 'Flare', VOLM: 'Volume',
};

function parseOpenTypeFvarBuffer(buf, offset = 0) {
  if (!buf || buf.length < offset + 12) return null;
  const tag0 = buf.toString('ascii', offset, offset + 4);
  if (tag0 === 'ttcf') {
    const numFonts = buf.readUInt32BE(offset + 8);
    if (numFonts > 0 && buf.length >= offset + 16) {
      const subOff = buf.readUInt32BE(offset + 12);
      return parseOpenTypeFvarBuffer(buf, subOff);
    }
    return null;
  }
  const sfnt = buf.readUInt32BE(offset);
  if (sfnt !== 0x00010000 && sfnt !== 0x4f54544f && sfnt !== 0x74727565) return null;
  const numTables = buf.readUInt16BE(offset + 4);
  if (numTables > 200 || buf.length < offset + 12 + numTables * 16) return null;
  let fvarOff = 0, fvarLen = 0, nameOff = 0, nameLen = 0;
  for (let i = 0; i < numTables; i++) {
    const rec = offset + 12 + i * 16;
    const t = buf.toString('ascii', rec, rec + 4);
    const tOff = buf.readUInt32BE(rec + 8);
    const tLen = buf.readUInt32BE(rec + 12);
    if (t === 'fvar') { fvarOff = tOff; fvarLen = tLen; }
    else if (t === 'name') { nameOff = tOff; nameLen = tLen; }
  }
  if (!fvarOff || fvarLen < 16 || fvarOff + 16 > buf.length) return null;

  const nameMap = new Map();
  if (nameOff && nameLen >= 6 && nameOff + 6 <= buf.length) {
    try {
      const count = buf.readUInt16BE(nameOff + 2);
      const strOff = nameOff + buf.readUInt16BE(nameOff + 4);
      for (let i = 0; i < count; i++) {
        const nr = nameOff + 6 + i * 12;
        if (nr + 12 > buf.length) break;
        const plat = buf.readUInt16BE(nr);
        const lang = buf.readUInt16BE(nr + 4);
        const nid = buf.readUInt16BE(nr + 6);
        const len = buf.readUInt16BE(nr + 8);
        const off = buf.readUInt16BE(nr + 10);
        if (strOff + off + len > buf.length) continue;
        if (plat === 3 && (lang === 0x0409 || !nameMap.has(nid))) {
          const slice = buf.subarray(strOff + off, strOff + off + len);
          const chars = [];
          for (let j = 0; j + 1 < slice.length; j += 2) chars.push(String.fromCharCode((slice[j] << 8) | slice[j + 1]));
          const str = chars.join('').trim();
          if (str) nameMap.set(nid, str);
        } else if (plat === 1 && !nameMap.has(nid)) {
          const str = buf.subarray(strOff + off, strOff + off + len).toString('latin1').trim();
          if (str) nameMap.set(nid, str);
        }
      }
    } catch {}
  }

  const axesOff = fvarOff + buf.readUInt16BE(fvarOff + 4);
  const axisCount = buf.readUInt16BE(fvarOff + 8);
  const axisSize = buf.readUInt16BE(fvarOff + 10);
  if (axisCount === 0 || axisCount > 32 || axisSize < 20) return null;
  const axes = [];
  for (let i = 0; i < axisCount; i++) {
    const a = axesOff + i * axisSize;
    if (a + 20 > buf.length) break;
    const tag = buf.toString('ascii', a, a + 4);
    const min = Math.round((buf.readInt32BE(a + 4) / 65536) * 100) / 100;
    const def = Math.round((buf.readInt32BE(a + 8) / 65536) * 100) / 100;
    const max = Math.round((buf.readInt32BE(a + 12) / 65536) * 100) / 100;
    const axisNameId = buf.readUInt16BE(a + 18);
    const name = nameMap.get(axisNameId) || STD_VF_AXIS_NAMES[tag] || tag;
    if (max > min) axes.push({ tag, name, min, def, max });
  }
  if (!axes.length) return null;
  const family = nameMap.get(16) || nameMap.get(1) || '';
  return { family, axes };
}

function scanFontFileFvar(filePath) {
  try {
    if (!filePath || !/\.(ttf|otf|ttc)$/i.test(filePath)) return null;
    if (!fs.existsSync(filePath)) return null;
    const stat = fs.statSync(filePath);
    if (stat.size < 64 || stat.size > 48 * 1024 * 1024) return null;
    const buf = fs.readFileSync(filePath);
    return parseOpenTypeFvarBuffer(buf, 0);
  } catch {
    return null;
  }
}

let cachedVariableFonts = null;

async function detectSystemFonts() {
  if (cachedFonts && cachedVariableFonts) return { fonts: cachedFonts, variableFonts: cachedVariableFonts };
  const set = new Set([
    'Geist', 'Geist Mono', 'IBM Plex Mono', 'Arial', 'Arial Black', 'Bahnschrift', 'Calibri', 'Cambria',
    'Comic Sans MS', 'Consolas', 'Courier New', 'Franklin Gothic Medium',
    'Georgia', 'Impact', 'Lucida Console', 'Palatino Linotype', 'Segoe UI',
    'Tahoma', 'Times New Roman', 'Trebuchet MS', 'Verdana'
  ]);
  const vfMap = {};
  const stripSuffixRe = /\s+(Regular|Bold|Italic|Oblique|Light|Medium|SemiBold|Semibold|ExtraBold|Extrabold|ExtraLight|Extralight|Black|Thin|Heavy|Book|Demi|Demibold|Narrow|Condensed|Extended|Ultra|Variable|VF|W\d+)(\s+(Italic|Oblique|Bold|Regular|Condensed|Narrow|Extended|Variable|VF))*$/i;
  const winFontsDir = path.join(process.env.WINDIR || 'C:\\Windows', 'Fonts');
  const seenFiles = new Set();

  const registerVf = (famName, parsed) => {
    if (!parsed || !parsed.axes || !parsed.axes.length) return;
    if (famName && famName.length >= 2) {
      if (!vfMap[famName] || parsed.axes.length > vfMap[famName].length) vfMap[famName] = parsed.axes;
      set.add(famName);
    }
    if (parsed.family && parsed.family.length >= 2) {
      if (!vfMap[parsed.family] || parsed.axes.length > vfMap[parsed.family].length) vfMap[parsed.family] = parsed.axes;
      set.add(parsed.family);
    }
  };

  const parseReg = (txt) => {
    for (const rawLine of txt.split(/\r?\n/)) {
      const m = rawLine.match(/^\s+(.+?)\s+REG_SZ\s+(.+?)\s*$/);
      if (!m) continue;
      let name = m[1].replace(/\s*\((TrueType|OpenType|All res|VGA res|8514 res|EGA res)\)\s*/gi, '').trim();
      const rawFile = m[2].trim();
      const fullPath = path.isAbsolute(rawFile) ? rawFile : path.join(winFontsDir, rawFile);
      const parsed = !seenFiles.has(fullPath.toLowerCase()) ? (seenFiles.add(fullPath.toLowerCase()), scanFontFileFvar(fullPath)) : null;
      for (const part of name.split(/\s*&\s*/)) {
        let fam = part.trim();
        for (let i = 0; i < 3; i++) {
          const next = fam.replace(stripSuffixRe, '').trim();
          if (next === fam || next.length < 2) break;
          fam = next;
        }
        if (fam.length >= 2 && !/^[@.]/.test(fam) && !/Symbols|Webdings|Wingdings|Marlett|HoloLens|MDL2/i.test(fam)) {
          set.add(fam);
          if (parsed) registerVf(fam, parsed);
        }
      }
      if (parsed && parsed.family) registerVf(parsed.family, parsed);
    }
  };
  try {
    const [hklm, hkcu] = await Promise.all([
      runCmdCapture('reg', ['query', 'HKLM\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Fonts']),
      runCmdCapture('reg', ['query', 'HKCU\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Fonts']),
    ]);
    if (hklm.ok) parseReg(hklm.stdout.toString('utf8'));
    if (hkcu.ok) parseReg(hkcu.stdout.toString('utf8'));
  } catch {}

  // Also check bundled fonts in www/assets/fonts or www/assets (e.g. Geist Variable)
  try {
    const dirs = [path.join(WWW_DIR, 'assets', 'fonts'), path.join(WWW_DIR, 'assets')];
    for (const d of dirs) {
      if (!fs.existsSync(d)) continue;
      for (const f of fs.readdirSync(d)) {
        if (!/\.(ttf|otf)$/i.test(f)) continue;
        const fp = path.join(d, f);
        const parsed = scanFontFileFvar(fp);
        if (parsed) registerVf(parsed.family, parsed);
      }
    }
  } catch {}
  // Bundled Geist / Geist Mono woff2 variable weight ranges (100..900)
  if (!vfMap['Geist']) vfMap['Geist'] = [{ tag: 'wght', name: 'Weight', min: 100, def: 400, max: 900 }];
  if (!vfMap['Geist Mono']) vfMap['Geist Mono'] = [{ tag: 'wght', name: 'Weight', min: 100, def: 400, max: 900 }];

  cachedFonts = [...set].sort((a, b) => a.localeCompare(b));
  cachedVariableFonts = vfMap;
  return { fonts: cachedFonts, variableFonts: cachedVariableFonts };
}

function resolveToolBin(name) {
  if (process.platform !== 'win32') return name;
  const exe = name + '.exe';
  const candidates = [
    path.join(__dirname, exe),
    path.join(__dirname, 'bin', exe),
    process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, 'Microsoft', 'WinGet', 'Links', exe) : '',
    path.join('C:\\ffmpeg\\bin', exe),
    path.join('C:\\Program Files\\ffmpeg\\bin', exe),
  ];
  for (const c of candidates) {
    if (c && fs.existsSync(c)) return c;
  }
  return name;
}

const FFMPEG_BIN = resolveToolBin('ffmpeg');
const FFPROBE_BIN = resolveToolBin('ffprobe');

function runCmdCapture(bin, args) {
  const actualBin = bin === 'ffmpeg' ? FFMPEG_BIN : (bin === 'ffprobe' ? FFPROBE_BIN : bin);
  return new Promise((resolve) => {
    execFile(actualBin, args, { windowsHide: true, maxBuffer: 32 * 1024 * 1024, encoding: 'buffer' }, (err, stdout, stderr) => {
      resolve({ ok: !err, stdout: stdout || Buffer.alloc(0), stderr: stderr || Buffer.alloc(0) });
    });
  });
}

async function detectSystemInfo() {
  if (cachedSysInfo) return cachedSysInfo;
  const [ffv, fpv] = await Promise.all([
    runCmdCapture('ffmpeg', ['-version']),
    runCmdCapture('ffprobe', ['-version'])
  ]);
  const encoders = [];
  let preferredH264 = 'libx264';
  let preferredH265 = 'libx265';
  if (ffv.ok) {
    const encRes = await runCmdCapture('ffmpeg', ['-hide_banner', '-encoders']);
    const txt = encRes.stdout.toString('utf8');
    for (const e of ['h264_nvenc', 'hevc_nvenc', 'h264_amf', 'h264_qsv', 'libx264', 'libx265', 'prores_ks', 'libvpx-vp9']) {
      if (txt.includes(e)) encoders.push(e);
    }
    if (encoders.includes('h264_nvenc')) {
      const probeNv = await runCmdCapture('ffmpeg', [
        '-hide_banner', '-loglevel', 'error',
        '-f', 'lavfi', '-i', 'color=c=black:s=256x256:d=0.1:r=30',
        '-c:v', 'h264_nvenc', '-f', 'null', '-'
      ]);
      if (probeNv.ok) preferredH264 = 'h264_nvenc';
    }
    if (encoders.includes('hevc_nvenc')) {
      const probeHevc = await runCmdCapture('ffmpeg', [
        '-hide_banner', '-loglevel', 'error',
        '-f', 'lavfi', '-i', 'color=c=black:s=256x256:d=0.1:r=30',
        '-c:v', 'hevc_nvenc', '-f', 'null', '-'
      ]);
      if (probeHevc.ok) preferredH265 = 'hevc_nvenc';
    } else if (!encoders.includes('libx265')) {
      preferredH265 = preferredH264;
    }
  }
  const totalRamBytes = os.totalmem();
  const totalRamMb = Math.max(2048, Math.round(totalRamBytes / (1024 * 1024)));
  const totalRamGb = Math.max(2, Math.ceil(totalRamBytes / (1024 * 1024 * 1024)));
  const cpus = os.cpus() || [];
  const cpuCores = Math.max(1, cpus.length);
  const cpuModel = (cpus[0]?.model || '').trim().replace(/\s+/g, ' ');
  const defaultCacheDir = process.platform === 'win32'
    ? path.join(process.env.LOCALAPPDATA || app.getPath('userData'), 'chi', 'frames')
    : path.join(app.getPath('cache') || os.tmpdir(), 'chi', 'frames');

  // Probe primary GPU class once via Chromium so first-run defaults respect integrated/software/discrete hardware
  let gpuName = '';
  let gpuVendor = 'other';
  let gpuTier = 'unknown';
  try {
    const gpuInfo = await app.getGPUInfo('basic');
    const gpus = Array.isArray(gpuInfo?.gpuDevice) ? gpuInfo.gpuDevice : [];
    const primary = gpus.find((g) => g.active) || gpus[0];
    const desc = String(primary?.description || primary?.deviceString || '').trim();
    const vid = Number(primary?.vendorId || 0);
    gpuName = desc;
    if (vid === 0x10de || /nvidia|geforce|rtx|gtx|quadro/i.test(desc)) gpuVendor = 'nvidia';
    else if (vid === 0x1002 || /amd|radeon/i.test(desc)) gpuVendor = 'amd';
    else if (vid === 0x8086 || /intel/i.test(desc)) gpuVendor = 'intel';
    else if (vid === 0x106b || /apple/i.test(desc)) gpuVendor = 'apple';
    else if (/swiftshader|llvmpipe|software|basic render|warp/i.test(desc)) gpuVendor = 'software';
    if (gpuVendor === 'software') gpuTier = 'software';
    else if (gpuVendor === 'nvidia' || gpuVendor === 'apple' || /\brx\s*\d|radeon\s+pro|arc\s+[ab]\d|rtx|gtx|quadro/i.test(desc)) gpuTier = 'discrete';
    else if (/intel|uhd|iris|hd graphics|vega\s*\d|radeon\(tm\)\s*graphics/i.test(desc)) gpuTier = 'integrated';
  } catch {}

  cachedSysInfo = {
    backend: enginePort > 0 ? 'electron-rust-gpu' : 'electron-native',
    version: '3.0.0',
    platform: process.platform,
    arch: process.arch,
    cpuCores,
    cpuModel,
    gpuName,
    gpuVendor,
    gpuTier,
    ffmpegAvailable: ffv.ok,
    ffprobeAvailable: fpv.ok,
    encoders,
    preferredH264,
    preferredH265,
    totalRamMb,
    totalRamGb,
    defaultCacheDir,
    enginePort,
    engineUrl: enginePort > 0 ? `http://127.0.0.1:${enginePort}` : null
  };
  return cachedSysInfo;
}

function getDiskSpaceInfo(targetDir) {
  try {
    let dir = path.resolve(String(targetDir || ''));
    while (dir && !fs.existsSync(dir)) {
      const parent = path.dirname(dir);
      if (parent === dir) break;
      dir = parent;
    }
    if (dir && typeof fs.statfsSync === 'function') {
      const st = fs.statfsSync(dir);
      const bSize = Number(st.bsize || 4096);
      return {
        freeDiskGb: Math.max(0, +((Number(st.bavail || st.bfree || 0) * bSize) / 1073741824).toFixed(1)),
        totalDiskGb: Math.max(0, +((Number(st.blocks || 0) * bSize) / 1073741824).toFixed(1)),
      };
    }
  } catch {}
  return { freeDiskGb: 0, totalDiskGb: 0 };
}

function classifyExt(filePath) {
  const ext = path.extname(filePath).toLowerCase().replace('.', '');
  if (['mp4', 'mov', 'mkv', 'webm', 'avi', 'm4v', 'flv', 'ts'].includes(ext)) return 'video';
  if (['mp3', 'wav', 'ogg', 'flac', 'aac', 'm4a', 'opus'].includes(ext)) return 'audio';
  if (['glb', 'gltf', 'obj'].includes(ext)) return 'model3d';
  return 'image';
}

function parseFps(rate) {
  if (!rate) return 30;
  if (rate.includes('/')) {
    const [n, d] = rate.split('/').map(Number);
    if (d > 0 && n > 0 && isFinite(n / d) && n / d <= 240) return Math.round((n / d) * 100) / 100;
  }
  const v = parseFloat(rate);
  return isFinite(v) && v > 0 ? v : 30;
}

async function probeMedia(filePath) {
  if (!fs.existsSync(filePath)) throw new Error('File not found: ' + filePath);
  const st = fs.statSync(filePath);
  let kind = classifyExt(filePath);
  let width = 0, height = 0, fps = 30, duration = kind === 'image' ? 5 : 0, hasAudio = kind === 'audio', codec = '';

  const res = await runCmdCapture('ffprobe', [
    '-v', 'quiet', '-print_format', 'json', '-show_format', '-show_streams', filePath
  ]);
  if (res.ok) {
    try {
      const info = JSON.parse(res.stdout.toString('utf8'));
      const fDur = parseFloat(info.format && info.format.duration);
      if (isFinite(fDur) && fDur > 0 && kind !== 'image') duration = fDur;
      let sawVideo = false, sawAudio = false;
      for (const s of (info.streams || [])) {
        if (s.codec_type === 'video' && !sawVideo) {
          sawVideo = true;
          width = s.width || 0;
          height = s.height || 0;
          codec = s.codec_name || '';
          fps = parseFps(s.avg_frame_rate || s.r_frame_rate);
          if (duration <= 0) {
            const sd = parseFloat(s.duration);
            if (isFinite(sd) && sd > 0) duration = sd;
          }
        } else if (s.codec_type === 'audio') {
          sawAudio = true;
          if (!codec) codec = s.codec_name || '';
        }
      }
      hasAudio = sawAudio;
      if (sawVideo && kind === 'audio') kind = 'video';
      else if (!sawVideo && sawAudio) kind = 'audio';
    } catch {}
  }
  if (duration <= 0) duration = 5;

  return {
    path: filePath,
    name: path.basename(filePath),
    kind,
    width,
    height,
    fps,
    duration,
    hasAudio,
    fileSize: st.size,
    codec,
    mediaUrl: '/media?path=' + encodeURIComponent(filePath)
  };
}

async function extractWaveform(filePath, buckets = 180) {
  buckets = Math.max(16, Math.min(1200, parseInt(buckets, 10) || 180));
  const res = await runCmdCapture('ffmpeg', [
    '-hide_banner', '-loglevel', 'error', '-i', filePath,
    '-vn', '-ac', '1', '-ar', '4000', '-f', 'f32le', 'pipe:1'
  ]);
  if (!res.ok || res.stdout.length < 4) return new Array(buckets).fill(0);
  const count = Math.floor(res.stdout.length / 4);
  const peaks = new Array(buckets).fill(0);
  const step = Math.max(1, count / buckets);
  let maxP = 0.001;
  for (let b = 0; b < buckets; b++) {
    const s = Math.floor(b * step);
    const e = Math.min(count, Math.floor((b + 1) * step));
    let p = 0;
    for (let i = s; i < e; i++) {
      const v = Math.abs(res.stdout.readFloatLE(i * 4));
      if (v > p) p = v;
    }
    peaks[b] = p;
    if (p > maxP) maxP = p;
  }
  return peaks.map(v => Math.round(Math.min(1, v / maxP) * 1000) / 1000);
}

function extractAudioPcmF32(filePath) {
  return new Promise((resolve) => {
    if (!filePath || !fs.existsSync(filePath)) return resolve(null);
    const args = [
      '-hide_banner', '-loglevel', 'error', '-i', filePath,
      '-vn', '-ac', '2', '-ar', '44100', '-t', '360',
      '-f', 'f32le', 'pipe:1'
    ];
    let settled = false;
    const chunks = [];
    let totalBytes = 0;
    const MAX_PCM_BYTES = 128 * 1024 * 1024; // ~6 min stereo 44.1kHz f32le cap
    const child = spawn(FFMPEG_BIN, args, { windowsHide: true });
    const done = (buf) => {
      if (settled) return;
      settled = true;
      resolve(buf);
    };
    child.stdout.on('data', (chunk) => {
      totalBytes += chunk.length;
      if (totalBytes <= MAX_PCM_BYTES) chunks.push(chunk);
      else try { child.kill(); } catch {}
    });
    child.on('error', () => done(null));
    child.on('close', (code) => {
      if (chunks.length === 0 || totalBytes < 32) return done(null);
      if (code !== 0 && totalBytes < 4096) return done(null);
      const validLen = Math.floor(Math.min(totalBytes, MAX_PCM_BYTES) / 8) * 8; // whole stereo f32 frames
      if (validLen < 8) return done(null);
      done(Buffer.concat(chunks, validLen));
    });
  });
}

async function generateFilmstrip(filePath, count = 8, height = 48) {
  const info = await probeMedia(filePath);
  const dur = Math.max(0.5, info.duration || 5);
  const fps = Math.max(0.05, count / dur);
  const vf = `fps=${fps.toFixed(5)},scale=-2:${height},tile=${count}x1`;
  const res = await runCmdCapture('ffmpeg', [
    '-hide_banner', '-loglevel', 'error', '-i', filePath,
    '-an', '-vf', vf, '-frames:v', '1', '-q:v', '5',
    '-f', 'image2pipe', '-vcodec', 'mjpeg', 'pipe:1'
  ]);
  if (!res.ok || res.stdout.length === 0) throw new Error('Filmstrip failed');
  return res.stdout;
}

function buildAtempo(speed) {
  let s = Math.max(0.25, Math.min(4.0, speed || 1));
  const f = [];
  while (s > 2.0) { f.push('atempo=2.0'); s /= 2.0; }
  while (s < 0.5) { f.push('atempo=0.5'); s /= 0.5; }
  if (Math.abs(s - 1.0) > 0.005) f.push('atempo=' + s.toFixed(4));
  return f.join(',');
}

function startExportSession(reqBody) {
  let w = Math.max(16, reqBody.width | 0);
  let h = Math.max(16, reqBody.height | 0);
  const rawCodec = String(reqBody.codec || 'h264').toLowerCase();
  const channels = ['rgb', 'rgba', 'alpha'].includes(String(reqBody.channels || '').toLowerCase())
    ? String(reqBody.channels).toLowerCase()
    : (['prores', 'prores_4444', 'vp9', 'png_seq'].includes(rawCodec) ? 'rgba' : 'rgb');
  const alphaMatting = String(reqBody.alphaMatting || 'straight').toLowerCase() === 'premultiplied'
    ? 'premultiplied'
    : 'straight';
  const quality = String(reqBody.quality || '').toLowerCase();
  const isLossless = quality === 'lossless' || quality === 'master' || Boolean(reqBody.lossless);

  const prefH264 = (cachedSysInfo && cachedSysInfo.preferredH264) || 'libx264';
  const prefH265 = (cachedSysInfo && cachedSysInfo.preferredH265) || 'libx265';

  let codec = rawCodec;
  if (rawCodec === 'h264') codec = prefH264;
  else if (rawCodec === 'h265' || rawCodec === 'hevc') codec = prefH265;
  else if (rawCodec === 'prores') codec = 'prores_4444';

  // Even-dimension guard for H.264, H.265/HEVC, VP9, and ProRes 422 (yuv420p / yuv422p10le)
  if (codec !== 'png_seq' && codec !== 'gif') {
    if (w % 2 === 1) w = Math.max(16, w - 1);
    if (h % 2 === 1) h = Math.max(16, h - 1);
  }
  const fps = Math.max(1, Math.min(120, Number(reqBody.fps) || 30));
  const mbps = Math.round(Math.max(1, Math.min(200, Number(reqBody.bitrateMbps) || (quality === '5' ? 5 : quality === '40' ? 40 : 15))));
  const bitrate = mbps + 'M';
  const maxrate = Math.round(mbps * 1.5) + 'M';
  const bufsize = Math.round(mbps * 2) + 'M';

  const args = [
    '-y', '-hide_banner', '-loglevel', 'error',
    '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-r', fps.toFixed(3), '-i', 'pipe:0'
  ];

  const validAudio = (reqBody.includeAudio && codec !== 'png_seq' && codec !== 'gif')
    ? (reqBody.audioClips || []).filter(c => c.duration > 0.01 && c.volume > 0.001 && c.path && fs.existsSync(c.path))
    : [];

  for (const c of validAudio) args.push('-i', c.path);

  const hasAudio = validAudio.length > 0;
  if (hasAudio) {
    const parts = [];
    const labels = [];
    validAudio.forEach((c, i) => {
      const spd = Math.max(0.25, Math.min(4.0, c.speed || 1));
      const tStart = Math.max(0, c.trimIn || 0);
      const tEnd = tStart + Math.max(0.02, c.duration * spd);
      const delayMs = Math.round(Math.max(0, c.start || 0) * 1000);
      const chain = [`atrim=start=${tStart.toFixed(4)}:end=${tEnd.toFixed(4)}`, 'asetpts=PTS-STARTPTS'];
      const tempo = buildAtempo(spd);
      if (tempo) chain.push(tempo);
      if (c.fadeIn > 0.01) chain.push(`afade=t=in:st=0:d=${Math.min(c.fadeIn, c.duration).toFixed(4)}`);
      if (c.fadeOut > 0.01) chain.push(`afade=t=out:st=${Math.max(0, c.duration - c.fadeOut).toFixed(4)}:d=${Math.min(c.fadeOut, c.duration).toFixed(4)}`);
      chain.push(`volume=${Math.max(0, Math.min(2, c.volume)).toFixed(4)}`);
      if (delayMs > 0) chain.push(`adelay=${delayMs}|${delayMs}`);
      parts.push(`[${i + 1}:a]${chain.join(',')}[a${i}]`);
      labels.push(`[a${i}]`);
    });
    if (labels.length === 1) parts.push(`${labels[0]}anull[aout]`);
    else parts.push(`${labels.join('')}amix=inputs=${labels.length}:duration=longest:dropout_transition=0:normalize=0[aout]`);

    args.push('-filter_complex', parts.join(';'), '-map', '0:v:0', '-map', '[aout]', '-shortest');
  } else {
    args.push('-map', '0:v:0', '-an');
  }

  let outputPath = reqBody.outputPath;
  let encoderUsed = 'libx264';
  let isPngSeq = false;
  let pngDir = null;
  const keepAlpha = channels === 'rgba';

  if (codec === 'h264_nvenc') {
    encoderUsed = isLossless ? 'H.264 NVENC Master' : `H.264 NVENC (${bitrate})`;
    if (isLossless) {
      args.push('-c:v', 'h264_nvenc', '-preset', 'p6', '-rc', 'constqp', '-qp', '12', '-pix_fmt', 'yuv420p', '-movflags', '+faststart');
    } else {
      args.push('-c:v', 'h264_nvenc', '-preset', 'p5', '-rc', 'vbr', '-b:v', bitrate, '-maxrate', maxrate, '-bufsize', bufsize, '-pix_fmt', 'yuv420p', '-movflags', '+faststart');
    }
    if (hasAudio) args.push('-c:a', 'aac', '-b:a', '192k');
    args.push(outputPath);
  } else if (codec === 'hevc_nvenc') {
    encoderUsed = isLossless ? 'H.265 NVENC Master' : `H.265 NVENC (${bitrate})`;
    if (isLossless) {
      args.push('-c:v', 'hevc_nvenc', '-preset', 'p6', '-rc', 'constqp', '-qp', '14', '-pix_fmt', 'yuv420p', '-tag:v', 'hvc1', '-movflags', '+faststart');
    } else {
      args.push('-c:v', 'hevc_nvenc', '-preset', 'p5', '-rc', 'vbr', '-b:v', bitrate, '-maxrate', maxrate, '-bufsize', bufsize, '-pix_fmt', 'yuv420p', '-tag:v', 'hvc1', '-movflags', '+faststart');
    }
    if (hasAudio) args.push('-c:a', 'aac', '-b:a', '192k');
    args.push(outputPath);
  } else if (codec === 'libx265') {
    encoderUsed = isLossless ? 'H.265 CPU Master' : `H.265 CPU (${bitrate})`;
    if (isLossless) {
      args.push('-c:v', 'libx265', '-preset', 'medium', '-crf', '14', '-pix_fmt', 'yuv420p', '-tag:v', 'hvc1', '-movflags', '+faststart');
    } else {
      args.push('-c:v', 'libx265', '-preset', 'medium', '-b:v', bitrate, '-maxrate', maxrate, '-bufsize', bufsize, '-pix_fmt', 'yuv420p', '-tag:v', 'hvc1', '-movflags', '+faststart');
    }
    if (hasAudio) args.push('-c:a', 'aac', '-b:a', '192k');
    args.push(outputPath);
  } else if (codec === 'prores_422_hq') {
    encoderUsed = 'ProRes 422 HQ';
    args.push('-c:v', 'prores_ks', '-profile:v', '3', '-vendor', 'apl0', '-pix_fmt', 'yuv422p10le');
    if (hasAudio) args.push('-c:a', 'pcm_s16le');
    args.push(outputPath);
  } else if (codec === 'prores_4444') {
    encoderUsed = keepAlpha ? `ProRes 4444 (${alphaMatting === 'premultiplied' ? 'Premult' : 'Straight'} Alpha)` : 'ProRes 4444';
    args.push('-c:v', 'prores_ks', '-profile:v', '4', '-vendor', 'apl0', '-bits_per_mb', '8000', '-pix_fmt', keepAlpha ? 'yuva444p10le' : 'yuv444p10le');
    if (hasAudio) args.push('-c:a', 'pcm_s16le');
    args.push(outputPath);
  } else if (codec === 'vp9') {
    encoderUsed = keepAlpha ? 'WebM VP9 (Alpha)' : `WebM VP9 (${isLossless ? 'Master' : bitrate})`;
    if (isLossless) {
      args.push('-c:v', 'libvpx-vp9', '-crf', '10', '-b:v', '0', '-pix_fmt', keepAlpha ? 'yuva420p' : 'yuv420p', '-auto-alt-ref', '0', '-row-mt', '1', '-deadline', 'good', '-cpu-used', '2');
    } else {
      args.push('-c:v', 'libvpx-vp9', '-b:v', bitrate, '-pix_fmt', keepAlpha ? 'yuva420p' : 'yuv420p', '-auto-alt-ref', '0', '-row-mt', '1', '-deadline', 'good', '-cpu-used', '2');
    }
    if (hasAudio) args.push('-c:a', 'libopus', '-b:a', '192k');
    args.push(outputPath);
  } else if (codec === 'gif') {
    encoderUsed = 'GIF (256 Palette)';
    args.push('-vf', 'split[s0][s1];[s0]palettegen=max_colors=256[p];[s1][p]paletteuse=dither=bayer:bayer_scale=3', outputPath);
  } else if (codec === 'png_seq') {
    encoderUsed = keepAlpha ? 'PNG Sequence (RGBA)' : 'PNG Sequence (RGB)';
    isPngSeq = true;
    const parsed = path.parse(outputPath);
    pngDir = parsed.ext ? path.join(parsed.dir, parsed.name) : outputPath;
    fs.mkdirSync(pngDir, { recursive: true });
    outputPath = pngDir;
    args.push('-c:v', 'png', '-pix_fmt', keepAlpha ? 'rgba' : 'rgb24', path.join(pngDir, 'frame_%05d.png'));
  } else {
    encoderUsed = isLossless ? 'H.264 CPU Master' : `H.264 CPU (${bitrate})`;
    if (isLossless) {
      args.push('-c:v', 'libx264', '-preset', 'medium', '-crf', '12', '-pix_fmt', 'yuv420p', '-movflags', '+faststart');
    } else {
      args.push('-c:v', 'libx264', '-preset', 'medium', '-b:v', bitrate, '-maxrate', maxrate, '-bufsize', bufsize, '-pix_fmt', 'yuv420p', '-movflags', '+faststart');
    }
    if (hasAudio) args.push('-c:a', 'aac', '-b:a', '192k');
    args.push(outputPath);
  }

  const child = spawn(FFMPEG_BIN, args, { windowsHide: true, stdio: ['pipe', 'ignore', 'pipe'] });
  let stderrChunks = [];
  child.stderr.on('data', d => stderrChunks.push(d));

  const sessionId = 'exp_' + (++exportSeq);
  exportSessions.set(sessionId, {
    child,
    outputPath,
    width: w,
    height: h,
    framesWritten: 0,
    isPngSeq,
    pngDir,
    stderrChunks
  });

  return { sessionId, outputPath, encoderUsed, width: w, height: h };
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', c => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function sendJson(res, status, obj) {
  const buf = Buffer.from(JSON.stringify(obj), 'utf8');
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': buf.length });
  res.end(buf);
}

function streamFileWithRanges(req, res, filePath) {
  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
    res.writeHead(404);
    res.end('Not Found');
    return;
  }
  const stat = fs.statSync(filePath);
  const total = stat.size;
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const range = req.headers.range;

  if (range && range.startsWith('bytes=')) {
    const [startStr, endStr] = range.replace('bytes=', '').split(',')[0].split('-');
    const start = startStr ? parseInt(startStr, 10) : Math.max(0, total - parseInt(endStr, 10));
    const end = endStr ? Math.min(total - 1, parseInt(endStr, 10)) : Math.min(total - 1, start + 4 * 1024 * 1024 - 1);
    if (start >= total || total === 0) {
      res.writeHead(416, { 'Content-Range': `bytes */${total}` });
      res.end();
      return;
    }
    res.writeHead(206, {
      'Content-Type': contentType,
      'Accept-Ranges': 'bytes',
      'Content-Range': `bytes ${start}-${end}/${total}`,
      'Content-Length': end - start + 1
    });
    if (req.method === 'HEAD') { res.end(); return; }
    fs.createReadStream(filePath, { start, end }).pipe(res);
    return;
  }

  res.writeHead(200, {
    'Content-Type': contentType,
    'Accept-Ranges': 'bytes',
    'Content-Length': total
  });
  if (req.method === 'HEAD') { res.end(); return; }
  fs.createReadStream(filePath).pipe(res);
}

function startServer(callback) {
  // Warm up FFmpeg detection in background
  detectSystemInfo().catch(() => {});

  server = http.createServer(async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Range');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.setHeader('Cache-Control', 'no-cache');

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    const parsedUrl = new URL(req.url, 'http://127.0.0.1');
    const cleanUrl = parsedUrl.pathname;

    // 1. Local Media Range Streaming
    if (cleanUrl === '/media') {
      const localPath = parsedUrl.searchParams.get('path');
      if (!localPath) return sendJson(res, 400, { error: 'Missing path' });
      return streamFileWithRanges(req, res, localPath);
    }

    // 2. Native API Endpoints
    if (cleanUrl.startsWith('/api/')) {
      try {
        if (req.method === 'GET' && cleanUrl === '/api/system') {
          const base = await detectSystemInfo();
          const reqCacheDir = parsedUrl.searchParams.get('cacheDir') || base.defaultCacheDir;
          const disk = getDiskSpaceInfo(reqCacheDir);
          const info = {
            ...base,
            freeRamMb: Math.max(256, Math.round(os.freemem() / (1024 * 1024))),
            freeDiskGb: disk.freeDiskGb,
            totalDiskGb: disk.totalDiskGb,
            enginePort,
            engineUrl: enginePort > 0 ? `http://127.0.0.1:${enginePort}` : null,
            backend: enginePort > 0 ? 'electron-rust-gpu' : 'electron-native',
          };
          return sendJson(res, 200, info);
        }
        if (req.method === 'GET' && cleanUrl === '/api/fonts') {
          const fontData = await detectSystemFonts();
          return sendJson(res, 200, fontData);
        }
        if (req.method === 'GET' && cleanUrl === '/api/chi/log-path') {
          return sendJson(res, 200, { ok: true, path: CHI_LOG_FILE });
        }
        if (req.method === 'POST' && cleanUrl === '/api/chi/log') {
          const body = JSON.parse((await readBody(req)).toString('utf8') || '{}');
          appendChiLog(body.level || 'INFO', body.source || 'renderer', body.message || '', body.extra || '');
          return sendJson(res, 200, { ok: true, path: CHI_LOG_FILE });
        }
        if (req.method === 'POST' && cleanUrl === '/api/chi/open-log') {
          try {
            if (!fs.existsSync(CHI_LOG_FILE)) fs.writeFileSync(CHI_LOG_FILE, '', 'utf8');
            await shell.openPath(CHI_LOG_FILE);
          } catch {}
          return sendJson(res, 200, { ok: true, path: CHI_LOG_FILE });
        }
        if (req.method === 'GET' && cleanUrl === '/api/chi/export-done-sound') {
          const candidates = [
            'C:\\Windows\\Media\\Windows Notify System Generic.wav',
            'C:\\Windows\\Media\\Windows Notify.wav',
            'C:\\Windows\\Media\\ding.wav',
          ];
          const hit = candidates.find((p) => { try { return fs.existsSync(p); } catch { return false; } });
          if (!hit) { res.writeHead(204); res.end(); return; }
          try {
            const buf = fs.readFileSync(hit);
            res.writeHead(200, { 'Content-Type': 'audio/wav', 'Content-Length': buf.length, 'Cache-Control': 'max-age=86400' });
            res.end(buf);
          } catch { res.writeHead(204); res.end(); }
          return;
        }
        if (req.method === 'GET' && cleanUrl === '/api/chi/recent') {
          const items = loadRecentProjects().map((it) => ({
            ...it,
            exists: fs.existsSync(it.path),
          }));
          return sendJson(res, 200, { ok: true, items, recent: items });
        }
        if (req.method === 'POST' && cleanUrl === '/api/chi/recent/add') {
          const body = JSON.parse((await readBody(req)).toString('utf8') || '{}');
          const p = String(body.path || '').trim();
          const items = (p ? addRecentProject(p) : loadRecentProjects()).map((it) => ({
            ...it,
            exists: fs.existsSync(it.path),
          }));
          return sendJson(res, 200, { ok: true, items, recent: items });
        }
        if (req.method === 'POST' && cleanUrl === '/api/chi/recent/clear') {
          clearRecentProjects();
          return sendJson(res, 200, { ok: true, items: [], recent: [] });
        }
        if (req.method === 'POST' && (cleanUrl === '/api/pick-files' || cleanUrl === '/api/media/import')) {
          const result = await withDialogLock('media-import', async () => {
            const dlg = await dialog.showOpenDialog(mainWindow, {
              title: 'Import Media to chi',
              properties: ['openFile', 'multiSelections'],
              filters: [
                { name: 'Media & 3D Files', extensions: ['mp4', 'mov', 'mkv', 'webm', 'avi', 'm4v', 'png', 'jpg', 'jpeg', 'webp', 'gif', 'mp3', 'wav', 'ogg', 'flac', 'aac', 'm4a', 'glb', 'gltf', 'obj', 'mtl'] },
                { name: 'All Files', extensions: ['*'] }
              ]
            });
            const picked = (!dlg || dlg.canceled || !Array.isArray(dlg.filePaths)) ? [] : dlg.filePaths;
            const files = [];
            for (const p of picked) {
              try { files.push(await probeMedia(p)); } catch {}
            }
            return { files, cancelled: picked.length === 0 };
          }, () => ({ files: [], cancelled: true, busy: true }));
          return sendJson(res, 200, result);
        }
        if (req.method === 'POST' && cleanUrl === '/api/probe') {
          const body = JSON.parse((await readBody(req)).toString('utf8') || '{}');
          return sendJson(res, 200, await probeMedia(body.path || ''));
        }
        if (req.method === 'POST' && cleanUrl === '/api/waveform') {
          const body = JSON.parse((await readBody(req)).toString('utf8') || '{}');
          const peaks = await extractWaveform(body.path || '', body.buckets || 180);
          return sendJson(res, 200, { peaks });
        }
        if (req.method === 'GET' && cleanUrl === '/api/audio-pcm') {
          const p = parsedUrl.searchParams.get('path') || '';
          const pcm = await extractAudioPcmF32(p);
          if (!pcm || pcm.length < 8) {
            res.writeHead(404, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ ok: false, noAudioStream: true }));
            return;
          }
          res.writeHead(200, {
            'Content-Type': 'application/octet-stream',
            'Content-Length': pcm.length,
            'X-Chi-Pcm': 'f32le',
            'X-Chi-Sample-Rate': '44100',
            'X-Chi-Channels': '2',
          });
          res.end(pcm);
          return;
        }
        if (req.method === 'GET' && cleanUrl === '/api/filmstrip') {
          const p = parsedUrl.searchParams.get('path') || '';
          const cnt = parseInt(parsedUrl.searchParams.get('count'), 10) || 8;
          const h = parseInt(parsedUrl.searchParams.get('height'), 10) || 48;
          const jpeg = await generateFilmstrip(p, cnt, h);
          res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Content-Length': jpeg.length });
          res.end(jpeg);
          return;
        }
        if (req.method === 'GET' && cleanUrl === '/api/project/pending') {
          const p = pendingProjectPath;
          pendingProjectPath = null;
          if (p && fs.existsSync(p)) {
            const content = readChiProjectFile(p);
            addRecentProject(p);
            return sendJson(res, 200, { path: p, content });
          }
          return sendJson(res, 200, { path: null, content: null });
        }
        if (req.method === 'POST' && cleanUrl === '/api/project/open-path') {
          const body = JSON.parse((await readBody(req)).toString('utf8') || '{}');
          const p = body.path && String(body.path).trim();
          if (!p || !fs.existsSync(p)) {
            return sendJson(res, 404, { ok: false, error: 'Project file not found' });
          }
          const content = readChiProjectFile(p);
          addRecentProject(p);
          return sendJson(res, 200, { ok: true, path: p, content });
        }
        if (req.method === 'POST' && cleanUrl === '/api/project/register-ext') {
          const result = await registerChiExtensionWindows();
          return sendJson(res, 200, result);
        }
        if (req.method === 'POST' && cleanUrl === '/api/project/save') {
          const body = JSON.parse((await readBody(req)).toString('utf8') || '{}');
          let target = (!body.saveAs && body.path && body.path.trim()) ? body.path : null;
          if (!target) {
            const defName = body.defaultName || 'untitled.chi';
            const startDir = body.path ? path.dirname(body.path) : app.getPath('desktop');
            const picked = await withDialogLock('project-save', async () => {
              const dlg = await dialog.showSaveDialog(mainWindow, {
                title: 'Save chi Project',
                defaultPath: path.join(startDir, defName),
                filters: [{ name: 'chi Project (*.chi)', extensions: ['chi'] }]
              });
              return (!dlg || dlg.canceled || !dlg.filePath) ? null : dlg.filePath;
            }, () => null);
            if (!picked) return sendJson(res, 200, { cancelled: true, path: null, content: null });
            target = picked;
            if (!/\.chi$/i.test(target)) target += '.chi';
          }
          fs.writeFileSync(target, body.content || '{}', 'utf8');
          addRecentProject(target);
          return sendJson(res, 200, { cancelled: false, path: target, content: null });
        }
        if (req.method === 'POST' && cleanUrl === '/api/project/open') {
          const result = await withDialogLock('project-open', async () => {
            const dlg = await dialog.showOpenDialog(mainWindow, {
              title: 'Open Project',
              properties: ['openFile', 'multiSelections'],
              filters: [{ name: 'Chi Project (*.chi)', extensions: ['chi', 'gproj', 'json'] }]
            });
            const picked = (!dlg || dlg.canceled || !Array.isArray(dlg.filePaths)) ? [] : dlg.filePaths;
            if (!picked.length) return { cancelled: true, path: null, content: null, files: [] };
            const files = picked.map((p) => {
              try {
                const content = readChiProjectFile(p);
                addRecentProject(p);
                return { path: p, content };
              } catch { return null; }
            }).filter(Boolean);
            if (!files.length) return { cancelled: true, path: null, content: null, files: [] };
            return { cancelled: false, path: files[0].path, content: files[0].content, files };
          }, () => ({ cancelled: true, busy: true, path: null, content: null, files: [] }));
          return sendJson(res, 200, result);
        }
        if (req.method === 'POST' && cleanUrl === '/api/project/collect-pick-dir') {
          const pickedPath = await withDialogLock('collect-dir', async () => {
            const dlg = await dialog.showOpenDialog(mainWindow, {
              title: 'Select Destination Folder for Collected Files',
              properties: ['openDirectory', 'createDirectory']
            });
            return (!dlg || dlg.canceled || !dlg.filePaths?.[0]) ? null : dlg.filePaths[0];
          }, () => null);
          return sendJson(res, 200, { path: pickedPath });
        }
        if (req.method === 'POST' && cleanUrl === '/api/project/collect') {
          const body = JSON.parse((await readBody(req)).toString('utf8') || '{}');
          const resData = collectProjectFiles(body);
          return sendJson(res, resData.ok ? 200 : 400, resData);
        }
        if (req.method === 'POST' && cleanUrl === '/api/project/package') {
          const body = JSON.parse((await readBody(req)).toString('utf8') || '{}');
          let outPath = body.outPath ? String(body.outPath).trim() : null;
          if (!outPath) {
            const rawName = sanitizeSeg(String(body.projectName || 'ChiProject').replace(/\.chi$/i, ''));
            const startDir = body.sourceProjectPath ? path.dirname(String(body.sourceProjectPath)) : app.getPath('desktop');
            outPath = await withDialogLock('project-package', async () => {
              const dlg = await dialog.showSaveDialog(mainWindow, {
                title: 'Package Project (.chi with Footage)',
                defaultPath: path.join(startDir, `${rawName}.chi`),
                filters: [{ name: 'Chi Packaged Project (*.chi)', extensions: ['chi'] }]
              });
              return (!dlg || dlg.canceled || !dlg.filePath) ? null : dlg.filePath;
            }, () => null);
            if (!outPath) return sendJson(res, 200, { ok: false, cancelled: true });
          }
          if (!/\.chi$/i.test(outPath)) outPath += '.chi';
          const resData = packageProjectZip({ ...body, outPath });
          if (resData.ok) addRecentProject(outPath);
          return sendJson(res, resData.ok ? 200 : 400, resData);
        }

        // ---- Footage Garden Local Persistence API (Real .chi Comps & FX Presets on Disk!) ----
        const getGardenDirs = () => {
          let base = path.join(path.dirname(process.execPath), 'garden');
          try {
            fs.mkdirSync(path.join(base, 'comps'), { recursive: true });
            fs.mkdirSync(path.join(base, 'presets'), { recursive: true });
          } catch {
            base = path.join(app.getPath('userData'), 'garden');
            fs.mkdirSync(path.join(base, 'comps'), { recursive: true });
            fs.mkdirSync(path.join(base, 'presets'), { recursive: true });
          }
          return { base, comps: path.join(base, 'comps'), presets: path.join(base, 'presets') };
        };

        if (req.method === 'GET' && cleanUrl === '/api/chi/garden/list') {
          const dirs = getGardenDirs();
          const readDirItems = (dir, kind, ext) => {
            const out = [];
            let names = [];
            try { names = fs.readdirSync(dir); } catch { names = []; }
            for (const fn of names) {
              if (!fn.endsWith(ext)) continue;
              const fp = path.join(dir, fn);
              const id = fn.slice(0, -ext.length);
              try {
                const raw = JSON.parse(fs.readFileSync(fp, 'utf8'));
                const meta = raw.gardenMeta || {};
                const thumbPath = path.join(dir, `${id}.png`);
                let thumb = null;
                if (fs.existsSync(thumbPath)) {
                  thumb = 'data:image/png;base64,' + fs.readFileSync(thumbPath).toString('base64');
                }
                out.push({
                  id,
                  kind,
                  name: meta.name || raw.comp?.name || id,
                  savedAt: meta.savedAt || raw.savedAt || '',
                  width: raw.comp?.width || meta.width || 0,
                  height: raw.comp?.height || meta.height || 0,
                  fps: raw.comp?.fps || meta.fps || 30,
                  duration: raw.comp?.duration || meta.duration || 0,
                  layerCount: Array.isArray(raw.clips) ? raw.clips.length : (meta.layerCount || 0),
                  fxNames: meta.fxNames || [],
                  thumb,
                  filePath: fp,
                });
              } catch {}
            }
            out.sort((a, b) => String(b.savedAt).localeCompare(String(a.savedAt)));
            return out;
          };
          return sendJson(res, 200, {
            ok: true,
            dir: dirs.base,
            comps: readDirItems(dirs.comps, 'comp', '.chi'),
            presets: readDirItems(dirs.presets, 'preset', '.chipreset.json'),
          });
        }

        if (req.method === 'POST' && cleanUrl === '/api/chi/garden/save') {
          const body = JSON.parse((await readBody(req)).toString('utf8') || '{}');
          const kind = body.kind === 'preset' ? 'preset' : 'comp';
          const dirs = getGardenDirs();
          const targetDir = kind === 'preset' ? dirs.presets : dirs.comps;
          const ext = kind === 'preset' ? '.chipreset.json' : '.chi';
          const safeSlug = (String(body.name || kind).toLowerCase().replace(/[^a-z0-9_-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40) || kind) + '_' + Date.now().toString(36);
          const fp = path.join(targetDir, safeSlug + ext);
          const payload = body.payload && typeof body.payload === 'object' ? body.payload : {};
          payload.gardenMeta = {
            ...(payload.gardenMeta || {}),
            id: safeSlug,
            kind,
            name: String(body.name || 'Untitled').trim(),
            savedAt: new Date().toISOString(),
            fxNames: Array.isArray(body.fxNames) ? body.fxNames : (payload.gardenMeta?.fxNames || []),
          };
          fs.writeFileSync(fp, JSON.stringify(payload, null, 2), 'utf8');
          if (typeof body.thumb === 'string' && body.thumb.startsWith('data:image/png;base64,')) {
            try {
              const b64 = body.thumb.slice('data:image/png;base64,'.length);
              fs.writeFileSync(path.join(targetDir, safeSlug + '.png'), Buffer.from(b64, 'base64'));
            } catch {}
          }
          return sendJson(res, 200, { ok: true, id: safeSlug, kind, path: fp });
        }

        if (req.method === 'GET' && cleanUrl === '/api/chi/garden/get') {
          const parsedU = new URL(req.url, 'http://127.0.0.1');
          const kind = parsedU.searchParams.get('kind') === 'preset' ? 'preset' : 'comp';
          const id = path.basename(parsedU.searchParams.get('id') || '');
          const dirs = getGardenDirs();
          const targetDir = kind === 'preset' ? dirs.presets : dirs.comps;
          const ext = kind === 'preset' ? '.chipreset.json' : '.chi';
          const fp = path.join(targetDir, id + ext);
          if (!id || !fs.existsSync(fp)) return sendJson(res, 404, { ok: false, error: 'Not found' });
          const raw = JSON.parse(fs.readFileSync(fp, 'utf8'));
          return sendJson(res, 200, { ok: true, id, kind, payload: raw });
        }

        if (req.method === 'POST' && cleanUrl === '/api/chi/garden/delete') {
          const body = JSON.parse((await readBody(req)).toString('utf8') || '{}');
          const kind = body.kind === 'preset' ? 'preset' : 'comp';
          const id = path.basename(String(body.id || ''));
          const dirs = getGardenDirs();
          const targetDir = kind === 'preset' ? dirs.presets : dirs.comps;
          const ext = kind === 'preset' ? '.chipreset.json' : '.chi';
          try { fs.unlinkSync(path.join(targetDir, id + ext)); } catch {}
          try { fs.unlinkSync(path.join(targetDir, id + '.png')); } catch {}
          return sendJson(res, 200, { ok: true });
        }

        if (req.method === 'POST' && cleanUrl === '/api/chi/garden/open-folder') {
          const dirs = getGardenDirs();
          try { await shell.openPath(dirs.base); } catch {}
          return sendJson(res, 200, { ok: true, dir: dirs.base });
        }
        if (req.method === 'GET' && cleanUrl === '/api/window/state') {
          const alive = mainWindow && !mainWindow.isDestroyed();
          return sendJson(res, 200, {
            ok: true,
            maximized: alive ? mainWindow.isMaximized() : false,
            fullScreen: alive ? mainWindow.isFullScreen() : false,
            bounds: alive ? mainWindow.getBounds() : null,
          });
        }
        if (req.method === 'POST' && cleanUrl === '/api/window/toggle-maximize') {
          if (mainWindow && !mainWindow.isDestroyed()) {
            if (mainWindow.isMaximized()) mainWindow.unmaximize();
            else mainWindow.maximize();
          }
          return sendJson(res, 200, { ok: true, maximized: mainWindow && !mainWindow.isDestroyed() ? mainWindow.isMaximized() : false });
        }
        if (req.method === 'GET' && cleanUrl === '/api/settings') {
          return sendJson(res, 200, loadChiSettings());
        }
        if (req.method === 'POST' && cleanUrl === '/api/settings') {
          const body = JSON.parse((await readBody(req)).toString('utf8') || '{}');
          const next = saveChiSettings(body);
          return sendJson(res, 200, { ok: true, settings: next });
        }
        if (req.method === 'POST' && cleanUrl === '/api/window/theme') {
          const body = JSON.parse((await readBody(req)).toString('utf8') || '{}');
          const theme = body.theme || 'dark';
          const height = Math.max(24, Math.min(54, parseInt(body.height, 10) || 34));
          const map = {
            dark: { color: '#0f0f0f', symbolColor: '#cccccc' },
            gray: { color: '#25282e', symbolColor: '#d5dae3' },
            white: { color: '#f8f9fb', symbolColor: '#1f2937' },
            splash: getSplashOverlaySpec(loadChiSettings().theme),
          };
          if (theme !== 'splash') {
            pendingThemeOverlay = { theme, height };
            saveChiSettings({ theme, _themeExplicit: true });
          }
          const cfg = map[theme] || map.dark;
          // While startup splash is active or loading in background, never overwrite #3446c5 with white/dark!
          if (splashOverlayLocked && theme !== 'splash') {
            return sendJson(res, 200, { ok: true, deferred: true, theme, ...cfg, height });
          }
          if (mainWindow && !mainWindow.isDestroyed()) {
            try {
              if (typeof mainWindow.setTitleBarOverlay === 'function') {
                mainWindow.setTitleBarOverlay({ color: cfg.color, symbolColor: cfg.symbolColor, height });
              }
              mainWindow.setBackgroundColor(cfg.color);
            } catch {}
          }
          return sendJson(res, 200, { ok: true, theme, ...cfg, height });
        }
        if (req.method === 'POST' && cleanUrl === '/api/window/splash') {
          const body = JSON.parse((await readBody(req)).toString('utf8') || '{}');
          const enabled = body.enabled !== false;
          saveLaunchPrefs({ splashEnabled: enabled });
          return sendJson(res, 200, { ok: true, splashEnabled: enabled });
        }
        if (req.method === 'POST' && cleanUrl === '/api/cache/pick-dir') {
          const pickedPath = await withDialogLock('cache-dir', async () => {
            const dlg = await dialog.showOpenDialog(mainWindow, {
              title: 'Select Disk Cache Folder',
              properties: ['openDirectory', 'createDirectory']
            });
            return (!dlg || dlg.canceled || !dlg.filePaths?.[0]) ? null : dlg.filePaths[0];
          }, () => null);
          return sendJson(res, 200, { path: pickedPath });
        }
        if (req.method === 'POST' && cleanUrl === '/api/cache/open-dir') {
          const body = JSON.parse((await readBody(req)).toString('utf8') || '{}');
          const targetDir = String(body.path || '').trim() || path.join(os.homedir(), 'AppData', 'Local', 'chi', 'frames');
          try {
            fs.mkdirSync(targetDir, { recursive: true });
            await shell.openPath(targetDir);
            return sendJson(res, 200, { ok: true, path: targetDir });
          } catch (err) {
            return sendJson(res, 500, { ok: false, error: err?.message || String(err) });
          }
        }
        if (req.method === 'POST' && cleanUrl === '/api/export/pick-path') {
          const body = JSON.parse((await readBody(req)).toString('utf8') || '{}');
          const ext = body.ext || 'mp4';
          const pickedPath = await withDialogLock('export-path', async () => {
            if (ext === 'png_seq') {
              const dlg = await dialog.showOpenDialog(mainWindow, {
                title: 'Choose PNG Sequence Output Folder',
                properties: ['openDirectory', 'createDirectory']
              });
              return (!dlg || dlg.canceled || !dlg.filePaths?.[0])
                ? null
                : path.join(dlg.filePaths[0], body.defaultName || 'render_seq');
            }
            const defFile = (body.defaultName || 'export') + '.' + ext;
            const dlg = await dialog.showSaveDialog(mainWindow, {
              title: 'Export Timeline Composition',
              defaultPath: path.join(app.getPath('desktop'), defFile),
              filters: [{ name: ext.toUpperCase() + ' File', extensions: [ext] }]
            });
            return (!dlg || dlg.canceled || !dlg.filePath) ? null : dlg.filePath;
          }, () => null);
          return sendJson(res, 200, { path: pickedPath });
        }
        if (req.method === 'POST' && cleanUrl === '/api/export/start') {
          const body = JSON.parse((await readBody(req)).toString('utf8') || '{}');
          if (!cachedSysInfo) await detectSystemInfo().catch(() => {});
          return sendJson(res, 200, startExportSession(body));
        }
        if (req.method === 'POST' && cleanUrl === '/api/export/frame') {
          const sid = parsedUrl.searchParams.get('id') || '';
          const sess = exportSessions.get(sid);
          if (!sess) return sendJson(res, 404, { error: 'Export session not found' });
          const raw = await readBody(req);
          const expected = sess.width * sess.height * 4;
          if (raw.length !== expected) {
            return sendJson(res, 400, { error: `Frame size mismatch: ${raw.length} != ${expected}` });
          }
          await new Promise((resolve, reject) => {
            const ok = sess.child.stdin.write(raw, (err) => (err ? reject(err) : null));
            if (ok) resolve();
            else sess.child.stdin.once('drain', resolve);
          });
          sess.framesWritten++;
          return sendJson(res, 200, { ok: true, frames: sess.framesWritten });
        }
        if (req.method === 'POST' && cleanUrl === '/api/export/finish') {
          const sid = parsedUrl.searchParams.get('id') || '';
          const sess = exportSessions.get(sid);
          if (!sess) return sendJson(res, 404, { error: 'Export session not found' });
          exportSessions.delete(sid);
          const exitCode = await new Promise((resolve) => {
            sess.child.once('close', resolve);
            try { sess.child.stdin.end(); } catch {}
          });
          if (exitCode !== 0) {
            const errTxt = Buffer.concat(sess.stderrChunks).toString('utf8').trim();
            return sendJson(res, 200, { ok: false, outputPath: sess.outputPath, fileSize: 0, framesWritten: sess.framesWritten, error: errTxt || `FFmpeg exited ${exitCode}` });
          }
          let fileSize = 0;
          if (sess.isPngSeq && sess.pngDir && fs.existsSync(sess.pngDir)) {
            for (const f of fs.readdirSync(sess.pngDir)) {
              try { fileSize += fs.statSync(path.join(sess.pngDir, f)).size; } catch {}
            }
          } else if (fs.existsSync(sess.outputPath)) {
            fileSize = fs.statSync(sess.outputPath).size;
          }
          return sendJson(res, 200, { ok: true, outputPath: sess.outputPath, fileSize, framesWritten: sess.framesWritten, error: null });
        }
        if (req.method === 'POST' && cleanUrl === '/api/export/cancel') {
          const sid = parsedUrl.searchParams.get('id') || '';
          const sess = exportSessions.get(sid);
          if (sess) {
            exportSessions.delete(sid);
            try { sess.child.stdin.end(); } catch {}
            try { sess.child.kill('SIGKILL'); } catch {}
            return sendJson(res, 200, { ok: true });
          }
          return sendJson(res, 200, { ok: false });
        }
        return sendJson(res, 404, { error: 'Unknown API route' });
      } catch (err) {
        return sendJson(res, 500, { error: err.message || String(err) });
      }
    }

    // 3. Special route for shaders
    if (cleanUrl.startsWith('/r/x8k2m9')) {
      const shaderFile = path.join(WWW_DIR, 'r', 'x8k2m9');
      if (fs.existsSync(shaderFile)) {
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        fs.createReadStream(shaderFile).pipe(res);
        return;
      }
    }

    // 4. Static www/ files
    let filePath = path.join(WWW_DIR, cleanUrl === '/' ? 'index.html' : cleanUrl);
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      if (!cleanUrl.startsWith('/assets/') && !cleanUrl.startsWith('/libs/') && !cleanUrl.startsWith('/fonts/')) {
        filePath = path.join(WWW_DIR, 'index.html');
      } else {
        res.writeHead(404);
        res.end('Not Found');
        return;
      }
    }

    streamFileWithRanges(req, res, filePath);
  });

  server.listen(0, '127.0.0.1', () => {
    const port = server.address().port;
    callback(port);
  });
}

// ---- Native IPC Handlers for Frameless Window Drag, State, Startup Splash & Close Prompt ----
let windowIpcRegistered = false;
let winDragState = null;
let allowWindowClose = false;
let closePromptInFlight = false;
let closeAckTimer = null;
let splashOverlayLocked = true;
let pendingThemeOverlay = null;
let revealWindowForSplash = null;
let splashWindow = null;
let splashZoomDone = false;
let splashFadeStarted = false;
let splashAnimStarted = false;
let splashShownAt = 0;
let mainWindowReadyForReveal = false;
let splashSafetyTimer = null;
let splashZoomTimer = null;
let splashStartTimer = null;
let activeNativeSplash = false;
let nativeBindAltSpace = null;

function resolveRelativeProjectMedia(rawContent, projectFilePath) {
  try {
    const data = JSON.parse(rawContent);
    if (!data || !Array.isArray(data.mediaBin)) return rawContent;
    const baseDir = path.dirname(projectFilePath);
    let touched = false;
    for (const m of data.mediaBin) {
      if (!m || !m.path) continue;
      const p = String(m.path);
      if (!path.isAbsolute(p) && (p.startsWith('(Footage)') || p.startsWith('./') || p.startsWith('.\\') || p.includes('Footage/'))) {
        const abs = path.resolve(baseDir, p);
        m.path = abs;
        m.url = `/media?path=${encodeURIComponent(abs)}`;
        touched = true;
      }
    }
    return touched ? JSON.stringify(data) : rawContent;
  } catch {
    return rawContent;
  }
}

function sanitizeSeg(s) {
  return String(s || 'item').replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').trim() || 'item';
}

// ============================================================================
// Pure-Node Streaming ZIP (.chi Package) Writer (STORE) & Reader (STORE/DEFLATE)
// ============================================================================
const CHI_CRC32_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    t[i] = c >>> 0;
  }
  return t;
})();

function chiCrc32Update(crc, buf, len = buf.length) {
  let c = (crc ^ 0xffffffff) >>> 0;
  for (let i = 0; i < len; i++) {
    c = (CHI_CRC32_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8)) >>> 0;
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chiDosDateTime(date = new Date()) {
  const yr = Math.max(1980, Math.min(2107, date.getFullYear()));
  const dosDate = (((yr - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate()) & 0xffff;
  const dosTime = ((date.getHours() << 11) | (date.getMinutes() << 5) | (date.getSeconds() >> 1)) & 0xffff;
  return { dosDate, dosTime };
}

function isChiZipFile(filePath) {
  let fd = -1;
  try {
    fd = fs.openSync(filePath, 'r');
    const hdr = Buffer.alloc(4);
    const n = fs.readSync(fd, hdr, 0, 4, 0);
    return n >= 4 && hdr[0] === 0x50 && hdr[1] === 0x4b && (hdr[2] === 0x03 || hdr[2] === 0x05 || hdr[2] === 0x07);
  } catch {
    return false;
  } finally {
    if (fd >= 0) try { fs.closeSync(fd); } catch {}
  }
}

function writeStoreZip(outPath, entries) {
  // entries: [{ name: 'forward/slash', filePath?: string, data?: Buffer }]
  const tmpPath = `${outPath}.tmp-${process.pid}-${Date.now()}`;
  const outFd = fs.openSync(tmpPath, 'w');
  const CHUNK = 4 * 1024 * 1024;
  const ioBuf = Buffer.allocUnsafe(CHUNK);
  const centralRecs = [];
  let offset = 0;
  const { dosDate, dosTime } = chiDosDateTime();

  try {
    for (const entry of entries) {
      const zipName = String(entry.name || '').replace(/\\/g, '/').replace(/^\/+/, '');
      if (!zipName) continue;
      const nameBuf = Buffer.from(zipName, 'utf8');
      let size = 0;
      let crc = 0;

      if (entry.data !== undefined) {
        const dBuf = Buffer.isBuffer(entry.data) ? entry.data : Buffer.from(entry.data);
        size = dBuf.length;
        crc = chiCrc32Update(0, dBuf, dBuf.length);
      } else if (entry.filePath) {
        const st = fs.statSync(entry.filePath);
        size = st.size;
        if (size > 0xffffffff) {
          throw new Error(`File exceeds 4GB ZIP32 limit: ${path.basename(entry.filePath)}`);
        }
        const sFd = fs.openSync(entry.filePath, 'r');
        try {
          let pos = 0;
          while (pos < size) {
            const toRead = Math.min(CHUNK, size - pos);
            const got = fs.readSync(sFd, ioBuf, 0, toRead, pos);
            if (got <= 0) break;
            crc = chiCrc32Update(crc, ioBuf, got);
            pos += got;
          }
        } finally {
          fs.closeSync(sFd);
        }
      }

      if (offset + 30 + nameBuf.length + size > 0xffffffff) {
        throw new Error('Packaged .chi archive exceeds 4GB ZIP32 limit');
      }

      const lfh = Buffer.alloc(30);
      lfh.writeUInt32LE(0x04034b50, 0); // local file header sig
      lfh.writeUInt16LE(20, 4);         // version needed (2.0)
      lfh.writeUInt16LE(0x0800, 6);     // UTF-8 filename flag
      lfh.writeUInt16LE(0, 8);          // method 0 = STORE
      lfh.writeUInt16LE(dosTime, 10);
      lfh.writeUInt16LE(dosDate, 12);
      lfh.writeUInt32LE(crc >>> 0, 14);
      lfh.writeUInt32LE(size >>> 0, 18);
      lfh.writeUInt32LE(size >>> 0, 22);
      lfh.writeUInt16LE(nameBuf.length, 26);
      lfh.writeUInt16LE(0, 28);

      const localHeaderOffset = offset;
      fs.writeSync(outFd, lfh, 0, lfh.length, offset);
      offset += lfh.length;
      fs.writeSync(outFd, nameBuf, 0, nameBuf.length, offset);
      offset += nameBuf.length;

      if (entry.data !== undefined) {
        const dBuf = Buffer.isBuffer(entry.data) ? entry.data : Buffer.from(entry.data);
        if (dBuf.length > 0) {
          fs.writeSync(outFd, dBuf, 0, dBuf.length, offset);
          offset += dBuf.length;
        }
      } else if (entry.filePath && size > 0) {
        const sFd = fs.openSync(entry.filePath, 'r');
        try {
          let pos = 0;
          while (pos < size) {
            const toRead = Math.min(CHUNK, size - pos);
            const got = fs.readSync(sFd, ioBuf, 0, toRead, pos);
            if (got <= 0) break;
            fs.writeSync(outFd, ioBuf, 0, got, offset);
            offset += got;
            pos += got;
          }
        } finally {
          fs.closeSync(sFd);
        }
      }

      centralRecs.push({ nameBuf, crc: crc >>> 0, size: size >>> 0, localHeaderOffset });
    }

    const cdOffset = offset;
    let cdSize = 0;
    for (const rec of centralRecs) {
      const cdh = Buffer.alloc(46);
      cdh.writeUInt32LE(0x02014b50, 0);
      cdh.writeUInt16LE(20, 4);
      cdh.writeUInt16LE(20, 6);
      cdh.writeUInt16LE(0x0800, 8);
      cdh.writeUInt16LE(0, 10);
      cdh.writeUInt16LE(dosTime, 12);
      cdh.writeUInt16LE(dosDate, 14);
      cdh.writeUInt32LE(rec.crc, 16);
      cdh.writeUInt32LE(rec.size, 20);
      cdh.writeUInt32LE(rec.size, 24);
      cdh.writeUInt16LE(rec.nameBuf.length, 28);
      cdh.writeUInt16LE(0, 30);
      cdh.writeUInt16LE(0, 32);
      cdh.writeUInt16LE(0, 34);
      cdh.writeUInt16LE(0, 36);
      cdh.writeUInt32LE(0, 38);
      cdh.writeUInt32LE(rec.localHeaderOffset >>> 0, 42);
      fs.writeSync(outFd, cdh, 0, cdh.length, offset);
      offset += cdh.length;
      cdSize += cdh.length;
      fs.writeSync(outFd, rec.nameBuf, 0, rec.nameBuf.length, offset);
      offset += rec.nameBuf.length;
      cdSize += rec.nameBuf.length;
    }

    const eocd = Buffer.alloc(22);
    eocd.writeUInt32LE(0x06054b50, 0);
    eocd.writeUInt16LE(0, 4);
    eocd.writeUInt16LE(0, 6);
    eocd.writeUInt16LE(centralRecs.length, 8);
    eocd.writeUInt16LE(centralRecs.length, 10);
    eocd.writeUInt32LE(cdSize >>> 0, 12);
    eocd.writeUInt32LE(cdOffset >>> 0, 16);
    eocd.writeUInt16LE(0, 20);
    fs.writeSync(outFd, eocd, 0, eocd.length, offset);
    fs.fsyncSync(outFd);
    fs.closeSync(outFd);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    if (fs.existsSync(outPath)) {
      try { fs.unlinkSync(outPath); } catch {}
    }
    fs.renameSync(tmpPath, outPath);
    return offset + eocd.length;
  } catch (err) {
    try { fs.closeSync(outFd); } catch {}
    try { if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath); } catch {}
    throw err;
  }
}

function extractZipArchive(zipPath, destDir) {
  const st = fs.statSync(zipPath);
  const fileSize = st.size;
  const fd = fs.openSync(zipPath, 'r');
  try {
    const tailLen = Math.min(fileSize, 65557);
    const tailBuf = Buffer.allocUnsafe(tailLen);
    fs.readSync(fd, tailBuf, 0, tailLen, fileSize - tailLen);
    let eocdPos = -1;
    for (let i = tailLen - 22; i >= 0; i--) {
      if (tailBuf.readUInt32LE(i) === 0x06054b50) { eocdPos = i; break; }
    }
    if (eocdPos < 0) throw new Error('Invalid .chi ZIP archive (missing EOCD)');
    const cdCount = tailBuf.readUInt16LE(eocdPos + 10);
    const cdSize = tailBuf.readUInt32LE(eocdPos + 12);
    const cdOffset = tailBuf.readUInt32LE(eocdPos + 16);
    const cdBuf = Buffer.allocUnsafe(cdSize);
    fs.readSync(fd, cdBuf, 0, cdSize, cdOffset);

    const destResolved = path.resolve(destDir);
    fs.mkdirSync(destResolved, { recursive: true });
    const CHUNK = 4 * 1024 * 1024;
    const ioBuf = Buffer.allocUnsafe(CHUNK);
    const lfh = Buffer.alloc(30);

    let p = 0;
    for (let idx = 0; idx < cdCount && p + 46 <= cdBuf.length; idx++) {
      if (cdBuf.readUInt32LE(p) !== 0x02014b50) break;
      const method = cdBuf.readUInt16LE(p + 10);
      const compSize = cdBuf.readUInt32LE(p + 20);
      const nameLen = cdBuf.readUInt16LE(p + 28);
      const extraLen = cdBuf.readUInt16LE(p + 30);
      const commentLen = cdBuf.readUInt16LE(p + 32);
      const localOffset = cdBuf.readUInt32LE(p + 42);
      const rawName = cdBuf.slice(p + 46, p + 46 + nameLen).toString('utf8');
      p += 46 + nameLen + extraLen + commentLen;

      if (!rawName || rawName.endsWith('/')) continue;
      // Zip-slip guard: reject absolute paths and .. segments
      const cleanRel = rawName.replace(/\\/g, '/').replace(/^\/+/, '');
      if (cleanRel.includes('..') || /^[A-Za-z]:/.test(cleanRel)) continue;
      const outFile = path.resolve(destResolved, cleanRel);
      if (!outFile.startsWith(destResolved + path.sep) && outFile !== destResolved) continue;

      fs.readSync(fd, lfh, 0, 30, localOffset);
      if (lfh.readUInt32LE(0) !== 0x04034b50) continue;
      const lfhNameLen = lfh.readUInt16LE(26);
      const lfhExtraLen = lfh.readUInt16LE(28);
      const dataOffset = localOffset + 30 + lfhNameLen + lfhExtraLen;

      fs.mkdirSync(path.dirname(outFile), { recursive: true });
      if (method === 0) {
        const wFd = fs.openSync(outFile, 'w');
        try {
          let rem = compSize;
          let pos = dataOffset;
          while (rem > 0) {
            const toRead = Math.min(CHUNK, rem);
            const got = fs.readSync(fd, ioBuf, 0, toRead, pos);
            if (got <= 0) break;
            fs.writeSync(wFd, ioBuf, 0, got, pos - dataOffset);
            pos += got;
            rem -= got;
          }
        } finally {
          fs.closeSync(wFd);
        }
      } else if (method === 8) {
        const compBuf = Buffer.allocUnsafe(compSize);
        fs.readSync(fd, compBuf, 0, compSize, dataOffset);
        const raw = zlib.inflateRawSync(compBuf);
        fs.writeFileSync(outFile, raw);
      } else {
        throw new Error(`Unsupported ZIP compression method ${method} for ${cleanRel}`);
      }
    }
  } finally {
    fs.closeSync(fd);
  }
}

function readChiProjectFile(filePath) {
  if (!isChiZipFile(filePath)) {
    return resolveRelativeProjectMedia(fs.readFileSync(filePath, 'utf8'), filePath);
  }
  const st = fs.statSync(filePath);
  const key = crypto.createHash('sha1').update(`${path.resolve(filePath)}|${st.size}|${Math.floor(st.mtimeMs)}`).digest('hex').slice(0, 12);
  const localBase = process.env.LOCALAPPDATA || app.getPath('userData');
  const extractDir = path.join(localBase, 'chi', 'opened_projects', key);
  const markerPath = path.join(extractDir, '.chi_extracted');
  const projJsonPath = path.join(extractDir, 'project.json');
  if (!fs.existsSync(markerPath) || !fs.existsSync(projJsonPath)) {
    extractZipArchive(filePath, extractDir);
    try { fs.writeFileSync(markerPath, JSON.stringify({ source: filePath, extractedAt: new Date().toISOString() }), 'utf8'); } catch {}
  }
  let targetJson = projJsonPath;
  if (!fs.existsSync(targetJson)) {
    // Fallback: look for first *.json or *.chi inside extract root
    const found = fs.readdirSync(extractDir).find((f) => f === 'project.json' || /\.(chi|json)$/i.test(f));
    if (!found) throw new Error('Packaged .chi archive does not contain project.json');
    targetJson = path.join(extractDir, found);
  }
  const raw = fs.readFileSync(targetJson, 'utf8');
  return resolveRelativeProjectMedia(raw, targetJson);
}

function packageProjectZip(body) {
  try {
    const outPath = String(body.outPath || '').trim();
    if (!outPath) return { ok: false, error: 'Missing output .chi path' };
    const scope = String(body.scope || 'all');
    const sourceBaseDir = body.sourceProjectPath ? path.dirname(String(body.sourceProjectPath)) : null;
    const proj = typeof body.projectData === 'string' ? JSON.parse(body.projectData) : JSON.parse(JSON.stringify(body.projectData || {}));
    if (!proj || typeof proj !== 'object') return { ok: false, error: 'Invalid project payload' };

    const allMedia = Array.isArray(proj.mediaBin) ? proj.mediaBin : [];
    const usedIds = new Set();
    const visitClips = (clips) => {
      if (!Array.isArray(clips)) return;
      for (const c of clips) if (c && c.mediaId) usedIds.add(c.mediaId);
    };
    visitClips(proj.clips);
    if (proj._rootCompStash?.clips) visitClips(proj._rootCompStash.clips);
    for (const pc of (proj.preComps || [])) visitClips(pc?.clips);

    const folderMap = new Map();
    for (const f of (proj.binFolders || [])) {
      if (f && f.id) folderMap.set(f.id, f);
    }
    const buildFolderRel = (fid) => {
      const parts = [];
      let cur = fid, guard = 0;
      while (cur && folderMap.has(cur) && guard++ < 10) {
        const f = folderMap.get(cur);
        parts.unshift(sanitizeSeg(f.name || 'Folder'));
        cur = f.parentId || null;
      }
      return parts;
    };

    const entries = [];
    const seenZipNames = new Set();
    const packaged = [];
    const missing = [];

    for (const m of allMedia) {
      if (!m || !m.path) continue;
      if (scope === 'all_comps' && !usedIds.has(m.id)) continue;
      let absSrc = String(m.path);
      if (!path.isAbsolute(absSrc) && sourceBaseDir) {
        absSrc = path.resolve(sourceBaseDir, absSrc);
      }
      if (!fs.existsSync(absSrc)) {
        missing.push({ name: m.name || path.basename(absSrc), path: absSrc });
        continue;
      }
      const relParts = buildFolderRel(m.folderId);
      const parsed = path.parse(absSrc);
      let fileName = sanitizeSeg(parsed.name) + parsed.ext;
      let zipRel = ['(Footage)', ...relParts, fileName].join('/');
      let dup = 2;
      while (seenZipNames.has(zipRel.toLowerCase())) {
        fileName = `${sanitizeSeg(parsed.name)}_${dup}${parsed.ext}`;
        zipRel = ['(Footage)', ...relParts, fileName].join('/');
        dup++;
      }
      seenZipNames.add(zipRel.toLowerCase());
      entries.push({ name: zipRel, filePath: absSrc });
      let sz = 0;
      try { sz = fs.statSync(absSrc).size; } catch {}

      // Include sibling .mtl file alongside .obj 3D models
      if (/\.obj$/i.test(absSrc)) {
        const mtlSrc = absSrc.replace(/\.obj$/i, '.mtl');
        if (fs.existsSync(mtlSrc)) {
          const mtlRel = zipRel.replace(/\.obj$/i, '.mtl');
          if (!seenZipNames.has(mtlRel.toLowerCase())) {
            seenZipNames.add(mtlRel.toLowerCase());
            entries.push({ name: mtlRel, filePath: mtlSrc });
          }
        }
      }

      m.path = zipRel;
      m.url = null;
      packaged.push({ name: m.name || fileName, relPath: zipRel, bytes: sz });
    }

    proj.savedAt = new Date().toISOString();
    proj.packaged = true;
    proj.packagedAt = proj.savedAt;
    entries.unshift({ name: 'project.json', data: Buffer.from(JSON.stringify(proj, null, 2), 'utf8') });

    const archiveBytes = writeStoreZip(outPath, entries);
    appendChiLog('INFO', 'package', `Packaged ${packaged.length} file(s) into ${outPath} (${archiveBytes} bytes)`);
    return {
      ok: true,
      outPath,
      packagedCount: packaged.length,
      missingCount: missing.length,
      archiveBytes,
    };
  } catch (err) {
    appendChiLog('ERROR', 'package', err?.message || String(err));
    return { ok: false, error: err?.message || String(err) };
  }
}

function collectProjectFiles(body) {
  try {
    const destRoot = String(body.destRoot || '').trim();
    if (!destRoot) return { ok: false, error: 'Missing destination folder' };
    const scope = String(body.scope || 'all');
    const reduceProject = Boolean(body.reduceProject);
    const reportOnly = Boolean(body.reportOnly);
    const revealFolder = Boolean(body.revealFolder);
    const comments = String(body.comments || '');
    const rawName = String(body.projectName || 'ChiProject').replace(/\.chi$/i, '');
    const projName = sanitizeSeg(rawName) || 'ChiProject';

    const proj = typeof body.projectData === 'string' ? JSON.parse(body.projectData) : JSON.parse(JSON.stringify(body.projectData || {}));
    if (!proj || typeof proj !== 'object') return { ok: false, error: 'Invalid project payload' };

    const outDir = path.join(destRoot, projName);
    const footageRoot = path.join(outDir, '(Footage)');
    fs.mkdirSync(outDir, { recursive: true });
    if (!reportOnly && scope !== 'none') fs.mkdirSync(footageRoot, { recursive: true });

    const allMedia = Array.isArray(proj.mediaBin) ? proj.mediaBin : [];
    const usedIds = new Set();
    const visitClips = (clips) => {
      if (!Array.isArray(clips)) return;
      for (const c of clips) {
        if (c && c.mediaId) usedIds.add(c.mediaId);
      }
    };
    const effectsSet = new Set();
    const fontsSet = new Set();
    const scanMeta = (clips) => {
      if (!Array.isArray(clips)) return;
      for (const c of clips) {
        if (!c) continue;
        if (c.textProps?.fontFamily) fontsSet.add(c.textProps.fontFamily);
        if (Array.isArray(c.effects)) {
          for (const fx of c.effects) {
            if (fx && fx.effectId && fx.effectId !== 'none') effectsSet.add(fx.name || fx.effectId);
          }
        }
      }
    };

    const allCompsClips = [];
    if (scope === 'selected_comp') {
      visitClips(proj.clips);
      scanMeta(proj.clips);
      // Include nested precomps referenced by active comp
      const visitPrecomps = (clips, depth = 0) => {
        if (!Array.isArray(clips) || depth > 5) return;
        for (const c of clips) {
          if (c?.kind === 'precomp' && c.preCompId) {
            const pc = (proj.preComps || []).find((x) => x.id === c.preCompId) || (c.preCompId === 'root' ? proj._rootCompStash : null);
            if (pc && Array.isArray(pc.clips)) {
              visitClips(pc.clips);
              scanMeta(pc.clips);
              visitPrecomps(pc.clips, depth + 1);
            }
          }
        }
      };
      visitPrecomps(proj.clips, 0);
    } else {
      visitClips(proj.clips);
      scanMeta(proj.clips);
      if (proj._rootCompStash?.clips) { visitClips(proj._rootCompStash.clips); scanMeta(proj._rootCompStash.clips); }
      for (const pc of (proj.preComps || [])) {
        visitClips(pc?.clips);
        scanMeta(pc?.clips);
      }
    }
    void allCompsClips;

    const folderMap = new Map();
    for (const f of (proj.binFolders || [])) {
      if (f && f.id) folderMap.set(f.id, f);
    }
    const buildFolderRel = (fid) => {
      const parts = [];
      let cur = fid, guard = 0;
      while (cur && folderMap.has(cur) && guard++ < 10) {
        const f = folderMap.get(cur);
        parts.unshift(sanitizeSeg(f.name || 'Folder'));
        cur = f.parentId || null;
      }
      return parts;
    };

    const targetMedia = allMedia.filter((m) => {
      if (!m) return false;
      if (scope === 'none') return false;
      if (scope === 'all_comps' || scope === 'selected_comp') return usedIds.has(m.id);
      return true;
    });

    const collected = [];
    const missing = [];
    const seenDestPaths = new Set();

    for (const m of targetMedia) {
      if (!m.path) continue;
      if (!fs.existsSync(m.path)) {
        missing.push({ name: m.name || path.basename(m.path), path: m.path });
        continue;
      }
      const relParts = buildFolderRel(m.folderId);
      const destDir = path.join(footageRoot, ...relParts);
      const parsed = path.parse(m.path);
      let fileName = sanitizeSeg(parsed.name) + parsed.ext;
      let destPath = path.join(destDir, fileName);
      let dup = 2;
      while (seenDestPaths.has(destPath.toLowerCase())) {
        fileName = `${sanitizeSeg(parsed.name)}_${dup}${parsed.ext}`;
        destPath = path.join(destDir, fileName);
        dup++;
      }
      seenDestPaths.add(destPath.toLowerCase());

      let bytes = 0;
      try { bytes = fs.statSync(m.path).size; } catch {}
      const relPath = ['(Footage)', ...relParts, fileName].join('/');

      if (!reportOnly) {
        fs.mkdirSync(destDir, { recursive: true });
        if (path.resolve(m.path).toLowerCase() !== path.resolve(destPath).toLowerCase()) {
          fs.copyFileSync(m.path, destPath);
        }
        // Copy sibling .mtl if collecting an .obj model
        if (/\.obj$/i.test(m.path)) {
          const mtlSrc = m.path.replace(/\.obj$/i, '.mtl');
          if (fs.existsSync(mtlSrc)) {
            const mtlDst = destPath.replace(/\.obj$/i, '.mtl');
            try { fs.copyFileSync(mtlSrc, mtlDst); } catch {}
          }
        }
        m.path = relPath;
        m.url = null;
      }
      collected.push({ name: m.name || fileName, relPath, bytes });
    }

    if (!reportOnly && reduceProject) {
      proj.mediaBin = allMedia.filter((m) => m && usedIds.has(m.id));
    }

    const chiPath = path.join(outDir, `${projName}.chi`);
    if (!reportOnly) {
      proj.savedAt = new Date().toISOString();
      proj.collectedFrom = proj.collectedFrom || rawName;
      fs.writeFileSync(chiPath, JSON.stringify(proj, null, 2), 'utf8');
    }

    const totalBytes = collected.reduce((a, b) => a + (b.bytes || 0), 0);
    const fmtSize = (b) => b >= 1048576 ? `${(b / 1048576).toFixed(2)} MB` : `${(b / 1024).toFixed(1)} KB`;
    const lines = [
      `Report created: ${new Date().toISOString()}`,
      `Project name: ${projName}.chi`,
      `Scope: ${scope}`,
      `Reduce Project: ${reduceProject ? 'Yes' : 'No'}`,
      `Report Only: ${reportOnly ? 'Yes' : 'No'}`,
      ``,
      `Collected source files: ${collected.length} (${fmtSize(totalBytes)})`,
      ...collected.map((c) => `  - ${c.relPath} (${fmtSize(c.bytes)})`),
      ``,
      `Missing source files: ${missing.length}`,
      ...missing.map((m) => `  - ${m.name} [${m.path}]`),
      ``,
      `Effects used: ${effectsSet.size}`,
      ...Array.from(effectsSet).sort().map((e) => `  - ${e}`),
      ``,
      `Fonts used: ${fontsSet.size}`,
      ...Array.from(fontsSet).sort().map((f) => `  - ${f}`),
    ];
    if (comments.trim()) {
      lines.push('', 'Comments:', comments.trim());
    }
    const reportPath = path.join(outDir, `${projName}Report.txt`);
    fs.writeFileSync(reportPath, lines.join('\r\n'), 'utf8');

    if (revealFolder) {
      try { shell.openPath(outDir); } catch {}
    }

    return {
      ok: true,
      outDir,
      chiPath: reportOnly ? null : chiPath,
      reportPath,
      collectedCount: collected.length,
      missingCount: missing.length,
      totalBytes,
      reportOnly,
    };
  } catch (err) {
    return { ok: false, error: err?.message || String(err) };
  }
}

function getLaunchPrefsFile() {
  try {
    return path.join(app.getPath('userData'), 'chi-launch-prefs.json');
  } catch {
    return path.join(os.tmpdir(), 'chi-launch-prefs.json');
  }
}

function loadLaunchPrefs() {
  try {
    const fp = getLaunchPrefsFile();
    if (!fs.existsSync(fp)) return { splashEnabled: true, theme: 'white' };
    const raw = JSON.parse(fs.readFileSync(fp, 'utf8'));
    return {
      splashEnabled: raw.splashEnabled !== false,
      theme: ['dark', 'gray', 'white'].includes(raw.theme) ? raw.theme : 'white',
    };
  } catch {
    return { splashEnabled: true, theme: 'white' };
  }
}

function getSettingsFile() {
  try {
    return path.join(app.getPath('userData'), 'chi-settings.json');
  } catch {
    return path.join(os.tmpdir(), 'chi-settings.json');
  }
}

function getSplashBgForTheme(theme) {
  if (theme === 'dark') return '#0a0a0a';
  if (theme === 'gray') return '#1e2024';
  return '#3446c5';
}

function getSplashOverlaySpec(theme) {
  const color = getSplashBgForTheme(theme);
  return { color, symbolColor: '#ffffff' };
}

function loadChiSettings() {
  const defaults = {
    theme: 'white',
    accent: '#3446c5',
    uiScale: 100,
    showKfNav: false,
    showKfGuides: true,
    gridColor: '#00e5ff',
    gridOpacity: 55,
    historyLimit: 30,
    splashEnabled: true,
    _themeExplicit: false,
    _whiteDefaultV2: true,
    _accentCobaltV1: true,
  };
  try {
    const launch = loadLaunchPrefs();
    const fp = getSettingsFile();
    const raw = fs.existsSync(fp) ? JSON.parse(fs.readFileSync(fp, 'utf8') || '{}') : {};
    const theme = ['dark', 'gray', 'white'].includes(raw.theme)
      ? raw.theme
      : (['dark', 'gray', 'white'].includes(launch.theme) ? launch.theme : defaults.theme);
    const accent = /^#[0-9a-f]{6}$/i.test(raw.accent) ? raw.accent : defaults.accent;
    return {
      ...defaults,
      ...raw,
      theme,
      accent,
      uiScale: Math.max(80, Math.min(150, parseInt(raw.uiScale, 10) || 100)),
      showKfNav: Boolean(raw.showKfNav),
      showKfGuides: raw.showKfGuides !== false,
      gridColor: /^#[0-9a-f]{6}$/i.test(raw.gridColor) ? raw.gridColor : defaults.gridColor,
      gridOpacity: Math.max(15, Math.min(100, parseInt(raw.gridOpacity, 10) || 55)),
      historyLimit: Math.max(10, Math.min(50, parseInt(raw.historyLimit, 10) || 30)),
      splashEnabled: raw.splashEnabled !== undefined ? (raw.splashEnabled !== false) : (launch.splashEnabled !== false),
    };
  } catch {
    return defaults;
  }
}

function saveChiSettings(patch) {
  const cur = loadChiSettings();
  const next = {
    ...cur,
    ...(patch && typeof patch === 'object' ? patch : {}),
  };
  if (!['dark', 'gray', 'white'].includes(next.theme)) next.theme = cur.theme;
  if (!/^#[0-9a-f]{6}$/i.test(next.accent)) next.accent = cur.accent;
  next.uiScale = Math.max(80, Math.min(150, parseInt(next.uiScale, 10) || 100));
  next.gridOpacity = Math.max(15, Math.min(100, parseInt(next.gridOpacity, 10) || 55));
  next.historyLimit = Math.max(10, Math.min(50, parseInt(next.historyLimit, 10) || 30));
  next.splashEnabled = next.splashEnabled !== false;
  try {
    const fp = getSettingsFile();
    fs.mkdirSync(path.dirname(fp), { recursive: true });
    fs.writeFileSync(fp, JSON.stringify(next, null, 2), 'utf8');
  } catch {}
  saveLaunchPrefs({ theme: next.theme, splashEnabled: next.splashEnabled });
  return next;
}

function saveLaunchPrefs(patch) {
  try {
    const cur = loadLaunchPrefs();
    const next = { ...cur, ...(patch || {}) };
    const fp = getLaunchPrefsFile();
    fs.mkdirSync(path.dirname(fp), { recursive: true });
    fs.writeFileSync(fp, JSON.stringify(next), 'utf8');
  } catch {}
}

function forceDestroySplash() {
  if (splashSafetyTimer) { clearTimeout(splashSafetyTimer); splashSafetyTimer = null; }
  if (splashZoomTimer) { clearTimeout(splashZoomTimer); splashZoomTimer = null; }
  if (splashStartTimer) { clearTimeout(splashStartTimer); splashStartTimer = null; }
  const sw = splashWindow;
  splashWindow = null;
  activeNativeSplash = false;
  if (sw && !sw.isDestroyed()) {
    try { sw.destroy(); } catch {}
  }
  if (mainWindow && !mainWindow.isDestroyed()) {
    try {
      if (!mainWindow.isVisible()) mainWindow.show();
      if (!mainWindow.isMaximized()) mainWindow.maximize();
      mainWindow.focus();
      if (typeof nativeBindAltSpace === 'function') nativeBindAltSpace();
    } catch {}
    broadcastWindowState();
  }
}

function triggerNativeSplashAnimation() {
  if (!activeNativeSplash || splashAnimStarted) return;
  if (!mainWindowReadyForReveal) return;
  const sw = splashWindow;
  if (!sw || sw.isDestroyed()) {
    forceDestroySplash();
    return;
  }
  // Ensure the crisp still blue+white logo stays visible for at least 550ms while everything settles
  const elapsedSinceShow = splashShownAt > 0 ? (Date.now() - splashShownAt) : 550;
  const waitMs = Math.max(0, 550 - elapsedSinceShow);
  if (splashStartTimer) { clearTimeout(splashStartTimer); splashStartTimer = null; }
  splashStartTimer = setTimeout(() => {
    splashStartTimer = null;
    if (!activeNativeSplash || splashAnimStarted) return;
    if (!splashWindow || splashWindow.isDestroyed()) { forceDestroySplash(); return; }
    splashAnimStarted = true;
    try {
      splashWindow.webContents.executeJavaScript('window.__chiStartSplash && window.__chiStartSplash()').catch(() => {});
    } catch {}
    // Safety timer in case title-change IPC is delayed (1200ms zoom + 300ms fade + cushion)
    splashZoomTimer = setTimeout(forceDestroySplash, 2600);
  }, waitMs);
}

function maybeRevealFromNativeSplash() {
  if (!activeNativeSplash || splashFadeStarted) return;
  if (!mainWindowReadyForReveal) return;
  splashFadeStarted = true;
  if (splashSafetyTimer) { clearTimeout(splashSafetyTimer); splashSafetyTimer = null; }

  // Focus live mainWindow right under the 'screen-saver' splash as the fade runs!
  if (mainWindow && !mainWindow.isDestroyed()) {
    try {
      mainWindow.focus();
      if (typeof nativeBindAltSpace === 'function') nativeBindAltSpace();
    } catch {}
  }
  const sw = splashWindow;
  if (!sw || sw.isDestroyed()) {
    forceDestroySplash();
    return;
  }
  try {
    sw.webContents.executeJavaScript('window.__chiFadeOutSplash && window.__chiFadeOutSplash()').catch(() => {});
  } catch {}
  setTimeout(forceDestroySplash, 480);
}

function createSplashWindow() {
  const splashFile = path.join(__dirname, 'splash.html');
  if (!fs.existsSync(splashFile)) return false;
  if (splashWindow && !splashWindow.isDestroyed()) return true;

  splashZoomDone = false;
  splashFadeStarted = false;
  splashAnimStarted = false;
  splashShownAt = 0;
  mainWindowReadyForReveal = false;
  activeNativeSplash = true;

  const wa = screen.getPrimaryDisplay().workArea;
  splashWindow = new BrowserWindow({
    x: wa.x,
    y: wa.y,
    width: wa.width,
    height: wa.height,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    hasShadow: false,
    roundedCorners: false,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    focusable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    show: false,
    paintWhenInitiallyHidden: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      backgroundThrottling: false,
    },
  });
  try { splashWindow.setAlwaysOnTop(true, 'screen-saver'); } catch {}
  try { splashWindow.setIgnoreMouseEvents(true); } catch {}

  let shownOnce = false;
  const showStillLogo = () => {
    if (shownOnce || !splashWindow || splashWindow.isDestroyed()) return;
    shownOnce = true;
    splashShownAt = Date.now();
    try { splashWindow.showInactive(); } catch {}
    // Wait calmly on the solid blue + still white logo until Chi's mainWindow finishes loading & settling!
    if (mainWindowReadyForReveal) triggerNativeSplashAnimation();
  };

  splashWindow.once('ready-to-show', showStillLogo);
  splashWindow.webContents.on('page-title-updated', (_ev, title) => {
    if (title === 'chi-splash-zoom-done') {
      splashZoomDone = true;
      maybeRevealFromNativeSplash();
    } else if (title === 'chi-splash-fade-done') {
      forceDestroySplash();
    }
  });
  splashWindow.webContents.on('did-fail-load', forceDestroySplash);
  splashWindow.on('closed', () => {
    if (splashWindow) splashWindow = null;
  });

  splashSafetyTimer = setTimeout(forceDestroySplash, 9000);
  const initCfg = loadChiSettings();
  const splashBg = getSplashBgForTheme(initCfg.theme);
  splashWindow.loadFile(splashFile, { query: { bg: splashBg.replace('#', '') } }).catch(forceDestroySplash);
  return true;
}

function applyWindowThemeOverlay(theme, height) {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  const map = {
    dark: { color: '#0f0f0f', symbolColor: '#cccccc' },
    gray: { color: '#25282e', symbolColor: '#d5dae3' },
    white: { color: '#f8f9fb', symbolColor: '#1f2937' },
    splash: getSplashOverlaySpec(loadChiSettings().theme),
  };
  const cfg = map[theme] || map.white;
  const h = Math.max(24, Math.min(54, parseInt(height, 10) || 32));
  try {
    if (typeof mainWindow.setTitleBarOverlay === 'function') {
      mainWindow.setTitleBarOverlay({ color: cfg.color, symbolColor: cfg.symbolColor, height: h });
    }
    mainWindow.setBackgroundColor(cfg.color);
  } catch {}
}

function broadcastWindowState() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  try {
    mainWindow.webContents.send('chi-win-state', {
      maximized: mainWindow.isMaximized(),
      fullScreen: mainWindow.isFullScreen(),
      bounds: mainWindow.getBounds(),
    });
  } catch {}
}

function registerWindowIpcHandlers() {
  if (windowIpcRegistered) return;
  windowIpcRegistered = true;

  ipcMain.handle('chi-win-drag-start', () => {
    if (!mainWindow || mainWindow.isDestroyed()) return { ok: false };
    const pt = screen.getCursorScreenPoint();
    const isMax = mainWindow.isMaximized();
    const bounds = mainWindow.getBounds();
    const normalBounds = typeof mainWindow.getNormalBounds === 'function' ? mainWindow.getNormalBounds() : bounds;
    winDragState = {
      startCursor: pt,
      startBounds: { ...bounds },
      normalBounds: { ...normalBounds },
      wasMaximized: isMax,
      unmaximizedDuringDrag: false,
    };
    return { ok: true, maximized: isMax };
  });

  ipcMain.on('chi-win-drag-move', () => {
    if (!winDragState || !mainWindow || mainWindow.isDestroyed()) return;
    const pt = screen.getCursorScreenPoint();
    if (winDragState.wasMaximized && !winDragState.unmaximizedDuringDrag) {
      const dist = Math.hypot(pt.x - winDragState.startCursor.x, pt.y - winDragState.startCursor.y);
      if (dist < 5) return;
      const maxB = winDragState.startBounds;
      const fracX = Math.max(0.12, Math.min(0.88, (pt.x - maxB.x) / Math.max(1, maxB.width)));
      const offsetY = Math.max(8, Math.min(28, pt.y - maxB.y));
      try { mainWindow.unmaximize(); } catch {}
      const nb = mainWindow.getBounds();
      const targetW = nb.width || winDragState.normalBounds.width || 1280;
      const targetH = nb.height || winDragState.normalBounds.height || 800;
      const nextX = Math.round(pt.x - targetW * fracX);
      const nextY = Math.round(pt.y - offsetY);
      winDragState = {
        startCursor: pt,
        startBounds: { x: nextX, y: nextY, width: targetW, height: targetH },
        normalBounds: { x: nextX, y: nextY, width: targetW, height: targetH },
        wasMaximized: false,
        unmaximizedDuringDrag: true,
      };
      try { mainWindow.setBounds(winDragState.startBounds, false); } catch {}
      broadcastWindowState();
      return;
    }
    const dx = pt.x - winDragState.startCursor.x;
    const dy = pt.y - winDragState.startCursor.y;
    const nextBounds = {
      x: Math.round(winDragState.startBounds.x + dx),
      y: Math.round(winDragState.startBounds.y + dy),
      width: winDragState.startBounds.width,
      height: winDragState.startBounds.height,
    };
    try { mainWindow.setBounds(nextBounds, false); } catch {}
  });

  ipcMain.on('chi-win-drag-end', () => {
    winDragState = null;
  });

  ipcMain.handle('chi-win-toggle-maximize', () => {
    if (!mainWindow || mainWindow.isDestroyed()) return { ok: false, maximized: false };
    if (mainWindow.isMaximized()) mainWindow.unmaximize();
    else mainWindow.maximize();
    broadcastWindowState();
    return { ok: true, maximized: mainWindow.isMaximized() };
  });

  ipcMain.handle('chi-win-get-state', () => {
    if (!mainWindow || mainWindow.isDestroyed()) return { maximized: false, fullScreen: false, bounds: null };
    return {
      maximized: mainWindow.isMaximized(),
      fullScreen: mainWindow.isFullScreen(),
      bounds: mainWindow.getBounds(),
    };
  });

  ipcMain.on('chi-close-ack', () => {
    if (closeAckTimer) { clearTimeout(closeAckTimer); closeAckTimer = null; }
  });

  ipcMain.on('chi-close-response', (_ev, shouldClose) => {
    if (closeAckTimer) { clearTimeout(closeAckTimer); closeAckTimer = null; }
    closePromptInFlight = false;
    if (shouldClose && mainWindow && !mainWindow.isDestroyed()) {
      allowWindowClose = true;
      mainWindow.close();
    }
  });

  ipcMain.on('chi-window-close', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.close();
    }
  });

  ipcMain.on('chi-app-ready-for-splash', (_ev, opts) => {
    const splashEnabled = !(opts && opts.splashEnabled === false);
    if (typeof revealWindowForSplash === 'function') {
      revealWindowForSplash(splashEnabled);
    }
  });

  // Cached UI snapshot shown inside the icon's diagonal stroke right before the splash completes
  ipcMain.handle('chi-get-splash-ui', async () => {
    try {
      const dir = app.getPath('userData');
      const imgPath = path.join(dir, 'splash-ui.jpg');
      const metaPath = path.join(dir, 'splash-ui.json');
      if (!fs.existsSync(imgPath) || !fs.existsSync(metaPath)) return null;
      return {
        dataUrl: 'data:image/jpeg;base64,' + fs.readFileSync(imgPath).toString('base64'),
        meta: JSON.parse(fs.readFileSync(metaPath, 'utf8')),
      };
    } catch { return null; }
  });
  ipcMain.handle('chi-save-splash-ui', async (_ev, meta) => {
    try {
      if (!mainWindow || mainWindow.isDestroyed()) return false;
      const image = await mainWindow.webContents.capturePage();
      if (!image || image.isEmpty()) return false;
      const sz = image.getSize();
      const out = sz.width > 1600 ? image.resize({ width: 1600, quality: 'good' }) : image;
      const dir = app.getPath('userData');
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'splash-ui.jpg'), out.toJPEG(78));
      fs.writeFileSync(path.join(dir, 'splash-ui.json'), JSON.stringify({ ...(meta || {}), capturedAt: Date.now() }));
      return true;
    } catch { return false; }
  });

  ipcMain.on('chi-splash-done', () => {
    splashOverlayLocked = false;
    if (pendingThemeOverlay) {
      applyWindowThemeOverlay(pendingThemeOverlay.theme, pendingThemeOverlay.height);
    }
  });

  ipcMain.on('chi-get-settings-sync', (ev) => {
    try { ev.returnValue = loadChiSettings(); } catch { ev.returnValue = null; }
  });

  ipcMain.on('chi-save-settings', (_ev, cfg) => {
    try { saveChiSettings(cfg); } catch {}
  });

  ipcMain.on('chi-set-splash-enabled', (_ev, enabled) => {
    saveChiSettings({ splashEnabled: !!enabled });
  });
}

function createWindow(port, opts = {}) {
  registerWindowIpcHandlers();
  allowWindowClose = false;
  closePromptInFlight = false;
  winDragState = null;
  const useNativeSplash = Boolean(opts.nativeSplash && activeNativeSplash && splashWindow && !splashWindow.isDestroyed());
  const prefs = loadChiSettings();
  const themeColors = {
    dark: { color: '#0f0f0f', symbolColor: '#cccccc' },
    gray: { color: '#25282e', symbolColor: '#d5dae3' },
    white: { color: '#f8f9fb', symbolColor: '#1f2937' },
  };
  const initTheme = themeColors[prefs.theme] || themeColors.white;
  const splashBg = getSplashBgForTheme(prefs.theme);
  const splashDisabled = prefs.splashEnabled === false;
  const useThemeBg = useNativeSplash || splashDisabled;
  splashOverlayLocked = !useThemeBg;
  pendingThemeOverlay = null;
  revealWindowForSplash = null;

  const winIconPath = fs.existsSync(path.join(WWW_DIR, 'icon-512.png'))
    ? path.join(WWW_DIR, 'icon-512.png')
    : path.join(__dirname, 'chi.ico');
  const winIcon = nativeImage.createFromPath(winIconPath);
  mainWindow = new BrowserWindow({
    width: 1520,
    height: 940,
    minWidth: 1080,
    minHeight: 700,
    show: false,
    paintWhenInitiallyHidden: true,
    title: 'chi',
    icon: winIcon.isEmpty() ? path.join(__dirname, 'chi.ico') : winIcon,
    autoHideMenuBar: true,
    backgroundColor: useThemeBg ? initTheme.color : splashBg,
    titleBarStyle: 'hidden',
    titleBarOverlay: {
      color: useThemeBg ? initTheme.color : splashBg,
      symbolColor: useThemeBg ? initTheme.symbolColor : '#ffffff',
      height: 32
    },
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      backgroundThrottling: false,
      preload: path.join(__dirname, 'preload.js')
    }
  });
  // Pre-size the hidden window to the final maximized area so showing it later triggers NO resize/relayout of the app
  try {
    const wa = screen.getPrimaryDisplay().workArea;
    mainWindow.setBounds({ x: wa.x, y: wa.y, width: wa.width, height: wa.height });
  } catch {}

  mainWindow.webContents.session.on('will-download', (event, item) => {
    const fileName = item.getFilename();
    const defaultPath = path.join(app.getPath('desktop'), fileName);

    if (process.env.GRAINRAD_AUTO_SAVE === '1') {
      item.setSavePath(defaultPath);
      return;
    }

    const ext = path.extname(fileName).replace('.', '').toLowerCase();
    const filters = [];
    if (ext) {
      filters.push({ name: ext.toUpperCase() + ' File (*.' + ext + ')', extensions: [ext] });
    }
    filters.push({ name: 'All Files (*.*)', extensions: ['*'] });

    const savePath = dialog.showSaveDialogSync(mainWindow, {
      title: 'Save Export',
      defaultPath: defaultPath,
      filters: filters
    });

    if (savePath) {
      item.setSavePath(savePath);
    } else {
      item.cancel();
    }
  });

  const startQuery = useNativeSplash ? '?nativeSplash=1' : (splashDisabled ? '?noSplash=1' : '');
  mainWindow.loadURL('http://127.0.0.1:' + port + '/' + startQuery);

  // Native Windows Alt+Space / Ctrl+Space FX Console Hook (prevents Win32 System Menu popup!)
  const triggerFxConsole = () => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    mainWindow.webContents.executeJavaScript(`(() => {
      const ae = document.activeElement;
      const tag = (ae && ae.tagName || '').toLowerCase();
      if (ae && (ae.id === 'chi-inline-text-editor' || tag === 'textarea' || (tag === 'input' && ae.id !== 'chi-fx-console-input'))) return;
      if (window.__chi && typeof window.__chi.openQuickFxConsole === 'function') {
        if (ae && ae !== document.body && ae.id !== 'chi-fx-console-input') ae.blur?.();
        window.__chi.openQuickFxConsole();
      }
    })()`).catch(() => {});
  };
  const bindAltSpace = () => {
    try {
      if (!globalShortcut.isRegistered('Alt+Space')) {
        globalShortcut.register('Alt+Space', triggerFxConsole);
      }
    } catch {}
  };
  nativeBindAltSpace = bindAltSpace;
  const unbindAltSpace = () => {
    try {
      if (globalShortcut.isRegistered('Alt+Space')) globalShortcut.unregister('Alt+Space');
    } catch {}
  };
  mainWindow.on('focus', bindAltSpace);
  mainWindow.on('blur', unbindAltSpace);
  mainWindow.on('maximize', broadcastWindowState);
  mainWindow.on('unmaximize', broadcastWindowState);
  mainWindow.on('enter-full-screen', broadcastWindowState);
  mainWindow.on('leave-full-screen', broadcastWindowState);

  let windowRevealed = false;
  let splashBeginSent = false;
  let readyFallbackTimer = null;

  const revealSolidBlueWindow = () => {
    if (windowRevealed || !mainWindow || mainWindow.isDestroyed()) return;
    windowRevealed = true;
    // Maximize directly in one atomic Win32 DWM step (window already pre-sized to workArea & painted solid #3446c5 while hidden)
    try { if (!mainWindow.isMaximized()) mainWindow.maximize(); } catch {}
    try { if (!mainWindow.isVisible()) mainWindow.show(); } catch {}
    broadcastWindowState();
    try { if (mainWindow.isFocused()) bindAltSpace(); } catch {}
  };

  const showMaximizedReady = (splashEnabled = true) => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    if (readyFallbackTimer) { clearTimeout(readyFallbackTimer); readyFallbackTimer = null; }
    if (useNativeSplash && activeNativeSplash) {
      if (mainWindowReadyForReveal) return;
      // Show & maximize mainWindow COMPLETELY HIDDEN behind the always-on-top transparent splashWindow!
      // Any Win32 DWM maximize/swapchain flash happens 100% invisibly underneath splashWindow!
      if (!windowRevealed) {
        windowRevealed = true;
        try { if (!mainWindow.isVisible()) mainWindow.showInactive(); } catch {}
        try { if (!mainWindow.isMaximized()) mainWindow.maximize(); } catch {}
        broadcastWindowState();
      }
      setTimeout(() => {
        mainWindowReadyForReveal = true;
        // NOW that mainWindow is 100% loaded, maximized, themed, and GPU-settled,
        // kick off the 1.5s slow-to-fast animation with ZERO CPU/GPU contention!
        triggerNativeSplashAnimation();
      }, 550);
      return;
    }
    if (!splashEnabled) {
      splashOverlayLocked = false;
      if (pendingThemeOverlay) {
        applyWindowThemeOverlay(pendingThemeOverlay.theme, pendingThemeOverlay.height);
      }
      revealSolidBlueWindow();
      return;
    }
    splashOverlayLocked = true;
    applyWindowThemeOverlay('splash', 32);
    const wasAlreadyVisible = windowRevealed && mainWindow.isVisible();
    revealSolidBlueWindow();
    if (!splashBeginSent) {
      splashBeginSent = true;
      setTimeout(() => {
        if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.webContents.isDestroyed()) {
          try { mainWindow.webContents.send('chi-splash-begin'); } catch {}
        }
      }, wasAlreadyVisible ? 16 : 45);
    }
  };
  revealWindowForSplash = showMaximizedReady;

  // Wait for renderer's chi-app-ready-for-splash (after solid frames commit) instead of showing early during blocking scripts!
  readyFallbackTimer = setTimeout(() => showMaximizedReady(useNativeSplash), useNativeSplash ? 4200 : 2800);

  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown' && input.code === 'Space' && !input.shift && ((input.alt && !input.control && !input.meta) || ((input.control || input.meta) && !input.alt))) {
      event.preventDefault();
      if (!input.isAutoRepeat) triggerFxConsole();
    }
  });

  // Intercept window close to prompt Save/Discard when project has unsaved changes
  mainWindow.on('close', (ev) => {
    if (allowWindowClose) return;
    if (!mainWindow || mainWindow.isDestroyed() || !mainWindow.webContents || mainWindow.webContents.isDestroyed() || mainWindow.webContents.isCrashed()) {
      return;
    }
    ev.preventDefault();
    if (closePromptInFlight) {
      try { mainWindow.focus(); } catch {}
      return;
    }
    closePromptInFlight = true;
    try {
      mainWindow.webContents.send('chi-close-requested');
    } catch {
      closePromptInFlight = false;
      allowWindowClose = true;
      mainWindow.close();
      return;
    }
    if (closeAckTimer) clearTimeout(closeAckTimer);
    closeAckTimer = setTimeout(() => {
      closeAckTimer = null;
      if (closePromptInFlight && mainWindow && !mainWindow.isDestroyed()) {
        closePromptInFlight = false;
        allowWindowClose = true;
        mainWindow.close();
      }
    }, 1200);
  });

  // Log & auto-recover if Chromium renderer or GPU process ever crashes instead of staying black!
  mainWindow.webContents.on('render-process-gone', (_ev, details) => {
    appendChiLog('CRASH', 'render-process-gone', `reason=${details?.reason} exitCode=${details?.exitCode}`, getProcessMemSummary());
    if (details && details.reason !== 'clean-exit' && mainWindow && !mainWindow.isDestroyed()) {
      setTimeout(() => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.loadURL('http://127.0.0.1:' + port + '/?noSplash=1');
        }
      }, 250);
    }
  });
  mainWindow.on('unresponsive', () => {
    appendChiLog('WARN', 'mainWindow', 'Renderer became unresponsive');
  });
  mainWindow.webContents.on('did-fail-load', (_ev, code, desc, url) => {
    appendChiLog('ERROR', 'did-fail-load', `code=${code} desc=${desc} url=${url}`);
  });

  mainWindow.on('closed', () => {
    forceDestroySplash();
    if (closeAckTimer) { clearTimeout(closeAckTimer); closeAckTimer = null; }
    closePromptInFlight = false;
    winDragState = null;
    try { globalShortcut.unregister('Alt+Space'); } catch {}
    mainWindow = null;
    if (server) {
      server.close();
    }
  });
}

const gotSingleLock = app.requestSingleInstanceLock();
if (!gotSingleLock && !process.argv.some((a) => String(a).startsWith('--remote-debugging-port'))) {
  app.quit();
} else {
  app.on('second-instance', (_event, argv) => {
    const proj = extractProjectArg(argv);
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
      if (proj) {
        mainWindow.webContents.executeJavaScript(
          `window.__chiOpenProjectPath && window.__chiOpenProjectPath(${JSON.stringify(proj)})`
        ).catch(() => {});
      }
    } else if (proj) {
      pendingProjectPath = proj;
    }
  });

  app.on('child-process-gone', (_ev, details) => {
    appendChiLog('CRASH', 'child-process-gone', `type=${details?.type} reason=${details?.reason} exitCode=${details?.exitCode} name=${details?.name || ''}`, getProcessMemSummary());
    if (details?.type === 'GPU' && mainWindow && !mainWindow.isDestroyed()) {
      try {
        mainWindow.webContents.send('chi:gpu-crashed', {
          reason: details?.reason || 'crashed',
          exitCode: details?.exitCode ?? -1,
          ts: Date.now(),
        });
      } catch {}
    }
  });

  app.whenReady().then(() => {
    try { Menu.setApplicationMenu(null); } catch {}
    // Show dedicated transparent frameless splashWindow IMMEDIATELY (before server/window boot -> ZERO white flash!)
    const launchedNativeSplash = loadLaunchPrefs().splashEnabled !== false && createSplashWindow();
    // Start Rust engine in background so app window launches IMMEDIATELY on first click!
    startRustEngine().catch(() => {});
    startServer((port) => {
      createWindow(port, { nativeSplash: launchedNativeSplash });
    });

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        startServer((port) => {
          createWindow(port, { nativeSplash: false });
        });
      }
    });
  });
}

app.on('before-quit', () => {
  stopRustEngine();
});

app.on('window-all-closed', () => {
  stopRustEngine();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
