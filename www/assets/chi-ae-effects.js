/* ============================================================================
   chi-ae-effects.js — Dedicated Adobe-Style Compositing Effects Engine for Chi
   73 Essential AE Effects across 10 Categories:
   Blur & Sharpen · Color Correction · Distort · Generate · Stylize ·
   Noise & Grain · Matte, Keying & Channel · Perspective & Transition ·
   Time · Simulation & Utility
   Alpha-aware, keyframeable, resolution-independent & zero external deps.
   ============================================================================ */
(function () {
  if (window.__chiAeEffects) return;

  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const hexToRgb = (hex) => {
    const s = String(hex || '#ffffff').replace('#', '');
    const n = s.length === 3
      ? parseInt(s[0] + s[0] + s[1] + s[1] + s[2] + s[2], 16)
      : parseInt(s.slice(0, 6), 16);
    if (!Number.isFinite(n)) return [255, 255, 255];
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };

  // Fast deterministic 2D value noise & FBM for Turbulent Displace, Fractal Noise, Roughen Edges, Wave Warp
  const hash2 = (ix, iy) => {
    let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263);
    n = (n ^ (n >>> 13)) >>> 0;
    n = Math.imul(n, 1274126177) >>> 0;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  };
  const noise2 = (x, y) => {
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = x - ix, fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    const a = hash2(ix, iy), b = hash2(ix + 1, iy);
    const c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1);
    return lerp(lerp(a, b, ux), lerp(c, d, ux), uy);
  };
  const fbm2 = (x, y, oct = 3) => {
    let val = 0, amp = 0.5, freq = 1, norm = 0;
    for (let i = 0; i < oct; i++) {
      val += noise2(x * freq, y * freq) * amp;
      norm += amp;
      amp *= 0.5;
      freq *= 2.02;
    }
    return norm > 0 ? val / norm : 0.5;
  };

  // Reusable scratch canvases (zero GC churn per frame!)
  const pool = [];
  function getBuf(idx, w, h) {
    while (pool.length <= idx) {
      const cv = document.createElement('canvas');
      pool.push({ cv, ctx: cv.getContext('2d', { willReadFrequently: true }) });
    }
    const b = pool[idx];
    if (b.cv.width !== w || b.cv.height !== h) {
      b.cv.width = w;
      b.cv.height = h;
    }
    return b;
  }

  // Fast separable box blur on RGBA Uint8ClampedArray (alpha-safe, zero-GC & supports Repeat Edge Pixels!)
  let _boxBlurTmp = null;
  function boxBlurRGBA(src, dst, w, h, rx, ry, repeatEdge) {
    if (!_boxBlurTmp || _boxBlurTmp.length !== src.length) {
      _boxBlurTmp = new Uint8ClampedArray(src.length);
    }
    const tmp = _boxBlurTmp;
    // Horizontal pass
    if (rx >= 1) {
      const r = Math.min(80, Math.round(rx));
      const inv = 1 / (2 * r + 1);
      for (let y = 0; y < h; y++) {
        const row = y * w;
        let sr = 0, sg = 0, sb = 0, sa = 0;
        for (let k = -r; k <= r; k++) {
          const x = repeatEdge ? clamp(k, 0, w - 1) : k;
          if (x >= 0 && x < w) {
            const p = (row + x) * 4;
            const a = src[p + 3];
            sr += src[p] * a; sg += src[p + 1] * a; sb += src[p + 2] * a; sa += a;
          }
        }
        for (let x = 0; x < w; x++) {
          const o = (row + x) * 4;
          const outA = sa * inv;
          if (sa > 0.5) {
            tmp[o] = sr / sa; tmp[o + 1] = sg / sa; tmp[o + 2] = sb / sa; tmp[o + 3] = outA;
          } else {
            tmp[o] = tmp[o + 1] = tmp[o + 2] = tmp[o + 3] = 0;
          }
          const xAdd = x + r + 1;
          const xSub = x - r;
          const xa = repeatEdge ? clamp(xAdd, 0, w - 1) : xAdd;
          const xs = repeatEdge ? clamp(xSub, 0, w - 1) : xSub;
          if (xa >= 0 && xa < w) {
            const p = (row + xa) * 4; const a = src[p + 3];
            sr += src[p] * a; sg += src[p + 1] * a; sb += src[p + 2] * a; sa += a;
          }
          if (xs >= 0 && xs < w) {
            const p = (row + xs) * 4; const a = src[p + 3];
            sr -= src[p] * a; sg -= src[p + 1] * a; sb -= src[p + 2] * a; sa -= a;
          }
        }
      }
    } else {
      tmp.set(src);
    }
    // Vertical pass
    if (ry >= 1) {
      const r = Math.min(80, Math.round(ry));
      const inv = 1 / (2 * r + 1);
      for (let x = 0; x < w; x++) {
        let sr = 0, sg = 0, sb = 0, sa = 0;
        for (let k = -r; k <= r; k++) {
          const y = repeatEdge ? clamp(k, 0, h - 1) : k;
          if (y >= 0 && y < h) {
            const p = (y * w + x) * 4;
            const a = tmp[p + 3];
            sr += tmp[p] * a; sg += tmp[p + 1] * a; sb += tmp[p + 2] * a; sa += a;
          }
        }
        for (let y = 0; y < h; y++) {
          const o = (y * w + x) * 4;
          const outA = sa * inv;
          if (sa > 0.5) {
            dst[o] = sr / sa; dst[o + 1] = sg / sa; dst[o + 2] = sb / sa; dst[o + 3] = outA;
          } else {
            dst[o] = dst[o + 1] = dst[o + 2] = dst[o + 3] = 0;
          }
          const yAdd = y + r + 1;
          const ySub = y - r;
          const ya = repeatEdge ? clamp(yAdd, 0, h - 1) : yAdd;
          const ys = repeatEdge ? clamp(ySub, 0, h - 1) : ySub;
          if (ya >= 0 && ya < h) {
            const p = (ya * w + x) * 4; const a = tmp[p + 3];
            sr += tmp[p] * a; sg += tmp[p + 1] * a; sb += tmp[p + 2] * a; sa += a;
          }
          if (ys >= 0 && ys < h) {
            const p = (ys * w + x) * 4; const a = tmp[p + 3];
            sr -= tmp[p] * a; sg -= tmp[p + 1] * a; sb -= tmp[p + 2] * a; sa -= a;
          }
        }
      }
    } else {
      dst.set(tmp);
    }
  }

  // Bilinear sample helper on RGBA buffer (alpha-safe!)
  function sampleBilinear(data, w, h, x, y, wrap = false) {
    if (wrap) {
      x = ((x % w) + w) % w;
      y = ((y % h) + h) % h;
    } else if (x < 0 || x >= w - 1 || y < 0 || y >= h - 1) {
      if (x < -0.5 || x > w - 0.5 || y < -0.5 || y > h - 0.5) return [0, 0, 0, 0];
      x = clamp(x, 0, w - 1);
      y = clamp(y, 0, h - 1);
    }
    const x0 = Math.floor(x), y0 = Math.floor(y);
    const x1 = wrap ? (x0 + 1) % w : Math.min(w - 1, x0 + 1);
    const y1 = wrap ? (y0 + 1) % h : Math.min(h - 1, y0 + 1);
    const fx = x - x0, fy = y - y0;
    const i00 = (y0 * w + x0) * 4;
    const i10 = (y0 * w + x1) * 4;
    const i01 = (y1 * w + x0) * 4;
    const i11 = (y1 * w + x1) * 4;
    const w00 = (1 - fx) * (1 - fy), w10 = fx * (1 - fy), w01 = (1 - fx) * fy, w11 = fx * fy;
    return [
      data[i00] * w00 + data[i10] * w10 + data[i01] * w01 + data[i11] * w11,
      data[i00 + 1] * w00 + data[i10 + 1] * w10 + data[i01 + 1] * w01 + data[i11 + 1] * w11,
      data[i00 + 2] * w00 + data[i10 + 2] * w10 + data[i01 + 2] * w01 + data[i11 + 2] * w11,
      data[i00 + 3] * w00 + data[i10 + 3] * w10 + data[i01 + 3] * w01 + data[i11 + 3] * w11,
    ];
  }

  // RGB <-> HSL helpers
  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0, l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h /= 6;
    }
    return [h, s, l];
  }
  function hslToRgb(h, s, l) {
    h = ((h % 1) + 1) % 1;
    s = clamp(s, 0, 1); l = clamp(l, 0, 1);
    if (s === 0) { const v = Math.round(l * 255); return [v, v, v]; }
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    const hue2rgb = (t) => {
      if (t < 0) t += 1; if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    return [Math.round(hue2rgb(h + 1 / 3) * 255), Math.round(hue2rgb(h) * 255), Math.round(hue2rgb(h - 1 / 3) * 255)];
  }

  const COLORAMA_PALETTES = {
    fire: [[0, 0, 0], [160, 20, 0], [255, 110, 0], [255, 220, 60], [255, 255, 240]],
    rainbow: [[255, 30, 60], [255, 180, 0], [40, 220, 90], [30, 170, 255], [170, 60, 255], [255, 30, 60]],
    cyber: [[10, 8, 35], [40, 20, 140], [210, 40, 180], [0, 230, 255], [240, 255, 255]],
    thermal: [[10, 0, 60], [120, 0, 150], [230, 40, 60], [255, 190, 0], [255, 255, 220]],
    ocean: [[4, 15, 42], [12, 68, 128], [28, 158, 196], [130, 225, 232], [242, 253, 255]],
    pastel: [[70, 50, 95], [238, 154, 180], [250, 212, 162], [166, 227, 210], [248, 245, 255]],
  };

  function samplePalette(pal, t) {
    t = ((t % 1) + 1) % 1;
    const n = pal.length - 1;
    const p = t * n;
    const i = Math.min(n - 1, Math.floor(p));
    const f = p - i;
    return [
      lerp(pal[i][0], pal[i + 1][0], f),
      lerp(pal[i][1], pal[i + 1][1], f),
      lerp(pal[i][2], pal[i + 1][2], f),
    ];
  }

  // Ring buffer for Echo & Time Displacement per clip
  const echoCache = new Map();
  const posterizeCache = new Map();

  // Helper to build control specs cleanly
  const S = (key, label, min, max, step = 1, unit = '') => ({ type: 'slider', key, label, min, max, step, unit });
  const C = (key, label) => ({ type: 'color', key, label });
  const B = (key, label) => ({ type: 'checkbox', key, label });
  const E = (key, label, options) => ({ type: 'select', key, label, options: options.map(([value, lbl]) => ({ value, label: lbl })) });

  // ==========================================================================
  // COMPLETE CATALOG OF 73 ADOBE-STYLE EFFECTS (10 CATEGORIES)
  // ==========================================================================
  const CATEGORIES = [
    { id: 'ae_blur', label: 'Blur & Sharpen' },
    { id: 'ae_color', label: 'Color Correction' },
    { id: 'ae_distort', label: 'Distort' },
    { id: 'ae_generate', label: 'Generate' },
    { id: 'ae_stylize', label: 'Stylize' },
    { id: 'ae_noise', label: 'Noise & Grain' },
    { id: 'ae_matte', label: 'Matte, Keying & Channel' },
    { id: 'ae_trans', label: 'Perspective & Transition' },
    { id: 'ae_time', label: 'Time' },
    { id: 'ae_text', label: 'Text' },
    { id: 'ae_sim', label: 'Simulation & Utility' },
  ];

  const EFFECTS = [
    // --- 1. BLUR & SHARPEN ---
    {
      id: 'ae_gaussian_blur', name: 'Gaussian Blur', category: 'ae_blur',
      defaults: { blurriness: 18, dimensions: 'both', repeatEdgePixels: true },
      controls: [
        S('blurriness', 'Blurriness', 0, 200, 1, 'px'),
        E('dimensions', 'Blur Dimensions', [['both', 'Horizontal & Vertical'], ['h', 'Horizontal'], ['v', 'Vertical']]),
        B('repeatEdgePixels', 'Repeat Edge Pixels'),
      ],
    },
    {
      id: 'ae_fast_box_blur', name: 'Fast Box Blur', category: 'ae_blur',
      defaults: { radius: 12, iterations: 3, dimensions: 'both', repeatEdgePixels: true },
      controls: [
        S('radius', 'Blur Radius', 0, 150, 1, 'px'),
        S('iterations', 'Iterations', 1, 5, 1),
        E('dimensions', 'Blur Dimensions', [['both', 'Horizontal & Vertical'], ['h', 'Horizontal'], ['v', 'Vertical']]),
        B('repeatEdgePixels', 'Repeat Edge Pixels'),
      ],
    },
    {
      id: 'ae_camera_lens_blur', name: 'Camera Lens Blur', category: 'ae_blur',
      defaults: { radius: 10, gain: 35, threshold: 200, aspect: 1, repeatEdgePixels: true },
      controls: [
        S('radius', 'Blur Radius', 0, 80, 1, 'px'),
        S('gain', 'Highlight Gain', 0, 100, 1),
        S('threshold', 'Highlight Threshold', 50, 255, 1),
        S('aspect', 'Aspect Ratio', 0.3, 2.5, 0.05),
        B('repeatEdgePixels', 'Repeat Edge Pixels'),
      ],
    },
    {
      id: 'ae_directional_blur', name: 'Directional Blur', category: 'ae_blur',
      defaults: { direction: 0, blurLength: 24 },
      controls: [
        S('direction', 'Direction', -180, 180, 1, '°'),
        S('blurLength', 'Blur Length', 0, 200, 1, 'px'),
      ],
    },
    {
      id: 'ae_radial_fast_blur', name: 'CC Radial Fast Blur', category: 'ae_blur',
      defaults: { amount: 50, centerX: 50, centerY: 50, zoom: 'standard' },
      controls: [
        S('amount', 'Amount', 0, 100, 1),
        S('centerX', 'Center X', 0, 100, 1, '%'),
        S('centerY', 'Center Y', 0, 100, 1, '%'),
        E('zoom', 'Zoom', [['standard', 'Standard'], ['brightest', 'Brightest'], ['darkest', 'Darkest']]),
      ],
    },
    {
      id: 'ae_force_motion_blur', name: 'CC Force Motion Blur', category: 'ae_blur', animated: true,
      defaults: { samples: 6, shutterAngle: 180 },
      controls: [
        S('samples', 'Motion Blur Samples', 2, 16, 1),
        S('shutterAngle', 'Shutter Angle', 0, 720, 5, '°'),
      ],
    },
    {
      id: 'ae_sharpen', name: 'Sharpen / Unsharp Mask', category: 'ae_blur',
      defaults: { amount: 65, radius: 2, threshold: 0 },
      controls: [
        S('amount', 'Amount', 0, 300, 1, '%'),
        S('radius', 'Radius', 1, 12, 1, 'px'),
        S('threshold', 'Threshold', 0, 100, 1),
      ],
    },

    // --- 2. COLOR CORRECTION ---
    {
      id: 'ae_lumetri_color', name: 'Lumetri Color', category: 'ae_color',
      defaults: { exposure: 0, contrast: 0, highlights: 0, shadows: 0, temperature: 0, tint: 0, saturation: 100, vibrance: 0, vignette: 0 },
      controls: [
        S('exposure', 'Exposure', -4, 4, 0.05),
        S('contrast', 'Contrast', -100, 100, 1),
        S('highlights', 'Highlights', -100, 100, 1),
        S('shadows', 'Shadows', -100, 100, 1),
        S('temperature', 'Temperature', -100, 100, 1),
        S('tint', 'Tint', -100, 100, 1),
        S('saturation', 'Saturation', 0, 200, 1, '%'),
        S('vibrance', 'Vibrance', -100, 100, 1),
        S('vignette', 'Vignette', -100, 100, 1),
      ],
    },
    {
      id: 'ae_curves', name: 'Curves', category: 'ae_color',
      defaults: { channel: 'rgb', blackIn: 0, shadows: 0, midtones: 0, highlights: 0, whiteOut: 255 },
      controls: [
        E('channel', 'Channel', [['rgb', 'RGB'], ['r', 'Red'], ['g', 'Green'], ['b', 'Blue'], ['a', 'Alpha']]),
        S('blackIn', 'Black Point', 0, 200, 1),
        S('shadows', 'Shadows', -100, 100, 1),
        S('midtones', 'Midtones', -100, 100, 1),
        S('highlights', 'Highlights', -100, 100, 1),
        S('whiteOut', 'White Point', 55, 255, 1),
      ],
    },
    {
      id: 'ae_levels', name: 'Levels', category: 'ae_color',
      defaults: { channel: 'rgb', inputBlack: 0, inputWhite: 255, gamma: 1.0, outputBlack: 0, outputWhite: 255 },
      controls: [
        E('channel', 'Channel', [['rgb', 'RGB'], ['r', 'Red'], ['g', 'Green'], ['b', 'Blue'], ['a', 'Alpha']]),
        S('inputBlack', 'Input Black', 0, 254, 1),
        S('inputWhite', 'Input White', 1, 255, 1),
        S('gamma', 'Gamma', 0.1, 5.0, 0.05),
        S('outputBlack', 'Output Black', 0, 255, 1),
        S('outputWhite', 'Output White', 0, 255, 1),
      ],
    },
    {
      id: 'ae_hue_saturation', name: 'Hue/Saturation', category: 'ae_color',
      defaults: { hue: 0, saturation: 0, lightness: 0, colorize: false, colorizeHue: 210, colorizeSat: 60 },
      controls: [
        S('hue', 'Master Hue', -180, 180, 1, '°'),
        S('saturation', 'Master Saturation', -100, 100, 1),
        S('lightness', 'Master Lightness', -100, 100, 1),
        B('colorize', 'Colorize'),
        S('colorizeHue', 'Colorize Hue', 0, 360, 1, '°'),
        S('colorizeSat', 'Colorize Saturation', 0, 100, 1),
      ],
    },
    {
      id: 'ae_tint', name: 'Tint', category: 'ae_color',
      defaults: { mapBlack: '#000000', mapWhite: '#ffffff', amount: 100 },
      controls: [
        C('mapBlack', 'Map Black To'),
        C('mapWhite', 'Map White To'),
        S('amount', 'Amount to Tint', 0, 100, 1, '%'),
      ],
    },
    {
      id: 'ae_tritone', name: 'Tritone', category: 'ae_color',
      defaults: { highlights: '#fff3d6', midtones: '#c96f3b', shadows: '#161224', blend: 0 },
      controls: [
        C('highlights', 'Highlights'),
        C('midtones', 'Midtones'),
        C('shadows', 'Shadows'),
        S('blend', 'Blend With Original', 0, 100, 1, '%'),
      ],
    },
    {
      id: 'ae_colorama', name: 'Colorama', category: 'ae_color',
      defaults: { palette: 'rainbow', phaseShift: 0, cycles: 1.0, blend: 0 },
      controls: [
        E('palette', 'Output Cycle', [['rainbow', 'Rainbow'], ['fire', 'Fire'], ['cyber', 'Cyber'], ['thermal', 'Thermal'], ['ocean', 'Ocean'], ['pastel', 'Pastel']]),
        S('phaseShift', 'Phase Shift', -360, 360, 1, '°'),
        S('cycles', 'Cycle Repetitions', 0.2, 6, 0.1),
        S('blend', 'Blend With Original', 0, 100, 1, '%'),
      ],
    },
    {
      id: 'ae_exposure', name: 'Exposure', category: 'ae_color',
      defaults: { exposure: 0.5, offset: 0, gamma: 1.0 },
      controls: [
        S('exposure', 'Exposure', -6, 6, 0.05),
        S('offset', 'Offset', -0.5, 0.5, 0.01),
        S('gamma', 'Gamma Correction', 0.1, 4.0, 0.05),
      ],
    },
    {
      id: 'ae_vibrance', name: 'Vibrance', category: 'ae_color',
      defaults: { vibrance: 35, saturation: 0 },
      controls: [
        S('vibrance', 'Vibrance', -100, 100, 1),
        S('saturation', 'Saturation', -100, 100, 1),
      ],
    },

    // --- 3. DISTORT ---
    {
      id: 'ae_transform', name: 'Transform', category: 'ae_distort',
      defaults: { posX: 0, posY: 0, scaleX: 100, scaleY: 100, skew: 0, skewAxis: 0, rotation: 0, opacity: 100 },
      controls: [
        S('posX', 'Position X', -1000, 1000, 1, 'px'),
        S('posY', 'Position Y', -1000, 1000, 1, 'px'),
        S('scaleX', 'Scale Width', 0, 400, 1, '%'),
        S('scaleY', 'Scale Height', 0, 400, 1, '%'),
        S('skew', 'Skew', -70, 70, 1, '°'),
        S('skewAxis', 'Skew Axis', -180, 180, 1, '°'),
        S('rotation', 'Rotation', -360, 360, 1, '°'),
        S('opacity', 'Opacity', 0, 100, 1, '%'),
      ],
    },
    {
      id: 'ae_turbulent_displace', name: 'Turbulent Displace', category: 'ae_distort',
      defaults: { amount: 45, size: 65, complexity: 3, offsetX: 0, offsetY: 0, evolution: 0 },
      controls: [
        S('amount', 'Amount', 0, 300, 1),
        S('size', 'Size', 4, 300, 1),
        S('complexity', 'Complexity', 1, 5, 1),
        S('offsetX', 'Offset X', -500, 500, 1),
        S('offsetY', 'Offset Y', -500, 500, 1),
        S('evolution', 'Evolution', 0, 1080, 2, '°'),
      ],
    },
    {
      id: 'ae_displacement_map', name: 'Displacement Map', category: 'ae_distort',
      defaults: { hChannel: 'luma', maxH: 25, vChannel: 'luma', maxV: 25, wrapPixels: false },
      controls: [
        E('hChannel', 'Horizontal Channel', [['luma', 'Luminance'], ['r', 'Red'], ['g', 'Green'], ['b', 'Blue'], ['a', 'Alpha']]),
        S('maxH', 'Max Horizontal Disp', -200, 200, 1, 'px'),
        E('vChannel', 'Vertical Channel', [['luma', 'Luminance'], ['r', 'Red'], ['g', 'Green'], ['b', 'Blue'], ['a', 'Alpha']]),
        S('maxV', 'Max Vertical Disp', -200, 200, 1, 'px'),
        B('wrapPixels', 'Wrap Pixels Around'),
      ],
    },
    {
      id: 'ae_warp', name: 'Warp / Bezier Warp', category: 'ae_distort',
      defaults: { style: 'arc', bend: 30, hDistort: 0, vDistort: 0 },
      controls: [
        E('style', 'Warp Style', [['arc', 'Arc'], ['bulge', 'Bulge'], ['wave', 'Wave'], ['fisheye', 'FishEye'], ['flag', 'Flag'], ['inflate', 'Inflate'], ['squeeze', 'Squeeze']]),
        S('bend', 'Bend', -100, 100, 1, '%'),
        S('hDistort', 'Horizontal Distortion', -100, 100, 1, '%'),
        S('vDistort', 'Vertical Distortion', -100, 100, 1, '%'),
      ],
    },
    {
      id: 'ae_wave_warp', name: 'Wave Warp', category: 'ae_distort', animated: true,
      defaults: { waveType: 'sine', height: 14, width: 80, direction: 90, speed: 1.0, phase: 0, pinEdges: false },
      controls: [
        E('waveType', 'Wave Type', [['sine', 'Sine'], ['square', 'Square'], ['triangle', 'Triangle'], ['noise', 'Noise']]),
        S('height', 'Wave Height', -150, 150, 1, 'px'),
        S('width', 'Wave Width', 4, 400, 1, 'px'),
        S('direction', 'Direction', -180, 180, 1, '°'),
        S('speed', 'Wave Speed', -5, 5, 0.1),
        S('phase', 'Phase', 0, 360, 1, '°'),
        B('pinEdges', 'Pin All Edges'),
      ],
    },
    {
      id: 'ae_optics_compensation', name: 'Optics Compensation', category: 'ae_distort',
      defaults: { fov: 65, reverse: false },
      controls: [
        S('fov', 'Field Of View', 0, 175, 1, '°'),
        B('reverse', 'Reverse Lens Distortion'),
      ],
    },
    {
      id: 'ae_cc_bend_it', name: 'CC Bend It', category: 'ae_distort',
      defaults: { bend: 35, startY: 85, endY: 15 },
      controls: [
        S('bend', 'Bend', -150, 150, 1),
        S('startY', 'Start Y', 0, 100, 1, '%'),
        S('endY', 'End Y', 0, 100, 1, '%'),
      ],
    },
    {
      id: 'ae_cc_slant', name: 'CC Slant', category: 'ae_distort',
      defaults: { slant: 25, floor: 100 },
      controls: [
        S('slant', 'Slant', -100, 100, 1),
        S('floor', 'Floor Y', 0, 100, 1, '%'),
      ],
    },
    {
      id: 'ae_corner_pin', name: 'Corner Pin', category: 'ae_distort',
      defaults: { ulX: 0, ulY: 0, urX: 100, urY: 0, llX: 0, llY: 100, lrX: 100, lrY: 100 },
      controls: [
        S('ulX', 'Upper Left X', -50, 150, 1, '%'), S('ulY', 'Upper Left Y', -50, 150, 1, '%'),
        S('urX', 'Upper Right X', -50, 150, 1, '%'), S('urY', 'Upper Right Y', -50, 150, 1, '%'),
        S('llX', 'Lower Left X', -50, 150, 1, '%'), S('llY', 'Lower Left Y', -50, 150, 1, '%'),
        S('lrX', 'Lower Right X', -50, 150, 1, '%'), S('lrY', 'Lower Right Y', -50, 150, 1, '%'),
      ],
    },
    {
      id: 'ae_offset', name: 'Offset', category: 'ae_distort',
      defaults: { shiftX: 25, shiftY: 0, blend: 0 },
      controls: [
        S('shiftX', 'Shift Center X', -100, 100, 0.5, '%'),
        S('shiftY', 'Shift Center Y', -100, 100, 0.5, '%'),
        S('blend', 'Blend With Original', 0, 100, 1, '%'),
      ],
    },
    {
      id: 'ae_mirror', name: 'Mirror', category: 'ae_distort',
      defaults: { centerX: 50, centerY: 50, angle: 0 },
      controls: [
        S('centerX', 'Reflection Center X', 0, 100, 0.5, '%'),
        S('centerY', 'Reflection Center Y', 0, 100, 0.5, '%'),
        S('angle', 'Reflection Angle', -180, 180, 1, '°'),
      ],
    },
    {
      id: 'ae_polar_coordinates', name: 'Polar Coordinates', category: 'ae_distort',
      defaults: { interpolation: 100, type: 'rectToPolar' },
      controls: [
        S('interpolation', 'Interpolation', 0, 100, 1, '%'),
        E('type', 'Type of Conversion', [['rectToPolar', 'Rect to Polar'], ['polarToRect', 'Polar to Rect']]),
      ],
    },
    {
      id: 'ae_liquify', name: 'Liquify', category: 'ae_distort',
      defaults: { mode: 'bloat', centerX: 50, centerY: 50, radius: 30, strength: 45, angle: 0 },
      controls: [
        E('mode', 'Warp Mode', [['bloat', 'Bloat'], ['pucker', 'Pucker'], ['twirl', 'Twirl'], ['push', 'Push']]),
        S('centerX', 'Center X', 0, 100, 1, '%'),
        S('centerY', 'Center Y', 0, 100, 1, '%'),
        S('radius', 'Brush Radius', 2, 100, 1, '%'),
        S('strength', 'Strength', -100, 100, 1),
        S('angle', 'Push Angle', -180, 180, 1, '°'),
      ],
    },

    // --- 4. GENERATE ---
    {
      id: 'ae_fill', name: 'Fill', category: 'ae_generate',
      defaults: { color: '#ff3b30', opacity: 100, invert: false },
      controls: [
        C('color', 'Color'),
        S('opacity', 'Opacity', 0, 100, 1, '%'),
        B('invert', 'Invert Mask'),
      ],
    },
    {
      id: 'ae_gradient_ramp', name: 'Gradient Ramp', category: 'ae_generate',
      defaults: { startX: 50, startY: 0, startColor: '#1d4ed8', endX: 50, endY: 100, endColor: '#ec4899', shape: 'linear', blend: 0 },
      controls: [
        S('startX', 'Start X', 0, 100, 1, '%'), S('startY', 'Start Y', 0, 100, 1, '%'), C('startColor', 'Start Color'),
        S('endX', 'End X', 0, 100, 1, '%'), S('endY', 'End Y', 0, 100, 1, '%'), C('endColor', 'End Color'),
        E('shape', 'Ramp Shape', [['linear', 'Linear Ramp'], ['radial', 'Radial Ramp']]),
        S('blend', 'Blend With Original', 0, 100, 1, '%'),
      ],
    },
    {
      id: 'ae_4color_gradient', name: '4-Color Gradient', category: 'ae_generate',
      defaults: { c1: '#3b82f6', c2: '#ec4899', c3: '#10b981', c4: '#f59e0b', blend: 0 },
      controls: [
        C('c1', 'Color 1 (TL)'), C('c2', 'Color 2 (TR)'), C('c3', 'Color 3 (BL)'), C('c4', 'Color 4 (BR)'),
        S('blend', 'Blend With Original', 0, 100, 1, '%'),
      ],
    },
    {
      id: 'ae_stroke', name: 'Stroke / Vegas', category: 'ae_generate',
      defaults: { color: '#ffffff', brushSize: 6, start: 0, end: 100, opacity: 100, paintStyle: 'onOriginal' },
      controls: [
        C('color', 'Color'),
        S('brushSize', 'Brush Size', 1, 80, 1, 'px'),
        S('start', 'Start', 0, 100, 1, '%'),
        S('end', 'End', 0, 100, 1, '%'),
        S('opacity', 'Opacity', 0, 100, 1, '%'),
        E('paintStyle', 'Paint Style', [['onOriginal', 'On Original Image'], ['onTransparent', 'On Transparent'], ['reveal', 'Reveal Original']]),
      ],
    },
    {
      id: 'ae_radio_waves', name: 'Radio Waves', category: 'ae_generate', animated: true,
      defaults: { centerX: 50, centerY: 50, frequency: 2.0, expansion: 35, sides: 64, strokeWidth: 3, color: '#5ba8ff', fade: true },
      controls: [
        S('centerX', 'Producer X', 0, 100, 1, '%'), S('centerY', 'Producer Y', 0, 100, 1, '%'),
        S('frequency', 'Frequency', 0.2, 8, 0.1),
        S('expansion', 'Expansion', 5, 120, 1),
        S('sides', 'Polygon Sides', 3, 64, 1),
        S('strokeWidth', 'Stroke Width', 1, 30, 0.5, 'px'),
        C('color', 'Color'),
        B('fade', 'Fade Out'),
      ],
    },
    {
      id: 'ae_grid', name: 'Grid', category: 'ae_generate',
      defaults: { sizeX: 64, sizeY: 64, border: 2, color: '#ffffff', opacity: 60, blending: 'normal' },
      controls: [
        S('sizeX', 'Width', 8, 300, 1, 'px'), S('sizeY', 'Height', 8, 300, 1, 'px'),
        S('border', 'Border', 1, 30, 1, 'px'), C('color', 'Color'),
        S('opacity', 'Opacity', 0, 100, 1, '%'),
        E('blending', 'Blending Mode', [['normal', 'Normal'], ['screen', 'Screen'], ['overlay', 'Overlay'], ['multiply', 'Multiply'], ['none', 'Grid Only']]),
      ],
    },
    {
      id: 'ae_cc_light_sweep', name: 'CC Light Sweep', category: 'ae_generate',
      defaults: { centerX: 50, centerY: 50, direction: -30, width: 60, sweepIntensity: 65, edgeIntensity: 25, color: '#ffffff' },
      controls: [
        S('centerX', 'Center X', -20, 120, 1, '%'), S('centerY', 'Center Y', -20, 120, 1, '%'),
        S('direction', 'Direction', -180, 180, 1, '°'),
        S('width', 'Width', 4, 240, 1, 'px'),
        S('sweepIntensity', 'Sweep Intensity', 0, 150, 1),
        S('edgeIntensity', 'Edge Intensity', 0, 100, 1),
        C('color', 'Light Color'),
      ],
    },
    {
      id: 'ae_cc_light_rays', name: 'CC Light Rays', category: 'ae_generate',
      defaults: { centerX: 50, centerY: 50, intensity: 85, radius: 45, softness: 40, color: '#fff4d6' },
      controls: [
        S('centerX', 'Center X', 0, 100, 1, '%'), S('centerY', 'Center Y', 0, 100, 1, '%'),
        S('intensity', 'Intensity', 0, 200, 1),
        S('radius', 'Radius', 5, 100, 1),
        S('softness', 'Softness', 0, 100, 1),
        C('color', 'Color'),
      ],
    },
    {
      id: 'ae_beam', name: 'Beam', category: 'ae_generate',
      defaults: { startX: 15, startY: 50, endX: 85, endY: 50, length: 100, time: 50, startThick: 6, endThick: 12, insideColor: '#ffffff', outsideColor: '#ff2d55', composite: true },
      controls: [
        S('startX', 'Start X', 0, 100, 1, '%'), S('startY', 'Start Y', 0, 100, 1, '%'),
        S('endX', 'End X', 0, 100, 1, '%'), S('endY', 'End Y', 0, 100, 1, '%'),
        S('length', 'Length', 1, 100, 1, '%'), S('time', 'Time', 0, 100, 1, '%'),
        S('startThick', 'Starting Thickness', 1, 80, 1, 'px'), S('endThick', 'Ending Thickness', 1, 80, 1, 'px'),
        C('insideColor', 'Inside Color'), C('outsideColor', 'Outside Color'),
        B('composite', 'Composite On Original'),
      ],
    },
    {
      id: 'ae_checkerboard', name: 'Checkerboard', category: 'ae_generate',
      defaults: { width: 40, height: 40, color: '#ffffff', opacity: 100, blending: 'none' },
      controls: [
        S('width', 'Width', 4, 240, 1, 'px'), S('height', 'Height', 4, 240, 1, 'px'),
        C('color', 'Color'), S('opacity', 'Opacity', 0, 100, 1, '%'),
        E('blending', 'Blending Mode', [['none', 'Replace'], ['normal', 'Normal'], ['screen', 'Screen'], ['multiply', 'Multiply'], ['overlay', 'Overlay']]),
      ],
    },

    // --- 5. STYLIZE ---
    {
      id: 'ae_glow', name: 'Glow', category: 'ae_stylize',
      defaults: {
        radius: 140, exposure: 1.35,
        threshold: 45, thresholdSmooth: 35, thresholdMode: 'luma',
        aspectRatio: 1.0, angle: 0, gammaCorrection: 'auto', chromatic: 0,
        tintMode: 'none', tintStrength: 100, colorA: '#fff4d6', colorB: '#5ba8ff',
        rgbRadiusR: 1.0, rgbRadiusG: 1.0, rgbRadiusB: 1.0,
        iterations: 5, tonemap: 'filmic', dither: 15,
        view: 'final', sourceOpacity: 100, unmult: false,
      },
      controls: [
        S('radius', 'Radius', 0, 2000, 2, 'px'),
        S('exposure', 'Exposure', 0, 8, 0.05),
        S('threshold', 'Threshold', 0, 100, 1, '%'),
        S('thresholdSmooth', 'Threshold Smooth', 0, 100, 1, '%'),
        E('thresholdMode', 'Threshold Mode', [['luma', 'Luminance'], ['chroma', 'Chrominance']]),
        S('aspectRatio', 'Aspect Ratio', 0, 2, 0.05),
        S('angle', 'Angle', -180, 180, 1, '°'),
        E('gammaCorrection', 'Gamma Correction', [['auto', 'Auto (Linear)'], ['off', 'Off (sRGB)']]),
        S('chromatic', 'Chromatic Aberration', 0, 100, 1),
        E('tintMode', 'Tint Mode', [['none', 'None'], ['standard', 'Standard'], ['overlay', 'Overlay'], ['softLight', 'Soft Light']]),
        S('tintStrength', 'Tint Strength', 0, 100, 1, '%'),
        C('colorA', 'Core Color'), C('colorB', 'Outer Color'),
        S('rgbRadiusR', 'Red Radius Mult', 0.2, 2.0, 0.05),
        S('rgbRadiusG', 'Green Radius Mult', 0.2, 2.0, 0.05),
        S('rgbRadiusB', 'Blue Radius Mult', 0.2, 2.0, 0.05),
        S('iterations', 'Iterations', 2, 6, 1),
        E('tonemap', 'Tonemapping', [['filmic', 'Hable Filmic'], ['aces', 'ACES'], ['reinhard', 'Reinhard'], ['none', 'None']]),
        S('dither', 'Dither', 0, 100, 1),
        E('view', 'View', [['final', 'Final Render'], ['input', 'Glow Input']]),
        S('sourceOpacity', 'Source Opacity', 0, 100, 1, '%'),
        B('unmult', 'Unmult'),
      ],
    },
    {
      id: 'ae_motion_tile', name: 'Motion Tile', category: 'ae_stylize',
      defaults: { centerX: 50, centerY: 50, outputWidth: 200, outputHeight: 200, mirrorEdges: true, phase: 0 },
      controls: [
        S('centerX', 'Tile Center X', -100, 200, 1, '%'), S('centerY', 'Tile Center Y', -100, 200, 1, '%'),
        S('outputWidth', 'Output Width', 25, 400, 1, '%'), S('outputHeight', 'Output Height', 25, 400, 1, '%'),
        B('mirrorEdges', 'Mirror Edges'),
        S('phase', 'Phase', 0, 360, 1, '°'),
      ],
    },
    {
      id: 'ae_cc_repetile', name: 'CC Repetile', category: 'ae_stylize',
      defaults: { expandRight: 50, expandLeft: 50, expandDown: 50, expandUp: 50, tiling: 'unfold' },
      controls: [
        S('expandRight', 'Expand Right', 0, 200, 1, '%'), S('expandLeft', 'Expand Left', 0, 200, 1, '%'),
        S('expandDown', 'Expand Down', 0, 200, 1, '%'), S('expandUp', 'Expand Up', 0, 200, 1, '%'),
        E('tiling', 'Tiling', [['repeat', 'Repeat'], ['unfold', 'Unfold (Mirror)'], ['brick', 'Brick'], ['checker', 'Checker']]),
      ],
    },
    {
      id: 'ae_roughen_edges', name: 'Roughen Edges', category: 'ae_stylize',
      defaults: { border: 12, sharpness: 2.0, scale: 60, evolution: 0 },
      controls: [
        S('border', 'Border', 0, 80, 1, 'px'),
        S('sharpness', 'Edge Sharpness', 0.2, 8, 0.1),
        S('scale', 'Scale', 10, 300, 1),
        S('evolution', 'Evolution', 0, 1080, 2, '°'),
      ],
    },
    {
      id: 'ae_posterize', name: 'Posterize', category: 'ae_stylize',
      defaults: { level: 6 },
      controls: [S('level', 'Level', 2, 32, 1)],
    },
    {
      id: 'ae_mosaic', name: 'Mosaic', category: 'ae_stylize',
      defaults: { hBlocks: 32, vBlocks: 18, sharpColors: true },
      controls: [
        S('hBlocks', 'Horizontal Blocks', 2, 200, 1),
        S('vBlocks', 'Vertical Blocks', 2, 200, 1),
        B('sharpColors', 'Sharp Colors'),
      ],
    },
    {
      id: 'ae_threshold', name: 'Threshold', category: 'ae_stylize',
      defaults: { level: 128, affectAlpha: false },
      controls: [
        S('level', 'Level', 0, 255, 1),
        B('affectAlpha', 'Threshold Alpha'),
      ],
    },
    {
      id: 'ae_find_edges', name: 'Find Edges', category: 'ae_stylize',
      defaults: { blend: 0, invert: false },
      controls: [
        S('blend', 'Blend With Original', 0, 100, 1, '%'),
        B('invert', 'Invert'),
      ],
    },
    {
      id: 'ae_cc_glass', name: 'CC Glass', category: 'ae_stylize',
      defaults: { softness: 6, height: 22, displacement: 45, lightIntensity: 110, lightAngle: -45, specular: 60 },
      controls: [
        S('softness', 'Softness', 0, 40, 1),
        S('height', 'Height', 0, 100, 1),
        S('displacement', 'Displacement', -200, 200, 1),
        S('lightIntensity', 'Light Intensity', 0, 250, 1),
        S('lightAngle', 'Light Direction', -180, 180, 1, '°'),
        S('specular', 'Specular', 0, 100, 1),
      ],
    },
    {
      id: 'ae_scatter', name: 'Scatter', category: 'ae_stylize', animated: true,
      defaults: { amount: 18, randomize: false },
      controls: [
        S('amount', 'Scatter Amount', 0, 120, 1, 'px'),
        B('randomize', 'Randomize Every Frame'),
      ],
    },

    // --- 6. NOISE & GRAIN ---
    {
      id: 'ae_fractal_noise', name: 'Fractal Noise', category: 'ae_noise',
      defaults: { type: 'basic', contrast: 120, brightness: 0, scale: 90, complexity: 4, evolution: 0, opacity: 100, blending: 'none' },
      controls: [
        E('type', 'Fractal Type', [['basic', 'Basic'], ['turbulent', 'Turbulent Sharp'], ['cloudy', 'Cloudy']]),
        S('contrast', 'Contrast', 0, 400, 1),
        S('brightness', 'Brightness', -150, 150, 1),
        S('scale', 'Scale', 8, 400, 1),
        S('complexity', 'Complexity', 1, 6, 1),
        S('evolution', 'Evolution', 0, 1080, 2, '°'),
        S('opacity', 'Opacity', 0, 100, 1, '%'),
        E('blending', 'Blending Mode', [['none', 'Replace'], ['normal', 'Normal'], ['screen', 'Screen'], ['multiply', 'Multiply'], ['overlay', 'Overlay']]),
      ],
    },
    {
      id: 'ae_noise', name: 'Noise / Add Grain', category: 'ae_noise', animated: true,
      defaults: { amount: 18, colorNoise: false, size: 1 },
      controls: [
        S('amount', 'Amount of Noise', 0, 100, 1, '%'),
        B('colorNoise', 'Use Color Noise'),
        S('size', 'Grain Size', 1, 6, 1, 'px'),
      ],
    },
    {
      id: 'ae_median', name: 'Median (Legacy)', category: 'ae_noise',
      defaults: { radius: 2, operateOnAlpha: true },
      controls: [
        S('radius', 'Radius', 1, 8, 1, 'px'),
        B('operateOnAlpha', 'Operate On Alpha Channel'),
      ],
    },

    // --- 7. MATTE, KEYING & CHANNEL ---
    {
      id: 'ae_set_matte', name: 'Set Matte', category: 'ae_matte',
      defaults: { channel: 'luma', invert: false, sourceMode: 'self' },
      controls: [
        E('channel', 'Use For Matte', [['alpha', 'Alpha'], ['luma', 'Luminance'], ['r', 'Red'], ['g', 'Green'], ['b', 'Blue']]),
        B('invert', 'Invert Matte'),
        E('sourceMode', 'Source', [['self', 'Current Layer'], ['below', 'Comp Composite']]),
      ],
    },
    {
      id: 'ae_simple_choker', name: 'Simple Choker', category: 'ae_matte',
      defaults: { chokeMatte: 4 },
      controls: [S('chokeMatte', 'Choke Matte', -40, 40, 0.5, 'px')],
    },
    {
      id: 'ae_shift_channels', name: 'Shift Channels', category: 'ae_matte',
      defaults: { alphaFrom: 'a', redFrom: 'r', greenFrom: 'g', blueFrom: 'b' },
      controls: [
        E('alphaFrom', 'Take Alpha From', [['a', 'Alpha'], ['luma', 'Luminance'], ['r', 'Red'], ['g', 'Green'], ['b', 'Blue'], ['fullOn', 'Full On'], ['fullOff', 'Full Off']]),
        E('redFrom', 'Take Red From', [['r', 'Red'], ['g', 'Green'], ['b', 'Blue'], ['a', 'Alpha'], ['luma', 'Luminance'], ['fullOn', 'Full On'], ['fullOff', 'Full Off']]),
        E('greenFrom', 'Take Green From', [['g', 'Green'], ['r', 'Red'], ['b', 'Blue'], ['a', 'Alpha'], ['luma', 'Luminance'], ['fullOn', 'Full On'], ['fullOff', 'Full Off']]),
        E('blueFrom', 'Take Blue From', [['b', 'Blue'], ['r', 'Red'], ['g', 'Green'], ['a', 'Alpha'], ['luma', 'Luminance'], ['fullOn', 'Full On'], ['fullOff', 'Full Off']]),
      ],
    },
    {
      id: 'ae_invert', name: 'Invert', category: 'ae_matte',
      defaults: { channel: 'rgb', blend: 0 },
      controls: [
        E('channel', 'Channel', [['rgb', 'RGB'], ['r', 'Red'], ['g', 'Green'], ['b', 'Blue'], ['a', 'Alpha'], ['hls', 'HLS']]),
        S('blend', 'Blend With Original', 0, 100, 1, '%'),
      ],
    },
    {
      id: 'ae_solid_composite', name: 'Solid Composite', category: 'ae_matte',
      defaults: { color: '#000000', opacity: 100 },
      controls: [C('color', 'Color'), S('opacity', 'Opacity', 0, 100, 1, '%')],
    },
    {
      id: 'ae_cc_composite', name: 'CC Composite', category: 'ae_matte',
      defaults: { composite: 'inFront', opacity: 100 },
      controls: [
        E('composite', 'Composite Original', [['inFront', 'In Front'], ['behind', 'Behind'], ['screen', 'Screen'], ['multiply', 'Multiply'], ['lighter', 'Add'], ['overlay', 'Overlay']]),
        S('opacity', 'Opacity', 0, 100, 1, '%'),
      ],
    },
    {
      id: 'ae_extract', name: 'Extract', category: 'ae_matte',
      defaults: { blackPoint: 20, whitePoint: 255, blackSoftness: 15, whiteSoftness: 0, invert: false },
      controls: [
        S('blackPoint', 'Black Point', 0, 255, 1),
        S('whitePoint', 'White Point', 0, 255, 1),
        S('blackSoftness', 'Black Softness', 0, 120, 1),
        S('whiteSoftness', 'White Softness', 0, 120, 1),
        B('invert', 'Invert'),
      ],
    },
    {
      id: 'ae_keylight', name: 'Keylight (1.2)', category: 'ae_matte',
      defaults: {
        screenColor: '#00c832',
        screenGain: 105,
        screenBalance: 50,
        clipBlack: 10,
        clipWhite: 92,
        preBlur: 0,
        shrinkGrow: 0,
        softness: 1,
        despillBias: 75,
        view: 'final',
      },
      controls: [
        C('screenColor', 'Screen Colour'),
        S('screenGain', 'Screen Gain', 0, 200, 1),
        S('screenBalance', 'Screen Balance', 0, 100, 1, '%'),
        S('clipBlack', 'Clip Black', 0, 100, 1),
        S('clipWhite', 'Clip White', 0, 100, 1),
        S('preBlur', 'Screen Pre-Blur', 0, 10, 0.25, 'px'),
        S('shrinkGrow', 'Screen Shrink/Grow', -15, 15, 0.25, 'px'),
        S('softness', 'Screen Softness', 0, 15, 0.25, 'px'),
        S('despillBias', 'Despill Bias', 0, 100, 1, '%'),
        E('view', 'View', [
          ['final', 'Final Result'],
          ['matte', 'Screen Matte'],
          ['intermediate', 'Intermediate'],
          ['source', 'Source'],
        ]),
      ],
    },
    {
      id: 'ae_key_cleaner', name: 'Key Cleaner & Spill Suppressor', category: 'ae_matte',
      defaults: { edgeRadius: 2, spillColor: 'green', spillStrength: 75, alphaContrast: 15 },
      controls: [
        S('edgeRadius', 'Additional Edge Radius', 0, 10, 1, 'px'),
        E('spillColor', 'Spill Color', [['green', 'Green Screen'], ['blue', 'Blue Screen']]),
        S('spillStrength', 'Spill Suppressor', 0, 100, 1, '%'),
        S('alphaContrast', 'Alpha Contrast', 0, 100, 1),
      ],
    },
    {
      id: 'ae_linear_color_key', name: 'Linear Color Key', category: 'ae_matte',
      defaults: { keyColor: '#00ff00', tolerance: 25, softness: 12, operation: 'keyOut' },
      controls: [
        C('keyColor', 'Key Color'),
        S('tolerance', 'Matching Tolerance', 0, 100, 1, '%'),
        S('softness', 'Matching Softness', 0, 100, 1, '%'),
        E('operation', 'Key Operation', [['keyOut', 'Key Out'], ['keep', 'Keep Colors']]),
      ],
    },
    {
      id: 'ae_minimax', name: 'Minimax', category: 'ae_matte',
      defaults: { operation: 'max', radius: 3, channel: 'both' },
      controls: [
        E('operation', 'Operation', [['max', 'Maximum'], ['min', 'Minimum']]),
        S('radius', 'Radius', 1, 20, 1, 'px'),
        E('channel', 'Channel', [['both', 'Color & Alpha'], ['color', 'Color Only'], ['alpha', 'Alpha Only']]),
      ],
    },

    // --- 8. PERSPECTIVE & TRANSITION ---
    {
      id: 'ae_drop_shadow', name: 'Drop Shadow', category: 'ae_trans',
      defaults: { color: '#000000', opacity: 65, direction: 135, distance: 14, softness: 16, shadowOnly: false },
      controls: [
        C('color', 'Shadow Color'),
        S('opacity', 'Opacity', 0, 100, 1, '%'),
        S('direction', 'Direction', -180, 180, 1, '°'),
        S('distance', 'Distance', 0, 200, 1, 'px'),
        S('softness', 'Softness', 0, 120, 1, 'px'),
        B('shadowOnly', 'Shadow Only'),
      ],
    },
    {
      id: 'ae_cc_sphere', name: 'CC Sphere', category: 'ae_trans',
      defaults: { radius: 42, rotX: 0, rotY: 0, rotZ: 0, lightIntensity: 100, lightDir: -45 },
      controls: [
        S('radius', 'Radius', 5, 90, 1, '%'),
        S('rotX', 'Rotation X', -180, 180, 1, '°'),
        S('rotY', 'Rotation Y', -180, 180, 1, '°'),
        S('rotZ', 'Rotation Z', -180, 180, 1, '°'),
        S('lightIntensity', 'Light Intensity', 0, 200, 1),
        S('lightDir', 'Light Direction', -180, 180, 1, '°'),
      ],
    },
    {
      id: 'ae_cc_cylinder', name: 'CC Cylinder', category: 'ae_trans',
      defaults: { radius: 38, rotX: 0, rotY: 0, rotZ: 0, lightIntensity: 100 },
      controls: [
        S('radius', 'Radius', 5, 90, 1, '%'),
        S('rotX', 'Rotation X', -180, 180, 1, '°'),
        S('rotY', 'Rotation Y', -180, 180, 1, '°'),
        S('rotZ', 'Rotation Z', -180, 180, 1, '°'),
        S('lightIntensity', 'Light Intensity', 0, 200, 1),
      ],
    },
    {
      id: 'ae_linear_wipe', name: 'Linear Wipe', category: 'ae_trans',
      defaults: { completion: 35, angle: 90, feather: 20 },
      controls: [
        S('completion', 'Transition Completion', 0, 100, 0.5, '%'),
        S('angle', 'Wipe Angle', -180, 180, 1, '°'),
        S('feather', 'Feather', 0, 200, 1, 'px'),
      ],
    },
    {
      id: 'ae_radial_wipe', name: 'Radial Wipe', category: 'ae_trans',
      defaults: { completion: 35, startAngle: 0, centerX: 50, centerY: 50, wipe: 'cw', feather: 6 },
      controls: [
        S('completion', 'Transition Completion', 0, 100, 0.5, '%'),
        S('startAngle', 'Start Angle', -180, 180, 1, '°'),
        S('centerX', 'Center X', 0, 100, 1, '%'),
        S('centerY', 'Center Y', 0, 100, 1, '%'),
        E('wipe', 'Wipe', [['cw', 'Clockwise'], ['ccw', 'Counterclockwise'], ['both', 'Both']]),
        S('feather', 'Feather', 0, 60, 1, '°'),
      ],
    },
    {
      id: 'ae_gradient_wipe', name: 'Gradient Wipe', category: 'ae_trans',
      defaults: { completion: 40, softness: 12, invert: false, pattern: 'luma' },
      controls: [
        S('completion', 'Transition Completion', 0, 100, 0.5, '%'),
        S('softness', 'Transition Softness', 0, 100, 1, '%'),
        B('invert', 'Invert Gradient'),
        E('pattern', 'Gradient Map', [['luma', 'Layer Luminance'], ['radial', 'Radial'], ['diagonal', 'Diagonal'], ['noise', 'Turbulent Noise']]),
      ],
    },
    {
      id: 'ae_venetian_blinds', name: 'Venetian Blinds', category: 'ae_trans',
      defaults: { completion: 40, direction: 0, width: 24, feather: 4 },
      controls: [
        S('completion', 'Transition Completion', 0, 100, 0.5, '%'),
        S('direction', 'Direction', -180, 180, 1, '°'),
        S('width', 'Width', 4, 200, 1, 'px'),
        S('feather', 'Feather', 0, 50, 1, 'px'),
      ],
    },
    {
      id: 'ae_page_turn', name: 'Card Wipe / CC Page Turn', category: 'ae_trans',
      defaults: { completion: 35, foldAngle: -35, foldRadius: 60, backOpacity: 85 },
      controls: [
        S('completion', 'Completion', 0, 100, 0.5, '%'),
        S('foldAngle', 'Fold Direction', -180, 180, 1, '°'),
        S('foldRadius', 'Fold Radius', 10, 200, 1, 'px'),
        S('backOpacity', 'Back Opacity', 0, 100, 1, '%'),
      ],
    },

    // --- 9. TIME ---
    {
      id: 'ae_posterize_time', name: 'Posterize Time', category: 'ae_time', animated: true,
      defaults: { frameRate: 12 },
      controls: [S('frameRate', 'Frame Rate', 1, 60, 1, 'fps')],
    },
    {
      id: 'ae_echo', name: 'Echo', category: 'ae_time', animated: true,
      defaults: { numEchoes: 4, startIntensity: 0.9, decay: 0.65, operator: 'screen' },
      controls: [
        S('numEchoes', 'Number of Echoes', 1, 12, 1),
        S('startIntensity', 'Starting Intensity', 0, 1.5, 0.05),
        S('decay', 'Decay', 0.1, 0.98, 0.02),
        E('operator', 'Echo Operator', [['screen', 'Screen'], ['add', 'Add'], ['compositeFront', 'Composite In Front'], ['compositeBack', 'Composite In Back']]),
      ],
    },
    {
      id: 'ae_time_displacement', name: 'Time Displacement', category: 'ae_time', animated: true,
      defaults: { maxDisp: 12, waveFreq: 3, direction: 'v' },
      controls: [
        S('maxDisp', 'Max Displacement Frames', 1, 30, 1),
        S('waveFreq', 'Wave Bands', 1, 20, 1),
        E('direction', 'Slit Axis', [['v', 'Vertical'], ['h', 'Horizontal']]),
      ],
    },
    {
      id: 'ae_pixel_motion_blur', name: 'Pixel Motion Blur', category: 'ae_time', animated: true,
      defaults: { shutterAngle: 180, samples: 6 },
      controls: [
        S('shutterAngle', 'Shutter Angle', 0, 720, 5, '°'),
        S('samples', 'Shutter Samples', 2, 16, 1),
      ],
    },
    {
      id: 'ae_timewarp', name: 'Timewarp', category: 'ae_time', animated: true,
      defaults: { speed: 100, motionBlur: 25 },
      controls: [
        S('speed', 'Speed', 10, 400, 1, '%'),
        S('motionBlur', 'Motion Blur', 0, 100, 1, '%'),
      ],
    },

    // --- 10. SIMULATION & UTILITY ---
    {
      id: 'ae_particle_world', name: 'CC Particle World', category: 'ae_sim', animated: true,
      defaults: { birthRate: 35, longevity: 2.0, velocity: 45, gravity: 30, particleType: 'circle', birthColor: '#ffffff', deathColor: '#5ba8ff', size: 6, centerX: 50, centerY: 45 },
      controls: [
        S('birthRate', 'Birth Rate', 1, 150, 1),
        S('longevity', 'Longevity', 0.3, 6, 0.1, 's'),
        S('velocity', 'Velocity', 0, 150, 1),
        S('gravity', 'Gravity', -100, 150, 1),
        E('particleType', 'Particle Type', [['circle', 'Faded Sphere'], ['spark', 'Spark'], ['star', 'Star'], ['line', 'Line']]),
        C('birthColor', 'Birth Color'), C('deathColor', 'Death Color'),
        S('size', 'Particle Size', 1, 32, 0.5, 'px'),
        S('centerX', 'Producer X', 0, 100, 1, '%'), S('centerY', 'Producer Y', 0, 100, 1, '%'),
      ],
    },
    {
      id: 'ae_shatter', name: 'Shatter', category: 'ae_sim', animated: true,
      defaults: { strength: 40, radius: 45, repetitions: 8, gravity: 45, centerX: 50, centerY: 50, rotation: 40 },
      controls: [
        S('strength', 'Force Strength', 0, 150, 1),
        S('radius', 'Force Radius', 5, 120, 1, '%'),
        S('repetitions', 'Repetitions', 3, 24, 1),
        S('gravity', 'Gravity', -100, 150, 1),
        S('centerX', 'Force X', 0, 100, 1, '%'), S('centerY', 'Force Y', 0, 100, 1, '%'),
        S('rotation', 'Tumble', 0, 180, 1, '°'),
      ],
    },
    {
      id: 'ae_expr_controls', name: 'Expression Controls', category: 'ae_sim',
      defaults: { slider: 50, checkbox: true, color: '#5ba8ff', pointX: 50, pointY: 50, angle: 0, menu: '1' },
      controls: [
        S('slider', 'Slider Control', -1000, 1000, 1),
        B('checkbox', 'Checkbox Control'),
        C('color', 'Color Control'),
        S('pointX', 'Point X', -2000, 2000, 1),
        S('pointY', 'Point Y', -2000, 2000, 1),
        S('angle', 'Angle Control', -360, 360, 1, '°'),
        E('menu', 'Dropdown Menu', [['1', 'Item 1'], ['2', 'Item 2'], ['3', 'Item 3'], ['4', 'Item 4']]),
      ],
    },
    {
      id: 'ae_grow_bounds', name: 'Grow Bounds', category: 'ae_sim',
      defaults: { pixels: 40 },
      controls: [S('pixels', 'Pixels', 0, 300, 1, 'px')],
    },
    {
      id: 'ae_numbers', name: 'Numbers', category: 'ae_text', animated: true,
      defaults: {
        format: 'number', value: 100, randomValues: false, decimals: 0, currentTimeDate: false,
        posX: 50, posY: 50, displayMode: 'fillOnly', color: '#ffffff', strokeColor: '#000000', strokeWidth: 2,
        fontSize: 64, tracking: 0, proportionalSpacing: false, composite: true,
      },
      controls: [
        E('format', 'Type', [
          ['number', 'Number'], ['numberLeading', 'Number [Leading Zeros]'],
          ['tc30', 'Timecode [30]'], ['tc25', 'Timecode [25]'], ['tc24', 'Timecode [24]'],
          ['time', 'Time'], ['dateNum', 'Numerical Date'], ['dateShort', 'Short Date'], ['dateLong', 'Long Date'],
          ['hex', 'Hexadecimal'], ['percent', 'Percent'],
        ]),
        S('value', 'Value/Offset/Random Max', -30000, 30000, 1),
        B('randomValues', 'Random Values'),
        S('decimals', 'Decimal Places', 0, 4, 1),
        B('currentTimeDate', 'Current Time/Date'),
        S('posX', 'Position X', 0, 100, 1, '%'), S('posY', 'Position Y', 0, 100, 1, '%'),
        E('displayMode', 'Display Options', [
          ['fillOnly', 'Fill Only'], ['strokeOnly', 'Stroke Only'],
          ['fillOverStroke', 'Fill Over Stroke'], ['strokeOverFill', 'Stroke Over Fill'],
        ]),
        C('color', 'Fill Color'), C('strokeColor', 'Stroke Color'),
        S('strokeWidth', 'Stroke Width', 0, 24, 0.5, 'px'),
        S('fontSize', 'Size', 12, 260, 1, 'px'),
        S('tracking', 'Tracking', -20, 100, 1, 'px'),
        B('proportionalSpacing', 'Proportional Spacing'),
        B('composite', 'Composite On Original'),
      ],
    },
    {
      id: 'ae_timecode', name: 'Timecode', category: 'ae_text', animated: true,
      defaults: {
        displayFormat: 'smpte', timeSource: 'comp', timeUnits: 30, dropFrame: false, startingFrame: 0,
        posX: 50, posY: 88, fontSize: 42, color: '#ffffff', showBox: true, boxColor: '#000000', boxOpacity: 75, composite: true,
      },
      controls: [
        E('displayFormat', 'Display Format', [
          ['smpte', 'SMPTE'], ['frames', 'Frame Numbers'], ['feet35', 'Feet & Frames 35mm'], ['feet16', 'Feet & Frames 16mm'],
        ]),
        E('timeSource', 'Time Source', [
          ['comp', 'Composition'], ['layer', 'Layer Source'], ['custom', 'Custom'],
        ]),
        S('timeUnits', 'Time Units (fps)', 1, 120, 1),
        B('dropFrame', 'Drop Frame'),
        S('startingFrame', 'Starting Frame', 0, 100000, 1),
        S('posX', 'Position X', 0, 100, 1, '%'), S('posY', 'Position Y', 0, 100, 1, '%'),
        S('fontSize', 'Text Size', 10, 200, 1, 'px'),
        C('color', 'Text Color'),
        B('showBox', 'Show Box'), C('boxColor', 'Box Color'), S('boxOpacity', 'Box Opacity', 0, 100, 1, '%'),
        B('composite', 'Composite On Original'),
      ],
    },
    {
      id: 'ae_hdr_compander', name: 'HDR Compander', category: 'ae_sim',
      defaults: { mode: 'compress', gain: 1.5, gamma: 1.0 },
      controls: [
        E('mode', 'Mode', [['compress', 'Compress Range'], ['expand', 'Expand Range']]),
        S('gain', 'Gain', 0.2, 5.0, 0.05),
        S('gamma', 'Gamma', 0.2, 3.0, 0.05),
      ],
    },
  ];

  const EFFECT_MAP = new Map(EFFECTS.map((e) => [e.id, e]));

  // ==========================================================================
  // CORE RENDER DISPATCH (Fast, Alpha-Safe, Bounds-Respecting!)
  // ==========================================================================
  function render(effectId, srcCanvas, rawParams, ctxInfo = {}) {
    const meta = EFFECT_MAP.get(effectId);
    if (!meta || !srcCanvas || srcCanvas.width <= 0 || srcCanvas.height <= 0) return srcCanvas;
    const p = { ...meta.defaults, ...(rawParams || {}) };
    const w = srcCanvas.width;
    const h = srcCanvas.height;
    const scale = Math.max(0.1, ctxInfo.scale || 1);
    const timeSec = ctxInfo.timeSec || 0;
    const clipId = ctxInfo.clip?.id || 'global';
    const out = getBuf(0, w, h);
    const ctx = out.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.filter = 'none';
    ctx.clearRect(0, 0, w, h);

    // Non-visual utility pass-through & true Grow Bounds expansion
    if (effectId === 'ae_expr_controls') {
      ctx.drawImage(srcCanvas, 0, 0, w, h);
      return out.cv;
    }
    if (effectId === 'ae_grow_bounds') {
      const pad = Math.max(0, Math.round(Number(p.pixels ?? 100) * scale));
      const outW = Math.min(4096, w + pad * 2);
      const outH = Math.min(4096, h + pad * 2);
      const grown = getBuf(0, outW, outH);
      grown.ctx.clearRect(0, 0, outW, outH);
      grown.ctx.drawImage(srcCanvas, Math.round((outW - w) / 2), Math.round((outH - h) / 2), w, h);
      grown.cv.__preserveBounds = true;
      grown.cv.__drawW = (srcCanvas.__drawW || w) + pad * 2;
      grown.cv.__drawH = (srcCanvas.__drawH || h) + pad * 2;
      grown.cv.__drawOffX = srcCanvas.__drawOffX || 0;
      grown.cv.__drawOffY = srcCanvas.__drawOffY || 0;
      return grown.cv;
    }

    // ------------------------------------------------------------------------
    // 1. BLUR & SHARPEN
    // ------------------------------------------------------------------------
    if (effectId === 'ae_gaussian_blur' || effectId === 'ae_fast_box_blur') {
      const r = (effectId === 'ae_gaussian_blur' ? (p.blurriness || 0) * 0.45 : (p.radius || 0)) * scale;
      if (r < 0.4) { ctx.drawImage(srcCanvas, 0, 0, w, h); return out.cv; }
      const rx = p.dimensions === 'v' ? 0 : r;
      const ry = p.dimensions === 'h' ? 0 : r;
      const iters = effectId === 'ae_gaussian_blur' ? 3 : clamp(Math.round(p.iterations || 2), 1, 5);
      // Fast native Canvas2D blur when both axes & repeatEdgePixels is false, else accurate separable alpha-safe box blur!
      if (p.dimensions === 'both' && !p.repeatEdgePixels && effectId === 'ae_gaussian_blur') {
        ctx.filter = `blur(${(r * 0.85).toFixed(2)}px)`;
        ctx.drawImage(srcCanvas, 0, 0, w, h);
        ctx.filter = 'none';
        return out.cv;
      }
      const b1 = getBuf(1, w, h);
      b1.ctx.clearRect(0, 0, w, h);
      b1.ctx.drawImage(srcCanvas, 0, 0, w, h);
      const img = b1.ctx.getImageData(0, 0, w, h);
      let a = new Uint8ClampedArray(img.data);
      let b = new Uint8ClampedArray(img.data.length);
      const stepRx = rx / Math.sqrt(iters);
      const stepRy = ry / Math.sqrt(iters);
      for (let i = 0; i < iters; i++) {
        boxBlurRGBA(a, b, w, h, stepRx, stepRy, Boolean(p.repeatEdgePixels));
        const t = a; a = b; b = t;
      }
      img.data.set(a);
      ctx.putImageData(img, 0, 0);
      return out.cv;
    }

    if (effectId === 'ae_camera_lens_blur') {
      const r = Math.max(0, (p.radius || 0) * scale);
      if (r < 0.5) { ctx.drawImage(srcCanvas, 0, 0, w, h); return out.cv; }
      const b1 = getBuf(1, w, h);
      b1.ctx.clearRect(0, 0, w, h);
      b1.ctx.drawImage(srcCanvas, 0, 0, w, h);
      const img = b1.ctx.getImageData(0, 0, w, h);
      const src = img.data;
      // Bokeh bloom boost on bright highlights above threshold before hexagonal disc sampling
      const gain = (p.gain || 0) / 100;
      const thr = p.threshold ?? 200;
      const asp = clamp(p.aspect || 1, 0.3, 2.5);
      const work = new Uint8ClampedArray(src.length);
      for (let i = 0; i < src.length; i += 4) {
        const lum = 0.299 * src[i] + 0.587 * src[i + 1] + 0.114 * src[i + 2];
        const boost = lum > thr ? 1 + gain * ((lum - thr) / Math.max(1, 255 - thr)) * 1.4 : 1;
        work[i] = clamp(src[i] * boost, 0, 255);
        work[i + 1] = clamp(src[i + 1] * boost, 0, 255);
        work[i + 2] = clamp(src[i + 2] * boost, 0, 255);
        work[i + 3] = src[i + 3];
      }
      const dst = new Uint8ClampedArray(src.length);
      boxBlurRGBA(work, dst, w, h, r * asp, r / asp, Boolean(p.repeatEdgePixels));
      boxBlurRGBA(dst, work, w, h, r * 0.65 * asp, r * 0.65 / asp, Boolean(p.repeatEdgePixels));
      img.data.set(work);
      ctx.putImageData(img, 0, 0);
      return out.cv;
    }

    if (effectId === 'ae_directional_blur') {
      const len = (p.blurLength || 0) * scale;
      if (len < 0.5) { ctx.drawImage(srcCanvas, 0, 0, w, h); return out.cv; }
      const rad = ((p.direction || 0) - 90) * Math.PI / 180;
      const dx = Math.cos(rad) * len;
      const dy = Math.sin(rad) * len;
      const steps = clamp(Math.ceil(len * 0.6), 5, 21);
      ctx.globalAlpha = 1 / steps;
      for (let i = 0; i < steps; i++) {
        const t = (i / Math.max(1, steps - 1)) - 0.5;
        ctx.drawImage(srcCanvas, dx * t, dy * t, w, h);
      }
      ctx.globalAlpha = 1;
      return out.cv;
    }

    if (effectId === 'ae_radial_fast_blur') {
      const amt = clamp(p.amount || 0, 0, 100) / 100;
      if (amt < 0.01) { ctx.drawImage(srcCanvas, 0, 0, w, h); return out.cv; }
      const cx = (p.centerX / 100) * w;
      const cy = (p.centerY / 100) * h;
      const steps = 14;
      ctx.drawImage(srcCanvas, 0, 0, w, h);
      ctx.globalCompositeOperation = p.zoom === 'brightest' ? 'lighten' : (p.zoom === 'darkest' ? 'darken' : 'source-over');
      for (let i = 1; i <= steps; i++) {
        const f = i / steps;
        const sc = 1 + amt * 0.45 * f;
        ctx.save();
        ctx.globalAlpha = (1 - f * 0.72) / (steps * 0.48);
        ctx.translate(cx, cy);
        ctx.scale(sc, sc);
        ctx.drawImage(srcCanvas, -cx, -cy, w, h);
        ctx.restore();
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      return out.cv;
    }

    if (effectId === 'ae_force_motion_blur' || effectId === 'ae_pixel_motion_blur' || effectId === 'ae_echo' || effectId === 'ae_timewarp') {
      const key = `${clipId}|${effectId}`;
      let hist = echoCache.get(key);
      if (!hist) { hist = []; echoCache.set(key, hist); }
      const snap = document.createElement('canvas');
      snap.width = w; snap.height = h;
      snap.getContext('2d').drawImage(srcCanvas, 0, 0, w, h);
      const last = hist[hist.length - 1];
      if (!last || Math.abs(last.t - timeSec) > 0.005) {
        hist.push({ t: timeSec, cv: snap });
        const maxKeep = effectId === 'ae_echo' ? Math.max(4, Math.round(p.numEchoes || 4) + 2) : Math.max(3, Math.round(p.samples || 6));
        while (hist.length > maxKeep) hist.shift();
      }
      if (effectId === 'ae_echo') {
        const count = Math.min(hist.length, Math.max(1, Math.round(p.numEchoes || 4)));
        const opMap = { screen: 'screen', add: 'lighter', compositeFront: 'source-over', compositeBack: 'destination-over' };
        ctx.drawImage(srcCanvas, 0, 0, w, h);
        ctx.globalCompositeOperation = opMap[p.operator] || 'screen';
        let inten = clamp(p.startIntensity ?? 0.9, 0, 1.5);
        const decay = clamp(p.decay ?? 0.65, 0.05, 0.98);
        for (let i = hist.length - 2; i >= Math.max(0, hist.length - 1 - count); i--) {
          inten *= decay;
          ctx.globalAlpha = clamp(inten, 0, 1);
          ctx.drawImage(hist[i].cv, 0, 0, w, h);
        }
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
        return out.cv;
      }
      // Motion blur / Timewarp trail blend
      const blurStrength = effectId === 'ae_timewarp' ? clamp((p.motionBlur || 0) / 100, 0, 1) : clamp((p.shutterAngle || 180) / 360, 0, 1);
      const count = Math.min(hist.length, Math.max(1, Math.round(p.samples || 6)));
      ctx.drawImage(srcCanvas, 0, 0, w, h);
      if (blurStrength > 0.01 && count > 1) {
        for (let i = 0; i < count; i++) {
          const item = hist[hist.length - 1 - i];
          ctx.globalAlpha = (blurStrength * (1 - i / count)) / count;
          ctx.drawImage(item.cv, 0, 0, w, h);
        }
        ctx.globalAlpha = 1;
      }
      return out.cv;
    }

    if (effectId === 'ae_sharpen') {
      const amt = (p.amount || 0) / 100;
      if (amt <= 0.01) { ctx.drawImage(srcCanvas, 0, 0, w, h); return out.cv; }
      const b1 = getBuf(1, w, h);
      b1.ctx.clearRect(0, 0, w, h);
      b1.ctx.drawImage(srcCanvas, 0, 0, w, h);
      const img = b1.ctx.getImageData(0, 0, w, h);
      const src = img.data;
      const blurred = new Uint8ClampedArray(src.length);
      const r = Math.max(1, Math.round((p.radius || 2) * scale));
      boxBlurRGBA(src, blurred, w, h, r, r, true);
      const thr = p.threshold || 0;
      for (let i = 0; i < src.length; i += 4) {
        if (src[i + 3] === 0) continue;
        for (let c = 0; c < 3; c++) {
          const diff = src[i + c] - blurred[i + c];
          if (Math.abs(diff) >= thr) src[i + c] = clamp(src[i + c] + diff * amt, 0, 255);
        }
      }
      ctx.putImageData(img, 0, 0);
      return out.cv;
    }

    // ------------------------------------------------------------------------
    // 2. COLOR CORRECTION (Pixel-loop alpha-preserving!)
    // ------------------------------------------------------------------------
    if (
      effectId === 'ae_lumetri_color' || effectId === 'ae_curves' || effectId === 'ae_levels' ||
      effectId === 'ae_hue_saturation' || effectId === 'ae_tint' || effectId === 'ae_tritone' ||
      effectId === 'ae_colorama' || effectId === 'ae_exposure' || effectId === 'ae_vibrance' ||
      effectId === 'ae_posterize' || effectId === 'ae_threshold' || effectId === 'ae_invert' ||
      effectId === 'ae_extract' || effectId === 'ae_keylight' || effectId === 'ae_key_cleaner' ||
      effectId === 'ae_linear_color_key' || effectId === 'ae_shift_channels' || effectId === 'ae_hdr_compander'
    ) {
      ctx.drawImage(srcCanvas, 0, 0, w, h);
      const img = ctx.getImageData(0, 0, w, h);
      const d = img.data;

      if (effectId === 'ae_lumetri_color') {
        const expMul = Math.pow(2, p.exposure || 0);
        const conMul = 1 + (p.contrast || 0) / 100;
        const hi = (p.highlights || 0) / 100;
        const sh = (p.shadows || 0) / 100;
        const temp = (p.temperature || 0) * 0.45;
        const tint = (p.tint || 0) * 0.35;
        const sat = (p.saturation ?? 100) / 100;
        const vib = (p.vibrance || 0) / 100;
        const vig = (p.vignette || 0) / 100;
        const cx = w * 0.5, cy = h * 0.5, invR = 1 / Math.max(1, Math.hypot(cx, cy));
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const i = (y * w + x) * 4;
            if (d[i + 3] === 0) continue;
            let r = d[i] * expMul, g = d[i + 1] * expMul, b = d[i + 2] * expMul;
            r += temp; b -= temp; g += tint;
            const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
            if (hi !== 0 && lum > 0.5) { const f = (lum - 0.5) * 2 * hi * 90; r += f; g += f; b += f; }
            if (sh !== 0 && lum < 0.5) { const f = (0.5 - lum) * 2 * sh * 90; r += f; g += f; b += f; }
            r = (r - 128) * conMul + 128;
            g = (g - 128) * conMul + 128;
            b = (b - 128) * conMul + 128;
            const l2 = 0.299 * r + 0.587 * g + 0.114 * b;
            const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
            const curS = mx > 0 ? (mx - mn) / mx : 0;
            const effSat = sat + vib * (1 - curS);
            r = l2 + (r - l2) * effSat;
            g = l2 + (g - l2) * effSat;
            b = l2 + (b - l2) * effSat;
            if (vig !== 0) {
              const dist = Math.hypot(x - cx, y - cy) * invR;
              const vf = clamp(1 - vig * dist * dist * 1.15, 0, 2);
              r *= vf; g *= vf; b *= vf;
            }
            d[i] = clamp(r, 0, 255); d[i + 1] = clamp(g, 0, 255); d[i + 2] = clamp(b, 0, 255);
          }
        }
      } else if (effectId === 'ae_curves') {
        const lut = new Uint8Array(256);
        const bi = clamp(p.blackIn || 0, 0, 250);
        const wo = clamp(p.whiteOut ?? 255, bi + 1, 255);
        const sh = (p.shadows || 0) / 100;
        const mid = (p.midtones || 0) / 100;
        const hi = (p.highlights || 0) / 100;
        for (let v = 0; v < 256; v++) {
          let t = clamp((v - bi) / Math.max(1, wo - bi), 0, 1);
          const sW = 4 * t * (1 - t) * (1 - t);
          const mW = 4 * t * (1 - t);
          const hW = 4 * t * t * (1 - t);
          t = clamp(t + sh * sW * 0.55 + mid * mW * 0.45 + hi * hW * 0.55, 0, 1);
          lut[v] = Math.round(t * 255);
        }
        const ch = p.channel || 'rgb';
        for (let i = 0; i < d.length; i += 4) {
          if (ch === 'a') { d[i + 3] = lut[d[i + 3]]; continue; }
          if (d[i + 3] === 0) continue;
          if (ch === 'rgb' || ch === 'r') d[i] = lut[d[i]];
          if (ch === 'rgb' || ch === 'g') d[i + 1] = lut[d[i + 1]];
          if (ch === 'rgb' || ch === 'b') d[i + 2] = lut[d[i + 2]];
        }
      } else if (effectId === 'ae_levels') {
        const lut = new Uint8Array(256);
        const inB = clamp(p.inputBlack || 0, 0, 254);
        const inW = clamp(p.inputWhite ?? 255, inB + 1, 255);
        const invG = 1 / Math.max(0.05, p.gamma || 1);
        const outB = clamp(p.outputBlack || 0, 0, 255);
        const outW = clamp(p.outputWhite ?? 255, 0, 255);
        for (let v = 0; v < 256; v++) {
          const t = Math.pow(clamp((v - inB) / (inW - inB), 0, 1), invG);
          lut[v] = Math.round(clamp(outB + t * (outW - outB), 0, 255));
        }
        const ch = p.channel || 'rgb';
        for (let i = 0; i < d.length; i += 4) {
          if (ch === 'a') { d[i + 3] = lut[d[i + 3]]; continue; }
          if (d[i + 3] === 0) continue;
          if (ch === 'rgb' || ch === 'r') d[i] = lut[d[i]];
          if (ch === 'rgb' || ch === 'g') d[i + 1] = lut[d[i + 1]];
          if (ch === 'rgb' || ch === 'b') d[i + 2] = lut[d[i + 2]];
        }
      } else if (effectId === 'ae_hue_saturation') {
        const hShift = (p.hue || 0) / 360;
        const sShift = (p.saturation || 0) / 100;
        const lShift = (p.lightness || 0) / 100;
        const col = Boolean(p.colorize);
        const cH = (p.colorizeHue || 0) / 360;
        const cS = (p.colorizeSat || 0) / 100;
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] === 0) continue;
          let [h0, s0, l0] = rgbToHsl(d[i], d[i + 1], d[i + 2]);
          if (col) { h0 = cH; s0 = cS; l0 = clamp(l0 + lShift * 0.5, 0, 1); }
          else { h0 += hShift; s0 = clamp(s0 * (1 + sShift), 0, 1); l0 = clamp(l0 + lShift * 0.5, 0, 1); }
          const [r, g, b] = hslToRgb(h0, s0, l0);
          d[i] = r; d[i + 1] = g; d[i + 2] = b;
        }
      } else if (effectId === 'ae_tint') {
        const [br, bg, bb] = hexToRgb(p.mapBlack);
        const [wr, wg, wb] = hexToRgb(p.mapWhite);
        const amt = clamp((p.amount ?? 100) / 100, 0, 1);
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] === 0) continue;
          const lum = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
          d[i] = lerp(d[i], lerp(br, wr, lum), amt);
          d[i + 1] = lerp(d[i + 1], lerp(bg, wg, lum), amt);
          d[i + 2] = lerp(d[i + 2], lerp(bb, wb, lum), amt);
        }
      } else if (effectId === 'ae_tritone') {
        const [sr, sg, sb] = hexToRgb(p.shadows);
        const [mr, mg, mb] = hexToRgb(p.midtones);
        const [hr, hg, hb] = hexToRgb(p.highlights);
        const amt = 1 - clamp((p.blend || 0) / 100, 0, 1);
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] === 0) continue;
          const lum = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
          let r, g, b;
          if (lum < 0.5) { const t = lum * 2; r = lerp(sr, mr, t); g = lerp(sg, mg, t); b = lerp(sb, mb, t); }
          else { const t = (lum - 0.5) * 2; r = lerp(mr, hr, t); g = lerp(mg, hg, t); b = lerp(mb, hb, t); }
          d[i] = lerp(d[i], r, amt); d[i + 1] = lerp(d[i + 1], g, amt); d[i + 2] = lerp(d[i + 2], b, amt);
        }
      } else if (effectId === 'ae_colorama') {
        const pal = COLORAMA_PALETTES[p.palette] || COLORAMA_PALETTES.rainbow;
        const ph = (p.phaseShift || 0) / 360;
        const cyc = p.cycles || 1;
        const amt = 1 - clamp((p.blend || 0) / 100, 0, 1);
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] === 0) continue;
          const lum = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
          const [r, g, b] = samplePalette(pal, lum * cyc + ph);
          d[i] = lerp(d[i], r, amt); d[i + 1] = lerp(d[i + 1], g, amt); d[i + 2] = lerp(d[i + 2], b, amt);
        }
      } else if (effectId === 'ae_exposure') {
        const mul = Math.pow(2, p.exposure || 0);
        const off = (p.offset || 0) * 255;
        const invG = 1 / Math.max(0.05, p.gamma || 1);
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] === 0) continue;
          for (let c = 0; c < 3; c++) {
            const v = clamp((d[i + c] * mul + off) / 255, 0, 1);
            d[i + c] = Math.round(Math.pow(v, invG) * 255);
          }
        }
      } else if (effectId === 'ae_vibrance') {
        const vib = (p.vibrance || 0) / 100;
        const sat = 1 + (p.saturation || 0) / 100;
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] === 0) continue;
          const r = d[i], g = d[i + 1], b = d[i + 2];
          const avg = (r + g + b) / 3;
          const mx = Math.max(r, g, b);
          const curS = mx > 0 ? (mx - Math.min(r, g, b)) / mx : 0;
          const f = sat + vib * (1 - curS);
          d[i] = clamp(avg + (r - avg) * f, 0, 255);
          d[i + 1] = clamp(avg + (g - avg) * f, 0, 255);
          d[i + 2] = clamp(avg + (b - avg) * f, 0, 255);
        }
      } else if (effectId === 'ae_posterize') {
        const lv = Math.max(2, Math.round(p.level || 6));
        const st = 255 / (lv - 1);
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] === 0) continue;
          d[i] = Math.round(Math.round(d[i] / st) * st);
          d[i + 1] = Math.round(Math.round(d[i + 1] / st) * st);
          d[i + 2] = Math.round(Math.round(d[i + 2] / st) * st);
        }
      } else if (effectId === 'ae_threshold') {
        const lv = p.level ?? 128;
        const affA = Boolean(p.affectAlpha);
        for (let i = 0; i < d.length; i += 4) {
          if (affA) {
            d[i + 3] = d[i + 3] >= lv ? 255 : 0;
          } else {
            if (d[i + 3] === 0) continue;
            const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
            const v = lum >= lv ? 255 : 0;
            d[i] = d[i + 1] = d[i + 2] = v;
          }
        }
      } else if (effectId === 'ae_invert') {
        const ch = p.channel || 'rgb';
        const amt = 1 - clamp((p.blend || 0) / 100, 0, 1);
        for (let i = 0; i < d.length; i += 4) {
          if (ch === 'a') { d[i + 3] = lerp(d[i + 3], 255 - d[i + 3], amt); continue; }
          if (d[i + 3] === 0) continue;
          if (ch === 'hls') {
            const [h0, s0, l0] = rgbToHsl(d[i], d[i + 1], d[i + 2]);
            const [r, g, b] = hslToRgb(h0 + 0.5, s0, 1 - l0);
            d[i] = lerp(d[i], r, amt); d[i + 1] = lerp(d[i + 1], g, amt); d[i + 2] = lerp(d[i + 2], b, amt);
          } else {
            if (ch === 'rgb' || ch === 'r') d[i] = lerp(d[i], 255 - d[i], amt);
            if (ch === 'rgb' || ch === 'g') d[i + 1] = lerp(d[i + 1], 255 - d[i + 1], amt);
            if (ch === 'rgb' || ch === 'b') d[i + 2] = lerp(d[i + 2], 255 - d[i + 2], amt);
          }
        }
      } else if (effectId === 'ae_extract') {
        const bp = p.blackPoint ?? 20, wp = p.whitePoint ?? 255;
        const bs = Math.max(0.5, p.blackSoftness || 0), ws = Math.max(0.5, p.whiteSoftness || 0);
        const inv = Boolean(p.invert);
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] === 0) continue;
          const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          let keep = 1;
          if (lum < bp) keep = 0;
          else if (lum < bp + bs) keep = (lum - bp) / bs;
          if (lum > wp) keep = 0;
          else if (lum > wp - ws) keep = Math.min(keep, (wp - lum) / ws);
          if (inv) keep = 1 - keep;
          d[i + 3] = Math.round(d[i + 3] * clamp(keep, 0, 1));
        }
      } else if (effectId === 'ae_keylight') {
        const viewMode = String(p.view || 'final');
        if (viewMode === 'source') {
          ctx.putImageData(img, 0, 0);
          return out.cv;
        }
        const [kr8, kg8, kb8] = hexToRgb(p.screenColor || '#00c832');
        const kr = kr8 / 255, kg = kg8 / 255, kb = kb8 / 255;
        const primaryCh = (kg >= kr && kg >= kb) ? 1 : ((kb >= kr && kb >= kg) ? 2 : 0);
        const gain = Math.max(0, Number(p.screenGain ?? 105)) / 100;
        const bal = clamp(Number(p.screenBalance ?? 50) / 100, 0, 1);
        const cb = clamp(Number(p.clipBlack ?? 10) / 100, 0, 0.99);
        const cw = clamp(Math.max(cb + 0.01, Number(p.clipWhite ?? 92) / 100), 0.01, 1);
        const invRange = 1 / Math.max(0.01, cw - cb);
        const preBlurPx = Math.max(0, Number(p.preBlur ?? 0) * scale);
        const shrinkPx = Number(p.shrinkGrow ?? 0) * scale;
        const softPx = Math.max(0, Number(p.softness ?? 1) * scale);
        const desp = clamp(Number(p.despillBias ?? p.despill ?? 75) / 100, 0, 1);

        // Optional Screen Pre-Blur on working matte source (keeps foreground RGB sharp!)
        let matteSrc = d;
        if (preBlurPx >= 0.4) {
          const blurDst = new Uint8ClampedArray(d.length);
          const br = Math.min(12, Math.max(1, Math.round(preBlurPx)));
          boxBlurRGBA(d, blurDst, w, h, br, br, true);
          matteSrc = blurDst;
        }

        const kLen = Math.hypot(kr, kg, kb) || 1;
        const knr = kr / kLen, kng = kg / kLen, knb = kb / kLen;
        let refK, kPrim;
        if (primaryCh === 1) { kPrim = kg; refK = lerp(kr, kb, bal); }
        else if (primaryCh === 2) { kPrim = kb; refK = lerp(kr, kg, bal); }
        else { kPrim = kr; refK = lerp(kg, kb, bal); }
        const kExcess = Math.max(0.08, kPrim - refK);

        const nPx = w * h;
        const matte = new Float32Array(nPx);
        for (let idx = 0, i = 0; idx < nPx; idx++, i += 4) {
          if (d[i + 3] === 0) { matte[idx] = 0; continue; }
          const r = matteSrc[i] / 255, g = matteSrc[i + 1] / 255, b = matteSrc[i + 2] / 255;
          let prim, refC;
          if (primaryCh === 1) { prim = g; refC = lerp(r, b, bal); }
          else if (primaryCh === 2) { prim = b; refC = lerp(r, g, bal); }
          else { prim = r; refC = lerp(g, b, bal); }
          const pExcess = Math.max(0, prim - refC);
          const matteDiff = pExcess / kExcess;
          const cLen = Math.hypot(r, g, b) + 1e-4;
          const hueSim = (r * knr + g * kng + b * knb) / cLen;
          const tHue = clamp((hueSim - 0.92) / 0.075, 0, 1);
          const sHue = tHue * tHue * (3 - 2 * tHue);
          const tExc = clamp((pExcess - 0.06) / 0.12, 0, 1);
          const sExc = tExc * tExc * (3 - 2 * tExc);
          const keyStr = Math.max(matteDiff, sHue * sExc * 0.95) * gain;
          const rawA = clamp(1 - keyStr, 0, 1);
          matte[idx] = clamp((rawA - cb) * invRange, 0, 1);
        }

        // Screen Shrink/Grow (separable 1D min/max morphology on matte: negative shrinks, positive grows)
        let curMatte = matte;
        if (Math.abs(shrinkPx) >= 0.4) {
          const rad = Math.min(18, Math.max(1, Math.round(Math.abs(shrinkPx))));
          const isGrow = shrinkPx > 0;
          const tmpM = new Float32Array(nPx);
          const outM = new Float32Array(nPx);
          for (let y = 0; y < h; y++) {
            const row = y * w;
            for (let x = 0; x < w; x++) {
              let best = curMatte[row + x];
              const x0 = Math.max(0, x - rad), x1 = Math.min(w - 1, x + rad);
              if (isGrow) {
                for (let k = x0; k <= x1; k++) { const v = curMatte[row + k]; if (v > best) best = v; }
              } else {
                for (let k = x0; k <= x1; k++) { const v = curMatte[row + k]; if (v < best) best = v; }
              }
              tmpM[row + x] = best;
            }
          }
          for (let y = 0; y < h; y++) {
            const y0 = Math.max(0, y - rad), y1 = Math.min(h - 1, y + rad);
            for (let x = 0; x < w; x++) {
              let best = tmpM[y * w + x];
              if (isGrow) {
                for (let k = y0; k <= y1; k++) { const v = tmpM[k * w + x]; if (v > best) best = v; }
              } else {
                for (let k = y0; k <= y1; k++) { const v = tmpM[k * w + x]; if (v < best) best = v; }
              }
              outM[y * w + x] = best;
            }
          }
          curMatte = outM;
        }

        // Screen Softness (fast separable 1D box blur on matte)
        if (softPx >= 0.4) {
          const rad = Math.min(20, Math.max(1, Math.round(softPx)));
          const inv = 1 / (2 * rad + 1);
          const tmpM = new Float32Array(nPx);
          const outM = new Float32Array(nPx);
          for (let y = 0; y < h; y++) {
            const row = y * w;
            let sum = 0;
            for (let k = -rad; k <= rad; k++) sum += curMatte[row + clamp(k, 0, w - 1)];
            for (let x = 0; x < w; x++) {
              tmpM[row + x] = sum * inv;
              sum += curMatte[row + clamp(x + rad + 1, 0, w - 1)] - curMatte[row + clamp(x - rad, 0, w - 1)];
            }
          }
          for (let x = 0; x < w; x++) {
            let sum = 0;
            for (let k = -rad; k <= rad; k++) sum += tmpM[clamp(k, 0, h - 1) * w + x];
            for (let y = 0; y < h; y++) {
              outM[y * w + x] = sum * inv;
              sum += tmpM[clamp(y + rad + 1, 0, h - 1) * w + x] - tmpM[clamp(y - rad, 0, h - 1) * w + x];
            }
          }
          curMatte = outM;
        }

        // Apply View Mode & Despill
        for (let idx = 0, i = 0; idx < nPx; idx++, i += 4) {
          const m = curMatte[idx];
          if (viewMode === 'matte') {
            const v = Math.round(m * 255);
            d[i] = v; d[i + 1] = v; d[i + 2] = v; d[i + 3] = 255;
            continue;
          }
          if (d[i + 3] === 0) continue;
          if (viewMode === 'final' && desp > 0) {
            let r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255;
            if (primaryCh === 1) {
              const cap = lerp(r, b, bal);
              const spill = Math.max(0, g - cap);
              if (spill > 0) {
                g -= spill * desp;
                const comp = spill * desp * 0.14;
                r = Math.min(1, r + comp);
                b = Math.min(1, b + comp);
              }
            } else if (primaryCh === 2) {
              const cap = lerp(r, g, bal);
              const spill = Math.max(0, b - cap);
              if (spill > 0) {
                b -= spill * desp;
                const comp = spill * desp * 0.14;
                r = Math.min(1, r + comp);
                g = Math.min(1, g + comp);
              }
            } else {
              const cap = lerp(g, b, bal);
              const spill = Math.max(0, r - cap);
              if (spill > 0) {
                r -= spill * desp;
                const comp = spill * desp * 0.14;
                g = Math.min(1, g + comp);
                b = Math.min(1, b + comp);
              }
            }
            d[i] = clamp(Math.round(r * 255), 0, 255);
            d[i + 1] = clamp(Math.round(g * 255), 0, 255);
            d[i + 2] = clamp(Math.round(b * 255), 0, 255);
          }
          d[i + 3] = Math.round(d[i + 3] * m);
        }
      } else if (effectId === 'ae_key_cleaner') {
        const isBlue = p.spillColor === 'blue';
        const sp = (p.spillStrength ?? 75) / 100;
        const ac = 1 + (p.alphaContrast || 0) / 40;
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] === 0) continue;
          if (isBlue) {
            const cap = (d[i] + d[i + 1]) * 0.5;
            if (d[i + 2] > cap) d[i + 2] = lerp(d[i + 2], cap, sp);
          } else {
            const cap = (d[i] + d[i + 2]) * 0.5;
            if (d[i + 1] > cap) d[i + 1] = lerp(d[i + 1], cap, sp);
          }
          if (ac !== 1) d[i + 3] = clamp((d[i + 3] - 128) * ac + 128, 0, 255);
        }
      } else if (effectId === 'ae_linear_color_key') {
        const [kr, kg, kb] = hexToRgb(p.keyColor || '#00ff00');
        const tol = (p.tolerance ?? 25) * 4.4;
        const soft = Math.max(1, (p.softness ?? 12) * 4.4);
        const keepMode = p.operation === 'keep';
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] === 0) continue;
          const dist = Math.hypot(d[i] - kr, d[i + 1] - kg, d[i + 2] - kb);
          let a = dist <= tol ? 0 : (dist >= tol + soft ? 1 : (dist - tol) / soft);
          if (keepMode) a = 1 - a;
          d[i + 3] = Math.round(d[i + 3] * a);
        }
      } else if (effectId === 'ae_shift_channels') {
        const readCh = (i, mode) => {
          if (mode === 'r') return d[i];
          if (mode === 'g') return d[i + 1];
          if (mode === 'b') return d[i + 2];
          if (mode === 'a') return d[i + 3];
          if (mode === 'luma') return Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
          return mode === 'fullOn' ? 255 : 0;
        };
        for (let i = 0; i < d.length; i += 4) {
          const r = readCh(i, p.redFrom);
          const g = readCh(i, p.greenFrom);
          const b = readCh(i, p.blueFrom);
          const a = readCh(i, p.alphaFrom);
          d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = a;
        }
      } else if (effectId === 'ae_hdr_compander') {
        const gain = Math.max(0.1, p.gain || 1.5);
        const invG = 1 / Math.max(0.1, p.gamma || 1);
        const compress = p.mode !== 'expand';
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] === 0) continue;
          for (let c = 0; c < 3; c++) {
            let v = d[i + c] / 255;
            v = compress ? (v * gain) / (1 + v * (gain - 1)) : clamp(v / Math.max(0.05, gain - v * (gain - 1)), 0, 1);
            d[i + c] = Math.round(Math.pow(clamp(v, 0, 1), invG) * 255);
          }
        }
      }

      ctx.putImageData(img, 0, 0);
      return out.cv;
    }

    // ------------------------------------------------------------------------
    // 3. DISTORT EFFECTS
    // ------------------------------------------------------------------------
    if (effectId === 'ae_transform') {
      ctx.save();
      ctx.globalAlpha = clamp((p.opacity ?? 100) / 100, 0, 1);
      ctx.translate(w / 2 + (p.posX || 0) * scale, h / 2 + (p.posY || 0) * scale);
      ctx.rotate(((p.rotation || 0) * Math.PI) / 180);
      if (p.skew) {
        const sa = ((p.skewAxis || 0) * Math.PI) / 180;
        ctx.rotate(sa);
        ctx.transform(1, 0, Math.tan((p.skew * Math.PI) / 180), 1, 0, 0);
        ctx.rotate(-sa);
      }
      ctx.scale((p.scaleX ?? 100) / 100, (p.scaleY ?? 100) / 100);
      ctx.drawImage(srcCanvas, -w / 2, -h / 2, w, h);
      ctx.restore();
      return out.cv;
    }

    if (
      effectId === 'ae_turbulent_displace' || effectId === 'ae_displacement_map' || effectId === 'ae_warp' ||
      effectId === 'ae_wave_warp' || effectId === 'ae_optics_compensation' || effectId === 'ae_cc_bend_it' ||
      effectId === 'ae_cc_slant' || effectId === 'ae_corner_pin' || effectId === 'ae_offset' ||
      effectId === 'ae_mirror' || effectId === 'ae_polar_coordinates' || effectId === 'ae_liquify' ||
      effectId === 'ae_roughen_edges' || effectId === 'ae_scatter' || effectId === 'ae_cc_sphere' ||
      effectId === 'ae_cc_cylinder'
    ) {
      const b1 = getBuf(1, w, h);
      b1.ctx.clearRect(0, 0, w, h);
      b1.ctx.drawImage(srcCanvas, 0, 0, w, h);
      const srcImg = b1.ctx.getImageData(0, 0, w, h);
      const src = srcImg.data;
      const dstImg = ctx.createImageData(w, h);
      const dst = dstImg.data;

      if (effectId === 'ae_turbulent_displace') {
        const amt = (p.amount || 0) * scale;
        const invSz = 1 / Math.max(4, (p.size || 65) * scale);
        const oct = clamp(Math.round(p.complexity || 3), 1, 5);
        const ox = (p.offsetX || 0) * invSz + (p.evolution || 0) * 0.012;
        const oy = (p.offsetY || 0) * invSz + (p.evolution || 0) * 0.008;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const nx = fbm2(x * invSz + ox, y * invSz + oy, oct) - 0.5;
            const ny = fbm2(x * invSz + ox + 19.3, y * invSz + oy + 47.1, oct) - 0.5;
            const px = sampleBilinear(src, w, h, x + nx * amt * 2, y + ny * amt * 2, false);
            const o = (y * w + x) * 4;
            dst[o] = px[0]; dst[o + 1] = px[1]; dst[o + 2] = px[2]; dst[o + 3] = px[3];
          }
        }
      } else if (effectId === 'ae_displacement_map') {
        const mh = (p.maxH || 0) * scale, mv = (p.maxV || 0) * scale;
        const wrap = Boolean(p.wrapPixels);
        const chVal = (idx, ch) => {
          if (ch === 'r') return src[idx] / 255;
          if (ch === 'g') return src[idx + 1] / 255;
          if (ch === 'b') return src[idx + 2] / 255;
          if (ch === 'a') return src[idx + 3] / 255;
          return (0.299 * src[idx] + 0.587 * src[idx + 1] + 0.114 * src[idx + 2]) / 255;
        };
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const o = (y * w + x) * 4;
            const dx = (chVal(o, p.hChannel) - 0.5) * 2 * mh;
            const dy = (chVal(o, p.vChannel) - 0.5) * 2 * mv;
            const px = sampleBilinear(src, w, h, x + dx, y + dy, wrap);
            dst[o] = px[0]; dst[o + 1] = px[1]; dst[o + 2] = px[2]; dst[o + 3] = px[3];
          }
        }
      } else if (effectId === 'ae_warp') {
        const bend = (p.bend || 0) / 100;
        const hd = (p.hDistort || 0) / 100;
        const vd = (p.vDistort || 0) / 100;
        const st = p.style || 'arc';
        for (let y = 0; y < h; y++) {
          const ny = (y / Math.max(1, h - 1)) * 2 - 1;
          for (let x = 0; x < w; x++) {
            const nx = (x / Math.max(1, w - 1)) * 2 - 1;
            let sx = nx, sy = ny;
            if (st === 'arc') { sy += bend * 0.45 * (nx * nx - 0.5); }
            else if (st === 'bulge') { const r2 = nx * nx + ny * ny; const f = 1 - bend * 0.45 * Math.max(0, 1 - r2); sx *= f; sy *= f; }
            else if (st === 'inflate') { const f = 1 - bend * 0.35 * (1 - nx * nx) * (1 - ny * ny); sx *= f; sy *= f; }
            else if (st === 'squeeze') { sx *= 1 + bend * 0.5 * (1 - ny * ny); sy *= 1 - bend * 0.25 * (1 - nx * nx); }
            else if (st === 'fisheye') { const r = Math.hypot(nx, ny); const f = r > 0 ? Math.pow(r, 1 - bend * 0.55) / r : 1; sx *= f; sy *= f; }
            else if (st === 'wave' || st === 'flag') { sy += bend * 0.22 * Math.sin(nx * Math.PI * (st === 'flag' ? 1.5 : 2)); }
            sx += hd * 0.25 * ny;
            sy += vd * 0.25 * nx;
            const px = sampleBilinear(src, w, h, (sx * 0.5 + 0.5) * (w - 1), (sy * 0.5 + 0.5) * (h - 1), false);
            const o = (y * w + x) * 4;
            dst[o] = px[0]; dst[o + 1] = px[1]; dst[o + 2] = px[2]; dst[o + 3] = px[3];
          }
        }
      } else if (effectId === 'ae_wave_warp') {
        const amp = (p.height || 0) * scale;
        const wl = Math.max(4, (p.width || 80) * scale);
        const rad = ((p.direction || 90) * Math.PI) / 180;
        const cosA = Math.cos(rad), sinA = Math.sin(rad);
        const phase = ((p.phase || 0) * Math.PI) / 180 + timeSec * (p.speed || 0) * Math.PI * 2;
        const pin = Boolean(p.pinEdges);
        const wt = p.waveType || 'sine';
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const along = (x * cosA + y * sinA) / wl * Math.PI * 2 + phase;
            let wave = 0;
            if (wt === 'square') wave = Math.sin(along) >= 0 ? 1 : -1;
            else if (wt === 'triangle') wave = (2 / Math.PI) * Math.asin(Math.sin(along));
            else if (wt === 'noise') wave = (noise2(along * 0.5, 3.7) - 0.5) * 2;
            else wave = Math.sin(along);
            let env = 1;
            if (pin) {
              const ex = Math.min(x, w - 1 - x) / (w * 0.2);
              const ey = Math.min(y, h - 1 - y) / (h * 0.2);
              env = clamp(Math.min(ex, ey), 0, 1);
            }
            const disp = wave * amp * env;
            const px = sampleBilinear(src, w, h, x - sinA * disp, y + cosA * disp, false);
            const o = (y * w + x) * 4;
            dst[o] = px[0]; dst[o + 1] = px[1]; dst[o + 2] = px[2]; dst[o + 3] = px[3];
          }
        }
      } else if (effectId === 'ae_optics_compensation') {
        const k = ((p.fov || 0) / 180) * (p.reverse ? -0.9 : 0.9);
        const cx = w * 0.5, cy = h * 0.5, invR = 1 / Math.max(1, Math.hypot(cx, cy));
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const dx = (x - cx) * invR, dy = (y - cy) * invR;
            const r2 = dx * dx + dy * dy;
            const f = 1 + k * r2;
            const px = sampleBilinear(src, w, h, cx + (x - cx) * f, cy + (y - cy) * f, false);
            const o = (y * w + x) * 4;
            dst[o] = px[0]; dst[o + 1] = px[1]; dst[o + 2] = px[2]; dst[o + 3] = px[3];
          }
        }
      } else if (effectId === 'ae_cc_bend_it') {
        const bend = ((p.bend || 0) * Math.PI) / 180;
        const y0 = (p.startY / 100) * h;
        const y1 = (p.endY / 100) * h;
        const span = Math.max(1, Math.abs(y0 - y1));
        for (let y = 0; y < h; y++) {
          const t = clamp((y0 - y) / span, 0, 1);
          const ang = bend * t;
          const shiftX = Math.sin(ang) * span * 0.45 * t;
          for (let x = 0; x < w; x++) {
            const px = sampleBilinear(src, w, h, x - shiftX, y, false);
            const o = (y * w + x) * 4;
            dst[o] = px[0]; dst[o + 1] = px[1]; dst[o + 2] = px[2]; dst[o + 3] = px[3];
          }
        }
      } else if (effectId === 'ae_cc_slant') {
        const sl = (p.slant || 0) / 50;
        const fl = (p.floor / 100) * h;
        for (let y = 0; y < h; y++) {
          const dx = (fl - y) * sl;
          for (let x = 0; x < w; x++) {
            const px = sampleBilinear(src, w, h, x - dx, y, false);
            const o = (y * w + x) * 4;
            dst[o] = px[0]; dst[o + 1] = px[1]; dst[o + 2] = px[2]; dst[o + 3] = px[3];
          }
        }
      } else if (effectId === 'ae_corner_pin') {
        // Inverse bilinear quad mapping for clean 4-corner pin
        const ulx = (p.ulX / 100) * w, uly = (p.ulY / 100) * h;
        const urx = (p.urX / 100) * w, ury = (p.urY / 100) * h;
        const llx = (p.llX / 100) * w, lly = (p.llY / 100) * h;
        const lrx = (p.lrX / 100) * w, lry = (p.lrY / 100) * h;
        // Forward-splat subdivided mesh via Canvas2D triangle strip (fast & exact!)
        const segs = 12;
        for (let gy = 0; gy < segs; gy++) {
          const v0 = gy / segs, v1 = (gy + 1) / segs;
          for (let gx = 0; gx < segs; gx++) {
            const u0 = gx / segs, u1 = (gx + 1) / segs;
            const pt = (u, v) => [
              lerp(lerp(ulx, urx, u), lerp(llx, lrx, u), v),
              lerp(lerp(uly, ury, u), lerp(lly, lry, u), v),
            ];
            const p00 = pt(u0, v0), p10 = pt(u1, v0), p01 = pt(u0, v1), p11 = pt(u1, v1);
            const drawTri = (a, b, c, sa, sb, sc) => {
              ctx.save();
              ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.closePath(); ctx.clip();
              const det = (sa[0] - sc[0]) * (sb[1] - sc[1]) - (sb[0] - sc[0]) * (sa[1] - sc[1]);
              if (Math.abs(det) > 1e-4) {
                const m11 = ((a[0] - c[0]) * (sb[1] - sc[1]) - (b[0] - c[0]) * (sa[1] - sc[1])) / det;
                const m12 = ((b[0] - c[0]) * (sa[0] - sc[0]) - (a[0] - c[0]) * (sb[0] - sc[0])) / det;
                const m21 = ((a[1] - c[1]) * (sb[1] - sc[1]) - (b[1] - c[1]) * (sa[1] - sc[1])) / det;
                const m22 = ((b[1] - c[1]) * (sa[0] - sc[0]) - (a[1] - c[1]) * (sb[0] - sc[0])) / det;
                const dx = a[0] - m11 * sa[0] - m12 * sa[1];
                const dy = a[1] - m21 * sa[0] - m22 * sa[1];
                ctx.transform(m11, m21, m12, m22, dx, dy);
                ctx.drawImage(srcCanvas, 0, 0, w, h);
              }
              ctx.restore();
            };
            drawTri(p00, p10, p01, [u0 * w, v0 * h], [u1 * w, v0 * h], [u0 * w, v1 * h]);
            drawTri(p10, p11, p01, [u1 * w, v0 * h], [u1 * w, v1 * h], [u0 * w, v1 * h]);
          }
        }
        return out.cv;
      } else if (effectId === 'ae_offset') {
        const ox = Math.round(((p.shiftX || 0) / 100) * w);
        const oy = Math.round(((p.shiftY || 0) / 100) * h);
        const amt = 1 - clamp((p.blend || 0) / 100, 0, 1);
        for (let y = 0; y < h; y++) {
          const sy = ((y - oy) % h + h) % h;
          for (let x = 0; x < w; x++) {
            const sx = ((x - ox) % w + w) % w;
            const o = (y * w + x) * 4;
            const s = (sy * w + sx) * 4;
            dst[o] = lerp(src[o], src[s], amt);
            dst[o + 1] = lerp(src[o + 1], src[s + 1], amt);
            dst[o + 2] = lerp(src[o + 2], src[s + 2], amt);
            dst[o + 3] = lerp(src[o + 3], src[s + 3], amt);
          }
        }
      } else if (effectId === 'ae_mirror') {
        const cx = (p.centerX / 100) * w, cy = (p.centerY / 100) * h;
        const rad = ((p.angle || 0) * Math.PI) / 180;
        const nx = Math.cos(rad), ny = Math.sin(rad);
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const dist = (x - cx) * nx + (y - cy) * ny;
            let sx = x, sy = y;
            if (dist > 0) { sx = x - 2 * dist * nx; sy = y - 2 * dist * ny; }
            const px = sampleBilinear(src, w, h, sx, sy, false);
            const o = (y * w + x) * 4;
            dst[o] = px[0]; dst[o + 1] = px[1]; dst[o + 2] = px[2]; dst[o + 3] = px[3];
          }
        }
      } else if (effectId === 'ae_polar_coordinates') {
        const interp = clamp((p.interpolation ?? 100) / 100, 0, 1);
        const r2p = p.type !== 'polarToRect';
        const cx = w * 0.5, cy = h * 0.5, maxR = Math.min(cx, cy);
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            let sx, sy;
            if (r2p) {
              const dx = x - cx, dy = y - cy;
              const ang = (Math.atan2(dy, dx) + Math.PI) / (2 * Math.PI);
              const rad = Math.hypot(dx, dy) / Math.max(1, maxR);
              sx = lerp(x, ang * (w - 1), interp);
              sy = lerp(y, rad * (h - 1), interp);
            } else {
              const ang = (x / Math.max(1, w - 1)) * 2 * Math.PI - Math.PI;
              const rad = (y / Math.max(1, h - 1)) * maxR;
              sx = lerp(x, cx + Math.cos(ang) * rad, interp);
              sy = lerp(y, cy + Math.sin(ang) * rad, interp);
            }
            const px = sampleBilinear(src, w, h, sx, sy, false);
            const o = (y * w + x) * 4;
            dst[o] = px[0]; dst[o + 1] = px[1]; dst[o + 2] = px[2]; dst[o + 3] = px[3];
          }
        }
      } else if (effectId === 'ae_liquify') {
        const cx = (p.centerX / 100) * w, cy = (p.centerY / 100) * h;
        const rad = Math.max(8, (p.radius / 100) * Math.min(w, h));
        const str = (p.strength || 0) / 100;
        const aRad = ((p.angle || 0) * Math.PI) / 180;
        const mode = p.mode || 'bloat';
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const dx = x - cx, dy = y - cy;
            const dist = Math.hypot(dx, dy);
            let sx = x, sy = y;
            if (dist < rad && dist > 0.001) {
              const f = 1 - dist / rad;
              const smooth = f * f;
              if (mode === 'bloat') { const k = 1 - str * 0.6 * smooth; sx = cx + dx * k; sy = cy + dy * k; }
              else if (mode === 'pucker') { const k = 1 + str * 0.8 * smooth; sx = cx + dx * k; sy = cy + dy * k; }
              else if (mode === 'twirl') {
                const a = str * Math.PI * 1.4 * smooth;
                const ca = Math.cos(a), sa = Math.sin(a);
                sx = cx + dx * ca - dy * sa; sy = cy + dx * sa + dy * ca;
              } else {
                sx = x - Math.cos(aRad) * str * rad * 0.5 * smooth;
                sy = y - Math.sin(aRad) * str * rad * 0.5 * smooth;
              }
            }
            const px = sampleBilinear(src, w, h, sx, sy, false);
            const o = (y * w + x) * 4;
            dst[o] = px[0]; dst[o + 1] = px[1]; dst[o + 2] = px[2]; dst[o + 3] = px[3];
          }
        }
      } else if (effectId === 'ae_roughen_edges') {
        const brd = (p.border || 0) * scale;
        const invS = 1 / Math.max(4, (p.scale || 60) * scale * 0.35);
        const evo = (p.evolution || 0) * 0.015;
        const sh = p.sharpness || 2;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const n = fbm2(x * invS + evo, y * invS + evo * 0.7, 3) - 0.5;
            const n2 = fbm2(x * invS + 31.4 - evo, y * invS + 17.2, 3) - 0.5;
            const px = sampleBilinear(src, w, h, x + n * brd, y + n2 * brd, false);
            const o = (y * w + x) * 4;
            dst[o] = px[0]; dst[o + 1] = px[1]; dst[o + 2] = px[2];
            dst[o + 3] = clamp((px[3] - 128) * sh + 128, 0, 255);
          }
        }
      } else if (effectId === 'ae_scatter') {
        const amt = (p.amount || 0) * scale;
        const seedOff = p.randomize ? Math.floor(timeSec * 30) * 137 : 0;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const rx = (hash2(x + seedOff, y) - 0.5) * 2 * amt;
            const ry = (hash2(x, y + seedOff + 911) - 0.5) * 2 * amt;
            const sx = clamp(Math.round(x + rx), 0, w - 1);
            const sy = clamp(Math.round(y + ry), 0, h - 1);
            const o = (y * w + x) * 4, s = (sy * w + sx) * 4;
            dst[o] = src[s]; dst[o + 1] = src[s + 1]; dst[o + 2] = src[s + 2]; dst[o + 3] = src[s + 3];
          }
        }
      } else if (effectId === 'ae_cc_sphere' || effectId === 'ae_cc_cylinder') {
        const isSph = effectId === 'ae_cc_sphere';
        const rad = Math.max(10, ((p.radius || 40) / 100) * Math.min(w, h));
        const cx = w * 0.5, cy = h * 0.5;
        const rx = ((p.rotX || 0) * Math.PI) / 180;
        const ry = ((p.rotY || 0) * Math.PI) / 180;
        const rz = ((p.rotZ || 0) * Math.PI) / 180;
        const lAng = ((p.lightDir ?? -45) * Math.PI) / 180;
        const lx = Math.cos(lAng) * 0.7, ly = Math.sin(lAng) * 0.7, lz = 0.7;
        const lInt = (p.lightIntensity ?? 100) / 100;
        const cz = Math.cos(rz), sz = Math.sin(rz);
        const cxr = Math.cos(rx), sxr = Math.sin(rx);
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const dx0 = (x - cx) / rad, dy0 = (y - cy) / rad;
            const dx = dx0 * cz - dy0 * sz;
            const dy = dx0 * sz + dy0 * cz;
            let u = 0, v = 0, nz = 0, nx = 0, ny = 0;
            if (isSph) {
              const r2 = dx * dx + dy * dy;
              if (r2 > 1) continue;
              nz = Math.sqrt(1 - r2);
              nx = dx; ny = dy;
              // Rotate X
              const ny1 = ny * cxr - nz * sxr;
              const nz1 = ny * sxr + nz * cxr;
              u = (Math.atan2(nx, nz1) + ry) / (2 * Math.PI) + 0.5;
              v = Math.asin(clamp(ny1, -1, 1)) / Math.PI + 0.5;
            } else {
              if (Math.abs(dx) > 1 || Math.abs(dy) > 1) continue;
              nz = Math.sqrt(Math.max(0, 1 - dx * dx));
              nx = dx; ny = 0;
              u = (Math.atan2(nx, nz) + ry) / (2 * Math.PI) + 0.5;
              v = dy * 0.5 + 0.5;
            }
            const px = sampleBilinear(src, w, h, (((u % 1) + 1) % 1) * (w - 1), clamp(v, 0, 1) * (h - 1), true);
            const diff = Math.max(0.18, nx * lx + ny * ly + nz * lz);
            const shade = lerp(1, diff * 1.15, clamp(lInt, 0, 1.5));
            const o = (y * w + x) * 4;
            dst[o] = clamp(px[0] * shade, 0, 255);
            dst[o + 1] = clamp(px[1] * shade, 0, 255);
            dst[o + 2] = clamp(px[2] * shade, 0, 255);
            dst[o + 3] = px[3];
          }
        }
      }

      ctx.putImageData(dstImg, 0, 0);
      return out.cv;
    }

    // ------------------------------------------------------------------------
    // 4. GENERATE EFFECTS
    // ------------------------------------------------------------------------
    if (effectId === 'ae_fill') {
      ctx.drawImage(srcCanvas, 0, 0, w, h);
      const b1 = getBuf(1, w, h);
      b1.ctx.clearRect(0, 0, w, h);
      b1.ctx.fillStyle = p.color || '#ff3b30';
      b1.ctx.fillRect(0, 0, w, h);
      b1.ctx.globalCompositeOperation = p.invert ? 'destination-out' : 'destination-in';
      b1.ctx.drawImage(srcCanvas, 0, 0, w, h);
      b1.ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = clamp((p.opacity ?? 100) / 100, 0, 1);
      ctx.drawImage(b1.cv, 0, 0, w, h);
      ctx.globalAlpha = 1;
      return out.cv;
    }

    if (effectId === 'ae_gradient_ramp') {
      const sx = (p.startX / 100) * w, sy = (p.startY / 100) * h;
      const ex = (p.endX / 100) * w, ey = (p.endY / 100) * h;
      const grad = p.shape === 'radial'
        ? ctx.createRadialGradient(sx, sy, 0, sx, sy, Math.max(1, Math.hypot(ex - sx, ey - sy)))
        : ctx.createLinearGradient(sx, sy, ex, ey);
      grad.addColorStop(0, p.startColor || '#1d4ed8');
      grad.addColorStop(1, p.endColor || '#ec4899');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      if (ctxInfo.preserveAlpha) {
        ctx.globalCompositeOperation = 'destination-in';
        ctx.drawImage(srcCanvas, 0, 0, w, h);
        ctx.globalCompositeOperation = 'source-over';
      }
      if ((p.blend || 0) > 0) {
        ctx.globalAlpha = clamp(p.blend / 100, 0, 1);
        ctx.drawImage(srcCanvas, 0, 0, w, h);
        ctx.globalAlpha = 1;
      }
      return out.cv;
    }

    if (effectId === 'ae_4color_gradient') {
      const c1 = hexToRgb(p.c1), c2 = hexToRgb(p.c2), c3 = hexToRgb(p.c3), c4 = hexToRgb(p.c4);
      const img = ctx.createImageData(w, h);
      const d = img.data;
      for (let y = 0; y < h; y++) {
        const fy = y / Math.max(1, h - 1);
        for (let x = 0; x < w; x++) {
          const fx = x / Math.max(1, w - 1);
          const o = (y * w + x) * 4;
          d[o] = lerp(lerp(c1[0], c2[0], fx), lerp(c3[0], c4[0], fx), fy);
          d[o + 1] = lerp(lerp(c1[1], c2[1], fx), lerp(c3[1], c4[1], fx), fy);
          d[o + 2] = lerp(lerp(c1[2], c2[2], fx), lerp(c3[2], c4[2], fx), fy);
          d[o + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
      if (ctxInfo.preserveAlpha) {
        ctx.globalCompositeOperation = 'destination-in';
        ctx.drawImage(srcCanvas, 0, 0, w, h);
        ctx.globalCompositeOperation = 'source-over';
      }
      if ((p.blend || 0) > 0) {
        ctx.globalAlpha = clamp(p.blend / 100, 0, 1);
        ctx.drawImage(srcCanvas, 0, 0, w, h);
        ctx.globalAlpha = 1;
      }
      return out.cv;
    }

    if (effectId === 'ae_stroke') {
      const clip = ctxInfo.clip;
      if (p.paintStyle === 'onOriginal') ctx.drawImage(srcCanvas, 0, 0, w, h);
      const masks = clip?.masks || [];
      ctx.save();
      ctx.strokeStyle = p.color || '#ffffff';
      ctx.lineWidth = Math.max(1, (p.brushSize || 6) * scale);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.globalAlpha = clamp((p.opacity ?? 100) / 100, 0, 1);
      const st = clamp((p.start || 0) / 100, 0, 1);
      const en = clamp((p.end ?? 100) / 100, 0, 1);
      const drawStrokePath = () => {
        ctx.beginPath();
        if (masks.length > 0) {
          for (const m of masks) {
            const cx = w / 2 + (m.x || 0) * scale, cy = h / 2 + (m.y || 0) * scale;
            const mw = Math.max(2, (m.width || 200) * scale), mh = Math.max(2, (m.height || 140) * scale);
            if (m.shape === 'ellipse') ctx.ellipse(cx, cy, mw / 2, mh / 2, 0, 0, Math.PI * 2);
            else if (m.shape === 'path' && Array.isArray(m.points) && m.points.length >= 2) {
              ctx.moveTo(w / 2 + m.points[0].x * scale, h / 2 + m.points[0].y * scale);
              for (let i = 1; i < m.points.length; i++) ctx.lineTo(w / 2 + m.points[i].x * scale, h / 2 + m.points[i].y * scale);
              if (m.closed !== false) ctx.closePath();
            } else ctx.rect(cx - mw / 2, cy - mh / 2, mw, mh);
          }
        } else {
          ctx.rect(w * 0.15, h * 0.15, w * 0.7, h * 0.7);
        }
        const approxLen = (w + h) * 2;
        const segLen = Math.max(0.001, Math.abs(en - st) * approxLen);
        ctx.setLineDash([segLen, approxLen * 2]);
        ctx.lineDashOffset = -Math.min(st, en) * approxLen;
        ctx.stroke();
      };
      if (p.paintStyle === 'reveal') {
        drawStrokePath();
        ctx.globalCompositeOperation = 'source-in';
        ctx.drawImage(srcCanvas, 0, 0, w, h);
      } else {
        drawStrokePath();
      }
      ctx.restore();
      return out.cv;
    }

    if (effectId === 'ae_radio_waves') {
      ctx.drawImage(srcCanvas, 0, 0, w, h);
      const cx = (p.centerX / 100) * w, cy = (p.centerY / 100) * h;
      const freq = Math.max(0.2, p.frequency || 2);
      const exp = Math.max(5, (p.expansion || 35) * scale * 2.5);
      const sides = clamp(Math.round(p.sides || 64), 3, 64);
      const maxR = Math.hypot(w, h) * 0.75;
      const count = 14;
      ctx.save();
      ctx.strokeStyle = p.color || '#5ba8ff';
      ctx.lineWidth = Math.max(1, (p.strokeWidth || 3) * scale);
      const phase = (timeSec * freq) % 1;
      for (let i = 0; i < count; i++) {
        const age = (i + phase) / freq;
        const r = age * exp;
        if (r <= 1 || r > maxR) continue;
        ctx.globalAlpha = p.fade ? clamp(1 - r / maxR, 0, 1) : 1;
        ctx.beginPath();
        for (let s = 0; s <= sides; s++) {
          const a = (s / sides) * Math.PI * 2;
          const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r;
          if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.restore();
      return out.cv;
    }

    if (effectId === 'ae_grid') {
      if (p.blending !== 'none') ctx.drawImage(srcCanvas, 0, 0, w, h);
      ctx.save();
      ctx.globalCompositeOperation = p.blending === 'none' || p.blending === 'normal' ? 'source-over' : p.blending;
      ctx.globalAlpha = clamp((p.opacity ?? 60) / 100, 0, 1);
      ctx.strokeStyle = p.color || '#ffffff';
      ctx.lineWidth = Math.max(1, (p.border || 2) * scale);
      const gx = Math.max(6, (p.sizeX || 64) * scale);
      const gy = Math.max(6, (p.sizeY || 64) * scale);
      ctx.beginPath();
      for (let x = 0; x <= w; x += gx) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
      for (let y = 0; y <= h; y += gy) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
      ctx.stroke();
      ctx.restore();
      return out.cv;
    }

    if (effectId === 'ae_cc_light_sweep') {
      ctx.drawImage(srcCanvas, 0, 0, w, h);
      const b1 = getBuf(1, w, h);
      b1.ctx.clearRect(0, 0, w, h);
      const cx = (p.centerX / 100) * w, cy = (p.centerY / 100) * h;
      const rad = ((p.direction ?? -30) * Math.PI) / 180;
      const bw = Math.max(4, (p.width || 60) * scale);
      const dx = Math.cos(rad) * bw, dy = Math.sin(rad) * bw;
      const grad = b1.ctx.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy);
      const [cr, cg, cb] = hexToRgb(p.color || '#ffffff');
      const a = clamp((p.sweepIntensity ?? 65) / 100, 0, 1);
      grad.addColorStop(0, `rgba(${cr},${cg},${cb},0)`);
      grad.addColorStop(0.5, `rgba(${cr},${cg},${cb},${a})`);
      grad.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
      b1.ctx.fillStyle = grad;
      b1.ctx.fillRect(0, 0, w, h);
      b1.ctx.globalCompositeOperation = 'destination-in';
      b1.ctx.drawImage(srcCanvas, 0, 0, w, h);
      b1.ctx.globalCompositeOperation = 'source-over';
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(b1.cv, 0, 0, w, h);
      ctx.globalCompositeOperation = 'source-over';
      return out.cv;
    }

    if (effectId === 'ae_cc_light_rays') {
      ctx.drawImage(srcCanvas, 0, 0, w, h);
      const cx = (p.centerX / 100) * w, cy = (p.centerY / 100) * h;
      const inten = clamp((p.intensity ?? 85) / 100, 0, 2);
      const rad = Math.max(10, ((p.radius || 45) / 100) * Math.max(w, h));
      const [cr, cg, cb] = hexToRgb(p.color || '#fff4d6');
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const steps = 10;
      for (let i = 1; i <= steps; i++) {
        const sc = 1 + (i / steps) * (rad / Math.max(w, h)) * 0.9;
        ctx.save();
        ctx.globalAlpha = clamp((inten * 0.22 * (1 - i / (steps + 2))), 0, 1);
        ctx.translate(cx, cy);
        ctx.scale(sc, sc);
        ctx.drawImage(srcCanvas, -cx, -cy, w, h);
        ctx.restore();
      }
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
      g.addColorStop(0, `rgba(${cr},${cg},${cb},${clamp(inten * 0.45, 0, 0.9)})`);
      g.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
      return out.cv;
    }

    if (effectId === 'ae_beam') {
      if (p.composite !== false) ctx.drawImage(srcCanvas, 0, 0, w, h);
      const x0 = (p.startX / 100) * w, y0 = (p.startY / 100) * h;
      const x1 = (p.endX / 100) * w, y1 = (p.endY / 100) * h;
      const t = clamp((p.time ?? 50) / 100, 0, 1);
      const len = clamp((p.length ?? 100) / 100, 0.01, 1);
      const a0 = clamp(t - len * 0.5, 0, 1), a1 = clamp(t + len * 0.5, 0, 1);
      const px0 = lerp(x0, x1, a0), py0 = lerp(y0, y1, a0);
      const px1 = lerp(x0, x1, a1), py1 = lerp(y0, y1, a1);
      const thick = Math.max(1, ((p.startThick + p.endThick) * 0.5) * scale);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.shadowColor = p.outsideColor || '#ff2d55';
      ctx.shadowBlur = thick * 1.8;
      ctx.strokeStyle = p.outsideColor || '#ff2d55';
      ctx.lineWidth = thick * 1.6;
      ctx.beginPath(); ctx.moveTo(px0, py0); ctx.lineTo(px1, py1); ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = p.insideColor || '#ffffff';
      ctx.lineWidth = Math.max(1, thick * 0.65);
      ctx.beginPath(); ctx.moveTo(px0, py0); ctx.lineTo(px1, py1); ctx.stroke();
      ctx.restore();
      return out.cv;
    }

    if (effectId === 'ae_checkerboard') {
      if (p.blending !== 'none') ctx.drawImage(srcCanvas, 0, 0, w, h);
      ctx.save();
      ctx.globalCompositeOperation = p.blending === 'none' || p.blending === 'normal' ? 'source-over' : p.blending;
      ctx.globalAlpha = clamp((p.opacity ?? 100) / 100, 0, 1);
      ctx.fillStyle = p.color || '#ffffff';
      const cw = Math.max(4, (p.width || 40) * scale);
      const ch = Math.max(4, (p.height || 40) * scale);
      for (let y = 0, ry = 0; y < h; y += ch, ry++) {
        for (let x = 0, rx = 0; x < w; x += cw, rx++) {
          if ((rx + ry) % 2 === 0) ctx.fillRect(x, y, cw, ch);
        }
      }
      ctx.restore();
      return out.cv;
    }

    // ------------------------------------------------------------------------
    // 5. STYLIZE (Glow, Motion Tile, Repetile, Mosaic, Find Edges, CC Glass)
    // ------------------------------------------------------------------------
    if (effectId === 'ae_glow') {
      const b1 = getBuf(1, w, h);
      b1.ctx.clearRect(0, 0, w, h);
      b1.ctx.drawImage(srcCanvas, 0, 0, w, h);
      const img = b1.ctx.getImageData(0, 0, w, h);
      const d = img.data;
      const thr = clamp((p.threshold ?? 60) / 100, 0, 1) * 255;
      const useAB = p.colorMode === 'ab';
      const [ar, ag, ab] = hexToRgb(p.colorA || '#5ba8ff');
      const [br, bg, bb] = hexToRgb(p.colorB || '#ffffff');
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] === 0) { d[i] = d[i + 1] = d[i + 2] = 0; continue; }
        const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        const f = lum > thr ? (lum - thr) / Math.max(1, 255 - thr) : 0;
        if (f <= 0) { d[i] = d[i + 1] = d[i + 2] = d[i + 3] = 0; }
        else if (useAB) {
          d[i] = lerp(ar, br, f); d[i + 1] = lerp(ag, bg, f); d[i + 2] = lerp(ab, bb, f);
          d[i + 3] = Math.round(d[i + 3] * f);
        } else {
          d[i] *= f; d[i + 1] *= f; d[i + 2] *= f; d[i + 3] = Math.round(d[i + 3] * Math.min(1, f * 1.4));
        }
      }
      b1.ctx.putImageData(img, 0, 0);
      const rad = Math.max(1, (p.radius || 20) * scale * 0.7);
      const inten = clamp(p.intensity ?? 1.2, 0, 5);
      if (p.composite === 'behind') ctx.drawImage(srcCanvas, 0, 0, w, h);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.filter = `blur(${rad.toFixed(1)}px)`;
      const passes = Math.ceil(inten);
      for (let k = 0; k < passes; k++) {
        ctx.globalAlpha = clamp(inten - k, 0, 1);
        ctx.drawImage(b1.cv, 0, 0, w, h);
      }
      ctx.filter = 'none';
      ctx.restore();
      if (p.composite === 'onTop') ctx.drawImage(srcCanvas, 0, 0, w, h);
      return out.cv;
    }

    if (effectId === 'ae_motion_tile' || effectId === 'ae_cc_repetile') {
      const hasContent = (srcCanvas.__contentW > 2 && srcCanvas.__contentH > 2 && (srcCanvas.__contentW < w - 1 || srcCanvas.__contentH < h - 1));
      const cw = hasContent ? Math.max(2, Math.min(w, Math.round(srcCanvas.__contentW))) : w;
      const ch = hasContent ? Math.max(2, Math.min(h, Math.round(srcCanvas.__contentH))) : h;
      const cx = hasContent ? Math.max(0, Math.round(srcCanvas.__contentX || 0)) : 0;
      const cy = hasContent ? Math.max(0, Math.round(srcCanvas.__contentY || 0)) : 0;
      const b1 = getBuf(1, cw, ch);
      b1.ctx.clearRect(0, 0, cw, ch);
      b1.ctx.drawImage(srcCanvas, cx, cy, cw, ch, 0, 0, cw, ch);
      const src = b1.ctx.getImageData(0, 0, cw, ch).data;
      const mirror = effectId === 'ae_motion_tile' ? Boolean(p.mirrorEdges) : (p.tiling === 'unfold');
      const brick = effectId === 'ae_cc_repetile' && p.tiling === 'brick';
      const scX = effectId === 'ae_motion_tile'
        ? Math.max(0.25, (p.outputWidth ?? 200) / 100)
        : (1 + Math.max(0, Number(p.expandLeft ?? 50)) / 100 + Math.max(0, Number(p.expandRight ?? 50)) / 100);
      const scY = effectId === 'ae_motion_tile'
        ? Math.max(0.25, (p.outputHeight ?? 200) / 100)
        : (1 + Math.max(0, Number(p.expandUp ?? 50)) / 100 + Math.max(0, Number(p.expandDown ?? 50)) / 100);
      const outW = Math.max(16, Math.min(4096, Math.round(cw * scX)));
      const outH = Math.max(16, Math.min(4096, Math.round(ch * scY)));
      const exp = getBuf(0, outW, outH);
      const dstImg = exp.ctx.createImageData(outW, outH);
      const dst = dstImg.data;
      const offX = effectId === 'ae_motion_tile' ? ((Number(p.centerX ?? 50) - 50) / 100) * cw : 0;
      const offY = effectId === 'ae_motion_tile' ? ((Number(p.centerY ?? 50) - 50) / 100) * ch : 0;
      const phaseX = effectId === 'ae_motion_tile' ? (Number(p.phase ?? 0) / 360) * cw : 0;
      const eL = effectId === 'ae_cc_repetile' ? Math.max(0, Number(p.expandLeft ?? 50)) / 100 : (scX - 1) * 0.5;
      const eU = effectId === 'ae_cc_repetile' ? Math.max(0, Number(p.expandUp ?? 50)) / 100 : (scY - 1) * 0.5;
      for (let y = 0; y < outH; y++) {
        const uy = (y / outH) * (ch * scY) - eU * ch - offY;
        const ty = Math.floor(uy / ch);
        let sy = ((uy % ch) + ch) % ch;
        if (mirror && (Math.abs(ty) % 2 === 1)) sy = ch - 1 - sy;
        for (let x = 0; x < outW; x++) {
          let ux = (x / outW) * (cw * scX) - eL * cw - offX;
          if ((brick || phaseX) && (Math.abs(ty) % 2 === 1)) ux += brick ? cw * 0.5 : phaseX;
          const tx = Math.floor(ux / cw);
          let sx = ((ux % cw) + cw) % cw;
          if (mirror && (Math.abs(tx) % 2 === 1)) sx = cw - 1 - sx;
          const s = (Math.floor(sy) * cw + Math.floor(sx)) * 4;
          const o = (y * outW + x) * 4;
          dst[o] = src[s]; dst[o + 1] = src[s + 1]; dst[o + 2] = src[s + 2]; dst[o + 3] = src[s + 3];
        }
      }
      exp.ctx.putImageData(dstImg, 0, 0);
      exp.cv.__preserveBounds = true;
      exp.cv.__drawW = cw * scX;
      exp.cv.__drawH = ch * scY;
      exp.cv.__drawOffX = (srcCanvas.__drawOffX || 0) + (hasContent ? (cx + cw * 0.5 - w * 0.5) : 0) + (effectId === 'ae_cc_repetile' ? ((Math.max(0, Number(p.expandRight ?? 50)) - Math.max(0, Number(p.expandLeft ?? 50))) / 200) * cw : 0);
      exp.cv.__drawOffY = (srcCanvas.__drawOffY || 0) + (hasContent ? (cy + ch * 0.5 - h * 0.5) : 0) + (effectId === 'ae_cc_repetile' ? ((Math.max(0, Number(p.expandDown ?? 50)) - Math.max(0, Number(p.expandUp ?? 50))) / 200) * ch : 0);
      return exp.cv;
    }

    if (effectId === 'ae_mosaic') {
      const hb = clamp(Math.round(p.hBlocks || 32), 2, Math.min(w, 300));
      const vb = clamp(Math.round(p.vBlocks || 18), 2, Math.min(h, 300));
      const b1 = getBuf(1, hb, vb);
      b1.ctx.clearRect(0, 0, hb, vb);
      b1.ctx.imageSmoothingEnabled = !p.sharpColors;
      b1.ctx.drawImage(srcCanvas, 0, 0, hb, vb);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(b1.cv, 0, 0, w, h);
      ctx.imageSmoothingEnabled = true;
      return out.cv;
    }

    if (effectId === 'ae_find_edges') {
      const b1 = getBuf(1, w, h);
      b1.ctx.clearRect(0, 0, w, h);
      b1.ctx.drawImage(srcCanvas, 0, 0, w, h);
      const src = b1.ctx.getImageData(0, 0, w, h).data;
      const dstImg = ctx.createImageData(w, h);
      const dst = dstImg.data;
      const inv = Boolean(p.invert);
      const amt = 1 - clamp((p.blend || 0) / 100, 0, 1);
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const o = (y * w + x) * 4;
          if (src[o + 3] === 0) continue;
          const l = (ix, iy) => { const k = (iy * w + ix) * 4; return 0.299 * src[k] + 0.587 * src[k + 1] + 0.114 * src[k + 2]; };
          const gx = -l(x - 1, y - 1) - 2 * l(x - 1, y) - l(x - 1, y + 1) + l(x + 1, y - 1) + 2 * l(x + 1, y) + l(x + 1, y + 1);
          const gy = -l(x - 1, y - 1) - 2 * l(x, y - 1) - l(x + 1, y - 1) + l(x - 1, y + 1) + 2 * l(x, y + 1) + l(x + 1, y + 1);
          let e = clamp(Math.hypot(gx, gy), 0, 255);
          if (!inv) e = 255 - e;
          dst[o] = lerp(src[o], e, amt); dst[o + 1] = lerp(src[o + 1], e, amt); dst[o + 2] = lerp(src[o + 2], e, amt);
          dst[o + 3] = src[o + 3];
        }
      }
      ctx.putImageData(dstImg, 0, 0);
      return out.cv;
    }

    if (effectId === 'ae_cc_glass') {
      const b1 = getBuf(1, w, h);
      b1.ctx.clearRect(0, 0, w, h);
      b1.ctx.drawImage(srcCanvas, 0, 0, w, h);
      const src = b1.ctx.getImageData(0, 0, w, h).data;
      const bump = new Uint8ClampedArray(src.length);
      const soft = Math.max(1, Math.round((p.softness || 4) * scale));
      boxBlurRGBA(src, bump, w, h, soft, soft, true);
      const dstImg = ctx.createImageData(w, h);
      const dst = dstImg.data;
      const disp = (p.displacement || 45) * scale * 0.45;
      const ht = (p.height || 22) * 0.04;
      const lRad = ((p.lightAngle ?? -45) * Math.PI) / 180;
      const lx = Math.cos(lRad), ly = Math.sin(lRad);
      const lInt = (p.lightIntensity ?? 110) / 100;
      const spec = (p.specular ?? 60) / 100;
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const o = (y * w + x) * 4;
          if (src[o + 3] === 0) continue;
          const lumAt = (ix, iy) => { const k = (iy * w + ix) * 4; return (0.299 * bump[k] + 0.587 * bump[k + 1] + 0.114 * bump[k + 2]) / 255; };
          const gx = (lumAt(x + 1, y) - lumAt(x - 1, y)) * ht;
          const gy = (lumAt(x, y + 1) - lumAt(x, y - 1)) * ht;
          const px = sampleBilinear(src, w, h, x + gx * disp, y + gy * disp, false);
          const dot = clamp(gx * lx * 4 + gy * ly * 4, -1, 1);
          const sp = Math.pow(Math.max(0, dot), 4) * spec * 180 * lInt;
          const lit = 1 + dot * 0.35 * lInt;
          dst[o] = clamp(px[0] * lit + sp, 0, 255);
          dst[o + 1] = clamp(px[1] * lit + sp, 0, 255);
          dst[o + 2] = clamp(px[2] * lit + sp, 0, 255);
          dst[o + 3] = src[o + 3];
        }
      }
      ctx.putImageData(dstImg, 0, 0);
      return out.cv;
    }

    // ------------------------------------------------------------------------
    // 6. NOISE & GRAIN (Fractal Noise, Noise/Grain, Median)
    // ------------------------------------------------------------------------
    if (effectId === 'ae_fractal_noise') {
      const b1 = getBuf(1, w, h);
      const img = b1.ctx.createImageData(w, h);
      const d = img.data;
      const invS = 1 / Math.max(6, (p.scale || 90) * scale);
      const oct = clamp(Math.round(p.complexity || 4), 1, 6);
      const evo = (p.evolution || 0) * 0.015;
      const con = (p.contrast ?? 120) / 100;
      const bri = (p.brightness || 0) / 100;
      const ftype = p.type || 'basic';
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          let n = fbm2(x * invS + evo, y * invS + evo * 0.6, oct);
          if (ftype === 'turbulent') n = Math.abs(n * 2 - 1);
          else if (ftype === 'cloudy') n = n * n * (3 - 2 * n);
          const v = clamp(((n - 0.5) * con + 0.5 + bri) * 255, 0, 255);
          const o = (y * w + x) * 4;
          d[o] = d[o + 1] = d[o + 2] = v; d[o + 3] = 255;
        }
      }
      b1.ctx.putImageData(img, 0, 0);
      if (p.blending !== 'none') ctx.drawImage(srcCanvas, 0, 0, w, h);
      ctx.save();
      ctx.globalCompositeOperation = p.blending === 'none' || p.blending === 'normal' ? 'source-over' : p.blending;
      ctx.globalAlpha = clamp((p.opacity ?? 100) / 100, 0, 1);
      ctx.drawImage(b1.cv, 0, 0, w, h);
      if (ctxInfo.preserveAlpha && p.blending === 'none') {
        ctx.globalCompositeOperation = 'destination-in';
        ctx.drawImage(srcCanvas, 0, 0, w, h);
      }
      ctx.restore();
      return out.cv;
    }

    if (effectId === 'ae_noise') {
      ctx.drawImage(srcCanvas, 0, 0, w, h);
      const img = ctx.getImageData(0, 0, w, h);
      const d = img.data;
      const amt = (p.amount || 0) * 2.55;
      const col = Boolean(p.colorNoise);
      const sz = Math.max(1, Math.round(p.size || 1));
      const frameSeed = Math.floor(timeSec * 30) * 7919;
      for (let y = 0; y < h; y++) {
        const gy = Math.floor(y / sz);
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          if (d[i + 3] === 0) continue;
          const gx = Math.floor(x / sz);
          if (col) {
            d[i] = clamp(d[i] + (hash2(gx + frameSeed, gy) - 0.5) * amt, 0, 255);
            d[i + 1] = clamp(d[i + 1] + (hash2(gx, gy + frameSeed + 17) - 0.5) * amt, 0, 255);
            d[i + 2] = clamp(d[i + 2] + (hash2(gx + 53, gy + frameSeed) - 0.5) * amt, 0, 255);
          } else {
            const n = (hash2(gx + frameSeed, gy) - 0.5) * amt;
            d[i] = clamp(d[i] + n, 0, 255); d[i + 1] = clamp(d[i + 1] + n, 0, 255); d[i + 2] = clamp(d[i + 2] + n, 0, 255);
          }
        }
      }
      ctx.putImageData(img, 0, 0);
      return out.cv;
    }

    if (effectId === 'ae_median') {
      const r = clamp(Math.round((p.radius || 2) * scale), 1, 5);
      const b1 = getBuf(1, w, h);
      b1.ctx.clearRect(0, 0, w, h);
      b1.ctx.drawImage(srcCanvas, 0, 0, w, h);
      const src = b1.ctx.getImageData(0, 0, w, h).data;
      const dstImg = ctx.createImageData(w, h);
      const dst = dstImg.data;
      const rs = [], gs = [], bs = [], as = [];
      const opA = Boolean(p.operateOnAlpha);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          rs.length = gs.length = bs.length = as.length = 0;
          for (let dy = -r; dy <= r; dy++) {
            const sy = clamp(y + dy, 0, h - 1);
            for (let dx = -r; dx <= r; dx++) {
              const sx = clamp(x + dx, 0, w - 1);
              const k = (sy * w + sx) * 4;
              rs.push(src[k]); gs.push(src[k + 1]); bs.push(src[k + 2]); as.push(src[k + 3]);
            }
          }
          rs.sort((a, b) => a - b); gs.sort((a, b) => a - b); bs.sort((a, b) => a - b);
          const mid = rs.length >> 1;
          const o = (y * w + x) * 4;
          dst[o] = rs[mid]; dst[o + 1] = gs[mid]; dst[o + 2] = bs[mid];
          if (opA) { as.sort((a, b) => a - b); dst[o + 3] = as[mid]; } else dst[o + 3] = src[o + 3];
        }
      }
      ctx.putImageData(dstImg, 0, 0);
      return out.cv;
    }

    // ------------------------------------------------------------------------
    // 7. REMAINING MATTE & CHANNEL (Set Matte, Simple Choker, Solid Composite, CC Composite, Minimax)
    // ------------------------------------------------------------------------
    if (effectId === 'ae_set_matte') {
      ctx.drawImage(srcCanvas, 0, 0, w, h);
      const img = ctx.getImageData(0, 0, w, h);
      const d = img.data;
      const ch = p.channel || 'luma';
      const inv = Boolean(p.invert);
      for (let i = 0; i < d.length; i += 4) {
        let m = ch === 'alpha' ? d[i + 3] : (ch === 'r' ? d[i] : (ch === 'g' ? d[i + 1] : (ch === 'b' ? d[i + 2] : (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]))));
        if (inv) m = 255 - m;
        d[i + 3] = Math.round((d[i + 3] * m) / 255);
      }
      ctx.putImageData(img, 0, 0);
      return out.cv;
    }

    if (effectId === 'ae_simple_choker' || effectId === 'ae_minimax') {
      const b1 = getBuf(1, w, h);
      b1.ctx.clearRect(0, 0, w, h);
      b1.ctx.drawImage(srcCanvas, 0, 0, w, h);
      const src = b1.ctx.getImageData(0, 0, w, h).data;
      const dstImg = ctx.createImageData(w, h);
      const dst = dstImg.data;
      const isChoker = effectId === 'ae_simple_choker';
      const rawR = isChoker ? Math.abs(p.chokeMatte || 0) : (p.radius || 2);
      const r = clamp(Math.round(rawR * scale), 1, 14);
      const isMin = isChoker ? (p.chokeMatte || 0) > 0 : (p.operation === 'min');
      const doColor = !isChoker && p.channel !== 'alpha';
      const doAlpha = isChoker || p.channel !== 'color';
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const o = (y * w + x) * 4;
          let br = src[o], bg = src[o + 1], bb = src[o + 2], ba = src[o + 3];
          for (let dy = -r; dy <= r; dy++) {
            const sy = clamp(y + dy, 0, h - 1);
            for (let dx = -r; dx <= r; dx++) {
              const sx = clamp(x + dx, 0, w - 1);
              const k = (sy * w + sx) * 4;
              if (doAlpha) ba = isMin ? Math.min(ba, src[k + 3]) : Math.max(ba, src[k + 3]);
              if (doColor) {
                br = isMin ? Math.min(br, src[k]) : Math.max(br, src[k]);
                bg = isMin ? Math.min(bg, src[k + 1]) : Math.max(bg, src[k + 1]);
                bb = isMin ? Math.min(bb, src[k + 2]) : Math.max(bb, src[k + 2]);
              }
            }
          }
          dst[o] = br; dst[o + 1] = bg; dst[o + 2] = bb; dst[o + 3] = ba;
        }
      }
      ctx.putImageData(dstImg, 0, 0);
      return out.cv;
    }

    if (effectId === 'ae_solid_composite') {
      ctx.save();
      ctx.globalAlpha = clamp((p.opacity ?? 100) / 100, 0, 1);
      ctx.fillStyle = p.color || '#000000';
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
      ctx.drawImage(srcCanvas, 0, 0, w, h);
      return out.cv;
    }

    if (effectId === 'ae_cc_composite') {
      ctx.drawImage(srcCanvas, 0, 0, w, h);
      const origSrc = (ctxInfo && ctxInfo.origSource) || srcCanvas;
      const modeMap = { inFront: 'source-over', behind: 'destination-over', screen: 'screen', multiply: 'multiply', lighter: 'lighter', overlay: 'overlay' };
      ctx.save();
      ctx.globalAlpha = clamp((p.opacity ?? 100) / 100, 0, 1);
      ctx.globalCompositeOperation = modeMap[p.composite] || 'source-over';
      ctx.drawImage(origSrc, 0, 0, w, h);
      ctx.restore();
      return out.cv;
    }

    // ------------------------------------------------------------------------
    // 8. PERSPECTIVE & TRANSITIONS (Drop Shadow, Linear/Radial/Gradient Wipe, Blinds, Page Turn)
    // ------------------------------------------------------------------------
    if (effectId === 'ae_drop_shadow') {
      const dist = (p.distance || 0) * scale;
      const rad = ((p.direction ?? 135) - 90) * Math.PI / 180;
      const ox = Math.cos(rad) * dist;
      const oy = Math.sin(rad) * dist;
      const soft = Math.max(0, (p.softness || 0) * scale * 0.65);
      const b1 = getBuf(1, w, h);
      b1.ctx.clearRect(0, 0, w, h);
      b1.ctx.fillStyle = p.color || '#000000';
      b1.ctx.fillRect(0, 0, w, h);
      b1.ctx.globalCompositeOperation = 'destination-in';
      b1.ctx.drawImage(srcCanvas, 0, 0, w, h);
      b1.ctx.globalCompositeOperation = 'source-over';

      ctx.save();
      ctx.globalAlpha = clamp((p.opacity ?? 65) / 100, 0, 1);
      if (soft > 0.3) ctx.filter = `blur(${soft.toFixed(1)}px)`;
      ctx.drawImage(b1.cv, ox, oy, w, h);
      ctx.filter = 'none';
      ctx.restore();
      if (!p.shadowOnly) ctx.drawImage(srcCanvas, 0, 0, w, h);
      return out.cv;
    }

    if (effectId === 'ae_linear_wipe' || effectId === 'ae_radial_wipe' || effectId === 'ae_gradient_wipe' || effectId === 'ae_venetian_blinds') {
      ctx.drawImage(srcCanvas, 0, 0, w, h);
      const comp = clamp((p.completion || 0) / 100, 0, 1);
      if (comp <= 0.001) return out.cv;
      if (comp >= 0.999) { ctx.clearRect(0, 0, w, h); return out.cv; }
      const img = ctx.getImageData(0, 0, w, h);
      const d = img.data;
      if (effectId === 'ae_linear_wipe') {
        const rad = ((p.angle ?? 90) * Math.PI) / 180;
        const dx = Math.sin(rad), dy = -Math.cos(rad);
        const fth = Math.max(1, (p.feather || 0) * scale);
        const span = Math.abs(dx) * w + Math.abs(dy) * h;
        const cut = (comp - 0.5) * span;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const proj = (x - w * 0.5) * dx + (y - h * 0.5) * dy;
            const a = clamp((proj - cut + fth * 0.5) / fth, 0, 1);
            const o = (y * w + x) * 4;
            d[o + 3] = Math.round(d[o + 3] * a);
          }
        }
      } else if (effectId === 'ae_radial_wipe') {
        const cx = (p.centerX / 100) * w, cy = (p.centerY / 100) * h;
        const sa = ((p.startAngle || 0) - 90) * Math.PI / 180;
        const fth = Math.max(0.005, ((p.feather || 0) * Math.PI) / 180);
        const mode = p.wipe || 'cw';
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            let ang = (Math.atan2(y - cy, x - cx) - sa) % (Math.PI * 2);
            if (ang < 0) ang += Math.PI * 2;
            const norm = mode === 'ccw' ? (1 - ang / (Math.PI * 2)) : (mode === 'both' ? Math.abs(ang / Math.PI - 1) : ang / (Math.PI * 2));
            const a = clamp((norm - comp + fth * 0.25) / Math.max(0.004, fth * 0.5), 0, 1);
            const o = (y * w + x) * 4;
            d[o + 3] = Math.round(d[o + 3] * a);
          }
        }
      } else if (effectId === 'ae_gradient_wipe') {
        const soft = Math.max(0.01, (p.softness || 0) / 100);
        const inv = Boolean(p.invert);
        const pat = p.pattern || 'luma';
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const o = (y * w + x) * 4;
            if (d[o + 3] === 0) continue;
            let g = 0;
            if (pat === 'radial') g = Math.hypot((x - w * 0.5) / (w * 0.5), (y - h * 0.5) / (h * 0.5)) * 0.72;
            else if (pat === 'diagonal') g = (x / w + y / h) * 0.5;
            else if (pat === 'noise') g = fbm2(x * 0.02, y * 0.02, 3);
            else g = (0.299 * d[o] + 0.587 * d[o + 1] + 0.114 * d[o + 2]) / 255;
            if (inv) g = 1 - g;
            const a = clamp((g - comp + soft * 0.5) / soft, 0, 1);
            d[o + 3] = Math.round(d[o + 3] * a);
          }
        }
      } else if (effectId === 'ae_venetian_blinds') {
        const rad = ((p.direction || 0) * Math.PI) / 180;
        const cosA = Math.cos(rad), sinA = Math.sin(rad);
        const bw = Math.max(4, (p.width || 24) * scale);
        const fth = Math.max(1, (p.feather || 0) * scale);
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const pos = (((x * cosA + y * sinA) % bw) + bw) % bw;
            const cut = comp * bw;
            const a = clamp((pos - cut + fth * 0.5) / fth, 0, 1);
            const o = (y * w + x) * 4;
            d[o + 3] = Math.round(d[o + 3] * a);
          }
        }
      }
      ctx.putImageData(img, 0, 0);
      return out.cv;
    }

    if (effectId === 'ae_page_turn') {
      const comp = clamp((p.completion || 0) / 100, 0, 1);
      const rad = ((p.foldAngle ?? -35) * Math.PI) / 180;
      const nx = Math.cos(rad), ny = Math.sin(rad);
      const span = Math.abs(nx) * w + Math.abs(ny) * h;
      const cut = (0.5 - comp) * span;
      const foldW = Math.max(12, (p.foldRadius || 60) * scale);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, w, h);
      ctx.clip();
      // Draw uncurled page side
      ctx.drawImage(srcCanvas, 0, 0, w, h);
      const img = ctx.getImageData(0, 0, w, h);
      const d = img.data;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const dist = (x - w * 0.5) * nx + (y - h * 0.5) * ny - cut;
          if (dist > 0) d[(y * w + x) * 4 + 3] = 0;
        }
      }
      ctx.putImageData(img, 0, 0);
      // Draw subtle curled back-face sheen along the fold edge
      if (comp > 0.01 && comp < 0.99) {
        ctx.save();
        ctx.translate(w * 0.5 + nx * cut, h * 0.5 + ny * cut);
        ctx.rotate(rad);
        const grad = ctx.createLinearGradient(-foldW, 0, 0, 0);
        const op = clamp((p.backOpacity ?? 85) / 100, 0, 1);
        grad.addColorStop(0, `rgba(255,255,255,0)`);
        grad.addColorStop(0.7, `rgba(235,240,248,${(op * 0.65).toFixed(2)})`);
        grad.addColorStop(1, `rgba(180,190,205,${(op * 0.9).toFixed(2)})`);
        ctx.fillStyle = grad;
        ctx.fillRect(-foldW, -Math.max(w, h), foldW, Math.max(w, h) * 2);
        ctx.restore();
      }
      ctx.restore();
      return out.cv;
    }

    // ------------------------------------------------------------------------
    // 9. TIME (Posterize Time, Time Displacement)
    // ------------------------------------------------------------------------
    if (effectId === 'ae_posterize_time') {
      // Deterministic quantized frame hold: genuinely lowers footage/video/composite FPS during
      // BOTH live playback (where <video> runs natively at 30fps+) AND scrubbing/export, while
      // refreshing immediately on seek, bucket change, resolution change, or upstream effect edit!
      const tgtFps = clamp(Number(p.frameRate ?? 12), 0.1, 60);
      const bucket = Math.floor((timeSec + 1e-6) * tgtFps);
      const tl = ctxInfo.tl || window.__chi || window.__grainrad_timeline || null;
      const clip = ctxInfo.clip || null;
      const isPlaying = Boolean(tl && tl.isPlaying);
      const isExport = Boolean(ctxInfo.isExport);
      const vidEl = (clip && clip.kind === 'video' && tl && tl.clipMediaEls) ? tl.clipMediaEls.get(clip.id) : null;
      const isSeeking = Boolean(vidEl && vidEl.seeking);

      // Build lightweight upstream signature so any upstream effect edit refreshes immediately
      let fxSig = clip ? `${clip.mediaId || clip.kind || ''}|${clip.start || 0}` : 'src';
      if (clip && Array.isArray(clip.effects)) {
        const parts = [];
        for (let i = 0; i < clip.effects.length; i++) {
          const fx = clip.effects[i];
          if (!fx || !fx.enabled) continue;
          if (fx.effectId === 'ae_posterize_time') break;
          const st = fx.effectId.startsWith('ae_')
            ? fx.effectSettings?.ae?.[fx.effectId]
            : (fx.effectId.startsWith('am_') ? fx.effectSettings?.am?.[fx.effectId] : fx.effectSettings?.[fx.effectId]);
          parts.push(fx.effectId + ':' + JSON.stringify(st || {}));
        }
        fxSig += '|' + parts.join(';');
      }

      const cacheKey = `${clipId}|pt`;
      let entry = posterizeCache.get(cacheKey);
      const sameBucket = Boolean(
        entry &&
        entry.bucket === bucket &&
        entry.w === w &&
        entry.h === h &&
        Math.abs(entry.fps - tgtFps) < 1e-4 &&
        entry.fxSig === fxSig
      );
      const needsRefresh =
        !sameBucket ||
        (entry.wasSeeking && !isSeeking) ||
        (!isPlaying && !isExport && (Math.abs(timeSec - entry.lastTimeSec) < 1e-5 || timeSec < entry.captureTime - 1e-4)) ||
        (isPlaying && timeSec < entry.captureTime - 0.05);

      if (needsRefresh) {
        if (!entry) {
          if (posterizeCache.size >= 64) {
            const oldestKey = posterizeCache.keys().next().value;
            if (oldestKey !== undefined) posterizeCache.delete(oldestKey);
          }
          const cv = document.createElement('canvas');
          entry = {
            cv,
            ctx: cv.getContext('2d', { alpha: true }),
            bucket: -999999,
            w: 0,
            h: 0,
            fps: 0,
            fxSig: '',
            captureTime: -1,
            lastTimeSec: -1,
            wasSeeking: false,
          };
          posterizeCache.set(cacheKey, entry);
        }
        if (entry.cv.width !== w || entry.cv.height !== h) {
          entry.cv.width = w;
          entry.cv.height = h;
        }
        entry.ctx.setTransform(1, 0, 0, 1, 0, 0);
        entry.ctx.globalAlpha = 1;
        entry.ctx.globalCompositeOperation = 'source-over';
        entry.ctx.clearRect(0, 0, w, h);
        entry.ctx.drawImage(srcCanvas, 0, 0, w, h);
        entry.bucket = bucket;
        entry.w = w;
        entry.h = h;
        entry.fps = tgtFps;
        entry.fxSig = fxSig;
        entry.captureTime = timeSec;
        entry.wasSeeking = isSeeking;
      }
      entry.lastTimeSec = timeSec;
      ctx.drawImage(entry.cv, 0, 0, w, h);
      return out.cv;
    }

    if (effectId === 'ae_time_displacement') {
      const key = `${clipId}|tdisp`;
      let hist = echoCache.get(key);
      if (!hist) { hist = []; echoCache.set(key, hist); }
      const snap = document.createElement('canvas');
      snap.width = w; snap.height = h;
      snap.getContext('2d').drawImage(srcCanvas, 0, 0, w, h);
      const last = hist[hist.length - 1];
      if (!last || Math.abs(last.t - timeSec) > 0.005) {
        hist.push({ t: timeSec, cv: snap });
        const maxKeep = Math.max(4, Math.min(32, Math.round(p.maxDisp || 12)));
        while (hist.length > maxKeep) hist.shift();
      }
      const bands = Math.max(1, Math.round(p.waveFreq || 3));
      const horiz = p.direction === 'h';
      const n = hist.length;
      const slices = Math.min(n * bands, 36);
      for (let i = 0; i < slices; i++) {
        const f = i / slices;
        const wave = 0.5 + 0.5 * Math.sin(f * Math.PI * 2 * bands);
        const hi = clamp(Math.floor(wave * (n - 1)), 0, n - 1);
        if (horiz) {
          const x0 = Math.floor(f * w), sw = Math.ceil(w / slices) + 1;
          ctx.drawImage(hist[hi].cv, x0, 0, sw, h, x0, 0, sw, h);
        } else {
          const y0 = Math.floor(f * h), sh = Math.ceil(h / slices) + 1;
          ctx.drawImage(hist[hi].cv, 0, y0, w, sh, 0, y0, w, sh);
        }
      }
      return out.cv;
    }

    // ------------------------------------------------------------------------
    // 10. SIMULATION & UTILITY (Particle World, Shatter, Numbers)
    // ------------------------------------------------------------------------
    if (effectId === 'ae_particle_world') {
      ctx.drawImage(srcCanvas, 0, 0, w, h);
      const cx = (p.centerX / 100) * w, cy = (p.centerY / 100) * h;
      const rate = clamp(Math.round(p.birthRate || 35), 1, 150);
      const life = Math.max(0.2, p.longevity || 2);
      const vel = (p.velocity || 45) * scale * 2.5;
      const grav = (p.gravity || 30) * scale * 4.0;
      const sz = Math.max(1, (p.size || 6) * scale);
      const [br, bg, bb] = hexToRgb(p.birthColor || '#ffffff');
      const [dr, dg, db] = hexToRgb(p.deathColor || '#5ba8ff');
      const total = Math.min(350, Math.round(rate * life));
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < total; i++) {
        const birthT = (i / rate) % life;
        const age = ((timeSec + birthT) % life);
        const u = age / life;
        const ang = hash2(i, 13) * Math.PI * 2;
        const spd = (0.3 + hash2(i, 47) * 0.9) * vel;
        const px = cx + Math.cos(ang) * spd * age;
        const py = cy + Math.sin(ang) * spd * age + 0.5 * grav * age * age;
        const r = Math.round(lerp(br, dr, u)), g = Math.round(lerp(bg, dg, u)), b = Math.round(lerp(bb, db, u));
        const a = Math.sin(u * Math.PI);
        const curSz = sz * (1 - u * 0.55);
        ctx.fillStyle = `rgba(${r},${g},${b},${a.toFixed(2)})`;
        ctx.strokeStyle = `rgba(${r},${g},${b},${a.toFixed(2)})`;
        if (p.particleType === 'line') {
          ctx.lineWidth = Math.max(1, curSz * 0.3);
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - Math.cos(ang) * curSz * 2, py - Math.sin(ang) * curSz * 2); ctx.stroke();
        } else if (p.particleType === 'star') {
          ctx.beginPath();
          ctx.moveTo(px - curSz, py); ctx.lineTo(px + curSz, py);
          ctx.moveTo(px, py - curSz); ctx.lineTo(px, py + curSz);
          ctx.lineWidth = Math.max(1, curSz * 0.35);
          ctx.stroke();
        } else {
          ctx.beginPath(); ctx.arc(px, py, Math.max(0.8, curSz), 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();
      return out.cv;
    }

    if (effectId === 'ae_shatter') {
      const reps = clamp(Math.round(p.repetitions || 8), 3, 24);
      const fx = (p.centerX / 100) * w, fy = (p.centerY / 100) * h;
      const fRad = Math.max(10, ((p.radius || 45) / 100) * Math.hypot(w, h));
      const str = (p.strength || 40) * scale * 1.4;
      const grav = (p.gravity || 45) * scale * 1.2;
      const tumb = ((p.rotation || 40) * Math.PI) / 180;
      const t = Math.max(0, timeSec);
      const cw = w / reps, ch = h / reps;
      for (let gy = 0; gy < reps; gy++) {
        for (let gx = 0; gx < reps; gx++) {
          const sx = gx * cw, sy = gy * ch;
          const cx = sx + cw * 0.5, cy = sy + ch * 0.5;
          const dist = Math.hypot(cx - fx, cy - fy);
          const hit = clamp(1 - dist / fRad, 0, 1);
          const dirX = dist > 1 ? (cx - fx) / dist : (hash2(gx, gy) - 0.5);
          const dirY = dist > 1 ? (cy - fy) / dist : (hash2(gy, gx) - 0.5);
          const prog = hit * (0.4 + t * 0.9);
          const ox = dirX * str * prog * (0.6 + hash2(gx, gy + 7) * 0.8);
          const oy = dirY * str * prog * (0.6 + hash2(gx + 3, gy) * 0.8) + 0.5 * grav * prog * prog;
          const ang = (hash2(gx + 19, gy + 23) - 0.5) * 2 * tumb * prog;
          const sc = clamp(1 + hit * 0.25 * prog, 0.2, 2.5);
          ctx.save();
          ctx.translate(cx + ox, cy + oy);
          ctx.rotate(ang);
          ctx.scale(sc, sc);
          ctx.drawImage(srcCanvas, sx, sy, cw, ch, -cw * 0.5, -ch * 0.5, cw, ch);
          ctx.restore();
        }
      }
      return out.cv;
    }

    if (effectId === 'ae_numbers') {
      if (p.composite !== false) ctx.drawImage(srcCanvas, 0, 0, w, h);
      const dec = clamp(Math.round(p.decimals || 0), 0, 4);
      let val = Number(p.value || 0);
      if (p.randomValues) {
        const tick = Math.floor(timeSec * 30);
        const r = Math.abs(Math.sin(tick * 127.1 + 311.7) * 43758.5453) % 1;
        val = val === 0 ? (r * 30000) : (r * val);
      }
      const fmt = p.format || 'number';
      let txt = '';
      if (fmt === 'tc30' || fmt === 'tc25' || fmt === 'tc24' || fmt === 'timecode') {
        const baseFps = fmt === 'tc25' ? 25 : (fmt === 'tc24' ? 24 : 30);
        const s = Math.max(0, timeSec + val * 0.01);
        const totF = Math.floor(s * baseFps);
        const ff = totF % baseFps;
        const ss = Math.floor(totF / baseFps) % 60;
        const mm = Math.floor(totF / (baseFps * 60)) % 60;
        const hh = Math.floor(totF / (baseFps * 3600));
        txt = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}:${String(ff).padStart(2, '0')}`;
      } else if (fmt === 'time') {
        const dt = p.currentTimeDate ? new Date() : new Date(Date.UTC(1995, 0, 1) + Math.round((timeSec + val) * 1000));
        txt = `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}:${String(dt.getSeconds()).padStart(2, '0')}`;
      } else if (fmt === 'dateNum' || fmt === 'dateShort' || fmt === 'dateLong') {
        const dt = p.currentTimeDate ? new Date() : new Date(Date.UTC(1995, 0, 1) + Math.round(val) * 86400000);
        const monthsShort = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const monthsLong = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
        if (fmt === 'dateNum') txt = `${dt.getUTCMonth() + 1}/${dt.getUTCDate()}/${String(dt.getUTCFullYear()).slice(-2)}`;
        else if (fmt === 'dateShort') txt = `${monthsShort[dt.getUTCMonth()]} ${dt.getUTCDate()}, ${dt.getUTCFullYear()}`;
        else txt = `${monthsLong[dt.getUTCMonth()]} ${dt.getUTCDate()}, ${dt.getUTCFullYear()}`;
      } else if (fmt === 'hex') {
        txt = '0x' + Math.max(0, Math.round(Math.abs(val))).toString(16).toUpperCase().padStart(4, '0');
      } else if (fmt === 'percent') {
        txt = `${val.toFixed(dec)}%`;
      } else if (fmt === 'numberLeading') {
        const sign = val < 0 ? '-' : '';
        const absStr = Math.abs(val).toFixed(dec);
        const [intPart, fracPart] = absStr.split('.');
        txt = sign + intPart.padStart(5, '0') + (fracPart !== undefined ? '.' + fracPart : '');
      } else {
        txt = val.toFixed(dec);
      }

      const fSz = Math.max(10, Math.round((p.fontSize || 64) * scale));
      const trk = Number(p.tracking || 0) * scale;
      const mono = !p.proportionalSpacing;
      ctx.save();
      ctx.font = `600 ${fSz}px ${mono ? '"Geist Mono", monospace' : '"Geist", sans-serif'}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const cx = (p.posX / 100) * w, cy = (p.posY / 100) * h;
      const chars = Array.from(txt);
      const cellW = mono ? Math.max(fSz * 0.62, ctx.measureText('0').width) : 0;
      const widths = chars.map((ch) => (mono ? cellW : ctx.measureText(ch).width));
      const totW = widths.reduce((a, b) => a + b, 0) + Math.max(0, chars.length - 1) * trk;
      const drawChars = (isStroke) => {
        let x = cx - totW / 2;
        for (let i = 0; i < chars.length; i++) {
          const gx = x + widths[i] / 2;
          if (isStroke) {
            ctx.lineJoin = 'round';
            ctx.lineWidth = Math.max(0.5, (p.strokeWidth ?? 2) * scale * 2);
            ctx.strokeStyle = p.strokeColor || '#000000';
            ctx.strokeText(chars[i], gx, cy);
          } else {
            ctx.fillStyle = p.color || '#ffffff';
            ctx.fillText(chars[i], gx, cy);
          }
          x += widths[i] + trk;
        }
      };
      const dm = p.displayMode || 'fillOnly';
      if (dm === 'strokeOnly') drawChars(true);
      else if (dm === 'fillOverStroke') { drawChars(true); drawChars(false); }
      else if (dm === 'strokeOverFill') { drawChars(false); drawChars(true); }
      else drawChars(false);
      ctx.restore();
      return out.cv;
    }

    if (effectId === 'ae_timecode') {
      if (p.composite !== false) ctx.drawImage(srcCanvas, 0, 0, w, h);
      const tlRef = window.__chi || window.__grainrad_timeline;
      const compFps = Math.max(1, tlRef?.comp?.fps || 30);
      const fps = p.timeSource === 'custom' ? Math.max(1, Math.round(p.timeUnits || 30)) : compFps;
      const srcTime = p.timeSource === 'layer' ? Math.max(0, ctxInfo.localT ?? timeSec) : Math.max(0, timeSec);
      const totalF = Math.max(0, Math.floor(srcTime * fps + 1e-4) + Math.round(p.startingFrame || 0));
      const fmt = p.displayFormat || 'smpte';
      let txt;
      if (fmt === 'frames') {
        txt = String(totalF).padStart(5, '0');
      } else if (fmt === 'feet35' || fmt === 'feet16') {
        const fpf = fmt === 'feet16' ? 40 : 16;
        const feet = Math.floor(totalF / fpf);
        const rem = totalF % fpf;
        txt = `${String(feet).padStart(4, '0')}+${String(rem).padStart(2, '0')}`;
      } else {
        const sep = p.dropFrame ? ';' : ':';
        const ff = totalF % fps;
        const ss = Math.floor(totalF / fps) % 60;
        const mm = Math.floor(totalF / (fps * 60)) % 60;
        const hh = Math.floor(totalF / (fps * 3600));
        txt = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}${sep}${String(ff).padStart(2, '0')}`;
      }
      const fSz = Math.max(10, Math.round((p.fontSize || 42) * scale));
      const cx = (p.posX / 100) * w, cy = (p.posY / 100) * h;
      ctx.save();
      ctx.font = `600 ${fSz}px "Geist Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (p.showBox !== false) {
        const tw = ctx.measureText(txt).width;
        const padX = fSz * 0.42, padY = fSz * 0.24;
        ctx.save();
        ctx.globalAlpha = clamp((p.boxOpacity ?? 75) / 100, 0, 1);
        ctx.fillStyle = p.boxColor || '#000000';
        ctx.fillRect(cx - tw / 2 - padX, cy - fSz * 0.5 - padY, tw + padX * 2, fSz + padY * 2);
        ctx.restore();
      }
      ctx.fillStyle = p.color || '#ffffff';
      ctx.fillText(txt, cx, cy);
      ctx.restore();
      return out.cv;
    }

    ctx.drawImage(srcCanvas, 0, 0, w, h);
    return out.cv;
  }

  window.__chiAeEffects = {
    CATEGORIES,
    EFFECTS,
    getEffectMeta: (id) => EFFECT_MAP.get(id) || null,
    getDefaults: (id) => ({ ...(EFFECT_MAP.get(id)?.defaults || {}) }),
    isAnimated: (id) => Boolean(EFFECT_MAP.get(id)?.animated),
    clearPosterizeCache: () => { posterizeCache.clear(); },
    render,
  };

  // ==========================================================================
  // FULL AE BLEND MODES ENGINE (29 Standard After Effects Blend Modes)
  // Native Canvas2D fast-path + exact custom pixel-blend fallback for modes
  // Canvas2D lacks (Dissolve, Linear Burn, Darker/Lighter Color, Vivid/Linear/
  // Pin Light, Hard Mix, Subtract, Divide, Stencil Alpha, Silhouette Alpha).
  // ==========================================================================
  if (!window.__chiBlendModes) {
    const MODES = [
      { value: 'source-over', label: 'Normal', group: 'Normal', native: true },
      { value: 'dissolve', label: 'Dissolve', group: 'Normal', native: false },

      { value: 'darken', label: 'Darken', group: 'Darken', native: true },
      { value: 'multiply', label: 'Multiply', group: 'Darken', native: true },
      { value: 'color-burn', label: 'Color Burn', group: 'Darken', native: true },
      { value: 'linear-burn', label: 'Linear Burn', group: 'Darken', native: false },
      { value: 'darker-color', label: 'Darker Color', group: 'Darken', native: false },

      { value: 'lighten', label: 'Lighten', group: 'Lighten', native: true },
      { value: 'screen', label: 'Screen', group: 'Lighten', native: true },
      { value: 'color-dodge', label: 'Color Dodge', group: 'Lighten', native: true },
      { value: 'lighter', label: 'Linear Dodge (Add)', group: 'Lighten', native: true },
      { value: 'lighter-color', label: 'Lighter Color', group: 'Lighten', native: false },

      { value: 'overlay', label: 'Overlay', group: 'Contrast', native: true },
      { value: 'soft-light', label: 'Soft Light', group: 'Contrast', native: true },
      { value: 'hard-light', label: 'Hard Light', group: 'Contrast', native: true },
      { value: 'vivid-light', label: 'Vivid Light', group: 'Contrast', native: false },
      { value: 'linear-light', label: 'Linear Light', group: 'Contrast', native: false },
      { value: 'pin-light', label: 'Pin Light', group: 'Contrast', native: false },
      { value: 'hard-mix', label: 'Hard Mix', group: 'Contrast', native: false },

      { value: 'difference', label: 'Difference', group: 'Comparative', native: true },
      { value: 'exclusion', label: 'Exclusion', group: 'Comparative', native: true },
      { value: 'subtract', label: 'Subtract', group: 'Comparative', native: false },
      { value: 'divide', label: 'Divide', group: 'Comparative', native: false },

      { value: 'hue', label: 'Hue', group: 'Component', native: true },
      { value: 'saturation', label: 'Saturation', group: 'Component', native: true },
      { value: 'color', label: 'Color', group: 'Component', native: true },
      { value: 'luminosity', label: 'Luminosity', group: 'Component', native: true },

      { value: 'stencil-alpha', label: 'Stencil Alpha', group: 'Alpha', native: true },
      { value: 'silhouette-alpha', label: 'Silhouette Alpha', group: 'Alpha', native: true },
    ];

    const NATIVE_MAP = {
      'normal': 'source-over',
      'source-over': 'source-over',
      'darken': 'darken',
      'multiply': 'multiply',
      'color-burn': 'color-burn',
      'lighten': 'lighten',
      'screen': 'screen',
      'color-dodge': 'color-dodge',
      'add': 'lighter',
      'lighter': 'lighter',
      'linear-dodge': 'lighter',
      'overlay': 'overlay',
      'soft-light': 'soft-light',
      'hard-light': 'hard-light',
      'difference': 'difference',
      'exclusion': 'exclusion',
      'hue': 'hue',
      'saturation': 'saturation',
      'color': 'color',
      'luminosity': 'luminosity',
      'stencil-alpha': 'destination-in',
      'silhouette-alpha': 'destination-out',
    };

    const getCanvasOp = (mode) => {
      const k = String(mode || 'source-over');
      return Object.prototype.hasOwnProperty.call(NATIVE_MAP, k) ? NATIVE_MAP[k] : null;
    };

    const isNative = (mode) => getCanvasOp(mode) !== null;

    const needsCustom = (mode, alpha = 1) => {
      const k = String(mode || 'source-over');
      if (k === 'stencil-alpha' && alpha < 0.999) return true;
      return getCanvasOp(k) === null;
    };

    let _bmSrcCv = null, _bmSrcCtx = null;
    function getBmScratch(w, h) {
      if (!_bmSrcCv) {
        _bmSrcCv = document.createElement('canvas');
        _bmSrcCtx = _bmSrcCv.getContext('2d', { willReadFrequently: true });
      }
      if (_bmSrcCv.width !== w || _bmSrcCv.height !== h) {
        _bmSrcCv.width = w;
        _bmSrcCv.height = h;
      }
      return { cv: _bmSrcCv, ctx: _bmSrcCtx };
    }

    function blendChannel(mode, cb, cs) {
      switch (mode) {
        case 'linear-burn':
          return Math.max(0, cb + cs - 1);
        case 'vivid-light':
          if (cs <= 0.5) {
            const c2 = 2 * cs;
            return c2 <= 1e-5 ? 0 : Math.max(0, 1 - (1 - cb) / c2);
          } else {
            const c2 = 2 * (cs - 0.5);
            return c2 >= 0.99999 ? 1 : Math.min(1, cb / (1 - c2));
          }
        case 'linear-light':
          return clamp(cb + 2 * cs - 1, 0, 1);
        case 'pin-light':
          return cs <= 0.5 ? Math.min(cb, 2 * cs) : Math.max(cb, 2 * cs - 1);
        case 'hard-mix':
          return (cb + cs) >= 1 ? 1 : 0;
        case 'subtract':
          return Math.max(0, cb - cs);
        case 'divide':
          return cs <= 1e-5 ? 1 : Math.min(1, cb / cs);
        default:
          return cs;
      }
    }

    function composite(dstCtx, srcCanvas, mode = 'source-over', alpha = 1, w, h, drawFn = null) {
      if (!dstCtx) return;
      const op = getCanvasOp(mode);
      const a = clamp(Number(alpha ?? 1), 0, 1);
      if (a <= 0 && mode !== 'stencil-alpha') return;
      const dw = w || dstCtx.canvas.width;
      const dh = h || dstCtx.canvas.height;

      // Fast native Canvas2D composite path
      if (op && !(mode === 'stencil-alpha' && a < 0.999)) {
        dstCtx.save();
        dstCtx.globalCompositeOperation = op;
        dstCtx.globalAlpha = a;
        if (typeof drawFn === 'function') {
          drawFn(dstCtx);
        } else if (srcCanvas) {
          dstCtx.drawImage(srcCanvas, 0, 0, dw, dh);
        }
        dstCtx.restore();
        return;
      }

      // Custom pixel-blend path (exact AE Porter-Duff alpha compositing!)
      const cw = dstCtx.canvas.width;
      const ch = dstCtx.canvas.height;
      if (cw <= 0 || ch <= 0) return;

      const scratch = getBmScratch(cw, ch);
      const sCtx = scratch.ctx;
      sCtx.save();
      sCtx.setTransform(1, 0, 0, 1, 0, 0);
      sCtx.globalCompositeOperation = 'source-over';
      sCtx.globalAlpha = 1;
      sCtx.clearRect(0, 0, cw, ch);
      if (typeof drawFn === 'function') {
        drawFn(sCtx);
      } else if (srcCanvas) {
        sCtx.drawImage(srcCanvas, 0, 0, dw, dh);
      }
      sCtx.restore();

      const dstImg = dstCtx.getImageData(0, 0, cw, ch);
      const srcImg = sCtx.getImageData(0, 0, cw, ch);
      const dd = dstImg.data;
      const sd = srcImg.data;
      const m = String(mode);

      if (m === 'stencil-alpha') {
        // Stencil Alpha with partial opacity: lerp destination alpha between original and (dstA * srcA)
        for (let i = 0; i < dd.length; i += 4) {
          const sa = sd[i + 3] / 255;
          const keep = lerp(1, sa, a);
          dd[i + 3] = Math.round(dd[i + 3] * keep);
        }
      } else if (m === 'dissolve') {
        for (let y = 0; y < ch; y++) {
          for (let x = 0; x < cw; x++) {
            const i = (y * cw + x) * 4;
            const sa = (sd[i + 3] / 255) * a;
            if (sa <= 0) continue;
            if (sa >= 0.999 || hash2(x, y) < sa) {
              dd[i] = sd[i];
              dd[i + 1] = sd[i + 1];
              dd[i + 2] = sd[i + 2];
              dd[i + 3] = 255;
            }
          }
        }
      } else if (m === 'darker-color' || m === 'lighter-color') {
        const pickDark = (m === 'darker-color');
        for (let i = 0; i < dd.length; i += 4) {
          const sa = (sd[i + 3] / 255) * a;
          if (sa <= 0) continue;
          const da = dd[i + 3] / 255;
          const sr = sd[i] / 255, sg = sd[i + 1] / 255, sb = sd[i + 2] / 255;
          const dr = dd[i] / 255, dg = dd[i + 1] / 255, db = dd[i + 2] / 255;
          const sLum = 0.299 * sr + 0.587 * sg + 0.114 * sb;
          const dLum = 0.299 * dr + 0.587 * dg + 0.114 * db;
          const useSrc = pickDark ? (sLum < dLum) : (sLum > dLum);
          const br = useSrc ? sr : dr;
          const bg = useSrc ? sg : dg;
          const bb = useSrc ? sb : db;
          const outA = sa + da * (1 - sa);
          if (outA > 1e-5) {
            const wSrc = sa * (1 - da);
            const wDst = da * (1 - sa);
            const wBoth = sa * da;
            const invA = 1 / outA;
            dd[i] = clamp(Math.round((wSrc * sr + wDst * dr + wBoth * br) * invA * 255), 0, 255);
            dd[i + 1] = clamp(Math.round((wSrc * sg + wDst * dg + wBoth * bg) * invA * 255), 0, 255);
            dd[i + 2] = clamp(Math.round((wSrc * sb + wDst * db + wBoth * bb) * invA * 255), 0, 255);
            dd[i + 3] = clamp(Math.round(outA * 255), 0, 255);
          }
        }
      } else {
        for (let i = 0; i < dd.length; i += 4) {
          const sa = (sd[i + 3] / 255) * a;
          if (sa <= 0) continue;
          const da = dd[i + 3] / 255;
          const sr = sd[i] / 255, sg = sd[i + 1] / 255, sb = sd[i + 2] / 255;
          const dr = dd[i] / 255, dg = dd[i + 1] / 255, db = dd[i + 2] / 255;
          const br = blendChannel(m, dr, sr);
          const bg = blendChannel(m, dg, sg);
          const bb = blendChannel(m, db, sb);
          const outA = sa + da * (1 - sa);
          if (outA > 1e-5) {
            const wSrc = sa * (1 - da);
            const wDst = da * (1 - sa);
            const wBoth = sa * da;
            const invA = 1 / outA;
            dd[i] = clamp(Math.round((wSrc * sr + wDst * dr + wBoth * br) * invA * 255), 0, 255);
            dd[i + 1] = clamp(Math.round((wSrc * sg + wDst * dg + wBoth * bg) * invA * 255), 0, 255);
            dd[i + 2] = clamp(Math.round((wSrc * sb + wDst * db + wBoth * bb) * invA * 255), 0, 255);
            dd[i + 3] = clamp(Math.round(outA * 255), 0, 255);
          }
        }
      }

      dstCtx.save();
      dstCtx.setTransform(1, 0, 0, 1, 0, 0);
      dstCtx.putImageData(dstImg, 0, 0);
      dstCtx.restore();
    }

    window.__chiBlendModes = {
      MODES,
      LIST: MODES,
      isNative,
      getCanvasOp,
      needsCustom,
      composite,
    };
  }
})();
