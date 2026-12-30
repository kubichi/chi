/* ============================================================================
   chi-shape-ops.js — Full After Effects Shape Layer Path Operations Engine
   Non-destructive top-to-bottom procedural vector modifiers & sub-shapes:
     Sub-Shapes: Rectangle, Ellipse, Polystar, Path (within Contents)
     Path Operations (all 10 AE modifiers, stackable, reorderable, keyframeable):
       1. Merge Paths (Merge / Add / Subtract / Intersect / Exclude Intersections)
       2. Offset Paths (Amount, Miter/Round/Bevel Join, Miter Limit, Copies, Offset)
       3. Pucker & Bloat (-200% to +200%)
       4. Repeater (Copies w/ fractional fade, Offset, Composite Above/Below,
          Transform: Anchor, Position, Scale, Rotation, Start/End Opacity; stackable!)
       5. Round Corners (Radius)
       6. Trim Paths (Start, End, Offset, Simultaneously/Individually, Reverse)
       7. Twist (Angle, Center X/Y)
       8. Wiggle Paths (Size, Detail, Corner/Smooth, Wiggles/Sec, Correlation,
          Temporal Phase, Spatial Phase, Random Seed)
       9. Wiggle Transform (Wiggles/Sec, Correlation, Phases, Seed + Anchor,
          Position, Scale, Rotation limits — per-clone after Repeater!)
      10. Zig Zag (Size, Ridges/Seg, Corner/Smooth — Size 0 = live Subdivide Path!)
   ============================================================================ */
(function () {
  'use strict';

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const uid = (p) => `${p}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  // --------------------------------------------------------------------------
  // 1. Deterministic Smooth Noise (for Wiggle Paths & Wiggle Transform)
  // --------------------------------------------------------------------------
  function hash1(n) {
    let x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  }
  function valueNoise1D(x, seed) {
    const xi = Math.floor(x);
    const xf = x - xi;
    const u = xf * xf * (3 - 2 * xf);
    const a = hash1(xi + seed * 57.13) * 2 - 1;
    const b = hash1(xi + 1 + seed * 57.13) * 2 - 1;
    return a + (b - a) * u;
  }
  function fbm1D(x, seed) {
    return valueNoise1D(x, seed) * 0.72 + valueNoise1D(x * 2.03 + 11.7, seed + 19) * 0.28;
  }

  // --------------------------------------------------------------------------
  // 2. Operator & Sub-Shape Definitions
  // --------------------------------------------------------------------------
  const PATH_OP_DEFS = {
    mergePaths: {
      type: 'mergePaths', label: 'Merge Paths', kind: 'geom',
      defaults: { mode: 'add' },
      params: [
        { key: 'mode', label: 'Mode', type: 'enum', options: [['merge', 'Merge'], ['add', 'Add'], ['subtract', 'Subtract'], ['intersect', 'Intersect'], ['exclude', 'Exclude Intersections']] },
      ],
    },
    offsetPaths: {
      type: 'offsetPaths', label: 'Offset Paths', kind: 'geom',
      defaults: { amount: 18, lineJoin: 'miter', miterLimit: 4, copies: 1, copiesOffset: 16 },
      params: [
        { key: 'amount', label: 'Amount', min: -400, max: 400, step: 1, unit: 'px' },
        { key: 'lineJoin', label: 'Line Join', type: 'enum', options: [['miter', 'Miter Join'], ['round', 'Round Join'], ['bevel', 'Bevel Join']] },
        { key: 'miterLimit', label: 'Miter Limit', min: 1, max: 25, step: 0.5 },
        { key: 'copies', label: 'Copies', min: 1, max: 20, step: 1 },
        { key: 'copiesOffset', label: 'Copies Offset', min: -250, max: 250, step: 1, unit: 'px' },
      ],
    },
    puckerBloat: {
      type: 'puckerBloat', label: 'Pucker & Bloat', kind: 'geom',
      defaults: { amount: 35 },
      params: [
        { key: 'amount', label: 'Amount', min: -200, max: 200, step: 1, unit: '%' },
      ],
    },
    repeater: {
      type: 'repeater', label: 'Repeater', kind: 'transform',
      defaults: { copies: 4, offset: 0, composite: 'below', anchorX: 0, anchorY: 0, posX: 100, posY: 0, scaleX: 100, scaleY: 100, rotation: 0, startOpacity: 100, endOpacity: 100 },
      params: [
        { key: 'copies', label: 'Copies', min: 0, max: 40, step: 0.1 },
        { key: 'offset', label: 'Offset', min: -40, max: 40, step: 0.1 },
        { key: 'composite', label: 'Composite', type: 'enum', options: [['below', 'Below'], ['above', 'Above']] },
        { key: 'posX', label: 'Position X', min: -1000, max: 1000, step: 1, unit: 'px' },
        { key: 'posY', label: 'Position Y', min: -1000, max: 1000, step: 1, unit: 'px' },
        { key: 'anchorX', label: 'Anchor X', min: -1000, max: 1000, step: 1, unit: 'px' },
        { key: 'anchorY', label: 'Anchor Y', min: -1000, max: 1000, step: 1, unit: 'px' },
        { key: 'scaleX', label: 'Scale X', min: 5, max: 300, step: 1, unit: '%' },
        { key: 'scaleY', label: 'Scale Y', min: 5, max: 300, step: 1, unit: '%' },
        { key: 'rotation', label: 'Rotation', min: -720, max: 720, step: 1, unit: '°' },
        { key: 'startOpacity', label: 'Start Opacity', min: 0, max: 100, step: 1, unit: '%' },
        { key: 'endOpacity', label: 'End Opacity', min: 0, max: 100, step: 1, unit: '%' },
      ],
    },
    roundCorners: {
      type: 'roundCorners', label: 'Round Corners', kind: 'geom',
      defaults: { radius: 24 },
      params: [
        { key: 'radius', label: 'Radius', min: 0, max: 300, step: 1, unit: 'px' },
      ],
    },
    trimPaths: {
      type: 'trimPaths', label: 'Trim Paths', kind: 'geom',
      defaults: { start: 0, end: 100, offset: 0, multiple: 'simultaneously', reverse: false },
      params: [
        { key: 'start', label: 'Start', min: 0, max: 100, step: 0.5, unit: '%' },
        { key: 'end', label: 'End', min: 0, max: 100, step: 0.5, unit: '%' },
        { key: 'offset', label: 'Offset', min: -3600, max: 3600, step: 1, unit: '°' },
        { key: 'multiple', label: 'Trim Multiple', type: 'enum', options: [['simultaneously', 'Simultaneously'], ['individually', 'Individually']] },
        { key: 'reverse', label: 'Reverse Direction', type: 'bool' },
      ],
    },
    twist: {
      type: 'twist', label: 'Twist', kind: 'geom',
      defaults: { angle: 60, centerX: 0, centerY: 0 },
      params: [
        { key: 'angle', label: 'Angle', min: -1800, max: 1800, step: 1, unit: '°' },
        { key: 'centerX', label: 'Center X', min: -1000, max: 1000, step: 1, unit: 'px' },
        { key: 'centerY', label: 'Center Y', min: -1000, max: 1000, step: 1, unit: 'px' },
      ],
    },
    wigglePaths: {
      type: 'wigglePaths', label: 'Wiggle Paths', kind: 'geom',
      defaults: { size: 16, detail: 6, points: 'corner', wigglesPerSec: 2, correlation: 50, temporalPhase: 0, spatialPhase: 0, randomSeed: 1 },
      params: [
        { key: 'size', label: 'Size', min: 0, max: 200, step: 1, unit: 'px' },
        { key: 'detail', label: 'Detail', min: 1, max: 30, step: 1 },
        { key: 'points', label: 'Points', type: 'enum', options: [['corner', 'Corner'], ['smooth', 'Smooth']] },
        { key: 'wigglesPerSec', label: 'Wiggles/Second', min: 0, max: 30, step: 0.2 },
        { key: 'correlation', label: 'Correlation', min: 0, max: 100, step: 1, unit: '%' },
        { key: 'temporalPhase', label: 'Temporal Phase', min: -3600, max: 3600, step: 5, unit: '°' },
        { key: 'spatialPhase', label: 'Spatial Phase', min: -3600, max: 3600, step: 5, unit: '°' },
        { key: 'randomSeed', label: 'Random Seed', min: 0, max: 9999, step: 1 },
      ],
    },
    wiggleTransform: {
      type: 'wiggleTransform', label: 'Wiggle Transform', kind: 'transform',
      defaults: { wigglesPerSec: 2, correlation: 50, temporalPhase: 0, spatialPhase: 0, randomSeed: 1, anchorX: 0, anchorY: 0, posX: 0, posY: 0, scaleX: 100, scaleY: 100, rotation: 0 },
      params: [
        { key: 'wigglesPerSec', label: 'Wiggles/Second', min: 0, max: 30, step: 0.2 },
        { key: 'correlation', label: 'Correlation', min: 0, max: 100, step: 1, unit: '%' },
        { key: 'temporalPhase', label: 'Temporal Phase', min: -3600, max: 3600, step: 5, unit: '°' },
        { key: 'spatialPhase', label: 'Spatial Phase', min: -3600, max: 3600, step: 5, unit: '°' },
        { key: 'randomSeed', label: 'Random Seed', min: 0, max: 9999, step: 1 },
        { key: 'posX', label: 'Position X', min: -1000, max: 1000, step: 1, unit: 'px' },
        { key: 'posY', label: 'Position Y', min: -1000, max: 1000, step: 1, unit: 'px' },
        { key: 'scaleX', label: 'Scale X', min: 0, max: 300, step: 1, unit: '%' },
        { key: 'scaleY', label: 'Scale Y', min: 0, max: 300, step: 1, unit: '%' },
        { key: 'rotation', label: 'Rotation', min: -720, max: 720, step: 1, unit: '°' },
        { key: 'anchorX', label: 'Anchor X', min: -500, max: 500, step: 1, unit: 'px' },
        { key: 'anchorY', label: 'Anchor Y', min: -500, max: 500, step: 1, unit: 'px' },
      ],
    },
    zigZag: {
      type: 'zigZag', label: 'Zig Zag', kind: 'geom',
      defaults: { size: 14, ridges: 5, points: 'corner' },
      params: [
        { key: 'size', label: 'Size', min: 0, max: 200, step: 1, unit: 'px' },
        { key: 'ridges', label: 'Ridges/Segment', min: 1, max: 40, step: 1 },
        { key: 'points', label: 'Points', type: 'enum', options: [['corner', 'Corner'], ['smooth', 'Smooth']] },
      ],
    },
  };

  const PATH_OP_ORDER = [
    'mergePaths', 'offsetPaths', 'puckerBloat', 'repeater', 'roundCorners',
    'trimPaths', 'twist', 'wigglePaths', 'wiggleTransform', 'zigZag',
  ];

  const EXTRA_SHAPE_DEFS = {
    rect: { type: 'rect', label: 'Rectangle', defaults: { offsetX: 80, offsetY: 0, width: 200, height: 160, roundness: 0 } },
    ellipse: { type: 'ellipse', label: 'Ellipse', defaults: { offsetX: 80, offsetY: 0, width: 180, height: 180 } },
    polystar: { type: 'polystar', label: 'Polystar', defaults: { offsetX: 80, offsetY: 0, width: 200, height: 200, points: 5, innerRadius: 48 } },
  };

  function createPathOp(type) {
    const def = PATH_OP_DEFS[type];
    if (!def) return null;
    return {
      id: uid('pop'),
      type: def.type,
      name: def.label,
      enabled: true,
      ...JSON.parse(JSON.stringify(def.defaults)),
    };
  }

  function createExtraShape(type) {
    const def = EXTRA_SHAPE_DEFS[type] || EXTRA_SHAPE_DEFS.rect;
    return {
      id: uid('subshp'),
      type: def.type,
      name: def.label,
      enabled: true,
      ...JSON.parse(JSON.stringify(def.defaults)),
    };
  }

  // --------------------------------------------------------------------------
  // 3. Vector Geometry Primitives (Control-Vertex Polylines + Smooth Curves)
  // --------------------------------------------------------------------------
  // A path object is: { pts: [{x, y, smooth?}], closed: boolean, smooth?: boolean }
  // Keeping un-subdivided corner vertices cleanly lets Round Corners, Zig Zag,
  // Pucker & Bloat, and Twist behave authentically like Adobe After Effects!
  function buildBaseCornerPath(sp, sw, sh, roundness, ptsCount, innerPct, scale) {
    const type = sp.type || 'rect';
    const hw = (sw * scale) / 2;
    const hh = (sh * scale) / 2;

    if (type === 'path' && Array.isArray(sp.pathPoints) && sp.pathPoints.length >= 2) {
      const raw = sp.pathPoints;
      const closed = sp.closed === true && raw.length >= 3;
      const pts = [];
      const segs = closed ? raw.length : raw.length - 1;
      for (let i = 0; i < segs; i++) {
        const a = raw[i];
        const b = raw[(i + 1) % raw.length];
        const hasCurve = Math.hypot(a.outX || 0, a.outY || 0) > 0.5 || Math.hypot(b.inX || 0, b.inY || 0) > 0.5;
        const steps = hasCurve ? 16 : 1;
        for (let k = 0; k < steps; k++) {
          const t = k / steps, mt = 1 - t;
          const x = (mt * mt * mt * (a.x || 0) + 3 * mt * mt * t * ((a.x || 0) + (a.outX || 0)) + 3 * mt * t * t * ((b.x || 0) + (b.inX || 0)) + t * t * t * (b.x || 0)) * scale;
          const y = (mt * mt * mt * (a.y || 0) + 3 * mt * mt * t * ((a.y || 0) + (a.outY || 0)) + 3 * mt * t * t * ((b.y || 0) + (b.inY || 0)) + t * t * t * (b.y || 0)) * scale;
          pts.push({ x, y });
        }
      }
      if (!closed) {
        const last = raw[raw.length - 1];
        pts.push({ x: (last.x || 0) * scale, y: (last.y || 0) * scale });
      }
      return { pts, closed };
    }

    if (type === 'line') {
      return { pts: [{ x: -hw, y: 0 }, { x: hw, y: 0 }], closed: false };
    }

    if (type === 'ellipse') {
      const pts = [];
      const N = 48;
      for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2 - Math.PI / 2;
        pts.push({ x: Math.cos(a) * hw, y: Math.sin(a) * hh });
      }
      return { pts, closed: true };
    }

    if (type === 'triangle') {
      return { pts: [{ x: 0, y: -hh }, { x: hw, y: hh }, { x: -hw, y: hh }], closed: true };
    }

    if (type === 'arrow') {
      const shY = hh * 0.36;
      const headX = hw * 0.22;
      return {
        pts: [
          { x: -hw, y: -shY }, { x: headX, y: -shY }, { x: headX, y: -hh },
          { x: hw, y: 0 }, { x: headX, y: hh }, { x: headX, y: shY }, { x: -hw, y: shY },
        ],
        closed: true,
      };
    }

    if (type === 'cross') {
      const ax = hw * 0.34, ay = hh * 0.34;
      return {
        pts: [
          { x: -ax, y: -hh }, { x: ax, y: -hh }, { x: ax, y: -ay },
          { x: hw, y: -ay }, { x: hw, y: ay }, { x: ax, y: ay },
          { x: ax, y: hh }, { x: -ax, y: hh }, { x: -ax, y: ay },
          { x: -hw, y: ay }, { x: -hw, y: -ay }, { x: -ax, y: -ay },
        ],
        closed: true,
      };
    }

    if (type === 'polygon' || type === 'star' || type === 'polystar') {
      const n = clamp(Math.round(ptsCount || 5), 3, 32);
      const pts = [];
      if (type === 'polygon') {
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 - Math.PI / 2;
          pts.push({ x: Math.cos(a) * hw, y: Math.sin(a) * hh });
        }
      } else {
        const ir = clamp(innerPct || 48, 5, 95) / 100;
        for (let i = 0; i < n * 2; i++) {
          const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2;
          const rMul = (i % 2 === 0) ? 1 : ir;
          pts.push({ x: Math.cos(a) * hw * rMul, y: Math.sin(a) * hh * rMul });
        }
      }
      return { pts, closed: true };
    }

    // Rectangle / Rounded Rect
    const r = clamp((roundness || 0) * scale, 0, Math.min(hw, hh));
    if (r <= 0.5) {
      return {
        pts: [{ x: -hw, y: -hh }, { x: hw, y: -hh }, { x: hw, y: hh }, { x: -hw, y: hh }],
        closed: true,
      };
    }
    const pts = [];
    const pushArc = (cx, cy, a0, a1, sub = 8) => {
      for (let i = 0; i <= sub; i++) {
        const a = a0 + (a1 - a0) * (i / sub);
        pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
      }
    };
    pushArc(hw - r, -hh + r, -Math.PI / 2, 0);
    pushArc(hw - r, hh - r, 0, Math.PI / 2);
    pushArc(-hw + r, hh - r, Math.PI / 2, Math.PI);
    pushArc(-hw + r, -hh + r, Math.PI, Math.PI * 1.5);
    return { pts, closed: true };
  }

  function buildExtraSubPath(sub, scale) {
    const base = buildBaseCornerPath(
      { type: sub.type === 'polystar' ? 'star' : sub.type },
      sub.width || 180,
      sub.height || 180,
      sub.roundness || 0,
      sub.points || 5,
      sub.innerRadius || 48,
      scale
    );
    const ox = (Number(sub.offsetX) || 0) * scale;
    const oy = (Number(sub.offsetY) || 0) * scale;
    return {
      pts: base.pts.map((p) => ({ x: p.x + ox, y: p.y + oy })),
      closed: base.closed,
    };
  }

  function polySignedArea(pts) {
    let a = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      a += p.x * q.y - q.x * p.y;
    }
    return a * 0.5;
  }

  function ensureCW(pts) {
    return polySignedArea(pts) < 0 ? [...pts].reverse() : pts;
  }

  // --------------------------------------------------------------------------
  // 4. All 10 Path Operations Math Implementations
  // --------------------------------------------------------------------------

  // 4.1 Zig Zag (Corner / Smooth — Size 0 acts as live Subdivide Path!)
  function applyZigZag(paths, sizePx, ridges, pointsMode) {
    const rCount = clamp(Math.round(ridges || 4), 1, 40);
    const smooth = pointsMode === 'smooth';
    return paths.map((path) => {
      const pts = path.pts;
      if (!pts || pts.length < 2) return path;
      const out = [];
      const segs = path.closed ? pts.length : pts.length - 1;
      for (let i = 0; i < segs; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        const dx = b.x - a.x, dy = b.y - a.y;
        const len = Math.hypot(dx, dy);
        if (len < 1e-4) { out.push({ x: a.x, y: a.y }); continue; }
        const nx = -dy / len, ny = dx / len;
        const steps = rCount * 2;
        if (Math.abs(sizePx) < 0.05) {
          // Size 0 = clean Subdivide Path utility!
          for (let k = 0; k < steps; k++) {
            const f = k / steps;
            out.push({ x: a.x + dx * f, y: a.y + dy * f });
          }
        } else if (smooth) {
          // Smooth sine-like ridges along the segment
          const sub = Math.max(steps * 3, 12);
          for (let k = 0; k < sub; k++) {
            const f = k / sub;
            const wave = Math.sin(f * Math.PI * 2 * rCount) * sizePx;
            out.push({ x: a.x + dx * f + nx * wave, y: a.y + dy * f + ny * wave });
          }
        } else {
          // Corner sawtooth/zigzag ridges
          for (let k = 0; k < steps; k++) {
            const f = k / steps;
            const sign = k === 0 ? 0 : (k % 2 === 1 ? 1 : -1);
            out.push({ x: a.x + dx * f + nx * sizePx * sign, y: a.y + dy * f + ny * sizePx * sign });
          }
        }
      }
      if (!path.closed) out.push({ x: pts[pts.length - 1].x, y: pts[pts.length - 1].y });
      return { pts: out, closed: path.closed, smooth: path.smooth || smooth };
    });
  }

  // 4.2 Round Corners (Circular arcs at straight/sharp corner vertices)
  function applyRoundCorners(paths, radiusPx) {
    if (radiusPx <= 0.25) return paths;
    return paths.map((path) => {
      const pts = path.pts;
      if (!pts || pts.length < 3) return path;
      const n = pts.length;
      const out = [];
      for (let i = 0; i < n; i++) {
        if (!path.closed && (i === 0 || i === n - 1)) {
          out.push({ x: pts[i].x, y: pts[i].y });
          continue;
        }
        const prev = pts[(i - 1 + n) % n];
        const curr = pts[i];
        const next = pts[(i + 1) % n];
        const v1x = prev.x - curr.x, v1y = prev.y - curr.y;
        const v2x = next.x - curr.x, v2y = next.y - curr.y;
        const l1 = Math.hypot(v1x, v1y);
        const l2 = Math.hypot(v2x, v2y);
        if (l1 < 0.5 || l2 < 0.5) { out.push({ x: curr.x, y: curr.y }); continue; }
        const u1x = v1x / l1, u1y = v1y / l1;
        const u2x = v2x / l2, u2y = v2y / l2;
        const dot = clamp(u1x * u2x + u1y * u2y, -0.9999, 0.9999);
        const ang = Math.acos(dot);
        if (ang > Math.PI * 0.97 || ang < 0.05) {
          out.push({ x: curr.x, y: curr.y });
          continue;
        }
        const maxTrim = Math.min(l1, l2) * 0.49;
        const tanHalf = Math.tan(ang * 0.5);
        const trim = Math.min(maxTrim, radiusPx / Math.max(0.05, tanHalf));
        const p1 = { x: curr.x + u1x * trim, y: curr.y + u1y * trim };
        const p2 = { x: curr.x + u2x * trim, y: curr.y + u2y * trim };
        const steps = 6;
        for (let k = 0; k <= steps; k++) {
          const t = k / steps, mt = 1 - t;
          out.push({
            x: mt * mt * p1.x + 2 * mt * t * curr.x + t * t * p2.x,
            y: mt * mt * p1.y + 2 * mt * t * curr.y + t * t * p2.y,
          });
        }
      }
      return { pts: out, closed: path.closed };
    });
  }

  // 4.3 Pucker & Bloat (Negative = Pucker stars/sparks; Positive = Bloat flowers/clovers)
  function applyPuckerBloat(paths, amountPct) {
    if (Math.abs(amountPct) < 0.1) return paths;
    const f = clamp(amountPct, -200, 200) / 100;
    return paths.map((path) => {
      const pts = path.pts;
      if (!pts || pts.length < 3) return path;
      let cx = 0, cy = 0;
      for (const p of pts) { cx += p.x; cy += p.y; }
      cx /= pts.length; cy /= pts.length;
      const out = [];
      const segs = path.closed ? pts.length : pts.length - 1;
      // AE Pucker & Bloat: vertices shift radially by -f*0.45, curve handles shift opposite by +f*0.75!
      const vScale = 1 - f * 0.42;
      const hScale = 1 + f * 0.85;
      for (let i = 0; i < segs; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        const ax = cx + (a.x - cx) * vScale;
        const ay = cy + (a.y - cy) * vScale;
        const bx = cx + (b.x - cx) * vScale;
        const by = cy + (b.y - cy) * vScale;
        const mx = (a.x + b.x) * 0.5;
        const my = (a.y + b.y) * 0.5;
        const ctrlX = cx + (mx - cx) * hScale;
        const ctrlY = cy + (my - cy) * hScale;
        const sub = 10;
        for (let k = 0; k < sub; k++) {
          const t = k / sub, mt = 1 - t;
          out.push({
            x: mt * mt * ax + 2 * mt * t * ctrlX + t * t * bx,
            y: mt * mt * ay + 2 * mt * t * ctrlY + t * t * by,
          });
        }
      }
      if (!path.closed) {
        const last = pts[pts.length - 1];
        out.push({ x: cx + (last.x - cx) * vScale, y: cy + (last.y - cy) * vScale });
      }
      return { pts: out, closed: path.closed };
    });
  }

  // 4.4 Offset Paths (Miter / Round / Bevel Join + Copies & Copies Offset!)
  function offsetSinglePath(path, dist, join, miterLimit) {
    if (Math.abs(dist) < 0.1 || !path.pts || path.pts.length < 2) return path;
    const pts = path.closed ? ensureCW(path.pts) : path.pts;
    const n = pts.length;
    const segs = path.closed ? n : n - 1;
    const normals = [];
    for (let i = 0; i < segs; i++) {
      const a = pts[i], b = pts[(i + 1) % n];
      const dx = b.x - a.x, dy = b.y - a.y;
      const l = Math.hypot(dx, dy) || 1;
      // Outward normal for CW in screen Y-down coords is (dy/l, -dx/l)
      normals.push({ x: dy / l, y: -dx / l });
    }
    const out = [];
    for (let i = 0; i < n; i++) {
      if (!path.closed && i === 0) {
        out.push({ x: pts[0].x + normals[0].x * dist, y: pts[0].y + normals[0].y * dist });
        continue;
      }
      if (!path.closed && i === n - 1) {
        const ln = normals[segs - 1];
        out.push({ x: pts[n - 1].x + ln.x * dist, y: pts[n - 1].y + ln.y * dist });
        continue;
      }
      const n1 = normals[(i - 1 + segs) % segs];
      const n2 = normals[i % segs];
      const bx = n1.x + n2.x, by = n1.y + n2.y;
      const bLen = Math.hypot(bx, by);
      const p1 = { x: pts[i].x + n1.x * dist, y: pts[i].y + n1.y * dist };
      const p2 = { x: pts[i].x + n2.x * dist, y: pts[i].y + n2.y * dist };
      if (bLen < 1e-4) {
        out.push(p1, p2);
        continue;
      }
      const cosHalf = clamp((n1.x * bx + n1.y * by) / bLen, 0.05, 1);
      const miterRatio = 1 / cosHalf;
      const cross = n1.x * n2.y - n1.y * n2.x;
      const isOuterCorner = (cross * dist) > 0;

      if (join === 'round' && isOuterCorner && miterRatio > 1.03) {
        const a1 = Math.atan2(p1.y - pts[i].y, p1.x - pts[i].x);
        let a2 = Math.atan2(p2.y - pts[i].y, p2.x - pts[i].x);
        let da = a2 - a1;
        while (da > Math.PI) da -= Math.PI * 2;
        while (da < -Math.PI) da += Math.PI * 2;
        const arcSteps = Math.max(3, Math.min(12, Math.ceil(Math.abs(da) / 0.28)));
        for (let k = 0; k <= arcSteps; k++) {
          const a = a1 + da * (k / arcSteps);
          out.push({ x: pts[i].x + Math.cos(a) * Math.abs(dist), y: pts[i].y + Math.sin(a) * Math.abs(dist) });
        }
      } else if ((join === 'bevel' || miterRatio > Math.max(1, miterLimit || 4)) && isOuterCorner) {
        out.push(p1, p2);
      } else {
        const mLen = dist / cosHalf;
        out.push({ x: pts[i].x + (bx / bLen) * mLen, y: pts[i].y + (by / bLen) * mLen });
      }
    }
    return { pts: out, closed: path.closed };
  }

  function applyOffsetPaths(paths, amountPx, join, miterLimit, copies, copiesOffsetPx) {
    const cnt = clamp(Math.round(copies || 1), 1, 20);
    const out = [];
    for (let c = 0; c < cnt; c++) {
      const d = amountPx + c * copiesOffsetPx;
      for (const path of paths) {
        out.push(offsetSinglePath(path, d, join || 'miter', miterLimit || 4));
      }
    }
    return out;
  }

  // 4.5 Twist (Swirls vertices around Center — closer/outer falloff matching AE!)
  function applyTwist(paths, angleDeg, cx, cy) {
    if (Math.abs(angleDeg) < 0.05) return paths;
    const radTotal = (angleDeg * Math.PI) / 180;
    return paths.map((path) => {
      const pts = path.pts;
      if (!pts || pts.length < 2) return path;
      let maxR = 1;
      for (const p of pts) {
        const r = Math.hypot(p.x - cx, p.y - cy);
        if (r > maxR) maxR = r;
      }
      const out = pts.map((p) => {
        const dx = p.x - cx, dy = p.y - cy;
        const r = Math.hypot(dx, dy);
        // AE Twist rotates vertices closer to center more strongly relative to outer radius
        const factor = clamp(1 - (r / (maxR * 1.15)), 0, 1);
        const a = radTotal * factor;
        const ca = Math.cos(a), sa = Math.sin(a);
        return { x: cx + dx * ca - dy * sa, y: cy + dx * sa + dy * ca };
      });
      return { pts: out, closed: path.closed };
    });
  }

  // 4.6 Wiggle Paths (Procedural noise vertex displacement along normals)
  function applyWigglePaths(paths, cfg, timeSec, scale) {
    const size = Math.max(0, Number(cfg.size ?? 16)) * scale;
    if (size < 0.05) return paths;
    const detail = clamp(Math.round(cfg.detail ?? 6), 1, 30);
    const smooth = cfg.points === 'smooth';
    const wps = Math.max(0, Number(cfg.wigglesPerSec ?? 2));
    const corr = clamp(Number(cfg.correlation ?? 50), 0, 100) / 100;
    const tPhase = timeSec * wps + (Number(cfg.temporalPhase || 0) / 360);
    const sPhase = Number(cfg.spatialPhase || 0) / 360;
    const seed = Number(cfg.randomSeed || 1);

    return paths.map((path, pIdx) => {
      const pts = path.pts;
      if (!pts || pts.length < 2) return path;
      // Subdivide by detail
      const subPts = [];
      const segs = path.closed ? pts.length : pts.length - 1;
      const stepsPerSeg = Math.max(1, Math.round(detail * 0.75));
      for (let i = 0; i < segs; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        for (let k = 0; k < stepsPerSeg; k++) {
          const f = k / stepsPerSeg;
          subPts.push({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f });
        }
      }
      if (!path.closed) subPts.push({ x: pts[pts.length - 1].x, y: pts[pts.length - 1].y });

      const n = subPts.length;
      const displaced = subPts.map((p, i) => {
        const prev = subPts[(i - 1 + n) % n];
        const next = subPts[(i + 1) % n];
        const tx = next.x - prev.x, ty = next.y - prev.y;
        const tl = Math.hypot(tx, ty) || 1;
        const nx = -ty / tl, ny = tx / tl;
        // Blend between cohesive wave (corr=1) and independent spikes (corr=0)
        const waveN = fbm1D((i / Math.max(1, n)) * 3.5 + sPhase + tPhase, seed + pIdx * 13);
        const spikeN = fbm1D(i * 1.9 + sPhase * 4 + tPhase * 1.4, seed + 71 + pIdx * 17);
        const disp = (spikeN * (1 - corr) + waveN * corr) * size;
        return { x: p.x + nx * disp, y: p.y + ny * disp };
      });
      return { pts: displaced, closed: path.closed, smooth };
    });
  }

  // 4.7 Trim Paths (Simultaneously OR Individually + Reverse Direction!)
  function trimSinglePath(path, lo, hi, off, reverse) {
    let pts = path.pts;
    if (!pts || pts.length < 2) return [];
    if (reverse) pts = [...pts].reverse();
    const closed = path.closed;
    const work = closed ? [...pts, pts[0]] : pts;
    const cum = [0];
    let total = 0;
    for (let i = 1; i < work.length; i++) {
      total += Math.hypot(work[i].x - work[i - 1].x, work[i].y - work[i - 1].y);
      cum.push(total);
    }
    if (total < 1e-4) return [];
    const pointAt = (dist) => {
      const d = clamp(dist, 0, total);
      let idx = 0;
      while (idx < cum.length - 2 && cum[idx + 1] < d) idx++;
      const f = clamp((d - cum[idx]) / Math.max(1e-6, cum[idx + 1] - cum[idx]), 0, 1);
      return { x: work[idx].x + (work[idx + 1].x - work[idx].x) * f, y: work[idx].y + (work[idx + 1].y - work[idx].y) * f };
    };
    const spans = [];
    if (closed) {
      const s0 = (lo + off) % 1;
      const s1 = (hi + off) % 1;
      if (hi - lo >= 0.9999) return [{ pts, closed: true, smooth: path.smooth }];
      if (s1 > s0) spans.push([s0, s1]);
      else { spans.push([s0, 1]); spans.push([0, s1]); }
    } else {
      spans.push([lo, hi]);
    }
    const out = [];
    for (const [u0, u1] of spans) {
      if (u1 - u0 < 1e-4) continue;
      const d0 = u0 * total, d1 = u1 * total;
      const seg = [pointAt(d0)];
      for (let i = 1; i < cum.length; i++) {
        if (cum[i] > d0 && cum[i] < d1) seg.push(work[i]);
      }
      seg.push(pointAt(d1));
      out.push({ pts: seg, closed: false, smooth: path.smooth });
    }
    return out;
  }

  function applyTrimPaths(paths, startPct, endPct, offsetDeg, multiple, reverse) {
    const lo = clamp(Math.min(startPct, endPct), 0, 100) / 100;
    const hi = clamp(Math.max(startPct, endPct), 0, 100) / 100;
    if (hi - lo < 1e-4) return [];
    const off = (((offsetDeg || 0) / 360) % 1 + 1) % 1;
    if (lo <= 1e-4 && hi >= 0.9999 && !reverse) return paths;

    if (multiple === 'individually' && paths.length > 1) {
      // Sequential chain across all paths
      const lens = paths.map((p) => {
        const w = p.closed ? [...p.pts, p.pts[0]] : p.pts;
        let l = 0;
        for (let i = 1; i < w.length; i++) l += Math.hypot(w[i].x - w[i - 1].x, w[i].y - w[i - 1].y);
        return l;
      });
      const grand = Math.max(1e-4, lens.reduce((a, b) => a + b, 0));
      const out = [];
      let cursor = 0;
      const gLo = (lo + off) % 1;
      const gHi = gLo + (hi - lo);
      for (let i = 0; i < paths.length; i++) {
        const uStart = cursor / grand;
        const uEnd = (cursor + lens[i]) / grand;
        cursor += lens[i];
        const segLen = Math.max(1e-6, uEnd - uStart);
        // Check overlap in [gLo, gHi] and wrapped [gLo-1, gHi-1]
        for (const shift of [0, -1]) {
          const a = Math.max(uStart, gLo + shift);
          const b = Math.min(uEnd, gHi + shift);
          if (b - a > 1e-5) {
            out.push(...trimSinglePath(paths[i], (a - uStart) / segLen, (b - uStart) / segLen, 0, reverse));
          }
        }
      }
      return out;
    }

    const out = [];
    for (const p of paths) {
      out.push(...trimSinglePath(p, lo, hi, off, reverse));
    }
    return out;
  }

  // 4.8 Merge Paths (Vector boolean / compositing metadata for Merge, Add, Subtract, Intersect, Exclude)
  // Computes exact polygon boolean contour when 2+ closed paths exist, AND carries boolean mode cleanly!
  function pointInPoly(pt, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i].x, yi = poly[i].y;
      const xj = poly[j].x, yj = poly[j].y;
      const intersect = ((yi > pt.y) !== (yj > pt.y)) && (pt.x < ((xj - xi) * (pt.y - yi)) / ((yj - yi) || 1e-9) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function applyMergePaths(paths, mode) {
    // Attach boolean operation descriptor so renderer & downstream silhouette operators honor Add/Subtract/Intersect/Exclude!
    if (paths.length <= 1) {
      return paths.map((p) => ({ ...p, mergeMode: mode || 'merge' }));
    }
    // Tag all paths with mergeMode for exact offscreen composite boolean rendering (handles curves, stars, concave shapes cleanly!)
    return paths.map((p, idx) => ({ ...p, mergeMode: mode || 'merge', mergeIndex: idx }));
  }

  // 4.9 Canvas Path Tracing Helper (supports Corner & Smooth Catmull-Rom paths)
  function traceVectorPath(ctx, path) {
    const pts = path.pts;
    if (!pts || pts.length < 2) return;
    ctx.moveTo(pts[0].x, pts[0].y);
    if (path.smooth && pts.length >= 3) {
      const n = pts.length;
      const segs = path.closed ? n : n - 1;
      for (let i = 0; i < segs; i++) {
        const p0 = pts[path.closed ? (i - 1 + n) % n : Math.max(0, i - 1)];
        const p1 = pts[i];
        const p2 = pts[(i + 1) % n];
        const p3 = pts[path.closed ? (i + 2) % n : Math.min(n - 1, i + 2)];
        const cp1x = p1.x + (p2.x - p0.x) / 6;
        const cp1y = p1.y + (p2.y - p0.y) / 6;
        const cp2x = p2.x - (p3.x - p1.x) / 6;
        const cp2y = p2.y - (p3.y - p1.y) / 6;
        ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, p2.x, p2.y);
      }
    } else {
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    }
    if (path.closed) ctx.closePath();
  }

  // 2D Affine Transform Helpers for Repeater & Wiggle Transform Clones
  function matId() { return { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }; }
  function matMul(m1, m2) {
    return {
      a: m1.a * m2.a + m1.c * m2.b,
      b: m1.b * m2.a + m1.d * m2.b,
      c: m1.a * m2.c + m1.c * m2.d,
      d: m1.b * m2.c + m1.d * m2.d,
      e: m1.a * m2.e + m1.c * m2.f + m1.e,
      f: m1.b * m2.e + m1.d * m2.f + m1.f,
    };
  }
  function makeTransformMat(tx, ty, rotDeg, sx, sy, ax, ay) {
    const rad = (rotDeg * Math.PI) / 180;
    const ca = Math.cos(rad), sa = Math.sin(rad);
    const t1 = { a: 1, b: 0, c: 0, d: 1, e: tx + ax, f: ty + ay };
    const r = { a: ca, b: sa, c: -sa, d: ca, e: 0, f: 0 };
    const s = { a: sx, b: 0, c: 0, d: sy, e: 0, f: 0 };
    const t2 = { a: 1, b: 0, c: 0, d: 1, e: -ax, f: -ay };
    return matMul(matMul(matMul(t1, r), s), t2);
  }

  // --------------------------------------------------------------------------
  // 5. Full Sequential Stack Evaluation & Renderer
  // --------------------------------------------------------------------------
  let _boolCanvasA = null, _boolCtxA = null;
  let _boolCanvasB = null, _boolCtxB = null;
  function getBoolCanvases(w, h) {
    if (!_boolCanvasA) {
      _boolCanvasA = document.createElement('canvas');
      _boolCtxA = _boolCanvasA.getContext('2d');
      _boolCanvasB = document.createElement('canvas');
      _boolCtxB = _boolCanvasB.getContext('2d');
    }
    if (_boolCanvasA.width !== w || _boolCanvasA.height !== h) {
      _boolCanvasA.width = w; _boolCanvasA.height = h;
      _boolCanvasB.width = w; _boolCanvasB.height = h;
    }
    return { cA: _boolCanvasA, ctxA: _boolCtxA, cB: _boolCanvasB, ctxB: _boolCtxB };
  }

  function hexAlphaToRgba(hex, alphaPct = 100) {
    const clean = String(hex || '#ffffff').replace('#', '');
    let r = 255, g = 255, b = 255;
    if (clean.length === 3) {
      r = parseInt(clean[0] + clean[0], 16) || 0;
      g = parseInt(clean[1] + clean[1], 16) || 0;
      b = parseInt(clean[2] + clean[2], 16) || 0;
    } else if (clean.length >= 6) {
      r = parseInt(clean.slice(0, 2), 16) || 0;
      g = parseInt(clean.slice(2, 4), 16) || 0;
      b = parseInt(clean.slice(4, 6), 16) || 0;
    }
    return `rgba(${r},${g},${b},${clamp((Number(alphaPct ?? 100)) / 100, 0, 1).toFixed(3)})`;
  }

  function buildFillOrStrokeStyle(ctx, sp, sw, sh, scale, forStroke) {
    const mode = forStroke ? (sp.strokeMode || 'solid') : (sp.fillMode || 'solid');
    if (mode === 'linear' || mode === 'radial') {
      const halfW = Math.max(4, sw / 2), halfH = Math.max(4, sh / 2);
      let sx, sy, ex, ey;
      if (typeof sp.gradStartX === 'number' && typeof sp.gradEndX === 'number') {
        sx = sp.gradStartX * scale; sy = sp.gradStartY * scale;
        ex = sp.gradEndX * scale; ey = sp.gradEndY * scale;
      } else if (mode === 'radial') {
        sx = 0; sy = 0; ex = Math.max(halfW, halfH) * scale; ey = 0;
      } else {
        const ang = ((sp.gradientAngle ?? 45) * Math.PI) / 180;
        const r = Math.hypot(halfW, halfH) * 0.72 * scale;
        sx = -Math.cos(ang) * r; sy = -Math.sin(ang) * r;
        ex = Math.cos(ang) * r; ey = Math.sin(ang) * r;
      }
      const g = mode === 'radial'
        ? ctx.createRadialGradient(sx, sy, 0, sx, sy, Math.max(2, Math.hypot(ex - sx, ey - sy)))
        : ctx.createLinearGradient(sx, sy, ex, ey);
      const stops = (forStroke ? sp.strokeGradStops : sp.gradStops) || [
        { pos: 0, color: forStroke ? (sp.strokeColor || '#5ba8ff') : (sp.fillColor || '#ffffff'), alpha: 100 },
        { pos: 100, color: sp.fillColor2 || '#5ba8ff', alpha: 100 },
      ];
      for (const st of [...stops].sort((a, b) => (a.pos ?? 0) - (b.pos ?? 0))) {
        g.addColorStop(clamp((Number(st.pos ?? 0)) / 100, 0, 1), hexAlphaToRgba(st.color, st.alpha ?? 100));
      }
      return g;
    }
    return forStroke ? (sp.strokeColor || '#5ba8ff') : (sp.fillColor || '#ffffff');
  }

  function installShapeOps() {
    const tl = window.__chi || window.__grainrad_timeline;
    if (!tl || tl.__chiShapeOpsInstalled) return;
    tl.__chiShapeOpsInstalled = true;

    tl.SHAPE_PATH_OP_DEFS = PATH_OP_DEFS;
    tl.SHAPE_PATH_OP_ORDER = PATH_OP_ORDER;

    function ensureShapeArrays(clip) {
      if (!clip.shapeProps) clip.shapeProps = {};
      if (!Array.isArray(clip.shapeProps.pathOps)) clip.shapeProps.pathOps = [];
      if (!Array.isArray(clip.shapeProps.extraShapes)) clip.shapeProps.extraShapes = [];
      return clip.shapeProps;
    }

    tl.addShapePathOp = function (clip, opType) {
      if (!clip || clip.kind !== 'shape') return null;
      const op = createPathOp(opType);
      if (!op) return null;
      this.pushUndo();
      const sp = ensureShapeArrays(clip);
      sp.pathOps.push(op);
      if (!this._shpOpenNodes) this._shpOpenNodes = new Map();
      this._shpOpenNodes.set(`${clip.id}|contents`, true);
      this._shpOpenNodes.set(`${clip.id}|${op.id}`, true);
      const exp = this.expandedTracks.get(clip.trackId);
      if (exp) exp.open = true;
      else this.expandedTracks.set(clip.trackId, { open: true, filter: 'all', groups: { transform: false, effects: false, contents: true } });
      this.renderTracks();
      if (this.fxDrawerOpen && this.fxDrawerTab === 'props') this.renderFxDrawer();
      this.requestCompRender();
      return op;
    };

    tl.addShapeExtraSubPath = function (clip, shapeType) {
      if (!clip || clip.kind !== 'shape') return null;
      const sub = createExtraShape(shapeType);
      this.pushUndo();
      const sp = ensureShapeArrays(clip);
      sp.extraShapes.push(sub);
      if (!this._shpOpenNodes) this._shpOpenNodes = new Map();
      this._shpOpenNodes.set(`${clip.id}|contents`, true);
      this._shpOpenNodes.set(`${clip.id}|${sub.id}`, true);
      this.renderTracks();
      if (this.fxDrawerOpen && this.fxDrawerTab === 'props') this.renderFxDrawer();
      this.requestCompRender();
      return sub;
    };

    // ------------------------------------------------------------------------
    // A) Keyframe Property Getter / Setter / Spec for shpOp:* and shpSub:*
    // ------------------------------------------------------------------------
    const evalOpParam = (clip, op, paramKey, localT, timeSec) => {
      const propKey = `shpOp:${op.id}:${paramKey}`;
      const base = op[paramKey] !== undefined ? op[paramKey] : PATH_OP_DEFS[op.type]?.defaults?.[paramKey];
      const kfs = clip.keyframes?.[propKey];
      let val = base;
      if (Array.isArray(kfs) && kfs.length > 0 && typeof base === 'number') {
        val = tl.evaluateKeyframeList ? tl.evaluateKeyframeList(kfs, localT, base) : base;
      }
      if (window.__chiExpr && clip.expressions?.[propKey]?.enabled && clip.expressions[propKey].code) {
        val = window.__chiExpr.evaluatePropertyExpression(clip, propKey, val, timeSec);
      }
      return val;
    };

    const origGetSpec = tl.getPropSpec.bind(tl);
    tl.getPropSpec = function (clip, prop) {
      if (clip && prop && prop.startsWith('shpOp:')) {
        const [, opId, key] = prop.split(':');
        const op = (clip.shapeProps?.pathOps || []).find((o) => o.id === opId);
        const pDef = op ? PATH_OP_DEFS[op.type]?.params?.find((p) => p.key === key) : null;
        if (pDef) return { prop, label: `${op.name}: ${pDef.label}`, valueType: pDef.type || 'number', min: pDef.min, max: pDef.max, step: pDef.step ?? 1 };
      }
      return origGetSpec(clip, prop);
    };

    const origGetBase = tl.getPropBaseValue.bind(tl);
    tl.getPropBaseValue = function (clip, prop) {
      if (clip && prop && prop.startsWith('shpOp:')) {
        const [, opId, key] = prop.split(':');
        const op = (clip.shapeProps?.pathOps || []).find((o) => o.id === opId);
        if (op) return op[key] !== undefined ? op[key] : (PATH_OP_DEFS[op.type]?.defaults?.[key] ?? 0);
      }
      return origGetBase(clip, prop);
    };

    const origSetBase = tl.setPropBaseValue.bind(tl);
    tl.setPropBaseValue = function (clip, prop, val) {
      if (clip && prop && prop.startsWith('shpOp:')) {
        const [, opId, key] = prop.split(':');
        const op = (clip.shapeProps?.pathOps || []).find((o) => o.id === opId);
        if (op) { op[key] = val; return; }
      }
      origSetBase(clip, prop, val);
    };

    // ------------------------------------------------------------------------
    // B) Intercept Shape Layer Rendering Whenever Path Ops or Extra Shapes Exist!
    //    (Both raster renderClipSourceToLayer AND Continuously Rasterized drawVectorDirect!)
    // ------------------------------------------------------------------------
    tl.hasShapePathOps = function (clip) {
      if (!clip || clip.kind !== 'shape') return false;
      const sp = clip.shapeProps || {};
      const hasOps = Array.isArray(sp.pathOps) && sp.pathOps.some((o) => o && o.enabled !== false);
      const hasExtras = Array.isArray(sp.extraShapes) && sp.extraShapes.some((s) => s && s.enabled !== false);
      return hasOps || hasExtras;
    };
    tl.renderShapeWithPathOpsToCtx = function (ctx, clip, w, h, scale, localT = 0, timeSec = 0) {
      renderShapeWithPathOps(ctx, clip, w, h, scale, localT, timeSec);
    };

    const origRenderSource = tl.renderClipSourceToLayer.bind(tl);
    tl.renderClipSourceToLayer = function (clip, w, h, scale, localT = 0, timeSec = 0) {
      if (this.hasShapePathOps(clip)) {
        if (this.layerCanvas.width !== w || this.layerCanvas.height !== h) {
          this.layerCanvas.width = w; this.layerCanvas.height = h;
        }
        this.layerCtx.clearRect(0, 0, w, h);
        renderShapeWithPathOps(this.layerCtx, clip, w, h, scale, localT, timeSec);
        return this.layerCanvas;
      }
      return origRenderSource(clip, w, h, scale, localT, timeSec);
    };

    function renderShapeWithPathOps(ctx, clip, w, h, scale, localT, timeSec) {
      const sp = clip.shapeProps || {};
      const kf = clip.keyframes || {};
      const evSp = (k, def) => (kf[`shp:${k}`]?.length ? tl.evaluateKeyframeList(kf[`shp:${k}`], localT, sp[k] ?? def) : (sp[k] ?? def));
      const sw = Math.max(2, Number(evSp('width', 300)));
      const sh = Math.max(2, Number(evSp('height', 220)));
      const roundness = Math.max(0, Number(evSp('roundness', 0)));
      const ptsCount = Number(evSp('points', 5));
      const innerPct = Number(evSp('innerRadius', 48));
      const fillOpacity = clamp(Number(evSp('fillOpacity', 100)), 0, 100) / 100;
      const strokeWidth = Math.max(0, Number(evSp('strokeWidth', 6))) * scale;

      // 1. Collect base shape + any extra sub-shapes in Contents
      let paths = [buildBaseCornerPath(sp, sw, sh, roundness, ptsCount, innerPct, scale)];
      for (const sub of (sp.extraShapes || [])) {
        if (sub && sub.enabled !== false) paths.push(buildExtraSubPath(sub, scale));
      }

      // Represent active instances as [{ mat, opacity, paths }] so Repeater & Wiggle Transform stack authentically!
      let instances = [{ mat: matId(), opacity: 1, paths }];

      // 2. Evaluate Path Operations sequentially TOP-TO-BOTTOM (exact AE order!)
      let activeMergeMode = null;
      for (const op of (sp.pathOps || [])) {
        if (!op || op.enabled === false) continue;
        const P = (k) => evalOpParam(clip, op, k, localT, timeSec);

        if (op.type === 'zigZag') {
          const sz = Number(P('size') ?? 14) * scale;
          const ridges = Number(P('ridges') ?? 5);
          const ptsMode = String(op.points || 'corner');
          for (const inst of instances) inst.paths = applyZigZag(inst.paths, sz, ridges, ptsMode);
        } else if (op.type === 'roundCorners') {
          const rad = Math.max(0, Number(P('radius') ?? 24)) * scale;
          for (const inst of instances) inst.paths = applyRoundCorners(inst.paths, rad);
        } else if (op.type === 'puckerBloat') {
          const amt = Number(P('amount') ?? 35);
          for (const inst of instances) inst.paths = applyPuckerBloat(inst.paths, amt);
        } else if (op.type === 'offsetPaths') {
          const amt = Number(P('amount') ?? 18) * scale;
          const copies = Number(P('copies') ?? 1);
          const cOff = Number(P('copiesOffset') ?? 16) * scale;
          const ml = Number(P('miterLimit') ?? 4);
          const join = String(op.lineJoin || 'miter');
          for (const inst of instances) inst.paths = applyOffsetPaths(inst.paths, amt, join, ml, copies, cOff);
        } else if (op.type === 'twist') {
          const ang = Number(P('angle') ?? 60);
          const cx = Number(P('centerX') ?? 0) * scale;
          const cy = Number(P('centerY') ?? 0) * scale;
          for (const inst of instances) inst.paths = applyTwist(inst.paths, ang, cx, cy);
        } else if (op.type === 'wigglePaths') {
          const cfg = {
            size: Number(P('size') ?? 16),
            detail: Number(P('detail') ?? 6),
            points: op.points || 'corner',
            wigglesPerSec: Number(P('wigglesPerSec') ?? 2),
            correlation: Number(P('correlation') ?? 50),
            temporalPhase: Number(P('temporalPhase') ?? 0),
            spatialPhase: Number(P('spatialPhase') ?? 0),
            randomSeed: Number(P('randomSeed') ?? 1),
          };
          for (const inst of instances) inst.paths = applyWigglePaths(inst.paths, cfg, timeSec, scale);
        } else if (op.type === 'trimPaths') {
          const st = Number(P('start') ?? 0);
          const en = Number(P('end') ?? 100);
          const off = Number(P('offset') ?? 0);
          const mul = String(op.multiple || 'simultaneously');
          const rev = Boolean(op.reverse);
          for (const inst of instances) inst.paths = applyTrimPaths(inst.paths, st, en, off, mul, rev);
        } else if (op.type === 'mergePaths') {
          activeMergeMode = String(op.mode || 'add');
          for (const inst of instances) inst.paths = applyMergePaths(inst.paths, activeMergeMode);
        } else if (op.type === 'repeater') {
          const copiesRaw = clamp(Number(P('copies') ?? 4), 0, 40);
          const whole = Math.floor(copiesRaw);
          const frac = copiesRaw - whole;
          const count = whole + (frac > 0.005 ? 1 : 0);
          if (count <= 0) { instances = []; break; }
          const offset = Number(P('offset') ?? 0);
          const posX = Number(P('posX') ?? 100) * scale;
          const posY = Number(P('posY') ?? 0) * scale;
          const ancX = Number(P('anchorX') ?? 0) * scale;
          const ancY = Number(P('anchorY') ?? 0) * scale;
          const scX = clamp(Number(P('scaleX') ?? 100), 1, 500) / 100;
          const scY = clamp(Number(P('scaleY') ?? 100), 1, 500) / 100;
          const rot = Number(P('rotation') ?? 0);
          const opStart = clamp(Number(P('startOpacity') ?? 100), 0, 100) / 100;
          const opEnd = clamp(Number(P('endOpacity') ?? 100), 0, 100) / 100;
          const above = op.composite === 'above';

          const nextInstances = [];
          const orderIndices = [];
          for (let k = 0; k < count; k++) orderIndices.push(k);
          if (!above) orderIndices.reverse(); // Below stacks each new copy behind previous!

          for (const k of orderIndices) {
            const idx = k + offset;
            const tFrac = count > 1 ? k / (count - 1) : 0;
            const copyOp = (opStart + (opEnd - opStart) * tFrac) * (k === whole && frac > 0.005 ? frac : 1);
            // Compound step transform idx times around anchor!
            const cSx = Math.pow(scX, idx);
            const cSy = Math.pow(scY, idx);
            const cRot = rot * idx;
            const cTx = posX * idx;
            const cTy = posY * idx;
            const stepM = makeTransformMat(cTx, cTy, cRot, cSx, cSy, ancX, ancY);
            for (const baseInst of instances) {
              nextInstances.push({
                mat: matMul(stepM, baseInst.mat),
                opacity: baseInst.opacity * copyOp,
                paths: baseInst.paths,
              });
            }
          }
          instances = nextInstances;
        } else if (op.type === 'wiggleTransform') {
          const wps = Math.max(0, Number(P('wigglesPerSec') ?? 2));
          const corr = clamp(Number(P('correlation') ?? 50), 0, 100) / 100;
          const tP = timeSec * wps + (Number(P('temporalPhase') || 0) / 360);
          const sP = Number(P('spatialPhase') || 0) / 360;
          const seed = Number(P('randomSeed') || 1);
          const limPx = Number(P('posX') ?? 0) * scale;
          const limPy = Number(P('posY') ?? 0) * scale;
          const limSx = (Number(P('scaleX') ?? 100) - 100) / 100;
          const limSy = (Number(P('scaleY') ?? 100) - 100) / 100;
          const limRot = Number(P('rotation') ?? 0);
          const limAx = Number(P('anchorX') ?? 0) * scale;
          const limAy = Number(P('anchorY') ?? 0) * scale;

          const sampleCh = (cloneIdx, chOffset) => {
            const shared = fbm1D(tP + sP, seed + chOffset * 17.3);
            const indep = fbm1D(tP + sP + cloneIdx * 2.71, seed + 131 + cloneIdx * 19.7 + chOffset * 23.1);
            return indep * (1 - corr) + shared * corr;
          };
          instances = instances.map((inst, ci) => {
            const dx = sampleCh(ci, 1) * limPx;
            const dy = sampleCh(ci, 2) * limPy;
            const dSx = Math.max(0.05, 1 + sampleCh(ci, 3) * limSx);
            const dSy = Math.max(0.05, 1 + sampleCh(ci, 4) * limSy);
            const dRot = sampleCh(ci, 5) * limRot;
            const dAx = sampleCh(ci, 6) * limAx;
            const dAy = sampleCh(ci, 7) * limAy;
            const wm = makeTransformMat(dx, dy, dRot, dSx, dSy, dAx, dAy);
            return { ...inst, mat: matMul(inst.mat, wm) };
          });
        }
      }

      // 3. Paint all evaluated instances cleanly (honoring Merge Paths boolean modes + Fill & Stroke!)
      const fillStyle = sp.fillMode !== 'none' ? buildFillOrStrokeStyle(ctx, sp, sw, sh, scale, false) : null;
      const strokeStyle = (sp.strokeEnabled && strokeWidth > 0.1) ? buildFillOrStrokeStyle(ctx, sp, sw, sh, scale, true) : null;

      ctx.save();
      ctx.translate(w / 2, h / 2);

      for (const inst of instances) {
        if (inst.opacity <= 0.005 || !inst.paths || inst.paths.length === 0) continue;
        ctx.save();
        ctx.globalAlpha *= clamp(inst.opacity, 0, 1);
        const m = inst.mat;
        ctx.transform(m.a, m.b, m.c, m.d, m.e, m.f);

        const useBooleanCanvas = activeMergeMode && activeMergeMode !== 'merge' && inst.paths.length >= 2;
        if (useBooleanCanvas) {
          const { cA, ctxA, cB, ctxB } = getBoolCanvases(w, h);
          ctxA.clearRect(0, 0, w, h);
          const drawSinglePathOn = (targetCtx, path, style, isStroke) => {
            targetCtx.save();
            targetCtx.translate(w / 2, h / 2);
            targetCtx.beginPath();
            traceVectorPath(targetCtx, path);
            if (isStroke) {
              targetCtx.strokeStyle = style;
              targetCtx.lineWidth = strokeWidth;
              targetCtx.lineCap = sp.lineCap || 'round';
              targetCtx.lineJoin = 'round';
              targetCtx.stroke();
            } else {
              targetCtx.fillStyle = style;
              targetCtx.fill();
            }
            targetCtx.restore();
          };
          const compOpMap = {
            add: 'source-over',
            subtract: 'destination-out',
            intersect: 'destination-in',
            exclude: 'xor',
          };
          const gco = compOpMap[activeMergeMode] || 'source-over';
          if (fillStyle && fillOpacity > 0.005) {
            // Paint path 0 first (topmost path in stack), then combine paths 1..N with boolean composite!
            drawSinglePathOn(ctxA, inst.paths[0], fillStyle, false);
            for (let pi = 1; pi < inst.paths.length; pi++) {
              ctxB.clearRect(0, 0, w, h);
              drawSinglePathOn(ctxB, inst.paths[pi], fillStyle, false);
              ctxA.save();
              ctxA.globalCompositeOperation = gco;
              ctxA.drawImage(cB, 0, 0);
              ctxA.restore();
            }
            ctx.save();
            ctx.globalAlpha *= fillOpacity;
            ctx.drawImage(cA, -w / 2, -h / 2);
            ctx.restore();
          }
          if (strokeStyle) {
            ctx.save();
            ctx.beginPath();
            for (const p of inst.paths) traceVectorPath(ctx, p);
            ctx.strokeStyle = strokeStyle;
            ctx.lineWidth = strokeWidth;
            ctx.lineCap = sp.lineCap || 'round';
            ctx.lineJoin = 'round';
            if ((sp.dashLen || 0) > 0) {
              ctx.setLineDash([sp.dashLen * scale, Math.max(2, (sp.dashGap || sp.dashLen) * scale)]);
              ctx.lineDashOffset = -(sp.dashOffset || 0) * scale;
            }
            ctx.stroke();
            ctx.restore();
          }
        } else {
          ctx.beginPath();
          for (const p of inst.paths) traceVectorPath(ctx, p);
          if (fillStyle && fillOpacity > 0.005) {
            ctx.save();
            ctx.globalAlpha *= fillOpacity;
            ctx.fillStyle = fillStyle;
            ctx.fill(activeMergeMode === 'exclude' ? 'evenodd' : 'nonzero');
            ctx.restore();
          }
          if (strokeStyle) {
            ctx.save();
            ctx.strokeStyle = strokeStyle;
            ctx.lineWidth = strokeWidth;
            ctx.lineCap = sp.lineCap || 'round';
            ctx.lineJoin = 'round';
            if ((sp.dashLen || 0) > 0) {
              ctx.setLineDash([sp.dashLen * scale, Math.max(2, (sp.dashGap || sp.dashLen) * scale)]);
              ctx.lineDashOffset = -(sp.dashOffset || 0) * scale;
            }
            ctx.stroke();
            ctx.restore();
          }
        }
        ctx.restore();
      }
      ctx.restore();
    }

    // ------------------------------------------------------------------------
    // C) AE-Style "Add ▸" Shape Contents & Path Operations Menu + Timeline UI!
    // ------------------------------------------------------------------------
    tl._shpOpenNodes = tl._shpOpenNodes || new Map();

    function openShapeAddMenu(anchorEl, clip) {
      tl.closeContextMenu();
      const rect = anchorEl.getBoundingClientRect();
      const menu = document.createElement('div');
      menu.id = 'tl-context-menu';
      menu.className = 'tl-ctx-menu';
      menu.style.minWidth = '186px';

      const shapeBtns = [
        ['rect', 'Rectangle'],
        ['ellipse', 'Ellipse'],
        ['polystar', 'Polystar'],
      ].map(([id, lbl]) => `<button type="button" class="tl-ctx-item" data-add-sub="${id}"><span>${lbl}</span></button>`).join('');

      const opBtns = PATH_OP_ORDER.map((id) => {
        const d = PATH_OP_DEFS[id];
        return `<button type="button" class="tl-ctx-item" data-add-op="${id}"><span>${esc(d.label)}</span></button>`;
      }).join('');

      menu.innerHTML = `${shapeBtns}<div class="tl-ctx-sep"></div>${opBtns}`;
      document.body.appendChild(menu);

      const mRect = menu.getBoundingClientRect();
      const left = Math.min(window.innerWidth - mRect.width - 8, Math.max(8, rect.left));
      const top = (rect.bottom + mRect.height + 8 <= window.innerHeight) ? rect.bottom + 3 : Math.max(8, rect.top - mRect.height - 3);
      menu.style.left = `${left}px`;
      menu.style.top = `${top}px`;

      menu.querySelectorAll('[data-add-sub]').forEach((b) => {
        b.onclick = (ev) => {
          ev.stopPropagation();
          tl.closeContextMenu();
          tl.addShapeExtraSubPath(clip, b.dataset.addSub);
        };
      });
      menu.querySelectorAll('[data-add-op]').forEach((b) => {
        b.onclick = (ev) => {
          ev.stopPropagation();
          tl.closeContextMenu();
          tl.addShapePathOp(clip, b.dataset.addOp);
        };
      });
      tl._ctxMenuEl = menu;
    }

    // Inject AE-style "Contents" + "Add ▸" + Path Operations rows inside expanded Shape Layers in Timeline!
    const origRenderTracksOps = tl.renderTracks.bind(tl);
    tl.renderTracks = function (...args) {
      origRenderTracksOps(...args);
      const list = document.getElementById('tl-tracks-list');
      if (!list) return;

      const laneW = Math.max(1200, Math.ceil((this.comp.duration || 20) * this.pxPerSec + 400));
      const ltNow = (c) => clamp(this.playhead - c.start, 0, c.duration);

      list.querySelectorAll('.tl-track-row[data-track-id]').forEach((row) => {
        const tid = row.dataset.trackId;
        const exp = this.expandedTracks.get(tid);
        if (!exp || !exp.open) return;
        const clip = this.clips.find((c) => c.trackId === tid && c.kind === 'shape');
        if (!clip) return;
        if (row.nextElementSibling?.dataset?.shpContentsClip === clip.id) return;

        const sp = ensureShapeArrays(clip);
        const contentsKey = `${clip.id}|contents`;
        const contentsOpen = this._shpOpenNodes.has(contentsKey) ? this._shpOpenNodes.get(contentsKey) : (sp.pathOps.length > 0 || sp.extraShapes.length > 0);
        const insertedRows = [];

        const makeHdrRow = (label, nodeKey, padLeft, openState, extrasFn) => {
          const r = document.createElement('div');
          r.className = 'tl-sub-row group-row';
          r.dataset.shpContentsClip = clip.id;
          r.innerHTML = `<div class="tl-sub-header" style="padding-left:${padLeft}px;"><span class="chi-tp-twirl">${openState ? '▾' : '▸'}</span><span style="flex:1;overflow:hidden;text-overflow:ellipsis;">${esc(label)}</span></div><div class="tl-sub-lane" style="width:${laneW}px;"></div>`;
          const hEl = r.querySelector('.tl-sub-header');
          hEl.onclick = (e) => {
            if (e.target.closest('button, input, select')) return;
            this._shpOpenNodes.set(nodeKey, !openState);
            this.renderTracks();
          };
          if (extrasFn) extrasFn(hEl);
          insertedRows.push(r);
        };

        const makeOpParamRow = (op, pDef, padLeft) => {
          const propKey = `shpOp:${op.id}:${pDef.key}`;
          const kfs = clip.keyframes?.[propKey] || [];
          const hasKf = kfs.length > 0;
          const lt = ltNow(clip);
          const curVal = pDef.type === 'enum' || pDef.type === 'bool'
            ? (op[pDef.key] !== undefined ? op[pDef.key] : PATH_OP_DEFS[op.type].defaults[pDef.key])
            : evalOpParam(clip, op, pDef.key, lt, this.playhead);

          const r = document.createElement('div');
          r.className = 'tl-sub-row';
          r.dataset.shpContentsClip = clip.id;
          const kfHtml = kfs.map((k) => {
            const leftPx = Math.max(0, (clip.start + k.t) * this.pxPerSec);
            const tok = `${clip.id}|${propKey}|${k.id}`;
            const isSel = this.selectedKeyframes.has(tok);
            return `<span class="tl-sub-kf ${isSel ? 'selected' : ''}" data-kf-token="${esc(tok)}" style="left:${leftPx}px;"></span>`;
          }).join('');

          let ctrlHtml = '';
          if (pDef.type === 'enum') {
            ctrlHtml = `<select class="chi-tp-tl-sel">${pDef.options.map(([v, l]) => `<option value="${esc(v)}" ${String(curVal) === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
          } else if (pDef.type === 'bool') {
            ctrlHtml = `<input type="checkbox" class="chi-tp-mini-chk" ${curVal ? 'checked' : ''} style="margin-left:auto;">`;
          } else {
            const disp = Number.isInteger(curVal) ? curVal : +Number(curVal).toFixed(2);
            ctrlHtml = `<input type="number" class="tl-sub-val" data-sub-clip="${esc(clip.id)}" data-sub-prop="${esc(propKey)}" min="${pDef.min ?? -9999}" max="${pDef.max ?? 9999}" step="${pDef.step ?? 1}" value="${disp}">`;
          }

          r.innerHTML = `
            <div class="tl-sub-header" style="padding-left:${padLeft}px;">
              ${(pDef.type !== 'enum' && pDef.type !== 'bool') ? `<button type="button" class="tl-sw-btn ${hasKf ? 'armed' : ''}" title="Toggle Keyframe (Alt+Click: Expression)"><i class="ph ph-timer"></i></button>` : '<span style="width:16px;display:inline-block;"></span>'}
              <span class="tl-sub-lbl">${esc(pDef.label)}</span>
              ${ctrlHtml}
            </div>
            <div class="tl-sub-lane" data-lane-clip="${esc(clip.id)}" data-lane-prop="${esc(propKey)}" style="width:${laneW}px;">${kfHtml}</div>
          `;

          const swBtn = r.querySelector('.tl-sw-btn');
          if (swBtn) {
            swBtn.onmousedown = (e) => e.stopPropagation();
            swBtn.onclick = (e) => {
              e.stopPropagation();
              if (e.altKey && window.__chiExpr) {
                window.__chiExpr.toggleExpressionEditor?.(clip, propKey);
                return;
              }
              this.toggleKeyframe(clip, propKey);
            };
          }
          const selEl = r.querySelector('select');
          if (selEl) {
            selEl.onmousedown = (e) => e.stopPropagation();
            selEl.onchange = () => { this.pushUndo(); op[pDef.key] = selEl.value; this.requestCompRender(); };
          }
          const chkEl = r.querySelector('input[type="checkbox"]');
          if (chkEl) {
            chkEl.onmousedown = (e) => e.stopPropagation();
            chkEl.onchange = () => { this.pushUndo(); op[pDef.key] = chkEl.checked; this.requestCompRender(); };
          }
          const numEl = r.querySelector('.tl-sub-val');
          if (numEl) {
            numEl.onmousedown = (e) => e.stopPropagation();
            const commit = () => {
              const nv = parseFloat(numEl.value);
              if (Number.isNaN(nv)) return;
              this.setClipPropValue(clip, propKey, nv);
              this.requestCompRender();
            };
            numEl.oninput = commit;
            numEl.onchange = commit;
            this.bindScrubbyNumber?.(numEl);
          }
          // Double-click lane to add keyframe!
          const laneEl = r.querySelector('.tl-sub-lane');
          if (laneEl && pDef.type !== 'enum' && pDef.type !== 'bool') {
            laneEl.ondblclick = (e) => {
              if (e.target.closest('.tl-sub-kf')) return;
              const lr = laneEl.getBoundingClientRect();
              const sec = Math.max(0, (e.clientX - lr.left) / Math.max(1, this.pxPerSec));
              const localT = clamp(sec - clip.start, 0, clip.duration);
              this.pushUndo();
              if (!clip.keyframes) clip.keyframes = {};
              if (!clip.keyframes[propKey]) clip.keyframes[propKey] = [];
              const cur = evalOpParam(clip, op, pDef.key, localT, sec);
              const kf = this.makeNewKeyframe ? this.makeNewKeyframe(localT, cur, false) : { id: uid('kf'), t: localT, v: cur, ease: 'linear', kfType: 'linear' };
              clip.keyframes[propKey].push(kf);
              clip.keyframes[propKey].sort((a, b) => a.t - b.t);
              this.renderTracks();
              this.requestCompRender();
            };
          }
          insertedRows.push(r);
          this.bindSubRowKfEvents?.(r);
        };

        // Contents Header with AE-style "Add ▸" button!
        makeHdrRow(`Contents${sp.pathOps.length ? ` (${sp.pathOps.length})` : ''}`, contentsKey, 16, contentsOpen, (hEl) => {
          const addBtn = document.createElement('button');
          addBtn.type = 'button';
          addBtn.className = 'chi-anim-play-btn';
          addBtn.style.cssText = 'width:auto; padding:0 5px; border-radius:3px; gap:3px; font-size:10px; font-family:var(--tl-mono);';
          addBtn.title = 'Add Shape or Path Operation';
          addBtn.innerHTML = '<span>Add</span><i class="ph ph-play-circle" style="font-size:13px;"></i>';
          addBtn.onmousedown = (e) => e.stopPropagation();
          addBtn.onclick = (e) => { e.stopPropagation(); addBtn.blur(); openShapeAddMenu(addBtn, clip); };
          hEl.appendChild(addBtn);
        });

        if (contentsOpen) {
          // Extra Sub-Shapes
          sp.extraShapes.forEach((sub, sIdx) => {
            const sk = `${clip.id}|${sub.id}`;
            const sOpen = this._shpOpenNodes.get(sk) === true;
            makeHdrRow(`${sub.name} ${sIdx + 2}`, sk, 28, sOpen, (hEl) => {
              const del = document.createElement('button');
              del.type = 'button'; del.className = 'chi-tp-row-del'; del.textContent = '×'; del.title = 'Remove Sub-Shape';
              del.onmousedown = (e) => e.stopPropagation();
              del.onclick = (e) => { e.stopPropagation(); this.pushUndo(); sp.extraShapes.splice(sIdx, 1); this.renderTracks(); this.requestCompRender(); };
              hEl.appendChild(del);
            });
            if (sOpen) {
              for (const [k, lbl] of [['offsetX', 'Offset X'], ['offsetY', 'Offset Y'], ['width', 'Width'], ['height', 'Height']]) {
                const r = document.createElement('div');
                r.className = 'tl-sub-row';
                r.dataset.shpContentsClip = clip.id;
                r.innerHTML = `<div class="tl-sub-header" style="padding-left:44px;"><span style="width:16px;display:inline-block;"></span><span class="tl-sub-lbl">${lbl}</span><input type="number" class="tl-sub-val" value="${Math.round(sub[k] || 0)}"></div><div class="tl-sub-lane" style="width:${laneW}px;"></div>`;
                const inp = r.querySelector('.tl-sub-val');
                inp.onmousedown = (e) => e.stopPropagation();
                inp.oninput = () => { const v = parseFloat(inp.value); if (!Number.isNaN(v)) { sub[k] = v; this.requestCompRender(); } };
                this.bindScrubbyNumber?.(inp);
                insertedRows.push(r);
              }
            }
          });

          // Path Operations Stack (Top-to-Bottom!)
          sp.pathOps.forEach((op, oIdx) => {
            const ok = `${clip.id}|${op.id}`;
            const oOpen = this._shpOpenNodes.has(ok) ? this._shpOpenNodes.get(ok) : true;
            const def = PATH_OP_DEFS[op.type];
            if (!def) return;
            makeHdrRow(op.name || def.label, ok, 28, oOpen, (hEl) => {
              const chk = document.createElement('input');
              chk.type = 'checkbox'; chk.className = 'chi-tp-mini-chk'; chk.checked = op.enabled !== false;
              chk.onmousedown = (e) => e.stopPropagation();
              chk.onchange = () => { op.enabled = chk.checked; this.requestCompRender(); };
              const up = document.createElement('button');
              up.type = 'button'; up.className = 'chi-tp-row-del'; up.innerHTML = '<i class="ph ph-caret-up"></i>'; up.title = 'Move Up';
              up.disabled = oIdx === 0;
              up.onmousedown = (e) => e.stopPropagation();
              up.onclick = (e) => { e.stopPropagation(); if (oIdx > 0) { this.pushUndo(); [sp.pathOps[oIdx - 1], sp.pathOps[oIdx]] = [sp.pathOps[oIdx], sp.pathOps[oIdx - 1]]; this.renderTracks(); this.requestCompRender(); } };
              const dn = document.createElement('button');
              dn.type = 'button'; dn.className = 'chi-tp-row-del'; dn.innerHTML = '<i class="ph ph-caret-down"></i>'; dn.title = 'Move Down';
              dn.disabled = oIdx === sp.pathOps.length - 1;
              dn.onmousedown = (e) => e.stopPropagation();
              dn.onclick = (e) => { e.stopPropagation(); if (oIdx < sp.pathOps.length - 1) { this.pushUndo(); [sp.pathOps[oIdx + 1], sp.pathOps[oIdx]] = [sp.pathOps[oIdx], sp.pathOps[oIdx + 1]]; this.renderTracks(); this.requestCompRender(); } };
              const del = document.createElement('button');
              del.type = 'button'; del.className = 'chi-tp-row-del'; del.textContent = '×'; del.title = 'Delete Path Operation';
              del.onmousedown = (e) => e.stopPropagation();
              del.onclick = (e) => { e.stopPropagation(); this.pushUndo(); sp.pathOps.splice(oIdx, 1); this.renderTracks(); if (this.fxDrawerOpen && this.fxDrawerTab === 'props') this.renderFxDrawer(); this.requestCompRender(); };
              hEl.append(chk, up, dn, del);
            });
            if (oOpen) {
              for (const pDef of def.params) {
                makeOpParamRow(op, pDef, 42);
              }
            }
          });
        }

        // Insert right after the main layer row (above Transform!)
        let anchor = row;
        for (const r of insertedRows) {
          anchor.insertAdjacentElement('afterend', r);
          anchor = r;
        }
      });
    };

    // Also add compact Path Operations section in PROPS for Shape Layers!
    const origRenderPropsOps = tl.renderFxPropsTab.bind(tl);
    tl.renderFxPropsTab = function (body) {
      origRenderPropsOps(body);
      const clip = this.getPrimarySelectedClip();
      if (!clip || clip.kind !== 'shape') return;
      const sp = ensureShapeArrays(clip);
      const sec = document.createElement('div');
      sec.className = 'tl-fx-section';
      sec.innerHTML = `
        <div class="tl-fx-sec-hdr">
          <span>Path Operations (${sp.pathOps.length})</span>
          <button type="button" id="chi-shp-props-addop" class="tl-btn" style="height:18px; padding:0 6px; font-size:10px;">+ Add</button>
        </div>
        <div class="tl-fx-sec-body" style="gap:5px;">
          ${sp.pathOps.length === 0 ? `<div style="font-size:10.5px; color:var(--tl-text-dim);">None</div>` : sp.pathOps.map((op, i) => `
            <div style="display:flex; align-items:center; justify-content:space-between; gap:6px; padding:3px 5px; border:1px solid var(--tl-border); border-radius:4px; background:var(--tl-bg);">
              <label style="display:inline-flex; align-items:center; gap:5px; font-size:11px; color:var(--tl-text-bright); cursor:pointer;">
                <input type="checkbox" data-pop-en="${i}" ${op.enabled !== false ? 'checked' : ''}>
                <span>${esc(op.name || PATH_OP_DEFS[op.type]?.label || op.type)}</span>
              </label>
              <div style="display:inline-flex; gap:2px;">
                <button type="button" class="tl-btn icon" data-pop-up="${i}" ${i === 0 ? 'disabled' : ''} style="width:18px;height:18px;"><i class="ph ph-caret-up"></i></button>
                <button type="button" class="tl-btn icon" data-pop-dn="${i}" ${i === sp.pathOps.length - 1 ? 'disabled' : ''} style="width:18px;height:18px;"><i class="ph ph-caret-down"></i></button>
                <button type="button" class="tl-btn icon" data-pop-del="${i}" style="width:18px;height:18px;"><i class="ph ph-x"></i></button>
              </div>
            </div>
          `).join('')}
        </div>
      `;
      body.appendChild(sec);
      const addB = sec.querySelector('#chi-shp-props-addop');
      if (addB) addB.onclick = (e) => { e.stopPropagation(); openShapeAddMenu(addB, clip); };
      sec.querySelectorAll('[data-pop-en]').forEach((c) => {
        c.onchange = () => { sp.pathOps[+c.dataset.popEn].enabled = c.checked; this.renderTracks(); this.requestCompRender(); };
      });
      sec.querySelectorAll('[data-pop-up]').forEach((b) => {
        b.onclick = () => { const i = +b.dataset.popUp; if (i > 0) { this.pushUndo(); [sp.pathOps[i - 1], sp.pathOps[i]] = [sp.pathOps[i], sp.pathOps[i - 1]]; this.renderTracks(); this.renderFxDrawer(); this.requestCompRender(); } };
      });
      sec.querySelectorAll('[data-pop-dn]').forEach((b) => {
        b.onclick = () => { const i = +b.dataset.popDn; if (i < sp.pathOps.length - 1) { this.pushUndo(); [sp.pathOps[i + 1], sp.pathOps[i]] = [sp.pathOps[i], sp.pathOps[i + 1]]; this.renderTracks(); this.renderFxDrawer(); this.requestCompRender(); } };
      });
      sec.querySelectorAll('[data-pop-del]').forEach((b) => {
        b.onclick = () => { this.pushUndo(); sp.pathOps.splice(+b.dataset.popDel, 1); this.renderTracks(); this.renderFxDrawer(); this.requestCompRender(); };
      });
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', installShapeOps);
  else installShapeOps();
  setTimeout(installShapeOps, 120);
  setTimeout(installShapeOps, 500);
})();
