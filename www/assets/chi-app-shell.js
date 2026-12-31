/* ============================================================================
   chi-app-shell.js
   Desktop App Shell Enhancements:
   1. Optional Launch Opening Animation (Chi #3446c5 splash, chi_splash_enabled)
   2. Frameless Window Drag Fix (zoomed / unmaximized native IPC drag fallback)
   3. Save / Discard Prompt on App Close (unsaved changes guard)
   4. Double Import File Dialog Fix (in-flight lock + no fallback on cancel)
   5. Persistent Recent Projects API Sync + File -> Open Recent Submenu
   6. Minimal Top-Right "Project saved" Notification Pill (save-only)
   7. Expanded After Effects-Grade Export Pipeline & Simplified Export UI
   ============================================================================ */
(function () {
  'use strict';

  const SPLASH_KEY = 'chi_splash_enabled';
  const EXPORT_PREFS_KEY = 'chi_export_prefs_v1';

  const esc = (s) => String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  const CHI_GLYPH_SVG = `
    <svg viewBox="0 0 354.07 342.94" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path fill="#ffffff" d="M27.67,69.09h71.6l101.91,102.31,46.7-28.1c30.6-18.6-67.61-52.31-71.71-76.01-1.7-10.2,12.8-24.5,22.7-31.8L244.77.39l.8,1.8c-12.4,10.2-22.3,16.8-20.3,28.9,4.5,30.3,78.48,42.48,83.48,74.28,2.9,18.6-20.7,26.7-56.3,48.2l-43.4,25.9,144.42,145.32h-72.8l-116.72-118.32-79.8,47.9c-13.9,8.51-18.36,16.18-16.36,22.48,5.8,17.5,64.38-25.47,137.18-17.07l-38.9,82.9h-2.5c-12.41-142.69-89.4-8-134-8s-39.99-35.39,25.41-74.89l100.9-61L27.67,69.09h0Z"/>
    </svg>
  `;

  function getSavedThemeBg() {
    try {
      const cfg = window.chiNative?.getSettingsSync?.();
      const t = cfg?.theme || document.body?.dataset?.chiTheme || localStorage.getItem('chi_theme') || 'white';
      if (t === 'dark') return '#0a0a0a';
      if (t === 'gray') return '#1e2024';
    } catch {}
    return '#3446c5';
  }

  function isSplashEnabled() {
    if (location.search.includes('noSplash=1')) return false;
    try {
      const cfg = window.chiNative?.getSettingsSync?.();
      if (cfg && typeof cfg.splashEnabled === 'boolean') return cfg.splashEnabled;
      const v = localStorage.getItem(SPLASH_KEY);
      if (v === null) {
        if (location.search.includes('nativeSplash=1')) return true;
        localStorage.setItem(SPLASH_KEY, 'true');
        return true;
      }
      return v !== 'false';
    } catch {
      return true;
    }
  }

  function setSplashEnabled(enabled) {
    try {
      localStorage.setItem(SPLASH_KEY, enabled ? 'true' : 'false');
    } catch {}
    try { window.chiNative?.setSplashEnabled?.(!!enabled); } catch {}
  }

  // ==========================================================================
  // 1. Inject Shell Styles (Splash, Save Pill, Drag Mode, Close & Export UI)
  // ==========================================================================
  function injectShellStyles() {
    if (document.getElementById('chi-app-shell-styles')) return;
    const style = document.createElement('style');
    style.id = 'chi-app-shell-styles';
    style.textContent = `
      /* Launch Opening Animation (2.0s Live SVG Portal Zoom-Through Splash) */
      #chi-launch-splash {
        position: fixed !important;
        inset: 0 !important;
        z-index: 2100000 !important;
        background: #3446c5;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        overflow: hidden !important;
        pointer-events: none !important;
        opacity: 1;
      }
      #chi-launch-splash.chi-portal-active {
        background: #3446c5 !important;
      }
      #chi-launch-splash .chi-gpu-glyph {
        position: absolute;
        left: 50%;
        top: 50%;
        width: 512px;
        height: 512px;
        transform-origin: 50% 50%;
        will-change: transform, opacity;
        pointer-events: none;
      }
      #chi-launch-splash .chi-gpu-glyph svg {
        width: 100%;
        height: 100%;
        display: block;
      }
      #chi-launch-splash .chi-splash-mark {
        position: relative;
        width: 112px;
        height: 112px;
        display: flex;
        align-items: center;
        justify-content: center;
        transform: scale(1);
        transform-origin: 50% 50%;
        opacity: 0;
        will-change: transform, opacity;
      }
      #chi-launch-splash .chi-splash-mark svg {
        width: 100%;
        height: 100%;
        display: block;
      }
      #chi-launch-splash #chi-splash-portal-svg {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        display: block;
        pointer-events: none;
      }


      /* Minimal Square Save Notification (Matches regular .chi-toast style & position) */
      #chi-save-pill {
        position: fixed;
        right: 18px;
        bottom: 18px;
        z-index: 1000025;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 8px 14px;
        border-radius: 0;
        background: var(--tl-panel, #141920);
        border: 1px solid var(--chi-accent, #3446c5);
        color: var(--tl-text-bright, #e8f4ff);
        font-family: 'Geist', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        font-size: 11px;
        font-weight: 500;
        letter-spacing: 0;
        box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45);
        pointer-events: none;
        opacity: 0;
        transform: translateY(6px);
        transition: opacity 160ms ease, transform 160ms ease;
      }
      #chi-save-pill.show {
        opacity: 1;
        transform: translateY(0);
      }
      #chi-save-pill .chi-save-dot {
        display: none;
      }
      body[data-chi-theme="white"] #chi-save-pill {
        background: #ffffff;
        color: #111827;
        box-shadow: 0 10px 28px rgba(15, 23, 42, 0.18);
      }
      body[data-chi-theme="gray"] #chi-save-pill {
        background: #23262c;
        color: #f0f2f5;
      }

      /* Frameless Window Bar Drag Support (Empty right/left areas draggable + IPC drag mode) */
      .tl-topbar.chi-builtin-titlebar .chi-wb-right.titlebar-nodrag,
      .chi-window-bar .chi-wb-right.titlebar-nodrag {
        -webkit-app-region: drag !important;
      }
      .tl-topbar.chi-builtin-titlebar .chi-wb-right > *,
      .tl-topbar.chi-builtin-titlebar .chi-menubar,
      .tl-topbar.chi-builtin-titlebar .chi-menubar *,
      .tl-topbar.chi-builtin-titlebar .chi-proj-tabs,
      .tl-topbar.chi-builtin-titlebar .chi-proj-tabs *,
      .tl-topbar.chi-builtin-titlebar .chi-tools-bar,
      .tl-topbar.chi-builtin-titlebar .chi-tools-bar *,
      .tl-topbar.chi-builtin-titlebar #chi-title-project,
      .chi-window-bar .chi-wb-right > * {
        -webkit-app-region: no-drag !important;
      }
      .tl-topbar.chi-builtin-titlebar.chi-ipc-drag-mode,
      .tl-topbar.chi-builtin-titlebar.chi-ipc-drag-mode *,
      .tl-topbar.chi-builtin-titlebar.chi-ipc-drag-mode .chi-wb-left,
      .tl-topbar.chi-builtin-titlebar.chi-ipc-drag-mode .chi-wb-right,
      .tl-topbar.chi-builtin-titlebar.chi-ipc-drag-mode .chi-wb-right.titlebar-nodrag,
      .chi-window-bar.chi-ipc-drag-mode,
      .chi-window-bar.chi-ipc-drag-mode * {
        -webkit-app-region: no-drag !important;
      }

      /* Clean Minimal Export Modal */
      .chi-exp-modal {
        width: 430px;
        max-width: 94vw;
      }
      .chi-exp-modal .tl-modal-body {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .chi-exp-modal .tl-modal-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
      }
      .chi-exp-modal .tl-modal-row label {
        font-size: 11px;
        font-weight: 500;
        color: var(--tl-text-dim, #9aa0aa);
        min-width: 78px;
        flex-shrink: 0;
      }
      .chi-exp-modal .tl-select {
        flex: 1;
        max-width: 270px;
        height: 28px;
        font-size: 11.5px;
      }
      .chi-exp-modal .chi-exp-meta {
        flex: 1;
        max-width: 270px;
        font-family: 'Geist Mono', ui-monospace, Consolas, monospace;
        font-size: 11px;
        color: var(--tl-text-bright, #e8eaef);
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .chi-exp-modal .chi-exp-badge {
        font-size: 10px;
        padding: 1px 5px;
        border-radius: 3px;
        background: rgba(var(--chi-accent-rgb, 52, 70, 197), 0.14);
        color: var(--chi-accent, #3446c5);
      }
      .chi-exp-modal .tl-modal-row.is-disabled {
        opacity: 0.45;
      }

      /* Clean Minimal Unsaved Changes Close Modal */
      .chi-close-modal {
        width: 360px;
        max-width: 92vw;
      }
      .chi-close-modal .chi-close-msg {
        font-size: 12.5px;
        line-height: 1.45;
        color: var(--tl-text-bright, #e8eaef);
        padding: 4px 0 2px;
      }
      .chi-close-modal .chi-close-sub {
        font-size: 11px;
        color: var(--tl-text-dim, #8d939e);
        margin-top: 4px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .chi-close-modal .tl-modal-footer {
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .chi-close-modal .tl-btn.danger-ghost {
        color: #e05252;
        border-color: rgba(224, 82, 82, 0.35);
      }
      .chi-close-modal .tl-btn.danger-ghost:hover {
        background: rgba(224, 82, 82, 0.12);
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  // ==========================================================================
  // 2. Launch Opening Animation (Background-Load -> 1.5s Ultra Ease-In Whip & Smooth Fade)
  // ==========================================================================
  const SPLASH_TOTAL_MS = 1500;
  let splashPlayed = false;
  let splashActive = false;
  let splashTimers = [];
  let splashUiPayload = null;
  let appReadySignaled = false;
  let splashBeginUnsub = null;

  let splashRafId = 0;

  function clearSplashTimers() {
    for (const id of splashTimers) clearTimeout(id);
    splashTimers = [];
    if (splashRafId) { try { cancelAnimationFrame(splashRafId); } catch {} splashRafId = 0; }
  }

  function syncWindowThemeOverlay(themeOverride = null) {
    try {
      const tl = window.__chi || window.__grainrad_timeline;
      let theme = themeOverride;
      let zoomFactor = 1;
      if (!theme) {
        if (tl && tl.chiSettings) {
          theme = tl.chiSettings.theme || 'white';
          zoomFactor = (parseInt(tl.chiSettings.uiScale, 10) || 100) / 100;
        } else {
          const raw = JSON.parse(localStorage.getItem('chi_settings_v1') || '{}');
          theme = ['dark', 'gray', 'white'].includes(raw.theme) ? raw.theme : 'white';
          zoomFactor = (parseInt(raw.uiScale, 10) || 100) / 100;
        }
      }
      fetch('/api/window/theme', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ theme, height: Math.round(32 * zoomFactor) }),
      }).catch(() => {});
    } catch {}
  }

  function clearEarlySplashBg() {
    try {
      document.documentElement.classList.remove('chi-splash-active', 'chi-splash-loading', 'chi-splashing');
      document.body?.classList.remove('chi-splash-active', 'chi-splash-loading', 'chi-splashing');
      document.documentElement.style.background = '';
      document.documentElement.style.backgroundColor = '';
      if (document.body) {
        document.body.style.background = '';
        document.body.style.backgroundColor = '';
      }
      document.getElementById('chi-early-splash-style')?.remove();
      document.querySelectorAll('style[id*="splash"]').forEach((st) => {
        if (st.id !== 'chi-app-shell-styles') st.remove();
      });
    } catch {}
  }

  function finishSplashImmediately() {
    clearSplashTimers();
    if (splashBeginUnsub) { try { splashBeginUnsub(); } catch {} splashBeginUnsub = null; }
    splashActive = false;
    if (window.__chiAppShell) window.__chiAppShell.splashActive = false;
    document.getElementById('chi-launch-splash')?.remove();
    clearEarlySplashBg();
    try { window.chiNative?.signalSplashDone?.(); } catch {}
    syncWindowThemeOverlay();
  }

  function waitForAppLoadedInBackground(cb) {
    const start = performance.now();
    const check = () => {
      const appReady = Boolean(
        (window.__chi || window.__grainrad_timeline) &&
        document.getElementById('tl-workspace') &&
        document.readyState !== 'loading'
      );
      if (appReady || (performance.now() - start) >= 3600) {
        // Let 2 animation frames paint solid #3446c5 before revealing window so there is ZERO white frame!
        requestAnimationFrame(() => requestAnimationFrame(cb));
        return;
      }
      setTimeout(check, 35);
    };
    check();
  }

  function playSplash(force = false) {
    const hasNativeSplash = !force && location.search.includes('nativeSplash=1');
    const isNoSplash = !force && location.search.includes('noSplash=1');
    const enabled = force || isSplashEnabled();
    if (isNoSplash) {
      splashPlayed = true;
      splashActive = false;
      try { localStorage.setItem(SPLASH_KEY, 'false'); } catch {}
      document.getElementById('chi-launch-splash')?.remove();
      clearEarlySplashBg();
      waitForAppLoadedInBackground(() => {
        if (!appReadySignaled) {
          appReadySignaled = true;
          try { window.chiNative?.signalAppReadyForSplash?.({ splashEnabled: false }); } catch {}
        }
        syncWindowThemeOverlay();
      });
      return false;
    }
    if (hasNativeSplash) {
      // Dedicated frameless transparent native splashWindow holds still blue+white logo until Chi finishes loading!
      splashPlayed = true;
      splashActive = false;
      clearEarlySplashBg();
      waitForAppLoadedInBackground(() => {
        waitForQuietMainThread(() => {
          if (!appReadySignaled) {
            appReadySignaled = true;
            try { window.chiNative?.signalAppReadyForSplash?.({ splashEnabled: true, nativeSplash: true }); } catch {}
          }
        });
      });
      return true;
    }
    // Sync main-process splash preference only when not in nativeSplash boot
    // (Settings UI also persists immediately via both IPC and POST /api/window/splash)
    if (!force) {
      try { window.chiNative?.setSplashEnabled?.(enabled); } catch {}
    }
    if (!enabled) {
      waitForAppLoadedInBackground(() => {
        finishSplashImmediately();
        if (!appReadySignaled) {
          appReadySignaled = true;
          try { window.chiNative?.signalAppReadyForSplash?.({ splashEnabled: false }); } catch {}
        }
      });
      return false;
    }
    if (!force && splashPlayed) return false;
    splashPlayed = true;
    splashActive = true;
    if (window.__chiAppShell) window.__chiAppShell.splashActive = true;
    injectShellStyles();
    syncWindowThemeOverlay('splash');

    const bgCol = getSavedThemeBg();
    const ensureOverlay = () => {
      let overlay = document.getElementById('chi-launch-splash');
      if (force && overlay) {
        overlay.remove();
        overlay = null;
      }
      if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'chi-launch-splash';
        overlay.style.background = bgCol;
        overlay.innerHTML = `<div class="chi-splash-mark">${CHI_GLYPH_SVG}</div>`;
        (document.body || document.documentElement).appendChild(overlay);
      } else {
        overlay.style.background = bgCol;
        overlay.classList.remove('chi-splash-out', 'chi-splash-anim');
        overlay.style.opacity = '';
        overlay.style.transition = '';
        let mark = overlay.querySelector('.chi-splash-mark');
        if (!mark) {
          const existingGraphic = overlay.querySelector('svg, img');
          mark = document.createElement('div');
          mark.className = 'chi-splash-mark';
          if (existingGraphic) {
            existingGraphic.removeAttribute('style');
            mark.appendChild(existingGraphic);
            overlay.innerHTML = '';
            overlay.appendChild(mark);
          } else {
            overlay.innerHTML = `<div class="chi-splash-mark">${CHI_GLYPH_SVG}</div>`;
          }
        }
      }
      return overlay;
    };

    const CHI_GLYPH_PATH = 'M27.67,69.09h71.6l101.91,102.31,46.7-28.1c30.6-18.6-67.61-52.31-71.71-76.01-1.7-10.2,12.8-24.5,22.7-31.8L244.77.39l.8,1.8c-12.4,10.2-22.3,16.8-20.3,28.9,4.5,30.3,78.48,42.48,83.48,74.28,2.9,18.6-20.7,26.7-56.3,48.2l-43.4,25.9,144.42,145.32h-72.8l-116.72-118.32-79.8,47.9c-13.9,8.51-18.36,16.18-16.36,22.48,5.8,17.5,64.38-25.47,137.18-17.07l-38.9,82.9h-2.5c-12.41-142.69-89.4-8-134-8s-39.99-35.39,25.41-74.89l100.9-61L27.67,69.09h0Z';
    const BASE_ICON_PX = 104;
    const BASE_SCALE = BASE_ICON_PX / 342.94;

    const mountPortalGpu = (overlay) => {
      // Pure GPU-composited white glyph centered directly on v3 transparent icon center (177.035, 171.47)
      overlay.classList.add('chi-portal-active');
      overlay.style.background = bgCol;
      overlay.innerHTML = `
        <div id="chi-glyph-g" class="chi-gpu-glyph" style="opacity:0; transform:translate3d(-50%,-50%,0) scale(${BASE_SCALE.toFixed(6)});">
          <svg viewBox="0 0 354.07 342.94" width="354.07" height="342.94" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path fill="#ffffff" d="${CHI_GLYPH_PATH}"/>
          </svg>
        </div>
      `;
      return {
        glyphEl: overlay.querySelector('#chi-glyph-g'),
      };
    };

    const runAnimationNow = () => {
      if (!force && !isSplashEnabled()) {
        finishSplashImmediately();
        return;
      }
      clearSplashTimers();
      if (splashBeginUnsub) { try { splashBeginUnsub(); } catch {} splashBeginUnsub = null; }
      const overlay = ensureOverlay();
      overlay.style.opacity = '1';
      const { glyphEl } = mountPortalGpu(overlay);

      // Compute exact scale needed so the white diagonal '\' covers 100% of all 4 viewport corners
      const vw = Math.max(320, window.innerWidth);
      const vh = Math.max(240, window.innerHeight);
      const diagPx = Math.hypot(vw, vh);
      const FULL_SCALE = Math.max(300, Math.ceil((diagPx / 7.5) * 1.25));
      const TOTAL_MS = SPLASH_TOTAL_MS; // 1500ms
      const startTime = performance.now();
      let bgCleared = false;
      let themeUnlocked = false;

      const step = (now) => {
        const elapsed = Math.max(0, now - startTime);
        const t = Math.min(1, elapsed / TOTAL_MS);

        // 0.00 -> 0.12 (0..180ms): clean white icon fade-in
        // 0.00 -> 0.80 (0..1200ms): Ultra slow start -> instant smooth whip (0.02*p^2 + 0.98*p^10)
        //   Stays nearly still early, builds slight smooth drift, then rockets across the screen!
        // 0.80 -> 1.00 (1200..1500ms): smooth 300ms ease-out cross-fade from pure white into live Chi UI
        let glyphOpacity = 1;
        if (t < 0.12) {
          const fp = t / 0.12;
          glyphOpacity = fp * fp * (3 - 2 * fp);
        }

        const p = Math.min(1, t / 0.80);
        const e = 0.02 * (p * p) + 0.98 * Math.pow(p, 10);
        const mult = Math.exp(Math.log(FULL_SCALE) * e);

        // Clear the underlying early #3446c5 body background right before the white overlay fades out
        if (!bgCleared && t >= 0.79) {
          bgCleared = true;
          clearEarlySplashBg();
        }

        // Smooth 300ms ease-out fade of the white-covered splash so the software fades in cleanly
        let overlayOpacity = 1;
        if (t >= 0.80) {
          const op = Math.min(1, (t - 0.80) / 0.20);
          const eased = 1 - Math.pow(1 - op, 2.4);
          overlayOpacity = 1 - eased;
        }

        const sc = BASE_SCALE * mult;
        if (glyphEl) {
          glyphEl.style.transform = `translate3d(-50%, -50%, 0) scale(${sc.toFixed(5)})`;
          glyphEl.style.opacity = glyphOpacity.toFixed(4);
        }
        overlay.style.opacity = overlayOpacity.toFixed(4);

        // Switch native OS window controls cleanly once white covers the titlebar corners
        if (!themeUnlocked && t >= 0.80) {
          themeUnlocked = true;
          try { window.chiNative?.signalSplashDone?.(); } catch {}
          syncWindowThemeOverlay();
        }

        if (t < 1) {
          splashRafId = requestAnimationFrame(step);
        } else {
          splashRafId = 0;
          splashActive = false;
          if (window.__chiAppShell) window.__chiAppShell.splashActive = false;
          overlay.remove();
          clearEarlySplashBg();
          try { window.chiNative?.signalSplashDone?.(); } catch {}
          syncWindowThemeOverlay();
        }
      };

      splashRafId = requestAnimationFrame(step);
    };

    if (force) {
      runAnimationNow();
      return true;
    }

    // Load Chi behind the solid #3446c5 splash (already visible with zero flash), then run the 2.0s live portal transition!
    waitForAppLoadedInBackground(() => {
      ensureOverlay();
      let started = false;
      const startOnce = () => {
        if (started) return;
        started = true;
        requestAnimationFrame(() => runAnimationNow());
      };
      const signalReady = () => {
        if (window.chiNative && typeof window.chiNative.signalAppReadyForSplash === 'function') {
          if (typeof window.chiNative.onSplashBegin === 'function') {
            splashBeginUnsub = window.chiNative.onSplashBegin(startOnce);
          }
          if (!appReadySignaled) {
            appReadySignaled = true;
            try { window.chiNative.signalAppReadyForSplash({ splashEnabled: true }); } catch {}
          }
          splashTimers.push(setTimeout(startOnce, 600));
        } else {
          startOnce();
        }
      };
      waitForQuietMainThread(signalReady);
    });
    return true;
  }

  function waitForQuietMainThread(cb) {
    const begin = performance.now();
    let calm = 0;
    let last = performance.now();
    const tick = () => {
      const now = performance.now();
      const dt = now - last;
      last = now;
      if (dt < 26) calm++; else calm = 0;
      if (calm >= 4 || (now - begin) > 350) { cb(); return; }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  // Trigger launch splash as early as possible
  injectShellStyles();
  playSplash(false);

  // ==========================================================================
  // 3. Minimal Top-Right Save-Only Notification Pill
  // ==========================================================================
  let savePillTimer = null;

  function showSaveNotification(text = 'Project saved') {
    injectShellStyles();
    let pill = document.getElementById('chi-save-pill');
    if (!pill) {
      pill = document.createElement('div');
      pill.id = 'chi-save-pill';
      pill.innerHTML = `<span class="chi-save-dot"></span><span class="chi-save-text"></span>`;
      document.body.appendChild(pill);
    }
    const labelEl = pill.querySelector('.chi-save-text');
    if (labelEl) labelEl.textContent = text;
    pill.classList.add('show');
    if (savePillTimer) clearTimeout(savePillTimer);
    savePillTimer = setTimeout(() => {
      pill.classList.remove('show');
    }, 1800);
  }

  // ==========================================================================
  // 4. Frameless Window Drag Engine (Works at Any Size & Any CSS Zoom Scale!)
  // ==========================================================================
  const INTERACTIVE_BAR_SELECTOR = [
    'button',
    'a',
    'input',
    'select',
    'textarea',
    '[contenteditable="true"]',
    '.chi-menubar',
    '.chi-menu-btn',
    '.tl-btn',
    '.chi-tools-bar',
    '.chi-3d-gizmo-modes',
    '.chi-3d-mode-btn',
    '.chi-3d-toolbar',
    '.chi-proj-tabs',
    '.chi-proj-tab',
    '.chi-proj-add',
    '#chi-title-project',
    '.chi-title-rename',
  ].join(',');

  function setupFramelessWindowDrag(tl) {
    const bar = document.getElementById('chi-windowbar') || document.querySelector('.tl-topbar.chi-builtin-titlebar, .chi-window-bar');
    if (!bar || bar._chiDragFixed) return;
    bar._chiDragFixed = true;
    bar.classList.add('chi-window-bar');

    const native = window.chiNative;
    let isMaximized = true;
    let dragging = false;
    let activePointerId = null;
    let dragMode = 'native';

    const getZoom = () => {
      const z = parseFloat(document.documentElement.style.zoom);
      return Number.isFinite(z) && z > 0 ? z : 1;
    };

    const syncDragMode = () => {
      // ALWAYS use JS IPC drag in Electron (maximized, fullscreen, windowed, or zoomed)
      // Prevents Chromium/Win32 -webkit-app-region: drag from swallowing clicks on centered/absolute toolbar buttons!
      const useIpc = Boolean(native && typeof native.startWindowDrag === 'function');
      bar.classList.toggle('chi-ipc-drag-mode', useIpc);
      dragMode = useIpc ? 'ipc' : 'native';
      if (window.__chiAppShell) window.__chiAppShell.dragMode = dragMode;
    };

    if (native && typeof native.getWindowState === 'function') {
      native.getWindowState().then((st) => {
        if (st && typeof st.maximized === 'boolean') {
          isMaximized = st.maximized;
          syncDragMode();
        }
      }).catch(() => {});
    }
    if (native && typeof native.onWindowStateChange === 'function') {
      native.onWindowStateChange((st) => {
        if (st && typeof st.maximized === 'boolean') {
          isMaximized = st.maximized;
          syncDragMode();
        }
      });
    }

    // Watch UI scale zoom mutations on <html>
    try {
      const obs = new MutationObserver(() => syncDragMode());
      obs.observe(document.documentElement, { attributes: true, attributeFilter: ['style'] });
    } catch {}
    window.addEventListener('resize', syncDragMode);
    syncDragMode();

    const isEmptyBarTarget = (target) => {
      if (!target || !(target instanceof Element)) return false;
      if (!bar.contains(target)) return false;
      if (target.closest(INTERACTIVE_BAR_SELECTOR)) return false;
      return true;
    };

    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      if (activePointerId !== null) {
        try { bar.releasePointerCapture(activePointerId); } catch {}
        activePointerId = null;
      }
      window.removeEventListener('pointermove', onPointerMove, true);
      window.removeEventListener('pointerup', onPointerUp, true);
      window.removeEventListener('pointercancel', onPointerUp, true);
      window.removeEventListener('blur', endDrag);
      try { native?.endWindowDrag?.(); } catch {}
    };

    const onPointerMove = (e) => {
      if (!dragging) return;
      if ((e.buttons & 1) === 0) {
        endDrag();
        return;
      }
      try { native?.moveWindowDrag?.(); } catch {}
    };

    const onPointerUp = () => endDrag();

    bar.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      if (!isEmptyBarTarget(e.target)) return;
      if (!native || typeof native.startWindowDrag !== 'function') return;
      if (e.detail >= 2) return; // Let dblclick toggle maximize cleanly

      e.preventDefault();
      dragging = true;
      activePointerId = e.pointerId;
      try { bar.setPointerCapture(e.pointerId); } catch {}
      native.startWindowDrag().catch(() => {});
      window.addEventListener('pointermove', onPointerMove, true);
      window.addEventListener('pointerup', onPointerUp, true);
      window.addEventListener('pointercancel', onPointerUp, true);
      window.addEventListener('blur', endDrag);
    });

    bar.addEventListener('dblclick', (e) => {
      if (!isEmptyBarTarget(e.target)) return;
      if (!native || typeof native.toggleMaximize !== 'function') return;
      e.preventDefault();
      endDrag();
      native.toggleMaximize().then((res) => {
        if (res && typeof res.maximized === 'boolean') {
          isMaximized = res.maximized;
          syncDragMode();
        }
      }).catch(() => {});
    });

    // Expose sync helper
    if (window.__chiAppShell) {
      window.__chiAppShell.syncDragMode = syncDragMode;
      window.__chiAppShell.dragMode = dragMode;
    }
  }

  // ==========================================================================
  // 5. Save / Discard Prompt on App Close
  // ==========================================================================
  function hasUnsavedChanges(tl) {
    if (!tl) return false;
    if (tl.isDirty) return true;
    if (Array.isArray(tl.openProjects) && tl.openProjects.some((p) => p && p.dirty)) {
      return true;
    }
    return false;
  }

  function showCloseConfirmModal(tl, onDecision) {
    const existing = document.getElementById('chi-close-confirm-bg');
    if (existing) return existing;

    const projName = typeof tl.getProjectDisplayName === 'function'
      ? tl.getProjectDisplayName()
      : 'Untitled.chi';

    const bg = document.createElement('div');
    bg.id = 'chi-close-confirm-bg';
    bg.className = 'tl-modal-backdrop';
    bg.innerHTML = `
      <div class="tl-modal chi-close-modal" role="dialog" aria-modal="true" aria-labelledby="chi-close-title">
        <div class="tl-modal-header">
          <span id="chi-close-title">Unsaved Changes</span>
          <button type="button" id="chi-close-x" class="tl-btn icon" title="Cancel"><i class="ph ph-x"></i></button>
        </div>
        <div class="tl-modal-body">
          <div class="chi-close-msg">Save changes before closing?</div>
          <div class="chi-close-sub">${esc(projName)}</div>
        </div>
        <div class="tl-modal-footer">
          <button type="button" id="chi-close-discard" class="tl-btn danger-ghost" style="margin-right:auto;">Discard</button>
          <button type="button" id="chi-close-cancel" class="tl-btn">Cancel</button>
          <button type="button" id="chi-close-save" class="tl-btn primary">Save &amp; Close</button>
        </div>
      </div>
    `;
    document.body.appendChild(bg);

    let settled = false;
    const finish = (allowClose) => {
      if (settled) return;
      settled = true;
      window.removeEventListener('keydown', onKey, true);
      bg.remove();
      onDecision?.(allowClose);
    };

    const onKey = (ev) => {
      if (ev.key === 'Escape') {
        ev.preventDefault();
        ev.stopPropagation();
        finish(false);
      }
    };
    window.addEventListener('keydown', onKey, true);

    bg.addEventListener('click', (e) => {
      if (e.target === bg) finish(false);
    });
    bg.querySelector('#chi-close-x').onclick = () => finish(false);
    bg.querySelector('#chi-close-cancel').onclick = () => finish(false);
    bg.querySelector('#chi-close-discard').onclick = () => finish(true);

    const saveBtn = bg.querySelector('#chi-close-save');
    saveBtn.onclick = async () => {
      saveBtn.disabled = true;
      try {
        if (tl.isDirty) {
          const res = await tl.saveProjectFile(false);
          if (!res || res.cancelled) {
            saveBtn.disabled = false;
            finish(false);
            return;
          }
        }
        if (Array.isArray(tl.openProjects) && typeof tl.switchProjectTab === 'function') {
          const dirtyTabs = tl.openProjects.filter((p) => p && p.dirty && p.id !== tl.activeProjectId);
          for (const tab of dirtyTabs) {
            await tl.switchProjectTab(tab.id);
            const res = await tl.saveProjectFile(false);
            if (!res || res.cancelled) {
              saveBtn.disabled = false;
              finish(false);
              return;
            }
          }
        }
        finish(true);
      } catch {
        saveBtn.disabled = false;
        finish(false);
      }
    };

    setTimeout(() => saveBtn.focus(), 0);
    return bg;
  }

  function setupCloseGuard(tl) {
    const native = window.chiNative;
    const handleCloseRequest = () => {
      try { native?.ackCloseRequest?.(); } catch {}
      if (!hasUnsavedChanges(tl)) {
        try { native?.confirmClose?.(true); } catch {}
        return;
      }
      showCloseConfirmModal(tl, (allowClose) => {
        try { native?.confirmClose?.(allowClose); } catch {}
      });
    };

    if (native && typeof native.onCloseRequest === 'function') {
      native.onCloseRequest(handleCloseRequest);
    }

    tl.requestAppClose = () => {
      if (native && typeof native.requestClose === 'function') {
        native.requestClose();
      } else {
        handleCloseRequest();
      }
    };

    // Intercept any custom titlebar close button if present
    document.addEventListener('click', (e) => {
      const btn = e.target?.closest?.('[data-chi-win-close], #chi-win-close, .chi-win-close');
      if (!btn) return;
      e.preventDefault();
      e.stopPropagation();
      tl.requestAppClose();
    }, true);
  }

  // ==========================================================================
  // 6. Persistent Recent Projects API + File -> Open Recent Submenu
  // ==========================================================================
  function setupRecentProjectsAndSaveHook(tl) {
    tl._recentProjectItems = [];

    const syncRecentFromItems = (items) => {
      const list = Array.isArray(items) ? items.slice(0, 12) : [];
      tl._recentProjectItems = list;
      tl.recentProjects = list.map((it) => (typeof it === 'string' ? it : it.path)).filter(Boolean);
      try {
        localStorage.setItem('chi_recent_projects', JSON.stringify(tl.recentProjects));
      } catch {}
    };

    const refreshRecentProjects = async () => {
      try {
        const res = await fetch('/api/chi/recent', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.items)) {
            syncRecentFromItems(data.items);
            return data.items;
          }
        }
      } catch {}
      return tl._recentProjectItems;
    };

    refreshRecentProjects();

    tl.refreshRecentProjects = refreshRecentProjects;

    tl.recordRecentProject = function (filePath) {
      const p = String(filePath || '').trim();
      if (!p) return;
      const low = p.toLowerCase();
      const nextPaths = [p, ...(this.recentProjects || []).filter((x) => String(x).toLowerCase() !== low)].slice(0, 12);
      this.recentProjects = nextPaths;
      const name = p.split(/[\\/]/).pop() || p;
      this._recentProjectItems = [
        { path: p, name, updatedAt: new Date().toISOString(), exists: true },
        ...(this._recentProjectItems || []).filter((it) => String(it.path || '').toLowerCase() !== low),
      ].slice(0, 12);
      try { localStorage.setItem('chi_recent_projects', JSON.stringify(this.recentProjects)); } catch {}
      fetch('/api/chi/recent/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: p }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => { if (data && Array.isArray(data.items)) syncRecentFromItems(data.items); })
        .catch(() => {});
    };

    tl.clearRecentProjects = async function () {
      this.recentProjects = [];
      this._recentProjectItems = [];
      try { localStorage.setItem('chi_recent_projects', '[]'); } catch {}
      try {
        await fetch('/api/chi/recent/clear', { method: 'POST' });
      } catch {}
    };

    // Hook Save Project -> minimal top-right "Project saved" pill ONLY (suppress noisy bottom toast)
    const origSaveProjectFile = tl.saveProjectFile.bind(tl);
    tl.saveProjectFile = async function (forceSaveAs = false) {
      const origShowToast = this.showToast;
      let suppressed = false;
      this.showToast = function () { suppressed = true; };
      let result = null;
      try {
        result = await origSaveProjectFile(forceSaveAs);
      } finally {
        this.showToast = origShowToast;
      }
      if (result && !result.cancelled) {
        if (result.path && /^[a-zA-Z]:[\\/]|^\\\\|^\//.test(String(result.path))) {
          this.recordRecentProject(result.path);
        }
        showSaveNotification('Project saved');
      }
      return result;
    };
    tl.saveProject = () => tl.saveProjectFile(false);
    tl.saveProjectAs = () => tl.saveProjectFile(true);

    // Wire File -> Open Recent submenu cleanly by augmenting openTopBarMenu
    const buildRecentSubmenu = () => {
      const items = (tl._recentProjectItems && tl._recentProjectItems.length > 0)
        ? tl._recentProjectItems
        : (tl.recentProjects || []).map((p) => ({
            path: p,
            name: String(p).split(/[\\/]/).pop() || p,
          }));

      if (!items.length) {
        return [{ header: 'No Recent Projects' }];
      }

      const sub = items.slice(0, 12).map((it) => {
        const parts = String(it.path || '').split(/[\\/]/).filter(Boolean);
        const parentDir = parts.length >= 2 ? parts[parts.length - 2] : '';
        return {
          label: it.name || parts[parts.length - 1] || it.path,
          hint: parentDir,
          action: () => tl.openProjectPath(it.path),
        };
      });
      sub.push({ sep: true });
      sub.push({
        label: 'Clear Recent',
        danger: true,
        action: () => tl.clearRecentProjects(),
      });
      return sub;
    };

    const origOpenTopBarMenu = tl.openTopBarMenu.bind(tl);
    tl.openTopBarMenu = function (which, anchorBtn) {
      origOpenTopBarMenu(which, anchorBtn);
      if (which !== 'file') return;

      const menu = document.getElementById('tl-context-menu');
      if (!menu) return;

      // Refresh recent list in background so it's always up to date with disk
      refreshRecentProjects();

      // Remove legacy flat "Recent Projects" block if present
      const children = Array.from(menu.children);
      let removingRecent = false;
      for (let i = 0; i < children.length; i++) {
        const el = children[i];
        if (el.classList.contains('tl-ctx-label') && /recent projects/i.test(el.textContent || '')) {
          removingRecent = true;
          const prev = children[i - 1];
          if (prev && prev.classList.contains('tl-ctx-sep')) prev.remove();
          el.remove();
          continue;
        }
        if (removingRecent) {
          if (el.classList.contains('tl-ctx-sep')) {
            removingRecent = false;
          } else {
            el.remove();
          }
        }
      }

      // Insert "Open Recent >" right after "Open Project..."
      const openProjBtn = Array.from(menu.querySelectorAll('.tl-ctx-item'))
        .find((b) => /open project/i.test(b.textContent || ''));
      const recentBtn = document.createElement('button');
      recentBtn.type = 'button';
      recentBtn.id = 'chi-menu-open-recent';
      recentBtn.className = 'tl-ctx-item has-submenu';
      recentBtn.innerHTML = `<span>Open Recent</span><i class="ph ph-caret-right" style="font-size:12px; opacity:0.75;"></i>`;

      if (openProjBtn) openProjBtn.insertAdjacentElement('afterend', recentBtn);
      else menu.prepend(recentBtn);

      const openSub = () => {
        menu.querySelectorAll('.tl-ctx-item.sub-open').forEach((el) => el.classList.remove('sub-open'));
        recentBtn.classList.add('sub-open');
        tl.openContextSubmenu(recentBtn, buildRecentSubmenu());
      };

      recentBtn.addEventListener('mouseenter', openSub);
      recentBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        openSub();
      });

      // Ensure hovering other File items closes open submenus cleanly
      const closeAllSubs = () => {
        menu.querySelectorAll('.tl-ctx-item.sub-open').forEach((el) => el.classList.remove('sub-open'));
        if (typeof tl._closeSubmenusFrom === 'function') tl._closeSubmenusFrom(0);
        else if (tl._ctxSubmenuEl) {
          tl._ctxSubmenuEl.remove();
          tl._ctxSubmenuEl = null;
        }
      };

      // Insert "Dependencies >" submenu (Collect Files, Remove Unused, Consolidate, Find Missing)
      const depsBtn = document.createElement('button');
      depsBtn.type = 'button';
      depsBtn.id = 'chi-menu-dependencies';
      depsBtn.className = 'tl-ctx-item has-submenu';
      depsBtn.innerHTML = `<span>Dependencies</span><i class="ph ph-caret-right" style="font-size:12px; opacity:0.75;"></i>`;
      const buildDepsSubmenu = () => ([
        { label: 'Collect Files...', action: () => tl.openCollectFilesModal?.() },
        { label: 'Package Project (.chi with Footage)...', action: () => tl.packageProjectZip?.() },
        { sep: true },
        { label: 'Remove Unused Footage', action: () => tl.removeUnusedFootage?.() },
        { label: 'Consolidate All Footage', action: () => tl.consolidateAllFootage?.() },
        { label: 'Find Missing Footage', action: () => tl.findMissingFootage?.() },
      ]);
      const openDepsSub = () => {
        closeAllSubs();
        depsBtn.classList.add('sub-open');
        tl.openContextSubmenu(depsBtn, buildDepsSubmenu());
      };
      depsBtn.addEventListener('mouseenter', openDepsSub);
      depsBtn.addEventListener('click', (ev) => { ev.stopPropagation(); openDepsSub(); });

      const saveAsBtn = Array.from(menu.querySelectorAll('.tl-ctx-item'))
        .find((b) => /save as/i.test(b.textContent || ''));
      if (saveAsBtn) saveAsBtn.insertAdjacentElement('afterend', depsBtn);
      else menu.appendChild(depsBtn);

      // Ensure hovering other File items closes the Open Recent / Dependencies submenu
      menu.querySelectorAll('.tl-ctx-item').forEach((btn) => {
        if (btn === recentBtn || btn === depsBtn) return;
        btn.addEventListener('mouseenter', () => {
          recentBtn.classList.remove('sub-open');
          depsBtn.classList.remove('sub-open');
          if (tl._ctxSubmenuEl && !btn.classList.contains('has-submenu')) {
            tl._ctxSubmenuEl.remove();
            tl._ctxSubmenuEl = null;
          }
        });
      });
    };

    // ---- File > Dependencies Actions + Collect Files Modal ----
    tl.getUsedMediaIds = function () {
      const used = new Set();
      const visit = (clips) => {
        if (!Array.isArray(clips)) return;
        for (const c of clips) if (c?.mediaId) used.add(c.mediaId);
      };
      visit(this.clips);
      if (this._rootCompStash?.clips) visit(this._rootCompStash.clips);
      for (const pc of (this.preComps || [])) visit(pc?.clips);
      return used;
    };

    tl.removeUnusedFootage = function () {
      const used = this.getUsedMediaIds();
      const before = this.mediaBin.length;
      const keep = this.mediaBin.filter((m) => m && used.has(m.id));
      const removed = before - keep.length;
      if (removed === 0) {
        this.showToast?.('No unused footage', 1400);
        return 0;
      }
      this.pushUndo?.('Remove Unused Footage');
      this.mediaBin = keep;
      this.renderMediaBin?.();
      this.showToast?.(`Removed ${removed} unused item${removed === 1 ? '' : 's'}`, 1600);
      return removed;
    };

    tl.consolidateAllFootage = function () {
      const byPath = new Map();
      const remap = new Map();
      const keep = [];
      let merged = 0;
      for (const m of (this.mediaBin || [])) {
        if (!m) continue;
        const key = m.path ? String(m.path).toLowerCase() : null;
        if (!key) { keep.push(m); continue; }
        if (byPath.has(key)) {
          remap.set(m.id, byPath.get(key).id);
          merged++;
        } else {
          byPath.set(key, m);
          keep.push(m);
        }
      }
      if (merged === 0) {
        this.showToast?.('No duplicate footage found', 1400);
        return 0;
      }
      this.pushUndo?.('Consolidate Footage');
      const applyRemap = (clips) => {
        if (!Array.isArray(clips)) return;
        for (const c of clips) {
          if (c?.mediaId && remap.has(c.mediaId)) c.mediaId = remap.get(c.mediaId);
        }
      };
      applyRemap(this.clips);
      if (this._rootCompStash?.clips) applyRemap(this._rootCompStash.clips);
      for (const pc of (this.preComps || [])) applyRemap(pc?.clips);
      this.mediaBin = keep;
      this.renderMediaBin?.();
      this.showToast?.(`Consolidated ${merged} duplicate${merged === 1 ? '' : 's'}`, 1600);
      return merged;
    };

    tl.findMissingFootage = function () {
      const missing = (this.mediaBin || []).filter((m) => m && m.kind !== 'paint' && m.kind !== 'image' && !m.isSolid && !m.path);
      this.showToast?.(missing.length ? `${missing.length} unlinked item${missing.length === 1 ? '' : 's'}` : 'All footage linked', 1800);
      return missing.length;
    };

    tl.packageProjectZip = async function (outPathOverride = null) {
      const projLabel = (this.customProjectName || this.getProjectDisplayName?.() || this.comp?.name || 'ChiProject').replace(/\.chi$/i, '');
      this.showToast?.('Packaging project (.chi)...', 2600);
      try {
        const res = await fetch('/api/project/package', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            projectName: projLabel,
            projectData: this.serializeProject(),
            sourceProjectPath: this.currentProjectPath || null,
            scope: 'all',
            outPath: outPathOverride || undefined,
          }),
        });
        const out = await res.json();
        if (out?.cancelled) return out;
        if (out?.ok) {
          const mb = ((out.archiveBytes || 0) / 1048576).toFixed(1);
          const missNote = out.missingCount > 0 ? ` (${out.missingCount} missing)` : '';
          showSaveNotification(`Packaged ${out.packagedCount} file${out.packagedCount === 1 ? '' : 's'} · ${mb} MB${missNote}`);
          return out;
        }
        this.showToast?.(`Package failed: ${out?.error || 'error'}`, 3000);
        return out;
      } catch (err) {
        this.showToast?.(`Package failed: ${err?.message || err}`, 3000);
        return { ok: false, error: err?.message || String(err) };
      }
    };

    tl.openCollectFilesModal = function () {
      document.getElementById('chi-collect-modal-bg')?.remove();
      const totalMedia = (this.mediaBin || []).filter((m) => m && m.path).length;
      const usedIds = this.getUsedMediaIds();
      const usedCount = (this.mediaBin || []).filter((m) => m && m.path && usedIds.has(m.id)).length;
      const projLabel = (this.customProjectName || this.getProjectDisplayName?.() || this.comp?.name || 'ChiProject').replace(/\.chi$/i, '');

      const bg = document.createElement('div');
      bg.id = 'chi-collect-modal-bg';
      bg.className = 'tl-modal-backdrop';
      bg.style.zIndex = '99993';
      bg.innerHTML = `
        <div style="width:410px; max-width:94vw; background:var(--tl-panel,#1a1d22); border:1px solid var(--tl-border,#2e323c); border-radius:8px; box-shadow:0 18px 48px rgba(0,0,0,0.45); color:var(--tl-text-bright,#f1f5f9); font-family:'Geist',sans-serif; overflow:hidden;">
          <div style="display:flex; align-items:center; justify-content:space-between; padding:10px 14px; border-bottom:1px solid var(--tl-border,#2b2f38); background:var(--tl-bg,#14161a);">
            <span style="font-family:'Geist Mono',monospace; font-size:11px; font-weight:600;">Collect Files</span>
            <button type="button" id="cf-x" class="tl-btn" style="height:20px; width:20px; padding:0;">✕</button>
          </div>
          <div style="padding:14px 16px; display:flex; flex-direction:column; gap:11px; font-size:11.5px;">
            <div style="display:flex; align-items:center; justify-content:space-between; gap:10px;">
              <label for="cf-scope" style="color:var(--tl-text-dim,#94a3b8); font-size:11px;">Collect Source Files</label>
              <select id="cf-scope" class="tl-select" style="width:205px; height:26px;">
                <option value="all">All (${totalMedia})</option>
                <option value="all_comps">For All Comps (${usedCount})</option>
                <option value="selected_comp">For Selected Comp</option>
                <option value="none">None (Project Only)</option>
              </select>
            </div>
            <label style="display:flex; align-items:center; gap:8px; cursor:pointer;"><input type="checkbox" id="cf-reduce">Reduce Project</label>
            <label style="display:flex; align-items:center; gap:8px; cursor:pointer;"><input type="checkbox" id="cf-report">Generate Report Only</label>
            <label style="display:flex; align-items:center; gap:8px; cursor:pointer;"><input type="checkbox" id="cf-reveal" checked>Reveal collected folder</label>
            <div style="display:flex; flex-direction:column; gap:4px;">
              <label for="cf-comments" style="color:var(--tl-text-dim,#94a3b8); font-size:10.5px;">Comments</label>
              <textarea id="cf-comments" rows="2" placeholder="Optional notes for Report.txt" style="resize:vertical; background:var(--tl-bg,#111317); border:1px solid var(--tl-border,#323640); border-radius:4px; color:var(--tl-text-bright,#f1f5f9); padding:6px 8px; font:inherit; font-size:11px;"></textarea>
            </div>
          </div>
          <div style="display:flex; justify-content:flex-end; gap:8px; padding:10px 14px; border-top:1px solid var(--tl-border,#2b2f38); background:var(--tl-bg,#14161a);">
            <button type="button" id="cf-cancel" class="tl-btn" style="height:26px; padding:0 13px;">Cancel</button>
            <button type="button" id="cf-go" class="tl-btn primary" style="height:26px; padding:0 15px;">Collect...</button>
          </div>
        </div>
      `;
      document.body.appendChild(bg);
      bg.querySelector('#cf-x').onclick = () => bg.remove();
      bg.querySelector('#cf-cancel').onclick = () => bg.remove();
      bg.addEventListener('mousedown', (e) => { if (e.target === bg) bg.remove(); });
      bg.querySelector('#cf-go').onclick = async () => {
        const scope = bg.querySelector('#cf-scope').value;
        const reduceProject = bg.querySelector('#cf-reduce').checked;
        const reportOnly = bg.querySelector('#cf-report').checked;
        const revealFolder = bg.querySelector('#cf-reveal').checked;
        const comments = bg.querySelector('#cf-comments').value || '';
        const pickRes = await fetch('/api/project/collect-pick-dir', { method: 'POST' });
        const pickData = await pickRes.json();
        if (!pickData?.path) return;
        const goBtn = bg.querySelector('#cf-go');
        goBtn.disabled = true;
        goBtn.textContent = 'Collecting...';
        try {
          const colRes = await fetch('/api/project/collect', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              projectName: projLabel,
              projectData: this.serializeProject(),
              destRoot: pickData.path,
              scope,
              reduceProject,
              reportOnly,
              revealFolder,
              comments,
            }),
          });
          const out = await colRes.json();
          if (out?.ok) {
            bg.remove();
            showSaveNotification(out.reportOnly ? 'Report saved' : `Collected ${out.collectedCount} file${out.collectedCount === 1 ? '' : 's'}`);
          } else {
            goBtn.disabled = false;
            goBtn.textContent = 'Collect...';
            this.showToast?.(`Collect failed: ${out?.error || 'error'}`, 2600);
          }
        } catch (err) {
          goBtn.disabled = false;
          goBtn.textContent = 'Collect...';
          this.showToast?.(`Collect failed: ${err?.message || err}`, 2600);
        }
      };
    };
  }

  // ==========================================================================
  // 7. Double Import Dialog Guard (Never Falls Through to <input> on Cancel!)
  // ==========================================================================
  function setupImportDialogGuard(tl) {
    if (!tl || tl._chiImportGuardInstalled) return;
    tl._chiImportGuardInstalled = true;

    tl.importViaDialog = async function () {
      if (this._importDialogOpen || this._chiImportLock) return;
      this._importDialogOpen = true;
      this._chiImportLock = true;
      try {
        if (this.hasNativeBackend) {
          try {
            const res = await fetch('/api/pick-files', { method: 'POST' });
            if (res.ok) {
              const data = await res.json();
              if (Array.isArray(data.files) && data.files.length > 0) {
                for (const info of data.files) {
                  const item = await this.addProbedMedia(info);
                  this.addClipFromMedia(item, null, this.playhead);
                }
              }
              // CRITICAL: Always return when native dialog responded (even when cancelled!)
              return;
            }
          } catch (e) {
            console.warn('[Chi] Native file picker error:', e);
          }
        }
        const inp = document.getElementById('tl-file-input');
        if (inp) {
          inp.value = '';
          inp.click();
        }
      } finally {
        setTimeout(() => {
          this._importDialogOpen = false;
          this._chiImportLock = false;
        }, 200);
      }
    };
  }

  // ==========================================================================
  // 8. Expanded After Effects-Grade Export Pipeline & Simplified Export UI
  // ==========================================================================
  const EXPORT_FORMATS = [
    { id: 'h264', label: 'MP4 (H.264)', ext: 'mp4', alpha: false, evenDims: true, fixedQuality: false, supportsAudio: true },
    { id: 'h265', label: 'MP4 (H.265 / HEVC)', ext: 'mp4', alpha: false, evenDims: true, fixedQuality: false, supportsAudio: true },
    { id: 'prores_422_hq', label: 'QuickTime ProRes 422 HQ', ext: 'mov', alpha: false, evenDims: true, fixedQuality: true, supportsAudio: true },
    { id: 'prores_4444', label: 'QuickTime ProRes 4444 (Alpha)', ext: 'mov', alpha: true, evenDims: true, fixedQuality: true, supportsAudio: true },
    { id: 'vp9', label: 'WebM VP9 (Alpha)', ext: 'webm', alpha: true, evenDims: true, fixedQuality: false, supportsAudio: true },
    { id: 'png_seq', label: 'PNG Image Sequence', ext: 'png_seq', alpha: true, evenDims: false, fixedQuality: true, supportsAudio: false },
  ];

  function loadExportPrefs() {
    try {
      const raw = JSON.parse(localStorage.getItem(EXPORT_PREFS_KEY) || '{}');
      return {
        format: EXPORT_FORMATS.some((f) => f.id === raw.format) ? raw.format : 'h264',
        channels: ['rgb', 'rgba', 'alpha'].includes(raw.channels) ? raw.channels : 'rgb',
        alphaMatting: raw.alphaMatting === 'premultiplied' ? 'premultiplied' : 'straight',
        quality: ['5', '15', '40', 'lossless'].includes(String(raw.quality)) ? String(raw.quality) : '15',
        range: raw.range === 'work' ? 'work' : 'full',
        audio: raw.audio === 'off' ? 'off' : 'auto',
      };
    } catch {
      return { format: 'h264', channels: 'rgb', alphaMatting: 'straight', quality: '15', range: 'full', audio: 'auto' };
    }
  }

  function saveExportPrefs(prefs) {
    try { localStorage.setItem(EXPORT_PREFS_KEY, JSON.stringify(prefs)); } catch {}
  }

  function getFormatSpec(id) {
    return EXPORT_FORMATS.find((f) => f.id === id) || EXPORT_FORMATS[0];
  }

  function computeExportDims(compW, compH, fmtSpec) {
    let w = Math.max(16, Math.round(compW || 1920));
    let h = Math.max(16, Math.round(compH || 1080));
    let adjusted = false;
    if (fmtSpec.evenDims) {
      if (w % 2 === 1) { w = Math.max(16, w - 1); adjusted = true; }
      if (h % 2 === 1) { h = Math.max(16, h - 1); adjusted = true; }
    }
    return { width: w, height: h, adjusted };
  }

  function setupExpandedExport(tl) {
    tl.openExportModal = function () {
      this.pause();
      document.getElementById('chi-export-modal-bg')?.remove();

      const prefs = loadExportPrefs();
      const compDur = Number(this.comp?.duration || 10);
      const workIn = Number(this.comp?.workIn || 0);
      const workOut = Number(this.comp?.workOut ?? compDur);

      const bg = document.createElement('div');
      bg.id = 'chi-export-modal-bg';
      bg.className = 'tl-modal-backdrop';
      bg.innerHTML = `
        <div class="tl-modal chi-exp-modal" role="dialog" aria-modal="true">
          <div class="tl-modal-header">
            <span>Export</span>
            <button type="button" id="tl-exp-close" class="tl-btn icon" title="Close"><i class="ph ph-x"></i></button>
          </div>
          <div class="tl-modal-body">
            <div class="tl-modal-row">
              <label for="tl-exp-codec">Format</label>
              <select id="tl-exp-codec" class="tl-select">
                ${EXPORT_FORMATS.map((f) => `<option value="${f.id}" ${prefs.format === f.id ? 'selected' : ''}>${esc(f.label)}</option>`).join('')}
              </select>
            </div>
            <div class="tl-modal-row">
              <label for="tl-exp-channels">Channels</label>
              <select id="tl-exp-channels" class="tl-select">
                <option value="rgb" ${prefs.channels === 'rgb' ? 'selected' : ''}>RGB</option>
                <option value="rgba" ${prefs.channels === 'rgba' ? 'selected' : ''}>RGB + Alpha</option>
                <option value="alpha" ${prefs.channels === 'alpha' ? 'selected' : ''}>Alpha</option>
              </select>
            </div>
            <div class="tl-modal-row" id="tl-exp-alpha-row">
              <label for="tl-exp-alpha">Alpha</label>
              <select id="tl-exp-alpha" class="tl-select">
                <option value="straight" ${prefs.alphaMatting === 'straight' ? 'selected' : ''}>Straight (Unmatted)</option>
                <option value="premultiplied" ${prefs.alphaMatting === 'premultiplied' ? 'selected' : ''}>Premultiplied</option>
              </select>
            </div>
            <div class="tl-modal-row" id="tl-exp-quality-row">
              <label for="tl-exp-quality">Quality</label>
              <select id="tl-exp-quality" class="tl-select">
                <option value="5" ${prefs.quality === '5' ? 'selected' : ''}>5 Mbps</option>
                <option value="15" ${prefs.quality === '15' ? 'selected' : ''}>15 Mbps</option>
                <option value="40" ${prefs.quality === '40' ? 'selected' : ''}>40 Mbps</option>
                <option value="lossless" ${prefs.quality === 'lossless' ? 'selected' : ''}>Lossless / Master</option>
              </select>
            </div>
            <div class="tl-modal-row">
              <label for="tl-exp-range">Time Span</label>
              <select id="tl-exp-range" class="tl-select">
                <option value="work" ${prefs.range === 'work' ? 'selected' : ''}>Work Area (${workIn.toFixed(1)}s – ${workOut.toFixed(1)}s)</option>
                <option value="full" ${prefs.range === 'full' ? 'selected' : ''}>Full Comp (0.0s – ${compDur.toFixed(1)}s)</option>
              </select>
            </div>
            <div class="tl-modal-row" id="tl-exp-audio-row">
              <label for="tl-exp-audio">Audio</label>
              <select id="tl-exp-audio" class="tl-select">
                <option value="auto" ${prefs.audio === 'auto' ? 'selected' : ''}>Auto</option>
                <option value="off" ${prefs.audio === 'off' ? 'selected' : ''}>Off</option>
              </select>
            </div>
            <div class="tl-modal-row">
              <label>Output</label>
              <div class="chi-exp-meta" id="tl-exp-dims"></div>
            </div>
            <div id="tl-exp-progress-wrap" style="display:none; flex-direction:column; gap:6px; padding-top:4px;">
              <div class="tl-progress-bar"><div class="tl-progress-fill" id="tl-exp-fill"></div></div>
              <div id="tl-exp-status" style="font-size:10.5px; color:var(--tl-text-dim, #9aa0aa);">Preparing...</div>
            </div>
          </div>
          <div class="tl-modal-footer">
            <button type="button" id="tl-exp-cancel" class="tl-btn">Cancel</button>
            <button type="button" id="tl-exp-go" class="tl-btn primary">Export</button>
          </div>
        </div>
      `;
      document.body.appendChild(bg);

      const selCodec = bg.querySelector('#tl-exp-codec');
      const selChannels = bg.querySelector('#tl-exp-channels');
      const selAlpha = bg.querySelector('#tl-exp-alpha');
      const selQuality = bg.querySelector('#tl-exp-quality');
      const selRange = bg.querySelector('#tl-exp-range');
      const selAudio = bg.querySelector('#tl-exp-audio');
      const rowAlpha = bg.querySelector('#tl-exp-alpha-row');
      const rowQuality = bg.querySelector('#tl-exp-quality-row');
      const rowAudio = bg.querySelector('#tl-exp-audio-row');
      const dimsEl = bg.querySelector('#tl-exp-dims');

      const syncControls = (formatChanged = false) => {
        const fmt = getFormatSpec(selCodec.value);
        const rgbaOpt = selChannels.querySelector('option[value="rgba"]');
        if (rgbaOpt) rgbaOpt.disabled = !fmt.alpha;

        if (!fmt.alpha && selChannels.value === 'rgba') {
          selChannels.value = 'rgb';
        } else if (formatChanged && fmt.alpha && selChannels.value === 'rgb') {
          selChannels.value = 'rgba';
        }

        const useAlpha = selChannels.value === 'rgba';
        selAlpha.disabled = !useAlpha;
        rowAlpha.classList.toggle('is-disabled', !useAlpha);

        if (fmt.fixedQuality) {
          selQuality.value = 'lossless';
          selQuality.disabled = true;
          rowQuality.classList.add('is-disabled');
        } else {
          selQuality.disabled = false;
          rowQuality.classList.remove('is-disabled');
        }

        if (!fmt.supportsAudio) {
          selAudio.value = 'off';
          selAudio.disabled = true;
          rowAudio.classList.add('is-disabled');
        } else {
          selAudio.disabled = false;
          rowAudio.classList.remove('is-disabled');
        }

        const dims = computeExportDims(this.comp.width, this.comp.height, fmt);
        dimsEl.innerHTML = `<span>${dims.width} × ${dims.height} · ${this.comp.fps || 30} fps</span>${dims.adjusted ? '<span class="chi-exp-badge">even</span>' : ''}`;
      };

      selCodec.addEventListener('change', () => syncControls(true));
      selChannels.addEventListener('change', () => syncControls(false));
      syncControls(false);

      const close = () => {
        this._exportCancel = true;
        if (this._activeExportId) {
          fetch(`/api/export/cancel?id=${encodeURIComponent(this._activeExportId)}`, { method: 'POST' }).catch(() => {});
          this._activeExportId = null;
        }
        window.removeEventListener('keydown', onEsc, true);
        bg.remove();
      };
      const onEsc = (ev) => {
        if (ev.key === 'Escape') {
          ev.preventDefault();
          close();
        }
      };
      window.addEventListener('keydown', onEsc, true);
      bg.querySelector('#tl-exp-close').onclick = close;
      bg.querySelector('#tl-exp-cancel').onclick = close;
      bg.addEventListener('click', (e) => {
        if (e.target === bg && !this._activeExportId) close();
      });

      bg.querySelector('#tl-exp-go').onclick = async () => {
        const formatId = selCodec.value;
        const fmt = getFormatSpec(formatId);
        const channels = (!fmt.alpha && selChannels.value === 'rgba') ? 'rgb' : selChannels.value;
        const alphaMatting = selAlpha.value === 'premultiplied' ? 'premultiplied' : 'straight';
        const quality = fmt.fixedQuality ? 'lossless' : selQuality.value;
        const rangeMode = selRange.value;
        const audioMode = fmt.supportsAudio ? selAudio.value : 'off';
        const includeAudio = audioMode === 'auto';
        const bitrate = quality === 'lossless' ? 60 : (parseFloat(quality) || 15);

        saveExportPrefs({ format: formatId, channels, alphaMatting, quality, range: rangeMode, audio: audioMode });

        const rStart = rangeMode === 'work' ? workIn : 0;
        const rEnd = rangeMode === 'work' ? workOut : compDur;

        const pWrap = bg.querySelector('#tl-exp-progress-wrap');
        const pFill = bg.querySelector('#tl-exp-fill');
        const pStatus = bg.querySelector('#tl-exp-status');
        const goBtn = bg.querySelector('#tl-exp-go');

        if (!this.hasNativeBackend) {
          pWrap.style.display = 'flex';
          goBtn.disabled = true;
          await this.runBrowserFallbackExport(rStart, rEnd, pFill, pStatus);
          goBtn.disabled = false;
          return;
        }

        const pickRes = await fetch('/api/export/pick-path', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            defaultName: (this.comp.name || 'comp').replace(/\s+/g, '_'),
            ext: fmt.ext,
          }),
        }).then((r) => r.json()).catch(() => null);
        if (!pickRes || !pickRes.path) return;

        this._exportCancel = false;
        pWrap.style.display = 'flex';
        goBtn.disabled = true;
        await this.runNativeRustExport({
          outputPath: pickRes.path,
          codec: formatId,
          channels,
          alphaMatting,
          quality,
          bitrate,
          includeAudio,
          rangeStart: rStart,
          rangeEnd: rEnd,
          onProgress: (pct, msg) => {
            pFill.style.width = `${Math.max(0, Math.min(100, pct)).toFixed(1)}%`;
            pStatus.textContent = msg;
          },
        });
        goBtn.disabled = false;
      };
    };

    tl.runNativeRustExport = async function ({
      outputPath,
      codec = 'h264',
      channels = 'rgb',
      alphaMatting = 'straight',
      quality = '15',
      bitrate = 15,
      includeAudio = true,
      rangeStart = 0,
      rangeEnd = null,
      onProgress = null,
    }) {
      const endSec = rangeEnd !== null ? rangeEnd : this.comp.duration;
      const dur = Math.max(0.1, endSec - rangeStart);
      const fps = this.comp.fps || 30;
      const totalFrames = Math.max(1, Math.ceil(dur * fps));
      const fmt = getFormatSpec(codec);
      const dims = computeExportDims(this.comp.width, this.comp.height, fmt);
      let ew = dims.width;
      let eh = dims.height;

      const audioClips = (includeAudio && fmt.supportsAudio)
        ? this.collectExportAudioClips(rangeStart, endSec)
        : [];

      const startRes = await fetch('/api/export/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          outputPath,
          width: ew,
          height: eh,
          fps,
          totalFrames,
          codec,
          channels,
          alphaMatting,
          quality,
          lossless: quality === 'lossless',
          bitrateMbps: bitrate,
          includeAudio: includeAudio && fmt.supportsAudio,
          audioClips,
        }),
      }).then((r) => r.json());

      if (!startRes || !startRes.sessionId) {
        onProgress?.(0, `Export failed: ${startRes?.error || 'unknown error'}`);
        return { ok: false, error: startRes?.error || 'Failed to start export' };
      }

      if (startRes.width && startRes.height) {
        ew = startRes.width;
        eh = startRes.height;
      }

      const sid = startRes.sessionId;
      this._activeExportId = sid;

      const exportCanvas = document.createElement('canvas');
      exportCanvas.width = ew;
      exportCanvas.height = eh;
      const exportCtx = exportCanvas.getContext('2d', { willReadFrequently: true });

      const needsTransparentBg = channels === 'rgba' || channels === 'alpha';
      const origBgColor = this.comp.bgColor;
      const t0 = performance.now();
      this.pause();
      this.chiEngine?.cancelBackgroundCache?.();
      this._isExporting = true;
      this.invalidatePrecompCache?.();

      try {
        for (let f = 0; f < totalFrames; f++) {
          if (this._exportCancel) {
            await fetch(`/api/export/cancel?id=${encodeURIComponent(sid)}`, { method: 'POST' });
            this._activeExportId = null;
            onProgress?.(0, 'Export cancelled');
            return { ok: false, cancelled: true };
          }

          const t = rangeStart + f / fps;
          await this.seekExportMediaAt(t);

          if (needsTransparentBg) this.comp.bgColor = 'transparent';
          this.renderFrameAt(t, true);
          if (needsTransparentBg) this.comp.bgColor = origBgColor;

          exportCtx.clearRect(0, 0, ew, eh);
          exportCtx.drawImage(this.compCanvas, 0, 0, ew, eh);
          const imgData = exportCtx.getImageData(0, 0, ew, eh);
          const rgba = imgData.data;

          if (channels === 'alpha') {
            for (let i = 0; i < rgba.length; i += 4) {
              const a = rgba[i + 3];
              rgba[i] = a;
              rgba[i + 1] = a;
              rgba[i + 2] = a;
              rgba[i + 3] = 255;
            }
          } else if (channels === 'rgba' && alphaMatting === 'premultiplied') {
            for (let i = 0; i < rgba.length; i += 4) {
              const a = rgba[i + 3];
              if (a === 255) continue;
              if (a === 0) {
                rgba[i] = 0;
                rgba[i + 1] = 0;
                rgba[i + 2] = 0;
              } else {
                const factor = a / 255;
                rgba[i] = Math.round(rgba[i] * factor);
                rgba[i + 1] = Math.round(rgba[i + 1] * factor);
                rgba[i + 2] = Math.round(rgba[i + 2] * factor);
              }
            }
          }

          // CRITICAL (Electron 33 / Chromium 130): Use XMLHttpRequest + reused Uint8Array to avoid
          // fetch() binary POST leak (~16.4 MB per 1080p frame / ~66 MB per 4K frame -> OOM on long exports!).
          if (!this._exportUploadBuf || this._exportUploadBuf.byteLength !== rgba.byteLength) {
            this._exportUploadBuf = new Uint8Array(rgba.byteLength);
          }
          this._exportUploadBuf.set(rgba);
          await new Promise((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            xhr.open('POST', `/api/export/frame?id=${encodeURIComponent(sid)}`);
            xhr.setRequestHeader('Content-Type', 'application/octet-stream');
            xhr.onload = () => {
              if (xhr.status >= 200 && xhr.status < 300) resolve();
              else {
                let msg = `Frame ${f} upload failed (${xhr.status})`;
                try { const j = JSON.parse(xhr.responseText); if (j?.error) msg = j.error; } catch {}
                reject(new Error(msg));
              }
            };
            xhr.onerror = () => reject(new Error(`Frame ${f} network error`));
            xhr.send(this._exportUploadBuf);
          });

          const pct = ((f + 1) / totalFrames) * 95;
          const elapsed = (performance.now() - t0) / 1000;
          const eta = f > 2 ? ((elapsed / (f + 1)) * (totalFrames - f - 1)).toFixed(1) : '...';
          onProgress?.(pct, `Rendering ${f + 1}/${totalFrames} · ${startRes.encoderUsed} · ETA ${eta}s`);
        }

        onProgress?.(98, 'Finalizing...');
        const fin = await fetch(`/api/export/finish?id=${encodeURIComponent(sid)}`, { method: 'POST' }).then((r) => r.json());
        this._activeExportId = null;

        if (fin && fin.ok) {
          const mb = (fin.fileSize / (1024 * 1024)).toFixed(2);
          onProgress?.(100, `Done (${mb} MB, ${fin.framesWritten} frames)`);
          try { const s = new Audio('/api/chi/export-done-sound'); s.volume = 0.45; s.play().catch(() => {}); } catch {}
        } else {
          onProgress?.(0, `Error: ${fin?.error || 'Export failed'}`);
        }
        return fin;
      } catch (err) {
        await fetch(`/api/export/cancel?id=${encodeURIComponent(sid)}`, { method: 'POST' }).catch(() => {});
        this._activeExportId = null;
        onProgress?.(0, `Error: ${err.message}`);
        return { ok: false, error: err.message };
      } finally {
        this._isExporting = false;
        this._exportUploadBuf = null;
        exportCanvas.width = 1;
        exportCanvas.height = 1;
        this.comp.bgColor = origBgColor;
        this.resizeCompCanvas(false);
        this.requestCompRender();
      }
    };
  }

  // ==========================================================================
  // 9. Bootstrap & Public Helper Surface
  // ==========================================================================
  window.__chiAppShell = {
    version: '1.1.0',
    dragMode: 'native',
    splashActive,
    splashDurationMs: SPLASH_TOTAL_MS,
    isSplashEnabled,
    setSplashEnabled,
    playSplash,
    showSaveNotification,
    exportFormats: EXPORT_FORMATS,
    showCloseConfirmModal: (onDecision) => {
      const tl = window.__chi || window.__grainrad_timeline;
      if (!tl) return null;
      return showCloseConfirmModal(tl, onDecision);
    },
  };

  function installAppShell() {
    const tl = window.__chi || window.__grainrad_timeline;
    if (!tl || tl.__chiAppShellInstalled) return;
    if (!document.getElementById('chi-windowbar') && !document.querySelector('.tl-topbar.chi-builtin-titlebar')) {
      return;
    }
    tl.__chiAppShellInstalled = true;

    injectShellStyles();
    setupFramelessWindowDrag(tl);
    setupCloseGuard(tl);
    setupRecentProjectsAndSaveHook(tl);
    setupImportDialogGuard(tl);
    setupExpandedExport(tl);

    // Keep native titleBarOverlay harmonized with #3446c5 while splash is still covering the screen
    if (splashActive) {
      syncWindowThemeOverlay('splash');
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', installAppShell);
  } else {
    installAppShell();
  }
  const poll = setInterval(() => {
    const tl = window.__chi || window.__grainrad_timeline;
    if (tl && tl.__chiAppShellInstalled) {
      clearInterval(poll);
      return;
    }
    installAppShell();
  }, 150);
  setTimeout(() => clearInterval(poll), 12000);
})();
