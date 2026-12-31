/**
 * Grainrad Timeline Studio (Full-Screen AE-Style Multi-Track Video Editor & GPU Compositor)
 * Minimal terminal-aesthetic NLE with full-screen workspace, collapsible Effects Drawer,
 * GPU-accelerated compositing, glitch-free video playback, Spacebar transport, and FFmpeg NVENC export.
 */
(function () {
  'use strict';

  // Global Renderer Crash / Error Logger -> persists to chi-log.txt via main process!
  window.__chiLog = function (level, source, message, extra = '') {
    try {
      fetch('/api/chi/log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ level: String(level || 'INFO'), source: String(source || 'renderer'), message: String(message || ''), extra: String(extra || '') }),
      }).catch(() => {});
    } catch {}
  };
  if (!window.__chiLogHooksInstalled) {
    window.__chiLogHooksInstalled = true;
    window.addEventListener('error', (ev) => {
      window.__chiLog('ERROR', 'window.onerror', ev.message || 'Uncaught error', `${ev.filename || ''}:${ev.lineno || 0}:${ev.colno || 0} ${ev.error?.stack || ''}`);
    });
    window.addEventListener('unhandledrejection', (ev) => {
      const r = ev.reason;
      window.__chiLog('ERROR', 'unhandledrejection', r?.message || String(r), r?.stack || '');
    });
    window.addEventListener('webglcontextlost', () => {
      window.__chiLog('WARN', 'webgl', 'WebGL context lost');
    }, true);
  }

  const COMP_PRESETS = [
    { id: 'original', label: 'Original Size', w: null, h: null },
    { id: 'custom_pick', label: 'Custom Size...', w: 0, h: 0 },
    { id: '1080p', label: '1920 x 1080 (16:9)', w: 1920, h: 1080 },
    { id: '720p', label: '1280 x 720 (16:9)', w: 1280, h: 720 },
    { id: '4k', label: '3840 x 2160 (4K)', w: 3840, h: 2160 },
    { id: '4_3_1440', label: '1920 x 1440 (4:3)', w: 1920, h: 1440 },
    { id: '4_3_1080', label: '1440 x 1080 (4:3)', w: 1440, h: 1080 },
    { id: '4_3_960', label: '1280 x 960 (4:3)', w: 1280, h: 960 },
    { id: '4_3_768', label: '1024 x 768 (4:3)', w: 1024, h: 768 },
    { id: '4_3_480', label: '640 x 480 (4:3)', w: 640, h: 480 },
    { id: '3_2', label: '1620 x 1080 (3:2)', w: 1620, h: 1080 },
    { id: '4_5', label: '1080 x 1350 (4:5)', w: 1080, h: 1350 },
    { id: 'vertical', label: '1080 x 1920 (9:16)', w: 1080, h: 1920 },
    { id: 'square', label: '1080 x 1080 (1:1)', w: 1080, h: 1080 },
    { id: 'ultrawide', label: '2560 x 1080 (21:9)', w: 2560, h: 1080 },
  ];

  const CORE_EFFECTS = [
    { id: 'ascii', name: 'ASCII' },
    { id: 'dithering', name: 'Dithering' },
    { id: 'halftone', name: 'Halftone' },
    { id: 'matrixRain', name: 'Matrix Rain' },
    { id: 'dots', name: 'Dots' },
    { id: 'contour', name: 'Contour' },
    { id: 'pixelSort', name: 'Pixel Sort' },
    { id: 'blockify', name: 'Blockify' },
    { id: 'threshold', name: 'Threshold' },
    { id: 'edgeDetection', name: 'Edge Detection' },
    { id: 'crosshatch', name: 'Crosshatch' },
    { id: 'waveLines', name: 'Wave Lines' },
    { id: 'noiseField', name: 'Noise Field' },
    { id: 'voronoi', name: 'Voronoi' },
    { id: 'vhs', name: 'VHS' },
  ];

  const TEXT_SIZE_PRESETS = [12, 18, 24, 36, 48, 64, 72, 96, 128, 180, 240];

  const CHARSET_MAP = {
    standard: ' .:-=+*#%@',
    blocks: ' ░▒▓█',
    binary: ' 01',
    detailed: " .'`^\",:;Il!i><~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$",
    minimal: ' .:#',
    alphabetic: ' .icotCOXWM',
    numeric: ' 1234567890',
    math: ' .-+×÷=≠<>≤≥∞∑∏√∫',
    emoji: ' ·•○◎●◐◑◒◓◔◕◖◗',
    custom: ' .:+*#@',
  };

  const CHARSET_OPTIONS = [
    { value: 'standard', label: 'STANDARD' },
    { value: 'blocks', label: 'BLOCKS' },
    { value: 'binary', label: 'BINARY' },
    { value: 'detailed', label: 'DETAILED' },
    { value: 'minimal', label: 'MINIMAL' },
    { value: 'alphabetic', label: 'ALPHABETIC' },
    { value: 'numeric', label: 'NUMERIC' },
    { value: 'math', label: 'MATH' },
    { value: 'emoji', label: 'SYMBOLS' },
    { value: 'custom', label: 'CUSTOM' },
  ];

  const DITHER_PALETTE_OPTIONS = [
    { value: 'gameboy', label: 'GameBoy (4)' },
    { value: 'cga', label: 'CGA (16)' },
    { value: 'nes', label: 'NES (54)' },
    { value: 'pico8', label: 'PICO-8 (16)' },
    { value: 'c64', label: 'C64 (16)' },
    { value: 'appleII', label: 'Apple II (16)' },
    { value: 'macintosh', label: 'Macintosh (16)' },
    { value: 'sepia', label: 'Sepia (5)' },
    { value: 'cyberpunk', label: 'Cyberpunk (6)' },
    { value: 'newspaper', label: 'Newspaper (2)' },
    { value: 'risograph', label: 'Risograph (5)' },
  ];

  const DEFAULT_CORE_SETTINGS = {
    character: { scale: 2, spacing: 0, set: 'standard', customChars: ' .:+*#@', outputWidth: 0 },
    image: { brightness: 0, contrast: 0, saturation: 0, hue: 0, sharpness: 0, gamma: 1, colorMode: 'color' },
    color: { colorMode: 'original', custom: '#00ff00', useOriginal: true, intensity: 1, backgroundColor: '#000000' },
    advanced: { invert: false, brightnessMapping: 1, edgeEnhance: 0, blur: 0, quantizeColors: 0, spatialWeight: 0, matchQuality: 'fast' },
    postProcessing: {
      bloom: { enabled: false, threshold: 0.3, softThreshold: 0.2, intensity: 1.5, radius: 12 },
      grain: { enabled: false, intensity: 35, size: 2, speed: 50 },
      chromatic: { enabled: false, offset: 2 },
      scanlines: { enabled: false, opacity: 0.1, spacing: 4 },
      vignette: { enabled: false, intensity: 0.5, radius: 0.5 },
      crtCurve: { enabled: false, amount: 0.1 },
      phosphor: { enabled: false, color: 'green', customColor: '#00ff00' },
    },
  };

  const DEFAULT_EFFECT_SETTINGS = {
    halftone: { shape: 'circle', angle: 45, scale: 1, dotScale: 1, spacing: 8, invert: false, colorMode: 'bw', fgColor: '#ffffff', bgColor: '#000000', brightness: 0, contrast: 0 },
    pixelSort: { direction: 'horizontal', mode: 'brightness', threshold: 0.25, streakLength: 100, intensity: 0.8, randomness: 0.3, reverse: false, brightness: 0, contrast: 0 },
    waveLines: { lineCount: 50, amplitude: 20, frequency: 1, direction: 'horizontal', lineThickness: 0.4, animate: true, colorMode: 'original', fgColor: '#ffffff', bgColor: '#000000', brightness: 0, contrast: 0 },
    dithering: {
      method: 'bayer8x8', intensity: 1, ditherScale: 1, colorMode: 'mono', colorLevels: 2, matrixSize: 4, dotSize: 8, dotShape: 'round', angle: 45,
      cmykAngles: { cyan: 15, magenta: 75, yellow: 0, black: 45 }, lineWeight: 0.5, lineSpacing: 10, layers: 2,
      brightness: 0, contrast: 0, gamma: 1, sharpen: 0,
      modulation: { enabled: false, type: 'wave', frequency: 5, amplitude: 0.1, phase: 0 },
      bleed: 0, rounding: 0, foregroundColor: '#FFFFFF', backgroundColor: '#000000', palette: 'gameboy', customPalette: [],
      paletteSize: 2, customColor: '#00ff00', useCustomColor: false,
      chromatic: { enabled: false, maxDisplace: 6, redChannel: 23, greenChannel: 50, blueChannel: 80 },
    },
    dots: { sizeMultiplier: 1, spacing: 1, shape: 'circle', gridType: 'square', colorMode: 'original', fgColor: '#ffffff', bgColor: '#000000', invert: false, brightness: 0, contrast: 0 },
    contour: { levels: 8, lineThickness: 1, fillMode: 'filled', colorMode: 'original', lineColor: '#000000', bgColor: '#ffffff', invert: false, brightness: 0, contrast: 0 },
    edgeDetection: { threshold: 0.3, lineWidth: 1, invert: false, algorithm: 'sobel', edgeColor: '#ffffff', bgColor: '#000000', colorMode: 'custom', brightness: 0, contrast: 0 },
    crosshatch: { density: 6, angle: 45, layers: 3, lineWidth: 0.15, randomness: 0, invert: false, fgColor: '#000000', bgColor: '#ffffff', brightness: 0, contrast: 0 },
    blockify: { blockSize: 8, style: 'full', borderWidth: 1, borderColor: '#000000', colorMode: 'color', brightness: 0, contrast: 0 },
    threshold: { levels: 2, dither: false, thresholdPoint: 0.5, invert: false, colorMode: 'custom', fgColor: '#ffffff', bgColor: '#000000', brightness: 0, contrast: 0 },
    noiseField: { scale: 50, intensity: 1, speed: 1, octaves: 4, noiseType: 'perlin', animate: true, distortOnly: false, brightness: 0, contrast: 0 },
    matrixRain: { characterSet: 'standard', customChars: 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789', density: 1, cellSize: 12, spacing: 0, speed: 1, trailLength: 15, rainColor: '#00ff00', bgOpacity: 0.3, glowIntensity: 1, direction: 'down', brightness: 0, contrast: 0, threshold: 0 },
    vhs: { distortion: 0.5, noise: 0.3, colorBleed: 0.5, scanlines: 0.3, trackingError: 0.2, brightness: 0, contrast: 0 },
    voronoi: { cellSize: 30, edgeWidth: 0.3, edgeColor: 0, colorMode: 0, randomize: 0.8, brightness: 0, contrast: 0 },
    am: {},
  };

  function escapeHtml(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function getDeep(obj, pathStr, fallback) {
    if (!obj) return fallback;
    const parts = pathStr.split('.');
    let cur = obj;
    for (const p of parts) {
      if (cur == null || typeof cur !== 'object') return fallback;
      cur = cur[p];
    }
    return cur === undefined ? fallback : cur;
  }

  function setDeep(obj, pathStr, val) {
    const parts = pathStr.split('.');
    let cur = obj;
    for (let i = 0; i < parts.length - 1; i++) {
      const p = parts[i];
      if (!cur[p] || typeof cur[p] !== 'object') cur[p] = {};
      cur = cur[p];
    }
    cur[parts[parts.length - 1]] = val;
  }

  function getCoreEffectSections(effectId, fx) {
    const st = fx.settings;
    const eff = fx.effectSettings[effectId] || {};
    const adjPair = (root = 'effect') => ({
      key: `${effectId}_adj`,
      title: 'Adjustments',
      controls: [
        { type: 'slider', root, path: 'brightness', label: 'Brightness', min: -100, max: 100, step: 1 },
        { type: 'slider', root, path: 'contrast', label: 'Contrast', min: -100, max: 100, step: 1 },
      ],
    });

    switch (effectId) {
      case 'ascii': {
        const ch = st.character || {};
        const col = st.color || {};
        const mainCtrls = [
          { type: 'slider', root: 'settings', path: 'character.scale', label: 'Scale', min: 1, max: 20, step: 1 },
          { type: 'slider', root: 'settings', path: 'character.spacing', label: 'Spacing', min: 0, max: 1, step: 0.05 },
          { type: 'slider', root: 'settings', path: 'character.outputWidth', label: 'Output Width', min: 0, max: 500, step: 10 },
          { type: 'select', root: 'settings', path: 'character.set', label: 'Character Set', options: CHARSET_OPTIONS, rerender: true },
        ];
        if (ch.set === 'custom') {
          mainCtrls.push({ type: 'text', root: 'settings', path: 'character.customChars', label: 'Custom Chars', placeholder: ' .:+*#@' });
        }
        const colorCtrls = [
          { type: 'select', root: 'settings', path: 'color.colorMode', label: 'Mode', options: [{ value: 'mono', label: 'Mono' }, { value: 'original', label: 'Original' }], rerender: true },
        ];
        if (col.colorMode === 'mono') {
          colorCtrls.push({ type: 'color', root: 'settings', path: 'color.custom', label: 'Character Color' });
        }
        colorCtrls.push({ type: 'color', root: 'settings', path: 'color.backgroundColor', label: 'Background' });
        colorCtrls.push({ type: 'slider', root: 'settings', path: 'color.intensity', label: 'Intensity', min: 0, max: 2, step: 0.1 });
        return [
          { key: 'ascii_main', title: 'ASCII', controls: mainCtrls },
          {
            key: 'ascii_adj',
            title: 'Adjustments',
            controls: [
              { type: 'slider', root: 'settings', path: 'image.brightness', label: 'Brightness', min: -100, max: 100, step: 1 },
              { type: 'slider', root: 'settings', path: 'image.contrast', label: 'Contrast', min: -100, max: 100, step: 1 },
              { type: 'slider', root: 'settings', path: 'image.saturation', label: 'Saturation', min: -100, max: 100, step: 1 },
              { type: 'slider', root: 'settings', path: 'image.hue', label: 'Hue Rotation', min: 0, max: 360, step: 1, unit: '°' },
              { type: 'slider', root: 'settings', path: 'image.sharpness', label: 'Sharpness', min: 0, max: 100, step: 1 },
              { type: 'slider', root: 'settings', path: 'image.gamma', label: 'Gamma', min: 0.1, max: 3, step: 0.1 },
            ],
          },
          { key: 'ascii_color', title: 'Color', controls: colorCtrls },
        ];
      }

      case 'halftone': {
        const colorCtrls = [
          { type: 'select', root: 'effect', path: 'colorMode', label: 'Mode', options: [{ value: 'bw', label: 'Mono' }, { value: 'color', label: 'Original' }], rerender: true },
        ];
        if (eff.colorMode === 'bw') {
          colorCtrls.push({ type: 'color', root: 'effect', path: 'fgColor', label: 'Foreground' });
          colorCtrls.push({ type: 'color', root: 'effect', path: 'bgColor', label: 'Background' });
        }
        return [
          {
            key: 'halftone_main',
            title: 'Halftone',
            controls: [
              { type: 'select', root: 'effect', path: 'shape', label: 'Shape', options: [{ value: 'circle', label: 'Circle' }, { value: 'square', label: 'Square' }, { value: 'diamond', label: 'Diamond' }, { value: 'line', label: 'Line' }] },
              { type: 'slider', root: 'effect', path: 'scale', label: 'Scale', min: 0.25, max: 5, step: 0.05 },
              { type: 'slider', root: 'effect', path: 'dotScale', label: 'Dot Scale', min: 0.5, max: 2, step: 0.1 },
              { type: 'slider', root: 'effect', path: 'spacing', label: 'Spacing', min: 1, max: 20, step: 1 },
              { type: 'slider', root: 'effect', path: 'angle', label: 'Angle', min: 0, max: 90, step: 5, unit: '°' },
              { type: 'checkbox', root: 'effect', path: 'invert', label: 'Invert' },
            ],
          },
          adjPair(),
          { key: 'halftone_color', title: 'Color', controls: colorCtrls },
        ];
      }

      case 'pixelSort':
        return [
          {
            key: 'pixelSort_main',
            title: 'Pixel Sort',
            controls: [
              { type: 'select', root: 'effect', path: 'direction', label: 'Direction', options: [{ value: 'horizontal', label: 'Horizontal' }, { value: 'vertical', label: 'Vertical' }, { value: 'diagonal', label: 'Diagonal' }] },
              { type: 'select', root: 'effect', path: 'mode', label: 'Sort Mode', options: [{ value: 'brightness', label: 'Brightness' }, { value: 'hue', label: 'Hue' }, { value: 'saturation', label: 'Saturation' }] },
              { type: 'slider', root: 'effect', path: 'threshold', label: 'Threshold', min: 0, max: 0.5, step: 0.05 },
              { type: 'slider', root: 'effect', path: 'streakLength', label: 'Streak Length', min: 10, max: 300, step: 10 },
              { type: 'slider', root: 'effect', path: 'intensity', label: 'Intensity', min: 0, max: 1, step: 0.05 },
              { type: 'slider', root: 'effect', path: 'randomness', label: 'Randomness', min: 0, max: 1, step: 0.05 },
              { type: 'checkbox', root: 'effect', path: 'reverse', label: 'Reverse' },
            ],
          },
          adjPair(),
        ];

      case 'waveLines': {
        const colorCtrls = [
          { type: 'select', root: 'effect', path: 'colorMode', label: 'Mode', options: [{ value: 'custom', label: 'Mono' }, { value: 'original', label: 'Original' }], rerender: true },
        ];
        if (eff.colorMode === 'custom') {
          colorCtrls.push({ type: 'color', root: 'effect', path: 'fgColor', label: 'Line Color' });
          colorCtrls.push({ type: 'color', root: 'effect', path: 'bgColor', label: 'Background' });
        }
        return [
          {
            key: 'waveLines_main',
            title: 'Wave Lines',
            controls: [
              { type: 'slider', root: 'effect', path: 'lineCount', label: 'Line Count', min: 10, max: 150, step: 5 },
              { type: 'slider', root: 'effect', path: 'amplitude', label: 'Amplitude', min: 5, max: 50, step: 1 },
              { type: 'slider', root: 'effect', path: 'frequency', label: 'Frequency', min: 0.5, max: 3, step: 0.1 },
              { type: 'slider', root: 'effect', path: 'lineThickness', label: 'Line Thickness', min: 0.5, max: 3, step: 0.1 },
              { type: 'select', root: 'effect', path: 'direction', label: 'Direction', options: [{ value: 'horizontal', label: 'Horizontal' }, { value: 'vertical', label: 'Vertical' }] },
              { type: 'checkbox', root: 'effect', path: 'animate', label: 'Animate' },
            ],
          },
          adjPair(),
          { key: 'waveLines_color', title: 'Color', controls: colorCtrls },
        ];
      }

      case 'dithering': {
        const method = eff.method || 'bayer8x8';
        const mod = eff.modulation || {};
        const mainCtrls = [
          {
            type: 'select', root: 'effect', path: 'method', label: 'Algorithm', rerender: true,
            options: [
              { value: 'floydSteinberg', label: 'Floyd-Steinberg' },
              { value: 'atkinson', label: 'Atkinson' },
              { value: 'jarvisJudiceNinke', label: 'Jarvis-Judice-Ninke' },
              { value: 'stucki', label: 'Stucki' },
              { value: 'burkes', label: 'Burkes' },
              { value: 'sierra', label: 'Sierra' },
              { value: 'sierraTwoRow', label: 'Sierra Two-Row' },
              { value: 'sierraLite', label: 'Sierra Lite' },
              { value: 'bayer2x2', label: 'Bayer 2x2' },
              { value: 'bayer4x4', label: 'Bayer 4x4' },
              { value: 'bayer8x8', label: 'Bayer 8x8' },
              { value: 'bayer16x16', label: 'Bayer 16x16' },
              { value: 'clusteredDot', label: 'Clustered Dot' },
              { value: 'blueNoise', label: 'Blue Noise' },
              { value: 'interleavedGradient', label: 'Interleaved Gradient' },
              { value: 'crosshatch', label: 'Crosshatch' },
            ],
          },
          { type: 'slider', root: 'effect', path: 'intensity', label: 'Intensity', min: 0.1, max: 2, step: 0.05 },
          { type: 'slider', root: 'effect', path: 'ditherScale', label: 'Scale', min: 0.25, max: 8, step: 0.05 },
        ];
        if (eff.colorMode === 'tonal' || eff.colorMode === 'rgb') {
          mainCtrls.push({ type: 'slider', root: 'effect', path: 'colorLevels', label: 'Levels', min: 2, max: 32, step: 1 });
        }
        if (method.startsWith('bayer') || method === 'ordered' || method === 'clusteredDot') {
          mainCtrls.push({
            type: 'select', root: 'effect', path: 'matrixSize', label: 'Matrix Size', numericValue: true,
            options: [
              { value: '2', label: '2x2 (Coarse)' },
              { value: '4', label: '4x4 (Medium)' },
              { value: '8', label: '8x8 (Fine)' },
              { value: '16', label: '16x16 (Very Fine)' },
            ],
          });
        }
        if (method === 'crosshatch') {
          mainCtrls.push({ type: 'slider', root: 'effect', path: 'lineWeight', label: 'Line Weight', min: 0.1, max: 1, step: 0.05 });
          mainCtrls.push({ type: 'slider', root: 'effect', path: 'lineSpacing', label: 'Line Spacing', min: 1, max: 50, step: 1 });
          mainCtrls.push({ type: 'slider', root: 'effect', path: 'layers', label: 'Layers', min: 1, max: 4, step: 1 });
        }
        mainCtrls.push({ type: 'checkbox', root: 'effect', path: 'modulation.enabled', label: 'Modulation', rerender: true });
        if (mod.enabled) {
          mainCtrls.push({
            type: 'select', root: 'effect', path: 'modulation.type', label: 'Mod Type',
            options: [
              { value: 'wave', label: 'Wave' },
              { value: 'grid', label: 'Grid' },
              { value: 'radial', label: 'Radial' },
              { value: 'horizontal', label: 'Horizontal' },
              { value: 'rgbSplit', label: 'RGB Split' },
            ],
          });
          mainCtrls.push({ type: 'slider', root: 'effect', path: 'modulation.frequency', label: 'Mod Frequency', min: 1, max: 20, step: 1 });
          mainCtrls.push({ type: 'slider', root: 'effect', path: 'modulation.amplitude', label: 'Mod Amplitude', min: 0, max: 10, step: 0.1 });
        }

        const colorCtrls = [
          {
            type: 'select', root: 'effect', path: 'colorMode', label: 'Mode', rerender: true,
            options: [
              { value: 'mono', label: 'Mono' },
              { value: 'tonal', label: 'Tonal' },
              { value: 'indexed', label: 'Palette' },
              { value: 'rgb', label: 'RGB' },
              { value: 'original', label: 'Original' },
            ],
          },
        ];
        if (eff.colorMode === 'indexed') {
          colorCtrls.push({ type: 'select', root: 'effect', path: 'palette', label: 'Palette', options: DITHER_PALETTE_OPTIONS });
        }
        if (eff.colorMode === 'mono' || eff.colorMode === 'tonal') {
          colorCtrls.push({ type: 'color', root: 'effect', path: 'foregroundColor', label: 'Foreground' });
          colorCtrls.push({ type: 'color', root: 'effect', path: 'backgroundColor', label: 'Background' });
        }
        if (eff.colorMode === 'original') {
          colorCtrls.push({ type: 'color', root: 'effect', path: 'backgroundColor', label: 'Background' });
        }
        if (eff.colorMode === 'rgb') {
          colorCtrls.push({ type: 'slider', root: 'effect', path: 'paletteSize', label: 'Color Depth', min: 2, max: 64, step: 1 });
        }

        return [
          { key: 'dithering_main', title: 'Dithering', controls: mainCtrls },
          {
            key: 'dithering_adj',
            title: 'Adjustments',
            controls: [
              { type: 'slider', root: 'effect', path: 'brightness', label: 'Brightness', min: -100, max: 100, step: 1 },
              { type: 'slider', root: 'effect', path: 'contrast', label: 'Contrast', min: -100, max: 100, step: 1 },
              { type: 'slider', root: 'effect', path: 'gamma', label: 'Gamma', min: 0.5, max: 2, step: 0.05 },
              { type: 'slider', root: 'effect', path: 'sharpen', label: 'Sharpen', min: -1, max: 1, step: 0.1 },
            ],
          },
          { key: 'dithering_color', title: 'Color', controls: colorCtrls },
          {
            key: 'dithering_chromatic',
            title: 'Chromatic Effects',
            defaultCollapsed: !(eff.chromatic && eff.chromatic.enabled),
            controls: [
              { type: 'checkbox', root: 'effect', path: 'chromatic.enabled', label: 'Enabled' },
              { type: 'slider', root: 'effect', path: 'chromatic.maxDisplace', label: 'Max Displace', min: 0, max: 50, step: 1, unit: 'px' },
              { type: 'slider', root: 'effect', path: 'chromatic.redChannel', label: 'Red Channel', min: 0, max: 360, step: 1 },
              { type: 'slider', root: 'effect', path: 'chromatic.greenChannel', label: 'Green Channel', min: 0, max: 360, step: 1 },
              { type: 'slider', root: 'effect', path: 'chromatic.blueChannel', label: 'Blue Channel', min: 0, max: 360, step: 1 },
            ],
          },
        ];
      }

      case 'dots': {
        const colorCtrls = [
          { type: 'select', root: 'effect', path: 'colorMode', label: 'Mode', options: [{ value: 'custom', label: 'Mono' }, { value: 'original', label: 'Original' }], rerender: true },
        ];
        if (eff.colorMode === 'custom') {
          colorCtrls.push({ type: 'color', root: 'effect', path: 'fgColor', label: 'Dot Color' });
          colorCtrls.push({ type: 'color', root: 'effect', path: 'bgColor', label: 'Background' });
        }
        return [
          {
            key: 'dots_main',
            title: 'Dots',
            controls: [
              { type: 'select', root: 'effect', path: 'shape', label: 'Shape', options: [{ value: 'circle', label: 'Circle' }, { value: 'square', label: 'Square' }, { value: 'diamond', label: 'Diamond' }] },
              { type: 'select', root: 'effect', path: 'gridType', label: 'Grid Type', options: [{ value: 'square', label: 'Square Grid' }, { value: 'hex', label: 'Hexagonal Grid' }] },
              { type: 'slider', root: 'effect', path: 'sizeMultiplier', label: 'Size', min: 0.5, max: 2, step: 0.1 },
              { type: 'slider', root: 'effect', path: 'spacing', label: 'Spacing', min: 0.5, max: 2, step: 0.1 },
              { type: 'checkbox', root: 'effect', path: 'invert', label: 'Invert' },
            ],
          },
          adjPair(),
          { key: 'dots_color', title: 'Color', controls: colorCtrls },
        ];
      }

      case 'contour': {
        const colorCtrls = [
          { type: 'select', root: 'effect', path: 'colorMode', label: 'Mode', options: [{ value: 'custom', label: 'Mono' }, { value: 'original', label: 'Original' }], rerender: true },
        ];
        if (eff.colorMode === 'custom') {
          colorCtrls.push({ type: 'color', root: 'effect', path: 'lineColor', label: 'Line Color' });
          colorCtrls.push({ type: 'color', root: 'effect', path: 'bgColor', label: 'Background' });
        }
        return [
          {
            key: 'contour_main',
            title: 'Contour',
            controls: [
              { type: 'select', root: 'effect', path: 'fillMode', label: 'Fill Mode', options: [{ value: 'filled', label: 'Filled Bands' }, { value: 'lines', label: 'Lines Only' }] },
              { type: 'slider', root: 'effect', path: 'levels', label: 'Levels', min: 3, max: 20, step: 1 },
              { type: 'slider', root: 'effect', path: 'lineThickness', label: 'Line Thickness', min: 0.5, max: 3, step: 0.25 },
              { type: 'checkbox', root: 'effect', path: 'invert', label: 'Invert' },
            ],
          },
          adjPair(),
          { key: 'contour_color', title: 'Color', controls: colorCtrls },
        ];
      }

      case 'edgeDetection': {
        const colorCtrls = [
          { type: 'select', root: 'effect', path: 'colorMode', label: 'Mode', options: [{ value: 'custom', label: 'Mono' }, { value: 'original', label: 'Original' }], rerender: true },
        ];
        if (eff.colorMode === 'custom') {
          colorCtrls.push({ type: 'color', root: 'effect', path: 'edgeColor', label: 'Edge Color' });
          colorCtrls.push({ type: 'color', root: 'effect', path: 'bgColor', label: 'Background' });
        }
        return [
          {
            key: 'edgeDetection_main',
            title: 'Edge Detection',
            controls: [
              { type: 'select', root: 'effect', path: 'algorithm', label: 'Algorithm', options: [{ value: 'sobel', label: 'Sobel' }, { value: 'prewitt', label: 'Prewitt' }, { value: 'laplacian', label: 'Laplacian' }] },
              { type: 'slider', root: 'effect', path: 'threshold', label: 'Threshold', min: 0.1, max: 0.8, step: 0.05 },
              { type: 'slider', root: 'effect', path: 'lineWidth', label: 'Line Width', min: 0.5, max: 4, step: 0.5 },
              { type: 'checkbox', root: 'effect', path: 'invert', label: 'Invert' },
            ],
          },
          adjPair(),
          { key: 'edgeDetection_color', title: 'Color', controls: colorCtrls },
        ];
      }

      case 'crosshatch':
        return [
          {
            key: 'crosshatch_main',
            title: 'Crosshatch',
            controls: [
              { type: 'slider', root: 'effect', path: 'density', label: 'Density', min: 2, max: 12, step: 1 },
              { type: 'slider', root: 'effect', path: 'layers', label: 'Layers', min: 1, max: 4, step: 1 },
              { type: 'slider', root: 'effect', path: 'angle', label: 'Angle', min: 0, max: 90, step: 5, unit: '°' },
              { type: 'slider', root: 'effect', path: 'lineWidth', label: 'Line Width', min: 0.5, max: 3, step: 0.25 },
              { type: 'slider', root: 'effect', path: 'randomness', label: 'Randomness', min: 0, max: 1, step: 0.05 },
              { type: 'checkbox', root: 'effect', path: 'invert', label: 'Invert' },
            ],
          },
          adjPair(),
          {
            key: 'crosshatch_color',
            title: 'Color',
            controls: [
              { type: 'color', root: 'effect', path: 'fgColor', label: 'Line Color' },
              { type: 'color', root: 'effect', path: 'bgColor', label: 'Background' },
            ],
          },
        ];

      case 'blockify': {
        const colorCtrls = [
          { type: 'select', root: 'effect', path: 'colorMode', label: 'Mode', options: [{ value: 'color', label: 'Preserve Colors' }, { value: 'grayscale', label: 'Grayscale' }] },
        ];
        if ((eff.borderWidth ?? 1) > 0) {
          colorCtrls.push({ type: 'color', root: 'effect', path: 'borderColor', label: 'Border Color' });
        }
        return [
          {
            key: 'blockify_main',
            title: 'Blockify',
            controls: [
              { type: 'select', root: 'effect', path: 'style', label: 'Style', options: [{ value: 'full', label: 'Full Blocks' }, { value: 'shaded', label: 'Shaded' }, { value: 'outline', label: 'Outline' }] },
              { type: 'slider', root: 'effect', path: 'blockSize', label: 'Block Size', min: 4, max: 20, step: 1 },
              { type: 'slider', root: 'effect', path: 'borderWidth', label: 'Border Width', min: 0, max: 3, step: 0.5, rerenderOnChange: true },
            ],
          },
          adjPair(),
          { key: 'blockify_color', title: 'Color', controls: colorCtrls },
        ];
      }

      case 'threshold': {
        const colorCtrls = [
          { type: 'select', root: 'effect', path: 'colorMode', label: 'Mode', options: [{ value: 'custom', label: 'Mono' }, { value: 'color', label: 'Original' }], rerender: true },
        ];
        if (eff.colorMode === 'custom') {
          colorCtrls.push({ type: 'color', root: 'effect', path: 'fgColor', label: 'Foreground' });
          colorCtrls.push({ type: 'color', root: 'effect', path: 'bgColor', label: 'Background' });
        }
        return [
          {
            key: 'threshold_main',
            title: 'Threshold',
            controls: [
              { type: 'slider', root: 'effect', path: 'levels', label: 'Levels', min: 2, max: 8, step: 1 },
              { type: 'slider', root: 'effect', path: 'thresholdPoint', label: 'Threshold Point', min: 0.1, max: 0.9, step: 0.05 },
              { type: 'checkbox', root: 'effect', path: 'dither', label: 'Dither' },
              { type: 'checkbox', root: 'effect', path: 'invert', label: 'Invert' },
            ],
          },
          adjPair(),
          { key: 'threshold_color', title: 'Color', controls: colorCtrls },
        ];
      }

      case 'noiseField':
        return [
          {
            key: 'noiseField_main',
            title: 'Noise Field',
            controls: [
              { type: 'select', root: 'effect', path: 'noiseType', label: 'Noise Type', options: [{ value: 'perlin', label: 'Perlin' }, { value: 'simplex', label: 'Simplex' }, { value: 'worley', label: 'Worley' }] },
              { type: 'slider', root: 'effect', path: 'scale', label: 'Scale', min: 10, max: 100, step: 5 },
              { type: 'slider', root: 'effect', path: 'intensity', label: 'Intensity', min: 0.5, max: 3, step: 0.1 },
              { type: 'slider', root: 'effect', path: 'octaves', label: 'Octaves', min: 1, max: 8, step: 1 },
              { type: 'slider', root: 'effect', path: 'speed', label: 'Speed', min: 0.1, max: 3, step: 0.1 },
              { type: 'checkbox', root: 'effect', path: 'animate', label: 'Animate' },
              { type: 'checkbox', root: 'effect', path: 'distortOnly', label: 'Distort Only' },
            ],
          },
          adjPair(),
        ];

      case 'matrixRain': {
        const mainCtrls = [
          { type: 'select', root: 'effect', path: 'characterSet', label: 'Character Set', options: CHARSET_OPTIONS, rerender: true },
        ];
        if (eff.characterSet === 'custom') {
          mainCtrls.push({ type: 'text', root: 'effect', path: 'customChars', label: 'Custom Chars', placeholder: 'Enter characters...' });
        }
        mainCtrls.push(
          { type: 'slider', root: 'effect', path: 'cellSize', label: 'Cell Size', min: 4, max: 32, step: 1 },
          { type: 'slider', root: 'effect', path: 'spacing', label: 'Spacing', min: 0, max: 1, step: 0.05 },
          { type: 'slider', root: 'effect', path: 'speed', label: 'Speed', min: 0.5, max: 3, step: 0.1 },
          { type: 'slider', root: 'effect', path: 'trailLength', label: 'Trail Length', min: 5, max: 30, step: 1 },
          { type: 'select', root: 'effect', path: 'direction', label: 'Direction', options: [{ value: 'down', label: 'Down' }, { value: 'up', label: 'Up' }, { value: 'left', label: 'Left' }, { value: 'right', label: 'Right' }] },
          { type: 'slider', root: 'effect', path: 'glowIntensity', label: 'Glow', min: 0, max: 2, step: 0.1 },
          { type: 'slider', root: 'effect', path: 'bgOpacity', label: 'BG Opacity', min: 0, max: 1, step: 0.05 }
        );
        return [
          { key: 'matrixRain_main', title: 'Matrix Rain', controls: mainCtrls },
          {
            key: 'matrixRain_adj',
            title: 'Adjustments',
            controls: [
              { type: 'slider', root: 'effect', path: 'brightness', label: 'Brightness', min: -100, max: 100, step: 1 },
              { type: 'slider', root: 'effect', path: 'contrast', label: 'Contrast', min: -100, max: 100, step: 1 },
              { type: 'slider', root: 'effect', path: 'threshold', label: 'Threshold', min: 0, max: 0.5, step: 0.01 },
            ],
          },
          {
            key: 'matrixRain_color',
            title: 'Color',
            controls: [{ type: 'color', root: 'effect', path: 'rainColor', label: 'Rain Color' }],
          },
        ];
      }

      case 'vhs':
        return [
          {
            key: 'vhs_main',
            title: 'VHS',
            controls: [
              { type: 'slider', root: 'effect', path: 'distortion', label: 'Distortion', min: 0, max: 1, step: 0.05 },
              { type: 'slider', root: 'effect', path: 'noise', label: 'Noise', min: 0, max: 1, step: 0.05 },
              { type: 'slider', root: 'effect', path: 'colorBleed', label: 'Color Bleed', min: 0, max: 1, step: 0.05 },
              { type: 'slider', root: 'effect', path: 'scanlines', label: 'Scanlines', min: 0, max: 1, step: 0.05 },
              { type: 'slider', root: 'effect', path: 'trackingError', label: 'Tracking Error', min: 0, max: 1, step: 0.05 },
            ],
          },
          adjPair(),
        ];

      case 'voronoi':
        return [
          {
            key: 'voronoi_main',
            title: 'Voronoi',
            controls: [
              { type: 'slider', root: 'effect', path: 'cellSize', label: 'Cell Size', min: 10, max: 100, step: 5 },
              { type: 'slider', root: 'effect', path: 'edgeWidth', label: 'Edge Width', min: 0, max: 1, step: 0.05 },
              { type: 'select', root: 'effect', path: 'edgeColor', label: 'Edge Color', numericValue: true, options: [{ value: '0', label: 'Black' }, { value: '1', label: 'White' }, { value: '2', label: 'Darkened' }] },
              { type: 'select', root: 'effect', path: 'colorMode', label: 'Color Mode', numericValue: true, options: [{ value: '0', label: 'Cell Average' }, { value: '1', label: 'Center Sample' }, { value: '2', label: 'Gradient' }] },
              { type: 'slider', root: 'effect', path: 'randomize', label: 'Randomize', min: 0, max: 1, step: 0.05 },
            ],
          },
          adjPair(),
        ];

      default:
        return [];
    }
  }

  function getProcessingSection(effectId) {
    if (effectId === 'ascii') {
      return {
        key: 'core_processing',
        title: 'Processing',
        defaultCollapsed: true,
        controls: [
          { type: 'checkbox', root: 'settings', path: 'advanced.invert', label: 'Invert' },
          { type: 'slider', root: 'settings', path: 'advanced.brightnessMapping', label: 'Brightness Map', min: 0.1, max: 2, step: 0.05 },
          { type: 'slider', root: 'settings', path: 'advanced.edgeEnhance', label: 'Edge Enhance', min: 0, max: 100, step: 1 },
          { type: 'slider', root: 'settings', path: 'advanced.blur', label: 'Blur', min: 0, max: 10, step: 0.5 },
          { type: 'slider', root: 'settings', path: 'advanced.quantizeColors', label: 'Quantize Colors', min: 0, max: 256, step: 1 },
          { type: 'slider', root: 'settings', path: 'advanced.spatialWeight', label: 'Shape Matching', min: 0, max: 1, step: 0.05 },
        ],
      };
    }
    if (effectId === 'dithering') {
      return {
        key: 'core_processing',
        title: 'Processing',
        defaultCollapsed: true,
        controls: [
          { type: 'slider', root: 'settings', path: 'advanced.brightnessMapping', label: 'Brightness Map', min: 0.1, max: 2, step: 0.05 },
          { type: 'slider', root: 'settings', path: 'advanced.edgeEnhance', label: 'Edge Enhance', min: 0, max: 100, step: 1 },
          { type: 'slider', root: 'settings', path: 'advanced.blur', label: 'Blur', min: 0, max: 10, step: 0.5 },
          { type: 'slider', root: 'settings', path: 'advanced.quantizeColors', label: 'Quantize Colors', min: 0, max: 256, step: 1 },
        ],
      };
    }
    return null;
  }

  function getPostProcessingSection(fx) {
    const pp = (fx.settings && fx.settings.postProcessing) || {};
    const ctrls = [];
    ctrls.push({ type: 'checkbox', root: 'settings', path: 'postProcessing.bloom.enabled', label: 'Bloom', rerender: true });
    if (pp.bloom && pp.bloom.enabled) {
      ctrls.push({ type: 'slider', root: 'settings', path: 'postProcessing.bloom.threshold', label: 'Bloom Threshold', min: 0, max: 1, step: 0.05 });
      ctrls.push({ type: 'slider', root: 'settings', path: 'postProcessing.bloom.softThreshold', label: 'Soft Threshold', min: 0, max: 1, step: 0.05 });
      ctrls.push({ type: 'slider', root: 'settings', path: 'postProcessing.bloom.intensity', label: 'Bloom Intensity', min: 0, max: 2, step: 0.1 });
      ctrls.push({ type: 'slider', root: 'settings', path: 'postProcessing.bloom.radius', label: 'Bloom Radius', min: 1, max: 20, step: 1 });
    }
    ctrls.push({ type: 'checkbox', root: 'settings', path: 'postProcessing.grain.enabled', label: 'Grain', rerender: true });
    if (pp.grain && pp.grain.enabled) {
      ctrls.push({ type: 'slider', root: 'settings', path: 'postProcessing.grain.intensity', label: 'Grain Intensity', min: 0, max: 200, step: 1 });
      ctrls.push({ type: 'slider', root: 'settings', path: 'postProcessing.grain.size', label: 'Grain Size', min: 1, max: 10, step: 1 });
      ctrls.push({ type: 'slider', root: 'settings', path: 'postProcessing.grain.speed', label: 'Grain Speed', min: 1, max: 200, step: 1 });
    }
    ctrls.push({ type: 'checkbox', root: 'settings', path: 'postProcessing.chromatic.enabled', label: 'Chromatic', rerender: true });
    if (pp.chromatic && pp.chromatic.enabled) {
      ctrls.push({ type: 'slider', root: 'settings', path: 'postProcessing.chromatic.offset', label: 'Chromatic Offset', min: 0, max: 50, step: 1 });
    }
    ctrls.push({ type: 'checkbox', root: 'settings', path: 'postProcessing.scanlines.enabled', label: 'Scanlines', rerender: true });
    if (pp.scanlines && pp.scanlines.enabled) {
      ctrls.push({ type: 'slider', root: 'settings', path: 'postProcessing.scanlines.opacity', label: 'Scanline Opacity', min: 0, max: 1, step: 0.05 });
      ctrls.push({ type: 'slider', root: 'settings', path: 'postProcessing.scanlines.spacing', label: 'Scanline Spacing', min: 1, max: 20, step: 1 });
    }
    ctrls.push({ type: 'checkbox', root: 'settings', path: 'postProcessing.vignette.enabled', label: 'Vignette', rerender: true });
    if (pp.vignette && pp.vignette.enabled) {
      ctrls.push({ type: 'slider', root: 'settings', path: 'postProcessing.vignette.intensity', label: 'Vignette Intensity', min: 0, max: 1, step: 0.05 });
      ctrls.push({ type: 'slider', root: 'settings', path: 'postProcessing.vignette.radius', label: 'Vignette Radius', min: 0, max: 1, step: 0.05 });
    }
    ctrls.push({ type: 'checkbox', root: 'settings', path: 'postProcessing.crtCurve.enabled', label: 'CRT Curve', rerender: true });
    if (pp.crtCurve && pp.crtCurve.enabled) {
      ctrls.push({ type: 'slider', root: 'settings', path: 'postProcessing.crtCurve.amount', label: 'CRT Amount', min: 0, max: 0.5, step: 0.01 });
    }
    ctrls.push({ type: 'checkbox', root: 'settings', path: 'postProcessing.phosphor.enabled', label: 'Phosphor', rerender: true });
    if (pp.phosphor && pp.phosphor.enabled) {
      ctrls.push({
        type: 'select', root: 'settings', path: 'postProcessing.phosphor.color', label: 'Phosphor Color', rerender: true,
        options: [
          { value: 'green', label: 'Green' },
          { value: 'amber', label: 'Amber' },
          { value: 'white', label: 'White' },
          { value: 'custom', label: 'Custom' },
        ],
      });
      if (pp.phosphor.color === 'custom') {
        ctrls.push({ type: 'color', root: 'settings', path: 'postProcessing.phosphor.customColor', label: 'Custom Phosphor' });
      }
    }
    return {
      key: 'post_processing',
      title: 'Post-Processing',
      defaultCollapsed: true,
      controls: ctrls,
    };
  }

  const BLEND_MODES = [
    { value: 'source-over', label: 'Normal' },
    { value: 'dissolve', label: 'Dissolve' },
    { value: 'darken', label: 'Darken' },
    { value: 'multiply', label: 'Multiply' },
    { value: 'color-burn', label: 'Color Burn' },
    { value: 'linear-burn', label: 'Linear Burn' },
    { value: 'darker-color', label: 'Darker Color' },
    { value: 'lighten', label: 'Lighten' },
    { value: 'screen', label: 'Screen' },
    { value: 'color-dodge', label: 'Color Dodge' },
    { value: 'lighter', label: 'Linear Dodge (Add)' },
    { value: 'lighter-color', label: 'Lighter Color' },
    { value: 'overlay', label: 'Overlay' },
    { value: 'soft-light', label: 'Soft Light' },
    { value: 'hard-light', label: 'Hard Light' },
    { value: 'vivid-light', label: 'Vivid Light' },
    { value: 'linear-light', label: 'Linear Light' },
    { value: 'pin-light', label: 'Pin Light' },
    { value: 'hard-mix', label: 'Hard Mix' },
    { value: 'difference', label: 'Difference' },
    { value: 'exclusion', label: 'Exclusion' },
    { value: 'subtract', label: 'Subtract' },
    { value: 'divide', label: 'Divide' },
    { value: 'hue', label: 'Hue' },
    { value: 'saturation', label: 'Saturation' },
    { value: 'color', label: 'Color' },
    { value: 'luminosity', label: 'Luminosity' },
    { value: 'stencil-alpha', label: 'Stencil Alpha' },
    { value: 'silhouette-alpha', label: 'Silhouette Alpha' },
  ];

  function getBlendModes() {
    const ext = window.__chiBlendModes?.MODES;
    if (Array.isArray(ext) && ext.length > 0) return ext;
    return BLEND_MODES;
  }

  const EASINGS = ['linear', 'easeInOut', 'easeOut', 'easeIn', 'hold'];

  const FLOW_PRESETS = [
    { id: 'linear', name: 'Linear', mode: 'linear', bezier: [0, 0, 1, 1] },
    { id: 'easyEase', name: 'Easy Ease', mode: 'bezier', bezier: [0.33, 0, 0.67, 1] },
    { id: 'smooth', name: 'Smooth', mode: 'bezier', bezier: [0.45, 0, 0.55, 1] },
    { id: 'snappy', name: 'Snappy', mode: 'bezier', bezier: [0.19, 1, 0.22, 1] },
    { id: 'inQuad', name: 'In Quad', mode: 'bezier', bezier: [0.11, 0, 0.5, 0] },
    { id: 'outQuad', name: 'Out Quad', mode: 'bezier', bezier: [0.5, 1, 0.89, 1] },
    { id: 'inOutQuad', name: 'InOut Quad', mode: 'bezier', bezier: [0.45, 0, 0.55, 1] },
    { id: 'inCubic', name: 'In Cubic', mode: 'bezier', bezier: [0.32, 0, 0.67, 0] },
    { id: 'outCubic', name: 'Out Cubic', mode: 'bezier', bezier: [0.33, 1, 0.68, 1] },
    { id: 'inOutCubic', name: 'InOut Cubic', mode: 'bezier', bezier: [0.65, 0, 0.35, 1] },
    { id: 'inQuart', name: 'In Quart', mode: 'bezier', bezier: [0.5, 0, 0.75, 0] },
    { id: 'outQuart', name: 'Out Quart', mode: 'bezier', bezier: [0.25, 1, 0.5, 1] },
    { id: 'inOutQuart', name: 'InOut Quart', mode: 'bezier', bezier: [0.76, 0, 0.24, 1] },
    { id: 'inQuint', name: 'In Quint', mode: 'bezier', bezier: [0.64, 0, 0.78, 0] },
    { id: 'outQuint', name: 'Out Quint', mode: 'bezier', bezier: [0.22, 1, 0.36, 1] },
    { id: 'inOutQuint', name: 'InOut Quint', mode: 'bezier', bezier: [0.83, 0, 0.17, 1] },
    { id: 'inExpo', name: 'In Expo', mode: 'bezier', bezier: [0.7, 0, 0.84, 0] },
    { id: 'outExpo', name: 'Out Expo', mode: 'bezier', bezier: [0.16, 1, 0.3, 1] },
    { id: 'inOutExpo', name: 'InOut Expo', mode: 'bezier', bezier: [0.87, 0, 0.13, 1] },
    { id: 'inCirc', name: 'In Circ', mode: 'bezier', bezier: [0.55, 0, 1, 0.45] },
    { id: 'outCirc', name: 'Out Circ', mode: 'bezier', bezier: [0, 0.55, 0.45, 1] },
    { id: 'inOutCirc', name: 'InOut Circ', mode: 'bezier', bezier: [0.85, 0, 0.15, 1] },
    { id: 'outBack', name: 'Out Back', mode: 'bezier', bezier: [0.34, 1.56, 0.64, 1] },
    { id: 'inBack', name: 'In Back', mode: 'bezier', bezier: [0.36, 0, 0.66, -0.56] },
    { id: 'inOutBack', name: 'InOut Back', mode: 'bezier', bezier: [0.68, -0.55, 0.27, 1.55] },
    { id: 'whip', name: 'Whip', mode: 'bezier', bezier: [0.85, 0, 0.15, 1] },
    { id: 'pop', name: 'Pop', mode: 'bezier', bezier: [0.22, 1.4, 0.36, 1] },
    { id: 'hold', name: 'Hold', mode: 'hold', bezier: [0, 0, 1, 1] },
  ];

  let HEADER_W = (() => {
    try {
      const saved = parseInt(localStorage.getItem('chi_tl_header_w') || '', 10);
      if (Number.isFinite(saved) && saved >= 200 && saved <= 640) return saved;
    } catch {}
    return 440;
  })();
  const uid = (p = 'id') => `${p}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const deepClone = (obj) => {
    try { return structuredClone(obj); } catch { return JSON.parse(JSON.stringify(obj)); }
  };

  function formatTimecode(sec, fps = 30) {
    const s = Math.max(0, sec);
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const secs = Math.floor(s % 60);
    const frames = Math.floor((s - Math.floor(s)) * fps + 1e-4) % Math.round(fps);
    const p2 = (n) => String(n).padStart(2, '0');
    return `${p2(hrs)}:${p2(mins)}:${p2(secs)}:${p2(frames)}`;
  }

  function formatShortTime(sec) {
    const s = Math.max(0, sec);
    const m = Math.floor(s / 60);
    const r = (s % 60).toFixed(1);
    return m > 0 ? `${m}m${r}s` : `${r}s`;
  }

  function evalCubicBezier(x, x1, y1, x2, y2) {
    const tTarget = clamp(x, 0, 1);
    if (tTarget <= 0) return 0;
    if (tTarget >= 1) return 1;
    const cx = 3 * x1;
    const bx = 3 * (x2 - x1) - cx;
    const ax = 1 - cx - bx;
    const cy = 3 * y1;
    const by = 3 * (y2 - y1) - cy;
    const ay = 1 - cy - by;
    const sampleX = (u) => ((ax * u + bx) * u + cx) * u;
    const sampleDX = (u) => (3 * ax * u + 2 * bx) * u + cx;
    const sampleY = (u) => ((ay * u + by) * u + cy) * u;

    let u = tTarget;
    for (let i = 0; i < 6; i++) {
      const err = sampleX(u) - tTarget;
      if (Math.abs(err) < 1e-5) return sampleY(u);
      const dx = sampleDX(u);
      if (Math.abs(dx) < 1e-6) break;
      u = clamp(u - err / dx, 0, 1);
    }
    let lo = 0;
    let hi = 1;
    u = tTarget;
    for (let i = 0; i < 14; i++) {
      const sx = sampleX(u);
      if (Math.abs(sx - tTarget) < 1e-5) break;
      if (sx < tTarget) lo = u;
      else hi = u;
      u = 0.5 * (lo + hi);
    }
    return sampleY(u);
  }

  function getKeyframeCurve(kf) {
    if (!kf) return { mode: 'linear', bezier: [0, 0, 1, 1] };
    if (kf.ease === 'hold') return { mode: 'hold', bezier: [0, 0, 1, 1] };
    if (Array.isArray(kf.bezier) && kf.bezier.length === 4) {
      const b = kf.bezier;
      const isLin = Math.abs(b[0] - b[1]) < 1e-3 && Math.abs(b[2] - b[3]) < 1e-3 && kf.ease === 'linear';
      return { mode: isLin ? 'linear' : 'bezier', bezier: [b[0], b[1], b[2], b[3]] };
    }
    switch (kf.ease) {
      case 'easeIn': return { mode: 'bezier', bezier: [0.42, 0, 1, 1] };
      case 'easeOut': return { mode: 'bezier', bezier: [0, 0, 0.58, 1] };
      case 'easeInOut': return { mode: 'bezier', bezier: [0.33, 0, 0.67, 1] };
      default: return { mode: 'linear', bezier: [0, 0, 1, 1] };
    }
  }

  function applyEase(t, ease, bezier = null) {
    const x = clamp(t, 0, 1);
    if (ease === 'hold') return 0;
    if (ease === 'linear') return x;
    if (Array.isArray(bezier) && bezier.length === 4) {
      return evalCubicBezier(x, bezier[0], bezier[1], bezier[2], bezier[3]);
    }
    switch (ease) {
      case 'easeIn': return evalCubicBezier(x, 0.42, 0, 1, 1);
      case 'easeOut': return evalCubicBezier(x, 0, 0, 0.58, 1);
      case 'easeInOut': return evalCubicBezier(x, 0.33, 0, 0.67, 1);
      default: return x;
    }
  }

  const NON_KEYFRAMEABLE_FX_PATHS = new Set([
    'character.scale',
    'character.outputWidth',
    'character.set',
    'character.customChars',
    'characterSet',
    'customChars',
  ]);

  function isEffectCtrlKeyframeable(ctrl) {
    if (!ctrl || !ctrl.path) return false;
    if (ctrl.type !== 'slider' && ctrl.type !== 'color' && ctrl.type !== 'checkbox' && ctrl.type !== 'select') return false;
    return !NON_KEYFRAMEABLE_FX_PATHS.has(ctrl.path);
  }

  function isHexColor(v) {
    return typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
  }

  function lerpHexColor(hexA, hexB, frac) {
    const a = isHexColor(hexA) ? hexA : '#000000';
    const b = isHexColor(hexB) ? hexB : '#ffffff';
    const ar = parseInt(a.slice(1, 3), 16), ag = parseInt(a.slice(3, 5), 16), ab = parseInt(a.slice(5, 7), 16);
    const br = parseInt(b.slice(1, 3), 16), bg = parseInt(b.slice(3, 5), 16), bb = parseInt(b.slice(5, 7), 16);
    const r = clamp(Math.round(ar + (br - ar) * frac), 0, 255);
    const g = clamp(Math.round(ag + (bg - ag) * frac), 0, 255);
    const bl = clamp(Math.round(ab + (bb - ab) * frac), 0, 255);
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1);
  }

  function evalKeyframed(baseVal, kfList, localT) {
    if (!kfList || kfList.length === 0) return baseVal;
    const sorted = kfList;
    if (localT <= sorted[0].t) return sorted[0].v;
    const last = sorted[sorted.length - 1];
    if (localT >= last.t) return last.v;
    for (let i = 0; i < sorted.length - 1; i++) {
      const a = sorted[i];
      const b = sorted[i + 1];
      if (localT >= a.t && localT <= b.t) {
        const span = b.t - a.t;
        if (span <= 1e-6) return b.v;
        // Booleans and non-color discrete enums always step cleanly (Hold keyframes)
        if (typeof a.v === 'boolean' || (typeof a.v === 'string' && !isHexColor(a.v))) {
          return a.v;
        }
        // Smooth RGB color interpolation with Flow Bezier easing!
        if (isHexColor(a.v) && isHexColor(b.v)) {
          if (a.ease === 'hold' || a.outType === 'hold') return a.v;
          const frac = applyEase((localT - a.t) / span, a.ease || 'linear', a.bezier || null);
          return lerpHexColor(a.v, b.v, frac);
        }
        // Numeric (slider / transform) cubic-bezier interpolation
        if (a.ease === 'hold' || a.outType === 'hold') return Number(a.v);
        const frac = applyEase((localT - a.t) / span, a.ease || 'linear', a.bezier || null);
        return Number(a.v) + (Number(b.v) - Number(a.v)) * frac;
      }
    }
    return baseVal;
  }

  const TEXT_EFFECTS = [
    { value: 'none', label: 'None' },
    { value: 'typewriter', label: 'Typewriter' },
    { value: 'fadeUp', label: 'Fade Up By Char' },
    { value: 'scalePop', label: 'Scale Pop' },
    { value: 'trackingIn', label: 'Tracking Expand' },
    { value: 'wave', label: 'Wave Bounce' },
    { value: 'wiggle', label: 'Wiggly Selector' },
    { value: 'glitch', label: 'Glitch Scramble' },
    { value: 'rgbSplit', label: 'RGB Split' },
    { value: 'extrude', label: '3D Extrude' },
    { value: 'skewSlide', label: 'Kinetic Skew' },
  ];

  const DEFAULT_FONTS = [
    'Geist', 'Geist Mono', 'IBM Plex Mono', 'Arial', 'Arial Black', 'Bahnschrift', 'Calibri', 'Cambria',
    'Comic Sans MS', 'Consolas', 'Courier New', 'Franklin Gothic Medium',
    'Georgia', 'Impact', 'Lucida Console', 'Palatino Linotype', 'Segoe UI',
    'Tahoma', 'Times New Roman', 'Trebuchet MS', 'Verdana',
  ];

  function defaultTextProps() {
    return {
      text: 'New Text',
      fontFamily: 'Geist',
      fontWeight: '400',
      kerningMode: 'metrics', // 'metrics' | 'optical'
      italic: false,
      uppercase: false,
      fontSize: 96,
      tracking: 0,
      lineHeight: 1.18,
      align: 'center',
      fillEnabled: true,
      color: '#ffffff',
      strokeWidth: 0,
      strokeColor: '#000000',
      shadowBlur: 0,
      shadowOffsetX: 4,
      shadowOffsetY: 4,
      shadowColor: '#000000',
      shadowAlpha: 0.75,
      glowBlur: 0,
      glowColor: '#5ba8ff',
      bgColor: '#000000',
      bgAlpha: 0,
      bgPad: 18,
      textEffect: 'none',
      fxProgress: 100,
      fxAmount: 40,
      fxSpeed: 3,
      fxStagger: 50,
      fxColor: '#5ba8ff',
      fxAuto: true,
    };
  }

  // Real Adobe-style Optical Kerning Engine: scans actual glyph ink silhouettes & caches pair offsets
  const _opticalCanvas = document.createElement('canvas');
  _opticalCanvas.width = 64;
  _opticalCanvas.height = 64;
  const _opticalCtx = _opticalCanvas.getContext('2d', { willReadFrequently: true });
  const _opticalGlyphCache = new Map();
  const _opticalPairCache = new Map();

  function getGlyphProfile(fontKey, ch) {
    const key = `${fontKey}|${ch}`;
    if (_opticalGlyphCache.has(key)) return _opticalGlyphCache.get(key);
    _opticalCtx.clearRect(0, 0, 64, 64);
    _opticalCtx.font = fontKey;
    _opticalCtx.textAlign = 'left';
    _opticalCtx.textBaseline = 'middle';
    _opticalCtx.fillStyle = '#ffffff';
    const adv = _opticalCtx.measureText(ch).width;
    _opticalCtx.fillText(ch, 8, 32);
    const data = _opticalCtx.getImageData(0, 0, 64, 64).data;
    const leftEdge = new Float32Array(64).fill(999);
    const rightEdge = new Float32Array(64).fill(-999);
    for (let y = 0; y < 64; y++) {
      for (let x = 0; x < 64; x++) {
        if (data[(y * 64 + x) * 4 + 3] > 48) {
          const rx = x - 8;
          if (rx < leftEdge[y]) leftEdge[y] = rx;
          if (rx > rightEdge[y]) rightEdge[y] = rx;
        }
      }
    }
    const prof = { adv, leftEdge, rightEdge };
    if (_opticalGlyphCache.size > 600) _opticalGlyphCache.clear();
    _opticalGlyphCache.set(key, prof);
    return prof;
  }

  function getOpticalPairDelta(fontSpec48, chA, chB, fontSize) {
    if (!chA || !chB || /\s/.test(chA) || /\s/.test(chB)) return 0;
    const pKey = `${fontSpec48}|${chA}|${chB}`;
    let ratio = _opticalPairCache.get(pKey);
    if (ratio === undefined) {
      const pA = getGlyphProfile(fontSpec48, chA);
      const pB = getGlyphProfile(fontSpec48, chB);
      let minGap = 999;
      for (let y = 2; y < 62; y++) {
        if (pA.rightEdge[y] > -900) {
          for (let dy = -2; dy <= 2; dy++) {
            const lb = pB.leftEdge[y + dy];
            if (lb < 900) {
              const gap = (pA.adv - pA.rightEdge[y]) + lb;
              if (gap < minGap) minGap = gap;
            }
          }
        }
      }
      if (minGap > 900) {
        ratio = 0;
      } else {
        const targetGap = 48 * 0.115;
        ratio = clamp((targetGap - minGap) / 48, -0.22, 0.12);
      }
      if (_opticalPairCache.size > 2000) _opticalPairCache.clear();
      _opticalPairCache.set(pKey, ratio);
    }
    return ratio * fontSize;
  }

  function getTextKeyframeSpecs(clip) {
    if (!clip || clip.kind !== 'text') return [];
    const specs = [
      { prop: 'txt:fontSize', label: 'Font Size', valueType: 'number', min: 12, max: 500, step: 1 },
      { prop: 'txt:tracking', label: 'Tracking', valueType: 'number', min: -30, max: 180, step: 1 },
      { prop: 'txt:lineHeight', label: 'Line Height', valueType: 'number', min: 0.6, max: 2.5, step: 0.05 },
      { prop: 'txt:color', label: 'Fill Color', valueType: 'color' },
      { prop: 'txt:strokeWidth', label: 'Stroke Width', valueType: 'number', min: 0, max: 40, step: 0.5 },
      { prop: 'txt:strokeColor', label: 'Stroke Color', valueType: 'color' },
      { prop: 'txt:shadowBlur', label: 'Shadow Blur', valueType: 'number', min: 0, max: 80, step: 1 },
    ];
    return specs;
  }

  function defaultTransform() {
    return {
      x: 0,
      y: 0,
      z: 0,
      anchorX: 0,
      anchorY: 0,
      anchorZ: 0,
      scale: 100,
      scaleX: 100,
      scaleY: 100,
      scaleZ: 100,
      rotation: 0,
      rotX: 0,
      rotY: 0,
      opacity: 100,
      flipH: false,
      flipV: false,
      blendMode: 'source-over',
    };
  }

  function defaultKeyframes() {
    return { x: [], y: [], z: [], anchorX: [], anchorY: [], anchorZ: [], scale: [], scaleX: [], scaleY: [], scaleZ: [], rotation: [], rotX: [], rotY: [], opacity: [] };
  }

  function getKfTokens(el) {
    if (!el || !el.dataset) return [];
    if (el.dataset.kfTokens) return el.dataset.kfTokens.split(',').filter(Boolean);
    return el.dataset.kfToken ? [el.dataset.kfToken] : [];
  }

  class GrainradTimelineStudio {
    constructor() {
      this.isOpen = false;
      this.standaloneMode = true;
      this.systemInfo = null;
      this.hasNativeBackend = false;
      this.projectPath = null;
      this.customProjectName = null;
      this.isDirty = false;
      this.recentProjects = [];
      try {
        const rec = JSON.parse(localStorage.getItem('chi_recent_projects') || '[]');
        if (Array.isArray(rec)) this.recentProjects = rec.slice(0, 10);
      } catch {}
      this._openTopMenu = null;
      this._toastTimer = null;

      this.comp = {
        name: 'Comp 1',
        preset: 'original',
        width: 1920,
        height: 1080,
        fps: 30,
        duration: 20,
        bgColor: '#000000',
        workIn: 0,
        workOut: 20,
        loopWorkArea: false,
      };

      // Preview resolution scale (0.5 = Half AE preview for buttery 60fps; export is always 1.0 Full)
      this.previewScale = 0.5;

      this.mediaBin = [];
      this.tracks = [];
      this.clips = [];
      this.markers = [];

      // Editor State
      this.playhead = 0;
      this.isPlaying = false;
      this.shuttleSpeed = 1;
      this.pxPerSec = 65;
      this.activeTool = 'select';
      this.snapping = true;
      this.kfSnapping = true;
      this.kfGuidesEnabled = true;
      this._draggingDuration = false;
      this.binOpen = true;
      this.fxDrawerOpen = false; // Hidden by default so timeline is 100% full-screen!
      this.fxDrawerTab = 'controls'; // 'browse' | 'controls'
      this.fxPickerMode = 'add_to_clip'; // 'add_to_clip' | 'new_adj' | 'replace_fx'
      this.fxPickerCategory = 'all';
      this.fxPickerQuery = '';
      this.fxCatalogTab = 'studio'; // 'studio' (Core + AM) | 'ae' (Adobe-Style Standard AE FX)
      this.fxBrowseOpenFolders = new Set(['core', 'ae_blur']);
      this._fxBrowseScrollTop = 0;
      this._lastPickedEffectId = null;
      this._lastBrowsePickUndoLen = -1;
      this.fxSectionCollapsed = {};
      this._lastAsciiCharsetKey = null;
      this._lastMatrixCharsetKey = null;
      this.selectedClipIds = new Set();
      this.selectedMaskRef = null; // { clipId, maskId }
      this.selectedMediaId = null;
      this._lastFocusedArea = 'timeline';
      this._coreRefCanvas = null;
      this._coreRefCtx = null;
      this._uncachedRenderMs = 0;
      this.clipboard = [];
      this.kfEase = 'easeInOut';

      // AE Expandable Layer Properties, Keyframe Selection & Flow Graph Editor State
      this.expandedTracks = new Map(); // trackId -> { open, filter: 'all'|'pos'|'scale'|'rot'|'opacity'|'effects'|'animated', groups: {} }
      this.selectedKeyframes = new Set(); // `${clipId}|${prop}|${kfId}`
      this.kfClipboard = [];
      this._draggingKf = null;
      this._marqueeKf = null;
      this.flowBezier = [0.33, 0, 0.67, 1];
      this.flowMode = 'bezier';
      this.customFlowPresets = [];
      try {
        const saved = JSON.parse(localStorage.getItem('grainrad_flow_presets') || '[]');
        if (Array.isArray(saved)) this.customFlowPresets = saved;
      } catch {}
      this._flowPreviewRaf = null;

      // Composition Monitor Zoom, Pan & Direct On-Screen Manipulation
      this.monitorZoom = 1.0;
      this.monitorZoomMode = 'fit'; // 'fit' | 'custom'
      this.monitorPanX = 0;
      this.monitorPanY = 0;
      this._panningMonitor = null;
      this._canvasDrag = null;
      this._draggingLayer = null;
      this.availableFonts = [...DEFAULT_FONTS];
      this._fontsLoaded = false;
      this._syncedMainInputKeys = new Set();
      this._ctxMenuEl = null;

      // History
      this.undoStack = [];
      this.redoStack = [];
      this.maxUndo = 50;

      // GPU-accelerated Canvas2D contexts (NO willReadFrequently on live playback canvases!)
      this.clipMediaEls = new Map(); // clipId -> HTMLVideoElement | HTMLAudioElement
      this.clipSeekMeta = new Map(); // clipId -> { lastSeekMs, lastFrameCanvas }
      this.mediaElements = new Map(); // mediaId -> HTMLImageElement | HTMLCanvasElement
      this.mediaAudioBuffers = new Map(); // mediaId -> decoded Web Audio AudioBuffer (never JSON-serialized in Undo!)
      this.compCanvas = null;
      this.compCtx = null;
      this.layerCanvas = document.createElement('canvas');
      this.layerCtx = this.layerCanvas.getContext('2d', { alpha: true });
      this.fxScratchCanvas = document.createElement('canvas');
      this.fxScratchCtx = this.fxScratchCanvas.getContext('2d', { alpha: true });
      this.fxScratchCanvasB = document.createElement('canvas');
      this.fxScratchCtxB = this.fxScratchCanvasB.getContext('2d', { alpha: true });

      this.timeDisplayMode = 'timecode'; // 'timecode' | 'frames' (Ctrl+Click clock to toggle!)
      this.tlColumnMode = 'switches';    // 'switches' | 'modes' (F4 or footer toggle!)
      this.tlShowSwitches = false;
      this.tlShowModes = false;
      this.tlShowMatte = false;
      this.tlShowParent = false;
      this._importDialogOpen = false;
      this._importCooldownUntil = 0;
      this._lastBrowsePickFromDock = false;
      this._inUndoRestore = false;

      this.rafId = null;
      this.lastTickTs = 0;
      this._renderQueued = false;
      this._exportCancel = false;
      this._activeExportId = null;
      this._dragging = null;
      this._scrubbing = false;
      this._bgWasPaused = true;

      this.init();
    }

    init() {
      this.detectBackend().then(() => this.checkPendingProjectOnStartup());
      this.loadSystemFonts();
      this.injectEntryButtons();
      this.setupGlobalKeybindings();

      // Boot STRAIGHT into chi standalone editor — never show old Grainrad landing menu!
      const bootChi = () => {
        this.toggleOpen(true);
        this.bindEditableTitlebarName();
        this.updateProjectTitleUI();
      };
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bootChi, { once: true });
      } else {
        bootChi();
      }
      window.__chiOpenProjectPath = (p) => this.openProjectPath(p);
    }

    async checkPendingProjectOnStartup() {
      try {
        const res = await fetch('/api/project/pending', { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        if (data && data.path && data.content) {
          this.projectPath = data.path;
          await this.loadProjectJson(data.content);
          this.recordRecentProject(data.path);
          this.isDirty = false;
          this.updateProjectTitleUI();
          this.showToast(`Opened ${this.getProjectDisplayName()}`);
        }
      } catch {}
    }

    getProjectDisplayName() {
      if (this.customProjectName) return this.customProjectName;
      if (!this.projectPath) return 'Untitled.chi';
      const parts = String(this.projectPath).split(/[\\/]/);
      return parts[parts.length - 1] || 'Untitled.chi';
    }

    updateProjectTitleUI() {
      const name = this.getProjectDisplayName();
      document.title = `chi — ${name}${this.isDirty ? ' *' : ''}`;
      const el = document.getElementById('chi-title-project');
      if (el && !el.querySelector('input')) {
        el.classList.toggle('dirty', !!this.isDirty);
        el.innerHTML = `${escapeHtml(name)}${this.isDirty ? '<span class="chi-dirty-dot">●</span>' : ''}`;
        el.title = (this.projectPath ? `${this.projectPath} — ` : '') + 'Click to rename project';
      }
    }

    bindEditableTitlebarName() {
      const el = document.getElementById('chi-title-project');
      if (!el || el._renameBound) return;
      el._renameBound = true;
      el.onclick = (e) => {
        e.stopPropagation();
        if (el.querySelector('input')) return;
        const curName = this.getProjectDisplayName();
        const base = curName.replace(/\.chi$/i, '');
        const inp = document.createElement('input');
        inp.type = 'text';
        inp.className = 'chi-title-rename titlebar-nodrag';
        inp.value = base;
        el.innerHTML = '';
        el.appendChild(inp);
        inp.focus();
        inp.select();
        const commit = () => {
          const clean = inp.value.trim().replace(/[<>:"/\\|?*]+/g, '');
          if (clean) {
            const finalName = clean.toLowerCase().endsWith('.chi') ? clean : `${clean}.chi`;
            this.customProjectName = finalName;
            this.comp.name = clean.replace(/\.chi$/i, '') || this.comp.name;
          }
          el.innerHTML = '';
          this.updateProjectTitleUI();
        };
        inp.onblur = commit;
        inp.onkeydown = (ke) => {
          ke.stopPropagation();
          if (ke.key === 'Enter') { ke.preventDefault(); inp.blur(); }
          else if (ke.key === 'Escape') { ke.preventDefault(); el.innerHTML = ''; this.updateProjectTitleUI(); }
        };
      };
    }

    recordRecentProject(filePath) {
      if (!filePath) return;
      this.recentProjects = [filePath, ...this.recentProjects.filter((p) => p !== filePath)].slice(0, 10);
      try { localStorage.setItem('chi_recent_projects', JSON.stringify(this.recentProjects)); } catch {}
    }

    showToast(msg, durationMs = 2400) {
      let el = document.getElementById('chi-toast');
      if (!el) {
        el = document.createElement('div');
        el.id = 'chi-toast';
        el.className = 'chi-toast';
        document.body.appendChild(el);
      }
      el.textContent = String(msg || '');
      el.classList.add('show');
      if (this._toastTimer) clearTimeout(this._toastTimer);
      this._toastTimer = setTimeout(() => el.classList.remove('show'), durationMs);
    }

    async loadSystemFonts() {
      if (this._fontsLoaded) return this.availableFonts;
      try {
        const res = await fetch('/api/fonts', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (data.variableFonts && typeof data.variableFonts === 'object') {
            this.variableFonts = data.variableFonts;
          }
          if (Array.isArray(data.fonts) && data.fonts.length > 0) {
            this.availableFonts = data.fonts;
            this._fontsLoaded = true;
            if (this.isOpen && this.fxDrawerOpen && this.fxDrawerTab === 'props') {
              const selClip = this.getPrimarySelectedClip();
              if (selClip && selClip.kind === 'text') this.renderFxDrawer();
            }
          }
        }
      } catch {}
      return this.availableFonts;
    }

    getVariableFontAxes(fontFamily) {
      const fam = String(fontFamily || '').split(',')[0].replace(/['"]/g, '').trim();
      if (!fam || !this.variableFonts) return null;
      if (this.variableFonts[fam]) return this.variableFonts[fam];
      const low = fam.toLowerCase();
      for (const [k, v] of Object.entries(this.variableFonts)) {
        if (k.toLowerCase() === low) return v;
      }
      return null;
    }

    async detectBackend() {
      try {
        const res = await fetch('/api/system', { cache: 'no-store' });
        if (res.ok) {
          this.systemInfo = await res.json();
          this.hasNativeBackend = !!(this.systemInfo && this.systemInfo.ffmpegAvailable);
          this.updateBackendTag();
        }
      } catch {
        this.hasNativeBackend = false;
      }
    }

    updateBackendTag() {
      const tag = document.getElementById('titlebar-backend-tag');
      if (tag) tag.remove();
    }

    // ========================================================================
    // 1. Entry & Full-Screen Standalone chi Mounting
    // ========================================================================

    injectEntryButtons() {
      const sync = () => {
        document.getElementById('titlebar-backend-tag')?.remove();
        this.updateProjectTitleUI();
        this.bindEditableTitlebarName();
      };
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', sync, { once: true });
      } else {
        sync();
      }
    }

    ensureWorkspaceMounted() {
      let ws = document.getElementById('tl-workspace');
      if (ws) return ws;

      ws = document.createElement('div');
      ws.id = 'tl-workspace';
      ws.className = 'open';
      ws.innerHTML = `
        <!-- UNIFIED BUILT-IN FRAMELESS WINDOW BAR (Brand + Menus + Project + Tools + Actions + OS Controls) -->
        <div class="tl-topbar chi-builtin-titlebar" id="chi-windowbar">
          <div class="tl-topbar-group chi-wb-left">
            <div class="chi-brand" title="Chi">
              <img class="chi-brand-icon" src="/chi-mark.svg" alt="Chi" />
            </div>
            <div class="chi-menubar titlebar-nodrag" id="chi-menubar">
              <button type="button" class="chi-menu-btn" data-chi-menu="file">File</button>
              <button type="button" class="chi-menu-btn" data-chi-menu="edit">Edit</button>
              <button type="button" class="chi-menu-btn" data-chi-menu="layer">Layer</button>
              <button type="button" class="chi-menu-btn" data-chi-menu="comp">Comp</button>
              <button type="button" class="chi-menu-btn" data-chi-menu="view">View</button>
            </div>
            <span id="chi-title-project" class="titlebar-nodrag" title="Click to rename project">Untitled.chi</span>
            <input type="file" id="tl-file-input" multiple accept="video/*,audio/*,image/*,.glb,.gltf,.chi" style="display:none;">
          </div>

          <!-- DEDICATED TOOLS BAR (Phosphor Icons) -->
          <div class="chi-tools-bar titlebar-nodrag" id="chi-tools-bar">
            <button type="button" id="tl-tool-select" class="tl-btn icon active" title="Select / Move Tool (V)"><i class="ph ph-cursor"></i></button>
            <button type="button" id="tl-tool-hand" class="tl-btn icon" title="Hand Pan Tool (H)"><i class="ph ph-hand"></i></button>
            <button type="button" id="tl-tool-anchor" class="tl-btn icon" title="Anchor Point Tool (Y)"><i class="ph ph-crosshair"></i></button>
            <button type="button" id="tl-tool-razor" class="tl-btn icon" title="Razor Cut Tool (C)"><i class="ph ph-scissors"></i></button>
            <span class="tl-sep"></span>
            <button type="button" id="chi-tool-shape" class="tl-btn icon" title="Shape Tool (Q)"><i class="ph ph-shapes"></i></button>
            <button type="button" id="tl-tool-pen" class="tl-btn icon" title="Pen Vector Tool (Shift+G)"><i class="ph ph-pen-nib"></i></button>
            <button type="button" id="chi-tool-text" class="tl-btn icon" title="Text Tool (Ctrl+T)"><i class="ph ph-text-t"></i></button>
            <button type="button" id="chi-tool-gradient" class="tl-btn icon" title="Gradient Tool (G) · Drag Linear · Alt+Drag Radial"><i class="ph ph-gradient"></i></button>
          </div>

          <div class="tl-topbar-group chi-wb-right titlebar-nodrag">
            <button type="button" id="tl-btn-bin" class="tl-btn icon active" title="Toggle Project Panel"><i class="ph ph-sidebar-simple"></i></button>
            <button type="button" id="tl-btn-props" class="tl-btn icon" title="Toggle Inspector (F)"><i class="ph ph-sliders-horizontal"></i></button>
            <button type="button" id="chi-btn-settings" class="tl-btn icon" title="Settings &amp; Shortcuts (Ctrl+,)"><i class="ph ph-gear"></i></button>
            <span class="tl-sep"></span>
            <button type="button" id="tl-btn-export" class="tl-btn primary" title="Export Video / PNG Sequence (Ctrl+M)"><i class="ph ph-export"></i><span>Export</span></button>
          </div>
        </div>

        <!-- CONTEXTUAL LAYER / TOOL OPTIONS BAR (Solid Color, Shape, Pen, Text, 3D, Extrude) -->
        <div class="chi-context-bar" id="chi-context-bar" style="display:none;"></div>

        <!-- UPPER STAGE: SLIM PROJECT / MEDIA BIN + FULL MONITOR + RIGHT INSPECTOR -->
        <div class="tl-stage-row" id="tl-stage-row">
          <div class="tl-bin" id="tl-bin">
            <div class="tl-bin-head">
              <span>Project</span>
              <div style="display:flex; align-items:center; gap:4px;">
                <button type="button" id="chi-bin-new-comp" class="tl-btn icon chi-mini-ic" title="New Composition (Ctrl+Alt+N)"><i class="ph ph-film-strip"></i></button>
                <button type="button" id="chi-bin-new-folder" class="tl-btn icon chi-mini-ic" title="New Folder"><i class="ph ph-folder-plus"></i></button>
                <span id="tl-bin-count" style="color:var(--tl-text-dim); font-size:10px; margin-left:2px;">0</span>
              </div>
            </div>
            <div class="tl-bin-list" id="tl-bin-list"></div>
          </div>
          <div class="chi-v-resizer" id="chi-bin-resizer" title="Drag to resize Project Bin"></div>

          <div class="tl-monitor-col">
            <!-- DEDICATED ADVANCED 3D TOOLBAR (Centered, minimal!) -->
            <div class="chi-3d-toolbar" id="chi-3d-toolbar" style="display:none;">
              <div class="chi-3d-seg" id="chi-3d-space-seg" title="Gizmo Coordinate Space">
                <button type="button" class="chi-3d-seg-btn active" data-3dspace="local" title="Local Space"><i class="ph ph-cube"></i></button>
                <button type="button" class="chi-3d-seg-btn" data-3dspace="world" title="World Space"><i class="ph ph-globe-simple"></i></button>
                <button type="button" class="chi-3d-seg-btn" data-3dspace="view" title="View Space"><i class="ph ph-eye"></i></button>
              </div>
              <span class="tl-sep"></span>
              <div class="chi-3d-tb-group" id="chi-3d-shade-modes" title="Viewport Shading">
                <button type="button" class="tl-btn icon" data-3dshade="wireframe" title="Wireframe"><i class="ph ph-globe"></i></button>
                <button type="button" class="tl-btn icon" data-3dshade="solid" title="Solid"><i class="ph ph-circle"></i></button>
                <button type="button" class="tl-btn icon active" data-3dshade="material" title="Material Preview"><i class="ph ph-circle-half"></i></button>
                <button type="button" class="tl-btn icon" data-3dshade="rendered" title="Rendered (Scene Lights)"><i class="ph ph-sun"></i></button>
              </div>
              <button type="button" id="chi-3d-exit-btn" class="tl-btn icon" title="Exit 3D View (keeps 3D layers)"><i class="ph ph-sign-out"></i></button>
            </div>
            <div class="tl-monitor-viewport" id="tl-monitor-viewport">
              <canvas id="tl-comp-canvas" width="960" height="540"></canvas>
              <svg id="tl-monitor-gizmo"></svg>
              <div class="tl-drop-overlay" id="tl-drop-overlay">DROP MEDIA OR .CHI PROJECT FILES HERE</div>
            </div>

            <!-- MONITOR CONTROLS BAR -->
            <div class="tl-monitor-bar" id="tl-monitor-bar">
              <div class="tl-monitor-bar-group">
                <span class="tl-prop">
                  <select id="tl-monitor-zoom" class="tl-select" title="Monitor Zoom (Scroll Wheel / Ctrl+ / Ctrl- / 0)">
                    <option value="fit" selected>Fit</option>
                    <option value="0.25">25%</option>
                    <option value="0.5">50%</option>
                    <option value="1">100%</option>
                    <option value="1.5">150%</option>
                    <option value="2">200%</option>
                    <option value="4">400%</option>
                    <option value="8">800%</option>
                  </select>
                </span>
                <button type="button" id="tl-zoom-out-btn" class="tl-btn icon" style="width:24px; height:24px;" title="Zoom Out"><i class="ph ph-minus"></i></button>
                <button type="button" id="tl-zoom-in-btn" class="tl-btn icon" style="width:24px; height:24px;" title="Zoom In"><i class="ph ph-plus"></i></button>
                <button type="button" id="tl-zoom-fit-btn" class="tl-btn" style="height:24px; padding:0 8px; font-size:10px;" title="Reset Monitor Zoom &amp; Pan to Fit (0)">Fit</button>
                <span class="tl-sep"></span>
                <select id="tl-preview-scale" class="tl-select" title="Preview Resolution (Export is always Full)">
                  <option value="1">Full</option>
                  <option value="0.5" selected>Half (1/2)</option>
                  <option value="0.3333">Third (1/3)</option>
                  <option value="0.25">Quarter (1/4)</option>
                </select>
                <select id="tl-comp-fps" class="tl-select" style="display:none;" title="Composition FPS">
                  <option value="24">24 fps</option>
                  <option value="30" selected>30 fps</option>
                  <option value="60">60 fps</option>
                </select>
                <button type="button" id="chi-res-btn" class="tl-btn icon" style="width:26px; height:24px;" title="Original (1920 × 1080)"><i class="ph ph-frame-corners"></i></button>
                <select id="tl-comp-preset" class="tl-select" style="display:none;" title="Composition Resolution">
                  ${COMP_PRESETS.map(p => `<option value="${p.id}">${p.id === 'original' ? 'Original' : p.label}</option>`).join('')}
                </select>
              </div>
              <div class="tl-monitor-bar-group">
                <select id="chi-3d-view" class="tl-select" style="display:none; height:24px; max-width:108px;" title="3D Viewport Camera View">
                  <option value="active" selected>Active Camera</option>
                  <option value="custom">Custom View 1</option>
                  <option value="front">Front</option>
                  <option value="top">Top</option>
                  <option value="left">Left</option>
                  <option value="right">Right</option>
                  <option value="back">Back</option>
                </select>
                <button type="button" id="chi-3d-grid-btn" class="tl-btn icon active" style="display:none; width:24px; height:24px;" title="Toggle 3D Floor Grid"><i class="ph ph-grid-four"></i></button>
                <button type="button" id="chi-btn-3d-mode" class="tl-btn chi-3d-mode-toggle" title="Switch 2D / Advanced 3D Mode"><i class="ph ph-cube"></i><span>3D</span></button>
                <span id="chi-render-ms" class="chi-render-ms" title="Live Frame Render Time (ms)"><span>0.0 ms</span></span>
                <span id="tl-monitor-zoom-readout" style="font-size:10px; color:var(--tl-text); font-variant-numeric:tabular-nums;">Fit · 960x540</span>
              </div>
            </div>
          </div>

          <div class="chi-v-resizer hidden" id="chi-drawer-resizer" title="Drag to resize Inspector"></div>
          <!-- COLLAPSIBLE RIGHT SIDE PANEL (Props | Effects | Graph) -->
          <div class="tl-fx-drawer collapsed" id="tl-fx-drawer">
            <div class="tl-bin-head">
              <span id="tl-fx-drawer-title">Inspector</span>
              <button type="button" id="tl-fx-drawer-close" class="tl-btn icon" style="height:22px; width:22px;" title="Hide Panel (F)">✕</button>
            </div>
            <div class="tl-fx-drawer-tabs" id="tl-fx-drawer-tabs">
              <button type="button" id="tl-fx-tab-props" class="tl-fx-drawer-tab" data-fx-tab="props">Props</button>
              <button type="button" id="tl-fx-tab-controls" class="tl-fx-drawer-tab active" data-fx-tab="controls">Effects</button>
              <button type="button" id="tl-fx-tab-graph" class="tl-fx-drawer-tab" data-fx-tab="graph">Graph</button>
            </div>
            <div class="tl-fx-drawer-body" id="tl-fx-drawer-body"></div>
          </div>
        </div>

        <!-- RESIZABLE SPLIT BAR -->
        <div class="tl-resizer" id="tl-resizer" title="Drag to resize timeline"></div>

        <!-- BOTTOM MULTI-TRACK TIMELINE DOCK -->
        <div class="tl-dock" id="tl-dock">
          <div class="tl-toolbar">
            <div class="tl-topbar-group">
              <button type="button" id="tl-act-snap" class="tl-btn icon active" title="Toggle Magnetic Snapping"><i class="ph ph-magnet"></i></button>
              <button type="button" id="chi-act-kfsnap" class="tl-btn icon active" title="Snap Keyframes to Other Keyframes"><i class="ph ph-align-center-horizontal"></i></button>
              <button type="button" id="tl-act-marker" class="tl-btn icon" title="Add Marker at Playhead (M)"><i class="ph ph-bookmark-simple"></i></button>
              <button type="button" id="chi-tl-new-folder" class="tl-btn icon" title="New Timeline Folder / Group Selected Layers"><i class="ph ph-folder-plus"></i></button>
              <span class="tl-sep"></span>
              <button type="button" id="tl-act-graph" class="tl-btn icon" title="Graph Editor (F1)"><i class="ph ph-chart-line"></i></button>
            </div>

            <div class="tl-topbar-group">
              <button type="button" id="tl-tr-start" class="tl-btn icon" title="Jump to Start (Home)"><i class="ph ph-skip-back"></i></button>
              <button type="button" id="tl-tr-prev" class="tl-btn icon" title="Previous Frame (,)"><i class="ph ph-caret-left"></i></button>
              <button type="button" id="tl-tr-play" class="tl-btn primary icon" title="Play / Pause (Space)" style="width:36px;"><i class="ph ph-play"></i></button>
              <button type="button" id="tl-tr-next" class="tl-btn icon" title="Next Frame (.)"><i class="ph ph-caret-right"></i></button>
              <button type="button" id="tl-tr-loop" class="tl-btn icon" title="Loop Work Area"><i class="ph ph-repeat"></i></button>
              <div class="tl-timecode" id="tl-timecode" title="Ctrl+Click: Switch Timecode / Frames">00:00:00:00</div>
            </div>

            <div class="tl-topbar-group">
              <span class="tl-prop chi-dur-pill" title="Composition Duration">
                <i class="ph ph-clock" style="font-size:11px; color:var(--chi-accent);"></i>
                <input id="tl-comp-dur" class="tl-input tl-num" type="number" min="0.5" max="3600" step="0.1" value="${this.comp.duration}">
                <span class="chi-dur-unit">s</span>
              </span>
              <span class="tl-sep"></span>
              <i class="ph ph-magnifying-glass" style="color:var(--tl-text-dim); font-size:12px;"></i>
              <input type="range" id="tl-zoom-slider" class="tl-zoom-slider" min="0" max="1000" step="1" value="${this.pxPerSecToSlider(this.pxPerSec)}" title="Timeline Zoom (Alt+Wheel)">
            </div>
          </div>

          <div class="tl-body" style="position:relative;">
            <div class="chi-tl-header-resizer" id="chi-tl-header-resizer" title="Drag to resize Layers column"></div>
            <div class="tl-ruler-row">
              <div class="tl-ruler-corner">
                <span>Layers</span>
                <span id="tl-work-badge" style="color:var(--tl-text-dim);" title="P Pos · S Scale · R Rot · T Opacity · E FX · U Keyframes">P S R T E U</span>
              </div>
              <div class="tl-ruler-viewport" id="tl-ruler-viewport">
                <canvas id="tl-ruler-canvas"></canvas>
                <div class="tl-playhead-head" id="tl-playhead-head"></div>
              </div>
            </div>

            <div class="tl-tracks-scroll" id="tl-tracks-scroll">
              <div class="tl-tracks-inner" id="tl-tracks-inner">
                <div id="tl-tracks-list"></div>
                <div class="tl-layer-drop-line" id="tl-layer-drop-line"></div>
                <div class="tl-playhead-line" id="tl-playhead-line"></div>
                <div class="tl-snap-line" id="tl-snap-line"></div>
                <div class="chi-kf-guides-overlay" id="chi-kf-guides-overlay"></div>
                <div class="tl-kf-marquee" id="tl-kf-marquee"></div>
              </div>
            </div>
          </div>

          <div class="chi-tl-footer" id="chi-tl-footer">
            <div class="chi-tl-footer-left">
              <button type="button" id="chi-tl-btn-switches" class="chi-tl-foot-ic active" title="Switches"><i class="ph ph-sliders"></i></button>
              <button type="button" id="chi-tl-btn-modes" class="chi-tl-foot-ic" title="Modes"><i class="ph ph-intersect"></i></button>
              <button type="button" id="chi-tl-btn-matte" class="chi-tl-foot-ic" title="Track Matte"><i class="ph ph-circles-three-plus"></i></button>
              <button type="button" id="chi-tl-btn-parent" class="chi-tl-foot-ic active" title="Parent &amp; Link"><i class="ph ph-spiral"></i></button>
            </div>
          </div>
        </div>
      `;

      // Mount directly onto document.body so it sits FULL-SCREEN over left/center/right panels!
      document.body.appendChild(ws);
      this.compCanvas = ws.querySelector('#tl-comp-canvas');
      this.compCtx = this.compCanvas.getContext('2d', { alpha: true });
      this.bindWorkspaceEvents(ws);
      return ws;
    }

    suspendBackgroundGrainrad(suspend) {
      const store = window.__grainrad_store;
      if (!store) return;
      try {
        const st = store.getState();
        if (suspend) {
          this._bgWasPaused = !!st.mediaPaused;
          if (st.setMediaPaused) st.setMediaPaused(true);
          if (st.input?.source instanceof HTMLVideoElement && !st.input.source.paused) {
            st.input.source.pause();
          }
        } else if (!this._bgWasPaused) {
          if (st.setMediaPaused) st.setMediaPaused(false);
          if (st.input?.source instanceof HTMLVideoElement) {
            st.input.source.play().catch(() => {});
          }
        }
      } catch {}
    }

    async syncFromMainAppInput() {
      const store = window.__grainrad_store;
      if (!store) return false;
      const input = store.getState()?.input;
      if (!input || !input.type || input.type === 'none' || !input.source) return false;
      if (input.type !== 'video' && input.type !== 'image' && input.type !== 'gif') return false;

      const file = input.file || null;
      const meta = input.metadata || {};
      const srcUrl = (typeof input.source === 'string') ? input.source : (input.source?.src || '');
      const key = `${input.type}|${meta.fileName || file?.name || ''}|${meta.fileSize || file?.size || 0}|${file?.lastModified || 0}|${srcUrl}`;
      if (this._syncedMainInputKeys.has(key)) return false;
      this._syncedMainInputKeys.add(key);

      if (!this.systemInfo) {
        await this.detectBackend();
      }

      let item = null;
      const diskPath = file && typeof file.path === 'string' && file.path.length > 0 ? file.path : null;
      if (diskPath && this.hasNativeBackend) {
        try {
          const res = await fetch('/api/probe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ path: diskPath }),
          });
          if (res.ok) {
            const probed = await res.json();
            item = await this.addProbedMedia(probed);
          }
        } catch {}
      }

      if (!item) {
        const isVideo = input.type === 'video';
        const kind = isVideo ? 'video' : 'image';
        const url = file ? URL.createObjectURL(file) : srcUrl;
        const w = meta.width || (isVideo ? input.source.videoWidth : input.source.naturalWidth) || this.comp.width;
        const h = meta.height || (isVideo ? input.source.videoHeight : input.source.naturalHeight) || this.comp.height;
        const rawDur = isVideo ? (meta.duration || input.source.duration || 5) : 5;
        const dur = (isFinite(rawDur) && rawDur > 0) ? rawDur : 5;

        item = {
          id: uid('med'),
          name: meta.fileName || file?.name || (isVideo ? 'Launch Video' : 'Launch Image'),
          kind,
          path: diskPath,
          url,
          width: w,
          height: h,
          fps: this.comp.fps || 30,
          duration: dur,
          hasAudio: isVideo,
          filmstripUrl: null,
          waveformPeaks: null,
        };

        if (kind === 'image') {
          if (input.source instanceof HTMLImageElement && input.source.complete && input.source.naturalWidth > 0) {
            this.mediaElements.set(item.id, input.source);
          } else {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => this.requestCompRender();
            img.src = url;
            this.mediaElements.set(item.id, img);
          }
        } else if (file) {
          this.fetchMediaWaveform(item, file);
        }

        this.mediaBin.push(item);
        this.renderMediaBin();
      }

      const wasEmpty = this.clips.length === 0;
      const startAt = wasEmpty ? 0 : this.playhead;
      const clip = this.addClipFromMedia(item, null, startAt);
      if (wasEmpty && clip) {
        this.playhead = 0;
        this.comp.workIn = 0;
        this.comp.workOut = Math.max(clip.duration, Math.min(this.comp.duration, clip.duration));
        this.syncMediaElementsForTime(0, false, true);
        const vEl = this.clipMediaEls.get(clip.id);
        if (vEl && vEl.readyState < 2) {
          vEl.addEventListener('loadeddata', () => {
            this.syncMediaElementsForTime(this.playhead, this.isPlaying, true);
            this.requestCompRender();
          }, { once: true });
        }
        this.renderAll();
        this.requestCompRender();
      }
      return true;
    }

    setMonitorZoom(zoomVal, panX = null, panY = null) {
      if (zoomVal === 'fit') {
        this.monitorZoomMode = 'fit';
        this.monitorZoom = 1.0;
        this.monitorPanX = 0;
        this.monitorPanY = 0;
      } else {
        this.monitorZoomMode = 'custom';
        this.monitorZoom = clamp(Number(zoomVal) || 1.0, 0.25, 8.0);
        if (panX !== null) this.monitorPanX = panX;
        if (panY !== null) this.monitorPanY = panY;
      }
      this.applyMonitorTransform();
    }

    applyMonitorTransform() {
      const cv = this.compCanvas;
      const vp = document.getElementById('tl-monitor-viewport');
      if (cv && vp) {
        const availW = Math.max(64, vp.clientWidth - 8);
        const availH = Math.max(64, vp.clientHeight - 8);
        const aspect = Math.max(0.05, (this.comp.width || 1920) / Math.max(1, this.comp.height || 1080));
        let fitW = availW;
        let fitH = fitW / aspect;
        if (fitH > availH) {
          fitH = availH;
          fitW = fitH * aspect;
        }
        cv.style.width = `${Math.max(16, Math.round(fitW))}px`;
        cv.style.height = `${Math.max(16, Math.round(fitH))}px`;

        if (this.monitorZoomMode === 'fit' && Math.abs(this.monitorZoom - 1) < 0.001 && this.monitorPanX === 0 && this.monitorPanY === 0) {
          cv.style.transform = '';
        } else {
          cv.style.transform = `translate3d(${this.monitorPanX.toFixed(1)}px, ${this.monitorPanY.toFixed(1)}px, 0) scale(${this.monitorZoom.toFixed(4)})`;
        }
      }
      const sel = document.getElementById('tl-monitor-zoom');
      if (sel) {
        if (this.monitorZoomMode === 'fit') {
          sel.value = 'fit';
        } else {
          const match = [...sel.options].find((o) => o.value !== 'fit' && Math.abs(parseFloat(o.value) - this.monitorZoom) < 0.02);
          if (match) sel.value = match.value;
        }
      }
      const { w, h } = this.getRenderDims(false);
      const zLabel = this.monitorZoomMode === 'fit' ? 'Fit' : `${Math.round(this.monitorZoom * 100)}%`;
      const ro = document.getElementById('tl-monitor-zoom-readout');
      if (ro) ro.textContent = `${zLabel} · ${w}x${h}`;
      if (!this.isPlaying) this.updateMonitorGizmo();
    }

    clientToComp(clientX, clientY) {
      if (!this.compCanvas) return null;
      const rect = this.compCanvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      return {
        x: ((clientX - rect.left) / rect.width) * this.comp.width,
        y: ((clientY - rect.top) / rect.height) * this.comp.height,
        rect,
      };
    }

    getClipTransformAt(clip, timeSec) {
      const localT = clamp(timeSec - clip.start, 0, clip.duration);
      const kf = clip.keyframes || {};
      const tr = clip.transform || defaultTransform();
      const px = evalKeyframed(tr.x, kf.x, localT);
      const py = evalKeyframed(tr.y, kf.y, localT);
      let scX, scY;
      if (clip.separateScale) {
        scX = evalKeyframed(tr.scaleX ?? tr.scale ?? 100, kf.scaleX, localT) / 100;
        scY = evalKeyframed(tr.scaleY ?? tr.scale ?? 100, kf.scaleY, localT) / 100;
      } else {
        const sc = evalKeyframed(tr.scale ?? 100, kf.scale, localT) / 100;
        scX = sc;
        scY = sc;
      }
      const rotDeg = evalKeyframed(tr.rotation, kf.rotation, localT);
      return {
        tx: this.comp.width / 2 + px,
        ty: this.comp.height / 2 + py,
        px, py, scX, scY,
        rotDeg,
        rotRad: (rotDeg * Math.PI) / 180,
      };
    }

    getClipLocalBounds(clip) {
      if (clip.kind === 'text') {
        if (clip._lastTextBounds) return clip._lastTextBounds;
        return { cx: 0, cy: 0, halfW: Math.min(this.comp.width * 0.38, 280), halfH: 60 };
      }
      const media = clip.mediaId ? this.mediaBin.find((m) => m.id === clip.mediaId) : null;
      const sw = media?.width || this.comp.width;
      const sh = media?.height || this.comp.height;
      const fit = Math.min(this.comp.width / sw, this.comp.height / sh);
      return { cx: 0, cy: 0, halfW: (sw * fit) / 2, halfH: (sh * fit) / 2 };
    }

    hitTestLayerOnCanvas(compX, compY) {
      const hasSolo = this.tracks.some((t) => t.kind !== 'audio' && t.solo);
      // Top-to-bottom hit test (index 0 = topmost AE layer!)
      for (let ti = 0; ti < this.tracks.length; ti++) {
        const trk = this.tracks[ti];
        if (trk.kind === 'audio' || trk.kind === 'adjustment') continue;
        if (!trk.visible || trk.locked) continue;
        if (hasSolo && !trk.solo) continue;
        const active = this.clips.filter(
          (c) => c.trackId === trk.id && this.playhead >= c.start && this.playhead < c.start + c.duration
        );
        for (let ci = active.length - 1; ci >= 0; ci--) {
          const clip = active[ci];
          if (clip.kind === 'audio' || clip.kind === 'adjustment') continue;
          const t = this.getClipTransformAt(clip, this.playhead);
          const b = this.getClipLocalBounds(clip);
          const dx = compX - t.tx;
          const dy = compY - t.ty;
          const cos = Math.cos(-t.rotRad);
          const sin = Math.sin(-t.rotRad);
          const lx = dx * cos - dy * sin;
          const ly = dx * sin + dy * cos;
          const ux = lx / Math.max(0.05, Math.abs(t.scX));
          const uy = ly / Math.max(0.05, Math.abs(t.scY));
          if (Math.abs(ux - b.cx) <= b.halfW + 12 && Math.abs(uy - b.cy) <= b.halfH + 12) {
            return clip;
          }
        }
      }
      return null;
    }

    updateMonitorGizmo() {
      const svg = document.getElementById('tl-monitor-gizmo');
      const vp = document.getElementById('tl-monitor-viewport');
      if (!svg || !vp || !this.compCanvas) return;

      const clip = this.getPrimarySelectedClip();
      const trk = clip ? this.tracks.find((t) => t.id === clip.trackId) : null;
      const inRange = clip && this.playhead >= clip.start && this.playhead < clip.start + clip.duration;
      if (
        !this.isOpen ||
        this.isPlaying ||
        this._inlineEditingClipId ||
        this.activeTool !== 'select' ||
        !clip ||
        !trk ||
        !trk.visible ||
        trk.locked ||
        clip.kind === 'audio' ||
        clip.kind === 'adjustment' ||
        !inRange
      ) {
        svg.innerHTML = '';
        return;
      }

      const rect = this.compCanvas.getBoundingClientRect();
      const vpRect = vp.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0 || vpRect.width <= 0) {
        svg.innerHTML = '';
        return;
      }

      const t = this.getClipTransformAt(clip, this.playhead);
      const b = this.getClipLocalBounds(clip);
      const cos = Math.cos(t.rotRad);
      const sin = Math.sin(t.rotRad);

      const compToVp = (cx, cy) => ({
        x: (rect.left - vpRect.left) + (cx / this.comp.width) * rect.width,
        y: (rect.top - vpRect.top) + (cy / this.comp.height) * rect.height,
      });

      const localToVp = (lx, ly) => {
        const sx = lx * t.scX;
        const sy = ly * t.scY;
        const rx = sx * cos - sy * sin;
        const ry = sx * sin + sy * cos;
        return compToVp(t.tx + rx, t.ty + ry);
      };

      const tl = localToVp(b.cx - b.halfW, b.cy - b.halfH);
      const tr = localToVp(b.cx + b.halfW, b.cy - b.halfH);
      const br = localToVp(b.cx + b.halfW, b.cy + b.halfH);
      const bl = localToVp(b.cx - b.halfW, b.cy + b.halfH);
      const tc = { x: (tl.x + tr.x) / 2, y: (tl.y + tr.y) / 2 };
      const upDirX = sin;
      const upDirY = -cos;
      const rotPt = { x: tc.x + upDirX * 18, y: tc.y + upDirY * 18 };
      const anc = compToVp(t.tx, t.ty);
      const hs = 7;

      const pts = `${tl.x.toFixed(1)},${tl.y.toFixed(1)} ${tr.x.toFixed(1)},${tr.y.toFixed(1)} ${br.x.toFixed(1)},${br.y.toFixed(1)} ${bl.x.toFixed(1)},${bl.y.toFixed(1)}`;
      svg.innerHTML = `
        <polygon class="tl-gizmo-box" data-gizmo="move" points="${pts}" />
        <line class="tl-gizmo-stem" x1="${tc.x.toFixed(1)}" y1="${tc.y.toFixed(1)}" x2="${rotPt.x.toFixed(1)}" y2="${rotPt.y.toFixed(1)}" />
        <circle class="tl-gizmo-rot" data-gizmo="rotate" cx="${rotPt.x.toFixed(1)}" cy="${rotPt.y.toFixed(1)}" r="4.5" />
        <line class="tl-gizmo-anchor" x1="${(anc.x - 5).toFixed(1)}" y1="${anc.y.toFixed(1)}" x2="${(anc.x + 5).toFixed(1)}" y2="${anc.y.toFixed(1)}" />
        <line class="tl-gizmo-anchor" x1="${anc.x.toFixed(1)}" y1="${(anc.y - 5).toFixed(1)}" x2="${anc.x.toFixed(1)}" y2="${(anc.y + 5).toFixed(1)}" />
        <rect class="tl-gizmo-handle" data-gizmo="scale" data-corner="tl" x="${(tl.x - hs / 2).toFixed(1)}" y="${(tl.y - hs / 2).toFixed(1)}" width="${hs}" height="${hs}" />
        <rect class="tl-gizmo-handle ne-sw" data-gizmo="scale" data-corner="tr" x="${(tr.x - hs / 2).toFixed(1)}" y="${(tr.y - hs / 2).toFixed(1)}" width="${hs}" height="${hs}" />
        <rect class="tl-gizmo-handle" data-gizmo="scale" data-corner="br" x="${(br.x - hs / 2).toFixed(1)}" y="${(br.y - hs / 2).toFixed(1)}" width="${hs}" height="${hs}" />
        <rect class="tl-gizmo-handle ne-sw" data-gizmo="scale" data-corner="bl" x="${(bl.x - hs / 2).toFixed(1)}" y="${(bl.y - hs / 2).toFixed(1)}" width="${hs}" height="${hs}" />
      `;
    }

    startCanvasLayerDrag(clip, mode, startEvent) {
      const pt = this.clientToComp(startEvent.clientX, startEvent.clientY);
      if (!pt || !clip) return;
      const t = this.getClipTransformAt(clip, this.playhead);
      const startDist = Math.max(12, Math.hypot(pt.x - t.tx, pt.y - t.ty));
      const startAngle = Math.atan2(pt.y - t.ty, pt.x - t.tx);
      this.pushUndo();
      this._canvasDrag = {
        clipId: clip.id,
        mode,
        startCompX: pt.x,
        startCompY: pt.y,
        origPx: t.px,
        origPy: t.py,
        origScale: t.scX * 100,
        origScaleX: t.scX * 100,
        origScaleY: t.scY * 100,
        origRot: t.rotDeg,
        anchorX: t.tx,
        anchorY: t.ty,
        startDist,
        startAngle,
        moved: false,
      };
      document.getElementById('tl-monitor-viewport')?.classList.add('dragging-layer-canvas');
    }

    getOriginalMediaDims(preferredMedia = null) {
      const isValidVisual = (m) => m && m.kind !== 'audio' && !m.isSolid && m.width > 0 && m.height > 0;
      if (isValidVisual(preferredMedia)) {
        return { width: Math.round(preferredMedia.width), height: Math.round(preferredMedia.height) };
      }
      const sel = this.getPrimarySelectedClip();
      if (sel && sel.mediaId) {
        const sm = this.mediaBin.find((m) => m.id === sel.mediaId);
        if (isValidVisual(sm)) return { width: Math.round(sm.width), height: Math.round(sm.height) };
      }
      for (const c of this.clips) {
        if (c.mediaId && (c.kind === 'video' || c.kind === 'image' || c.kind === 'paint')) {
          const cm = this.mediaBin.find((m) => m.id === c.mediaId);
          if (isValidVisual(cm)) return { width: Math.round(cm.width), height: Math.round(cm.height) };
        }
      }
      const firstBin = this.mediaBin.find(isValidVisual);
      if (firstBin) return { width: Math.round(firstBin.width), height: Math.round(firstBin.height) };
      return null;
    }

    updateCompPresetUI() {
      const sel = document.getElementById('tl-comp-preset');
      const dims = this.getOriginalMediaDims();
      if (sel) {
        const origOpt = sel.querySelector('option[value="original"]');
        if (origOpt) {
          origOpt.textContent = 'Original';
          origOpt.title = dims ? `Original (${dims.width} × ${dims.height})` : `Original (${this.comp.width} × ${this.comp.height})`;
        }
        let customOpt = sel.querySelector('option[value="custom"]');
        if (this.comp.preset === 'custom') {
          if (!customOpt) {
            customOpt = document.createElement('option');
            customOpt.value = 'custom';
            sel.appendChild(customOpt);
          }
          customOpt.textContent = `Custom (${this.comp.width} × ${this.comp.height})`;
        } else if (customOpt) {
          customOpt.remove();
        }
        sel.value = this.comp.preset || 'original';
      }
      const resBtn = document.getElementById('chi-res-btn');
      if (resBtn) {
        const modeLbl = this.comp.preset === 'original' ? 'Original' : (this.comp.preset === 'custom' ? 'Custom' : (COMP_PRESETS.find((p) => p.id === this.comp.preset)?.label || 'Size'));
        const w = this.comp.preset === 'original' && dims ? dims.width : this.comp.width;
        const h = this.comp.preset === 'original' && dims ? dims.height : this.comp.height;
        resBtn.title = `${modeLbl} (${w} × ${h})`;
      }
      const fpsSel = document.getElementById('tl-comp-fps');
      if (fpsSel && [...fpsSel.options].some((o) => Number(o.value) === Number(this.comp.fps))) {
        fpsSel.value = String(this.comp.fps);
      }
      const durEl = document.getElementById('tl-comp-dur');
      if (durEl) durEl.value = this.comp.duration;
      const prevSel = document.getElementById('tl-preview-scale');
      if (prevSel) prevSel.value = String(this.previewScale);
    }

    syncCompToOriginalSize(preferredMedia = null, force = false) {
      if (!force && this.comp.preset !== 'original') {
        this.updateCompPresetUI();
        return false;
      }
      const dims = this.getOriginalMediaDims(preferredMedia);
      if (!dims) {
        this.updateCompPresetUI();
        return false;
      }
      this.comp.preset = 'original';
      this.comp.width = Math.max(16, dims.width);
      this.comp.height = Math.max(16, dims.height);
      this.updateCompPresetUI();
      this.resizeCompCanvas(false);
      this.requestCompRender();
      return true;
    }

    toggleOpen(forceState) {
      const next = this.standaloneMode ? true : (typeof forceState === 'boolean' ? forceState : !this.isOpen);
      const wasOpen = this.isOpen;
      this.isOpen = next;

      const ws = this.ensureWorkspaceMounted();
      ws.classList.toggle('open', this.isOpen);

      if (this.isOpen && !wasOpen) {
        this.suspendBackgroundGrainrad(true);
        if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
        this.resizeCompCanvas(false);
        this.applyMonitorTransform();
        this.renderAll();
        this.requestCompRender();
        this.startLoop();
      }
    }

    bindScrubbyNumber(inp, opts = {}) {
      if (!inp || inp._scrubBound) return;
      inp._scrubBound = true;

      const stepDecimals = (st) => {
        const s = String(st);
        const dot = s.indexOf('.');
        return dot === -1 ? 0 : Math.min(4, s.length - dot - 1);
      };

      inp.addEventListener('focus', () => {
        inp._origVal = inp.value;
        if (inp._skipAutoSelect) {
          inp._skipAutoSelect = false;
          return;
        }
        setTimeout(() => {
          if (document.activeElement === inp) {
            try { inp.select(); } catch {}
          }
        }, 0);
      });

      inp.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          inp.blur();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          if (inp._origVal !== undefined) {
            inp.value = inp._origVal;
            inp.dispatchEvent(new Event('input', { bubbles: true }));
          }
          inp.blur();
        }
      });

      inp.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        // If already focused & editing text, allow normal caret placement/selection
        if (document.activeElement === inp) return;
        e.preventDefault();
        e.stopPropagation();

        const startX = e.clientX;
        const startVal = parseFloat(inp.value) || 0;
        const stepAttr = parseFloat(inp.step);
        const step = (Number.isFinite(stepAttr) && stepAttr > 0) ? stepAttr : 1;
        const decimals = stepDecimals(step);
        const min = inp.min !== '' && inp.min !== undefined ? parseFloat(inp.min) : -Infinity;
        const max = inp.max !== '' && inp.max !== undefined ? parseFloat(inp.max) : Infinity;
        let dragged = false;

        const onMove = (me) => {
          const dx = me.clientX - startX;
          if (!dragged) {
            if (Math.abs(dx) < 3) return;
            dragged = true;
            document.body.classList.add('tl-scrubbing-num');
            if (opts.onScrubStart) opts.onScrubStart();
            else this.pushUndo();
          }
          const mult = me.shiftKey ? 10 : ((me.ctrlKey || me.altKey) ? 0.1 : 1);
          const pxPerStep = step < 1 ? 4 : 2;
          const delta = (dx / pxPerStep) * step * mult;
          let next = clamp(startVal + delta, min, max);
          const factor = Math.pow(10, Math.max(decimals, (me.ctrlKey || me.altKey) ? decimals + 1 : decimals));
          next = Math.round(next * factor) / factor;

          const liveInp = (opts.getLiveInput && !document.body.contains(inp)) ? opts.getLiveInput() : inp;
          const strVal = decimals > 0 || (me.ctrlKey || me.altKey) ? String(+next.toFixed(Math.min(4, decimals + 1))) : String(Math.round(next));
          if (liveInp) {
            liveInp.value = strVal;
            if (opts.onValue) opts.onValue(next, liveInp);
            else liveInp.dispatchEvent(new Event('input', { bubbles: true }));
          } else if (opts.onValue) {
            opts.onValue(next, null);
          }
        };

        const onUp = () => {
          window.removeEventListener('mousemove', onMove);
          window.removeEventListener('mouseup', onUp);
          if (dragged) {
            document.body.classList.remove('tl-scrubbing-num');
            const liveInp = (opts.getLiveInput && !document.body.contains(inp)) ? opts.getLiveInput() : inp;
            if (opts.onScrubEnd) opts.onScrubEnd(liveInp);
            else liveInp?.dispatchEvent(new Event('change', { bubbles: true }));
          } else {
            // Single click without drag: immediately focus & select entire number so user can type right away!
            inp.focus();
            try { inp.select(); } catch {}
          }
        };

        window.addEventListener('mousemove', onMove);
        window.addEventListener('mouseup', onUp);
      });
    }

    enhanceScrubbyNumbers(root, optsFactory = null) {
      if (!root) return;
      root.querySelectorAll('input[type="number"]').forEach((inp) => {
        this.bindScrubbyNumber(inp, optsFactory ? optsFactory(inp) : {});
      });
    }

    stopFlowPreview() {
      if (this._flowPreviewRaf) {
        cancelAnimationFrame(this._flowPreviewRaf);
        this._flowPreviewRaf = null;
      }
    }

    setTimelineHeaderWidth(px) {
      const next = clamp(Math.round(px), 200, 640);
      HEADER_W = next;
      this.headerWidth = next;
      const ws = document.getElementById('tl-workspace');
      if (ws) ws.style.setProperty('--tl-header-w', `${next}px`);
      const res = document.getElementById('chi-tl-header-resizer');
      if (res) res.style.left = `${next - 3}px`;
      try { localStorage.setItem('chi_tl_header_w', String(next)); } catch {}
      const inner = document.getElementById('tl-tracks-inner');
      if (inner) {
        const padSec = Math.max(2, Math.ceil(260 / Math.max(2, this.pxPerSec)));
        const laneW = Math.max(1400, Math.ceil((this.comp.duration + padSec) * this.pxPerSec));
        inner.style.width = `${HEADER_W + laneW}px`;
      }
      this.updatePlayheadVisuals();
      this.drawRuler();
    }

    getHeaderWidth() { return HEADER_W; }

    toggleFxDrawer(forceOpen, tab = null) {
      this.fxDrawerOpen = typeof forceOpen === 'boolean' ? forceOpen : !this.fxDrawerOpen;
      if (tab) {
        if (tab === 'browse') {
          this.fxDrawerTab = 'controls';
          this._fxInlineBrowseOpen = true;
        } else {
          this.fxDrawerTab = tab;
          if (tab !== 'controls') this._fxInlineBrowseOpen = false;
        }
      }
      if (!this.fxDrawerOpen || this.fxDrawerTab !== 'graph') this.stopFlowPreview();
      const dr = document.getElementById('tl-fx-drawer');
      const drRes = document.getElementById('chi-drawer-resizer');
      const btnProps = document.getElementById('tl-btn-props');
      const grBtn = document.getElementById('tl-act-graph');
      if (dr) dr.classList.toggle('collapsed', !this.fxDrawerOpen);
      if (drRes) drRes.classList.toggle('hidden', !this.fxDrawerOpen);
      if (btnProps) btnProps.classList.toggle('active', this.fxDrawerOpen);
      if (grBtn && this.aeGraph) grBtn.classList.toggle('active', !!this.aeGraph.open);
      if (this.fxDrawerOpen) this.renderFxDrawer();
      this.drawRuler();
      requestAnimationFrame(() => this.updateMonitorGizmo());
    }

    // ========================================================================
    // 2. Effect Picker Modal (All 125 Effects) & Full Right Settings Panel
    // ========================================================================

    getEffectDisplayName(effectId) {
      if (!effectId || effectId === 'none') return 'None';
      const core = CORE_EFFECTS.find((e) => e.id === effectId);
      if (core) return core.name;
      if (effectId.startsWith('ae_') && window.__chiAeEffects) {
        const meta = window.__chiAeEffects.getEffectMeta(effectId);
        if (meta && meta.name) return meta.name;
      }
      if (effectId.startsWith('am_') && window.__amEngine) {
        const meta = window.__amEngine.getEffectMeta(effectId);
        if (meta && meta.name) return meta.name;
      }
      return String(effectId).replace(/^(am_|ae_)/, '');
    }

    getAllEffectsCatalog() {
      const items = [];
      const tabs = [{ id: 'all', label: 'All', count: 0 }];
      const aeItems = [];
      const aeTabs = [{ id: 'all', label: 'All', count: 0 }];

      const coreLabel = 'Core';
      for (const e of CORE_EFFECTS) {
        items.push({
          id: e.id,
          name: e.name,
          category: 'core',
          categoryLabel: coreLabel,
          engine: 'GPU',
        });
      }
      tabs.push({ id: 'core', label: coreLabel, count: CORE_EFFECTS.length });

      if (window.__amEngine && Array.isArray(window.__amEngine.categories)) {
        // Hide exact duplicates of Core effects (keep all original AM effects & names)
        const HIDDEN_AM_IDS = new Set([
          'am_dither',
          'am_characters', 'am_asciiStudio', 'am_mixed',
          'am_dots', 'am_halftone', 'am_crosshatch',
          'am_pixelsort', 'am_pixel', 'am_mosaic',
          'am_topography', 'am_edgeglow', 'am_scanline',
        ]);
        const amEffects = (window.__amEngine.effects || []).filter((e) => !HIDDEN_AM_IDS.has(e.id));
        for (const cat of window.__amEngine.categories) {
          const catItems = amEffects.filter((e) => e.category === cat.id);
          if (catItems.length === 0) continue;
          const catLbl = cat.label;
          tabs.push({ id: cat.id, label: catLbl, count: catItems.length });
          for (const e of catItems) {
            items.push({
              id: e.id,
              name: e.name,
              category: cat.id,
              categoryLabel: catLbl,
              engine: 'FX',
            });
          }
        }
      }

      if (window.__chiAeEffects && Array.isArray(window.__chiAeEffects.CATEGORIES)) {
        const aeList = window.__chiAeEffects.EFFECTS || [];
        for (const cat of window.__chiAeEffects.CATEGORIES) {
          const catItems = aeList.filter((e) => e.category === cat.id);
          if (catItems.length === 0) continue;
          aeTabs.push({ id: cat.id, label: cat.label, count: catItems.length });
          for (const e of catItems) {
            aeItems.push({
              id: e.id,
              name: e.name,
              category: cat.id,
              categoryLabel: cat.label,
              engine: 'AE',
            });
          }
        }
      }

      tabs[0].count = items.length;
      aeTabs[0].count = aeItems.length;
      return { items, tabs, aeItems, aeTabs };
    }

    createEffectEntry(effectId) {
      const settings = deepClone(DEFAULT_CORE_SETTINGS);
      const effectSettings = deepClone(DEFAULT_EFFECT_SETTINGS);
      if (effectId.startsWith('ae_') && window.__chiAeEffects) {
        effectSettings.ae = effectSettings.ae || {};
        effectSettings.ae[effectId] = deepClone(window.__chiAeEffects.getDefaults(effectId));
      } else if (effectId.startsWith('am_') && window.__amEngine) {
        const meta = window.__amEngine.getEffectMeta(effectId);
        effectSettings.am = effectSettings.am || {};
        effectSettings.am[effectId] = deepClone(meta?.defaults || {});
      }
      return {
        id: uid('fx'),
        effectId,
        enabled: true,
        settings,
        effectSettings,
      };
    }

    ensureEffectEntryDefaults(fx) {
      if (!fx) return;
      if (!fx.settings || typeof fx.settings !== 'object') fx.settings = deepClone(DEFAULT_CORE_SETTINGS);
      for (const sec of Object.keys(DEFAULT_CORE_SETTINGS)) {
        if (!fx.settings[sec] || typeof fx.settings[sec] !== 'object') {
          fx.settings[sec] = deepClone(DEFAULT_CORE_SETTINGS[sec]);
        } else {
          for (const k of Object.keys(DEFAULT_CORE_SETTINGS[sec])) {
            const defVal = DEFAULT_CORE_SETTINGS[sec][k];
            if (fx.settings[sec][k] === undefined) {
              fx.settings[sec][k] = deepClone(defVal);
            } else if (defVal && typeof defVal === 'object' && !Array.isArray(defVal)) {
              fx.settings[sec][k] = { ...deepClone(defVal), ...fx.settings[sec][k] };
            }
          }
        }
      }

      if (!fx.effectSettings || typeof fx.effectSettings !== 'object') {
        fx.effectSettings = deepClone(DEFAULT_EFFECT_SETTINGS);
      }
      if (fx.effectId && !fx.effectId.startsWith('am_') && DEFAULT_EFFECT_SETTINGS[fx.effectId]) {
        const defEff = DEFAULT_EFFECT_SETTINGS[fx.effectId];
        if (!fx.effectSettings[fx.effectId] || typeof fx.effectSettings[fx.effectId] !== 'object') {
          fx.effectSettings[fx.effectId] = deepClone(defEff);
        } else {
          const cur = fx.effectSettings[fx.effectId];
          for (const k of Object.keys(defEff)) {
            if (cur[k] === undefined) cur[k] = deepClone(defEff[k]);
            else if (defEff[k] && typeof defEff[k] === 'object' && !Array.isArray(defEff[k])) {
              cur[k] = { ...deepClone(defEff[k]), ...cur[k] };
            }
          }
        }
      }
      if (fx.effectId && fx.effectId.startsWith('ae_') && window.__chiAeEffects) {
        fx.effectSettings.ae = fx.effectSettings.ae || {};
        const defs = window.__chiAeEffects.getDefaults(fx.effectId);
        if (!fx.effectSettings.ae[fx.effectId] || typeof fx.effectSettings.ae[fx.effectId] !== 'object') {
          fx.effectSettings.ae[fx.effectId] = deepClone(defs);
        } else {
          const cur = fx.effectSettings.ae[fx.effectId];
          for (const k of Object.keys(defs)) {
            if (cur[k] === undefined) cur[k] = deepClone(defs[k]);
          }
        }
      }
      if (fx.effectId && fx.effectId.startsWith('am_') && window.__amEngine) {
        const meta = window.__amEngine.getEffectMeta(fx.effectId);
        fx.effectSettings.am = fx.effectSettings.am || {};
        fx.effectSettings.am[fx.effectId] = {
          ...deepClone(meta?.defaults || {}),
          ...(fx.effectSettings.am[fx.effectId] || {}),
        };
      }
    }

    getFootageSpan() {
      const visual = this.clips.filter((c) => c.kind === 'video' || c.kind === 'image' || c.kind === 'paint');
      if (visual.length === 0) {
        return { start: this.playhead, duration: 6 };
      }
      const minStart = Math.min(...visual.map((c) => c.start));
      const maxEnd = Math.max(...visual.map((c) => c.start + c.duration));
      return { start: minStart, duration: Math.max(0.5, +(maxEnd - minStart).toFixed(4)) };
    }

    getPrimaryFootageClip() {
      const sel = this.getPrimarySelectedClip();
      if (sel && sel.kind !== 'audio') return sel;
      // Otherwise prefer active visual footage under playhead
      const atPlayhead = this.clips.find(
        (c) => (c.kind === 'video' || c.kind === 'image' || c.kind === 'paint') &&
          this.playhead >= c.start && this.playhead <= c.start + c.duration
      );
      if (atPlayhead) return atPlayhead;
      // Otherwise first visual footage clip
      return this.clips.find((c) => c.kind === 'video' || c.kind === 'image' || c.kind === 'paint') || null;
    }

    openFxPicker(mode = 'add_to_clip', targetClipId = null) {
      if (targetClipId) {
        this.selectSingleClip(targetClipId);
      } else if (mode === 'add_to_clip') {
        const sel = this.getPrimarySelectedClip();
        if (!sel || sel.kind === 'audio') {
          mode = 'new_adj';
        }
      }

      const clip = this.getPrimarySelectedClip();
      if (mode === 'replace_fx' && (!clip || clip.kind === 'audio')) {
        mode = 'new_adj';
      }

      this.fxPickerMode = mode;
      this.fxPickerQuery = '';
      this.fxPickerCategory = 'all';
      this._fxInlineBrowseOpen = true;
      this.fxDrawerTab = 'controls';
      this.toggleFxDrawer(true, 'controls');

      setTimeout(() => {
        const s = document.getElementById('tl-fx-browse-search');
        if (s) { s.focus(); s.select(); }
      }, 0);
    }

    // Alias kept so all existing callers continue working seamlessly via the fast side panel
    openEffectPickerModal(mode = 'new_adj', targetClipId = null) {
      this.openFxPicker(mode, targetClipId);
    }

    getActiveEffectEntry(clip) {
      if (!clip || !clip.effects || clip.effects.length === 0) return null;
      const idx = clamp(clip.selectedEffectIdx ?? 0, 0, clip.effects.length - 1);
      return clip.effects[idx] || null;
    }

    assignEffectToSelectedClip(effectId, addNew = false) {
      const clip = this.getPrimarySelectedClip();
      if (!clip || clip.kind === 'audio') {
        this.addAdjustmentClip(effectId);
        return;
      }
      const dockFxList = document.querySelector('.chi-sp-fxlist');
      const inlineFxList = document.getElementById('tl-fx-browse-list');
      const dockFxVisible = Boolean(dockFxList && dockFxList.offsetParent !== null);
      if (dockFxList && dockFxVisible) this._fxBrowseScrollTop = dockFxList.scrollTop;
      else if (inlineFxList && inlineFxList.offsetParent !== null) this._fxBrowseScrollTop = inlineFxList.scrollTop;

      const fxDisp = this.getEffectDisplayName(effectId);
      this.pushUndo(addNew ? `Add ${fxDisp}` : `Replace with ${fxDisp}`);
      this._lastBrowsePickUndoLen = this.undoStack.length;
      this._lastBrowsePickFromDock = dockFxVisible;
      if (!clip.effects) clip.effects = [];

      const entry = this.createEffectEntry(effectId);

      // Auto-enable AE Adjustment Layer (backdrop glass) mode when dropping glass/optical/blur effects onto a Shape layer!
      if (
        clip.kind === 'shape' &&
        !clip._adjExplicitOff &&
        /glass|frost|refract|prism|ripple|lens|blur|displace|warp|liquify/i.test(String(effectId || ''))
      ) {
        clip.isAdjustmentLayer = true;
      }

      if (addNew || clip.effects.length === 0) {
        clip.effects.push(entry);
        clip.selectedEffectIdx = clip.effects.length - 1;
      } else {
        const idx = clamp(clip.selectedEffectIdx ?? 0, 0, clip.effects.length - 1);
        clip.effects[idx] = entry;
        if (clip.kind === 'adjustment' && clip.effects.length === 1) {
          clip.name = this.getEffectDisplayName(effectId);
        }
      }

      this._fxInlineBrowseOpen = false;
      this.fxDrawerTab = 'controls';
      this.renderInspector();
      this.renderFxStrip();
      this.renderTracks();
      this.toggleFxDrawer(true, 'controls');
      this.requestCompRender();
    }

    renderFxDrawer() {
      const body = document.getElementById('tl-fx-drawer-body');
      if (!body) return;
      if (this.fxDrawerTab !== 'graph') this.stopFlowPreview();

      const tabProps = document.getElementById('tl-fx-tab-props');
      const tabControls = document.getElementById('tl-fx-tab-controls');
      const tabGraph = document.getElementById('tl-fx-tab-graph');
      const btnProps = document.getElementById('tl-btn-props');
      const btnGraph = document.getElementById('tl-act-graph');

      if (tabProps) tabProps.classList.toggle('active', this.fxDrawerTab === 'props');
      if (tabControls) tabControls.classList.toggle('active', this.fxDrawerTab === 'controls' || this.fxDrawerTab === 'browse');
      if (tabGraph) tabGraph.classList.toggle('active', this.fxDrawerTab === 'graph');
      if (btnProps) btnProps.classList.toggle('active', this.fxDrawerOpen);
      if (btnGraph && this.aeGraph) btnGraph.classList.toggle('active', !!this.aeGraph.open);

      if (this.fxDrawerTab === 'props') {
        this.renderFxPropsTab(body);
      } else if (this.fxDrawerTab === 'graph') {
        this.renderFlowGraphTab(body);
      } else {
        this.renderFxControlsTab(body);
      }
    }

    renderFlowGraphTab(body) {
      this.stopFlowPreview();
      const refs = this.getSelectedKeyframeRefs();

      const allPresets = [
        ...FLOW_PRESETS.map((p) => ({ ...p, custom: false })),
        ...(this.customFlowPresets || []).map((p, idx) => ({ ...p, custom: true, customIdx: idx })),
      ];

      const miniSvg = (mode, b) => {
        if (mode === 'hold') {
          return `<svg viewBox="0 0 36 30"><path d="M 4 24 L 32 24 L 32 6" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>`;
        }
        const mx = (v) => (4 + v * 28).toFixed(1);
        const my = (v) => (24 - v * 18).toFixed(1);
        return `<svg viewBox="0 0 36 30"><path d="M 4 24 C ${mx(b[0])} ${my(b[1])}, ${mx(b[2])} ${my(b[3])}, 32 6" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>`;
      };

      const isSameCurve = (p) => {
        if (p.mode !== this.flowMode) return false;
        if (p.mode !== 'bezier') return true;
        return p.bezier.every((v, i) => Math.abs(v - this.flowBezier[i]) < 0.02);
      };

      body.innerHTML = `
        <div class="tl-flow-wrap">
          <div class="tl-flow-svg-box">
            <svg id="tl-flow-svg" class="tl-flow-svg" viewBox="0 0 260 190">
              <!-- Overshoot headroom & [0..1] box: x=[24..236] (w=212), y=[54..136] (h=82) -> supports y in [-0.6..1.6] visibly! -->
              <rect x="24" y="54" width="212" height="82" fill="#0d0d0d" stroke="#222222" stroke-width="1"/>
              <line x1="24" y1="95" x2="236" y2="95" stroke="#181818" stroke-width="1"/>
              <line x1="77" y1="54" x2="77" y2="136" stroke="#181818" stroke-width="1"/>
              <line x1="130" y1="54" x2="130" y2="136" stroke="#181818" stroke-width="1"/>
              <line x1="183" y1="54" x2="183" y2="136" stroke="#181818" stroke-width="1"/>
              <line x1="24" y1="136" x2="236" y2="54" stroke="#1f1f1f" stroke-width="1" stroke-dasharray="3 3"/>
              <line id="tl-flow-arm1" x1="24" y1="136" x2="94" y2="136" stroke="#5ba8ff" stroke-width="1.2" opacity="0.75"/>
              <line id="tl-flow-arm2" x1="236" y1="54" x2="166" y2="54" stroke="#e0b84c" stroke-width="1.2" opacity="0.75"/>
              <path id="tl-flow-path" d="" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/>
              <circle cx="24" cy="136" r="3" fill="#666666"/>
              <circle cx="236" cy="54" r="3" fill="#666666"/>
              <circle id="tl-flow-h1" class="tl-flow-handle" cx="94" cy="136" r="6" fill="#5ba8ff" stroke="#ffffff" stroke-width="1.5"/>
              <circle id="tl-flow-h2" class="tl-flow-handle" cx="166" cy="54" r="6" fill="#e0b84c" stroke="#ffffff" stroke-width="1.5"/>
            </svg>
          </div>

          <div class="tl-flow-nums">
            <label class="tl-flow-num-box"><span>X1</span><input id="tl-fl-x1" type="number" step="0.01" min="0" max="1" value="${this.flowBezier[0].toFixed(2)}"></label>
            <label class="tl-flow-num-box"><span>Y1</span><input id="tl-fl-y1" type="number" step="0.05" min="-0.75" max="1.75" value="${this.flowBezier[1].toFixed(2)}"></label>
            <label class="tl-flow-num-box"><span>X2</span><input id="tl-fl-x2" type="number" step="0.01" min="0" max="1" value="${this.flowBezier[2].toFixed(2)}"></label>
            <label class="tl-flow-num-box"><span>Y2</span><input id="tl-fl-y2" type="number" step="0.05" min="-0.75" max="1.75" value="${this.flowBezier[3].toFixed(2)}"></label>
          </div>

          <div class="tl-flow-actions">
            <button type="button" id="tl-fl-apply" class="tl-btn primary" style="height:22px; font-size:9px; flex:1;" title="Apply current curve to selected keyframes">Apply${refs.length ? ` (${refs.length})` : ''}</button>
            <button type="button" id="tl-fl-f9" class="tl-btn" style="height:22px; font-size:9px;" title="Easy Ease (F9)">F9</button>
            <button type="button" id="tl-fl-flip" class="tl-btn" style="height:22px; font-size:9px;" title="Mirror / Reverse Curve">Flip</button>
            <button type="button" id="tl-fl-save" class="tl-btn" style="height:22px; font-size:9px;" title="Save current custom curve as preset">+ Save</button>
          </div>

          <div style="font-size:9px; color:var(--tl-text-dim); text-transform:uppercase; letter-spacing:0.5px; margin-top:2px;">Presets (${allPresets.length})</div>
          <div class="tl-flow-presets" id="tl-flow-presets">
            ${allPresets.map((p, i) => `
              <button type="button" class="tl-flow-preset ${isSameCurve(p) ? 'active' : ''}" data-flow-preset="${i}" title="${escapeHtml(p.name)} (${p.bezier.join(', ')})">
                ${miniSvg(p.mode, p.bezier)}
                <span class="tl-flow-preset-name">${escapeHtml(p.name)}</span>
                ${p.custom ? `<span class="tl-flow-preset-del" data-del-custom="${p.customIdx}" title="Delete Custom Preset">✕</span>` : ''}
              </button>
            `).join('')}
          </div>
        </div>
      `;

      const X0 = 24, W = 212, Y0 = 136, H = 82;
      const toSx = (nx) => X0 + nx * W;
      const toSy = (ny) => Y0 - ny * H;
      const fromSx = (sx) => clamp((sx - X0) / W, 0, 1);
      const fromSy = (sy) => clamp((Y0 - sy) / H, -0.6, 1.6);

      const svg = body.querySelector('#tl-flow-svg');
      const pathEl = body.querySelector('#tl-flow-path');
      const arm1 = body.querySelector('#tl-flow-arm1');
      const arm2 = body.querySelector('#tl-flow-arm2');
      const h1 = body.querySelector('#tl-flow-h1');
      const h2 = body.querySelector('#tl-flow-h2');
      const inX1 = body.querySelector('#tl-fl-x1');
      const inY1 = body.querySelector('#tl-fl-y1');
      const inX2 = body.querySelector('#tl-fl-x2');
      const inY2 = body.querySelector('#tl-fl-y2');

      const syncSvg = () => {
        const [x1, y1, x2, y2] = this.flowBezier;
        const sx1 = toSx(x1), sy1 = toSy(y1);
        const sx2 = toSx(x2), sy2 = toSy(y2);
        if (this.flowMode === 'hold') {
          pathEl.setAttribute('d', `M ${X0} ${Y0} L ${X0 + W} ${Y0} L ${X0 + W} ${Y0 - H}`);
          arm1.setAttribute('opacity', '0');
          arm2.setAttribute('opacity', '0');
          h1.setAttribute('opacity', '0.25');
          h2.setAttribute('opacity', '0.25');
        } else {
          pathEl.setAttribute('d', `M ${X0} ${Y0} C ${sx1.toFixed(1)} ${sy1.toFixed(1)}, ${sx2.toFixed(1)} ${sy2.toFixed(1)}, ${X0 + W} ${Y0 - H}`);
          arm1.setAttribute('x2', sx1.toFixed(1));
          arm1.setAttribute('y2', sy1.toFixed(1));
          arm2.setAttribute('x2', sx2.toFixed(1));
          arm2.setAttribute('y2', sy2.toFixed(1));
          arm1.setAttribute('opacity', '0.75');
          arm2.setAttribute('opacity', '0.75');
          h1.setAttribute('opacity', '1');
          h2.setAttribute('opacity', '1');
        }
        h1.setAttribute('cx', sx1.toFixed(1));
        h1.setAttribute('cy', sy1.toFixed(1));
        h2.setAttribute('cx', sx2.toFixed(1));
        h2.setAttribute('cy', sy2.toFixed(1));
        if (document.activeElement !== inX1) inX1.value = x1.toFixed(2);
        if (document.activeElement !== inY1) inY1.value = y1.toFixed(2);
        if (document.activeElement !== inX2) inX2.value = x2.toFixed(2);
        if (document.activeElement !== inY2) inY2.value = y2.toFixed(2);
      };
      syncSvg();

      // Drag either Bezier handle smoothly (updates graph + selected keyframes live!)
      const startHandleDrag = (which, ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        window.__chiFlowDragging = true;
        this.flowMode = 'bezier';
        if (this.selectedKeyframes.size > 0) this.pushUndo();
        const move = (me) => {
          const rect = svg.getBoundingClientRect();
          const sx = ((me.clientX - rect.left) / rect.width) * 260;
          const sy = ((me.clientY - rect.top) / rect.height) * 190;
          const nx = +fromSx(sx).toFixed(3);
          const ny = +fromSy(sy).toFixed(3);
          if (which === 1) { this.flowBezier[0] = nx; this.flowBezier[1] = ny; }
          else { this.flowBezier[2] = nx; this.flowBezier[3] = ny; }
          syncSvg();
          this.applyCurveToSelectedKeyframes('bezier', this.flowBezier, false);
        };
        const up = () => {
          window.__chiFlowDragging = false;
          window.removeEventListener('mousemove', move);
          window.removeEventListener('mouseup', up);
        };
        window.addEventListener('mousemove', move);
        window.addEventListener('mouseup', up);
      };
      h1.onmousedown = (e) => startHandleDrag(1, e);
      h2.onmousedown = (e) => startHandleDrag(2, e);

      // Numeric inputs (click-to-type + drag-to-scrub!)
      const onNumChange = () => {
        this.flowMode = 'bezier';
        this.flowBezier = [
          clamp(parseFloat(inX1.value) || 0, 0, 1),
          clamp(parseFloat(inY1.value) || 0, -0.75, 1.75),
          clamp(parseFloat(inX2.value) || 0, 0, 1),
          clamp(parseFloat(inY2.value) || 0, -0.75, 1.75),
        ];
        syncSvg();
        this.applyCurveToSelectedKeyframes('bezier', this.flowBezier, false);
      };
      [inX1, inY1, inX2, inY2].forEach((inp) => {
        inp.oninput = onNumChange;
        inp.onchange = onNumChange;
        this.bindScrubbyNumber(inp);
      });

      // Action buttons
      body.querySelector('#tl-fl-apply').onclick = (e) => {
        e.currentTarget.blur();
        this.applyCurveToSelectedKeyframes(this.flowMode, this.flowBezier, true);
      };
      body.querySelector('#tl-fl-f9').onclick = (e) => {
        e.currentTarget.blur();
        this.applyCurveToSelectedKeyframes('bezier', [0.33, 0, 0.67, 1], true);
        this.renderFlowGraphTab(body);
      };
      body.querySelector('#tl-fl-flip').onclick = (e) => {
        e.currentTarget.blur();
        const [x1, y1, x2, y2] = this.flowBezier;
        this.applyCurveToSelectedKeyframes('bezier', [1 - x2, 1 - y2, 1 - x1, 1 - y1], true);
        this.renderFlowGraphTab(body);
      };
      body.querySelector('#tl-fl-save').onclick = (e) => {
        e.currentTarget.blur();
        const name = `Custom ${this.customFlowPresets.length + 1}`;
        this.customFlowPresets.push({ id: uid('fp'), name, mode: this.flowMode, bezier: [...this.flowBezier] });
        try { localStorage.setItem('grainrad_flow_presets', JSON.stringify(this.customFlowPresets)); } catch {}
        this.renderFlowGraphTab(body);
      };

      // Preset grid clicks
      body.querySelectorAll('[data-flow-preset]').forEach((btn) => {
        btn.onclick = (e) => {
          if (e.target.dataset?.delCustom !== undefined) {
            e.stopPropagation();
            const ci = parseInt(e.target.dataset.delCustom, 10);
            this.customFlowPresets.splice(ci, 1);
            try { localStorage.setItem('grainrad_flow_presets', JSON.stringify(this.customFlowPresets)); } catch {}
            this.renderFlowGraphTab(body);
            return;
          }
          e.currentTarget.blur();
          const p = allPresets[parseInt(btn.dataset.flowPreset, 10)];
          if (!p) return;
          this.applyCurveToSelectedKeyframes(p.mode, p.bezier, true);
          this.renderFlowGraphTab(body);
        };
      });
    }

    renderFxPropsTab(body) {
      const prevScroll = body.scrollTop;
      const clip = this.getPrimarySelectedClip();
      if (!clip) {
        body.innerHTML = '';
        return;
      }

      const localT = clamp(this.playhead - clip.start, 0, clip.duration);
      const kf = clip.keyframes || {};
      const tr = clip.transform || defaultTransform();
      const kfState = (prop) => {
        const list = kf[prop] || [];
        if (list.length === 0) return '';
        const on = list.some((k) => Math.abs(k.t - localT) < 0.04);
        return on ? 'on-kf' : 'has-kf';
      };

      const media = clip.mediaId ? this.mediaBin.find((m) => m.id === clip.mediaId) : null;
      const isSolid = Boolean(clip.isSolid || clip.solidProps || media?.isSolid);
      const isCol = (k, def = false) => (this.fxSectionCollapsed[k] !== undefined ? this.fxSectionCollapsed[k] : def);

      let html = `
        <div class="tl-fx-drawer-top">
          <div style="display:flex; align-items:center; justify-content:space-between; font-size:9px; color:var(--tl-text-dim);">
            <span>${escapeHtml(isSolid ? 'SOLID' : clip.kind.toUpperCase())}${media && media.width ? ` · ${media.width}x${media.height}` : ''}</span>
            <span>${clip.duration.toFixed(2)}s</span>
          </div>
          <div class="tl-fx-drawer-title-row">
            <span class="tl-fx-drawer-fxname" title="${escapeHtml(clip.name)}">${escapeHtml(clip.name)}</span>
            ${clip.kind !== 'audio' ? `<button type="button" id="tl-p-reset" class="tl-btn" style="height:20px; font-size:9px; padding:0 6px;" title="Reset Transform & Keyframes">Reset</button>` : ''}
          </div>
        </div>
      `;

      // Text & Character Section pinned at the VERY TOP of Props for Text layers!
      if (clip.kind === 'text') {
        const tp = clip.textProps = { ...defaultTextProps(), ...(clip.textProps || {}) };
        const txCol = isCol('props_text', false);
        const evalTxt = (key, defVal) => {
          const pk = `txt:${key}`;
          const list = kf[pk] || [];
          return list.length > 0 ? evalKeyframed(tp[key] ?? defVal, list, localT) : (tp[key] ?? defVal);
        };
        const tSize = Math.round(evalTxt('fontSize', 96));
        const tTrack = Math.round(evalTxt('tracking', 0));
        const tLead = +Number(evalTxt('lineHeight', 1.18)).toFixed(2);
        const tColor = String(evalTxt('color', '#ffffff'));
        const tStrokeW = +Number(evalTxt('strokeWidth', 0)).toFixed(1);
        const tStrokeC = String(evalTxt('strokeColor', '#000000'));
        const tShadowB = Math.round(evalTxt('shadowBlur', 0));

        const curFont = (tp.fontFamily || 'Geist').split(',')[0].replace(/['"]/g, '').trim();
        const vfAxes = this.getVariableFontAxes(curFont);
        const hasVf = Array.isArray(vfAxes) && vfAxes.length > 0;
        const vfOpen = Boolean(this._vfPopoverOpen && hasVf);
        const curVarAxes = tp.varAxes || {};

        html += `
          <div class="tl-fx-section" id="chi-props-text-section">
            <div class="tl-fx-sec-hdr" data-sec-key="props_text">
              <span>Text &amp; Character</span>
              <span>${txCol ? '+' : '−'}</span>
            </div>
            <div class="tl-fx-sec-body ${txCol ? 'collapsed' : ''}">
              <textarea id="tl-p-text-val" class="tl-input" style="height:48px; padding:6px; resize:vertical;">${escapeHtml(tp.text || '')}</textarea>
              <div class="tl-prop-row" style="position:relative;">
                <span class="tl-prop-lbl">Font</span>
                <div style="display:flex; align-items:center; gap:4px; flex:1; justify-content:flex-end; min-width:0;">
                  <button type="button" id="chi-font-picker-btn" class="chi-font-picker-btn" title="Click to search & live-preview fonts">
                    <span class="chi-font-picker-lbl" style="font-family:'${escapeHtml(curFont)}', sans-serif;">${escapeHtml(curFont)}</span>
                    ${hasVf ? '<span class="chi-vf-badge" title="Variable Font">VF</span>' : ''}
                    <i class="ph ph-caret-down" style="font-size:10px; opacity:0.65; flex-shrink:0;"></i>
                  </button>
                  ${hasVf ? `<button type="button" id="chi-vf-axes-btn" class="tl-btn icon ${vfOpen ? 'active' : ''}" style="height:24px; width:24px; flex-shrink:0;" title="Variable Font Axes (${vfAxes.length})"><i class="ph ph-sliders-horizontal"></i></button>` : ''}
                </div>
              </div>
              ${vfOpen ? `
                <div class="chi-vf-axes-box" id="chi-vf-axes-box">
                  <div class="chi-vf-axes-hdr">
                    <span>Variable Axes · ${escapeHtml(curFont)}</span>
                    <button type="button" id="chi-vf-reset" class="tl-btn" style="height:17px; font-size:9px; padding:0 5px;">Reset</button>
                  </div>
                  ${vfAxes.map((ax) => {
                    const val = curVarAxes[ax.tag] !== undefined ? Number(curVarAxes[ax.tag]) : ax.def;
                    const step = (ax.max - ax.min) <= 5 ? 0.05 : ((ax.max - ax.min) <= 40 ? 0.5 : 1);
                    return `
                      <div class="chi-vf-axis-row" title="${escapeHtml(ax.name)} (${ax.tag}): ${ax.min} – ${ax.max}">
                        <div class="chi-vf-axis-head">
                          <span class="chi-vf-axis-name">${escapeHtml(ax.name)} <em style="opacity:0.5; font-style:normal;">${escapeHtml(ax.tag)}</em></span>
                          <input type="number" class="tl-input tl-num chi-vf-num" data-vf-tag="${escapeHtml(ax.tag)}" min="${ax.min}" max="${ax.max}" step="${step}" value="${+Number(val).toFixed(2)}" style="width:52px; height:19px; font-size:10px;">
                        </div>
                        <input type="range" class="tl-fx-slider chi-vf-rng" data-vf-tag="${escapeHtml(ax.tag)}" min="${ax.min}" max="${ax.max}" step="${step}" value="${clamp(val, ax.min, ax.max)}">
                      </div>
                    `;
                  }).join('')}
                </div>
              ` : ''}
              <div class="tl-prop-row">
                <span class="tl-prop-lbl">Style</span>
                <div class="tl-prop-inputs">
                  <select id="tl-p-text-weight" class="tl-select" style="width:76px;">
                    <option value="300" ${tp.fontWeight === '300' ? 'selected' : ''}>Light</option>
                    <option value="400" ${(!tp.fontWeight || tp.fontWeight === '400') ? 'selected' : ''}>Regular</option>
                    <option value="500" ${tp.fontWeight === '500' ? 'selected' : ''}>Medium</option>
                    <option value="600" ${tp.fontWeight === '600' ? 'selected' : ''}>SemiBold</option>
                    <option value="700" ${tp.fontWeight === '700' ? 'selected' : ''}>Bold</option>
                    <option value="800" ${tp.fontWeight === '800' ? 'selected' : ''}>ExtraBold</option>
                    <option value="900" ${tp.fontWeight === '900' ? 'selected' : ''}>Black</option>
                  </select>
                  <div class="tl-txt-btn-group">
                    <button type="button" id="tl-p-text-italic" class="tl-txt-mini ${tp.italic ? 'active' : ''}" style="font-style:italic;" title="Italic">I</button>
                    <button type="button" id="tl-p-text-caps" class="tl-txt-mini ${tp.uppercase ? 'active' : ''}" title="All Caps">AA</button>
                  </div>
                </div>
              </div>
              <div class="tl-prop-row">
                <span class="tl-prop-lbl">Align</span>
                <div class="tl-txt-btn-group">
                  <button type="button" class="tl-txt-mini ${tp.align === 'left' ? 'active' : ''}" data-txt-align="left">Left</button>
                  <button type="button" class="tl-txt-mini ${(!tp.align || tp.align === 'center') ? 'active' : ''}" data-txt-align="center">Center</button>
                  <button type="button" class="tl-txt-mini ${tp.align === 'right' ? 'active' : ''}" data-txt-align="right">Right</button>
                </div>
              </div>
              <div class="tl-prop-row">
                <span class="tl-prop-lbl">Kerning</span>
                <div class="tl-txt-btn-group">
                  <button type="button" class="tl-txt-mini ${tp.kerningMode !== 'optical' ? 'active' : ''}" data-txt-kern="metrics" title="Metrics Kerning (Font GPOS / kern tables)">Metrics</button>
                  <button type="button" class="tl-txt-mini ${tp.kerningMode === 'optical' ? 'active' : ''}" data-txt-kern="optical" title="Optical Kerning (Geometric contour spacing)">Optical</button>
                </div>
              </div>
              <div class="tl-prop-row">
                <span class="tl-prop-lbl">
                  <button type="button" class="tl-kf-btn ${kfState('txt:fontSize')}" data-kf="txt:fontSize" title="Keyframe Font Size">◆</button>
                  <span>Size</span>
                </span>
                <div class="tl-prop-inputs" style="gap:4px;">
                  <label class="tl-prop-field"><input id="tl-p-text-size" type="number" min="12" max="500" step="1" value="${tSize}" style="width:44px;"><span>px</span></label>
                  <select id="tl-p-text-size-preset" class="tl-select" style="width:54px; height:22px; font-size:10px; padding:0 3px;" title="Text Size Presets">
                    <option value="">Size</option>
                    ${TEXT_SIZE_PRESETS.map((sz) => `<option value="${sz}" ${tSize === sz ? 'selected' : ''}>${sz}px</option>`).join('')}
                  </select>
                </div>
              </div>
              <div class="tl-prop-row">
                <span class="tl-prop-lbl">
                  <button type="button" class="tl-kf-btn ${kfState('txt:tracking')}" data-kf="txt:tracking" title="Keyframe Tracking">◆</button>
                  <span>Tracking</span>
                </span>
                <label class="tl-prop-field"><input id="tl-p-text-track" type="number" min="-30" max="180" step="1" value="${tTrack}"><span>px</span></label>
              </div>
              <div class="tl-prop-row">
                <span class="tl-prop-lbl">
                  <button type="button" class="tl-kf-btn ${kfState('txt:lineHeight')}" data-kf="txt:lineHeight" title="Keyframe Line Height">◆</button>
                  <span>Leading</span>
                </span>
                <label class="tl-prop-field"><input id="tl-p-text-lead" type="number" min="0.6" max="2.5" step="0.05" value="${tLead}"><span>×</span></label>
              </div>
              <div class="tl-prop-row">
                <span class="tl-prop-lbl">
                  <button type="button" class="tl-kf-btn ${kfState('txt:color')}" data-kf="txt:color" title="Keyframe Fill Color">◆</button>
                  <span>Fill</span>
                </span>
                <div class="tl-prop-inputs">
                  <button type="button" id="tl-p-text-fillon" class="tl-txt-mini ${tp.fillEnabled !== false ? 'active' : ''}" title="Toggle Fill">${tp.fillEnabled !== false ? 'ON' : 'OFF'}</button>
                  <input type="color" id="tl-p-text-col" class="chi-color-swatch" value="${escapeHtml(isHexColor(tColor) ? tColor : '#ffffff')}">
                </div>
              </div>
              <div class="tl-prop-row">
                <span class="tl-prop-lbl">
                  <button type="button" class="tl-kf-btn ${kfState('txt:strokeWidth')}" data-kf="txt:strokeWidth" title="Keyframe Stroke Width">◆</button>
                  <span>Stroke</span>
                </span>
                <div class="tl-prop-inputs">
                  <label class="tl-prop-field"><input id="tl-p-text-sw" type="number" min="0" max="40" step="0.5" value="${tStrokeW}" style="width:36px;"><span>px</span></label>
                  <input type="color" id="tl-p-text-sc" class="chi-color-swatch" value="${escapeHtml(isHexColor(tStrokeC) ? tStrokeC : '#000000')}">
                </div>
              </div>
              <div class="tl-prop-row">
                <span class="tl-prop-lbl">
                  <button type="button" class="tl-kf-btn ${kfState('txt:shadowBlur')}" data-kf="txt:shadowBlur" title="Keyframe Shadow Blur">◆</button>
                  <span>Shadow</span>
                </span>
                <div class="tl-prop-inputs">
                  <label class="tl-prop-field"><input id="tl-p-text-shb" type="number" min="0" max="80" step="1" value="${tShadowB}" style="width:36px;"><span>px</span></label>
                  <input type="color" id="tl-p-text-shc" class="chi-color-swatch" value="${escapeHtml(tp.shadowColor || '#000000')}">
                </div>
              </div>
              <div class="tl-prop-row">
                <span class="tl-prop-lbl">Box BG</span>
                <div class="tl-prop-inputs">
                  <label class="tl-prop-field"><input id="tl-p-text-bga" type="number" min="0" max="100" step="5" value="${Math.round((tp.bgAlpha || 0) * 100)}" style="width:36px;"><span>%</span></label>
                  <input type="color" id="tl-p-text-bgc" class="chi-color-swatch" value="${escapeHtml(tp.bgColor || '#000000')}">
                </div>
              </div>
            </div>
          </div>
        `;
      }

      // Layer Effects Stack pinned near the top of Props (click row to edit; X to remove)
      if (clip.kind !== 'audio') {
        const fxList = clip.effects || [];
        html += `
          <div class="tl-fx-section" id="chi-props-fx-section">
            <div class="tl-fx-stack-hdr">
              <span>${clip.kind === 'adjustment' ? 'Effect Layer' : 'Footage Effects'} (${fxList.length})</span>
              <button type="button" id="tl-p-add-fx" class="tl-btn" style="height:18px; font-size:9px; padding:0 5px;">+ Add FX</button>
            </div>
            ${fxList.length > 0 ? fxList.map((f, i) => `
              <div class="tl-fx-stack-row ${f.enabled ? '' : 'bypassed'}" data-p-open-fx="${i}" title="Click to open effect settings">
                <button type="button" class="tl-fx-stack-eye ${f.enabled ? 'on' : ''}" data-p-tog-fx="${i}" title="${f.enabled ? 'Disable Effect' : 'Enable Effect'}"><i class="ph ${f.enabled ? 'ph-eye' : 'ph-eye-slash'}"></i></button>
                <span class="tl-fx-stack-row-name">${escapeHtml(this.getEffectDisplayName(f.effectId))}</span>
                <button type="button" class="tl-fx-stack-del" data-p-del-fx="${i}" title="Remove Effect">✕</button>
              </div>
            `).join('') : ''}
          </div>
        `;
      }

      // Solid Matte Settings (Color, Width, Height — AE Solid Settings!)
      if (isSolid) {
        const sp = clip.solidProps = {
          color: '#2563eb',
          width: media?.width || this.comp.width,
          height: media?.height || this.comp.height,
          ...(clip.solidProps || {}),
        };
        const curCol = String(evalKeyframed(sp.color, kf['sld:color'], localT) || '#2563eb');
        html += `
          <div class="tl-fx-section">
            <div class="tl-fx-sec-hdr" data-sec-key="props_solid">
              <span>Solid Matte</span>
              <span>−</span>
            </div>
            <div class="tl-fx-sec-body">
              <div class="tl-prop-row">
                <span class="tl-prop-lbl">
                  <button type="button" class="tl-kf-btn ${kfState('sld:color')}" data-kf="sld:color" title="Keyframe Solid Color">◆</button>
                  <span>Color</span>
                </span>
                <div style="display:flex; align-items:center; gap:6px;">
                  <input type="color" id="tl-p-solid-col" class="chi-color-swatch" value="${escapeHtml(isHexColor(curCol) ? curCol : '#2563eb')}">
                  <input type="text" id="tl-p-solid-hex" class="tl-input tl-num" value="${escapeHtml(curCol.toUpperCase())}" style="width:74px; height:22px; font-size:10.5px;">
                </div>
              </div>
              <div class="tl-prop-row">
                <span class="tl-prop-lbl">Size</span>
                <div class="tl-prop-pair">
                  <label class="tl-prop-field"><span>W</span><input id="tl-p-solid-w" type="number" min="4" max="7680" step="2" value="${Math.round(sp.width || this.comp.width)}"></label>
                  <label class="tl-prop-field"><span>H</span><input id="tl-p-solid-h" type="number" min="4" max="4320" step="2" value="${Math.round(sp.height || this.comp.height)}"></label>
                </div>
              </div>
              <div class="tl-prop-row">
                <span class="tl-prop-lbl">Bounds</span>
                <button type="button" id="tl-p-solid-fit" class="tl-btn" style="height:22px; font-size:10px;">Make Comp Size</button>
              </div>
            </div>
          </div>
        `;
      }

      // Layer Options (Only non-timeline properties — Position/Scale/Rotation/Opacity live in Timeline!)
      if (clip.kind !== 'audio') {
        const trCol = isCol('props_transform', false);
        html += `
          <div class="tl-fx-section">
            <div class="tl-fx-sec-hdr" data-sec-key="props_transform">
              <span>Layer Options</span>
              <span>${trCol ? '+' : '−'}</span>
            </div>
            <div class="tl-fx-sec-body ${trCol ? 'collapsed' : ''}">
              <div class="tl-prop-row">
                <span class="tl-prop-lbl">Blend</span>
                <select id="tl-p-blend" class="tl-select" style="width:146px;">
                  ${getBlendModes().map((m) => `<option value="${m.value}" ${tr.blendMode === m.value ? 'selected' : ''}>${m.label}</option>`).join('')}
                </select>
              </div>

              <div class="tl-prop-row">
                <span class="tl-prop-lbl">Keyframe Ease</span>
                <select id="tl-p-ease" class="tl-select" style="width:146px;">
                  ${EASINGS.map((e) => `<option value="${e}" ${this.kfEase === e ? 'selected' : ''}>${e}</option>`).join('')}
                </select>
              </div>

              <div class="tl-prop-row">
                <span class="tl-prop-lbl">Flip</span>
                <div class="tl-prop-inputs">
                  <button type="button" id="tl-p-fliph" class="tl-btn ${tr.flipH ? 'active' : ''}" style="height:21px; font-size:9px;">Flip H</button>
                  <button type="button" id="tl-p-flipv" class="tl-btn ${tr.flipV ? 'active' : ''}" style="height:21px; font-size:9px;">Flip V</button>
                </div>
              </div>
            </div>
          </div>
        `;
      }

      const tmCol = isCol('props_timing', false);
      html += `
        <div class="tl-fx-section">
          <div class="tl-fx-sec-hdr" data-sec-key="props_timing">
            <span>Timing &amp; Fades</span>
            <span>${tmCol ? '+' : '−'}</span>
          </div>
          <div class="tl-fx-sec-body ${tmCol ? 'collapsed' : ''}">
            ${clip.kind === 'video' || clip.kind === 'audio' || clip.kind === 'precomp' ? `
              <div class="tl-prop-row">
                <span class="tl-prop-lbl">Speed</span>
                <div class="tl-prop-pair">
                  <label class="tl-prop-field"><input id="tl-p-spd" type="number" min="0.1" max="8" step="0.05" value="${+(clip.speed || 1).toFixed(2)}"><span>x</span></label>
                  <button type="button" id="tl-p-rev" class="tl-btn ${clip.reversed ? 'active' : ''}" style="height:22px; padding:0 8px; font-size:10px;" title="Time-Reverse Layer (Ctrl+Alt+R)">${clip.reversed ? 'Reversed' : 'Reverse'}</button>
                </div>
              </div>
              <div class="tl-prop-row">
                <span class="tl-prop-lbl">Time Stretch</span>
                <button type="button" id="tl-p-stretch" class="tl-btn" style="height:22px; padding:0 8px; font-size:10px;">Stretch...</button>
              </div>
            ` : ''}
            <div class="tl-prop-row">
              <span class="tl-prop-lbl">Fade In / Out</span>
              <div class="tl-prop-pair">
                <label class="tl-prop-field"><span>IN</span><input id="tl-p-fi" type="number" min="0" max="10" step="0.1" value="${clip.fadeIn || 0}"></label>
                <label class="tl-prop-field"><span>OUT</span><input id="tl-p-fo" type="number" min="0" max="10" step="0.1" value="${clip.fadeOut || 0}"></label>
              </div>
            </div>
          </div>
        </div>
      `;

      body.innerHTML = html;

      // Section collapse toggles
      body.querySelectorAll('.tl-fx-sec-hdr').forEach((hdr) => {
        hdr.onclick = () => {
          const k = hdr.dataset.secKey;
          const secBody = hdr.nextElementSibling;
          const nowCollapsed = !secBody.classList.contains('collapsed');
          this.fxSectionCollapsed[k] = nowCollapsed;
          secBody.classList.toggle('collapsed', nowCollapsed);
          const sign = hdr.querySelector('span:last-child');
          if (sign) sign.textContent = nowCollapsed ? '+' : '−';
        };
      });

      // Separate / Combine Dimensions buttons
      body.querySelectorAll('[data-dim-toggle]').forEach((b) => {
        b.onclick = (e) => {
          e.stopPropagation();
          e.currentTarget.blur();
          this.toggleSeparateDimensions(clip, b.dataset.dimToggle);
        };
      });

      // Keyframe buttons
      body.querySelectorAll('[data-kf]').forEach((b) => {
        b.onclick = (e) => { e.currentTarget.blur(); this.toggleKeyframe(clip, b.dataset.kf); };
      });

      const bindNum = (id, fn) => {
        const el = body.querySelector(id);
        if (el) {
          el.oninput = () => {
            const v = parseFloat(el.value);
            if (!Number.isNaN(v)) fn(v);
          };
          this.bindScrubbyNumber(el);
        }
      };
      // Solid Matte live color & size bindings
      if (isSolid && clip.solidProps) {
        const sCol = body.querySelector('#tl-p-solid-col');
        const sHex = body.querySelector('#tl-p-solid-hex');
        if (sCol) sCol.oninput = () => {
          this.setClipPropValue(clip, 'sld:color', sCol.value);
          if (sHex) sHex.value = sCol.value.toUpperCase();
          this.renderContextBar();
        };
        if (sHex) sHex.onchange = () => {
          const v = sHex.value.trim();
          const norm = v.startsWith('#') ? v : `#${v}`;
          if (isHexColor(norm)) {
            this.pushUndo();
            this.setClipPropValue(clip, 'sld:color', norm);
            if (sCol) sCol.value = norm;
            this.renderContextBar();
          }
        };
        bindNum('#tl-p-solid-w', (v) => { clip.solidProps.width = clamp(Math.round(v), 4, 7680); this.requestCompRender(); this.updateMonitorGizmo(); });
        bindNum('#tl-p-solid-h', (v) => { clip.solidProps.height = clamp(Math.round(v), 4, 4320); this.requestCompRender(); this.updateMonitorGizmo(); });
        body.querySelector('#tl-p-solid-fit')?.addEventListener('click', (e) => {
          e.currentTarget.blur();
          this.pushUndo();
          const cw = this.comp.width || 1920;
          const ch = this.comp.height || 1080;
          clip.solidProps.width = cw;
          clip.solidProps.height = ch;
          if (media && media.isSolid) { media.width = cw; media.height = ch; }
          if (!clip.transform) clip.transform = defaultTransform();
          clip.transform.x = 0;
          clip.transform.y = 0;
          clip.transform.anchorX = 0;
          clip.transform.anchorY = 0;
          clip.transform.scale = 100;
          clip.transform.scaleX = 100;
          clip.transform.scaleY = 100;
          clip.transform.rotation = 0;
          this.renderFxDrawer();
          this.renderTracks();
          this.updateMonitorGizmo();
          this.requestCompRender();
        });
      }

      bindNum('#tl-p-spd', (v) => { clip.speed = clamp(v, 0.1, 8); this.chiEngine?.cancelBackgroundCache?.(); this.syncMediaElementsForTime(this.playhead, this.isPlaying, true); this.requestCompRender(); });
      const revBtn = body.querySelector('#tl-p-rev');
      if (revBtn) revBtn.onclick = () => { this.toggleTimeReverseSelected(); };
      const strBtn = body.querySelector('#tl-p-stretch');
      if (strBtn) strBtn.onclick = () => { this.openTimeStretchModal(clip); };
      bindNum('#tl-p-fi', (v) => { clip.fadeIn = Math.max(0, v); this.requestCompRender(); });
      bindNum('#tl-p-fo', (v) => { clip.fadeOut = Math.max(0, v); this.requestCompRender(); });

      const blendEl = body.querySelector('#tl-p-blend');
      if (blendEl) blendEl.onchange = () => { clip.transform.blendMode = blendEl.value; blendEl.blur(); this.requestCompRender(); };
      const easeEl = body.querySelector('#tl-p-ease');
      if (easeEl) easeEl.onchange = () => { this.kfEase = easeEl.value; easeEl.blur(); };
      const flipHEl = body.querySelector('#tl-p-fliph');
      if (flipHEl) flipHEl.onclick = (e) => { e.currentTarget.blur(); clip.transform.flipH = !clip.transform.flipH; this.renderFxDrawer(); this.requestCompRender(); };
      const flipVEl = body.querySelector('#tl-p-flipv');
      if (flipVEl) flipVEl.onclick = (e) => { e.currentTarget.blur(); clip.transform.flipV = !clip.transform.flipV; this.renderFxDrawer(); this.requestCompRender(); };
      const resetEl = body.querySelector('#tl-p-reset');
      if (resetEl) resetEl.onclick = (e) => {
        e.currentTarget.blur();
        this.pushUndo();
        clip.transform = defaultTransform();
        clip.keyframes = defaultKeyframes();
        this.renderFxDrawer();
        this.renderTracks();
        this.requestCompRender();
      };

      // Inline Text Character, Searchable Live-Preview Font Picker, Size Presets & Variable Font Axes
      if (clip.kind === 'text' && clip.textProps) {
        const tp = clip.textProps;
        const txtVal = body.querySelector('#tl-p-text-val');
        if (txtVal) txtVal.oninput = () => {
          tp.text = txtVal.value;
          clip.name = tp.text.split('\n')[0].slice(0, 22) || 'Text';
          this.renderTracks();
          this.requestCompRender();
        };
        const fontBtn = body.querySelector('#chi-font-picker-btn');
        if (fontBtn) fontBtn.onclick = (e) => {
          e.stopPropagation();
          this.openFontPickerPopover(fontBtn, clip);
        };
        const vfBtn = body.querySelector('#chi-vf-axes-btn');
        if (vfBtn) vfBtn.onclick = (e) => {
          e.currentTarget.blur();
          this._vfPopoverOpen = !this._vfPopoverOpen;
          this.renderFxDrawer();
        };
        const vfReset = body.querySelector('#chi-vf-reset');
        if (vfReset) vfReset.onclick = (e) => {
          e.currentTarget.blur();
          this.pushUndo();
          tp.varAxes = {};
          this.renderFxDrawer();
          this.requestCompRender();
        };
        body.querySelectorAll('.chi-vf-rng, .chi-vf-num').forEach((el) => {
          const tag = el.dataset.vfTag;
          const applyAx = (val) => {
            if (!tp.varAxes) tp.varAxes = {};
            tp.varAxes[tag] = val;
            if (tag === 'wght') tp.fontWeight = String(Math.round(val));
            body.querySelectorAll(`[data-vf-tag="${tag}"]`).forEach((o) => {
              if (o !== el && document.activeElement !== o) o.value = +Number(val).toFixed(2);
            });
            this.requestCompRender();
          };
          el.oninput = () => {
            const v = parseFloat(el.value);
            if (!Number.isNaN(v)) applyAx(v);
          };
          if (el.classList.contains('chi-vf-num')) this.bindScrubbyNumber(el);
        });

        const wtEl = body.querySelector('#tl-p-text-weight');
        if (wtEl) wtEl.onchange = () => {
          tp.fontWeight = wtEl.value;
          if (tp.varAxes && tp.varAxes.wght !== undefined) tp.varAxes.wght = Number(wtEl.value) || 400;
          wtEl.blur();
          this.requestCompRender();
        };
        const itEl = body.querySelector('#tl-p-text-italic');
        if (itEl) itEl.onclick = (e) => { e.currentTarget.blur(); tp.italic = !tp.italic; this.renderFxDrawer(); this.requestCompRender(); };
        const capEl = body.querySelector('#tl-p-text-caps');
        if (capEl) capEl.onclick = (e) => { e.currentTarget.blur(); tp.uppercase = !tp.uppercase; this.renderFxDrawer(); this.requestCompRender(); };
        body.querySelectorAll('[data-txt-align]').forEach((b) => {
          b.onclick = (e) => { e.currentTarget.blur(); tp.align = b.dataset.txtAlign; this.renderFxDrawer(); this.requestCompRender(); };
        });
        body.querySelectorAll('[data-txt-kern]').forEach((b) => {
          b.onclick = (e) => { e.currentTarget.blur(); this.pushUndo(); tp.kerningMode = b.dataset.txtKern; this.renderFxDrawer(); this.requestCompRender(); };
        });
        const fillOnEl = body.querySelector('#tl-p-text-fillon');
        if (fillOnEl) fillOnEl.onclick = (e) => { e.currentTarget.blur(); tp.fillEnabled = tp.fillEnabled === false; this.renderFxDrawer(); this.requestCompRender(); };

        const szPreset = body.querySelector('#tl-p-text-size-preset');
        if (szPreset) szPreset.onchange = () => {
          const v = parseInt(szPreset.value, 10);
          if (v > 0) {
            this.pushUndo();
            this.setClipPropValue(clip, 'txt:fontSize', clamp(v, 12, 500));
            const szInp = body.querySelector('#tl-p-text-size');
            if (szInp) szInp.value = v;
            this.updateMonitorGizmo();
          }
          szPreset.blur();
        };

        bindNum('#tl-p-text-size', (v) => { this.setClipPropValue(clip, 'txt:fontSize', clamp(v, 12, 500)); this.updateMonitorGizmo(); });
        bindNum('#tl-p-text-track', (v) => this.setClipPropValue(clip, 'txt:tracking', clamp(v, -30, 180)));
        bindNum('#tl-p-text-lead', (v) => this.setClipPropValue(clip, 'txt:lineHeight', clamp(v, 0.6, 2.5)));
        bindNum('#tl-p-text-sw', (v) => this.setClipPropValue(clip, 'txt:strokeWidth', clamp(v, 0, 40)));
        bindNum('#tl-p-text-shb', (v) => this.setClipPropValue(clip, 'txt:shadowBlur', clamp(v, 0, 80)));
        bindNum('#tl-p-text-bga', (v) => { tp.bgAlpha = clamp(v / 100, 0, 1); this.requestCompRender(); });

        const bindCol = (id, fn) => {
          const el = body.querySelector(id);
          if (el) el.oninput = () => fn(el.value);
        };
        bindCol('#tl-p-text-col', (v) => this.setClipPropValue(clip, 'txt:color', v));
        bindCol('#tl-p-text-sc', (v) => this.setClipPropValue(clip, 'txt:strokeColor', v));
        bindCol('#tl-p-text-shc', (v) => { tp.shadowColor = v; this.requestCompRender(); });
        bindCol('#tl-p-text-bgc', (v) => { tp.bgColor = v; this.requestCompRender(); });
      }

      // Quick-jump to Effects / Toggle / Remove FX right from Props top card
      const addFxBtn = body.querySelector('#tl-p-add-fx');
      if (addFxBtn) addFxBtn.onclick = (e) => { e.currentTarget.blur(); this.openFxPicker('add_to_clip', clip.id); };
      body.querySelectorAll('[data-p-open-fx]').forEach((row) => {
        row.onclick = (e) => {
          if (e.target.closest('[data-p-del-fx], [data-p-tog-fx]')) return;
          clip.selectedEffectIdx = parseInt(row.dataset.pOpenFx, 10);
          this.toggleFxDrawer(true, 'controls');
        };
      });
      body.querySelectorAll('[data-p-tog-fx]').forEach((b) => {
        b.onclick = (e) => {
          e.stopPropagation();
          e.currentTarget.blur();
          const i = parseInt(b.dataset.pTogFx, 10);
          if (clip.effects?.[i]) {
            clip.effects[i].enabled = !clip.effects[i].enabled;
            this.renderFxDrawer();
            this.renderTracks();
            this.requestCompRender();
          }
        };
      });
      body.querySelectorAll('[data-p-del-fx]').forEach((b) => {
        b.onclick = (e) => {
          e.stopPropagation();
          e.currentTarget.blur();
          const i = parseInt(b.dataset.pDelFx, 10);
          if (!clip.effects?.[i]) return;
          this.pushUndo();
          clip.effects.splice(i, 1);
          clip.selectedEffectIdx = Math.max(0, clip.effects.length - 1);
          this.renderFxDrawer();
          this.renderTracks();
          this.requestCompRender();
        };
      });

      body.scrollTop = prevScroll;
    }

    renderFxBrowseTab(body) {
      const catalog = this.getAllEffectsCatalog();
      const isAeTab = this.fxCatalogTab === 'ae';
      const items = isAeTab ? (catalog.aeItems || []) : catalog.items;
      const tabs = isAeTab ? (catalog.aeTabs || []) : catalog.tabs;
      const selClip = this.getPrimarySelectedClip();
      const activeFx = (selClip && selClip.kind !== 'audio') ? this.getActiveEffectEntry(selClip) : null;
      const activeId = (this.fxPickerMode === 'replace_fx' && activeFx) ? activeFx.effectId : null;

      // Ensure valid target mode: when no visual layer is selected, always create an effect layer on top
      if (this.fxPickerMode === 'add_to_clip' && (!selClip || selClip.kind === 'audio')) {
        this.fxPickerMode = 'new_adj';
      }

      const hasExistingFx = Boolean(selClip && selClip.kind !== 'audio' && selClip.effects && selClip.effects.some((f) => f && f.effectId && f.effectId !== 'none'));
      body.innerHTML = `
        <div class="tl-fx-browse-wrap">
          ${hasExistingFx ? `
            <div style="display:flex; align-items:center; justify-content:space-between; gap:6px;">
              <button type="button" id="tl-fx-browse-back" class="tl-btn" style="height:22px; font-size:10px; padding:0 8px;"><i class="ph ph-arrow-left"></i><span>Applied Effects (${selClip.effects.length})</span></button>
            </div>
          ` : ''}
          <div class="chi-fx-cat-switch" id="chi-fx-cat-switch">
            <button type="button" class="chi-fx-cat-pill ${!isAeTab ? 'active' : ''}" data-fx-cat-tab="studio">Studio</button>
            <button type="button" class="chi-fx-cat-pill ${isAeTab ? 'active' : ''}" data-fx-cat-tab="ae">Standard</button>
          </div>
          <div style="display:flex; align-items:center; gap:6px;">
            <input type="text" id="tl-fx-browse-search" class="tl-fx-picker-search" style="height:26px;" placeholder="Search effect" value="${escapeHtml(this.fxPickerQuery || '')}">
            <span id="tl-fx-browse-count" class="tl-fx-picker-count">${items.length}</span>
          </div>
          <div class="tl-fx-browse-list" id="tl-fx-browse-list"></div>
        </div>
      `;
      body.querySelectorAll('[data-fx-cat-tab]').forEach((b) => {
        b.onclick = (e) => {
          e.currentTarget.blur();
          const nextTab = b.dataset.fxCatTab;
          if (this.fxCatalogTab !== nextTab) {
            this.fxCatalogTab = nextTab;
            this._fxBrowseScrollTop = 0;
            this.renderFxBrowseTab(body);
          }
        };
      });
      const backBtn = body.querySelector('#tl-fx-browse-back');
      if (backBtn) backBtn.onclick = () => { this._fxInlineBrowseOpen = false; this.renderFxDrawer(); };

      const searchEl = body.querySelector('#tl-fx-browse-search');
      const countEl = body.querySelector('#tl-fx-browse-count');
      const listEl = body.querySelector('#tl-fx-browse-list');
      let kbIdx = 0;

      const applyPicked = (eid) => {
        // Remember exact scroll position & clicked effect so Ctrl+Z lands right back under the mouse!
        this._fxBrowseScrollTop = listEl.scrollTop;
        this._lastPickedEffectId = eid;
        const wasInline = Boolean(this._fxInlineBrowseOpen);
        const curSel = this.getPrimarySelectedClip();
        if (this.fxPickerMode === 'new_adj' || !curSel || curSel.kind === 'audio') {
          this.addAdjustmentClip(eid);
        } else if (this.fxPickerMode === 'replace_fx') {
          this.assignEffectToSelectedClip(eid, false);
        } else {
          this.assignEffectToSelectedClip(eid, true);
        }
        this._lastBrowsePickUndoLen = this.undoStack.length;
        this._lastBrowsePickWasInline = wasInline;
      };

      const folderLabel = (label) => String(label || '').replace(/^Core WebGPU$/i, 'Core');
      const categories = tabs.filter((t) => t.id !== 'all');

      listEl.onscroll = () => {
        this._fxBrowseScrollTop = listEl.scrollTop;
      };

      const renderList = (isInitialMount = false) => {
        const prevScroll = isInitialMount ? (this._fxBrowseScrollTop || 0) : listEl.scrollTop;
        const q = (this.fxPickerQuery || '').trim().toLowerCase();
        const groups = [];
        let totalMatched = 0;

        for (const cat of categories) {
          const catItems = items.filter((it) => {
            if (it.category !== cat.id) return false;
            if (!q) return true;
            return (
              it.name.toLowerCase().includes(q) ||
              it.categoryLabel.toLowerCase().includes(q) ||
              it.id.toLowerCase().includes(q)
            );
          });
          if (catItems.length === 0) continue;
          totalMatched += catItems.length;
          groups.push({ id: cat.id, label: folderLabel(cat.label), items: catItems });
        }

        countEl.textContent = String(totalMatched);

        if (totalMatched === 0) {
          listEl.innerHTML = `<div style="padding:16px 6px; text-align:center; color:#666; font-size:10px;">No FX matching "${escapeHtml(this.fxPickerQuery)}"</div>`;
          return;
        }

        let flatIdx = 0;
        const visibleCount = groups.reduce((acc, g) => acc + ((q || this.fxBrowseOpenFolders.has(g.id)) ? g.items.length : 0), 0);
        kbIdx = clamp(kbIdx, 0, Math.max(0, visibleCount - 1));

        listEl.innerHTML = groups.map((g) => {
          const isOpen = !!q || this.fxBrowseOpenFolders.has(g.id);
          const rowsHtml = isOpen
            ? `<div class="tl-fx-folder-body">${g.items.map((it) => {
                const idx = flatIdx++;
                const isFocus = !!q && idx === kbIdx;
                const isLastPicked = !activeId && this._lastPickedEffectId === it.id;
                return `
                  <button type="button" class="tl-fx-browse-row ${activeId === it.id ? 'active' : ''} ${isLastPicked ? 'last-picked' : ''} ${isFocus ? 'kb-focus' : ''}" data-pick-effect="${escapeHtml(it.id)}" data-row-idx="${idx}">
                    <span class="tl-fx-browse-dot"></span>
                    <span>${escapeHtml(it.name)}</span>
                  </button>
                `;
              }).join('')}</div>`
            : '';
          return `
            <div class="tl-fx-folder" data-fx-folder="${escapeHtml(g.id)}">
              <button type="button" class="tl-fx-folder-hdr ${isOpen ? 'open' : ''}" data-toggle-folder="${escapeHtml(g.id)}">
                <span class="tl-fx-folder-left">
                  <span class="tl-fx-folder-sign">${isOpen ? '−' : '+'}</span>
                  <span>${escapeHtml(g.label)}</span>
                </span>
                <span class="tl-fx-folder-count">${g.items.length}</span>
              </button>
              ${rowsHtml}
            </div>
          `;
        }).join('');

        listEl.querySelectorAll('[data-toggle-folder]').forEach((btn) => {
          btn.onclick = (e) => {
            e.currentTarget.blur();
            const cid = btn.dataset.toggleFolder;
            if (this.fxBrowseOpenFolders.has(cid)) this.fxBrowseOpenFolders.delete(cid);
            else this.fxBrowseOpenFolders.add(cid);
            renderList(false);
          };
        });

        listEl.querySelectorAll('[data-pick-effect]').forEach((row) => {
          row.onclick = (e) => {
            e.currentTarget.blur();
            applyPicked(row.dataset.pickEffect);
          };
        });

        listEl.scrollTop = prevScroll;
        if (isInitialMount && prevScroll > 0) {
          requestAnimationFrame(() => {
            if (listEl && document.body.contains(listEl)) {
              listEl.scrollTop = prevScroll;
            }
          });
        }
      };

      searchEl.oninput = (e) => {
        this.fxPickerQuery = e.target.value;
        kbIdx = 0;
        renderList(false);
      };
      searchEl.onkeydown = (e) => {
        const rows = listEl.querySelectorAll('[data-pick-effect]');
        if (e.key === 'ArrowDown' && rows.length > 0) {
          e.preventDefault();
          kbIdx = Math.min(rows.length - 1, kbIdx + 1);
          rows.forEach((r, i) => r.classList.toggle('kb-focus', i === kbIdx));
          rows[kbIdx]?.scrollIntoView({ block: 'nearest' });
        } else if (e.key === 'ArrowUp' && rows.length > 0) {
          e.preventDefault();
          kbIdx = Math.max(0, kbIdx - 1);
          rows.forEach((r, i) => r.classList.toggle('kb-focus', i === kbIdx));
          rows[kbIdx]?.scrollIntoView({ block: 'nearest' });
        } else if (e.key === 'Enter' && rows.length > 0) {
          e.preventDefault();
          const chosen = rows[kbIdx] || rows[0];
          if (chosen) applyPicked(chosen.dataset.pickEffect);
        } else if (e.key === 'Escape') {
          e.preventDefault();
          searchEl.blur();
          this.toggleFxDrawer(false);
        }
      };

      renderList(true);
    }

    _loadFxConsoleConfig() {
      if (this._fxConsoleCfg) return this._fxConsoleCfg;
      try {
        const raw = localStorage.getItem('chi_fx_console_cfg_v1');
        if (raw) {
          const parsed = JSON.parse(raw);
          this._fxConsoleCfg = {
            favorites: Array.isArray(parsed.favorites) ? parsed.favorites : ['ae_glow', 'ae_gaussian_blur', 'dithering'],
            blacklist: Array.isArray(parsed.blacklist) ? parsed.blacklist : [],
            aliases: (parsed.aliases && typeof parsed.aliases === 'object') ? parsed.aliases : { dg: 'ae_glow', gb: 'ae_gaussian_blur', hs: 'ae_hue_saturation', lc: 'ae_lumetri_color', td: 'ae_turbulent_displace', ds: 'ae_drop_shadow' },
          };
          return this._fxConsoleCfg;
        }
      } catch {}
      this._fxConsoleCfg = {
        favorites: ['ae_glow', 'ae_gaussian_blur', 'dithering'],
        blacklist: [],
        aliases: { dg: 'ae_glow', gb: 'ae_gaussian_blur', hs: 'ae_hue_saturation', lc: 'ae_lumetri_color', td: 'ae_turbulent_displace', ds: 'ae_drop_shadow' },
      };
      return this._fxConsoleCfg;
    }

    _saveFxConsoleConfig() {
      try { localStorage.setItem('chi_fx_console_cfg_v1', JSON.stringify(this._loadFxConsoleConfig())); } catch {}
    }

    captureCompSnapshot() {
      const cv = this.compCanvas;
      if (!cv || !cv.width || !cv.height) return null;
      this.renderFrameAt(this.playhead, false);
      const dataUrl = cv.toDataURL('image/png');
      const snap = {
        id: uid('snap'),
        dataUrl,
        time: this.playhead,
        tc: formatTimecode(this.playhead, this.comp.fps || 30),
        compName: this.comp.name || 'Comp 1',
        w: cv.width,
        h: cv.height,
        ts: Date.now(),
      };
      if (!this._fxSnapshots) this._fxSnapshots = [];
      this._fxSnapshots.unshift(snap);
      if (this._fxSnapshots.length > 24) this._fxSnapshots.pop();
      this.showToast(`Snapshot saved (${snap.tc})`, 1400);
      return snap;
    }

    async quickExportFrame(mode = 'png', dataUrlOverride = null) {
      try {
        const cv = this.compCanvas;
        if (!cv) return false;
        let dataUrl = dataUrlOverride;
        if (!dataUrl) {
          this.renderFrameAt(this.playhead, false);
          dataUrl = cv.toDataURL(mode === 'jpg' ? 'image/jpeg' : 'image/png', 0.95);
        }
        if (mode === 'clipboard') {
          const resp = await fetch(dataUrl);
          const blob = await resp.blob();
          if (navigator.clipboard && window.ClipboardItem) {
            await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
            this.showToast('Frame copied to clipboard', 1500);
            return true;
          }
          this.showToast('Clipboard image unavailable', 1500);
          return false;
        }
        const a = document.createElement('a');
        const safeName = (this.comp.name || 'chi_frame').replace(/[^a-z0-9_-]/gi, '_');
        const fIdx = Math.round(this.playhead * (this.comp.fps || 30));
        a.href = dataUrl;
        a.download = `${safeName}_f${String(fIdx).padStart(4, '0')}.${mode === 'jpg' ? 'jpg' : 'png'}`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        this.showToast(`Saved ${mode.toUpperCase()} frame`, 1500);
        return true;
      } catch (err) {
        this.showToast('Frame export failed', 1600);
        return false;
      }
    }

    openQuickFxConsole() {
      const existing = document.getElementById('chi-fx-console-bg');
      if (existing) {
        existing.remove();
        document.getElementById('chi-snap-compare-overlay')?.remove();
        if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur?.();
        return;
      }
      const cfg = this._loadFxConsoleConfig();
      const favSet = new Set(cfg.favorites || []);
      const blSet = new Set(cfg.blacklist || []);
      const aliases = cfg.aliases || {};
      const selClip = this.getPrimarySelectedClip();
      const catalog = this.getAllEffectsCatalog();

      const buildItems = () => {
        const out = [];
        // Context-aware layer entries: when a Text layer is selected, surface Text Animators & Variable Font Axes!
        if (selClip && selClip.kind === 'text') {
          const textAnimEntries = [
            { id: 'tanim:pos', kind: 'textAnim', animProps: { posX: 0, posY: 60 }, name: 'Animator: Position', categoryLabel: 'Text Animator' },
            { id: 'tanim:opacity', kind: 'textAnim', animProps: { opacity: 0 }, name: 'Animator: Opacity', categoryLabel: 'Text Animator' },
            { id: 'tanim:scale', kind: 'textAnim', animProps: { scaleX: 120, scaleY: 120 }, name: 'Animator: Scale', categoryLabel: 'Text Animator' },
            { id: 'tanim:rot', kind: 'textAnim', animProps: { rotation: 25 }, name: 'Animator: Rotation', categoryLabel: 'Text Animator' },
            { id: 'tanim:track', kind: 'textAnim', animProps: { trackingAmount: 24 }, name: 'Animator: Tracking', categoryLabel: 'Text Animator' },
            { id: 'tanim:blur', kind: 'textAnim', animProps: { blurX: 12, blurY: 12 }, name: 'Animator: Blur', categoryLabel: 'Text Animator' },
            { id: 'tanim:fill', kind: 'textAnim', animProps: { fillRgb: '#5ba8ff' }, name: 'Animator: Fill Color', categoryLabel: 'Text Animator' },
            { id: 'tanim:char', kind: 'textAnim', animProps: { charOffset: 6 }, name: 'Animator: Character Offset', categoryLabel: 'Text Animator' },
          ];
          const vfAxes = this.getVariableFontAxes(selClip.textProps?.fontFamily || 'Geist');
          if (Array.isArray(vfAxes)) {
            for (const ax of vfAxes) {
              const targetVal = ax.tag === 'wght' ? Math.min(ax.max, Math.max(ax.min, 700)) : ax.max;
              textAnimEntries.push({
                id: `tanim:vf:${ax.tag}`,
                kind: 'textAnim',
                animProps: { [`fontAxis_${ax.tag}`]: targetVal },
                name: `Variable Font Axis: ${ax.name} (${ax.tag})`,
                categoryLabel: 'Variable Font',
              });
            }
          }
          for (const it of textAnimEntries) {
            if (!blSet.has(it.id)) out.push(it);
          }
        }
        const rawFx = [...(catalog.aeItems || []), ...(catalog.items || [])];
        for (const it of rawFx) {
          if (!blSet.has(it.id)) out.push({ ...it, kind: 'effect' });
        }
        return out;
      };

      let allItems = buildItems();
      const targetBadge = selClip && selClip.kind !== 'audio'
        ? `${selClip.kind === 'text' ? 'TEXT' : selClip.kind.toUpperCase()} · ${selClip.name}`
        : 'NEW EFFECT LAYER';

      const bg = document.createElement('div');
      bg.id = 'chi-fx-console-bg';
      bg.className = 'chi-fx-console-bg';
      bg.innerHTML = `
        <div class="chi-fx-console" id="chi-fx-console">
          <div class="chi-fx-console-head">
            <i class="ph ph-magnifying-glass" style="font-size:16px; color:var(--chi-accent); flex-shrink:0;"></i>
            <input type="text" id="chi-fx-console-input" class="chi-fx-console-input" placeholder="Search..." autocomplete="off" spellcheck="false">
            <div class="chi-fx-console-tools">
              <button type="button" id="chi-fxc-snap" class="chi-fxc-tbtn" title="Take Snapshot"><i class="ph ph-camera"></i></button>
              <button type="button" id="chi-fxc-gallery" class="chi-fxc-tbtn" title="Snapshot Gallery"><i class="ph ph-images"></i><span id="chi-fxc-snap-cnt" class="chi-fxc-cnt">${(this._fxSnapshots || []).length || ''}</span></button>
              <button type="button" id="chi-fxc-export" class="chi-fxc-tbtn" title="Quick Export Frame"><i class="ph ph-export"></i></button>
              <button type="button" id="chi-fxc-settings" class="chi-fxc-tbtn" title="Console Settings (Favorites / Aliases / Blacklist)"><i class="ph ph-gear-six"></i></button>
            </div>
          </div>
          <div class="chi-fx-console-subpanel" id="chi-fx-console-subpanel" style="display:none;"></div>
          <div class="chi-fx-console-list" id="chi-fx-console-list"></div>
        </div>
      `;
      document.body.appendChild(bg);

      const inp = bg.querySelector('#chi-fx-console-input');
      const listEl = bg.querySelector('#chi-fx-console-list');
      const subEl = bg.querySelector('#chi-fx-console-subpanel');
      const snapCntEl = bg.querySelector('#chi-fxc-snap-cnt');
      let selIdx = 0;
      let filtered = [];
      let activePanel = null; // null | 'gallery' | 'export' | 'settings'

      const close = () => {
        document.getElementById('chi-snap-compare-overlay')?.remove();
        bg.remove();
        if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur?.();
      };

      const scoreItem = (it, q) => {
        const isFav = favSet.has(it.id);
        if (!q) return isFav ? 500 : (it.kind === 'textAnim' ? 320 : 100);
        // Exact alias match gets highest priority!
        for (const [al, targetId] of Object.entries(aliases)) {
          if (targetId === it.id && al.toLowerCase() === q) return 2000;
          if (targetId === it.id && al.toLowerCase().startsWith(q)) return 1400;
        }
        const name = it.name.toLowerCase();
        const cat = (it.categoryLabel || '').toLowerCase();
        const favBonus = isFav ? 80 : 0;
        if (name === q) return 1000 + favBonus;
        if (name.startsWith(q)) return 800 - name.length + favBonus;
        const idx = name.indexOf(q);
        if (idx >= 0) return 600 - idx * 2 - name.length * 0.5 + favBonus;
        if (cat.includes(q)) return 300 + favBonus;
        let qi = 0, bonus = 0;
        for (let i = 0; i < name.length && qi < q.length; i++) {
          if (name[i] === q[qi]) {
            if (i === 0 || name[i - 1] === ' ' || name[i - 1] === '/' || name[i - 1] === '-' || name[i - 1] === ':') bonus += 20;
            qi++;
          }
        }
        return qi === q.length ? 150 + bonus - name.length * 0.4 + favBonus : -1;
      };

      const applyItem = (it) => {
        if (!it) return;
        close();
        if (it.kind === 'textAnim' && selClip && selClip.kind === 'text') {
          if (typeof this.addTextAnimatorProp === 'function') {
            this.addTextAnimatorProp(selClip, it.animProps, it.name.replace(/^(Animator|Variable Font Axis):\s*/, ''));
          }
          return;
        }
        const curSel = this.getPrimarySelectedClip();
        if (!curSel || curSel.kind === 'audio') {
          this.addAdjustmentClip(it.id);
        } else {
          this.assignEffectToSelectedClip(it.id, true);
        }
      };

      const showCompareOverlay = (snap) => {
        document.getElementById('chi-snap-compare-overlay')?.remove();
        if (!snap) return;
        const vp = document.getElementById('tl-monitor-viewport');
        const cv = this.compCanvas;
        if (!vp || !cv) return;
        const vpRect = vp.getBoundingClientRect();
        const cvRect = cv.getBoundingClientRect();
        const ov = document.createElement('div');
        ov.id = 'chi-snap-compare-overlay';
        ov.className = 'chi-snap-compare-overlay';
        ov.style.left = `${cvRect.left - vpRect.left}px`;
        ov.style.top = `${cvRect.top - vpRect.top}px`;
        ov.style.width = `${cvRect.width}px`;
        ov.style.height = `${cvRect.height}px`;
        ov.innerHTML = `<img src="${snap.dataUrl}" style="width:100%; height:100%; object-fit:contain;"><span class="chi-snap-compare-tag">SNAPSHOT · ${escapeHtml(snap.tc)}</span>`;
        vp.appendChild(ov);
      };

      const renderSubPanel = () => {
        bg.querySelectorAll('.chi-fxc-tbtn').forEach((b) => b.classList.remove('active'));
        document.getElementById('chi-snap-compare-overlay')?.remove();
        if (!activePanel) {
          subEl.style.display = 'none';
          subEl.innerHTML = '';
          listEl.style.display = '';
          return;
        }
        subEl.style.display = '';
        if (activePanel === 'gallery') {
          bg.querySelector('#chi-fxc-gallery')?.classList.add('active');
          listEl.style.display = 'none';
          const snaps = this._fxSnapshots || [];
          if (snaps.length === 0) {
            subEl.innerHTML = `<div class="chi-fxc-sub-empty">No snapshots yet — click <i class="ph ph-camera"></i> to capture current frame.</div>`;
            return;
          }
          subEl.innerHTML = `
            <div class="chi-fxc-gal-grid">
              ${snaps.map((s, idx) => `
                <div class="chi-fxc-gal-card" data-sidx="${idx}">
                  <div class="chi-fxc-gal-thumb"><img src="${s.dataUrl}" alt="${escapeHtml(s.tc)}"><span class="chi-fxc-gal-tc">${escapeHtml(s.tc)}</span></div>
                  <div class="chi-fxc-gal-acts">
                    <button type="button" class="chi-fxc-mini" data-scmp="${idx}" title="Compare on Monitor"><i class="ph ph-eye"></i></button>
                    <button type="button" class="chi-fxc-mini" data-scpy="${idx}" title="Copy to Clipboard"><i class="ph ph-copy"></i></button>
                    <button type="button" class="chi-fxc-mini" data-ssav="${idx}" title="Save PNG"><i class="ph ph-download-simple"></i></button>
                    <button type="button" class="chi-fxc-mini" data-simp="${idx}" title="Import to Project Bin"><i class="ph ph-folder-plus"></i></button>
                    <button type="button" class="chi-fxc-mini" data-sdel="${idx}" title="Delete"><i class="ph ph-trash"></i></button>
                  </div>
                </div>
              `).join('')}
            </div>
          `;
          subEl.querySelectorAll('[data-scmp]').forEach((b) => {
            const snap = snaps[+b.dataset.scmp];
            b.onmouseenter = () => showCompareOverlay(snap);
            b.onmouseleave = () => document.getElementById('chi-snap-compare-overlay')?.remove();
            b.onclick = () => showCompareOverlay(snap);
          });
          subEl.querySelectorAll('[data-scpy]').forEach((b) => { b.onclick = () => this.quickExportFrame('clipboard', snaps[+b.dataset.scpy]?.dataUrl); });
          subEl.querySelectorAll('[data-ssav]').forEach((b) => { b.onclick = () => this.quickExportFrame('png', snaps[+b.dataset.ssav]?.dataUrl); });
          subEl.querySelectorAll('[data-simp]').forEach((b) => {
            b.onclick = () => {
              const s = snaps[+b.dataset.simp];
              if (!s) return;
              const img = new Image();
              const item = { id: uid('med'), name: `Snapshot_${s.tc.replace(/:/g, '-')}.png`, kind: 'image', path: null, url: s.dataUrl, width: s.w, height: s.h, fps: this.comp.fps || 30, duration: 5, hasAudio: false };
              img.onload = () => { this.requestCompRender(); };
              img.src = s.dataUrl;
              this.mediaElements.set(item.id, img);
              this.mediaBin.push(item);
              this.renderMediaBin();
              this.showToast('Snapshot added to Project Bin', 1500);
            };
          });
          subEl.querySelectorAll('[data-sdel]').forEach((b) => {
            b.onclick = () => {
              snaps.splice(+b.dataset.sdel, 1);
              snapCntEl.textContent = snaps.length || '';
              renderSubPanel();
            };
          });
        } else if (activePanel === 'export') {
          bg.querySelector('#chi-fxc-export')?.classList.add('active');
          listEl.style.display = 'none';
          subEl.innerHTML = `
            <div class="chi-fxc-exp-row">
              <button type="button" class="chi-fxc-exp-btn" data-qexp="clipboard"><i class="ph ph-clipboard-text"></i><span>Copy Frame to Clipboard</span></button>
              <button type="button" class="chi-fxc-exp-btn" data-qexp="png"><i class="ph ph-file-png"></i><span>Save PNG</span></button>
              <button type="button" class="chi-fxc-exp-btn" data-qexp="jpg"><i class="ph ph-file-jpg"></i><span>Save JPG</span></button>
            </div>
          `;
          subEl.querySelectorAll('[data-qexp]').forEach((b) => {
            b.onclick = async () => { await this.quickExportFrame(b.dataset.qexp); close(); };
          });
        } else if (activePanel === 'settings') {
          bg.querySelector('#chi-fxc-settings')?.classList.add('active');
          listEl.style.display = 'none';
          const aliasEntries = Object.entries(aliases);
          subEl.innerHTML = `
            <div class="chi-fxc-set-wrap">
              <div class="chi-fxc-set-lbl">Shortcuts &amp; Aliases <span style="opacity:0.55;">(e.g. dg → Deep Glow)</span></div>
              <div class="chi-fxc-alias-list">
                ${aliasEntries.map(([al, id]) => `
                  <span class="chi-fxc-chip"><b>${escapeHtml(al)}</b> → ${escapeHtml(this.getEffectDisplayName(id))} <button type="button" data-del-al="${escapeHtml(al)}">×</button></span>
                `).join('')}
              </div>
              <div style="display:flex; gap:5px; margin-top:6px;">
                <input type="text" id="chi-fxc-al-key" class="tl-input" placeholder="Alias (e.g. gl)" style="width:92px; height:23px; font-size:10.5px;">
                <select id="chi-fxc-al-fx" class="tl-select" style="flex:1; height:23px; font-size:10.5px;">
                  ${[...(catalog.aeItems || []), ...(catalog.items || [])].map((e) => `<option value="${escapeHtml(e.id)}">${escapeHtml(e.name)}</option>`).join('')}
                </select>
                <button type="button" id="chi-fxc-al-add" class="tl-btn primary" style="height:23px; font-size:10px; padding:0 8px;">Add</button>
              </div>
              ${cfg.blacklist.length > 0 ? `
                <div class="chi-fxc-set-lbl" style="margin-top:8px;">Hidden Effects (${cfg.blacklist.length})</div>
                <div class="chi-fxc-alias-list">
                  ${cfg.blacklist.map((id) => `<span class="chi-fxc-chip">${escapeHtml(this.getEffectDisplayName(id))} <button type="button" data-unbl="${escapeHtml(id)}">Restore</button></span>`).join('')}
                </div>
              ` : ''}
            </div>
          `;
          subEl.querySelectorAll('[data-del-al]').forEach((b) => {
            b.onclick = () => { delete cfg.aliases[b.dataset.delAl]; this._saveFxConsoleConfig(); renderSubPanel(); };
          });
          subEl.querySelectorAll('[data-unbl]').forEach((b) => {
            b.onclick = () => {
              cfg.blacklist = cfg.blacklist.filter((x) => x !== b.dataset.unbl);
              blSet.delete(b.dataset.unbl);
              this._saveFxConsoleConfig();
              allItems = buildItems();
              renderSubPanel();
            };
          });
          subEl.querySelector('#chi-fxc-al-add')?.addEventListener('click', () => {
            const k = (subEl.querySelector('#chi-fxc-al-key')?.value || '').trim().toLowerCase();
            const fxId = subEl.querySelector('#chi-fxc-al-fx')?.value;
            if (k && fxId) {
              cfg.aliases[k] = fxId;
              this._saveFxConsoleConfig();
              renderSubPanel();
            }
          });
        }
      };

      bg.querySelector('#chi-fxc-snap').onclick = () => {
        const snap = this.captureCompSnapshot();
        if (snap) {
          snapCntEl.textContent = (this._fxSnapshots || []).length || '';
          if (activePanel === 'gallery') renderSubPanel();
        }
      };
      bg.querySelector('#chi-fxc-gallery').onclick = () => { activePanel = activePanel === 'gallery' ? null : 'gallery'; renderSubPanel(); };
      bg.querySelector('#chi-fxc-export').onclick = () => { activePanel = activePanel === 'export' ? null : 'export'; renderSubPanel(); };
      bg.querySelector('#chi-fxc-settings').onclick = () => { activePanel = activePanel === 'settings' ? null : 'settings'; renderSubPanel(); };

      const render = () => {
        const q = (inp.value || '').trim().toLowerCase();
        if (!q) {
          const sorted = [...allItems].sort((a, b) => scoreItem(b, '') - scoreItem(a, ''));
          filtered = sorted.slice(0, 18);
        } else {
          const scored = [];
          for (let i = 0; i < allItems.length; i++) {
            const sc = scoreItem(allItems[i], q);
            if (sc > 0) scored.push({ it: allItems[i], sc });
          }
          scored.sort((a, b) => b.sc - a.sc);
          filtered = scored.slice(0, 24).map((x) => x.it);
        }
        selIdx = clamp(selIdx, 0, Math.max(0, filtered.length - 1));
        if (filtered.length === 0) {
          listEl.innerHTML = `<div class="chi-fx-console-empty">No matching effects</div>`;
          return;
        }
        listEl.innerHTML = filtered.map((it, idx) => {
          const isFav = favSet.has(it.id);
          const alKey = Object.keys(aliases).find((k) => aliases[k] === it.id);
          return `
            <div class="chi-fx-console-row ${idx === selIdx ? 'active' : ''}" data-cidx="${idx}">
              <button type="button" class="chi-fxc-star ${isFav ? 'on' : ''}" data-cfav="${escapeHtml(it.id)}" title="${isFav ? 'Unpin Favorite' : 'Pin Favorite'}"><i class="ph ${isFav ? 'ph-star-fill' : 'ph-star'}"></i></button>
              <span class="chi-fx-console-name">${escapeHtml(it.name)}</span>
              ${alKey ? `<span class="chi-fxc-al-tag">${escapeHtml(alKey)}</span>` : ''}
              <span class="chi-fx-console-cat">${escapeHtml(it.categoryLabel || '')}</span>
              ${it.kind === 'effect' ? `<button type="button" class="chi-fxc-hide" data-cbl="${escapeHtml(it.id)}" title="Hide from Console">×</button>` : ''}
            </div>
          `;
        }).join('');
        listEl.querySelectorAll('[data-cidx]').forEach((b) => {
          b.onmouseenter = () => {
            selIdx = +b.dataset.cidx;
            listEl.querySelectorAll('.chi-fx-console-row').forEach((r, i) => r.classList.toggle('active', i === selIdx));
          };
          b.onclick = (ev) => {
            if (ev.target.closest('[data-cfav], [data-cbl]')) return;
            ev.stopPropagation();
            applyItem(filtered[+b.dataset.cidx]);
          };
        });
        listEl.querySelectorAll('[data-cfav]').forEach((b) => {
          b.onclick = (ev) => {
            ev.stopPropagation();
            const id = b.dataset.cfav;
            if (favSet.has(id)) favSet.delete(id);
            else favSet.add(id);
            cfg.favorites = [...favSet];
            this._saveFxConsoleConfig();
            render();
          };
        });
        listEl.querySelectorAll('[data-cbl]').forEach((b) => {
          b.onclick = (ev) => {
            ev.stopPropagation();
            const id = b.dataset.cbl;
            blSet.add(id);
            cfg.blacklist = [...blSet];
            this._saveFxConsoleConfig();
            allItems = buildItems();
            render();
          };
        });
      };

      inp.oninput = () => {
        if (activePanel) { activePanel = null; renderSubPanel(); }
        selIdx = 0;
        render();
      };
      inp.onkeydown = (e) => {
        e.stopPropagation();
        if (e.key === 'Escape' || (e.code === 'Space' && (e.altKey || e.ctrlKey || e.metaKey))) {
          e.preventDefault();
          close();
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          if (filtered.length > 0) {
            selIdx = (selIdx + 1) % filtered.length;
            listEl.querySelectorAll('.chi-fx-console-row').forEach((r, i) => r.classList.toggle('active', i === selIdx));
            listEl.querySelector('.chi-fx-console-row.active')?.scrollIntoView({ block: 'nearest' });
          }
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          if (filtered.length > 0) {
            selIdx = (selIdx - 1 + filtered.length) % filtered.length;
            listEl.querySelectorAll('.chi-fx-console-row').forEach((r, i) => r.classList.toggle('active', i === selIdx));
            listEl.querySelector('.chi-fx-console-row.active')?.scrollIntoView({ block: 'nearest' });
          }
        } else if (e.key === 'Enter') {
          e.preventDefault();
          applyItem(filtered[selIdx] || filtered[0]);
        }
      };

      bg.onmousedown = (e) => {
        if (e.target === bg) close();
      };

      render();
      requestAnimationFrame(() => inp.focus());
    }

    renderFxControlsTab(body) {
      const prevScroll = body.scrollTop;
      const clip = this.getPrimarySelectedClip();
      const fx = (clip && clip.kind !== 'audio') ? this.getActiveEffectEntry(clip) : null;

      // Unified EFFECTS tab: show searchable catalog inline whenever adding/changing FX or when clip has no effects yet!
      if (this._fxInlineBrowseOpen || !clip || clip.kind === 'audio' || !fx || !fx.effectId || fx.effectId === 'none') {
        if (!this._fxInlineBrowseOpen) {
          this.fxPickerMode = (clip && clip.kind !== 'audio') ? 'add_to_clip' : 'new_adj';
        }
        this.renderFxBrowseTab(body);
        return;
      }

      const isAdj = clip.kind === 'adjustment';
      const stackTitle = isAdj ? 'Effect Layer' : 'Footage Effects';

      this.ensureEffectEntryDefaults(fx);
      const isAm = fx.effectId.startsWith('am_');
      const fxName = this.getEffectDisplayName(fx.effectId);
      const selIdx = clamp(clip.selectedEffectIdx ?? 0, 0, clip.effects.length - 1);
      const localT = clamp(this.playhead - clip.start, 0, clip.duration);
      const evalFx = this.evaluateClipEffectAt(clip, fx, localT);

      // AE-style Footage Effects stack list (always visible at top of Effect Controls!)
      const stackRowsHtml = clip.effects.map((item, idx) => `
        <div class="tl-fx-stack-row ${idx === selIdx ? 'active' : ''} ${item.enabled ? '' : 'bypassed'}" data-stack-sel="${idx}">
          <button type="button" class="tl-fx-stack-eye ${item.enabled ? 'on' : ''}" data-stack-tog="${idx}" title="${item.enabled ? 'Disable Effect' : 'Enable Effect'}"><i class="ph ${item.enabled ? 'ph-eye' : 'ph-eye-slash'}"></i></button>
          <span class="tl-fx-stack-row-name">${escapeHtml(this.getEffectDisplayName(item.effectId))}</span>
          ${clip.effects.length > 1 ? `
            <button type="button" class="tl-fx-stack-mini" data-stack-up="${idx}" ${idx === 0 ? 'disabled' : ''} title="Move Up"><i class="ph ph-arrow-up"></i></button>
            <button type="button" class="tl-fx-stack-mini" data-stack-dn="${idx}" ${idx === clip.effects.length - 1 ? 'disabled' : ''} title="Move Down"><i class="ph ph-arrow-down"></i></button>
          ` : ''}
          <button type="button" class="tl-fx-stack-mini" data-stack-del="${idx}" title="Remove Effect"><i class="ph ph-x"></i></button>
        </div>
      `).join('');

      const stackBoxHtml = `
        <div class="tl-fx-stack-box">
          <div class="tl-fx-stack-hdr">
            <span>${escapeHtml(stackTitle)} (${clip.effects.length})</span>
          </div>
          ${stackRowsHtml}
        </div>
      `;

      // Build complete list of collapsible setting sections for this exact effect
      const sections = [];
      let amMeta = null;
      let aeMeta = null;
      const isAe = fx.effectId.startsWith('ae_');

      if (isAe && window.__chiAeEffects) {
        aeMeta = window.__chiAeEffects.getEffectMeta(fx.effectId);
        if (aeMeta && Array.isArray(aeMeta.controls) && aeMeta.controls.length > 0) {
          const mainCtrls = aeMeta.controls.map((ctrl) => ({
            type: ctrl.type,
            root: 'ae',
            path: ctrl.key,
            label: ctrl.label,
            min: ctrl.min ?? 0,
            max: ctrl.max ?? 100,
            step: ctrl.step ?? 1,
            unit: ctrl.unit || '',
            options: ctrl.options || [],
            fallback: aeMeta.defaults?.[ctrl.key],
          }));
          sections.push({ key: `ae_main_${fx.effectId}`, title: aeMeta.name || fxName, controls: mainCtrls });
        }
      } else if (isAm && window.__amEngine) {
        amMeta = window.__amEngine.getEffectMeta(fx.effectId);
        const evalAmObj = evalFx.effectSettings?.am?.[fx.effectId] || fx.effectSettings.am[fx.effectId] || {};
        const existingKeys = new Set();

        if (amMeta && Array.isArray(amMeta.controls) && amMeta.controls.length > 0) {
          const mainCtrls = [];
          for (const ctrl of amMeta.controls) {
            existingKeys.add(ctrl.key);
            if (ctrl.type === 'slider') {
              mainCtrls.push({
                type: 'slider', root: 'am', path: ctrl.key, label: ctrl.label,
                min: ctrl.min ?? 0, max: ctrl.max ?? 100, step: ctrl.step ?? 1, unit: ctrl.unit || '',
              });
            } else if (ctrl.type === 'select') {
              mainCtrls.push({
                type: 'select', root: 'am', path: ctrl.key, label: ctrl.label,
                options: ctrl.options || [], numericValue: !!ctrl.numericValue,
              });
            } else if (ctrl.type === 'presetSelect') {
              mainCtrls.push({
                type: 'presetSelect', root: 'am', path: ctrl.key, label: ctrl.label,
                options: ctrl.options || [], patches: ctrl.patches || {}, rerender: true,
              });
            } else if (ctrl.type === 'checkbox') {
              mainCtrls.push({ type: 'checkbox', root: 'am', path: ctrl.key, label: ctrl.label });
            } else if (ctrl.type === 'color') {
              mainCtrls.push({ type: 'color', root: 'am', path: ctrl.key, label: ctrl.label });
            } else if (ctrl.type === 'text') {
              mainCtrls.push({ type: 'text', root: 'am', path: ctrl.key, label: ctrl.label, placeholder: ctrl.placeholder || '' });
            }
          }
          sections.push({ key: `am_main_${fx.effectId}`, title: amMeta.name || fxName, controls: mainCtrls });
        }

        // Post-Processing immediately under Main Effect Settings (index 1, before Adjustments & Animation)
        const amPostSec = getPostProcessingSection(evalFx);
        if (sections.length >= 1) sections.splice(1, 0, amPostSec);
        else sections.push(amPostSec);

        // Common AM Adjustments
        const adjCtrls = [];
        if (!existingKeys.has('coverage')) adjCtrls.push({ type: 'slider', root: 'am', path: 'coverage', label: 'Coverage', min: 0, max: 100, step: 1, fallback: amMeta?.defaults?.coverage ?? 100 });
        if (!existingKeys.has('brightness')) adjCtrls.push({ type: 'slider', root: 'am', path: 'brightness', label: 'Brightness', min: -100, max: 100, step: 1, fallback: amMeta?.defaults?.brightness ?? 0 });
        if (!existingKeys.has('contrast')) adjCtrls.push({ type: 'slider', root: 'am', path: 'contrast', label: 'Contrast', min: -100, max: 100, step: 1, fallback: amMeta?.defaults?.contrast ?? 20 });
        if (!existingKeys.has('saturation')) adjCtrls.push({ type: 'slider', root: 'am', path: 'saturation', label: 'Saturation', min: 0, max: 200, step: 1, fallback: amMeta?.defaults?.saturation ?? 100 });
        if (!existingKeys.has('hue')) adjCtrls.push({ type: 'slider', root: 'am', path: 'hue', label: 'Hue', min: -180, max: 180, step: 1, unit: '°', fallback: amMeta?.defaults?.hue ?? 0 });
        if (!existingKeys.has('invertImage')) adjCtrls.push({ type: 'checkbox', root: 'am', path: 'invertImage', label: 'Invert', fallback: false });
        if (adjCtrls.length > 0) {
          sections.push({ key: 'am_adjustments', title: 'Adjustments', controls: adjCtrls });
        }

        // AM Animation controls
        const animCtrls = [];
        if (!existingKeys.has('animated')) animCtrls.push({ type: 'checkbox', root: 'am', path: 'animated', label: 'Animate', rerender: true, fallback: false });
        if (Boolean(evalAmObj.animated)) {
          animCtrls.push({ type: 'slider', root: 'am', path: 'animSpeed', label: 'Cycle (ms)', min: 400, max: 10000, step: 100, fallback: 3000 });
          animCtrls.push({ type: 'slider', root: 'am', path: 'animIntensity', label: 'Intensity', min: 0, max: 100, step: 1, fallback: 60 });
        }
        sections.push({ key: 'am_animation', title: 'Animation', defaultCollapsed: !Boolean(evalAmObj.animated), controls: animCtrls });
      } else {
        // Core GPU Effect: Main -> Post-Processing (right underneath!) -> Adjustments / Color / Chromatic -> Processing
        const coreSecs = getCoreEffectSections(fx.effectId, evalFx);
        if (coreSecs.length > 0) {
          sections.push(coreSecs[0]);
          sections.push(getPostProcessingSection(evalFx));
          sections.push(...coreSecs.slice(1));
        } else {
          sections.push(getPostProcessingSection(evalFx));
        }
        const procSec = getProcessingSection(fx.effectId);
        if (procSec) sections.push(procSec);
      }

      const readCtrlVal = (ctrl) => {
        if (ctrl.root === 'ae') {
          const aeObj = fx.effectSettings.ae?.[fx.effectId] || {};
          const v = aeObj[ctrl.path];
          if (v !== undefined) return v;
          if (ctrl.fallback !== undefined) return ctrl.fallback;
          return aeMeta?.defaults?.[ctrl.path];
        }
        if (ctrl.root === 'am') {
          const amObj = fx.effectSettings.am[fx.effectId] || {};
          const v = amObj[ctrl.path];
          if (v !== undefined) return v;
          if (ctrl.fallback !== undefined) return ctrl.fallback;
          return amMeta?.defaults?.[ctrl.path];
        }
        if (ctrl.root === 'effect') {
          return getDeep(fx.effectSettings[fx.effectId], ctrl.path, ctrl.fallback);
        }
        return getDeep(fx.settings, ctrl.path, ctrl.fallback);
      };

      const writeCtrlVal = (ctrl, val) => {
        if (ctrl.root === 'ae') {
          fx.effectSettings.ae = fx.effectSettings.ae || {};
          fx.effectSettings.ae[fx.effectId] = fx.effectSettings.ae[fx.effectId] || {};
          fx.effectSettings.ae[fx.effectId][ctrl.path] = val;
          // Auto-enable Standard tint when picking Core/Outer Color on Glow while Tint Mode is None!
          if (fx.effectId === 'ae_glow' && (ctrl.path === 'colorA' || ctrl.path === 'colorB')) {
            const curTm = fx.effectSettings.ae.ae_glow.tintMode;
            if (!curTm || curTm === 'none' || curTm === 'off') {
              fx.effectSettings.ae.ae_glow.tintMode = 'standard';
              const tmSel = body.querySelector('select[data-fx-prop$=":ae:tintMode"]');
              if (tmSel) tmSel.value = 'standard';
            }
          }
        } else if (ctrl.root === 'am') {
          const amObj = fx.effectSettings.am[fx.effectId];
          amObj[ctrl.path] = val;
          if (ctrl.type === 'presetSelect' && val && ctrl.patches && ctrl.patches[val]) {
            Object.assign(amObj, deepClone(ctrl.patches[val]));
          }
          window.__amEngine?.notifyInteraction?.();
        } else if (ctrl.root === 'effect') {
          setDeep(fx.effectSettings[fx.effectId], ctrl.path, val);
        } else {
          setDeep(fx.settings, ctrl.path, val);
          if (ctrl.path === 'color.colorMode') {
            fx.settings.color.useOriginal = val === 'original';
          }
        }
        this.requestCompRender();
      };

      const ctrlRegistry = [];
      let sectionsHtml = '';

      for (const sec of sections) {
        const isCollapsed = this.fxSectionCollapsed[sec.key] !== undefined
          ? this.fxSectionCollapsed[sec.key]
          : Boolean(sec.defaultCollapsed);

        let ctrlsHtml = '';
        for (const ctrl of sec.controls) {
          const cid = ctrlRegistry.length;
          ctrlRegistry.push(ctrl);
          const rawVal = readCtrlVal(ctrl);
          const canKf = isEffectCtrlKeyframeable(ctrl);
          const fxPropKey = `fx:${fx.id}:${ctrl.root}:${ctrl.path}`;
          const kfList = canKf ? (clip.keyframes?.[fxPropKey] || []) : [];
          const isOnKf = kfList.some((k) => Math.abs(k.t - localT) < 0.04);
          const kfCls = kfList.length > 0 ? (isOnKf ? 'on-kf' : 'has-kf') : '';
          const kfBtnHtml = canKf
            ? `<button type="button" class="tl-kf-btn ${kfCls}" data-fx-kf-prop="${escapeHtml(fxPropKey)}" title="${kfList.length > 0 ? 'Add / Remove Keyframe' : 'Keyframe'} ${escapeHtml(ctrl.label)}" style="width:13px; height:13px; font-size:9px;">◆</button>`
            : '';
          const val = kfList.length > 0 ? evalKeyframed(rawVal, kfList, localT) : rawVal;

          if (ctrl.type === 'slider') {
            const numVal = Number(val ?? ctrl.min ?? 0);
            const dispVal = Number.isInteger(ctrl.step) ? Math.round(numVal) : +numVal.toFixed(2);
            const unit = ctrl.unit || '';
            ctrlsHtml += `
              <div class="tl-fx-ctrl-row">
                <div class="tl-fx-ctrl-head">
                  <span style="display:inline-flex; align-items:center; gap:4px;">${kfBtnHtml}<span>${escapeHtml(ctrl.label)}</span></span>
                  <span style="display:inline-flex; align-items:center; gap:2px;">
                    <input type="number" class="tl-fx-num-val" data-fx-val="${cid}" data-fx-num-cid="${cid}" data-fx-prop="${escapeHtml(fxPropKey)}" min="${ctrl.min}" max="${ctrl.max}" step="${ctrl.step}" value="${dispVal}">
                    ${unit ? `<span style="font-size:9px; color:#666;">${escapeHtml(unit)}</span>` : ''}
                  </span>
                </div>
                <input type="range" class="tl-fx-slider" data-fx-cid="${cid}" data-fx-prop="${escapeHtml(fxPropKey)}" min="${ctrl.min}" max="${ctrl.max}" step="${ctrl.step}" value="${dispVal}">
              </div>`;
          } else if (ctrl.type === 'select' || ctrl.type === 'presetSelect') {
            const strVal = String(val ?? '');
            ctrlsHtml += `
              <div class="tl-fx-ctrl-row">
                <div class="tl-fx-ctrl-head">
                  <span style="display:inline-flex; align-items:center; gap:4px;">${kfBtnHtml}<span>${escapeHtml(ctrl.label)}</span></span>
                </div>
                <select class="tl-select" data-fx-cid="${cid}" data-fx-prop="${escapeHtml(fxPropKey)}" style="width:100%;">
                  ${(ctrl.options || []).map((o) => `<option value="${escapeHtml(o.value)}" ${strVal === String(o.value) ? 'selected' : ''}>${escapeHtml(o.label)}</option>`).join('')}
                </select>
              </div>`;
          } else if (ctrl.type === 'checkbox') {
            ctrlsHtml += `
              <div class="tl-fx-check-row">
                <span style="display:inline-flex; align-items:center; gap:4px;">${kfBtnHtml}<label for="tl-fxc-${cid}" style="cursor:pointer;">${escapeHtml(ctrl.label)}</label></span>
                <input id="tl-fxc-${cid}" type="checkbox" data-fx-cid="${cid}" data-fx-prop="${escapeHtml(fxPropKey)}" ${val ? 'checked' : ''}>
              </div>`;
          } else if (ctrl.type === 'color') {
            const hex = isHexColor(val) ? val : '#ffffff';
            ctrlsHtml += `
              <div class="tl-fx-color-row">
                <span style="display:inline-flex; align-items:center; gap:4px;">${kfBtnHtml}<span>${escapeHtml(ctrl.label)}</span></span>
                <div style="display:flex; align-items:center; gap:6px;">
                  <span data-fx-val="${cid}" style="font-size:9px; color:#777; font-variant-numeric:tabular-nums;">${escapeHtml(hex.toUpperCase())}</span>
                  <input type="color" data-fx-cid="${cid}" data-fx-prop="${escapeHtml(fxPropKey)}" value="${escapeHtml(hex)}">
                </div>
              </div>`;
          } else if (ctrl.type === 'text') {
            ctrlsHtml += `
              <div class="tl-fx-ctrl-row">
                <div class="tl-fx-ctrl-head"><span>${escapeHtml(ctrl.label)}</span></div>
                <input type="text" class="tl-fx-text-input" data-fx-cid="${cid}" value="${escapeHtml(val ?? '')}" placeholder="${escapeHtml(ctrl.placeholder || '')}">
              </div>`;
          }
        }

        sectionsHtml += `
          <div class="tl-fx-section">
            <div class="tl-fx-sec-hdr" data-sec-key="${escapeHtml(sec.key)}">
              <span>${escapeHtml(sec.title)}</span>
              <span>${isCollapsed ? '+' : '−'}</span>
            </div>
            <div class="tl-fx-sec-body ${isCollapsed ? 'collapsed' : ''}">
              ${ctrlsHtml}
            </div>
          </div>`;
      }

      body.innerHTML = `
        ${stackBoxHtml}
        <div class="tl-fx-drawer-top">
          <div class="tl-fx-drawer-title-row">
            <span class="tl-fx-drawer-fxname" title="${escapeHtml(fxName)}">${escapeHtml(fxName)}</span>
            <div class="tl-fx-drawer-title-actions">
              <button type="button" id="tl-fx-bypass-btn" class="tl-btn icon ${fx.enabled ? 'active' : ''}" style="width:22px; height:22px;" title="${fx.enabled ? 'Disable Effect' : 'Enable Effect'}"><i class="ph ${fx.enabled ? 'ph-eye' : 'ph-eye-slash'}"></i></button>
              <button type="button" id="tl-fx-change-btn" class="tl-btn icon" style="width:22px; height:22px;" title="Replace Effect"><i class="ph ph-arrows-left-right"></i></button>
              <button type="button" id="tl-fx-stack-btn" class="tl-btn icon" style="width:22px; height:22px;" title="Add Effect"><i class="ph ph-plus"></i></button>
              <button type="button" id="tl-fx-reset-btn" class="tl-btn icon" style="width:22px; height:22px;" title="Reset Effect"><i class="ph ph-arrow-counter-clockwise"></i></button>
            </div>
          </div>
        </div>
        ${sectionsHtml}
      `;

      // Bind Footage Effects stack rows

      body.querySelectorAll('[data-stack-sel]').forEach((row) => {
        row.onclick = () => {
          clip.selectedEffectIdx = parseInt(row.dataset.stackSel, 10);
          this.renderFxStrip();
          this.renderFxDrawer();
        };
      });
      body.querySelectorAll('[data-stack-tog]').forEach((b) => {
        b.onclick = (e) => {
          e.stopPropagation();
          e.currentTarget.blur();
          const i = parseInt(b.dataset.stackTog, 10);
          if (clip.effects[i]) {
            clip.effects[i].enabled = !clip.effects[i].enabled;
            this.renderFxStrip();
            this.renderTracks();
            this.renderFxDrawer();
            this.requestCompRender();
          }
        };
      });
      body.querySelectorAll('[data-stack-up]').forEach((b) => {
        b.onclick = (e) => {
          e.stopPropagation();
          e.currentTarget.blur();
          const i = parseInt(b.dataset.stackUp, 10);
          if (i > 0) {
            this.pushUndo('Reorder Effect');
            [clip.effects[i - 1], clip.effects[i]] = [clip.effects[i], clip.effects[i - 1]];
            clip.selectedEffectIdx = i - 1;
            this.renderFxStrip();
            this.renderTracks();
            this.renderFxDrawer();
            this.requestCompRender();
          }
        };
      });
      body.querySelectorAll('[data-stack-dn]').forEach((b) => {
        b.onclick = (e) => {
          e.stopPropagation();
          e.currentTarget.blur();
          const i = parseInt(b.dataset.stackDn, 10);
          if (i < clip.effects.length - 1) {
            this.pushUndo('Reorder Effect');
            [clip.effects[i + 1], clip.effects[i]] = [clip.effects[i], clip.effects[i + 1]];
            clip.selectedEffectIdx = i + 1;
            this.renderFxStrip();
            this.renderTracks();
            this.renderFxDrawer();
            this.requestCompRender();
          }
        };
      });
      body.querySelectorAll('[data-stack-del]').forEach((b) => {
        b.onclick = (e) => {
          e.stopPropagation();
          e.currentTarget.blur();
          const i = parseInt(b.dataset.stackDel, 10);
          const remName = clip.effects[i] ? this.getEffectDisplayName(clip.effects[i].effectId) : 'Effect';
          this.pushUndo(`Remove ${remName}`);
          clip.effects.splice(i, 1);
          clip.selectedEffectIdx = Math.max(0, clip.effects.length - 1);
          this.renderFxStrip();
          this.renderTracks();
          this.renderFxDrawer();
          this.requestCompRender();
        };
      });

      // Bind header actions
      body.querySelector('#tl-fx-bypass-btn').onclick = (e) => {
        e.currentTarget.blur();
        this.pushUndo(`Toggle ${fxName}`);
        fx.enabled = !fx.enabled;
        this.renderFxStrip();
        this.renderTracks();
        this.renderFxDrawer();
        this.requestCompRender();
      };
      body.querySelector('#tl-fx-change-btn').onclick = (e) => {
        e.currentTarget.blur();
        this.openFxPicker('replace_fx', clip.id);
      };
      body.querySelector('#tl-fx-stack-btn').onclick = (e) => {
        e.currentTarget.blur();
        this.openFxPicker('add_to_clip', clip.id);
      };
      body.querySelector('#tl-fx-reset-btn').onclick = (e) => {
        e.currentTarget.blur();
        this.pushUndo(`Reset ${fxName}`);
        const fresh = this.createEffectEntry(fx.effectId);
        fx.settings = fresh.settings;
        fx.effectSettings = fresh.effectSettings;
        this.renderFxDrawer();
        this.requestCompRender();
      };

      // Bind collapsible section toggles
      body.querySelectorAll('.tl-fx-sec-hdr').forEach((hdr) => {
        hdr.onclick = () => {
          const k = hdr.dataset.secKey;
          const secBody = hdr.nextElementSibling;
          const nowCollapsed = !secBody.classList.contains('collapsed');
          this.fxSectionCollapsed[k] = nowCollapsed;
          secBody.classList.toggle('collapsed', nowCollapsed);
          const sign = hdr.querySelector('span:last-child');
          if (sign) sign.textContent = nowCollapsed ? '+' : '−';
        };
      });

      // Bind effect parameter keyframe diamonds (auto-expands layer in timeline so keyframes appear immediately!)
      body.querySelectorAll('[data-fx-kf-prop]').forEach((btn) => {
        btn.onclick = (e) => {
          e.stopPropagation();
          e.currentTarget.blur();
          const prop = btn.dataset.fxKfProp;
          this.toggleKeyframe(clip, prop);
          // Auto-expand layer so user immediately sees their new keyframe diamond in the timeline!
          const cur = this.expandedTracks.get(clip.trackId);
          if (!cur || !cur.open) {
            this.expandedTracks.set(clip.trackId, { open: true, filter: 'animated', groups: { transform: true, effects: true } });
            this.renderTracks();
          }
        };
      });

      // Per-gesture undo & active-drag guard so Ctrl+Z reverts JUST the property edit (never removing the whole FX!)
      // and rapid 4K slider drags skip transient 33MB cache snapshots until release (eliminates 4K OOM crashes!)
      let fxUndoGestureTs = 0;
      let fxUndoGestureKey = '';
      const markFxAdjusting = () => {
        this._isAdjustingFx = true;
        clearTimeout(this._fxAdjustEndTimer);
        this._fxAdjustEndTimer = setTimeout(() => {
          this._isAdjustingFx = false;
          if (!this.isPlaying) this.requestCompRender();
        }, 260);
      };
      const pushFxUndoGesture = (key, forceNew = false) => {
        const now = performance.now();
        if (forceNew || key !== fxUndoGestureKey || (now - fxUndoGestureTs) > 450) {
          this.pushUndo();
          fxUndoGestureKey = key;
        }
        fxUndoGestureTs = now;
      };

      // Bind all effect controls (updates active keyframe if property is armed!)
      body.querySelectorAll('[data-fx-cid]').forEach((el) => {
        const cid = parseInt(el.dataset.fxCid, 10);
        const ctrl = ctrlRegistry[cid];
        if (!ctrl) return;
        const fk = el.dataset.fxProp;
        const gKey = `${fx.id}|${ctrl.root}|${ctrl.path}`;

        if (ctrl.type === 'slider') {
          const numEl = body.querySelector(`input[data-fx-num-cid="${cid}"]`);
          el.onpointerdown = () => { pushFxUndoGesture(gKey, true); markFxAdjusting(); };
          el.oninput = () => {
            pushFxUndoGesture(gKey, false);
            markFxAdjusting();
            const v = parseFloat(el.value);
            if (fk && clip.keyframes?.[fk]?.length > 0) this.setClipPropValue(clip, fk, v);
            else writeCtrlVal(ctrl, v);
            if (numEl && document.activeElement !== numEl) numEl.value = String(v);
          };
          if (numEl) {
            numEl.onmousedown = () => { pushFxUndoGesture(gKey, true); };
            numEl.oninput = () => {
              pushFxUndoGesture(gKey, false);
              markFxAdjusting();
              const raw = parseFloat(numEl.value);
              if (Number.isNaN(raw)) return;
              const v = clamp(raw, ctrl.min ?? -Infinity, ctrl.max ?? Infinity);
              if (fk && clip.keyframes?.[fk]?.length > 0) this.setClipPropValue(clip, fk, v);
              else writeCtrlVal(ctrl, v);
              el.value = String(v);
            };
            this.bindScrubbyNumber(numEl);
          }
          if (ctrl.rerenderOnChange) {
            el.onchange = () => this.renderFxDrawer();
          }
        } else if (ctrl.type === 'select' || ctrl.type === 'presetSelect') {
          el.onchange = () => {
            this.pushUndo();
            const v = ctrl.numericValue ? Number(el.value) : el.value;
            if (fk && ctrl.type === 'select' && clip.keyframes?.[fk]?.length > 0) this.setClipPropValue(clip, fk, v);
            else writeCtrlVal(ctrl, v);
            el.blur();
            if (ctrl.rerender) this.renderFxDrawer();
          };
        } else if (ctrl.type === 'checkbox') {
          el.onchange = () => {
            this.pushUndo();
            if (fk && clip.keyframes?.[fk]?.length > 0) this.setClipPropValue(clip, fk, el.checked);
            else writeCtrlVal(ctrl, el.checked);
            el.blur();
            if (ctrl.rerender) this.renderFxDrawer();
          };
        } else if (ctrl.type === 'color') {
          el.oninput = () => {
            pushFxUndoGesture(gKey, false);
            markFxAdjusting();
            if (fk && clip.keyframes?.[fk]?.length > 0) this.setClipPropValue(clip, fk, el.value);
            else writeCtrlVal(ctrl, el.value);
            const lbl = body.querySelector(`[data-fx-val="${cid}"]`);
            if (lbl) lbl.textContent = el.value.toUpperCase();
          };
        } else if (ctrl.type === 'text') {
          el.oninput = () => {
            pushFxUndoGesture(gKey, false);
            writeCtrlVal(ctrl, el.value);
          };
        }
      });

      body.scrollTop = prevScroll;
    }

    // ========================================================================
    // 3. History (Undo / Redo)
    // ========================================================================

    captureSnapshot() {
      if (!this._mediaUrlStash) this._mediaUrlStash = new Map();
      const cleanMediaBin = Array.isArray(this.mediaBin)
        ? this.mediaBin.map((m) => {
            if (!m || typeof m !== 'object') return m;
            const copy = { ...m };
            delete copy.audioBuffer;
            delete copy._audioDecoding;
            delete copy._waveFetching;
            // Avoid duplicating multi-MB base64 data URLs across 35+ undo snapshots (prevents PartitionAlloc OOM!)
            if (typeof copy.url === 'string' && copy.url.startsWith('data:') && copy.url.length > 4096) {
              this._mediaUrlStash.set(copy.id, copy.url);
              copy.url = `__chi_stash__:${copy.id}`;
            }
            return copy;
          })
        : [];
      return JSON.stringify({
        comp: this.comp,
        mediaBin: cleanMediaBin,
        tracks: this.tracks,
        clips: this.clips,
        markers: this.markers,
        preComps: this.preComps || [],
        activeCompId: this.activeCompId || 'root',
        _rootCompStash: this._rootCompStash || null,
        selected: [...this.selectedClipIds],
        selectedMediaId: this.selectedMediaId,
      });
    }

    _extractSnap(entry) {
      if (!entry) return null;
      return typeof entry === 'string' ? entry : (typeof entry.snap === 'string' ? entry.snap : null);
    }

    getHistoryLimit() {
      let raw = 30;
      try {
        const stored = Number(localStorage.getItem('chi_history_limit'));
        if (Number.isFinite(stored) && stored > 0) raw = stored;
      } catch {}
      return clamp(Math.round(raw), 10, 50);
    }

    _notifyHistoryChange() {
      try { this.onHistoryChange?.(); } catch {}
      try { window.dispatchEvent(new CustomEvent('chi-history-change')); } catch {}
    }

    pushUndo(label = 'Edit') {
      const snap = this.captureSnapshot();
      const lastSnap = this.undoStack.length > 0 ? this._extractSnap(this.undoStack[this.undoStack.length - 1]) : null;
      if (lastSnap && lastSnap === snap) return;
      const cleanLabel = String(label || 'Edit').trim() || 'Edit';
      this.undoStack.push({ snap, label: cleanLabel, ts: Date.now() });
      const maxU = this.getHistoryLimit();
      while (this.undoStack.length > maxU) this.undoStack.shift();
      this.redoStack = [];
      this.isDirty = true;
      this.updateProjectTitleUI();
      this.updateUndoButtons();
      this._notifyHistoryChange();
    }

    restoreSnapshot(snapEntry) {
      const snapStr = this._extractSnap(snapEntry);
      if (!snapStr) return;
      try {
        const data = JSON.parse(snapStr);
        this.comp = data.comp;
        if (Array.isArray(data.mediaBin)) {
          this.mediaBin = data.mediaBin.map((m) => {
            if (m && typeof m.url === 'string' && m.url.startsWith('__chi_stash__:')) {
              const sid = m.url.slice(14);
              const restored = this._mediaUrlStash?.get(sid);
              if (restored) return { ...m, url: restored };
            }
            return m;
          });
          for (const m of this.mediaBin) {
            // Strip any corrupted {} audioBuffer from legacy snapshots; real AudioBuffers live in this.mediaAudioBuffers!
            if (m && m.audioBuffer && typeof m.audioBuffer.getChannelData !== 'function') {
              delete m.audioBuffer;
            }
            if ((m.kind === 'image' || m.kind === 'paint') && !this.mediaElements.has(m.id) && m.url) {
              const img = new Image();
              img.crossOrigin = 'anonymous';
              img.src = m.url;
              img.onload = () => this.requestCompRender();
              this.mediaElements.set(m.id, img);
            } else if ((m.kind === 'video' || m.kind === 'audio') && !this.getMediaAudioBuffer(m) && m.hasAudio !== false) {
              this.decodeMediaAudioBuffer(m, null);
            }
          }
        }
        this.tracks = data.tracks;
        this.clips = data.clips;
        this.markers = data.markers || [];
        if (Array.isArray(data.preComps)) this.preComps = data.preComps;
        if (data.activeCompId) this.activeCompId = data.activeCompId;
        if (data._rootCompStash !== undefined) this._rootCompStash = data._rootCompStash;
        this.selectedClipIds = new Set(data.selected || []);
        this.selectedMediaId = data.selectedMediaId || null;
        this.reconcileClipMediaElements();
        this.updateCompPresetUI();
        this.resizeCompCanvas(false);
        this.renderCompTabs?.();
        this.renderAll();
        this.requestCompRender();
      } catch (e) {
        console.error('[Timeline] Restore failed:', e);
      }
    }

    getHistoryEntries() {
      const list = [{ index: 0, label: 'Initial State', isCurrent: this.undoStack.length === 0, isFuture: false }];
      for (let i = 0; i < this.undoStack.length; i++) {
        const e = this.undoStack[i];
        const lbl = (e && typeof e === 'object' && e.label) ? e.label : `Edit ${i + 1}`;
        list.push({ index: i + 1, label: lbl, isCurrent: i === this.undoStack.length - 1, isFuture: false });
      }
      for (let j = this.redoStack.length - 1, step = 1; j >= 0; j--, step++) {
        const e = this.redoStack[j];
        const lbl = (e && typeof e === 'object' && e.label) ? e.label : `Redo ${step}`;
        list.push({ index: this.undoStack.length + step, label: lbl, isCurrent: false, isFuture: true });
      }
      return list;
    }

    clearHistory() {
      this.undoStack = [];
      this.redoStack = [];
      this.updateUndoButtons();
      this._notifyHistoryChange();
    }

    jumpToHistory(targetUndoLen) {
      const total = this.undoStack.length + this.redoStack.length;
      const target = clamp(Math.round(Number(targetUndoLen) || 0), 0, total);
      if (target === this.undoStack.length) return;
      let snapToRestore = null;
      if (target < this.undoStack.length) {
        let curSnap = this.captureSnapshot();
        while (this.undoStack.length > target) {
          const prev = this.undoStack.pop();
          const lbl = (prev && typeof prev === 'object' && prev.label) ? prev.label : 'Edit';
          this.redoStack.push({ snap: curSnap, label: lbl, ts: Date.now() });
          curSnap = this._extractSnap(prev);
        }
        snapToRestore = curSnap;
      } else {
        let curSnap = this.captureSnapshot();
        while (this.undoStack.length < target && this.redoStack.length > 0) {
          const next = this.redoStack.pop();
          const lbl = (next && typeof next === 'object' && next.label) ? next.label : 'Edit';
          this.undoStack.push({ snap: curSnap, label: lbl, ts: Date.now() });
          curSnap = this._extractSnap(next);
        }
        snapToRestore = curSnap;
      }
      if (snapToRestore) {
        this._inUndoRestore = true;
        try { this.restoreSnapshot(snapToRestore); } finally { this._inUndoRestore = false; }
      }
      this.updateUndoButtons();
      this._notifyHistoryChange();
    }

    undo() {
      if (this.undoStack.length === 0) return;
      const undoingRecentBrowsePick = (this.undoStack.length === this._lastBrowsePickUndoLen);
      const restoreInlineBrowse = undoingRecentBrowsePick && this._lastBrowsePickWasInline;
      const restoreDockBrowse = undoingRecentBrowsePick && this._lastBrowsePickFromDock;
      const dockFxListBefore = document.querySelector('.chi-sp-fxlist');
      const inlineFxListBefore = document.getElementById('tl-fx-browse-list');
      const dockFxVisibleNow = Boolean(dockFxListBefore && dockFxListBefore.offsetParent !== null);
      const savedScroll = dockFxVisibleNow
        ? dockFxListBefore.scrollTop
        : ((inlineFxListBefore && inlineFxListBefore.offsetParent !== null)
            ? inlineFxListBefore.scrollTop
            : (this._fxBrowseScrollTop || 0));

      const prev = this.undoStack.pop();
      const prevLabel = (prev && typeof prev === 'object' && prev.label) ? prev.label : 'Edit';
      this.redoStack.push({ snap: this.captureSnapshot(), label: prevLabel, ts: Date.now() });
      if (restoreInlineBrowse) this._fxInlineBrowseOpen = true;
      this._fxBrowseScrollTop = savedScroll;

      this._inUndoRestore = true;
      try {
        this.restoreSnapshot(prev);
      } finally {
        this._inUndoRestore = false;
      }

      if (restoreDockBrowse || dockFxVisibleNow) {
        if (typeof this.onUndoPreserveEffectsTab === 'function') {
          this.onUndoPreserveEffectsTab(savedScroll);
        } else if (restoreDockBrowse) {
          this.toggleFxDrawer(true, 'browse');
        }
      }
      const restoreFxScroll = () => {
        const dl = document.querySelector('.chi-sp-fxlist');
        if (dl && dl.scrollTop !== savedScroll) dl.scrollTop = savedScroll;
        const il = document.getElementById('tl-fx-browse-list');
        if (il && il.scrollTop !== savedScroll) il.scrollTop = savedScroll;
      };
      restoreFxScroll();
      requestAnimationFrame(restoreFxScroll);

      this.updateUndoButtons();
      this._notifyHistoryChange();
    }

    redo() {
      if (this.redoStack.length === 0) return;
      const next = this.redoStack.pop();
      const nextLabel = (next && typeof next === 'object' && next.label) ? next.label : 'Edit';
      this.undoStack.push({ snap: this.captureSnapshot(), label: nextLabel, ts: Date.now() });
      this._inUndoRestore = true;
      try {
        this.restoreSnapshot(next);
      } finally {
        this._inUndoRestore = false;
      }
      this.updateUndoButtons();
      this._notifyHistoryChange();
    }

    updateUndoButtons() {
      const u = document.getElementById('tl-act-undo');
      const r = document.getElementById('tl-act-redo');
      if (u) u.disabled = this.undoStack.length === 0;
      if (r) r.disabled = this.redoStack.length === 0;
    }

    // ========================================================================
    // 4. Media Import, Waveforms & Filmstrips
    // ========================================================================

    async importViaDialog() {
      if (this._importDialogOpen) return;
      if (performance.now() < (this._importCooldownUntil || 0)) return;
      this._importDialogOpen = true;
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
              // Always return when native backend handled the dialog (even if user cancelled with 0 files!)
              return;
            }
          } catch (e) {
            console.warn('[Timeline] Native file picker fallback:', e);
          }
        }
        const inp = document.getElementById('tl-file-input');
        if (inp) {
          inp.value = '';
          inp.click();
        }
      } finally {
        this._importDialogOpen = false;
        this._importCooldownUntil = performance.now() + 250;
      }
    }

    async addProbedMedia(info) {
      const existing = this.mediaBin.find((m) => m.path && m.path === info.path);
      if (existing) {
        const nextUrl = info.mediaUrl && info.mediaUrl !== existing.url
          ? info.mediaUrl
          : (existing.url ? existing.url.split('?')[0] + `?v=${Date.now()}` : info.mediaUrl);
        if (info.width) existing.width = info.width;
        if (info.height) existing.height = info.height;
        if (info.fps) existing.fps = info.fps;
        if (info.duration) existing.duration = info.duration;
        if (info.hasAudio !== undefined) existing.hasAudio = !!info.hasAudio;
        if (info.mediaUrl && existing.url !== info.mediaUrl) {
          existing.url = nextUrl;
          this.renderMediaBin();
        }
        return existing;
      }

      const item = {
        id: uid('med'),
        name: info.name,
        kind: info.kind,
        path: info.path,
        url: info.mediaUrl,
        width: info.width || this.comp.width,
        height: info.height || this.comp.height,
        fps: info.fps || 30,
        duration: info.duration || 5,
        hasAudio: !!info.hasAudio,
        filmstripUrl: null,
        waveformPeaks: null,
      };
      this.mediaBin.push(item);

      if (item.kind === 'image') {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.src = item.url;
        img.onload = () => {
          item.width = img.naturalWidth || item.width;
          item.height = img.naturalHeight || item.height;
          if (this.comp.preset === 'original') {
            this.syncCompToOriginalSize(item);
          }
          this.renderMediaBin();
          this.requestCompRender();
        };
        this.mediaElements.set(item.id, img);
      }

      if (this.hasNativeBackend && item.path) {
        if (item.kind === 'video') {
          item.filmstripUrl = `/api/filmstrip?path=${encodeURIComponent(item.path)}&count=8&height=48`;
        }
        if (item.kind === 'audio' || item.hasAudio) {
          this.fetchMediaWaveform(item, null);
        }
      }

      this.renderMediaBin();
      return item;
    }

    async importBrowserFiles(fileList) {
      for (const file of Array.from(fileList)) {
        const name = file.name || 'media';
        if (/\.(chi|gproj)$/i.test(name)) {
          try {
            const txt = await file.text();
            this.projectPath = file.path || name;
            await this.loadProjectJson(txt);
            if (file.path) this.recordRecentProject(file.path);
            this.isDirty = false;
            this.updateProjectTitleUI();
            this.showToast(`Opened ${this.getProjectDisplayName()}`);
          } catch (e) {
            this.showToast(`Failed to open project: ${e.message}`, 3500);
          }
          continue;
        }
        const diskPath = (window.chiNative && typeof window.chiNative.getPathForFile === 'function' ? window.chiNative.getPathForFile(file) : null) || file.path || null;
        if (diskPath && this.hasNativeBackend) {
          try {
            const pr = await fetch('/api/probe', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ path: diskPath }),
            });
            if (pr.ok) {
              const info = await pr.json();
              const item = await this.addProbedMedia(info);
              this.addClipFromMedia(item, null, this.playhead);
              continue;
            }
          } catch {}
        }
        const url = URL.createObjectURL(file);
        const type = file.type || '';
        let kind = 'image';
        if (type.startsWith('video/') || /\.(mp4|mov|webm|mkv|avi|m4v)$/i.test(name)) kind = 'video';
        else if (type.startsWith('audio/') || /\.(mp3|wav|ogg|flac|aac|m4a)$/i.test(name)) kind = 'audio';
        else if (/\.(glb|gltf)$/i.test(name)) kind = 'model3d';

        const item = {
          id: uid('med'),
          name,
          kind,
          path: diskPath,
          url,
          width: this.comp.width,
          height: this.comp.height,
          fps: 30,
          duration: 5,
          hasAudio: kind === 'audio' || kind === 'video',
          filmstripUrl: null,
          waveformPeaks: null,
        };

        if (kind === 'video') {
          await new Promise((resolve) => {
            const v = document.createElement('video');
            v.preload = 'metadata';
            v.muted = true;
            v.onloadedmetadata = () => {
              item.width = v.videoWidth || this.comp.width;
              item.height = v.videoHeight || this.comp.height;
              item.duration = isFinite(v.duration) && v.duration > 0 ? v.duration : 5;
              resolve();
            };
            v.onerror = () => resolve();
            v.src = url;
          });
          this.fetchMediaWaveform(item, file);
        } else if (kind === 'audio') {
          await new Promise((resolve) => {
            const a = document.createElement('audio');
            a.preload = 'metadata';
            a.onloadedmetadata = () => {
              item.duration = isFinite(a.duration) && a.duration > 0 ? a.duration : 5;
              resolve();
            };
            a.onerror = () => resolve();
            a.src = url;
          });
          this.fetchMediaWaveform(item, file);
        } else {
          const img = new Image();
          await new Promise((resolve) => {
            img.onload = () => {
              item.width = img.naturalWidth || this.comp.width;
              item.height = img.naturalHeight || this.comp.height;
              resolve();
            };
            img.onerror = () => resolve();
            img.src = url;
          });
          this.mediaElements.set(item.id, img);
        }

        this.mediaBin.push(item);
        this.renderMediaBin();
        this.addClipFromMedia(item, null, this.playhead);
      }
    }

    _ensureAudioContext() {
      if (this._audioCtx && this._audioCtx.state !== 'closed') return this._audioCtx;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        const ctx = new AC({ latencyHint: 'interactive' });
        const master = ctx.createGain();
        master.gain.value = 1.0;
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 512;
        analyser.smoothingTimeConstant = 0.65;
        master.connect(analyser);
        analyser.connect(ctx.destination);
        this._audioCtx = ctx;
        this._audioMasterGain = master;
        this._audioAnalyser = analyser;
        this._audioAnalyserBuf = new Float32Array(analyser.fftSize);
        this._webAudioSources = [];
        return ctx;
      } catch {
        return null;
      }
    }

    getMediaAudioBuffer(mediaOrId, reversed = false) {
      const id = typeof mediaOrId === 'string' ? mediaOrId : mediaOrId?.id;
      if (!id) return null;
      let buf = this.mediaAudioBuffers?.get(id) || null;
      if (!buf || typeof buf.getChannelData !== 'function' || buf.length === 0) {
        const med = (typeof mediaOrId === 'object' && mediaOrId) ? mediaOrId : this.mediaBin?.find((m) => m.id === id);
        if (med?.audioBuffer && typeof med.audioBuffer.getChannelData === 'function' && med.audioBuffer.length > 0) {
          this.mediaAudioBuffers.set(id, med.audioBuffer);
          buf = med.audioBuffer;
        }
      }
      if (!buf || !reversed) return buf;
      if (!this._revAudioBuffers) this._revAudioBuffers = new Map();
      const cached = this._revAudioBuffers.get(id);
      if (cached && cached.length === buf.length && cached.sampleRate === buf.sampleRate) return cached;
      try {
        const ctx = this.ensureAudioContext?.() || this._audioCtx;
        if (!ctx) return buf;
        const rBuf = ctx.createBuffer(buf.numberOfChannels, buf.length, buf.sampleRate);
        for (let ch = 0; ch < buf.numberOfChannels; ch++) {
          const src = buf.getChannelData(ch);
          const dst = rBuf.getChannelData(ch);
          const len = src.length;
          for (let i = 0; i < len; i++) dst[i] = src[len - 1 - i];
        }
        this._revAudioBuffers.set(id, rBuf);
        return rBuf;
      } catch {
        return buf;
      }
    }

    async decodeMediaAudioBuffer(item, file = null) {
      if (!item || this.getMediaAudioBuffer(item) || item._audioDecoding || item.hasAudio === false) return;
      if (item.kind !== 'audio' && item.kind !== 'video') return;
      if ((item.duration || 0) > 420) return; // Cap raw PCM RAM for very long clips (>7m)
      item._audioDecoding = true;
      try {
        let decoded = null;

        // 1. Prefer native FFmpeg raw f32le stereo PCM extraction (creates AudioBuffer WITHOUT opening AudioContext before user gesture!)
        if (this.hasNativeBackend && item.path) {
          try {
            const r = await fetch(`/api/audio-pcm?path=${encodeURIComponent(item.path)}`);
            if (r.ok) {
              const ab = await r.arrayBuffer();
              const isRawF32 = r.headers.get('X-Chi-Pcm') === 'f32le';
              if (isRawF32 && ab && ab.byteLength >= 8) {
                const sr = parseInt(r.headers.get('X-Chi-Sample-Rate') || '44100', 10) || 44100;
                const chCount = Math.max(1, Math.min(2, parseInt(r.headers.get('X-Chi-Channels') || '2', 10) || 2));
                const f32 = new Float32Array(ab);
                const frames = Math.floor(f32.length / chCount);
                if (frames > 0) {
                  const buf = (typeof AudioBuffer === 'function')
                    ? new AudioBuffer({ numberOfChannels: chCount, length: frames, sampleRate: sr })
                    : this._ensureAudioContext()?.createBuffer(chCount, frames, sr);
                  if (buf) {
                    if (chCount === 2) {
                      const ch0 = buf.getChannelData(0);
                      const ch1 = buf.getChannelData(1);
                      for (let i = 0, j = 0; i < frames; i++, j += 2) {
                        ch0[i] = f32[j];
                        ch1[i] = f32[j + 1];
                      }
                    } else {
                      buf.getChannelData(0).set(f32.subarray(0, frames));
                    }
                    decoded = buf;
                  }
                }
              } else if (ab && ab.byteLength > 64) {
                const ctx = this._ensureAudioContext();
                if (ctx) decoded = await ctx.decodeAudioData(ab.slice(0));
              }
            } else if (r.status === 404 && item.kind === 'video') {
              try {
                const info = await r.json();
                if (info && info.noAudioStream === true) {
                  item.hasAudio = false;
                  return;
                }
              } catch {}
            }
          } catch {}
        }

        // 2. Fallback to browser File / media URL decode (uses OfflineAudioContext so live WASAPI never opens pre-gesture!)
        if (!decoded) {
          let arrayBuf = null;
          if (file) {
            arrayBuf = await file.arrayBuffer();
          } else if (item.url) {
            const r = await fetch(item.url);
            if (r.ok) arrayBuf = await r.arrayBuffer();
          }
          if (arrayBuf && arrayBuf.byteLength > 0) {
            const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
            const decCtx = OAC ? new OAC(2, 1, 44100) : this._ensureAudioContext();
            if (decCtx) decoded = await decCtx.decodeAudioData(arrayBuf.slice(0));
          }
        }
        if (!decoded) return;

        this.mediaAudioBuffers.set(item.id, decoded);
        if (!Array.isArray(item.waveformPeaks) || item.waveformPeaks.length === 0) {
          const ch = decoded.getChannelData(0);
          const buckets = 360;
          const step = Math.max(1, ch.length / buckets);
          const peaks = new Array(buckets).fill(0);
          let max = 0.001;
          for (let b = 0; b < buckets; b++) {
            let p = 0;
            const start = Math.floor(b * step);
            const end = Math.min(ch.length, Math.floor((b + 1) * step));
            for (let i = start; i < end; i++) {
              const v = Math.abs(ch[i]);
              if (v > p) p = v;
            }
            peaks[b] = p;
            if (p > max) max = p;
          }
          item.waveformPeaks = peaks.map((v) => Math.round((v / max) * 1000) / 1000);
          if (item.kind === 'video' && max <= 0.002 && item.hasAudio !== true) {
            item.hasAudio = false;
          }
          this.renderTracks();
        }
        // If user is already playing when audio finishes decoding, seamlessly attach Web Audio now!
        if (this.isPlaying && !this._aeCachingPass && this.shuttleSpeed > 0) {
          const alreadyScheduled = Array.isArray(this._webAudioSources) && this._webAudioSources.some((e) => e.clip?.mediaId === item.id);
          if (!alreadyScheduled) {
            this.startWebAudioPlayback(this.playhead, this.shuttleSpeed);
            this.syncMediaElementsForTime(this.playhead, true, false);
          }
        }
      } catch {
        // Video with no audio stream or unsupported codec -> keep <video> audio fallback
      } finally {
        item._audioDecoding = false;
      }
    }

    async fetchMediaWaveform(item, file = null) {
      if (!item || item._waveFetching) return;
      if (item.kind !== 'audio' && item.kind !== 'video') return;
      item._waveFetching = true;
      try {
        if (this.hasNativeBackend && item.path) {
          const res = await fetch('/api/waveform', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ path: item.path, buckets: 360 }),
          });
          if (res.ok) {
            const d = await res.json();
            if (d && Array.isArray(d.peaks) && d.peaks.length > 0) {
              item.waveformPeaks = d.peaks;
              const hasEnergy = d.peaks.some((v) => v > 0.002);
              if (item.kind === 'video' && !hasEnergy && item.hasAudio !== true) {
                item.hasAudio = false;
              }
              this.renderTracks();
              if (item.hasAudio !== false) {
                // Also decode PCM AudioBuffer asynchronously for zero-latency Web Audio playback!
                this.decodeMediaAudioBuffer(item, file);
              }
              return;
            }
          }
        }
        await this.decodeMediaAudioBuffer(item, file);
      } catch {
      } finally {
        item._waveFetching = false;
      }
    }

    async decodeAudioBufferToPeaks(arrayBuffer, item) {
      const ctx = this._ensureAudioContext();
      if (!ctx) return;
      try {
        const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));
        this.mediaAudioBuffers.set(item.id, decoded);
        const ch = decoded.getChannelData(0);
        const buckets = 360;
        const step = Math.max(1, ch.length / buckets);
        const peaks = new Array(buckets).fill(0);
        let max = 0.001;
        for (let b = 0; b < buckets; b++) {
          let p = 0;
          const start = Math.floor(b * step);
          const end = Math.min(ch.length, Math.floor((b + 1) * step));
          for (let i = start; i < end; i++) {
            const v = Math.abs(ch[i]);
            if (v > p) p = v;
          }
          peaks[b] = p;
          if (p > max) max = p;
        }
        item.waveformPeaks = peaks.map((v) => Math.round((v / max) * 1000) / 1000);
        this.renderTracks();
      } catch {}
    }

    async decodeBrowserWaveform(file, item) {
      await this.decodeMediaAudioBuffer(item, file);
    }

    addPaintCanvasToTimeline() {
      const ps = window.__grainrad_paint_studio;
      let canvas;
      let name = 'Paint Canvas';
      if (ps && ps.docCanvas && ps.docCanvas.width > 0) {
        canvas = document.createElement('canvas');
        canvas.width = ps.docCanvas.width;
        canvas.height = ps.docCanvas.height;
        canvas.getContext('2d').drawImage(ps.docCanvas, 0, 0);
        name = ps.docName || 'Paint Canvas';
      } else {
        canvas = document.createElement('canvas');
        canvas.width = this.comp.width;
        canvas.height = this.comp.height;
        const c = canvas.getContext('2d');
        const g = c.createLinearGradient(0, 0, canvas.width, canvas.height);
        g.addColorStop(0, '#111111');
        g.addColorStop(1, '#333333');
        c.fillStyle = g;
        c.fillRect(0, 0, canvas.width, canvas.height);
      }

      const item = {
        id: uid('med'),
        name,
        kind: 'paint',
        path: null,
        url: canvas.toDataURL('image/png'),
        width: canvas.width,
        height: canvas.height,
        fps: this.comp.fps,
        duration: 5,
        hasAudio: false,
      };
      this.mediaBin.push(item);
      this.mediaElements.set(item.id, canvas);
      this.renderMediaBin();
      return this.addClipFromMedia(item, null, this.playhead);
    }

    addSolidClip(opts = {}) {
      this.pushUndo('Add Solid');
      const targetTrack = this.addTrack('video');
      const span = this.getFootageSpan();
      const start = opts.start !== undefined ? Math.max(0, opts.start) : this.playhead;
      const dur = Math.max(1, opts.duration || span.duration || 6);
      const cnt = this.clips.filter((c) => c.isSolid || c.solidProps).length + 1;
      const color = opts.color || '#2563eb';
      const clip = {
        id: uid('clip'),
        trackId: targetTrack.id,
        mediaId: null,
        kind: 'image',
        isSolid: true,
        name: opts.name || `Solid Matte ${cnt}`,
        start,
        duration: dur,
        trimIn: 0,
        sourceDuration: 3600,
        speed: 1,
        volume: 0,
        fadeIn: 0,
        fadeOut: 0,
        parentId: null,
        is3D: false,
        transform: defaultTransform(),
        keyframes: defaultKeyframes(),
        solidProps: {
          color,
          width: opts.width || this.comp.width,
          height: opts.height || this.comp.height,
        },
        effects: [],
        selectedEffectIdx: 0,
      };
      this.clips.push(clip);
      this.ensureCompFits(clip.start + clip.duration);
      this.selectSingleClip(clip.id);
      this.renderAll();
      this.renderContextBar();
      this.requestCompRender();
      return clip;
    }

    addTextClip(opts = {}) {
      this.pushUndo('Add Text');
      const targetTrack = this.addTrack('video');
      const span = this.getFootageSpan();
      const start = opts.start !== undefined ? Math.max(0, opts.start) : this.playhead;
      const defaultDur = (this.clips.some((c) => c.kind === 'video' || c.kind === 'image') && start < span.start + span.duration)
        ? Math.max(2, +(span.start + span.duration - start).toFixed(3))
        : 5;
      const duration = opts.duration !== undefined ? Math.max(0.5, opts.duration) : defaultDur;
      const clip = {
        id: uid('clip'),
        trackId: targetTrack.id,
        mediaId: null,
        kind: 'text',
        name: 'Title Text',
        start,
        duration,
        trimIn: 0,
        sourceDuration: 3600,
        speed: 1,
        volume: 1,
        fadeIn: 0,
        fadeOut: 0,
        transform: defaultTransform(),
        keyframes: defaultKeyframes(),
        textProps: defaultTextProps(),
        continuouslyRasterize: true,
        effects: [],
        selectedEffectIdx: 0,
      };
      this.clips.push(clip);
      this.ensureCompFits(clip.start + clip.duration);
      this.selectSingleClip(clip.id);
      this.renderAll();
      this.requestCompRender();
      if (opts.openEditor) {
        this.toggleFxDrawer(true, 'props');
        setTimeout(() => {
          this.openInlineTextEditor(clip);
        }, 30);
      }
      return clip;
    }

    openFontPickerPopover(anchorBtn, clip) {
      document.getElementById('chi-font-popover')?.remove();
      if (!clip || !clip.textProps) return;
      const tp = clip.textProps;
      const origFont = (tp.fontFamily || 'Geist').split(',')[0].replace(/['"]/g, '').trim();
      const allFonts = this.availableFonts.includes(origFont) ? [...this.availableFonts] : [origFont, ...this.availableFonts];

      const pop = document.createElement('div');
      pop.id = 'chi-font-popover';
      pop.className = 'chi-font-popover';
      const rect = anchorBtn.getBoundingClientRect();
      const popW = Math.max(240, Math.min(310, rect.width + 64));
      const popH = 340;
      const left = Math.max(8, Math.min(window.innerWidth - popW - 8, rect.right - popW));
      const top = (rect.bottom + popH + 8 <= window.innerHeight) ? rect.bottom + 4 : Math.max(8, rect.top - popH - 4);
      pop.style.left = `${left}px`;
      pop.style.top = `${top}px`;
      pop.style.width = `${popW}px`;

      pop.innerHTML = `
        <div class="chi-font-pop-head">
          <i class="ph ph-magnifying-glass" style="font-size:12px; opacity:0.65;"></i>
          <input type="text" id="chi-font-pop-search" class="chi-font-pop-search" placeholder="Search fonts..." autocomplete="off" spellcheck="false">
          <span id="chi-font-pop-cnt" style="font-size:9.5px; font-family:var(--tl-mono); opacity:0.6;">${allFonts.length}</span>
        </div>
        <div class="chi-font-pop-list" id="chi-font-pop-list"></div>
      `;
      document.body.appendChild(pop);

      const searchEl = pop.querySelector('#chi-font-pop-search');
      const cntEl = pop.querySelector('#chi-font-pop-cnt');
      const listEl = pop.querySelector('#chi-font-pop-list');
      const vfSet = new Set(Object.keys(this.variableFonts || {}).map((k) => k.toLowerCase()));
      let filtered = [...allFonts];
      let focusIdx = Math.max(0, filtered.indexOf(origFont));
      let committed = false;
      const ROW_H = 28;
      let lastSliceKey = '';
      let scrollRaf = 0;

      const previewFont = (fam) => {
        if (!fam || tp.fontFamily === fam) return;
        tp.fontFamily = fam;
        this.requestCompRender();
      };

      const close = (revert = true) => {
        if (scrollRaf) { cancelAnimationFrame(scrollRaf); scrollRaf = 0; }
        window.removeEventListener('mousedown', onOutside, true);
        if (revert && !committed && tp.fontFamily !== origFont) {
          tp.fontFamily = origFont;
          this.requestCompRender();
        }
        pop.remove();
      };

      const commitFont = (fam) => {
        if (!fam) return;
        committed = true;
        if (fam !== origFont) {
          this.pushUndo();
          tp.fontFamily = fam;
          const axes = this.getVariableFontAxes(fam);
          if (!axes) tp.varAxes = {};
          this.requestCompRender();
          this.renderTracks();
        }
        close(false);
        this.renderFxDrawer();
      };

      const onOutside = (ev) => {
        if (!pop.contains(ev.target) && ev.target !== anchorBtn && !anchorBtn.contains(ev.target)) {
          close(true);
        }
      };
      setTimeout(() => window.addEventListener('mousedown', onOutside, true), 0);

      // Virtualized font list: renders only ~18 visible rows instead of 1,700+ DOM font faces -> instant open (<2ms) & 120fps scroll!
      const vSpacer = document.createElement('div');
      vSpacer.style.cssText = 'position:relative; width:100%;';
      const vSlice = document.createElement('div');
      vSlice.style.cssText = 'position:absolute; left:0; right:0; top:0; will-change:transform;';
      vSpacer.appendChild(vSlice);

      const paintVisibleSlice = (forcePaint = false) => {
        if (filtered.length === 0) {
          listEl.innerHTML = `<div style="padding:14px; text-align:center; font-size:10.5px; opacity:0.6;">No matching fonts</div>`;
          lastSliceKey = '';
          return;
        }
        if (!vSpacer.parentNode) {
          listEl.innerHTML = '';
          listEl.appendChild(vSpacer);
        }
        const totalH = filtered.length * ROW_H;
        vSpacer.style.height = `${totalH}px`;
        const viewH = Math.max(220, listEl.clientHeight || 290);
        const st = Math.max(0, listEl.scrollTop);
        const start = Math.max(0, Math.floor(st / ROW_H) - 4);
        const end = Math.min(filtered.length, Math.ceil((st + viewH) / ROW_H) + 5);
        const sliceKey = `${start}:${end}:${focusIdx}:${filtered.length}`;
        if (!forcePaint && sliceKey === lastSliceKey) return;
        lastSliceKey = sliceKey;
        vSlice.style.transform = `translateY(${start * ROW_H}px)`;
        let rowsHtml = '';
        for (let idx = start; idx < end; idx++) {
          const f = filtered[idx];
          const isVf = vfSet.has(f.toLowerCase());
          rowsHtml += `<button type="button" class="chi-font-pop-row ${idx === focusIdx ? 'active' : ''}" data-fidx="${idx}" style="height:${ROW_H}px; font-family:'${escapeHtml(f)}', sans-serif;"><span class="chi-font-pop-name">${escapeHtml(f)}</span>${isVf ? '<span class="chi-vf-badge">VF</span>' : ''}</button>`;
        }
        vSlice.innerHTML = rowsHtml;
      };

      // Event delegation on vSlice (0 per-row listener allocations!)
      vSlice.addEventListener('mouseover', (ev) => {
        const row = ev.target.closest?.('.chi-font-pop-row[data-fidx]');
        if (!row) return;
        const idx = +row.dataset.fidx;
        if (idx === focusIdx) return;
        focusIdx = idx;
        vSlice.querySelectorAll('.chi-font-pop-row').forEach((r) => r.classList.toggle('active', +r.dataset.fidx === focusIdx));
        previewFont(filtered[focusIdx]);
      });
      vSlice.addEventListener('click', (ev) => {
        const row = ev.target.closest?.('.chi-font-pop-row[data-fidx]');
        if (!row) return;
        ev.stopPropagation();
        commitFont(filtered[+row.dataset.fidx]);
      });
      listEl.addEventListener('scroll', () => {
        if (!scrollRaf) {
          scrollRaf = requestAnimationFrame(() => {
            scrollRaf = 0;
            paintVisibleSlice(false);
          });
        }
      }, { passive: true });

      const ensureFocusVisible = (center = false) => {
        const viewH = Math.max(220, listEl.clientHeight || 290);
        const topY = focusIdx * ROW_H;
        if (center) {
          listEl.scrollTop = Math.max(0, topY - viewH * 0.5 + ROW_H * 0.5);
        } else if (topY < listEl.scrollTop) {
          listEl.scrollTop = topY;
        } else if (topY + ROW_H > listEl.scrollTop + viewH) {
          listEl.scrollTop = topY + ROW_H - viewH;
        }
      };

      const renderList = (scrollActive = false) => {
        const q = (searchEl.value || '').trim().toLowerCase();
        filtered = q ? allFonts.filter((f) => f.toLowerCase().includes(q)) : allFonts;
        cntEl.textContent = String(filtered.length);
        focusIdx = clamp(focusIdx, 0, Math.max(0, filtered.length - 1));
        if (scrollActive && filtered.length > 0) ensureFocusVisible(true);
        else if (!q && !scrollActive) listEl.scrollTop = 0;
        paintVisibleSlice(true);
      };

      searchEl.oninput = () => {
        focusIdx = 0;
        listEl.scrollTop = 0;
        renderList(false);
        if (filtered[0]) previewFont(filtered[0]);
      };
      searchEl.onkeydown = (e) => {
        e.stopPropagation();
        if (e.key === 'Escape') {
          e.preventDefault();
          close(true);
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          if (filtered.length > 0) {
            focusIdx = (focusIdx + 1) % filtered.length;
            ensureFocusVisible(false);
            paintVisibleSlice(true);
            previewFont(filtered[focusIdx]);
          }
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          if (filtered.length > 0) {
            focusIdx = (focusIdx - 1 + filtered.length) % filtered.length;
            ensureFocusVisible(false);
            paintVisibleSlice(true);
            previewFont(filtered[focusIdx]);
          }
        } else if (e.key === 'Enter') {
          e.preventDefault();
          commitFont(filtered[focusIdx] || origFont);
        }
      };

      renderList(true);
      setTimeout(() => searchEl.focus(), 0);
    }

    openInlineTextEditor(clip) {
      this.closeInlineTextEditor?.(true);
      if (!clip || clip.kind !== 'text') return;
      const vp = document.getElementById('tl-monitor-viewport');
      const cv = this.compCanvas;
      if (!vp || !cv) return;

      const tp = clip.textProps = { ...defaultTextProps(), ...(clip.textProps || {}) };
      const origText = tp.text || '';
      const zoom = parseFloat(document.documentElement.style.zoom) || 1;
      const vpRect = vp.getBoundingClientRect();
      const cvRect = cv.getBoundingClientRect();
      const compW = this.comp.width || 1920;
      const compH = this.comp.height || 1080;
      const uiScale = (cvRect.width / zoom) / Math.max(1, compW);
      const localT = clamp(this.playhead - clip.start, 0, clip.duration);
      const tr = clip.transform || defaultTransform();
      const kf = clip.keyframes || {};
      const px = evalKeyframed(tr.x || 0, kf.x, localT);
      const py = evalKeyframed(tr.y || 0, kf.y, localT);
      const scX = (clip.separateScale ? evalKeyframed(tr.scaleX ?? tr.scale ?? 100, kf.scaleX, localT) : evalKeyframed(tr.scale ?? 100, kf.scale, localT)) / 100;
      const scY = (clip.separateScale ? evalKeyframed(tr.scaleY ?? tr.scale ?? 100, kf.scaleY, localT) : evalKeyframed(tr.scale ?? 100, kf.scale, localT)) / 100;
      const rot = evalKeyframed(tr.rotation || 0, kf.rotation, localT);
      const fontSize = evalKeyframed(tp.fontSize || 96, kf['txt:fontSize'], localT);
      const lead = evalKeyframed(tp.lineHeight || 1.18, kf['txt:lineHeight'], localT);
      const track = evalKeyframed(tp.tracking || 0, kf['txt:tracking'], localT);
      const color = String(evalKeyframed(tp.color || '#ffffff', kf['txt:color'], localT) || '#ffffff');

      const cx = ((cvRect.left - vpRect.left) / zoom) + (compW / 2 + px) * uiScale;
      const cy = ((cvRect.top - vpRect.top) / zoom) + (compH / 2 + py) * uiScale;

      const editor = document.createElement('textarea');
      editor.id = 'chi-inline-text-editor';
      editor.className = 'chi-inline-text-editor';
      editor.rows = 1;
      editor.wrap = tp.boxMode ? 'soft' : 'off';
      editor.value = origText;
      editor.spellcheck = false;

      const dispFontPx = Math.max(12, fontSize * uiScale * Math.abs(scY || 1));
      const fontFam = `'${(tp.fontFamily || 'Geist').split(',')[0].replace(/['"]/g, '').trim()}', sans-serif`;

      editor.style.left = `${cx}px`;
      editor.style.top = `${cy}px`;
      editor.style.fontFamily = fontFam;
      editor.style.fontSize = `${dispFontPx.toFixed(1)}px`;
      editor.style.fontWeight = tp.fontWeight || '400';
      editor.style.fontStyle = tp.italic ? 'italic' : 'normal';
      editor.style.lineHeight = String(lead);
      editor.style.letterSpacing = `${(track * uiScale).toFixed(1)}px`;
      editor.style.textAlign = tp.align || 'center';
      editor.style.color = isHexColor(color) ? color : '#ffffff';
      editor.style.textTransform = tp.uppercase ? 'uppercase' : 'none';
      editor.style.padding = '2px 6px';
      editor.style.margin = '0';
      editor.style.minHeight = '0';
      editor.style.overflow = 'hidden';
      editor.style.whiteSpace = tp.boxMode ? 'pre-wrap' : 'pre';
      editor.style.boxSizing = 'border-box';
      if (tp.varAxes && Object.keys(tp.varAxes).length > 0) {
        editor.style.fontVariationSettings = Object.entries(tp.varAxes).map(([k, v]) => `"${k}" ${v}`).join(', ');
      }
      if (Math.abs(rot) > 0.1) {
        editor.style.transform = `translate(-50%, -50%) rotate(${rot}deg)`;
      }

      const measureCtx = document.createElement('canvas').getContext('2d');
      const autoSize = () => {
        const lineH = dispFontPx * lead;
        if (tp.boxMode) {
          editor.style.width = `${Math.max(80, Math.round((tp.boxWidth || 640) * uiScale * Math.abs(scX || 1)))}px`;
          editor.style.height = '1px';
          editor.style.height = `${Math.max(Math.ceil(lineH + 6), editor.scrollHeight + 2)}px`;
        } else {
          measureCtx.font = `${tp.italic ? 'italic ' : ''}${tp.fontWeight || '400'} ${dispFontPx.toFixed(1)}px ${fontFam}`;
          const lines = (editor.value || ' ').split('\n');
          let maxW = Math.max(36, dispFontPx * 0.8);
          for (const ln of lines) {
            const txt = tp.uppercase ? ln.toUpperCase() : ln;
            const m = measureCtx.measureText(txt || ' ').width + Math.max(0, txt.length - 1) * (track * uiScale);
            if (m > maxW) maxW = m;
          }
          editor.style.width = `${Math.max(44, Math.min((cvRect.width / zoom) * 0.94, Math.ceil(maxW + 20)))}px`;
          // Tight exact single-line / multi-line height matching the real rendered text bounds (no phantom 2nd line!)
          editor.style.height = `${Math.ceil(lines.length * lineH + 6)}px`;
        }
      };

      this._inlineEditingClipId = clip.id;
      this.updateMonitorGizmo();
      this.requestCompRender();

      vp.appendChild(editor);
      autoSize();
      editor.focus();
      editor.select();

      let closed = false;
      const finish = (commit = true) => {
        if (closed) return;
        closed = true;
        window.removeEventListener('mousedown', onOut, true);
        vp.removeEventListener('wheel', onWheelClose, true);
        window.removeEventListener('resize', onWheelClose);
        if (commit) {
          const nextTxt = editor.value;
          if (nextTxt !== origText) {
            this.pushUndo();
            tp.text = nextTxt;
            clip.name = nextTxt.split('\n')[0].slice(0, 22) || 'Text';
          }
        } else {
          tp.text = origText;
          clip.name = origText.split('\n')[0].slice(0, 22) || 'Text';
        }
        editor.remove();
        this._inlineEditingClipId = null;
        this.renderTracks();
        if (this.fxDrawerOpen) this.renderFxDrawer();
        this.updateMonitorGizmo();
        this.requestCompRender();
      };
      this.closeInlineTextEditor = finish;

      const onOut = (ev) => {
        if (ev.target !== editor) finish(true);
      };
      const onWheelClose = () => finish(true);
      setTimeout(() => {
        if (!closed) {
          window.addEventListener('mousedown', onOut, true);
          vp.addEventListener('wheel', onWheelClose, true);
          window.addEventListener('resize', onWheelClose);
        }
      }, 30);

      editor.onblur = () => { if (!closed) finish(true); };
      editor.oninput = () => {
        tp.text = editor.value;
        clip.name = tp.text.split('\n')[0].slice(0, 22) || 'Text';
        const propsTa = document.getElementById('tl-p-text-val');
        if (propsTa && document.activeElement !== propsTa) propsTa.value = editor.value;
        autoSize();
      };
      editor.onkeydown = (e) => {
        e.stopPropagation();
        if (e.key === 'Escape' || ((e.ctrlKey || e.metaKey) && e.key === 'Enter')) {
          e.preventDefault();
          finish(true);
        }
      };
    }

    addAdjustmentClip(effectId = null, spanOverride = null) {
      const isBlank = effectId === '';
      const st = window.__grainrad_store ? window.__grainrad_store.getState() : null;
      const eid = isBlank ? null : (effectId || st?.effects?.active || 'ascii');
      const dockFxList = document.querySelector('.chi-sp-fxlist');
      const inlineFxList = document.getElementById('tl-fx-browse-list');
      const dockFxVisible = Boolean(dockFxList && dockFxList.offsetParent !== null);
      if (dockFxList && dockFxVisible) this._fxBrowseScrollTop = dockFxList.scrollTop;
      else if (inlineFxList && inlineFxList.offsetParent !== null) this._fxBrowseScrollTop = inlineFxList.scrollTop;

      this.pushUndo(isBlank ? 'Add Adjustment Layer' : `Add ${this.getEffectDisplayName(eid)}`);
      if (!isBlank) {
        this._lastBrowsePickUndoLen = this.undoStack.length;
        this._lastBrowsePickFromDock = dockFxVisible;
      }
      const targetTrack = this.addTrack('adjustment');
      const entry = eid ? this.createEffectEntry(eid) : null;
      const span = spanOverride || this.getFootageSpan();
      const clip = {
        id: uid('clip'),
        trackId: targetTrack.id,
        mediaId: null,
        kind: 'adjustment',
        name: isBlank ? 'Adjustment Layer' : this.getEffectDisplayName(eid),
        start: span.start,
        duration: span.duration,
        trimIn: 0,
        sourceDuration: 3600,
        speed: 1,
        volume: 0,
        fadeIn: 0,
        fadeOut: 0,
        transform: defaultTransform(),
        keyframes: defaultKeyframes(),
        effects: entry ? [entry] : [],
        selectedEffectIdx: 0,
      };
      this.clips.push(clip);
      this.ensureCompFits(clip.start + clip.duration);
      this.selectSingleClip(clip.id);
      if (!isBlank) {
        this.fxDrawerTab = 'controls';
        this.toggleFxDrawer(true, 'controls');
      }
      this.renderAll();
      this.requestCompRender();
      return clip;
    }

    addClipFromMedia(media, trackId = null, startSec = null) {
      this.pushUndo(`Add ${media?.name || 'Media'}`);
      const wantKind = media.kind === 'audio' ? 'audio' : 'video';
      let trk = trackId ? this.tracks.find((t) => t.id === trackId) : null;
      if (!trk || (wantKind === 'audio') !== (trk.kind === 'audio')) {
        trk = this.addTrack(wantKind);
      }

      const st = startSec !== null ? Math.max(0, startSec) : 0;
      const clip = {
        id: uid('clip'),
        trackId: trk.id,
        mediaId: media.id,
        kind: media.kind,
        name: media.name,
        start: st,
        duration: media.duration || 5,
        trimIn: 0,
        sourceDuration: (media.kind === 'video' || media.kind === 'audio') ? (media.duration || 5) : 3600,
        speed: 1,
        volume: 1,
        fadeIn: 0,
        fadeOut: 0,
        transform: defaultTransform(),
        keyframes: defaultKeyframes(),
        continuouslyRasterize: media.kind === 'image' && (/\.svg(\?|$)/i.test(media.name || '') || /\.svg(\?|$)/i.test(media.path || '') || String(media.url || '').startsWith('data:image/svg')),
        effects: [],
        selectedEffectIdx: 0,
      };
      const hadRealVisual = this.clips.some((c) => {
        if (c.kind !== 'video' && c.kind !== 'image' && c.kind !== 'paint') return false;
        const m = c.mediaId ? this.mediaBin.find((x) => x.id === c.mediaId) : null;
        return !m?.isSolid;
      });
      this.clips.push(clip);
      this.ensureClipMediaElement(clip);
      if (!hadRealVisual && media.kind !== 'audio' && !media.isSolid) {
        const clipDur = Math.max(1, +(Number(media.duration) || 5).toFixed(2));
        this.comp.duration = clipDur;
        this.comp.workIn = 0;
        this.comp.workOut = clipDur;
        const durEl = document.getElementById('tl-comp-dur');
        if (durEl) durEl.value = String(Math.round(clipDur * 10) / 10);
        if (this.comp.preset === 'original') {
          this.syncCompToOriginalSize(media);
        } else {
          this.updateCompPresetUI();
        }
      } else {
        this.updateCompPresetUI();
      }
      this.ensureCompFits(clip.start + clip.duration);
      this.selectSingleClip(clip.id);
      this.renderAll();
      this.requestCompRender();
      return clip;
    }

    findTrackEnd(trackId) {
      let maxEnd = 0;
      for (const c of this.clips) {
        if (c.trackId === trackId) {
          maxEnd = Math.max(maxEnd, c.start + c.duration);
        }
      }
      return maxEnd;
    }

    ensureCompFits(endSec) {
      if (endSec > this.comp.duration) {
        this.comp.duration = Math.ceil(endSec + 2);
        this.comp.workOut = this.comp.duration;
        const durEl = document.getElementById('tl-comp-dur');
        if (durEl) durEl.value = this.comp.duration;
      }
    }

    separateAudioFromClip(clip) {
      if (!clip || clip.kind !== 'video') return null;
      if (clip.audioDetached) {
        this.showToast('Audio already separated');
        return null;
      }
      const media = clip.mediaId ? this.mediaBin.find((m) => m.id === clip.mediaId) : null;
      if (!media || media.hasAudio === false) {
        this.showToast('Clip has no audio track');
        return null;
      }
      this.pushUndo();
      const audioCount = this.tracks.filter((t) => t.kind === 'audio').length + 1;
      const audioTrk = {
        id: uid('trk'),
        name: `A${audioCount}`,
        kind: 'audio',
        visible: true,
        muted: false,
        solo: false,
        locked: false,
      };
      const vIdx = this.tracks.findIndex((t) => t.id === clip.trackId);
      if (vIdx >= 0) this.tracks.splice(vIdx + 1, 0, audioTrk);
      else this.tracks.push(audioTrk);

      const baseName = String(clip.name || media.name || 'Audio').replace(/\.[^/.]+$/, '');
      const audioClip = {
        id: uid('clip'),
        trackId: audioTrk.id,
        mediaId: clip.mediaId,
        kind: 'audio',
        name: `${baseName} (Audio)`,
        start: clip.start,
        duration: clip.duration,
        trimIn: clip.trimIn || 0,
        sourceDuration: clip.sourceDuration || media.duration || clip.duration,
        speed: clip.speed || 1,
        volume: clip.volume ?? 1,
        fadeIn: clip.fadeIn || 0,
        fadeOut: clip.fadeOut || 0,
        transform: defaultTransform(),
        keyframes: {
          ...defaultKeyframes(),
          volume: deepClone(clip.keyframes?.volume || []),
        },
        effects: [],
        selectedEffectIdx: 0,
        linkedFromClipId: clip.id,
      };

      clip.audioDetached = true;
      clip.volume = 0;
      if (clip.keyframes) clip.keyframes.volume = [];

      this.clips.push(audioClip);
      this.ensureClipMediaElement(audioClip);
      if (!Array.isArray(media.waveformPeaks) || media.waveformPeaks.length === 0) {
        this.fetchMediaWaveform(media);
      }
      this.expandedTracks.set(audioTrk.id, { open: true, filter: 'all', groups: { transform: false, audio: true, effects: false } });
      this.selectSingleClip(audioClip.id);
      this.syncMediaElementsForTime(this.playhead, this.isPlaying, true);
      this.renderAll();
      this.showToast(`Separated audio from "${clip.name}"`);
      return audioClip;
    }

    ensureClipMediaElement(clip, lazyPreload = false) {
      if (clip.kind !== 'video' && clip.kind !== 'audio') return null;
      if (this.clipMediaEls.has(clip.id)) {
        const curEl = this.clipMediaEls.get(clip.id);
        if (!lazyPreload && curEl.preload === 'metadata') curEl.preload = 'auto';
        return curEl;
      }
      const media = this.mediaBin.find((m) => m.id === clip.mediaId);
      if (!media || !media.url) return null;

      const el = document.createElement(clip.kind === 'video' ? 'video' : 'audio');
      el.crossOrigin = 'anonymous';
      el.preload = lazyPreload ? 'metadata' : 'auto';
      el.playsInline = true;
      if (clip.kind === 'video') el.muted = true; // Keep video hardware-only muted until fallback needed (zero WASAPI stall!)
      el.src = media.url;
      el.addEventListener('loadeddata', () => { if (!this._isExporting && !this._isBgCachingRender) this.requestCompRender(); });
      el.addEventListener('seeked', () => { if (!this._isExporting && !this._isBgCachingRender) this.requestCompRender(); });
      if (clip.kind === 'video' && typeof el.requestVideoFrameCallback === 'function') {
        el._chiPresentedSeq = 0;
        el._chiLastMediaTime = -1;
        const onVfc = (_now, meta) => {
          el._chiPresentedSeq = (el._chiPresentedSeq || 0) + 1;
          if (meta && typeof meta.mediaTime === 'number') el._chiLastMediaTime = meta.mediaTime;
          if (this.isPlaying && !this._aeCachingPass) this._videoFrameArrived = true;
          if (this.clipMediaEls.get(clip.id) === el) {
            try { el.requestVideoFrameCallback(onVfc); } catch {}
          }
        };
        try { el.requestVideoFrameCallback(onVfc); } catch {}
      }
      this.clipMediaEls.set(clip.id, el);
      this.clipSeekMeta.set(clip.id, { lastSeekMs: 0, lastFrameCanvas: null });
      if (!this.getMediaAudioBuffer(media) && !media._audioDecoding && media.hasAudio !== false) {
        this.decodeMediaAudioBuffer(media, null);
      }
      return el;
    }

    reconcileClipMediaElements() {
      const alive = new Set();
      const activeIds = new Set();
      const allClips = [];
      const markActivePrecomp = (arr, depth = 0) => {
        if (!Array.isArray(arr) || depth > 5) return;
        for (const c of arr) {
          if (!c || !c.id) continue;
          activeIds.add(c.id);
          if (c.kind === 'precomp' && c.preCompId) {
            const pc = c.preCompId === 'root' ? this._rootCompStash : (this.preComps || []).find((x) => x.id === c.preCompId);
            if (pc) markActivePrecomp(pc.clips, depth + 1);
          }
        }
      };
      markActivePrecomp(this.clips, 0);
      const collect = (arr) => {
        if (!Array.isArray(arr)) return;
        for (const c of arr) {
          if (!c || !c.id || alive.has(c.id)) continue;
          alive.add(c.id);
          allClips.push(c);
        }
      };
      collect(this.clips);
      if (this._rootCompStash?.clips) collect(this._rootCompStash.clips);
      if (Array.isArray(this.preComps)) {
        for (const pc of this.preComps) collect(pc?.clips);
      }
      for (const [cid, el] of this.clipMediaEls.entries()) {
        if (!alive.has(cid)) {
          // Immediately release Chromium native 4K hardware decoder & DPB buffers (prevents -36861 OOM!)
          try {
            el.pause();
            el.removeAttribute('src');
            el.load();
            el._chiPrewarmed = false;
            el._chiPreseekTarget = null;
          } catch {}
          this.clipMediaEls.delete(cid);
          this.clipSeekMeta.delete(cid);
        } else if (el.tagName === 'VIDEO' && !activeIds.has(cid) && el.preload === 'auto' && el.paused) {
          el.preload = 'metadata';
        }
      }
      for (const c of allClips) {
        if (c.kind === 'audio') {
          this.ensureClipMediaElement(c, false);
        }
      }
    }

    // ========================================================================
    // 5. Track & Clip Editing Operations
    // ========================================================================

    addTrack(kind = 'video') {
      const count = this.tracks.filter((t) => t.kind === kind).length + 1;
      const prefix = kind === 'audio' ? 'A' : (kind === 'adjustment' ? 'FX ' : 'L');
      const trk = {
        id: uid('trk'),
        name: `${prefix}${count}`,
        kind,
        visible: true,
        muted: false,
        solo: false,
        locked: false,
      };
      if (kind === 'audio') {
        this.tracks.push(trk);
      } else {
        // AE-style: new visual & adjustment layers always stack cleanly ABOVE existing layers!
        this.tracks.unshift(trk);
      }
      this.renderTracks();
      return trk;
    }

    deleteTrack(trackId) {
      if (!this.tracks.some((t) => t.id === trackId)) return;
      this.pushUndo('Delete Layer');
      this.tracks = this.tracks.filter((t) => t.id !== trackId);
      const removedClipIds = new Set(this.clips.filter((c) => c.trackId === trackId).map((c) => c.id));
      this.clips = this.clips.filter((c) => c.trackId !== trackId);
      for (const cid of removedClipIds) this.selectedClipIds.delete(cid);
      this.expandedTracks.delete(trackId);
      this.reconcileClipMediaElements();
      this.renderAll();
      this.requestCompRender();
    }

    moveTrack(trackId, dir) {
      const idx = this.tracks.findIndex((t) => t.id === trackId);
      const next = idx + dir;
      if (idx < 0 || next < 0 || next >= this.tracks.length) return;
      this.pushUndo('Reorder Layer');
      const [item] = this.tracks.splice(idx, 1);
      this.tracks.splice(next, 0, item);
      this.renderTracks();
      this.requestCompRender();
    }

    getPrimarySelectedClip() {
      for (const id of this.selectedClipIds) {
        const c = this.clips.find((x) => x.id === id);
        if (c) return c;
      }
      return null;
    }

    selectSingleClip(clipId) {
      this.selectedMediaId = null;
      this.selectedMaskRef = null;
      document.querySelectorAll('.tl-bin-item.selected').forEach((el) => el.classList.remove('selected'));
      this.selectedClipIds = clipId ? new Set([clipId]) : new Set();
      this.renderInspector();
      this.renderFxStrip();
      if (this.fxDrawerOpen) this.renderFxDrawer();
      this.renderTracks();
      this.updateMonitorGizmo();
    }

    selectMaskOnClip(clipId, maskId) {
      const clip = this.clips.find((c) => c.id === clipId);
      if (!clip || !Array.isArray(clip.masks)) {
        this.selectedMaskRef = null;
        return;
      }
      const mIdx = clip.masks.findIndex((m) => m.id === maskId);
      if (mIdx === -1) {
        this.selectedMaskRef = null;
        return;
      }
      this.selectedMediaId = null;
      this.selectedKeyframes.clear();
      this.selectedClipIds = new Set([clip.id]);
      this.selectedMaskRef = { clipId: clip.id, maskId };
      this.selectedMaskIdx = mIdx;
      this._maskPenActiveIdx = mIdx;
      this.renderTracks();
      if (this.fxDrawerOpen && this.fxDrawerTab === 'props') this.renderFxDrawer();
      this.updateMonitorGizmo();
    }

    deleteSelectedMask() {
      const ref = this.selectedMaskRef;
      if (!ref) return false;
      const clip = this.clips.find((c) => c.id === ref.clipId);
      if (!clip || !Array.isArray(clip.masks)) {
        this.selectedMaskRef = null;
        return false;
      }
      const idx = clip.masks.findIndex((m) => m.id === ref.maskId);
      if (idx === -1) {
        this.selectedMaskRef = null;
        return false;
      }
      this.pushUndo();
      clip.masks.splice(idx, 1);
      if (clip.keyframes) {
        const prefix = `msk:${ref.maskId}:`;
        for (const k of Object.keys(clip.keyframes)) {
          if (k.startsWith(prefix)) delete clip.keyframes[k];
        }
      }
      this.selectedMaskRef = null;
      this.selectedMaskIdx = Math.max(0, clip.masks.length - 1);
      this._maskPenActiveIdx = Math.min(this._maskPenActiveIdx ?? 0, clip.masks.length - 1);
      this.renderTracks();
      if (this.fxDrawerOpen && this.fxDrawerTab === 'props') this.renderFxDrawer();
      this.requestCompRender();
      this.updateMonitorGizmo();
      return true;
    }

    selectMediaBinItem(mediaId) {
      this.selectedMediaId = mediaId || null;
      if (this.selectedMediaId) {
        this.selectedClipIds.clear();
        this.selectedMaskRef = null;
        this.selectedKeyframes.clear();
      }
      this.renderMediaBin();
      this.renderTracks();
      this.renderInspector();
      if (this.fxDrawerOpen) this.renderFxDrawer();
      this.updateMonitorGizmo();
    }

    splitClipAt(clipId, splitTime) {
      const idx = this.clips.findIndex((c) => c.id === clipId);
      if (idx === -1) return false;
      const c = this.clips[idx];
      const trk = this.tracks.find((t) => t.id === c.trackId);
      if (trk && trk.locked) return false;

      const localCut = splitTime - c.start;
      if (localCut <= 0.05 || localCut >= c.duration - 0.05) return false;

      const right = deepClone(c);
      right.id = uid('clip');
      right.start = splitTime;
      right.duration = c.duration - localCut;
      right.trimIn = c.trimIn + localCut * (c.speed || 1);
      right.fadeIn = 0;

      const leftKf = defaultKeyframes();
      const rightKf = defaultKeyframes();
      const allProps = new Set([...Object.keys(leftKf), ...Object.keys(c.keyframes || {})]);
      for (const prop of allProps) {
        const list = (c.keyframes && c.keyframes[prop]) || [];
        if (!leftKf[prop]) leftKf[prop] = [];
        if (!rightKf[prop]) rightKf[prop] = [];
        for (const k of list) {
          if (k.t <= localCut) leftKf[prop].push({ ...deepClone(k) });
          else rightKf[prop].push({ ...deepClone(k), id: uid('kf'), t: +(k.t - localCut).toFixed(4) });
        }
      }
      c.keyframes = leftKf;
      right.keyframes = rightKf;
      c.duration = localCut;
      c.fadeOut = 0;

      this.clips.splice(idx + 1, 0, right);
      this.ensureClipMediaElement(right);
      // Warm fallback canvas & seek right half proactively so cutting never flashes black or stutters!
      try {
        const leftMeta = this.clipSeekMeta?.get(c.id);
        if (leftMeta?.lastFrameCanvas) {
          const copyCv = document.createElement('canvas');
          copyCv.width = leftMeta.lastFrameCanvas.width;
          copyCv.height = leftMeta.lastFrameCanvas.height;
          copyCv.getContext('2d')?.drawImage(leftMeta.lastFrameCanvas, 0, 0);
          const rm = this.clipSeekMeta.get(right.id) || { lastSeekMs: 0, lastFrameCanvas: null };
          rm.lastFrameCanvas = copyCv;
          this.clipSeekMeta.set(right.id, rm);
        }
        const rv = this.clipMediaEls?.get(right.id);
        if (rv && rv.readyState >= 1) {
          const rTarget = Math.max(0, Math.min((right.sourceDuration || 3600) - 0.04, right.trimIn || 0));
          if (Math.abs(rv.currentTime - rTarget) > 0.04) rv.currentTime = rTarget;
        }
      } catch {}
      this.selectedClipIds = new Set([right.id]);
      return true;
    }

    splitSelectedAtPlayhead() {
      const targets = this.selectedClipIds.size > 0
        ? [...this.selectedClipIds]
        : this.clips
            .filter((c) => this.playhead > c.start + 0.05 && this.playhead < c.start + c.duration - 0.05)
            .map((c) => c.id);

      let didAny = false;
      this.pushUndo();
      for (const cid of targets) {
        if (this.splitClipAt(cid, this.playhead)) didAny = true;
      }
      if (!didAny) {
        this.undoStack.pop();
        return;
      }
      this.renderAll();
      this.requestCompRender();
    }

    duplicateSelected() {
      if (this.selectedClipIds.size === 0) return;
      this.pushUndo();
      const newSel = new Set();
      for (const cid of [...this.selectedClipIds]) {
        const src = this.clips.find((c) => c.id === cid);
        if (!src) continue;
        const srcTrkIdx = this.tracks.findIndex((t) => t.id === src.trackId);
        const srcTrk = srcTrkIdx >= 0 ? this.tracks[srcTrkIdx] : null;
        // True AE duplication: create a NEW layer/track directly above src at the exact same start time!
        const newTrk = srcTrk
          ? {
              ...deepClone(srcTrk),
              id: uid('trk'),
              solo: false,
            }
          : {
              id: uid('trk'),
              name: src.name || 'Layer',
              kind: src.kind === 'audio' ? 'audio' : (src.kind === 'adjustment' ? 'adjustment' : 'video'),
              visible: true,
              muted: false,
              solo: false,
              locked: false,
            };
        if (srcTrkIdx >= 0) this.tracks.splice(srcTrkIdx, 0, newTrk);
        else this.tracks.unshift(newTrk);

        const clone = deepClone(src);
        clone.id = uid('clip');
        clone.trackId = newTrk.id;
        clone.start = src.start;
        this.clips.push(clone);
        this.ensureClipMediaElement(clone);
        newSel.add(clone.id);
      }
      this.selectedClipIds = newSel;
      this.renderAll();
      this.requestCompRender();
    }

    toggleTimeReverseSelected(targetClip = null) {
      const targets = targetClip ? [targetClip] : this.clips.filter((c) => this.selectedClipIds.has(c.id));
      const valid = targets.filter((c) => c && (c.kind === 'video' || c.kind === 'audio' || c.kind === 'precomp'));
      if (!valid.length) return;
      this.pushUndo();
      for (const c of valid) c.reversed = !c.reversed;
      this.chiEngine?.cancelBackgroundCache?.();
      this.invalidatePrecompCache?.();
      this.syncMediaElementsForTime(this.playhead, this.isPlaying, true);
      this.renderInspector();
      this.renderTracks();
      this.requestCompRender();
      this.showToast(valid[0].reversed ? 'Time-Reverse enabled' : 'Time-Reverse disabled');
    }

    reverseKeyframesSelected(targetClip = null) {
      const targets = targetClip ? [targetClip] : this.clips.filter((c) => this.selectedClipIds.has(c.id));
      if (!targets.length) return;
      this.pushUndo();
      let did = false;
      for (const c of targets) {
        if (!c.keyframes) continue;
        for (const prop of Object.keys(c.keyframes)) {
          const list = c.keyframes[prop];
          if (!Array.isArray(list) || list.length < 2) continue;
          const tMin = list[0].t;
          const tMax = list[list.length - 1].t;
          for (const k of list) {
            k.t = +(tMin + (tMax - k.t)).toFixed(4);
            if (Array.isArray(k.bezier) && k.bezier.length === 4) {
              k.bezier = [+(1 - k.bezier[2]).toFixed(3), +(1 - k.bezier[3]).toFixed(3), +(1 - k.bezier[0]).toFixed(3), +(1 - k.bezier[1]).toFixed(3)];
            }
          }
          list.sort((a, b) => a.t - b.t);
          did = true;
        }
      }
      if (!did) { this.undoStack.pop(); return; }
      this.renderTracks();
      this.requestCompRender();
      this.showToast('Reversed keyframes');
    }

    openTimeStretchModal(clip) {
      if (!clip) return;
      document.getElementById('chi-time-stretch-bg')?.remove();
      const bg = document.createElement('div');
      bg.id = 'chi-time-stretch-bg';
      bg.className = 'tl-modal-backdrop';
      const curSpd = +(clip.speed || 1).toFixed(3);
      const curPct = Math.round(curSpd * 100);
      const curDur = +clip.duration.toFixed(3);
      bg.innerHTML = `
        <div class="tl-modal" style="width:320px;">
          <div class="tl-modal-header"><span>Time Stretch</span><button type="button" class="tl-btn icon" id="cts-x">×</button></div>
          <div class="tl-modal-body" style="display:flex; flex-direction:column; gap:10px;">
            <div class="tl-prop-row">
              <span class="tl-prop-lbl">Speed</span>
              <label class="tl-prop-field"><input id="cts-spd" type="number" min="10" max="800" step="5" value="${curPct}"><span>%</span></label>
            </div>
            <div class="tl-prop-row">
              <span class="tl-prop-lbl">Duration</span>
              <label class="tl-prop-field"><input id="cts-dur" type="number" min="0.05" max="3600" step="0.1" value="${curDur}"><span>s</span></label>
            </div>
            <label class="tl-fx-check-row" style="font-size:11px;">
              <span>Time-Reverse Layer</span>
              <input id="cts-rev" type="checkbox" ${clip.reversed ? 'checked' : ''}>
            </label>
          </div>
          <div class="tl-modal-footer">
            <button type="button" class="tl-btn" id="cts-cancel">Cancel</button>
            <button type="button" class="tl-btn primary" id="cts-ok">Apply</button>
          </div>
        </div>`;
      document.body.appendChild(bg);
      const spdInp = bg.querySelector('#cts-spd');
      const durInp = bg.querySelector('#cts-dur');
      const revInp = bg.querySelector('#cts-rev');
      const baseSrcSpan = curDur * curSpd;
      spdInp.oninput = () => {
        const pct = clamp(parseFloat(spdInp.value) || 100, 10, 800);
        durInp.value = String(+(baseSrcSpan / (pct / 100)).toFixed(3));
      };
      durInp.oninput = () => {
        const d = Math.max(0.05, parseFloat(durInp.value) || curDur);
        spdInp.value = String(Math.round(clamp((baseSrcSpan / d) * 100, 10, 800)));
      };
      const close = () => bg.remove();
      bg.querySelector('#cts-x').onclick = close;
      bg.querySelector('#cts-cancel').onclick = close;
      bg.querySelector('#cts-ok').onclick = () => {
        const newPct = clamp(parseFloat(spdInp.value) || 100, 10, 800);
        const newSpd = +(newPct / 100).toFixed(3);
        const newDur = Math.max(0.05, parseFloat(durInp.value) || +(baseSrcSpan / newSpd).toFixed(3));
        this.pushUndo();
        clip.speed = newSpd;
        clip.duration = newDur;
        clip.reversed = Boolean(revInp.checked);
        this.chiEngine?.cancelBackgroundCache?.();
        this.invalidatePrecompCache?.();
        this.ensureCompFits(clip.start + clip.duration);
        this.syncMediaElementsForTime(this.playhead, this.isPlaying, true);
        this.renderAll();
        this.requestCompRender();
        close();
      };
    }

    copySelected() {
      if (this.selectedClipIds.size === 0) return;
      const items = this.clips.filter((c) => this.selectedClipIds.has(c.id));
      const minStart = Math.min(...items.map((c) => c.start));
      this.clipboard = items.map((c) => ({ ...deepClone(c), _offset: c.start - minStart }));
    }

    cutSelected() {
      if (this.selectedClipIds.size === 0) return;
      this.copySelected();
      this.deleteSelected(false);
    }

    selectAllClips() {
      this.selectedMediaId = null;
      document.querySelectorAll('.tl-bin-item.selected').forEach((el) => el.classList.remove('selected'));
      this.selectedClipIds = new Set(this.clips.map((c) => c.id));
      this.renderInspector();
      this.renderFxStrip();
      if (this.fxDrawerOpen) this.renderFxDrawer();
      this.renderTracks();
    }

    alignClipToPlayhead(side = 'in') {
      if (this.selectedClipIds.size === 0) return;
      this.pushUndo();
      for (const cid of this.selectedClipIds) {
        const c = this.clips.find((x) => x.id === cid);
        if (!c) continue;
        const trk = this.tracks.find((t) => t.id === c.trackId);
        if (trk && trk.locked) continue;
        if (side === 'in') c.start = +this.playhead.toFixed(4);
        else c.start = +(this.playhead - c.duration).toFixed(4);
        this.ensureCompFits(c.start + c.duration);
      }
      this.renderTracks();
      this.requestCompRender();
    }

    trimClipToPlayhead(side = 'in') {
      if (this.selectedClipIds.size === 0) return;
      this.pushUndo();
      let changed = false;
      for (const cid of this.selectedClipIds) {
        const c = this.clips.find((x) => x.id === cid);
        if (!c) continue;
        const trk = this.tracks.find((t) => t.id === c.trackId);
        if (trk && trk.locked) continue;
        const speed = c.speed || 1;
        if (side === 'in') {
          const newStart = clamp(this.playhead, Math.max(0, c.start - c.trimIn / speed), c.start + c.duration - 0.1);
          const delta = newStart - c.start;
          if (Math.abs(delta) > 0.005) {
            c.start = +newStart.toFixed(4);
            c.duration = +(c.duration - delta).toFixed(4);
            c.trimIn = Math.max(0, +(c.trimIn + delta * speed).toFixed(4));
            changed = true;
          }
        } else {
          const maxDur = Math.max(0.1, (c.sourceDuration - c.trimIn) / speed);
          const newDur = clamp(this.playhead - c.start, 0.1, maxDur);
          if (Math.abs(newDur - c.duration) > 0.005) {
            c.duration = +newDur.toFixed(4);
            changed = true;
          }
        }
      }
      if (!changed) {
        this.undoStack.pop();
        return;
      }
      this.renderAll();
      this.requestCompRender();
    }

    jumpToClipEdge(side = 'in') {
      const clip = this.getPrimarySelectedClip();
      if (!clip) return;
      this.pause();
      this.seek(side === 'in' ? clip.start : clip.start + clip.duration);
    }

    pxPerSecToSlider(px) {
      const clamped = clamp(Number(px) || 65, 2, 1200);
      return Math.round((Math.log(clamped / 2) / Math.log(600)) * 1000);
    }

    sliderToPxPerSec(val) {
      const t = clamp((Number(val) || 0) / 1000, 0, 1);
      return +(2 * Math.pow(600, t)).toFixed(2);
    }

    fitTimelineZoom() {
      const scroll = document.getElementById('tl-tracks-scroll');
      const availW = Math.max(400, (scroll ? scroll.clientWidth : 900) - HEADER_W - 40);
      const span = this.getFootageSpan();
      const targetSec = Math.max(5, Math.max(this.comp.duration, span.start + span.duration));
      this.pxPerSec = clamp(+(availW / targetSec).toFixed(2), 2, 1200);
      const sl = document.getElementById('tl-zoom-slider');
      if (sl) sl.value = this.pxPerSecToSlider(this.pxPerSec);
      this.renderTracks();
      this.drawRuler();
    }

    pasteAtPlayhead() {
      if (this.clipboard.length === 0) return;
      this.pushUndo('Paste Layers');
      const newSel = new Set();
      for (const item of this.clipboard) {
        const clone = deepClone(item);
        const offset = clone._offset || 0;
        delete clone._offset;
        clone.id = uid('clip');
        clone.start = Math.max(0, +(this.playhead + offset).toFixed(4));
        if (!this.tracks.some((t) => t.id === clone.trackId)) {
          const newTrk = this.addTrack(clone.kind === 'audio' ? 'audio' : (clone.kind === 'adjustment' ? 'adjustment' : 'video'));
          clone.trackId = newTrk.id;
        }
        this.clips.push(clone);
        this.ensureClipMediaElement(clone);
        this.ensureCompFits(clone.start + clone.duration);
        newSel.add(clone.id);
      }
      this.selectedClipIds = newSel;
      this.renderAll();
      this.requestCompRender();
    }

    deleteSelected(ripple = false) {
      if (this.selectedClipIds.size === 0) return;
      this.pushUndo(ripple ? 'Ripple Delete' : 'Delete Layer');
      const toRemove = this.clips.filter((c) => this.selectedClipIds.has(c.id));
      this.clips = this.clips.filter((c) => !this.selectedClipIds.has(c.id));

      if (ripple) {
        for (const rem of toRemove) {
          for (const c of this.clips) {
            if (c.trackId === rem.trackId && c.start >= rem.start) {
              c.start = Math.max(0, +(c.start - rem.duration).toFixed(4));
            }
          }
        }
      }

      // Clean up layers that have no remaining clips (pure AE layer behavior)
      const usedTrackIds = new Set(this.clips.map((c) => c.trackId));
      this.tracks = this.tracks.filter((t) => {
        if (usedTrackIds.has(t.id)) return true;
        this.expandedTracks.delete(t.id);
        return false;
      });

      this.selectedClipIds.clear();
      this.reconcileClipMediaElements();
      this.renderAll();
      this.requestCompRender();
    }

    findMarkerAtClientX(clientX) {
      const rulerVp = document.getElementById('tl-ruler-viewport');
      const scroll = document.getElementById('tl-tracks-scroll');
      if (!rulerVp || this.markers.length === 0) return null;
      const rect = rulerVp.getBoundingClientRect();
      const scrollLeft = scroll ? scroll.scrollLeft : 0;
      const relX = clientX - rect.left;
      let best = null;
      let bestDist = 11;
      for (const mk of this.markers) {
        const mx = mk.time * this.pxPerSec - scrollLeft;
        const d = Math.abs(mx - relX);
        if (d < bestDist) {
          bestDist = d;
          best = mk;
        }
      }
      return best;
    }

    addMarkerAtPlayhead(timeSec = null) {
      const t = +(timeSec !== null ? Math.max(0, timeSec) : this.playhead).toFixed(3);
      // Pressing M / clicking Mark on an existing marker toggles (deletes) it cleanly
      if (timeSec === null) {
        const existing = this.markers.find((m) => Math.abs(m.time - t) < 0.08);
        if (existing) {
          this.deleteMarker(existing.id);
          return;
        }
      }
      this.pushUndo();
      this.markers.push({
        id: uid('mk'),
        time: t,
        label: `M${this.markers.length + 1}`,
      });
      this.drawRuler();
    }

    deleteMarker(markerId) {
      if (!this.markers.some((m) => m.id === markerId)) return;
      this.pushUndo();
      this.markers = this.markers.filter((m) => m.id !== markerId);
      this.drawRuler();
    }

    clearAllMarkers() {
      if (this.markers.length === 0) return;
      this.pushUndo();
      this.markers = [];
      this.drawRuler();
    }

    newCompFromMedia(media) {
      if (!media) return;
      this.pushUndo();
      this.pause();
      if (media.kind !== 'audio' && media.width > 0 && media.height > 0) {
        this.comp.preset = 'original';
        this.comp.width = Math.max(16, Math.round(media.width));
        this.comp.height = Math.max(16, Math.round(media.height));
      }
      if (media.fps && isFinite(media.fps) && media.fps >= 12 && media.fps <= 120) {
        this.comp.fps = Math.round(media.fps);
      }
      const dur = Math.max(2, Math.ceil(media.duration || 5));
      this.comp.duration = dur;
      this.comp.workIn = 0;
      this.comp.workOut = dur;
      this.tracks = [];
      this.clips = [];
      this.expandedTracks.clear();
      this.selectedKeyframes.clear();
      this.selectedClipIds.clear();
      this.playhead = 0;
      const clip = this.addClipFromMedia(media, null, 0);
      this.updateCompPresetUI();
      this.resizeCompCanvas(false);
      this.renderAll();
      this.requestCompRender();
      return clip;
    }

    removeMediaFromBin(mediaId) {
      if (!mediaId) return;
      this.pushUndo();
      this.mediaBin = this.mediaBin.filter((m) => m.id !== mediaId);
      this.mediaElements.delete(mediaId);
      const removedClips = this.clips.filter((c) => c.mediaId === mediaId);
      const removedIds = new Set(removedClips.map((c) => c.id));
      this.clips = this.clips.filter((c) => c.mediaId !== mediaId);
      for (const cid of removedIds) this.selectedClipIds.delete(cid);
      for (const tok of [...this.selectedKeyframes]) {
        const cid = tok.split('|')[0];
        if (removedIds.has(cid)) this.selectedKeyframes.delete(tok);
      }
      if (this.selectedMediaId === mediaId) this.selectedMediaId = null;
      const usedTrackIds = new Set(this.clips.map((c) => c.trackId));
      this.tracks = this.tracks.filter((t) => {
        if (usedTrackIds.has(t.id)) return true;
        this.expandedTracks.delete(t.id);
        return false;
      });
      this.reconcileClipMediaElements();
      this.renderAll();
      this.requestCompRender();
    }

    // ========================================================================
    // 6. Snapping & Keyframe Helpers
    // ========================================================================

    computeSnap(rawTime, excludeClipId = null) {
      if (!this.snapping) return { time: Math.max(0, rawTime), snapped: false };
      const threshSec = 10 / this.pxPerSec;
      const targets = [0, this.playhead, this.comp.workIn, this.comp.workOut];
      for (const m of this.markers) targets.push(m.time);
      for (const c of this.clips) {
        if (c.id === excludeClipId) continue;
        targets.push(c.start, c.start + c.duration);
      }
      let best = rawTime;
      let bestDist = threshSec;
      let snapped = false;
      for (const t of targets) {
        const d = Math.abs(t - rawTime);
        if (d < bestDist) {
          bestDist = d;
          best = t;
          snapped = true;
        }
      }
      return { time: Math.max(0, best), snapped };
    }

    ensureKeyframeIds(clip) {
      if (!clip || !clip.keyframes) return;
      for (const prop of Object.keys(clip.keyframes)) {
        const list = clip.keyframes[prop];
        if (!Array.isArray(list)) continue;
        for (const k of list) {
          if (!k.id) k.id = uid('kf');
        }
      }
    }

    getClipEffectKeyframeSpecs(clip, fx) {
      if (!clip || !fx || !fx.effectId || fx.effectId === 'none') return [];
      this.ensureEffectEntryDefaults(fx);
      const localT = clamp(this.playhead - clip.start, 0, clip.duration);
      const evalFx = this.evaluateClipEffectAt(clip, fx, localT);
      const specs = [];
      const seenProps = new Set();

      const pushCtrl = (c, fallbackOverride) => {
        if (!isEffectCtrlKeyframeable(c)) return;
        const prop = `fx:${fx.id}:${c.root}:${c.path}`;
        if (seenProps.has(prop)) return;
        seenProps.add(prop);
        const valueType =
          c.type === 'color' ? 'color'
            : (c.type === 'checkbox' ? 'bool'
              : (c.type === 'select' ? 'enum' : 'number'));
        specs.push({
          prop,
          fxId: fx.id,
          root: c.root,
          path: c.path,
          label: c.label,
          valueType,
          min: c.min,
          max: c.max,
          step: c.step ?? 1,
          unit: c.unit || '',
          options: c.options || null,
          numericValue: Boolean(c.numericValue),
          fallback: fallbackOverride !== undefined ? fallbackOverride : c.fallback,
          isPostProcessing: String(c.path || '').startsWith('postProcessing.'),
        });
      };

      const hasActiveKf = (root, pathStr) => (clip.keyframes?.[`fx:${fx.id}:${root}:${pathStr}`]?.length || 0) > 0;

      if (fx.effectId.startsWith('ae_') && window.__chiAeEffects) {
        const meta = window.__chiAeEffects.getEffectMeta(fx.effectId);
        if (meta && Array.isArray(meta.controls)) {
          for (const c of meta.controls) {
            pushCtrl(
              {
                type: c.type,
                root: 'ae',
                path: c.key,
                label: c.label,
                min: c.min ?? 0,
                max: c.max ?? 100,
                step: c.step ?? 1,
                unit: c.unit || '',
                options: c.options || null,
              },
              meta.defaults?.[c.key]
            );
          }
        }
      } else if (fx.effectId.startsWith('am_') && window.__amEngine) {
        const meta = window.__amEngine.getEffectMeta(fx.effectId);
        const evalAmObj = evalFx.effectSettings?.am?.[fx.effectId] || {};
        const seenKeys = new Set();
        if (meta && Array.isArray(meta.controls)) {
          for (const c of meta.controls) {
            seenKeys.add(c.key);
            pushCtrl(
              {
                type: c.type,
                root: 'am',
                path: c.key,
                label: c.label,
                min: c.min ?? 0,
                max: c.max ?? 100,
                step: c.step ?? 1,
                unit: c.unit || '',
                options: c.options || null,
                numericValue: Boolean(c.numericValue),
              },
              meta.defaults?.[c.key]
            );
          }
        }
        const common = [
          { type: 'slider', key: 'coverage', label: 'Coverage', min: 0, max: 100, step: 1, fallback: meta?.defaults?.coverage ?? 100 },
          { type: 'slider', key: 'brightness', label: 'Brightness', min: -100, max: 100, step: 1, fallback: meta?.defaults?.brightness ?? 0 },
          { type: 'slider', key: 'contrast', label: 'Contrast', min: -100, max: 100, step: 1, fallback: meta?.defaults?.contrast ?? 20 },
          { type: 'slider', key: 'saturation', label: 'Saturation', min: 0, max: 200, step: 1, fallback: meta?.defaults?.saturation ?? 100 },
          { type: 'slider', key: 'hue', label: 'Hue', min: -180, max: 180, step: 1, unit: '°', fallback: meta?.defaults?.hue ?? 0 },
          { type: 'checkbox', key: 'invertImage', label: 'Invert', fallback: false },
          { type: 'checkbox', key: 'animated', label: 'Animate', fallback: false },
        ];
        for (const cm of common) {
          if (!seenKeys.has(cm.key)) {
            seenKeys.add(cm.key);
            pushCtrl({ ...cm, root: 'am', path: cm.key }, cm.fallback);
          }
        }
        if (Boolean(evalAmObj.animated) || hasActiveKf('am', 'animSpeed')) {
          pushCtrl({ type: 'slider', root: 'am', path: 'animSpeed', label: 'Cycle (ms)', min: 400, max: 10000, step: 100, fallback: 3000 });
        }
        if (Boolean(evalAmObj.animated) || hasActiveKf('am', 'animIntensity')) {
          pushCtrl({ type: 'slider', root: 'am', path: 'animIntensity', label: 'Intensity', min: 0, max: 100, step: 1, fallback: 60 });
        }
        for (const c of getPostProcessingSection(evalFx).controls) pushCtrl(c);
      } else {
        const procSec = getProcessingSection(fx.effectId);
        const sections = [
          ...getCoreEffectSections(fx.effectId, evalFx),
          ...(procSec ? [procSec] : []),
          getPostProcessingSection(evalFx),
        ].filter(Boolean);
        for (const sec of sections) {
          for (const c of (sec.controls || [])) pushCtrl(c);
        }
      }

      // Preserve any animated conditional effect property (e.g. fgColor or bloom.intensity when parent toggle is OFF at current frame)
      const prefix = `fx:${fx.id}:`;
      if (clip.keyframes) {
        for (const k of Object.keys(clip.keyframes)) {
          if (!k.startsWith(prefix) || seenProps.has(k) || !clip.keyframes[k]?.length) continue;
          const rest = k.slice(prefix.length);
          const sep = rest.indexOf(':');
          if (sep === -1) continue;
          const root = rest.slice(0, sep);
          const pathStr = rest.slice(sep + 1);
          const sampleVal = clip.keyframes[k][0]?.v;
          const vType =
            typeof sampleVal === 'boolean' ? 'bool'
              : (isHexColor(sampleVal) ? 'color'
                : (typeof sampleVal === 'string' ? 'enum' : 'number'));
          const pretty = pathStr
            .replace(/^postProcessing\./, '')
            .split('.')
            .map((seg) => seg.replace(/([A-Z])/g, ' $1').replace(/^./, (ch) => ch.toUpperCase()))
            .join(' ');
          seenProps.add(k);
          specs.push({
            prop: k,
            fxId: fx.id,
            root,
            path: pathStr,
            label: pretty,
            valueType: vType,
            step: vType === 'number' ? 0.1 : 1,
            unit: '',
            options: null,
            numericValue: false,
            isPostProcessing: pathStr.startsWith('postProcessing.'),
          });
        }
      }

      return specs;
    }

    getClipEffectSliderSpecs(clip, fx) {
      return this.getClipEffectKeyframeSpecs(clip, fx);
    }

    getPropSpec(clip, prop) {
      if (!clip || !prop) return null;
      if (prop.startsWith('msk:')) {
        const parts = prop.split(':');
        const key = parts[2] || '';
        if (key === 'feather') return { prop, label: 'Mask Feather', valueType: 'number', min: 0, max: 300, step: 1 };
        if (key === 'opacity') return { prop, label: 'Mask Opacity', valueType: 'number', min: 0, max: 100, step: 1 };
        if (key === 'expansion') return { prop, label: 'Mask Expansion', valueType: 'number', min: -300, max: 300, step: 1 };
        return { prop, valueType: 'number', step: 1 };
      }
      if (prop.startsWith('txt:')) {
        return getTextKeyframeSpecs(clip).find((s) => s.prop === prop) || null;
      }
      if (!prop.startsWith('fx:')) {
        return { prop, valueType: 'number', step: 1 };
      }
      const parts = prop.split(':');
      const fxId = parts[1];
      const fx = (clip.effects || []).find((f) => f.id === fxId);
      if (!fx) return null;
      return this.getClipEffectKeyframeSpecs(clip, fx).find((s) => s.prop === prop) || null;
    }

    isHoldProp(clip, prop) {
      if (!prop || (!prop.startsWith('fx:') && !prop.startsWith('txt:'))) return false;
      const spec = this.getPropSpec(clip, prop);
      return Boolean(spec && (spec.valueType === 'bool' || spec.valueType === 'enum'));
    }

    getPropBaseValue(clip, prop) {
      if (!clip) return 0;
      if (prop.startsWith('msk:')) {
        const parts = prop.split(':');
        const mId = parts[1];
        const key = parts[2];
        const m = (clip.masks || []).find((x) => x.id === mId);
        if (!m) return key === 'opacity' ? 100 : 0;
        if (key === 'opacity') return Number(m.opacity ?? 100);
        return Number(m[key] ?? 0);
      }
      if (prop.startsWith('sld:')) {
        const key = prop.slice(4);
        const sp = clip.solidProps || { color: '#2563eb', width: this.comp.width, height: this.comp.height };
        return sp[key] !== undefined ? sp[key] : (key === 'color' ? '#2563eb' : 0);
      }
      if (prop.startsWith('txt:')) {
        const key = prop.slice(4);
        const def = defaultTextProps();
        const tp = clip.textProps || def;
        return tp[key] !== undefined ? tp[key] : def[key];
      }
      if (!prop.startsWith('fx:')) {
        if (prop === 'volume') return Math.round((clip.volume ?? 1) * 100);
        if (prop === 'scaleX' || prop === 'scaleY' || prop === 'scaleZ') {
          return Number(clip.transform?.[prop] ?? clip.transform?.scale ?? 100);
        }
        return Number(clip.transform?.[prop] ?? 0);
      }
      const parts = prop.split(':');
      const fxId = parts[1];
      const root = parts[2];
      const pathStr = parts.slice(3).join(':');
      const fx = (clip.effects || []).find((f) => f.id === fxId);
      if (!fx) return 0;
      this.ensureEffectEntryDefaults(fx);
      if (root === 'ae') {
        const aeObj = fx.effectSettings?.ae?.[fx.effectId] || {};
        if (aeObj[pathStr] !== undefined) return aeObj[pathStr];
        const meta = window.__chiAeEffects?.getEffectMeta(fx.effectId);
        return meta?.defaults?.[pathStr] !== undefined ? meta.defaults[pathStr] : 0;
      }
      if (root === 'am') {
        const amObj = fx.effectSettings?.am?.[fx.effectId] || {};
        if (amObj[pathStr] !== undefined) return amObj[pathStr];
        const meta = window.__amEngine?.getEffectMeta(fx.effectId);
        if (meta?.defaults?.[pathStr] !== undefined) return meta.defaults[pathStr];
        const amCommonDef = { coverage: 100, brightness: 0, contrast: 20, saturation: 100, hue: 0, invertImage: false, animated: false, animSpeed: 3000, animIntensity: 60 };
        return amCommonDef[pathStr] !== undefined ? amCommonDef[pathStr] : 0;
      }
      if (root === 'effect') return getDeep(fx.effectSettings[fx.effectId], pathStr, 0);
      return getDeep(fx.settings, pathStr, 0);
    }

    setPropBaseValue(clip, prop, val) {
      if (!clip) return;
      if (prop.startsWith('msk:')) {
        const parts = prop.split(':');
        const mId = parts[1];
        const key = parts[2];
        const m = (clip.masks || []).find((x) => x.id === mId);
        if (m && key) {
          if (key === 'feather') m.feather = clamp(Number(val) || 0, 0, 300);
          else if (key === 'opacity') m.opacity = clamp(Number(val) || 0, 0, 100);
          else if (key === 'expansion') m.expansion = clamp(Number(val) || 0, -300, 300);
          else m[key] = val;
        }
        return;
      }
      if (prop.startsWith('sld:')) {
        const key = prop.slice(4);
        if (!clip.solidProps) clip.solidProps = { color: '#2563eb', width: this.comp.width, height: this.comp.height };
        clip.solidProps[key] = val;
        return;
      }
      if (prop.startsWith('txt:')) {
        const key = prop.slice(4);
        if (!clip.textProps) clip.textProps = defaultTextProps();
        clip.textProps[key] = val;
        return;
      }
      if (!prop.startsWith('fx:')) {
        if (prop === 'volume') {
          clip.volume = clamp(Number(val) / 100, 0, 2);
          return;
        }
        clip.transform[prop] = val;
        return;
      }
      const parts = prop.split(':');
      const fxId = parts[1];
      const root = parts[2];
      const pathStr = parts.slice(3).join(':');
      const fx = (clip.effects || []).find((f) => f.id === fxId);
      if (!fx) return;
      this.ensureEffectEntryDefaults(fx);
      if (root === 'ae') {
        fx.effectSettings.ae = fx.effectSettings.ae || {};
        fx.effectSettings.ae[fx.effectId] = fx.effectSettings.ae[fx.effectId] || {};
        fx.effectSettings.ae[fx.effectId][pathStr] = val;
      } else if (root === 'am') {
        fx.effectSettings.am[fx.effectId][pathStr] = val;
        window.__amEngine?.notifyInteraction?.();
      } else if (root === 'effect') {
        setDeep(fx.effectSettings[fx.effectId], pathStr, val);
      } else {
        setDeep(fx.settings, pathStr, val);
        if (pathStr === 'color.colorMode') {
          fx.settings.color.useOriginal = val === 'original';
        }
      }
    }

    evaluateClipEffectAt(clip, fx, localT) {
      if (!clip || !clip.keyframes || !fx) return fx;
      const prefix = `fx:${fx.id}:`;
      let activeKeys = null;
      for (const k in clip.keyframes) {
        if (k.startsWith(prefix) && clip.keyframes[k]?.length > 0) {
          if (!activeKeys) activeKeys = [];
          activeKeys.push(k);
        }
      }
      if (!activeKeys) return fx;

      this.ensureEffectEntryDefaults(fx);
      // Fast shallow-branch copy: clones ONLY the branches touched by active keyframes (zero deepClone per frame!)
      const evalFx = { ...fx };
      let clonedSettings = null;
      const clonedSettingsSub = new Set();
      const clonedPPSub = new Set();
      let clonedEffSettings = null;
      let clonedEffObj = null;
      let clonedAmMap = null;
      let clonedAmObj = null;
      let clonedAeMap = null;
      let clonedAeObj = null;

      const ensureSettingsBranch = (secKey) => {
        if (!clonedSettings) {
          clonedSettings = { ...fx.settings };
          evalFx.settings = clonedSettings;
        }
        if (!clonedSettingsSub.has(secKey)) {
          clonedSettings[secKey] = { ...(fx.settings[secKey] || {}) };
          clonedSettingsSub.add(secKey);
        }
        return clonedSettings[secKey];
      };

      for (let i = 0; i < activeKeys.length; i++) {
        const k = activeKeys[i];
        const rest = k.slice(prefix.length);
        const sep = rest.indexOf(':');
        if (sep === -1) continue;
        const root = rest.slice(0, sep);
        const pathStr = rest.slice(sep + 1);
        const baseVal = this.getPropBaseValue(clip, k);
        const val = evalKeyframed(baseVal, clip.keyframes[k], localT);

        if (root === 'ae') {
          if (!clonedEffSettings) {
            clonedEffSettings = { ...fx.effectSettings };
            evalFx.effectSettings = clonedEffSettings;
          }
          if (!clonedAeMap) {
            clonedAeMap = { ...(fx.effectSettings.ae || {}) };
            clonedEffSettings.ae = clonedAeMap;
          }
          if (!clonedAeObj) {
            clonedAeObj = { ...(fx.effectSettings.ae?.[fx.effectId] || {}) };
            clonedAeMap[fx.effectId] = clonedAeObj;
          }
          clonedAeObj[pathStr] = val;
        } else if (root === 'am') {
          if (!clonedEffSettings) {
            clonedEffSettings = { ...fx.effectSettings };
            evalFx.effectSettings = clonedEffSettings;
          }
          if (!clonedAmMap) {
            clonedAmMap = { ...(fx.effectSettings.am || {}) };
            clonedEffSettings.am = clonedAmMap;
          }
          if (!clonedAmObj) {
            clonedAmObj = { ...(fx.effectSettings.am?.[fx.effectId] || {}) };
            clonedAmMap[fx.effectId] = clonedAmObj;
          }
          clonedAmObj[pathStr] = val;
        } else if (root === 'effect') {
          if (!clonedEffSettings) {
            clonedEffSettings = { ...fx.effectSettings };
            evalFx.effectSettings = clonedEffSettings;
          }
          if (!clonedEffObj) {
            clonedEffObj = { ...(fx.effectSettings[fx.effectId] || {}) };
            clonedEffSettings[fx.effectId] = clonedEffObj;
          }
          const dot = pathStr.indexOf('.');
          if (dot === -1) {
            clonedEffObj[pathStr] = val;
          } else {
            const sub = pathStr.slice(0, dot);
            const leaf = pathStr.slice(dot + 1);
            clonedEffObj[sub] = { ...(clonedEffObj[sub] || {}) };
            setDeep(clonedEffObj[sub], leaf, val);
          }
        } else {
          const parts = pathStr.split('.');
          if (parts[0] === 'postProcessing' && parts.length >= 3) {
            const pp = ensureSettingsBranch('postProcessing');
            const ppKey = parts[1];
            if (!clonedPPSub.has(ppKey)) {
              pp[ppKey] = { ...(pp[ppKey] || {}) };
              clonedPPSub.add(ppKey);
            }
            setDeep(pp[ppKey], parts.slice(2).join('.'), val);
          } else if (parts.length >= 2) {
            const sec = ensureSettingsBranch(parts[0]);
            setDeep(sec, parts.slice(1).join('.'), val);
            if (pathStr === 'color.colorMode') {
              sec.useOriginal = val === 'original';
            }
          } else {
            if (!clonedSettings) {
              clonedSettings = { ...fx.settings };
              evalFx.settings = clonedSettings;
            }
            clonedSettings[pathStr] = val;
          }
        }
      }
      return evalFx;
    }

    makeNewKeyframe(localT, val, forceHold = false) {
      const isDiscrete = forceHold || typeof val === 'boolean' || (typeof val === 'string' && !isHexColor(val));
      const isHold = isDiscrete || this.flowMode === 'hold';
      return {
        id: uid('kf'),
        t: localT,
        v: val,
        ease: isHold ? 'hold' : (this.flowMode === 'linear' ? 'linear' : 'bezier'),
        bezier: isHold ? [0, 0, 1, 1] : [...this.flowBezier],
        kfType: isHold ? 'hold' : 'linear',
        inType: isHold ? 'hold' : 'linear',
        outType: isHold ? 'hold' : 'linear',
      };
    }

    isClip3D(clip) {
      return Boolean(clip && (clip.is3D || clip.kind === 'model3d' || clip.kind === 'camera' || clip.kind === 'light'));
    }

    expandPropGroup(clip, prop) {
      if (prop === 'pos') return this.isClip3D(clip) ? ['x', 'y', 'z'] : ['x', 'y'];
      if (prop === 'rot3d') return ['rotX', 'rotY', 'rotation'];
      return [prop];
    }

    syncFlowFromSelectedKeyframes() {
      const refs = this.getSelectedKeyframeRefs();
      if (refs.length > 0 && refs[0]?.kf) {
        const ref = refs[0];
        let srcKf = ref.kf;
        const list = ref.clip?.keyframes?.[ref.prop];
        if (Array.isArray(list) && list.length >= 2) {
          const idx = list.indexOf(ref.kf);
          if (idx === list.length - 1 && idx > 0) srcKf = list[idx - 1];
        }
        const c = getKeyframeCurve(srcKf);
        this.flowMode = c.mode;
        this.flowBezier = [...c.bezier];
      }
    }

    toggleSeparateDimensions(clip, group) {
      if (!clip) return;
      this.pushUndo();
      if (!clip.transform) clip.transform = defaultTransform();
      if (!clip.keyframes) clip.keyframes = defaultKeyframes();
      this.ensureKeyframeIds(clip);
      const is3d = this.isClip3D(clip);

      const syncPairedGroup = (keys) => {
        const allT = [];
        for (const key of keys) {
          const list = clip.keyframes[key] || (clip.keyframes[key] = []);
          for (const k of list) {
            if (!allT.some((t) => Math.abs(t - k.t) < 0.02)) allT.push(k.t);
          }
        }
        allT.sort((a, b) => a - b);
        for (const t of allT) {
          let rep = null;
          for (const key of keys) {
            const m = (clip.keyframes[key] || []).find((k) => Math.abs(k.t - t) < 0.02);
            if (m) { rep = m; break; }
          }
          for (const key of keys) {
            const list = clip.keyframes[key] || (clip.keyframes[key] = []);
            if (!list.some((k) => Math.abs(k.t - t) < 0.02)) {
              const v = evalKeyframed(this.getPropBaseValue(clip, key), list, t);
              list.push({ id: uid('kf'), t, v, ease: rep?.ease || 'bezier', bezier: rep?.bezier ? [...rep.bezier] : [...this.flowBezier] });
              list.sort((a, b) => a.t - b.t);
            }
          }
        }
      };

      if (group === 'pos') {
        const next = !clip.separatePosition;
        clip.separatePosition = next;
        if (!next) syncPairedGroup(is3d ? ['x', 'y', 'z'] : ['x', 'y']);
      } else if (group === 'rot') {
        const next = !clip.separateRotation;
        clip.separateRotation = next;
        if (!next) syncPairedGroup(['rotX', 'rotY', 'rotation']);
      } else if (group === 'scale') {
        const next = !clip.separateScale;
        clip.separateScale = next;
        if (next) {
          const baseS = clip.transform.scale ?? 100;
          clip.transform.scaleX = baseS;
          clip.transform.scaleY = baseS;
          if (is3d) clip.transform.scaleZ = baseS;
          const ks = clip.keyframes.scale || [];
          if (ks.length > 0 && !(clip.keyframes.scaleX?.length) && !(clip.keyframes.scaleY?.length)) {
            clip.keyframes.scaleX = ks.map((k) => ({ ...deepClone(k), id: uid('kf') }));
            clip.keyframes.scaleY = ks.map((k) => ({ ...deepClone(k), id: uid('kf') }));
            if (is3d) clip.keyframes.scaleZ = ks.map((k) => ({ ...deepClone(k), id: uid('kf') }));
          }
        } else {
          const baseX = clip.transform.scaleX ?? clip.transform.scale ?? 100;
          clip.transform.scale = baseX;
          const ksx = clip.keyframes.scaleX || [];
          if (ksx.length > 0) {
            clip.keyframes.scale = ksx.map((k) => ({ ...deepClone(k), id: uid('kf') }));
          }
          clip.keyframes.scaleX = [];
          clip.keyframes.scaleY = [];
          clip.keyframes.scaleZ = [];
        }
      }

      this.renderTracks();
      if (this.fxDrawerOpen) this.renderFxDrawer();
      this.requestCompRender();
    }

    toggleStopwatch(clip, prop) {
      if (!clip) return;
      this.pushUndo();
      if (!clip.keyframes) clip.keyframes = defaultKeyframes();
      const props = this.expandPropGroup(clip, prop);
      const anyArmed = props.some((p) => (clip.keyframes[p]?.length || 0) > 0);
      const localT = clamp(+(this.playhead - clip.start).toFixed(3), 0, clip.duration);

      if (anyArmed) {
        for (const p of props) {
          const list = clip.keyframes[p] || [];
          if (list.length > 0) {
            const curVal = evalKeyframed(this.getPropBaseValue(clip, p), list, localT);
            this.setPropBaseValue(clip, p, curVal);
            clip.keyframes[p] = [];
          }
          for (const sk of [...this.selectedKeyframes]) {
            if (sk.startsWith(`${clip.id}|${p}|`)) this.selectedKeyframes.delete(sk);
          }
        }
      } else {
        const nextSel = new Set();
        for (const p of props) {
          const list = clip.keyframes[p] || (clip.keyframes[p] = []);
          const val = this.getPropBaseValue(clip, p);
          const kf = this.makeNewKeyframe(localT, val, this.isHoldProp(clip, p));
          list.push(kf);
          nextSel.add(`${clip.id}|${p}|${kf.id}`);
        }
        this.selectedKeyframes = nextSel;
      }
      this.renderTracks();
      if (this.fxDrawerOpen) this.renderFxDrawer();
      this.requestCompRender();
    }

    toggleKeyframe(clip, prop) {
      if (!clip) return;
      this.pushUndo();
      if (!clip.keyframes) clip.keyframes = defaultKeyframes();
      this.ensureKeyframeIds(clip);
      const props = this.expandPropGroup(clip, prop);
      const localT = clamp(+(this.playhead - clip.start).toFixed(3), 0, clip.duration);
      const hasAtPlayhead = props.some((p) => (clip.keyframes[p] || []).some((k) => Math.abs(k.t - localT) < 0.04));

      if (hasAtPlayhead) {
        for (const p of props) {
          const list = clip.keyframes[p] || [];
          const idx = list.findIndex((k) => Math.abs(k.t - localT) < 0.04);
          if (idx !== -1) {
            const rem = list.splice(idx, 1)[0];
            if (rem) this.selectedKeyframes.delete(`${clip.id}|${p}|${rem.id}`);
          }
        }
      } else {
        const nextSel = new Set();
        for (const p of props) {
          const list = clip.keyframes[p] || (clip.keyframes[p] = []);
          const val = evalKeyframed(this.getPropBaseValue(clip, p), list, localT);
          const kf = this.makeNewKeyframe(localT, val, this.isHoldProp(clip, p));
          list.push(kf);
          list.sort((a, b) => a.t - b.t);
          nextSel.add(`${clip.id}|${p}|${kf.id}`);
        }
        this.selectedKeyframes = nextSel;
      }
      this.renderInspector();
      this.renderTracks();
      if (this.fxDrawerOpen) this.renderFxDrawer();
      this.requestCompRender();
    }

    jumpPropertyKeyframe(clip, prop, dir) {
      if (!clip || !clip.keyframes) return;
      const groupProps = this.expandPropGroup(clip, prop);
      const times = [...new Set(groupProps.flatMap((p) => (clip.keyframes[p] || []).map((k) => k.t)))].sort((a, b) => a - b);
      if (times.length === 0) return;
      const localT = this.playhead - clip.start;
      let targetT = null;
      if (dir < 0) {
        for (let i = times.length - 1; i >= 0; i--) {
          if (times[i] < localT - 0.015) { targetT = times[i]; break; }
        }
      } else {
        for (let i = 0; i < times.length; i++) {
          if (times[i] > localT + 0.015) { targetT = times[i]; break; }
        }
      }
      if (targetT !== null) {
        this.pause();
        this.seek(clip.start + targetT);
      }
    }

    setClipPropValue(clip, prop, val) {
      if (!clip) return;
      this.setPropBaseValue(clip, prop, val);
      const list = clip.keyframes?.[prop];
      const is3d = this.isClip3D(clip);
      const posProps = is3d ? ['x', 'y', 'z'] : ['x', 'y'];
      const rotProps = ['rotX', 'rotY', 'rotation'];
      const combinedPosArmed = !clip.separatePosition && posProps.includes(prop) && posProps.some((p) => (clip.keyframes?.[p]?.length || 0) > 0);
      const combinedRotArmed = is3d && !clip.separateRotation && rotProps.includes(prop) && rotProps.some((p) => (clip.keyframes?.[p]?.length || 0) > 0);
      let insertedNew = false;

      if ((list && list.length > 0) || combinedPosArmed || combinedRotArmed) {
        this.ensureKeyframeIds(clip);
        const localT = clamp(+(this.playhead - clip.start).toFixed(3), 0, clip.duration);
        const targetList = clip.keyframes[prop] || (clip.keyframes[prop] = []);
        const existing = targetList.find((k) => Math.abs(k.t - localT) < 0.04);
        if (existing) {
          existing.v = val;
        } else {
          const kf = this.makeNewKeyframe(localT, val, this.isHoldProp(clip, prop));
          targetList.push(kf);
          targetList.sort((a, b) => a.t - b.t);
          this.selectedKeyframes = new Set([`${clip.id}|${prop}|${kf.id}`]);
          insertedNew = true;
        }
        const pairSiblings = combinedPosArmed ? posProps : (combinedRotArmed ? rotProps : []);
        for (const other of pairSiblings) {
          if (other === prop) continue;
          const oList = clip.keyframes[other] || (clip.keyframes[other] = []);
          if (!oList.some((k) => Math.abs(k.t - localT) < 0.04)) {
            const oVal = evalKeyframed(this.getPropBaseValue(clip, other), oList, localT);
            const okf = this.makeNewKeyframe(localT, oVal, false);
            oList.push(okf);
            oList.sort((a, b) => a.t - b.t);
            this.selectedKeyframes.add(`${clip.id}|${other}|${okf.id}`);
            insertedNew = true;
          }
        }
        if (insertedNew) {
          const ae = document.activeElement;
          const focusClip = ae?.classList?.contains('tl-sub-val') ? ae.dataset.subClip : null;
          const focusProp = ae?.classList?.contains('tl-sub-val') ? ae.dataset.subProp : null;
          const focusRaw = focusClip ? ae.value : null;
          this.renderTracks();
          if (focusClip && focusProp) {
            const restored = document.querySelector(`#tl-tracks-list .tl-sub-val[data-sub-clip="${CSS.escape(focusClip)}"][data-sub-prop="${CSS.escape(focusProp)}"]`);
            if (restored) {
              restored._skipAutoSelect = true;
              restored.focus();
              restored.value = '';
              restored.value = focusRaw;
            }
          }
        }
      }
      if (prop === 'volume') {
        this.refreshAudioWaveRow(clip);
        this.syncMediaElementsForTime(this.playhead, this.isPlaying);
      }
      this.requestCompRender();
    }

    setClipTransformProp(clip, prop, val) {
      this.setClipPropValue(clip, prop, val);
    }

    getSelectedKeyframeRefs() {
      const refs = [];
      for (const token of this.selectedKeyframes) {
        const sep1 = token.indexOf('|');
        const sep2 = token.lastIndexOf('|');
        if (sep1 === -1 || sep2 <= sep1) continue;
        const clipId = token.slice(0, sep1);
        const prop = token.slice(sep1 + 1, sep2);
        const kfId = token.slice(sep2 + 1);
        const clip = this.clips.find((c) => c.id === clipId);
        if (!clip || !clip.keyframes || !clip.keyframes[prop]) continue;
        const idx = clip.keyframes[prop].findIndex((k) => k.id === kfId);
        if (idx !== -1) refs.push({ token, clip, prop, kf: clip.keyframes[prop][idx], idx });
      }
      return refs;
    }

    applyCurveToSelectedKeyframes(mode = this.flowMode || 'bezier', bezier = this.flowBezier || [0.33, 0, 0.67, 1], recordUndo = true) {
      this.flowMode = mode;
      const b = Array.isArray(bezier) && bezier.length >= 4 ? bezier : (this.flowBezier || [0.33, 0, 0.67, 1]);
      this.flowBezier = [
        +clamp(b[0], 0, 1).toFixed(3),
        +clamp(b[1], -0.75, 1.75).toFixed(3),
        +clamp(b[2], 0, 1).toFixed(3),
        +clamp(b[3], -0.75, 1.75).toFixed(3),
      ];
      const refs = this.getSelectedKeyframeRefs();
      if (refs.length === 0) return 0;
      if (recordUndo) this.pushUndo();
      // Collect actual target keyframes: if user selected ONLY the final keyframe of a property,
      // ease its incoming segment (idx - 1) too so Flow / F9 always affects the visible curve!
      const applied = new Set();
      const applyToKf = (clip, prop, kf) => {
        if (!kf || applied.has(kf)) return;
        applied.add(kf);
        if (this.isHoldProp(clip, prop)) {
          kf.ease = 'hold';
          kf.bezier = [0, 0, 1, 1];
        } else {
          kf.ease = mode === 'hold' ? 'hold' : (mode === 'linear' ? 'linear' : 'bezier');
          kf.bezier = [...this.flowBezier];
        }
      };
      for (const r of refs) {
        const list = r.clip.keyframes?.[r.prop] || [];
        const idx = list.indexOf(r.kf);
        if (idx === list.length - 1 && idx > 0) {
          const prevTok = `${r.clip.id}|${r.prop}|${list[idx - 1].id}`;
          if (!this.selectedKeyframes.has(prevTok)) {
            applyToKf(r.clip, r.prop, list[idx - 1]);
          }
        }
        applyToKf(r.clip, r.prop, r.kf);
      }
      this.renderTracks();
      if (this.aeGraph?.open) this.aeGraph.render();
      if (!window.__chiFlowDragging) this.refreshFlowGraphPanel?.();
      this.requestCompRender();
      return applied.size;
    }

    deleteSelectedKeyframes() {
      const refs = this.getSelectedKeyframeRefs();
      if (refs.length === 0) return false;
      this.pushUndo();
      const byBucket = new Map();
      for (const r of refs) {
        const bk = `${r.clip.id}|${r.prop}`;
        if (!byBucket.has(bk)) byBucket.set(bk, new Set());
        byBucket.get(bk).add(r.kf.id);
      }
      for (const [bk, ids] of byBucket.entries()) {
        const [cid, prop] = bk.split('|');
        const clip = this.clips.find((c) => c.id === cid);
        if (clip && clip.keyframes && clip.keyframes[prop]) {
          clip.keyframes[prop] = clip.keyframes[prop].filter((k) => !ids.has(k.id));
        }
      }
      this.selectedKeyframes.clear();
      this.renderTracks();
      if (this.fxDrawerOpen) this.renderFxDrawer();
      this.requestCompRender();
      return true;
    }

    copySelectedKeyframes() {
      const refs = this.getSelectedKeyframeRefs();
      if (refs.length === 0) return false;
      const minT = Math.min(...refs.map((r) => r.clip.start + r.kf.t));
      this.kfClipboard = refs.map((r) => ({
        clipId: r.clip.id,
        prop: r.prop,
        offset: +(r.clip.start + r.kf.t - minT).toFixed(4),
        v: r.kf.v,
        ease: r.kf.ease,
        bezier: r.kf.bezier ? [...r.kf.bezier] : null,
      }));
      return true;
    }

    pasteKeyframesAtPlayhead() {
      if (!this.kfClipboard || this.kfClipboard.length === 0) return false;
      this.pushUndo();
      const newSel = new Set();
      const fallbackClip = this.getPrimarySelectedClip();
      for (const item of this.kfClipboard) {
        const clip = this.clips.find((c) => c.id === item.clipId) || fallbackClip;
        if (!clip) continue;
        if (!clip.keyframes) clip.keyframes = defaultKeyframes();
        const list = clip.keyframes[item.prop] || (clip.keyframes[item.prop] = []);
        const localT = clamp(+(this.playhead + item.offset - clip.start).toFixed(3), 0, clip.duration);
        const existingIdx = list.findIndex((k) => Math.abs(k.t - localT) < 0.02);
        const kf = {
          id: uid('kf'),
          t: localT,
          v: item.v,
          ease: item.ease || 'bezier',
          bezier: item.bezier ? [...item.bezier] : [...this.flowBezier],
        };
        if (existingIdx !== -1) list[existingIdx] = kf;
        else list.push(kf);
        list.sort((a, b) => a.t - b.t);
        newSel.add(`${clip.id}|${item.prop}|${kf.id}`);
      }
      this.selectedKeyframes = newSel;
      this.renderTracks();
      if (this.fxDrawerOpen) this.renderFxDrawer();
      this.requestCompRender();
      return true;
    }

    toggleLayerPropertyShortcut(mode, additive = false) {
      if (mode === 'animated' && !additive) {
        // AE exact `U` behavior: toggle animated/expression properties on selected layers (or all layers if none selected)!
        let targets = [...this.selectedClipIds]
          .map((id) => this.clips.find((c) => c.id === id))
          .filter(Boolean);
        if (targets.length === 0) targets = [...this.clips];
        if (targets.length === 0) return;

        const anyOpenAnimated = targets.some((c) => {
          const st = this.expandedTracks.get(c.trackId);
          return st && st.open && st.filter === 'animated';
        });

        if (anyOpenAnimated) {
          for (const c of targets) {
            const st = this.expandedTracks.get(c.trackId);
            if (st) st.open = false;
          }
        } else {
          for (const c of targets) {
            const hasAnyKf = Boolean(c.keyframes && Object.values(c.keyframes).some((arr) => Array.isArray(arr) && arr.length > 0));
            const hasAnyEx = Boolean(c.expressions && Object.values(c.expressions).some((ex) => ex && ex.enabled && ex.code && ex.code.trim()));
            if (hasAnyKf || hasAnyEx || targets.length === 1) {
              this.expandedTracks.set(c.trackId, { open: true, filter: 'animated', filters: ['animated'], groups: { transform: true, effects: true, text: true } });
            }
          }
        }
        this.renderTracks();
        return;
      }

      const clip = this.getPrimarySelectedClip() || this.getPrimaryFootageClip();
      if (!clip || clip.kind === 'audio') return;
      if (!this.selectedClipIds.has(clip.id)) this.selectSingleClip(clip.id);
      const cur = this.expandedTracks.get(clip.trackId);
      if (cur && cur.open && !additive && cur.filter === mode) {
        // Pressing same key again collapses (classic AE behavior!)
        cur.open = false;
      } else if (cur && cur.open && additive) {
        const set = new Set(Array.isArray(cur.filters) ? cur.filters : (cur.filter === 'all' ? ['pos', 'scale', 'rot', 'opacity', 'effects'] : [cur.filter]));
        if (set.has(mode)) set.delete(mode);
        else set.add(mode);
        if (set.size === 0) cur.open = false;
        else { cur.filter = 'multi'; cur.filters = [...set]; }
      } else {
        this.expandedTracks.set(clip.trackId, { open: true, filter: mode, filters: [mode], groups: { transform: true, effects: true } });
      }
      this.renderTracks();
    }

    // ========================================================================
    // 7. GPU-Accelerated Multi-Track Compositor Engine (Glitch-Free!)
    // ========================================================================

    getRenderDims(isExport = false) {
      const scale = isExport ? 1.0 : this.previewScale;
      const w = Math.max(64, Math.round(this.comp.width * scale));
      const h = Math.max(64, Math.round(this.comp.height * scale));
      return { w, h, scale };
    }

    resizeCompCanvas(isExport = false) {
      if (!this.compCanvas) return;
      const { w, h, scale } = this.getRenderDims(isExport);
      const dimChanged = (this.compCanvas.width !== w || this.compCanvas.height !== h);
      if (dimChanged) {
        this.compCanvas.width = w;
        this.compCanvas.height = h;
        this.trimScratchCanvases();
      }
      if (this._isBgCachingRender) return;
      const sig = `${w}x${h}|${this.comp.width}x${this.comp.height}|${this.comp.fps}|${scale}`;
      if (dimChanged || this._lastResizeSig !== sig) {
        this._lastResizeSig = sig;
        this.applyMonitorTransform();
      }
    }

    trimScratchCanvases() {
      const shrink = (c) => { if (c && (c.width > 1 || c.height > 1)) { c.width = 1; c.height = 1; } };
      shrink(this._adjShapeMaskCanvas);
      shrink(this._adjOutCanvas);
      shrink(this._fxAlphaMaskCanvas);
      shrink(this._coreRefCanvas);
      shrink(this._mipScratchCanvas);
      shrink(this.fxScratchCanvasB);
    }

    requestCompRender() {
      this._renderQueued = true;
      this._lastRenderedPlayFrame = -1;
      if (this.isOpen && !this.rafId) this.startLoop();
    }

    _scaleCoreEffectForPreview(effectId, settings, effObj, scale) {
      const s = Math.max(0.08, scale);
      const needsAlways = effectId === 'dithering' || effectId === 'halftone';
      if (!needsAlways && s >= 0.999) return { settings, effObj };
      let nextSettings = settings;
      if (settings && s < 0.999) {
        nextSettings = { ...settings };
        if (effectId === 'ascii' && settings.character) {
          nextSettings.character = { ...settings.character, scale: Math.max(0.25, (settings.character.scale ?? 2) * s) };
        }
        if (settings.advanced && settings.advanced.blur > 0) {
          nextSettings.advanced = { ...settings.advanced, blur: settings.advanced.blur * s };
        }
        if (settings.postProcessing) {
          const pp = settings.postProcessing;
          nextSettings.postProcessing = {
            ...pp,
            bloom: pp.bloom ? { ...pp.bloom, radius: Math.max(1, (pp.bloom.radius ?? 12) * s) } : pp.bloom,
            chromatic: pp.chromatic ? { ...pp.chromatic, offset: (pp.chromatic.offset ?? 2) * s } : pp.chromatic,
            scanlines: pp.scanlines ? { ...pp.scanlines, spacing: Math.max(1, (pp.scanlines.spacing ?? 4) * s) } : pp.scanlines,
            grain: pp.grain ? { ...pp.grain, size: Math.max(0.5, (pp.grain.size ?? 2) * s) } : pp.grain,
          };
        }
      }

      const rawEff = effObj?.settings?.[effectId];
      if (!rawEff) return { settings: nextSettings, effObj };

      let scaledEff = null;
      if (effectId === 'dithering') {
        // Normalize dither cell size against 1920px reference + user Scale slider + active render scale (rw / fullW),
        // so Full / Half / Third / Quarter / 4K Export ALL keep 100% identical dot proportions!
        const fullW = Math.max(64, Number(this.comp?.width || 1920));
        const compNorm = Math.max(0.5, fullW / 1920);
        const userScale = Math.max(0.25, Number(rawEff.ditherScale ?? 1));
        const dMul = userScale * compNorm * s;
        scaledEff = {
          ...rawEff,
          matrixSize: Math.max(1, (rawEff.matrixSize ?? 4) * dMul),
          dotSize: Math.max(1, (rawEff.dotSize ?? 8) * dMul),
          lineSpacing: Math.max(1, (rawEff.lineSpacing ?? 10) * dMul),
          chromatic: rawEff.chromatic ? { ...rawEff.chromatic, maxDisplace: (rawEff.chromatic.maxDisplace ?? 6) * s } : rawEff.chromatic,
        };
      } else if (effectId === 'halftone') {
        const hScale = Math.max(0.25, Number(rawEff.scale ?? 1));
        scaledEff = { ...rawEff, spacing: Math.max(1, (rawEff.spacing ?? 8) * hScale * s) };
      } else if (effectId === 'blockify') {
        scaledEff = { ...rawEff, blockSize: Math.max(1, (rawEff.blockSize ?? 8) * s), borderWidth: (rawEff.borderWidth ?? 1) * s };
      } else if (effectId === 'dots') {
        scaledEff = { ...rawEff, spacing: Math.max(0.15, (rawEff.spacing ?? 1) * s) };
      } else if (effectId === 'crosshatch') {
        scaledEff = { ...rawEff, density: Math.max(1, (rawEff.density ?? 6) * s) };
      } else if (effectId === 'waveLines') {
        scaledEff = { ...rawEff, amplitude: (rawEff.amplitude ?? 20) * s };
      } else if (effectId === 'voronoi') {
        scaledEff = { ...rawEff, cellSize: Math.max(2, (rawEff.cellSize ?? 30) * s) };
      } else if (effectId === 'matrixRain') {
        scaledEff = { ...rawEff, cellSize: Math.max(2, (rawEff.cellSize ?? 12) * s) };
      } else if (effectId === 'pixelSort') {
        scaledEff = { ...rawEff, streakLength: Math.max(4, (rawEff.streakLength ?? 100) * s) };
      } else if (effectId === 'edgeDetection') {
        scaledEff = { ...rawEff, lineWidth: Math.max(0.5, (rawEff.lineWidth ?? 1) * s) };
      } else if (effectId === 'contour') {
        scaledEff = { ...rawEff, lineThickness: Math.max(0.5, (rawEff.lineThickness ?? 1) * s) };
      }

      const nextEffObj = scaledEff
        ? { active: effObj.active, settings: { ...effObj.settings, [effectId]: scaledEff } }
        : effObj;
      return { settings: nextSettings, effObj: nextEffObj };
    }

    applyGrainradEffectToCanvas(srcCanvas, fxEntry, timeSec, isExport = false, opts = null) {
      if (!fxEntry || !fxEntry.enabled || !fxEntry.effectId || fxEntry.effectId === 'none') {
        return srcCanvas;
      }
      const w = srcCanvas.width;
      const h = srcCanvas.height;
      const scale = isExport ? 1.0 : Math.max(0.1, this.previewScale || 0.5);
      const store = window.__grainrad_store ? window.__grainrad_store.getState() : null;
      const settings = fxEntry.settings || store?.settings;
      const effObj = {
        active: fxEntry.effectId,
        settings: fxEntry.effectSettings || store?.effects?.settings || {},
      };

      // Always bump canvas epoch so WebGL2/Canvas2D AM effects re-upload fresh video/composited pixels!
      srcCanvas.__psEpoch = (srcCanvas.__psEpoch || 0) + 1;

      const preserveAlpha = Boolean(opts && opts.preserveAlpha);
      let alphaMaskCanvas = null;
      if (preserveAlpha && !fxEntry.effectId.startsWith('ae_')) {
        if (!this._fxAlphaMaskCanvas) {
          this._fxAlphaMaskCanvas = document.createElement('canvas');
          this._fxAlphaMaskCtx = this._fxAlphaMaskCanvas.getContext('2d', { alpha: true });
        }
        if (this._fxAlphaMaskCanvas.width !== w || this._fxAlphaMaskCanvas.height !== h) {
          this._fxAlphaMaskCanvas.width = w;
          this._fxAlphaMaskCanvas.height = h;
        }
        this._fxAlphaMaskCtx.clearRect(0, 0, w, h);
        this._fxAlphaMaskCtx.drawImage(srcCanvas, 0, 0, w, h);
        alphaMaskCanvas = this._fxAlphaMaskCanvas;
      }

      // Ping-pong destination buffer so stacking 2+ effects NEVER overwrites/clears the previous effect's output!
      // Preserves layer alpha boundary when applied to shapes/text/masked/transparent layers so outside never turns black!
      const copyToPingPong = (resultCanvas, clipToAlpha = false) => {
        if (!resultCanvas || resultCanvas.width <= 0 || resultCanvas.height <= 0) return srcCanvas;
        const useB = (srcCanvas === this.fxScratchCanvas);
        const dest = useB ? this.fxScratchCanvasB : this.fxScratchCanvas;
        const dCtx = useB ? this.fxScratchCtxB : this.fxScratchCtx;
        const keepExpanded = Boolean(resultCanvas.__preserveBounds);
        const dstW = keepExpanded ? resultCanvas.width : w;
        const dstH = keepExpanded ? resultCanvas.height : h;
        if (dest.width !== dstW || dest.height !== dstH) {
          dest.width = dstW;
          dest.height = dstH;
        }
        dCtx.save();
        dCtx.globalCompositeOperation = 'source-over';
        dCtx.globalAlpha = 1;
        dCtx.clearRect(0, 0, dstW, dstH);
        let drawSrc = resultCanvas;
        if (!keepExpanded && (resultCanvas.width > dstW * 2.05 || resultCanvas.height > dstH * 2.05)) {
          const midW = Math.max(dstW, Math.round(resultCanvas.width * 0.5));
          const midH = Math.max(dstH, Math.round(resultCanvas.height * 0.5));
          if (!this._mipScratchCanvas) {
            this._mipScratchCanvas = document.createElement('canvas');
            this._mipScratchCtx = this._mipScratchCanvas.getContext('2d', { alpha: true });
          }
          if (this._mipScratchCanvas.width !== midW || this._mipScratchCanvas.height !== midH) {
            this._mipScratchCanvas.width = midW;
            this._mipScratchCanvas.height = midH;
          }
          this._mipScratchCtx.clearRect(0, 0, midW, midH);
          this._mipScratchCtx.imageSmoothingEnabled = true;
          this._mipScratchCtx.imageSmoothingQuality = 'high';
          this._mipScratchCtx.drawImage(resultCanvas, 0, 0, midW, midH);
          drawSrc = this._mipScratchCanvas;
        }
        dCtx.imageSmoothingEnabled = true;
        dCtx.imageSmoothingQuality = 'high';
        dCtx.drawImage(drawSrc, 0, 0, dstW, dstH);
        if (!keepExpanded && clipToAlpha && alphaMaskCanvas) {
          dCtx.globalCompositeOperation = 'destination-in';
          dCtx.drawImage(alphaMaskCanvas, 0, 0, dstW, dstH);
        }
        dCtx.restore();
        if (keepExpanded) {
          dest.__drawW = resultCanvas.__drawW || dstW;
          dest.__drawH = resultCanvas.__drawH || dstH;
          dest.__drawOffX = resultCanvas.__drawOffX || 0;
          dest.__drawOffY = resultCanvas.__drawOffY || 0;
        } else if (srcCanvas.__drawW) {
          dest.__drawW = srcCanvas.__drawW;
          dest.__drawH = srcCanvas.__drawH;
          dest.__drawOffX = srcCanvas.__drawOffX || 0;
          dest.__drawOffY = srcCanvas.__drawOffY || 0;
        } else {
          dest.__drawW = 0;
          dest.__drawH = 0;
          dest.__drawOffX = 0;
          dest.__drawOffY = 0;
        }
        dest.__psEpoch = (dest.__psEpoch || 0) + 1;
        return dest;
      };

      // 0. Dedicated Adobe-Style AE Effects Engine (Hardware WebGL2 GPU fast-path + Canvas2D fallback)
      if (fxEntry.effectId.startsWith('ae_') && window.__chiAeEffects) {
        try {
          const aeDef = window.__chiAeEffects.getEffectMeta?.(fxEntry.effectId);
          const params = Object.assign({}, aeDef?.defaults || {}, fxEntry.effectSettings?.ae?.[fxEntry.effectId] || {});
          const glAccel = this._glAccel;
          const useGpuFast = glAccel && glAccel.ok && this.chiGraphics?.gpuShaderFx && this.chiGraphics?.gpuAccelMode !== 'software'
            && typeof glAccel.supportsEffect === 'function' && glAccel.supportsEffect(fxEntry.effectId);
          if (useGpuFast) {
            const gpuOut = glAccel.runGpuEffect(fxEntry.effectId, srcCanvas, w, h, params, { scale, timeSec, isExport });
            if (gpuOut && gpuOut.width > 0 && gpuOut.height > 0) return copyToPingPong(gpuOut, false);
          }
          const out = window.__chiAeEffects.render(
            fxEntry.effectId,
            srcCanvas,
            params,
            {
              tl: this,
              clip: opts?.clip || null,
              localT: opts?.localT ?? 0,
              timeSec,
              scale,
              isExport,
              preserveAlpha,
            }
          );
          if (out && out.width > 0 && out.height > 0) return copyToPingPong(out, false);
        } catch (e) {
          console.warn('[Timeline AE FX error]', fxEntry.effectId, e);
        }
        return srcCanvas;
      }

      // 1. Extended AM Engine effect (Hardware WebGL2 GPU fast-path + WebGL2/Canvas2D library)
      if (fxEntry.effectId.startsWith('am_')) {
        const glAccel = this._glAccel;
        const useGpuFast = glAccel && glAccel.ok && this.chiGraphics?.gpuShaderFx && this.chiGraphics?.gpuAccelMode !== 'software'
          && typeof glAccel.supportsEffect === 'function' && glAccel.supportsEffect(fxEntry.effectId);
        if (useGpuFast) {
          try {
            const meta = window.__amEngine?.getEffectMeta?.(fxEntry.effectId);
            const params = Object.assign({}, meta?.defaults || {}, effObj.settings?.am?.[fxEntry.effectId] || {});
            const gpuOut = glAccel.runGpuEffect(fxEntry.effectId, srcCanvas, w, h, params, { scale, timeSec, isExport });
            if (gpuOut && gpuOut.width > 0 && gpuOut.height > 0) return copyToPingPong(gpuOut, preserveAlpha);
          } catch (e) {
            console.warn('[Timeline FX GPU AM fallback]', fxEntry.effectId, e);
          }
        }
        if (window.__amEngine) {
          try {
            const fullW = Math.max(64, Math.round(this.comp.width || w));
            const fullH = Math.max(64, Math.round(this.comp.height || h));
            const out = window.__amEngine.render(
              fxEntry.effectId,
              srcCanvas,
              isExport ? w : fullW,
              isExport ? h : fullH,
              timeSec,
              effObj,
              settings,
              isExport,
              isExport ? 1.0 : scale
            );
            if (out && out.width > 0 && out.height > 0) return copyToPingPong(out, preserveAlpha);
          } catch (e) {
            console.warn('[Timeline FX AM error]', e);
          }
        }
        return srcCanvas;
      }

      // 2. Core WebGPU Shader effect (15 WGSL shaders)
      //    Scales pixel-space parameters strictly by (rw / fullW) so Full / Half / Third / Quarter / Export
      //    ALWAYS produce identical dot/cell/pattern proportions (only output resolution changes),
      //    and caps interactive preview long edge at 2048px to prevent 4K DX12 WebGPU OOM crashes!
      const rnd = window.__grainrad_renderer;
      const gpuCanvas = document.querySelector('canvas.canvas-pixelated');
      if (rnd && rnd.isReady && rnd.isReady() && gpuCanvas && settings) {
        try {
          if (rnd.device && rnd.device.lost && !rnd._chiLostLogged) {
            rnd._chiLostLogged = true;
            rnd.device.lost.then((info) => {
              window.__chiLog?.('CRASH', 'webgpu-device-lost', info?.message || 'WebGPU device lost', `reason=${info?.reason || ''}`);
            }).catch(() => {});
          }
          const fullW = Math.max(64, Math.round(this.comp.width || w));
          const fullH = Math.max(64, Math.round(this.comp.height || h));
          const maxCur = Math.max(w, h);
          const previewCap = isExport ? maxCur : Math.min(maxCur, 2048);
          const capMul = maxCur > 0 ? (previewCap / maxCur) : 1;
          const rw = Math.max(16, Math.round(w * capMul));
          const rh = Math.max(16, Math.round(h * capMul));

          let feedCanvas = srcCanvas;
          if (rw !== w || rh !== h) {
            if (!this._coreRefCanvas) {
              this._coreRefCanvas = document.createElement('canvas');
              this._coreRefCtx = this._coreRefCanvas.getContext('2d', { alpha: true });
            }
            if (this._coreRefCanvas.width !== rw || this._coreRefCanvas.height !== rh) {
              this._coreRefCanvas.width = rw;
              this._coreRefCanvas.height = rh;
            }
            this._coreRefCtx.clearRect(0, 0, rw, rh);
            this._coreRefCtx.drawImage(srcCanvas, 0, 0, rw, rh);
            feedCanvas = this._coreRefCanvas;
          }

          const paramScale = fullW > 0 ? (rw / fullW) : scale;
          const scaledPack = this._scaleCoreEffectForPreview(fxEntry.effectId, settings, effObj, paramScale);
          const runSettings = scaledPack.settings || settings;
          const runEffObj = scaledPack.effObj || effObj;

          if (fxEntry.effectId === 'ascii' && runSettings.character && rnd.updateCharset) {
            const ch = runSettings.character;
            const chars = ch.set === 'custom' ? (ch.customChars || ' .:+*#@') : (CHARSET_MAP[ch.set] || CHARSET_MAP.standard);
            const chScale = ch.scale ?? 2;
            const key = `${chars}|${chScale}`;
            if (key !== this._lastAsciiCharsetKey) {
              this._lastAsciiCharsetKey = key;
              const p = rnd.updateCharset(chars, chScale);
              if (p && p.then) p.then(() => this.requestCompRender());
            }
          } else if (fxEntry.effectId === 'matrixRain' && runEffObj.settings?.matrixRain && rnd.updateMatrixRainCharset) {
            const mr = runEffObj.settings.matrixRain;
            const chars = mr.characterSet === 'custom' ? (mr.customChars || CHARSET_MAP.standard) : (CHARSET_MAP[mr.characterSet] || CHARSET_MAP.standard);
            if (chars !== this._lastMatrixCharsetKey) {
              this._lastMatrixCharsetKey = chars;
              const p = rnd.updateMatrixRainCharset(chars);
              if (p && p.then) p.then(() => this.requestCompRender());
            }
          }

          const prevMax = rnd.maxPreviewDimension;
          rnd.maxPreviewDimension = Math.max(rw, rh);
          rnd.render(feedCanvas, runSettings, timeSec, fxEntry.effectId, runEffObj);
          rnd.maxPreviewDimension = prevMax;

          if (gpuCanvas.width > 0 && gpuCanvas.height > 0) {
            return copyToPingPong(gpuCanvas, preserveAlpha);
          }
        } catch (e) {
          console.warn('[Timeline FX WebGPU error]', e);
          window.__chiLog?.('ERROR', 'webgpu-fx', `effect=${fxEntry.effectId} ${w}x${h}`, e?.stack || String(e));
        }
      }

      return srcCanvas;
    }

    renderTextClipToCtx(ctx, clip, w, h, scale, localT = 0, timeSec = 0) {
      const tp = { ...defaultTextProps(), ...(clip.textProps || {}) };
      const kf = clip.keyframes || {};
      const ev = (key, defVal) => {
        const list = kf[`txt:${key}`];
        return (list && list.length > 0) ? evalKeyframed(tp[key] ?? defVal, list, localT) : (tp[key] ?? defVal);
      };

      const rawText = String(tp.text || 'TEXT');
      const dispText = tp.uppercase ? rawText.toUpperCase() : rawText;
      const fontSize = Math.max(8, Number(ev('fontSize', 96))) * scale;
      const tracking = Number(ev('tracking', 0)) * scale;
      const lineHeightMul = clamp(Number(ev('lineHeight', 1.18)), 0.5, 3);
      const fillColor = String(ev('color', '#ffffff'));
      const strokeW = Math.max(0, Number(ev('strokeWidth', 0))) * scale;
      const strokeColor = String(ev('strokeColor', '#000000'));
      const shadowBlur = Math.max(0, Number(ev('shadowBlur', 0))) * scale;
      const glowBlur = Math.max(0, Number(ev('glowBlur', 0))) * scale;
      const glowColor = String(ev('glowColor', '#5ba8ff'));
      const textFx = String(ev('textEffect', 'none'));
      const hasProgKf = (kf['txt:fxProgress']?.length || 0) > 0;
      const rawProg = hasProgKf
        ? Number(ev('fxProgress', 100))
        : (tp.fxAuto && ['typewriter', 'fadeUp', 'scalePop', 'trackingIn', 'glitch', 'skewSlide'].includes(textFx)
            ? clamp((localT / Math.min(1.4, Math.max(0.4, clip.duration * 0.6))) * 100, 0, 100)
            : Number(tp.fxProgress ?? 100));
      const prog = clamp(rawProg / 100, 0, 1);
      const fxAmount = Number(ev('fxAmount', 40)) * scale;
      const fxSpeed = Math.max(0.1, Number(ev('fxSpeed', 3)));
      const fxStagger = clamp(Number(tp.fxStagger ?? 50) / 100, 0.05, 0.95);

      const fam = tp.fontFamily || 'Geist';
      const quotedFam = fam.includes(',') ? fam : `"${fam}", "Geist", "IBM Plex Mono", sans-serif`;
      const fontStr = `${tp.italic ? 'italic ' : ''}${tp.fontWeight || '700'} ${fontSize}px ${quotedFam}`;
      const fontStr48 = `${tp.italic ? 'italic ' : ''}${tp.fontWeight || '700'} 48px ${quotedFam}`;
      const isOptical = tp.kerningMode === 'optical';

      ctx.save();
      ctx.font = fontStr;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const lines = dispText.split('\n');
      const lineH = fontSize * lineHeightMul;
      const totalH = lines.length * lineH;
      const align = tp.align || 'center';
      const anchorX = align === 'left' ? w * 0.1 : (align === 'right' ? w * 0.9 : w * 0.5);
      const startY = h * 0.5 - totalH / 2 + lineH / 2;

      // Measure every character width & lay out glyphs with Adobe Metrics vs Optical kerning!
      const effTracking = textFx === 'trackingIn' ? (tracking + (1 - prog) * fxAmount * 1.8) : tracking;
      const lineGlyphs = [];
      let maxLineW = 0;
      let totalChars = 0;

      for (let li = 0; li < lines.length; li++) {
        const chars = Array.from(lines[li]);
        const widths = chars.map((ch) => ctx.measureText(ch).width);
        const pairDeltas = chars.map((ch, ci) => {
          if (ci === 0) return 0;
          if (isOptical) return getOpticalPairDelta(fontStr48, chars[ci - 1], ch, fontSize);
          const pairW = ctx.measureText(chars[ci - 1] + ch).width;
          return pairW - (widths[ci - 1] + widths[ci]);
        });
        const lineW = widths.reduce((a, b) => a + b, 0)
          + pairDeltas.reduce((a, b) => a + b, 0)
          + Math.max(0, chars.length - 1) * effTracking;
        if (lineW > maxLineW) maxLineW = lineW;
        const lineLeft = align === 'left' ? anchorX : (align === 'right' ? anchorX - lineW : anchorX - lineW / 2);
        let curX = lineLeft;
        const glyphs = [];
        for (let ci = 0; ci < chars.length; ci++) {
          curX += pairDeltas[ci];
          const cw = widths[ci];
          glyphs.push({
            ch: chars[ci],
            x: curX + cw / 2,
            y: startY + li * lineH,
            idx: totalChars,
          });
          curX += cw + effTracking;
          totalChars++;
        }
        lineGlyphs.push({ glyphs, lineW, lineLeft, y: startY + li * lineH });
      }

      // Cache exact tight text bounding box in composition pixels (relative to comp center) for on-screen picking & gizmo!
      const boxCxPx = align === 'left' ? (anchorX + maxLineW / 2) : (align === 'right' ? (anchorX - maxLineW / 2) : anchorX);
      const padBound = 16;
      clip._lastTextBounds = {
        cx: (boxCxPx - w / 2) / scale,
        cy: 0,
        halfW: Math.max(44, (maxLineW / 2) / scale + padBound),
        halfH: Math.max(28, (totalH / 2) / scale + padBound),
      };

      // Backdrop Box
      if ((tp.bgAlpha || 0) > 0.005) {
        ctx.save();
        ctx.fillStyle = tp.bgColor || '#000000';
        ctx.globalAlpha = clamp(tp.bgAlpha, 0, 1);
        const padX = (tp.bgPad ?? 18) * scale;
        const padY = (tp.bgPad ?? 18) * 0.65 * scale;
        const bx = align === 'left' ? anchorX - padX : (align === 'right' ? anchorX - maxLineW - padX : anchorX - maxLineW / 2 - padX);
        ctx.fillRect(bx, h * 0.5 - totalH / 2 - padY, maxLineW + padX * 2, totalH + padY * 2);
        ctx.restore();
      }

      const drawStyledChar = (ch, x, y, alpha = 1, sx = 1, sy = 1, rot = 0, skewX = 0, overrideFill = null) => {
        if (alpha <= 0.005 || !ch) return;
        ctx.save();
        ctx.globalAlpha *= clamp(alpha, 0, 1);
        ctx.translate(x, y);
        if (rot) ctx.rotate(rot);
        if (skewX) ctx.transform(1, 0, skewX, 1, 0, 0);
        if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);

        if (!overrideFill) {
          // Neon Glow pass
          if (glowBlur > 0.5) {
            ctx.save();
            ctx.shadowColor = glowColor;
            ctx.shadowBlur = glowBlur;
            ctx.shadowOffsetX = 0;
            ctx.shadowOffsetY = 0;
            ctx.fillStyle = glowColor;
            ctx.fillText(ch, 0, 0);
            ctx.restore();
          }
          // Drop Shadow setup
          if (shadowBlur > 0.1) {
            ctx.shadowColor = tp.shadowColor || '#000000';
            ctx.shadowBlur = shadowBlur;
            ctx.shadowOffsetX = (tp.shadowOffsetX ?? 4) * scale;
            ctx.shadowOffsetY = (tp.shadowOffsetY ?? 4) * scale;
          }
          // Stroke (outline)
          if (strokeW > 0.1) {
            ctx.lineJoin = 'round';
            ctx.lineWidth = strokeW * 2;
            ctx.strokeStyle = strokeColor;
            ctx.strokeText(ch, 0, 0);
            ctx.shadowBlur = 0;
          }
          // Main Fill
          if (tp.fillEnabled !== false) {
            ctx.fillStyle = fillColor;
            ctx.fillText(ch, 0, 0);
          }
        } else {
          ctx.fillStyle = overrideFill;
          ctx.fillText(ch, 0, 0);
        }
        ctx.restore();
      };

      const charProg = (idx) => {
        if (totalChars <= 1) return prog;
        const win = clamp(1 - fxStagger * 0.72, 0.18, 0.85);
        const start = (idx / Math.max(1, totalChars - 1)) * (1 - win);
        return clamp((prog - start) / win, 0, 1);
      };
      const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
      const easeOutBack = (t) => {
        const c1 = 1.70158;
        const c3 = c1 + 1;
        return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
      };
      const scrambleAlphabet = '@#$%&*01/\\<>[]+=?!';
      const hash01 = (n) => {
        const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
        return s - Math.floor(s);
      };

      // Typewriter visible count + cursor
      const twVisible = textFx === 'typewriter' ? Math.round(totalChars * prog) : totalChars;

      // 3D Extrude behind pass
      if (textFx === 'extrude') {
        const steps = clamp(Math.round((fxAmount / Math.max(0.25, scale)) * 0.35), 2, 28);
        const exCol = tp.fxColor || '#5ba8ff';
        for (let s = steps; s >= 1; s--) {
          const d = s * 1.15 * scale;
          const a = 0.28 + 0.55 * (1 - s / steps);
          for (const lg of lineGlyphs) {
            for (const g of lg.glyphs) {
              drawStyledChar(g.ch, g.x + d, g.y + d, a, 1, 1, 0, 0, exCol);
            }
          }
        }
      }

      // RGB Split chromatic aberration passes
      if (textFx === 'rgbSplit') {
        const off = fxAmount * 0.25;
        const jitter = Math.sin(timeSec * fxSpeed * 9) * off * 0.22;
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        for (const lg of lineGlyphs) {
          for (const g of lg.glyphs) {
            drawStyledChar(g.ch, g.x - off - jitter, g.y, 0.85, 1, 1, 0, 0, '#ff2048');
            drawStyledChar(g.ch, g.x + off + jitter, g.y, 0.85, 1, 1, 0, 0, '#00e5ff');
          }
        }
        ctx.restore();
      }

      // Main per-character pass
      for (const lg of lineGlyphs) {
        for (const g of lg.glyphs) {
          let ch = g.ch;
          let x = g.x;
          let y = g.y;
          let alpha = 1;
          let sx = 1;
          let sy = 1;
          let rot = 0;
          let skewX = 0;

          if (textFx === 'typewriter') {
            if (g.idx >= twVisible) continue;
          } else if (textFx === 'fadeUp') {
            const p = easeOutCubic(charProg(g.idx));
            alpha = p;
            y += (1 - p) * fxAmount;
          } else if (textFx === 'scalePop') {
            const raw = charProg(g.idx);
            const p = raw <= 0 ? 0 : easeOutBack(raw);
            alpha = clamp(raw * 2.2, 0, 1);
            sx = Math.max(0.01, p);
            sy = Math.max(0.01, p);
          } else if (textFx === 'trackingIn') {
            alpha = easeOutCubic(prog);
          } else if (textFx === 'wave') {
            const ph = timeSec * fxSpeed * 4 + g.idx * 0.55;
            y += Math.sin(ph) * fxAmount * 0.55;
            rot = Math.cos(ph) * 0.08 * clamp(fxAmount / (40 * scale), 0, 2);
          } else if (textFx === 'wiggle') {
            const stepT = Math.floor(timeSec * fxSpeed * 6);
            const h1 = hash01(g.idx * 17.3 + stepT * 1.13) - 0.5;
            const h2 = hash01(g.idx * 31.7 + stepT * 2.41) - 0.5;
            const h3 = hash01(g.idx * 53.1 + stepT * 3.17) - 0.5;
            x += h1 * fxAmount * 0.65;
            y += h2 * fxAmount * 0.65;
            rot = h3 * 0.35 * clamp(fxAmount / (40 * scale), 0, 2);
          } else if (textFx === 'glitch') {
            const p = charProg(g.idx);
            if (p <= 0.01) continue;
            if (p < 0.99 && ch.trim()) {
              const tick = Math.floor(timeSec * fxSpeed * 12);
              const pick = Math.floor(hash01(g.idx * 13.7 + tick * 7.3) * scrambleAlphabet.length);
              ch = scrambleAlphabet[pick];
            }
          } else if (textFx === 'skewSlide') {
            const p = easeOutCubic(charProg(g.idx));
            alpha = p;
            x -= (1 - p) * fxAmount * 1.6;
            skewX = -(1 - p) * 0.55;
          }

          drawStyledChar(ch, x, y, alpha, sx, sy, rot, skewX);
        }
      }

      // Blinking cursor for Typewriter while revealing
      if (textFx === 'typewriter' && prog < 0.999) {
        const blinkOn = Math.floor(timeSec * fxSpeed * 2) % 2 === 0;
        if (blinkOn) {
          let cx = anchorX;
          let cy = startY;
          for (const lg of lineGlyphs) {
            for (const g of lg.glyphs) {
              if (g.idx === twVisible - 1) {
                cx = g.x + fontSize * 0.45;
                cy = g.y;
              }
            }
          }
          drawStyledChar('_', cx, cy, 0.9);
        }
      }

      ctx.restore();
    }

    renderClipSourceToLayer(clip, w, h, scale, localT = 0, timeSec = 0) {
      this.layerCanvas.__drawW = 0;
      this.layerCanvas.__drawH = 0;
      this.layerCanvas.__drawOffX = 0;
      this.layerCanvas.__drawOffY = 0;
      this.layerCanvas.__contentX = 0;
      this.layerCanvas.__contentY = 0;
      this.layerCanvas.__contentW = 0;
      this.layerCanvas.__contentH = 0;
      this.layerCanvas.__preserveBounds = false;
      if (this.layerCanvas.width !== w || this.layerCanvas.height !== h) {
        this.layerCanvas.width = w;
        this.layerCanvas.height = h;
      }
      const ctx = this.layerCtx;
      ctx.clearRect(0, 0, w, h);

      if (clip.kind === 'text') {
        if (this._inlineEditingClipId && this._inlineEditingClipId === clip.id) {
          return this.layerCanvas;
        }
        this.renderTextClipToCtx(ctx, clip, w, h, scale, localT, timeSec);
        return this.layerCanvas;
      }

      const solidMedia = clip.mediaId ? this.mediaBin.find((m) => m.id === clip.mediaId) : null;
      if (clip.isSolid || clip.solidProps || solidMedia?.isSolid) {
        const sp = clip.solidProps || { color: '#141414', width: solidMedia?.width || this.comp.width, height: solidMedia?.height || this.comp.height };
        const col = String(evalKeyframed(sp.color || '#2563eb', clip.keyframes?.['sld:color'], localT) || '#2563eb');
        const sw = Math.max(4, Number(sp.width || this.comp.width));
        const sh = Math.max(4, Number(sp.height || this.comp.height));
        const dw = sw * scale;
        const dh = sh * scale;
        ctx.fillStyle = col;
        const sx = (w - dw) / 2;
        const sy = (h - dh) / 2;
        ctx.fillRect(sx, sy, dw, dh);
        this.layerCanvas.__contentX = Math.max(0, sx);
        this.layerCanvas.__contentY = Math.max(0, sy);
        this.layerCanvas.__contentW = Math.min(w, dw);
        this.layerCanvas.__contentH = Math.min(h, dh);
        return this.layerCanvas;
      }

      let srcEl = null;
      let sw = 0;
      let sh = 0;

      if (clip.kind === 'video') {
        const effRev = Boolean(this._renderEffectiveReversed) !== Boolean(clip.reversed);
        if (this.chiEngine?.shouldUseRustVideo ? this.chiEngine.shouldUseRustVideo(clip, effRev) : (effRev && this.chiEngine?.canServeRustReverse?.(clip))) {
          const speed = clamp(clip.speed || 1, 0.1, 8.0);
          const maxSrc = Math.max(0.05, clip.sourceDuration || 3600);
          const rawSrcT = clip.freezeFrame
            ? (clip.freezeTime ?? clip.trimIn ?? 0)
            : (clip.reversed
              ? ((clip.trimIn || 0) + Math.max(0, clip.duration - localT) * speed)
              : ((clip.trimIn || 0) + localT * speed));
          const srcT = clamp(rawSrcT, 0, Math.max(0, maxSrc - 0.02));
          const bmp = this.chiEngine.tryGetRustVideoFrame(clip, srcT, w, h, effRev ? -1 : 1);
          if (bmp) {
            srcEl = bmp;
            sw = bmp.width;
            sh = bmp.height;
          } else {
            this._rustRevFrameMiss = true;
            const meta = this.clipSeekMeta.get(clip.id);
            if (meta && meta.lastFrameCanvas && !this._isExporting) {
              ctx.drawImage(meta.lastFrameCanvas, 0, 0, w, h);
              return this.layerCanvas;
            }
            return null;
          }
        } else {
          const v = this.ensureClipMediaElement(clip);
          const meta = this.clipSeekMeta.get(clip.id);
          if (v && v.readyState >= 2 && v.videoWidth > 0) {
            srcEl = v;
            sw = v.videoWidth;
            sh = v.videoHeight;
            // Only save clean fallback frame when paused/scrubbing and not mid-seek (never during playback, export, or background pre-caching!)
            if (meta && !v.seeking && !this.isPlaying && !this._isBgCachingRender && !this._isExporting) {
              if (!meta.lastFrameCanvas) meta.lastFrameCanvas = document.createElement('canvas');
              if (meta.lastFrameCanvas.width !== w || meta.lastFrameCanvas.height !== h) {
                meta.lastFrameCanvas.width = w;
                meta.lastFrameCanvas.height = h;
              }
              const fit = Math.min(w / sw, h / sh);
              const dw = sw * fit;
              const dh = sh * fit;
              const lc = meta.lastFrameCanvas.getContext('2d');
              lc.clearRect(0, 0, w, h);
              lc.drawImage(v, (w - dw) / 2, (h - dh) / 2, dw, dh);
            }
          } else if (meta && meta.lastFrameCanvas && !this._isExporting) {
            ctx.drawImage(meta.lastFrameCanvas, 0, 0, w, h);
            return this.layerCanvas;
          }
        }
      } else if (clip.kind === 'image' || clip.kind === 'paint') {
        const el = this.mediaElements.get(clip.mediaId);
        if (el) {
          if (el instanceof HTMLImageElement && el.complete && el.naturalWidth > 0) {
            srcEl = el;
            sw = el.naturalWidth;
            sh = el.naturalHeight;
          } else if (el instanceof HTMLCanvasElement && el.width > 0) {
            srcEl = el;
            sw = el.width;
            sh = el.height;
          }
        }
      }

      if (!srcEl || sw <= 0 || sh <= 0) return null;

      const fit = Math.min(w / sw, h / sh);
      const dw = sw * fit;
      const dh = sh * fit;
      const dx = (w - dw) / 2;
      const dy = (h - dh) / 2;
      ctx.drawImage(srcEl, dx, dy, dw, dh);
      this.layerCanvas.__contentX = Math.max(0, dx);
      this.layerCanvas.__contentY = Math.max(0, dy);
      this.layerCanvas.__contentW = Math.min(w, dw);
      this.layerCanvas.__contentH = Math.min(h, dh);
      return this.layerCanvas;
    }

    renderFrameAt(timeSec, isExport = false) {
      if (!this.compCtx) return;
      this.resizeCompCanvas(isExport);

      const { w, h, scale } = this.getRenderDims(isExport);
      const ctx = this.compCtx;

      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, w, h);
      if (this.comp.bgColor && this.comp.bgColor !== 'transparent') {
        ctx.fillStyle = this.comp.bgColor;
        ctx.fillRect(0, 0, w, h);
      }
      ctx.restore();

      const hasSolo = this.tracks.some((t) => t.kind !== 'audio' && t.solo);

      // Composite bottom-to-top (AE layer stack order)
      for (let ti = this.tracks.length - 1; ti >= 0; ti--) {
        const trk = this.tracks[ti];
        if (trk.kind === 'audio') continue;
        if (!trk.visible) continue;
        if (hasSolo && !trk.solo) continue;

        const activeClips = this.clips.filter(
          (c) => c.trackId === trk.id && timeSec >= c.start && timeSec < c.start + c.duration
        );

        for (const clip of activeClips) {
          const localT = timeSec - clip.start;
          const kf = clip.keyframes || {};
          const tr = clip.transform || defaultTransform();

          let opacity = clamp(evalKeyframed(tr.opacity, kf.opacity, localT), 0, 100) / 100;
          if (clip.fadeIn > 0.005 && localT < clip.fadeIn) {
            opacity *= clamp(localT / clip.fadeIn, 0, 1);
          }
          if (clip.fadeOut > 0.005 && localT > clip.duration - clip.fadeOut) {
            opacity *= clamp((clip.duration - localT) / clip.fadeOut, 0, 1);
          }
          if (opacity <= 0.001) continue;

          if (clip.kind === 'adjustment') {
            if (clip.effects && clip.effects.some((f) => f.enabled && f.effectId && f.effectId !== 'none')) {
              if (this.layerCanvas.width !== w || this.layerCanvas.height !== h) {
                this.layerCanvas.width = w;
                this.layerCanvas.height = h;
              }
              this.layerCtx.clearRect(0, 0, w, h);
              this.layerCtx.drawImage(this.compCanvas, 0, 0, w, h);

              let current = this.layerCanvas;
              for (const fx of clip.effects) {
                if (fx.enabled && fx.effectId && fx.effectId !== 'none') {
                  const evalFx = this.evaluateClipEffectAt(clip, fx, localT);
                  current = this.applyGrainradEffectToCanvas(current, evalFx, timeSec, isExport, { preserveAlpha: false, clip, localT });
                }
              }

              ctx.save();
              ctx.globalAlpha = opacity;
              ctx.globalCompositeOperation = tr.blendMode || 'source-over';
              ctx.drawImage(current, 0, 0, w, h);
              ctx.restore();
            }
            continue;
          }

          let layer = this.renderClipSourceToLayer(clip, w, h, scale, localT, timeSec);
          if (!layer) continue;

          if (clip.effects && clip.effects.length > 0) {
            for (const fx of clip.effects) {
              if (fx.enabled && fx.effectId && fx.effectId !== 'none') {
                const evalFx = this.evaluateClipEffectAt(clip, fx, localT);
                layer = this.applyGrainradEffectToCanvas(layer, evalFx, timeSec, isExport, { preserveAlpha: true, clip, localT });
              }
            }
          }

          const px = evalKeyframed(tr.x, kf.x, localT) * scale;
          const py = evalKeyframed(tr.y, kf.y, localT) * scale;
          let scX, scY;
          if (clip.separateScale) {
            scX = evalKeyframed(tr.scaleX ?? tr.scale ?? 100, kf.scaleX, localT) / 100;
            scY = evalKeyframed(tr.scaleY ?? tr.scale ?? 100, kf.scaleY, localT) / 100;
          } else {
            const sc = evalKeyframed(tr.scale ?? 100, kf.scale, localT) / 100;
            scX = sc;
            scY = sc;
          }
          const rot = (evalKeyframed(tr.rotation, kf.rotation, localT) * Math.PI) / 180;

          ctx.save();
          ctx.globalAlpha = opacity;
          ctx.globalCompositeOperation = tr.blendMode || 'source-over';
          ctx.translate(w / 2 + px, h / 2 + py);
          if (rot !== 0) ctx.rotate(rot);
          ctx.scale(scX * (tr.flipH ? -1 : 1), scY * (tr.flipV ? -1 : 1));
          const dw = layer.__drawW || w;
          const dh = layer.__drawH || h;
          const dox = layer.__drawOffX || 0;
          const doy = layer.__drawOffY || 0;
          ctx.drawImage(layer, -dw / 2 + dox, -dh / 2 + doy, dw, dh);
          ctx.restore();
        }
      }

      if (!isExport) this.updateMonitorGizmo();
    }

    // ========================================================================
    // 8. Glitch-Free Hardware Video Playback & Sample-Accurate Web Audio Clock
    // ========================================================================

    isClipAudioManagedByWebAudio(clip) {
      if (!clip || (clip.kind !== 'video' && clip.kind !== 'audio') || !clip.mediaId) return false;
      if (this._webAudioStalledFallback) return false;
      if (!this._audioCtx || this._audioCtx.state !== 'running') return false;
      return Boolean(this.getMediaAudioBuffer(clip.mediaId));
    }

    computeClipAudioGain(clip, tracksArr, localT) {
      const trk = tracksArr?.find((t) => t.id === clip.trackId);
      const localSolo = Array.isArray(tracksArr) && tracksArr.some((t) => t.solo);
      const trackMuted = !trk || trk.muted || Boolean(clip.audioDetached) || (localSolo && !trk.solo) || (clip.kind === 'video' && !trk.visible);
      if (trackMuted) return 0;
      const baseVolPct = (clip.volume ?? 1) * 100;
      const evalVolPct = (clip.keyframes?.volume?.length > 0)
        ? evalKeyframed(baseVolPct, clip.keyframes.volume, localT)
        : baseVolPct;
      let vol = clamp(evalVolPct / 100, 0, 2);
      if (clip.fadeIn > 0.005 && localT < clip.fadeIn) vol *= clamp(localT / clip.fadeIn, 0, 1);
      if (clip.fadeOut > 0.005 && localT > clip.duration - clip.fadeOut) vol *= clamp((clip.duration - localT) / clip.fadeOut, 0, 1);
      return clamp(vol, 0, 2);
    }

    stopWebAudioPlayback() {
      this._audioPlayGen = (this._audioPlayGen || 0) + 1;
      if (this._audioMasterGain) {
        try { this._audioMasterGain.gain.value = 0; } catch {}
      }
      if (!Array.isArray(this._webAudioSources)) {
        this._webAudioSources = [];
        return;
      }
      for (const entry of this._webAudioSources) {
        try { entry.src.stop(); } catch {}
        try { entry.src.disconnect(); } catch {}
        try { entry.gain.disconnect(); } catch {}
      }
      this._webAudioSources = [];
    }

    anchorPlayClock(compTime) {
      this._playClockAnchorComp = compTime;
      this._playClockAnchorPerf = performance.now();
      const ctx = this._audioCtx;
      this._playClockAnchorCtx = (ctx && ctx.state === 'running') ? ctx.currentTime : null;
      this._playClockCtxVerified = false;
    }

    getMasterPlayTime() {
      const perfBase = this._playClockAnchorPerf ?? performance.now();
      const perfElapsed = Math.max(0, (performance.now() - perfBase) / 1000);
      const perfTime = (this._playClockAnchorComp ?? this.playhead) + perfElapsed * this.shuttleSpeed;

      const ctx = this._audioCtx;
      if (ctx && ctx.state === 'running' && !this._webAudioStalledFallback) {
        if (this._playClockAnchorCtx === null || this._playClockAnchorCtx === undefined) {
          this._playClockAnchorComp = this.playhead;
          this._playClockAnchorCtx = ctx.currentTime;
          this._playClockAnchorPerf = performance.now();
          return perfTime;
        }
        const ctxElapsed = Math.max(0, ctx.currentTime - this._playClockAnchorCtx);
        // Only lock to AudioContext hardware clock once WASAPI is actively ticking (never freeze at 0.000 during cold audio device spinup!)
        if (ctxElapsed > 0.002) {
          if (!this._playClockCtxVerified) {
            // Re-anchor cleanly when WASAPI starts ticking so there is zero jump!
            this._playClockAnchorComp = perfTime;
            this._playClockAnchorCtx = ctx.currentTime;
            this._playClockAnchorPerf = performance.now();
            this._playClockCtxVerified = true;
            return perfTime;
          }
          if (Math.abs(ctxElapsed - perfElapsed) < 0.12) {
            return this._playClockAnchorComp + ctxElapsed * this.shuttleSpeed;
          }
        }
      }
      return perfTime;
    }

    startWebAudioPlayback(compTime, speed = 1) {
      this.stopWebAudioPlayback();
      const myGen = this._audioPlayGen;
      const ctx = this._ensureAudioContext();
      this._webAudioStalledFallback = false;
      this.anchorPlayClock(compTime);
      if (!ctx || speed <= 0) return false;
      this._playAudioWatchStartPerf = performance.now();
      this._playAudioWatchStartCtxT = ctx.currentTime;

      const scheduleAt = (startCompT) => {
        if (myGen !== this._audioPlayGen || !this.isPlaying || (this._aeCachingPass && !this._aeAudioAllowed)) return;
        if (this._audioMasterGain) {
          try { this._audioMasterGain.gain.value = this._aeCachingPass ? (this._aeAudioGainTarget ?? 1.0) : 1.0; } catch {}
        }
        const nowCtx = ctx.currentTime;
        this._playClockAnchorComp = startCompT;
        this._playClockAnchorCtx = nowCtx;
        this._playClockAnchorPerf = performance.now();

        const scheduleList = (clipsArr, tracksArr, rootWinStart, rootWinEnd, localOffset, parentSpeed, depth = 0) => {
          if (!Array.isArray(clipsArr) || depth > 5) return;
          for (const clip of clipsArr) {
            if (clip.kind === 'precomp' && clip.preCompId) {
              const trk = tracksArr?.find((t) => t.id === clip.trackId);
              if (!trk || !trk.visible || trk.muted) continue;
              const pc = clip.preCompId === 'root'
                ? this._rootCompStash
                : (this.preComps || []).find((x) => x.id === clip.preCompId);
              if (pc) {
                const pSpd = clamp(clip.speed || 1, 0.25, 4.0) * parentSpeed;
                const absS = rootWinStart + (clip.start - localOffset) / parentSpeed;
                const absE = Math.min(rootWinEnd, absS + clip.duration / parentSpeed);
                if (absE > startCompT) {
                  scheduleList(pc.clips, pc.tracks, absS, absE, clip.trimIn || 0, pSpd, depth + 1);
                }
              }
              continue;
            }
            if (clip.kind !== 'video' && clip.kind !== 'audio') continue;
            const clipRate = clamp(clip.speed || 1, 0.1, 8.0);
            const buf = this.getMediaAudioBuffer(clip.mediaId, Boolean(clip.reversed));
            if (!buf) continue;

            const totalRate = clamp(clipRate * parentSpeed * speed, 0.1, 8.0);
            const absStart = rootWinStart + (clip.start - localOffset) / parentSpeed;
            const absEnd = Math.min(rootWinEnd, absStart + clip.duration / parentSpeed);
            if (absEnd <= startCompT + 0.002) continue;

            const playFromRoot = Math.max(startCompT, absStart);
            const delaySec = Math.max(0, (playFromRoot - startCompT) / speed);
            const localTAtStart = (playFromRoot - absStart) * parentSpeed;
            const srcEnd = Math.min(buf.duration, (clip.trimIn || 0) + clip.duration * clipRate);
            const bufOffset = clip.reversed
              ? Math.max(0, buf.duration - srcEnd + localTAtStart * clipRate)
              : Math.max(0, (clip.trimIn || 0) + localTAtStart * clipRate);
            if (bufOffset >= buf.duration - 0.01) continue;

            const remainLocal = Math.max(0, (absEnd - playFromRoot) * parentSpeed);
            const bufPlayDur = Math.min(remainLocal * clipRate, Math.max(0, buf.duration - bufOffset));
            if (bufPlayDur <= 0.005) continue;

            try {
              const src = ctx.createBufferSource();
              src.buffer = buf;
              src.playbackRate.value = totalRate;
              const gain = ctx.createGain();
              const initVol = this.computeClipAudioGain(clip, tracksArr, clamp(localTAtStart, 0, clip.duration));
              if (delaySec <= 0.001) {
                gain.gain.value = initVol;
              } else {
                gain.gain.setValueAtTime(0, nowCtx);
                gain.gain.setValueAtTime(initVol, nowCtx + delaySec);
              }
              src.connect(gain);
              gain.connect(this._audioMasterGain || ctx.destination);
              src.start(nowCtx + delaySec, bufOffset, bufPlayDur);
              this._webAudioSources.push({ src, gain, clip, tracksArr, absStart, absEnd, parentSpeed, baseRate: clipRate * parentSpeed, lastVol: delaySec <= 0.001 ? initVol : -1 });
            } catch {}
          }
        };

        const hi = this.comp.loopWorkArea ? this.comp.workOut : this.comp.duration;
        scheduleList(this.clips, this.tracks, 0, hi, 0, 1, 0);
      };

      if (ctx.state === 'suspended') {
        // Wait for resume() BEFORE scheduling AudioBufferSourceNodes (prevents silent src.start(0) on suspended context!)
        ctx.resume().then(() => {
          if (myGen === this._audioPlayGen && this.isPlaying && (!this._aeCachingPass || this._aeAudioAllowed)) {
            scheduleAt(this.playhead);
          }
        }).catch(() => {});
      } else {
        scheduleAt(compTime);
      }
      return true;
    }

    updateWebAudioLiveGains(compTime) {
      if (!this._audioCtx || !Array.isArray(this._webAudioSources) || this._webAudioSources.length === 0) return;
      const tNow = this._audioCtx.currentTime;
      for (let i = 0; i < this._webAudioSources.length; i++) {
        const e = this._webAudioSources[i];
        // Don't clobber scheduled future clip start ramp before clip begins!
        if (compTime < e.absStart - 0.02) continue;
        const inWin = compTime <= e.absEnd + 0.02;
        const localT = clamp((compTime - e.absStart) * e.parentSpeed, 0, e.clip.duration);
        const vol = inWin ? this.computeClipAudioGain(e.clip, e.tracksArr, localT) : 0;
        if (e.lastVol !== undefined && Math.abs(vol - e.lastVol) <= 0.002) continue;
        e.lastVol = vol;
        try {
          e.gain.gain.setTargetAtTime(vol, tNow, 0.012);
        } catch {}
      }
    }

    hasActiveUnscheduledWebAudio(compTime) {
      if (this._webAudioStalledFallback) return false;
      const now = performance.now();
      if (this._lastAudioRescueTs && now - this._lastAudioRescueTs < 360) return false;
      const activeIds = new Set((this._webAudioSources || []).map((e) => e.clip?.id));
      const masterMuted = this._audioMasterGain && this._audioMasterGain.gain.value < 0.5;
      const scan = (clipsArr, tracksArr, tSec, depth = 0) => {
        if (!Array.isArray(clipsArr) || depth > 5) return false;
        for (let i = 0; i < clipsArr.length; i++) {
          const c = clipsArr[i];
          if (tSec < c.start || tSec >= c.start + c.duration - 0.04) continue;
          if (c.kind === 'precomp' && c.preCompId) {
            const trk = tracksArr?.find((t) => t.id === c.trackId);
            if (!trk || !trk.visible || trk.muted) continue;
            const pc = c.preCompId === 'root' ? this._rootCompStash : (this.preComps || []).find((x) => x.id === c.preCompId);
            if (pc) {
              const nt = (c.trimIn || 0) + (tSec - c.start) * clamp(c.speed || 1, 0.25, 4.0);
              if (scan(pc.clips, pc.tracks, nt, depth + 1)) return true;
            }
            continue;
          }
          if (c.kind !== 'video' && c.kind !== 'audio') continue;
          const buf = this.getMediaAudioBuffer(c.mediaId);
          if (!buf) continue;
          const vol = this.computeClipAudioGain(c, tracksArr, clamp(tSec - c.start, 0, c.duration));
          if (vol > 0.002 && (!activeIds.has(c.id) || masterMuted)) return true;
        }
        return false;
      };
      return scan(this.clips, this.tracks, compTime, 0);
    }

    syncMediaElementsForTime(timeSec, playing, forceSeek = false) {
      const nowMs = performance.now();

      const syncList = (clipsArr, tracksArr, tSec, depth = 0, parentRev = false) => {
        if (!Array.isArray(clipsArr) || depth > 5) return;
        for (const clip of clipsArr) {
          if (clip.kind === 'precomp' && clip.preCompId) {
            const trk = tracksArr?.find((t) => t.id === clip.trackId);
            const pcInRange = tSec >= clip.start && tSec < clip.start + clip.duration && trk && trk.visible;
            const pc = clip.preCompId === 'root'
              ? this._rootCompStash
              : (this.preComps || []).find((x) => x.id === clip.preCompId);
            if (pc) {
              const spd = clamp(clip.speed || 1, 0.1, 8.0);
              const localT = clamp(tSec - clip.start, 0, clip.duration);
              const rawNt = (clip.timeRemapEnabled && clip.keyframes?.timeRemap?.length > 0 && typeof this.evalClipKeyframedValue === 'function')
                ? this.evalClipKeyframedValue(clip, 'timeRemap', localT, localT)
                : (clip.reversed
                  ? ((clip.trimIn || 0) + Math.max(0, clip.duration - localT) * spd)
                  : ((clip.trimIn || 0) + localT * spd));
              const nt = clamp(rawNt, 0, Math.max(0.01, pc.comp?.duration || 3600));
              syncList(pc.clips, pc.tracks, pcInRange ? nt : -1, depth + 1, Boolean(parentRev) !== Boolean(clip.reversed));
            }
            continue;
          }
          if (clip.kind !== 'video' && clip.kind !== 'audio') continue;
          const inRange = tSec >= clip.start && tSec < clip.start + clip.duration;
          if (!inRange) {
            const existing = this.clipMediaEls.get(clip.id);
            if (existing && !existing.paused) try { existing.pause(); } catch {}
            continue;
          }
          const effRev = Boolean(parentRev) !== Boolean(clip.reversed);
          if (clip.kind === 'video' && (this.chiEngine?.shouldUseRustVideo ? this.chiEngine.shouldUseRustVideo(clip, effRev) : (effRev && this.chiEngine?.canServeRustReverse?.(clip)))) {
            const existing = this.clipMediaEls.get(clip.id);
            if (existing && !existing.paused) try { existing.pause(); } catch {}
            const speed = clamp(clip.speed || 1, 0.1, 8.0);
            const localT = clamp(tSec - clip.start, 0, clip.duration);
            const maxSrc = Math.max(0.05, clip.sourceDuration || 3600);
            const rawSrcT = clip.freezeFrame
              ? (clip.freezeTime ?? clip.trimIn ?? 0)
              : (clip.reversed
                ? ((clip.trimIn || 0) + Math.max(0, clip.duration - localT) * speed)
                : ((clip.trimIn || 0) + localT * speed));
            const srcT = clamp(rawSrcT, 0, Math.max(0, maxSrc - 0.02));
            const dims = this.getRenderDims(false);
            this.chiEngine.prefetchRustVideo(clip, srcT, dims.w, dims.h, effRev ? -1 : 1);
            continue;
          }
          const webAudioOwned = this.isClipAudioManagedByWebAudio(clip);
          // Standalone audio clips managed by Web Audio don't need HTMLAudioElement playback at all!
          if (clip.kind === 'audio' && webAudioOwned) {
            const existingAudio = this.clipMediaEls.get(clip.id);
            if (existingAudio && !existingAudio.paused) try { existingAudio.pause(); } catch {}
            continue;
          }

          const el = this.ensureClipMediaElement(clip);
          if (!el) continue;
          const meta = this.clipSeekMeta.get(clip.id) || { lastSeekMs: 0, lastFrameCanvas: null };
          this.clipSeekMeta.set(clip.id, meta);

          const effT = (playing && this.shuttleSpeed > 0)
            ? tSec
            : (typeof this.getPosterizedTimeForClip === 'function' ? this.getPosterizedTimeForClip(clip, tSec) : tSec);
          const speed = clamp(clip.speed || 1, 0.1, 8.0);
          const localT = clamp(effT - clip.start, 0, clip.duration);
          const maxSrcDur = Math.max(0.05, clip.sourceDuration || (el.duration > 0 && Number.isFinite(el.duration) ? el.duration : 100));
          const rawTargetSrcTime = clip.freezeFrame
            ? (clip.freezeTime ?? clip.trimIn ?? 0)
            : clip.reversed
              ? ((clip.trimIn || 0) + Math.max(0, clip.duration - localT) * speed)
              : ((clip.trimIn || 0) + localT * speed);
          const targetSrcTime = clamp(rawTargetSrcTime, 0, Math.max(0, maxSrcDur - 0.02));

          if (webAudioOwned || clip.reversed) {
            // Reversed video plays via exact frame seeking + Web Audio reversed buffer (HTML5 <video> cannot play negative rate)
            if (!el.muted) el.muted = true;
          } else {
            const vol = this.computeClipAudioGain(clip, tracksArr, localT);
            el.muted = vol <= 0.001;
            el.volume = clamp(vol, 0, 1);
          }

          const paceMul = (playing && this.shuttleSpeed > 0 && this._cachePaceScale && this._cachePaceScale < 0.98)
            ? this._cachePaceScale : 1.0;
          const targetRate = clamp(Math.abs(this.shuttleSpeed) * speed * paceMul, 0.1, 8.0);
          if (Math.abs(el.playbackRate - targetRate) > 0.04) {
            try { el.playbackRate = targetRate; } catch {}
          }

          if (playing && this.shuttleSpeed > 0 && !clip.reversed) {
            const drift = Math.abs(el.currentTime - targetSrcTime);
            const needSeek = el.ended || (forceSeek && drift > 0.05) || (drift > 0.22 && nowMs - meta.lastSeekMs > 450 && !el.seeking);
            if (needSeek) {
              try {
                el.currentTime = targetSrcTime;
                meta.lastSeekMs = nowMs;
              } catch {}
            }
            if (el.paused || el.ended) {
              if (el.readyState >= 2) {
                el.play().catch(() => {});
              } else if (!el._chiPendingPlay) {
                el._chiPendingPlay = true;
                el.addEventListener('canplay', () => {
                  el._chiPendingPlay = false;
                  if (this.isPlaying && !this._aeCachingPass && this.shuttleSpeed > 0) {
                    el.play().catch(() => {});
                  }
                }, { once: true });
              }
            }
          } else {
            // Paused scrubbing or reverse shuttle — NEVER cancel in-flight H.264 seeks during active scrub!
            if (!el.paused) el.pause();
            const drift = Math.abs(el.currentTime - targetSrcTime);
            const scrubActive = Boolean(this._scrubbing) && !forceSeek;
            if (scrubActive) {
              if (el.seeking) {
                el._chiPendingSeekTime = targetSrcTime;
                if (!el._chiPendingSeekWired) {
                  el._chiPendingSeekWired = true;
                  el.addEventListener('seeked', () => {
                    el._chiPendingSeekWired = false;
                    if (typeof el._chiPendingSeekTime === 'number' && !this.isPlaying) {
                      const nextT = el._chiPendingSeekTime;
                      el._chiPendingSeekTime = null;
                      if (Math.abs(el.currentTime - nextT) > 0.025) {
                        try { el.currentTime = nextT; } catch {}
                      } else {
                        this.requestCompRender();
                      }
                    }
                  }, { once: true });
                }
              } else if (drift > 0.03 && nowMs - meta.lastSeekMs >= 42) {
                try {
                  el._chiPendingSeekTime = null;
                  el.currentTime = targetSrcTime;
                  meta.lastSeekMs = nowMs;
                } catch {}
              }
            } else if ((forceSeek && drift > 0.015) || (drift > 0.03 && !el.seeking)) {
              try {
                el._chiPendingSeekTime = null;
                el.currentTime = targetSrcTime;
                meta.lastSeekMs = nowMs;
              } catch {}
            }
          }
        }
      };
      syncList(this.clips, this.tracks, timeSec, 0);
    }

    play(speed = 1) {
      this.shuttleSpeed = speed;
      this.isPlaying = true;
      this._lastRenderedPlayFrame = -1;
      this._aeStepGen = (this._aeStepGen || 0) + 1;
      this._aeStepInFlight = false;
      this._aeStepNextDuePerf = 0;
      this._aeCachingPass = false;
      this._videosPausedForCache = false;
      this.lastTickTs = performance.now();
      const ws = document.getElementById('tl-workspace');
      if (ws) ws.classList.add('is-playing');
      const btn = document.getElementById('tl-tr-play');
      if (btn) btn.innerHTML = '<i class="ph ph-pause"></i>';
      const fps = Math.max(1, this.comp.fps || 30);
      const curF = Math.max(0, Math.floor(this.playhead * fps + 1e-4));
      const eng = this.chiEngine;
      if (eng && typeof eng.cancelBackgroundCache === 'function') eng.cancelBackgroundCache();
      if (eng && typeof eng.warmHotWindow === 'function') eng.warmHotWindow(curF, 12);
      if (this.isOpen && !this.rafId) this.startLoop();
      const frameBudget = 1000 / fps;
      const startInCachePass = Math.abs(speed - 1) < 0.001 && eng && this.chiGraphics?.cacheEnabled
        && !eng.isFrameCached(curF)
        && (eng.needsCacheAt ? eng.needsCacheAt(curF) : eng.hasAnyEffectOrCompositeAt(this.playhead));
      this._aeAudioAllowed = false;
      this._aeSmoothedStepMs = 0;
      this._aeAudioRate = 1;
      this._aeAudioGainTarget = 1;
      this._aeAudioAnchorComp = this.playhead;
      this._aeAudioAnchorPerf = performance.now();
      if (!startInCachePass) {
        this.startWebAudioPlayback(this.playhead, speed);
        this.syncMediaElementsForTime(this.playhead, true, true);
      } else {
        this._aeCachingPass = true;
        this.anchorPlayClock(this.playhead);
      }
    }

    pause() {
      this.isPlaying = false;
      this.shuttleSpeed = 1;
      this._lastRenderedPlayFrame = -1;
      this._aeStepGen = (this._aeStepGen || 0) + 1;
      this._aeStepInFlight = false;
      this._aeCachingPass = false;
      this._aeAudioAllowed = false;
      this._aeSmoothedStepMs = 0;
      this._aeAudioRate = 1;
      this._aeAudioGainTarget = 1;
      this._aeStepNextDuePerf = 0;
      this._videosPausedForCache = false;
      this.stopWebAudioPlayback();
      if (this.drawRuler) this.drawRuler();
      const ws = document.getElementById('tl-workspace');
      if (ws) ws.classList.remove('is-playing');
      const btn = document.getElementById('tl-tr-play');
      if (btn) btn.innerHTML = '<i class="ph ph-play"></i>';
      for (const el of this.clipMediaEls.values()) {
        try { if (!el.paused) el.pause(); } catch {}
      }
      this.syncExpandedSubRowValues();
      this.syncLiveFxDrawerIfAnimated();
      this.updateMonitorGizmo();
      this.requestCompRender();
    }

    togglePlay() {
      if (this.isPlaying) this.pause();
      else this.play(1);
    }

    syncLiveFxDrawerIfAnimated() {
      if (!this.fxDrawerOpen || this.fxDrawerTab !== 'controls') return;
      const ae = document.activeElement;
      if (ae && ae.closest && ae.closest('#tl-fx-drawer-body')) return;
      const clip = this.getPrimarySelectedClip();
      if (!clip || !clip.keyframes) return;
      const hasFxKf = Object.keys(clip.keyframes).some((k) => k.startsWith('fx:') && clip.keyframes[k]?.length > 0);
      if (hasFxKf) this.renderFxDrawer();
    }

    seek(sec, opts = null) {
      const scrubbing = Boolean(opts && opts.scrubbing);
      this._aeStepGen = (this._aeStepGen || 0) + 1;
      this._aeStepInFlight = false;
      this._lastRenderedPlayFrame = -1;
      this._aeStepNextDuePerf = 0;
      this._aeAudioAnchorComp = sec;
      this._aeAudioAnchorPerf = performance.now();
      this.playhead = clamp(sec, 0, this.comp.duration);
      const fps = Math.max(1, this.comp.fps || 30);
      const curF = Math.max(0, Math.floor(this.playhead * fps + 1e-4));

      // Always move the red playhead needle + timecode IMMEDIATELY at 120fps!
      this.updatePlayheadVisuals();

      if (scrubbing && !this.isPlaying) {
        const nowMs = performance.now();
        const eng = this.chiEngine;
        const isCached = Boolean(eng && this.chiGraphics?.cacheEnabled && eng.isFrameCached(curF));
        // Throttle heavy media seeks & uncached compositor redraws so the red playhead NEVER lags!
        if (!isCached) {
          this.syncMediaElementsForTime(this.playhead, false, false);
        }
        if (nowMs - (this._lastScrubSubRowTs || 0) >= 65) {
          this._lastScrubSubRowTs = nowMs;
          this.syncExpandedSubRowValues();
        }
        if (isCached || nowMs - (this._lastScrubRenderTs || 0) >= 34) {
          this._lastScrubRenderTs = nowMs;
          this.requestCompRender();
        }
        return;
      }

      if (this.chiEngine && typeof this.chiEngine.warmHotWindow === 'function') {
        this.chiEngine.warmHotWindow(curF, 12);
      }
      if (this.isPlaying && !this._aeCachingPass) {
        this.startWebAudioPlayback(this.playhead, this.shuttleSpeed);
      }
      this.syncMediaElementsForTime(this.playhead, this.isPlaying, true);
      if (!this.isPlaying) {
        this.syncExpandedSubRowValues();
        this.renderInspector();
        this.syncLiveFxDrawerIfAnimated();
      }
      this.requestCompRender();
    }

    syncExpandedSubRowValues() {
      const list = document.getElementById('tl-tracks-list');
      if (!list) return;
      list.querySelectorAll('.tl-sub-row[data-sub-row-clip]').forEach((row) => {
        const clip = this.clips.find((c) => c.id === row.dataset.subRowClip);
        if (!clip) return;
        const prop = row.dataset.subRowProp;
        const localT = clamp(this.playhead - clip.start, 0, clip.duration);

        if (prop === 'pos') {
          const kx = clip.keyframes?.x || [];
          const ky = clip.keyframes?.y || [];
          const toggleBtn = row.querySelector('[data-kf-toggle]');
          if (toggleBtn) {
            const onKf = kx.some((k) => Math.abs(k.t - localT) < 0.04) || ky.some((k) => Math.abs(k.t - localT) < 0.04);
            toggleBtn.classList.toggle('on-kf', onKf);
          }
          const xInp = row.querySelector('.tl-sub-val[data-sub-prop="x"]');
          const yInp = row.querySelector('.tl-sub-val[data-sub-prop="y"]');
          if (xInp && document.activeElement !== xInp) {
            xInp.value = String(Math.round(evalKeyframed(this.getPropBaseValue(clip, 'x'), kx, localT)));
          }
          if (yInp && document.activeElement !== yInp) {
            yInp.value = String(Math.round(evalKeyframed(this.getPropBaseValue(clip, 'y'), ky, localT)));
          }
          return;
        }

        const kfList = clip.keyframes?.[prop] || [];
        const raw = evalKeyframed(this.getPropBaseValue(clip, prop), kfList, localT);

        const toggleBtn = row.querySelector('[data-kf-toggle]');
        if (toggleBtn) {
          const onKf = kfList.some((k) => Math.abs(k.t - localT) < 0.04);
          toggleBtn.classList.toggle('on-kf', onKf);
        }

        const numInp = row.querySelector('.tl-sub-val[data-sub-clip]');
        if (numInp && document.activeElement !== numInp) {
          const step = parseFloat(numInp.step) || 1;
          const n = Number(raw);
          numInp.value = Number.isInteger(step) ? String(Math.round(n)) : String(+n.toFixed(2));
          return;
        }

        const colInp = row.querySelector('.tl-sub-color[data-sub-clip]');
        if (colInp && document.activeElement !== colInp) {
          const hex = isHexColor(raw) ? raw : '#ffffff';
          colInp.value = hex;
          colInp.title = hex.toUpperCase();
          return;
        }

        const boolBtn = row.querySelector('.tl-sub-bool[data-sub-clip]');
        if (boolBtn) {
          const on = Boolean(raw);
          boolBtn.classList.toggle('on', on);
          boolBtn.dataset.subVal = on ? '1' : '0';
          boolBtn.textContent = on ? 'ON' : 'OFF';
          return;
        }

        const selEl = row.querySelector('.tl-sub-select[data-sub-clip]');
        if (selEl && document.activeElement !== selEl) {
          selEl.value = String(raw ?? '');
        }
      });
    }

    stepFrame(delta) {
      this.pause();
      this.seek(this.playhead + delta / this.comp.fps);
    }

    startLoop() {
      if (this.rafId) return;
      this.lastTickTs = performance.now();
      this._lastRenderedPlayFrame = -1;
      const tick = (now) => {
        this.rafId = null;
        if (!this.isOpen) return;
        try {
          const dt = Math.min(0.08, (now - this.lastTickTs) / 1000);
          this.lastTickTs = now;

          if (this.isPlaying) {
            const fps = Math.max(1, this.comp.fps || 30);
            const frameBudget = 1000 / fps;
            const lo = this.comp.loopWorkArea ? this.comp.workIn : 0;
            const hi = this.comp.loopWorkArea ? this.comp.workOut : this.comp.duration;
            const eng = this.chiEngine;
            const curFrame = Math.max(0, Math.floor(this.playhead * fps + 1e-4));

            // TRUE AFTER EFFECTS NO-SKIP SEQUENTIAL CACHING PLAYBACK:
            // When playing 1x with RAM Cache enabled, NEVER skip an uncached composited/effected frame to chase realtime!
            // Scan EVERY frame from (_lastRenderedPlayFrame + 1) up to the Master Clock target; mark void gaps green immediately,
            // and force strictly sequential frame-by-frame seek -> render -> cache (slowing video & audio cleanly as needed)
            // until we hit cached (green) frames, then release smoothly to locked 1.0x real-time!
            const cacheOn = Boolean(eng && this.chiGraphics?.cacheEnabled);
            const isNormal1x = Math.abs(this.shuttleSpeed - 1) < 0.001;
            const totalCompFrames = Math.max(1, Math.ceil(Math.max(0.04, this.comp.duration || 1) * fps));
            let masterNext = (this._aeCachingPass || !cacheOn) ? this.playhead : this.getMasterPlayTime();
            if (this.shuttleSpeed > 0 && !this._aeCachingPass) masterNext = Math.max(this.playhead, masterNext);
            const wantNextF = Math.min(totalCompFrames - 1, Math.max(0, Math.floor(masterNext * fps + 1e-4)));

            let seqFrameIdx = -1;
            if (isNormal1x && cacheOn) {
              const getState = eng.getFrameCacheState
                ? (f) => eng.getFrameCacheState(f)
                : (f) => ({
                    isVoid: Boolean(eng.isFrameVoid?.(f)),
                    needsCache: eng.needsCacheAt ? eng.needsCacheAt(f) : eng.hasAnyEffectOrCompositeAt(f / fps),
                    isCached: eng.isFrameCached(f),
                  });
              const scanStart = this._aeCachingPass
                ? curFrame
                : (this._lastRenderedPlayFrame >= 0 && wantNextF > this._lastRenderedPlayFrame
                    ? this._lastRenderedPlayFrame + 1
                    : curFrame);
              const scanEnd = Math.min(totalCompFrames - 1, Math.max(curFrame, wantNextF));
              for (let sf = scanStart; sf <= scanEnd; sf++) {
                const st = getState(sf);
                if (st.isVoid) {
                  eng.markVoidFrameCached?.(sf);
                  continue;
                }
                if (st.needsCache && !st.isCached) {
                  seqFrameIdx = sf;
                  break;
                }
              }
              if (seqFrameIdx < 0) {
                const cst = getState(curFrame);
                if (!cst.isVoid && cst.needsCache && !cst.isCached) seqFrameIdx = curFrame;
              }
            }

            if (seqFrameIdx >= 0) {
              if (!this._aeCachingPass) {
                this._aeCachingPass = true;
                this._aeStepNextDuePerf = 0;
                this._aeAudioAllowed = true;
                this._aeAudioRate = 1;
                this._aeAudioAnchorComp = seqFrameIdx / fps;
                this._aeAudioAnchorPerf = performance.now();
                for (const el of this.clipMediaEls.values()) {
                  try { if (!el.paused) el.pause(); } catch {}
                }
              }
              if (this.playhead !== seqFrameIdx / fps && !this._aeStepInFlight) {
                this.playhead = clamp(seqFrameIdx / fps, lo, Math.max(lo, hi));
              }
              if (!this._aeStepInFlight) {
                const nowDue = performance.now();
                if (this._aeStepNextDuePerf && nowDue < this._aeStepNextDuePerf) {
                  this.rafId = requestAnimationFrame(tick);
                  return;
                }
                this._aeStepInFlight = true;
                const myGen = this._aeStepGen || 0;
                const stepFrameIdx = seqFrameIdx;
                const stepTime = stepFrameIdx / fps;
                const stepWallStart = nowDue;
                const stepDueBase = this._aeStepNextDuePerf || nowDue;

                // Smoothly slow down Web Audio to match actual frame caching speed (clamped >= 0.25x, muted softly only below 0.25x)
                const estStepMs = this._aeSmoothedStepMs || frameBudget;
                const desiredRate = clamp(frameBudget / Math.max(frameBudget, estStepMs), 0.25, 1.0);
                const tooSlowForAudio = estStepMs > frameBudget * 4.2;
                this._aeAudioRate = desiredRate;
                this._aeAudioGainTarget = tooSlowForAudio ? 0.0 : 1.0;
                this._aeAudioAllowed = true;
                if (this._audioCtx && !this._webAudioStalledFallback) {
                  const estAudioPos = (this._aeAudioAnchorComp ?? stepTime) + Math.max(0, (nowDue - (this._aeAudioAnchorPerf ?? nowDue)) / 1000) * (this._aeLastAudioRate || 1);
                  const drift = Math.abs(estAudioPos - stepTime);
                  const hasSrcs = Array.isArray(this._webAudioSources) && this._webAudioSources.length > 0;
                  if (!tooSlowForAudio && (!hasSrcs || drift > 0.28)) {
                    this._aeAudioAnchorComp = stepTime;
                    this._aeAudioAnchorPerf = nowDue;
                    this._aeLastAudioRate = desiredRate;
                    this.startWebAudioPlayback(stepTime, desiredRate);
                  } else if (hasSrcs) {
                    const tNow = this._audioCtx.currentTime;
                    this._aeLastAudioRate = desiredRate;
                    if (this._audioMasterGain) {
                      try { this._audioMasterGain.gain.setTargetAtTime(this._aeAudioGainTarget, tNow, 0.04); } catch {}
                    }
                    for (let ai = 0; ai < this._webAudioSources.length; ai++) {
                      const entry = this._webAudioSources[ai];
                      try {
                        entry.src.playbackRate.setTargetAtTime(clamp((entry.baseRate || 1) * desiredRate, 0.1, 8.0), tNow, 0.06);
                      } catch {}
                    }
                    this.updateWebAudioLiveGains(stepTime);
                  }
                }

                eng.seekAllVideosToTime(stepTime, 1000).then(async () => {
                  if (!this.isPlaying || myGen !== (this._aeStepGen || 0)) {
                    this._aeStepInFlight = false;
                    return;
                  }
                  if (typeof eng.renderAndCacheFrameSyncAsync === 'function') {
                    await eng.renderAndCacheFrameSyncAsync(stepTime, stepFrameIdx);
                  } else {
                    eng.renderAndCacheFrameSync(stepTime, stepFrameIdx);
                  }
                  if (typeof eng.waitForPutSlot === 'function') await eng.waitForPutSlot(6);
                  if (!this.isPlaying || myGen !== (this._aeStepGen || 0)) {
                    this._aeStepInFlight = false;
                    return;
                  }
                  const donePerf = performance.now();
                  const wallStepMs = Math.max(1, donePerf - stepWallStart);
                  this._aeSmoothedStepMs = this._aeSmoothedStepMs
                    ? (this._aeSmoothedStepMs * 0.72 + wallStepMs * 0.28)
                    : wallStepMs;
                  this._lastRenderedPlayFrame = stepFrameIdx;
                  this.updatePlayheadVisuals();
                  let nextT = (stepFrameIdx + 1) / fps;
                  if (nextT >= hi - 0.0005) {
                    nextT = lo;
                    this._lastRenderedPlayFrame = -1;
                    this._aeAudioAnchorComp = lo;
                    this._aeAudioAnchorPerf = donePerf;
                    this.stopWebAudioPlayback();
                  }
                  this.playhead = clamp(nextT, lo, Math.max(lo, hi));
                  this.lastTickTs = donePerf;
                  // Lock pacing strictly >= frameBudget per frame so caching NEVER plays sped up beyond 1.0x!
                  this._aeStepNextDuePerf = Math.max(donePerf, stepDueBase + frameBudget);
                  this._aeStepInFlight = false;
                }).catch(() => {
                  this._aeStepInFlight = false;
                });
              }
              this.rafId = requestAnimationFrame(tick);
              return;
            }

            // Returning from AE Sequential Caching Pass into cached (green) real-time playback: re-sync Web Audio cleanly at 1.0x!
            let resumedFromCachePass = false;
            if (this._aeCachingPass) {
              this._aeCachingPass = false;
              this._aeAudioAllowed = false;
              this._aeAudioGainTarget = 1.0;
              this._aeAudioRate = 1.0;
              this._aeStepNextDuePerf = 0;
              resumedFromCachePass = true;
              this.anchorPlayClock(this.playhead);
              this.startWebAudioPlayback(this.playhead, this.shuttleSpeed);
              if (this.drawRuler) this.drawRuler();
            }

            // Sample-accurate monotonic Master Clock (AudioContext hardware clock -> performance.now fallback)
            // Eliminates Chromium <video>.currentTime jitter, startup stalls, and backward frame jumps!
            let next = resumedFromCachePass ? this.playhead : this.getMasterPlayTime();
            if (this.shuttleSpeed > 0 && !resumedFromCachePass) {
              next = Math.max(this.playhead, next);
            }
            this._cachePaceScale = 1.0;
            let wrapped = false;
            if (next >= hi) {
              next = lo;
              wrapped = true;
              if (eng && typeof eng.warmHotWindow === 'function') {
                eng.warmHotWindow(Math.max(0, Math.floor(lo * fps + 1e-4)), 12);
              }
              this.startWebAudioPlayback(lo, this.shuttleSpeed);
            } else if (next < lo) {
              next = lo;
              this.pause();
            }

            this.playhead = next;
            if (this.isPlaying) {
              // WASAPI Stall Watchdog: if Chromium's AudioContext stays frozen at currentTime==0 for >180ms, wake it & fall back to <video> audio so audio NEVER goes silent!
              if (this.shuttleSpeed > 0 && this._audioCtx && !this._webAudioStalledFallback && this._playAudioWatchStartPerf) {
                const ctxMoved = this._audioCtx.currentTime > (this._playAudioWatchStartCtxT ?? 0) + 0.001;
                if (ctxMoved) {
                  this._playAudioWatchStartPerf = 0; // Verified alive!
                } else if (performance.now() - this._playAudioWatchStartPerf > 180) {
                  this._playAudioWatchStartPerf = 0;
                  this._webAudioStalledFallback = true;
                  this.stopWebAudioPlayback();
                  // Wake AudioContext cleanly in background for next Play while immediately unmuting <video> audio!
                  try { this._audioCtx.suspend().then(() => this._audioCtx.resume()).catch(() => {}); } catch {}
                }
              }
              // Self-healing Web Audio watchdog: if any active clip has decoded PCM audio but isn't playing yet, start it immediately!
              if (this.shuttleSpeed > 0 && !this._webAudioStalledFallback && !wrapped && !resumedFromCachePass && this.hasActiveUnscheduledWebAudio(this.playhead)) {
                this._lastAudioRescueTs = performance.now();
                this.startWebAudioPlayback(this.playhead, this.shuttleSpeed);
              }
              this.updateWebAudioLiveGains(this.playhead);
              if (wrapped || resumedFromCachePass || now - (this._lastMediaSyncTs || 0) >= 28) {
                this._lastMediaSyncTs = now;
                this.syncMediaElementsForTime(this.playhead, true, wrapped || resumedFromCachePass);
              }
            }
            if (wrapped || resumedFromCachePass || now - (this._lastPlayheadUiTs || 0) >= 24) {
              this._lastPlayheadUiTs = now;
              this.updatePlayheadVisuals();
            }
            // Pace compositor renders cleanly:
            // - Cached (green) frames & non-video comps: exact comp FPS boundary (0.06ms VRAM blit!)
            // - Uncached live plain <video>: redraw ONLY when requestVideoFrameCallback delivers a brand-new hardware frame (eliminates duplicate 4K blits!)
            const nextFrame = Math.floor(this.playhead * fps + 1e-4);
            const curIsCached = Boolean(eng && this.chiGraphics?.cacheEnabled && eng.isFrameCached(nextFrame));
            const vfcArrived = !curIsCached && Boolean(this._videoFrameArrived);
            if (vfcArrived) this._videoFrameArrived = false;
            const isPlainActiveVideo = !curIsCached && this.clips.length === 1 && this.clips[0].kind === 'video'
              && this.playhead >= this.clips[0].start && this.playhead < this.clips[0].start + this.clips[0].duration
              && (!eng || !eng.hasAnyEffectOrCompositeAt(this.playhead));
            const nowPerf = performance.now();
            const vfcFallbackDue = isPlainActiveVideo && (!this._lastPlainVideoRenderTs || nowPerf - this._lastPlainVideoRenderTs > 65);
            const needRender = wrapped || resumedFromCachePass || this._renderQueued
              || (isPlainActiveVideo ? (vfcArrived || vfcFallbackDue) : (vfcArrived || nextFrame !== this._lastRenderedPlayFrame));
            if (needRender) {
              this._renderQueued = false;
              this._lastRenderedPlayFrame = nextFrame;
              if (isPlainActiveVideo) this._lastPlainVideoRenderTs = nowPerf;
              try {
                this.renderFrameAt(this.playhead, false);
              } catch (renderErr) {
                console.error('[Timeline] renderFrameAt error (self-healing):', renderErr);
              }
            }
          } else if (this._renderQueued) {
            this._renderQueued = false;
            try {
              this.renderFrameAt(this.playhead, false);
            } catch (renderErr) {
              console.error('[Timeline] renderFrameAt error (paused, self-healing):', renderErr);
            }
          }
        } catch (loopErr) {
          console.error('[Timeline] Render loop tick error (self-healing):', loopErr);
        } finally {
          if (this.isOpen && (this.isPlaying || this._renderQueued) && !this.rafId) {
            this.rafId = requestAnimationFrame(tick);
          }
        }
      };
      this.rafId = requestAnimationFrame(tick);
    }

    stopLoop() {
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    // ========================================================================
    // 9. UI Rendering (Media Bin, Inspector, FX Stack, Ruler, Tracks)
    // ========================================================================

    renderAll() {
      this.renderMediaBin();
      this.renderInspector();
      this.renderFxStrip();
      if (this.fxDrawerOpen) this.renderFxDrawer();
      this.renderTracks();
      this.drawRuler();
      this.updatePlayheadVisuals();
      this.updateUndoButtons();
    }

    renderMediaBin() {
      const list = document.getElementById('tl-bin-list');
      const count = document.getElementById('tl-bin-count');
      if (!list) return;
      if (count) count.textContent = String(this.mediaBin.length);

      if (this.mediaBin.length === 0) {
        list.innerHTML = `<div class="tl-bin-empty" id="tl-bin-empty-drop">Click + Import or drop video, audio, or image files here</div>`;
        const emp = list.querySelector('#tl-bin-empty-drop');
        if (emp) emp.onclick = () => this.importViaDialog();
        return;
      }

      list.innerHTML = this.mediaBin.map((m) => `
        <div class="tl-bin-item ${m.id === this.selectedMediaId ? 'selected' : ''}" draggable="true" data-media-id="${m.id}" title="${escapeHtml(m.name)} (${m.width}x${m.height})">
          <span class="tl-bin-badge">${m.kind.slice(0, 3)}</span>
          <div class="tl-bin-meta">
            <div class="tl-bin-name">${escapeHtml(m.name)}</div>
            <div class="tl-bin-sub">${m.kind === 'audio' ? formatShortTime(m.duration) : `${m.width}x${m.height} · ${formatShortTime(m.duration)}`}</div>
          </div>
          <button type="button" class="tl-bin-add" data-add-media="${m.id}" title="Add to Timeline at Playhead">+</button>
        </div>
      `).join('');

      list.onclick = (e) => {
        if (e.target === list && this.selectedMediaId) {
          this.selectMediaBinItem(null);
        }
      };

      list.querySelectorAll('.tl-bin-add').forEach((btn) => {
        btn.onclick = (e) => {
          e.stopPropagation();
          e.currentTarget.blur();
          const m = this.mediaBin.find((x) => x.id === btn.dataset.addMedia);
          if (m) this.addClipFromMedia(m, null, this.playhead);
        };
      });

      list.querySelectorAll('.tl-bin-item').forEach((row) => {
        row.onclick = (e) => {
          if (e.target.closest('.tl-bin-add')) return;
          e.stopPropagation();
          if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
          this.selectMediaBinItem(row.dataset.mediaId);
        };
        row.ondragstart = (e) => {
          try { e.dataTransfer.clearData(); } catch {}
          e.dataTransfer.effectAllowed = 'copyMove';
          e.dataTransfer.setData('text/grainrad-media', row.dataset.mediaId);
          this._activeBinDrag = { kind: 'media', id: row.dataset.mediaId, mediaIds: [row.dataset.mediaId], compIds: [] };
        };
        row.ondragend = () => { this._activeBinDrag = null; };
        row.ondblclick = () => {
          const m = this.mediaBin.find((x) => x.id === row.dataset.mediaId);
          if (m) this.addClipFromMedia(m, null, this.playhead);
        };
        row.oncontextmenu = (e) => {
          e.preventDefault();
          e.stopPropagation();
          const m = this.mediaBin.find((x) => x.id === row.dataset.mediaId);
          if (m) {
            this.selectMediaBinItem(m.id);
            this.openContextMenu(e.clientX, e.clientY, { area: 'bin-item', media: m });
          }
        };
      });
    }

    renderInspector() {
      this.renderContextBar();
      if (this.fxDrawerOpen && this.fxDrawerTab === 'props') {
        const ae = document.activeElement;
        if (ae && ae.closest && ae.closest('#tl-fx-drawer-body')) return;
        this.renderFxDrawer();
      }
    }

    // Keep workspace clean: no full-width horizontal tool banner bar (controls live in Inspector!)
    renderContextBar() {
      const bar = document.getElementById('chi-context-bar');
      if (bar) {
        bar.style.display = 'none';
        bar.innerHTML = '';
      }
      return;
      /* Legacy disabled context bar kept out of UI */
      const ae = document.activeElement;
      if (ae && bar.contains(ae)) return; // Don't clobber active typing/scrubbing inside context bar

      const clip = this.getPrimarySelectedClip();
      const media = clip?.mediaId ? this.mediaBin.find((m) => m.id === clip.mediaId) : null;
      const isSolid = Boolean(clip && (clip.isSolid || clip.solidProps || media?.isSolid));
      const isPen = this.activeTool === 'pen';
      const isShape = clip?.kind === 'shape';
      const isText = clip?.kind === 'text';
      const isModel3D = clip?.kind === 'model3d';
      const isExtrudable3D = Boolean(clip && clip.is3D && !isModel3D && clip.kind !== 'camera' && clip.kind !== 'light' && clip.kind !== 'null' && clip.kind !== 'adjustment');

      if (!isSolid && !isPen && !isShape && !isText && !isModel3D && !isExtrudable3D) {
        bar.style.display = 'none';
        bar.innerHTML = '';
        return;
      }

      const localT = clip ? clamp(this.playhead - clip.start, 0, clip.duration) : 0;
      const parts = [];

      if (isSolid) {
        if (!clip.solidProps) clip.solidProps = { color: '#2563eb', width: media?.width || this.comp.width, height: media?.height || this.comp.height };
        if (!clip.solidProps.color) clip.solidProps.color = '#2563eb';
        if (!clip.solidProps.width) clip.solidProps.width = media?.width || this.comp.width;
        if (!clip.solidProps.height) clip.solidProps.height = media?.height || this.comp.height;
        const sp = clip.solidProps;
        const curCol = String(evalKeyframed(sp.color, clip.keyframes?.['sld:color'], localT) || '#2563eb');
        parts.push(`
          <span class="chi-ctx-tag"><i class="ph ph-square-half-bottom"></i>Solid Matte</span>
          <label class="chi-ctx-ctrl"><span>Color</span><input type="color" id="chi-cb-solid-col" class="chi-color-swatch" value="${escapeHtml(isHexColor(curCol) ? curCol : '#2563eb')}"></label>
          <input type="text" id="chi-cb-solid-hex" class="tl-input tl-num" value="${escapeHtml(curCol.toUpperCase())}" style="width:68px; height:22px; font-size:10.5px;">
          <span class="tl-sep"></span>
          <label class="chi-ctx-ctrl"><span>W</span><input type="number" id="chi-cb-solid-w" class="tl-input tl-num" min="4" max="7680" value="${Math.round(sp.width)}" style="width:58px; height:22px;"></label>
          <label class="chi-ctx-ctrl"><span>H</span><input type="number" id="chi-cb-solid-h" class="tl-input tl-num" min="4" max="4320" value="${Math.round(sp.height)}" style="width:58px; height:22px;"></label>
          <button type="button" id="chi-cb-solid-fit" class="tl-btn" style="height:22px; font-size:10px; padding:0 8px;">Comp Size</button>
        `);
      } else if (isPen) {
        const pathClip = isShape && clip.shapeProps?.type === 'path' ? clip : null;
        const sp = pathClip?.shapeProps || { fillMode: 'none', fillColor: '#ffffff', strokeEnabled: true, strokeColor: '#5ba8ff', strokeWidth: 5, closed: false };
        parts.push(`
          <span class="chi-ctx-tag"><i class="ph ph-pen-nib"></i>Pen Tool</span>
          ${pathClip ? `
            <span class="chi-ctx-ctrl"><span>Fill</span><input type="checkbox" id="chi-cb-shp-fon" ${sp.fillMode !== 'none' ? 'checked' : ''}><input type="color" id="chi-cb-shp-fc" class="chi-color-swatch" value="${escapeHtml(sp.fillColor || '#ffffff')}"></span>
            <span class="tl-sep"></span>
            <span class="chi-ctx-ctrl"><span>Stroke</span><input type="checkbox" id="chi-cb-shp-son" ${sp.strokeEnabled !== false ? 'checked' : ''}><input type="color" id="chi-cb-shp-sc" class="chi-color-swatch" value="${escapeHtml(sp.strokeColor || '#5ba8ff')}"><input type="number" id="chi-cb-shp-sw" class="tl-input tl-num" min="0" max="120" value="${Math.round(sp.strokeWidth || 5)}" style="width:44px; height:22px;"></span>
            ${!sp.closed ? `<button type="button" id="chi-cb-pen-close" class="tl-btn" style="height:22px; font-size:10px;">Close Path</button>` : ''}
            <button type="button" id="chi-cb-pen-new" class="tl-btn" style="height:22px; font-size:10px;">New Path</button>
          ` : ''}
        `);
      } else if (isShape) {
        const sp = clip.shapeProps;
        parts.push(`
          <span class="chi-ctx-tag"><i class="ph ph-shapes"></i>Shape</span>
          <span class="chi-ctx-ctrl"><span>Fill</span><input type="checkbox" id="chi-cb-shp-fon" ${sp.fillMode !== 'none' ? 'checked' : ''}><input type="color" id="chi-cb-shp-fc" class="chi-color-swatch" value="${escapeHtml(sp.fillColor || '#ffffff')}"></span>
          <span class="tl-sep"></span>
          <span class="chi-ctx-ctrl"><span>Stroke</span><input type="checkbox" id="chi-cb-shp-son" ${sp.strokeEnabled ? 'checked' : ''}><input type="color" id="chi-cb-shp-sc" class="chi-color-swatch" value="${escapeHtml(sp.strokeColor || '#5ba8ff')}"><input type="number" id="chi-cb-shp-sw" class="tl-input tl-num" min="0" max="200" value="${Math.round(sp.strokeWidth || 6)}" style="width:46px; height:22px;"></span>
          ${(sp.type === 'rect' || sp.type === 'roundRect') ? `<span class="tl-sep"></span><label class="chi-ctx-ctrl"><span>Round</span><input type="number" id="chi-cb-shp-rnd" class="tl-input tl-num" min="0" max="500" value="${Math.round(sp.roundness || 0)}" style="width:48px; height:22px;"></label>` : ''}
          ${(sp.type === 'polygon' || sp.type === 'star') ? `<span class="tl-sep"></span><label class="chi-ctx-ctrl"><span>Points</span><input type="number" id="chi-cb-shp-pts" class="tl-input tl-num" min="3" max="32" value="${Math.round(sp.points || 5)}" style="width:44px; height:22px;"></label>` : ''}
        `);
      } else if (isText) {
        const tp = clip.textProps || defaultTextProps();
        const curFont = (tp.fontFamily || 'Geist').split(',')[0].replace(/['"]/g, '').trim();
        const fontList = this.availableFonts.includes(curFont) ? this.availableFonts : [curFont, ...this.availableFonts];
        parts.push(`
          <span class="chi-ctx-tag"><i class="ph ph-text-t"></i>Text</span>
          <select id="chi-cb-txt-font" class="tl-select" style="width:128px; height:22px;">${fontList.map((f) => `<option value="${escapeHtml(f)}" ${curFont === f ? 'selected' : ''}>${escapeHtml(f)}</option>`).join('')}</select>
          <label class="chi-ctx-ctrl"><span>Size</span><input type="number" id="chi-cb-txt-sz" class="tl-input tl-num" min="12" max="500" value="${Math.round(tp.fontSize || 96)}" style="width:52px; height:22px;"></label>
          <label class="chi-ctx-ctrl"><span>Fill</span><input type="color" id="chi-cb-txt-col" class="chi-color-swatch" value="${escapeHtml(isHexColor(tp.color) ? tp.color : '#ffffff')}"></label>
        `);
      } else if (isModel3D) {
        const mp = clip.model3dProps || {};
        const types = this.PRIMITIVE_3D_TYPES || [];
        parts.push(`
          <span class="chi-ctx-tag"><i class="ph ph-cube"></i>3D Object</span>
          ${mp.geomType !== 'glb' ? `
            <select id="chi-cb-m3-geom" class="tl-select" style="width:118px; height:22px;">
              ${types.map((t) => `<option value="${t.id}" ${mp.geomType === t.id ? 'selected' : ''}>${t.label}</option>`).join('')}
            </select>
            <label class="chi-ctx-ctrl"><span>Color</span><input type="color" id="chi-cb-m3-col" class="chi-color-swatch" value="${escapeHtml(mp.color || '#d8e4f0')}"></label>
            <label class="chi-ctx-ctrl"><span>Size</span><input type="number" id="chi-cb-m3-sz" class="tl-input tl-num" min="10" max="2000" step="5" value="${Math.round(mp.size || 240)}" style="width:54px; height:22px;"></label>
            ${mp.geomType === 'torus' || mp.geomType === 'torusknot' ? `<label class="chi-ctx-ctrl"><span>Rings</span><input type="number" id="chi-cb-m3-rings" class="tl-input tl-num" min="3" max="200" value="${Math.round(mp.tubularSegments || 48)}" style="width:48px; height:22px;"></label>` : ''}
            ${mp.geomType === 'circle' || mp.geomType === 'ring' || mp.geomType === 'sphere' ? `<label class="chi-ctx-ctrl"><span>Segs</span><input type="number" id="chi-cb-m3-segs" class="tl-input tl-num" min="3" max="128" value="${Math.round(mp.segments || 36)}" style="width:48px; height:22px;"></label>` : ''}
            <label class="chi-ctx-ctrl"><input type="checkbox" id="chi-cb-m3-wire" ${mp.wireframe ? 'checked' : ''}><span>Wire</span></label>
          ` : '<span class="chi-ctx-hint">GLB / GLTF Model</span>'}
        `);
      }

      if (isExtrudable3D) {
        const ep = clip.extrudeProps = { ...(this.defaultExtrudeProps?.() || { depth: 0, bevelEnabled: true }), ...(clip.extrudeProps || {}) };
        const dVal = Math.round(evalKeyframed(ep.depth ?? 0, clip.keyframes?.['ext:depth'], localT));
        parts.push(`
          ${parts.length > 0 ? '<span class="tl-sep"></span>' : '<span class="chi-ctx-tag"><i class="ph ph-cube"></i>3D Layer</span>'}
          <label class="chi-ctx-ctrl" title="3D Extrusion Depth"><span>Extrude</span><input type="number" id="chi-cb-ext-d" class="tl-input tl-num" min="0" max="400" step="1" value="${dVal}" style="width:52px; height:22px;"><span>px</span></label>
          <label class="chi-ctx-ctrl"><input type="checkbox" id="chi-cb-ext-bev" ${ep.bevelEnabled !== false ? 'checked' : ''}><span>Bevel</span></label>
        `);
      }

      bar.innerHTML = parts.join('');
      bar.style.display = 'flex';

      const bindN = (sel, fn) => {
        const el = bar.querySelector(sel);
        if (!el) return;
        el.oninput = () => { const v = parseFloat(el.value); if (!Number.isNaN(v)) fn(v); };
        this.bindScrubbyNumber(el);
      };

      // Wire Solid Matte toolbar controls
      if (isSolid && clip.solidProps) {
        const sc = bar.querySelector('#chi-cb-solid-col');
        const sh = bar.querySelector('#chi-cb-solid-hex');
        if (sc) sc.oninput = () => {
          this.setClipPropValue(clip, 'sld:color', sc.value);
          if (sh) sh.value = sc.value.toUpperCase();
          if (this.fxDrawerOpen && this.fxDrawerTab === 'props') this.renderFxDrawer();
        };
        if (sh) sh.onchange = () => {
          const v = sh.value.trim();
          const norm = v.startsWith('#') ? v : `#${v}`;
          if (isHexColor(norm)) {
            this.pushUndo();
            this.setClipPropValue(clip, 'sld:color', norm);
            if (sc) sc.value = norm;
            if (this.fxDrawerOpen && this.fxDrawerTab === 'props') this.renderFxDrawer();
          }
        };
        bindN('#chi-cb-solid-w', (v) => { clip.solidProps.width = clamp(Math.round(v), 4, 7680); this.requestCompRender(); this.updateMonitorGizmo(); });
        bindN('#chi-cb-solid-h', (v) => { clip.solidProps.height = clamp(Math.round(v), 4, 4320); this.requestCompRender(); this.updateMonitorGizmo(); });
        bar.querySelector('#chi-cb-solid-fit')?.addEventListener('click', (e) => {
          e.currentTarget.blur();
          this.pushUndo();
          clip.solidProps.width = this.comp.width;
          clip.solidProps.height = this.comp.height;
          this.renderContextBar();
          if (this.fxDrawerOpen && this.fxDrawerTab === 'props') this.renderFxDrawer();
          this.requestCompRender();
        });
      }

      // Wire Shape / Pen toolbar controls (always read live clip.shapeProps so Inspector rebuilds never stale it!)
      if (isShape && clip.shapeProps) {
        const getSp = () => clip.shapeProps;
        bar.querySelector('#chi-cb-shp-fon')?.addEventListener('change', (e) => {
          const sp = getSp();
          if (!sp) return;
          this.pushUndo();
          sp.fillMode = e.target.checked ? 'solid' : 'none';
          this.requestCompRender();
          if (this.fxDrawerOpen && this.fxDrawerTab === 'props') this.renderFxDrawer();
        });
        bar.querySelector('#chi-cb-shp-fc')?.addEventListener('input', (e) => {
          const sp = getSp();
          if (!sp) return;
          if (sp.fillMode === 'none') {
            sp.fillMode = 'solid';
            const fon = bar.querySelector('#chi-cb-shp-fon');
            if (fon) fon.checked = true;
          }
          this.setClipPropValue(clip, 'shp:fillColor', e.target.value);
          if (this.fxDrawerOpen && this.fxDrawerTab === 'props') {
            const pFc = document.getElementById('chi-shp-fc1');
            const pFm = document.getElementById('chi-shp-fillmode');
            if (pFc) pFc.value = e.target.value;
            if (pFm && pFm.value === 'none') pFm.value = 'solid';
          }
        });
        bar.querySelector('#chi-cb-shp-son')?.addEventListener('change', (e) => {
          const sp = getSp();
          if (!sp) return;
          this.pushUndo();
          sp.strokeEnabled = e.target.checked;
          if (sp.strokeEnabled && (!sp.strokeWidth || sp.strokeWidth <= 0)) sp.strokeWidth = 5;
          this.requestCompRender();
          if (this.fxDrawerOpen && this.fxDrawerTab === 'props') this.renderFxDrawer();
        });
        bar.querySelector('#chi-cb-shp-sc')?.addEventListener('input', (e) => {
          const sp = getSp();
          if (!sp) return;
          sp.strokeEnabled = true;
          if (!sp.strokeWidth || sp.strokeWidth <= 0) sp.strokeWidth = 5;
          const son = bar.querySelector('#chi-cb-shp-son');
          if (son) son.checked = true;
          this.setClipPropValue(clip, 'shp:strokeColor', e.target.value);
          if (this.fxDrawerOpen && this.fxDrawerTab === 'props') {
            const pSc = document.getElementById('chi-shp-sc');
            const pSon = document.getElementById('chi-shp-st-on');
            if (pSc) pSc.value = e.target.value;
            if (pSon) pSon.checked = true;
          }
        });
        bindN('#chi-cb-shp-sw', (v) => {
          const sp = getSp();
          const wv = clamp(v, 0, 200);
          if (sp && wv > 0) sp.strokeEnabled = true;
          this.setClipPropValue(clip, 'shp:strokeWidth', wv);
        });
        bindN('#chi-cb-shp-rnd', (v) => { this.setClipPropValue(clip, 'shp:roundness', clamp(v, 0, 500)); this.updateMonitorGizmo(); });
        bindN('#chi-cb-shp-pts', (v) => { this.setClipPropValue(clip, 'shp:points', clamp(Math.round(v), 3, 32)); });
        bar.querySelector('#chi-cb-pen-close')?.addEventListener('click', () => { const sp = getSp(); if (!sp) return; this.pushUndo(); sp.closed = true; if (sp.fillMode === 'none') sp.fillMode = 'solid'; this._penFinishedPath = true; this.requestCompRender(); this.updateMonitorGizmo(); this.renderContextBar(); });
        bar.querySelector('#chi-cb-pen-new')?.addEventListener('click', () => { this._penFinishedPath = true; this._penActiveVIdx = -1; this.updateMonitorGizmo(); });
      }

      // Wire Text toolbar controls
      if (isText && clip.textProps) {
        const tp = clip.textProps;
        bar.querySelector('#chi-cb-txt-font')?.addEventListener('change', (e) => { tp.fontFamily = e.target.value; this.requestCompRender(); if (this.fxDrawerOpen && this.fxDrawerTab === 'props') this.renderFxDrawer(); });
        bindN('#chi-cb-txt-sz', (v) => { this.setClipPropValue(clip, 'txt:fontSize', clamp(v, 12, 500)); });
        bar.querySelector('#chi-cb-txt-col')?.addEventListener('input', (e) => { this.setClipPropValue(clip, 'txt:color', e.target.value); });
      }

      // Wire 3D Object toolbar controls
      if (isModel3D && clip.model3dProps) {
        const mp = clip.model3dProps;
        bar.querySelector('#chi-cb-m3-geom')?.addEventListener('change', (e) => { this.pushUndo(); mp.geomType = e.target.value; this.requestCompRender(); this.renderContextBar(); if (this.fxDrawerOpen && this.fxDrawerTab === 'props') this.renderFxDrawer(); });
        bar.querySelector('#chi-cb-m3-col')?.addEventListener('input', (e) => { mp.color = e.target.value; this.requestCompRender(); });
        bar.querySelector('#chi-cb-m3-wire')?.addEventListener('change', (e) => { this.pushUndo(); mp.wireframe = e.target.checked; this.requestCompRender(); });
        bindN('#chi-cb-m3-sz', (v) => { mp.size = clamp(v, 10, 2000); this.requestCompRender(); });
        bindN('#chi-cb-m3-rings', (v) => { mp.tubularSegments = clamp(Math.round(v), 3, 200); this.requestCompRender(); });
        bindN('#chi-cb-m3-segs', (v) => { mp.segments = clamp(Math.round(v), 3, 128); this.requestCompRender(); });
      }

      // Wire 3D Extrude toolbar controls
      if (isExtrudable3D && clip.extrudeProps) {
        const ep = clip.extrudeProps;
        bindN('#chi-cb-ext-d', (v) => { ep.depth = clamp(v, 0, 400); if (clip.keyframes?.['ext:depth']?.length) this.setClipPropValue(clip, 'ext:depth', ep.depth); this.requestCompRender(); });
        bar.querySelector('#chi-cb-ext-bev')?.addEventListener('change', (e) => { this.pushUndo(); ep.bevelEnabled = e.target.checked; this.requestCompRender(); });
      }
    }

    renderFxStrip() {
      // Footage Effects stack now lives cleanly inside the Right Panel's Effects tab!
      if (this.fxDrawerOpen && this.fxDrawerTab === 'controls') {
        // Rendered by callers via renderFxDrawer when needed
      }
    }

    drawRuler() {
      const canvas = document.getElementById('tl-ruler-canvas');
      const scroll = document.getElementById('tl-tracks-scroll');
      if (!canvas) return;

      const padSec = Math.max(2, Math.ceil(260 / Math.max(2, this.pxPerSec)));
      const totalW = Math.max(1400, Math.ceil((this.comp.duration + padSec) * this.pxPerSec));
      const scrollLeft = scroll ? scroll.scrollLeft : 0;
      const vpW = Math.max(1, canvas.parentElement ? canvas.parentElement.clientWidth : 1000);

      if (canvas.width !== vpW) canvas.width = vpW;
      if (canvas.height !== 26) canvas.height = 26;
      const ctx = this._rulerCtx && this._rulerCanvasEl === canvas ? this._rulerCtx : (this._rulerCanvasEl = canvas, this._rulerCtx = canvas.getContext('2d'));
      ctx.clearRect(0, 0, vpW, 26);

      const theme = document.body.dataset.chiTheme || 'dark';
      const isWhite = theme === 'white';
      const isGray = theme === 'gray';
      const nowAcc = performance.now();
      if (!this._cachedRulerAccent || this._cachedRulerTheme !== theme || (nowAcc - (this._cachedRulerAccentTs || 0) > 600)) {
        this._cachedRulerTheme = theme;
        this._cachedRulerAccentTs = nowAcc;
        this._cachedRulerAccent = getComputedStyle(document.documentElement).getPropertyValue('--chi-accent').trim() || '#5ba8ff';
      }
      const accent = this._cachedRulerAccent;

      // Keep workOut sane and draw subtle active composition range
      const effWorkIn = clamp(this.comp.workIn || 0, 0, this.comp.duration);
      const effWorkOut = clamp(this.comp.workOut || this.comp.duration, effWorkIn, this.comp.duration);
      const wiX = effWorkIn * this.pxPerSec - scrollLeft;
      const woX = effWorkOut * this.pxPerSec - scrollLeft;
      if (effWorkIn > 0.01 || Math.abs(effWorkOut - this.comp.duration) > 0.1) {
        ctx.fillStyle = isWhite ? 'rgba(0, 0, 0, 0.05)' : 'rgba(255, 255, 255, 0.06)';
        ctx.fillRect(Math.max(0, wiX), 0, Math.max(0, woX - Math.max(0, wiX)), 26);
        ctx.fillStyle = isWhite ? '#94a3b8' : '#777777';
        if (wiX >= -2 && wiX <= vpW + 2) ctx.fillRect(wiX, 0, 2, 26);
        if (woX >= -2 && woX <= vpW + 2) ctx.fillRect(woX - 2, 0, 2, 26);
      }

      // Subtle dimmed post-duration region (clean AE/NLE out-of-range shade, zero noisy stripes)
      const durX = this.comp.duration * this.pxPerSec - scrollLeft;
      if (durX < vpW) {
        const sx = Math.max(0, durX);
        ctx.fillStyle = isWhite ? 'rgba(15, 23, 42, 0.06)' : (isGray ? 'rgba(0, 0, 0, 0.24)' : 'rgba(0, 0, 0, 0.36)');
        ctx.fillRect(sx, 0, vpW - sx, 26);
      }

      // AE-Style Adaptive Tick Interval across full zoom range (2 .. 1200 px/sec -> down to 5f with 1-frame lines!)
      const fps = Math.max(1, this.comp.fps || 30);
      const showFrames = this.timeDisplayMode === 'frames';
      const pxPerFrame = this.pxPerSec / fps;

      ctx.strokeStyle = isWhite ? '#c3c8d1' : (isGray ? '#454b56' : '#333333');
      ctx.fillStyle = isWhite ? '#4b5563' : (isGray ? '#a7aeb8' : '#7b7b7b');
      ctx.font = '9.5px "Geist Mono", monospace';

      if (pxPerFrame >= 3.0) {
        // Deep Frame-Level Zoom (AE Style: 10f -> 5f major labels like 0f / 05f / 10f / 15f with 5 crisp 1-frame ticks inside!)
        const frameStep = pxPerFrame >= 6.5 ? 5 : 10;
        const subDivs = 5; // At frameStep=5 -> 1 line per individual frame! At frameStep=10 -> every 2 frames!
        const startF = Math.max(0, Math.floor((scrollLeft / this.pxPerSec) * fps / frameStep) * frameStep);
        const endF = Math.min(Math.ceil((totalW / this.pxPerSec) * fps), Math.ceil(((scrollLeft + vpW) / this.pxPerSec) * fps) + frameStep);

        // When zoomed super close (individual frames >= 14px wide), draw subtle alternating 1-frame shading slots
        if (pxPerFrame >= 14) {
          ctx.fillStyle = isWhite ? 'rgba(15, 23, 42, 0.03)' : 'rgba(255, 255, 255, 0.025)';
          for (let f = startF; f <= endF; f++) {
            if (f % 2 === 1) {
              const fx = (f / fps) * this.pxPerSec - scrollLeft;
              ctx.fillRect(fx, 15, pxPerFrame, 11);
            }
          }
          ctx.fillStyle = isWhite ? '#4b5563' : (isGray ? '#a7aeb8' : '#7b7b7b');
        }

        for (let f = startF; f <= endF; f += frameStep) {
          const x = Math.round((f / fps) * this.pxPerSec - scrollLeft) + 0.5;
          ctx.beginPath();
          ctx.moveTo(x, 13);
          ctx.lineTo(x, 26);
          ctx.stroke();

          let label;
          if (showFrames) {
            label = `${f}f`;
          } else {
            const remF = f % fps;
            const wholeS = Math.floor(f / fps);
            if (remF === 0) {
              label = wholeS >= 60 ? `${Math.floor(wholeS / 60)}:${String(wholeS % 60).padStart(2, '0')}` : `${wholeS}s`;
            } else {
              label = `${String(remF).padStart(2, '0')}f`;
            }
          }
          ctx.fillText(label, x + 3, 11);

          for (let s = 1; s < subDivs; s++) {
            const sf = f + (frameStep * s) / subDivs;
            const sx = Math.round((sf / fps) * this.pxPerSec - scrollLeft) + 0.5;
            ctx.beginPath();
            ctx.moveTo(sx, 19);
            ctx.lineTo(sx, 26);
            ctx.stroke();
          }
        }
      } else {
        let step = 1;
        if (this.pxPerSec < 5) step = 30;
        else if (this.pxPerSec < 10) step = 15;
        else if (this.pxPerSec < 18) step = 10;
        else if (this.pxPerSec < 32) step = 5;
        else if (this.pxPerSec < 58) step = 2;

        const startSec = Math.max(0, Math.floor(scrollLeft / this.pxPerSec / step) * step);
        const endSec = Math.min(totalW / this.pxPerSec, (scrollLeft + vpW) / this.pxPerSec + step);

        for (let t = startSec; t <= endSec; t = +(t + step).toFixed(4)) {
          const x = Math.round(t * this.pxPerSec - scrollLeft) + 0.5;
          ctx.beginPath();
          ctx.moveTo(x, 14);
          ctx.lineTo(x, 26);
          ctx.stroke();

          const label = showFrames
            ? `${Math.round(t * fps)}f`
            : (t >= 60 ? `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}` : `${t}s`);
          ctx.fillText(label, x + 3, 11);

          const subCount = step >= 10 ? 5 : 4;
          for (let s = 1; s < subCount; s++) {
            const sx = Math.round((t + (step * s) / subCount) * this.pxPerSec - scrollLeft) + 0.5;
            ctx.beginPath();
            ctx.moveTo(sx, 20);
            ctx.lineTo(sx, 26);
            ctx.stroke();
          }
        }
      }

      // Sleek AE/NLE Minimal Duration End Handle (crisp vertical hairline + compact top bracket grip)
      if (durX >= -12 && durX <= vpW + 12) {
        const dx = Math.round(durX) + 0.5;
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(dx, 0);
        ctx.lineTo(dx, 26);
        ctx.stroke();

        // Compact minimal grip bracket on the left of the end line (flush at top of ruler)
        const hx = Math.round(durX) - 7;
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.moveTo(hx, 0);
        ctx.lineTo(Math.round(durX) + 1, 0);
        ctx.lineTo(Math.round(durX) + 1, 11);
        ctx.lineTo(hx + 2, 11);
        ctx.lineTo(hx, 8.5);
        ctx.closePath();
        ctx.fill();

        // Tiny subtle grip tick inside handle
        ctx.fillStyle = isWhite ? 'rgba(255,255,255,0.75)' : 'rgba(0,0,0,0.45)';
        ctx.fillRect(hx + 3, 2.5, 1.5, 5.5);
      }

      for (const mk of this.markers) {
        const mx = Math.round(mk.time * this.pxPerSec - scrollLeft);
        if (mx < -10 || mx > vpW + 10) continue;
        ctx.fillStyle = isWhite ? '#d99816' : '#e0b84c';
        ctx.beginPath();
        ctx.moveTo(mx, 2);
        ctx.lineTo(mx + 5, 8);
        ctx.lineTo(mx, 14);
        ctx.lineTo(mx - 5, 8);
        ctx.closePath();
        ctx.fill();
      }
    }

    updatePlayheadVisuals() {
      const tc = document.getElementById('tl-timecode');
      if (tc) {
        let nextStr;
        if (this.timeDisplayMode === 'frames') {
          const fps = Math.max(1, this.comp.fps || 30);
          const f = Math.max(0, Math.round(this.playhead * fps));
          nextStr = `${String(f).padStart(5, '0')}f`;
          if (!tc.classList.contains('frames-mode')) tc.classList.add('frames-mode');
        } else {
          nextStr = formatTimecode(this.playhead, this.comp.fps);
          if (tc.classList.contains('frames-mode')) tc.classList.remove('frames-mode');
        }
        if (tc.textContent !== nextStr) tc.textContent = nextStr;
      }

      const scroll = document.getElementById('tl-tracks-scroll');
      const scrollLeft = scroll ? scroll.scrollLeft : 0;

      const head = document.getElementById('tl-playhead-head');
      if (head) {
        const rx = this.playhead * this.pxPerSec - scrollLeft;
        // Center the 11px-wide red arrow tip (-5px) directly on the 1px vertical red playhead line!
        head.style.transform = `translate3d(${(rx - 5).toFixed(2)}px, 0, 0)`;
        head.style.display = rx >= -6 ? 'block' : 'none';
      }

      const line = document.getElementById('tl-playhead-line');
      if (line) {
        const rx = this.playhead * this.pxPerSec - scrollLeft;
        line.style.transform = `translate3d(${(HEADER_W + this.playhead * this.pxPerSec).toFixed(2)}px, 0, 0)`;
        line.style.display = rx >= -1 ? 'block' : 'none';
      }
    }

    clearKeyframeGuides() {
      const ov = document.getElementById('chi-kf-guides-overlay');
      if (ov && ov.innerHTML) ov.innerHTML = '';
    }

    renderKeyframeGuides(primaryItem, otherSamePropAbs, snappedEqual = false) {
      const ov = document.getElementById('chi-kf-guides-overlay');
      if (!ov) return;
      if (this.kfGuidesEnabled === false || !primaryItem || !Array.isArray(otherSamePropAbs) || otherSamePropAbs.length === 0) {
        if (ov.innerHTML) ov.innerHTML = '';
        return;
      }

      const inner = document.getElementById('tl-tracks-inner');
      if (!inner) return;
      const clip = primaryItem.clip;
      let rowProp = primaryItem.prop;
      if ((rowProp === 'x' || rowProp === 'y' || rowProp === 'z') && !clip.separatePosition) {
        rowProp = 'pos';
      } else if ((rowProp === 'rotX' || rowProp === 'rotY' || rowProp === 'rotation') && !clip.separateRotation && Boolean(clip.is3D || clip.kind === 'model3d' || clip.kind === 'camera' || clip.kind === 'light')) {
        rowProp = 'rot3d';
      }

      const row = document.querySelector(`.tl-sub-row[data-sub-row-clip="${CSS.escape(clip.id)}"][data-sub-row-prop="${CSS.escape(rowProp)}"]`);
      if (!row) {
        if (ov.innerHTML) ov.innerHTML = '';
        return;
      }

      const innerRect = inner.getBoundingClientRect();
      const rowRect = row.getBoundingClientRect();
      const cy = Math.round(rowRect.top - innerRect.top + rowRect.height / 2);

      const curAbs = clip.start + primaryItem.kf.t;
      const fps = Math.max(1, this.comp.fps || 30);
      const eqTol = Math.max(0.015, 0.5 / fps);

      // Deduplicate timestamps on same property (e.g. combined Position X/Y)
      const uniq = [];
      for (const t of otherSamePropAbs) {
        if (uniq.length === 0 || Math.abs(t - uniq[uniq.length - 1]) > 0.002) uniq.push(t);
      }

      let leftIdx = -1;
      for (let i = 0; i < uniq.length; i++) {
        if (uniq[i] < curAbs - 0.002) leftIdx = i;
        else break;
      }
      const rightIdx = uniq.findIndex((t) => t > curAbs + 0.002);

      const leftAbs = leftIdx >= 0 ? uniq[leftIdx] : null;
      const rightAbs = rightIdx >= 0 ? uniq[rightIdx] : null;
      const prevLeftAbs = leftIdx >= 1 ? uniq[leftIdx - 1] : null;
      const nextRightAbs = (rightIdx >= 0 && rightIdx + 1 < uniq.length) ? uniq[rightIdx + 1] : null;

      const fmtDelta = (dSec) => {
        const fr = Math.round(dSec * fps);
        if (this.timeDisplayMode === 'frames') return `${fr}f`;
        if (dSec < 1) return `${fr}f`;
        return `${dSec.toFixed(2)}s`;
      };

      const spans = [];
      const midEqual = leftAbs !== null && rightAbs !== null && Math.abs((curAbs - leftAbs) - (rightAbs - curAbs)) < eqTol;
      const leftStepEqual = leftAbs !== null && prevLeftAbs !== null && Math.abs((curAbs - leftAbs) - (leftAbs - prevLeftAbs)) < eqTol;
      const rightStepEqual = rightAbs !== null && nextRightAbs !== null && Math.abs((rightAbs - curAbs) - (nextRightAbs - rightAbs)) < eqTol;

      if (leftAbs !== null) {
        spans.push({ a: leftAbs, b: curAbs, eq: Boolean(snappedEqual || midEqual || leftStepEqual) });
        if (leftStepEqual && !midEqual) {
          spans.push({ a: prevLeftAbs, b: leftAbs, eq: true });
        }
      }
      if (rightAbs !== null) {
        spans.push({ a: curAbs, b: rightAbs, eq: Boolean(snappedEqual || midEqual || rightStepEqual) });
        if (rightStepEqual && !midEqual) {
          spans.push({ a: rightAbs, b: nextRightAbs, eq: true });
        }
      }

      const chunks = [];
      for (const sp of spans) {
        const dSec = sp.b - sp.a;
        const x1 = HEADER_W + sp.a * this.pxPerSec;
        const x2 = HEADER_W + sp.b * this.pxPerSec;
        const w = x2 - x1;
        if (w < 14) continue;
        const label = fmtDelta(dSec);
        chunks.push(
          `<div class="chi-kf-guide-span${sp.eq ? ' equal' : ''}" style="left:${x1.toFixed(1)}px; top:${cy}px; width:${w.toFixed(1)}px;"><span class="chi-kf-guide-pill">${label}</span></div>`
        );
      }
      ov.innerHTML = chunks.join('');
    }

    buildAudioWaveSvgHtml(clip) {
      const media = clip.mediaId ? this.mediaBin.find((m) => m.id === clip.mediaId) : null;
      if (media && !Array.isArray(media.waveformPeaks) && !media._waveFetching) {
        this.fetchMediaWaveform(media);
      }
      const peaks = (Array.isArray(media?.waveformPeaks) && media.waveformPeaks.length > 0) ? media.waveformPeaks : null;
      const kfList = clip.keyframes?.volume || [];
      const waveH = clamp(Math.round(clip._audioWaveHeight || 48), 36, 220);
      const svgH = Math.max(32, waveH - 2);
      const midY = svgH / 2;
      const cLeft = clip.start * this.pxPerSec;
      const cWidth = Math.max(12, clip.duration * this.pxPerSec);
      const barCount = clamp(Math.floor(cWidth / 2.6), 24, 420);
      const baseVol = this.getPropBaseValue(clip, 'volume');
      const srcDur = Math.max(0.1, media?.duration || clip.sourceDuration || clip.duration);
      const speed = clamp(clip.speed || 1, 0.1, 8.0);
      const bars = [];
      const envPts = [];
      for (let i = 0; i < barCount; i++) {
        const frac = i / Math.max(1, barCount - 1);
        const lt = frac * clip.duration;
        const srcLt = clip.reversed ? Math.max(0, clip.duration - lt) : lt;
        const srcFrac = clamp((clip.trimIn + srcLt * speed) / srcDur, 0, 0.999);
        const rawPk = peaks ? (peaks[Math.floor(srcFrac * peaks.length)] || 0) : 0;
        let volPct = clamp(evalKeyframed(baseVol, kfList, lt), 0, 200);
        if (clip.fadeIn > 0.005 && lt < clip.fadeIn) volPct *= clamp(lt / clip.fadeIn, 0, 1);
        if (clip.fadeOut > 0.005 && lt > clip.duration - clip.fadeOut) volPct *= clamp((clip.duration - lt) / clip.fadeOut, 0, 1);
        const bx = (frac * cWidth).toFixed(1);
        if (peaks && volPct > 0.1 && rawPk > 0.002) {
          const amp = clamp(rawPk * (volPct / 100), 0, 1.05);
          const bh = amp * (svgH * 0.45);
          if (bh > 0.35) {
            bars.push(`M ${bx} ${(midY - bh).toFixed(1)} L ${bx} ${(midY + bh).toFixed(1)}`);
          }
        }
        if (i % 2 === 0 || i === barCount - 1) {
          const ey = clamp(svgH - 3 - (volPct / 200) * (svgH - 6), 2, svgH - 2);
          envPts.push(`${bx},${ey.toFixed(1)}`);
        }
      }
      return `
        <svg class="chi-audio-wave-svg" style="left:${Math.max(0, cLeft)}px; width:${Math.max(12, cWidth + Math.min(0, cLeft))}px; height:${svgH}px;" viewBox="0 0 ${cWidth.toFixed(1)} ${svgH}" preserveAspectRatio="none">
          <line x1="0" y1="${midY.toFixed(1)}" x2="${cWidth.toFixed(1)}" y2="${midY.toFixed(1)}" stroke="rgba(63,209,138,0.28)" stroke-width="1"/>
          ${bars.length > 0 ? `<path d="${bars.join(' ')}" stroke="rgba(63,209,138,0.78)" stroke-width="1.5" stroke-linecap="round"/>` : ''}
          <polyline points="${envPts.join(' ')}" fill="none" stroke="rgba(242,185,73,0.92)" stroke-width="1.5"/>
        </svg>`;
    }

    refreshAudioWaveRow(clip) {
      if (!clip) return;
      const row = document.querySelector(`.tl-sub-row.audio-wave-row[data-sub-row-clip="${CSS.escape(clip.id)}"]`);
      if (!row) return;
      const waveH = clamp(Math.round(clip._audioWaveHeight || 48), 36, 220);
      row.style.height = `${waveH}px`;
      const lane = row.querySelector('.tl-sub-lane');
      if (!lane) return;
      const oldSvg = lane.querySelector('.chi-audio-wave-svg');
      const html = this.buildAudioWaveSvgHtml(clip);
      if (oldSvg) {
        oldSvg.outerHTML = html;
      } else {
        lane.insertAdjacentHTML('afterbegin', html);
      }
    }

    renderTracks() {
      const list = document.getElementById('tl-tracks-list');
      const inner = document.getElementById('tl-tracks-inner');
      if (!list || !inner) return;

      const padSec = Math.max(2, Math.ceil(260 / Math.max(2, this.pxPerSec)));
      const laneW = Math.max(1400, Math.ceil((this.comp.duration + padSec) * this.pxPerSec));
      inner.style.width = `${HEADER_W + laneW}px`;

      // Sync vertical lane guidelines 1:1 with the adaptive ruler major step (never squeezes when zoomed out!)
      const gridFps = Math.max(1, this.comp.fps || 30);
      const gridPpf = this.pxPerSec / gridFps;
      let gridPx;
      if (gridPpf >= 3.0) {
        gridPx = (gridPpf >= 6.5 ? 5 : 10) * gridPpf;
      } else {
        let gStep = 1;
        if (this.pxPerSec < 5) gStep = 30;
        else if (this.pxPerSec < 10) gStep = 15;
        else if (this.pxPerSec < 18) gStep = 10;
        else if (this.pxPerSec < 32) gStep = 5;
        else if (this.pxPerSec < 58) gStep = 2;
        gridPx = gStep * this.pxPerSec;
      }
      gridPx = Math.max(48, +gridPx.toFixed(2));

      const swSvg = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 1.5"/><path d="M9 2h6"/><path d="M12 2v3"/></svg>`;

      const renderSubRowHtml = (clip, spec) => {
        this.ensureKeyframeIds(clip);
        const localT = clamp(this.playhead - clip.start, 0, clip.duration);
        const dimIcon = spec.dimSeparated ? 'ph-arrows-in-line-horizontal' : 'ph-arrows-out-line-horizontal';
        const dimBtnHtml = spec.dimGroup
          ? `<button type="button" class="tl-dim-btn ${spec.dimSeparated ? 'separated' : ''}" data-dim-clip="${escapeHtml(clip.id)}" data-dim-group="${escapeHtml(spec.dimGroup)}" title="${spec.dimSeparated ? 'Combine Dimensions' : (spec.is3D ? 'Separate Dimensions (X / Y / Z)' : 'Separate Dimensions (X / Y)')}"><i class="ph ${dimIcon}"></i></button>`
          : '';

        if (spec.isCombinedPos || spec.isCombinedRot3D) {
          const isRot = Boolean(spec.isCombinedRot3D);
          const is3dRow = isRot || Boolean(spec.is3D);
          const groupKey = isRot ? 'rot3d' : 'pos';
          const keys = isRot ? ['rotX', 'rotY', 'rotation'] : (is3dRow ? ['x', 'y', 'z'] : ['x', 'y']);
          const lists = keys.map((k) => clip.keyframes?.[k] || []);
          const armed = lists.some((l) => l.length > 0);
          const onKf = lists.some((l) => l.some((k) => Math.abs(k.t - localT) < 0.04));
          const vals = keys.map((k, idx) => Math.round(evalKeyframed(this.getPropBaseValue(clip, k), lists[idx], localT)));

          // Group all axes sharing a timestamp into unified diamonds!
          const groups = [];
          keys.forEach((key, axIdx) => {
            for (const k of lists[axIdx]) {
              let match = groups.find((g) => !g.map[key] && Math.abs(g.t - k.t) < 0.025);
              if (!match) { match = { t: k.t, map: {} }; groups.push(match); }
              match.map[key] = k;
            }
          });
          groups.sort((a, b) => a.t - b.t);

          const kfsHtml = groups.map((g) => {
            const absT = clip.start + g.t;
            const posX = Math.max(0, absT * this.pxPerSec);
            const tokens = [];
            let rep = null;
            for (const key of keys) {
              if (g.map[key]) {
                tokens.push(`${clip.id}|${key}|${g.map[key].id}`);
                if (!rep) rep = g.map[key];
              }
            }
            const isSel = tokens.some((tk) => this.selectedKeyframes.has(tk));
            const curve = getKeyframeCurve(rep);
            const shapeCls = curve.mode === 'hold' ? 'hold' : (curve.mode === 'bezier' ? 'eased' : '');
            const dispTuple = keys.map((key, idx) => g.map[key] ? Math.round(g.map[key].v) : Math.round(evalKeyframed(this.getPropBaseValue(clip, key), lists[idx], g.t))).join(', ');
            return `<div class="tl-sub-kf ${shapeCls} ${isSel ? 'selected' : ''}" style="left:${posX}px;" data-kf-token="${escapeHtml(tokens[0])}" data-kf-tokens="${escapeHtml(tokens.join(','))}" title="${escapeHtml(spec.label)} = (${dispTuple}) @ ${absT.toFixed(2)}s (${curve.mode}) · Drag to move · Double-click for Graph"></div>`;
          }).join('');

          const inputsHtml = keys.map((key, idx) => {
            const axisTitle = isRot ? `${['X', 'Y', 'Z'][idx]} Rotation °` : `Position ${['X', 'Y', 'Z'][idx]}`;
            return `<input type="number" class="tl-sub-val" data-sub-clip="${escapeHtml(clip.id)}" data-sub-prop="${escapeHtml(key)}" step="1" value="${vals[idx]}" title="${axisTitle} (click to type, drag to scrub)">`;
          }).join('<span class="tl-sub-comma">,</span>');

          return `
            <div class="tl-sub-row" data-sub-row-clip="${escapeHtml(clip.id)}" data-sub-row-prop="${groupKey}">
              <div class="tl-sub-header">
                <button type="button" class="tl-sw-btn ${armed ? 'armed' : ''}" data-sw-clip="${escapeHtml(clip.id)}" data-sw-prop="${groupKey}" title="${armed ? 'Disable Keyframes (Bake Value)' : 'Enable Keyframes (Stopwatch)'}">${swSvg}</button>
                <span class="tl-kf-nav">
                  <button type="button" data-kf-prev="1" data-nav-clip="${escapeHtml(clip.id)}" data-nav-prop="${groupKey}" title="Previous Keyframe">◀</button>
                  <button type="button" class="${onKf ? 'on-kf' : ''}" data-kf-toggle="1" data-nav-clip="${escapeHtml(clip.id)}" data-nav-prop="${groupKey}" title="Add / Remove Keyframe at Playhead">◆</button>
                  <button type="button" data-kf-next="1" data-nav-clip="${escapeHtml(clip.id)}" data-nav-prop="${groupKey}" title="Next Keyframe">▶</button>
                </span>
                <span class="tl-sub-name" title="${escapeHtml(spec.label)}">${escapeHtml(spec.label)}</span>
                ${dimBtnHtml}
                <span class="tl-sub-pair unified ${is3dRow ? 'xyz' : ''}">
                  ${inputsHtml}
                </span>
              </div>
              <div class="tl-sub-lane" data-kf-lane-clip="${escapeHtml(clip.id)}" data-kf-lane-prop="${groupKey}" style="width:${laneW}px; background-size:${gridPx}px 100%;">
                ${kfsHtml}
              </div>
            </div>`;
        }

        const kfList = clip.keyframes?.[spec.prop] || [];
        const armed = kfList.length > 0;
        const onKf = kfList.some((k) => Math.abs(k.t - localT) < 0.04);
        const curVal = evalKeyframed(this.getPropBaseValue(clip, spec.prop), kfList, localT);
        const vType = spec.valueType || 'number';

        const fmtVal = (v) => {
          if (vType === 'bool' || typeof v === 'boolean') return v ? 'ON' : 'OFF';
          if (vType === 'color' || isHexColor(v)) return String(v).toUpperCase();
          if (vType === 'enum') {
            const opt = spec.options?.find((o) => String(o.value) === String(v));
            return opt ? opt.label : String(v);
          }
          const n = Number(v);
          return Number.isFinite(n) ? (Number.isInteger(spec.step || 1) ? String(Math.round(n)) : n.toFixed(2)) : String(v);
        };

        let editorHtml = '';
        if (vType === 'color') {
          const hex = isHexColor(curVal) ? curVal : '#ffffff';
          editorHtml = `<input type="color" class="tl-sub-color" data-sub-clip="${escapeHtml(clip.id)}" data-sub-prop="${escapeHtml(spec.prop)}" value="${escapeHtml(hex)}" title="${escapeHtml(hex.toUpperCase())}">`;
        } else if (vType === 'bool') {
          const on = Boolean(curVal);
          editorHtml = `<button type="button" class="tl-sub-bool ${on ? 'on' : ''}" data-sub-clip="${escapeHtml(clip.id)}" data-sub-prop="${escapeHtml(spec.prop)}" data-sub-val="${on ? '1' : '0'}">${on ? 'ON' : 'OFF'}</button>`;
        } else if (vType === 'enum' && Array.isArray(spec.options) && spec.options.length > 0) {
          const strVal = String(curVal ?? '');
          editorHtml = `
            <select class="tl-sub-select" data-sub-clip="${escapeHtml(clip.id)}" data-sub-prop="${escapeHtml(spec.prop)}" data-sub-numeric="${spec.numericValue ? '1' : '0'}">
              ${spec.options.map((o) => `<option value="${escapeHtml(o.value)}" ${strVal === String(o.value) ? 'selected' : ''}>${escapeHtml(o.label)}</option>`).join('')}
            </select>`;
        } else {
          const numVal = Number(curVal ?? 0);
          const dispVal = Number.isInteger(spec.step || 1) ? Math.round(numVal) : +numVal.toFixed(2);
          const dbLbl = spec.isAudioWave
            ? `<span style="font-size:9px; font-family:'Geist Mono',monospace; color:${numVal > 100 ? '#f87171' : 'var(--tl-text-dim)'}; min-width:36px; text-align:right; margin-right:3px;" title="${Math.round(numVal)}% linear gain">${numVal <= 0.1 ? '-∞dB' : `${(20 * Math.log10(numVal / 100) >= 0 ? '+' : '')}${(20 * Math.log10(numVal / 100)).toFixed(1)}dB`}</span>`
            : '';
          editorHtml = `${dbLbl}<input type="number" class="tl-sub-val" data-sub-clip="${escapeHtml(clip.id)}" data-sub-prop="${escapeHtml(spec.prop)}" step="${spec.step ?? 1}" ${spec.min !== undefined ? `min="${spec.min}"` : ''} ${spec.max !== undefined ? `max="${spec.max}"` : ''} value="${dispVal}" title="Click to type · Drag left/right to scrub">`;
        }

        const kfsHtml = kfList.map((k) => {
          const absT = clip.start + k.t;
          const kx = Math.max(0, absT * this.pxPerSec);
          const token = `${clip.id}|${spec.prop}|${k.id}`;
          const isSel = this.selectedKeyframes.has(token);
          const curve = getKeyframeCurve(k);
          const isHold = vType === 'bool' || vType === 'enum' || curve.mode === 'hold';
          const shapeCls = isHold ? 'hold' : (curve.mode === 'bezier' ? 'eased' : '');
          const colDot = (vType === 'color' && isHexColor(k.v)) ? ` style="left:${kx}px; background:${k.v}; border-color:${isSel ? '#ffffff' : 'rgba(255,255,255,0.65)'};"` : ` style="left:${kx}px;"`;
          return `<div class="tl-sub-kf ${shapeCls} ${isSel ? 'selected' : ''}"${colDot} data-kf-token="${escapeHtml(token)}" data-kf-clip="${escapeHtml(clip.id)}" data-kf-prop="${escapeHtml(spec.prop)}" data-kf-id="${escapeHtml(k.id)}" title="${escapeHtml(spec.label)} = ${escapeHtml(fmtVal(k.v))} @ ${absT.toFixed(2)}s (${isHold ? 'hold' : curve.mode}) · Drag to move · Double-click for Graph"></div>`;
        }).join('');

        // Live Interactive Audio Waveform + Keyframed Gain Curve inside Audio Wave row!
        let waveHtml = '';
        let rowStyle = '';
        if (spec.isAudioWave) {
          const waveH = clamp(Math.round(clip._audioWaveHeight || 48), 36, 220);
          rowStyle = ` style="height:${waveH}px;"`;
          waveHtml = this.buildAudioWaveSvgHtml(clip);
        }

        return `
          <div class="tl-sub-row ${spec.isAudioWave ? 'audio-wave-row' : ''}"${rowStyle} data-sub-row-clip="${escapeHtml(clip.id)}" data-sub-row-prop="${escapeHtml(spec.prop)}">
            <div class="tl-sub-header">
              <button type="button" class="tl-sw-btn ${armed ? 'armed' : ''}" data-sw-clip="${escapeHtml(clip.id)}" data-sw-prop="${escapeHtml(spec.prop)}" title="${armed ? 'Disable Keyframes (Bake Value)' : 'Enable Keyframes (Stopwatch)'}">${swSvg}</button>
              <span class="tl-kf-nav">
                <button type="button" data-kf-prev="1" data-nav-clip="${escapeHtml(clip.id)}" data-nav-prop="${escapeHtml(spec.prop)}" title="Previous Keyframe">◀</button>
                <button type="button" class="${onKf ? 'on-kf' : ''}" data-kf-toggle="1" data-nav-clip="${escapeHtml(clip.id)}" data-nav-prop="${escapeHtml(spec.prop)}" title="Add / Remove Keyframe at Playhead">◆</button>
                <button type="button" data-kf-next="1" data-nav-clip="${escapeHtml(clip.id)}" data-nav-prop="${escapeHtml(spec.prop)}" title="Next Keyframe">▶</button>
              </span>
              <span class="tl-sub-name" title="${escapeHtml(spec.label)}">${spec.isAudioWave ? '<i class="ph ph-waveform" style="margin-right:4px; color:#3fd18a;"></i>' : ''}${escapeHtml(spec.label)}</span>
              ${dimBtnHtml}
              ${editorHtml}
            </div>
            <div class="tl-sub-lane" data-kf-lane-clip="${escapeHtml(clip.id)}" data-kf-lane-prop="${escapeHtml(spec.prop)}" style="width:${laneW}px; background-size:${gridPx}px 100%;">
              ${waveHtml}
              ${kfsHtml}
            </div>
          </div>`;
      };

      // O(1) Clips-by-Track map (eliminates O(tracks*clips) filtering during 500-layer renders!)
      const clipsByTrack = new Map();
      for (let ci = 0; ci < this.clips.length; ci++) {
        const c = this.clips[ci];
        let arr = clipsByTrack.get(c.trackId);
        if (!arr) { arr = []; clipsByTrack.set(c.trackId, arr); }
        arr.push(c);
      }

      // Strict Viewport Virtualization for heavy 500+ layer timelines (visually 100% identical!)
      const scrollEl = document.getElementById('tl-tracks-scroll');
      const _savedScrollTop = scrollEl ? scrollEl.scrollTop : 0;
      const _savedScrollLeft = scrollEl ? scrollEl.scrollLeft : 0;
      const useVirt = this.tracks.length > 40 && Boolean(scrollEl);
      let visStart = 0;
      let visEnd = this.tracks.length;
      let topSpacerH = 0;
      let botSpacerH = 0;

      if (useVirt) {
        if (!this._tlVirtScrollBound) {
          this._tlVirtScrollBound = true;
          let rafVirt = 0;
          scrollEl.addEventListener('scroll', () => {
            if (this.tracks.length <= 40) return;
            const curTop = scrollEl.scrollTop;
            if (Math.abs(curTop - (this._tlLastVirtTop || 0)) < 120) return;
            if (rafVirt) return;
            rafVirt = requestAnimationFrame(() => {
              rafVirt = 0;
              this._tlLastVirtTop = scrollEl.scrollTop;
              this.renderTracks();
            });
          }, { passive: true });
        }

        const collapsedFolders = new Set();
        for (let i = 0; i < this.tracks.length; i++) {
          const ft = this.tracks[i];
          if (ft.kind === 'folder' && ft.collapsed) collapsedFolders.add(ft.id);
        }

        const heights = new Float32Array(this.tracks.length);
        let totalH = 0;
        for (let i = 0; i < this.tracks.length; i++) {
          const t = this.tracks[i];
          if (t.folderId && collapsedFolders.has(t.folderId)) {
            heights[i] = 0;
            continue;
          }
          let h = 30;
          const es = this.expandedTracks.get(t.id);
          if (es && es.open) h += 168;
          heights[i] = h;
          totalH += h;
        }

        const vpH = Math.max(260, scrollEl.clientHeight || 320);
        const sTop = scrollEl.scrollTop || 0;
        const overscan = 340;
        const winLo = Math.max(0, sTop - overscan);
        const winHi = sTop + vpH + overscan;
        this._tlLastVirtTop = sTop;

        let y = 0;
        visStart = 0;
        visEnd = this.tracks.length;
        let foundStart = false;
        for (let i = 0; i < this.tracks.length; i++) {
          const h = heights[i];
          if (!foundStart && y + h >= winLo) {
            visStart = i;
            topSpacerH = y;
            foundStart = true;
          }
          y += h;
          if (foundStart && y >= winHi) {
            visEnd = i + 1;
            botSpacerH = Math.max(0, totalH - y);
            break;
          }
        }
        if (!foundStart) {
          visStart = Math.max(0, this.tracks.length - 12);
          visEnd = this.tracks.length;
          topSpacerH = Math.max(0, totalH - 360);
          botSpacerH = 0;
        }
      }

      const renderTrackSlice = (trk, ti) => {
        const trkClips = clipsByTrack.get(trk.id) || [];
        const primaryClip = trkClips.find((c) => this.selectedClipIds.has(c.id)) || trkClips[0] || null;
        const canExpand = Boolean(primaryClip);
        const expState = this.expandedTracks.get(trk.id);
        const isOpen = Boolean(canExpand && expState && expState.open);
        const layerDisplayName = primaryClip ? primaryClip.name : trk.name;
        const chipKind = primaryClip ? primaryClip.kind : trk.kind;

        const clipsHtml = trkClips.map((c) => {
          const rawLeft = c.start * this.pxPerSec;
          const rawWidth = Math.max(8, c.duration * this.pxPerSec);
          const clipNeg = rawLeft < 0;
          const left = Math.max(0, rawLeft);
          const width = Math.max(10, rawLeft + rawWidth - left);
          const sel = this.selectedClipIds.has(c.id) ? 'selected' : '';
          const badges = `${c.reversed ? '◀ ' : ''}${(c.speed && Math.abs(c.speed - 1) > 0.01) ? `${+(c.speed).toFixed(2)}× ` : ''}`;

          return `
            <div class="tl-clip kind-${c.kind} ${sel}" data-clip-id="${c.id}" style="left:${left}px; width:${width}px;${clipNeg ? ' border-left-style:dashed;' : ''}" title="${escapeHtml(`${badges}${c.name}`)}">
              <div class="tl-trim-handle left" data-trim="left" data-clip-id="${c.id}"></div>
              <div class="tl-trim-handle right" data-trim="right" data-clip-id="${c.id}"></div>
            </div>
          `;
        }).join('');

        // Build AE expandable property & keyframe sub-rows under this layer!
        let subRowsHtml = '';
        if (isOpen && primaryClip) {
          const filter = expState.filter || 'all';
          const multi = new Set(Array.isArray(expState.filters) ? expState.filters : [filter]);
          const wants = (k) => filter === 'all' || (filter === 'multi' ? multi.has(k) : filter === k);

          const is3dClip = this.isClip3D(primaryClip);
          const transformSpecs = [];
          if (primaryClip.separatePosition) {
            transformSpecs.push(
              { prop: 'x', label: 'Position X', step: 1, tag: 'pos', dimGroup: 'pos', dimSeparated: true, is3D: is3dClip },
              { prop: 'y', label: 'Position Y', step: 1, tag: 'pos' }
            );
            if (is3dClip) transformSpecs.push({ prop: 'z', label: 'Position Z', step: 1, tag: 'pos' });
          } else {
            transformSpecs.push(
              { prop: 'pos', label: 'Position', step: 1, tag: 'pos', isCombinedPos: true, is3D: is3dClip, dimGroup: 'pos', dimSeparated: false }
            );
          }
          if (primaryClip.separateScale) {
            transformSpecs.push(
              { prop: 'scaleX', label: 'Scale X', min: 1, max: 800, step: 1, tag: 'scale', dimGroup: 'scale', dimSeparated: true, is3D: is3dClip },
              { prop: 'scaleY', label: 'Scale Y', min: 1, max: 800, step: 1, tag: 'scale' }
            );
            if (is3dClip) transformSpecs.push({ prop: 'scaleZ', label: 'Scale Z', min: 1, max: 800, step: 1, tag: 'scale' });
          } else {
            transformSpecs.push(
              { prop: 'scale', label: 'Scale', min: 1, max: 800, step: 1, tag: 'scale', dimGroup: 'scale', dimSeparated: false, is3D: is3dClip }
            );
          }
          if (is3dClip) {
            if (primaryClip.separateRotation) {
              transformSpecs.push(
                { prop: 'rotX', label: 'X Rotation °', step: 1, tag: 'rot', dimGroup: 'rot', dimSeparated: true, is3D: true },
                { prop: 'rotY', label: 'Y Rotation °', step: 1, tag: 'rot' },
                { prop: 'rotation', label: 'Z Rotation °', step: 1, tag: 'rot' }
              );
            } else {
              transformSpecs.push(
                { prop: 'rot3d', label: 'Rotation °', step: 1, tag: 'rot', isCombinedRot3D: true, is3D: true, dimGroup: 'rot', dimSeparated: false }
              );
            }
          } else {
            transformSpecs.push({ prop: 'rotation', label: 'Rotation °', step: 1, tag: 'rot' });
          }
          transformSpecs.push(
            { prop: 'opacity', label: 'Opacity %', min: 0, max: 100, step: 1, tag: 'opacity' }
          );

          if (filter === 'animated') {
            const hasPropAnim = (p) => (primaryClip.keyframes?.[p]?.length || 0) > 0
              || Boolean(primaryClip.expressions?.[p]?.enabled && primaryClip.expressions[p].code?.trim());
            const animTransform = transformSpecs.filter((sp) => {
              if (sp.isCombinedPos) return hasPropAnim('pos') || hasPropAnim('x') || hasPropAnim('y') || (is3dClip && hasPropAnim('z'));
              if (sp.isCombinedRot3D) return hasPropAnim('rot3d') || hasPropAnim('rotX') || hasPropAnim('rotY') || hasPropAnim('rotation');
              return hasPropAnim(sp.prop);
            });
            const animFx = [];
            for (const fx of primaryClip.effects || []) {
              const fxSpecs = this.getClipEffectKeyframeSpecs(primaryClip, fx);
              for (const sp of fxSpecs) {
                if (hasPropAnim(sp.prop)) {
                  animFx.push({ ...sp, label: `${this.getEffectDisplayName(fx.effectId)}: ${sp.label}` });
                }
              }
            }
            const animTxt = [];
            if (primaryClip.kind === 'text') {
              if (hasPropAnim('txt:text')) animTxt.push({ prop: 'txt:text', label: 'Source Text', valueType: 'text' });
              if (hasPropAnim('txt:firstMargin')) animTxt.push({ prop: 'txt:firstMargin', label: 'Path: First Margin', min: -2000, max: 2000, step: 1 });
              if (hasPropAnim('txt:lastMargin')) animTxt.push({ prop: 'txt:lastMargin', label: 'Path: Last Margin', min: -2000, max: 2000, step: 1 });
              for (const sp of getTextKeyframeSpecs(primaryClip)) {
                if (hasPropAnim(sp.prop)) animTxt.push(sp);
              }
              if (typeof this.getAnimatedTextAnimatorSpecs === 'function') {
                for (const sp of this.getAnimatedTextAnimatorSpecs(primaryClip, hasPropAnim)) {
                  animTxt.push(sp);
                }
              }
            }
            const animShape = (primaryClip.kind === 'shape' && typeof this.getShapeKeyframeSpecs === 'function')
              ? this.getShapeKeyframeSpecs(primaryClip).filter((sp) => hasPropAnim(sp.prop))
              : [];
            const primMed = primaryClip.mediaId ? this.mediaBin.find((m) => m.id === primaryClip.mediaId) : null;
            const hasAudioWave = primaryClip.kind === 'audio' || (primaryClip.kind === 'video' && !primaryClip.audioDetached && primMed?.hasAudio !== false);
            const animAudio = (hasAudioWave && hasPropAnim('volume'))
              ? [{ prop: 'volume', label: 'Audio Wave', min: 0, max: 200, step: 1, isAudioWave: true }]
              : [];
            const animMasks = [];
            if (Array.isArray(primaryClip.masks)) {
              primaryClip.masks.forEach((m, mi) => {
                const mDefs = [
                  { prop: `msk:${m.id}:feather`, label: `Mask ${mi + 1}: Feather`, min: 0, max: 300, step: 1 },
                  { prop: `msk:${m.id}:opacity`, label: `Mask ${mi + 1}: Opacity`, min: 0, max: 100, step: 1 },
                  { prop: `msk:${m.id}:expansion`, label: `Mask ${mi + 1}: Expansion`, min: -300, max: 300, step: 1 },
                ];
                for (const md of mDefs) {
                  if (hasPropAnim(md.prop)) animMasks.push(md);
                }
              });
            }
            const combined = [...animTransform, ...animMasks, ...animAudio, ...animTxt, ...animShape, ...animFx];
            if (combined.length > 0) {
              subRowsHtml += combined.map((sp) => renderSubRowHtml(primaryClip, sp)).join('');
            }
          } else {
            const primMed = primaryClip.mediaId ? this.mediaBin.find((m) => m.id === primaryClip.mediaId) : null;
            const hasAudioWave = primaryClip.kind === 'audio' || (primaryClip.kind === 'video' && !primaryClip.audioDetached && primMed?.hasAudio !== false);

            // AE-style Masks property group right beneath the layer!
            if (Array.isArray(primaryClip.masks) && primaryClip.masks.length > 0 && (filter === 'all' || wants('masks'))) {
              const masksOpen = expState.groups?.masks !== false;
              subRowsHtml += `
                <div class="tl-sub-row group-row">
                  <div class="tl-sub-header" data-grp-toggle="${escapeHtml(trk.id)}" data-grp-key="masks">
                    <span>${masksOpen ? '▾' : '▸'}</span><span>Masks (${primaryClip.masks.length})</span>
                  </div>
                  <div class="tl-sub-lane" style="width:${laneW}px; background-size:${gridPx}px 100%;"></div>
                </div>`;
              if (masksOpen) {
                const maskModeOpts = [
                  ['add', 'Add'], ['subtract', 'Subtract'], ['intersect', 'Intersect'],
                  ['difference', 'Difference'], ['lighten', 'Lighten'], ['darken', 'Darken'], ['none', 'None'],
                ];
                primaryClip.masks.forEach((m, mi) => {
                  const mKey = `msk_${m.id}`;
                  const mOpen = expState.groups?.[mKey] !== false;
                  const isMaskSel = Boolean(this.selectedMaskRef && this.selectedMaskRef.clipId === primaryClip.id && this.selectedMaskRef.maskId === m.id);
                  subRowsHtml += `
                    <div class="tl-sub-row group-row mask-item-row ${isMaskSel ? 'selected-mask' : ''}" data-sel-mask-clip="${escapeHtml(primaryClip.id)}" data-sel-mask-id="${escapeHtml(m.id)}">
                      <div class="tl-sub-header" style="padding-left:22px; gap:4px;">
                        <button type="button" class="tl-twirl-btn ${mOpen ? 'open' : ''}" data-grp-toggle="${escapeHtml(trk.id)}" data-grp-key="${escapeHtml(mKey)}" style="width:13px; height:13px;">${mOpen ? '▾' : '▸'}</button>
                        <span class="chi-tl-msk-swatch"></span>
                        <span class="tl-sub-name" style="flex:1;">Mask ${mi + 1}</span>
                        <select class="chi-tl-msk-sel" data-tl-msk-clip="${escapeHtml(primaryClip.id)}" data-tl-msk-idx="${mi}" title="Mask Mode">
                          ${maskModeOpts.map(([val, lbl]) => `<option value="${val}" ${(m.mode || 'add') === val ? 'selected' : ''}>${lbl}</option>`).join('')}
                        </select>
                        <label class="chi-tl-msk-inv" title="Invert Mask"><input type="checkbox" data-tl-msk-inv-clip="${escapeHtml(primaryClip.id)}" data-tl-msk-idx="${mi}" ${m.inverted ? 'checked' : ''}><span>Inv</span></label>
                        <button type="button" class="tl-tbtn" style="width:16px; height:16px; font-size:9px;" data-tl-msk-del-clip="${escapeHtml(primaryClip.id)}" data-tl-msk-idx="${mi}" title="Delete Mask">✕</button>
                      </div>
                      <div class="tl-sub-lane" style="width:${laneW}px; background-size:${gridPx}px 100%;"></div>
                    </div>`;
                  if (mOpen) {
                    subRowsHtml += renderSubRowHtml(primaryClip, { prop: `msk:${m.id}:feather`, label: 'Mask Feather', min: 0, max: 300, step: 1 });
                    subRowsHtml += renderSubRowHtml(primaryClip, { prop: `msk:${m.id}:opacity`, label: 'Mask Opacity', min: 0, max: 100, step: 1 });
                    subRowsHtml += renderSubRowHtml(primaryClip, { prop: `msk:${m.id}:expansion`, label: 'Mask Expansion', min: -300, max: 300, step: 1 });
                  }
                });
              }
            }

            const visTransform = primaryClip.kind === 'audio' ? [] : transformSpecs.filter((sp) => wants(sp.tag));
            if (visTransform.length > 0) {
              const showGroupHdr = filter === 'all';
              const grpOpen = expState.groups?.transform !== false;
              if (showGroupHdr) {
                subRowsHtml += `
                  <div class="tl-sub-row group-row">
                    <div class="tl-sub-header" data-grp-toggle="${escapeHtml(trk.id)}" data-grp-key="transform">
                      <span>${grpOpen ? '▾' : '▸'}</span><span>Transform</span>
                    </div>
                    <div class="tl-sub-lane" style="width:${laneW}px; background-size:${gridPx}px 100%;"></div>
                  </div>`;
              }
              if (!showGroupHdr || grpOpen) {
                subRowsHtml += visTransform.map((sp) => renderSubRowHtml(primaryClip, sp)).join('');
              }
            }

            if (is3dClip && primaryClip.kind !== 'model3d' && primaryClip.kind !== 'camera' && primaryClip.kind !== 'light' && primaryClip.kind !== 'null' && primaryClip.kind !== 'adjustment' && filter === 'all') {
              const geomOpen = expState.groups?.geom3d !== false;
              subRowsHtml += `
                <div class="tl-sub-row group-row">
                  <div class="tl-sub-header" data-grp-toggle="${escapeHtml(trk.id)}" data-grp-key="geom3d">
                    <span>${geomOpen ? '▾' : '▸'}</span><span>Geometry Options</span>
                  </div>
                  <div class="tl-sub-lane" style="width:${laneW}px; background-size:${gridPx}px 100%;"></div>
                </div>`;
              if (geomOpen) {
                subRowsHtml += renderSubRowHtml(primaryClip, { prop: 'ext:depth', label: 'Extrude Depth', min: 0, max: 400, step: 1 });
              }
            }

            if (hasAudioWave && (filter === 'all' || filter === 'audio')) {
              const audOpen = expState.groups?.audio !== false;
              subRowsHtml += `
                <div class="tl-sub-row group-row">
                  <div class="tl-sub-header" data-grp-toggle="${escapeHtml(trk.id)}" data-grp-key="audio">
                    <span>${audOpen ? '▾' : '▸'}</span><span>Audio</span>
                  </div>
                  <div class="tl-sub-lane" style="width:${laneW}px; background-size:${gridPx}px 100%;"></div>
                </div>`;
              if (audOpen) {
                subRowsHtml += renderSubRowHtml(primaryClip, { prop: 'volume', label: 'Audio Wave', min: 0, max: 200, step: 1, isAudioWave: true });
              }
            }

            if (primaryClip.kind === 'text' && (filter === 'all' || wants('effects'))) {
              const grpOpen = expState.groups?.text !== false;
              // AE rule: static Character/Text properties (Font Size, Color, Stroke, etc.) ONLY appear under Text once keyframed or expression-driven!
              const animatedTxtSpecs = getTextKeyframeSpecs(primaryClip).filter((sp) =>
                (primaryClip.keyframes?.[sp.prop]?.length || 0) > 0
                || Boolean(primaryClip.expressions?.[sp.prop]?.enabled && primaryClip.expressions[sp.prop].code?.trim())
              );
              subRowsHtml += `
                <div class="tl-sub-row group-row" data-text-grp-clip="${escapeHtml(primaryClip.id)}">
                  <div class="tl-sub-header" data-grp-toggle="${escapeHtml(trk.id)}" data-grp-key="text">
                    <span>${grpOpen ? '▾' : '▸'}</span><span style="flex:1;">Text</span>
                  </div>
                  <div class="tl-sub-lane" style="width:${laneW}px; background-size:${gridPx}px 100%;"></div>
                </div>`;
              if (grpOpen && animatedTxtSpecs.length > 0) {
                subRowsHtml += animatedTxtSpecs.map((sp) => renderSubRowHtml(primaryClip, sp)).join('');
              }
            }

            if (wants('effects') && primaryClip.effects && primaryClip.effects.length > 0) {
              const hasFxPropAnim = (p) => (primaryClip.keyframes?.[p]?.length || 0) > 0
                || Boolean(primaryClip.expressions?.[p]?.enabled && primaryClip.expressions[p].code?.trim());
              for (const fx of primaryClip.effects) {
                const fxName = this.getEffectDisplayName(fx.effectId);
                const fxSpecs = this.getClipEffectKeyframeSpecs(primaryClip, fx);
                // Clean Timeline rule: ONLY show effect properties that actually have keyframes or expressions!
                const animatedFxSpecs = fxSpecs.filter((s) => hasFxPropAnim(s.prop));
                const grpKey = `fx_${fx.id}`;
                const grpOpen = expState.groups?.[grpKey] !== false;
                subRowsHtml += `
                  <div class="tl-sub-row group-row ${fx.enabled ? '' : 'bypassed'}">
                    <div class="tl-sub-header" data-grp-toggle="${escapeHtml(trk.id)}" data-grp-key="${escapeHtml(grpKey)}">
                      <button type="button" class="chi-tl-fx-eye ${fx.enabled ? 'on' : ''}" data-tl-fx-eye="${escapeHtml(primaryClip.id)}|${escapeHtml(fx.id)}" title="${fx.enabled ? 'Disable Effect' : 'Enable Effect'}"><i class="ph ${fx.enabled ? 'ph-eye' : 'ph-eye-slash'}"></i></button>
                      <span>${animatedFxSpecs.length > 0 ? (grpOpen ? '▾' : '▸') : '•'}</span><span>FX: ${escapeHtml(fxName)}${animatedFxSpecs.length > 0 ? ` (${animatedFxSpecs.length})` : ''}</span>
                    </div>
                    <div class="tl-sub-lane" style="width:${laneW}px; background-size:${gridPx}px 100%;"></div>
                  </div>`;
                if (grpOpen && animatedFxSpecs.length > 0) {
                  subRowsHtml += animatedFxSpecs.map((sp) => renderSubRowHtml(primaryClip, sp)).join('');
                }
              }
            }
          }
        }

        const isLayerSelected = trkClips.some((c) => this.selectedClipIds.has(c.id));
        const showSwitches = this.tlShowSwitches !== false;
        const showModes = Boolean(this.tlShowModes);
        const showMatte = Boolean(this.tlShowMatte);
        const supportsVisualMode = Boolean(primaryClip && trk.kind !== 'audio' && primaryClip.kind !== 'null' && primaryClip.kind !== 'camera' && primaryClip.kind !== 'light');
        const parts = [];
        if (showSwitches) {
          const canMb = primaryClip && trk.kind !== 'audio' && primaryClip.kind !== 'null' && primaryClip.kind !== 'camera' && primaryClip.kind !== 'light' && primaryClip.kind !== 'adjustment';
          const canAud = trk.kind === 'audio' || (primaryClip && (primaryClip.kind === 'video' || primaryClip.kind === 'precomp') && !primaryClip.audioDetached);
          if (canMb) {
            parts.push(`<button type="button" class="tl-tbtn ${primaryClip.motionBlur ? 'on' : ''}" data-tact="mblur" data-tid="${trk.id}" title="Motion Blur"><i class="ph ph-aperture"></i></button>`);
          }
          if (canAud) {
            parts.push(`<button type="button" class="tl-tbtn ${trk.muted ? 'mute-on' : ''}" data-tact="mute" data-tid="${trk.id}" title="Mute Audio"><i class="ph ${trk.muted ? 'ph-speaker-slash' : 'ph-speaker-high'}"></i></button>`);
          }
          parts.push(
            `<button type="button" class="tl-tbtn ${trk.solo ? 'solo-on' : ''}" data-tact="solo" data-tid="${trk.id}" title="Solo Layer"><i class="ph ph-headphones"></i></button>`,
            `<button type="button" class="tl-tbtn ${trk.locked ? 'on' : ''}" data-tact="lock" data-tid="${trk.id}" title="Lock Layer"><i class="ph ${trk.locked ? 'ph-lock-simple' : 'ph-lock-simple-open'}"></i></button>`
          );
        } else {
          // Minimal default: show only active switch indicators so rows stay uncluttered while preserving state visibility
          if (primaryClip?.motionBlur) parts.push(`<button type="button" class="tl-tbtn on" data-tact="mblur" data-tid="${trk.id}" title="Motion Blur (On)"><i class="ph ph-aperture"></i></button>`);
          if (trk.muted) parts.push(`<button type="button" class="tl-tbtn mute-on" data-tact="mute" data-tid="${trk.id}" title="Muted"><i class="ph ph-speaker-slash"></i></button>`);
          if (trk.solo) parts.push(`<button type="button" class="tl-tbtn solo-on" data-tact="solo" data-tid="${trk.id}" title="Solo"><i class="ph ph-headphones"></i></button>`);
          if (trk.locked) parts.push(`<button type="button" class="tl-tbtn on" data-tact="lock" data-tid="${trk.id}" title="Locked"><i class="ph ph-lock-simple"></i></button>`);
        }
        if (showModes) {
          if (supportsVisualMode) {
            const curBlend = primaryClip.transform?.blendMode || 'source-over';
            parts.push(`
              <select class="chi-tl-mode-sel" data-tl-blend="${escapeHtml(primaryClip.id)}" title="Blend Mode">
                ${getBlendModes().map((m) => `<option value="${escapeHtml(m.value)}" ${curBlend === m.value ? 'selected' : ''}>${escapeHtml(m.label)}</option>`).join('')}
              </select>
            `);
          } else {
            parts.push(`<span class="chi-tl-mode-spacer" aria-hidden="true"></span>`);
          }
        }
        if (showMatte) {
          if (supportsVisualMode) {
            const curTm = primaryClip.trackMatte?.mode || 'none';
            parts.push(`
              <select class="chi-tl-matte-sel" data-tl-matte="${escapeHtml(primaryClip.id)}" title="Track Matte">
                <option value="none" ${curTm === 'none' ? 'selected' : ''}>No Matte</option>
                <option value="alpha" ${curTm === 'alpha' ? 'selected' : ''}>Alpha</option>
                <option value="alphaInv" ${curTm === 'alphaInv' ? 'selected' : ''}>Alpha Inv</option>
                <option value="luma" ${curTm === 'luma' ? 'selected' : ''}>Luma</option>
                <option value="lumaInv" ${curTm === 'lumaInv' ? 'selected' : ''}>Luma Inv</option>
              </select>
            `);
          } else {
            parts.push(`<span class="chi-tl-matte-spacer" aria-hidden="true"></span>`);
          }
        }
        const controlsInnerHtml = parts.join('');

        return `
          <div class="tl-track-row ${isLayerSelected ? 'selected' : ''} ${trk.kind === 'audio' ? 'audio-track' : ''} ${trk.muted || !trk.visible ? 'muted-track' : ''}" data-track-id="${trk.id}" data-track-idx="${ti}">
            <div class="tl-track-header" title="Click to select layer · Drag up/down to reorder stack">
              ${trk.kind !== 'audio' ? `<button type="button" class="tl-tbtn ${trk.visible ? 'on' : ''}" data-tact="vis" data-tid="${trk.id}" title="Toggle Visibility"><i class="ph ${trk.visible ? 'ph-eye' : 'ph-eye-slash'}"></i></button>` : '<span style="width:18px; flex-shrink:0;"></span>'}
              <button type="button" class="tl-twirl-btn ${isOpen ? 'open' : ''}" data-twirl-track="${trk.id}" ${canExpand ? '' : 'style="visibility:hidden;"'} title="Expand / Collapse Keyframes (P/S/R/T/E/M/U)">${isOpen ? '▾' : '▸'}</button>
              <span class="tl-layer-chip kind-${chipKind}" title="${trk.name}"></span>
              <span class="tl-track-name" data-rename-track="${trk.id}" title="${escapeHtml(layerDisplayName)} (Double-click to rename)">${escapeHtml(layerDisplayName)}</span>
              <div class="tl-track-controls">
                ${controlsInnerHtml}
              </div>
            </div>
            <div class="tl-track-lane" data-lane-track="${trk.id}" style="width:${laneW}px; background-size:${gridPx}px 100%;">
              ${clipsHtml}
            </div>
          </div>
          ${subRowsHtml}
        `;
      };

      const bodyChunks = [];
      if (topSpacerH > 0) bodyChunks.push(`<div class="tl-vspacer" style="height:${Math.round(topSpacerH)}px; pointer-events:none;"></div>`);
      for (let ti = visStart; ti < visEnd; ti++) {
        bodyChunks.push(renderTrackSlice(this.tracks[ti], ti));
      }
      if (botSpacerH > 0) bodyChunks.push(`<div class="tl-vspacer" style="height:${Math.round(botSpacerH)}px; pointer-events:none;"></div>`);
      list.innerHTML = bodyChunks.join('');

      this.bindTrackEvents(list);
      if (scrollEl) {
        if (scrollEl.scrollTop !== _savedScrollTop) scrollEl.scrollTop = _savedScrollTop;
        if (scrollEl.scrollLeft !== _savedScrollLeft) scrollEl.scrollLeft = _savedScrollLeft;
      }
      this.updatePlayheadVisuals();
    }

    // ========================================================================
    // 10. Workspace & Track Pointer Interactions
    // ========================================================================

    bindWorkspaceEvents(ws) {
      const click = (sel, fn) => {
        const el = ws.querySelector(sel);
        if (el) el.onclick = (e) => { e.currentTarget.blur(); fn(e); };
      };

      click('#tl-btn-bin', () => {
        this.binOpen = !this.binOpen;
        ws.querySelector('#tl-bin').classList.toggle('collapsed', !this.binOpen);
        ws.querySelector('#chi-bin-resizer')?.classList.toggle('hidden', !this.binOpen);
        ws.querySelector('#tl-btn-bin').classList.toggle('active', this.binOpen);
        this.drawRuler();
        requestAnimationFrame(() => this.updateMonitorGizmo());
      });

      // Top desktop menu dropdowns (File / Edit / Layer / Comp / View)
      ws.querySelectorAll('[data-chi-menu]').forEach((btn) => {
        btn.onclick = (e) => {
          e.stopPropagation();
          btn.blur();
          const which = btn.dataset.chiMenu;
          if (this._openTopMenu === which && this._ctxMenuEl) {
            this.closeContextMenu();
            this._openTopMenu = null;
            return;
          }
          this.openTopBarMenu(which, btn);
        };
      });

      // Vertical splitters for spacious customizable Media Bin & Right Inspector width
      const wireVResizer = (resizerId, targetId, side) => {
        const res = ws.querySelector(resizerId);
        const panel = ws.querySelector(targetId);
        if (!res || !panel) return;
        res.onmousedown = (e) => {
          e.preventDefault();
          res.classList.add('dragging');
          const startX = e.clientX;
          const startW = panel.getBoundingClientRect().width;
          const onMove = (me) => {
            const dx = me.clientX - startX;
            const nextW = clamp(side === 'left' ? startW + dx : startW - dx, side === 'left' ? 190 : 260, side === 'left' ? 460 : 540);
            panel.style.width = `${Math.round(nextW)}px`;
            this.drawRuler();
            this.updateMonitorGizmo();
          };
          const onUp = () => {
            res.classList.remove('dragging');
            window.removeEventListener('mousemove', onMove);
            window.removeEventListener('mouseup', onUp);
          };
          window.addEventListener('mousemove', onMove);
          window.addEventListener('mouseup', onUp);
        };
      };
      wireVResizer('#chi-bin-resizer', '#tl-bin', 'left');
      wireVResizer('#chi-drawer-resizer', '#tl-fx-drawer', 'right');

      // Resizable Timeline Layers Column Divider (expand/shrink left layers bar smoothly!)
      const hdrRes = ws.querySelector('#chi-tl-header-resizer');
      ws.style.setProperty('--tl-header-w', `${HEADER_W}px`);
      if (hdrRes) {
        hdrRes.style.left = `${HEADER_W - 3}px`;
        hdrRes.onmousedown = (e) => {
          e.preventDefault();
          e.stopPropagation();
          hdrRes.classList.add('dragging');
          const startX = e.clientX;
          const startW = HEADER_W;
          const onMove = (me) => {
            this.setTimelineHeaderWidth(startW + (me.clientX - startX));
          };
          const onUp = () => {
            hdrRes.classList.remove('dragging');
            window.removeEventListener('mousemove', onMove);
            window.removeEventListener('mouseup', onUp);
          };
          window.addEventListener('mousemove', onMove);
          window.addEventListener('mouseup', onUp);
        };
      }

      click('#tl-btn-shortcuts', () => this.openShortcutsModal());
      click('#tl-btn-props', () => {
        this.toggleFxDrawer(!this.fxDrawerOpen);
      });
      click('#tl-fx-drawer-close', () => this.toggleFxDrawer(false));
      click('#tl-fx-tab-props', () => {
        this.fxDrawerTab = 'props';
        this.renderFxDrawer();
      });
      click('#tl-fx-tab-controls', () => {
        this._fxInlineBrowseOpen = false;
        this.fxDrawerTab = 'controls';
        this.renderFxDrawer();
      });
      click('#tl-fx-tab-graph', () => {
        this.fxDrawerTab = 'graph';
        this.renderFxDrawer();
      });
      click('#tl-act-graph', () => {
        if (this.fxDrawerOpen && this.fxDrawerTab === 'graph') this.toggleFxDrawer(false);
        else this.toggleFxDrawer(true, 'graph');
      });
      click('#tl-btn-import', () => this.importViaDialog());

      ws.querySelector('#tl-file-input').onchange = (e) => {
        e.target.blur();
        if (document.activeElement && document.activeElement !== document.body && typeof document.activeElement.blur === 'function') {
          document.activeElement.blur();
        }
        if (e.target.files && e.target.files.length > 0) {
          const picked = Array.from(e.target.files);
          e.target.value = '';
          this.importBrowserFiles(picked);
        }
      };

      click('#tl-add-text', () => this.addTextClip({ openEditor: true }));
      click('#tl-add-adj', () => this.openFxPicker('new_adj'));
      click('#tl-add-paint', () => this.addPaintCanvasToTimeline());
      click('#tl-add-solid', () => this.addSolidClip());

      // Monitor Zoom controls (in AE-style bottom monitor bar)
      ws.querySelector('#tl-monitor-zoom').onchange = (e) => {
        e.currentTarget.blur();
        const v = e.target.value;
        if (v === 'fit') this.setMonitorZoom('fit');
        else this.setMonitorZoom(parseFloat(v), 0, 0);
      };
      click('#tl-zoom-out-btn', () => {
        this.setMonitorZoom(clamp(this.monitorZoom / 1.25, 0.25, 8.0));
      });
      click('#tl-zoom-in-btn', () => {
        this.setMonitorZoom(clamp(this.monitorZoom * 1.25, 0.25, 8.0));
      });
      click('#tl-zoom-fit-btn', () => this.setMonitorZoom('fit'));

      // Icon-only Resolution Picker Button (hover shows pixel size; menu shows "Original" cleanly!)
      const resBtn = ws.querySelector('#chi-res-btn');
      if (resBtn) {
        resBtn.onclick = (e) => {
          e.stopPropagation();
          resBtn.blur();
          this.closeContextMenu();
          const dims = this.getOriginalMediaDims();
          const rect = resBtn.getBoundingClientRect();
          const menu = document.createElement('div');
          menu.id = 'tl-context-menu';
          menu.className = 'tl-ctx-menu';
          menu.innerHTML = COMP_PRESETS.map((p) => {
            const isOrig = p.id === 'original';
            const label = isOrig ? 'Original' : p.label;
            const tip = isOrig ? `Original (${dims ? `${dims.width} × ${dims.height}` : `${this.comp.width} × ${this.comp.height}`})` : label;
            const isAct = this.comp.preset === p.id;
            return `<button type="button" class="tl-ctx-item ${isAct ? 'active' : ''}" data-res-pick="${p.id}" title="${escapeHtml(tip)}">
              <span>${escapeHtml(label)}</span>
              ${isAct ? '<i class="ph ph-check" style="color:var(--chi-accent);"></i>' : ''}
            </button>`;
          }).join('');
          document.body.appendChild(menu);
          const zoom = parseFloat(document.documentElement.style.zoom) || 1;
          const vw = window.innerWidth / zoom;
          const vh = window.innerHeight / zoom;
          const mw = menu.offsetWidth || 205;
          const mh = Math.min(menu.offsetHeight || 220, vh - 16);
          menu.style.left = `${Math.round(clamp(rect.left / zoom, 6, vw - mw - 8))}px`;
          menu.style.top = `${Math.round(clamp((rect.top / zoom) - mh - 4, 6, vh - mh - 8))}px`;
          menu.querySelectorAll('[data-res-pick]').forEach((b) => {
            b.onclick = (ev) => {
              ev.stopPropagation();
              const val = b.dataset.resPick;
              this.closeContextMenu();
              const sel = ws.querySelector('#tl-comp-preset');
              if (sel) { sel.value = val; sel.dispatchEvent(new Event('change')); }
            };
          });
          menu.addEventListener('mouseover', (ev) => {
        const itBtn = ev.target.closest?.('.tl-ctx-item');
        if (!itBtn || !menu.contains(itBtn)) return;
        if (!itBtn.classList.contains('has-submenu')) {
          menu.querySelectorAll('.tl-ctx-item.sub-open').forEach((b) => b.classList.remove('sub-open'));
          if (this._ctxSubmenuEl) {
            this._ctxSubmenuEl.remove();
            this._ctxSubmenuEl = null;
          }
        }
      });

      this._ctxMenuEl = menu;
        };
      }

      ws.querySelector('#tl-comp-preset').onchange = (e) => {
        e.currentTarget.blur();
        const val = e.target.value;
        if (val === 'custom_pick') {
          this.updateCompPresetUI();
          this.openCompSettingsModal();
          setTimeout(() => document.getElementById('tl-cs-w')?.focus(), 40);
          return;
        }
        if (val === 'original') {
          this.pushUndo();
          this.comp.preset = 'original';
          this.syncCompToOriginalSize(null, true);
          return;
        }
        const p = COMP_PRESETS.find((x) => x.id === val);
        if (p && p.w && p.h) {
          this.pushUndo();
          this.comp.preset = p.id;
          this.comp.width = p.w;
          this.comp.height = p.h;
          this.updateCompPresetUI();
          this.resizeCompCanvas(false);
          this.requestCompRender();
        }
      };
      ws.querySelector('#tl-comp-fps').onchange = (e) => {
        e.currentTarget.blur();
        this.comp.fps = parseInt(e.target.value, 10) || 30;
        this.resizeCompCanvas(false);
        this.updatePlayheadVisuals();
      };
      ws.querySelector('#tl-preview-scale').onchange = (e) => {
        e.currentTarget.blur();
        this.previewScale = parseFloat(e.target.value) || 0.5;
        this.resizeCompCanvas(false);
        this.requestCompRender();
      };
      const durInp = ws.querySelector('#tl-comp-dur');
      if (durInp) {
        durInp.oninput = () => {
          const val = parseFloat(durInp.value);
          if (Number.isNaN(val)) return;
          this.comp.duration = clamp(+val.toFixed(2), 0.5, 3600);
          this.comp.workOut = this.comp.duration;
          this.renderTracks();
          this.drawRuler();
          this.resizeCompCanvas(false);
        };
        durInp.onchange = durInp.oninput;
        this.bindScrubbyNumber(durInp);
      }

      // Track last focused panel region so timeline-scoped hotkeys (1, 2, 3) act cleanly when focused on timeline
      ws.addEventListener('mousedown', (e) => {
        if (e.target.closest('#tl-dock')) this._lastFocusedArea = 'timeline';
        else if (e.target.closest('#tl-monitor-viewport, #tl-monitor-bar')) this._lastFocusedArea = 'monitor';
        else if (e.target.closest('#tl-bin')) this._lastFocusedArea = 'bin';
        else if (e.target.closest('#tl-fx-drawer')) this._lastFocusedArea = 'inspector';
      }, true);

      const setTool = (t) => {
        this.activeTool = t;
        ws.classList.toggle('tl-workspace-razor', t === 'razor');
        const mon = ws.querySelector('#tl-monitor-viewport');
        if (mon) {
          mon.classList.toggle('hand-tool', t === 'hand' || t === '3d_pan');
          mon.classList.toggle('anchor-tool', t === 'anchor');
          mon.classList.toggle('pen-tool', t === 'pen');
          mon.classList.toggle('shape-draw-tool', t === 'shape');
          mon.classList.toggle('orbit-3d-tool', t === '3d_orbit' || t === 'camera');
          mon.classList.toggle('dolly-3d-tool', t === '3d_dolly');
        }
        ws.querySelector('#tl-tool-select')?.classList.toggle('active', t === 'select');
        ws.querySelector('#tl-tool-hand')?.classList.toggle('active', t === 'hand');
        ws.querySelector('#tl-tool-anchor')?.classList.toggle('active', t === 'anchor');
        ws.querySelector('#tl-tool-razor')?.classList.toggle('active', t === 'razor');
        ws.querySelector('#chi-tool-shape')?.classList.toggle('active', t === 'shape');
        ws.querySelector('#tl-tool-pen')?.classList.toggle('active', t === 'pen');
        ws.querySelector('#chi-tool-text')?.classList.toggle('active', t === 'text');
        ws.querySelector('#chi-tool-gradient')?.classList.toggle('active', t === 'gradient');
        ws.querySelectorAll('[data-3dnav]').forEach((b) => b.classList.toggle('active', b.dataset['3dnav'] === t));
        this.updateMonitorGizmo();
        this.renderContextBar?.();
      };
      click('#tl-tool-select', () => setTool('select'));
      click('#chi-tool-gradient', () => setTool('gradient'));
      click('#tl-tool-razor', () => setTool('razor'));
      click('#tl-tool-hand', () => setTool('hand'));
      this._setTool = setTool;

      // Ctrl+Click on Timecode switches between Timecode (00:00:00:00) and Frames (00000f)!
      const tcEl = ws.querySelector('#tl-timecode');
      if (tcEl) {
        tcEl.style.cursor = 'pointer';
        tcEl.onclick = (e) => {
          if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            this.timeDisplayMode = this.timeDisplayMode === 'frames' ? 'timecode' : 'frames';
            this.updatePlayheadVisuals();
            this.drawRuler();
          }
        };
      }

      // AE-style Timeline Footer: Switches / Modes / Track Matte / Parent column toggles (and F4 shortcut!)
      const syncFooterButtons = (autoGrow = false) => {
        const showSw = this.tlShowSwitches !== false;
        const showMd = Boolean(this.tlShowModes);
        const showMt = Boolean(this.tlShowMatte);
        const showPr = this.tlShowParent !== false;
        this.tlColumnMode = (!showSw && (showMd || showMt)) ? 'modes' : 'switches';
        ws.querySelector('#chi-tl-btn-switches')?.classList.toggle('active', showSw);
        ws.querySelector('#chi-tl-btn-modes')?.classList.toggle('active', showMd);
        ws.querySelector('#chi-tl-btn-matte')?.classList.toggle('active', showMt);
        ws.querySelector('#chi-tl-btn-parent')?.classList.toggle('active', showPr);
        const badge = ws.querySelector('#tl-work-badge');
        if (badge) {
          badge.textContent = '';
          badge.style.display = 'none';
        }
        if (autoGrow) {
          const minNeeded = Math.min(480, 96 + (showSw ? 126 : 0) + (showMd ? 81 : 0) + (showMt ? 67 : 0) + (showPr ? 98 : 0));
          if (HEADER_W < minNeeded) this.setTimelineHeaderWidth(minNeeded);
        }
      };
      this.setTimelineColumnMode = (mode) => {
        if (mode === 'modes') {
          this.tlShowSwitches = false;
          this.tlShowModes = true;
          this.tlShowMatte = true;
        } else {
          this.tlShowSwitches = true;
          this.tlShowModes = false;
          this.tlShowMatte = false;
        }
        syncFooterButtons(true);
        this.renderTracks();
      };
      this.toggleTimelineColumnMode = () => {
        this.setTimelineColumnMode(this.tlShowSwitches === false ? 'switches' : 'modes');
      };
      this.toggleTimelineSwitchesColumn = () => {
        this.tlShowSwitches = !(this.tlShowSwitches !== false);
        syncFooterButtons(true);
        this.renderTracks();
      };
      this.toggleTimelineModesColumn = () => {
        this.tlShowModes = !this.tlShowModes;
        syncFooterButtons(true);
        this.renderTracks();
      };
      this.toggleTimelineMatteColumn = () => {
        this.tlShowMatte = !this.tlShowMatte;
        syncFooterButtons(true);
        this.renderTracks();
      };
      this.toggleTimelineParentColumn = () => {
        this.tlShowParent = !(this.tlShowParent !== false);
        syncFooterButtons(true);
        this.renderTracks();
      };
      click('#chi-tl-btn-switches', () => this.toggleTimelineSwitchesColumn());
      click('#chi-tl-btn-modes', () => this.toggleTimelineModesColumn());
      click('#chi-tl-btn-matte', () => this.toggleTimelineMatteColumn());
      click('#chi-tl-btn-parent', () => this.toggleTimelineParentColumn());
      syncFooterButtons();

      click('#tl-act-split', () => this.splitSelectedAtPlayhead());
      click('#tl-act-dup', () => this.duplicateSelected());
      click('#tl-act-del', () => {
        if (this.selectedKeyframes.size > 0) this.deleteSelectedKeyframes();
        else if (this.selectedTextAnimRef && typeof this.deleteSelectedTextAnimItem === 'function') this.deleteSelectedTextAnimItem();
        else if (this.selectedMaskRef) this.deleteSelectedMask();
        else if (this.selectedClipIds.size > 0) this.deleteSelected(false);
        else if (typeof this.deleteSelectedBinItems === 'function' && this.hasSelectedBinItems?.()) this.deleteSelectedBinItems();
        else if (this.selectedMediaId) this.removeMediaFromBin(this.selectedMediaId);
      });
      click('#tl-act-ripple', () => this.deleteSelected(true));
      click('#tl-act-snap', () => {
        this.snapping = !this.snapping;
        ws.querySelector('#tl-act-snap').classList.toggle('active', this.snapping);
      });
      click('#chi-act-kfsnap', () => {
        const next = !this.kfGuidesEnabled;
        this.kfGuidesEnabled = next;
        this.kfSnapping = next;
        ws.querySelector('#chi-act-kfsnap').classList.toggle('active', next);
        if (typeof this.applyChiSettings === 'function') {
          this.applyChiSettings({ showKfGuides: next });
        }
        if (!next) this.clearKeyframeGuides?.();
      });
      click('#tl-act-marker', () => this.addMarkerAtPlayhead());

      click('#tl-tr-start', () => { this.pause(); this.seek(0); });
      click('#tl-tr-prev', () => this.stepFrame(-1));
      click('#tl-tr-play', () => this.togglePlay());
      click('#tl-tr-next', () => this.stepFrame(1));
      click('#tl-tr-loop', () => {
        this.comp.loopWorkArea = !this.comp.loopWorkArea;
        ws.querySelector('#tl-tr-loop').classList.toggle('active', this.comp.loopWorkArea);
      });

      ws.querySelector('#tl-zoom-slider').oninput = (e) => {
        const sc = ws.querySelector('#tl-tracks-scroll');
        const oldPx = Math.max(0.1, this.pxPerSec);
        const playheadRelX = sc ? (this.playhead * oldPx - sc.scrollLeft) : 0;
        const nextPx = this.sliderToPxPerSec(parseFloat(e.target.value) || 0);
        this.pxPerSec = nextPx;
        this._skipScrollLeftRestore = true;
        this.renderTracks();
        if (sc && playheadRelX >= 0 && playheadRelX <= Math.max(80, sc.clientWidth - HEADER_W)) {
          const inner = document.getElementById('tl-tracks-inner');
          const targetScroll = Math.max(0, this.playhead * nextPx - playheadRelX);
          if (inner) {
            const needW = HEADER_W + targetScroll + sc.clientWidth + 120;
            if ((parseFloat(inner.style.width) || 0) < needW) inner.style.width = `${Math.ceil(needW)}px`;
          }
          sc.scrollLeft = targetScroll;
        }
        this._tlScrollRestoreSeq = (this._tlScrollRestoreSeq || 0) + 1;
        this._skipScrollLeftRestore = false;
        this.drawRuler();
        this.updatePlayheadVisuals();
      };

      click('#tl-btn-save-proj', () => this.saveProjectFile());
      click('#tl-btn-open-proj', () => this.openProjectFile());
      click('#tl-btn-export', () => this.openExportModal());

      // Composition Monitor: rAF-Coalesced Scroll Wheel Zoom, Middle/Alt/Hand Pan, Double-Click Fit, Right-Click Context Menu!
      const monVp = ws.querySelector('#tl-monitor-viewport');
      if (typeof ResizeObserver === 'function' && monVp) {
        let roRaf = 0;
        const ro = new ResizeObserver(() => {
          if (!this.isOpen || roRaf) return;
          roRaf = requestAnimationFrame(() => {
            roRaf = 0;
            if (this.isOpen) this.applyMonitorTransform();
          });
        });
        ro.observe(monVp);
      }
      let monWheelRaf = 0;
      let monPendingZoom = null;
      let monPendingPanX = 0;
      let monPendingPanY = 0;
      monVp.addEventListener('wheel', (e) => {
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.15 : (1 / 1.15);
        const baseZoom = monPendingZoom !== null ? monPendingZoom : this.monitorZoom;
        const basePanX = monPendingZoom !== null ? monPendingPanX : this.monitorPanX;
        const basePanY = monPendingZoom !== null ? monPendingPanY : this.monitorPanY;
        const nextZoom = clamp(baseZoom * factor, 0.25, 8.0);
        const rect = monVp.getBoundingClientRect();
        const cx = e.clientX - (rect.left + rect.width / 2);
        const cy = e.clientY - (rect.top + rect.height / 2);
        const ratio = nextZoom / baseZoom;
        monPendingZoom = nextZoom;
        monPendingPanX = cx - (cx - basePanX) * ratio;
        monPendingPanY = cy - (cy - basePanY) * ratio;
        if (!monWheelRaf) {
          monWheelRaf = requestAnimationFrame(() => {
            monWheelRaf = 0;
            const z = monPendingZoom;
            const px = monPendingPanX;
            const py = monPendingPanY;
            monPendingZoom = null;
            if (z === null) return;
            if (Math.abs(z - 1.0) < 0.04 && Math.abs(px) < 12 && Math.abs(py) < 12) {
              this.setMonitorZoom('fit');
            } else {
              this.setMonitorZoom(z, px, py);
            }
          });
        }
      }, { passive: false });

      monVp.onmousedown = (e) => {
        if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
        this.closeContextMenu();
        // Pan with Middle Mouse, Alt+Left-Drag, or Hand tool (H)
        if (e.button === 1 || (e.button === 0 && (e.altKey || this.activeTool === 'hand'))) {
          e.preventDefault();
          this._panningMonitor = {
            startX: e.clientX,
            startY: e.clientY,
            origPanX: this.monitorPanX,
            origPanY: this.monitorPanY,
          };
          monVp.classList.add('panning');
          return;
        }
        // Direct AE On-Screen Selection, Move, Scale & Rotate!
        if (e.button === 0 && this.activeTool === 'select') {
          const gizmoMode = e.target?.dataset?.gizmo || null;
          if (gizmoMode) {
            const selClip = this.getPrimarySelectedClip();
            if (selClip && selClip.kind !== 'audio' && selClip.kind !== 'adjustment') {
              e.preventDefault();
              e.stopPropagation();
              this.pause();
              this.startCanvasLayerDrag(selClip, gizmoMode, e);
              return;
            }
          }
          const pt = this.clientToComp(e.clientX, e.clientY);
          if (pt) {
            const hit = this.hitTestLayerOnCanvas(pt.x, pt.y);
            if (hit) {
              e.preventDefault();
              this.pause();
              if (!this.selectedClipIds.has(hit.id)) this.selectSingleClip(hit.id);
              if (e.detail >= 2 && hit.kind === 'text') {
                this.openInlineTextEditor(hit);
                return;
              }
              this.startCanvasLayerDrag(hit, 'move', e);
            } else {
              this.selectSingleClip(null);
            }
          }
        }
      };
      monVp.ondblclick = (e) => {
        const pt = this.clientToComp(e.clientX, e.clientY);
        const hit = pt ? this.hitTestLayerOnCanvas(pt.x, pt.y) : null;
        if (hit && hit.kind === 'text') {
          this.selectSingleClip(hit.id);
          this.toggleFxDrawer(true, 'props');
          this.openInlineTextEditor(hit);
          return;
        }
        this.setMonitorZoom('fit');
      };
      monVp.oncontextmenu = (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.openContextMenu(e.clientX, e.clientY, { area: 'monitor', clip: this.getPrimarySelectedClip() });
      };

      // Suppress native context menu across timeline workspace and open compact AE menu
      ws.addEventListener('contextmenu', (e) => {
        if (e.target.closest('input, textarea, select')) return;
        e.preventDefault();
        if (e.target.closest('#tl-ruler-viewport')) {
          const mk = this.findMarkerAtClientX(e.clientX);
          const rRect = ws.querySelector('#tl-ruler-viewport').getBoundingClientRect();
          const sc = ws.querySelector('#tl-tracks-scroll');
          const clickSec = Math.max(0, (e.clientX - rRect.left + (sc ? sc.scrollLeft : 0)) / this.pxPerSec);
          this.openContextMenu(e.clientX, e.clientY, { area: 'ruler', marker: mk, time: clickSec });
          return;
        }
        const binItem = e.target.closest('.tl-bin-item');
        if (binItem) {
          const m = this.mediaBin.find((x) => x.id === binItem.dataset.mediaId);
          if (m) this.openContextMenu(e.clientX, e.clientY, { area: 'bin-item', media: m });
          return;
        }
        if (e.target.closest('#tl-bin')) {
          this.openContextMenu(e.clientX, e.clientY, { area: 'bin' });
          return;
        }
        const clipEl = e.target.closest('.tl-clip');
        const trkRow = e.target.closest('.tl-track-row');
        const laneEl = e.target.closest('.tl-track-lane');
        if (clipEl) {
          const c = this.clips.find((x) => x.id === clipEl.dataset.clipId);
          if (c && !this.selectedClipIds.has(c.id)) this.selectSingleClip(c.id);
          this.openContextMenu(e.clientX, e.clientY, { area: 'clip', clip: c });
        } else if (trkRow && e.target.closest('.tl-track-header')) {
          const tid = trkRow.dataset.trackId;
          const c = this.clips.find((x) => x.trackId === tid) || null;
          if (c && !this.selectedClipIds.has(c.id)) this.selectSingleClip(c.id);
          this.openContextMenu(e.clientX, e.clientY, { area: 'clip', clip: c });
        } else if (laneEl) {
          const rect = laneEl.getBoundingClientRect();
          const clickSec = Math.max(0, (e.clientX - rect.left) / this.pxPerSec);
          this.openContextMenu(e.clientX, e.clientY, { area: 'lane', time: clickSec, trackId: laneEl.dataset.laneTrack });
        } else if (e.target.closest('#tl-tracks-scroll, #tl-dock')) {
          this.openContextMenu(e.clientX, e.clientY, { area: 'timeline', time: this.playhead });
        }
      });

      const resizer = ws.querySelector('#tl-resizer');
      const dock = ws.querySelector('#tl-dock');
      resizer.onmousedown = (e) => {
        e.preventDefault();
        resizer.classList.add('dragging');
        const startY = e.clientY;
        const startH = dock.getBoundingClientRect().height;
        const onMove = (me) => {
          const dy = startY - me.clientY;
          const nextH = clamp(startH + dy, 170, ws.clientHeight - 190);
          dock.style.flex = `0 0 ${nextH}px`;
          this.drawRuler();
          this.updateMonitorGizmo();
        };
        const onUp = () => {
          resizer.classList.remove('dragging');
          window.removeEventListener('mousemove', onMove);
          window.removeEventListener('mouseup', onUp);
        };
        window.addEventListener('mousemove', onMove);
        window.addEventListener('mouseup', onUp);
      };

      const rulerVp = ws.querySelector('#tl-ruler-viewport');
      const scroll = ws.querySelector('#tl-tracks-scroll');
      let tlScrollRaf = 0;
      scroll.addEventListener('scroll', () => {
        if (tlScrollRaf) return;
        tlScrollRaf = requestAnimationFrame(() => {
          tlScrollRaf = 0;
          this.drawRuler();
          this.updatePlayheadVisuals();
        });
      }, { passive: true });
      let tlWheelRaf = 0;
      let tlPendingAnchorSec = 0;
      let tlPendingRelX = 0;
      let tlPendingPx = null;
      const handleTimelineWheelZoom = (e, isRuler = false) => {
        // Alt+Scroll over Audio Wave row scales the audio waveform height smoothly!
        const waveRow = e.altKey && e.target?.closest ? e.target.closest('.tl-sub-row.audio-wave-row') : null;
        if (waveRow) {
          e.preventDefault();
          e.stopPropagation();
          const clip = this.clips.find((c) => c.id === waveRow.dataset.subRowClip);
          if (clip) {
            const curH = clip._audioWaveHeight || 48;
            clip._audioWaveHeight = clamp(curH + (e.deltaY < 0 ? 14 : -14), 36, 220);
            this.refreshAudioWaveRow(clip);
          }
          return;
        }
        // Alt+Scroll OR Ctrl+Scroll zooms Timeline horizontally strictly anchored under live mouse cursor!
        if (e.altKey || e.ctrlKey) {
          e.preventDefault();
          const cssZoom = parseFloat(document.documentElement.style.zoom) || 1;
          const originLeft = rulerVp ? rulerVp.getBoundingClientRect().left : (scroll.getBoundingClientRect().left + HEADER_W * cssZoom);
          const relX = Math.max(0, (e.clientX - originLeft) / cssZoom);
          const curPx = tlPendingPx !== null ? tlPendingPx : this.pxPerSec;
          if (tlPendingPx === null || Math.abs(relX - tlPendingRelX) > 2) {
            tlPendingAnchorSec = (scroll.scrollLeft + relX) / Math.max(0.1, curPx);
            tlPendingRelX = relX;
          }
          const factor = e.deltaY < 0 ? 1.18 : (1 / 1.18);
          tlPendingPx = clamp(+(curPx * factor).toFixed(2), 2, 1200);
          if (!tlWheelRaf) {
            tlWheelRaf = requestAnimationFrame(() => {
              tlWheelRaf = 0;
              if (tlPendingPx === null) return;
              const nextPx = tlPendingPx;
              tlPendingPx = null;
              this.pxPerSec = nextPx;
              const sl = ws.querySelector('#tl-zoom-slider');
              if (sl) sl.value = this.pxPerSecToSlider(this.pxPerSec);
              this._skipScrollLeftRestore = true;
              this.renderTracks();
              const targetScroll = Math.max(0, tlPendingAnchorSec * this.pxPerSec - tlPendingRelX);
              const inner = document.getElementById('tl-tracks-inner');
              if (inner) {
                const needW = HEADER_W + targetScroll + scroll.clientWidth + 120;
                if ((parseFloat(inner.style.width) || 0) < needW) inner.style.width = `${Math.ceil(needW)}px`;
              }
              scroll.scrollLeft = targetScroll;
              this._tlScrollRestoreSeq = (this._tlScrollRestoreSeq || 0) + 1;
              this._skipScrollLeftRestore = false;
              this.drawRuler();
              this.updatePlayheadVisuals();
            });
          }
          return;
        }
        // Shift+Scroll pans Timeline horizontally!
        if (e.shiftKey && Math.abs(e.deltaY) > 0) {
          e.preventDefault();
          scroll.scrollLeft = Math.max(0, scroll.scrollLeft + e.deltaY);
        }
      };
      scroll.addEventListener('wheel', (e) => handleTimelineWheelZoom(e, false), { passive: false });
      rulerVp.addEventListener('wheel', (e) => handleTimelineWheelZoom(e, true), { passive: false });

      const startTimelinePan = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const zoom = parseFloat(document.documentElement.style.zoom) || 1;
        this._tlPan = {
          startX: e.clientX,
          startY: e.clientY,
          origScrollL: scroll.scrollLeft,
          origScrollT: scroll.scrollTop,
          zoom,
        };
        scroll.classList.add('tl-panning');
      };
      scroll.addEventListener('auxclick', (e) => { if (e.button === 1) e.preventDefault(); });
      rulerVp.addEventListener('auxclick', (e) => { if (e.button === 1) e.preventDefault(); });

      scroll.addEventListener('mousedown', (e) => {
        if (e.button === 1) {
          startTimelinePan(e);
          return;
        }
        if (e.button !== 0) return;
        // Start rubber-band multi-layer/clip/keyframe marquee when dragging empty timeline area or track lane (NOT on clips, keyframes, or headers)
        if (e.target.closest('.tl-clip, .tl-sub-kf, .tl-track-header, .tl-sub-header, .tl-sub-lane, button, input, select')) return;
        e.preventDefault();
        if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
        const inner = document.getElementById('tl-tracks-inner');
        if (!inner) return;
        const ir = inner.getBoundingClientRect();
        const zoom = parseFloat(document.documentElement.style.zoom) || 1;
        const additive = e.shiftKey || e.ctrlKey || e.metaKey;
        const origClips = new Set(this.selectedClipIds);
        const origKfs = new Set(this.selectedKeyframes);
        if (!additive) {
          this.selectedClipIds.clear();
          this.selectedKeyframes.clear();
          this.selectedMaskRef = null;
          this.selectedTextAnimRef = null;
          document.querySelectorAll('.tl-clip.selected, .tl-track-row.selected, .tl-sub-kf.selected').forEach((n) => n.classList.remove('selected'));
        }
        this._marqueeClips = {
          startX: (e.clientX - ir.left) / zoom,
          startY: (e.clientY - ir.top) / zoom,
          additive,
          origClips,
          origKfs,
          moved: false,
        };
      });

      scroll.ondragover = (e) => {
        if (e.dataTransfer.types.includes('text/grainrad-media') || e.dataTransfer.types.includes('text/chi-comp')) {
          e.preventDefault();
        }
      };
      scroll.ondrop = (e) => {
        if (e._chiDropHandled || e.target.closest('.tl-track-lane')) return;
        const activeDrag = this._activeBinDrag;
        const mid = e.dataTransfer.getData('text/grainrad-media') || (activeDrag?.kind === 'media' ? activeDrag.id : '');
        const cid = e.dataTransfer.getData('text/chi-comp') || (activeDrag?.kind === 'comp' ? activeDrag.id : '');
        this._activeBinDrag = null;
        if (!mid && !cid) return;
        e._chiDropHandled = true;
        e.preventDefault();
        e.stopPropagation();
        const cssZoom = parseFloat(document.documentElement.style.zoom) || 1;
        const originLeft = rulerVp ? rulerVp.getBoundingClientRect().left : (scroll.getBoundingClientRect().left + HEADER_W * cssZoom);
        const dropX = Math.max(0, (e.clientX - originLeft) / cssZoom + scroll.scrollLeft);
        const dropSec = Math.max(0, dropX / this.pxPerSec);
        if (cid && typeof this.addCompAsLayer === 'function') {
          this.addCompAsLayer(cid, this.computeSnap(dropSec).time);
          return;
        }
        const m = this.mediaBin.find((x) => x.id === mid);
        if (!m) return;
        this.addClipFromMedia(m, null, this.computeSnap(dropSec).time);
      };

      const seekFromRulerEvent = (ev, scrubbing = false) => {
        const rect = rulerVp.getBoundingClientRect();
        const x = ev.clientX - rect.left + scroll.scrollLeft;
        this.seek(Math.max(0, x / this.pxPerSec), scrubbing ? { scrubbing: true } : null);
      };
      const isNearDurationEnd = (clientX) => {
        const rect = rulerVp.getBoundingClientRect();
        const durScreenX = rect.left + this.comp.duration * this.pxPerSec - scroll.scrollLeft;
        return (clientX >= durScreenX - 11 && clientX <= durScreenX + 10);
      };

      const computeDurationSnap = (rawSec, disableSnap = false) => {
        const clampedRaw = clamp(rawSec, 0.5, 3600);
        if (this.snapping && !disableSnap) {
          const threshSec = 10 / Math.max(2, this.pxPerSec);
          const targets = [this.playhead];
          for (const m of this.markers) targets.push(m.time);
          for (const c of this.clips) {
            if (c.start >= 0.5) targets.push(c.start);
            const endT = c.start + c.duration;
            if (endT >= 0.5) targets.push(endT);
          }
          let best = clampedRaw;
          let bestDist = threshSec;
          let snapped = false;
          for (const t of targets) {
            const d = Math.abs(t - clampedRaw);
            if (d < bestDist) {
              bestDist = d;
              best = t;
              snapped = true;
            }
          }
          if (snapped) {
            return { dur: clamp(+best.toFixed(2), 0.5, 3600), snapped: true };
          }
        }
        const quant = this.pxPerSec >= 18 ? +clampedRaw.toFixed(1) : Math.round(clampedRaw);
        return { dur: clamp(quant, 0.5, 3600), snapped: false };
      };

      const formatDurVal = (v) => String(+Number(v).toFixed(2));

      // Smooth continuous edge auto-scroll so scrubbing, duration drag, clip drag & KF drag NEVER stall at the right/left viewport edge (past 1:15+)!
      this._lastPointerClientX = 0;
      this._lastPointerClientY = 0;
      this._autoScrollRaf = null;
      const runTimelineEdgeAutoScroll = () => {
        this._autoScrollRaf = null;
        const active = this._scrubbing || this._draggingDuration || this._dragging || this._draggingKf;
        if (!active) return;
        const rect = rulerVp.getBoundingClientRect();
        const cx = this._lastPointerClientX;
        const margin = 46;
        let stepPx = 0;
        if (cx > rect.right - margin) {
          const over = cx - (rect.right - margin);
          stepPx = clamp(7 + over * 0.5, 7, 54);
        } else if (cx < rect.left + margin && scroll.scrollLeft > 0) {
          const over = (rect.left + margin) - cx;
          stepPx = -clamp(7 + over * 0.5, 7, 54);
        }
        if (stepPx !== 0) {
          const maxScroll = Math.max(0, scroll.scrollWidth - scroll.clientWidth);
          if (this._draggingDuration && stepPx > 0 && scroll.scrollLeft >= maxScroll - 24) {
            // Auto-expand comp duration while dragging the duration handle past the right edge!
            const rawSec = (cx - rect.left + scroll.scrollLeft + stepPx) / this.pxPerSec;
            const res = computeDurationSnap(rawSec, false);
            if (res.dur !== this.comp.duration) {
              this.comp.duration = res.dur;
              this.comp.workOut = res.dur;
              const durEl = document.getElementById('tl-comp-dur');
              if (durEl) durEl.value = formatDurVal(res.dur);
              this.renderTracks();
            }
          }
          const prevLeft = scroll.scrollLeft;
          scroll.scrollLeft = clamp(prevLeft + stepPx, 0, Math.max(0, scroll.scrollWidth - scroll.clientWidth));
          if (scroll.scrollLeft !== prevLeft) {
            this.drawRuler();
            this.updatePlayheadVisuals();
            if (this._scrubbing) {
              const x = cx - rect.left + scroll.scrollLeft;
              this.seek(Math.max(0, x / this.pxPerSec), { scrubbing: true });
            } else if (this._draggingDuration) {
              const dd = this._draggingDuration;
              const rawSec = dd.byHandle
                ? (cx - rect.left + scroll.scrollLeft) / this.pxPerSec
                : dd.origDur + ((cx - dd.startX) + (scroll.scrollLeft - dd.startScrollLeft)) / this.pxPerSec;
              const res = computeDurationSnap(rawSec, false);
              if (res.dur !== this.comp.duration) {
                this.comp.duration = res.dur;
                this.comp.workOut = res.dur;
                const durEl = document.getElementById('tl-comp-dur');
                if (durEl) durEl.value = formatDurVal(res.dur);
                this.renderTracks();
                this.drawRuler();
              }
            } else if (this._dragging) {
              this.handleClipDragMove({ clientX: cx, clientY: this._lastPointerClientY });
            } else if (this._draggingKf) {
              const dk = this._draggingKf;
              const dxSec = ((cx - dk.startX) + (scroll.scrollLeft - (dk.startScrollLeft || 0))) / this.pxPerSec;
              for (const item of dk.items) {
                const targetAbs = Math.max(item.clip.start, item.origAbs + dxSec);
                item.kf.t = clamp(+(targetAbs - item.clip.start).toFixed(3), 0, item.clip.duration);
                item.clip.keyframes[item.prop]?.sort((a, b) => a.t - b.t);
              }
              this.renderTracks();
              this.requestCompRender();
            }
          }
        }
        this._autoScrollRaf = requestAnimationFrame(runTimelineEdgeAutoScroll);
      };
      this._ensureTimelineAutoScroll = () => {
        if (!this._autoScrollRaf) {
          this._autoScrollRaf = requestAnimationFrame(runTimelineEdgeAutoScroll);
        }
      };

      rulerVp.onmousemove = (e) => {
        const mk = this.findMarkerAtClientX(e.clientX);
        if (mk) {
          rulerVp.style.cursor = 'pointer';
          rulerVp.title = `Marker @ ${mk.time.toFixed(2)}s`;
        } else if (isNearDurationEnd(e.clientX) || e.shiftKey) {
          rulerVp.style.cursor = 'col-resize';
          rulerVp.title = `Duration: ${Math.round(this.comp.duration)}s`;
        } else {
          rulerVp.style.cursor = 'ew-resize';
          rulerVp.title = '';
        }
      };
      rulerVp.onmousedown = (e) => {
        this._lastPointerClientX = e.clientX;
        this._lastPointerClientY = e.clientY;
        if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
        if (e.button === 1 || (e.button === 0 && e.altKey)) {
          const mk = this.findMarkerAtClientX(e.clientX);
          if (mk) {
            e.preventDefault();
            this.deleteMarker(mk.id);
            return;
          }
          if (e.button === 1) {
            startTimelinePan(e);
            return;
          }
        }
        if (e.button !== 0) return;
        // Dragging the Duration end bar OR Shift+Dragging on ruler seconds adjusts Comp Duration live!
        if (isNearDurationEnd(e.clientX) || e.shiftKey) {
          e.preventDefault();
          this.pause();
          this.pushUndo();
          this._draggingDuration = { startX: e.clientX, startScrollLeft: scroll.scrollLeft, origDur: this.comp.duration, byHandle: isNearDurationEnd(e.clientX) };
          this._ensureTimelineAutoScroll();
          return;
        }
        this._scrubbing = true;
        this.pause();
        seekFromRulerEvent(e, true);
        this._ensureTimelineAutoScroll();
      };
      window.addEventListener('mousemove', (e) => {
        this._lastPointerClientX = e.clientX;
        this._lastPointerClientY = e.clientY;
        if (this._canvasDrag) {
          const cd = this._canvasDrag;
          const clip = this.clips.find((c) => c.id === cd.clipId);
          const pt = this.clientToComp(e.clientX, e.clientY);
          if (clip && pt) {
            const dx = pt.x - cd.startCompX;
            const dy = pt.y - cd.startCompY;
            if (Math.hypot(dx, dy) > 1.5) cd.moved = true;
            if (cd.mode === 'move') {
              let nx = Math.round(cd.origPx + dx);
              let ny = Math.round(cd.origPy + dy);
              if (e.shiftKey) {
                if (Math.abs(dx) >= Math.abs(dy)) ny = Math.round(cd.origPy);
                else nx = Math.round(cd.origPx);
              }
              this.setClipPropValue(clip, 'x', nx);
              this.setClipPropValue(clip, 'y', ny);
            } else if (cd.mode === 'scale') {
              const curDist = Math.max(8, Math.hypot(pt.x - cd.anchorX, pt.y - cd.anchorY));
              const ratio = curDist / cd.startDist;
              if (clip.separateScale) {
                const nsx = clamp(Math.round(cd.origScaleX * ratio), 5, 800);
                const nsy = clamp(Math.round(cd.origScaleY * ratio), 5, 800);
                this.setClipPropValue(clip, 'scaleX', nsx);
                this.setClipPropValue(clip, 'scaleY', nsy);
              } else {
                const ns = clamp(Math.round(cd.origScale * ratio), 5, 800);
                this.setClipPropValue(clip, 'scale', ns);
              }
            } else if (cd.mode === 'rotate') {
              const curAng = Math.atan2(pt.y - cd.anchorY, pt.x - cd.anchorX);
              let deg = cd.origRot + ((curAng - cd.startAngle) * 180) / Math.PI;
              if (e.shiftKey) deg = Math.round(deg / 15) * 15;
              else deg = Math.round(deg);
              this.setClipPropValue(clip, 'rotation', deg);
            }
            this.syncExpandedSubRowValues();
            if (this.fxDrawerOpen && this.fxDrawerTab === 'props') this.renderFxDrawer();
            this.renderFrameAt(this.playhead, false);
          }
          return;
        }
        if (this._draggingLayer) {
          const dl = this._draggingLayer;
          if (!dl.moved && Math.abs(e.clientY - dl.startY) >= 4) {
            dl.moved = true;
            document.body.classList.add('tl-reordering-layer');
            document.querySelector(`.tl-track-row[data-track-id="${CSS.escape(dl.trackId)}"]`)?.classList.add('dragging-layer');
          }
          if (dl.moved) {
            const inner = document.getElementById('tl-tracks-inner');
            const dropLine = document.getElementById('tl-layer-drop-line');
            const rows = [...document.querySelectorAll('#tl-tracks-list > .tl-track-row')];
            if (inner && dropLine && rows.length > 0) {
              const ir = inner.getBoundingClientRect();
              let targetIdx = rows.length;
              let lineY = rows[rows.length - 1].getBoundingClientRect().bottom - ir.top;
              for (let i = 0; i < rows.length; i++) {
                const rr = rows[i].getBoundingClientRect();
                const mid = rr.top + rr.height / 2;
                if (e.clientY < mid) {
                  targetIdx = i;
                  lineY = rr.top - ir.top;
                  break;
                }
              }
              dl.targetIndex = targetIdx;
              dropLine.style.display = 'block';
              dropLine.style.top = `${Math.max(0, lineY - 1)}px`;
            }
          }
          return;
        }
        if (this._tlPan) {
          const p = this._tlPan;
          scroll.scrollLeft = Math.max(0, p.origScrollL - (e.clientX - p.startX) / p.zoom);
          scroll.scrollTop = Math.max(0, p.origScrollT - (e.clientY - p.startY) / p.zoom);
          return;
        }
        if (this._panningMonitor) {
          const p = this._panningMonitor;
          this.monitorZoomMode = 'custom';
          this.monitorPanX = p.origPanX + (e.clientX - p.startX);
          this.monitorPanY = p.origPanY + (e.clientY - p.startY);
          this.applyMonitorTransform();
          return;
        }
        if (this._draggingDuration) {
          const dd = this._draggingDuration;
          const rawSec = dd.byHandle
            ? (e.clientX - rulerVp.getBoundingClientRect().left + scroll.scrollLeft) / this.pxPerSec
            : dd.origDur + ((e.clientX - dd.startX) + (scroll.scrollLeft - (dd.startScrollLeft || 0))) / this.pxPerSec;
          const res = computeDurationSnap(rawSec, e.altKey);
          const snapLine = document.getElementById('tl-snap-line');
          if (snapLine) {
            if (res.snapped) {
              snapLine.style.display = 'block';
              snapLine.style.left = `${HEADER_W + res.dur * this.pxPerSec}px`;
            } else {
              snapLine.style.display = 'none';
            }
          }
          if (res.dur !== this.comp.duration) {
            this.comp.duration = res.dur;
            this.comp.workOut = res.dur;
            const durEl = document.getElementById('tl-comp-dur');
            if (durEl) durEl.value = formatDurVal(res.dur);
            this.renderTracks();
            this.drawRuler();
          }
          return;
        }
        if (this._draggingKf) {
          const dk = this._draggingKf;
          const dxSec = ((e.clientX - dk.startX) + (scroll.scrollLeft - (dk.startScrollLeft || 0))) / this.pxPerSec;
          if (Math.abs(e.clientX - dk.startX) > 2) dk.moved = true;
          const snapLine = document.getElementById('tl-snap-line');
          let snappedKfAt = null;
          let snappedEqual = false;
          const draggingSet = new Set(dk.items.map((it) => it.kf.id));
          const kfSnapTol = 8 / this.pxPerSec;
          const guidesOn = this.kfGuidesEnabled !== false && this.kfSnapping && !e.altKey;

          // Collect same-property neighbor timestamps for equal-spacing & distance guides
          const primaryItem = dk.items[0];
          const primaryList = primaryItem ? (primaryItem.clip.keyframes?.[primaryItem.prop] || []) : [];
          const otherSamePropAbs = primaryItem
            ? primaryList.filter((k) => !draggingSet.has(k.id)).map((k) => primaryItem.clip.start + k.t).sort((a, b) => a - b)
            : [];

          let sharedSnapDelta = 0;
          if (primaryItem && guidesOn) {
            const rawPrimaryAbs = Math.max(primaryItem.clip.start, primaryItem.origAbs + dxSec);
            let bestDist = kfSnapTol;
            let bestT = null;
            let bestIsEq = false;

            // 1) Cross-property & cross-layer Keyframe vertical alignment snapping
            for (const c of this.clips) {
              if (!c.keyframes) continue;
              for (const list of Object.values(c.keyframes)) {
                if (!Array.isArray(list)) continue;
                for (const ok of list) {
                  if (draggingSet.has(ok.id)) continue;
                  const oAbs = c.start + ok.t;
                  const dist = Math.abs(oAbs - rawPrimaryAbs);
                  if (dist < bestDist) {
                    bestDist = dist;
                    bestT = oAbs;
                    bestIsEq = false;
                  }
                }
              }
            }

            // 2) Smart Equal-Distance / Midpoint Snapping between neighboring keyframes!
            if (otherSamePropAbs.length >= 2) {
              let leftIdx = -1;
              for (let i = 0; i < otherSamePropAbs.length; i++) {
                if (otherSamePropAbs[i] <= rawPrimaryAbs) leftIdx = i;
                else break;
              }
              const rightIdx = leftIdx + 1 < otherSamePropAbs.length ? leftIdx + 1 : -1;
              const eqCandidates = [];
              if (leftIdx >= 0 && rightIdx >= 0) {
                eqCandidates.push((otherSamePropAbs[leftIdx] + otherSamePropAbs[rightIdx]) / 2);
              }
              if (leftIdx >= 1) {
                eqCandidates.push(otherSamePropAbs[leftIdx] + (otherSamePropAbs[leftIdx] - otherSamePropAbs[leftIdx - 1]));
              }
              if (rightIdx >= 0 && rightIdx + 1 < otherSamePropAbs.length) {
                eqCandidates.push(otherSamePropAbs[rightIdx] - (otherSamePropAbs[rightIdx + 1] - otherSamePropAbs[rightIdx]));
              }
              for (const eqT of eqCandidates) {
                if (eqT < primaryItem.clip.start || eqT > primaryItem.clip.start + primaryItem.clip.duration) continue;
                const dist = Math.abs(eqT - rawPrimaryAbs);
                if (dist < bestDist) {
                  bestDist = dist;
                  bestT = eqT;
                  bestIsEq = true;
                }
              }
            }

            // 3) Playhead / Clip edge / Marker snapping fallback
            if (bestT === null && this.snapping) {
              const sn = this.computeSnap(rawPrimaryAbs, null);
              if (sn.snapped) {
                bestT = sn.time;
                bestIsEq = false;
              }
            }

            if (bestT !== null) {
              sharedSnapDelta = bestT - rawPrimaryAbs;
              snappedKfAt = bestT;
              snappedEqual = bestIsEq;
            }
          }

          for (const item of dk.items) {
            const targetAbs = Math.max(item.clip.start, item.origAbs + dxSec + sharedSnapDelta);
            item.kf.t = clamp(+(targetAbs - item.clip.start).toFixed(3), 0, item.clip.duration);
          }

          if (snapLine) {
            if (snappedKfAt !== null && !snappedEqual && this.kfGuidesEnabled !== false) {
              snapLine.style.display = 'block';
              snapLine.style.left = `${HEADER_W + snappedKfAt * this.pxPerSec}px`;
            } else {
              snapLine.style.display = 'none';
            }
          }
          for (const item of dk.items) {
            item.clip.keyframes[item.prop]?.sort((a, b) => a.t - b.t);
          }
          this.renderTracks();
          if (this.kfGuidesEnabled !== false && primaryItem) {
            this.renderKeyframeGuides(primaryItem, otherSamePropAbs, snappedEqual);
          } else {
            this.clearKeyframeGuides();
          }
          this.requestCompRender();
          return;
        }
        if (this._marqueeClips) {
          const mq = this._marqueeClips;
          const inner = document.getElementById('tl-tracks-inner');
          const box = document.getElementById('tl-kf-marquee');
          if (inner && box) {
            const ir = inner.getBoundingClientRect();
            const zoom = parseFloat(document.documentElement.style.zoom) || 1;
            const curX = (e.clientX - ir.left) / zoom;
            const curY = (e.clientY - ir.top) / zoom;
            const x1 = Math.min(mq.startX, curX);
            const y1 = Math.min(mq.startY, curY);
            const x2 = Math.max(mq.startX, curX);
            const y2 = Math.max(mq.startY, curY);
            if (x2 - x1 > 3 || y2 - y1 > 3) mq.moved = true;
            box.style.display = 'block';
            box.style.left = `${x1}px`;
            box.style.top = `${y1}px`;
            box.style.width = `${x2 - x1}px`;
            box.style.height = `${y2 - y1}px`;

            const nextClips = mq.additive ? new Set(mq.origClips) : new Set();
            document.querySelectorAll('.tl-clip[data-clip-id]').forEach((el) => {
              const er = el.getBoundingClientRect();
              const ex1 = (er.left - ir.left) / zoom;
              const ey1 = (er.top - ir.top) / zoom;
              const ex2 = (er.right - ir.left) / zoom;
              const ey2 = (er.bottom - ir.top) / zoom;
              if (ex2 >= x1 && ex1 <= x2 && ey2 >= y1 && ey1 <= y2) {
                nextClips.add(el.dataset.clipId);
              }
            });
            // Also hit-test layer rows & left layer headers so dragging marquee over the LAYERS column selects layers!
            document.querySelectorAll('.tl-track-row[data-track-id]').forEach((row) => {
              const hdrEl = row.querySelector('.tl-track-header') || row;
              const hr = hdrEl.getBoundingClientRect();
              const hx1 = (hr.left - ir.left) / zoom;
              const hy1 = (hr.top - ir.top) / zoom;
              const hx2 = (hr.right - ir.left) / zoom;
              const hy2 = (hr.bottom - ir.top) / zoom;
              if (hx2 >= x1 && hx1 <= x2 && hy2 >= y1 && hy1 <= y2) {
                const tid = row.dataset.trackId;
                for (const c of this.clips) {
                  if (c.trackId === tid) nextClips.add(c.id);
                }
              }
            });
            this.selectedClipIds = nextClips;
            const selTrackIds = new Set();
            for (const c of this.clips) {
              if (nextClips.has(c.id) && c.trackId) selTrackIds.add(c.trackId);
            }
            document.querySelectorAll('.tl-clip[data-clip-id]').forEach((el) => {
              const isSel = nextClips.has(el.dataset.clipId);
              el.classList.toggle('selected', isSel);
              if (isSel) {
                const tr = el.closest('.tl-track-row');
                if (tr) selTrackIds.add(tr.dataset.trackId);
              }
            });
            document.querySelectorAll('.tl-track-row[data-track-id]').forEach((row) => {
              row.classList.toggle('selected', selTrackIds.has(row.dataset.trackId));
            });

            // Also hit-test any visible keyframes swept by the timeline marquee!
            const nextKfs = mq.additive ? new Set(mq.origKfs || []) : new Set();
            document.querySelectorAll('.tl-sub-kf[data-kf-token]').forEach((el) => {
              const er = el.getBoundingClientRect();
              const ex = ((er.left + er.right) / 2 - ir.left) / zoom;
              const ey = ((er.top + er.bottom) / 2 - ir.top) / zoom;
              if (ex >= x1 && ex <= x2 && ey >= y1 && ey <= y2) {
                for (const tk of getKfTokens(el)) nextKfs.add(tk);
              }
            });
            this.selectedKeyframes = nextKfs;
            document.querySelectorAll('.tl-sub-kf[data-kf-token]').forEach((el) => {
              el.classList.toggle('selected', getKfTokens(el).some((tk) => this.selectedKeyframes.has(tk)));
            });
          }
          return;
        }
        if (this._marqueeKf) {
          const mq = this._marqueeKf;
          const inner = document.getElementById('tl-tracks-inner');
          const box = document.getElementById('tl-kf-marquee');
          if (inner && box) {
            const ir = inner.getBoundingClientRect();
            const zoom = parseFloat(document.documentElement.style.zoom) || 1;
            const curX = (e.clientX - ir.left) / zoom;
            const curY = (e.clientY - ir.top) / zoom;
            const x1 = Math.min(mq.startX, curX);
            const y1 = Math.min(mq.startY, curY);
            const x2 = Math.max(mq.startX, curX);
            const y2 = Math.max(mq.startY, curY);
            box.style.display = 'block';
            box.style.left = `${x1}px`;
            box.style.top = `${y1}px`;
            box.style.width = `${x2 - x1}px`;
            box.style.height = `${y2 - y1}px`;

            const nextSel = mq.additive ? new Set(mq.origSel) : new Set();
            document.querySelectorAll('.tl-sub-kf[data-kf-token]').forEach((el) => {
              const er = el.getBoundingClientRect();
              const ex = ((er.left + er.right) / 2 - ir.left) / zoom;
              const ey = ((er.top + er.bottom) / 2 - ir.top) / zoom;
              if (ex >= x1 && ex <= x2 && ey >= y1 && ey <= y2) {
                for (const tk of getKfTokens(el)) nextSel.add(tk);
              }
            });
            this.selectedKeyframes = nextSel;
            document.querySelectorAll('.tl-sub-kf[data-kf-token]').forEach((el) => {
              el.classList.toggle('selected', getKfTokens(el).some((tk) => this.selectedKeyframes.has(tk)));
            });
          }
          return;
        }
        if (this._scrubbing) seekFromRulerEvent(e, true);
        if (this._dragging) this.handleClipDragMove(e);
      });
      window.addEventListener('mouseup', () => {
        if (this._canvasDrag) {
          const cd = this._canvasDrag;
          this._canvasDrag = null;
          document.getElementById('tl-monitor-viewport')?.classList.remove('dragging-layer-canvas');
          if (!cd.moved) {
            this.undoStack.pop();
            this.updateUndoButtons();
          } else {
            this.renderTracks();
            if (this.fxDrawerOpen && this.fxDrawerTab === 'props') this.renderFxDrawer();
            this.updateMonitorGizmo();
          }
        }
        if (this._draggingLayer) {
          const dl = this._draggingLayer;
          this._draggingLayer = null;
          document.body.classList.remove('tl-reordering-layer');
          const dropLine = document.getElementById('tl-layer-drop-line');
          if (dropLine) dropLine.style.display = 'none';
          document.querySelectorAll('.tl-track-row.dragging-layer').forEach((r) => r.classList.remove('dragging-layer'));
          if (dl.moved && dl.targetIndex !== null) {
            const fromIdx = this.tracks.findIndex((t) => t.id === dl.trackId);
            if (fromIdx !== -1) {
              let toIdx = clamp(dl.targetIndex, 0, this.tracks.length);
              if (toIdx > fromIdx) toIdx--;
              if (toIdx !== fromIdx) {
                this.pushUndo();
                const [movedTrk] = this.tracks.splice(fromIdx, 1);
                this.tracks.splice(toIdx, 0, movedTrk);
                this.renderTracks();
                this.requestCompRender();
              }
            }
          }
        }
        if (this._tlPan) {
          this._tlPan = null;
          scroll.classList.remove('tl-panning');
        }
        if (this._panningMonitor) {
          this._panningMonitor = null;
          document.getElementById('tl-monitor-viewport')?.classList.remove('panning');
        }
        if (this._draggingDuration) {
          this._draggingDuration = null;
          const snapLine = document.getElementById('tl-snap-line');
          if (snapLine) snapLine.style.display = 'none';
          this.resizeCompCanvas(false);
          this.updatePlayheadVisuals();
        }
        if (this._draggingKf) {
          const dk = this._draggingKf;
          this._draggingKf = null;
          const snapLine = document.getElementById('tl-snap-line');
          if (snapLine) snapLine.style.display = 'none';
          this.clearKeyframeGuides();
          if (!dk.moved) {
            this.undoStack.pop();
            this.updateUndoButtons();
            if (!dk.shiftKey && dk.clickedTokens && dk.clickedTokens.length > 0 && this.selectedKeyframes.size > dk.clickedTokens.length) {
              this.selectedKeyframes = new Set(dk.clickedTokens);
              const refs = this.getSelectedKeyframeRefs();
              if (refs[0]) {
                const c = getKeyframeCurve(refs[0].kf);
                this.flowMode = c.mode;
                this.flowBezier = [...c.bezier];
              }
            }
          }
          this.renderTracks();
          this.syncFlowFromSelectedKeyframes();
          this.refreshFlowGraphPanel?.();
          this.aeGraph?.render?.();
        }
        if (this._marqueeClips) {
          this._marqueeClips = null;
          const box = document.getElementById('tl-kf-marquee');
          if (box) box.style.display = 'none';
          this.renderInspector();
          this.renderFxStrip();
          if (this.fxDrawerOpen) this.renderFxDrawer();
          this.renderContextBar?.();
          this.updateMonitorGizmo();
          this.syncFlowFromSelectedKeyframes();
          this.refreshFlowGraphPanel?.();
          this.aeGraph?.render?.();
        }
        if (this._marqueeKf) {
          this._marqueeKf = null;
          const box = document.getElementById('tl-kf-marquee');
          if (box) box.style.display = 'none';
          this.syncFlowFromSelectedKeyframes();
          this.refreshFlowGraphPanel?.();
          this.aeGraph?.render?.();
        }
        if (this._scrubbing) {
          this._scrubbing = false;
          // Final exact crisp frame + full Inspector sync on playhead release!
          this.seek(this.playhead);
        }
        if (this._dragging) this.handleClipDragEnd();
      });
      window.addEventListener('mousedown', (e) => {
        if (this._ctxMenuEl && !e.target.closest('.tl-ctx-menu')) {
          this.closeContextMenu();
        }
      }, true);

      const dropOverlay = ws.querySelector('#tl-drop-overlay');
      ws.addEventListener('dragover', (e) => {
        if (e.dataTransfer.types.includes('Files')) {
          e.preventDefault();
          dropOverlay.classList.add('show');
        }
      });
      ws.addEventListener('dragleave', (e) => {
        if (e.target === ws || e.target === dropOverlay) {
          dropOverlay.classList.remove('show');
        }
      });
      ws.addEventListener('drop', (e) => {
        dropOverlay.classList.remove('show');
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
          e.preventDefault();
          this.importBrowserFiles(e.dataTransfer.files);
        }
      });

      window.addEventListener('resize', () => {
        if (this.isOpen) {
          this.drawRuler();
          this.applyMonitorTransform();
        }
      });
    }

    bindSubRowKfEvents(container) {
      if (!container) return;
      const getKfTokens = (el) => {
        const multi = el.dataset.kfTokens;
        if (multi) return multi.split(',').filter(Boolean);
        return el.dataset.kfToken ? [el.dataset.kfToken] : [];
      };
      container.querySelectorAll('.tl-sub-kf[data-kf-token]').forEach((el) => {
        el.onmousedown = (e) => {
          if (e.button !== 0) return;
          e.stopPropagation();
          if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
          const tokens = getKfTokens(el);
          const allSel = tokens.every((tk) => this.selectedKeyframes.has(tk));
          if (e.shiftKey) {
            if (allSel) tokens.forEach((tk) => this.selectedKeyframes.delete(tk));
            else tokens.forEach((tk) => this.selectedKeyframes.add(tk));
          } else if (!allSel) {
            this.selectedKeyframes = new Set(tokens);
          }

          const refs = this.getSelectedKeyframeRefs();
          this.syncFlowFromSelectedKeyframes();
          document.querySelectorAll('.tl-sub-kf[data-kf-token]').forEach((kEl) => {
            kEl.classList.toggle('selected', getKfTokens(kEl).some((tk) => this.selectedKeyframes.has(tk)));
          });
          this.refreshFlowGraphPanel?.();
          this.aeGraph?.render?.();

          if (refs.length > 0) {
            this.pushUndo();
            const sc = document.getElementById('tl-tracks-scroll');
            this._lastPointerClientX = e.clientX;
            this._lastPointerClientY = e.clientY;
            this._draggingKf = {
              startX: e.clientX,
              startScrollLeft: sc ? sc.scrollLeft : 0,
              moved: false,
              shiftKey: e.shiftKey,
              clickedTokens: tokens,
              items: refs.map((r) => ({ clip: r.clip, prop: r.prop, kf: r.kf, origAbs: r.clip.start + r.kf.t })),
            };
            this._ensureTimelineAutoScroll?.();
          }
        };

        el.ondblclick = (e) => {
          e.stopPropagation();
          this.toggleFxDrawer(true, 'graph');
        };
      });

      container.querySelectorAll('.tl-sub-lane').forEach((lane) => {
        lane.onmousedown = (e) => {
          if (e.button !== 0 || e.target.closest('.tl-sub-kf, button, input, select')) return;
          e.preventDefault();
          e.stopPropagation();
          if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
          const inner = document.getElementById('tl-tracks-inner');
          if (!inner) return;
          const ir = inner.getBoundingClientRect();
          const zoom = parseFloat(document.documentElement.style.zoom) || 1;
          if (!e.shiftKey) {
            this.selectedKeyframes.clear();
            document.querySelectorAll('.tl-sub-kf.selected').forEach((k) => k.classList.remove('selected'));
            this.refreshFlowGraphPanel?.();
          }
          this._marqueeKf = {
            startX: (e.clientX - ir.left) / zoom,
            startY: (e.clientY - ir.top) / zoom,
            additive: e.shiftKey,
            origSel: new Set(this.selectedKeyframes),
          };
        };
      });
    }

    bindTrackEvents(list) {
      list.querySelectorAll('.tl-track-header').forEach((hdr) => {
        hdr.onmousedown = (e) => {
          if (e.button !== 0 || e.target.closest('button, input, select')) return;
          const isNameClick = Boolean(e.target.closest('.tl-track-name'));
          const row = hdr.closest('.tl-track-row');
          const tid = row?.dataset?.trackId;
          if (!tid) return;
          const trkClips = this.clips.filter((c) => c.trackId === tid);
          const primary = trkClips[0] || null;
          const isPrecompLayer = Boolean(primary && primary.kind === 'precomp' && primary.preCompId);
          if ((isNameClick || isPrecompLayer) && e.detail >= 2) return; // Allow double-click open/rename without drag interference!
          e.preventDefault();
          if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
          if (primary) {
            if (e.shiftKey || e.ctrlKey || e.metaKey) {
              if (this.selectedClipIds.has(primary.id)) this.selectedClipIds.delete(primary.id);
              else this.selectedClipIds.add(primary.id);
              this.renderInspector();
              this.renderFxStrip();
              if (this.fxDrawerOpen) this.renderFxDrawer();
              this.renderTracks();
              this.updateMonitorGizmo();
            } else {
              // On first click of an already-selected track name or precomp header, avoid immediate DOM rebuild so double-click always lands!
              if ((isNameClick || isPrecompLayer) && this.selectedClipIds.size === 1 && this.selectedClipIds.has(primary.id)) {
                // Keep DOM alive for potential second click of dblclick
              } else {
                this.selectSingleClip(primary.id);
              }
            }
          }
          this._draggingLayer = {
            trackId: tid,
            startY: e.clientY,
            moved: false,
            targetIndex: null,
          };
        };

        // Double-click ANYWHERE on a Precomp layer header to open that Precomp directly (AE behavior!)
        hdr.ondblclick = (e) => {
          if (e.target.closest('button, input, select')) return;
          const row = hdr.closest('.tl-track-row');
          const tid = row?.dataset?.trackId;
          if (!tid) return;
          const trkClips = this.clips.filter((c) => c.trackId === tid);
          const primary = trkClips.find((c) => c.kind === 'precomp' && c.preCompId) || trkClips[0] || null;
          if (primary && primary.kind === 'precomp' && primary.preCompId && typeof this.switchActiveComp === 'function') {
            e.stopPropagation();
            e.preventDefault();
            this._draggingLayer = null;
            this.switchActiveComp(primary.preCompId);
          }
        };

        // Double-click normal layer name on timeline to rename inline (Precomp layers open on double-click instead!)
        const nameEl = hdr.querySelector('.tl-track-name[data-rename-track]');
        if (nameEl) {
          nameEl.ondblclick = (e) => {
            e.stopPropagation();
            e.preventDefault();
            this._draggingLayer = null;
            const tid = nameEl.dataset.renameTrack;
            const trk = this.tracks.find((t) => t.id === tid);
            const trkClips = this.clips.filter((c) => c.trackId === tid);
            const primary = trkClips.find((c) => this.selectedClipIds.has(c.id)) || trkClips[0] || null;
            if (primary && primary.kind === 'precomp' && primary.preCompId && typeof this.switchActiveComp === 'function') {
              this.switchActiveComp(primary.preCompId);
              return;
            }
            const curName = primary ? primary.name : (trk?.name || 'Layer');
            const inp = document.createElement('input');
            inp.type = 'text';
            inp.className = 'chi-inline-rename';
            inp.value = curName;
            nameEl.replaceWith(inp);
            inp.focus();
            inp.select();
            let doneFlag = false;
            const commit = (save) => {
              if (doneFlag) return;
              doneFlag = true;
              const nextName = inp.value.trim();
              if (save && nextName && nextName !== curName) {
                this.pushUndo();
                if (primary) primary.name = nextName;
                if (trk) trk.name = nextName;
              }
              this.renderTracks();
              this.renderInspector();
              if (this.aeGraph?.open) this.aeGraph.render();
            };
            inp.onmousedown = (ev) => ev.stopPropagation();
            inp.onblur = () => commit(true);
            inp.onkeydown = (ke) => {
              ke.stopPropagation();
              if (ke.key === 'Enter') { ke.preventDefault(); commit(true); }
              else if (ke.key === 'Escape') { ke.preventDefault(); commit(false); }
            };
          };
        }
      });

      list.querySelectorAll('[data-tact]').forEach((btn) => {
        btn.onclick = (e) => {
          e.currentTarget.blur();
          const tid = btn.dataset.tid;
          const trk = this.tracks.find((t) => t.id === tid);
          if (!trk) return;
          switch (btn.dataset.tact) {
            case 'vis': trk.visible = !trk.visible; this.renderTracks(); this.requestCompRender(); break;
            case 'mute': trk.muted = !trk.muted; this.renderTracks(); this.syncMediaElementsForTime(this.playhead, this.isPlaying); break;
            case 'solo': trk.solo = !trk.solo; this.renderTracks(); this.requestCompRender(); this.syncMediaElementsForTime(this.playhead, this.isPlaying); break;
            case 'lock': trk.locked = !trk.locked; this.renderTracks(); break;
            case 'mblur': {
              const c = this.clips.find((x) => x.trackId === tid);
              if (c) {
                this.pushUndo();
                c.motionBlur = !c.motionBlur;
                if (c.motionBlur && !this.comp.motionBlur) {
                  this.comp.motionBlur = true;
                  document.getElementById('chi-act-mblur')?.classList.add('active');
                }
                this.renderTracks();
                if (this.fxDrawerOpen && this.fxDrawerTab === 'props') this.renderFxDrawer();
                this.requestCompRender();
              }
              break;
            }
            case 'up': this.moveTrack(tid, -1); break;
            case 'down': this.moveTrack(tid, 1); break;
            case 'del': this.deleteTrack(tid); break;
          }
        };
      });

      // Timeline Modes Column: inline Blend Mode & Track Matte dropdowns!
      list.querySelectorAll('[data-tl-blend]').forEach((sel) => {
        sel.onmousedown = (e) => e.stopPropagation();
        sel.onclick = (e) => e.stopPropagation();
        sel.onchange = (e) => {
          e.stopPropagation();
          const c = this.clips.find((x) => x.id === sel.dataset.tlBlend);
          if (!c) return;
          this.pushUndo();
          if (!c.transform) c.transform = defaultTransform();
          c.transform.blendMode = sel.value;
          sel.blur();
          if (this.fxDrawerOpen && this.fxDrawerTab === 'props') this.renderFxDrawer();
          this.requestCompRender();
        };
      });
      list.querySelectorAll('[data-tl-matte]').forEach((sel) => {
        sel.onmousedown = (e) => e.stopPropagation();
        sel.onclick = (e) => e.stopPropagation();
        sel.onchange = (e) => {
          e.stopPropagation();
          const c = this.clips.find((x) => x.id === sel.dataset.tlMatte);
          if (!c) return;
          this.pushUndo();
          const mode = sel.value;
          const curSrc = c.trackMatte?.sourceClipId || '';
          let fallbackSrc = curSrc;
          if (mode !== 'none' && !fallbackSrc) {
            const trkIdx = this.tracks.findIndex((t) => t.id === c.trackId);
            const aboveTrk = trkIdx > 0 ? this.tracks[trkIdx - 1] : null;
            const aboveClip = aboveTrk ? this.clips.find((x) => x.trackId === aboveTrk.id && x.id !== c.id) : null;
            const anyOther = this.clips.find((x) => x.id !== c.id && x.kind !== 'audio' && x.kind !== 'null' && x.kind !== 'camera' && x.kind !== 'light');
            fallbackSrc = aboveClip?.id || anyOther?.id || '';
          }
          c.trackMatte = { mode, sourceClipId: fallbackSrc };
          sel.blur();
          if (this.fxDrawerOpen && this.fxDrawerTab === 'props') this.renderFxDrawer();
          this.requestCompRender();
        };
      });

      // Selectable Mask Rows in Timeline (click Mask N to select it; Delete/Ctrl+X deletes ONLY that mask!)
      list.querySelectorAll('.tl-sub-row.mask-item-row[data-sel-mask-clip]').forEach((row) => {
        row.onmousedown = (e) => {
          if (e.button !== 0 || e.target.closest('button, select, input, label')) return;
          e.stopPropagation();
          if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
          this.selectMaskOnClip(row.dataset.selMaskClip, row.dataset.selMaskId);
        };
      });

      // Timeline Masks inline Mode / Invert / Delete bindings!
      list.querySelectorAll('[data-tl-msk-clip]').forEach((sel) => {
        sel.onmousedown = (e) => e.stopPropagation();
        sel.onclick = (e) => e.stopPropagation();
        sel.onchange = (e) => {
          e.stopPropagation();
          const c = this.clips.find((x) => x.id === sel.dataset.tlMskClip);
          const m = c?.masks?.[parseInt(sel.dataset.tlMskIdx, 10)];
          if (!m) return;
          this.pushUndo();
          m.mode = sel.value;
          sel.blur();
          if (this.fxDrawerOpen && this.fxDrawerTab === 'props') this.renderFxDrawer();
          this.requestCompRender();
        };
      });
      list.querySelectorAll('[data-tl-msk-inv-clip]').forEach((chk) => {
        chk.onmousedown = (e) => e.stopPropagation();
        chk.onclick = (e) => e.stopPropagation();
        chk.onchange = (e) => {
          e.stopPropagation();
          const c = this.clips.find((x) => x.id === chk.dataset.tlMskInvClip);
          const m = c?.masks?.[parseInt(chk.dataset.tlMskIdx, 10)];
          if (!m) return;
          this.pushUndo();
          m.inverted = chk.checked;
          if (this.fxDrawerOpen && this.fxDrawerTab === 'props') this.renderFxDrawer();
          this.requestCompRender();
        };
      });
      list.querySelectorAll('[data-tl-msk-del-clip]').forEach((btn) => {
        btn.onclick = (e) => {
          e.stopPropagation();
          e.currentTarget.blur();
          const c = this.clips.find((x) => x.id === btn.dataset.tlMskDelClip);
          const idx = parseInt(btn.dataset.tlMskIdx, 10);
          if (!c || !Array.isArray(c.masks) || !c.masks[idx]) return;
          this.pushUndo();
          c.masks.splice(idx, 1);
          this.renderTracks();
          if (this.fxDrawerOpen && this.fxDrawerTab === 'props') this.renderFxDrawer();
          this.requestCompRender();
          this.updateMonitorGizmo();
        };
      });

      list.querySelectorAll('.tl-track-lane').forEach((lane) => {
        const trackId = lane.dataset.laneTrack;
        lane.ondragover = (e) => {
          if (e.dataTransfer.types.includes('text/grainrad-media') || e.dataTransfer.types.includes('text/chi-comp')) {
            e.preventDefault();
            lane.parentElement.classList.add('drag-over');
          }
        };
        lane.ondragleave = () => lane.parentElement.classList.remove('drag-over');
        lane.ondrop = (e) => {
          lane.parentElement.classList.remove('drag-over');
          if (e._chiDropHandled) return;
          const activeDrag = this._activeBinDrag;
          const mid = e.dataTransfer.getData('text/grainrad-media') || (activeDrag?.kind === 'media' ? activeDrag.id : '');
          const cid = e.dataTransfer.getData('text/chi-comp') || (activeDrag?.kind === 'comp' ? activeDrag.id : '');
          this._activeBinDrag = null;
          if (!mid && !cid) return;
          e._chiDropHandled = true;
          e.preventDefault();
          e.stopPropagation();
          const cssZoom = parseFloat(document.documentElement.style.zoom) || 1;
          const rect = lane.getBoundingClientRect();
          const dropSec = Math.max(0, ((e.clientX - rect.left) / cssZoom) / this.pxPerSec);
          if (cid && typeof this.addCompAsLayer === 'function') {
            this.addCompAsLayer(cid, this.computeSnap(dropSec).time);
            return;
          }
          const m = this.mediaBin.find((x) => x.id === mid);
          if (!m) return;
          this.addClipFromMedia(m, trackId, this.computeSnap(dropSec).time);
        };
        lane.onmousedown = (e) => {
          if (e.target === lane) {
            if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
            this.selectSingleClip(null);
          }
        };
      });

      list.querySelectorAll('[data-twirl-track]').forEach((btn) => {
        btn.onclick = (e) => {
          e.stopPropagation();
          e.currentTarget.blur();
          const tid = btn.dataset.twirlTrack;
          const cur = this.expandedTracks.get(tid);
          if (cur && cur.open) {
            cur.open = false;
          } else {
            this.expandedTracks.set(tid, { open: true, filter: 'all', groups: { transform: true, effects: true } });
          }
          this.renderTracks();
        };
      });

      list.querySelectorAll('[data-exp-show-all]').forEach((el) => {
        el.onclick = () => {
          this.expandedTracks.set(el.dataset.expShowAll, { open: true, filter: 'all', groups: { transform: true, effects: true } });
          this.renderTracks();
        };
      });

      list.querySelectorAll('[data-tl-fx-eye]').forEach((btn) => {
        btn.onclick = (e) => {
          e.stopPropagation();
          btn.blur();
          const [cid, fxId] = (btn.dataset.tlFxEye || '').split('|');
          const c = this.clips.find((x) => x.id === cid);
          const f = c?.effects?.find((x) => x.id === fxId);
          if (!f) return;
          this.pushUndo();
          f.enabled = !f.enabled;
          this.renderTracks();
          this.renderFxStrip?.();
          this.renderFxDrawer();
          this.requestCompRender();
        };
      });

      list.querySelectorAll('[data-grp-toggle]').forEach((hdr) => {
        hdr.onclick = (e) => {
          if (e.target.closest('[data-tl-fx-eye]')) return;
          const tid = hdr.dataset.grpToggle;
          const gk = hdr.dataset.grpKey;
          const st = this.expandedTracks.get(tid);
          if (!st) return;
          st.groups = st.groups || {};
          st.groups[gk] = st.groups[gk] === false ? true : false;
          this.renderTracks();
        };
      });

      // Stopwatch buttons (enable / clear keyframes on property)
      list.querySelectorAll('[data-sw-clip]').forEach((btn) => {
        btn.onclick = (e) => {
          e.stopPropagation();
          e.currentTarget.blur();
          const clip = this.clips.find((c) => c.id === btn.dataset.swClip);
          if (clip) this.toggleStopwatch(clip, btn.dataset.swProp);
        };
      });

      // Keyframe navigator (◀ ◆ ▶)
      list.querySelectorAll('[data-kf-prev]').forEach((btn) => {
        btn.onclick = (e) => {
          e.stopPropagation(); e.currentTarget.blur();
          const clip = this.clips.find((c) => c.id === btn.dataset.navClip);
          if (clip) this.jumpPropertyKeyframe(clip, btn.dataset.navProp, -1);
        };
      });
      list.querySelectorAll('[data-kf-toggle]').forEach((btn) => {
        btn.onclick = (e) => {
          e.stopPropagation(); e.currentTarget.blur();
          const clip = this.clips.find((c) => c.id === btn.dataset.navClip);
          if (clip) this.toggleKeyframe(clip, btn.dataset.navProp);
        };
      });
      list.querySelectorAll('[data-kf-next]').forEach((btn) => {
        btn.onclick = (e) => {
          e.stopPropagation(); e.currentTarget.blur();
          const clip = this.clips.find((c) => c.id === btn.dataset.navClip);
          if (clip) this.jumpPropertyKeyframe(clip, btn.dataset.navProp, 1);
        };
      });

      // Separate / Combine Dimensions buttons on sub-rows
      list.querySelectorAll('[data-dim-clip]').forEach((btn) => {
        btn.onclick = (e) => {
          e.stopPropagation();
          e.currentTarget.blur();
          const clip = this.clips.find((c) => c.id === btn.dataset.dimClip);
          if (clip) this.toggleSeparateDimensions(clip, btn.dataset.dimGroup);
        };
      });

      // Inline value inputs on property sub-rows (click-to-type + hold-and-drag scrub!)
      list.querySelectorAll('.tl-sub-val[data-sub-clip]').forEach((inp) => {
        const cid = inp.dataset.subClip;
        const prop = inp.dataset.subProp;
        inp.oninput = () => {
          const clip = this.clips.find((c) => c.id === cid);
          if (!clip) return;
          const v = parseFloat(inp.value);
          if (Number.isNaN(v)) return;
          this.setClipPropValue(clip, prop, v);
          if (this.fxDrawerOpen && (this.fxDrawerTab === 'controls' || this.fxDrawerTab === 'props')) {
            const ae = document.activeElement;
            if (!ae || !ae.closest || !ae.closest('#tl-fx-drawer-body')) this.renderFxDrawer();
          }
        };
        this.bindScrubbyNumber(inp, {
          getLiveInput: () => document.querySelector(`#tl-tracks-list .tl-sub-val[data-sub-clip="${CSS.escape(cid)}"][data-sub-prop="${CSS.escape(prop)}"]`),
        });
      });
      list.querySelectorAll('.tl-sub-color[data-sub-clip]').forEach((inp) => {
        inp.oninput = () => {
          const clip = this.clips.find((c) => c.id === inp.dataset.subClip);
          if (!clip) return;
          inp.title = inp.value.toUpperCase();
          this.setClipPropValue(clip, inp.dataset.subProp, inp.value);
          if (this.fxDrawerOpen && this.fxDrawerTab === 'controls') this.renderFxDrawer();
        };
      });
      list.querySelectorAll('.tl-sub-bool[data-sub-clip]').forEach((btn) => {
        btn.onclick = (e) => {
          e.stopPropagation();
          e.currentTarget.blur();
          const clip = this.clips.find((c) => c.id === btn.dataset.subClip);
          if (!clip) return;
          const nextVal = btn.dataset.subVal !== '1';
          this.pushUndo();
          this.setClipPropValue(clip, btn.dataset.subProp, nextVal);
          this.renderTracks();
          if (this.fxDrawerOpen && this.fxDrawerTab === 'controls') this.renderFxDrawer();
        };
      });
      list.querySelectorAll('.tl-sub-select[data-sub-clip]').forEach((sel) => {
        sel.onchange = () => {
          const clip = this.clips.find((c) => c.id === sel.dataset.subClip);
          if (!clip) return;
          const v = sel.dataset.subNumeric === '1' ? Number(sel.value) : sel.value;
          this.pushUndo();
          this.setClipPropValue(clip, sel.dataset.subProp, v);
          sel.blur();
          this.renderTracks();
          if (this.fxDrawerOpen && this.fxDrawerTab === 'controls') this.renderFxDrawer();
        };
      });

      // Selectable & draggable keyframes on property lanes + marquee select (exposed for dynamic sub-rows like Text Animators!)
      this.bindSubRowKfEvents(list);

      list.querySelectorAll('.tl-clip').forEach((el) => {
        const cid = el.dataset.clipId;
        el.onmousedown = (e) => {
          if (e.button !== 0) return;
          e.stopPropagation();
          if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
          const clip = this.clips.find((c) => c.id === cid);
          if (!clip) return;
          const trk = this.tracks.find((t) => t.id === clip.trackId);

          if (this.activeTool === 'razor') {
            const lane = el.parentElement;
            const rect = lane.getBoundingClientRect();
            const cutTime = (e.clientX - rect.left) / this.pxPerSec;
            this.pushUndo();
            if (this.splitClipAt(cid, this.computeSnap(cutTime, cid).time)) {
              this.renderAll();
              this.requestCompRender();
            } else {
              this.undoStack.pop();
            }
            return;
          }

          if (e.shiftKey || e.ctrlKey || e.metaKey) {
            if (this.selectedClipIds.has(cid)) this.selectedClipIds.delete(cid);
            else this.selectedClipIds.add(cid);
            this.renderInspector();
            this.renderFxStrip();
            if (this.fxDrawerOpen) this.renderFxDrawer();
            this.renderTracks();
          } else if (!this.selectedClipIds.has(cid)) {
            this.selectSingleClip(cid);
          }

          if (trk && trk.locked) return;

          const trimSide = e.target.dataset?.trim || null;
          // Reliable Pre-Comp double-click detection (survives DOM re-render on click 1!)
          if (!trimSide && !e.shiftKey && !e.ctrlKey && !e.metaKey && clip.kind === 'precomp' && clip.preCompId && typeof this.switchActiveComp === 'function') {
            const nowClick = performance.now();
            const prev = this._lastPrecompClick;
            if (prev && prev.cid === cid && (nowClick - prev.ts) < 380) {
              this._lastPrecompClick = null;
              this.switchActiveComp(clip.preCompId);
              return;
            }
            this._lastPrecompClick = { cid, ts: nowClick };
          }
          this.pushUndo();
          const sc = document.getElementById('tl-tracks-scroll');
          this._lastPointerClientX = e.clientX;
          this._lastPointerClientY = e.clientY;
          this._dragging = {
            mode: trimSide ? `trim-${trimSide}` : 'move',
            clipId: cid,
            startX: e.clientX,
            startScrollLeft: sc ? sc.scrollLeft : 0,
            origStart: clip.start,
            origDuration: clip.duration,
            origTrimIn: clip.trimIn,
            origTrackId: clip.trackId,
            moved: false,
          };
          el.classList.add('dragging');
          this._ensureTimelineAutoScroll?.();
        };

        el.ondblclick = (e) => {
          e.stopPropagation();
          const clip = this.clips.find((c) => c.id === cid);
          if (clip && clip.kind === 'text') this.openTextEditorModal(clip);
          else if (clip && clip.kind !== 'audio') {
            if (clip.effects && clip.effects.length > 0) this.toggleFxDrawer(true, 'controls');
            else this.openFxPicker('add_to_clip', clip.id);
          }
        };
      });
    }

    handleClipDragMove(e) {
      const d = this._dragging;
      if (!d) return;
      const clip = this.clips.find((c) => c.id === d.clipId);
      if (!clip) return;

      const sc = document.getElementById('tl-tracks-scroll');
      const scrollDelta = sc ? (sc.scrollLeft - (d.startScrollLeft || 0)) : 0;
      const dxSec = ((e.clientX - d.startX) + scrollDelta) / this.pxPerSec;
      if (Math.abs(e.clientX - d.startX) + Math.abs(scrollDelta) > 2) d.moved = true;
      const snapLine = document.getElementById('tl-snap-line');
      let snappedAt = null;

      if (d.mode === 'move') {
        const rawStart = d.origStart + dxSec;
        const snapStart = this.computeSnap(rawStart, clip.id);
        const snapEnd = this.computeSnap(rawStart + clip.duration, clip.id);

        if (snapStart.snapped) {
          clip.start = snapStart.time;
          snappedAt = snapStart.time;
        } else if (snapEnd.snapped) {
          clip.start = snapEnd.time - clip.duration;
          snappedAt = snapEnd.time;
        } else {
          clip.start = rawStart;
        }

        const elUnder = document.elementFromPoint(e.clientX, e.clientY);
        const laneUnder = elUnder && elUnder.closest ? elUnder.closest('.tl-track-lane') : null;
        if (laneUnder) {
          const targetTrk = this.tracks.find((t) => t.id === laneUnder.dataset.laneTrack);
          if (targetTrk && !targetTrk.locked) {
            const compat =
              (clip.kind === 'audio' && targetTrk.kind === 'audio') ||
              (clip.kind === 'adjustment' && targetTrk.kind === 'adjustment') ||
              (clip.kind !== 'audio' && clip.kind !== 'adjustment' && targetTrk.kind === 'video');
            if (compat) clip.trackId = targetTrk.id;
          }
        }
      } else if (d.mode === 'trim-right') {
        const rawEnd = Math.max(d.origStart + 0.1, d.origStart + d.origDuration + dxSec);
        const snap = this.computeSnap(rawEnd, clip.id);
        const speed = clip.speed || 1;
        const maxDur = Math.max(0.1, (clip.sourceDuration - d.origTrimIn) / speed);
        clip.duration = clamp(snap.time - d.origStart, 0.1, maxDur);
        if (snap.snapped) snappedAt = snap.time;
      } else if (d.mode === 'trim-left') {
        const speed = clamp(clip.speed || 1, 0.1, 8.0);
        const minStart = d.origStart - d.origTrimIn / speed;
        const maxStart = d.origStart + d.origDuration - 0.1;
        const rawStart = clamp(d.origStart + dxSec, minStart, maxStart);
        const snap = this.computeSnap(rawStart, clip.id);
        const finalStart = clamp(snap.time, minStart, maxStart);
        const delta = finalStart - d.origStart;
        clip.start = finalStart;
        clip.duration = d.origDuration - delta;
        clip.trimIn = Math.max(0, d.origTrimIn + delta * speed);
        if (snap.snapped) snappedAt = finalStart;
      }

      if (snapLine) {
        if (snappedAt !== null) {
          snapLine.style.display = 'block';
          snapLine.style.left = `${HEADER_W + snappedAt * this.pxPerSec}px`;
        } else {
          snapLine.style.display = 'none';
        }
      }

      this.ensureCompFits(clip.start + clip.duration);
      this.renderTracks();
      this.requestCompRender();
    }

    handleClipDragEnd() {
      const d = this._dragging;
      this._dragging = null;
      const snapLine = document.getElementById('tl-snap-line');
      if (snapLine) snapLine.style.display = 'none';
      if (d && !d.moved) {
        this.undoStack.pop();
        this.updateUndoButtons();
        return; // Keep clip DOM alive so native double-click fires cleanly!
      }
      this.renderTracks();
      this.renderInspector();
      this.requestCompRender();
    }

    // ========================================================================
    // 10b. Adobe-Style Right-Click Context Menu & Shortcuts Reference
    // ========================================================================

    _closeSubmenusFrom(level = 0) {
      if (Array.isArray(this._ctxSubmenus)) {
        for (let i = this._ctxSubmenus.length - 1; i >= level; i--) {
          try { this._ctxSubmenus[i]?.remove(); } catch {}
          this._ctxSubmenus.splice(i, 1);
        }
      }
      this._ctxSubmenuEl = (this._ctxSubmenus && this._ctxSubmenus[0]) || null;
    }

    closeContextMenu() {
      this._closeSubmenusFrom(0);
      if (this._ctxSubmenuEl) {
        this._ctxSubmenuEl.remove();
        this._ctxSubmenuEl = null;
      }
      if (this._ctxMenuEl) {
        if (typeof this._ctxMenuEl._cleanup === 'function') {
          try { this._ctxMenuEl._cleanup(); } catch {}
        }
        this._ctxMenuEl.remove();
        this._ctxMenuEl = null;
      }
    }

    openContextSubmenu(parentBtn, subItems, level = 0) {
      if (!Array.isArray(this._ctxSubmenus)) this._ctxSubmenus = [];
      this._closeSubmenusFrom(level);
      if (!Array.isArray(subItems) || subItems.length === 0) return;
      const sub = document.createElement('div');
      sub.className = 'tl-ctx-menu tl-ctx-submenu';
      sub.style.zIndex = String(10000002 + level);
      sub.innerHTML = subItems.map((it, sIdx) => {
        if (it.sep) return `<div class="tl-ctx-sep"></div>`;
        if (it.header) return `<div class="tl-ctx-label">${escapeHtml(it.header)}</div>`;
        return `
          <button type="button" class="tl-ctx-item ${it.danger ? 'danger' : ''} ${it.submenu ? 'has-submenu' : ''}" data-sub-idx="${sIdx}">
            <span>${escapeHtml(it.label)}</span>
            ${it.submenu ? '<i class="ph ph-caret-right" style="font-size:12px; opacity:0.75;"></i>' : (it.hint ? `<span class="tl-ctx-hint">${escapeHtml(it.hint)}</span>` : '')}
          </button>`;
      }).join('');
      document.body.appendChild(sub);

      const zoom = parseFloat(document.documentElement.style.zoom) || 1;
      const vw = window.innerWidth / zoom;
      const vh = window.innerHeight / zoom;
      const pr = parentBtn.getBoundingClientRect();
      const sw = sub.offsetWidth || 195;
      const sh = Math.min(sub.offsetHeight || 260, vh - 16);
      const prefRight = (pr.right / zoom) - 2;
      const left = prefRight + sw <= vw - 6 ? prefRight : Math.max(6, (pr.left / zoom) - sw + 2);
      const top = clamp((pr.top / zoom) - 4, 6, Math.max(6, vh - sh - 8));
      sub.style.left = `${Math.round(left)}px`;
      sub.style.top = `${Math.round(top)}px`;

      sub.querySelectorAll('[data-sub-idx]').forEach((b) => {
        const si = parseInt(b.dataset.subIdx, 10);
        const sItem = subItems[si];
        b.onmouseenter = () => {
          sub.querySelectorAll('.tl-ctx-item.sub-open').forEach((x) => x.classList.remove('sub-open'));
          if (sItem?.submenu) {
            b.classList.add('sub-open');
            this.openContextSubmenu(b, sItem.submenu, level + 1);
          } else {
            this._closeSubmenusFrom(level + 1);
          }
        };
        b.onclick = (ev) => {
          ev.stopPropagation();
          if (sItem?.submenu) {
            b.classList.add('sub-open');
            this.openContextSubmenu(b, sItem.submenu, level + 1);
            return;
          }
          this.closeContextMenu();
          sItem?.action?.();
        };
      });
      this._ctxSubmenus[level] = sub;
      this._ctxSubmenuEl = this._ctxSubmenus[0] || sub;
    }

    build3DSubmenuItems(insertTime = null) {
      const opts = insertTime !== null ? { start: insertTime } : {};
      const out = [];
      if (typeof this.addCameraClip === 'function') {
        out.push({ label: '3D Camera', hint: 'Ctrl+Alt+Shift+C', action: () => this.addCameraClip(opts) });
      }
      if (typeof this.addLightClip === 'function') {
        out.push({ label: '3D Light', action: () => this.addLightClip('point', opts) });
      }
      if (typeof this.add3DPrimitiveClip === 'function') {
        if (out.length > 0) out.push({ sep: true });
        const prims = this.PRIMITIVE_3D_TYPES || [
          { id: 'box', label: 'Cube / Box' },
          { id: 'sphere', label: 'Sphere' },
          { id: 'torus', label: 'Torus' },
          { id: 'torusknot', label: 'Torus Knot' },
          { id: 'circle', label: 'Circle / Disc' },
          { id: 'ring', label: 'Ring' },
          { id: 'cylinder', label: 'Cylinder' },
          { id: 'cone', label: 'Cone' },
          { id: 'capsule', label: 'Capsule' },
          { id: 'icosahedron', label: 'Icosahedron' },
          { id: 'octahedron', label: 'Octahedron' },
          { id: 'dodecahedron', label: 'Dodecahedron' },
          { id: 'plane', label: 'Plane' },
        ];
        for (const p of prims) {
          out.push({ label: p.label, action: () => this.add3DPrimitiveClip(p.id, opts) });
        }
      }
      return out;
    }

    openContextMenu(x, y, ctx = {}) {
      this.closeContextMenu();
      const menu = document.createElement('div');
      menu.id = 'tl-context-menu';
      menu.className = 'tl-ctx-menu';

      const targetClip = ctx.clip || this.getPrimarySelectedClip();
      const insertTime = ctx.time !== undefined ? ctx.time : this.playhead;
      const items = [];

      if (ctx.area === 'bin-item' && ctx.media) {
        const m = ctx.media;
        items.push({ label: 'New Comp from Footage', action: () => this.newCompFromMedia(m) });
        items.push({ label: 'Comp Settings...', hint: 'Ctrl+K', action: () => this.openCompSettingsModal() });
        items.push({ label: 'Add to Timeline', action: () => this.addClipFromMedia(m, null, this.playhead) });
        items.push({ sep: true });
        items.push({ label: 'Remove', hint: 'Ctrl+X', danger: true, action: () => this.removeMediaFromBin(m.id) });
      } else if (ctx.area === 'bin') {
        items.push({ label: 'Import...', hint: 'Ctrl+I', action: () => this.importViaDialog() });
        items.push({ label: 'Comp Settings...', hint: 'Ctrl+K', action: () => this.openCompSettingsModal() });
      } else if (ctx.area === 'ruler') {
        if (ctx.marker) {
          items.push({ label: 'Delete Marker', danger: true, action: () => this.deleteMarker(ctx.marker.id) });
        }
        items.push({ label: 'Add Marker', hint: 'M', action: () => this.addMarkerAtPlayhead(ctx.time) });
        if (this.markers.length > 0) {
          items.push({ sep: true });
          items.push({ label: 'Clear All Markers', danger: true, action: () => this.clearAllMarkers() });
        }
      } else {
        if (targetClip && targetClip.kind !== 'audio') {
          items.push({ label: 'Add Effect...', hint: 'Ctrl+Alt+E', action: () => this.openFxPicker('add_to_clip', targetClip.id) });
        } else {
          items.push({ label: 'Add Effect...', hint: 'Ctrl+Alt+E', action: () => this.openFxPicker('new_adj') });
        }
        const newSub = [
          { label: 'Text', hint: 'Ctrl+T', action: () => this.addTextClip({ start: insertTime, openEditor: true }) },
          { label: 'Adjustment Layer', hint: 'Ctrl+Alt+Y', action: () => this.addAdjustmentClip('', { start: insertTime, duration: Math.max(5, this.comp.duration - insertTime) }) },
        ];
        if (typeof this.addShapeClip === 'function') {
          newSub.push({ label: 'Shape Layer', action: () => this.addShapeClip('rect', { start: insertTime }) });
        }
        if (typeof this.addNullClip === 'function') {
          newSub.push({ label: 'Null Object', hint: 'Ctrl+Alt+Shift+Y', action: () => this.addNullClip({ start: insertTime }) });
        }
        newSub.push({ label: 'Solid', action: () => this.addSolidClip({ start: insertTime }) });
        const threeDSub = this.build3DSubmenuItems(insertTime);
        if (threeDSub.length > 0) {
          newSub.push({ sep: true });
          newSub.push({ label: '3D', submenu: threeDSub });
        }
        items.push({ label: 'New', submenu: newSub });

        if (targetClip) {
          const ensureTargetSelected = () => {
            if (!this.selectedClipIds.has(targetClip.id)) this.selectSingleClip(targetClip.id);
          };
          items.push({ sep: true });
          if (targetClip.kind === 'precomp' && targetClip.preCompId && typeof this.switchActiveComp === 'function') {
            items.push({ label: 'Open Pre-Comp', action: () => this.switchActiveComp(targetClip.preCompId) });
            if (typeof this.preRenderCompClip === 'function') {
              items.push({ label: 'Pre-Render...', action: () => this.preRenderCompClip(targetClip) });
            }
          }
          if (targetClip.kind === 'camera' && typeof this.openCameraSettingsModal === 'function') {
            items.push({ label: 'Camera Settings...', action: () => this.openCameraSettingsModal(targetClip) });
          }
          if (typeof this.preComposeSelected === 'function') {
            items.push({ label: 'Pre-Compose...', hint: 'Ctrl+Shift+C', action: () => { ensureTargetSelected(); this.preComposeSelected(); } });
          }
          if (targetClip.kind === 'text') {
            items.push({ label: 'Edit Text...', action: () => this.openTextEditorModal(targetClip) });
          }
          if (targetClip.kind === 'video' && !targetClip.audioDetached) {
            const tMed = targetClip.mediaId ? this.mediaBin.find((m) => m.id === targetClip.mediaId) : null;
            if (!tMed || tMed.hasAudio !== false) {
              items.push({ label: 'Separate Audio', action: () => this.separateAudioFromClip(targetClip) });
            }
          }
          if (targetClip.kind === 'video' || targetClip.kind === 'audio' || targetClip.kind === 'precomp') {
            items.push({
              label: 'Time',
              submenu: [
                { label: targetClip.reversed ? 'Disable Time-Reverse' : 'Time-Reverse Layer', hint: 'Ctrl+Alt+R', action: () => { ensureTargetSelected(); this.toggleTimeReverseSelected(targetClip); } },
                { label: 'Time Stretch...', action: () => { ensureTargetSelected(); this.openTimeStretchModal(targetClip); } },
                { label: 'Reverse Keyframes', action: () => { ensureTargetSelected(); this.reverseKeyframesSelected(targetClip); } },
                { label: targetClip.freezeFrame ? 'Unfreeze Frame' : 'Freeze Frame', action: () => { ensureTargetSelected(); this.pushUndo(); targetClip.freezeFrame = !targetClip.freezeFrame; targetClip.freezeTime = +(clamp(this.playhead - targetClip.start, 0, targetClip.duration) * (targetClip.speed || 1) + (targetClip.trimIn || 0)).toFixed(3); this.requestCompRender(); this.renderTracks(); } },
              ],
            });
          }
          items.push({ label: 'Split', hint: 'Ctrl+Shift+D', action: () => { ensureTargetSelected(); this.splitSelectedAtPlayhead(); } });
          items.push({ label: 'Duplicate', hint: 'Ctrl+D', action: () => { ensureTargetSelected(); this.duplicateSelected(); } });
          items.push({ label: 'Delete', hint: 'Ctrl+X', danger: true, action: () => { ensureTargetSelected(); this.cutSelected(); } });
        }

        items.push({ sep: true });
        items.push({ label: 'Comp Settings...', hint: 'Ctrl+K', action: () => this.openCompSettingsModal() });
        if (ctx.area === 'monitor') {
          items.push({ label: 'Zoom to Fit', hint: '0', action: () => this.setMonitorZoom('fit') });
        }
      }

      menu.innerHTML = items.map((it, idx) => {
        if (it.sep) return `<div class="tl-ctx-sep"></div>`;
        if (it.header) return `<div class="tl-ctx-label">${escapeHtml(it.header)}</div>`;
        return `
          <button type="button" class="tl-ctx-item ${it.danger ? 'danger' : ''} ${it.submenu ? 'has-submenu' : ''}" data-ctx-idx="${idx}">
            <span>${escapeHtml(it.label)}</span>
            ${it.submenu ? '<i class="ph ph-caret-right" style="font-size:12px; opacity:0.75;"></i>' : (it.hint ? `<span class="tl-ctx-hint">${escapeHtml(it.hint)}</span>` : '')}
          </button>`;
      }).join('');

      document.body.appendChild(menu);
      const zoom = parseFloat(document.documentElement.style.zoom) || 1;
      const vw = window.innerWidth / zoom;
      const vh = window.innerHeight / zoom;
      const mw = menu.offsetWidth || 195;
      const mh = Math.min(menu.offsetHeight || 160, vh - 16);
      menu.style.left = `${Math.round(clamp(x / zoom, 6, Math.max(6, vw - mw - 8)))}px`;
      menu.style.top = `${Math.round(clamp(y / zoom, 6, Math.max(6, vh - mh - 8)))}px`;

      menu.querySelectorAll('[data-ctx-idx]').forEach((btn) => {
        const idx = parseInt(btn.dataset.ctxIdx, 10);
        const item = items[idx];
        btn.onmouseenter = () => {
          menu.querySelectorAll('.tl-ctx-item.sub-open').forEach((b) => b.classList.remove('sub-open'));
          if (item?.submenu) {
            btn.classList.add('sub-open');
            this.openContextSubmenu(btn, item.submenu, 0);
          } else {
            this._closeSubmenusFrom(0);
          }
        };
        btn.onclick = (e) => {
          e.stopPropagation();
          if (item?.submenu) {
            btn.classList.add('sub-open');
            this.openContextSubmenu(btn, item.submenu, 0);
            return;
          }
          this.closeContextMenu();
          item?.action?.();
        };
      });

      menu.addEventListener('mouseover', (ev) => {
        const itBtn = ev.target.closest?.('.tl-ctx-item');
        if (!itBtn || !menu.contains(itBtn)) return;
        if (!itBtn.classList.contains('has-submenu')) {
          menu.querySelectorAll('.tl-ctx-item.sub-open').forEach((b) => b.classList.remove('sub-open'));
          this._closeSubmenusFrom(0);
        }
      });

      this._ctxMenuEl = menu;
    }

    openCompSettingsModal() {
      const existing = document.getElementById('tl-comp-settings-bg');
      if (existing) { existing.remove(); return; }

      const origDims = this.getOriginalMediaDims();
      const bg = document.createElement('div');
      bg.id = 'tl-comp-settings-bg';
      bg.className = 'tl-modal-backdrop';
      bg.innerHTML = `
        <div class="tl-modal" style="width:380px;">
          <div class="tl-modal-header">
            <span>Composition Settings</span>
            <button type="button" id="tl-cs-close" class="tl-btn icon">✕</button>
          </div>
          <div class="tl-modal-body">
            <div class="tl-modal-row">
              <label>Preset</label>
              <select id="tl-cs-preset" class="tl-select" style="width:190px;">
                ${COMP_PRESETS.map((p) => `<option value="${p.id}" ${this.comp.preset === p.id ? 'selected' : ''}>${p.id === 'original' && origDims ? `Original (${origDims.width} x ${origDims.height})` : p.label}</option>`).join('')}
                <option value="custom" ${this.comp.preset === 'custom' ? 'selected' : ''}>Custom</option>
              </select>
            </div>
            <div class="tl-modal-row">
              <label>Width × Height</label>
              <div style="display:flex; align-items:center; gap:5px;">
                <input id="tl-cs-w" class="tl-input tl-num" type="number" min="16" max="7680" step="2" value="${this.comp.width}" style="width:72px;">
                <span style="color:#555;">×</span>
                <input id="tl-cs-h" class="tl-input tl-num" type="number" min="16" max="4320" step="2" value="${this.comp.height}" style="width:72px;">
              </div>
            </div>
            <div class="tl-modal-row">
              <label>Frame Rate (fps)</label>
              <input id="tl-cs-fps" class="tl-input tl-num" type="number" min="12" max="120" step="1" value="${this.comp.fps}" style="width:72px;">
            </div>
            <div class="tl-modal-row">
              <label>Duration (sec)</label>
              <input id="tl-cs-dur" class="tl-input tl-num" type="number" min="2" max="600" step="1" value="${this.comp.duration}" style="width:72px;">
            </div>
            <div class="tl-modal-row">
              <label>Preview Quality</label>
              <select id="tl-cs-prev" class="tl-select" style="width:120px;">
                <option value="1" ${this.previewScale >= 0.99 ? 'selected' : ''}>Full</option>
                <option value="0.5" ${Math.abs(this.previewScale - 0.5) < 0.05 ? 'selected' : ''}>Half (1/2)</option>
                <option value="0.3333" ${Math.abs(this.previewScale - 0.3333) < 0.05 ? 'selected' : ''}>Third (1/3)</option>
                <option value="0.25" ${this.previewScale < 0.29 ? 'selected' : ''}>Quarter (1/4)</option>
              </select>
            </div>
            <div class="tl-modal-row">
              <label>Background</label>
              <input id="tl-cs-bg" class="chi-color-swatch" type="color" value="${escapeHtml(this.comp.bgColor || '#000000')}" style="height:22px; width:56px;">
            </div>
          </div>
          <div class="tl-modal-footer">
            ${origDims ? `<button type="button" id="tl-cs-match" class="tl-btn" style="margin-right:auto;">Match Footage (${origDims.width}×${origDims.height})</button>` : ''}
            <button type="button" id="tl-cs-cancel" class="tl-btn">Cancel</button>
            <button type="button" id="tl-cs-ok" class="tl-btn primary">Apply</button>
          </div>
        </div>
      `;
      document.body.appendChild(bg);

      const selPreset = bg.querySelector('#tl-cs-preset');
      const inW = bg.querySelector('#tl-cs-w');
      const inH = bg.querySelector('#tl-cs-h');
      const inFps = bg.querySelector('#tl-cs-fps');
      const inDur = bg.querySelector('#tl-cs-dur');
      const selPrev = bg.querySelector('#tl-cs-prev');
      const inBg = bg.querySelector('#tl-cs-bg');

      selPreset.onchange = () => {
        const val = selPreset.value;
        if (val === 'original' && origDims) {
          inW.value = origDims.width;
          inH.value = origDims.height;
        } else {
          const p = COMP_PRESETS.find((x) => x.id === val);
          if (p && p.w && p.h) {
            inW.value = p.w;
            inH.value = p.h;
          }
        }
      };
      inW.oninput = () => { selPreset.value = 'custom'; };
      inH.oninput = () => { selPreset.value = 'custom'; };

      const matchBtn = bg.querySelector('#tl-cs-match');
      if (matchBtn && origDims) {
        matchBtn.onclick = () => {
          selPreset.value = 'original';
          inW.value = origDims.width;
          inH.value = origDims.height;
        };
      }

      const close = () => bg.remove();
      bg.onclick = (e) => { if (e.target === bg) close(); };
      bg.querySelector('#tl-cs-close').onclick = close;
      bg.querySelector('#tl-cs-cancel').onclick = close;
      bg.querySelector('#tl-cs-ok').onclick = () => {
        this.pushUndo();
        this.comp.preset = selPreset.value || 'custom';
        this.comp.width = clamp(parseInt(inW.value, 10) || this.comp.width, 16, 7680);
        this.comp.height = clamp(parseInt(inH.value, 10) || this.comp.height, 16, 4320);
        this.comp.fps = clamp(parseInt(inFps.value, 10) || 30, 12, 120);
        this.comp.duration = clamp(parseFloat(inDur.value) || 20, 2, 3600);
        this.comp.workOut = this.comp.duration;
        this.comp.bgColor = inBg.value || '#000000';
        const durEl = document.getElementById('tl-comp-dur');
        if (durEl) durEl.value = this.comp.duration;
        this.previewScale = parseFloat(selPrev.value) || 0.5;
        this.updateCompPresetUI();
        this.resizeCompCanvas(false);
        this.renderTracks();
        this.drawRuler();
        this.updatePlayheadVisuals();
        this.requestCompRender();
        close();
      };
    }

    openShortcutsModal() {
      const existing = document.getElementById('tl-shortcuts-modal-bg');
      if (existing) { existing.remove(); return; }
      const rows = [
        ['Play / Pause', 'Space'],
        ['Shuttle Rev / Stop / Fwd', 'J / K / L'],
        ['Step ±1 / ±10 Frames', ', . / Arrows'],
        ['Select / Razor / Hand Pan', 'V / C / H'],
        ['Split at Playhead', 'Ctrl+Shift+D'],
        ['Composition Settings', 'Ctrl+K'],
        ['Cut / Delete KF or Layer', 'Ctrl+X / Del'],
        ['Duplicate / Copy / Paste', 'Ctrl+D / C / V'],
        ['Select All Clips', 'Ctrl+A'],
        ['Undo / Redo', 'Ctrl+Z / Ctrl+Shift+Z'],
        ['New Text Layer', 'Ctrl+T'],
        ['Add Footage Effect', 'Ctrl+Alt+E'],
        ['New Effect Layer', 'Ctrl+Alt+Y'],
        ['Expand Pos / Scale / Rot / Opacity', 'P / S / R / T'],
        ['Expand Effects / Animated KFs', 'E / U'],
        ['Easy Ease Selected Keyframes', 'F9'],
        ['Flow Graph Editor', 'G / Shift+F3'],
        ['Delete Selected KFs / Clips', 'Del / Backspace'],
        ['Copy / Paste KFs or Clips', 'Ctrl+C / Ctrl+V'],
        ['Trim Clip In / Out', 'Alt+[ / Alt+]'],
        ['Jump to Clip In / Out', 'I / O'],
        ['Work Area Start / End', 'B / N'],
        ['Toggle Snapping', 'S'],
        ['Add Marker', 'M'],
        ['Zoom Footage Monitor', 'Wheel / Ctrl+± / 0'],
        ['Zoom Timeline / Fit', '+ - / \\'],
        ['Import / Export / Save', 'Ctrl+I / M / S'],
        ['Right-Click Anywhere', 'Add Text / Effects'],
      ];
      const bg = document.createElement('div');
      bg.id = 'tl-shortcuts-modal-bg';
      bg.className = 'tl-modal-backdrop';
      bg.innerHTML = `
        <div class="tl-modal" style="width:620px;">
          <div class="tl-modal-header">
            <span>Keyboard Shortcuts</span>
            <button type="button" id="tl-sc-close" class="tl-btn icon">✕</button>
          </div>
          <div class="tl-modal-body">
            <div class="tl-shortcuts-grid">
              ${rows.map(([lbl, k]) => `<div class="tl-shortcut-row"><span>${escapeHtml(lbl)}</span><span class="tl-shortcut-key">${escapeHtml(k)}</span></div>`).join('')}
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(bg);
      const close = () => bg.remove();
      bg.onclick = (e) => { if (e.target === bg) close(); };
      bg.querySelector('#tl-sc-close').onclick = close;
    }

    // ========================================================================
    // 11. Capture-Phase Adobe Keyboard Shortcuts (Space Always Plays!)
    // ========================================================================

    setupGlobalKeybindings() {
      // Pre-warm Web Audio WASAPI hardware output on the user's very first pointer/key gesture (0ms Spacebar audio!)
      const warmAudioOnGesture = () => {
        const ctx = this._ensureAudioContext();
        if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
      };
      window.addEventListener('pointerdown', warmAudioOnGesture, { once: true, capture: true, passive: true });
      window.addEventListener('keydown', warmAudioOnGesture, { once: true, capture: true, passive: true });

      window.addEventListener('keydown', (e) => {
        const tag = e.target && e.target.tagName;
        const inputType = e.target && e.target.type;
        const isTextTyping =
          tag === 'TEXTAREA' ||
          (tag === 'INPUT' && inputType !== 'range' && inputType !== 'checkbox' && inputType !== 'button' && inputType !== 'file') ||
          (e.target && e.target.isContentEditable);

        if (e.key === 'Escape') {
          if (this._ctxMenuEl) { e.preventDefault(); this.closeContextMenu(); return; }
          const scBg = document.getElementById('tl-shortcuts-modal-bg');
          if (scBg) { e.preventDefault(); scBg.remove(); return; }
          const csBg = document.getElementById('tl-comp-settings-bg');
          if (csBg) { e.preventDefault(); csBg.remove(); return; }
        }

        // Alt+Space OR Ctrl+Space = Quick FX Console (works from ANY panel including Props!)
        const inInlineTextOrConsole = e.target && (e.target.id === 'chi-fx-console-input' || e.target.id === 'chi-inline-text-editor' || tag === 'TEXTAREA');
        if (this.isOpen && !inInlineTextOrConsole && e.code === 'Space' && ((e.altKey && !e.ctrlKey && !e.metaKey) || ((e.ctrlKey || e.metaKey) && !e.altKey))) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          if (!e.repeat && typeof this.openQuickFxConsole === 'function') {
            if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur?.();
            this.openQuickFxConsole();
          }
          return;
        }

        if (!this.isOpen || isTextTyping) return;
        if (window.__grainrad_paint_studio?.isOpen) return;
        if (document.querySelector('.tl-modal-backdrop')) return;

        const key = e.key.toLowerCase();
        const mod = e.ctrlKey || e.metaKey;

        // Spacebar ALWAYS controls Timeline Play / Pause cleanly (captures before focused buttons/selects/file inputs!)
        if (e.code === 'Space' && !mod && !e.altKey && !e.shiftKey) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          if (document.activeElement && document.activeElement !== document.body && typeof document.activeElement.blur === 'function') {
            document.activeElement.blur();
          }
          if (!e.repeat) this.togglePlay();
          return;
        }

        if (tag === 'SELECT') return;

        // Adobe After Effects / Premiere Pro Mod-Key Shortcuts
        if (mod && e.altKey && key === 'r') { e.preventDefault(); this.toggleTimeReverseSelected(); return; }
        if (mod && e.shiftKey && key === 'd') { e.preventDefault(); this.splitSelectedAtPlayhead(); }
        else if (mod && key === 'k') { e.preventDefault(); this.openCompSettingsModal(); }
        else if (mod && key === 'd') { e.preventDefault(); this.duplicateSelected(); }
        else if (mod && key === 'x') {
          e.preventDefault();
          e.stopPropagation();
          if (this.selectedKeyframes.size > 0) {
            this.copySelectedKeyframes();
            this.deleteSelectedKeyframes();
          } else if (this.selectedTextAnimRef && typeof this.deleteSelectedTextAnimItem === 'function') {
            this.deleteSelectedTextAnimItem();
          } else if (this.selectedMaskRef) {
            this.deleteSelectedMask();
          } else if (this.selectedClipIds.size > 0) {
            this.cutSelected();
          } else if (typeof this.deleteSelectedBinItems === 'function' && this.hasSelectedBinItems?.()) {
            this.deleteSelectedBinItems();
          } else if (this.selectedMediaId) {
            this.removeMediaFromBin(this.selectedMediaId);
          }
        }
        else if (mod && key === 'c') {
          e.preventDefault();
          if (this.selectedKeyframes.size > 0) this.copySelectedKeyframes();
          else this.copySelected();
        }
        else if (mod && key === 'v') {
          e.preventDefault();
          if (this.kfClipboard.length > 0 && this.selectedKeyframes.size > 0) this.pasteKeyframesAtPlayhead();
          else if (this.clipboard.length > 0) this.pasteAtPlayhead();
          else if (this.kfClipboard.length > 0) this.pasteKeyframesAtPlayhead();
        }
        else if (mod && key === 'a') { e.preventDefault(); this.selectAllClips(); }
        else if (mod && key === 'i') { e.preventDefault(); this.importViaDialog(); }
        else if (mod && key === 'm') { e.preventDefault(); this.openExportModal(); }
        else if (mod && key === 't') {
          e.preventDefault();
          this.closeInlineTextEditor?.(true);
          if (typeof this.setChiTool === 'function') this.setChiTool('text');
          else if (typeof this._setTool === 'function') this._setTool('text');
          else this.activeTool = 'text';
        }
        else if (mod && e.altKey && key === 'y') { e.preventDefault(); this.openFxPicker('new_adj'); }
        else if (mod && e.altKey && key === 'e') { e.preventDefault(); this.openFxPicker('add_to_clip'); }
        else if (mod && e.shiftKey && key === 's') { e.preventDefault(); this.saveProjectFile(true); }
        else if (mod && key === 's') { e.preventDefault(); this.saveProjectFile(false); }
        else if (mod && key === 'n') { e.preventDefault(); this.newProject(); }
        else if (mod && key === 'o') { e.preventDefault(); this.openProjectFile(); }
        else if (mod && key === 'z' && !e.shiftKey) { e.preventDefault(); this.undo(); }
        else if (mod && (key === 'y' || (e.shiftKey && key === 'z'))) { e.preventDefault(); this.redo(); }
        else if (mod && (e.key === '=' || e.key === '+')) { e.preventDefault(); this.setMonitorZoom(clamp(this.monitorZoom * 1.25, 0.25, 8.0)); }
        else if (mod && e.key === '-') { e.preventDefault(); this.setMonitorZoom(clamp(this.monitorZoom / 1.25, 0.25, 8.0)); }
        else if (mod && e.key === '0') { e.preventDefault(); this.setMonitorZoom('fit'); }
        // AE Keyframe & Graph Editor Shortcuts
        else if (e.key === 'F9') {
          e.preventDefault();
          if (mod && e.shiftKey) this.applyCurveToSelectedKeyframes('bezier', [0, 0, 0.58, 1], true);
          else if (e.shiftKey) this.applyCurveToSelectedKeyframes('bezier', [0.42, 0, 1, 1], true);
          else this.applyCurveToSelectedKeyframes('bezier', [0.33, 0, 0.67, 1], true);
          this.refreshFlowGraphPanel?.();
        }
        else if (e.key === 'F3' && e.shiftKey) {
          e.preventDefault();
          if (typeof this.toggleAEGraphEditor === 'function') this.toggleAEGraphEditor();
        }
        else if (key === 'g' && !mod && !e.altKey) {
          if (!e.shiftKey && this.engine3D?.is3DWorkspaceOpen?.() && this._lastFocusedArea !== 'timeline') return;
          e.preventDefault();
          this.toggleFxDrawer(undefined, 'graph');
        }
        else if (e.key === 'Delete' || e.key === 'Backspace') {
          e.preventDefault();
          e.stopPropagation();
          if (this.selectedKeyframes.size > 0) this.deleteSelectedKeyframes();
          else if (this.selectedTextAnimRef && typeof this.deleteSelectedTextAnimItem === 'function') this.deleteSelectedTextAnimItem();
          else if (this.selectedMaskRef) this.deleteSelectedMask();
          else if (this.selectedClipIds.size > 0) this.deleteSelected(e.shiftKey);
          else if (typeof this.deleteSelectedBinItems === 'function' && this.hasSelectedBinItems?.()) this.deleteSelectedBinItems();
          else if (this.selectedMediaId) this.removeMediaFromBin(this.selectedMediaId);
        }
        // Timeline Footer Column Hotkeys (1 = Switches, 2 = Modes, 3 = Parent & Link) when focused on timeline
        else if (!mod && !e.altKey && !e.shiftKey && (key === '1' || key === '2' || key === '3') && (this._lastFocusedArea === 'timeline' || document.activeElement?.closest?.('#tl-dock'))) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          if (key === '1') this.setTimelineColumnMode?.('switches');
          else if (key === '2') this.setTimelineColumnMode?.('modes');
          else if (key === '3') this.toggleTimelineParentColumn?.();
        }
        // Authentic AE Layer Property Reveal Keys (P=Position, S=Scale, R=Rotation, T=Opacity, E=Effects, U=Animated)
        // Yield R / E to 3D gizmo shortcuts when a 3D model is selected or monitor is focused in 3D mode
        else if (key === 'p' && !mod && !e.altKey) { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); this.toggleLayerPropertyShortcut('pos', e.shiftKey); }
        else if (key === 's' && !mod && !e.altKey) {
          if (!e.shiftKey && this.chiSettings?.enable3DWasd && this.engine3D?.is3DWorkspaceOpen?.() && (this.engine3D.viewMode !== 'active' || this._lastFocusedArea !== 'timeline')) return;
          e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); this.toggleLayerPropertyShortcut('scale', e.shiftKey);
        }
        else if (key === 'r' && !mod && !e.altKey) {
          const _ps = this.getPrimarySelectedClip?.();
          if (!e.shiftKey && this.engine3D?.is3DWorkspaceOpen?.() && this._lastFocusedArea !== 'timeline' && (_ps?.kind === 'model3d' || _ps?.kind === 'light' || _ps?.is3D || this._lastFocusedArea === 'monitor')) return;
          e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); this.toggleLayerPropertyShortcut('rot', e.shiftKey);
        }
        else if (key === 't' && !mod && !e.altKey && !e.shiftKey) { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); this.toggleLayerPropertyShortcut('opacity', false); }
        else if (key === 'e' && !mod && !e.altKey) {
          const _ps = this.getPrimarySelectedClip?.();
          if (!e.shiftKey && this.engine3D?.is3DWorkspaceOpen?.() && this._lastFocusedArea !== 'timeline' && (_ps?.kind === 'model3d' || _ps?.kind === 'light' || _ps?.is3D || this._lastFocusedArea === 'monitor')) return;
          e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); this.toggleLayerPropertyShortcut('effects', e.shiftKey);
        }
        else if (key === 'u' && !mod && !e.altKey) { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); this.toggleLayerPropertyShortcut('animated', false); }
        else if ((key === 'f' && !mod && !e.altKey) || e.key === 'F3') {
          if (key === 'f' && !e.shiftKey && this.chiSettings?.enable3DWasd && this.engine3D?.is3DWorkspaceOpen?.() && (this.engine3D.viewMode !== 'active' || this._lastFocusedArea !== 'timeline')) return;
          e.preventDefault(); this.toggleFxDrawer(undefined, 'controls');
        }
        else if (key === 'v' && !mod && !e.altKey) { this._setTool?.('select'); }
        else if (key === 'c' && !mod && !e.altKey) { this._setTool?.('razor'); }
        else if (key === 'h' && !mod && !e.altKey) { this._setTool?.('hand'); }
        else if (key === 'b' && !mod && !e.altKey) {
          this.comp.workIn = Math.min(this.playhead, this.comp.workOut - 0.1);
          this.drawRuler();
        }
        else if (key === 'n' && !mod && !e.altKey) {
          this.comp.workOut = Math.max(this.playhead, this.comp.workIn + 0.1);
          this.drawRuler();
        }
        else if (mod && e.key === '[') {
          e.preventDefault();
          const sel = this.getPrimarySelectedClip();
          if (sel) this.moveTrack(sel.trackId, 1);
        }
        else if (mod && e.key === ']') {
          e.preventDefault();
          const sel = this.getPrimarySelectedClip();
          if (sel) this.moveTrack(sel.trackId, -1);
        }
        else if (e.key === '[' && !mod) { e.preventDefault(); e.altKey ? this.trimClipToPlayhead('in') : this.alignClipToPlayhead('in'); }
        else if (e.key === ']' && !mod) { e.preventDefault(); e.altKey ? this.trimClipToPlayhead('out') : this.alignClipToPlayhead('out'); }
        else if (key === 'i' && !mod && !e.altKey) { e.preventDefault(); this.jumpToClipEdge('in'); }
        else if (key === 'o' && !mod && !e.altKey) { e.preventDefault(); this.jumpToClipEdge('out'); }
        else if (e.key === 'F4' && !mod && !e.altKey) { e.preventDefault(); this.toggleTimelineColumnMode?.(); }
        else if (key === 'm' && !mod && !e.altKey) {
          const selC = this.getPrimarySelectedClip();
          if (!e.shiftKey && selC && Array.isArray(selC.masks) && selC.masks.length > 0) {
            e.preventDefault();
            this.toggleLayerPropertyShortcut('masks', false);
          } else {
            this.addMarkerAtPlayhead();
          }
        }
        else if (key === 'j' && !mod) { this.play(-1); }
        else if (key === 'k' && !mod) { this.pause(); }
        else if (key === 'l' && !mod) { this.play(this.isPlaying && this.shuttleSpeed >= 1 ? Math.min(4, this.shuttleSpeed * 2) : 1); }
        else if ((e.key === '=' || e.key === '+') && !mod) {
          e.preventDefault();
          this.pxPerSec = clamp(+(this.pxPerSec * 1.25).toFixed(2), 2, 1200);
          const sl = document.getElementById('tl-zoom-slider'); if (sl) sl.value = this.pxPerSecToSlider(this.pxPerSec);
          this.renderTracks(); this.drawRuler();
        }
        else if (e.key === '-' && !mod) {
          e.preventDefault();
          this.pxPerSec = clamp(+(this.pxPerSec / 1.25).toFixed(2), 2, 1200);
          const sl = document.getElementById('tl-zoom-slider'); if (sl) sl.value = this.pxPerSecToSlider(this.pxPerSec);
          this.renderTracks(); this.drawRuler();
        }
        else if (e.key === '\\' && !mod) { e.preventDefault(); this.fitTimelineZoom(); }
        else if ((e.key === '0' || (e.shiftKey && e.key === '/')) && !mod && e.key !== '?') { e.preventDefault(); this.setMonitorZoom('fit'); }
        else if (e.key === '?') { e.preventDefault(); this.openShortcutsModal(); }
        else if (e.key === ',' || e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); this.stepFrame(e.shiftKey ? -10 : -1); }
        else if (e.key === '.' || e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); this.stepFrame(e.shiftKey ? 10 : 1); }
        else if (e.key === 'Home') { e.preventDefault(); this.pause(); this.seek(0); }
        else if (e.key === 'End') { e.preventDefault(); this.pause(); this.seek(this.comp.duration); }
      }, true); // CAPTURE PHASE!
    }

    // ========================================================================
    // 12. Text Clip Editor Modal
    // ========================================================================

    openTextEditorModal(clip) {
      if (clip && clip.kind === 'text') {
        this.selectSingleClip(clip.id);
        this.openInlineTextEditor(clip);
      }
    }

    // ========================================================================
    // 13. Top Menu Bar & Native .chi Project Save / Load / Association
    // ========================================================================

    openTopBarMenu(which, anchorBtn) {
      this.closeContextMenu();
      this._openTopMenu = which;
      anchorBtn.classList.add('open');

      const items = [];
      if (which === 'file') {
        items.push({ label: 'New Project', hint: 'Ctrl+N', action: () => this.newProject() });
        if (typeof this.createNewComposition === 'function') {
          items.push({ label: 'New Composition...', hint: 'Ctrl+Alt+N', action: () => this.createNewComposition() });
        }
        items.push({ label: 'Open Project...', hint: 'Ctrl+O', action: () => this.openProjectFile() });
        if (this.recentProjects.length > 0) {
          items.push({ sep: true });
          items.push({ header: 'Recent Projects' });
          for (const rp of this.recentProjects.slice(0, 5)) {
            const base = String(rp).split(/[\\/]/).pop() || rp;
            items.push({ label: base, action: () => this.openProjectPath(rp) });
          }
        }
        items.push({ sep: true });
        items.push({ label: 'Save', hint: 'Ctrl+S', action: () => this.saveProjectFile(false) });
        items.push({ label: 'Save As...', hint: 'Ctrl+Shift+S', action: () => this.saveProjectFile(true) });
        items.push({ sep: true });
        items.push({ label: 'Import Media...', hint: 'Ctrl+I', action: () => this.importViaDialog() });
        items.push({ label: 'Export Video...', hint: 'Ctrl+M', action: () => this.openExportModal() });
        items.push({ sep: true });
        items.push({ label: 'Associate .chi Files (Windows)', action: () => this.registerChiExtension() });
        items.push({ label: 'Settings & Shortcuts...', hint: 'Ctrl+,', action: () => {
          if (typeof this.openSettingsModal === 'function') this.openSettingsModal('appearance');
          else this.openShortcutsModal();
        } });
      } else if (which === 'edit') {
        items.push({ label: 'Undo', hint: 'Ctrl+Z', action: () => this.undo() });
        items.push({ label: 'Redo', hint: 'Ctrl+Shift+Z', action: () => this.redo() });
        items.push({ sep: true });
        items.push({ label: 'Split Layer', hint: 'Ctrl+Shift+D', action: () => this.splitSelectedAtPlayhead() });
        items.push({ label: 'Duplicate', hint: 'Ctrl+D', action: () => this.duplicateSelected() });
        items.push({ label: 'Cut / Delete', hint: 'Ctrl+X', danger: true, action: () => {
          if (this.selectedKeyframes.size > 0) { this.copySelectedKeyframes(); this.deleteSelectedKeyframes(); }
          else if (this.selectedClipIds.size > 0) this.cutSelected();
          else if (typeof this.deleteSelectedBinItems === 'function' && this.hasSelectedBinItems?.()) this.deleteSelectedBinItems();
          else if (this.selectedMediaId) this.removeMediaFromBin(this.selectedMediaId);
        } });
        items.push({ sep: true });
        items.push({ label: 'Keyboard Shortcuts', action: () => this.openShortcutsModal() });
      } else if (which === 'layer') {
        items.push({ label: 'New Text...', hint: 'Ctrl+T', action: () => this.addTextClip({ openEditor: true }) });
        items.push({ label: 'New Adjustment Layer', hint: 'Ctrl+Alt+Y', action: () => this.addAdjustmentClip('') });
        items.push({ label: 'New Solid', action: () => this.addSolidClip() });
        items.push({ label: 'New Paint Layer', action: () => this.addPaintCanvasToTimeline() });
        if (typeof this.addShapeClip === 'function') {
          items.push({ sep: true });
          items.push({ label: 'New Shape Layer', action: () => this.addShapeClip('rect') });
        }
        if (typeof this.addNullClip === 'function') {
          items.push({ label: 'New Null Object', hint: 'Ctrl+Alt+Shift+Y', action: () => this.addNullClip() });
        }
        const threeDTop = this.build3DSubmenuItems(null);
        if (threeDTop.length > 0) {
          items.push({ sep: true });
          items.push({ label: '3D', submenu: threeDTop });
        }
      } else if (which === 'comp') {
        items.push({ label: 'Composition Settings...', hint: 'Ctrl+K', action: () => this.openCompSettingsModal() });
        if (typeof this.preComposeSelected === 'function') {
          items.push({ label: 'Pre-Compose Selected...', hint: 'Ctrl+Shift+C', action: () => this.preComposeSelected() });
        }
        items.push({ sep: true });
        items.push({ label: 'Zoom Monitor to Fit', hint: '0', action: () => this.setMonitorZoom('fit') });
        items.push({ label: 'Fit Timeline Zoom', action: () => this.fitTimelineZoom() });
      } else if (which === 'view') {
        if (typeof this.getWorkspacePresets === 'function') {
          const curPreset = this.workspaceLayout?.preset || 'default';
          const wsSub = this.getWorkspacePresets().map((p) => ({
            label: `${curPreset === p.id ? '✓ ' : '   '}${p.label}`,
            action: () => this.applyWorkspacePreset(p.id),
          }));
          wsSub.push({ sep: true });
          wsSub.push({ label: 'Save Current Layout', action: () => this.saveCustomWorkspace() });
          wsSub.push({ label: 'Reset Workspace', action: () => this.resetWorkspaceLayout() });
          items.push({ label: 'Workspaces', submenu: wsSub });
        }
        if (typeof this.getDockablePanels === 'function') {
          const pnlSub = this.getDockablePanels().map((p) => ({
            label: `${p.open ? '✓ ' : '   '}${p.title}`,
            action: () => this.toggleWorkspacePanel(p.id),
          }));
          items.push({ label: 'Panels', submenu: pnlSub });
          items.push({ sep: true });
        }
        items.push({ label: this.binOpen ? 'Hide Project Panel' : 'Show Project Panel', action: () => document.getElementById('tl-btn-bin')?.click() });
        items.push({ label: this.fxDrawerOpen ? 'Hide Inspector' : 'Show Inspector', hint: 'F', action: () => this.toggleFxDrawer(!this.fxDrawerOpen) });
        items.push({ label: 'Effects Panel', hint: 'Ctrl+Alt+E', action: () => this.openFxPicker() });
        if (typeof this.toggleAEGraphEditor === 'function') {
          items.push({ sep: true });
          items.push({ label: 'Graph Editor', hint: 'F1', action: () => this.toggleAEGraphEditor() });
        }
      }

      const rect = anchorBtn.getBoundingClientRect();
      const menu = document.createElement('div');
      menu.id = 'tl-context-menu';
      menu.className = 'tl-ctx-menu';
      menu.innerHTML = items.map((it, idx) => {
        if (it.sep) return `<div class="tl-ctx-sep"></div>`;
        if (it.header) return `<div class="tl-ctx-label">${escapeHtml(it.header)}</div>`;
        return `
          <button type="button" class="tl-ctx-item ${it.danger ? 'danger' : ''} ${it.submenu ? 'has-submenu' : ''}" data-ctx-idx="${idx}">
            <span>${escapeHtml(it.label)}</span>
            ${it.submenu ? '<i class="ph ph-caret-right" style="font-size:12px; opacity:0.75;"></i>' : (it.hint ? `<span class="tl-ctx-hint">${escapeHtml(it.hint)}</span>` : '')}
          </button>`;
      }).join('');
      document.body.appendChild(menu);
      menu.style.left = `${Math.round(rect.left)}px`;
      menu.style.top = `${Math.round(rect.bottom + 2)}px`;
      menu.querySelectorAll('[data-ctx-idx]').forEach((b) => {
        const idx = parseInt(b.dataset.ctxIdx, 10);
        const item = items[idx];
        b.onmouseenter = () => {
          menu.querySelectorAll('.tl-ctx-item.sub-open').forEach((el) => el.classList.remove('sub-open'));
          if (item?.submenu) {
            b.classList.add('sub-open');
            this.openContextSubmenu(b, item.submenu, 0);
          } else {
            this._closeSubmenusFrom(0);
          }
        };
        b.onclick = (ev) => {
          ev.stopPropagation();
          if (item?.submenu) {
            b.classList.add('sub-open');
            this.openContextSubmenu(b, item.submenu, 0);
            return;
          }
          this.closeContextMenu();
          if (item && item.action) item.action();
        };
      });
      menu.addEventListener('mouseover', (ev) => {
        const itBtn = ev.target.closest?.('.tl-ctx-item');
        if (!itBtn || !menu.contains(itBtn)) return;
        if (!itBtn.classList.contains('has-submenu')) {
          menu.querySelectorAll('.tl-ctx-item.sub-open').forEach((b) => b.classList.remove('sub-open'));
          this._closeSubmenusFrom(0);
        }
      });

      this._ctxMenuEl = menu;
      const onDown = (ev) => {
        if (!menu.contains(ev.target) && !ev.target.closest('.tl-ctx-submenu') && ev.target !== anchorBtn) this.closeContextMenu();
      };
      setTimeout(() => window.addEventListener('mousedown', onDown, { once: true }), 0);
      const origClose = this.closeContextMenu.bind(this);
      this._onTopMenuClosed = () => {
        anchorBtn.classList.remove('open');
        this._openTopMenu = null;
      };
      menu._cleanup = this._onTopMenuClosed;
    }

    newProject() {
      this.pause();
      this.pushUndo();
      this.projectPath = null;
      this.customProjectName = null;
      this.comp = {
        name: 'Comp 1',
        preset: 'original',
        width: 1920,
        height: 1080,
        fps: 30,
        duration: 20,
        bgColor: '#000000',
        workIn: 0,
        workOut: 20,
        loopWorkArea: false,
      };
      this.mediaBin = [];
      this.tracks = [];
      this.clips = [];
      this.markers = [];
      this.preComps = [];
      this.activeCompId = 'root';
      this._rootCompStash = null;
      this.openCompTabIds = ['root'];
      this._compNavHistory = [];
      this.mediaElements.clear();
      this.clipMediaEls.clear();
      this.clipSeekMeta.clear();
      this.selectedClipIds.clear();
      this.selectedKeyframes.clear();
      this.selectedMediaId = null;
      this.expandedTracks.clear();
      this.playhead = 0;
      this.isDirty = false;
      this.updateCompPresetUI();
      this.resizeCompCanvas(false);
      this.renderCompTabs?.();
      this.renderAll();
      this.requestCompRender();
      this.updateProjectTitleUI();
      this.showToast('New chi project');
    }

    async registerChiExtension() {
      try {
        const res = await fetch('/api/project/register-ext', { method: 'POST' });
        const data = await res.json();
        if (data && data.ok) {
          this.showToast('Associated .chi files with chi!');
        } else {
          this.showToast(`Association failed: ${data?.error || 'unsupported'}`, 3500);
        }
      } catch (e) {
        this.showToast(`Association failed: ${e.message}`, 3500);
      }
    }

    serializeProject() {
      // Ensure live edits in the currently active precomp are synced into preComps before saving!
      const activeId = this.activeCompId || 'root';
      const syncedPreComps = (this.preComps || []).map((pc) => {
        if (pc && pc.id === activeId) {
          return {
            ...pc,
            name: this.comp?.name || pc.name,
            comp: this.comp,
            tracks: this.tracks,
            clips: this.clips,
            markers: this.markers,
          };
        }
        return pc;
      });
      return JSON.stringify({
        format: 'chi-project-v1',
        app: 'chi',
        savedAt: new Date().toISOString(),
        comp: this.comp,
        mediaBin: this.mediaBin.map((m) => ({
          id: m.id,
          name: m.name,
          kind: m.kind,
          path: m.path,
          url: m.path ? `/media?path=${encodeURIComponent(m.path)}` : (m.kind === 'paint' || m.kind === 'image' ? m.url : null),
          width: m.width,
          height: m.height,
          fps: m.fps,
          duration: m.duration,
          hasAudio: m.hasAudio,
          isSolid: !!m.isSolid,
          folderId: m.folderId || null,
        })),
        binFolders: Array.isArray(this.binFolders) ? this.binFolders : [],
        tracks: this.tracks,
        clips: this.clips,
        markers: this.markers,
        preComps: syncedPreComps,
        activeCompId: activeId,
        _rootCompStash: activeId === 'root' ? null : (this._rootCompStash || null),
        openCompTabIds: Array.isArray(this.openCompTabIds) ? this.openCompTabIds : ['root'],
      }, null, 2);
    }

    async saveProjectFile(forceSaveAs = false) {
      const content = this.serializeProject();
      const baseDefault = this.customProjectName
        ? this.customProjectName
        : (this.projectPath
          ? this.getProjectDisplayName()
          : `${(this.comp.name || 'project').replace(/\s+/g, '_')}.chi`);
      if (this.hasNativeBackend) {
        try {
          const res = await fetch('/api/project/save', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              path: this.projectPath,
              saveAs: !!forceSaveAs,
              defaultName: baseDefault.endsWith('.chi') ? baseDefault : `${baseDefault}.chi`,
              content,
            }),
          });
          const data = await res.json();
          if (data && !data.cancelled && data.path) {
            this.projectPath = data.path;
            this.customProjectName = null;
            this.isDirty = false;
            this.recordRecentProject(data.path);
            this.updateProjectTitleUI();
            this.showToast(`Saved ${this.getProjectDisplayName()}`);
          }
          return data;
        } catch {}
      }
      const blob = new Blob([content], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = baseDefault.endsWith('.chi') ? baseDefault : `${baseDefault}.chi`;
      a.click();
      this.isDirty = false;
      this.updateProjectTitleUI();
      this.showToast(`Exported ${a.download}`);
      return { cancelled: false, path: a.download };
    }

    async openProjectPath(filePath) {
      if (!filePath) return false;
      try {
        const res = await fetch('/api/project/open-path', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ path: filePath }),
        });
        if (!res.ok) {
          this.showToast('Project file not found', 3000);
          return false;
        }
        const data = await res.json();
        if (data && data.ok && data.content) {
          this.projectPath = data.path;
          this.customProjectName = null;
          await this.loadProjectJson(data.content);
          this.recordRecentProject(data.path);
          this.isDirty = false;
          this.updateProjectTitleUI();
          this.showToast(`Opened ${this.getProjectDisplayName()}`);
          return true;
        }
      } catch (e) {
        this.showToast(`Open failed: ${e.message}`, 3200);
      }
      return false;
    }

    async openProjectFile() {
      if (this.hasNativeBackend) {
        try {
          const res = await fetch('/api/project/open', { method: 'POST' });
          const data = await res.json();
          if (data && !data.cancelled && data.content) {
            this.projectPath = data.path;
            this.customProjectName = null;
            await this.loadProjectJson(data.content);
            this.recordRecentProject(data.path);
            this.isDirty = false;
            this.updateProjectTitleUI();
            this.showToast(`Opened ${this.getProjectDisplayName()}`);
          }
          return;
        } catch {}
      }
      const inp = document.createElement('input');
      inp.type = 'file';
      inp.accept = '.chi,.gproj,.json';
      inp.onchange = async (e) => {
        const f = e.target.files?.[0];
        if (f) {
          this.projectPath = f.name;
          await this.loadProjectJson(await f.text());
          this.isDirty = false;
          this.updateProjectTitleUI();
          this.showToast(`Opened ${f.name}`);
        }
      };
      inp.click();
    }

    async loadProjectJson(jsonStr) {
      const data = JSON.parse(jsonStr);
      this.pause();
      this.comp = data.comp || this.comp;
      this.tracks = data.tracks || this.tracks;
      this.clips = data.clips || [];
      this.markers = data.markers || [];
      this.preComps = Array.isArray(data.preComps) ? data.preComps.map((pc) => {
        if (!pc || typeof pc !== 'object') return pc;
        if (!pc.comp) {
          const dur = Math.max(0.5, Number(pc.duration) || 10);
          pc.comp = {
            name: pc.name || 'Pre-comp',
            width: pc.width || 1920,
            height: pc.height || 1080,
            fps: pc.fps || 30,
            duration: dur,
            bgColor: pc.bgColor || '#000000',
            workIn: 0,
            workOut: dur,
          };
        }
        return pc;
      }) : [];
      this.activeCompId = data.activeCompId || 'root';
      this._rootCompStash = data._rootCompStash || null;
      if (this.activeCompId !== 'root' && !this.preComps.some((p) => p.id === this.activeCompId)) {
        this.activeCompId = 'root';
      }
      this.openCompTabIds = Array.isArray(data.openCompTabIds) && data.openCompTabIds.length > 0
        ? [...new Set(data.openCompTabIds)]
        : ['root'];
      if (!this.openCompTabIds.includes(this.activeCompId)) this.openCompTabIds.push(this.activeCompId);
      this._compNavHistory = [];
      this.mediaBin = [];
      this.mediaElements.clear();
      this.clipMediaEls.clear();
      this.clipSeekMeta.clear();

      for (const m of data.mediaBin || []) {
        if (m.path && this.hasNativeBackend) {
          const probed = await fetch('/api/probe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ path: m.path }),
          }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
          const item = {
            ...m,
            url: probed ? probed.mediaUrl : m.url,
            filmstripUrl: m.kind === 'video' ? `/api/filmstrip?path=${encodeURIComponent(m.path)}&count=8&height=48` : null,
          };
          this.mediaBin.push(item);
          if (item.kind === 'audio' || item.hasAudio) this.fetchMediaWaveform(item);
        } else {
          this.mediaBin.push(m);
        }
        if ((m.kind === 'image' || m.kind === 'paint') && m.url) {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.src = m.url;
          img.onload = () => this.requestCompRender();
          this.mediaElements.set(m.id, img);
        }
      }

      this.reconcileClipMediaElements();
      this.selectedClipIds.clear();
      this.playhead = 0;
      this.resizeCompCanvas(false);
      this.renderCompTabs?.();
      this.renderAll();
      this.requestCompRender();
    }

    // ========================================================================
    // 14. Native FFmpeg Hardware Export Engine (Always Full Resolution!)
    // ========================================================================

    async seekVideoDeterministically(video, targetTime) {
      if (!video) return;
      if (video.preload === 'metadata' || video.preload === 'none') {
        video.preload = 'auto';
      }
      if (video.readyState < 1) {
        if (video.networkState === 0 && video.src) {
          try { video.load(); } catch {}
        }
        await new Promise((resolve) => {
          let done = false;
          const fin = () => {
            if (done) return;
            done = true;
            video.removeEventListener('loadedmetadata', fin);
            video.removeEventListener('loadeddata', fin);
            video.removeEventListener('error', fin);
            resolve();
          };
          video.addEventListener('loadedmetadata', fin, { once: true });
          video.addEventListener('loadeddata', fin, { once: true });
          video.addEventListener('error', fin, { once: true });
          setTimeout(fin, 2500);
        });
      }
      if (video.readyState < 1) return;
      const clamped = clamp(targetTime, 0, Math.max(0, (video.duration || 100) - 0.01));
      if (Math.abs(video.currentTime - clamped) < 0.004 && video.readyState >= 2 && !video.seeking) return;
      await new Promise((resolve) => {
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          video.removeEventListener('seeked', finish);
          video.removeEventListener('error', finish);
          resolve();
        };
        video.addEventListener('seeked', finish, { once: true });
        video.addEventListener('error', finish, { once: true });
        try {
          if (Math.abs(video.currentTime - clamped) >= 0.004) video.currentTime = clamped;
          else if (!video.seeking) { finish(); return; }
        } catch { finish(); }
        setTimeout(finish, 1500);
      });
    }

    async seekExportMediaAt(timeSec) {
      const activeEls = new Set();
      const tasks = [];
      const visit = (clipsArr, tracksArr, tSec, depth = 0, parentRev = false) => {
        if (!Array.isArray(clipsArr) || depth > 6) return;
        const fldVis = new Map();
        const hasSolo = Array.isArray(tracksArr) && tracksArr.some((tr) => tr.kind !== 'audio' && tr.kind !== 'folder' && tr.solo);
        for (const tr of (tracksArr || [])) {
          if (tr.kind === 'folder') fldVis.set(tr.id, Boolean(tr.visible));
        }
        for (const clip of clipsArr) {
          if (tSec < clip.start || tSec >= clip.start + clip.duration) continue;
          const trk = tracksArr?.find((tr) => tr.id === clip.trackId);
          if (!trk || !trk.visible) continue;
          if (trk.folderId && fldVis.get(trk.folderId) === false) continue;
          if (hasSolo && !trk.solo && clip.kind !== 'camera' && clip.kind !== 'light' && clip.kind !== 'null') continue;

          if (clip.kind === 'precomp' && clip.preCompId) {
            const pc = clip.preCompId === 'root'
              ? this._rootCompStash
              : (this.preComps || []).find((x) => x.id === clip.preCompId);
            if (pc) {
              const spd = clamp(clip.speed || 1, 0.1, 8.0);
              const localT = clamp(tSec - clip.start, 0, clip.duration);
              const rawNt = (clip.timeRemapEnabled && clip.keyframes?.timeRemap?.length > 0 && typeof this.evalClipKeyframedValue === 'function')
                ? this.evalClipKeyframedValue(clip, 'timeRemap', localT, localT)
                : (clip.reversed
                  ? ((clip.trimIn || 0) + Math.max(0, clip.duration - localT) * spd)
                  : ((clip.trimIn || 0) + localT * spd));
              let nt = clamp(rawNt, 0, Math.max(0.01, pc.comp?.duration || 3600));
              if (pc.comp?.preserveFpsWhenNested && pc.comp?.fps > 0) {
                nt = Math.floor(nt * pc.comp.fps + 1e-4) / pc.comp.fps;
              }
              visit(pc.clips, pc.tracks, nt, depth + 1, Boolean(parentRev) !== Boolean(clip.reversed));
            }
            continue;
          }
          if (clip.kind !== 'video') continue;
          const effRev = Boolean(parentRev) !== Boolean(clip.reversed);
          const speed = clamp(clip.speed || 1, 0.1, 8.0);
          const localT = clamp(tSec - clip.start, 0, clip.duration);
          const maxSrcPre = Math.max(0.05, clip.sourceDuration || 3600);
          const rawSrcPre = clip.freezeFrame
            ? (clip.freezeTime ?? clip.trimIn ?? 0)
            : (clip.reversed
              ? ((clip.trimIn || 0) + Math.max(0, clip.duration - localT) * speed)
              : ((clip.trimIn || 0) + localT * speed));
          const srcPre = clamp(rawSrcPre, 0, Math.max(0, maxSrcPre - 0.02));
          if (effRev && this.chiEngine?.canServeRustReverse?.(clip)) {
            const dims = this.getRenderDims(true);
            tasks.push(this.chiEngine.fetchRustVideoFrame(clip, srcPre, dims.w, dims.h, -1));
            continue;
          }
          const v = this.ensureClipMediaElement(clip, false);
          if (!v) continue;
          activeEls.add(v);
          if (!v.paused) try { v.pause(); } catch {}
          const maxSrc = Math.max(0.05, clip.sourceDuration || (v.duration > 0 && Number.isFinite(v.duration) ? v.duration : 3600));
          const rawSrcT = clip.freezeFrame
            ? (clip.freezeTime ?? clip.trimIn ?? 0)
            : (clip.reversed
              ? ((clip.trimIn || 0) + Math.max(0, clip.duration - localT) * speed)
              : ((clip.trimIn || 0) + localT * speed));
          const srcT = clamp(rawSrcT, 0, Math.max(0, maxSrc - 0.02));
          tasks.push(this.seekVideoDeterministically(v, srcT));
        }
      };
      visit(this.clips, this.tracks, timeSec, 0);
      // Pause inactive video decoders (and recycle them if total decoders exceed PC cap so 4K multi-scene exports never OOM!)
      if (this.clipMediaEls) {
        const prof = this.chiEngine?.specProfile;
        const maxExpDec = Math.max(4, Math.min(prof?.maxHotVideoDecoders || 8, this.chiGraphics?.maxHotVideoDecoders || 8));
        let vidCount = 0;
        for (const el of this.clipMediaEls.values()) {
          if (el && el.tagName === 'VIDEO') vidCount++;
        }
        for (const [cid, el] of this.clipMediaEls.entries()) {
          if (!el || el.tagName !== 'VIDEO' || activeEls.has(el)) continue;
          if (!el.paused) try { el.pause(); } catch {}
          if (vidCount > maxExpDec) {
            try {
              el.removeAttribute('src');
              el.load();
              el._chiPrewarmed = false;
              el._chiPreseekTarget = null;
            } catch {}
            const meta = this.clipSeekMeta?.get(cid);
            if (meta?.lastFrameCanvas) {
              meta.lastFrameCanvas.width = 1;
              meta.lastFrameCanvas.height = 1;
              meta.lastFrameCanvas = null;
            }
            this.clipMediaEls.delete(cid);
            vidCount--;
          }
        }
      }
      if (tasks.length > 0) await Promise.all(tasks);
    }

    collectExportAudioClips(rangeStart, rangeEnd) {
      const specs = [];
      const collect = (clipsArr, tracksArr, rStart, rEnd, outOffset, speedScale, volScale, depth = 0) => {
        if (!Array.isArray(clipsArr) || !Array.isArray(tracksArr) || depth > 6) return;
        const hasSolo = tracksArr.some((t) => t.solo);
        for (const clip of clipsArr) {
          const trk = tracksArr.find((t) => t.id === clip.trackId);
          if (!trk || trk.muted || (hasSolo && !trk.solo)) continue;
          const cStart = Math.max(clip.start, rStart);
          const cEnd = Math.min(clip.start + clip.duration, rEnd);
          if (cEnd <= cStart + 0.01) continue;
          const offsetInClip = cStart - clip.start;
          const clipVol = (clip.volume ?? 1) * volScale;
          if (clipVol <= 0.001) continue;

          if (clip.kind === 'precomp' && clip.preCompId) {
            const pc = clip.preCompId === 'root'
              ? this._rootCompStash
              : (this.preComps || []).find((x) => x.id === clip.preCompId);
            if (pc && !clip.reversed) {
              const spd = clamp(clip.speed || 1, 0.1, 8.0);
              const subStart = (clip.trimIn || 0) + offsetInClip * spd;
              const subEnd = subStart + (cEnd - cStart) * spd;
              collect(pc.clips, pc.tracks, subStart, subEnd, outOffset + (cStart - rStart) / speedScale, speedScale * spd, clipVol, depth + 1);
            }
            continue;
          }
          if (clip.kind !== 'audio' && clip.kind !== 'video') continue;
          if (clip.audioDetached) continue;
          const media = this.mediaBin.find((m) => m.id === clip.mediaId);
          if (!media || !media.path || (!media.hasAudio && clip.kind !== 'audio')) continue;
          const speed = clamp((clip.speed || 1) * speedScale, 0.25, 4);
          specs.push({
            path: media.path,
            start: outOffset + (cStart - rStart) / speedScale,
            trimIn: (clip.trimIn || 0) + offsetInClip * (clip.speed || 1),
            duration: (cEnd - cStart) / speedScale,
            volume: clipVol,
            speed,
            fadeIn: offsetInClip === 0 ? (clip.fadeIn || 0) : 0,
            fadeOut: cEnd >= clip.start + clip.duration - 0.005 ? (clip.fadeOut || 0) : 0,
          });
        }
      };
      collect(this.clips, this.tracks, rangeStart, rangeEnd, 0, 1, 1, 0);
      return specs;
    }

    openExportModal() {
      this.pause();
      const prefH264 = this.systemInfo?.preferredH264 || 'libx264';
      const bg = document.createElement('div');
      bg.className = 'tl-modal-backdrop';
      bg.innerHTML = `
        <div class="tl-modal">
          <div class="tl-modal-header">
            <span>Export Timeline Composition</span>
            <button type="button" id="tl-exp-close" class="tl-btn icon">✕</button>
          </div>
          <div class="tl-modal-body">
            <div class="tl-modal-row">
              <label>Format / Encoder</label>
              <select id="tl-exp-codec" class="tl-select" style="width:230px;">
                <option value="${prefH264}" selected>MP4 H.264 (${prefH264 === 'h264_nvenc' ? 'NVENC GPU' : 'CPU x264'})</option>
                <option value="libx264">MP4 H.264 (CPU High Quality)</option>
                <option value="prores">Apple ProRes 4444 (Alpha .mov)</option>
                <option value="vp9">WebM VP9 (Alpha .webm)</option>
                <option value="png_seq">PNG Image Sequence (RGBA)</option>
                <option value="gif">Animated GIF (256 Palette)</option>
              </select>
            </div>
            <div class="tl-modal-row">
              <label>Resolution</label>
              <span style="color:#ffffff;">${this.comp.width} x ${this.comp.height} @ ${this.comp.fps} fps (Full)</span>
            </div>
            <div class="tl-modal-row">
              <label>Range</label>
              <select id="tl-exp-range" class="tl-select" style="width:230px;">
                <option value="full">Full Composition (0.0s - ${this.comp.duration.toFixed(1)}s)</option>
                <option value="work">Work Area (${this.comp.workIn.toFixed(1)}s - ${this.comp.workOut.toFixed(1)}s)</option>
              </select>
            </div>
            <div class="tl-modal-row">
              <label>Bitrate (Mbps)</label>
              <input id="tl-exp-bitrate" class="tl-input tl-num" type="number" min="2" max="150" value="18">
            </div>
            <div class="tl-modal-row">
              <label>Mix Multi-Track Audio</label>
              <input id="tl-exp-audio" type="checkbox" checked>
            </div>
            <div id="tl-exp-progress-wrap" style="display:none; flex-direction:column; gap:6px; padding-top:4px;">
              <div class="tl-progress-bar"><div class="tl-progress-fill" id="tl-exp-fill"></div></div>
              <div id="tl-exp-status" style="font-size:10px; color:#aaaaaa;">Preparing...</div>
            </div>
          </div>
          <div class="tl-modal-footer">
            <button type="button" id="tl-exp-cancel" class="tl-btn">Cancel</button>
            <button type="button" id="tl-exp-go" class="tl-btn primary">${this.hasNativeBackend ? 'Render via FFmpeg' : 'Render WebM'}</button>
          </div>
        </div>
      `;
      document.body.appendChild(bg);

      const close = () => {
        this._exportCancel = true;
        if (this._activeExportId) {
          fetch(`/api/export/cancel?id=${encodeURIComponent(this._activeExportId)}`, { method: 'POST' }).catch(() => {});
          this._activeExportId = null;
        }
        bg.remove();
      };
      bg.querySelector('#tl-exp-close').onclick = close;
      bg.querySelector('#tl-exp-cancel').onclick = close;

      bg.querySelector('#tl-exp-go').onclick = async () => {
        const codec = bg.querySelector('#tl-exp-codec').value;
        const rangeMode = bg.querySelector('#tl-exp-range').value;
        const bitrate = parseFloat(bg.querySelector('#tl-exp-bitrate').value) || 18;
        const includeAudio = bg.querySelector('#tl-exp-audio').checked;
        const rStart = rangeMode === 'work' ? this.comp.workIn : 0;
        const rEnd = rangeMode === 'work' ? this.comp.workOut : this.comp.duration;

        const extMap = { h264_nvenc: 'mp4', libx264: 'mp4', prores: 'mov', vp9: 'webm', gif: 'gif', png_seq: 'png_seq' };
        const ext = extMap[codec] || 'mp4';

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
          body: JSON.stringify({ defaultName: this.comp.name.replace(/\s+/g, '_'), ext }),
        }).then((r) => r.json());
        if (!pickRes || !pickRes.path) return;

        this._exportCancel = false;
        pWrap.style.display = 'flex';
        goBtn.disabled = true;
        await this.runNativeRustExport({
          outputPath: pickRes.path,
          codec,
          bitrate,
          includeAudio,
          rangeStart: rStart,
          rangeEnd: rEnd,
          onProgress: (pct, msg) => {
            pFill.style.width = `${pct.toFixed(1)}%`;
            pStatus.textContent = msg;
          },
        });
        goBtn.disabled = false;
      };
    }

    async runNativeRustExport({ outputPath, codec, bitrate = 18, includeAudio = true, rangeStart = 0, rangeEnd = null, onProgress = null }) {
      const endSec = rangeEnd !== null ? rangeEnd : this.comp.duration;
      const dur = Math.max(0.1, endSec - rangeStart);
      const fps = this.comp.fps || 30;
      const totalFrames = Math.max(1, Math.ceil(dur * fps));

      let ew = this.comp.width;
      let eh = this.comp.height;
      if (codec !== 'png_seq' && codec !== 'gif') {
        if (ew % 2 === 1) ew -= 1;
        if (eh % 2 === 1) eh -= 1;
      }

      const audioClips = includeAudio ? this.collectExportAudioClips(rangeStart, endSec) : [];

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
          bitrateMbps: bitrate,
          includeAudio,
          audioClips,
        }),
      }).then((r) => r.json());

      if (!startRes || !startRes.sessionId) {
        onProgress?.(0, `Export failed to start: ${startRes?.error || 'unknown error'}`);
        return { ok: false, error: startRes?.error || 'Failed to start export' };
      }

      const sid = startRes.sessionId;
      this._activeExportId = sid;

      const exportCanvas = document.createElement('canvas');
      exportCanvas.width = ew;
      exportCanvas.height = eh;
      const exportCtx = exportCanvas.getContext('2d', { willReadFrequently: true });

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

          this.renderFrameAt(t, true);
          exportCtx.clearRect(0, 0, ew, eh);
          exportCtx.drawImage(this.compCanvas, 0, 0, ew, eh);
          const rgba = exportCtx.getImageData(0, 0, ew, eh).data;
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
          onProgress?.(pct, `Rendering frame ${f + 1}/${totalFrames} (${startRes.encoderUsed}) · ETA ${eta}s`);
        }

        onProgress?.(98, 'Finalizing & muxing audio...');
        const fin = await fetch(`/api/export/finish?id=${encodeURIComponent(sid)}`, { method: 'POST' }).then((r) => r.json());
        this._activeExportId = null;

        if (fin && fin.ok) {
          const mb = (fin.fileSize / (1024 * 1024)).toFixed(2);
          onProgress?.(100, `Done: ${fin.outputPath} (${mb} MB, ${fin.framesWritten} frames)`);
          try { const s = new Audio('/api/chi/export-done-sound'); s.volume = 0.45; s.play().catch(() => {}); } catch {}
        } else {
          onProgress?.(0, `FFmpeg Error: ${fin?.error || 'Unknown failure'}`);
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
        this.resizeCompCanvas(false);
        this.requestCompRender();
      }
    }

    async runBrowserFallbackExport(rStart, rEnd, pFill, pStatus) {
      const fps = this.comp.fps || 30;
      const stream = this.compCanvas.captureStream(fps);
      const chunks = [];
      const rec = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp9' });
      rec.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
      this.pause();
      this.chiEngine?.cancelBackgroundCache?.();
      this._isExporting = true;
      this.invalidatePrecompCache?.();
      rec.start();
      try {
        const totalFrames = Math.max(1, Math.ceil((rEnd - rStart) * fps));
        for (let f = 0; f < totalFrames; f++) {
          const t = rStart + f / fps;
          await this.seekExportMediaAt(t);
          this.renderFrameAt(t, true);
          pFill.style.width = `${(((f + 1) / totalFrames) * 100).toFixed(1)}%`;
          pStatus.textContent = `Recording WebM frame ${f + 1}/${totalFrames}`;
          await new Promise((r) => setTimeout(r, 1000 / fps));
        }
      } finally {
        this._isExporting = false;
      }
      await new Promise((resolve) => { rec.onstop = resolve; rec.stop(); });
      const blob = new Blob(chunks, { type: 'video/webm' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${this.comp.name.replace(/\s+/g, '_')}.webm`;
      a.click();
      pStatus.textContent = 'WebM export downloaded.';
      this.resizeCompCanvas(false);
    }
  }

  if (!window.__grainrad_timeline) {
    window.__grainrad_timeline = new GrainradTimelineStudio();
    window.__chi = window.__grainrad_timeline;
  }
})();
