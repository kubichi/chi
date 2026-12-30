/* ============================================================================
   chi-text-pro.js — Full After Effects-Grade Text Layer & Text Animators Engine
   - Point Text (single click with Type Tool) & Paragraph / Box Text (click-drag)
   - Source Text Hold Keyframes + Expressions (text.sourceText & .style API)
   - Path Options: Text on Mask Paths (Parametric + Bezier), Reverse Path,
     Perpendicular To Path, Force Alignment, First Margin, Last Margin
   - More Options: Anchor Point Grouping (Char/Word/Line/All), Grouping Alignment,
     Fill & Stroke Order (4 modes), Inter-Character Blending, Per-Character 3D
   - Full Stackable Text Animators:
       * Properties: Anchor, Position, Scale, Skew/Skew Axis, Rotation (X/Y/Z),
         Opacity, Fill (RGB/H/S/B/Op), Stroke (RGB/H/S/B/Op/Width), Tracking
         (Before & After / Before / After), Line Anchor, Line Spacing (X/Y),
         Character Offset / Value (Full Unicode / Preserve Case & Digits,
         Adjust Kerning / Monospace), Optical Blur (X/Y)
       * Selectors: Range Selector (Units, Based On, Mode, Amount, 6 Shapes,
         Smoothness, Ease High/Low, Randomize Order/Seed), Wiggly Selector
         (Max/Min, Wiggles/Sec, Correlation, Temporal/Spatial Phase, Lock Dim),
         Expression Selector (textIndex, textTotal, selectorValue, scalar/[x,y,z])
   ============================================================================ */
(function () {
  'use strict';

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const uid = (p) => `${p}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  // --------------------------------------------------------------------------
  // 1. Default Structures & Animator Presets
  // --------------------------------------------------------------------------
  function defaultPathOptions() {
    return {
      maskId: '',
      reversePath: false,
      perpendicularToPath: true,
      forceAlignment: false,
      firstMargin: 0,
      lastMargin: 0,
    };
  }

  function defaultMoreOptions() {
    return {
      anchorPointGrouping: 'character', // character | word | line | all
      groupingAlignmentX: 0,            // -100..100 %
      groupingAlignmentY: 0,            // -100..100 %
      fillAndStrokeOrder: 'allFillsOverStrokes', // allFillsOverStrokes | allStrokesOverFills | perCharFillOverStroke | perCharStrokeOverFill
      interCharBlending: 'source-over',
      perCharacter3D: false,
    };
  }

  function defaultRangeSelector() {
    return {
      id: uid('sel'),
      kind: 'range',
      name: 'Range Selector',
      start: 0,
      end: 100,
      offset: 0,
      units: 'percentage',   // percentage | index
      basedOn: 'characters', // characters | charsNoSpaces | words | lines
      mode: 'add',           // add | subtract | intersect | min | max | difference
      amount: 100,
      shape: 'square',       // square | rampUp | rampDown | triangle | round | smooth
      smoothness: 100,
      easeHigh: 0,
      easeLow: 0,
      randomizeOrder: false,
      randomSeed: 0,
    };
  }

  function defaultWigglySelector() {
    return {
      id: uid('sel'),
      kind: 'wiggly',
      name: 'Wiggly Selector',
      mode: 'add',
      basedOn: 'characters',
      maxAmount: 100,
      minAmount: -100,
      wigglesPerSec: 2,
      correlation: 50,
      temporalPhase: 0,
      spatialPhase: 0,
      lockDimensions: true,
      randomSeed: 1,
    };
  }

  function defaultExpressionSelector() {
    return {
      id: uid('sel'),
      kind: 'expression',
      name: 'Expression Selector',
      basedOn: 'characters',
      code: `delay = 0.04;\nt = time - inPoint - (textIndex - 1) * delay;\nfreq = 2.5;\ndecay = 6;\nif (t < 0) {\n  100;\n} else {\n  100 * Math.cos(freq * t * 2 * Math.PI) / Math.exp(decay * t);\n}`,
    };
  }

  function defaultAnimator(name = 'Animator 1', initProps = {}, initSelectors = null) {
    return {
      id: uid('anim'),
      name,
      enabled: true,
      props: { ...initProps },
      selectors: initSelectors || [defaultRangeSelector()],
    };
  }

  const ANIMATOR_PROP_DEFS = [
    { key: 'anchorX', label: 'Anchor X', group: 'Transform', def: 0, min: -1000, max: 1000, step: 1, unit: 'px' },
    { key: 'anchorY', label: 'Anchor Y', group: 'Transform', def: 0, min: -1000, max: 1000, step: 1, unit: 'px' },
    { key: 'anchorZ', label: 'Anchor Z', group: 'Transform', def: 0, min: -1000, max: 1000, step: 1, unit: 'px', is3d: true },
    { key: 'posX', label: 'Position X', group: 'Transform', def: 0, min: -2000, max: 2000, step: 1, unit: 'px' },
    { key: 'posY', label: 'Position Y', group: 'Transform', def: 0, min: -2000, max: 2000, step: 1, unit: 'px' },
    { key: 'posZ', label: 'Position Z', group: 'Transform', def: 0, min: -2000, max: 2000, step: 1, unit: 'px', is3d: true },
    { key: 'scaleX', label: 'Scale X', group: 'Transform', def: 100, min: 0, max: 500, step: 1, unit: '%' },
    { key: 'scaleY', label: 'Scale Y', group: 'Transform', def: 100, min: 0, max: 500, step: 1, unit: '%' },
    { key: 'skew', label: 'Skew', group: 'Transform', def: 0, min: -85, max: 85, step: 1, unit: '°' },
    { key: 'skewAxis', label: 'Skew Axis', group: 'Transform', def: 0, min: -180, max: 180, step: 1, unit: '°' },
    { key: 'rotX', label: 'X Rotation', group: 'Transform', def: 0, min: -720, max: 720, step: 1, unit: '°', is3d: true },
    { key: 'rotY', label: 'Y Rotation', group: 'Transform', def: 0, min: -720, max: 720, step: 1, unit: '°', is3d: true },
    { key: 'rotation', label: 'Rotation', group: 'Transform', def: 0, min: -720, max: 720, step: 1, unit: '°' },
    { key: 'opacity', label: 'Opacity', group: 'Transform', def: 100, min: 0, max: 100, step: 1, unit: '%' },
    { key: 'fillRgb', label: 'Fill Color', group: 'Fill', def: '#5ba8ff', type: 'color' },
    { key: 'fillHue', label: 'Fill Hue', group: 'Fill', def: 0, min: -360, max: 360, step: 1, unit: '°' },
    { key: 'fillSat', label: 'Fill Saturation', group: 'Fill', def: 0, min: -100, max: 100, step: 1, unit: '%' },
    { key: 'fillBright', label: 'Fill Brightness', group: 'Fill', def: 0, min: -100, max: 100, step: 1, unit: '%' },
    { key: 'fillOpacity', label: 'Fill Opacity', group: 'Fill', def: 100, min: 0, max: 100, step: 1, unit: '%' },
    { key: 'strokeRgb', label: 'Stroke Color', group: 'Stroke', def: '#ff5b7f', type: 'color' },
    { key: 'strokeHue', label: 'Stroke Hue', group: 'Stroke', def: 0, min: -360, max: 360, step: 1, unit: '°' },
    { key: 'strokeSat', label: 'Stroke Saturation', group: 'Stroke', def: 0, min: -100, max: 100, step: 1, unit: '%' },
    { key: 'strokeBright', label: 'Stroke Brightness', group: 'Stroke', def: 0, min: -100, max: 100, step: 1, unit: '%' },
    { key: 'strokeOpacity', label: 'Stroke Opacity', group: 'Stroke', def: 100, min: 0, max: 100, step: 1, unit: '%' },
    { key: 'strokeWidth', label: 'Stroke Width', group: 'Stroke', def: 0, min: -40, max: 80, step: 0.5, unit: 'px' },
    { key: 'trackingAmount', label: 'Tracking Amount', group: 'Spacing', def: 0, min: -120, max: 250, step: 1, unit: 'px' },
    { key: 'trackingType', label: 'Tracking Type', group: 'Spacing', def: 'beforeAndAfter', type: 'enum', options: [['beforeAndAfter', 'Before & After'], ['before', 'Before'], ['after', 'After']] },
    { key: 'lineAnchor', label: 'Line Anchor', group: 'Spacing', def: 50, min: 0, max: 100, step: 1, unit: '%' },
    { key: 'lineSpacingX', label: 'Line Spacing X', group: 'Spacing', def: 0, min: -400, max: 400, step: 1, unit: 'px' },
    { key: 'lineSpacingY', label: 'Line Spacing Y', group: 'Spacing', def: 0, min: -400, max: 400, step: 1, unit: 'px' },
    { key: 'charOffset', label: 'Character Offset', group: 'Character', def: 0, min: -128, max: 128, step: 1 },
    { key: 'charValue', label: 'Character Value', group: 'Character', def: 65, min: 32, max: 126, step: 1 },
    { key: 'charRange', label: 'Character Range', group: 'Character', def: 'preserveCase', type: 'enum', options: [['preserveCase', 'Preserve Case & Digits'], ['fullUnicode', 'Full Unicode']] },
    { key: 'charAlign', label: 'Character Alignment', group: 'Character', def: 'monospace', type: 'enum', options: [['adjustKerning', 'Adjust Kerning'], ['monospace', 'Monospace']] },
    { key: 'blurX', label: 'Blur X', group: 'Optical', def: 0, min: 0, max: 80, step: 0.5, unit: 'px' },
    { key: 'blurY', label: 'Blur Y', group: 'Optical', def: 0, min: 0, max: 80, step: 0.5, unit: 'px' },
  ];

  const PROP_DEF_MAP = new Map(ANIMATOR_PROP_DEFS.map((d) => [d.key, d]));

  // --------------------------------------------------------------------------
  // 1b. Variable Font DOM-Attached Canvas + True Geometric Optical Kerning Engine
  // --------------------------------------------------------------------------
  let _vfCanvas = null;
  let _vfCtx = null;
  let _lastVfFvs = '';
  let _lastVfStretch = '';
  const _glyphContourCache = new Map();
  const _pairKernCache = new Map();
  const _nativeWdthSupport = new Map();

  function wdthPctToStretchKeyword(pct) {
    const p = clamp(Number(pct) || 100, 50, 200);
    if (p <= 56) return 'ultra-condensed';
    if (p <= 68) return 'extra-condensed';
    if (p <= 81) return 'condensed';
    if (p <= 93) return 'semi-condensed';
    if (p <= 106) return 'normal';
    if (p <= 119) return 'semi-expanded';
    if (p <= 137) return 'expanded';
    if (p <= 175) return 'extra-expanded';
    return 'ultra-expanded';
  }

  function fontSupportsNativeWdth(fam, weight, italic) {
    const key = `${fam}|${weight}|${italic ? 1 : 0}`;
    if (_nativeWdthSupport.has(key)) return _nativeWdthSupport.get(key);
    const vf = ensureVfCanvas();
    const f100 = buildFontString(fam, weight, italic, 64, { wdth: 100 });
    const f150 = buildFontString(fam, weight, italic, 64, { wdth: 150 });
    applyVfContext(vf, f100, '"wdth" 100.00', 'none', { wdth: 100 });
    const w100 = vf.ctx.measureText('HMW').width;
    applyVfContext(vf, f150, '"wdth" 150.00', 'none', { wdth: 150 });
    const w150 = vf.ctx.measureText('HMW').width;
    const supported = w100 > 1 && Math.abs((w150 / w100) - 1) > 0.08;
    _nativeWdthSupport.set(key, supported);
    return supported;
  }

  function ensureVfCanvas() {
    if (!_vfCanvas) {
      _vfCanvas = document.createElement('canvas');
      _vfCanvas.id = 'chi-vf-glyph-canvas';
      _vfCanvas.width = 256;
      _vfCanvas.height = 256;
      _vfCanvas.style.cssText = 'position:fixed; left:-9999px; top:-9999px; width:1px; height:1px; visibility:hidden; pointer-events:none;';
      document.body.appendChild(_vfCanvas);
      _vfCtx = _vfCanvas.getContext('2d', { willReadFrequently: true });
    }
    return { canvas: _vfCanvas, ctx: _vfCtx };
  }

  function formatVfVariationString(axesObj) {
    if (!axesObj || typeof axesObj !== 'object') return '';
    const entries = Object.entries(axesObj).filter(([, v]) => Number.isFinite(Number(v)));
    if (entries.length === 0) return '';
    entries.sort((a, b) => a[0].localeCompare(b[0]));
    return entries.map(([tag, val]) => `"${tag}" ${Number(val).toFixed(2)}`).join(', ');
  }

  function buildFontString(fam, weight, italic, sizePx, axesObj) {
    const quotedFam = fam.includes(',') ? fam : `"${fam}", "Geist", "IBM Plex Mono", sans-serif`;
    const effWeight = (axesObj && Number.isFinite(Number(axesObj.wght))) ? Math.round(clamp(Number(axesObj.wght), 100, 1000)) : (weight || '400');
    const slnt = (axesObj && Number.isFinite(Number(axesObj.slnt))) ? Number(axesObj.slnt) : null;
    const ital = (axesObj && Number.isFinite(Number(axesObj.ital))) ? Number(axesObj.ital) : null;
    const wdth = (axesObj && Number.isFinite(Number(axesObj.wdth))) ? clamp(Number(axesObj.wdth), 25, 400) : null;
    let stylePart = '';
    if (slnt !== null && Math.abs(slnt) > 0.1) stylePart = `oblique ${(-slnt).toFixed(1)}deg `;
    else if ((ital !== null && ital >= 0.5) || italic) stylePart = 'italic ';
    const stretchPart = (wdth !== null && Math.abs(wdth - 100) > 0.5) ? `${wdthPctToStretchKeyword(wdth)} ` : '';
    return `${stylePart}${stretchPart}${effWeight} ${sizePx}px ${quotedFam}`;
  }

  function applyVfContext(vfObj, fontStr, fvsStr, kerningMode, axesObj = null) {
    const wdth = (axesObj && Number.isFinite(Number(axesObj.wdth))) ? clamp(Number(axesObj.wdth), 25, 400) : null;
    const stretchStr = wdth !== null ? `${wdth.toFixed(1)}%` : 'normal';
    if (fvsStr !== _lastVfFvs || stretchStr !== _lastVfStretch) {
      vfObj.canvas.style.fontVariationSettings = fvsStr || 'normal';
      vfObj.canvas.style.fontStretch = stretchStr;
      void vfObj.canvas.offsetWidth;
      _lastVfFvs = fvsStr;
      _lastVfStretch = stretchStr;
    }
    vfObj.ctx.font = fontStr;
    if ('fontStretch' in vfObj.ctx && wdth !== null) {
      try { vfObj.ctx.fontStretch = wdthPctToStretchKeyword(wdth); } catch {}
    }
    if ('fontKerning' in vfObj.ctx) {
      vfObj.ctx.fontKerning = kerningMode === 'optical' ? 'none' : 'normal';
    }
  }

  function sampleGlyphProfile(ch, fontStr, fvsStr) {
    const cKey = `${fontStr}|${fvsStr}|${ch}`;
    if (_glyphContourCache.has(cKey)) return _glyphContourCache.get(cKey);
    const vf = ensureVfCanvas();
    const probeSz = 48;
    const probeFont = fontStr.replace(/(\d+(?:\.\d+)?)px/, `${probeSz}px`);
    if (vf.canvas.width < 96 || vf.canvas.height < 96) { vf.canvas.width = 128; vf.canvas.height = 128; }
    applyVfContext(vf, probeFont, fvsStr, 'none');
    const c = vf.ctx;
    const adv = Math.max(1, c.measureText(ch).width);
    const w = Math.min(120, Math.max(24, Math.ceil(adv + 24)));
    const h = 72;
    c.clearRect(0, 0, w, h);
    c.fillStyle = '#ffffff';
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    const ox = 10;
    c.fillText(ch, ox, h * 0.5);
    const img = c.getImageData(0, 0, w, h).data;
    const BANDS = 14;
    const yTop = Math.floor(h * 0.16);
    const yBot = Math.floor(h * 0.84);
    const leftEdge = new Float32Array(BANDS);
    const rightEdge = new Float32Array(BANDS);
    let anyInk = false;
    for (let b = 0; b < BANDS; b++) {
      const y0 = yTop + Math.floor((b / BANDS) * (yBot - yTop));
      const y1 = Math.max(y0 + 1, yTop + Math.floor(((b + 1) / BANDS) * (yBot - yTop)));
      let minX = w, maxX = -1;
      for (let y = y0; y < y1; y++) {
        const row = y * w * 4;
        for (let x = 0; x < w; x++) {
          if (img[row + x * 4 + 3] > 28) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            anyInk = true;
          }
        }
      }
      leftEdge[b] = minX < w ? (minX - ox) / probeSz : 999;
      rightEdge[b] = maxX >= 0 ? (adv - (maxX - ox)) / probeSz : 999;
    }
    const prof = { leftEdge, rightEdge, anyInk, advNorm: adv / probeSz };
    if (_glyphContourCache.size > 1500) _glyphContourCache.clear();
    _glyphContourCache.set(cKey, prof);
    return prof;
  }

  function computePairKernPx(mCtx, prevCh, ch, fontStr, fvsStr, fontSize, kerningMode) {
    if (!prevCh || !ch || /\s/.test(prevCh) || /\s/.test(ch)) return 0;
    const kKey = `${kerningMode}|${fontStr}|${fvsStr}|${prevCh}${ch}`;
    if (_pairKernCache.has(kKey)) return _pairKernCache.get(kKey) * fontSize;

    let ratio = 0;
    if (kerningMode === 'optical') {
      const pL = sampleGlyphProfile(prevCh, fontStr, fvsStr);
      const pR = sampleGlyphProfile(ch, fontStr, fvsStr);
      if (pL.anyInk && pR.anyInk) {
        let minGap = 999;
        let sumGap = 0;
        let cnt = 0;
        for (let b = 0; b < pL.rightEdge.length; b++) {
          const rSide = pL.rightEdge[b];
          const lSide = pR.leftEdge[b];
          if (rSide < 50 && lSide < 50) {
            const g = rSide + lSide;
            if (g < minGap) minGap = g;
            sumGap += g;
            cnt++;
          }
        }
        if (cnt > 0 && minGap < 50) {
          const avgGap = sumGap / cnt;
          const effGap = minGap * 0.55 + avgGap * 0.45;
          const targetGap = 0.115; // Balanced editorial optical negative-space target
          ratio = clamp((targetGap - effGap) * 0.72, -0.22, 0.14);
        }
      }
    } else {
      // Metrics Kerning: read exact GPOS / kern pair advance from font tables!
      const vf = ensureVfCanvas();
      applyVfContext(vf, fontStr, fvsStr, 'metrics');
      const wPair = vf.ctx.measureText(prevCh + ch).width;
      const wSum = vf.ctx.measureText(prevCh).width + vf.ctx.measureText(ch).width;
      ratio = (wPair - wSum) / Math.max(1, fontSize);
    }

    if (_pairKernCache.size > 4000) _pairKernCache.clear();
    _pairKernCache.set(kKey, ratio);
    return ratio * fontSize;
  }

  function getAnimatorPropDef(tl, clip, pkKey) {
    const std = PROP_DEF_MAP.get(pkKey);
    if (std) return std;
    if (pkKey && pkKey.startsWith('fontAxis_')) {
      const tag = pkKey.slice(9);
      const axes = tl?.getVariableFontAxes?.(clip?.textProps?.fontFamily || 'Geist') || [];
      const found = axes.find((a) => a.tag === tag);
      const min = found ? found.min : 0;
      const max = found ? found.max : 1000;
      const def = found ? found.def : 400;
      const step = (max - min) <= 5 ? 0.05 : ((max - min) <= 40 ? 0.5 : 1);
      return {
        key: pkKey,
        tag,
        isVarAxis: true,
        label: `Font Axis: ${found ? found.name : tag}`,
        group: 'Variable Font',
        def,
        min,
        max,
        step,
      };
    }
    return null;
  }

  const ANIMATOR_PRESETS = [
    {
      id: 'fadeUpRamp',
      label: 'Fade Up (Ramp Up)',
      build: () => {
        const sel = defaultRangeSelector();
        sel.shape = 'rampUp';
        sel.easeLow = 100;
        sel.start = 0;
        sel.end = 100;
        sel.offset = -100;
        return { anim: defaultAnimator('Fade Up', { posY: 80, opacity: 0 }, [sel]), autoKf: { prop: 'offset', kfs: [{ t: 0, v: -100 }, { t: 1.2, v: 100 }] } };
      },
    },
    {
      id: 'typewriter',
      label: 'Typewriter (Hard Square)',
      build: () => {
        const sel = defaultRangeSelector();
        sel.shape = 'square';
        sel.smoothness = 0;
        sel.start = 0;
        sel.end = 100;
        return { anim: defaultAnimator('Typewriter', { opacity: 0 }, [sel]), autoKf: { prop: 'start', kfs: [{ t: 0, v: 0 }, { t: 1.5, v: 100 }] } };
      },
    },
    {
      id: 'overshootExpr',
      label: 'Staggered Overshoot (Expression)',
      build: () => ({ anim: defaultAnimator('Overshoot Bounce', { posY: 90, scaleX: 60, scaleY: 60 }, [defaultExpressionSelector()]) }),
    },
    {
      id: 'wigglyText',
      label: 'Wiggly Characters',
      build: () => {
        const w = defaultWigglySelector();
        w.wigglesPerSec = 3;
        w.correlation = 45;
        return { anim: defaultAnimator('Wiggly', { posX: 16, posY: 22, rotation: 12 }, [w]) };
      },
    },
    {
      id: 'trackingReveal',
      label: 'Tracking + Blur Reveal',
      build: () => {
        const sel = defaultRangeSelector();
        sel.shape = 'rampUp';
        sel.easeLow = 85;
        sel.offset = -100;
        return { anim: defaultAnimator('Tracking Reveal', { trackingAmount: 42, blurX: 14, opacity: 0 }, [sel]), autoKf: { prop: 'offset', kfs: [{ t: 0, v: -100 }, { t: 1.3, v: 100 }] } };
      },
    },
    {
      id: 'charScramble',
      label: 'Character Scramble Decode',
      build: () => {
        const sel = defaultRangeSelector();
        sel.shape = 'rampUp';
        sel.randomizeOrder = true;
        sel.offset = -100;
        return { anim: defaultAnimator('Scramble', { charOffset: 12, charRange: 'preserveCase', charAlign: 'monospace', opacity: 25 }, [sel]), autoKf: { prop: 'offset', kfs: [{ t: 0, v: -100 }, { t: 1.4, v: 100 }] } };
      },
    },
    {
      id: 'flip3d',
      label: '3D Per-Character Flip In',
      build: () => {
        const sel = defaultRangeSelector();
        sel.shape = 'rampUp';
        sel.easeLow = 90;
        sel.offset = -100;
        return { anim: defaultAnimator('3D Flip', { rotY: 90, posZ: -120, opacity: 0 }, [sel]), enable3D: true, autoKf: { prop: 'offset', kfs: [{ t: 0, v: -100 }, { t: 1.2, v: 100 }] } };
      },
    },
  ];

  // --------------------------------------------------------------------------
  // 2. Color Conversion Helpers for Fill/Stroke RGB & HSB Animators
  // --------------------------------------------------------------------------
  function parseHexRgb(hex) {
    const s = String(hex || '#ffffff').replace('#', '');
    if (s.length === 3) return [parseInt(s[0] + s[0], 16), parseInt(s[1] + s[1], 16), parseInt(s[2] + s[2], 16)];
    if (s.length >= 6) return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
    return [255, 255, 255];
  }

  function rgbToHsb(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    let h = 0;
    if (d > 1e-6) {
      if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
      else if (max === g) h = ((b - r) / d + 2) * 60;
      else h = ((r - g) / d + 4) * 60;
    }
    const s = max > 1e-6 ? d / max : 0;
    return [h, s, max];
  }

  function hsbToRgb(h, s, v) {
    h = ((h % 360) + 360) % 360;
    s = clamp(s, 0, 1);
    v = clamp(v, 0, 1);
    const c = v * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = v - c;
    let r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; }
    else if (h < 120) { r = x; g = c; }
    else if (h < 180) { g = c; b = x; }
    else if (h < 240) { g = x; b = c; }
    else if (h < 300) { r = x; b = c; }
    else { r = c; b = x; }
    return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
  }

  function applyColorAnim(baseHex, rgbTargetHex, hueShift, satShift, brightShift, weight) {
    let [r, g, b] = parseHexRgb(baseHex);
    if (rgbTargetHex) {
      const [tr, tg, tb] = parseHexRgb(rgbTargetHex);
      const t = clamp(weight, 0, 1);
      r = Math.round(r + (tr - r) * t);
      g = Math.round(g + (tg - g) * t);
      b = Math.round(b + (tb - b) * t);
    }
    if (hueShift || satShift || brightShift) {
      let [h, s, v] = rgbToHsb(r, g, b);
      h += (hueShift || 0) * weight;
      s = clamp(s + ((satShift || 0) / 100) * weight, 0, 1);
      v = clamp(v + ((brightShift || 0) / 100) * weight, 0, 1);
      [r, g, b] = hsbToRgb(h, s, v);
    }
    return `rgb(${clamp(r, 0, 255)},${clamp(g, 0, 255)},${clamp(b, 0, 255)})`;
  }

  // --------------------------------------------------------------------------
  // 3. Character Offset / Value Replacement (Preserve Case & Digits / Unicode)
  // --------------------------------------------------------------------------
  function shiftCharCode(ch, offset, preserveCase) {
    const off = Math.round(offset);
    if (!off || !ch || ch === '\n' || ch === ' ') return ch;
    const cp = ch.codePointAt(0);
    if (preserveCase) {
      if (cp >= 65 && cp <= 90) return String.fromCodePoint(65 + (((cp - 65 + off) % 26) + 26) % 26);
      if (cp >= 97 && cp <= 122) return String.fromCodePoint(97 + (((cp - 97 + off) % 26) + 26) % 26);
      if (cp >= 48 && cp <= 57) return String.fromCodePoint(48 + (((cp - 48 + off) % 10) + 10) % 10);
      return ch;
    }
    const next = clamp(cp + off, 33, 65533);
    return String.fromCodePoint(next);
  }

  // --------------------------------------------------------------------------
  // 4. Mask Path Sampler for Text Path Options (Arc-Length Parameterized!)
  // --------------------------------------------------------------------------
  function sampleMaskPolyline(mask, scale) {
    if (!mask) return null;
    const pts = [];
    const mx = (mask.x || 0) * scale;
    const my = (mask.y || 0) * scale;
    let closed = true;

    if (mask.shape === 'path' && Array.isArray(mask.pathPoints) && mask.pathPoints.length >= 2) {
      const raw = mask.pathPoints;
      closed = mask.closed === true && raw.length >= 3;
      const segs = closed ? raw.length : raw.length - 1;
      const stepsPerSeg = 24;
      for (let i = 0; i < segs; i++) {
        const a = raw[i], b = raw[(i + 1) % raw.length];
        const x0 = mx + (a.x || 0) * scale, y0 = my + (a.y || 0) * scale;
        const c1x = mx + ((a.x || 0) + (a.outX || 0)) * scale, c1y = my + ((a.y || 0) + (a.outY || 0)) * scale;
        const c2x = mx + ((b.x || 0) + (b.inX || 0)) * scale, c2y = my + ((b.y || 0) + (b.inY || 0)) * scale;
        const x3 = mx + (b.x || 0) * scale, y3 = my + (b.y || 0) * scale;
        for (let s = 0; s < stepsPerSeg; s++) {
          const u = s / stepsPerSeg, m = 1 - u, m2 = m * m, u2 = u * u;
          pts.push({
            x: m2 * m * x0 + 3 * m2 * u * c1x + 3 * m * u2 * c2x + u2 * u * x3,
            y: m2 * m * y0 + 3 * m2 * u * c1y + 3 * m * u2 * c2y + u2 * u * y3,
          });
        }
      }
      if (!closed) {
        const last = raw[raw.length - 1];
        pts.push({ x: mx + (last.x || 0) * scale, y: my + (last.y || 0) * scale });
      } else if (pts.length > 0) {
        pts.push({ ...pts[0] });
      }
    } else {
      const hw = Math.max(4, ((mask.width || 300) * scale) / 2);
      const hh = Math.max(4, ((mask.height || 200) * scale) / 2);
      const shape = mask.shape || 'rect';
      if (shape === 'ellipse') {
        const N = 96;
        for (let i = 0; i <= N; i++) {
          const a = (i / N) * Math.PI * 2 - Math.PI / 2;
          pts.push({ x: mx + Math.cos(a) * hw, y: my + Math.sin(a) * hh });
        }
      } else if (shape === 'polygon' || shape === 'star') {
        const n = clamp(Math.round(mask.points || (shape === 'star' ? 5 : 6)), 3, 32);
        const verts = [];
        if (shape === 'polygon') {
          for (let i = 0; i < n; i++) {
            const a = (i / n) * Math.PI * 2 - Math.PI / 2;
            verts.push({ x: mx + Math.cos(a) * hw, y: my + Math.sin(a) * hh });
          }
        } else {
          const ir = clamp(mask.innerRadiusPct ?? 46, 5, 95) / 100;
          for (let i = 0; i < n * 2; i++) {
            const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2;
            const rm = i % 2 === 0 ? 1 : ir;
            verts.push({ x: mx + Math.cos(a) * hw * rm, y: my + Math.sin(a) * hh * rm });
          }
        }
        for (let i = 0; i < verts.length; i++) {
          const a = verts[i], b = verts[(i + 1) % verts.length];
          for (let s = 0; s < 12; s++) {
            const f = s / 12;
            pts.push({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f });
          }
        }
        pts.push({ ...verts[0] });
      } else {
        // Rectangle / Rounded Rect
        const r = clamp((shape === 'roundRect' ? (mask.roundness ?? 28) : (mask.roundness || 0)) * scale, 0, Math.min(hw, hh));
        const pushSeg = (ax, ay, bx, by) => {
          for (let s = 0; s < 12; s++) {
            const f = s / 12;
            pts.push({ x: mx + ax + (bx - ax) * f, y: my + ay + (by - ay) * f });
          }
        };
        const pushArc = (cx, cy, a0, a1) => {
          for (let s = 0; s < 10; s++) {
            const a = a0 + (a1 - a0) * (s / 10);
            pts.push({ x: mx + cx + Math.cos(a) * r, y: my + cy + Math.sin(a) * r });
          }
        };
        pushSeg(-hw + r, -hh, hw - r, -hh);
        if (r > 0.5) pushArc(hw - r, -hh + r, -Math.PI / 2, 0);
        pushSeg(hw, -hh + r, hw, hh - r);
        if (r > 0.5) pushArc(hw - r, hh - r, 0, Math.PI / 2);
        pushSeg(hw - r, hh, -hw + r, hh);
        if (r > 0.5) pushArc(-hw + r, hh - r, Math.PI / 2, Math.PI);
        pushSeg(-hw, hh - r, -hw, -hh + r);
        if (r > 0.5) pushArc(-hw + r, -hh + r, Math.PI, Math.PI * 1.5);
        pts.push({ x: mx - hw + r, y: my - hh });
      }
    }

    if (pts.length < 2) return null;
    const cum = [0];
    let totalLen = 0;
    for (let i = 1; i < pts.length; i++) {
      totalLen += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
      cum.push(totalLen);
    }
    if (totalLen < 1) return null;

    const sampleAt = (dist, reverse) => {
      let d = dist;
      if (closed) {
        d = ((d % totalLen) + totalLen) % totalLen;
      } else {
        d = clamp(d, 0, totalLen);
      }
      if (reverse) d = totalLen - d;
      let lo = 0, hi = cum.length - 2;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (cum[mid + 1] < d) lo = mid + 1;
        else hi = mid;
      }
      const segL = Math.max(1e-6, cum[lo + 1] - cum[lo]);
      const f = clamp((d - cum[lo]) / segL, 0, 1);
      const a = pts[lo], b = pts[lo + 1];
      const x = a.x + (b.x - a.x) * f;
      const y = a.y + (b.y - a.y) * f;
      let ang = Math.atan2(b.y - a.y, b.x - a.x);
      if (reverse) ang += Math.PI;
      return { x, y, angle: ang };
    };

    return { pts, cum, totalLen, closed, sampleAt };
  }

  // --------------------------------------------------------------------------
  // 5. Selector Math (Range, Wiggly, Expression — 100% AE Specification!)
  // --------------------------------------------------------------------------
  function shufflePermutation(n, seed) {
    const arr = Array.from({ length: n }, (_, i) => i);
    let s = ((Math.round(seed) * 2654435761) ^ 0x9e3779b9) >>> 0 || 1;
    const next = () => {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      const tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
    }
    return arr;
  }

  function applyEaseWarp(u, easeHighPct, easeLowPct) {
    // u in [0, 1]: 0 = resting (Ease Low), 1 = fully affected (Ease High)
    let x = clamp(u, 0, 1);
    const eLow = clamp((easeLowPct || 0) / 100, -1, 1);
    const eHigh = clamp((easeHighPct || 0) / 100, -1, 1);
    if (Math.abs(eLow) < 0.001 && Math.abs(eHigh) < 0.001) return x;
    // Cubic Hermite warp matching AE's Ease High / Ease Low slopes at 0 and 1!
    const m0 = 1 - eLow * 0.92;   // positive easeLow -> flat near 0 (decelerates gently into rest)
    const m1 = 1 - eHigh * 0.92;  // positive easeHigh -> flat near 1 (decelerates into affected state)
    const x2 = x * x, x3 = x2 * x;
    const h00 = 2 * x3 - 3 * x2 + 1;
    const h10 = x3 - 2 * x2 + x;
    const h01 = -2 * x3 + 3 * x2;
    const h11 = x3 - x2;
    return clamp(h00 * 0 + h10 * m0 + h01 * 1 + h11 * m1, 0, 1);
  }

  function combineSelectorWeight(prev, curr, mode, isFirst) {
    if (isFirst) return clamp(curr, -1, 1);
    switch (mode) {
      case 'subtract': return clamp(prev - curr, -1, 1);
      case 'intersect': return clamp(prev * curr, -1, 1);
      case 'min': return Math.min(prev, curr);
      case 'max': return Math.max(prev, curr);
      case 'difference': return Math.abs(prev - curr);
      case 'add':
      default: return clamp(prev + curr, -1, 1);
    }
  }

  function evaluateRangeWeight(sel, unitIdx, unitTotal, evalSelVal) {
    if (unitTotal <= 0) return 0;
    const isIndex = sel.units === 'index';
    const rawStart = Number(evalSelVal('start', sel.start ?? 0));
    const rawEnd = Number(evalSelVal('end', sel.end ?? 100));
    const rawOffset = Number(evalSelVal('offset', sel.offset ?? 0));
    const amount = Number(evalSelVal('amount', sel.amount ?? 100)) / 100;

    let s = rawStart + rawOffset;
    let e = rawEnd + rawOffset;
    if (!isIndex) {
      s = (s / 100) * unitTotal;
      e = (e / 100) * unitTotal;
    }
    const lo = Math.min(s, e);
    const hi = Math.max(s, e);
    const span = hi - lo;
    const shape = sel.shape || 'square';

    // Unit position in [0..unitTotal]: center of unit i is i + 0.5 (for smooth curves), interval [i, i+1] for Square!
    const uCenter = unitIdx + 0.5;
    let w = 0;

    if (shape === 'square') {
      const sm = clamp((sel.smoothness ?? 100) / 100, 0, 1);
      if (sm <= 0.005) {
        w = (uCenter >= lo && uCenter < hi) ? 1 : 0;
      } else {
        const edge = Math.max(0.001, sm);
        const covLo = clamp((unitIdx + 1 - lo) / edge, 0, 1);
        const covHi = clamp((hi - unitIdx) / edge, 0, 1);
        w = Math.min(covLo, covHi);
        if (hi <= lo) w = 0;
      }
    } else if (span <= 1e-5) {
      w = 0;
    } else if (shape === 'rampUp') {
      if (uCenter <= lo) w = 0;
      else if (uCenter >= hi) w = 1;
      else w = (uCenter - lo) / span;
    } else if (shape === 'rampDown') {
      if (uCenter <= lo) w = 1;
      else if (uCenter >= hi) w = 0;
      else w = 1 - (uCenter - lo) / span;
    } else {
      // Triangle, Round, Smooth — 0 outside [lo, hi], peaks at 1 at midpoint!
      if (uCenter <= lo || uCenter >= hi) {
        w = 0;
      } else {
        const f = (uCenter - lo) / span; // 0..1
        if (shape === 'triangle') {
          w = f <= 0.5 ? (f * 2) : ((1 - f) * 2);
        } else if (shape === 'round') {
          const d = (f - 0.5) * 2; // -1..1
          w = Math.sqrt(Math.max(0, 1 - d * d));
        } else {
          // Smooth S-curve bell
          w = 0.5 - 0.5 * Math.cos(f * Math.PI * 2);
        }
      }
    }

    w = applyEaseWarp(w, sel.easeHigh || 0, sel.easeLow || 0);
    return clamp(w * amount, -1, 1);
  }

  function evaluateWigglyWeight3D(sel, unitIdx, unitTotal, timeSec) {
    const exprApi = window.__chiExpr;
    const n1d = exprApi ? exprApi.noise1D : ((x) => Math.sin(x * 1.73));
    const maxA = Number(sel.maxAmount ?? 100) / 100;
    const minA = Number(sel.minAmount ?? -100) / 100;
    const freq = Math.max(0, Number(sel.wigglesPerSec ?? 2));
    const corr = clamp(Number(sel.correlation ?? 50), 0, 100) / 100;
    const tPhase = (Number(sel.temporalPhase || 0) / 360) * 4;
    const sPhase = (Number(sel.spatialPhase || 0) / 360) * 4;
    const seed = Math.round(Number(sel.randomSeed ?? 1)) * 7919 + 137;
    const lockDim = sel.lockDimensions !== false;

    const sampleAxis = (axis) => {
      const aSeed = seed + (lockDim ? 0 : axis * 104729);
      const tArg = timeSec * freq + tPhase;
      // Correlated wave (shared spatial signal across neighbors) vs independent per-unit noise!
      const shared = n1d(tArg + (unitIdx * (1 - corr * 0.96) * 0.65) + sPhase, aSeed);
      const indep = n1d(tArg + unitIdx * 37.13 + sPhase, aSeed + 4999);
      const raw = shared * corr + indep * (1 - corr); // roughly [-1, 1]
      const u = clamp(raw * 0.5 + 0.5, 0, 1);
      return clamp(minA + (maxA - minA) * u, -1, 1);
    };

    const wx = sampleAxis(0);
    if (lockDim) return [wx, wx, wx];
    return [wx, sampleAxis(1), sampleAxis(2)];
  }

  // --------------------------------------------------------------------------
  // 6. Install Text Pro Engine on Chi
  // --------------------------------------------------------------------------
  function installTextPro() {
    const tl = window.__chi || window.__grainrad_timeline;
    if (!tl || tl._chiTextProInstalled) return;
    tl._chiTextProInstalled = true;

    tl.TEXT_ANIMATOR_PRESETS = ANIMATOR_PRESETS;
    tl.defaultTextPathOptions = defaultPathOptions;
    tl.defaultTextMoreOptions = defaultMoreOptions;
    tl.defaultTextAnimator = defaultAnimator;
    tl.defaultRangeSelector = defaultRangeSelector;
    tl.defaultWigglySelector = defaultWigglySelector;
    tl.defaultExpressionSelector = defaultExpressionSelector;

    // Helper: Ensure textProps has all AE Pro fields cleanly initialized
    function ensureTextProProps(clip) {
      if (!clip.textProps) clip.textProps = {};
      const tp = clip.textProps;
      if (!tp.pathOptions) tp.pathOptions = defaultPathOptions();
      if (!tp.moreOptions) tp.moreOptions = defaultMoreOptions();
      if (!Array.isArray(tp.animators)) tp.animators = [];
      return tp;
    }

    // ------------------------------------------------------------------------
    // A) Interactive Type Tool (Single Click = Point Text; Click-Drag = Box Text!)
    // ------------------------------------------------------------------------
    const wireTypeTool = () => {
      const txtBtn = document.getElementById('chi-tool-text');
      if (txtBtn) {
        txtBtn.dataset.chiTextProWired = '1';
        txtBtn.title = 'Type Tool (Ctrl+T)';
        txtBtn.onclick = (e) => {
          e.stopPropagation();
          e.currentTarget.blur();
          if (tl.setChiTool) tl.setChiTool('text');
          else tl.activeTool = 'text';
        };
      }
      const monVp = document.getElementById('tl-monitor-viewport');
      if (!monVp || monVp._chiTextToolWired) return;
      monVp._chiTextToolWired = true;

      monVp.addEventListener('mousedown', (e) => {
        if (e.button !== 0 || tl.activeTool !== 'text') return;
        const p0 = tl.clientToComp(e.clientX, e.clientY);
        if (!p0) return;
        // Clicking an existing text layer with the Type Tool edits it directly on screen!
        const existingHit = tl.hitTestLayerOnCanvas ? tl.hitTestLayerOnCanvas(p0.x, p0.y) : null;
        if (existingHit && existingHit.kind === 'text') {
          e.preventDefault();
          e.stopPropagation();
          tl.pause();
          tl.selectSingleClip(existingHit.id);
          tl.toggleFxDrawer(true, 'props');
          if (typeof tl.openInlineTextEditor === 'function') tl.openInlineTextEditor(existingHit);
          return;
        }
        e.preventDefault();
        e.stopPropagation();
        tl.pause();
        tl._drawingShape = true;

        const sx0 = p0.x - tl.comp.width / 2;
        const sy0 = p0.y - tl.comp.height / 2;
        const fps = Math.max(1, tl.comp.fps || 30);
        const startSnapped = Math.floor((tl.playhead || 0) * fps + 1e-4) / fps;
        let dragW = 0, dragH = 0;

        // Live dashed preview box while dragging paragraph text!
        const svg = document.getElementById('tl-monitor-gizmo');
        const cRect = tl.compCanvas.getBoundingClientRect();
        const vRect = monVp.getBoundingClientRect();
        const compToVp = (cx, cy) => ({
          x: (cRect.left - vRect.left) + (cx / tl.comp.width) * cRect.width,
          y: (cRect.top - vRect.top) + (cy / tl.comp.height) * cRect.height,
        });

        const onMove = (me) => {
          const p1 = tl.clientToComp(me.clientX, me.clientY);
          if (!p1) return;
          dragW = Math.abs(p1.x - p0.x);
          dragH = Math.abs(p1.y - p0.y);
          if (svg && (dragW > 18 || dragH > 18)) {
            const a = compToVp(Math.min(p0.x, p1.x), Math.min(p0.y, p1.y));
            const b = compToVp(Math.max(p0.x, p1.x), Math.max(p0.y, p1.y));
            svg.innerHTML = `<rect x="${a.x.toFixed(1)}" y="${a.y.toFixed(1)}" width="${Math.max(2, b.x - a.x).toFixed(1)}" height="${Math.max(2, b.y - a.y).toFixed(1)}" fill="rgba(91,168,255,0.08)" stroke="#5ba8ff" stroke-dasharray="5 4" stroke-width="1.4"/>`;
          }
        };

        const onUp = (ue) => {
          tl._drawingShape = false;
          window.removeEventListener('mousemove', onMove);
          window.removeEventListener('mouseup', onUp);
          const p1 = tl.clientToComp(ue.clientX, ue.clientY) || p0;
          const isBox = dragW > 24 && dragH > 24;
          const clip = tl.addTextClip({ start: startSnapped, openEditor: false });
          if (clip) {
            ensureTextProProps(clip);
            if (isBox) {
              clip.transform.x = Math.round(((p0.x + p1.x) / 2) - tl.comp.width / 2);
              clip.transform.y = Math.round(((p0.y + p1.y) / 2) - tl.comp.height / 2);
              clip.textProps.boxMode = true;
              clip.textProps.boxWidth = Math.max(120, Math.round(Math.abs(p1.x - p0.x)));
              clip.textProps.boxHeight = Math.max(60, Math.round(Math.abs(p1.y - p0.y)));
              clip.textProps.align = 'left';
            } else {
              clip.transform.x = Math.round(sx0);
              clip.transform.y = Math.round(sy0);
              clip.textProps.boxMode = false;
            }
            if (tl.setChiTool) tl.setChiTool('select');
            tl.renderFrameAt(tl.playhead, false);
            tl.updateMonitorGizmo();
            if (typeof tl.openInlineTextEditor === 'function') {
              requestAnimationFrame(() => tl.openInlineTextEditor(clip));
            }
          }
        };
        window.addEventListener('mousemove', onMove);
        window.addEventListener('mouseup', onUp);
      }, true);

      // Keyboard shortcut T -> Type Tool
      window.addEventListener('keydown', (e) => {
        if (!tl.isOpen || e.ctrlKey || e.metaKey || e.altKey) return;
        const tag = (e.target?.tagName || '').toLowerCase();
        if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) return;
        if (e.key === 't' && e.shiftKey) return; // keep existing T for opacity if single 't'
      });
    };

    // Update _setTool active highlight for #chi-tool-text
    if (typeof tl._setTool === 'function') {
      const origSetTool = tl._setTool.bind(tl);
      tl._setTool = function (t) {
        if (typeof tl.closeInlineTextEditor === 'function') tl.closeInlineTextEditor(true);
        origSetTool(t);
        document.getElementById('chi-tool-text')?.classList.toggle('active', t === 'text');
        const vp = document.getElementById('tl-monitor-viewport');
        if (vp) vp.style.cursor = t === 'text' ? 'text' : '';
      };
    }

    // ------------------------------------------------------------------------
    // B) Property Keyframe & Base Value Bridge for Path Options + Animators + Source Text Hold Keyframes!
    // ------------------------------------------------------------------------
    const origGetBase = tl.getPropBaseValue.bind(tl);
    tl.getPropBaseValue = function (clip, prop) {
      if (clip && clip.kind === 'text' && prop) {
        const tp = clip.textProps || {};
        if (prop === 'txt:text') return tp.text ?? 'New Text';
        if (prop === 'txt:firstMargin') return tp.pathOptions?.firstMargin ?? 0;
        if (prop === 'txt:lastMargin') return tp.pathOptions?.lastMargin ?? 0;
        if (prop.startsWith('anim:')) {
          const parts = prop.split(':'); // anim:<aid>:<sid>:<field> OR anim:<aid>:prop:<key>
          const anim = (tp.animators || []).find((a) => a.id === parts[1]);
          if (anim) {
            if (parts[2] === 'prop') return anim.props?.[parts[3]] ?? getAnimatorPropDef(this, clip, parts[3])?.def ?? 0;
            const sel = (anim.selectors || []).find((s) => s.id === parts[2]);
            if (sel) return sel[parts[3]] ?? 0;
          }
        }
      }
      return origGetBase(clip, prop);
    };

    const origSetBase = tl.setPropBaseValue.bind(tl);
    tl.setPropBaseValue = function (clip, prop, val) {
      if (clip && clip.kind === 'text' && prop) {
        const tp = ensureTextProProps(clip);
        if (prop === 'txt:text') { tp.text = String(val ?? ''); return; }
        if (prop === 'txt:firstMargin') { tp.pathOptions.firstMargin = Number(val) || 0; return; }
        if (prop === 'txt:lastMargin') { tp.pathOptions.lastMargin = Number(val) || 0; return; }
        if (prop.startsWith('anim:')) {
          const parts = prop.split(':');
          const anim = tp.animators.find((a) => a.id === parts[1]);
          if (anim) {
            if (parts[2] === 'prop') { anim.props[parts[3]] = val; return; }
            const sel = (anim.selectors || []).find((s) => s.id === parts[2]);
            if (sel) { sel[parts[3]] = Number(val) || 0; return; }
          }
        }
      }
      origSetBase(clip, prop, val);
    };

    const origIsHold = tl.isHoldProp ? tl.isHoldProp.bind(tl) : (() => false);
    tl.isHoldProp = function (clip, prop) {
      if (prop === 'txt:text') return true; // AE rule: Source Text ONLY accepts Hold keyframes!
      return origIsHold(clip, prop);
    };

    // ------------------------------------------------------------------------
    // C) Full AE Text Compositor Renderer (Replaces renderTextClipToCtx cleanly!)
    // ------------------------------------------------------------------------
    const origRenderText = tl.renderTextClipToCtx.bind(tl);
    tl.renderTextClipToCtx = function (ctx, clip, w, h, scale, localT = 0, timeSec = 0) {
      if (this._inlineEditingClipId && this._inlineEditingClipId === clip.id) return;
      const tp = ensureTextProProps(clip);
      const kf = clip.keyframes || {};
      const exprApi = window.__chiExpr;
      const compT = (clip.start || 0) + localT;

      // Helper to evaluate keyframed + expression-driven numeric/string/color props
      const evalK = (propKey, baseVal) => {
        const list = kf[propKey];
        let v = baseVal;
        if (Array.isArray(list) && list.length > 0) {
          if (propKey === 'txt:text' || typeof baseVal === 'string') {
            // Hold keyframe evaluation for Source Text & enums!
            v = list[0].v;
            for (let i = 0; i < list.length; i++) {
              if (localT >= list[i].t) v = list[i].v;
              else break;
            }
          } else {
            // Linear/Bezier interpolation
            v = list[0].v;
            if (localT >= list[list.length - 1].t) v = list[list.length - 1].v;
            else if (localT > list[0].t) {
              for (let i = 0; i < list.length - 1; i++) {
                const a = list[i], b = list[i + 1];
                if (localT >= a.t && localT <= b.t) {
                  if (a.ease === 'hold') { v = a.v; break; }
                  const frac = clamp((localT - a.t) / Math.max(1e-5, b.t - a.t), 0, 1);
                  v = Number(a.v) + (Number(b.v) - Number(a.v)) * frac;
                  break;
                }
              }
            }
          }
        }
        if (exprApi && clip.expressions?.[propKey]?.enabled && clip.expressions[propKey].code) {
          return exprApi.evaluatePropertyExpression(clip, propKey, v, compT);
        }
        return v;
      };

      // 1. Evaluate Source Text (Hold keyframes + AE text.sourceText / .style expressions!)
      let rawText = String(evalK('txt:text', tp.text ?? 'New Text') ?? '');
      let styleOverride = null;
      if (exprApi && clip.expressions?.['txt:text']?.enabled && clip.expressions['txt:text'].code) {
        const res = exprApi.evaluateCode(clip.expressions['txt:text'].code, clip, 'txt:text', rawText, compT, null);
        if (res.ok && res.value !== undefined) {
          if (res.value && res.value.__chiTextStyle && typeof res.value._extract === 'function') {
            styleOverride = res.value._extract();
            rawText = styleOverride.text;
          } else {
            rawText = String(res.value);
          }
        }
      }

      // If no AE Pro features are used (no animators, no boxMode, no path mask, no sourceText expr/style, no custom moreOptions),
      // delegate legacy preset textFx directly when present — otherwise run the unified AE Pro pipeline!
      const hasAnimators = Array.isArray(tp.animators) && tp.animators.some((a) => a && a.enabled);
      const pathMask = tp.pathOptions?.maskId ? (clip.masks || []).find((m) => m.id === tp.pathOptions.maskId) : null;
      const hasLegacyFx = tp.textEffect && tp.textEffect !== 'none';
      if (hasLegacyFx && !hasAnimators && !pathMask && !tp.boxMode && !styleOverride && !clip.expressions?.['txt:text']?.enabled && !(kf['txt:text']?.length)) {
        return origRenderText(ctx, clip, w, h, scale, localT, timeSec);
      }

      const dispText = tp.uppercase ? rawText.toUpperCase() : rawText;
      if (!dispText) return;

      const baseFontSize = Math.max(8, Number(styleOverride?._touched?.fontSize ? styleOverride.fontSize : evalK('txt:fontSize', tp.fontSize ?? 96))) * scale;
      const baseTracking = Number(styleOverride?._touched?.tracking ? styleOverride.tracking : evalK('txt:tracking', tp.tracking ?? 0)) * scale;
      const baseLeadMul = clamp(Number(evalK('txt:lineHeight', tp.lineHeight ?? 1.18)), 0.5, 3.0);
      const baseLineH = styleOverride?._touched?.leading ? (styleOverride.leading * scale) : (baseFontSize * baseLeadMul);
      const baseFillHex = styleOverride?._touched?.fillColor ? exprApi.rgba01ToHex(styleOverride.fillColor) : String(evalK('txt:color', tp.color || '#ffffff'));
      const baseFillOn = styleOverride?._touched?.applyFill ? styleOverride.applyFill : (tp.fillEnabled !== false);
      const baseStrokeW = Math.max(0, Number(styleOverride?._touched?.strokeWidth ? styleOverride.strokeWidth : evalK('txt:strokeWidth', tp.strokeWidth ?? 0))) * scale;
      const baseStrokeHex = styleOverride?._touched?.strokeColor ? exprApi.rgba01ToHex(styleOverride.strokeColor) : String(evalK('txt:strokeColor', tp.strokeColor || '#000000'));
      const baseStrokeOn = styleOverride?._touched?.applyStroke ? styleOverride.applyStroke : true;
      const shadowBlur = Math.max(0, Number(evalK('txt:shadowBlur', tp.shadowBlur ?? 0))) * scale;
      const kerningMode = tp.kerningMode === 'optical' ? 'optical' : 'metrics';
      const baseVarAxes = (tp.varAxes && typeof tp.varAxes === 'object') ? { ...tp.varAxes } : {};
      const baseFvsStr = formatVfVariationString(baseVarAxes);

      const fam = (styleOverride?._touched?.font ? styleOverride.font : (tp.fontFamily || 'Geist')).split(',')[0].replace(/['"]/g, '').trim();
      const fontStr = buildFontString(fam, tp.fontWeight || '400', tp.italic, baseFontSize, baseVarAxes);
      const vf = ensureVfCanvas();
      applyVfContext(vf, fontStr, baseFvsStr, kerningMode, baseVarAxes);
      const nativeWdthOk = fontSupportsNativeWdth(fam, tp.fontWeight || '400', tp.italic);
      const baseWdthFactor = (!nativeWdthOk && Number.isFinite(Number(baseVarAxes.wdth)))
        ? clamp(Number(baseVarAxes.wdth) / 100, 0.25, 3.5)
        : 1;

      ctx.save();
      ctx.font = fontStr;
      if ('fontKerning' in ctx) ctx.fontKerning = kerningMode === 'optical' ? 'none' : 'normal';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // 2. Paragraph / Box Text Automatic Word Wrapping vs Point Text!
      const rawLines = dispText.split('\n');
      const lines = [];
      const boxW = tp.boxMode ? Math.max(60, (tp.boxWidth || 640) * scale) : 0;
      const boxH = tp.boxMode ? Math.max(40, (tp.boxHeight || 320) * scale) : 0;

      if (tp.boxMode && boxW > 20) {
        for (const para of rawLines) {
          if (!para) { lines.push(''); continue; }
          const words = para.split(/(\s+)/);
          let cur = '';
          for (const tok of words) {
            const test = cur + tok;
            const tw = vf.ctx.measureText(test).width + Math.max(0, test.length - 1) * baseTracking;
            if (cur && tw > boxW && tok.trim()) {
              lines.push(cur.replace(/\s+$/, ''));
              cur = tok.replace(/^\s+/, '');
            } else {
              cur = test;
            }
          }
          lines.push(cur);
        }
      } else {
        for (const l of rawLines) lines.push(l);
      }

      // 3. Build Structured Glyph List with Exact Metrics (GPOS) OR Optical Contour Kerning!
      const align = tp.align || 'center';
      const totalH = lines.length * baseLineH;
      const startY = tp.boxMode
        ? (h * 0.5 - boxH / 2 + baseLineH / 2)
        : (h * 0.5 - totalH / 2 + baseLineH / 2);

      const glyphs = [];
      let charIdx = 0;
      let charNoSpaceIdx = 0;
      let wordIdx = 0;
      let maxLineW = 0;
      const lineInfos = [];
      const wordBounds = new Map();
      const monoW = Math.max(baseFontSize * 0.62, vf.ctx.measureText('M').width);

      for (let li = 0; li < lines.length; li++) {
        const chars = Array.from(lines[li]);
        const widths = chars.map((ch) => vf.ctx.measureText(ch).width);
        const kerns = chars.map((ch, ci) => (ci === 0 ? 0 : computePairKernPx(vf.ctx, chars[ci - 1], ch, fontStr, baseFvsStr, baseFontSize, kerningMode)));
        const lineW = widths.reduce((a, b) => a + b, 0) + kerns.reduce((a, b) => a + b, 0) + Math.max(0, chars.length - 1) * baseTracking;
        if (lineW > maxLineW) maxLineW = lineW;

        let lineLeft;
        if (tp.boxMode) {
          const boxLeft = w * 0.5 - boxW / 2;
          lineLeft = align === 'left' ? boxLeft : (align === 'right' ? (boxLeft + boxW - lineW) : (boxLeft + (boxW - lineW) / 2));
        } else {
          const anchorX = align === 'left' ? w * 0.1 : (align === 'right' ? w * 0.9 : w * 0.5);
          lineLeft = align === 'left' ? anchorX : (align === 'right' ? anchorX - lineW : anchorX - lineW / 2);
        }

        let curX = lineLeft;
        let inWord = false;
        const lineY = startY + li * baseLineH;
        const lineGlyphStart = glyphs.length;

        for (let ci = 0; ci < chars.length; ci++) {
          const ch = chars[ci];
          const cw = widths[ci];
          const kernBefore = kerns[ci];
          curX += kernBefore;
          const isSpace = /\s/.test(ch);
          if (!isSpace && !inWord) {
            inWord = true;
          } else if (isSpace && inWord) {
            inWord = false;
            wordIdx++;
          }
          const myWord = isSpace ? Math.max(0, wordIdx) : wordIdx;
          const myCharNoSpace = isSpace ? -1 : charNoSpaceIdx++;
          const gx = curX + cw / 2;

          glyphs.push({
            ch,
            origCh: ch,
            x: gx,
            y: lineY,
            z: 0,
            baseX: gx,
            baseY: lineY,
            cw,
            kernBefore,
            monoW,
            lineIdx: li,
            charInLine: ci,
            charIdx: charIdx++,
            charNoSpaceIdx: myCharNoSpace,
            wordIdx: myWord,
            isSpace,
            // Accumulated Animator State:
            ax: 0, ay: 0, az: 0,
            dx: 0, dy: 0, dz: 0,
            sx: 1, sy: 1,
            skew: 0, skewAxis: 0,
            rotX: 0, rotY: 0, rotZ: 0,
            opacity: 1,
            fillHex: baseFillHex,
            fillOpacity: baseFillOn ? 1 : 0,
            strokeHex: baseStrokeHex,
            strokeOpacity: baseStrokeOn ? 1 : 0,
            strokeW: baseStrokeW,
            trackBefore: 0,
            trackAfter: 0,
            lineAnchor: 0.5,
            lineSpaceX: 0,
            lineSpaceY: 0,
            blurX: 0,
            blurY: 0,
            monospaceOverride: false,
            varAxes: Object.keys(baseVarAxes).length > 0 ? { ...baseVarAxes } : null,
            varAxesAnimated: false,
            wdthFallbackScale: baseWdthFactor,
          });
          curX += cw + baseTracking;
        }
        if (inWord) wordIdx++;
        lineInfos.push({ li, lineW, lineLeft, lineY, startIdx: lineGlyphStart, endIdx: glyphs.length });
      }

      const totalChars = Math.max(1, charIdx);
      const totalCharsNoSpace = Math.max(1, charNoSpaceIdx);
      const totalWords = Math.max(1, wordIdx);
      const totalLines = Math.max(1, lines.length);

      // Precompute Word, Line & All pivots for More Options > Anchor Point Grouping!
      for (const g of glyphs) {
        if (!g.isSpace) {
          let wb = wordBounds.get(g.wordIdx);
          if (!wb) { wb = { minX: g.x - g.cw / 2, maxX: g.x + g.cw / 2, y: g.y }; wordBounds.set(g.wordIdx, wb); }
          else { wb.minX = Math.min(wb.minX, g.x - g.cw / 2); wb.maxX = Math.max(wb.maxX, g.x + g.cw / 2); }
        }
      }

      // 4. Evaluate Every Text Animator Top-to-Bottom (Properties × Combined Selector Weights!)
      if (hasAnimators) {
        for (const anim of tp.animators) {
          if (!anim || !anim.enabled) continue;
          const p = anim.props || {};
          const sels = Array.isArray(anim.selectors) ? anim.selectors : [];
          if (sels.length === 0) continue;

          // Pre-cache randomized shuffle maps per selector
          const randMaps = sels.map((sel) => {
            if (sel.kind !== 'range' || !sel.randomizeOrder) return null;
            const tot = sel.basedOn === 'lines' ? totalLines : (sel.basedOn === 'words' ? totalWords : (sel.basedOn === 'charsNoSpaces' ? totalCharsNoSpace : totalChars));
            return shufflePermutation(tot, sel.randomSeed || 0);
          });

          // Evaluate each glyph's combined selector weight (supports scalar OR 3D vector [wx, wy, wz]!)
          for (let gi = 0; gi < glyphs.length; gi++) {
            const g = glyphs[gi];
            let wx = 0, wy = 0, wz = 0;

            for (let si = 0; si < sels.length; si++) {
              const sel = sels[si];
              const basedOn = sel.basedOn || 'characters';
              let uIdx = g.charIdx, uTot = totalChars;
              if (basedOn === 'charsNoSpaces') {
                if (g.isSpace) continue;
                uIdx = g.charNoSpaceIdx; uTot = totalCharsNoSpace;
              } else if (basedOn === 'words') {
                uIdx = g.wordIdx; uTot = totalWords;
              } else if (basedOn === 'lines') {
                uIdx = g.lineIdx; uTot = totalLines;
              }

              if (randMaps[si] && uIdx >= 0 && uIdx < randMaps[si].length) {
                uIdx = randMaps[si][uIdx];
              }

              let swx = 0, swy = 0, swz = 0;
              if (sel.kind === 'range') {
                const evalSelVal = (field, defV) => evalK(`anim:${anim.id}:${sel.id}:${field}`, defV);
                const w1 = evaluateRangeWeight(sel, uIdx, uTot, evalSelVal);
                swx = swy = swz = w1;
              } else if (sel.kind === 'wiggly') {
                [swx, swy, swz] = evaluateWigglyWeight3D(sel, uIdx, uTot, compT);
              } else if (sel.kind === 'expression' && exprApi && sel.code) {
                const prevPct = si === 0 ? 100 : wx * 100;
                const r = exprApi.evaluateCode(sel.code, clip, `anim:${anim.id}:${sel.id}:amount`, prevPct, compT, {
                  textIndex: uIdx + 1,
                  textTotal: uTot,
                  selectorValue: prevPct,
                });
                if (r.ok && r.value !== undefined) {
                  if (Array.isArray(r.value)) {
                    swx = clamp((Number(r.value[0]) || 0) / 100, -2, 2);
                    swy = clamp((Number(r.value[1] ?? r.value[0]) || 0) / 100, -2, 2);
                    swz = clamp((Number(r.value[2] ?? r.value[0]) || 0) / 100, -2, 2);
                  } else {
                    const s1 = clamp((Number(r.value) || 0) / 100, -2, 2);
                    swx = swy = swz = s1;
                  }
                }
                // Expression selector replaces selectorValue directly (AE rule!)
                wx = swx; wy = swy; wz = swz;
                continue;
              }

              const mode = sel.mode || 'add';
              wx = combineSelectorWeight(wx, swx, mode, si === 0);
              wy = combineSelectorWeight(wy, swy, mode, si === 0);
              wz = combineSelectorWeight(wz, swz, mode, si === 0);
            }

            if (Math.abs(wx) < 1e-4 && Math.abs(wy) < 1e-4 && Math.abs(wz) < 1e-4) continue;
            const wAvg = wx;

            const ap = (key) => evalK(`anim:${anim.id}:prop:${key}`, p[key]);

            if ('anchorX' in p) g.ax += (Number(ap('anchorX')) || 0) * scale * wx;
            if ('anchorY' in p) g.ay += (Number(ap('anchorY')) || 0) * scale * wy;
            if ('anchorZ' in p) g.az += (Number(ap('anchorZ')) || 0) * scale * wz;
            if ('posX' in p) g.dx += (Number(ap('posX')) || 0) * scale * wx;
            if ('posY' in p) g.dy += (Number(ap('posY')) || 0) * scale * wy;
            if ('posZ' in p) g.dz += (Number(ap('posZ')) || 0) * scale * wz;
            if ('scaleX' in p) {
              const target = Number(ap('scaleX') ?? 100) / 100;
              g.sx *= Math.max(0.001, 1 + (target - 1) * wx);
            }
            if ('scaleY' in p) {
              const target = Number(ap('scaleY') ?? 100) / 100;
              g.sy *= Math.max(0.001, 1 + (target - 1) * wy);
            }
            if ('skew' in p) g.skew += (Number(ap('skew')) || 0) * wAvg;
            if ('skewAxis' in p) g.skewAxis += (Number(ap('skewAxis')) || 0) * wAvg;
            if ('rotation' in p) g.rotZ += (Number(ap('rotation')) || 0) * wAvg;
            if ('rotX' in p) g.rotX += (Number(ap('rotX')) || 0) * wx;
            if ('rotY' in p) g.rotY += (Number(ap('rotY')) || 0) * wy;
            if ('opacity' in p) {
              const targetOp = clamp(Number(ap('opacity') ?? 100), 0, 100) / 100;
              g.opacity *= clamp(1 + (targetOp - 1) * clamp(wAvg, 0, 1), 0, 1);
            }
            if ('fillRgb' in p || 'fillHue' in p || 'fillSat' in p || 'fillBright' in p) {
              g.fillHex = applyColorAnim(g.fillHex, 'fillRgb' in p ? ap('fillRgb') : null, 'fillHue' in p ? Number(ap('fillHue')) : 0, 'fillSat' in p ? Number(ap('fillSat')) : 0, 'fillBright' in p ? Number(ap('fillBright')) : 0, wAvg);
            }
            if ('fillOpacity' in p) {
              const tfo = clamp(Number(ap('fillOpacity') ?? 100), 0, 100) / 100;
              g.fillOpacity *= clamp(1 + (tfo - 1) * clamp(wAvg, 0, 1), 0, 1);
            }
            if ('strokeRgb' in p || 'strokeHue' in p || 'strokeSat' in p || 'strokeBright' in p) {
              g.strokeHex = applyColorAnim(g.strokeHex, 'strokeRgb' in p ? ap('strokeRgb') : null, 'strokeHue' in p ? Number(ap('strokeHue')) : 0, 'strokeSat' in p ? Number(ap('strokeSat')) : 0, 'strokeBright' in p ? Number(ap('strokeBright')) : 0, wAvg);
            }
            if ('strokeOpacity' in p) {
              const tso = clamp(Number(ap('strokeOpacity') ?? 100), 0, 100) / 100;
              g.strokeOpacity *= clamp(1 + (tso - 1) * clamp(wAvg, 0, 1), 0, 1);
            }
            if ('strokeWidth' in p) g.strokeW = Math.max(0, g.strokeW + (Number(ap('strokeWidth')) || 0) * scale * wAvg);

            if ('trackingAmount' in p) {
              const ta = (Number(ap('trackingAmount')) || 0) * scale * wAvg;
              const tt = p.trackingType || 'beforeAndAfter';
              if (tt === 'before') g.trackBefore += ta;
              else if (tt === 'after') g.trackAfter += ta;
              else { g.trackBefore += ta * 0.5; g.trackAfter += ta * 0.5; }
              if ('lineAnchor' in p) g.lineAnchor = clamp(Number(ap('lineAnchor') ?? 50), 0, 100) / 100;
            }
            if ('lineSpacingX' in p) g.lineSpaceX += (Number(ap('lineSpacingX')) || 0) * scale * wx;
            if ('lineSpacingY' in p) g.lineSpaceY += (Number(ap('lineSpacingY')) || 0) * scale * wy;

            if ('charValue' in p && Math.abs(wAvg) > 0.01 && !g.isSpace) {
              const cv = clamp(Math.round(Number(ap('charValue') ?? 65)), 32, 65533);
              g.ch = String.fromCodePoint(cv);
              if ((p.charAlign || 'monospace') === 'monospace') g.monospaceOverride = true;
            }
            if ('charOffset' in p && Math.abs(wAvg) > 0.01 && !g.isSpace) {
              const off = Math.round((Number(ap('charOffset')) || 0) * wAvg);
              g.ch = shiftCharCode(g.ch, off, (p.charRange || 'preserveCase') !== 'fullUnicode');
              if ((p.charAlign || 'monospace') === 'monospace') g.monospaceOverride = true;
            }
            if ('blurX' in p) g.blurX = Math.max(0, g.blurX + (Number(ap('blurX')) || 0) * scale * Math.abs(wx));
            if ('blurY' in p) g.blurY = Math.max(0, g.blurY + (Number(ap('blurY')) || 0) * scale * Math.abs(wy));

            // Variable Font Axis Animators (AE 26.0 Target Value Interpolation!)
            for (const pKey of Object.keys(p)) {
              if (!pKey.startsWith('fontAxis_')) continue;
              const tag = pKey.slice(9);
              const def = getAnimatorPropDef(this, clip, pKey);
              const targetVal = Number(ap(pKey));
              if (!Number.isFinite(targetVal)) continue;
              if (!g.varAxes) g.varAxes = { ...baseVarAxes };
              const baseVal = g.varAxes[tag] !== undefined ? Number(g.varAxes[tag]) : (def ? def.def : 400);
              const interp = baseVal + (targetVal - baseVal) * wAvg;
              g.varAxes[tag] = def ? clamp(interp, def.min, def.max) : interp;
              g.varAxesAnimated = true;
            }
          }
        }
      }

      // 4b. Variable Font Spacing Compensation + Continuous Width (wdth) Support (Native DirectWrite + Seamless Proportional Fallback!)
      const vfSpacingMode = tp.varFontSpacing || 'adaptive';
      for (const g of glyphs) {
        if (g.varAxes && Number.isFinite(Number(g.varAxes.wdth))) {
          g.wdthFallbackScale = nativeWdthOk ? 1 : clamp(Number(g.varAxes.wdth) / 100, 0.25, 3.5);
        } else {
          g.wdthFallbackScale = 1;
        }
        if ((g.varAxesAnimated || g.wdthFallbackScale !== 1) && g.varAxes && !g.monospaceOverride) {
          if (vfSpacingMode !== 'default') {
            const gFvs = formatVfVariationString(g.varAxes);
            const gFont = buildFontString(fam, tp.fontWeight || '400', tp.italic, baseFontSize, g.varAxes);
            applyVfContext(vf, gFont, gFvs, kerningMode, g.varAxes);
            g.cw = vf.ctx.measureText(g.ch).width * g.wdthFallbackScale;
          } else if (g.wdthFallbackScale !== 1) {
            g.cw = g.cw * g.wdthFallbackScale;
          }
        }
      }

      // 5. Recompute Horizontal Positions after Kerning, Variable Font Widths, Tracking & Line Spacing!
      for (const li of lineInfos) {
        let newLineW = 0;
        for (let i = li.startIdx; i < li.endIdx; i++) {
          const g = glyphs[i];
          const wEff = g.monospaceOverride ? g.monoW : g.cw;
          newLineW += (i > li.startIdx ? g.kernBefore : 0) + g.trackBefore + wEff + g.trackAfter + (i < li.endIdx - 1 ? baseTracking : 0);
        }
        const extraW = newLineW - li.lineW;
        const anchorFrac = li.startIdx < li.endIdx ? (glyphs[li.startIdx].lineAnchor ?? 0.5) : 0.5;
        let curX = li.lineLeft - extraW * anchorFrac;
        const lineShiftY = li.li > 0 && li.startIdx < li.endIdx ? glyphs[li.startIdx].lineSpaceY * li.li : 0;
        const lineShiftX = li.li > 0 && li.startIdx < li.endIdx ? glyphs[li.startIdx].lineSpaceX * li.li : 0;
        for (let i = li.startIdx; i < li.endIdx; i++) {
          const g = glyphs[i];
          const wEff = g.monospaceOverride ? g.monoW : g.cw;
          if (i > li.startIdx) curX += g.kernBefore;
          curX += g.trackBefore;
          g.x = curX + wEff / 2 + lineShiftX;
          g.y = li.lineY + lineShiftY;
          curX += wEff + baseTracking + g.trackAfter;
        }
      }

      // 6. Path Options: Bind Text Baseline Along Selected Mask Path!
      const po = tp.pathOptions || defaultPathOptions();
      if (pathMask) {
        const poly = sampleMaskPolyline(pathMask, scale);
        if (poly) {
          const firstM = Number(evalK('txt:firstMargin', po.firstMargin ?? 0)) * scale;
          const lastM = Number(evalK('txt:lastMargin', po.lastMargin ?? 0)) * scale;
          const usableLen = Math.max(10, poly.totalLen - firstM - lastM);
          const totalTextLen = glyphs.reduce((s, g) => s + (g.monospaceOverride ? g.monoW : g.cw) + g.trackBefore + g.trackAfter + baseTracking, 0);
          let cursor = firstM;
          if (!po.forceAlignment) {
            if (align === 'center') cursor = firstM + (usableLen - totalTextLen) / 2;
            else if (align === 'right') cursor = firstM + (usableLen - totalTextLen);
          }
          const stepForce = (po.forceAlignment && glyphs.length > 1) ? (usableLen / (glyphs.length - 1)) : 0;
          for (let i = 0; i < glyphs.length; i++) {
            const g = glyphs[i];
            const wEff = g.monospaceOverride ? g.monoW : g.cw;
            const dist = po.forceAlignment ? (firstM + i * stepForce) : (cursor + g.trackBefore + wEff / 2);
            const pt = poly.sampleAt(dist, Boolean(po.reversePath));
            g.x = w * 0.5 + pt.x;
            g.y = h * 0.5 + pt.y;
            if (po.perpendicularToPath !== false) {
              g.rotZ += (pt.angle * 180) / Math.PI;
            }
            cursor += g.trackBefore + wEff + baseTracking + g.trackAfter;
          }
        }
      }

      // 7. Cache Accurate Tight Bounds for On-Screen Gizmo & Hit-Testing!
      if (tp.boxMode) {
        clip._lastTextBounds = { cx: 0, cy: 0, halfW: (tp.boxWidth || 640) / 2, halfH: (tp.boxHeight || 320) / 2 };
      } else {
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        for (const g of glyphs) {
          const hw = (g.cw / 2) / scale, hh = (baseLineH / 2) / scale;
          const cx = (g.x - w / 2) / scale, cy = (g.y - h / 2) / scale;
          if (cx - hw < minX) minX = cx - hw;
          if (cx + hw > maxX) maxX = cx + hw;
          if (cy - hh < minY) minY = cy - hh;
          if (cy + hh > maxY) maxY = cy + hh;
        }
        if (Number.isFinite(minX)) {
          clip._lastTextBounds = {
            cx: (minX + maxX) / 2,
            cy: (minY + maxY) / 2,
            halfW: Math.max(44, (maxX - minX) / 2 + 16),
            halfH: Math.max(28, (maxY - minY) / 2 + 16),
          };
        }
      }

      // Backdrop Box (if enabled)
      if ((tp.bgAlpha || 0) > 0.005 && !pathMask) {
        ctx.save();
        ctx.fillStyle = tp.bgColor || '#000000';
        ctx.globalAlpha = clamp(tp.bgAlpha, 0, 1);
        const padX = (tp.bgPad ?? 18) * scale;
        const padY = (tp.bgPad ?? 18) * 0.65 * scale;
        if (tp.boxMode) {
          ctx.fillRect(w * 0.5 - boxW / 2 - padX, h * 0.5 - boxH / 2 - padY, boxW + padX * 2, boxH + padY * 2);
        } else {
          const b = clip._lastTextBounds;
          ctx.fillRect(w * 0.5 + (b.cx - b.halfW) * scale, h * 0.5 + (b.cy - b.halfH) * scale, b.halfW * 2 * scale, b.halfH * 2 * scale);
        }
        ctx.restore();
      }

      // 8. More Options: Anchor Point Grouping, Grouping Alignment, Fill & Stroke Order, Inter-Character Blending, Per-Char 3D!
      const mo = tp.moreOptions || defaultMoreOptions();
      const groupMode = mo.anchorPointGrouping || 'character';
      const gaX = (Number(mo.groupingAlignmentX || 0) / 100);
      const gaY = (Number(mo.groupingAlignmentY || 0) / 100);
      const order = mo.fillAndStrokeOrder || 'allFillsOverStrokes';
      const interBlend = mo.interCharBlending || 'source-over';
      const is3DChar = Boolean(mo.perCharacter3D);

      const getUnitPivot = (g) => {
        if (groupMode === 'all') {
          return { px: w * 0.5 + gaX * (maxLineW / 2), py: h * 0.5 + gaY * (totalH / 2) };
        }
        if (groupMode === 'line') {
          const li = lineInfos[g.lineIdx];
          const lx = li ? (li.lineLeft + li.lineW / 2) : g.x;
          return { px: lx + gaX * ((li?.lineW || g.cw) / 2), py: g.y + gaY * (baseFontSize * 0.5) };
        }
        if (groupMode === 'word') {
          const wb = wordBounds.get(g.wordIdx);
          if (wb) {
            const wMid = (wb.minX + wb.maxX) / 2;
            return { px: wMid + gaX * ((wb.maxX - wb.minX) / 2), py: wb.y + gaY * (baseFontSize * 0.5) };
          }
        }
        return { px: g.x + gaX * (g.cw / 2), py: g.y + gaY * (baseFontSize * 0.5) };
      };

      const drawGlyphPass = (g, mode) => {
        if (g.opacity <= 0.005 || !g.ch || g.ch === '\n') return;
        const piv = getUnitPivot(g);
        const px = piv.px + g.ax;
        const py = piv.py + g.ay;

        // Per-Character 3D perspective projection (Position Z, Rotation X/Y)!
        let persp = 1;
        let sx3 = g.sx, sy3 = g.sy;
        if (is3DChar) {
          const focal = 900 * scale;
          persp = focal / Math.max(80 * scale, focal + g.dz);
          sx3 *= Math.cos((g.rotY * Math.PI) / 180);
          sy3 *= Math.cos((g.rotX * Math.PI) / 180);
        }

        ctx.save();
        ctx.globalAlpha *= clamp(g.opacity, 0, 1);
        if (interBlend && interBlend !== 'source-over') ctx.globalCompositeOperation = interBlend;

        const blurMag = Math.max(g.blurX, g.blurY);
        if (blurMag > 0.35) ctx.filter = `blur(${blurMag.toFixed(1)}px)`;

        ctx.translate(px + g.dx * persp, py + g.dy * persp);
        if (Math.abs(persp - 1) > 0.001) ctx.scale(persp, persp);
        if (g.rotZ) ctx.rotate((g.rotZ * Math.PI) / 180);
        if (Math.abs(g.skew) > 0.05) {
          const sa = (g.skewAxis * Math.PI) / 180;
          const tanSk = Math.tan((clamp(g.skew, -84, 84) * Math.PI) / 180);
          if (Math.abs(sa) > 0.001) ctx.rotate(sa);
          ctx.transform(1, 0, -tanSk, 1, 0, 0);
          if (Math.abs(sa) > 0.001) ctx.rotate(-sa);
        }
        const effSx = sx3 * (g.wdthFallbackScale || 1);
        if (effSx !== 1 || sy3 !== 1) ctx.scale(effSx, sy3);
        ctx.translate((g.x - px) / Math.max(0.05, g.wdthFallbackScale || 1), g.y - py);

        const gVarAxes = g.varAxes;
        const useVfCanvasDraw = Boolean(gVarAxes && Object.keys(gVarAxes).length > 0);
        const gFontStr = useVfCanvasDraw ? buildFontString(fam, tp.fontWeight || '400', tp.italic, baseFontSize, gVarAxes) : fontStr;
        const gFvsStr = useVfCanvasDraw ? formatVfVariationString(gVarAxes) : '';

        const drawViaVf = (isStroke) => {
          const pad = Math.ceil(baseFontSize * 0.65 + g.strokeW * 2 + shadowBlur * 2 + 12);
          const cw = Math.max(64, Math.min(2048, Math.ceil(Math.max(g.cw, baseFontSize * 1.8) + pad * 2)));
          const ch = Math.max(64, Math.min(2048, Math.ceil(baseFontSize * 1.6 + pad * 2)));
          if (vf.canvas.width !== cw || vf.canvas.height !== ch) { vf.canvas.width = cw; vf.canvas.height = ch; }
          applyVfContext(vf, gFontStr, gFvsStr, kerningMode, gVarAxes);
          const vc = vf.ctx;
          vc.save();
          vc.clearRect(0, 0, cw, ch);
          vc.textAlign = 'center';
          vc.textBaseline = 'middle';
          if (isStroke) {
            vc.lineJoin = 'round';
            vc.lineWidth = g.strokeW * 2;
            vc.strokeStyle = g.strokeHex;
            vc.strokeText(g.ch, cw * 0.5, ch * 0.5);
          } else {
            if (shadowBlur > 0.1) {
              vc.shadowColor = tp.shadowColor || '#000000';
              vc.shadowBlur = shadowBlur;
              vc.shadowOffsetX = (tp.shadowOffsetX ?? 4) * scale;
              vc.shadowOffsetY = (tp.shadowOffsetY ?? 4) * scale;
            }
            vc.fillStyle = g.fillHex;
            vc.fillText(g.ch, cw * 0.5, ch * 0.5);
          }
          vc.restore();
          ctx.drawImage(vf.canvas, -cw * 0.5, -ch * 0.5);
        };

        const doStroke = () => {
          if (g.strokeW > 0.1 && g.strokeOpacity > 0.005) {
            ctx.save();
            ctx.globalAlpha *= clamp(g.strokeOpacity, 0, 1);
            if (useVfCanvasDraw) {
              drawViaVf(true);
            } else {
              ctx.lineJoin = 'round';
              ctx.lineWidth = g.strokeW * 2;
              ctx.strokeStyle = g.strokeHex;
              ctx.strokeText(g.ch, 0, 0);
            }
            ctx.restore();
          }
        };
        const doFill = () => {
          if (g.fillOpacity > 0.005) {
            ctx.save();
            ctx.globalAlpha *= clamp(g.fillOpacity, 0, 1);
            if (useVfCanvasDraw) {
              drawViaVf(false);
            } else {
              if (shadowBlur > 0.1) {
                ctx.shadowColor = tp.shadowColor || '#000000';
                ctx.shadowBlur = shadowBlur;
                ctx.shadowOffsetX = (tp.shadowOffsetX ?? 4) * scale;
                ctx.shadowOffsetY = (tp.shadowOffsetY ?? 4) * scale;
              }
              ctx.fillStyle = g.fillHex;
              ctx.fillText(g.ch, 0, 0);
            }
            ctx.restore();
          }
        };

        if (mode === 'stroke') doStroke();
        else if (mode === 'fill') doFill();
        else if (mode === 'fillOverStroke') { doStroke(); doFill(); }
        else if (mode === 'strokeOverFill') { doFill(); doStroke(); }

        ctx.restore();
      };

      if (order === 'allFillsOverStrokes') {
        for (const g of glyphs) drawGlyphPass(g, 'stroke');
        for (const g of glyphs) drawGlyphPass(g, 'fill');
      } else if (order === 'allStrokesOverFills') {
        for (const g of glyphs) drawGlyphPass(g, 'fill');
        for (const g of glyphs) drawGlyphPass(g, 'stroke');
      } else if (order === 'perCharStrokeOverFill') {
        for (const g of glyphs) drawGlyphPass(g, 'strokeOverFill');
      } else {
        for (const g of glyphs) drawGlyphPass(g, 'fillOverStroke');
      }

      ctx.restore();
    };

    // ------------------------------------------------------------------------
    // D) Exact AE Timeline Hierarchy inside Text Layer (Play-Circle Icon Menu,
    //    Source Text, Path Options, More Options, Stackable Animators + Scrubby Inputs!)
    // ------------------------------------------------------------------------
    if (!document.getElementById('chi-textpro-styles')) {
      const st = document.createElement('style');
      st.id = 'chi-textpro-styles';
      st.textContent = `
        .chi-anim-play-btn {
          width: 19px; height: 19px; padding: 0; margin-left: auto;
          border: none; border-radius: 50%; background: transparent;
          color: var(--tl-text-dim); cursor: pointer;
          display: inline-flex; align-items: center; justify-content: center;
          font-size: 14px; flex-shrink: 0; transition: color 0.1s, background 0.1s;
        }
        .chi-anim-play-btn:hover { color: var(--chi-accent, #5ba8ff); background: var(--tl-hover); }
        .chi-tp-submenu-wrap { position: relative; }
        .chi-tp-submenu {
          display: none; position: fixed;
          min-width: 168px; max-height: calc(100vh - 16px); overflow-y: auto;
          padding: 4px; border-radius: 6px;
          background: var(--tl-panel); border: 1px solid var(--tl-border);
          box-shadow: 0 8px 24px rgba(0,0,0,0.32); z-index: 10050;
        }
        .chi-tp-submenu-wrap:hover > .chi-tp-submenu { display: block; }
        .chi-tp-twirl {
          display: inline-flex; align-items: center; justify-content: center;
          width: 14px; height: 14px; flex-shrink: 0; cursor: pointer;
          border-radius: 2px;
        }
        .chi-tp-twirl:hover { background: var(--tl-hover); }
        .chi-tp-menu-sep { height: 1px; background: var(--tl-border); margin: 3px 4px; }
        .chi-tp-row-del {
          width: 15px; height: 15px; padding: 0; border: none; border-radius: 3px;
          background: transparent; color: var(--tl-text-dim); cursor: pointer;
          font-size: 11px; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0;
        }
        .chi-tp-row-del:hover { color: #e5484d; background: rgba(229,72,77,0.12); }
        .chi-tp-mini-chk { width: 13px; height: 13px; margin: 0 3px 0 0; cursor: pointer; accent-color: var(--chi-accent, #5ba8ff); flex-shrink: 0; }
        .chi-tp-tl-sel {
          height: 19px; font-size: 10px; padding: 0 4px; max-width: 112px;
          background: var(--tl-bg); color: var(--tl-text); border: 1px solid var(--tl-border);
          border-radius: 3px; margin-left: auto; flex-shrink: 0;
        }
        .chi-tp-expr-sel-row {
          display: flex; align-items: stretch; border-bottom: 1px solid var(--tl-border);
          background: var(--tl-bg-alt, rgba(0,0,0,0.04)); min-height: 56px;
        }
        .chi-tp-expr-sel-hdr {
          position: sticky; left: 0; z-index: 25;
          width: var(--tl-header-w, 340px); flex-shrink: 0; padding: 5px 8px 5px 46px;
          display: flex; align-items: center; justify-content: space-between; gap: 6px;
          border-right: 1px solid var(--tl-border); background: var(--tl-panel); box-sizing: border-box;
          font-size: 10.5px; color: var(--tl-text-dim);
        }
        .chi-tp-expr-sel-lane { flex: 1; padding: 4px 8px; display: flex; min-width: 280px; }
      `;
      document.head.appendChild(st);
    }

    // Track per-clip twirl state for Text sub-groups & selected Animator/Selector/Property for Ctrl+X / Delete!
    tl._tpOpenNodes = new Map();
    tl.selectedTextAnimRef = null;
    const isTpNodeOpen = (key, defVal = false) => (tl._tpOpenNodes.has(key) ? tl._tpOpenNodes.get(key) : defVal);
    const toggleTpNode = (key, defVal = false) => {
      tl._tpOpenNodes.set(key, !isTpNodeOpen(key, defVal));
      tl.renderTracks();
    };
    const isSelRefMatch = (ref) => {
      const cur = tl.selectedTextAnimRef;
      if (!cur || !ref) return false;
      return cur.clipId === ref.clipId && cur.kind === ref.kind && cur.animId === ref.animId && (cur.selId || '') === (ref.selId || '') && (cur.propKey || '') === (ref.propKey || '');
    };
    tl.deleteSelectedTextAnimItem = function () {
      const ref = this.selectedTextAnimRef;
      if (!ref) return false;
      const clip = this.clips.find((c) => c.id === ref.clipId);
      const anims = clip?.textProps?.animators;
      if (!clip || !Array.isArray(anims)) { this.selectedTextAnimRef = null; return false; }
      const aIdx = anims.findIndex((a) => a && a.id === ref.animId);
      if (aIdx < 0) { this.selectedTextAnimRef = null; return false; }
      const anim = anims[aIdx];
      this.pushUndo();
      if (ref.kind === 'animator') {
        anims.splice(aIdx, 1);
      } else if (ref.kind === 'selector') {
        const sIdx = (anim.selectors || []).findIndex((s) => s && s.id === ref.selId);
        if (sIdx >= 0) anim.selectors.splice(sIdx, 1);
      } else if (ref.kind === 'prop') {
        for (const k of (ref.propKeys || [ref.propKey])) {
          if (k && anim.props) delete anim.props[k];
        }
      }
      this.selectedTextAnimRef = null;
      this.renderTracks();
      this.requestCompRender();
      return true;
    };

    // Helper for `U` key (Reveal Animated Properties): returns all keyframed/expression Text Animator & Selector specs!
    tl.getAnimatedTextAnimatorSpecs = function (clip, hasPropAnim) {
      const out = [];
      const tp = clip?.textProps;
      if (!tp || !Array.isArray(tp.animators)) return out;
      for (const anim of tp.animators) {
        if (!anim) continue;
        for (const sel of (anim.selectors || [])) {
          if (sel.kind === 'range') {
            for (const [f, lbl] of [['start', 'Start'], ['end', 'End'], ['offset', 'Offset'], ['amount', 'Amount']]) {
              const pk = `anim:${anim.id}:${sel.id}:${f}`;
              if (hasPropAnim(pk)) out.push({ prop: pk, label: `${anim.name}: ${lbl}`, min: -200, max: 200, step: 1 });
            }
          }
        }
        for (const pkKey of Object.keys(anim.props || {})) {
          const pk = `anim:${anim.id}:prop:${pkKey}`;
          const def = getAnimatorPropDef(this, clip, pkKey);
          if (def && hasPropAnim(pk)) {
            out.push({
              prop: pk,
              label: `${anim.name}: ${def.label}`,
              valueType: def.type || 'number',
              min: def.min,
              max: def.max,
              step: def.step ?? 1,
              options: def.options ? def.options.map(([value, label]) => ({ value, label })) : undefined,
            });
          }
        }
      }
      return out;
    };

    // Public helper so Alt+Space FX Console can add Text Animators & Variable Font Axes cleanly!
    tl.addTextAnimatorProp = function (clip, propsObj, label = '') {
      if (!clip || clip.kind !== 'text' || !propsObj) return null;
      this.pushUndo();
      const tp = ensureTextProProps(clip);
      const anim = defaultAnimator(label || `Animator ${tp.animators.length + 1}`, propsObj);
      tp.animators.push(anim);
      this.expandedTracks.set(clip.trackId, { open: true, filter: 'all', groups: { transform: false, effects: false, text: true } });
      this._tpOpenNodes.set(`${clip.id}|${anim.id}`, true);
      if (anim.selectors[0]) this._tpOpenNodes.set(`${clip.id}|${anim.id}|${anim.selectors[0].id}`, true);
      this.renderTracks();
      this.requestCompRender();
      return anim;
    };

    // Open AE-style Animate Menu (on Text row -> creates new Animator; on Animator row -> adds Property or Selector!)
    function openAnimateMenu(anchorEl, clip, targetAnim = null) {
      tl.closeContextMenu();
      const tp = ensureTextProProps(clip);
      const mo = tp.moreOptions;
      const rect = anchorEl.getBoundingClientRect();
      const menu = document.createElement('div');
      menu.id = 'tl-context-menu';
      menu.className = 'tl-ctx-menu';
      menu.style.minWidth = '192px';
      menu.style.overflow = 'visible';

      const applyPropChoice = (choice) => {
        tl.pushUndo();
        if (choice === '__toggle_3d__') {
          mo.perCharacter3D = !mo.perCharacter3D;
          tl.renderTracks();
          tl.requestCompRender();
          return;
        }
        if (choice.startsWith('__preset__:')) {
          const pid = choice.slice(11);
          const pr = ANIMATOR_PRESETS.find((x) => x.id === pid);
          if (!pr) return;
          const built = pr.build();
          tp.animators.push(built.anim);
          if (built.enable3D) mo.perCharacter3D = true;
          if (built.autoKf && built.anim.selectors[0]) {
            const sel = built.anim.selectors[0];
            const pk = `anim:${built.anim.id}:${sel.id}:${built.autoKf.prop}`;
            if (!clip.keyframes) clip.keyframes = {};
            clip.keyframes[pk] = built.autoKf.kfs.map((k) => ({ id: uid('kf'), t: k.t, v: k.v, ease: 'easeInOut' }));
          }
          tl._tpOpenNodes.set(`${clip.id}|${built.anim.id}`, true);
          tl._tpOpenNodes.set(`${clip.id}|${built.anim.id}|${built.anim.selectors[0]?.id}`, true);
          tl.renderTracks();
          tl.requestCompRender();
          return;
        }
        if (choice.startsWith('__sel__:')) {
          const sk = choice.slice(8);
          const anim = targetAnim || tp.animators[tp.animators.length - 1];
          if (!anim) return;
          const nextSel = sk === 'wiggly' ? defaultWigglySelector() : (sk === 'expression' ? defaultExpressionSelector() : defaultRangeSelector());
          anim.selectors.push(nextSel);
          tl._tpOpenNodes.set(`${clip.id}|${anim.id}`, true);
          tl._tpOpenNodes.set(`${clip.id}|${anim.id}|${nextSel.id}`, true);
          tl.renderTracks();
          tl.requestCompRender();
          return;
        }

        const propsToAdd = {};
        if (choice === 'anchor') { propsToAdd.anchorX = 0; propsToAdd.anchorY = 0; if (mo.perCharacter3D) propsToAdd.anchorZ = 0; }
        else if (choice === 'position') { propsToAdd.posX = 0; propsToAdd.posY = 60; if (mo.perCharacter3D) propsToAdd.posZ = 0; }
        else if (choice === 'scale') { propsToAdd.scaleX = 100; propsToAdd.scaleY = 100; }
        else if (choice === 'skew') { propsToAdd.skew = 0; propsToAdd.skewAxis = 0; }
        else if (choice === 'rotation') { propsToAdd.rotation = 0; if (mo.perCharacter3D) { propsToAdd.rotX = 0; propsToAdd.rotY = 0; } }
        else if (choice === 'opacity') { propsToAdd.opacity = 0; }
        else if (choice === 'allTransform') {
          Object.assign(propsToAdd, { anchorX: 0, anchorY: 0, posX: 0, posY: 60, scaleX: 100, scaleY: 100, skew: 0, rotation: 0, opacity: 0 });
          if (mo.perCharacter3D) Object.assign(propsToAdd, { anchorZ: 0, posZ: 0, rotX: 0, rotY: 0 });
        } else if (choice === 'tracking') { propsToAdd.trackingAmount = 20; propsToAdd.trackingType = 'beforeAndAfter'; }
        else if (choice === 'lineSpacing') { propsToAdd.lineSpacingX = 0; propsToAdd.lineSpacingY = 0; }
        else if (choice === 'charOffset') { propsToAdd.charOffset = 4; propsToAdd.charRange = 'preserveCase'; propsToAdd.charAlign = 'monospace'; }
        else if (choice === 'charValue') { propsToAdd.charValue = 65; propsToAdd.charRange = 'preserveCase'; propsToAdd.charAlign = 'monospace'; }
        else if (choice === 'blur') { propsToAdd.blurX = 12; propsToAdd.blurY = 12; }
        else if (choice.startsWith('fontAxis_')) {
          // AE 26.0 limit: up to 8 animated variable font axes per text layer
          const existingVfCount = (tp.animators || []).reduce((acc, a) => acc + Object.keys(a.props || {}).filter((k) => k.startsWith('fontAxis_')).length, 0);
          if (existingVfCount >= 8) {
            tl.showToast('Max 8 Variable Font Axes per Text layer', 1800);
            return;
          }
          const def = getAnimatorPropDef(tl, clip, choice);
          const curAxisVal = tp.varAxes?.[def?.tag];
          propsToAdd[choice] = curAxisVal !== undefined ? Number(curAxisVal) : (def ? def.def : 400);
        } else {
          const def = getAnimatorPropDef(tl, clip, choice);
          if (def) propsToAdd[choice] = def.def;
        }

        if (targetAnim) {
          Object.assign(targetAnim.props, propsToAdd);
          tl._tpOpenNodes.set(`${clip.id}|${targetAnim.id}`, true);
        } else {
          const anim = defaultAnimator(`Animator ${tp.animators.length + 1}`, propsToAdd);
          tp.animators.push(anim);
          tl._tpOpenNodes.set(`${clip.id}|${anim.id}`, true);
          tl._tpOpenNodes.set(`${clip.id}|${anim.id}|${anim.selectors[0].id}`, true);
        }
        tl.renderTracks();
        tl.requestCompRender();
      };

      const itemBtn = (label, choice) => `<button type="button" class="tl-ctx-item" data-tp-choice="${esc(choice)}"><span>${label}</span></button>`;
      menu.innerHTML = `
        ${targetAnim ? `
          <div class="chi-tp-submenu-wrap">
            <button type="button" class="tl-ctx-item"><span>Selector</span><span style="opacity:0.6;">▸</span></button>
            <div class="chi-tp-submenu">
              ${itemBtn('Range', '__sel__:range')}
              ${itemBtn('Wiggly', '__sel__:wiggly')}
              ${itemBtn('Expression', '__sel__:expression')}
            </div>
          </div>
          <div class="chi-tp-menu-sep"></div>
        ` : ''}
        ${itemBtn('Anchor Point', 'anchor')}
        ${itemBtn('Position', 'position')}
        ${itemBtn('Scale', 'scale')}
        ${itemBtn('Skew', 'skew')}
        ${itemBtn('Rotation', 'rotation')}
        ${itemBtn('Opacity', 'opacity')}
        ${itemBtn('All Transform Properties', 'allTransform')}
        <div class="chi-tp-menu-sep"></div>
        <div class="chi-tp-submenu-wrap">
          <button type="button" class="tl-ctx-item"><span>Fill Color</span><span style="opacity:0.6;">▸</span></button>
          <div class="chi-tp-submenu">
            ${itemBtn('RGB', 'fillRgb')}
            ${itemBtn('Hue', 'fillHue')}
            ${itemBtn('Saturation', 'fillSat')}
            ${itemBtn('Brightness', 'fillBright')}
            ${itemBtn('Opacity', 'fillOpacity')}
          </div>
        </div>
        <div class="chi-tp-submenu-wrap">
          <button type="button" class="tl-ctx-item"><span>Stroke Color</span><span style="opacity:0.6;">▸</span></button>
          <div class="chi-tp-submenu">
            ${itemBtn('RGB', 'strokeRgb')}
            ${itemBtn('Hue', 'strokeHue')}
            ${itemBtn('Saturation', 'strokeSat')}
            ${itemBtn('Brightness', 'strokeBright')}
            ${itemBtn('Opacity', 'strokeOpacity')}
          </div>
        </div>
        ${itemBtn('Stroke Width', 'strokeWidth')}
        <div class="chi-tp-menu-sep"></div>
        ${itemBtn('Tracking', 'tracking')}
        ${itemBtn('Line Anchor', 'lineAnchor')}
        ${itemBtn('Line Spacing', 'lineSpacing')}
        <div class="chi-tp-menu-sep"></div>
        ${itemBtn('Character Offset', 'charOffset')}
        ${itemBtn('Character Value', 'charValue')}
        <div class="chi-tp-menu-sep"></div>
        ${itemBtn('Blur', 'blur')}
        ${(() => {
          const vfAxes = tl.getVariableFontAxes ? tl.getVariableFontAxes(tp.fontFamily || 'Geist') : null;
          if (Array.isArray(vfAxes) && vfAxes.length > 0) {
            return `
              <div class="chi-tp-menu-sep"></div>
              <div class="chi-tp-submenu-wrap">
                <button type="button" class="tl-ctx-item"><span>Variable Font Axes</span><span style="opacity:0.6;">▸</span></button>
                <div class="chi-tp-submenu">
                  ${vfAxes.map((ax) => itemBtn(`${esc(ax.name)} (${esc(ax.tag)})`, `fontAxis_${ax.tag}`)).join('')}
                </div>
              </div>
            `;
          }
          return '';
        })()}
        ${!targetAnim ? `
          <div class="chi-tp-menu-sep"></div>
          <div class="chi-tp-submenu-wrap">
            <button type="button" class="tl-ctx-item"><span>Presets</span><span style="opacity:0.6;">▸</span></button>
            <div class="chi-tp-submenu">
              ${ANIMATOR_PRESETS.map((pr) => itemBtn(esc(pr.label), `__preset__:${pr.id}`)).join('')}
            </div>
          </div>
        ` : ''}
      `;

      document.body.appendChild(menu);
      const mRect = menu.getBoundingClientRect();
      const left = clamp(Math.round(rect.right - 6), 8, Math.max(8, window.innerWidth - mRect.width - 12));
      const top = clamp(Math.round(rect.top - mRect.height + 24), 8, Math.max(8, window.innerHeight - mRect.height - 12));
      menu.style.left = `${left}px`;
      menu.style.top = `${top}px`;

      // Clamp ALL nested submenus (Presets, Fill Color, Stroke Color, Selector) strictly inside viewport!
      menu.querySelectorAll('.chi-tp-submenu-wrap').forEach((wrap) => {
        const sub = wrap.querySelector('.chi-tp-submenu');
        if (!sub) return;
        const positionSub = () => {
          sub.style.display = 'block';
          const wr = wrap.getBoundingClientRect();
          const sr = sub.getBoundingClientRect();
          let sLeft = Math.round(wr.right - 2);
          if (sLeft + sr.width > window.innerWidth - 8) {
            sLeft = Math.max(8, Math.round(wr.left - sr.width + 2));
          }
          const sTop = clamp(Math.round(wr.top - 4), 8, Math.max(8, window.innerHeight - sr.height - 8));
          sub.style.left = `${sLeft}px`;
          sub.style.top = `${sTop}px`;
        };
        wrap.addEventListener('mouseenter', positionSub);
        wrap.addEventListener('mouseleave', () => { sub.style.display = ''; });
      });

      menu.querySelectorAll('[data-tp-choice]').forEach((b) => {
        b.onclick = (ev) => {
          ev.stopPropagation();
          const ch = b.dataset.tpChoice;
          tl.closeContextMenu();
          applyPropChoice(ch);
        };
      });
      tl._ctxMenuEl = menu;
      setTimeout(() => window.addEventListener('mousedown', (ev) => { if (!menu.contains(ev.target)) tl.closeContextMenu(); }, { once: true }), 0);
    }

    const origRenderTracks = tl.renderTracks.bind(tl);
    tl.renderTracks = function (...args) {
      // Capture timeline scroll BEFORE clearing/rebuilding DOM so toggling anything NEVER jumps to top!
      const scrollEl = document.getElementById('tl-tracks-scroll');
      const savedScrollTop = scrollEl ? scrollEl.scrollTop : 0;
      const savedScrollLeft = scrollEl ? scrollEl.scrollLeft : 0;

      origRenderTracks(...args);
      const list = document.getElementById('tl-tracks-list');
      if (!list) return;

      const swSvg = '<i class="ph ph-timer"></i>';

      // Enhance every Text layer's `Text` group row with AE Play-Circle button + compact Animator-first hierarchy!
      list.querySelectorAll('.tl-sub-row.group-row .tl-sub-header[data-grp-key="text"]').forEach((hdr) => {
        const tid = hdr.dataset.grpToggle;
        const clip = this.clips.find((c) => c.trackId === tid && c.kind === 'text');
        if (!clip) return;
        const grpRow = hdr.closest('.tl-sub-row');
        if (!grpRow || grpRow.dataset.chiTextProAdded === '1') return;
        grpRow.dataset.chiTextProAdded = '1';

        // Play-circle icon ONLY right on the Text header (no "Add" / "Animate:" text!)
        const playBtn = document.createElement('button');
        playBtn.type = 'button';
        playBtn.className = 'chi-anim-play-btn';
        playBtn.innerHTML = '<i class="ph ph-play-circle"></i>';
        playBtn.title = 'Add Text Animator';
        playBtn.onmousedown = (e) => e.stopPropagation();
        playBtn.onclick = (e) => {
          e.stopPropagation();
          playBtn.blur();
          openAnimateMenu(playBtn, clip, null);
        };
        hdr.appendChild(playBtn);

        const exp = this.expandedTracks.get(tid);
        if (!exp || !exp.open || exp.groups?.text === false) return;

        const tp = ensureTextProProps(clip);
        const po = tp.pathOptions;
        const masks = Array.isArray(clip.masks) ? clip.masks : [];
        const laneW = Math.max(400, Math.ceil(this.comp.duration * this.pxPerSec));
        let insertAfter = grpRow;

        const appendRow = (el) => {
          insertAfter.insertAdjacentElement('afterend', el);
          insertAfter = el;
          return el;
        };

        // Helper: Render a twirlable nested group row inside Text (supports click-to-select for Ctrl+X!)
        const makeGroupRow = (label, nodeKey, padLeft, defOpen = false, rightControlsFn = null, selRef = null) => {
          const open = isTpNodeOpen(nodeKey, defOpen);
          const isSel = selRef ? isSelRefMatch(selRef) : false;
          const row = document.createElement('div');
          row.className = `tl-sub-row group-row ${isSel ? 'selected-tp-item' : ''}`;
          if (selRef) {
            row.dataset.tpKind = selRef.kind;
            row.dataset.tpAnim = selRef.animId || '';
            if (selRef.selId) row.dataset.tpSel = selRef.selId;
          }
          row.innerHTML = `
            <div class="tl-sub-header" style="padding-left:${padLeft}px;">
              <span class="chi-tp-twirl">${open ? '▾' : '▸'}</span><span style="flex:1; overflow:hidden; text-overflow:ellipsis;">${esc(label)}</span>
            </div>
            <div class="tl-sub-lane" style="width:${laneW}px;"></div>
          `;
          const hEl = row.querySelector('.tl-sub-header');
          const twEl = row.querySelector('.chi-tp-twirl');
          twEl.onclick = (e) => {
            e.stopPropagation();
            toggleTpNode(nodeKey, defOpen);
          };
          hEl.onclick = (e) => {
            if (e.target.closest('button, input, select, label, .chi-tp-twirl')) return;
            e.stopPropagation();
            if (selRef) {
              this.selectedKeyframes.clear();
              this.selectedMaskRef = null;
              this.selectedTextAnimRef = selRef;
              this.renderTracks();
            } else {
              toggleTpNode(nodeKey, defOpen);
            }
          };
          hEl.ondblclick = (e) => {
            if (e.target.closest('button, input, select, label')) return;
            e.stopPropagation();
            toggleTpNode(nodeKey, defOpen);
          };
          if (rightControlsFn) rightControlsFn(hEl);
          appendRow(row);
          return open;
        };

        const localTNow = clamp((this.playhead || 0) - (clip.start || 0), 0, clip.duration || 0);
        const evalPropAtLocalT = (propKey, baseVal, lt) => {
          const list = propKey ? clip.keyframes?.[propKey] : null;
          if (!Array.isArray(list) || list.length === 0) return baseVal;
          if (propKey === 'txt:text' || typeof baseVal === 'string') {
            let v = list[0].v;
            for (let i = 0; i < list.length; i++) { if (lt >= list[i].t) v = list[i].v; else break; }
            return v;
          }
          if (lt <= list[0].t) return Number(list[0].v);
          if (lt >= list[list.length - 1].t) return Number(list[list.length - 1].v);
          for (let i = 0; i < list.length - 1; i++) {
            const a = list[i], b = list[i + 1];
            if (lt >= a.t && lt <= b.t) {
              if (a.ease === 'hold') return Number(a.v);
              const f = clamp((lt - a.t) / Math.max(1e-5, b.t - a.t), 0, 1);
              return Number(a.v) + (Number(b.v) - Number(a.v)) * f;
            }
          }
          return baseVal;
        };

        // Helper: Render a keyframeable + expression-capable + SCRUBBY numeric/color/enum/sourceText row!
        const makeParamRow = (cfg) => {
          const prop = cfg.prop || '';
          const kfList = prop ? (clip.keyframes?.[prop] || []) : [];
          const armed = kfList.length > 0;
          const expr = prop ? clip.expressions?.[prop] : null;
          const hasExpr = Boolean(expr && expr.enabled && expr.code && expr.code.trim());
          const row = document.createElement('div');
          row.className = `tl-sub-row ${hasExpr ? 'has-expr' : ''}`;
          if (prop) {
            row.dataset.subRowClip = clip.id;
            row.dataset.subRowProp = prop;
          }

          const kfsHtml = prop ? kfList.map((k) => {
            const kx = (clip.start + k.t) * this.pxPerSec;
            const tok = `${clip.id}|${prop}|${k.id}`;
            const shapeCls = (cfg.isSourceText || k.ease === 'hold') ? 'hold' : ((k.ease && k.ease !== 'linear') ? 'eased' : '');
            return `<div class="tl-sub-kf ${shapeCls} ${this.selectedKeyframes.has(tok) ? 'selected' : ''}" style="left:${kx}px;" data-kf-token="${esc(tok)}" data-kf-clip="${esc(clip.id)}" data-kf-prop="${esc(prop)}" data-kf-id="${esc(k.id)}" title="${esc(cfg.label)} = ${esc(String(k.v))} @ ${(clip.start + k.t).toFixed(2)}s · Drag to move · Double-click for Graph"></div>`;
          }).join('') : '';

          const liveVal = prop ? evalPropAtLocalT(prop, cfg.value, localTNow) : cfg.value;
          let ctrlHtml = '';
          if (cfg.isSourceText) {
            ctrlHtml = `<span class="tl-sub-val-text" style="max-width:86px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:10px; color:var(--tl-text-dim); margin-left:auto;">${esc(String(liveVal ?? '').slice(0, 14))}</span>`;
          } else if (cfg.type === 'color') {
            ctrlHtml = `<input type="color" class="tl-sub-color" ${prop ? `data-sub-clip="${esc(clip.id)}" data-sub-prop="${esc(prop)}"` : ''} value="${esc(liveVal || '#ffffff')}" style="margin-left:auto;">`;
          } else if (cfg.type === 'bool') {
            ctrlHtml = `<input type="checkbox" class="chi-tp-mini-chk" style="margin-left:auto;" ${liveVal ? 'checked' : ''}>`;
          } else if (cfg.type === 'enum') {
            ctrlHtml = `<select class="chi-tp-tl-sel">${cfg.options.map(([v, l]) => `<option value="${esc(v)}" ${String(liveVal) === String(v) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
          } else {
            const step = cfg.step ?? 1;
            const nVal = Number(liveVal ?? 0);
            const disp = Number.isInteger(step) ? Math.round(nVal) : +nVal.toFixed(2);
            ctrlHtml = `<input type="number" class="tl-sub-val" ${prop ? `data-sub-clip="${esc(clip.id)}" data-sub-prop="${esc(prop)}"` : ''} value="${disp}" step="${step}" ${cfg.min !== undefined ? `min="${cfg.min}"` : ''} ${cfg.max !== undefined ? `max="${cfg.max}"` : ''} title="Click to type · Drag left/right to scrub" style="width:54px; margin-left:auto;">`;
          }

          row.innerHTML = `
            <div class="tl-sub-header" style="padding-left:${cfg.padLeft || 26}px; gap:4px;">
              ${prop
                ? `<button type="button" class="tl-sw-btn ${armed ? 'armed' : ''} ${hasExpr ? 'expr-on' : ''}" data-sw-clip="${esc(clip.id)}" data-sw-prop="${esc(prop)}" title="Stopwatch · Alt+Click for Expression">${swSvg}</button>`
                : `<span style="width:16px; flex-shrink:0;"></span>`}
              <span class="tl-sub-name" style="flex:1;">${esc(cfg.label)}</span>
              ${ctrlHtml}
              ${cfg.onDelete ? `<button type="button" class="chi-tp-row-del" title="Remove">×</button>` : ''}
            </div>
            <div class="tl-sub-lane" ${prop ? `data-kf-lane-clip="${esc(clip.id)}" data-kf-lane-prop="${esc(prop)}"` : ''} style="width:${laneW}px;">${kfsHtml}</div>
          `;

          if (prop) {
            const sw = row.querySelector('[data-sw-clip]');
            if (sw) {
              sw.onclick = (e) => {
                e.stopPropagation();
                sw.blur();
                if (e.altKey && this.togglePropertyExpression) {
                  this.togglePropertyExpression(clip, prop, cfg.isSourceText ? 'Math.round(linear(time, inPoint, outPoint, 0, 1000)).toLocaleString()' : 'wiggle(3, 25)');
                } else {
                  this.toggleStopwatch(clip, prop);
                }
              };
            }
            const lane = row.querySelector('.tl-sub-lane');
            lane.ondblclick = (e) => {
              if (e.target.closest('.tl-sub-kf')) return;
              e.stopPropagation();
              const r = lane.getBoundingClientRect();
              const absT = Math.max(0, (e.clientX - r.left) / this.pxPerSec);
              const lt = clamp(+(absT - clip.start).toFixed(3), 0, clip.duration);
              this.pushUndo();
              if (!clip.keyframes) clip.keyframes = {};
              const list = clip.keyframes[prop] || (clip.keyframes[prop] = []);
              const curVal = evalPropAtLocalT(prop, this.getPropBaseValue(clip, prop), lt);
              const existing = list.find((k) => Math.abs(k.t - lt) < 0.04);
              let kf = existing;
              if (!kf) {
                kf = typeof this.makeNewKeyframe === 'function'
                  ? this.makeNewKeyframe(lt, curVal, Boolean(cfg.isSourceText))
                  : { id: uid('kf'), t: lt, v: curVal, ease: cfg.isSourceText ? 'hold' : 'linear', bezier: [0, 0, 1, 1] };
                list.push(kf);
                list.sort((a, b) => a.t - b.t);
              }
              this.selectedKeyframes = new Set([`${clip.id}|${prop}|${kf.id}`]);
              this.renderTracks();
              this.requestCompRender();
            };
          }

          const numInp = row.querySelector('input.tl-sub-val');
          if (numInp) {
            numInp.onmousedown = (e) => e.stopPropagation();
            const commitNum = () => {
              const nv = parseFloat(numInp.value);
              if (Number.isNaN(nv)) return;
              if (cfg.onChange) cfg.onChange(nv);
              else if (prop) this.setClipPropValue(clip, prop, nv);
              this.requestCompRender();
            };
            numInp.oninput = commitNum;
            numInp.onchange = commitNum;
            // Bind smooth mouse left/right drag scrubbing (with getLiveInput so auto-keyframing mid-scrub NEVER interrupts!)
            if (typeof this.bindScrubbyNumber === 'function') {
              this.bindScrubbyNumber(numInp, prop ? {
                getLiveInput: () => document.querySelector(`#tl-tracks-list .tl-sub-val[data-sub-clip="${CSS.escape(clip.id)}"][data-sub-prop="${CSS.escape(prop)}"]`),
              } : undefined);
            }
          }
          const colInp = row.querySelector('input.tl-sub-color');
          if (colInp) {
            colInp.onmousedown = (e) => e.stopPropagation();
            colInp.oninput = () => { if (cfg.onChange) cfg.onChange(colInp.value); else if (prop) this.setClipPropValue(clip, prop, colInp.value); this.requestCompRender(); };
          }
          const chkInp = row.querySelector('input.chi-tp-mini-chk');
          if (chkInp) {
            chkInp.onmousedown = (e) => e.stopPropagation();
            chkInp.onchange = () => { this.pushUndo(); if (cfg.onChange) cfg.onChange(chkInp.checked); this.requestCompRender(); };
          }
          const selInp = row.querySelector('select.chi-tp-tl-sel');
          if (selInp) {
            selInp.onmousedown = (e) => e.stopPropagation();
            selInp.onchange = () => { this.pushUndo(); if (cfg.onChange) cfg.onChange(selInp.value); selInp.blur(); this.requestCompRender(); };
          }
          const delB = row.querySelector('.chi-tp-row-del');
          if (delB && cfg.onDelete) {
            delB.onmousedown = (e) => e.stopPropagation();
            delB.onclick = (e) => { e.stopPropagation(); cfg.onDelete(); };
          }

          appendRow(row);
          // Bind native select/drag/dblclick/marquee handlers onto newly appended keyframe diamonds & lane!
          if (typeof this.bindSubRowKfEvents === 'function') this.bindSubRowKfEvents(row);

          // If this property has an open inline expression editor, render it directly underneath!
          const exKey = `${clip.id}|${prop}`;
          if (prop && this._openExprEditors?.has(exKey) && clip.expressions?.[prop]) {
            const curExpr = clip.expressions[prop];
            const errMsg = clip._exprErrors?.[prop] || '';
            const edRow = document.createElement('div');
            edRow.className = 'chi-expr-editor-row';
            edRow.dataset.exprRowClip = clip.id;
            edRow.dataset.exprRowProp = prop;
            const presets = window.__chiExpr?.PRESETS || [];
            edRow.innerHTML = `
              <div class="chi-expr-editor-hdr">
                <div class="chi-expr-hdr-top">
                  <button type="button" class="chi-expr-eq ${curExpr.enabled ? 'on' : ''}" title="Enable / Disable">=</button>
                  <select class="chi-expr-preset-sel">
                    <option value="">Presets…</option>
                    ${presets.map((p, idx) => `<option value="${idx}">${esc(p.label)}</option>`).join('')}
                    <option value="__remove__">Remove Expression</option>
                  </select>
                </div>
                ${errMsg ? `<div class="chi-expr-err">⚠ ${esc(errMsg)}</div>` : ''}
              </div>
              <div class="chi-expr-editor-lane"><textarea class="chi-expr-code" spellcheck="false"></textarea></div>
            `;
            const ta = edRow.querySelector('.chi-expr-code');
            ta.value = curExpr.code || '';
            ta.onmousedown = (e) => e.stopPropagation();
            ta.onkeydown = (e) => { e.stopPropagation(); if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); ta.blur(); } };
            ta.oninput = () => { curExpr.code = ta.value; this.requestCompRender(); };
            ta.onblur = () => { this.pushUndo(); curExpr.code = ta.value; this.requestCompRender(); setTimeout(() => this.renderTracks(), 30); };
            edRow.querySelector('.chi-expr-eq').onclick = (e) => { e.stopPropagation(); this.pushUndo(); curExpr.enabled = !curExpr.enabled; this.renderTracks(); this.requestCompRender(); };
            const pSel = edRow.querySelector('.chi-expr-preset-sel');
            pSel.onmousedown = (e) => e.stopPropagation();
            pSel.onchange = (e) => {
              e.stopPropagation();
              if (pSel.value === '__remove__') { this.pushUndo(); delete clip.expressions[prop]; this._openExprEditors.delete(exKey); this.renderTracks(); this.requestCompRender(); return; }
              const pr = presets[parseInt(pSel.value, 10)];
              if (pr) { this.pushUndo(); curExpr.code = pr.code; curExpr.enabled = true; this.renderTracks(); this.requestCompRender(); }
              pSel.value = '';
            };
            appendRow(edRow);
          }
          return row;
        };

        // Helper: Compact paired XY row (Position, Scale, Anchor Point, Line Spacing, Blur) — halves vertical height!
        const makePairRow = (cfg) => {
          const pX = cfg.propX;
          const pY = cfg.propY;
          const kfX = clip.keyframes?.[pX] || [];
          const kfY = clip.keyframes?.[pY] || [];
          const armed = kfX.length > 0 || kfY.length > 0;
          const exprX = clip.expressions?.[pX];
          const hasExpr = Boolean(exprX && exprX.enabled && exprX.code && exprX.code.trim());
          const isSel = cfg.selRef ? isSelRefMatch(cfg.selRef) : false;
          const row = document.createElement('div');
          row.className = `tl-sub-row ${hasExpr ? 'has-expr' : ''} ${isSel ? 'selected-tp-item' : ''}`;
          row.dataset.subRowClip = clip.id;
          row.dataset.subRowProp = pX;

          // Group paired X/Y keyframes at matching timestamps into unified draggable diamonds!
          const groups = [];
          const addToGroup = (k, propKey) => {
            let g = groups.find((x) => Math.abs(x.t - k.t) < 0.02);
            if (!g) { g = { t: k.t, tokens: [], ease: k.ease }; groups.push(g); }
            g.tokens.push(`${clip.id}|${propKey}|${k.id}`);
          };
          kfX.forEach((k) => addToGroup(k, pX));
          kfY.forEach((k) => addToGroup(k, pY));
          groups.sort((a, b) => a.t - b.t);

          const kfsHtml = groups.map((g) => {
            const kx = (clip.start + g.t) * this.pxPerSec;
            const isSelKf = g.tokens.some((tk) => this.selectedKeyframes.has(tk));
            const shapeCls = g.ease === 'hold' ? 'hold' : ((g.ease && g.ease !== 'linear') ? 'eased' : '');
            return `<div class="tl-sub-kf ${shapeCls} ${isSelKf ? 'selected' : ''}" style="left:${kx}px;" data-kf-token="${esc(g.tokens[0])}" data-kf-tokens="${esc(g.tokens.join(','))}" title="${esc(cfg.label)} @ ${(clip.start + g.t).toFixed(2)}s · Drag to move · Double-click for Graph"></div>`;
          }).join('');

          const step = cfg.step ?? 1;
          const fmt = (v) => (Number.isInteger(step) ? Math.round(Number(v ?? 0)) : +Number(v ?? 0).toFixed(2));
          const liveX = evalPropAtLocalT(pX, cfg.valX, localTNow);
          const liveY = evalPropAtLocalT(pY, cfg.valY, localTNow);
          row.innerHTML = `
            <div class="tl-sub-header" style="padding-left:${cfg.padLeft || 32}px; gap:4px;">
              <button type="button" class="tl-sw-btn ${armed ? 'armed' : ''} ${hasExpr ? 'expr-on' : ''}" data-sw-clip="${esc(clip.id)}" data-sw-prop="${esc(pX)}" title="Stopwatch · Alt+Click for Expression">${swSvg}</button>
              <span class="tl-sub-name" style="flex:1;">${esc(cfg.label)}</span>
              <span class="chi-tp-pair">
                <input type="number" class="tl-sub-val chi-pair-x" data-sub-clip="${esc(clip.id)}" data-sub-prop="${esc(pX)}" value="${fmt(liveX)}" step="${step}" ${cfg.min !== undefined ? `min="${cfg.min}"` : ''} ${cfg.max !== undefined ? `max="${cfg.max}"` : ''} title="X · Drag left/right">
                <input type="number" class="tl-sub-val chi-pair-y" data-sub-clip="${esc(clip.id)}" data-sub-prop="${esc(pY)}" value="${fmt(liveY)}" step="${step}" ${cfg.min !== undefined ? `min="${cfg.min}"` : ''} ${cfg.max !== undefined ? `max="${cfg.max}"` : ''} title="Y · Drag left/right">
              </span>
              ${cfg.onDelete ? `<button type="button" class="chi-tp-row-del" title="Remove (Ctrl+X)">×</button>` : ''}
            </div>
            <div class="tl-sub-lane" data-kf-lane-clip="${esc(clip.id)}" data-kf-lane-prop="${esc(pX)}" style="width:${laneW}px;">${kfsHtml}</div>
          `;

          if (cfg.selRef) {
            row.querySelector('.tl-sub-header').onclick = (e) => {
              if (e.target.closest('button, input, select, label')) return;
              e.stopPropagation();
              this.selectedKeyframes.clear();
              this.selectedMaskRef = null;
              this.selectedTextAnimRef = cfg.selRef;
              this.renderTracks();
            };
          }
          const sw = row.querySelector('[data-sw-clip]');
          sw.onclick = (e) => {
            e.stopPropagation();
            sw.blur();
            if (e.altKey && this.togglePropertyExpression) {
              this.togglePropertyExpression(clip, pX, 'wiggle(3, 25)');
              return;
            }
            this.pushUndo();
            if (!clip.keyframes) clip.keyframes = {};
            const lt = clamp(+(this.playhead - clip.start).toFixed(3), 0, clip.duration);
            if (armed) {
              for (const pk of [pX, pY]) {
                const list = clip.keyframes[pk] || [];
                if (list.length > 0) {
                  this.setPropBaseValue(clip, pk, evalPropAtLocalT(pk, this.getPropBaseValue(clip, pk), lt));
                  clip.keyframes[pk] = [];
                }
                for (const sk of [...this.selectedKeyframes]) {
                  if (sk.startsWith(`${clip.id}|${pk}|`)) this.selectedKeyframes.delete(sk);
                }
              }
            } else {
              const nextSel = new Set();
              for (const pk of [pX, pY]) {
                const list = clip.keyframes[pk] || (clip.keyframes[pk] = []);
                const v = this.getPropBaseValue(clip, pk);
                const kf = typeof this.makeNewKeyframe === 'function' ? this.makeNewKeyframe(lt, v, false) : { id: uid('kf'), t: lt, v, ease: 'linear', bezier: [0, 0, 1, 1] };
                list.push(kf);
                nextSel.add(`${clip.id}|${pk}|${kf.id}`);
              }
              this.selectedKeyframes = nextSel;
            }
            this.renderTracks();
            this.requestCompRender();
          };
          const lane = row.querySelector('.tl-sub-lane');
          lane.ondblclick = (e) => {
            if (e.target.closest('.tl-sub-kf')) return;
            e.stopPropagation();
            const r = lane.getBoundingClientRect();
            const absT = Math.max(0, (e.clientX - r.left) / this.pxPerSec);
            const lt = clamp(+(absT - clip.start).toFixed(3), 0, clip.duration);
            this.pushUndo();
            if (!clip.keyframes) clip.keyframes = {};
            const nextSel = new Set();
            for (const pk of [pX, pY]) {
              const list = clip.keyframes[pk] || (clip.keyframes[pk] = []);
              const curV = evalPropAtLocalT(pk, this.getPropBaseValue(clip, pk), lt);
              let kf = list.find((k) => Math.abs(k.t - lt) < 0.04);
              if (!kf) {
                kf = typeof this.makeNewKeyframe === 'function' ? this.makeNewKeyframe(lt, curV, false) : { id: uid('kf'), t: lt, v: curV, ease: 'linear', bezier: [0, 0, 1, 1] };
                list.push(kf);
                list.sort((a, b) => a.t - b.t);
              }
              nextSel.add(`${clip.id}|${pk}|${kf.id}`);
            }
            this.selectedKeyframes = nextSel;
            this.renderTracks();
            this.requestCompRender();
          };
          const wireNum = (inp, propKey) => {
            inp.onmousedown = (e) => e.stopPropagation();
            const commit = () => {
              const nv = parseFloat(inp.value);
              if (Number.isNaN(nv)) return;
              this.setClipPropValue(clip, propKey, nv);
              this.requestCompRender();
            };
            inp.oninput = commit;
            inp.onchange = commit;
            if (typeof this.bindScrubbyNumber === 'function') {
              this.bindScrubbyNumber(inp, {
                getLiveInput: () => document.querySelector(`#tl-tracks-list .tl-sub-val[data-sub-clip="${CSS.escape(clip.id)}"][data-sub-prop="${CSS.escape(propKey)}"]`),
              });
            }
          };
          wireNum(row.querySelector('.chi-pair-x'), pX);
          wireNum(row.querySelector('.chi-pair-y'), pY);
          const delB = row.querySelector('.chi-tp-row-del');
          if (delB && cfg.onDelete) {
            delB.onmousedown = (e) => e.stopPropagation();
            delB.onclick = (e) => { e.stopPropagation(); cfg.onDelete(); };
          }
          appendRow(row);
          if (typeof this.bindSubRowKfEvents === 'function') this.bindSubRowKfEvents(row);
        };

        // 1. TOP PRIORITY: Stackable Text Animators Directly at Top Under Text!
        (tp.animators || []).forEach((anim, aIdx) => {
          if (!anim) return;
          const animNodeKey = `${clip.id}|${anim.id}`;
          const animSelRef = { clipId: clip.id, kind: 'animator', animId: anim.id };
          const animOpen = makeGroupRow(anim.name || `Animator ${aIdx + 1}`, animNodeKey, 20, true, (hEl) => {
            const enChk = document.createElement('input');
            enChk.type = 'checkbox';
            enChk.className = 'chi-tp-mini-chk';
            enChk.checked = anim.enabled !== false;
            enChk.title = 'Enable Animator';
            enChk.onmousedown = (e) => e.stopPropagation();
            enChk.onchange = () => { anim.enabled = enChk.checked; this.requestCompRender(); };

            const addPlay = document.createElement('button');
            addPlay.type = 'button';
            addPlay.className = 'chi-anim-play-btn';
            addPlay.style.marginLeft = '2px';
            addPlay.innerHTML = '<i class="ph ph-play-circle"></i>';
            addPlay.title = 'Stack Property or Selector onto this Animator';
            addPlay.onmousedown = (e) => e.stopPropagation();
            addPlay.onclick = (e) => { e.stopPropagation(); addPlay.blur(); openAnimateMenu(addPlay, clip, anim); };

            const delBtn = document.createElement('button');
            delBtn.type = 'button';
            delBtn.className = 'chi-tp-row-del';
            delBtn.textContent = '×';
            delBtn.title = 'Delete Animator (Ctrl+X)';
            delBtn.onmousedown = (e) => e.stopPropagation();
            delBtn.onclick = (e) => { e.stopPropagation(); this.pushUndo(); tp.animators.splice(aIdx, 1); this.renderTracks(); this.requestCompRender(); };

            hEl.append(enChk, addPlay, delBtn);
          }, animSelRef);

          if (!animOpen) return;

          // 1a. Selectors inside Animator (Range, Wiggly, Expression — click to select & Ctrl+X to delete!)
          (anim.selectors || []).forEach((sel, sIdx) => {
            const selNodeKey = `${clip.id}|${anim.id}|${sel.id}`;
            const selLabel = sel.kind === 'wiggly' ? `Wiggly Selector ${sIdx + 1}` : (sel.kind === 'expression' ? `Expression Selector ${sIdx + 1}` : `Range Selector ${sIdx + 1}`);
            const selRef = { clipId: clip.id, kind: 'selector', animId: anim.id, selId: sel.id };
            const selOpen = makeGroupRow(selLabel, selNodeKey, 30, true, (hEl) => {
              const delS = document.createElement('button');
              delS.type = 'button';
              delS.className = 'chi-tp-row-del';
              delS.textContent = '×';
              delS.title = 'Delete Selector (Ctrl+X)';
              delS.onmousedown = (e) => e.stopPropagation();
              delS.onclick = (e) => { e.stopPropagation(); this.pushUndo(); anim.selectors.splice(sIdx, 1); this.renderTracks(); this.requestCompRender(); };
              hEl.appendChild(delS);
            }, selRef);
            if (!selOpen) return;

            if (sel.kind === 'range') {
              makeParamRow({ prop: `anim:${anim.id}:${sel.id}:start`, label: 'Start', padLeft: 40, value: this.getPropBaseValue(clip, `anim:${anim.id}:${sel.id}:start`), min: -200, max: 200, step: 1 });
              makeParamRow({ prop: `anim:${anim.id}:${sel.id}:end`, label: 'End', padLeft: 40, value: this.getPropBaseValue(clip, `anim:${anim.id}:${sel.id}:end`), min: -200, max: 200, step: 1 });
              makeParamRow({ prop: `anim:${anim.id}:${sel.id}:offset`, label: 'Offset', padLeft: 40, value: this.getPropBaseValue(clip, `anim:${anim.id}:${sel.id}:offset`), min: -200, max: 200, step: 1 });

              if (makeGroupRow('Advanced', `${selNodeKey}|adv`, 40, false)) {
                makeParamRow({ label: 'Units', type: 'enum', padLeft: 50, value: sel.units || 'percentage', options: [['percentage', 'Percentage'], ['index', 'Index']], onChange: (v) => { sel.units = v; } });
                makeParamRow({ label: 'Based On', type: 'enum', padLeft: 50, value: sel.basedOn || 'characters', options: [['characters', 'Characters'], ['charsNoSpaces', 'Chars Excl. Spaces'], ['words', 'Words'], ['lines', 'Lines']], onChange: (v) => { sel.basedOn = v; } });
                makeParamRow({ label: 'Mode', type: 'enum', padLeft: 50, value: sel.mode || 'add', options: [['add', 'Add'], ['subtract', 'Subtract'], ['intersect', 'Intersect'], ['min', 'Min'], ['max', 'Max'], ['difference', 'Difference']], onChange: (v) => { sel.mode = v; } });
                makeParamRow({ prop: `anim:${anim.id}:${sel.id}:amount`, label: 'Amount %', padLeft: 50, value: sel.amount ?? 100, min: -100, max: 100, step: 1 });
                makeParamRow({ label: 'Shape', type: 'enum', padLeft: 50, value: sel.shape || 'square', options: [['square', 'Square'], ['rampUp', 'Ramp Up'], ['rampDown', 'Ramp Down'], ['triangle', 'Triangle'], ['round', 'Round'], ['smooth', 'Smooth']], onChange: (v) => { sel.shape = v; } });
                makeParamRow({ label: 'Smoothness', padLeft: 50, value: sel.smoothness ?? 100, min: 0, max: 100, step: 1, onChange: (v) => { sel.smoothness = clamp(v, 0, 100); } });
                makeParamRow({ label: 'Ease High', padLeft: 50, value: sel.easeHigh || 0, min: -100, max: 100, step: 1, onChange: (v) => { sel.easeHigh = clamp(v, -100, 100); } });
                makeParamRow({ label: 'Ease Low', padLeft: 50, value: sel.easeLow || 0, min: -100, max: 100, step: 1, onChange: (v) => { sel.easeLow = clamp(v, -100, 100); } });
                makeParamRow({ label: 'Randomize Order', type: 'bool', padLeft: 50, value: !!sel.randomizeOrder, onChange: (v) => { sel.randomizeOrder = v; } });
                makeParamRow({ label: 'Random Seed', padLeft: 50, value: sel.randomSeed || 0, min: 0, max: 9999, step: 1, onChange: (v) => { sel.randomSeed = Math.round(v); } });
              }
            } else if (sel.kind === 'wiggly') {
              makeParamRow({ label: 'Mode', type: 'enum', padLeft: 40, value: sel.mode || 'add', options: [['add', 'Add'], ['subtract', 'Subtract'], ['intersect', 'Intersect'], ['min', 'Min'], ['max', 'Max'], ['difference', 'Difference']], onChange: (v) => { sel.mode = v; } });
              makeParamRow({ label: 'Based On', type: 'enum', padLeft: 40, value: sel.basedOn || 'characters', options: [['characters', 'Characters'], ['charsNoSpaces', 'Chars Excl. Spaces'], ['words', 'Words'], ['lines', 'Lines']], onChange: (v) => { sel.basedOn = v; } });
              makeParamRow({ label: 'Max Amount', padLeft: 40, value: sel.maxAmount ?? 100, min: -100, max: 100, step: 1, onChange: (v) => { sel.maxAmount = v; } });
              makeParamRow({ label: 'Min Amount', padLeft: 40, value: sel.minAmount ?? -100, min: -100, max: 100, step: 1, onChange: (v) => { sel.minAmount = v; } });
              makeParamRow({ label: 'Wiggles/Sec', padLeft: 40, value: sel.wigglesPerSec ?? 2, min: 0, max: 30, step: 0.2, onChange: (v) => { sel.wigglesPerSec = Math.max(0, v); } });
              makeParamRow({ label: 'Correlation', padLeft: 40, value: sel.correlation ?? 50, min: 0, max: 100, step: 1, onChange: (v) => { sel.correlation = clamp(v, 0, 100); } });
              makeParamRow({ label: 'Temporal Phase', padLeft: 40, value: sel.temporalPhase || 0, step: 5, onChange: (v) => { sel.temporalPhase = v; } });
              makeParamRow({ label: 'Spatial Phase', padLeft: 40, value: sel.spatialPhase || 0, step: 5, onChange: (v) => { sel.spatialPhase = v; } });
              makeParamRow({ label: 'Lock Dimensions', type: 'bool', padLeft: 40, value: sel.lockDimensions !== false, onChange: (v) => { sel.lockDimensions = v; } });
              makeParamRow({ label: 'Random Seed', padLeft: 40, value: sel.randomSeed ?? 1, min: 0, max: 9999, step: 1, onChange: (v) => { sel.randomSeed = Math.round(v); } });
            } else if (sel.kind === 'expression') {
              makeParamRow({ label: 'Based On', type: 'enum', padLeft: 40, value: sel.basedOn || 'characters', options: [['characters', 'Characters'], ['charsNoSpaces', 'Chars Excl. Spaces'], ['words', 'Words'], ['lines', 'Lines']], onChange: (v) => { sel.basedOn = v; } });
              const exRow = document.createElement('div');
              exRow.className = 'chi-tp-expr-sel-row';
              exRow.innerHTML = `
                <div class="chi-tp-expr-sel-hdr"><span>Amount</span></div>
                <div class="chi-tp-expr-sel-lane"><textarea class="chi-expr-code" spellcheck="false" style="min-height:48px;"></textarea></div>
              `;
              const ta = exRow.querySelector('textarea');
              ta.value = sel.code || '';
              ta.onmousedown = (e) => e.stopPropagation();
              ta.onkeydown = (e) => { e.stopPropagation(); if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); ta.blur(); } };
              ta.oninput = () => { sel.code = ta.value; this.requestCompRender(); };
              appendRow(exRow);
            }
          });

          // 1b. Stacked Animator Properties — compact paired XY rows (Position, Scale, Anchor, Blur, Line Spacing) + single rows!
          const XY_PAIRS = [
            ['posX', 'posY', 'Position', { step: 1 }],
            ['scaleX', 'scaleY', 'Scale', { min: 0, max: 600, step: 1 }],
            ['anchorX', 'anchorY', 'Anchor Point', { step: 1 }],
            ['lineSpacingX', 'lineSpacingY', 'Line Spacing', { step: 1 }],
            ['blurX', 'blurY', 'Blur', { min: 0, max: 120, step: 1 }],
          ];
          const renderedKeys = new Set();
          const aProps = anim.props || {};
          for (const pkKey of Object.keys(aProps)) {
            if (renderedKeys.has(pkKey)) continue;
            const pair = XY_PAIRS.find(([kx, ky]) => (pkKey === kx || pkKey === ky) && (kx in aProps) && (ky in aProps));
            if (pair) {
              const [kx, ky, lbl, opts] = pair;
              renderedKeys.add(kx);
              renderedKeys.add(ky);
              makePairRow({
                propX: `anim:${anim.id}:prop:${kx}`,
                propY: `anim:${anim.id}:prop:${ky}`,
                label: lbl,
                valX: aProps[kx],
                valY: aProps[ky],
                min: opts.min,
                max: opts.max,
                step: opts.step,
                padLeft: 30,
                selRef: { clipId: clip.id, kind: 'prop', animId: anim.id, propKey: kx, propKeys: [kx, ky] },
                onDelete: () => {
                  this.pushUndo();
                  delete aProps[kx];
                  delete aProps[ky];
                  this.renderTracks();
                  this.requestCompRender();
                },
              });
              continue;
            }
            renderedKeys.add(pkKey);
            const def = getAnimatorPropDef(this, clip, pkKey);
            if (!def) continue;
            const fullProp = `anim:${anim.id}:prop:${pkKey}`;
            const pRow = makeParamRow({
              prop: def.type === 'enum' ? '' : fullProp,
              label: def.label,
              type: def.type || 'number',
              options: def.options,
              min: def.min,
              max: def.max,
              step: def.step ?? 1,
              padLeft: 30,
              value: aProps[pkKey],
              onChange: (v) => {
                if (def.type === 'enum') aProps[pkKey] = v;
                else this.setClipPropValue(clip, fullProp, v);
              },
              onDelete: () => {
                this.pushUndo();
                delete aProps[pkKey];
                this.renderTracks();
                this.requestCompRender();
              },
            });
            if (pRow) {
              const pSelRef = { clipId: clip.id, kind: 'prop', animId: anim.id, propKey: pkKey, propKeys: [pkKey] };
              if (isSelRefMatch(pSelRef)) pRow.classList.add('selected-tp-item');
              const ph = pRow.querySelector('.tl-sub-header');
              if (ph) {
                ph.onclick = (e) => {
                  if (e.target.closest('button, input, select, label')) return;
                  e.stopPropagation();
                  this.selectedKeyframes.clear();
                  this.selectedMaskRef = null;
                  this.selectedTextAnimRef = pSelRef;
                  this.renderTracks();
                };
              }
            }
          }
        });

        // 2. Source Text (Hold keyframes + Alt+Click Expression!)
        makeParamRow({ prop: 'txt:text', label: 'Source Text', isSourceText: true, value: tp.text || '', padLeft: 20 });

        // 2b. Variable Font Spacing (appears automatically when any Variable Font Axis animator is active!)
        const hasAnyVfAnim = (tp.animators || []).some((a) => Object.keys(a?.props || {}).some((k) => k.startsWith('fontAxis_')));
        if (hasAnyVfAnim) {
          makeParamRow({
            label: 'Variable Font Spacing',
            type: 'enum',
            padLeft: 20,
            value: tp.varFontSpacing || 'adaptive',
            options: [['adaptive', 'Adaptive'], ['perChar', 'Per-Character'], ['default', 'Default']],
            onChange: (v) => { tp.varFontSpacing = v; this.requestCompRender(); },
          });
        }

        // 3. Path Options (Collapsed by default below Animators & Source Text; More Options removed!)
        if (makeGroupRow('Path Options', `${clip.id}|pathOpts`, 20, false)) {
          makeParamRow({
            label: 'Path', type: 'enum', padLeft: 32, value: po.maskId || '',
            options: [['', 'None'], ...masks.map((m, i) => [m.id, `Mask ${i + 1}`])],
            onChange: (v) => { po.maskId = v; this.renderTracks(); },
          });
          if (po.maskId) {
            makeParamRow({ label: 'Reverse Path', type: 'bool', padLeft: 32, value: !!po.reversePath, onChange: (v) => { po.reversePath = v; } });
            makeParamRow({ label: 'Perpendicular', type: 'bool', padLeft: 32, value: po.perpendicularToPath !== false, onChange: (v) => { po.perpendicularToPath = v; } });
            makeParamRow({ label: 'Force Alignment', type: 'bool', padLeft: 32, value: !!po.forceAlignment, onChange: (v) => { po.forceAlignment = v; } });
            makeParamRow({ prop: 'txt:firstMargin', label: 'First Margin', padLeft: 32, value: po.firstMargin || 0, step: 2, onChange: (v) => { this.setClipPropValue(clip, 'txt:firstMargin', v); } });
            makeParamRow({ prop: 'txt:lastMargin', label: 'Last Margin', padLeft: 32, value: po.lastMargin || 0, step: 2, onChange: (v) => { this.setClipPropValue(clip, 'txt:lastMargin', v); } });
          }
        }
      });

      // Restore exact timeline scroll position synchronously; on next frame ONLY recover if DOM rebuild reset scroll to 0
      // (NEVER clobber intentional zoom-to-mouse, zoom-slider, or middle-mouse pan scroll positions!)
      if (scrollEl) {
        const keepX = !this._skipScrollLeftRestore;
        scrollEl.scrollTop = savedScrollTop;
        if (keepX) scrollEl.scrollLeft = savedScrollLeft;
        const snapSeq = (this._tlScrollRestoreSeq = (this._tlScrollRestoreSeq || 0) + 1);
        const snapL = scrollEl.scrollLeft;
        const snapT = scrollEl.scrollTop;
        requestAnimationFrame(() => {
          if (this._tlScrollRestoreSeq !== snapSeq || this._tlPan || this._skipScrollLeftRestore) return;
          if (scrollEl.scrollTop === 0 && savedScrollTop > 0 && snapT === savedScrollTop) {
            scrollEl.scrollTop = savedScrollTop;
          }
          if (keepX && scrollEl.scrollLeft === 0 && savedScrollLeft > 0 && snapL === savedScrollLeft) {
            scrollEl.scrollLeft = savedScrollLeft;
          }
        });
      }
    };

    // ------------------------------------------------------------------------
    // E0) InDesign-Style Character / Type Presets (localStorage: chi_type_presets_v1)
    // ------------------------------------------------------------------------
    const TYPE_PRESETS_KEY = 'chi_type_presets_v1';

    function ensureTypePresetsCss() {
      if (document.getElementById('chi-type-presets-css')) return;
      const st = document.createElement('style');
      st.id = 'chi-type-presets-css';
      st.textContent = `
        .chi-tp-presets-wrap {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .chi-tp-presets-hdr-acts {
          display: inline-flex;
          align-items: center;
          gap: 4px;
        }
        .chi-tp-save-mini {
          height: 18px;
          padding: 0 7px;
          border-radius: 3px;
          border: 1px solid var(--tl-border);
          background: transparent;
          color: var(--tl-text-bright);
          font-family: 'Geist', sans-serif;
          font-size: 10px;
          font-weight: 500;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 3px;
        }
        .chi-tp-save-mini:hover {
          background: var(--tl-hover);
          border-color: var(--chi-accent);
          color: var(--chi-accent);
        }
        .chi-tp-save-bar {
          display: flex;
          align-items: center;
          gap: 4px;
          padding: 4px 0 2px;
        }
        .chi-tp-save-inp {
          flex: 1;
          min-width: 0;
          height: 22px;
          padding: 0 6px;
          border-radius: 3px;
          border: 1px solid var(--chi-accent);
          background: var(--tl-bg);
          color: var(--tl-text-bright);
          font-family: 'Geist', sans-serif;
          font-size: 11px;
          outline: none;
        }
        .chi-tp-preset-list {
          display: flex;
          flex-direction: column;
          gap: 3px;
          max-height: 180px;
          overflow-y: auto;
        }
        .chi-tp-preset-empty {
          font-size: 10.5px;
          color: var(--tl-text-dim);
          padding: 6px 4px;
          opacity: 0.78;
        }
        .chi-tp-preset-row {
          display: flex;
          align-items: center;
          gap: 7px;
          padding: 4px 6px;
          border-radius: 4px;
          border: 1px solid var(--tl-border);
          background: var(--tl-bg);
          cursor: pointer;
          transition: border-color 0.1s, background 0.1s;
        }
        .chi-tp-preset-row:hover {
          border-color: var(--chi-accent);
          background: var(--tl-hover);
        }
        .chi-tp-preset-row.matched {
          border-color: rgba(var(--chi-accent-rgb), 0.65);
          background: rgba(var(--chi-accent-rgb), 0.08);
        }
        .chi-tp-preset-badge {
          width: 24px;
          height: 22px;
          border-radius: 3px;
          background: rgba(128, 128, 128, 0.12);
          border: 1px solid var(--tl-border);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-size: 12px;
          line-height: 1;
          flex-shrink: 0;
          overflow: hidden;
        }
        .chi-tp-preset-info {
          flex: 1;
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 1px;
        }
        .chi-tp-preset-name {
          font-size: 11px;
          font-weight: 500;
          color: var(--tl-text-bright);
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .chi-tp-preset-meta {
          font-family: 'Geist Mono', monospace;
          font-size: 9px;
          color: var(--tl-text-dim);
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .chi-tp-preset-acts {
          display: inline-flex;
          align-items: center;
          gap: 2px;
          flex-shrink: 0;
        }
        .chi-tp-preset-btn {
          width: 18px;
          height: 18px;
          border: none;
          border-radius: 3px;
          background: transparent;
          color: var(--tl-text-dim);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          font-size: 11px;
          padding: 0;
          opacity: 0.7;
        }
        .chi-tp-preset-btn:hover {
          opacity: 1;
          background: var(--tl-hover);
          color: var(--tl-text-bright);
        }
        .chi-tp-preset-btn.danger:hover { color: #e5484d; }
      `;
      document.head.appendChild(st);
    }

    function loadTypePresets() {
      try {
        const arr = JSON.parse(localStorage.getItem(TYPE_PRESETS_KEY) || '[]');
        return Array.isArray(arr) ? arr.filter((p) => p && p.id && p.props) : [];
      } catch {
        return [];
      }
    }

    function saveTypePresetsList(arr) {
      try {
        localStorage.setItem(TYPE_PRESETS_KEY, JSON.stringify(arr));
      } catch {}
    }

    function extractTextStyleProps(clip) {
      const tp = clip?.textProps || {};
      const cleanFont = String(tp.fontFamily || 'Geist').split(',')[0].replace(/['"]/g, '').trim() || 'Geist';
      return {
        fontFamily: cleanFont,
        fontWeight: String(tp.fontWeight || '400'),
        fontSize: Number(tp.fontSize ?? 96),
        tracking: Number(tp.tracking ?? 0),
        lineHeight: Number(tp.lineHeight ?? 1.18),
        color: String(tp.color || '#ffffff'),
        fillEnabled: tp.fillEnabled !== false,
        strokeWidth: Number(tp.strokeWidth ?? 0),
        strokeColor: String(tp.strokeColor || '#000000'),
        kerningMode: tp.kerningMode === 'optical' ? 'optical' : 'metrics',
        align: ['left', 'center', 'right'].includes(tp.align) ? tp.align : 'center',
        uppercase: Boolean(tp.uppercase),
        italic: Boolean(tp.italic),
        shadowBlur: Number(tp.shadowBlur ?? 0),
        shadowColor: String(tp.shadowColor || '#000000'),
        bgAlpha: Number(tp.bgAlpha ?? 0),
        bgColor: String(tp.bgColor || '#000000'),
        varAxes: tp.varAxes ? JSON.parse(JSON.stringify(tp.varAxes)) : {},
      };
    }

    function isStyleMatched(clip, presetProps) {
      const tp = clip?.textProps;
      if (!tp || !presetProps) return false;
      const curFont = String(tp.fontFamily || 'Geist').split(',')[0].replace(/['"]/g, '').trim();
      return (
        curFont === presetProps.fontFamily &&
        String(tp.fontWeight || '400') === String(presetProps.fontWeight || '400') &&
        Math.round(Number(tp.fontSize ?? 96)) === Math.round(Number(presetProps.fontSize ?? 96)) &&
        String(tp.color || '#ffffff').toLowerCase() === String(presetProps.color || '#ffffff').toLowerCase() &&
        Boolean(tp.italic) === Boolean(presetProps.italic) &&
        Boolean(tp.uppercase) === Boolean(presetProps.uppercase)
      );
    }

    tl.getTypePresets = () => loadTypePresets();

    tl.saveTypePreset = function (name, clip = null) {
      const target = clip || this.getPrimarySelectedClip?.();
      if (!target || target.kind !== 'text') return null;
      const list = loadTypePresets();
      const props = extractTextStyleProps(target);
      const cleanName = String(name || '').trim() || `${props.fontFamily} ${Math.round(props.fontSize)}px`;
      const preset = { id: uid('tstyle'), name: cleanName, props };
      list.unshift(preset);
      saveTypePresetsList(list);
      this.showToast?.(`Saved type preset "${cleanName}"`, 1400);
      this.renderFxDrawer?.();
      return preset;
    };

    tl.applyTypePreset = function (presetId, clip = null) {
      const target = clip || this.getPrimarySelectedClip?.();
      if (!target || target.kind !== 'text') return false;
      const preset = loadTypePresets().find((p) => p.id === presetId);
      if (!preset || !preset.props) return false;
      this.pushUndo?.('Apply Type Preset');
      const tp = ensureTextProProps(target);
      const s = preset.props;
      tp.fontFamily = s.fontFamily || 'Geist';
      tp.fontWeight = String(s.fontWeight || '400');
      tp.fontSize = clamp(Number(s.fontSize ?? 96), 12, 500);
      tp.tracking = clamp(Number(s.tracking ?? 0), -30, 180);
      tp.lineHeight = clamp(Number(s.lineHeight ?? 1.18), 0.6, 2.5);
      tp.color = String(s.color || '#ffffff');
      tp.fillEnabled = s.fillEnabled !== false;
      tp.strokeWidth = clamp(Number(s.strokeWidth ?? 0), 0, 40);
      tp.strokeColor = String(s.strokeColor || '#000000');
      tp.kerningMode = s.kerningMode === 'optical' ? 'optical' : 'metrics';
      tp.align = ['left', 'center', 'right'].includes(s.align) ? s.align : 'center';
      tp.uppercase = Boolean(s.uppercase);
      tp.italic = Boolean(s.italic);
      tp.shadowBlur = clamp(Number(s.shadowBlur ?? 0), 0, 80);
      tp.shadowColor = String(s.shadowColor || '#000000');
      tp.bgAlpha = clamp(Number(s.bgAlpha ?? 0), 0, 1);
      tp.bgColor = String(s.bgColor || '#000000');
      tp.varAxes = s.varAxes ? JSON.parse(JSON.stringify(s.varAxes)) : {};
      // Sync animated properties if keyframed at current playhead
      if (target.keyframes) {
        if (target.keyframes['txt:fontSize']?.length) this.setClipPropValue?.(target, 'txt:fontSize', tp.fontSize);
        if (target.keyframes['txt:tracking']?.length) this.setClipPropValue?.(target, 'txt:tracking', tp.tracking);
        if (target.keyframes['txt:lineHeight']?.length) this.setClipPropValue?.(target, 'txt:lineHeight', tp.lineHeight);
        if (target.keyframes['txt:color']?.length) this.setClipPropValue?.(target, 'txt:color', tp.color);
        if (target.keyframes['txt:strokeWidth']?.length) this.setClipPropValue?.(target, 'txt:strokeWidth', tp.strokeWidth);
        if (target.keyframes['txt:strokeColor']?.length) this.setClipPropValue?.(target, 'txt:strokeColor', tp.strokeColor);
        if (target.keyframes['txt:shadowBlur']?.length) this.setClipPropValue?.(target, 'txt:shadowBlur', tp.shadowBlur);
      }
      this.renderFxDrawer?.();
      this.renderTracks?.();
      this.requestCompRender?.();
      this.updateMonitorGizmo?.();
      this.showToast?.(`Applied "${preset.name}"`, 1200);
      return true;
    };

    tl.renameTypePreset = function (presetId, newName) {
      const trimmed = String(newName || '').trim();
      if (!trimmed) return false;
      const list = loadTypePresets();
      const rec = list.find((p) => p.id === presetId);
      if (!rec) return false;
      rec.name = trimmed;
      saveTypePresetsList(list);
      this.renderFxDrawer?.();
      return true;
    };

    tl.deleteTypePreset = function (presetId) {
      const list = loadTypePresets();
      const next = list.filter((p) => p.id !== presetId);
      if (next.length === list.length) return false;
      saveTypePresetsList(next);
      this.renderFxDrawer?.();
      return true;
    };

    const _tpUiState = { saving: false, renamingId: null };

    tl.renderTypePresetsSection = function (containerEl, clip) {
      if (!containerEl || !clip || clip.kind !== 'text') return;
      ensureTypePresetsCss();
      const list = loadTypePresets();
      const curStyle = extractTextStyleProps(clip);
      const defaultName = `${curStyle.fontFamily} ${Math.round(curStyle.fontSize)}`;

      containerEl.innerHTML = `
        <div class="tl-fx-section" style="margin-top:6px;">
          <div class="tl-fx-sec-hdr">
            <span>Type Presets</span>
            <div class="chi-tp-presets-hdr-acts">
              <button type="button" class="chi-tp-save-mini" data-tp-add-preset="1" title="Save current typography as a reusable Type Preset">
                <i class="ph ph-plus"></i><span>Save</span>
              </button>
            </div>
          </div>
          <div class="tl-fx-sec-body chi-tp-presets-wrap">
            ${_tpUiState.saving ? `
              <div class="chi-tp-save-bar">
                <input type="text" class="chi-tp-save-inp" data-tp-new-name="1" value="${esc(defaultName)}" placeholder="Style name" maxlength="40">
                <button type="button" class="tl-btn primary" data-tp-new-ok="1" style="height:22px; font-size:10px; padding:0 8px;">Save</button>
                <button type="button" class="tl-btn icon" data-tp-new-cancel="1" style="height:22px; width:22px;" title="Cancel"><i class="ph ph-x"></i></button>
              </div>
            ` : ''}
            <div class="chi-tp-preset-list">
              ${list.length === 0 ? `<div class="chi-tp-preset-empty">No saved type presets yet.</div>` : list.map((p) => {
                const s = p.props || {};
                const matched = isStyleMatched(clip, s);
                if (_tpUiState.renamingId === p.id) {
                  return `
                    <div class="chi-tp-preset-row matched" data-tp-ren-row="${esc(p.id)}">
                      <input type="text" class="chi-tp-save-inp" data-tp-ren-inp="${esc(p.id)}" value="${esc(p.name)}" maxlength="40">
                      <button type="button" class="chi-tp-preset-btn" data-tp-ren-ok="${esc(p.id)}" title="Save"><i class="ph ph-check"></i></button>
                      <button type="button" class="chi-tp-preset-btn" data-tp-ren-cancel="1" title="Cancel"><i class="ph ph-x"></i></button>
                    </div>
                  `;
                }
                const metaParts = [s.fontFamily || 'Geist', s.fontWeight || '400', `${Math.round(s.fontSize || 96)}px`];
                if (s.uppercase) metaParts.push('AA');
                if (s.italic) metaParts.push('I');
                return `
                  <div class="chi-tp-preset-row ${matched ? 'matched' : ''}" data-tp-apply="${esc(p.id)}" title="Click to apply '${esc(p.name)}' to this text layer">
                    <span class="chi-tp-preset-badge" style="font-family:'${esc(s.fontFamily || 'Geist')}',sans-serif; font-weight:${esc(s.fontWeight || '400')}; font-style:${s.italic ? 'italic' : 'normal'}; color:${esc(s.color || '#ffffff')};">Aa</span>
                    <div class="chi-tp-preset-info">
                      <span class="chi-tp-preset-name">${esc(p.name)}</span>
                      <span class="chi-tp-preset-meta">${esc(metaParts.join(' · '))}</span>
                    </div>
                    <div class="chi-tp-preset-acts">
                      <button type="button" class="chi-tp-preset-btn" data-tp-ren="${esc(p.id)}" title="Rename Preset"><i class="ph ph-pencil-simple"></i></button>
                      <button type="button" class="chi-tp-preset-btn danger" data-tp-del="${esc(p.id)}" title="Delete Preset"><i class="ph ph-x"></i></button>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      `;

      const rerender = () => this.renderTypePresetsSection(containerEl, clip);

      containerEl.querySelector('[data-tp-add-preset]')?.addEventListener('click', (e) => {
        e.stopPropagation();
        _tpUiState.saving = !_tpUiState.saving;
        _tpUiState.renamingId = null;
        rerender();
        if (_tpUiState.saving) {
          const inp = containerEl.querySelector('[data-tp-new-name]');
          inp?.focus();
          inp?.select();
        }
      });

      const newInp = containerEl.querySelector('[data-tp-new-name]');
      const commitNew = () => {
        const nm = newInp?.value?.trim() || defaultName;
        _tpUiState.saving = false;
        this.saveTypePreset(nm, clip);
        rerender();
      };
      containerEl.querySelector('[data-tp-new-ok]')?.addEventListener('click', (e) => { e.stopPropagation(); commitNew(); });
      containerEl.querySelector('[data-tp-new-cancel]')?.addEventListener('click', (e) => { e.stopPropagation(); _tpUiState.saving = false; rerender(); });
      if (newInp) {
        newInp.onmousedown = (e) => e.stopPropagation();
        newInp.onkeydown = (e) => {
          e.stopPropagation();
          if (e.key === 'Enter') { e.preventDefault(); commitNew(); }
          else if (e.key === 'Escape') { e.preventDefault(); _tpUiState.saving = false; rerender(); }
        };
      }

      containerEl.querySelectorAll('[data-tp-apply]').forEach((row) => {
        row.onclick = (e) => {
          if (e.target.closest('[data-tp-ren], [data-tp-del], input, button')) return;
          this.applyTypePreset(row.dataset.tpApply, clip);
        };
      });

      containerEl.querySelectorAll('[data-tp-ren]').forEach((btn) => {
        btn.onclick = (e) => {
          e.stopPropagation();
          _tpUiState.saving = false;
          _tpUiState.renamingId = btn.dataset.tpRen;
          rerender();
          const rinp = containerEl.querySelector(`[data-tp-ren-inp="${CSS.escape(_tpUiState.renamingId)}"]`);
          rinp?.focus();
          rinp?.select();
        };
      });

      containerEl.querySelectorAll('[data-tp-del]').forEach((btn) => {
        btn.onclick = (e) => {
          e.stopPropagation();
          this.deleteTypePreset(btn.dataset.tpDel);
          rerender();
        };
      });

      if (_tpUiState.renamingId) {
        const rid = _tpUiState.renamingId;
        const rinp = containerEl.querySelector(`[data-tp-ren-inp="${CSS.escape(rid)}"]`);
        const commitRen = (save) => {
          if (save && rinp && rinp.value.trim()) this.renameTypePreset(rid, rinp.value.trim());
          _tpUiState.renamingId = null;
          rerender();
        };
        containerEl.querySelector(`[data-tp-ren-ok="${CSS.escape(rid)}"]`)?.addEventListener('click', (e) => { e.stopPropagation(); commitRen(true); });
        containerEl.querySelector('[data-tp-ren-cancel]')?.addEventListener('click', (e) => { e.stopPropagation(); commitRen(false); });
        if (rinp) {
          rinp.onmousedown = (e) => e.stopPropagation();
          rinp.onkeydown = (e) => {
            e.stopPropagation();
            if (e.key === 'Enter') { e.preventDefault(); commitRen(true); }
            else if (e.key === 'Escape') { e.preventDefault(); commitRen(false); }
          };
        }
      }
    };

    // ------------------------------------------------------------------------
    // E) Compact Inspector Props (Type Presets + Point / Paragraph Box) + Exact Scroll Preservation!
    // ------------------------------------------------------------------------
    const origRenderFxDrawer = tl.renderFxDrawer.bind(tl);
    tl.renderFxDrawer = function (...args) {
      const body = document.getElementById('tl-fx-drawer-body');
      const savedScroll = body ? body.scrollTop : 0;
      origRenderFxDrawer(...args);
      if (this.fxDrawerOpen && this.fxDrawerTab === 'props') {
        const clip = this.getPrimarySelectedClip();
        if (clip && clip.kind === 'text' && body) {
          if (!body.querySelector('#chi-type-presets-panel')) {
            const presetHost = document.createElement('div');
            presetHost.id = 'chi-type-presets-panel';
            body.appendChild(presetHost);
            this.renderTypePresetsSection(presetHost, clip);
          }
        }
        if (clip && clip.kind === 'text' && body && !body.querySelector('#chi-textpro-panel')) {
          const tp = ensureTextProProps(clip);
          const wrap = document.createElement('div');
          wrap.id = 'chi-textpro-panel';
          wrap.innerHTML = `
            <div class="tl-fx-section">
              <div class="tl-fx-sec-hdr"><span>Text Layout</span><span>−</span></div>
              <div class="tl-fx-sec-body">
                <div class="tl-prop-row">
                  <span class="tl-prop-lbl">Mode</span>
                  <div class="tl-txt-btn-group">
                    <button type="button" class="tl-txt-mini ${!tp.boxMode ? 'active' : ''}" data-tp-box="0">Point</button>
                    <button type="button" class="tl-txt-mini ${tp.boxMode ? 'active' : ''}" data-tp-box="1">Paragraph</button>
                  </div>
                </div>
                ${tp.boxMode ? `
                  <div class="tl-prop-row">
                    <span class="tl-prop-lbl">Box Size</span>
                    <div class="tl-prop-inputs">
                      <label class="tl-prop-field"><input id="tp-box-w" type="number" min="80" max="4000" value="${Math.round(tp.boxWidth || 640)}" style="width:52px;"><span>W</span></label>
                      <label class="tl-prop-field"><input id="tp-box-h" type="number" min="40" max="4000" value="${Math.round(tp.boxHeight || 320)}" style="width:52px;"><span>H</span></label>
                    </div>
                  </div>
                ` : ''}
              </div>
            </div>
          `;
          body.appendChild(wrap);
          wrap.querySelectorAll('[data-tp-box]').forEach((b) => {
            b.onclick = () => {
              this.pushUndo();
              tp.boxMode = b.dataset.tpBox === '1';
              if (tp.boxMode) { tp.boxWidth = tp.boxWidth || 640; tp.boxHeight = tp.boxHeight || 320; }
              this.renderFxDrawer();
              this.requestCompRender();
              this.updateMonitorGizmo();
            };
          });
          const bwEl = wrap.querySelector('#tp-box-w'), bhEl = wrap.querySelector('#tp-box-h');
          if (bwEl) {
            bwEl.oninput = () => { tp.boxWidth = Math.max(80, Number(bwEl.value) || 640); this.requestCompRender(); this.updateMonitorGizmo(); };
            this.bindScrubbyNumber?.(bwEl);
          }
          if (bhEl) {
            bhEl.oninput = () => { tp.boxHeight = Math.max(40, Number(bhEl.value) || 320); this.requestCompRender(); this.updateMonitorGizmo(); };
            this.bindScrubbyNumber?.(bhEl);
          }
        }
      }
      // Always restore exact Inspector Props scroll position AFTER all wrapper sections have mounted!
      if (body && savedScroll > 0) {
        body.scrollTop = savedScroll;
        requestAnimationFrame(() => { if (body) body.scrollTop = savedScroll; });
      }
    };

    wireTypeTool();
    setTimeout(wireTypeTool, 400);
  }

  function boot() {
    if (window.__chi || window.__grainrad_timeline) installTextPro();
    else {
      const iv = setInterval(() => {
        if (window.__chi || window.__grainrad_timeline) { clearInterval(iv); installTextPro(); }
      }, 60);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
