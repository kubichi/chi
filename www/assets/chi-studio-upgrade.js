/* ==========================================================================
   chi — Studio Upgrade Module:
   - Settings Modal (UI Scale 80-150%, Dark / Gray / White Themes, Accent Colors, Shortcuts)
   - After Effects Compositions (Create / Open / Nest Comps in Project Bin + Comp Tabs)
   - Project / Media Bin Folders + Compact Slim Footage List (Zero creation clutter)
   - Timeline Folders (Collapsible Layer Grouping + Visibility Inheritance + Drag-Drop)
   - Double-Click Anywhere on Property Sub-Row Lane to Insert Keyframe at Timestamp
   - Non-Blank Empty Timeline Grid (Red Playhead Arrow & Full-Height Line Always Visible)
   ========================================================================== */
(function () {
  'use strict';

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const uid = (p) => `${p}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const deepClone = (o) => { try { return structuredClone(o); } catch { return JSON.parse(JSON.stringify(o)); } };
  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const SETTINGS_KEY = 'chi_settings_v1';
  const HISTORY_LIMIT_KEY = 'chi_history_limit';
  const SPLASH_ENABLED_KEY = 'chi_splash_enabled';

  const ACCENT_PRESETS = [
    { id: 'cobalt', label: 'Chi Blue', hex: '#3446c5' },
    { id: 'sky', label: 'Sky Blue', hex: '#5ba8ff' },
    { id: 'violet', label: 'Violet', hex: '#9d7bff' },
    { id: 'emerald', label: 'Emerald', hex: '#3fd18a' },
    { id: 'amber', label: 'Amber', hex: '#f2b949' },
    { id: 'rose', label: 'Crimson', hex: '#ff5c6c' },
    { id: 'mono', label: 'Mono', hex: '#d8d8d8' },
  ];

  const GRID_COLOR_PRESETS = [
    { id: 'cyan', label: 'Cyan', hex: '#00e5ff' },
    { id: 'white', label: 'White', hex: '#ffffff' },
    { id: 'blue', label: 'Accent Blue', hex: '#3446c5' },
    { id: 'red', label: 'Red', hex: '#ff4d5a' },
    { id: 'gold', label: 'Gold', hex: '#ffd23f' },
  ];

  const THEME_PRESETS = [
    { id: 'white', label: 'White', icon: 'ph-sun' },
    { id: 'gray', label: 'Gray', icon: 'ph-circle-half' },
    { id: 'dark', label: 'Dark', icon: 'ph-moon' },
  ];

  function hexToRgbTuple(hex) {
    const h = String(hex || '#00e5ff').replace('#', '');
    if (h.length !== 6) return [0, 229, 255];
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }

  function hexToRgbStr(hex) {
    const [r, g, b] = hexToRgbTuple(hex || '#3446c5');
    return `${r}, ${g}, ${b}`;
  }

  function getStoredHistoryLimit() {
    try {
      const persisted = window.chiNative?.getSettingsSync?.();
      if (persisted && Number.isFinite(parseInt(persisted.historyLimit, 10))) {
        return clamp(parseInt(persisted.historyLimit, 10), 10, 50);
      }
      const n = parseInt(localStorage.getItem(HISTORY_LIMIT_KEY) || '', 10);
      return Number.isFinite(n) ? clamp(n, 10, 50) : 30;
    } catch {
      return 30;
    }
  }

  function getStoredSplashEnabled() {
    if (location.search.includes('noSplash=1')) return false;
    if (location.search.includes('nativeSplash=1')) return true;
    try {
      const persisted = window.chiNative?.getSettingsSync?.();
      if (persisted && typeof persisted.splashEnabled === 'boolean') return persisted.splashEnabled;
      const v = localStorage.getItem(SPLASH_ENABLED_KEY);
      return v === null ? true : v !== 'false';
    } catch {
      return true;
    }
  }

  function loadStoredSettings() {
    try {
      const persisted = window.chiNative?.getSettingsSync?.();
      const localRaw = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
      const raw = (persisted && typeof persisted === 'object') ? { ...localRaw, ...persisted } : localRaw;
      // White theme + #3446c5 main accent are the defaults; never override an explicitly saved theme!
      let theme = ['dark', 'gray', 'white'].includes(raw.theme) ? raw.theme : 'white';
      let accent = /^#[0-9a-f]{6}$/i.test(raw.accent) ? raw.accent : '#3446c5';
      const out = {
        theme,
        accent,
        uiScale: clamp(parseInt(raw.uiScale, 10) || 100, 80, 150),
        showKfNav: Boolean(raw.showKfNav),
        showKfGuides: raw.showKfGuides !== false,
        enable3DWasd: Boolean(raw.enable3DWasd),
        gridColor: /^#[0-9a-f]{6}$/i.test(raw.gridColor) ? raw.gridColor : '#00e5ff',
        gridOpacity: clamp(parseInt(raw.gridOpacity, 10) || 55, 15, 100),
        historyLimit: clamp(parseInt(raw.historyLimit, 10) || getStoredHistoryLimit(), 10, 50),
        splashEnabled: getStoredSplashEnabled(),
        _themeExplicit: Boolean(raw._themeExplicit),
        _whiteDefaultV2: true,
        _accentCobaltV1: true,
      };
      try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(out)); } catch {}
      try { localStorage.setItem(HISTORY_LIMIT_KEY, String(out.historyLimit)); } catch {}
      try { localStorage.setItem(SPLASH_ENABLED_KEY, out.splashEnabled ? 'true' : 'false'); } catch {}
      return out;
    } catch {
      return {
        theme: 'white',
        accent: '#3446c5',
        uiScale: 100,
        showKfNav: false,
        showKfGuides: true,
        enable3DWasd: false,
        gridColor: '#00e5ff',
        gridOpacity: 55,
        historyLimit: 30,
        splashEnabled: true,
        _themeExplicit: false,
        _whiteDefaultV2: true,
        _accentCobaltV1: true,
      };
    }
  }

  function saveStoredSettings(cfg) {
    const splashOn = cfg.splashEnabled !== false;
    const payload = { ...cfg, splashEnabled: splashOn, _themeExplicit: true };
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(payload)); } catch {}
    try { localStorage.setItem(HISTORY_LIMIT_KEY, String(clamp(parseInt(cfg.historyLimit, 10) || 30, 10, 50))); } catch {}
    try { localStorage.setItem(SPLASH_ENABLED_KEY, splashOn ? 'true' : 'false'); } catch {}
    // Permanently persist ALL settings to userData/chi-settings.json (survives random ephemeral HTTP ports!)
    try { window.chiNative?.saveSettings?.(payload); } catch {}
    try {
      fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }).catch(() => {});
    } catch {}
  }

  function ensureSettingsV33Css() {
    if (document.getElementById('chi-settings-v33-css')) return;
    const st = document.createElement('style');
    st.id = 'chi-settings-v33-css';
    st.textContent = `
      .chi-settings-modal {
        width: 580px !important;
        max-width: 94vw !important;
      }
      .chi-set-compact-body {
        display: flex;
        flex-direction: column;
        gap: 14px;
        padding: 14px 16px !important;
        max-height: 66vh;
        overflow-y: auto;
      }
      .chi-set-group {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .chi-set-sec-title {
        font-family: 'Geist Mono', monospace;
        font-size: 9.5px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: var(--tl-text-dim);
        margin-bottom: 2px;
      }
      .chi-set-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        min-height: 30px;
        padding: 4px 10px;
        border: 1px solid var(--tl-border);
        border-radius: 5px;
        background: var(--tl-bg);
        font-size: 11.5px;
        color: var(--tl-text-bright);
      }
      .chi-set-row-lbl {
        font-size: 11.5px;
        color: var(--tl-text-bright);
        white-space: nowrap;
      }
      .chi-set-row-ctrl {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        flex-shrink: 0;
      }
      .chi-set-val-badge {
        font-family: 'Geist Mono', monospace;
        font-size: 10.5px;
        font-weight: 600;
        color: var(--chi-accent);
        min-width: 44px;
        text-align: right;
      }
      .chi-theme-seg {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        padding: 2px;
        border-radius: 5px;
        background: var(--tl-panel);
        border: 1px solid var(--tl-border);
      }
      .chi-theme-seg-btn {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        height: 24px;
        padding: 0 10px;
        border: 1px solid transparent;
        border-radius: 3.5px;
        background: transparent;
        color: var(--tl-text-dim);
        font-family: 'Geist', sans-serif;
        font-size: 11px;
        font-weight: 500;
        cursor: pointer;
        transition: background 0.1s, color 0.1s, border-color 0.1s;
      }
      .chi-theme-seg-btn:hover {
        color: var(--tl-text-bright);
        background: var(--tl-hover);
      }
      .chi-theme-seg-btn.active {
        background: rgba(var(--chi-accent-rgb), 0.14);
        border-color: var(--chi-accent);
        color: var(--chi-accent);
        font-weight: 600;
      }
      .chi-swatch-inline {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
      }
      .chi-sw-dot {
        width: 16px;
        height: 16px;
        border-radius: 50%;
        border: 1px solid rgba(128, 128, 128, 0.25);
        background: var(--sw);
        cursor: pointer;
        padding: 0;
        box-shadow: none !important;
        outline: none;
        transition: none;
      }
      .chi-sw-dot:hover { opacity: 0.88; }
      .chi-sw-dot.active {
        border-color: transparent;
        outline: 1.5px solid var(--tl-text-bright);
        outline-offset: 2px;
        box-shadow: none !important;
      }
      .chi-sw-custom {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        height: 21px;
        padding: 0 8px;
        border-radius: 4px;
        border: 1px solid var(--tl-border);
        background: var(--tl-panel);
        font-size: 10px;
        font-weight: 500;
        color: var(--tl-text);
        cursor: pointer;
      }
      .chi-sw-custom:hover {
        border-color: var(--tl-border-hi);
        color: var(--tl-text-bright);
      }
      .chi-sw-custom input[type="color"] {
        position: absolute;
        inset: 0;
        opacity: 0;
        width: 100%;
        height: 100%;
        padding: 0;
        border: none;
        cursor: pointer;
      }
      .chi-set-range {
        width: 120px;
        accent-color: var(--chi-accent);
        cursor: pointer;
      }
      .chi-scale-pills {
        display: inline-flex;
        gap: 3px;
      }
      .chi-scale-pill-mini {
        height: 21px;
        padding: 0 6px;
        border-radius: 3px;
        border: 1px solid var(--tl-border);
        background: transparent;
        color: var(--tl-text-dim);
        font-family: 'Geist Mono', monospace;
        font-size: 9.5px;
        cursor: pointer;
      }
      .chi-scale-pill-mini:hover { color: var(--tl-text-bright); background: var(--tl-hover); }
      .chi-scale-pill-mini.active {
        border-color: var(--chi-accent);
        color: var(--chi-accent);
        background: rgba(var(--chi-accent-rgb), 0.12);
        font-weight: 600;
      }

      /* Clean Two-Column Keyboard Shortcuts Table + Crisp Keycap Pills */
      .chi-shortcuts-wrap {
        padding: 12px 16px !important;
        max-height: 64vh;
        overflow-y: auto;
      }
      .chi-shortcuts-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 4px 18px;
      }
      .chi-sc-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        min-height: 27px;
        padding: 3px 8px;
        border-radius: 4px;
        border-bottom: 1px solid var(--tl-border);
        min-width: 0;
      }
      .chi-sc-row:hover {
        background: var(--tl-hover);
      }
      .chi-sc-lbl {
        font-family: 'Geist', sans-serif;
        font-size: 11px;
        color: var(--tl-text-bright);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        min-width: 0;
        flex: 1;
      }
      .chi-sc-keys {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        flex-shrink: 0;
        white-space: nowrap;
      }
      .chi-sc-sep {
        font-family: 'Geist Mono', monospace;
        font-size: 9px;
        color: var(--tl-text-dim);
        opacity: 0.7;
        padding: 0 1px;
      }
      .chi-kbd {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 19px;
        height: 19px;
        padding: 0 5px;
        border-radius: 3.5px;
        border: 1px solid var(--tl-border-hi, var(--tl-border));
        border-bottom-width: 2px;
        background: var(--tl-panel);
        color: var(--tl-text-bright);
        font-family: 'Geist Mono', monospace;
        font-size: 9.5px;
        font-weight: 600;
        line-height: 1;
        white-space: nowrap;
      }
      body[data-chi-theme="white"] .chi-kbd {
        background: #f8fafc;
        border-color: #cbd5e1;
        color: #1e293b;
      }
      body[data-chi-theme="dark"] .chi-kbd {
        background: #171920;
        border-color: #2f3340;
        color: #e8eaef;
      }
    `;
    document.head.appendChild(st);
  }

  function renderShortcutKeycaps(comboStr) {
    const alts = String(comboStr || '').split(/\s+\/\s+/);
    return alts.map((alt, aIdx) => {
      const tokens = alt.split('+').map((t) => t.trim()).filter(Boolean);
      const pills = tokens.map((tok) => `<kbd class="chi-kbd">${esc(tok)}</kbd>`).join('<span class="chi-sc-sep">+</span>');
      return aIdx > 0 ? `<span class="chi-sc-sep">/</span>${pills}` : pills;
    }).join('');
  }

  function fmtShort(sec) {
    const s = Math.max(0, Number(sec) || 0);
    const m = Math.floor(s / 60);
    const r = (s % 60).toFixed(1);
    return m > 0 ? `${m}m${r}s` : `${r}s`;
  }

  function installStudioUpgrade() {
    const tl = window.__chi || window.__grainrad_timeline;
    if (!tl || tl._chiUpgradeInstalled) return;
    tl._chiUpgradeInstalled = true;

    // Safety alias for any legacy callers
    if (!tl.setPropAtPlayhead) {
      tl.setPropAtPlayhead = (clip, prop, val) => tl.setClipPropValue(clip, prop, val);
    }

    tl.binFolders = tl.binFolders || [];
    tl.preComps = tl.preComps || [];
    tl.chiSettings = loadStoredSettings();

    // ========================================================================
    // 1. Settings Engine: Theme, Accent, Scale, History Size, Splash & Viewport Grids
    // ========================================================================
    tl.applyChiSettings = function (partial = null) {
      if (partial && typeof partial === 'object') {
        this.chiSettings = {
          ...this.chiSettings,
          ...partial,
          uiScale: clamp(parseInt(partial.uiScale ?? this.chiSettings.uiScale, 10) || 100, 80, 150),
          gridOpacity: clamp(parseInt(partial.gridOpacity ?? this.chiSettings.gridOpacity, 10) || 55, 15, 100),
          historyLimit: clamp(parseInt(partial.historyLimit ?? this.chiSettings.historyLimit, 10) || 30, 10, 50),
          splashEnabled: (partial.splashEnabled ?? this.chiSettings.splashEnabled) !== false,
        };
        saveStoredSettings(this.chiSettings);
      }
      const cfg = this.chiSettings;
      this.maxUndo = clamp(parseInt(cfg.historyLimit, 10) || 30, 10, 50);
      if (Array.isArray(this.undoStack) && this.undoStack.length > this.maxUndo) {
        this.undoStack.splice(0, this.undoStack.length - this.maxUndo);
        this.onHistoryChange?.();
        this.refreshHistoryPanel?.();
      }
      document.body.dataset.chiTheme = cfg.theme;
      document.documentElement.dataset.chiTheme = cfg.theme;
      document.body.classList.toggle('chi-show-kf-nav', Boolean(cfg.showKfNav));
      this.kfGuidesEnabled = cfg.showKfGuides !== false;
      this.kfSnapping = cfg.showKfGuides !== false;
      document.getElementById('chi-act-kfsnap')?.classList.toggle('active', this.kfGuidesEnabled);
      document.documentElement.style.setProperty('--chi-accent', cfg.accent);
      document.documentElement.style.setProperty('--chi-accent-rgb', hexToRgbStr(cfg.accent));

      // Apply clean UI zoom scaling across the editor
      const zoomFactor = +(cfg.uiScale / 100).toFixed(3);
      document.documentElement.style.zoom = zoomFactor === 1 ? '' : String(zoomFactor);

      const metaTheme = document.querySelector('meta[name="theme-color"]');
      if (metaTheme) {
        metaTheme.content = cfg.theme === 'white' ? '#f2f3f5' : (cfg.theme === 'gray' ? '#1e2024' : '#0a0a0a');
      }

      // Sync native Windows Minimize / Maximize / Close titlebar overlay colors & height!
      fetch('/api/window/theme', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ theme: cfg.theme, height: Math.round(32 * zoomFactor) }),
      }).catch(() => {});

      this.drawRuler();
      this.updatePlayheadVisuals();
      this.requestCompRender?.();
      if (this.aeGraph?.open) this.aeGraph.render();
      if (this.fxDrawerOpen) this.renderFxDrawer();
      this.renderContextBar?.();
      requestAnimationFrame(() => this.updateMonitorGizmo());
    };

    // ========================================================================
    // 1b. Optimized Snapshot Storage + History Panel Support (Zero Lag!)
    // ========================================================================
    const HEAVY_MEDIA_FIELDS = ['waveformPeaks', 'filmstrip', 'filmstripFrames', 'thumb', 'thumbUrl', 'poster'];
    if (typeof tl.captureSnapshot === 'function' && !tl._chiSnapOptWrapped) {
      tl._chiSnapOptWrapped = true;
      const origCapture = tl.captureSnapshot.bind(tl);
      const origRestore = tl.restoreSnapshot?.bind(tl);
      tl._mediaAssetStash = tl._mediaAssetStash || new Map();

      tl.captureSnapshot = function () {
        const saved = [];
        if (Array.isArray(this.mediaBin)) {
          for (const m of this.mediaBin) {
            if (!m || typeof m !== 'object' || !m.id) continue;
            let bag = this._mediaAssetStash.get(m.id);
            for (const f of HEAVY_MEDIA_FIELDS) {
              const v = m[f];
              if (v !== undefined && v !== null && (Array.isArray(v) ? v.length > 0 : (typeof v === 'string' && v.length > 256))) {
                if (!bag) { bag = {}; this._mediaAssetStash.set(m.id, bag); }
                bag[f] = v;
                saved.push([m, f, v]);
                m[f] = `__chi_mstash__:${m.id}:${f}`;
              }
            }
          }
        }
        try {
          return origCapture();
        } finally {
          for (let i = 0; i < saved.length; i++) {
            saved[i][0][saved[i][1]] = saved[i][2];
          }
        }
      };

      if (origRestore) {
        tl.restoreSnapshot = function (snapOrEntry) {
          const snapStr = typeof snapOrEntry === 'string' ? snapOrEntry : (snapOrEntry?.snap || '');
          origRestore(snapStr);
          if (Array.isArray(this.mediaBin) && this._mediaAssetStash?.size) {
            for (const m of this.mediaBin) {
              if (!m || typeof m !== 'object' || !m.id) continue;
              const bag = this._mediaAssetStash.get(m.id);
              if (!bag) continue;
              for (const f of HEAVY_MEDIA_FIELDS) {
                if (typeof m[f] === 'string' && m[f].startsWith('__chi_mstash__:')) {
                  if (bag[f] !== undefined) m[f] = bag[f];
                  else delete m[f];
                }
              }
            }
          }
        };
      }
    }

    const snapStrOf = (entry) => (typeof entry === 'string' ? entry : (entry?.snap || ''));
    const labelOf = (entry, fallback) => (entry && typeof entry === 'object' && entry.label ? String(entry.label) : fallback);
    const makeHistoryEntry = (snap, label, ts = Date.now()) => ({ snap, label: String(label || 'Edit'), ts });

    // Ensure pushUndo / undo / redo / jumpToHistory / getHistoryEntries stay synced & respect chi_history_limit
    if (typeof tl.pushUndo === 'function' && !tl._chiHistoryWrapped) {
      tl._chiHistoryWrapped = true;
      const origPushUndo = tl.pushUndo.bind(tl);
      const origUndo = tl.undo.bind(tl);
      const origRedo = tl.redo.bind(tl);

      tl.pushUndo = function (label = 'Edit') {
        const limit = getStoredHistoryLimit();
        this.maxUndo = limit;
        const prevTop = this.undoStack[this.undoStack.length - 1];
        origPushUndo(label);
        const top = this.undoStack[this.undoStack.length - 1];
        if (top && top !== prevTop) {
          if (typeof top === 'string') {
            this.undoStack[this.undoStack.length - 1] = makeHistoryEntry(top, label || 'Edit');
          } else if (typeof top === 'object' && !top.label) {
            top.label = String(label || 'Edit');
          }
        }
        if (this.undoStack.length > limit) {
          this.undoStack.splice(0, this.undoStack.length - limit);
        }
        this.refreshHistoryPanel?.();
      };

      tl.undo = function () {
        const top = this.undoStack[this.undoStack.length - 1];
        const prevRedoLen = this.redoStack.length;
        origUndo();
        if (this.redoStack.length > prevRedoLen) {
          const rTop = this.redoStack[this.redoStack.length - 1];
          const lbl = labelOf(top, 'Edit');
          if (typeof rTop === 'string') {
            this.redoStack[this.redoStack.length - 1] = makeHistoryEntry(rTop, lbl);
          } else if (rTop && typeof rTop === 'object' && !rTop.label) {
            rTop.label = lbl;
          }
        }
        this.refreshHistoryPanel?.();
      };

      tl.redo = function () {
        const top = this.redoStack[this.redoStack.length - 1];
        const prevUndoLen = this.undoStack.length;
        origRedo();
        if (this.undoStack.length > prevUndoLen) {
          const uTop = this.undoStack[this.undoStack.length - 1];
          const lbl = labelOf(top, 'Edit');
          if (typeof uTop === 'string') {
            this.undoStack[this.undoStack.length - 1] = makeHistoryEntry(uTop, lbl);
          } else if (uTop && typeof uTop === 'object' && !uTop.label) {
            uTop.label = lbl;
          }
        }
        this.refreshHistoryPanel?.();
      };
    }

    tl.getHistoryEntries = function () {
      const undo = Array.isArray(this.undoStack) ? this.undoStack : [];
      const redo = Array.isArray(this.redoStack) ? this.redoStack : [];
      const list = [{ index: 0, label: 'Initial State', isCurrent: undo.length === 0, isFuture: false }];
      for (let i = 0; i < undo.length; i++) {
        list.push({
          index: i + 1,
          label: labelOf(undo[i], `Edit ${i + 1}`),
          isCurrent: i === undo.length - 1,
          isFuture: false,
        });
      }
      for (let j = redo.length - 1, step = 1; j >= 0; j--, step++) {
        list.push({
          index: undo.length + step,
          label: labelOf(redo[j], `Edit ${undo.length + step}`),
          isCurrent: false,
          isFuture: true,
        });
      }
      return list;
    };

    tl.jumpToHistory = function (targetIdx) {
      const undo = this.undoStack || (this.undoStack = []);
      const redo = this.redoStack || (this.redoStack = []);
      const total = undo.length + redo.length;
      const clampedTarget = clamp(parseInt(targetIdx, 10) || 0, 0, total);
      const curIdx = undo.length;
      if (clampedTarget === curIdx) return false;

      let targetSnap = null;
      if (clampedTarget < curIdx) {
        let liveSnap = this.captureSnapshot();
        const steps = curIdx - clampedTarget;
        for (let s = 0; s < steps; s++) {
          const popped = undo.pop();
          if (!popped) break;
          redo.push(makeHistoryEntry(liveSnap, labelOf(popped, 'Edit')));
          liveSnap = snapStrOf(popped);
        }
        targetSnap = liveSnap;
      } else {
        let liveSnap = this.captureSnapshot();
        const steps = clampedTarget - curIdx;
        for (let s = 0; s < steps; s++) {
          const popped = redo.pop();
          if (!popped) break;
          undo.push(makeHistoryEntry(liveSnap, labelOf(popped, 'Edit')));
          liveSnap = snapStrOf(popped);
        }
        targetSnap = liveSnap;
      }

      if (targetSnap) {
        this.restoreSnapshot(targetSnap);
      }
      this.updateUndoButtons?.();
      this.onHistoryChange?.();
      this.refreshHistoryPanel?.();
      return true;
    };

    tl.clearHistory = function () {
      this.undoStack = [];
      this.redoStack = [];
      this.updateUndoButtons?.();
      this.onHistoryChange?.();
      this.refreshHistoryPanel?.();
    };

    // ========================================================================
    // 1c. Crisp Minimal Viewport Grids (Theme & Zoom-Aware — Zero Crowding!)
    // ========================================================================
    const installBetterViewportGrids = () => {
      tl.drawMonitorGuidesOverlay = function (ctx, w, h) {
        const mode = this.guideMode || 'off';
        if (mode === 'off') return;
        const cfg = this.chiSettings || {};
        const hex = /^#[0-9a-f]{6}$/i.test(cfg.gridColor) ? cfg.gridColor : '#00e5ff';
        const [r, g, b] = hexToRgbTuple(hex);
        const op = clamp((Number(cfg.gridOpacity) || 55) / 100, 0.12, 1);
        const luma = 0.299 * r + 0.587 * g + 0.114 * b;

        // Measure actual CSS display scale of compCanvas so lines ALWAYS render as crisp ~1px screen hairlines!
        const cRect = this.compCanvas?.getBoundingClientRect?.();
        const dispScale = (cRect && cRect.width > 8) ? (cRect.width / Math.max(1, w)) : 0.5;
        const screenPx = Math.max(0.5, 1 / Math.max(0.12, dispScale));
        const hairline = Math.min(screenPx * 1.0, Math.min(w, h) * 0.008);
        const haloRgba = luma > 110
          ? `rgba(0, 0, 0, ${(op * 0.28).toFixed(3)})`
          : `rgba(255, 255, 255, ${(op * 0.28).toFixed(3)})`;
        const mainRgba = `rgba(${r}, ${g}, ${b}, ${(op * 0.85).toFixed(3)})`;
        const subRgba = `rgba(${r}, ${g}, ${b}, ${(op * 0.34).toFixed(3)})`;
        const px = (v) => Math.round(v) + 0.5;

        // At small display sizes (<240px on screen) automatically drop dense minor lines so guides never mush together!
        const screenW = w * dispScale;
        const showMinor = screenW >= 420;
        const showSubGrid = screenW >= 260;

        const strokeLine = (drawPath, isSub = false, widthMul = 1, dash = []) => {
          const lw = hairline * widthMul;
          const scaledDash = dash.length ? dash.map((d) => d * screenPx) : [];
          ctx.save();
          ctx.setLineDash(scaledDash);
          if (!isSub && op > 0.2) {
            ctx.strokeStyle = haloRgba;
            ctx.lineWidth = lw + hairline * 0.8;
            ctx.beginPath();
            drawPath();
            ctx.stroke();
          }
          ctx.strokeStyle = isSub ? subRgba : mainRgba;
          ctx.lineWidth = lw;
          ctx.beginPath();
          drawPath();
          ctx.stroke();
          ctx.restore();
        };

        ctx.save();

        if (mode === 'grid') {
          const divs = showSubGrid ? 8 : 4;
          const majorX = w / divs;
          const majorY = h / (divs / (w / Math.max(1, h)) >= 2 ? Math.max(2, Math.round(divs * h / w)) : Math.max(2, Math.round(divs * h / Math.max(1, w))));
          const step = Math.max(24, Math.min(majorX, majorY));
          const minor = step / 2;
          if (showMinor) {
            strokeLine(() => {
              for (let x = minor; x < w - 1; x += minor) {
                if (Math.abs((x / step) - Math.round(x / step)) < 0.05) continue;
                ctx.moveTo(px(x), 0); ctx.lineTo(px(x), h);
              }
              for (let y = minor; y < h - 1; y += minor) {
                if (Math.abs((y / step) - Math.round(y / step)) < 0.05) continue;
                ctx.moveTo(0, px(y)); ctx.lineTo(w, px(y));
              }
            }, true, 0.75);
          }
          strokeLine(() => {
            for (let x = step; x < w - 1; x += step) {
              ctx.moveTo(px(x), 0); ctx.lineTo(px(x), h);
            }
            for (let y = step; y < h - 1; y += step) {
              ctx.moveTo(0, px(y)); ctx.lineTo(w, px(y));
            }
          }, false, 0.9);
          strokeLine(() => {
            ctx.moveTo(px(w / 2), 0); ctx.lineTo(px(w / 2), h);
            ctx.moveTo(0, px(h / 2)); ctx.lineTo(w, px(h / 2));
          }, false, 1.25);
        } else if (mode === 'proportional' || mode === 'thirds') {
          if (showMinor) {
            strokeLine(() => {
              for (let i = 1; i < 6; i++) {
                if (i % 2 === 0) continue;
                ctx.moveTo(px((w * i) / 6), 0); ctx.lineTo(px((w * i) / 6), h);
                ctx.moveTo(0, px((h * i) / 6)); ctx.lineTo(w, px((h * i) / 6));
              }
            }, true, 0.75, [4, 4]);
          }
          strokeLine(() => {
            ctx.moveTo(px(w / 3), 0); ctx.lineTo(px(w / 3), h);
            ctx.moveTo(px((2 * w) / 3), 0); ctx.lineTo(px((2 * w) / 3), h);
            ctx.moveTo(0, px(h / 3)); ctx.lineTo(w, px(h / 3));
            ctx.moveTo(0, px((2 * h) / 3)); ctx.lineTo(w, px((2 * h) / 3));
          }, false, 1.0);
          const ch = Math.max(6, Math.min(28, 10 * screenPx));
          strokeLine(() => {
            ctx.moveTo(px(w / 2 - ch), px(h / 2)); ctx.lineTo(px(w / 2 + ch), px(h / 2));
            ctx.moveTo(px(w / 2), px(h / 2 - ch)); ctx.lineTo(px(w / 2), px(h / 2 + ch));
          }, false, 1.15);
        } else if (mode === 'safe') {
          strokeLine(() => {
            ctx.rect(px(w * 0.05), px(h * 0.05), Math.round(w * 0.9), Math.round(h * 0.9));
          }, false, 0.95);
          strokeLine(() => {
            ctx.rect(px(w * 0.1), px(h * 0.1), Math.round(w * 0.8), Math.round(h * 0.8));
          }, false, 0.95, [6, 4]);
          const ch = Math.max(6, Math.min(34, 12 * screenPx));
          const tk = Math.max(4, Math.min(22, 7 * screenPx));
          strokeLine(() => {
            ctx.moveTo(px(w / 2 - ch), px(h / 2)); ctx.lineTo(px(w / 2 + ch), px(h / 2));
            ctx.moveTo(px(w / 2), px(h / 2 - ch)); ctx.lineTo(px(w / 2), px(h / 2 + ch));
            ctx.moveTo(px(w / 2), px(h * 0.05)); ctx.lineTo(px(w / 2), px(h * 0.05 + tk));
            ctx.moveTo(px(w / 2), px(h * 0.95)); ctx.lineTo(px(w / 2), px(h * 0.95 - tk));
            ctx.moveTo(px(w * 0.05), px(h / 2)); ctx.lineTo(px(w * 0.05 + tk), px(h / 2));
            ctx.moveTo(px(w * 0.95), px(h / 2)); ctx.lineTo(px(w * 0.95 - tk), px(h / 2));
          }, false, 1.0);
        }

        ctx.restore();
      };

      const gBtn = document.getElementById('chi-guides-btn');
      if (gBtn) {
        const order = ['off', 'grid', 'proportional', 'safe'];
        const names = { off: 'Off', grid: 'Grid', proportional: 'Proportional Grid', thirds: 'Proportional Grid', safe: 'Title Safe' };
        gBtn.title = `Viewport Guides: ${names[tl.guideMode || 'off'] || 'Off'} (')`;
        gBtn.classList.toggle('active', Boolean(tl.guideMode && tl.guideMode !== 'off'));
        gBtn.onclick = (e) => {
          e.currentTarget.blur();
          const cur = tl.guideMode === 'thirds' ? 'proportional' : (tl.guideMode || 'off');
          tl.guideMode = order[(order.indexOf(cur) + 1) % order.length];
          gBtn.title = `Viewport Guides: ${names[tl.guideMode]} (')`;
          gBtn.classList.toggle('active', tl.guideMode !== 'off');
          tl.requestCompRender();
          tl.showToast(`Guides: ${names[tl.guideMode]}`, 1000);
        };
      }
    };

    tl.openSettingsModal = function (initialTab = 'appearance') {
      ensureSettingsV33Css();
      const existing = document.getElementById('chi-settings-modal-bg');
      if (existing) { existing.remove(); return; }

      const cfg = {
        ...this.chiSettings,
        historyLimit: getStoredHistoryLimit(),
        splashEnabled: getStoredSplashEnabled(),
      };
      this.chiSettings = cfg;

      const shortcutRows = [
        ['Play / Pause', 'Space'],
        ['Shuttle Rev / Stop / Fwd', 'J / K / L'],
        ['Step ±1 / ±10 Frames', ', / .'],
        ['Select / Hand / Anchor / Razor', 'V / H / Y / C'],
        ['Shape / Pen Vector Tool', 'Q / Shift+G'],
        ['3D Gizmo / 3D Camera', 'W / Ctrl+Alt+Shift+C'],
        ['New Text / Null Object', 'Ctrl+T / Ctrl+Alt+Shift+Y'],
        ['New Composition', 'Ctrl+Alt+N'],
        ['Quick FX Console', 'Ctrl+Space'],
        ['Pre-Compose Selected', 'Ctrl+Shift+C'],
        ['Return to Parent Comp', 'Shift+Esc'],
        ['Enable Time Remapping', 'Ctrl+Alt+T'],
        ['Composition Settings', 'Ctrl+K'],
        ['Expand Pos / Scale / Rot / Opac', 'P / S / R / T'],
        ['Expand Effects / Keyframes', 'E / U'],
        ['Easy Ease / In / Out', 'F9 / Shift+F9'],
        ['Linear ↔ Auto Bezier KF', 'Ctrl+Click'],
        ['Toggle Hold Keyframe', 'Ctrl+Alt+H'],
        ['Graph Editor', 'F1'],
        ['Split Layer at Playhead', 'Ctrl+Shift+D'],
        ['Duplicate / Copy / Paste', 'Ctrl+D / Ctrl+C / Ctrl+V'],
        ['Cut / Delete Selection', 'Ctrl+X / Del'],
        ['Undo / Redo', 'Ctrl+Z / Ctrl+Shift+Z'],
        ['Import / Save / Export', 'Ctrl+I / Ctrl+S / Ctrl+M'],
        ['Settings & Shortcuts', 'Ctrl+,'],
        ['Cycle Viewport Grids', "'"],
        ['Zoom Monitor Fit / Timeline', '0 / \\'],
        ['Zoom Timeline / Graph', 'Alt+Wheel'],
      ];

      const bg = document.createElement('div');
      bg.id = 'chi-settings-modal-bg';
      bg.className = 'tl-modal-backdrop';
      bg.innerHTML = `
        <div class="tl-modal chi-settings-modal">
          <div class="tl-modal-header">
            <span style="display:inline-flex; align-items:center; gap:7px;"><i class="ph ph-gear" style="font-size:14px;"></i><span>SETTINGS</span></span>
            <button type="button" id="chi-set-close" class="tl-btn icon"><i class="ph ph-x"></i></button>
          </div>
          <div class="chi-settings-tabs">
            <button type="button" class="chi-settings-tab ${initialTab === 'appearance' ? 'active' : ''}" data-stab="appearance"><i class="ph ph-sliders-horizontal"></i><span>General</span></button>
            <button type="button" class="chi-settings-tab ${initialTab === 'shortcuts' ? 'active' : ''}" data-stab="shortcuts"><i class="ph ph-keyboard"></i><span>Keyboard Shortcuts</span></button>
          </div>

          <div class="tl-modal-body chi-set-compact-body" id="chi-set-body-appearance" style="display:${initialTab === 'appearance' ? 'flex' : 'none'};">
            <div class="chi-set-group">
              <div class="chi-set-sec-title">Appearance</div>
              <div class="chi-set-row">
                <span class="chi-set-row-lbl">Theme</span>
                <div class="chi-theme-seg">
                  ${THEME_PRESETS.map((t) => `
                    <button type="button" class="chi-theme-seg-btn ${cfg.theme === t.id ? 'active' : ''}" data-pick-theme="${t.id}">
                      <i class="ph ${t.icon}" style="font-size:12px;"></i><span>${esc(t.label)}</span>
                    </button>
                  `).join('')}
                </div>
              </div>
              <div class="chi-set-row">
                <span class="chi-set-row-lbl">Accent Color</span>
                <div class="chi-swatch-inline">
                  ${ACCENT_PRESETS.map((a) => `
                    <button type="button" class="chi-sw-dot ${cfg.accent.toLowerCase() === a.hex.toLowerCase() ? 'active' : ''}" data-pick-accent="${a.hex}" title="${esc(a.label)}" style="--sw:${a.hex};"></button>
                  `).join('')}
                  <label class="chi-sw-custom" title="Custom Accent Color">
                    <input id="chi-set-accent-custom" type="color" value="${esc(cfg.accent)}">
                    <span>Custom</span>
                  </label>
                </div>
              </div>
              <div class="chi-set-row">
                <span class="chi-set-row-lbl">UI Scale</span>
                <div class="chi-set-row-ctrl">
                  <div class="chi-scale-pills">
                    ${[90, 100, 110, 125].map((v) => `
                      <button type="button" class="chi-scale-pill-mini ${cfg.uiScale === v ? 'active' : ''}" data-pick-scale="${v}">${v}%</button>
                    `).join('')}
                  </div>
                  <input id="chi-set-scale-range" class="chi-set-range" type="range" min="80" max="150" step="5" value="${cfg.uiScale}">
                  <span id="chi-set-scale-lbl" class="chi-set-val-badge">${cfg.uiScale}%</span>
                </div>
              </div>
            </div>

            <div class="chi-set-group">
              <div class="chi-set-sec-title">Viewport Grids</div>
              <div class="chi-set-row">
                <span class="chi-set-row-lbl">Grid Color</span>
                <div class="chi-swatch-inline">
                  ${GRID_COLOR_PRESETS.map((g) => `
                    <button type="button" class="chi-sw-dot ${(cfg.gridColor || '#00e5ff').toLowerCase() === g.hex.toLowerCase() ? 'active' : ''}" data-pick-grid="${g.hex}" title="${esc(g.label)}" style="--sw:${g.hex};"></button>
                  `).join('')}
                  <label class="chi-sw-custom" title="Custom Grid Color">
                    <input id="chi-set-grid-custom" type="color" value="${esc(cfg.gridColor || '#00e5ff')}">
                    <span>Custom</span>
                  </label>
                </div>
              </div>
              <div class="chi-set-row">
                <span class="chi-set-row-lbl">Grid Opacity</span>
                <div class="chi-set-row-ctrl">
                  <input id="chi-set-grid-op" class="chi-set-range" type="range" min="15" max="100" step="5" value="${cfg.gridOpacity ?? 55}">
                  <span id="chi-set-grid-op-lbl" class="chi-set-val-badge">${cfg.gridOpacity ?? 55}%</span>
                </div>
              </div>
            </div>

            <div class="chi-set-group">
              <div class="chi-set-sec-title">Timeline &amp; History</div>
              <div class="chi-set-row">
                <span class="chi-set-row-lbl">History Size</span>
                <div class="chi-set-row-ctrl">
                  <input id="chi-set-hist-range" class="chi-set-range" type="range" min="10" max="50" step="5" value="${cfg.historyLimit}">
                  <span id="chi-set-hist-lbl" class="chi-set-val-badge">${cfg.historyLimit}</span>
                </div>
              </div>
              <label class="chi-set-row" style="cursor:pointer;">
                <span class="chi-set-row-lbl">Keyframe Guides &amp; Snapping</span>
                <input id="chi-set-kfguides" type="checkbox" ${cfg.showKfGuides !== false ? 'checked' : ''} style="cursor:pointer;">
              </label>
              <label class="chi-set-row" style="cursor:pointer;">
                <span class="chi-set-row-lbl">Keyframe Nav Buttons</span>
                <input id="chi-set-kfnav" type="checkbox" ${cfg.showKfNav ? 'checked' : ''} style="cursor:pointer;">
              </label>
              <label class="chi-set-row" style="cursor:pointer;">
                <span class="chi-set-row-lbl">Launch Opening Animation</span>
                <input id="chi-set-splash" type="checkbox" ${cfg.splashEnabled !== false ? 'checked' : ''} style="cursor:pointer;">
              </label>
              <label class="chi-set-row" style="cursor:pointer;">
                <span class="chi-set-row-lbl">3D WASD Navigation</span>
                <input id="chi-set-3dwasd" type="checkbox" ${cfg.enable3DWasd ? 'checked' : ''} style="cursor:pointer;">
              </label>
            </div>
          </div>

          <div class="tl-modal-body chi-shortcuts-wrap" id="chi-set-body-shortcuts" style="display:${initialTab === 'shortcuts' ? 'block' : 'none'};">
            <div class="chi-shortcuts-grid">
              ${shortcutRows.map(([lbl, k]) => `
                <div class="chi-sc-row">
                  <span class="chi-sc-lbl" title="${esc(lbl)}">${esc(lbl)}</span>
                  <span class="chi-sc-keys">${renderShortcutKeycaps(k)}</span>
                </div>
              `).join('')}
            </div>
          </div>

          <div class="tl-modal-footer">
            <button type="button" id="chi-set-reset" class="tl-btn" style="margin-right:auto;">Reset Defaults</button>
            <button type="button" id="chi-set-done" class="tl-btn primary">Done</button>
          </div>
        </div>
      `;
      document.body.appendChild(bg);

      const close = () => {
        bg.remove();
        if (document.activeElement && document.activeElement !== document.body && typeof document.activeElement.blur === 'function') {
          document.activeElement.blur();
        }
      };
      bg.onclick = (e) => { if (e.target === bg) close(); };
      bg.querySelector('#chi-set-close').onclick = close;
      bg.querySelector('#chi-set-done').onclick = close;

      const setTab = (tab) => {
        bg.querySelectorAll('.chi-settings-tab').forEach((b) => b.classList.toggle('active', b.dataset.stab === tab));
        bg.querySelector('#chi-set-body-appearance').style.display = tab === 'appearance' ? 'flex' : 'none';
        bg.querySelector('#chi-set-body-shortcuts').style.display = tab === 'shortcuts' ? 'block' : 'none';
      };
      bg.querySelectorAll('.chi-settings-tab').forEach((b) => {
        b.onclick = () => setTab(b.dataset.stab);
      });

      const syncUI = () => {
        const cur = this.chiSettings;
        bg.querySelectorAll('[data-pick-theme]').forEach((b) => b.classList.toggle('active', b.dataset.pickTheme === cur.theme));
        bg.querySelectorAll('[data-pick-accent]').forEach((b) => b.classList.toggle('active', b.dataset.pickAccent.toLowerCase() === cur.accent.toLowerCase()));
        bg.querySelectorAll('[data-pick-scale]').forEach((b) => b.classList.toggle('active', parseInt(b.dataset.pickScale, 10) === cur.uiScale));
        bg.querySelectorAll('[data-pick-grid]').forEach((b) => b.classList.toggle('active', b.dataset.pickGrid.toLowerCase() === (cur.gridColor || '#00e5ff').toLowerCase()));
        const r = bg.querySelector('#chi-set-scale-range');
        if (r) r.value = cur.uiScale;
        const l = bg.querySelector('#chi-set-scale-lbl');
        if (l) l.textContent = `${cur.uiScale}%`;
        const c = bg.querySelector('#chi-set-accent-custom');
        if (c) c.value = cur.accent;
        const gc = bg.querySelector('#chi-set-grid-custom');
        if (gc) gc.value = cur.gridColor || '#00e5ff';
        const gop = bg.querySelector('#chi-set-grid-op');
        if (gop) gop.value = cur.gridOpacity ?? 55;
        const gopL = bg.querySelector('#chi-set-grid-op-lbl');
        if (gopL) gopL.textContent = `${cur.gridOpacity ?? 55}%`;
        const hr = bg.querySelector('#chi-set-hist-range');
        if (hr) hr.value = cur.historyLimit ?? 30;
        const hl = bg.querySelector('#chi-set-hist-lbl');
        if (hl) hl.textContent = String(cur.historyLimit ?? 30);
        const kfChk = bg.querySelector('#chi-set-kfnav');
        if (kfChk) kfChk.checked = Boolean(cur.showKfNav);
        const kgChk = bg.querySelector('#chi-set-kfguides');
        if (kgChk) kgChk.checked = cur.showKfGuides !== false;
        const spChk = bg.querySelector('#chi-set-splash');
        if (spChk) spChk.checked = cur.splashEnabled !== false;
        const wChk = bg.querySelector('#chi-set-3dwasd');
        if (wChk) wChk.checked = Boolean(cur.enable3DWasd);
      };

      bg.querySelectorAll('[data-pick-theme]').forEach((b) => {
        b.onclick = () => { this.applyChiSettings({ theme: b.dataset.pickTheme, _themeExplicit: true }); syncUI(); };
      });
      bg.querySelectorAll('[data-pick-accent]').forEach((b) => {
        b.onclick = () => { this.applyChiSettings({ accent: b.dataset.pickAccent }); syncUI(); };
      });
      bg.querySelector('#chi-set-accent-custom').oninput = (e) => {
        this.applyChiSettings({ accent: e.target.value });
        syncUI();
      };
      bg.querySelector('#chi-set-scale-range').oninput = (e) => {
        this.applyChiSettings({ uiScale: parseInt(e.target.value, 10) || 100 });
        syncUI();
      };
      bg.querySelectorAll('[data-pick-scale]').forEach((b) => {
        b.onclick = () => { this.applyChiSettings({ uiScale: parseInt(b.dataset.pickScale, 10) }); syncUI(); };
      });
      bg.querySelectorAll('[data-pick-grid]').forEach((b) => {
        b.onclick = () => { this.applyChiSettings({ gridColor: b.dataset.pickGrid }); syncUI(); };
      });
      bg.querySelector('#chi-set-grid-custom').oninput = (e) => {
        this.applyChiSettings({ gridColor: e.target.value });
        syncUI();
      };
      bg.querySelector('#chi-set-grid-op').oninput = (e) => {
        this.applyChiSettings({ gridOpacity: parseInt(e.target.value, 10) || 55 });
        syncUI();
      };
      bg.querySelector('#chi-set-hist-range').oninput = (e) => {
        this.applyChiSettings({ historyLimit: clamp(parseInt(e.target.value, 10) || 30, 10, 50) });
        syncUI();
      };
      bg.querySelector('#chi-set-kfguides')?.addEventListener('change', (e) => {
        this.applyChiSettings({ showKfGuides: e.target.checked });
      });
      bg.querySelector('#chi-set-kfnav')?.addEventListener('change', (e) => {
        this.applyChiSettings({ showKfNav: e.target.checked });
      });
      bg.querySelector('#chi-set-splash')?.addEventListener('change', (e) => {
        this.applyChiSettings({ splashEnabled: e.target.checked });
      });
      bg.querySelector('#chi-set-3dwasd')?.addEventListener('change', (e) => {
        this.applyChiSettings({ enable3DWasd: e.target.checked });
      });
      bg.querySelector('#chi-set-reset').onclick = () => {
        this.applyChiSettings({
          theme: 'white',
          accent: '#3446c5',
          uiScale: 100,
          showKfNav: false,
          showKfGuides: true,
          gridColor: '#00e5ff',
          gridOpacity: 55,
          historyLimit: 30,
          splashEnabled: true,
          enable3DWasd: false,
          _themeExplicit: false,
          _accentCobaltV1: true,
        });
        syncUI();
      };
    };

    // Route old Shortcuts Modal calls directly to Settings -> Shortcuts tab
    tl.openShortcutsModal = function () { this.openSettingsModal('shortcuts'); };

    // ========================================================================
    // 2. After Effects Compositions (Create / Open / Nest in Bin & Tabs!)
    // ========================================================================
    tl.getAllCompositionsMeta = function () {
      const others = (this.preComps || []).map((pc) => {
        const isAct = this.activeCompId === pc.id;
        const cObj = isAct ? this.comp : pc.comp;
        return {
          id: pc.id,
          name: (isAct ? this.comp.name : pc.name) || pc.name || 'Comp',
          width: cObj?.width || 1920,
          height: cObj?.height || 1080,
          fps: cObj?.fps || 30,
          duration: cObj?.duration || 10,
          folderId: pc.folderId || null,
        };
      });
      if (this._noRootComp && (this.clips?.length || 0) > 0) this._noRootComp = false;
      if (this._noRootComp) return others;
      const rootMeta = this.activeCompId === 'root'
        ? { id: 'root', name: this.comp.name || 'Comp 1', width: this.comp.width, height: this.comp.height, fps: this.comp.fps, duration: this.comp.duration, folderId: this._rootCompFolderId || null }
        : {
            id: 'root',
            name: this._rootCompStash?.comp?.name || 'Comp 1',
            width: this._rootCompStash?.comp?.width || 1920,
            height: this._rootCompStash?.comp?.height || 1080,
            fps: this._rootCompStash?.comp?.fps || 30,
            duration: this._rootCompStash?.comp?.duration || 20,
            folderId: this._rootCompFolderId || null,
          };
      return [rootMeta, ...others];
    };

    tl.createNewComposition = function (opts = {}) {
      const nextNum = this._noRootComp ? 1 : ((this.preComps?.length || 0) + 2);
      const createNow = (cfg) => {
        const cId = uid('comp');
        const cName = String(cfg.name || `Comp ${nextNum}`).trim() || `Comp ${nextNum}`;
        const w = clamp(parseInt(cfg.width, 10) || 1920, 16, 7680);
        const h = clamp(parseInt(cfg.height, 10) || 1080, 16, 4320);
        const fps = clamp(parseInt(cfg.fps, 10) || 30, 12, 120);
        const duration = clamp(parseFloat(cfg.duration) || 15, 2, 600);
        const bgColor = cfg.bgColor || '#000000';
        const compObj = {
          name: cName,
          preset: 'custom',
          width: w,
          height: h,
          fps,
          duration,
          bgColor,
          workIn: 0,
          workOut: duration,
          loopWorkArea: false,
        };
        if (this._noRootComp) {
          this._noRootComp = false;
          this.activeCompId = 'root';
          this._rootCompStash = null;
          this._rootCompFolderId = opts.folderId || null;
          this.comp = compObj;
          this.tracks = [];
          this.clips = [];
          this.markers = [];
          this.openCompTabIds = ['root'];
          this.syncCompControlsFromState?.();
          this.renderAll();
          this.renderMediaBin();
          this.renderCompTabs?.();
          this.requestCompRender();
          this.showToast(`Created composition "${cName}" (${w}×${h})`);
          return { id: 'root', name: cName, comp: compObj };
        }
        const pc = {
          id: cId,
          name: cName,
          folderId: opts.folderId || null,
          comp: compObj,
          tracks: [],
          clips: [],
          markers: [],
        };
        this.preComps = this.preComps || [];
        this.preComps.push(pc);
        if (typeof this.switchActiveComp === 'function') {
          this.switchActiveComp(cId);
        }
        this.renderMediaBin();
        this.renderCompTabs?.();
        this.showToast(`Created composition "${cName}" (${w}×${h})`);
        return pc;
      };

      if (opts.immediate) return createNow(opts);

      const existing = document.getElementById('chi-new-comp-bg');
      if (existing) existing.remove();
      const bg = document.createElement('div');
      bg.id = 'chi-new-comp-bg';
      bg.className = 'tl-modal-backdrop';
      const curW = this.comp.width || 1920;
      const curH = this.comp.height || 1080;
      bg.innerHTML = `
        <div class="tl-modal" style="width:400px;">
          <div class="tl-modal-header">
            <span style="display:inline-flex; align-items:center; gap:7px;"><i class="ph ph-film-strip"></i><span>New Composition</span></span>
            <button type="button" id="chi-nc-close" class="tl-btn icon"><i class="ph ph-x"></i></button>
          </div>
          <div class="tl-modal-body">
            <div class="tl-modal-row">
              <label>Comp Name</label>
              <input id="chi-nc-name" class="tl-input" type="text" value="Comp ${nextNum}" style="width:200px;">
            </div>
            <div class="tl-modal-row">
              <label>Preset</label>
              <select id="chi-nc-preset" class="tl-select" style="width:200px;">
                <option value="1920x1080" selected>1920 × 1080 (16:9 HD)</option>
                <option value="1080x1920">1080 × 1920 (9:16 Vertical)</option>
                <option value="1080x1080">1080 × 1080 (1:1 Square)</option>
                <option value="1280x720">1280 × 720 (720p)</option>
                <option value="3840x2160">3840 × 2160 (4K UHD)</option>
                <option value="${curW}x${curH}">Match Current (${curW} × ${curH})</option>
                <option value="custom">Custom Size</option>
              </select>
            </div>
            <div class="tl-modal-row">
              <label>Width × Height</label>
              <div style="display:flex; align-items:center; gap:6px;">
                <input id="chi-nc-w" class="tl-input tl-num" type="number" min="16" max="7680" step="2" value="1920" style="width:78px;">
                <span style="color:var(--tl-text-dim);">×</span>
                <input id="chi-nc-h" class="tl-input tl-num" type="number" min="16" max="4320" step="2" value="1080" style="width:78px;">
              </div>
            </div>
            <div class="tl-modal-row">
              <label>Frame Rate / Duration</label>
              <div style="display:flex; align-items:center; gap:6px;">
                <input id="chi-nc-fps" class="tl-input tl-num" type="number" min="12" max="120" value="${this.comp.fps || 30}" style="width:62px;">
                <span style="font-size:10px; color:var(--tl-text-dim);">fps</span>
                <input id="chi-nc-dur" class="tl-input tl-num" type="number" min="2" max="600" value="15" style="width:62px;">
                <span style="font-size:10px; color:var(--tl-text-dim);">sec</span>
              </div>
            </div>
            <div class="tl-modal-row">
              <label>Background</label>
              <input id="chi-nc-bg" type="color" value="#000000" style="width:52px; height:24px; border:1px solid var(--tl-border); background:var(--tl-bg); padding:1px;">
            </div>
          </div>
          <div class="tl-modal-footer">
            <button type="button" id="chi-nc-cancel" class="tl-btn">Cancel</button>
            <button type="button" id="chi-nc-ok" class="tl-btn primary">Create Comp</button>
          </div>
        </div>
      `;
      document.body.appendChild(bg);
      const selP = bg.querySelector('#chi-nc-preset');
      const inW = bg.querySelector('#chi-nc-w');
      const inH = bg.querySelector('#chi-nc-h');
      selP.onchange = () => {
        const parts = selP.value.split('x');
        if (parts.length === 2) { inW.value = parts[0]; inH.value = parts[1]; }
      };
      inW.oninput = () => { selP.value = 'custom'; };
      inH.oninput = () => { selP.value = 'custom'; };
      const close = () => {
        bg.remove();
        if (document.activeElement && document.activeElement !== document.body && typeof document.activeElement.blur === 'function') {
          document.activeElement.blur();
        }
      };
      bg.onclick = (e) => { if (e.target === bg) close(); };
      bg.querySelector('#chi-nc-close').onclick = close;
      bg.querySelector('#chi-nc-cancel').onclick = close;
      bg.querySelector('#chi-nc-ok').onclick = () => {
        createNow({
          name: bg.querySelector('#chi-nc-name').value,
          width: inW.value,
          height: inH.value,
          fps: bg.querySelector('#chi-nc-fps').value,
          duration: bg.querySelector('#chi-nc-dur').value,
          bgColor: bg.querySelector('#chi-nc-bg').value,
        });
        close();
      };
      setTimeout(() => { const n = bg.querySelector('#chi-nc-name'); n?.focus(); n?.select(); }, 20);
    };

    tl.addCompAsLayer = function (compId, startSec = null) {
      if (compId === this.activeCompId) {
        this.showToast('Cannot nest a composition inside itself');
        return null;
      }
      const meta = this.getAllCompositionsMeta().find((c) => c.id === compId);
      if (!meta) return null;

      // Keep root stash synced if nesting root inside another comp
      if (compId === 'root' && !this._rootCompStash) {
        this.showToast('Open target composition first');
        return null;
      }

      this.pushUndo();
      const hostTrack = this.addTrack('video');
      const st = startSec !== null ? Math.max(0, startSec) : this.playhead;
      const pcClip = {
        id: uid('clip'),
        trackId: hostTrack.id,
        mediaId: null,
        preCompId: compId,
        kind: 'precomp',
        name: meta.name,
        start: st,
        duration: Math.max(1, meta.duration || 10),
        trimIn: 0,
        sourceDuration: 3600,
        speed: 1,
        volume: 1,
        fadeIn: 0,
        fadeOut: 0,
        parentId: null,
        is3D: false,
        transform: { x: 0, y: 0, z: 0, anchorX: 0, anchorY: 0, anchorZ: 0, scale: 100, scaleX: 100, scaleY: 100, scaleZ: 100, rotation: 0, rotX: 0, rotY: 0, opacity: 100, flipH: false, flipV: false, blendMode: 'source-over' },
        keyframes: { x: [], y: [], z: [], anchorX: [], anchorY: [], anchorZ: [], scale: [], scaleX: [], scaleY: [], scaleZ: [], rotation: [], rotX: [], rotY: [], opacity: [] },
        effects: [],
        selectedEffectIdx: 0,
      };
      this.clips.push(pcClip);
      this.ensureCompFits(pcClip.start + pcClip.duration);
      this.selectSingleClip(pcClip.id);
      this.renderAll();
      this.requestCompRender();
      this.showToast(`Nested "${meta.name}" into timeline`);
      return pcClip;
    };

    // Upgrade Comp Tabs bar with Phosphor icons, closable × tabs & quick '+' New Comp button
    tl.openCompTabIds = tl.openCompTabIds || ['root'];
    if (typeof tl.switchActiveComp === 'function') {
      const origSwitchComp = tl.switchActiveComp.bind(tl);
      tl.switchActiveComp = function (targetCompId) {
        if (!Array.isArray(this.openCompTabIds)) this.openCompTabIds = ['root'];
        if (!this.openCompTabIds.includes(targetCompId)) this.openCompTabIds.push(targetCompId);
        origSwitchComp(targetCompId);
        this.renderCompTabs?.();
      };
    }

    tl.closeCompTab = function (compId) {
      if (!Array.isArray(this.openCompTabIds)) this.openCompTabIds = this.getAllCompositionsMeta().map((c) => c.id);
      if (this.openCompTabIds.length <= 1) return;
      const idx = this.openCompTabIds.indexOf(compId);
      if (idx === -1) return;
      this.openCompTabIds.splice(idx, 1);
      if (this.activeCompId === compId) {
        const nextId = this.openCompTabIds[Math.min(idx, this.openCompTabIds.length - 1)] || this.openCompTabIds[0];
        if (nextId) this.switchActiveComp(nextId);
      }
      this.renderCompTabs?.();
      this.renderMediaBin?.();
    };

    if (typeof tl.renderCompTabs === 'function') {
      const origRenderTabs = tl.renderCompTabs.bind(tl);
      tl.renderCompTabs = function () {
        origRenderTabs();
        const bar = document.getElementById('chi-comp-tabs');
        if (!bar) return;
        const comps = this.getAllCompositionsMeta();
        if (!Array.isArray(this.openCompTabIds) || this.openCompTabIds.length === 0) {
          this.openCompTabIds = [this.activeCompId || 'root'];
        }
        const validIds = new Set(comps.map((c) => c.id));
        this.openCompTabIds = this.openCompTabIds.filter((id) => validIds.has(id));
        if (!this.openCompTabIds.includes(this.activeCompId)) this.openCompTabIds.push(this.activeCompId);

        if (comps.length <= 1 && this.openCompTabIds.length <= 1) {
          bar.style.display = 'none';
          return;
        }
        const openComps = this.openCompTabIds.map((id) => comps.find((c) => c.id === id)).filter(Boolean);
        bar.style.display = 'flex';
        bar.innerHTML = openComps.map((c) => `
          <div class="chi-comp-tab ${this.activeCompId === c.id ? 'active' : ''}" data-comp-tab="${esc(c.id)}">
            <i class="ph ph-film-strip"></i>
            <span class="chi-comp-tab-name">${esc(c.name)}</span>
            ${openComps.length > 1 ? `<button type="button" class="chi-comp-tab-x" data-close-comp="${esc(c.id)}" title="Close Tab"><i class="ph ph-x"></i></button>` : ''}
          </div>
        `).join('') + `<button type="button" class="chi-comp-tab chi-comp-tab-add" id="chi-tab-add-comp" title="New Composition (Ctrl+Alt+N)"><i class="ph ph-plus"></i></button>`;
        bar.querySelectorAll('[data-comp-tab]').forEach((b) => {
          b.onclick = (e) => {
            if (e.target.closest('[data-close-comp]')) return;
            this.switchActiveComp(b.dataset.compTab);
          };
        });
        bar.querySelectorAll('[data-close-comp]').forEach((xb) => {
          xb.onclick = (e) => {
            e.stopPropagation();
            e.currentTarget.blur();
            this.closeCompTab(xb.dataset.closeComp);
          };
        });
        bar.querySelector('#chi-tab-add-comp')?.addEventListener('click', () => this.createNewComposition());
      };
    }

    // ========================================================================
    // 3. Slim Project / Media Bin with Folders + Compositions + Compact Media
    // ========================================================================
    tl.addBinFolder = function (name = null) {
      const n = name || `Folder ${this.binFolders.length + 1}`;
      const f = { id: uid('bfld'), name: n, collapsed: false };
      this.binFolders.push(f);
      this.renderMediaBin();
      return f;
    };

    tl.deleteBinFolder = function (folderId) {
      this.binFolders = this.binFolders.filter((f) => f.id !== folderId);
      for (const m of this.mediaBin) { if (m.folderId === folderId) m.folderId = null; }
      for (const pc of this.preComps) { if (pc.folderId === folderId) pc.folderId = null; }
      if (this._rootCompFolderId === folderId) this._rootCompFolderId = null;
      this.renderMediaBin();
    };

    tl.moveBinItemToFolder = function (type, id, folderId) {
      if (type === 'media') {
        const m = this.mediaBin.find((x) => x.id === id);
        if (m) m.folderId = folderId || null;
      } else if (type === 'comp') {
        if (id === 'root') this._rootCompFolderId = folderId || null;
        else {
          const pc = this.preComps.find((x) => x.id === id);
          if (pc) pc.folderId = folderId || null;
        }
      }
      this.renderMediaBin();
    };

    tl.renderMediaBin = function () {
      const list = document.getElementById('tl-bin-list');
      const count = document.getElementById('tl-bin-count');
      if (!list) return;

      const comps = this.getAllCompositionsMeta();
      const totalItems = this.mediaBin.length + comps.length;
      if (count) count.textContent = String(totalItems);

      const mediaIcon = (kind) => {
        if (kind === 'video') return 'ph-film-slate';
        if (kind === 'audio') return 'ph-waveform';
        if (kind === 'model3d') return 'ph-cube';
        return 'ph-image';
      };

      const renderCompRow = (c, indent = false) => {
        const isActive = this.activeCompId === c.id;
        const isSel = this.selectedCompIds && this.selectedCompIds.has(c.id);
        return `
          <div class="tl-bin-item chi-bin-row chi-bin-comp ${isActive ? 'active-comp' : ''} ${isSel ? 'selected' : ''} ${indent ? 'in-bin-folder' : ''}" draggable="true" data-bin-comp="${esc(c.id)}" title="${esc(c.name)} · ${c.width}×${c.height} · ${c.fps}fps">
            <span class="chi-bin-swatch comp"></span>
            <i class="ph ph-film-strip chi-bin-ic comp"></i>
            <span class="tl-bin-name">${esc(c.name)}</span>
            <span class="chi-bin-size">${c.width}×${c.height}</span>
            ${!isActive ? `<button type="button" class="tl-bin-add" data-nest-comp="${esc(c.id)}" title="Nest Comp"><i class="ph ph-plus"></i></button>` : `<span class="chi-comp-active-dot"></span>`}
          </div>`;
      };

      const renderMediaRow = (m, indent = false) => {
        const szTxt = m.kind === 'audio' ? fmtShort(m.duration) : `${m.width || 0}×${m.height || 0}`;
        const isSel = m.id === this.selectedMediaId || (this.selectedMediaIds && this.selectedMediaIds.has(m.id));
        return `
          <div class="tl-bin-item chi-bin-row chi-bin-kind-${esc(m.kind)} ${isSel ? 'selected' : ''} ${indent ? 'in-bin-folder' : ''}" draggable="true" data-media-id="${esc(m.id)}" title="${esc(m.name)} · ${szTxt}">
            <span class="chi-bin-swatch ${esc(m.kind)}"></span>
            <i class="ph ${mediaIcon(m.kind)} chi-bin-ic ${esc(m.kind)}"></i>
            <span class="tl-bin-name">${esc(m.name)}</span>
            <span class="chi-bin-size">${szTxt}</span>
            <button type="button" class="tl-bin-add" data-add-media="${esc(m.id)}" title="Add to Timeline"><i class="ph ph-plus"></i></button>
          </div>`;
      };

      let html = `
        <div class="chi-bin-cols">
          <span style="flex:1;">Name</span>
          <span class="chi-bin-col-size">Size</span>
          <span class="chi-bin-col-acts">
            <button type="button" id="chi-bin-new-comp-inline" class="tl-btn icon chi-mini-ic" title="New Composition (Ctrl+Alt+N)"><i class="ph ph-film-strip"></i></button>
            <button type="button" id="chi-bin-new-folder-inline" class="tl-btn icon chi-mini-ic" title="New Folder"><i class="ph ph-folder-plus"></i></button>
            <span class="chi-bin-col-cnt">${totalItems}</span>
          </span>
        </div>
      `;

      // 1. Folders & their contents
      for (const fld of this.binFolders) {
        const fComps = comps.filter((c) => c.folderId === fld.id);
        const fMedia = this.mediaBin.filter((m) => m.folderId === fld.id);
        const fCount = fComps.length + fMedia.length;
        html += `
          <div class="chi-bin-folder chi-bin-row" data-bin-folder="${esc(fld.id)}">
            <i class="ph ${fld.collapsed ? 'ph-caret-right' : 'ph-caret-down'}" style="font-size:9px; opacity:0.75;"></i>
            <span class="chi-bin-swatch folder"></span>
            <i class="ph ${fld.collapsed ? 'ph-folder' : 'ph-folder-open'} chi-bin-ic folder"></i>
            <span class="chi-bin-folder-name" data-rename-bfld="${esc(fld.id)}" title="Double-click to rename">${esc(fld.name)}</span>
            <span class="chi-bin-size">${fCount}</span>
            <button type="button" class="tl-bin-add chi-bfld-del" data-del-bfld="${esc(fld.id)}" title="Delete Folder"><i class="ph ph-x"></i></button>
          </div>`;
        if (!fld.collapsed) {
          html += fComps.map((c) => renderCompRow(c, true)).join('');
          html += fMedia.map((m) => renderMediaRow(m, true)).join('');
        }
      }

      // 2. Root-level Compositions
      const rootComps = comps.filter((c) => !c.folderId || !this.binFolders.some((f) => f.id === c.folderId));
      html += rootComps.map((c) => renderCompRow(c, false)).join('');

      // 3. Root-level Footage
      const rootMedia = this.mediaBin.filter((m) => !m.folderId || !this.binFolders.some((f) => f.id === m.folderId));
      html += rootMedia.map((m) => renderMediaRow(m, false)).join('');

      list.innerHTML = html;

      // Bind inline New Comp & New Folder buttons inside the single compact column header!
      list.querySelector('#chi-bin-new-comp-inline')?.addEventListener('click', (e) => {
        e.stopPropagation();
        e.currentTarget.blur();
        this.createNewComposition();
      });
      list.querySelector('#chi-bin-new-folder-inline')?.addEventListener('click', (e) => {
        e.stopPropagation();
        e.currentTarget.blur();
        this.addBinFolder();
      });

      // Bind Empty drop click
      list.querySelector('#tl-bin-empty-drop')?.addEventListener('click', () => this.importViaDialog());

      // Background click deselects; double-click empty Project Bin opens Import; drop on empty list moves item out of folder
      list.onclick = (e) => {
        if (e.target === list && (this.selectedMediaId || this.selectedMediaIds?.size || this.selectedCompIds?.size)) {
          this.clearBinSelection?.();
        }
      };
      list.ondblclick = (e) => {
        if (e.target.closest('.chi-bin-row, .chi-bin-folder, .chi-bin-cols, button, input')) return;
        e.preventDefault();
        this.importViaDialog();
      };
      list.ondragover = (e) => {
        if (
          e.dataTransfer.types.includes('application/x-chi-bin-items') ||
          e.dataTransfer.types.includes('text/grainrad-media') ||
          e.dataTransfer.types.includes('text/chi-comp')
        ) {
          e.preventDefault();
        }
      };
      list.ondrop = (e) => {
        if (e.target.closest('.chi-bin-folder')) return;
        const activeDrag = this._activeBinDrag;
        this._activeBinDrag = null;
        const multiRaw = e.dataTransfer.getData('application/x-chi-bin-items');
        if (multiRaw) {
          try {
            const payload = JSON.parse(multiRaw);
            if (Array.isArray(payload.mediaIds) || Array.isArray(payload.compIds)) {
              e.preventDefault();
              for (const mid of (payload.mediaIds || [])) this.moveBinItemToFolder('media', mid, null);
              for (const cid of (payload.compIds || [])) this.moveBinItemToFolder('comp', cid, null);
              return;
            }
          } catch {}
        }
        const mid = e.dataTransfer.getData('text/grainrad-media') || (activeDrag?.kind === 'media' ? activeDrag.id : '');
        const cid = e.dataTransfer.getData('text/chi-comp') || (activeDrag?.kind === 'comp' ? activeDrag.id : '');
        if (mid) { e.preventDefault(); this.moveBinItemToFolder('media', mid, null); }
        else if (cid) { e.preventDefault(); this.moveBinItemToFolder('comp', cid, null); }
      };

      // Bind Folder rows (click caret/icon to collapse; double-click folder name to rename reliably!)
      list.querySelectorAll('.chi-bin-folder').forEach((row) => {
        const fid = row.dataset.binFolder;
        const fld = this.binFolders.find((f) => f.id === fid);
        if (!fld) return;
        row.onclick = (e) => {
          if (e.target.closest('.chi-bfld-del, .chi-bin-folder-name') || e.target.tagName === 'INPUT') return;
          fld.collapsed = !fld.collapsed;
          this.renderMediaBin();
        };
        const nameEl = row.querySelector('.chi-bin-folder-name');
        if (nameEl) {
          nameEl.onclick = (e) => e.stopPropagation();
          nameEl.ondblclick = (e) => {
            e.stopPropagation();
            e.preventDefault();
            const span = e.currentTarget;
            const inp = document.createElement('input');
            inp.type = 'text';
            inp.className = 'chi-inline-rename';
            inp.value = fld.name;
            span.replaceWith(inp);
            inp.focus();
            inp.select();
            let done = false;
            const finish = (save) => {
              if (done) return;
              done = true;
              if (save) {
                const next = inp.value.trim();
                if (next) fld.name = next;
              }
              this.renderMediaBin();
            };
            inp.onclick = (ev) => ev.stopPropagation();
            inp.onmousedown = (ev) => ev.stopPropagation();
            inp.onblur = () => finish(true);
            inp.onkeydown = (ke) => {
              ke.stopPropagation();
              if (ke.key === 'Enter') { ke.preventDefault(); finish(true); }
              else if (ke.key === 'Escape') { ke.preventDefault(); finish(false); }
            };
          };
        }
        row.querySelector('.chi-bfld-del')?.addEventListener('click', (e) => {
          e.stopPropagation();
          this.deleteBinFolder(fid);
        });
        row.ondragover = (e) => {
          if (
            e.dataTransfer.types.includes('application/x-chi-bin-items') ||
            e.dataTransfer.types.includes('text/grainrad-media') ||
            e.dataTransfer.types.includes('text/chi-comp')
          ) {
            e.preventDefault();
            row.classList.add('drag-over');
          }
        };
        row.ondragleave = () => row.classList.remove('drag-over');
        row.ondrop = (e) => {
          e.preventDefault();
          e.stopPropagation();
          row.classList.remove('drag-over');
          const activeDrag = this._activeBinDrag;
          this._activeBinDrag = null;
          const multiRaw = e.dataTransfer.getData('application/x-chi-bin-items');
          if (multiRaw) {
            try {
              const payload = JSON.parse(multiRaw);
              if (Array.isArray(payload.mediaIds) || Array.isArray(payload.compIds)) {
                fld.collapsed = false;
                for (const mid of (payload.mediaIds || [])) this.moveBinItemToFolder('media', mid, fid);
                for (const cid of (payload.compIds || [])) this.moveBinItemToFolder('comp', cid, fid);
                return;
              }
            } catch {}
          }
          const mid = e.dataTransfer.getData('text/grainrad-media') || (activeDrag?.kind === 'media' ? activeDrag.id : '');
          const cid = e.dataTransfer.getData('text/chi-comp') || (activeDrag?.kind === 'comp' ? activeDrag.id : '');
          if (mid) { fld.collapsed = false; this.moveBinItemToFolder('media', mid, fid); }
          else if (cid) { fld.collapsed = false; this.moveBinItemToFolder('comp', cid, fid); }
        };
      });

      // Bind Comp rows (Single-click selects comp with Ctrl multi-select; double-click name renames; double-click row opens!)
      list.querySelectorAll('.chi-bin-comp').forEach((row) => {
        const cid = row.dataset.binComp;
        row.onclick = (e) => {
          if (e.target.closest('.tl-bin-add, input')) return;
          e.stopPropagation();
          if (e.target.closest('.tl-bin-name') && this.selectedCompIds?.has(cid) && !e.ctrlKey && !e.metaKey) return;
          document.activeElement?.blur?.();
          this.selectBinComp?.(cid, Boolean(e.ctrlKey || e.metaKey || e.shiftKey));
        };
        row.ondblclick = (e) => {
          if (e.target.closest('.tl-bin-name, input, button')) return;
          if (typeof this.switchActiveComp === 'function') this.switchActiveComp(cid);
          this.renderMediaBin();
        };
        row.querySelector('.tl-bin-name')?.addEventListener('dblclick', (e) => {
          e.stopPropagation();
          e.preventDefault();
          const nameDiv = e.currentTarget;
          const curMeta = this.getAllCompositionsMeta().find((c) => c.id === cid);
          const curName = curMeta?.name || 'Comp';
          const inp = document.createElement('input');
          inp.type = 'text';
          inp.className = 'chi-inline-rename';
          inp.value = curName;
          nameDiv.replaceWith(inp);
          inp.focus();
          inp.select();
          let done = false;
          const commit = (save) => {
            if (done) return;
            done = true;
            const next = inp.value.trim();
            if (save && next && next !== curName) {
              if (cid === 'root') {
                if (this.activeCompId === 'root') this.comp.name = next;
                else if (this._rootCompStash?.comp) this._rootCompStash.comp.name = next;
              } else {
                const pc = (this.preComps || []).find((p) => p.id === cid);
                if (pc) {
                  pc.name = next;
                  if (pc.comp) pc.comp.name = next;
                }
                if (this.activeCompId === cid) this.comp.name = next;
              }
              for (const c of this.clips) {
                if (c.preCompId === cid && c.name === curName) c.name = next;
              }
              this.renderCompTabs?.();
              this.renderTracks();
            }
            this.renderMediaBin();
          };
          inp.onclick = (ev) => ev.stopPropagation();
          inp.onmousedown = (ev) => ev.stopPropagation();
          inp.onblur = () => commit(true);
          inp.onkeydown = (ke) => {
            ke.stopPropagation();
            if (ke.key === 'Enter') { ke.preventDefault(); commit(true); }
            else if (ke.key === 'Escape') { ke.preventDefault(); commit(false); }
          };
        });
        row.ondragstart = (e) => {
          if (e.target.tagName === 'INPUT') { e.preventDefault(); return; }
          try { e.dataTransfer.clearData(); } catch {}
          e.dataTransfer.effectAllowed = 'copyMove';
          e.dataTransfer.setData('text/chi-comp', cid);
          const inSel = this.selectedCompIds?.has?.(cid);
          const mediaIds = inSel ? [...(this.selectedMediaIds || [])] : [];
          const compIds = inSel ? [...(this.selectedCompIds || [])] : [cid];
          this._activeBinDrag = { kind: 'comp', id: cid, mediaIds, compIds };
          e.dataTransfer.setData('application/x-chi-bin-items', JSON.stringify({ mediaIds, compIds }));
        };
        row.ondragend = () => { this._activeBinDrag = null; };
        row.querySelector('[data-nest-comp]')?.addEventListener('click', (e) => {
          e.stopPropagation();
          e.currentTarget.blur();
          this.addCompAsLayer(cid, this.playhead);
        });
        row.oncontextmenu = (e) => {
          e.preventDefault();
          e.stopPropagation();
          this.closeContextMenu?.();
          const selC = this.getPrimarySelectedClip?.();
          const items = [
            { label: 'Open Composition', action: () => this.switchActiveComp?.(cid) },
            { label: 'Composition Settings...', action: () => {
              if (cid !== this.activeCompId) this.switchActiveComp?.(cid);
              this.openCompSettingsModal?.();
            } },
            { label: 'Rename', action: () => {
              const nm = row.querySelector('.tl-bin-name');
              if (nm) nm.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
            } },
            { label: 'Add to Current Timeline', disabled: cid === this.activeCompId, action: () => this.addCompAsLayer(cid, this.playhead) },
            { label: 'Duplicate (Independent Copy)', action: () => this.duplicateComposition?.(cid) },
          ];
          if (selC && selC.kind === 'precomp' && cid !== this.activeCompId && selC.preCompId !== cid) {
            items.push({ label: `Replace "${selC.name}" Source`, action: () => this.replacePrecompLayerSource?.(selC.id, cid) });
          }
          items.push({ sep: true });
          items.push({
            label: 'Delete Composition',
            hint: 'Ctrl+X',
            danger: true,
            action: () => this.deleteComposition?.(cid),
          });
          if (typeof this.showCustomContextMenu === 'function') {
            this.showCustomContextMenu(e.clientX, e.clientY, items);
          } else {
            const menu = document.createElement('div');
            menu.id = 'tl-context-menu';
            menu.className = 'tl-ctx-menu';
            menu.innerHTML = items.map((it, idx) => `<button type="button" class="tl-ctx-item" data-cmi="${idx}" ${it.disabled ? 'disabled style="opacity:0.4;"' : ''}><span>${esc(it.label)}</span></button>`).join('');
            document.body.appendChild(menu);
            menu.style.left = `${Math.round(e.clientX)}px`;
            menu.style.top = `${Math.round(e.clientY)}px`;
            menu.querySelectorAll('[data-cmi]').forEach((b) => {
              b.onclick = (ev) => {
                ev.stopPropagation();
                const it = items[+b.dataset.cmi];
                this.closeContextMenu?.();
                if (it && !it.disabled) it.action();
              };
            });
            this._ctxMenuEl = menu;
            setTimeout(() => window.addEventListener('mousedown', (ev) => { if (!menu.contains(ev.target)) this.closeContextMenu?.(); }, { once: true }), 0);
          }
        };
      });

      // Bind Media rows (Double-click name to rename inline; double-click icon/row to add to timeline!)
      list.querySelectorAll('.tl-bin-add[data-add-media]').forEach((btn) => {
        btn.onclick = (e) => {
          e.stopPropagation();
          e.currentTarget.blur();
          const m = this.mediaBin.find((x) => x.id === btn.dataset.addMedia);
          if (m) this.addClipFromMedia(m, null, this.playhead);
        };
      });
      list.querySelectorAll('.tl-bin-item[data-media-id]').forEach((row) => {
        const mid = row.dataset.mediaId;
        row.onclick = (e) => {
          if (e.target.closest('.tl-bin-add, input')) return;
          e.stopPropagation();
          if (e.target.closest('.tl-bin-name') && this.selectedMediaId === mid && !e.ctrlKey && !e.metaKey) return; // Preserve DOM for double-click rename!
          document.activeElement?.blur?.();
          if (e.ctrlKey || e.metaKey || e.shiftKey) {
            this.toggleBinMediaSelection?.(mid);
          } else {
            this.selectedCompIds?.clear?.();
            this.selectedMediaIds?.clear?.();
            this.selectedMediaIds?.add?.(mid);
            this.selectMediaBinItem(mid);
          }
        };
        row.ondragstart = (e) => {
          if (e.target.tagName === 'INPUT') { e.preventDefault(); return; }
          try { e.dataTransfer.clearData(); } catch {}
          e.dataTransfer.effectAllowed = 'copyMove';
          e.dataTransfer.setData('text/grainrad-media', mid);
          const inSel = this.selectedMediaIds?.has?.(mid);
          const mediaIds = inSel ? [...(this.selectedMediaIds || [])] : [mid];
          const compIds = inSel ? [...(this.selectedCompIds || [])] : [];
          this._activeBinDrag = { kind: 'media', id: mid, mediaIds, compIds };
          e.dataTransfer.setData('application/x-chi-bin-items', JSON.stringify({ mediaIds, compIds }));
        };
        row.ondragend = () => { this._activeBinDrag = null; };
        row.ondblclick = (e) => {
          if (e.target.closest('.tl-bin-name, input, button')) return;
          const m = this.mediaBin.find((x) => x.id === mid);
          if (m) this.addClipFromMedia(m, null, this.playhead);
        };
        row.querySelector('.tl-bin-name')?.addEventListener('dblclick', (e) => {
          e.stopPropagation();
          e.preventDefault();
          const m = this.mediaBin.find((x) => x.id === mid);
          if (!m) return;
          const nameDiv = e.currentTarget;
          const oldName = m.name;
          const inp = document.createElement('input');
          inp.type = 'text';
          inp.className = 'chi-inline-rename';
          inp.value = oldName;
          nameDiv.replaceWith(inp);
          inp.focus();
          inp.select();
          let done = false;
          const commit = (save) => {
            if (done) return;
            done = true;
            const next = inp.value.trim();
            if (save && next && next !== oldName) {
              this.pushUndo();
              m.name = next;
              for (const c of this.clips) {
                if (c.mediaId === mid && c.name === oldName) {
                  c.name = next;
                  const trk = this.tracks.find((t) => t.id === c.trackId);
                  if (trk && trk.name === oldName) trk.name = next;
                }
              }
              this.renderTracks();
              this.renderInspector();
            }
            this.renderMediaBin();
          };
          inp.onclick = (ev) => ev.stopPropagation();
          inp.onmousedown = (ev) => ev.stopPropagation();
          inp.onblur = () => commit(true);
          inp.onkeydown = (ke) => {
            ke.stopPropagation();
            if (ke.key === 'Enter') { ke.preventDefault(); commit(true); }
            else if (ke.key === 'Escape') { ke.preventDefault(); commit(false); }
          };
        });
        row.oncontextmenu = (e) => {
          e.preventDefault();
          e.stopPropagation();
          const m = this.mediaBin.find((x) => x.id === mid);
          if (m) {
            this.selectMediaBinItem(m.id);
            this.openContextMenu(e.clientX, e.clientY, { area: 'bin-item', media: m });
          }
        };
      });
    };

    // ========================================================================
    // 4. Timeline Folders (Group Layers, Collapse/Expand, Visibility, Drop)
    // ========================================================================
    tl.addTimelineFolder = function (name = null) {
      this.pushUndo();
      const count = this.tracks.filter((t) => t.kind === 'folder').length + 1;
      const folder = {
        id: uid('tfld'),
        name: name || `Folder ${count}`,
        kind: 'folder',
        visible: true,
        muted: false,
        solo: false,
        locked: false,
        collapsed: false,
      };

      const selTrackIds = new Set();
      for (const cid of this.selectedClipIds) {
        const c = this.clips.find((x) => x.id === cid);
        if (c) selTrackIds.add(c.trackId);
      }

      if (selTrackIds.size > 0) {
        const firstIdx = this.tracks.findIndex((t) => selTrackIds.has(t.id));
        const grouped = [];
        const rest = [];
        for (const t of this.tracks) {
          if (selTrackIds.has(t.id) && t.kind !== 'folder') {
            t.folderId = folder.id;
            grouped.push(t);
          } else {
            rest.push(t);
          }
        }
        const insertAt = clamp(firstIdx, 0, rest.length);
        rest.splice(insertAt, 0, folder, ...grouped);
        this.tracks = rest;
        this.showToast(`Grouped ${grouped.length} layer${grouped.length > 1 ? 's' : ''} into "${folder.name}"`);
      } else {
        this.tracks.unshift(folder);
        this.showToast(`Added timeline folder "${folder.name}"`);
      }
      this.renderTracks();
      this.requestCompRender();
      return folder;
    };

    // Preserve folder tracks when deleting clips (prevent deleteSelected from deleting empty folders)
    const origDeleteSelected = tl.deleteSelected.bind(tl);
    tl.deleteSelected = function (ripple = false) {
      const folderTracks = this.tracks.filter((t) => t.kind === 'folder').map((t) => ({ trk: t, idx: this.tracks.indexOf(t) }));
      origDeleteSelected(ripple);
      let restored = false;
      for (const f of folderTracks) {
        if (!this.tracks.some((t) => t.id === f.trk.id)) {
          this.tracks.splice(clamp(f.idx, 0, this.tracks.length), 0, f.trk);
          restored = true;
        }
      }
      if (restored) this.renderTracks();
    };

    const origDeleteTrack = tl.deleteTrack.bind(tl);
    tl.deleteTrack = function (trackId) {
      const trk = this.tracks.find((t) => t.id === trackId);
      if (trk && trk.kind === 'folder') {
        for (const t of this.tracks) {
          if (t.folderId === trackId) delete t.folderId;
        }
      }
      origDeleteTrack(trackId);
    };

    // ========================================================================
    // 5. RenderTracks Upgrade: Empty Timeline Grid, Timeline Folders & Double-Click Keyframing!
    // ========================================================================
    const origRenderTracks = tl.renderTracks.bind(tl);
    tl.renderTracks = function (...args) {
      origRenderTracks(...args);

      const list = document.getElementById('tl-tracks-list');
      const inner = document.getElementById('tl-tracks-inner');
      if (!list || !inner) return;

      const padSec = Math.max(12, Math.ceil(260 / Math.max(2, this.pxPerSec)));
      const laneW = Math.max(1400, Math.ceil((this.comp.duration + padSec) * this.pxPerSec));

      // A) Clean Empty Timeline (Zero grid rows or hint text — keeps ONLY the full-height red playhead line!)
      if (this.tracks.length === 0) {
        const wsEl = document.getElementById('grainrad-tl-workspace');
        const hw = wsEl ? (parseInt(getComputedStyle(wsEl).getPropertyValue('--tl-header-w'), 10) || 356) : 356;
        list.innerHTML = `<div class="chi-empty-tl" style="width:${hw + laneW}px;"></div>`;
        this.updatePlayheadVisuals();
        return;
      }

      // B) Enhance Timeline Folder Rows & Collapse / Indent Child Tracks!
      const folderMap = new Map(this.tracks.filter((t) => t.kind === 'folder').map((f) => [f.id, f]));
      const rows = [...list.querySelectorAll('.tl-track-row[data-track-id]')];

      rows.forEach((row) => {
        const tid = row.dataset.trackId;
        const trk = this.tracks.find((t) => t.id === tid);
        if (!trk) return;

        if (trk.kind === 'folder') {
          const childCount = this.tracks.filter((t) => t.folderId === trk.id).length;
          row.classList.add('folder-row');
          const hdr = row.querySelector('.tl-track-header');
          const lane = row.querySelector('.tl-track-lane');
          if (hdr) {
            hdr.innerHTML = `
              <button type="button" class="tl-tbtn ${trk.visible ? 'on' : ''}" data-fld-vis="${esc(trk.id)}" title="Toggle Folder Visibility"><i class="ph ${trk.visible ? 'ph-eye' : 'ph-eye-slash'}"></i></button>
              <button type="button" class="tl-twirl-btn ${trk.collapsed ? '' : 'open'}" data-fld-toggle="${esc(trk.id)}" title="${trk.collapsed ? 'Expand Folder' : 'Collapse Folder'}">
                <i class="ph ${trk.collapsed ? 'ph-caret-right' : 'ph-caret-down'}" style="font-size:11px;"></i>
              </button>
              <i class="ph ${trk.collapsed ? 'ph-folder' : 'ph-folder-open'} chi-tl-fld-ic"></i>
              <span class="tl-track-name chi-tl-fld-name" title="Double-click to rename folder">${esc(trk.name)}</span>
              <span class="chi-tl-fld-cnt">${childCount}</span>
              <div class="tl-track-controls">
                <button type="button" class="tl-tbtn" data-fld-del="${esc(trk.id)}" title="Delete Folder (Keeps Layers)"><i class="ph ph-trash"></i></button>
              </div>`;

            hdr.querySelector('[data-fld-toggle]').onclick = (e) => {
              e.stopPropagation();
              trk.collapsed = !trk.collapsed;
              this.renderTracks();
            };
            hdr.querySelector('[data-fld-vis]').onclick = (e) => {
              e.stopPropagation();
              trk.visible = !trk.visible;
              this.renderTracks();
              this.requestCompRender();
            };
            hdr.querySelector('[data-fld-del]').onclick = (e) => {
              e.stopPropagation();
              this.deleteTrack(trk.id);
            };
            hdr.querySelector('.chi-tl-fld-name').ondblclick = (e) => {
              e.stopPropagation();
              const span = e.currentTarget;
              const inp = document.createElement('input');
              inp.type = 'text';
              inp.className = 'chi-inline-rename';
              inp.value = trk.name;
              span.replaceWith(inp);
              inp.focus(); inp.select();
              const done = () => { trk.name = inp.value.trim() || trk.name; this.renderTracks(); };
              inp.onblur = done;
              inp.onkeydown = (ke) => { if (ke.key === 'Enter') done(); if (ke.key === 'Escape') this.renderTracks(); };
            };
            hdr.onclick = (e) => {
              if (e.target.closest('button, input')) return;
              trk.collapsed = !trk.collapsed;
              this.renderTracks();
            };
          }
          if (lane) {
            lane.innerHTML = `<div class="chi-fld-lane-bar">${esc(trk.name)} (${childCount} layer${childCount === 1 ? '' : 's'})</div>`;
          }
        } else if (trk.folderId && folderMap.has(trk.folderId)) {
          const parentFolder = folderMap.get(trk.folderId);
          row.classList.add('in-folder');
          if (!parentFolder.visible) row.classList.add('muted-track');
          if (parentFolder.collapsed) {
            row.style.display = 'none';
            // Also hide expanded sub-rows belonging to this track
            let sib = row.nextElementSibling;
            while (sib && sib.classList.contains('tl-sub-row')) {
              sib.style.display = 'none';
              sib = sib.nextElementSibling;
            }
          }
        }
      });

      // C) Double-Click Anywhere on Any Property Lane (.tl-sub-lane) to Insert Keyframe Right There!
      list.querySelectorAll('.tl-sub-lane[data-kf-lane-clip][data-kf-lane-prop]').forEach((lane) => {
        lane.ondblclick = (e) => {
          if (e.target.closest('.tl-sub-kf')) return;
          e.preventDefault();
          e.stopPropagation();
          const clipId = lane.dataset.kfLaneClip;
          const prop = lane.dataset.kfLaneProp;
          const clip = this.clips.find((c) => c.id === clipId);
          if (!clip || !prop) return;

          const rect = lane.getBoundingClientRect();
          const zoom = parseFloat(document.documentElement.style.zoom) || 1;
          const relX = (e.clientX - rect.left) / (rect.width / Math.max(1, lane.offsetWidth || rect.width));
          const clickSec = Math.max(0, relX / this.pxPerSec);
          const localT = clamp(+(clickSec - clip.start).toFixed(3), 0, clip.duration);

          this.pushUndo();
          if (!clip.keyframes) clip.keyframes = {};
          this.ensureKeyframeIds(clip);
          const props = this.expandPropGroup ? this.expandPropGroup(clip, prop) : (prop === 'pos' ? ['x', 'y'] : [prop]);
          const nextSel = new Set();
          for (const p of props) {
            const kList = clip.keyframes[p] || (clip.keyframes[p] = []);
            const baseVal = this.getPropBaseValue(clip, p);
            // Evaluate current interpolated value at localT so inserting doesn't jump
            let val = baseVal;
            if (kList.length > 0) {
              if (localT <= kList[0].t) val = kList[0].v;
              else if (localT >= kList[kList.length - 1].t) val = kList[kList.length - 1].v;
              else {
                for (let i = 0; i < kList.length - 1; i++) {
                  const a = kList[i], b = kList[i + 1];
                  if (localT >= a.t && localT <= b.t) {
                    const span = Math.max(1e-6, b.t - a.t);
                    const f = (localT - a.t) / span;
                    val = (typeof a.v === 'number' && typeof b.v === 'number') ? +(a.v + (b.v - a.v) * f).toFixed(3) : a.v;
                    break;
                  }
                }
              }
            }
            const existing = kList.find((k) => Math.abs(k.t - localT) < 0.025);
            if (existing) {
              nextSel.add(`${clip.id}|${p}|${existing.id}`);
            } else {
              const kf = this.makeNewKeyframe(localT, val, this.isHoldProp(clip, p));
              kList.push(kf);
              kList.sort((a, b) => a.t - b.t);
              nextSel.add(`${clip.id}|${p}|${kf.id}`);
            }
          }
          this.selectedKeyframes = nextSel;
          this.renderTracks();
          if (this.fxDrawerOpen) this.renderFxDrawer();
          if (this.aeGraph?.open) this.renderAEGraphEditor?.();
          this.requestCompRender();
          void zoom;
        };
      });
    };

    // ========================================================================
    // 6. Enhanced Context Menus & Top Menus (Folders + Comps + Settings)
    // ========================================================================
    const origOpenCtx = tl.openContextMenu.bind(tl);
    tl.openContextMenu = function (x, y, ctx = {}) {
      origOpenCtx(x, y, ctx);
      const menu = this._ctxMenuEl;
      if (!menu) return;

      const addMenuItem = (label, icon, hint, onClick, prepend = false) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'tl-ctx-item';
        b.innerHTML = `<span style="display:inline-flex; align-items:center; gap:8px;">${icon ? `<i class="ph ${icon}" style="font-size:14px;"></i>` : ''}${esc(label)}</span>${hint ? `<span class="tl-ctx-hint">${esc(hint)}</span>` : ''}`;
        b.onclick = (e) => { e.stopPropagation(); this.closeContextMenu(); onClick(); };
        if (prepend) menu.insertBefore(b, menu.firstChild);
        else menu.appendChild(b);
      };

      if (ctx.area === 'bin') {
        // Keep "Import..." strictly as the FIRST context menu item!
        const firstItem = menu.firstElementChild;
        const insertAfterFirst = (label, icon, hint, onClick) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'tl-ctx-item';
          b.innerHTML = `<span style="display:inline-flex; align-items:center; gap:8px;">${icon ? `<i class="ph ${icon}" style="font-size:14px;"></i>` : ''}${esc(label)}</span>${hint ? `<span class="tl-ctx-hint">${esc(hint)}</span>` : ''}`;
          b.onclick = (e) => { e.stopPropagation(); this.closeContextMenu(); onClick(); };
          if (firstItem && firstItem.nextSibling) menu.insertBefore(b, firstItem.nextSibling);
          else menu.appendChild(b);
        };
        insertAfterFirst('New Folder', 'ph-folder-plus', '', () => this.addBinFolder());
        insertAfterFirst('New Composition...', 'ph-film-strip', 'Ctrl+Alt+N', () => this.createNewComposition());
      } else if (ctx.area === 'bin-item' && ctx.media && this.binFolders.length > 0) {
        const sep = document.createElement('div');
        sep.className = 'tl-ctx-sep';
        menu.appendChild(sep);
        for (const f of this.binFolders) {
          addMenuItem(`Move to "${f.name}"`, 'ph-folder', '', () => this.moveBinItemToFolder('media', ctx.media.id, f.id));
        }
        if (ctx.media.folderId) {
          addMenuItem('Move to Root', 'ph-folder-open', '', () => this.moveBinItemToFolder('media', ctx.media.id, null));
        }
      } else if (ctx.area === 'clip' || ctx.area === 'lane' || ctx.area === 'timeline') {
        const sep = document.createElement('div');
        sep.className = 'tl-ctx-sep';
        menu.appendChild(sep);
        addMenuItem('Group into Folder', 'ph-folder-plus', '', () => this.addTimelineFolder());
        const targetClip = ctx.clip || this.getPrimarySelectedClip();
        const targetTrk = targetClip ? this.tracks.find((t) => t.id === targetClip.trackId) : null;
        if (targetTrk && targetTrk.kind !== 'folder') {
          const tlFolders = this.tracks.filter((t) => t.kind === 'folder');
          for (const f of tlFolders) {
            if (targetTrk.folderId !== f.id) {
              addMenuItem(`Move into "${f.name}"`, 'ph-folder', '', () => {
                this.pushUndo();
                targetTrk.folderId = f.id;
                f.collapsed = false;
                // Move track right below folder
                const ti = this.tracks.indexOf(targetTrk);
                if (ti !== -1) this.tracks.splice(ti, 1);
                const fi = this.tracks.indexOf(f);
                this.tracks.splice(fi + 1, 0, targetTrk);
                this.renderTracks();
                this.requestCompRender();
              });
            }
          }
          if (targetTrk.folderId) {
            addMenuItem('Remove from Folder', 'ph-folder-open', '', () => {
              this.pushUndo();
              delete targetTrk.folderId;
              this.renderTracks();
              this.requestCompRender();
            });
          }
        }
      }

      // Always re-clamp menu inside viewport bounds AFTER appending items so it NEVER clips off-screen!
      const zoom = parseFloat(document.documentElement.style.zoom) || 1;
      const vw = window.innerWidth / zoom;
      const vh = window.innerHeight / zoom;
      const mw = menu.offsetWidth || 210;
      const mh = Math.min(menu.offsetHeight || 220, vh - 16);
      menu.style.left = `${Math.round(clamp(x / zoom, 6, Math.max(6, vw - mw - 8)))}px`;
      menu.style.top = `${Math.round(clamp(y / zoom, 6, Math.max(6, vh - mh - 8)))}px`;
    };

    const origOpenTop = tl.openTopBarMenu.bind(tl);
    tl.openTopBarMenu = function (which, anchorBtn) {
      origOpenTop(which, anchorBtn);
      const menu = this._ctxMenuEl;
      if (!menu) return;
      if (which === 'layer') {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'tl-ctx-item';
        b.innerHTML = `<span style="display:inline-flex; align-items:center; gap:8px;"><i class="ph ph-folder-plus" style="font-size:14px;"></i>New Folder</span>`;
        b.onclick = (e) => { e.stopPropagation(); this.closeContextMenu(); this.addTimelineFolder(); };
        menu.appendChild(b);
      } else if (which === 'comp') {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'tl-ctx-item';
        b.innerHTML = `<span style="display:inline-flex; align-items:center; gap:8px;"><i class="ph ph-film-strip" style="font-size:14px;"></i>New Composition...</span><span class="tl-ctx-hint">Ctrl+Alt+N</span>`;
        b.onclick = (e) => { e.stopPropagation(); this.closeContextMenu(); this.createNewComposition(); };
        menu.insertBefore(b, menu.firstChild);
      } else if (which === 'view') {
        menu.querySelectorAll('.tl-ctx-item').forEach((btn) => {
          if (btn.textContent.includes('Flow Curve Launcher')) btn.firstElementChild.textContent = 'Graph Panel';
          if (btn.textContent.includes('AE Graph Editor')) btn.firstElementChild.textContent = 'Graph Editor';
        });
      }
    };

    // ========================================================================
    // 7. Wire Buttons, Drag-Drop Comps onto Timeline, Shortcuts & Serialization
    // ========================================================================
    const wireUpgradeButtons = () => {
      const setBtn = document.getElementById('chi-btn-settings');
      if (setBtn) setBtn.onclick = (e) => { e.currentTarget.blur(); tl.openSettingsModal('appearance'); };

      const newCompBtn = document.getElementById('chi-bin-new-comp');
      if (newCompBtn) newCompBtn.onclick = (e) => { e.currentTarget.blur(); tl.createNewComposition(); };

      const newBinFldBtn = document.getElementById('chi-bin-new-folder');
      if (newBinFldBtn) newBinFldBtn.onclick = (e) => { e.currentTarget.blur(); tl.addBinFolder(); };

      const newTlFldBtn = document.getElementById('chi-tl-new-folder');
      if (newTlFldBtn) newTlFldBtn.onclick = (e) => { e.currentTarget.blur(); tl.addTimelineFolder(); };

      // Note: Media & Comp drag-and-drop onto #tl-tracks-scroll / .tl-track-lane is handled centrally
      // in timeline-studio.js (scroll.ondrop + lane.ondrop) so each drop inserts exactly one clip at exact cursor time!
    };

    // Media Bin Comp & Multi-Item Selection + Clean Comp Deletion
    tl.selectedCompIds = new Set();
    tl.selectedMediaIds = new Set();

    tl.clearBinSelection = function () {
      this.selectedCompIds.clear();
      this.selectedMediaIds.clear();
      this.selectedMediaId = null;
      this.renderMediaBin();
    };

    tl.hasSelectedBinItems = function () {
      return (this.selectedCompIds && this.selectedCompIds.size > 0)
        || (this.selectedMediaIds && this.selectedMediaIds.size > 0)
        || Boolean(this.selectedMediaId);
    };

    tl.selectBinComp = function (compId, additive = false) {
      if (!additive) {
        this.selectedCompIds.clear();
        this.selectedMediaIds.clear();
        this.selectedMediaId = null;
      }
      if (additive && this.selectedCompIds.has(compId)) {
        this.selectedCompIds.delete(compId);
      } else if (compId) {
        this.selectedCompIds.add(compId);
      }
      if (this.selectedCompIds.size > 0) {
        this.selectedClipIds.clear();
        this.selectedMaskRef = null;
        this.selectedKeyframes.clear();
      }
      this.renderMediaBin();
      this.renderTracks();
      this.renderInspector();
      if (this.fxDrawerOpen) this.renderFxDrawer();
      this.updateMonitorGizmo();
    };

    tl.toggleBinMediaSelection = function (mediaId) {
      if (this.selectedMediaIds.has(mediaId)) {
        this.selectedMediaIds.delete(mediaId);
        if (this.selectedMediaId === mediaId) {
          this.selectedMediaId = Array.from(this.selectedMediaIds)[0] || null;
        }
      } else {
        this.selectedMediaIds.add(mediaId);
        this.selectedMediaId = mediaId;
      }
      if (this.selectedMediaIds.size > 0) {
        this.selectedClipIds.clear();
        this.selectedMaskRef = null;
        this.selectedKeyframes.clear();
      }
      this.renderMediaBin();
      this.renderTracks();
    };

    tl.deleteComposition = function (compId, silent = false) {
      const all = this.getAllCompositionsMeta();
      const targetMeta = all.find((c) => c.id === compId);
      if (!targetMeta) return false;
      if (all.length <= 1) {
        // Allow deleting Comp 1 even when it's the sole composition!
        this.pushUndo();
        this.pause?.();
        this._noRootComp = true;
        this.activeCompId = 'root';
        this._rootCompStash = null;
        this.tracks = [];
        this.clips = [];
        this.markers = [];
        this.preComps = [];
        this.selectedClipIds?.clear?.();
        this.selectedCompIds?.clear?.();
        this.openCompTabIds = [];
        this.renderAll();
        this.renderMediaBin?.();
        this.renderCompTabs?.();
        this.requestCompRender();
        if (!silent) this.showToast(`Deleted "${targetMeta.name}"`);
        return true;
      }
      this.pushUndo();

      const cloneData = (v) => JSON.parse(JSON.stringify(v));
      const purgeNested = (clipsArr, tracksArr) => {
        if (!Array.isArray(clipsArr)) return;
        const removedTrackIds = new Set();
        for (let i = clipsArr.length - 1; i >= 0; i--) {
          if (clipsArr[i].kind === 'precomp' && clipsArr[i].preCompId === compId) {
            removedTrackIds.add(clipsArr[i].trackId);
            clipsArr.splice(i, 1);
          }
        }
        if (Array.isArray(tracksArr)) {
          for (let i = tracksArr.length - 1; i >= 0; i--) {
            const tid = tracksArr[i].id;
            if (removedTrackIds.has(tid) && !clipsArr.some((c) => c.trackId === tid)) {
              tracksArr.splice(i, 1);
            }
          }
        }
      };

      if (compId === 'root') {
        const nextPc = (this.preComps || []).shift();
        if (!nextPc) return false;
        const promotedId = nextPc.id;
        if (this.activeCompId === promotedId) {
          this.activeCompId = 'root';
          this._rootCompStash = null;
          this._rootCompFolderId = nextPc.folderId || null;
        } else {
          this.comp = cloneData(nextPc.comp);
          this.tracks = cloneData(nextPc.tracks || []);
          this.clips = cloneData(nextPc.clips || []);
          this.markers = cloneData(nextPc.markers || []);
          this.activeCompId = 'root';
          this._rootCompStash = null;
          this._rootCompFolderId = nextPc.folderId || null;
        }
        const remap = (arr) => {
          if (!Array.isArray(arr)) return;
          for (const c of arr) if (c.kind === 'precomp' && c.preCompId === promotedId) c.preCompId = 'root';
        };
        remap(this.clips);
        for (const pc of this.preComps) remap(pc.clips);
        if (Array.isArray(this.openCompTabs)) {
          this.openCompTabs = [...new Set(this.openCompTabs.map((id) => (id === promotedId ? 'root' : id)))];
        }
      } else {
        if (this.activeCompId === compId) {
          const fallback = all.find((c) => c.id !== compId)?.id || 'root';
          if (typeof this.switchActiveComp === 'function') this.switchActiveComp(fallback);
        }
        this.preComps = (this.preComps || []).filter((p) => p.id !== compId);
        if (Array.isArray(this.openCompTabs)) {
          this.openCompTabs = this.openCompTabs.filter((id) => id !== compId);
        }
      }

      purgeNested(this.clips, this.tracks);
      if (this._rootCompStash) purgeNested(this._rootCompStash.clips, this._rootCompStash.tracks);
      for (const pc of (this.preComps || [])) purgeNested(pc.clips, pc.tracks);

      this.selectedCompIds.delete(compId);
      this.renderCompTabs?.();
      this.renderMediaBin();
      this.renderTracks();
      this.renderInspector();
      this.requestCompRender();
      if (!silent) this.showToast(`Deleted "${targetMeta.name}"`);
      return true;
    };

    tl.deleteSelectedBinItems = function () {
      const mIds = new Set(this.selectedMediaIds || []);
      if (this.selectedMediaId) mIds.add(this.selectedMediaId);
      const cIds = Array.from(this.selectedCompIds || []);
      let deleted = 0;
      for (const mid of mIds) {
        if (this.mediaBin.some((m) => m.id === mid)) {
          this.removeMediaFromBin(mid);
          deleted++;
        }
      }
      for (const cid of cIds) {
        if (this.deleteComposition(cid, true)) deleted++;
      }
      this.selectedMediaIds.clear();
      this.selectedCompIds.clear();
      this.selectedMediaId = null;
      this.renderMediaBin();
      if (deleted > 0) this.showToast(`Deleted ${deleted} item${deleted > 1 ? 's' : ''}`);
      else if (cIds.length > 0) this.showToast('Cannot delete the last composition');
    };

    // Persist binFolders & mediaBin folderId in .chi files
    const origSerialize = tl.serializeProject.bind(tl);
    tl.serializeProject = function () {
      const parsed = JSON.parse(origSerialize());
      parsed.binFolders = this.binFolders || [];
      parsed.rootCompFolderId = this._rootCompFolderId || null;
      if (Array.isArray(parsed.mediaBin)) {
        for (const pm of parsed.mediaBin) {
          const live = this.mediaBin.find((m) => m.id === pm.id);
          if (live && live.folderId) pm.folderId = live.folderId;
        }
      }
      return JSON.stringify(parsed, null, 2);
    };

    const origLoadJson = tl.loadProjectJson.bind(tl);
    tl.loadProjectJson = async function (jsonStr) {
      await origLoadJson(jsonStr);
      try {
        const parsed = JSON.parse(jsonStr);
        this.binFolders = Array.isArray(parsed.binFolders) ? parsed.binFolders : [];
        this._rootCompFolderId = parsed.rootCompFolderId || null;
        this.renderMediaBin();
        this.renderTracks();
        this.refreshHistoryPanel?.();
      } catch {}
    };

    const origNewProj = tl.newProject.bind(tl);
    tl.newProject = function () {
      this.binFolders = [];
      this.preComps = [];
      this.activeCompId = 'root';
      this.openCompTabIds = ['root'];
      this._rootCompStash = null;
      this._rootCompFolderId = null;
      origNewProj();
      this.renderCompTabs?.();
      this.refreshHistoryPanel?.();
    };

    // Keyboard shortcuts: Ctrl+, (Settings), Ctrl+Alt+N (New Composition), Escape closes Settings/NewComp
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.getElementById('chi-settings-modal-bg')?.remove();
        document.getElementById('chi-new-comp-bg')?.remove();
        return;
      }
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key === ',') {
        e.preventDefault();
        tl.openSettingsModal('appearance');
      } else if (mod && e.altKey && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        tl.createNewComposition();
      }
    });

    // Apply saved settings, viewport grids & wire up immediately!
    tl.applyChiSettings();
    installBetterViewportGrids();
    wireUpgradeButtons();
    setTimeout(() => { wireUpgradeButtons(); installBetterViewportGrids(); }, 500);
    tl.renderMediaBin();
    tl.renderTracks();
    tl.renderCompTabs?.();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', installStudioUpgrade);
  else installStudioUpgrade();
  window.__installChiStudioUpgrade = installStudioUpgrade;
})();
