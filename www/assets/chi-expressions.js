/* ============================================================================
   chi-expressions.js — After Effects-Compatible JavaScript Expression Engine
   Supports real AE expressions pasted directly from the internet:
   - wiggle(freq, amp, octaves, amp_mult, t), temporalWiggle(), smooth()
   - loopOut("cycle"|"pingpong"|"offset"|"continue", numKeyframes), loopIn()
   - linear(), ease(), easeIn(), easeOut(), clamp(), degreesToRadians(), radiansToDegrees()
   - random(), gaussRandom(), seedRandom(), noise(), posterizeTime()
   - add(), sub(), mul(), div(), length(), normalize(), dot(), cross(), lookAt()
   - rgbToHsl(), hslToRgb(), timeToFrames(), framesToTime(), timeToTimecode()
   - time, inPoint, outPoint, index, name, width, height, value, valueAtTime(t)
   - velocity, velocityAtTime(t), speed, speedAtTime(t), numKeys, key(n), nearestKey(t)
   - thisLayer, thisComp, thisProperty, parent, hasParent, comp("Name").layer("Name")
   - effect("Expression Controls")("Slider"), text.sourceText & text.sourceText.style
   - Expression Selector context: textIndex, textTotal, selectorValue
   - Alt+Click any timeline stopwatch (or click fx icon) to edit expressions inline!
   ============================================================================ */
(function () {
  'use strict';

  const clampNum = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const isArr = Array.isArray;

  // --------------------------------------------------------------------------
  // 1. Deterministic PRNG & Smooth Perlin Gradient Noise (True AE wiggle/noise)
  // --------------------------------------------------------------------------
  function hashStr32(str) {
    let h = 2166136261 >>> 0;
    const s = String(str ?? '');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }

  function mulberry32(seed) {
    let a = (seed >>> 0) || 1;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function grad1D(ix, seed) {
    let h = Math.imul(ix ^ (seed * 374761393), 668265263) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    h = (h ^ (h >>> 16)) >>> 0;
    return (h / 2147483648) - 1.0; // [-1, 1]
  }

  function fade(t) {
    return t * t * t * (t * (t * 6 - 15) + 10);
  }

  function noise1D(x, seed = 1337) {
    const i0 = Math.floor(x);
    const f = x - i0;
    const u = fade(f);
    const g0 = grad1D(i0, seed);
    const g1 = grad1D(i0 + 1, seed);
    // Smooth gradient/value hybrid matching AE's organic wiggle amplitude (~[-1, 1])
    const v0 = g0 * (0.55 + 0.45 * f);
    const v1 = g1 * (0.55 + 0.45 * (f - 1));
    return clampNum((v0 + (v1 - v0) * u) * 1.45, -1, 1);
  }

  function noise2D(x, y, seed = 1337) {
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = x - ix, fy = y - iy;
    const ux = fade(fx), uy = fade(fy);
    const h = (a, b) => grad1D(a * 73856093 ^ b * 19349663, seed);
    const n00 = h(ix, iy), n10 = h(ix + 1, iy);
    const n01 = h(ix, iy + 1), n11 = h(ix + 1, iy + 1);
    const nx0 = n00 + (n10 - n00) * ux;
    const nx1 = n01 + (n11 - n01) * ux;
    return nx0 + (nx1 - nx0) * uy;
  }

  function noise3D(x, y, z, seed = 1337) {
    const iz = Math.floor(z), fz = z - iz, uz = fade(fz);
    const a = noise2D(x, y, seed ^ Math.imul(iz, 83492791));
    const b = noise2D(x, y, seed ^ Math.imul(iz + 1, 83492791));
    return a + (b - a) * uz;
  }

  function fbmNoise1D(x, octaves = 1, ampMult = 0.5, seed = 1337) {
    const oct = clampNum(Math.round(octaves || 1), 1, 8);
    let sum = 0, amp = 1, freq = 1, norm = 0;
    for (let i = 0; i < oct; i++) {
      sum += noise1D(x * freq, seed + i * 1013) * amp;
      norm += amp;
      freq *= 2.0;
      amp *= (ampMult ?? 0.5);
    }
    return norm > 0 ? sum / norm : 0;
  }

  // --------------------------------------------------------------------------
  // 2. AE Vector Math & Interpolation Helpers
  // --------------------------------------------------------------------------
  function vecOp(a, b, fn) {
    if (isArr(a) && isArr(b)) {
      const len = Math.max(a.length, b.length);
      const out = new Array(len);
      for (let i = 0; i < len; i++) out[i] = fn(Number(a[i] ?? 0), Number(b[i] ?? 0));
      return out;
    }
    if (isArr(a)) return a.map((v) => fn(Number(v), Number(b)));
    if (isArr(b)) return b.map((v) => fn(Number(a), Number(v)));
    return fn(Number(a), Number(b));
  }

  const aeAdd = (a, b) => vecOp(a, b, (x, y) => x + y);
  const aeSub = (a, b) => vecOp(a, b, (x, y) => x - y);
  const aeMul = (a, b) => vecOp(a, b, (x, y) => x * y);
  const aeDiv = (a, b) => vecOp(a, b, (x, y) => (Math.abs(y) < 1e-9 ? 0 : x / y));

  function aeLength(a, b) {
    if (b !== undefined) a = aeSub(a, b);
    if (!isArr(a)) return Math.abs(Number(a) || 0);
    let s = 0;
    for (let i = 0; i < a.length; i++) s += (Number(a[i]) || 0) ** 2;
    return Math.sqrt(s);
  }

  function aeNormalize(v) {
    if (!isArr(v)) return v >= 0 ? 1 : -1;
    const len = aeLength(v);
    if (len < 1e-9) return v.map(() => 0);
    return v.map((x) => x / len);
  }

  function aeDot(a, b) {
    if (!isArr(a) || !isArr(b)) return Number(a) * Number(b);
    let s = 0;
    const n = Math.min(a.length, b.length);
    for (let i = 0; i < n; i++) s += Number(a[i]) * Number(b[i]);
    return s;
  }

  function aeCross(a, b) {
    const ax = Number(a?.[0] || 0), ay = Number(a?.[1] || 0), az = Number(a?.[2] || 0);
    const bx = Number(b?.[0] || 0), by = Number(b?.[1] || 0), bz = Number(b?.[2] || 0);
    return [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
  }

  function aeLookAt(fromPt, atPt) {
    const dx = Number(atPt?.[0] || 0) - Number(fromPt?.[0] || 0);
    const dy = Number(atPt?.[1] || 0) - Number(fromPt?.[1] || 0);
    const dz = Number(atPt?.[2] || 0) - Number(fromPt?.[2] || 0);
    const horiz = Math.hypot(dx, dz);
    const rotY = (Math.atan2(dx, dz) * 180) / Math.PI;
    const rotX = (-Math.atan2(dy, horiz) * 180) / Math.PI;
    return [rotX, rotY, 0];
  }

  function aeClamp(val, lo, hi) {
    if (isArr(val)) {
      return val.map((v, i) => clampNum(Number(v), isArr(lo) ? Number(lo[i] ?? lo[0]) : Number(lo), isArr(hi) ? Number(hi[i] ?? hi[0]) : Number(hi)));
    }
    return clampNum(Number(val), Number(lo), Number(hi));
  }

  function lerpAny(v1, v2, f) {
    if (isArr(v1) && isArr(v2)) {
      const len = Math.max(v1.length, v2.length);
      const out = new Array(len);
      for (let i = 0; i < len; i++) {
        const a = Number(v1[i] ?? 0), b = Number(v2[i] ?? 0);
        out[i] = a + (b - a) * f;
      }
      return out;
    }
    return Number(v1) + (Number(v2) - Number(v1)) * f;
  }

  function interpHelper(curveFn, args) {
    let t, tMin, tMax, v1, v2;
    if (args.length === 3) {
      [t, v1, v2] = args;
      tMin = 0; tMax = 1;
    } else {
      [t, tMin, tMax, v1, v2] = args;
    }
    const denom = tMax - tMin;
    const u = Math.abs(denom) < 1e-9 ? (t >= tMax ? 1 : 0) : clampNum((t - tMin) / denom, 0, 1);
    return lerpAny(v1, v2, curveFn(u));
  }

  const aeLinear = (...args) => interpHelper((u) => u, args);
  const aeEase = (...args) => interpHelper((u) => u * u * (3 - 2 * u), args);
  const aeEaseIn = (...args) => interpHelper((u) => u * u * u, args);
  const aeEaseOut = (...args) => interpHelper((u) => 1 - Math.pow(1 - u, 3), args);

  function rgbToHsl(rgba) {
    const r = clampNum(Number(rgba?.[0] || 0), 0, 1);
    const g = clampNum(Number(rgba?.[1] || 0), 0, 1);
    const b = clampNum(Number(rgba?.[2] || 0), 0, 1);
    const a = rgba?.[3] !== undefined ? Number(rgba[3]) : 1;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0;
    const l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h /= 6;
    }
    return [h, s, l, a];
  }

  function hslToRgb(hsla) {
    const h = ((Number(hsla?.[0] || 0) % 1) + 1) % 1;
    const s = clampNum(Number(hsla?.[1] || 0), 0, 1);
    const l = clampNum(Number(hsla?.[2] || 0), 0, 1);
    const a = hsla?.[3] !== undefined ? Number(hsla[3]) : 1;
    if (s === 0) return [l, l, l, a];
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    const hue2rgb = (t) => {
      let tt = t;
      if (tt < 0) tt += 1;
      if (tt > 1) tt -= 1;
      if (tt < 1 / 6) return p + (q - p) * 6 * tt;
      if (tt < 1 / 2) return q;
      if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
      return p;
    };
    return [hue2rgb(h + 1 / 3), hue2rgb(h), hue2rgb(h - 1 / 3), a];
  }

  function hexToRgba01(hex) {
    const s = String(hex || '#ffffff').replace('#', '');
    if (s.length === 3) {
      return [parseInt(s[0] + s[0], 16) / 255, parseInt(s[1] + s[1], 16) / 255, parseInt(s[2] + s[2], 16) / 255, 1];
    }
    if (s.length >= 6) {
      return [parseInt(s.slice(0, 2), 16) / 255, parseInt(s.slice(2, 4), 16) / 255, parseInt(s.slice(4, 6), 16) / 255, 1];
    }
    return [1, 1, 1, 1];
  }

  function rgba01ToHex(arr) {
    if (typeof arr === 'string') return arr;
    if (!isArr(arr)) return '#ffffff';
    const c = (i) => Math.round(clampNum(Number(arr[i] ?? 0), 0, 1) * 255).toString(16).padStart(2, '0');
    return `#${c(0)}${c(1)}${c(2)}`;
  }

  // --------------------------------------------------------------------------
  // 3. AE Expression Compiler (Supports ExtendScript/JS Last-Expression Return!)
  // --------------------------------------------------------------------------
  const compiledCache = new Map();

  // AE allows implicit undeclared variables (`amp = 0.1; freq = 2;`) AND implicit
  // completion-value return of the last statement (including inside `if/else` blocks!).
  // Using `with (__env)` inside a non-strict Function lets standard AE expressions
  // pasted straight from the internet work without `var`/`return` edits!
  function rewriteImplicitReturn(src) {
    const code = String(src || '').trim();
    if (!code) return 'return value;';
    // Already contains an explicit top-level `return ` -> run as-is
    if (/\breturn\b/.test(code)) return code;

    // Fast path: single expression (no semicolons/newlines/blocks) -> `return (code);`
    try {
      // eslint-disable-next-line no-new-func
      new Function(`return (\n${code}\n);`);
      return `return (\n${code}\n);`;
    } catch {}

    // Multi-statement AE script: evaluate via Function returning completion value via indirect eval inside `with(__env)`.
    // Note: Indirect/direct eval of a statement list in JS natively returns the EXACT ECMAScript completion value —
    // including `if (t < 0) { 100; } else { 100 * Math.cos(...); }` — 100% identical to After Effects' JS engine!
    return `return eval(${JSON.stringify(code)});`;
  }

  function compileExpression(code) {
    const key = String(code || '').trim();
    if (compiledCache.has(key)) return compiledCache.get(key);
    const body = `with (__env) {\n${rewriteImplicitReturn(key)}\n}`;
    let fn = null;
    let err = null;
    try {
      // eslint-disable-next-line no-new-func
      fn = new Function('__env', body);
    } catch (e) {
      err = e.message || String(e);
    }
    const entry = { fn, err };
    if (compiledCache.size > 400) compiledCache.clear();
    compiledCache.set(key, entry);
    return entry;
  }

  // --------------------------------------------------------------------------
  // 4. Keyframe Curve Evaluation Helper (Matches timeline-studio.js!)
  // --------------------------------------------------------------------------
  function evalCubicBezier(x, x1, y1, x2, y2) {
    const tTarget = clampNum(x, 0, 1);
    if (tTarget <= 0) return 0;
    if (tTarget >= 1) return 1;
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const sx = (u) => ((ax * u + bx) * u + cx) * u;
    const dx = (u) => (3 * ax * u + 2 * bx) * u + cx;
    const sy = (u) => ((ay * u + by) * u + cy) * u;
    let u = tTarget;
    for (let i = 0; i < 6; i++) {
      const e = sx(u) - tTarget;
      if (Math.abs(e) < 1e-5) return sy(u);
      const d = dx(u);
      if (Math.abs(d) < 1e-6) break;
      u = clampNum(u - e / d, 0, 1);
    }
    return sy(u);
  }

  function evalKfList(baseVal, kfList, localT) {
    if (!Array.isArray(kfList) || kfList.length === 0) return baseVal;
    if (localT <= kfList[0].t) return kfList[0].v;
    const last = kfList[kfList.length - 1];
    if (localT >= last.t) return last.v;
    for (let i = 0; i < kfList.length - 1; i++) {
      const a = kfList[i], b = kfList[i + 1];
      if (localT >= a.t && localT <= b.t) {
        if (a.ease === 'hold' || a.outType === 'hold' || typeof a.v !== 'number' || typeof b.v !== 'number') return a.v;
        const frac = clampNum((localT - a.t) / Math.max(1e-6, b.t - a.t), 0, 1);
        let e = frac;
        if (a.ease !== 'linear') {
          const bz = Array.isArray(a.bezier) && a.bezier.length === 4
            ? a.bezier
            : (a.ease === 'easeIn' ? [0.42, 0, 1, 1] : a.ease === 'easeOut' ? [0, 0, 0.58, 1] : [0.33, 0, 0.67, 1]);
          e = evalCubicBezier(frac, bz[0], bz[1], bz[2], bz[3]);
        }
        return a.v + (b.v - a.v) * e;
      }
    }
    return last.v;
  }

  // --------------------------------------------------------------------------
  // 5. Text Source Style Proxy (AE 17+ `text.sourceText.style` API!)
  // --------------------------------------------------------------------------
  function createTextStyleProxy(clip, baseText) {
    const tp = clip?.textProps || {};
    const styleState = {
      text: baseText,
      font: tp.fontFamily || 'Geist',
      fontSize: tp.fontSize ?? 96,
      fillColor: hexToRgba01(tp.color || '#ffffff').slice(0, 3),
      applyFill: tp.fillEnabled !== false,
      strokeColor: hexToRgba01(tp.strokeColor || '#000000').slice(0, 3),
      applyStroke: (tp.strokeWidth || 0) > 0,
      strokeWidth: tp.strokeWidth ?? 0,
      tracking: tp.tracking ?? 0,
      leading: (tp.lineHeight ?? 1.18) * (tp.fontSize ?? 96),
      _touched: {},
    };
    const api = {
      __chiTextStyle: true,
      get font() { return styleState.font; },
      get fontSize() { return styleState.fontSize; },
      get fillColor() { return styleState.fillColor; },
      get applyFill() { return styleState.applyFill; },
      get strokeColor() { return styleState.strokeColor; },
      get applyStroke() { return styleState.applyStroke; },
      get strokeWidth() { return styleState.strokeWidth; },
      get tracking() { return styleState.tracking; },
      get leading() { return styleState.leading; },
      setText(t) { styleState.text = String(t ?? ''); styleState._touched.text = true; return api; },
      setFont(f) { styleState.font = String(f || 'Geist'); styleState._touched.font = true; return api; },
      setFontSize(s) { styleState.fontSize = Number(s) || 48; styleState._touched.fontSize = true; return api; },
      setFillColor(c) { styleState.fillColor = isArr(c) ? c : hexToRgba01(c); styleState._touched.fillColor = true; return api; },
      setApplyFill(b) { styleState.applyFill = Boolean(b); styleState._touched.applyFill = true; return api; },
      setStrokeColor(c) { styleState.strokeColor = isArr(c) ? c : hexToRgba01(c); styleState._touched.strokeColor = true; return api; },
      setApplyStroke(b) { styleState.applyStroke = Boolean(b); styleState._touched.applyStroke = true; return api; },
      setStrokeWidth(w) { styleState.strokeWidth = Number(w) || 0; styleState._touched.strokeWidth = true; return api; },
      setTracking(t) { styleState.tracking = Number(t) || 0; styleState._touched.tracking = true; return api; },
      setLeading(l) { styleState.leading = Number(l) || 60; styleState._touched.leading = true; return api; },
      _extract() { return styleState; },
      toString() { return styleState.text; },
      valueOf() { return styleState.text; },
    };
    return api;
  }

  // --------------------------------------------------------------------------
  // 6. Core AE Expression Evaluation Context
  // --------------------------------------------------------------------------
  const EXPRESSION_PRESETS = [
    { label: 'Wiggle (7, 7)', code: 'wiggle(7, 7)' },
    { label: 'Wiggle Subtle (2, 7)', code: 'wiggle(2, 7)' },
    { label: 'Wiggle Posterized (12 fps)', code: 'posterizeTime(12);\nwiggle(7, 7)' },
    { label: 'Wiggle X Only (7, 7)', code: 'w = wiggle(7, 7);\n[w[0], value[1]]' },
    { label: 'Loop Out (Cycle)', code: 'loopOut("cycle")' },
    { label: 'Loop Out (PingPong)', code: 'loopOut("pingpong")' },
    { label: 'Loop Out (Offset)', code: 'loopOut("offset")' },
    { label: 'Inertial Bounce (Keyframes)', code: 'amp = 0.08;\nfreq = 2.5;\ndecay = 4.0;\nn = 0;\nif (numKeys > 0) {\n  n = nearestKey(time).index;\n  if (key(n).time > time) n--;\n}\nt = (n == 0) ? 0 : (time - key(n).time);\nif (n > 0 && t < 1.5) {\n  v = velocityAtTime(key(n).time - thisComp.frameDuration / 10);\n  add(value, mul(v, amp * Math.sin(freq * t * 2 * Math.PI) / Math.exp(decay * t)));\n} else {\n  value;\n}' },
    { label: 'Pendulum Swing', code: 'Math.sin(time * 3) * 18' },
    { label: 'Counter (Source Text)', code: 'Math.round(linear(time, inPoint, outPoint, 0, 1000)).toLocaleString()' },
    { label: 'Timecode (Source Text)', code: 'timeToTimecode(time)' },
  ];

  let _evalDepth = 0;

  function installExpressions() {
    const tl = window.__chi || window.__grainrad_timeline;
    if (!tl || tl._chiExprInstalled) return;
    tl._chiExprInstalled = true;

    const getClipLayerIndex = (clip) => {
      if (!clip) return 1;
      const ti = tl.tracks.findIndex((t) => t.id === clip.trackId);
      return ti >= 0 ? ti + 1 : 1;
    };

    const evalRawPropAtCompTime = (clip, prop, compT, skipExpr = false) => {
      const localT = clampNum(compT - clip.start, 0, clip.duration);
      const kf = clip.keyframes || {};
      const tr = clip.transform || {};

      const readScalar = (p, defVal) => {
        const base = tl.getPropBaseValue ? tl.getPropBaseValue(clip, p) : defVal;
        const val = evalKfList(base ?? defVal, kf[p], localT);
        if (!skipExpr && clip.expressions?.[p]?.enabled && clip.expressions[p].code) {
          return evaluatePropertyExpression(clip, p, val, compT);
        }
        return val;
      };

      if (prop === 'pos' || prop === 'position') {
        const cx = (tl.comp.width || 1920) / 2;
        const cy = (tl.comp.height || 1080) / 2;
        const x = Number(evalKfList(tr.x ?? 0, kf.x, localT));
        const y = Number(evalKfList(tr.y ?? 0, kf.y, localT));
        const z = Number(evalKfList(tr.z ?? 0, kf.z, localT));
        const vec = clip.is3D ? [cx + x, cy + y, z] : [cx + x, cy + y];
        if (!skipExpr && clip.expressions?.pos?.enabled && clip.expressions.pos.code) {
          return evaluatePropertyExpression(clip, 'pos', vec, compT);
        }
        return vec;
      }
      if (prop === 'anchor' || prop === 'anchorPoint') {
        const ax = Number(evalKfList(tr.anchorX ?? 0, kf.anchorX, localT));
        const ay = Number(evalKfList(tr.anchorY ?? 0, kf.anchorY, localT));
        const az = Number(evalKfList(tr.anchorZ ?? 0, kf.anchorZ, localT));
        const vec = clip.is3D ? [ax, ay, az] : [ax, ay];
        if (!skipExpr && clip.expressions?.anchor?.enabled && clip.expressions.anchor.code) {
          return evaluatePropertyExpression(clip, 'anchor', vec, compT);
        }
        return vec;
      }
      if (prop === 'scaleVec') {
        if (clip.separateScale) {
          const sx = Number(evalKfList(tr.scaleX ?? tr.scale ?? 100, kf.scaleX, localT));
          const sy = Number(evalKfList(tr.scaleY ?? tr.scale ?? 100, kf.scaleY, localT));
          const sz = Number(evalKfList(tr.scaleZ ?? tr.scale ?? 100, kf.scaleZ, localT));
          return clip.is3D ? [sx, sy, sz] : [sx, sy];
        }
        const s = Number(readScalar('scale', 100));
        return clip.is3D ? [s, s, s] : [s, s];
      }
      return readScalar(prop, 0);
    };

    const getKeyframesForProp = (clip, prop) => {
      const kf = clip.keyframes || {};
      const cx = (tl.comp.width || 1920) / 2;
      const cy = (tl.comp.height || 1080) / 2;
      if (prop === 'pos') {
        const times = new Set();
        for (const k of (kf.x || [])) times.add(k.t);
        for (const k of (kf.y || [])) times.add(k.t);
        if (clip.is3D) for (const k of (kf.z || [])) times.add(k.t);
        const sorted = [...times].sort((a, b) => a - b);
        return sorted.map((t, i) => ({
          index: i + 1,
          t,
          time: clip.start + t,
          value: clip.is3D
            ? [cx + Number(evalKfList(clip.transform?.x ?? 0, kf.x, t)), cy + Number(evalKfList(clip.transform?.y ?? 0, kf.y, t)), Number(evalKfList(clip.transform?.z ?? 0, kf.z, t))]
            : [cx + Number(evalKfList(clip.transform?.x ?? 0, kf.x, t)), cy + Number(evalKfList(clip.transform?.y ?? 0, kf.y, t))],
        }));
      }
      const list = kf[prop] || [];
      return list.map((k, i) => ({ index: i + 1, t: k.t, time: clip.start + k.t, value: k.v }));
    };

    function makePropertyProxy(clip, prop, compT, extraCtx = null) {
      const fps = Math.max(1, tl.comp.fps || 30);
      const dt = 1 / (fps * 10);
      const keys = getKeyframesForProp(clip, prop);
      const seedBase = hashStr32(`${clip.id}|${prop}`);

      const rawAt = (tComp) => {
        if (extraCtx && typeof extraCtx.valueAtTime === 'function') return extraCtx.valueAtTime(tComp);
        return evalRawPropAtCompTime(clip, prop, tComp, true);
      };

      const velocityAtTime = (tComp) => {
        const a = rawAt(tComp - dt);
        const b = rawAt(tComp + dt);
        return aeDiv(aeSub(b, a), 2 * dt);
      };

      const speedAtTime = (tComp) => aeLength(velocityAtTime(tComp));

      const wiggleFn = (freq = 2, amp = 20, octaves = 1, ampMult = 0.5, tOverride = undefined) => {
        const t = tOverride !== undefined ? Number(tOverride) : compT;
        const base = rawAt(t);
        const f = Number(freq) || 0;
        const a = Number(amp) || 0;
        if (isArr(base)) {
          return base.map((v, axis) => Number(v) + fbmNoise1D(t * f + axis * 31.7, octaves, ampMult, seedBase + axis * 7919) * a);
        }
        return Number(base) + fbmNoise1D(t * f, octaves, ampMult, seedBase) * a;
      };

      const temporalWiggleFn = (freq = 2, amp = 0.5, octaves = 1, ampMult = 0.5, tOverride = undefined) => {
        const t = tOverride !== undefined ? Number(tOverride) : compT;
        const tw = t + fbmNoise1D(t * (Number(freq) || 0), octaves, ampMult, seedBase + 5519) * (Number(amp) || 0);
        return rawAt(tw);
      };

      const smoothFn = (widthSec = 0.2, samples = 5, tOverride = undefined) => {
        const t = tOverride !== undefined ? Number(tOverride) : compT;
        const n = clampNum(Math.round(samples || 5), 1, 25);
        if (n <= 1) return rawAt(t);
        const w = Math.max(0.001, Number(widthSec) || 0.2);
        let acc = null;
        for (let i = 0; i < n; i++) {
          const frac = (i / (n - 1)) - 0.5;
          const v = rawAt(t + frac * w);
          acc = acc === null ? v : aeAdd(acc, v);
        }
        return aeDiv(acc, n);
      };

      const loopHelper = (isOut, type = 'cycle', numKfs = 0, useDur = false) => {
        if (keys.length < 2) return rawAt(compT);
        const mode = String(type || 'cycle').toLowerCase();
        const kLast = keys[keys.length - 1];
        const kFirst = keys[0];

        if (isOut) {
          if (compT <= kLast.time) return rawAt(compT);
          if (mode === 'continue') {
            const vEnd = velocityAtTime(kLast.time - dt);
            return aeAdd(kLast.value, aeMul(vEnd, compT - kLast.time));
          }
          let tStart;
          if (useDur && numKfs > 0) tStart = Math.max(kFirst.time, kLast.time - numKfs);
          else {
            const segCount = (numKfs > 0) ? Math.min(keys.length - 1, Math.round(numKfs)) : (keys.length - 1);
            tStart = keys[keys.length - 1 - segCount].time;
          }
          const span = Math.max(1e-5, kLast.time - tStart);
          const elapsed = compT - tStart;
          const cycles = Math.floor(elapsed / span);
          const rem = elapsed - cycles * span;
          if (mode === 'pingpong') {
            const tEval = (cycles % 2 === 1) ? (kLast.time - rem) : (tStart + rem);
            return rawAt(tEval);
          }
          if (mode === 'offset') {
            const delta = aeSub(kLast.value, rawAt(tStart));
            return aeAdd(rawAt(tStart + rem), aeMul(delta, cycles));
          }
          return rawAt(tStart + rem);
        } else {
          if (compT >= kFirst.time) return rawAt(compT);
          if (mode === 'continue') {
            const vStart = velocityAtTime(kFirst.time + dt);
            return aeAdd(kFirst.value, aeMul(vStart, compT - kFirst.time));
          }
          let tEnd;
          if (useDur && numKfs > 0) tEnd = Math.min(kLast.time, kFirst.time + numKfs);
          else {
            const segCount = (numKfs > 0) ? Math.min(keys.length - 1, Math.round(numKfs)) : (keys.length - 1);
            tEnd = keys[segCount].time;
          }
          const span = Math.max(1e-5, tEnd - kFirst.time);
          const back = kFirst.time - compT;
          const cycles = Math.floor(back / span) + 1;
          const rem = span - (back - (cycles - 1) * span);
          if (mode === 'pingpong') {
            const tEval = (cycles % 2 === 1) ? (tEnd - rem) : (kFirst.time + rem);
            return rawAt(tEval);
          }
          if (mode === 'offset') {
            const delta = aeSub(rawAt(tEnd), kFirst.value);
            return aeSub(rawAt(kFirst.time + rem), aeMul(delta, cycles));
          }
          return rawAt(kFirst.time + rem);
        }
      };

      const keyFn = (idx) => {
        const i = Math.round(Number(idx)) - 1;
        return keys[i] || { index: 0, time: 0, value: rawAt(compT) };
      };

      const nearestKeyFn = (tComp) => {
        if (keys.length === 0) return { index: 0, time: 0, value: rawAt(compT) };
        let best = keys[0], bestD = Math.abs(keys[0].time - tComp);
        for (let i = 1; i < keys.length; i++) {
          const d = Math.abs(keys[i].time - tComp);
          if (d < bestD) { bestD = d; best = keys[i]; }
        }
        return best;
      };

      const curVal = rawAt(compT);
      return {
        name: prop,
        propertyIndex: 1,
        value: curVal,
        numKeys: keys.length,
        valueAtTime: rawAt,
        velocity: velocityAtTime(compT),
        velocityAtTime,
        speed: speedAtTime(compT),
        speedAtTime,
        key: keyFn,
        nearestKey: nearestKeyFn,
        wiggle: wiggleFn,
        temporalWiggle: temporalWiggleFn,
        smooth: smoothFn,
        loopOut: (type = 'cycle', n = 0) => loopHelper(true, type, n, false),
        loopIn: (type = 'cycle', n = 0) => loopHelper(false, type, n, false),
        loopOutDuration: (type = 'cycle', d = 0) => loopHelper(true, type, d, true),
        loopInDuration: (type = 'cycle', d = 0) => loopHelper(false, type, d, true),
        valueOf() { return curVal; },
        toString() { return String(curVal); },
      };
    }

    function makeLayerProxy(clip, compT) {
      if (!clip) return null;
      const idx = getClipLayerIndex(clip);
      const getW = () => {
        if (clip.kind === 'shape') return clip.shapeProps?.width || 300;
        if (clip.kind === 'text') return Math.round((clip._lastTextBounds?.halfW || 150) * 2);
        return tl.comp.width || 1920;
      };
      const getH = () => {
        if (clip.kind === 'shape') return clip.shapeProps?.height || 220;
        if (clip.kind === 'text') return Math.round((clip._lastTextBounds?.halfH || 60) * 2);
        return tl.comp.height || 1080;
      };
      const posVal = () => evalRawPropAtCompTime(clip, 'pos', compT, false);
      const scaleVal = () => evalRawPropAtCompTime(clip, 'scaleVec', compT, false);
      const rotVal = () => Number(evalRawPropAtCompTime(clip, 'rotation', compT, false));
      const opVal = () => Number(evalRawPropAtCompTime(clip, 'opacity', compT, false));
      const ancVal = () => evalRawPropAtCompTime(clip, 'anchor', compT, false);

      const transformObj = {
        get position() { return posVal(); },
        get scale() { return scaleVal(); },
        get rotation() { return rotVal(); },
        get xRotation() { return Number(evalRawPropAtCompTime(clip, 'rotX', compT, false)); },
        get yRotation() { return Number(evalRawPropAtCompTime(clip, 'rotY', compT, false)); },
        get zRotation() { return rotVal(); },
        get opacity() { return opVal(); },
        get anchorPoint() { return ancVal(); },
      };

      const effectFn = (fxQuery) => {
        const list = clip.effects || [];
        let fx = null;
        if (typeof fxQuery === 'number') {
          fx = list[Math.round(fxQuery) - 1] || null;
        } else {
          const q = String(fxQuery || '').toLowerCase();
          fx = list.find((f) => {
            const dn = (tl.getEffectDisplayName?.(f.effectId) || f.effectId || '').toLowerCase();
            return dn === q || dn.includes(q) || f.effectId.toLowerCase() === q
              || (f.effectId === 'ae_expr_controls' && (q.includes('slider') || q.includes('checkbox') || q.includes('color') || q.includes('point') || q.includes('angle') || q.includes('dropdown') || q.includes('expression')));
          }) || null;
        }
        return (paramQuery) => {
          if (!fx) return 0;
          const lt = clampNum(compT - clip.start, 0, clip.duration);
          const evalFx = tl.evaluateClipEffectAt ? tl.evaluateClipEffectAt(clip, fx, lt) : fx;
          const bag = evalFx.effectId?.startsWith('ae_')
            ? (evalFx.effectSettings?.ae?.[evalFx.effectId] || {})
            : (evalFx.effectId?.startsWith('am_')
              ? (evalFx.effectSettings?.am?.[evalFx.effectId] || {})
              : (evalFx.effectSettings?.[evalFx.effectId] || {}));
          const keys = Object.keys(bag);
          if (typeof paramQuery === 'number') {
            const k = keys[Math.round(paramQuery) - 1];
            return k !== undefined ? bag[k] : 0;
          }
          const pq = String(paramQuery || '').toLowerCase();
          if (pq === 'point' && ('pointX' in bag || 'pointY' in bag)) return [Number(bag.pointX || 0), Number(bag.pointY || 0)];
          if (pq === 'color' && 'color' in bag) return hexToRgba01(bag.color);
          const exact = keys.find((k) => k.toLowerCase() === pq || k.toLowerCase().includes(pq));
          if (exact !== undefined) return bag[exact];
          // Map AE control labels like "Slider" -> slider, "Checkbox" -> checkbox, "Angle" -> angle, "Menu" -> menu
          for (const alias of ['slider', 'checkbox', 'angle', 'menu', 'color']) {
            if (pq.includes(alias) && alias in bag) return alias === 'color' ? hexToRgba01(bag[alias]) : bag[alias];
          }
          return 0;
        };
      };

      const layerObj = {
        index: idx,
        name: clip.name || `Layer ${idx}`,
        inPoint: clip.start || 0,
        outPoint: (clip.start || 0) + (clip.duration || 5),
        startTime: (clip.start || 0) - (clip.trimIn || 0),
        get width() { return getW(); },
        get height() { return getH(); },
        get hasParent() { return Boolean(clip.parentId); },
        get parent() {
          const p = clip.parentId ? tl.clips.find((c) => c.id === clip.parentId) : null;
          return p ? makeLayerProxy(p, compT) : null;
        },
        transform: transformObj,
        get position() { return posVal(); },
        get scale() { return scaleVal(); },
        get rotation() { return rotVal(); },
        get opacity() { return opVal(); },
        get anchorPoint() { return ancVal(); },
        effect: effectFn,
        sourceRectAtTime() {
          const w = getW(), h = getH();
          return { top: -h / 2, left: -w / 2, width: w, height: h };
        },
        get text() {
          const baseTxt = clip.textProps?.text ?? '';
          const styleProxy = createTextStyleProxy(clip, baseTxt);
          const stObj = new String(baseTxt);
          stObj.style = styleProxy;
          stObj.value = baseTxt;
          const animatorFn = (q) => {
            const anims = clip.textProps?.animators || [];
            let anim = null;
            if (typeof q === 'number') anim = anims[Math.max(0, Math.round(q) - 1)] || null;
            else anim = anims.find((a) => a && a.name === q) || anims[0] || null;
            const props = anim?.props || {};
            const propBag = new Proxy({}, {
              get(_, propName) {
                if (typeof propName !== 'string') return 0;
                if (propName in props) return Number(props[propName]) || 0;
                if (propName.startsWith('fontAxis') && propName.length >= 12) {
                  const rawTag = propName.slice(8);
                  const lowTag = rawTag.toLowerCase();
                  const upTag = rawTag.toUpperCase();
                  if (`fontAxis_${lowTag}` in props) return Number(props[`fontAxis_${lowTag}`]) || 0;
                  if (`fontAxis_${upTag}` in props) return Number(props[`fontAxis_${upTag}`]) || 0;
                  if (`fontAxis_${rawTag}` in props) return Number(props[`fontAxis_${rawTag}`]) || 0;
                }
                return 0;
              },
            });
            return { name: anim?.name || '', property: propBag };
          };
          return { sourceText: stObj, animator: animatorFn };
        },
      };
      return layerObj;
    }

    function makeCompProxy(compT, compOverride = null) {
      const cObj = compOverride || tl.comp;
      const clipsArr = compOverride ? (compOverride.clips || []) : tl.clips;
      const tracksArr = compOverride ? (compOverride.tracks || []) : tl.tracks;
      const fps = Math.max(1, cObj.fps || 30);
      return {
        name: cObj.name || 'Comp 1',
        width: cObj.width || 1920,
        height: cObj.height || 1080,
        duration: cObj.duration || 10,
        frameDuration: 1 / fps,
        fps,
        numLayers: tracksArr.length,
        layer(q) {
          if (typeof q === 'number') {
            const trk = tracksArr[Math.round(q) - 1];
            const c = trk ? clipsArr.find((x) => x.trackId === trk.id) : clipsArr[Math.round(q) - 1];
            return makeLayerProxy(c, compT);
          }
          const name = String(q || '').toLowerCase();
          const c = clipsArr.find((x) => (x.name || '').toLowerCase() === name)
            || clipsArr.find((x) => {
              const t = tracksArr.find((tr) => tr.id === x.trackId);
              return (t?.name || '').toLowerCase() === name;
            });
          return makeLayerProxy(c, compT);
        },
      };
    }

    function evaluateCode(code, clip, prop, baseValue, compT, extraVars = null) {
      if (!code || _evalDepth > 8) return { ok: true, value: baseValue };
      const compiled = compileExpression(code);
      if (compiled.err || !compiled.fn) {
        return { ok: false, value: baseValue, error: compiled.err || 'Compile error' };
      }

      _evalDepth++;
      try {
        const fps = Math.max(1, tl.comp.fps || 30);
        let effTime = compT;

        // Pre-scan `posterizeTime(fps)` so quantized time applies to the entire expression (exact AE semantics!)
        const ptMatch = /posterizeTime\s*\(\s*([^)]+)\s*\)/.exec(code);
        if (ptMatch) {
          const pFps = parseFloat(ptMatch[1]);
          if (Number.isFinite(pFps)) {
            effTime = pFps <= 0 ? (clip?.start || 0) : (Math.floor(compT * pFps + 1e-6) / pFps);
          }
        }

        const propProxy = makePropertyProxy(clip, prop, effTime, extraVars);
        const layerProxy = makeLayerProxy(clip, effTime);
        const compProxy = makeCompProxy(effTime);

        let rng = mulberry32(hashStr32(`${clip?.id || ''}|${prop}|${Math.round(effTime * fps)}`));
        const seedRandom = (seed = 0, timeless = false) => {
          const s = timeless
            ? hashStr32(`${clip?.id || ''}|${prop}|${seed}`)
            : hashStr32(`${clip?.id || ''}|${prop}|${seed}|${Math.round(effTime * fps)}`);
          rng = mulberry32(s);
        };
        const randScalar = (lo, hi) => {
          if (lo === undefined) return rng();
          if (hi === undefined) return rng() * Number(lo);
          return Number(lo) + rng() * (Number(hi) - Number(lo));
        };
        const aeRandom = (a, b) => {
          if (isArr(a) && isArr(b)) return a.map((v, i) => randScalar(v, b[i] ?? v));
          if (isArr(a) && b === undefined) return a.map((v) => randScalar(0, v));
          return randScalar(a, b);
        };
        const aeGaussRandom = (a, b) => {
          const g = () => {
            const u = Math.max(1e-6, rng()), v = rng();
            return clampNum(0.5 + (Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)) / 6, 0, 1);
          };
          const gs = (lo, hi) => (lo === undefined ? g() : (hi === undefined ? g() * Number(lo) : Number(lo) + g() * (Number(hi) - Number(lo))));
          if (isArr(a) && isArr(b)) return a.map((v, i) => gs(v, b[i] ?? v));
          if (isArr(a) && b === undefined) return a.map((v) => gs(0, v));
          return gs(a, b);
        };
        const aeNoise = (v) => {
          if (isArr(v)) {
            if (v.length >= 3) return noise3D(Number(v[0]), Number(v[1]), Number(v[2]), 1337);
            if (v.length === 2) return noise2D(Number(v[0]), Number(v[1]), 1337);
            return noise1D(Number(v[0]), 1337);
          }
          return noise1D(Number(v || 0), 1337);
        };

        const env = {
          // Core AE Globals
          time: effTime,
          inPoint: clip?.start || 0,
          outPoint: (clip?.start || 0) + (clip?.duration || 5),
          index: layerProxy?.index || 1,
          name: layerProxy?.name || '',
          width: layerProxy?.width || (tl.comp.width || 1920),
          height: layerProxy?.height || (tl.comp.height || 1080),
          hasParent: Boolean(clip?.parentId),
          parent: layerProxy?.parent || null,
          thisLayer: layerProxy,
          thisComp: compProxy,
          thisProperty: propProxy,
          comp: (name) => {
            const n = String(name || '').toLowerCase();
            if ((tl.comp.name || '').toLowerCase() === n) return compProxy;
            const pc = (tl.preComps || []).find((x) => (x.comp?.name || x.name || '').toLowerCase() === n);
            return pc ? makeCompProxy(effTime, { ...(pc.comp || {}), clips: pc.clips, tracks: pc.tracks }) : compProxy;
          },
          effect: layerProxy?.effect,
          text: layerProxy?.text,
          sourceRectAtTime: layerProxy?.sourceRectAtTime,

          // Current Property Shortcuts (AE allows calling `wiggle(...)`, `loopOut(...)`, `value`, `numKeys`, `key(n)` bare!)
          value: baseValue,
          valueAtTime: propProxy.valueAtTime,
          velocity: propProxy.velocity,
          velocityAtTime: propProxy.velocityAtTime,
          speed: propProxy.speed,
          speedAtTime: propProxy.speedAtTime,
          numKeys: propProxy.numKeys,
          key: propProxy.key,
          nearestKey: propProxy.nearestKey,
          wiggle: propProxy.wiggle,
          temporalWiggle: propProxy.temporalWiggle,
          smooth: propProxy.smooth,
          loopOut: propProxy.loopOut,
          loopIn: propProxy.loopIn,
          loopOutDuration: propProxy.loopOutDuration,
          loopInDuration: propProxy.loopInDuration,
          posterizeTime: () => {},

          // Interpolation, Random & Math
          linear: aeLinear,
          ease: aeEase,
          easeIn: aeEaseIn,
          easeOut: aeEaseOut,
          clamp: aeClamp,
          degreesToRadians: (d) => (Number(d) * Math.PI) / 180,
          radiansToDegrees: (r) => (Number(r) * 180) / Math.PI,
          seedRandom,
          random: aeRandom,
          gaussRandom: aeGaussRandom,
          noise: aeNoise,
          add: aeAdd,
          sub: aeSub,
          mul: aeMul,
          div: aeDiv,
          length: aeLength,
          normalize: aeNormalize,
          dot: aeDot,
          cross: aeCross,
          lookAt: aeLookAt,
          rgbToHsl,
          hslToRgb,
          timeToFrames: (t = effTime, f = fps) => Math.floor(Number(t) * Number(f) + 1e-4),
          framesToTime: (fr = 0, f = fps) => Number(fr) / Math.max(1, Number(f)),
          timeToTimecode: (t = effTime, base = fps) => {
            const b = Math.max(1, Math.round(Number(base) || fps));
            const tt = Math.max(0, Number(t) || 0);
            const totalF = Math.floor(tt * b + 1e-4);
            const ff = totalF % b;
            const totalS = Math.floor(totalF / b);
            const ss = totalS % 60;
            const mm = Math.floor(totalS / 60) % 60;
            const hh = Math.floor(totalS / 3600);
            return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}:${String(ff).padStart(2, '0')}`;
          },
          Math,
          Number,
          String,
          Array,
          Date,
          parseInt,
          parseFloat,
          isNaN,
          isFinite,
          ...(extraVars || {}),
        };

        const result = compiled.fn(env);
        if (result === undefined) return { ok: true, value: baseValue };
        return { ok: true, value: result };
      } catch (e) {
        return { ok: false, value: baseValue, error: e.message || String(e) };
      } finally {
        _evalDepth = Math.max(0, _evalDepth - 1);
      }
    }

    function evaluatePropertyExpression(clip, prop, baseValue, compT) {
      const expr = clip?.expressions?.[prop];
      if (!expr || !expr.enabled || !expr.code || !expr.code.trim()) return baseValue;
      const res = evaluateCode(expr.code, clip, prop, baseValue, compT, null);
      if (!clip._exprErrors) clip._exprErrors = {};
      if (!res.ok) {
        clip._exprErrors[prop] = res.error;
        return baseValue;
      }
      delete clip._exprErrors[prop];
      // Preserve expected type (number / array / color / string)
      if (typeof baseValue === 'number') {
        if (isArr(res.value)) return Number(res.value[0] ?? baseValue);
        const n = Number(res.value);
        return Number.isFinite(n) ? n : baseValue;
      }
      if (isArr(baseValue)) {
        if (isArr(res.value)) return res.value.map((v, i) => (Number.isFinite(Number(v)) ? Number(v) : baseValue[i] ?? 0));
        const n = Number(res.value);
        return Number.isFinite(n) ? baseValue.map(() => n) : baseValue;
      }
      if (typeof baseValue === 'string' && /^#[0-9a-f]{3,6}$/i.test(baseValue) && isArr(res.value)) {
        return rgba01ToHex(res.value);
      }
      return res.value;
    }

    // Public API on window.__chiExpr & tl
    window.__chiExpr = {
      PRESETS: EXPRESSION_PRESETS,
      evaluateCode,
      evaluatePropertyExpression,
      hasActiveExpressions(clip) {
        if (!clip || !clip.expressions) return false;
        for (const k in clip.expressions) {
          const ex = clip.expressions[k];
          if (ex && ex.enabled && ex.code && ex.code.trim()) return true;
        }
        return false;
      },
      hexToRgba01,
      rgba01ToHex,
      noise1D,
      fbmNoise1D,
      hashStr32,
    };
    tl.chiExpr = window.__chiExpr;
    tl.evalExpressionProp = evaluatePropertyExpression;

    // ------------------------------------------------------------------------
    // 7. Hook Core Property Evaluators (Transform, Effects, Shapes, Audio!)
    // ------------------------------------------------------------------------
    if (typeof tl.getLocalTransformRaw === 'function') {
      const origGetRaw = tl.getLocalTransformRaw.bind(tl);
      tl.getLocalTransformRaw = function (clip, timeSec) {
        const effTime = typeof this.getPosterizedTimeForClip === 'function' ? this.getPosterizedTimeForClip(clip, timeSec) : timeSec;
        const r = origGetRaw(clip, effTime);
        if (!clip || !clip.expressions) return r;
        if (clip.kind === 'null' && typeof this.isClipVisibleOnTimeline === 'function' && !this.isClipVisibleOnTimeline(clip)) return r;
        const ex = clip.expressions;
        const cx = (this.comp.width || 1920) / 2;
        const cy = (this.comp.height || 1080) / 2;

        if (ex.pos?.enabled && ex.pos.code) {
          const base = clip.is3D ? [cx + r.px, cy + r.py, r.pz] : [cx + r.px, cy + r.py];
          const res = evaluatePropertyExpression(clip, 'pos', base, effTime);
          if (isArr(res)) {
            r.px = Number(res[0] ?? base[0]) - cx;
            r.py = Number(res[1] ?? base[1]) - cy;
            if (clip.is3D && res[2] !== undefined) r.pz = Number(res[2]);
          }
        }
        if (ex.x?.enabled && ex.x.code) r.px = Number(evaluatePropertyExpression(clip, 'x', r.px, effTime));
        if (ex.y?.enabled && ex.y.code) r.py = Number(evaluatePropertyExpression(clip, 'y', r.py, effTime));
        if (ex.z?.enabled && ex.z.code) r.pz = Number(evaluatePropertyExpression(clip, 'z', r.pz, effTime));

        if (ex.anchor?.enabled && ex.anchor.code) {
          const base = clip.is3D ? [r.ax, r.ay, r.az] : [r.ax, r.ay];
          const res = evaluatePropertyExpression(clip, 'anchor', base, effTime);
          if (isArr(res)) {
            r.ax = Number(res[0] ?? r.ax);
            r.ay = Number(res[1] ?? r.ay);
            if (clip.is3D && res[2] !== undefined) r.az = Number(res[2]);
          }
        }
        if (ex.anchorX?.enabled && ex.anchorX.code) r.ax = Number(evaluatePropertyExpression(clip, 'anchorX', r.ax, effTime));
        if (ex.anchorY?.enabled && ex.anchorY.code) r.ay = Number(evaluatePropertyExpression(clip, 'anchorY', r.ay, effTime));

        if (ex.scale?.enabled && ex.scale.code) {
          const res = evaluatePropertyExpression(clip, 'scale', [r.scX * 100, r.scY * 100], effTime);
          if (isArr(res)) {
            r.scX = Number(res[0] ?? 100) / 100;
            r.scY = Number(res[1] ?? res[0] ?? 100) / 100;
            if (res[2] !== undefined) r.scZ = Number(res[2]) / 100;
          } else if (Number.isFinite(Number(res))) {
            r.scX = Number(res) / 100;
            r.scY = Number(res) / 100;
          }
        }
        if (ex.scaleX?.enabled && ex.scaleX.code) r.scX = Number(evaluatePropertyExpression(clip, 'scaleX', r.scX * 100, effTime)) / 100;
        if (ex.scaleY?.enabled && ex.scaleY.code) r.scY = Number(evaluatePropertyExpression(clip, 'scaleY', r.scY * 100, effTime)) / 100;
        if (ex.scaleZ?.enabled && ex.scaleZ.code) r.scZ = Number(evaluatePropertyExpression(clip, 'scaleZ', r.scZ * 100, effTime)) / 100;

        if (ex.rotation?.enabled && ex.rotation.code) {
          r.rotDeg = Number(evaluatePropertyExpression(clip, 'rotation', r.rotDeg, effTime));
          r.rotRad = (r.rotDeg * Math.PI) / 180;
        }
        if (ex.rotX?.enabled && ex.rotX.code) r.rotXDeg = Number(evaluatePropertyExpression(clip, 'rotX', r.rotXDeg, effTime));
        if (ex.rotY?.enabled && ex.rotY.code) r.rotYDeg = Number(evaluatePropertyExpression(clip, 'rotY', r.rotYDeg, effTime));
        return r;
      };
    }

    // Hook Opacity evaluation inside renderFrameAt via clip helper (used by chi-layers-shapes.js & timeline-studio.js)
    tl.evalOpacityWithExpr = function (clip, baseOpacity0to100, timeSec) {
      if (!clip?.expressions?.opacity?.enabled || !clip.expressions.opacity.code) return baseOpacity0to100;
      const effTime = typeof this.getPosterizedTimeForClip === 'function' ? this.getPosterizedTimeForClip(clip, timeSec) : timeSec;
      return clampNum(Number(evaluatePropertyExpression(clip, 'opacity', baseOpacity0to100, effTime)), 0, 100);
    };

    // Hook Effect Property evaluation so ANY effect slider/color/angle accepts expressions!
    if (typeof tl.evaluateClipEffectAt === 'function') {
      const origEvalFx = tl.evaluateClipEffectAt.bind(tl);
      tl.evaluateClipEffectAt = function (clip, fx, localT) {
        const res = origEvalFx(clip, fx, localT);
        if (!clip?.expressions || !fx?.id) return res;
        const prefix = `fx:${fx.id}:`;
        let cloned = null;
        const compT = (clip.start || 0) + localT;
        for (const k in clip.expressions) {
          if (!k.startsWith(prefix)) continue;
          const ex = clip.expressions[k];
          if (!ex || !ex.enabled || !ex.code || !ex.code.trim()) continue;
          if (!cloned) {
            cloned = {
              ...res,
              settings: res.settings ? JSON.parse(JSON.stringify(res.settings)) : res.settings,
              effectSettings: res.effectSettings ? JSON.parse(JSON.stringify(res.effectSettings)) : res.effectSettings,
            };
          }
          const pathStr = k.slice(prefix.length);
          const parts = pathStr.split('.');
          const root = cloned.effectSettings && (parts[0] === 'ae' || parts[0] === 'am' || parts[0] in cloned.effectSettings)
            ? cloned.effectSettings
            : cloned.settings;
          if (!root) continue;
          let cur = root;
          for (let i = 0; i < parts.length - 1; i++) {
            if (cur[parts[i]] == null) cur[parts[i]] = {};
            cur = cur[parts[i]];
          }
          const leaf = parts[parts.length - 1];
          const baseVal = cur[leaf];
          cur[leaf] = evaluatePropertyExpression(clip, k, baseVal, compT);
        }
        return cloned || res;
      };
    }

    // ------------------------------------------------------------------------
    // 8. Timeline Expression UI (Alt+Click Stopwatch + Inline Code Editor!)
    // ------------------------------------------------------------------------
    tl._openExprEditors = new Set(); // `${clipId}|${prop}`

    tl.togglePropertyExpression = function (clip, prop, defaultCode = null) {
      if (!clip || !prop) return;
      this.pushUndo();
      if (!clip.expressions) clip.expressions = {};
      const key = `${clip.id}|${prop}`;
      const existing = clip.expressions[prop];
      if (existing && existing.enabled) {
        existing.enabled = false;
        this._openExprEditors.delete(key);
      } else {
        const fallback = defaultCode !== null ? defaultCode : (prop === 'txt:text' ? 'text.sourceText' : 'wiggle(4, 25)');
        clip.expressions[prop] = {
          enabled: true,
          code: existing?.code || fallback,
        };
        this._openExprEditors.add(key);
      }
      this.renderTracks();
      this.requestCompRender();
    };

    tl.setPropertyExpression = function (clip, prop, code, enabled = true) {
      if (!clip || !prop) return;
      if (!clip.expressions) clip.expressions = {};
      clip.expressions[prop] = { enabled: Boolean(enabled), code: String(code || '') };
      this.requestCompRender();
    };

    // Inject compact expression styles once
    if (!document.getElementById('chi-expr-styles')) {
      const st = document.createElement('style');
      st.id = 'chi-expr-styles';
      st.textContent = `
        .tl-sw-btn.expr-on { color: #e5484d !important; }
        .tl-sub-row.has-expr .tl-sub-val,
        .tl-sub-row.has-expr .tl-sub-val-text { color: #e5484d !important; font-weight: 600; }
        .chi-expr-editor-row {
          display: flex; align-items: stretch; border-bottom: 1px solid var(--tl-border);
          background: var(--tl-bg-alt, rgba(0,0,0,0.06)); min-height: 54px;
        }
        .chi-expr-editor-hdr {
          position: sticky; left: 0; z-index: 25;
          width: var(--tl-header-w, 340px); flex-shrink: 0; padding: 5px 8px 5px 30px;
          display: flex; flex-direction: column; gap: 4px; border-right: 1px solid var(--tl-border);
          background: var(--tl-panel); box-sizing: border-box;
        }
        .chi-expr-hdr-top { display: flex; align-items: center; gap: 5px; }
        .chi-expr-eq {
          width: 20px; height: 18px; border-radius: 3px; border: 1px solid var(--tl-border);
          background: var(--tl-panel); color: var(--tl-text-dim); font-family: 'Geist Mono', monospace;
          font-size: 11px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; justify-content: center;
        }
        .chi-expr-eq.on { color: #e5484d; border-color: rgba(229,72,77,0.5); background: rgba(229,72,77,0.12); }
        .chi-expr-preset-sel {
          flex: 1; height: 19px; font-size: 10px; padding: 0 4px;
          background: var(--tl-panel); color: var(--tl-text); border: 1px solid var(--tl-border); border-radius: 3px;
        }
        .chi-expr-err {
          font-size: 9.5px; color: #e5484d; font-family: 'Geist Mono', monospace;
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }
        .chi-expr-editor-lane {
          flex: 1; padding: 4px 8px; display: flex; align-items: stretch; min-width: 280px;
        }
        .chi-expr-code {
          width: 100%; min-height: 44px; max-height: 150px; resize: vertical;
          font-family: 'Geist Mono', monospace; font-size: 11px; line-height: 1.38;
          padding: 5px 7px; border-radius: 4px;
          background: var(--tl-bg); color: var(--tl-text); border: 1px solid var(--tl-border);
          box-sizing: border-box; outline: none; tab-size: 2;
        }
        .chi-expr-code:focus { border-color: #e5484d; }
      `;
      document.head.appendChild(st);
    }

    // Hook renderTracks to enhance every stopwatch with Alt+Click expression support + render inline expression editors!
    const origRenderTracks = tl.renderTracks.bind(tl);
    tl.renderTracks = function (...args) {
      origRenderTracks(...args);
      const list = document.getElementById('tl-tracks-list');
      if (!list) return;

      list.querySelectorAll('.tl-sub-row[data-sub-row-clip]').forEach((row) => {
        const clipId = row.dataset.subRowClip;
        const prop = row.dataset.subRowProp;
        const clip = this.clips.find((c) => c.id === clipId);
        if (!clip || !prop) return;

        const expr = clip.expressions?.[prop];
        const hasActiveExpr = Boolean(expr && expr.enabled && expr.code && expr.code.trim());
        const key = `${clip.id}|${prop}`;

        if (hasActiveExpr) row.classList.add('has-expr');
        const sw = row.querySelector('[data-sw-clip]');
        if (sw) {
          if (hasActiveExpr) sw.classList.add('expr-on');
          sw.title = `${sw.title || 'Stopwatch'} · Alt+Click for Expression`;
          const origOnClick = sw.onclick;
          sw.onclick = (e) => {
            if (e.altKey) {
              e.preventDefault();
              e.stopPropagation();
              e.currentTarget.blur();
              this.togglePropertyExpression(clip, prop);
              return;
            }
            if (origOnClick) origOnClick.call(sw, e);
          };
          sw.ondblclick = (e) => {
            if (!clip.expressions?.[prop]) return;
            e.preventDefault();
            e.stopPropagation();
            if (this._openExprEditors.has(key)) this._openExprEditors.delete(key);
            else this._openExprEditors.add(key);
            this.renderTracks();
          };
        }

        // Render inline Expression Editor row right under this property when open!
        if (this._openExprEditors.has(key) && clip.expressions?.[prop]) {
          const curExpr = clip.expressions[prop];
          const errMsg = clip._exprErrors?.[prop] || '';
          const edRow = document.createElement('div');
          edRow.className = 'chi-expr-editor-row';
          edRow.dataset.exprRowClip = clip.id;
          edRow.dataset.exprRowProp = prop;
          edRow.innerHTML = `
            <div class="chi-expr-editor-hdr">
              <div class="chi-expr-hdr-top">
                <button type="button" class="chi-expr-eq ${curExpr.enabled ? 'on' : ''}" title="Enable / Disable Expression">=</button>
                <select class="chi-expr-preset-sel" title="Expression Presets">
                  <option value="">Presets…</option>
                  ${EXPRESSION_PRESETS.map((p, idx) => `<option value="${idx}">${p.label}</option>`).join('')}
                  <option value="__remove__">Remove Expression</option>
                </select>
              </div>
              ${errMsg ? `<div class="chi-expr-err" title="${errMsg.replace(/"/g, '&quot;')}">⚠ ${errMsg}</div>` : ''}
            </div>
            <div class="chi-expr-editor-lane">
              <textarea class="chi-expr-code" spellcheck="false" placeholder="wiggle(7, 7)"></textarea>
            </div>
          `;
          const ta = edRow.querySelector('.chi-expr-code');
          ta.value = curExpr.code || '';
          ta.onmousedown = (e) => e.stopPropagation();
          ta.onclick = (e) => e.stopPropagation();
          ta.onkeydown = (e) => {
            e.stopPropagation();
            if (e.key === 'Tab') {
              e.preventDefault();
              const s = ta.selectionStart, end = ta.selectionEnd;
              ta.value = ta.value.slice(0, s) + '  ' + ta.value.slice(end);
              ta.selectionStart = ta.selectionEnd = s + 2;
            } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
              e.preventDefault();
              ta.blur();
            }
          };
          ta.oninput = () => {
            curExpr.code = ta.value;
            this.requestCompRender();
          };
          ta.onblur = () => {
            this.pushUndo();
            curExpr.code = ta.value;
            this.requestCompRender();
            setTimeout(() => this.renderTracks(), 30);
          };

          const eqBtn = edRow.querySelector('.chi-expr-eq');
          eqBtn.onclick = (e) => {
            e.stopPropagation();
            this.pushUndo();
            curExpr.enabled = !curExpr.enabled;
            this.renderTracks();
            this.requestCompRender();
          };

          const pSel = edRow.querySelector('.chi-expr-preset-sel');
          pSel.onmousedown = (e) => e.stopPropagation();
          pSel.onchange = (e) => {
            e.stopPropagation();
            const v = pSel.value;
            if (v === '__remove__') {
              this.pushUndo();
              delete clip.expressions[prop];
              if (clip._exprErrors) delete clip._exprErrors[prop];
              this._openExprEditors.delete(key);
              this.renderTracks();
              this.requestCompRender();
              return;
            }
            const preset = EXPRESSION_PRESETS[parseInt(v, 10)];
            if (preset) {
              this.pushUndo();
              curExpr.code = preset.code;
              curExpr.enabled = true;
              ta.value = preset.code;
              this.renderTracks();
              this.requestCompRender();
            }
            pSel.value = '';
          };

          row.insertAdjacentElement('afterend', edRow);
        }
      });
    };

    // Update live evaluated values inside timeline rows when scrubbing/playing!
    if (typeof tl.syncExpandedSubRowValues === 'function') {
      const origSyncSub = tl.syncExpandedSubRowValues.bind(tl);
      tl.syncExpandedSubRowValues = function () {
        origSyncSub();
        const list = document.getElementById('tl-tracks-list');
        if (!list) return;
        list.querySelectorAll('.tl-sub-row.has-expr[data-sub-row-clip]').forEach((row) => {
          const clip = this.clips.find((c) => c.id === row.dataset.subRowClip);
          const prop = row.dataset.subRowProp;
          if (!clip || !prop || !clip.expressions?.[prop]?.enabled) return;
          if (prop === 'pos') {
            const r = this.getLocalTransformRaw(clip, this.playhead);
            const xInp = row.querySelector('.tl-sub-val[data-sub-prop="x"]');
            const yInp = row.querySelector('.tl-sub-val[data-sub-prop="y"]');
            if (xInp && document.activeElement !== xInp) xInp.value = String(Math.round(r.px));
            if (yInp && document.activeElement !== yInp) yInp.value = String(Math.round(r.py));
          } else {
            const numInp = row.querySelector('.tl-sub-val[data-sub-clip]');
            if (numInp && document.activeElement !== numInp) {
              const lt = clampNum(this.playhead - clip.start, 0, clip.duration);
              const base = evalKfList(this.getPropBaseValue(clip, prop), clip.keyframes?.[prop], lt);
              const v = evaluatePropertyExpression(clip, prop, base, this.playhead);
              const n = Number(isArr(v) ? v[0] : v);
              if (Number.isFinite(n)) {
                const step = parseFloat(numInp.step) || 1;
                numInp.value = Number.isInteger(step) ? String(Math.round(n)) : String(+n.toFixed(2));
              }
            }
          }
        });
      };
    }
  }

  function boot() {
    if (window.__chi || window.__grainrad_timeline) installExpressions();
    else {
      const iv = setInterval(() => {
        if (window.__chi || window.__grainrad_timeline) { clearInterval(iv); installExpressions(); }
      }, 60);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
