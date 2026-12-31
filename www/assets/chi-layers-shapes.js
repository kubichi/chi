/* ==========================================================================
   chi — Phase 3 Upgraded: Full After Effects Shapes (12 Shapes + Per-Corner
   Resize + 4 Live Corner Roundness Dots + Trim Paths + Repeater), Null Objects,
   Anchor Point Tool (Y), Pen Tool, and AE Timeline Parenting + Spiral Pick-Whip
   ========================================================================== */
(function () {
  'use strict';

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const uid = (p) => `${p}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function evalCubicBezier(x, x1, y1, x2, y2) {
    const tTarget = clamp(x, 0, 1);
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
      u = clamp(u - e / d, 0, 1);
    }
    let lo = 0, hi = 1;
    u = tTarget;
    for (let i = 0; i < 14; i++) {
      const xVal = sx(u);
      if (Math.abs(xVal - tTarget) < 1e-5) break;
      if (xVal < tTarget) lo = u; else hi = u;
      u = 0.5 * (lo + hi);
    }
    return sy(u);
  }

  function evalKf(baseVal, kfs, localT) {
    if (!kfs || kfs.length === 0) return baseVal;
    if (localT <= kfs[0].t) return kfs[0].v;
    if (localT >= kfs[kfs.length - 1].t) return kfs[kfs.length - 1].v;
    for (let i = 0; i < kfs.length - 1; i++) {
      const a = kfs[i], b = kfs[i + 1];
      if (localT >= a.t && localT <= b.t) {
        if (a.ease === 'hold' || a.outType === 'hold' || typeof a.v !== 'number' || typeof b.v !== 'number') return a.v;
        const frac = clamp((localT - a.t) / Math.max(1e-5, b.t - a.t), 0, 1);
        let e = frac;
        if (a.ease !== 'linear') {
          const bz = Array.isArray(a.bezier) && a.bezier.length === 4 ? a.bezier :
            (a.ease === 'easeIn' ? [0.42, 0, 1, 1] : a.ease === 'easeOut' ? [0, 0, 0.58, 1] : [0.33, 0, 0.67, 1]);
          e = evalCubicBezier(frac, bz[0], bz[1], bz[2], bz[3]);
        }
        return a.v + (b.v - a.v) * e;
      }
    }
    return kfs[kfs.length - 1].v;
  }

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
  function matInv(m) {
    const det = m.a * m.d - m.b * m.c;
    if (Math.abs(det) < 1e-8) return matId();
    const id = 1 / det;
    return {
      a: m.d * id, b: -m.b * id,
      c: -m.c * id, d: m.a * id,
      e: (m.c * m.f - m.d * m.e) * id,
      f: (m.b * m.e - m.a * m.f) * id,
    };
  }
  function matApply(m, x, y) {
    return { x: m.a * x + m.c * y + m.e, y: m.b * x + m.d * y + m.f };
  }

  const SHAPE_TYPES = [
    { id: 'rect', label: 'Rectangle', icon: 'ph-square' },
    { id: 'roundRect', label: 'Rounded Rect', icon: 'ph-bounding-box' },
    { id: 'ellipse', label: 'Ellipse', icon: 'ph-circle' },
    { id: 'triangle', label: 'Triangle', icon: 'ph-triangle' },
    { id: 'polygon', label: 'Polygon', icon: 'ph-polygon' },
    { id: 'star', label: 'Star', icon: 'ph-star' },
    { id: 'arrow', label: 'Arrow', icon: 'ph-arrow-right' },
    { id: 'cross', label: 'Plus / Cross', icon: 'ph-plus' },
    { id: 'line', label: 'Line', icon: 'ph-minus' },
    { id: 'path', label: 'Custom Path (Pen)', icon: 'ph-pen-nib' },
  ];

  function defaultShapeProps(type = 'rect') {
    const isRound = type === 'roundRect';
    const isLine = type === 'line';
    const isRing = type === 'ring';
    return {
      type,
      width: type === 'capsule' ? 360 : (type === 'arrow' ? 320 : 300),
      height: type === 'capsule' ? 120 : (type === 'arrow' ? 160 : 220),
      roundness: isRound ? 36 : 0,
      points: type === 'star' ? 5 : 6,
      innerRadius: 48,
      fillMode: (isLine || isRing) ? 'none' : 'solid',
      fillColor: '#ffffff',
      fillColor2: '#5ba8ff',
      gradientAngle: 45,
      gradStartX: null,
      gradStartY: null,
      gradEndX: null,
      gradEndY: null,
      gradHighlightLen: 0,
      gradHighlightAngle: 0,
      gradStops: [
        { pos: 0, color: '#ffffff', alpha: 100 },
        { pos: 100, color: '#5ba8ff', alpha: 100 },
      ],
      fillOpacity: 100,
      strokeEnabled: isLine || isRing,
      strokeMode: 'solid',
      strokeColor: '#5ba8ff',
      strokeGradStops: [
        { pos: 0, color: '#ffffff', alpha: 100 },
        { pos: 100, color: '#5ba8ff', alpha: 100 },
      ],
      strokeWidth: isRing ? 24 : (isLine ? 8 : 6),
      dashLen: 0,
      dashGap: 0,
      dashOffset: 0,
      lineCap: 'round',
      trimStart: 0,
      trimEnd: 100,
      trimOffset: 0,
      repeaterCopies: 1,
      repeaterOffsetX: 40,
      repeaterOffsetY: 0,
      repeaterScale: 100,
      repeaterRotation: 0,
      repeaterOpacity: 100,
      pathPoints: [],
      closed: true,
    };
  }

  function getShapeKeyframeSpecs(clip) {
    const sp = { ...defaultShapeProps(), ...(clip.shapeProps || {}) };
    const specs = [
      { prop: 'shp:width', label: 'Width', valueType: 'number', min: 2, max: 4000, step: 1 },
      { prop: 'shp:height', label: 'Height', valueType: 'number', min: 2, max: 4000, step: 1 },
    ];
    if (sp.type === 'rect' || sp.type === 'roundRect') {
      specs.push({ prop: 'shp:roundness', label: 'Roundness', valueType: 'number', min: 0, max: 500, step: 1 });
    }
    if (sp.type === 'polygon' || sp.type === 'star') {
      specs.push({ prop: 'shp:points', label: 'Points', valueType: 'number', min: 3, max: 32, step: 1 });
    }
    if (sp.type === 'star') {
      specs.push({ prop: 'shp:innerRadius', label: 'Inner Radius %', valueType: 'number', min: 5, max: 95, step: 1 });
    }
    specs.push(
      { prop: 'shp:fillColor', label: 'Fill Color', valueType: 'color' },
      { prop: 'shp:fillOpacity', label: 'Fill Opacity %', valueType: 'number', min: 0, max: 100, step: 1 },
      { prop: 'shp:strokeColor', label: 'Stroke Color', valueType: 'color' },
      { prop: 'shp:strokeWidth', label: 'Stroke Width', valueType: 'number', min: 0, max: 200, step: 0.5 },
      { prop: 'shp:trimStart', label: 'Trim Start %', valueType: 'number', min: 0, max: 100, step: 0.5 },
      { prop: 'shp:trimEnd', label: 'Trim End %', valueType: 'number', min: 0, max: 100, step: 0.5 },
      { prop: 'shp:trimOffset', label: 'Trim Offset °', valueType: 'number', min: -720, max: 720, step: 1 },
      { prop: 'shp:repeaterCopies', label: 'Repeater Copies', valueType: 'number', min: 1, max: 24, step: 1 },
      { prop: 'shp:repeaterOffsetX', label: 'Repeater X', valueType: 'number', min: -1000, max: 1000, step: 1 },
      { prop: 'shp:repeaterOffsetY', label: 'Repeater Y', valueType: 'number', min: -1000, max: 1000, step: 1 },
      { prop: 'shp:repeaterRotation', label: 'Repeater Rot °', valueType: 'number', min: -180, max: 180, step: 1 },
    );
    return specs;
  }

  function pushVertsSubdivided(out, verts, closed = true, sub = 8) {
    const segCount = closed ? verts.length : verts.length - 1;
    for (let i = 0; i < segCount; i++) {
      const a = verts[i], b = verts[(i + 1) % verts.length];
      for (let j = 0; j < sub; j++) {
        const f = j / sub;
        out.push({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f });
      }
    }
    if (closed) out.push({ ...verts[0] });
    else out.push({ ...verts[verts.length - 1] });
  }

  function normPenPt(p) {
    return {
      x: Number(p?.x) || 0,
      y: Number(p?.y) || 0,
      inX: Number(p?.inX) || 0,
      inY: Number(p?.inY) || 0,
      outX: Number(p?.outX) || 0,
      outY: Number(p?.outY) || 0,
      broken: Boolean(p?.broken),
    };
  }

  function evalCubicPt(p0, p1, u) {
    const x0 = p0.x, y0 = p0.y;
    const c1x = p0.x + (p0.outX || 0), c1y = p0.y + (p0.outY || 0);
    const c2x = p1.x + (p1.inX || 0), c2y = p1.y + (p1.inY || 0);
    const x3 = p1.x, y3 = p1.y;
    const m = 1 - u;
    const m2 = m * m, u2 = u * u;
    return {
      x: m2 * m * x0 + 3 * m2 * u * c1x + 3 * m * u2 * c2x + u2 * u * x3,
      y: m2 * m * y0 + 3 * m2 * u * c1y + 3 * m * u2 * c2y + u2 * u * y3,
    };
  }

  function splitCubicSegmentAt(p0, p1, u) {
    const x0 = p0.x, y0 = p0.y;
    const c1x = p0.x + (p0.outX || 0), c1y = p0.y + (p0.outY || 0);
    const c2x = p1.x + (p1.inX || 0), c2y = p1.y + (p1.inY || 0);
    const x3 = p1.x, y3 = p1.y;
    const lerp = (a, b) => a + (b - a) * u;
    const p01x = lerp(x0, c1x), p01y = lerp(y0, c1y);
    const p12x = lerp(c1x, c2x), p12y = lerp(c1y, c2y);
    const p23x = lerp(c2x, x3), p23y = lerp(c2y, y3);
    const p012x = lerp(p01x, p12x), p012y = lerp(p01y, p12y);
    const p123x = lerp(p12x, p23x), p123y = lerp(p12y, p23y);
    const mx = lerp(p012x, p123x), my = lerp(p012y, p123y);
    return {
      p0Out: { x: p01x - x0, y: p01y - y0 },
      mid: { x: mx, y: my, inX: p012x - mx, inY: p012y - my, outX: p123x - mx, outY: p123y - my, broken: false },
      p1In: { x: p23x - x3, y: p23y - y3 },
    };
  }

  function buildParametricBezierPoints(type, width, height, roundness = 0, ptsCount = 5, innerPct = 48) {
    const hw = Math.max(2, Number(width) || 300) / 2;
    const hh = Math.max(2, Number(height) || 220) / 2;
    const K = 0.5522847498;
    const mk = (x, y, inX = 0, inY = 0, outX = 0, outY = 0) => ({
      x: +x.toFixed(1), y: +y.toFixed(1),
      inX: +inX.toFixed(1), inY: +inY.toFixed(1),
      outX: +outX.toFixed(1), outY: +outY.toFixed(1),
      broken: false,
    });
    if (type === 'line') {
      return { closed: false, points: [mk(-hw, 0), mk(hw, 0)] };
    }
    if (type === 'ellipse' || type === 'ring') {
      return {
        closed: true,
        points: [
          mk(0, -hh, -hw * K, 0, hw * K, 0),
          mk(hw, 0, 0, -hh * K, 0, hh * K),
          mk(0, hh, hw * K, 0, -hw * K, 0),
          mk(-hw, 0, 0, hh * K, 0, -hh * K),
        ],
      };
    }
    if (type === 'triangle') {
      return { closed: true, points: [mk(0, -hh), mk(hw, hh), mk(-hw, hh)] };
    }
    if (type === 'arrow') {
      const sy = hh * 0.42, hx = hw * 0.22;
      return {
        closed: true,
        points: [
          mk(-hw, -sy), mk(hx, -sy), mk(hx, -hh),
          mk(hw, 0), mk(hx, hh), mk(hx, sy), mk(-hw, sy),
        ],
      };
    }
    if (type === 'cross') {
      const ax = hw * 0.34, ay = hh * 0.34;
      return {
        closed: true,
        points: [
          mk(-ax, -hh), mk(ax, -hh), mk(ax, -ay),
          mk(hw, -ay), mk(hw, ay), mk(ax, ay),
          mk(ax, hh), mk(-ax, hh), mk(-ax, ay),
          mk(-hw, ay), mk(-hw, -ay), mk(-ax, -ay),
        ],
      };
    }
    if (type === 'polygon' || type === 'star') {
      const n = clamp(Math.round(ptsCount || 5), 3, 32);
      const pts = [];
      if (type === 'polygon') {
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 - Math.PI / 2;
          pts.push(mk(Math.cos(a) * hw, Math.sin(a) * hh));
        }
      } else {
        const ir = clamp(innerPct || 48, 5, 95) / 100;
        for (let i = 0; i < n * 2; i++) {
          const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2;
          const rm = i % 2 === 0 ? 1 : ir;
          pts.push(mk(Math.cos(a) * hw * rm, Math.sin(a) * hh * rm));
        }
      }
      return { closed: true, points: pts };
    }
    const r = clamp(Number(roundness) || 0, 0, Math.min(hw, hh));
    if (r > 0.5) {
      const k = r * K;
      return {
        closed: true,
        points: [
          mk(-hw + r, -hh, -k, 0, 0, 0),
          mk(hw - r, -hh, 0, 0, k, 0),
          mk(hw, -hh + r, 0, -k, 0, 0),
          mk(hw, hh - r, 0, 0, 0, k),
          mk(hw - r, hh, k, 0, 0, 0),
          mk(-hw + r, hh, 0, 0, -k, 0),
          mk(-hw, hh - r, 0, k, 0, 0),
          mk(-hw, -hh + r, 0, 0, 0, -k),
        ],
      };
    }
    return { closed: true, points: [mk(-hw, -hh), mk(hw, -hh), mk(hw, hh), mk(-hw, hh)] };
  }

  function sampleCubicBezierPath(out, rawPts, closed = false, sub = 28) {
    if (!rawPts || rawPts.length < 2) return;
    const segCount = closed ? rawPts.length : rawPts.length - 1;
    for (let i = 0; i < segCount; i++) {
      const a = rawPts[i];
      const b = rawPts[(i + 1) % rawPts.length];
      const curved = Math.hypot(a.outX || 0, a.outY || 0) > 0.25 || Math.hypot(b.inX || 0, b.inY || 0) > 0.25;
      const steps = curved ? sub : 8;
      for (let j = 0; j < steps; j++) {
        const u = j / steps;
        if (curved) out.push(evalCubicPt(a, b, u));
        else out.push({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u });
      }
    }
    const last = closed ? rawPts[0] : rawPts[rawPts.length - 1];
    out.push({ x: last.x, y: last.y });
  }

  function sampleShapePolyline(sp, sw, sh, roundness, ptsCount, innerPct, scale) {
    const type = sp.type || 'rect';
    const hw = (sw * scale) / 2;
    const hh = (sh * scale) / 2;
    const out = [];

    if (type === 'line') {
      const steps = 32;
      for (let i = 0; i <= steps; i++) out.push({ x: -hw + (i / steps) * sw * scale, y: 0 });
      return { pts: out, closed: false };
    }

    if (type === 'path' && Array.isArray(sp.pathPoints) && sp.pathPoints.length >= 2) {
      const raw = sp.pathPoints.map((p) => ({
        x: (p.x || 0) * scale,
        y: (p.y || 0) * scale,
        inX: (p.inX || 0) * scale,
        inY: (p.inY || 0) * scale,
        outX: (p.outX || 0) * scale,
        outY: (p.outY || 0) * scale,
      }));
      const closed = sp.closed === true && raw.length >= 3;
      sampleCubicBezierPath(out, raw, closed, 48);
      return { pts: out, closed };
    }

    if (type === 'ellipse' || type === 'ring') {
      const N = 96;
      for (let i = 0; i <= N; i++) {
        const a = (i / N) * Math.PI * 2 - Math.PI / 2;
        out.push({ x: Math.cos(a) * hw, y: Math.sin(a) * hh });
      }
      return { pts: out, closed: true };
    }

    if (type === 'triangle') {
      pushVertsSubdivided(out, [{ x: 0, y: -hh }, { x: hw, y: hh }, { x: -hw, y: hh }], true, 10);
      return { pts: out, closed: true };
    }

    if (type === 'arrow') {
      const sy = hh * 0.42;
      const hx = hw * 0.22;
      pushVertsSubdivided(out, [
        { x: -hw, y: -sy }, { x: hx, y: -sy }, { x: hx, y: -hh },
        { x: hw, y: 0 },
        { x: hx, y: hh }, { x: hx, y: sy }, { x: -hw, y: sy },
      ], true, 8);
      return { pts: out, closed: true };
    }

    if (type === 'cross') {
      const ax = hw * 0.34, ay = hh * 0.34;
      pushVertsSubdivided(out, [
        { x: -ax, y: -hh }, { x: ax, y: -hh }, { x: ax, y: -ay },
        { x: hw, y: -ay }, { x: hw, y: ay }, { x: ax, y: ay },
        { x: ax, y: hh }, { x: -ax, y: hh }, { x: -ax, y: ay },
        { x: -hw, y: ay }, { x: -hw, y: -ay }, { x: -ax, y: -ay },
      ], true, 6);
      return { pts: out, closed: true };
    }

    if (type === 'polygon' || type === 'star') {
      const n = clamp(Math.round(ptsCount || 5), 3, 32);
      const verts = [];
      if (type === 'polygon') {
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 - Math.PI / 2;
          verts.push({ x: Math.cos(a) * hw, y: Math.sin(a) * hh });
        }
      } else {
        const ir = clamp(innerPct || 48, 5, 95) / 100;
        for (let i = 0; i < n * 2; i++) {
          const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2;
          const rMul = (i % 2 === 0) ? 1 : ir;
          verts.push({ x: Math.cos(a) * hw * rMul, y: Math.sin(a) * hh * rMul });
        }
      }
      pushVertsSubdivided(out, verts, true, 8);
      return { pts: out, closed: true };
    }

    // Rectangle, Rounded Rect, Capsule (full radius)
    const r = type === 'capsule'
      ? Math.min(hw, hh)
      : clamp((roundness || 0) * scale, 0, Math.min(hw, hh));
    const pushSeg = (ax, ay, bx, by, sub = 8) => {
      for (let i = 0; i < sub; i++) {
        const f = i / sub;
        out.push({ x: ax + (bx - ax) * f, y: ay + (by - ay) * f });
      }
    };
    const pushArc = (cx, cy, a0, a1, sub = 10) => {
      for (let i = 0; i < sub; i++) {
        const a = a0 + (a1 - a0) * (i / sub);
        out.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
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
    out.push({ x: -hw + r, y: -hh });
    return { pts: out, closed: true };
  }

  function traceTrimmedPolyline(ctx, pts, closed, tStartPct, tEndPct, tOffsetDeg) {
    if (!pts || pts.length < 2) return;
    const lo = clamp(Math.min(tStartPct, tEndPct), 0, 100) / 100;
    const hi = clamp(Math.max(tStartPct, tEndPct), 0, 100) / 100;
    if (hi - lo < 1e-4) return;
    if (lo <= 1e-4 && hi >= 0.9999) {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      if (closed) ctx.closePath();
      return;
    }
    const cum = [0];
    let total = 0;
    for (let i = 1; i < pts.length; i++) {
      total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
      cum.push(total);
    }
    if (total < 1e-4) return;
    const pointAt = (dist) => {
      const d = clamp(dist, 0, total);
      let idx = 0;
      while (idx < cum.length - 2 && cum[idx + 1] < d) idx++;
      const f = clamp((d - cum[idx]) / Math.max(1e-6, cum[idx + 1] - cum[idx]), 0, 1);
      return { x: pts[idx].x + (pts[idx + 1].x - pts[idx].x) * f, y: pts[idx].y + (pts[idx + 1].y - pts[idx].y) * f };
    };
    const off = (((tOffsetDeg || 0) / 360) % 1 + 1) % 1;
    const spans = [];
    if (closed) {
      const s0 = (lo + off) % 1, s1 = (hi + off) % 1;
      if (s1 > s0) spans.push([s0, s1]);
      else { spans.push([s0, 1]); spans.push([0, s1]); }
    } else spans.push([lo, hi]);
    ctx.beginPath();
    for (const [u0, u1] of spans) {
      if (u1 - u0 < 1e-4) continue;
      const d0 = u0 * total, d1 = u1 * total;
      const p0 = pointAt(d0);
      ctx.moveTo(p0.x, p0.y);
      for (let i = 1; i < cum.length; i++) if (cum[i] > d0 && cum[i] < d1) ctx.lineTo(pts[i].x, pts[i].y);
      const p1 = pointAt(d1);
      ctx.lineTo(p1.x, p1.y);
    }
  }

  function traceNativeVectorShape(ctx, sp, sw, sh, roundness, scale) {
    const type = sp.type || 'rect';
    const hw = (sw * scale) / 2;
    const hh = (sh * scale) / 2;
    if (type === 'path' && Array.isArray(sp.pathPoints) && sp.pathPoints.length >= 2) {
      const raw = sp.pathPoints;
      const closed = sp.closed === true && raw.length >= 3;
      ctx.beginPath();
      ctx.moveTo((raw[0].x || 0) * scale, (raw[0].y || 0) * scale);
      const segCount = closed ? raw.length : raw.length - 1;
      for (let i = 0; i < segCount; i++) {
        const a = raw[i];
        const b = raw[(i + 1) % raw.length];
        const c1x = ((a.x || 0) + (a.outX || 0)) * scale;
        const c1y = ((a.y || 0) + (a.outY || 0)) * scale;
        const c2x = ((b.x || 0) + (b.inX || 0)) * scale;
        const c2y = ((b.y || 0) + (b.inY || 0)) * scale;
        ctx.bezierCurveTo(c1x, c1y, c2x, c2y, (b.x || 0) * scale, (b.y || 0) * scale);
      }
      if (closed) ctx.closePath();
      return true;
    }
    if (type === 'ellipse') {
      ctx.beginPath();
      ctx.ellipse(0, 0, Math.max(0.5, hw), Math.max(0.5, hh), 0, 0, Math.PI * 2);
      ctx.closePath();
      return true;
    }
    if (type === 'rect' || type === 'roundRect') {
      const r = clamp((roundness || 0) * scale, 0, Math.min(hw, hh));
      ctx.beginPath();
      if (r > 0.25 && ctx.roundRect) ctx.roundRect(-hw, -hh, hw * 2, hh * 2, r);
      else ctx.rect(-hw, -hh, hw * 2, hh * 2);
      ctx.closePath();
      return true;
    }
    if (type === 'line') {
      ctx.beginPath();
      ctx.moveTo(-hw, 0);
      ctx.lineTo(hw, 0);
      return true;
    }
    return false;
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
    const a = clamp(Number(alphaPct ?? 100) / 100, 0, 1);
    return `rgba(${r},${g},${b},${a.toFixed(3)})`;
  }

  function getShapeGradStops(sp, forStroke = false) {
    const arr = forStroke ? sp.strokeGradStops : sp.gradStops;
    if (Array.isArray(arr) && arr.length >= 2) return arr;
    if (forStroke) {
      return [
        { pos: 0, color: sp.strokeColor || '#5ba8ff', alpha: 100 },
        { pos: 100, color: sp.fillColor2 || '#ffffff', alpha: 0 },
      ];
    }
    return [
      { pos: 0, color: sp.fillColor || '#ffffff', alpha: 100 },
      { pos: 100, color: sp.fillColor2 || '#5ba8ff', alpha: 100 },
    ];
  }

  function getShapeGradEndpointsLocal(sp, sw, sh, mode) {
    const halfW = Math.max(4, sw / 2);
    const halfH = Math.max(4, sh / 2);
    const isRadial = mode === 'radial';
    if (typeof sp.gradStartX === 'number' && typeof sp.gradStartY === 'number' && typeof sp.gradEndX === 'number' && typeof sp.gradEndY === 'number') {
      return { sx: sp.gradStartX, sy: sp.gradStartY, ex: sp.gradEndX, ey: sp.gradEndY };
    }
    if (isRadial) {
      return { sx: 0, sy: 0, ex: Math.max(halfW, halfH), ey: 0 };
    }
    const ang = ((sp.gradientAngle ?? 45) * Math.PI) / 180;
    const r = Math.hypot(halfW, halfH) * 0.72;
    return {
      sx: -Math.cos(ang) * r,
      sy: -Math.sin(ang) * r,
      ex: Math.cos(ang) * r,
      ey: Math.sin(ang) * r,
    };
  }

  function buildShapeCanvasGradient(ctx, mode, sp, sw, sh, scale, stops) {
    const ep = getShapeGradEndpointsLocal(sp, sw, sh, mode);
    const sx = ep.sx * scale, sy = ep.sy * scale;
    const ex = ep.ex * scale, ey = ep.ey * scale;
    let g;
    if (mode === 'radial') {
      const r = Math.max(2, Math.hypot(ex - sx, ey - sy));
      const hlLen = clamp(Number(sp.gradHighlightLen || 0), -95, 95) / 100;
      const hlAng = ((Number(sp.gradHighlightAngle || 0)) * Math.PI) / 180;
      const fx = sx + Math.cos(hlAng) * r * hlLen;
      const fy = sy + Math.sin(hlAng) * r * hlLen;
      g = ctx.createRadialGradient(fx, fy, 0, sx, sy, r);
    } else {
      g = ctx.createLinearGradient(sx, sy, ex, ey);
    }
    const sorted = [...stops].sort((a, b) => (a.pos ?? 0) - (b.pos ?? 0));
    for (const st of sorted) {
      g.addColorStop(clamp((Number(st.pos ?? 0)) / 100, 0, 1), hexAlphaToRgba(st.color, st.alpha ?? 100));
    }
    return g;
  }

  function renderShapeClipToCtx(ctx, clip, w, h, scale, localT) {
    const sp = { ...defaultShapeProps(), ...(clip.shapeProps || {}) };
    const kf = clip.keyframes || {};
    const ev = (key, defVal) => {
      const list = kf[`shp:${key}`];
      return (list && list.length > 0) ? evalKf(sp[key] ?? defVal, list, localT) : (sp[key] ?? defVal);
    };

    const sw = Math.max(2, Number(ev('width', 300)));
    const sh = Math.max(2, Number(ev('height', 220)));
    const roundness = Math.max(0, Number(ev('roundness', 0)));
    const ptsCount = Number(ev('points', 5));
    const innerPct = Number(ev('innerRadius', 48));
    const fillColor = String(ev('fillColor', '#ffffff'));
    const fillColor2 = String(ev('fillColor2', '#5ba8ff'));
    const fillOpacity = clamp(Number(ev('fillOpacity', 100)), 0, 100) / 100;
    const strokeColor = String(ev('strokeColor', '#5ba8ff'));
    const strokeWidth = Math.max(0, Number(ev('strokeWidth', 6))) * scale;
    const trimStart = Number(ev('trimStart', 0));
    const trimEnd = Number(ev('trimEnd', 100));
    const trimOffset = Number(ev('trimOffset', 0));
    const copies = clamp(Math.round(Number(ev('repeaterCopies', 1))), 1, 24);
    const repX = Number(ev('repeaterOffsetX', 40)) * scale;
    const repY = Number(ev('repeaterOffsetY', 0)) * scale;
    const repScale = clamp(Number(ev('repeaterScale', 100)), 10, 200) / 100;
    const repRot = (Number(ev('repeaterRotation', 0)) * Math.PI) / 180;
    const repOp = clamp(Number(ev('repeaterOpacity', 100)), 5, 100) / 100;

    const { pts, closed } = sampleShapePolyline(sp, sw, sh, roundness, ptsCount, innerPct, scale);
    if (pts.length < 2) return;

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const p of pts) {
      const cx = p.x / Math.max(0.01, scale);
      const cy = p.y / Math.max(0.01, scale);
      if (cx < minX) minX = cx; if (cx > maxX) maxX = cx;
      if (cy < minY) minY = cy; if (cy > maxY) maxY = cy;
    }
    clip._lastShapeBounds = {
      cx: (minX + maxX) / 2,
      cy: (minY + maxY) / 2,
      halfW: Math.max(12, (maxX - minX) / 2),
      halfH: Math.max(12, (maxY - minY) / 2),
    };

    const isTrimmed = Math.abs(trimStart) > 0.05 || Math.abs(100 - trimEnd) > 0.05;

    ctx.save();
    ctx.translate(w / 2, h / 2);

    for (let ci = 0; ci < copies; ci++) {
      ctx.save();
      if (ci > 0) {
        ctx.translate(repX * ci, repY * ci);
        if (repRot !== 0) ctx.rotate(repRot * ci);
        const sc = Math.pow(repScale, ci);
        ctx.scale(sc, sc);
        ctx.globalAlpha *= Math.pow(repOp, ci);
      }

      const canFill = sp.fillMode && sp.fillMode !== 'none' && fillOpacity > 0.001 && (closed || (sp.type === 'path' && (sp.pathPoints?.length || 0) >= 3));
      if (canFill) {
        ctx.save();
        ctx.globalAlpha *= fillOpacity;
        if (!traceNativeVectorShape(ctx, sp, sw, sh, roundness, scale)) {
          traceTrimmedPolyline(ctx, pts, true, 0, 100, 0);
        }
        if (sp.fillMode === 'linear' || sp.fillMode === 'radial') {
          ctx.fillStyle = buildShapeCanvasGradient(ctx, sp.fillMode, sp, sw, sh, scale, getShapeGradStops(sp, false));
        } else {
          ctx.fillStyle = fillColor;
        }
        ctx.fill();
        ctx.restore();
      }

      if ((sp.strokeEnabled || sp.type === 'line' || sp.type === 'ring' || isTrimmed) && strokeWidth > 0.05) {
        ctx.save();
        if (isTrimmed || !traceNativeVectorShape(ctx, sp, sw, sh, roundness, scale)) {
          traceTrimmedPolyline(ctx, pts, closed, trimStart, trimEnd, trimOffset);
        }
        if (sp.strokeMode === 'linear' || sp.strokeMode === 'radial') {
          ctx.strokeStyle = buildShapeCanvasGradient(ctx, sp.strokeMode, sp, sw, sh, scale, getShapeGradStops(sp, true));
        } else {
          ctx.strokeStyle = strokeColor;
        }
        ctx.lineWidth = strokeWidth;
        ctx.lineCap = sp.lineCap || 'round';
        ctx.lineJoin = 'round';
        if ((sp.dashLen || 0) > 0) {
          ctx.setLineDash([(sp.dashLen || 10) * scale, (sp.dashGap || sp.dashLen || 10) * scale]);
          ctx.lineDashOffset = (sp.dashOffset || 0) * scale;
        }
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function installLayersAndShapes() {
    const tl = window.__chi || window.__grainrad_timeline;
    if (!tl || tl._chiShapesInstalled) return;
    tl._chiShapesInstalled = true;

    tl.SHAPE_TYPES = SHAPE_TYPES;
    tl.defaultShapeProps = defaultShapeProps;
    tl.getShapeKeyframeSpecs = getShapeKeyframeSpecs;
    tl.renderShapeClipToCtx = renderShapeClipToCtx;
    tl.sampleShapePolyline = sampleShapePolyline;
    tl.buildParametricBezierPoints = buildParametricBezierPoints;
    tl.convertShapeToBezierPath = function (sp) {
      if (!sp || sp.type === 'path') return sp;
      const conv = buildParametricBezierPoints(
        sp.type || 'rect',
        sp.width || 300,
        sp.height || 220,
        sp.type === 'roundRect' ? (sp.roundness ?? 36) : (sp.roundness || 0),
        sp.points || (sp.type === 'star' ? 5 : 6),
        sp.innerRadius ?? 48
      );
      sp.type = 'path';
      sp.closed = conv.closed;
      sp.pathPoints = conv.points;
      return sp;
    };
    tl._penActiveVIdx = -1;
    tl._penHoverLocal = null;
    tl._penFinishedPath = false;

    // 1. Cycle-Safe Recursive 2D World Matrix (Anchor Point + Parenting!)
    tl.wouldCreateParentCycle = function (childId, candidateParentId) {
      if (!childId || !candidateParentId) return false;
      if (childId === candidateParentId) return true;
      const seen = new Set([childId]);
      let cur = this.clips.find((c) => c.id === candidateParentId);
      while (cur) {
        if (seen.has(cur.id)) return true;
        seen.add(cur.id);
        cur = cur.parentId ? this.clips.find((c) => c.id === cur.parentId) : null;
      }
      return false;
    };

    // Universal Layer Visibility & Posterize Time Time-Quantizer (Works on Nulls, Adjustment Layers, Keyframes, Expressions & Media!)
    tl.isClipVisibleOnTimeline = function (clip) {
      if (!clip) return false;
      const trk = this.tracks.find((t) => t.id === clip.trackId);
      if (!trk || !trk.visible) return false;
      if (trk.folderId) {
        const fld = this.tracks.find((f) => f.id === trk.folderId);
        if (fld && !fld.visible) return false;
      }
      return true;
    };

    tl.getPosterizedTimeForClip = function (clip, timeSec) {
      if (!clip || this._inPosterizeLookup) return timeSec;
      this._inPosterizeLookup = true;
      try {
        let minFps = Infinity;
        const scanFx = (c) => {
          if (!c?.effects || c.effects.length === 0) return;
          for (const fx of c.effects) {
            if (fx.enabled && fx.effectId === 'ae_posterize_time') {
              const p = fx.effectSettings?.ae?.ae_posterize_time || {};
              const kfKey = `fx:${fx.id}:ae.ae_posterize_time.frameRate`;
              const kfList = c.keyframes?.[kfKey];
              const lt = clamp(timeSec - c.start, 0, c.duration);
              const rawFps = (kfList && kfList.length > 0) ? evalKf(p.frameRate ?? 12, kfList, lt) : (p.frameRate ?? 12);
              const fps = Math.max(0.1, Number(rawFps) || 12);
              if (fps < minFps) minFps = fps;
            }
          }
        };
        // 1) Clip's own Posterize Time effect (including on Nulls!)
        if (clip.kind !== 'null' || this.isClipVisibleOnTimeline(clip)) {
          scanFx(clip);
        }
        // 2) Active visible Adjustment Layers stacked ABOVE this clip (lower track index = higher in AE stack)
        const clipTrkIdx = this.tracks.findIndex((t) => t.id === clip.trackId);
        if (clipTrkIdx > 0) {
          for (let ti = 0; ti < clipTrkIdx; ti++) {
            const trk = this.tracks[ti];
            if (!trk || !trk.visible || trk.kind === 'audio' || trk.kind === 'folder') continue;
            if (trk.folderId) {
              const fld = this.tracks.find((f) => f.id === trk.folderId);
              if (fld && !fld.visible) continue;
            }
            for (const adj of this.clips) {
              if (adj.trackId === trk.id && adj.kind === 'adjustment' && timeSec >= adj.start && timeSec < adj.start + adj.duration) {
                scanFx(adj);
              }
            }
          }
        }
        if (!Number.isFinite(minFps)) return timeSec;
        return Math.floor((timeSec + 1e-6) * minFps) / minFps;
      } finally {
        this._inPosterizeLookup = false;
      }
    };

    tl.getLocalTransformRaw = function (clip, timeSec) {
      const effTime = this.getPosterizedTimeForClip(clip, timeSec);
      const localT = clamp(effTime - clip.start, 0, clip.duration);
      const kf = clip.keyframes || {};
      const tr = clip.transform || {};
      const px = evalKf(tr.x ?? 0, kf.x, localT);
      const py = evalKf(tr.y ?? 0, kf.y, localT);
      const pz = evalKf(tr.z ?? 0, kf.z, localT);
      const ax = evalKf(tr.anchorX ?? 0, kf.anchorX, localT);
      const ay = evalKf(tr.anchorY ?? 0, kf.anchorY, localT);
      const az = evalKf(tr.anchorZ ?? 0, kf.anchorZ, localT);
      let scX, scY;
      if (clip.separateScale) {
        scX = evalKf(tr.scaleX ?? tr.scale ?? 100, kf.scaleX, localT) / 100;
        scY = evalKf(tr.scaleY ?? tr.scale ?? 100, kf.scaleY, localT) / 100;
      } else {
        const sc = evalKf(tr.scale ?? 100, kf.scale, localT) / 100;
        scX = sc; scY = sc;
      }
      const scZ = evalKf(tr.scaleZ ?? tr.scale ?? 100, kf.scaleZ, localT) / 100;
      const rotDeg = evalKf(tr.rotation ?? 0, kf.rotation, localT);
      const rotXDeg = evalKf(tr.rotX ?? 0, kf.rotX, localT);
      const rotYDeg = evalKf(tr.rotY ?? 0, kf.rotY, localT);
      return {
        px, py, pz, ax, ay, az, scX, scY, scZ,
        rotDeg, rotRad: (rotDeg * Math.PI) / 180,
        rotXDeg, rotYDeg, flipH: !!tr.flipH, flipV: !!tr.flipV,
      };
    };

    tl.getLocalMatrix2D = function (clip, timeSec) {
      const r = this.getLocalTransformRaw(clip, timeSec);
      const cos = Math.cos(r.rotRad), sin = Math.sin(r.rotRad);
      const sx = r.scX * (r.flipH ? -1 : 1), sy = r.scY * (r.flipV ? -1 : 1);
      const a = cos * sx, b = sin * sx, c = -sin * sy, d = cos * sy;
      const e = r.px - (a * r.ax + c * r.ay);
      const f = r.py - (b * r.ax + d * r.ay);
      return { a, b, c, d, e, f, raw: r };
    };

    tl.getWorldMatrix2D = function (clip, timeSec, depth = 0) {
      const loc = this.getLocalMatrix2D(clip, timeSec);
      if (!clip.parentId || depth > 16) return loc;
      const parent = this.clips.find((c) => c.id === clip.parentId);
      if (!parent) return loc;
      // Disabling a Null layer via its eye icon mutes its wiggle/transform on children!
      if (parent.kind === 'null' && !this.isClipVisibleOnTimeline(parent)) {
        if (!parent.parentId) return loc;
        const grand = this.clips.find((c) => c.id === parent.parentId);
        if (!grand) return loc;
        const gm = this.getWorldMatrix2D(grand, timeSec, depth + 1);
        const m = matMul(gm, loc);
        m.raw = loc.raw;
        return m;
      }
      const pm = this.getWorldMatrix2D(parent, timeSec, depth + 1);
      const m = matMul(pm, loc);
      m.raw = loc.raw;
      return m;
    };

    tl.setLayerParent = function (clipId, parentId) {
      const clip = this.clips.find((c) => c.id === clipId);
      if (!clip) return false;
      const nextPid = parentId || null;
      if (nextPid && this.wouldCreateParentCycle(clipId, nextPid)) {
        this.showToast('Cannot parent layer to itself or a descendant');
        return false;
      }
      if ((clip.parentId || null) === nextPid) return false;
      this.pushUndo();
      clip.parentId = nextPid;
      this.renderTracks();
      if (this.fxDrawerOpen && this.fxDrawerTab === 'props') this.renderFxDrawer();
      this.requestCompRender();
      this.updateMonitorGizmo();
      const pClip = nextPid ? this.clips.find((c) => c.id === nextPid) : null;
      this.showToast(pClip ? `Parented "${clip.name}" → "${pClip.name}"` : `Unparented "${clip.name}"`);
      return true;
    };

    tl.centerAnchorPoint = function (clip) {
      if (!clip) return;
      this.pushUndo();
      if (!clip.transform) clip.transform = {};
      clip.transform.anchorX = 0; clip.transform.anchorY = 0; clip.transform.anchorZ = 0;
      if (clip.keyframes) { clip.keyframes.anchorX = []; clip.keyframes.anchorY = []; clip.keyframes.anchorZ = []; }
      this.renderAll();
      this.requestCompRender();
      this.showToast('Centered Anchor Point');
    };

    tl.isVectorClip = function (clip) {
      if (!clip) return false;
      if (clip.kind === 'shape' || clip.kind === 'text' || clip.kind === 'precomp') return true;
      if (clip.kind === 'image' && !clip.isSolid && !clip.solidProps) {
        const med = clip.mediaId ? this.mediaBin.find((m) => m.id === clip.mediaId) : null;
        if (med && (/\.svg(\?|$)/i.test(med.name || '') || /\.svg(\?|$)/i.test(med.path || '') || String(med.url || '').startsWith('data:image/svg'))) {
          return true;
        }
      }
      return false;
    };

    // 2. Add Shape Layer & Add Null Object Creators
    tl.addShapeClip = function (shapeType = 'rect', opts = {}) {
      this.pushUndo();
      const targetTrack = this.addTrack('video');
      const span = this.getFootageSpan();
      const fps = Math.max(1, this.comp.fps || 30);
      const snappedPlayhead = Math.floor((this.playhead || 0) * fps + 1e-4) / fps;
      const start = opts.start !== undefined ? Math.max(0, opts.start) : snappedPlayhead;
      const dur = Math.max(1, opts.duration || (span.duration || 6));
      const meta = SHAPE_TYPES.find((s) => s.id === shapeType);
      const count = this.clips.filter((c) => c.kind === 'shape').length + 1;
      const clip = {
        id: uid('clip'),
        trackId: targetTrack.id,
        mediaId: null,
        kind: 'shape',
        name: `${meta ? meta.label : 'Shape'} ${count}`,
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
        continuouslyRasterize: true,
        transform: { x: 0, y: 0, z: 0, anchorX: 0, anchorY: 0, anchorZ: 0, scale: 100, scaleX: 100, scaleY: 100, scaleZ: 100, rotation: 0, rotX: 0, rotY: 0, opacity: 100, flipH: false, flipV: false, blendMode: 'source-over' },
        keyframes: { x: [], y: [], z: [], anchorX: [], anchorY: [], anchorZ: [], scale: [], scaleX: [], scaleY: [], scaleZ: [], rotation: [], rotX: [], rotY: [], opacity: [] },
        shapeProps: { ...defaultShapeProps(shapeType), ...(opts.shapeProps || {}) },
        effects: [],
        selectedEffectIdx: 0,
      };
      this.clips.push(clip);
      this.ensureCompFits(clip.start + clip.duration);
      this.selectSingleClip(clip.id);
      if (!opts.skipOpenDrawer) this.toggleFxDrawer(true, 'props');
      this.renderAll();
      this.requestCompRender();
      return clip;
    };

    tl.addNullClip = function (opts = {}) {
      this.pushUndo();
      const targetTrack = this.addTrack('video');
      const span = this.getFootageSpan();
      const start = opts.start !== undefined ? Math.max(0, opts.start) : span.start;
      const dur = Math.max(1, opts.duration || span.duration || 6);
      const count = this.clips.filter((c) => c.kind === 'null').length + 1;
      const clip = {
        id: uid('clip'),
        trackId: targetTrack.id,
        mediaId: null,
        kind: 'null',
        name: `Null ${count}`,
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
        transform: { x: 0, y: 0, z: 0, anchorX: 0, anchorY: 0, anchorZ: 0, scale: 100, scaleX: 100, scaleY: 100, scaleZ: 100, rotation: 0, rotX: 0, rotY: 0, opacity: 100, flipH: false, flipV: false, blendMode: 'source-over' },
        keyframes: { x: [], y: [], z: [], anchorX: [], anchorY: [], anchorZ: [], scale: [], scaleX: [], scaleY: [], scaleZ: [], rotation: [], rotX: [], rotY: [], opacity: [] },
        effects: [],
        selectedEffectIdx: 0,
      };
      this.clips.push(clip);
      this.ensureCompFits(clip.start + clip.duration);
      this.selectSingleClip(clip.id);
      if (!opts.skipOpenDrawer) this.toggleFxDrawer(true, 'props');
      this.renderAll();
      this.requestCompRender();
      return clip;
    };

    // 3. Property Getter/Setter/Spec for shp:* & 3D
    const origGetSpec = tl.getPropSpec.bind(tl);
    tl.getPropSpec = function (clip, prop) {
      if (prop && prop.startsWith('shp:')) {
        return getShapeKeyframeSpecs(clip).find((s) => s.prop === prop) || { prop, valueType: 'number', step: 1 };
      }
      return origGetSpec(clip, prop);
    };
    const origGetBase = tl.getPropBaseValue.bind(tl);
    tl.getPropBaseValue = function (clip, prop) {
      if (clip && prop && prop.startsWith('shp:')) {
        const key = prop.slice(4);
        const def = defaultShapeProps(clip.shapeProps?.type || 'rect');
        const sp = clip.shapeProps || def;
        return sp[key] !== undefined ? sp[key] : def[key];
      }
      if (clip && prop === 'scaleZ') return Number(clip.transform?.scaleZ ?? clip.transform?.scale ?? 100);
      return origGetBase(clip, prop);
    };
    const origSetBase = tl.setPropBaseValue.bind(tl);
    tl.setPropBaseValue = function (clip, prop, val) {
      if (clip && prop && prop.startsWith('shp:')) {
        const key = prop.slice(4);
        if (!clip.shapeProps) clip.shapeProps = defaultShapeProps();
        clip.shapeProps[key] = val;
        return;
      }
      origSetBase(clip, prop, val);
    };

    // 4. renderClipSourceToLayer for Shapes & Nulls
    const origRenderSource = tl.renderClipSourceToLayer.bind(tl);
    tl.renderClipSourceToLayer = function (clip, w, h, scale, localT = 0, timeSec = 0) {
      if (clip.kind === 'null' || clip.kind === 'camera' || clip.kind === 'light') return null;
      if (clip.kind === 'shape') {
        if (this.layerCanvas.width !== w || this.layerCanvas.height !== h) {
          this.layerCanvas.width = w; this.layerCanvas.height = h;
        }
        this.layerCtx.clearRect(0, 0, w, h);
        renderShapeClipToCtx(this.layerCtx, clip, w, h, scale, localT);
        return this.layerCanvas;
      }
      return origRenderSource(clip, w, h, scale, localT, timeSec);
    };

    // 5. Bounds, Transform, Hit-Test & AE On-Canvas Shape Corner-Resize + 4 Roundness Dots + 3D Gizmo Hook!
    const origGetBounds = tl.getClipLocalBounds.bind(tl);
    tl.getClipLocalBounds = function (clip) {
      if (clip.kind === 'null') return { cx: 0, cy: 0, halfW: 60, halfH: 60 };
      if (clip.kind === 'shape') {
        const sp = clip.shapeProps || defaultShapeProps();
        if (sp.type === 'path' && clip._lastShapeBounds) return clip._lastShapeBounds;
        const lt = clamp((this.playhead || 0) - clip.start, 0, clip.duration);
        const kf = clip.keyframes || {};
        const w = Math.max(2, Number(kf['shp:width']?.length ? evalKf(sp.width ?? 300, kf['shp:width'], lt) : (sp.width ?? 300)));
        const h = Math.max(2, Number(kf['shp:height']?.length ? evalKf(sp.height ?? 220, kf['shp:height'], lt) : (sp.height ?? 220)));
        return { cx: 0, cy: 0, halfW: w / 2, halfH: h / 2 };
      }
      return origGetBounds(clip);
    };

    tl.getClipTransformAt = function (clip, timeSec) {
      const m = this.getWorldMatrix2D(clip, timeSec);
      const r = m.raw;
      const pivot = matApply(m, r.ax, r.ay);
      const scX = Math.hypot(m.a, m.b);
      const scY = Math.hypot(m.c, m.d);
      const rotRad = Math.atan2(m.b, m.a);
      return {
        tx: this.comp.width / 2 + pivot.x,
        ty: this.comp.height / 2 + pivot.y,
        px: r.px, py: r.py, ax: r.ax, ay: r.ay,
        scX, scY, rotDeg: (rotRad * 180) / Math.PI, rotRad, mat: m,
      };
    };

    tl.hitTestLayerOnCanvas = function (compX, compY) {
      // First try True 3D Raycast if 3D objects/layers are active!
      if (typeof this.hitTest3DOnCanvas === 'function') {
        const hit3d = this.hitTest3DOnCanvas(compX, compY);
        if (hit3d) return hit3d;
      }
      const hasSolo = this.tracks.some((t) => t.kind !== 'audio' && t.solo);
      const wx = compX - this.comp.width / 2;
      const wy = compY - this.comp.height / 2;
      for (let ti = 0; ti < this.tracks.length; ti++) {
        const trk = this.tracks[ti];
        if (trk.kind === 'audio' || trk.kind === 'adjustment' || trk.kind === 'folder') continue;
        if (!trk.visible || trk.locked) continue;
        if (hasSolo && !trk.solo) continue;
        const active = this.clips.filter(
          (c) => c.trackId === trk.id && this.playhead >= c.start && this.playhead < c.start + c.duration
        );
        for (let ci = active.length - 1; ci >= 0; ci--) {
          const clip = active[ci];
          if (clip.kind === 'audio' || clip.kind === 'adjustment' || clip.kind === 'camera' || clip.kind === 'light' || clip.is3D || clip.kind === 'model3d') continue;
          const m = this.getWorldMatrix2D(clip, this.playhead);
          const inv = matInv(m);
          const loc = matApply(inv, wx, wy);
          const b = this.getClipLocalBounds(clip);
          if (Math.abs(loc.x - b.cx) <= b.halfW + 12 && Math.abs(loc.y - b.cy) <= b.halfH + 12) {
            return clip;
          }
        }
      }
      return null;
    };

    tl.updateMonitorGizmo = function () {
      const svg = document.getElementById('tl-monitor-gizmo');
      const vp = document.getElementById('tl-monitor-viewport');
      if (!svg || !vp || !this.compCanvas) return;

      // Early exit BEFORE getBoundingClientRect() to avoid forced layout reflows during playback or bg caching!
      if (!this.isOpen || this.isPlaying || this._isBgCachingRender || this._inlineEditingClipId) {
        if (!this._isBgCachingRender && svg.firstChild) svg.innerHTML = '';
        return;
      }

      const clip = this.getPrimarySelectedClip();
      const trk = clip ? this.tracks.find((t) => t.id === clip.trackId) : null;
      const inRange = clip && this.playhead >= clip.start && this.playhead < clip.start + clip.duration;
      const rect = this.compCanvas.getBoundingClientRect();
      const vpRect = vp.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0 || vpRect.width <= 0) {
        if (svg.firstChild) svg.innerHTML = '';
        return;
      }

      const compToVp = (cx, cy) => ({
        x: (rect.left - vpRect.left) + (cx / this.comp.width) * rect.width,
        y: (rect.top - vpRect.top) + (cy / this.comp.height) * rect.height,
      });

      // If selected layer is a 3D Object or 3D Layer -> render True 3D RGB Move/Rotate/Scale Gizmo!
      const is3DGizmoTool = this.activeTool === 'select' || this.activeTool === '3d_orbit' || this.activeTool === '3d_pan' || this.activeTool === '3d_dolly' || this.activeTool === 'camera';
      if (is3DGizmoTool && clip && inRange && trk && trk.visible && !trk.locked && (clip.kind === 'model3d' || clip.is3D) && typeof this.render3DGizmoSvg === 'function') {
        const g3 = this.render3DGizmoSvg(clip, rect, vpRect);
        if (g3 !== null) {
          svg.innerHTML = g3;
          this.engine3D?.updateNavGizmoOrientation?.();
          return;
        }
      }
      this.engine3D?.updateNavGizmoOrientation?.();

      let extraSvg = '';
      for (const nc of this.clips) {
        if (nc.kind !== 'null' || (clip && nc.id === clip.id)) continue;
        const nTrk = this.tracks.find((t) => t.id === nc.trackId);
        if (!nTrk || !nTrk.visible) continue;
        if (this.playhead < nc.start || this.playhead >= nc.start + nc.duration) continue;
        const nm = this.getWorldMatrix2D(nc, this.playhead);
        const l2v = (lx, ly) => {
          const wpt = matApply(nm, lx, ly);
          return compToVp(this.comp.width / 2 + wpt.x, this.comp.height / 2 + wpt.y);
        };
        const p1 = l2v(-60, -60), p2 = l2v(60, -60), p3 = l2v(60, 60), p4 = l2v(-60, 60);
        extraSvg += `<polygon points="${p1.x.toFixed(1)},${p1.y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)} ${p3.x.toFixed(1)},${p3.y.toFixed(1)} ${p4.x.toFixed(1)},${p4.y.toFixed(1)}" fill="none" stroke="rgba(220,90,90,0.45)" stroke-dasharray="4 3" stroke-width="1" pointer-events="none"/>`;
      }

      if (
        (this.activeTool !== 'select' && this.activeTool !== 'anchor' && this.activeTool !== 'pen' && this.activeTool !== 'gradient') ||
        !clip || !trk || !trk.visible || trk.locked ||
        clip.kind === 'audio' || clip.kind === 'camera' || clip.kind === 'light' ||
        (clip.kind === 'adjustment' && !(clip.effects && clip.effects.some((f) => f.enabled && f.effectId === 'ae_gradient_ramp'))) ||
        !inRange
      ) {
        svg.innerHTML = extraSvg;
        return;
      }

      const m = this.getWorldMatrix2D(clip, this.playhead);
      const r = m.raw;
      const b = this.getClipLocalBounds(clip);

      const localToVp = (lx, ly) => {
        const wpt = matApply(m, lx, ly);
        return compToVp(this.comp.width / 2 + wpt.x, this.comp.height / 2 + wpt.y);
      };

      const tlPt = localToVp(b.cx - b.halfW, b.cy - b.halfH);
      const trPt = localToVp(b.cx + b.halfW, b.cy - b.halfH);
      const brPt = localToVp(b.cx + b.halfW, b.cy + b.halfH);
      const blPt = localToVp(b.cx - b.halfW, b.cy + b.halfH);
      const tmPt = localToVp(b.cx, b.cy - b.halfH);
      const rmPt = localToVp(b.cx + b.halfW, b.cy);
      const bmPt = localToVp(b.cx, b.cy + b.halfH);
      const lmPt = localToVp(b.cx - b.halfW, b.cy);
      const tc = tmPt;
      const topVecX = trPt.x - tlPt.x, topVecY = trPt.y - tlPt.y;
      const topLen = Math.max(1, Math.hypot(topVecX, topVecY));
      const rotPt = { x: tc.x + (topVecY / topLen) * 20, y: tc.y - (topVecX / topLen) * 20 };
      const anc = localToVp(r.ax, r.ay);
      const hs = 8;

      const isNull = clip.kind === 'null';
      const isShape = clip.kind === 'shape' && clip.shapeProps?.type !== 'path';
      const isRectLike = isShape && (clip.shapeProps?.type === 'rect' || clip.shapeProps?.type === 'roundRect');
      const isAnchorMode = this.activeTool === 'anchor';
      const cornerAction = isShape ? 'shape-resize' : 'scale';
      const pts = `${tlPt.x.toFixed(1)},${tlPt.y.toFixed(1)} ${trPt.x.toFixed(1)},${trPt.y.toFixed(1)} ${brPt.x.toFixed(1)},${brPt.y.toFixed(1)} ${blPt.x.toFixed(1)},${blPt.y.toFixed(1)}`;

      // 4 AE/Figma-style Live On-Canvas Corner Roundness Dots for Rect / Rounded Rect!
      let roundDotsSvg = '';
      if (isRectLike) {
        const sp = clip.shapeProps;
        const maxR = Math.min(b.halfW, b.halfH);
        const curR = clamp(sp.roundness || 0, 0, maxR);
        const pxScale = Math.max(0.08, rect.width / Math.max(1, this.comp.width));
        const minVisualInset = 18 / pxScale;
        const inset = clamp(Math.max(minVisualInset, curR), Math.min(minVisualInset, maxR * 0.6), Math.max(14, maxR * 0.85));
        const rCorners = [
          { id: 'tl', pt: localToVp(b.cx - b.halfW + inset, b.cy - b.halfH + inset) },
          { id: 'tr', pt: localToVp(b.cx + b.halfW - inset, b.cy - b.halfH + inset) },
          { id: 'br', pt: localToVp(b.cx + b.halfW - inset, b.cy + b.halfH - inset) },
          { id: 'bl', pt: localToVp(b.cx - b.halfW + inset, b.cy + b.halfH - inset) },
        ];
        roundDotsSvg = rCorners.map((rc) => `
          <circle class="chi-round-dot" data-gizmo="shape-roundness" data-rcorner="${rc.id}"
            cx="${rc.pt.x.toFixed(1)}" cy="${rc.pt.y.toFixed(1)}" r="4.5"
            fill="#ffffff" stroke="var(--chi-accent, #5ba8ff)" stroke-width="1.8" style="cursor:pointer; pointer-events:all;"/>
        `).join('');
      }

      // Edge midpoint resize handles for Shape Layers (resize width OR height independently!)
      let edgeHandlesSvg = '';
      if (isShape) {
        const es = 6;
        edgeHandlesSvg = `
          <rect class="tl-gizmo-handle" data-gizmo="shape-resize" data-corner="t" x="${(tmPt.x - es / 2).toFixed(1)}" y="${(tmPt.y - es / 2).toFixed(1)}" width="${es}" height="${es}" style="cursor:ns-resize;"/>
          <rect class="tl-gizmo-handle" data-gizmo="shape-resize" data-corner="r" x="${(rmPt.x - es / 2).toFixed(1)}" y="${(rmPt.y - es / 2).toFixed(1)}" width="${es}" height="${es}" style="cursor:ew-resize;"/>
          <rect class="tl-gizmo-handle" data-gizmo="shape-resize" data-corner="b" x="${(bmPt.x - es / 2).toFixed(1)}" y="${(bmPt.y - es / 2).toFixed(1)}" width="${es}" height="${es}" style="cursor:ns-resize;"/>
          <rect class="tl-gizmo-handle" data-gizmo="shape-resize" data-corner="l" x="${(lmPt.x - es / 2).toFixed(1)}" y="${(lmPt.y - es / 2).toFixed(1)}" width="${es}" height="${es}" style="cursor:ew-resize;"/>
        `;
      }

      // Pen Bézier Path Overlay (works on BOTH Bezier paths AND ANY parametric Shape when Pen tool is active!)
      let penPtsSvg = '';
      const isParametricShapeInPen = clip.kind === 'shape' && clip.shapeProps?.type !== 'path' && this.activeTool === 'pen' && !this.toolForceMaskOnShape;
      if (isParametricShapeInPen) {
        const sp = clip.shapeProps;
        const conv = buildParametricBezierPoints(
          sp.type || 'rect', sp.width || 300, sp.height || 220,
          sp.type === 'roundRect' ? (sp.roundness ?? 36) : (sp.roundness || 0),
          sp.points || (sp.type === 'star' ? 5 : 6), sp.innerRadius ?? 48
        );
        const accent = getComputedStyle(document.documentElement).getPropertyValue('--chi-accent').trim() || '#5ba8ff';
        const rawPts = conv.points;
        const segCount = conv.closed ? rawPts.length : Math.max(0, rawPts.length - 1);
        for (let i = 0; i < segCount; i++) {
          const a = rawPts[i], b = rawPts[(i + 1) % rawPts.length];
          const p0 = localToVp(a.x, a.y), c1 = localToVp(a.x + a.outX, a.y + a.outY);
          const c2 = localToVp(b.x + b.inX, b.y + b.inY), p1 = localToVp(b.x, b.y);
          const d = `M ${p0.x.toFixed(1)} ${p0.y.toFixed(1)} C ${c1.x.toFixed(1)} ${c1.y.toFixed(1)}, ${c2.x.toFixed(1)} ${c2.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
          penPtsSvg += `<path data-shape-convert-seg="${i}" d="${d}" fill="none" stroke="transparent" stroke-width="12" style="cursor:copy; pointer-events:stroke;"/>`;
          penPtsSvg += `<path d="${d}" fill="none" stroke="${accent}" stroke-width="1.4" stroke-opacity="0.9" pointer-events="none"/>`;
        }
        rawPts.forEach((pt, idx) => {
          const vpPt = localToVp(pt.x, pt.y);
          penPtsSvg += `
            <g data-shape-convert-vidx="${idx}" style="cursor:move; pointer-events:all;">
              <circle cx="${vpPt.x.toFixed(1)}" cy="${vpPt.y.toFixed(1)}" r="10" fill="transparent"/>
              <rect x="${(vpPt.x - 4).toFixed(1)}" y="${(vpPt.y - 4).toFixed(1)}" width="8" height="8" rx="${(Math.hypot(pt.inX, pt.inY) > 0.5 || Math.hypot(pt.outX, pt.outY) > 0.5) ? 4 : 1}" fill="#ffffff" stroke="${accent}" stroke-width="1.6"/>
            </g>`;
        });
      }
      if (clip.kind === 'shape' && clip.shapeProps?.type === 'path' && Array.isArray(clip.shapeProps.pathPoints)) {
        const rawPts = clip.shapeProps.pathPoints;
        const isClosed = clip.shapeProps.closed === true && rawPts.length >= 3;
        const accent = getComputedStyle(document.documentElement).getPropertyValue('--chi-accent').trim() || '#5ba8ff';
        const isPenMode = this.activeTool === 'pen';

        // 1. Draw crisp vector guide path + clickable segments for inserting vertices
        const segCount = isClosed ? rawPts.length : Math.max(0, rawPts.length - 1);
        for (let i = 0; i < segCount; i++) {
          const a = normPenPt(rawPts[i]);
          const b = normPenPt(rawPts[(i + 1) % rawPts.length]);
          const p0 = localToVp(a.x, a.y);
          const c1 = localToVp(a.x + a.outX, a.y + a.outY);
          const c2 = localToVp(b.x + b.inX, b.y + b.inY);
          const p1 = localToVp(b.x, b.y);
          const d = `M ${p0.x.toFixed(1)} ${p0.y.toFixed(1)} C ${c1.x.toFixed(1)} ${c1.y.toFixed(1)}, ${c2.x.toFixed(1)} ${c2.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
          if (isPenMode) {
            penPtsSvg += `<path class="chi-pen-seg-hit" data-pen-seg="${i}" d="${d}" fill="none" stroke="transparent" stroke-width="12" style="cursor:copy; pointer-events:stroke;"/>`;
          }
          penPtsSvg += `<path d="${d}" fill="none" stroke="${accent}" stroke-width="1.35" stroke-opacity="0.85" pointer-events="none"/>`;
        }

        // 2. Live rubber-band Bézier curve preview from last vertex to mouse cursor when drawing an open path!
        if (isPenMode && !isClosed && !this._penFinishedPath && rawPts.length >= 1 && this._penHoverLocal) {
          const last = normPenPt(rawPts[rawPts.length - 1]);
          const hv = this._penHoverLocal;
          const p0 = localToVp(last.x, last.y);
          const c1 = localToVp(last.x + last.outX, last.y + last.outY);
          const p1 = localToVp(hv.x, hv.y);
          const first = normPenPt(rawPts[0]);
          const nearFirst = rawPts.length >= 2 && Math.hypot(hv.x - first.x, hv.y - first.y) < 16;
          const endPt = nearFirst ? localToVp(first.x, first.y) : p1;
          const c2 = nearFirst ? localToVp(first.x + first.inX, first.y + first.inY) : endPt;
          penPtsSvg += `<path d="M ${p0.x.toFixed(1)} ${p0.y.toFixed(1)} C ${c1.x.toFixed(1)} ${c1.y.toFixed(1)}, ${c2.x.toFixed(1)} ${c2.y.toFixed(1)}, ${endPt.x.toFixed(1)} ${endPt.y.toFixed(1)}" fill="none" stroke="${accent}" stroke-width="1.4" stroke-dasharray="5 4" stroke-opacity="0.82" pointer-events="none"/>`;
          if (nearFirst) {
            penPtsSvg += `<circle cx="${endPt.x.toFixed(1)}" cy="${endPt.y.toFixed(1)}" r="9" fill="none" stroke="#f2b949" stroke-width="1.8" pointer-events="none"/>`;
          }
        }

        // 3. Draw Bézier Tangent Handles (In & Out arms + draggable handle dots)
        rawPts.forEach((raw, idx) => {
          const pt = normPenPt(raw);
          const vpPt = localToVp(pt.x, pt.y);
          const hasIn = Math.hypot(pt.inX, pt.inY) > 0.5;
          const hasOut = Math.hypot(pt.outX, pt.outY) > 0.5;
          const isAct = idx === this._penActiveVIdx || idx === rawPts.length - 1;
          if (hasIn) {
            const hi = localToVp(pt.x + pt.inX, pt.y + pt.inY);
            penPtsSvg += `
              <line x1="${vpPt.x.toFixed(1)}" y1="${vpPt.y.toFixed(1)}" x2="${hi.x.toFixed(1)}" y2="${hi.y.toFixed(1)}" stroke="${accent}" stroke-width="1.2" opacity="${isAct ? 0.95 : 0.65}" pointer-events="none"/>
              <g class="chi-pen-handle" data-pen-handle="in" data-pen-vidx="${idx}" style="cursor:grab; pointer-events:all;">
                <circle cx="${hi.x.toFixed(1)}" cy="${hi.y.toFixed(1)}" r="9" fill="transparent"/>
                <circle cx="${hi.x.toFixed(1)}" cy="${hi.y.toFixed(1)}" r="3.8" fill="${accent}" stroke="#0a0a0a" stroke-width="1.2"/>
              </g>`;
          }
          if (hasOut) {
            const ho = localToVp(pt.x + pt.outX, pt.y + pt.outY);
            penPtsSvg += `
              <line x1="${vpPt.x.toFixed(1)}" y1="${vpPt.y.toFixed(1)}" x2="${ho.x.toFixed(1)}" y2="${ho.y.toFixed(1)}" stroke="${accent}" stroke-width="1.2" opacity="${isAct ? 0.95 : 0.65}" pointer-events="none"/>
              <g class="chi-pen-handle" data-pen-handle="out" data-pen-vidx="${idx}" style="cursor:grab; pointer-events:all;">
                <circle cx="${ho.x.toFixed(1)}" cy="${ho.y.toFixed(1)}" r="9" fill="transparent"/>
                <circle cx="${ho.x.toFixed(1)}" cy="${ho.y.toFixed(1)}" r="3.8" fill="#f2b949" stroke="#0a0a0a" stroke-width="1.2"/>
              </g>`;
          }
        });

        // 4. Draw Draggable Vertices on top (square for active/smooth, crisp white fill)
        rawPts.forEach((raw, idx) => {
          const pt = normPenPt(raw);
          const vpPt = localToVp(pt.x, pt.y);
          const isAct = idx === this._penActiveVIdx;
          const isFirst = idx === 0;
          const sz = isAct ? 8.5 : 7.5;
          penPtsSvg += `
            <g class="chi-pen-vertex" data-pen-vidx="${idx}" style="cursor:move; pointer-events:all;">
              <circle cx="${vpPt.x.toFixed(1)}" cy="${vpPt.y.toFixed(1)}" r="10" fill="transparent"/>
              <rect x="${(vpPt.x - sz / 2).toFixed(1)}" y="${(vpPt.y - sz / 2).toFixed(1)}" width="${sz}" height="${sz}" rx="${(Math.hypot(pt.inX, pt.inY) > 0.5 || Math.hypot(pt.outX, pt.outY) > 0.5) ? 4 : 1}"
                fill="${isAct ? accent : (isFirst && !isClosed ? '#f2b949' : '#ffffff')}" stroke="${isAct ? '#ffffff' : accent}" stroke-width="1.6"/>
            </g>`;
        });
      }

      // Interactive On-Canvas Gradient Guides (Start/End, Interior Stops, Radial Ring & Highlight Handle, + Gradient Ramp FX!)
      let gradHandlesSvg = '';
      if (clip.kind === 'shape' && clip.shapeProps && (clip.shapeProps.fillMode === 'linear' || clip.shapeProps.fillMode === 'radial') && (this.activeTool === 'select' || this.activeTool === 'gradient')) {
        const sp = clip.shapeProps;
        const ep = getShapeGradEndpointsLocal(sp, sp.width || 300, sp.height || 220, sp.fillMode);
        const vpS = localToVp(ep.sx, ep.sy);
        const vpE = localToVp(ep.ex, ep.ey);
        const stops = getShapeGradStops(sp, false);
        const sortedStops = stops.map((s, origIdx) => ({ ...s, origIdx })).sort((a, b) => (a.pos ?? 0) - (b.pos ?? 0));
        const cStart = sortedStops[0]?.color || '#ffffff';
        const cEnd = sortedStops[sortedStops.length - 1]?.color || '#5ba8ff';
        const isRadial = sp.fillMode === 'radial';
        let radialRingSvg = '';
        let highlightSvg = '';
        if (isRadial) {
          const vpR = Math.max(4, Math.hypot(vpE.x - vpS.x, vpE.y - vpS.y));
          radialRingSvg = `
            <circle cx="${vpS.x.toFixed(1)}" cy="${vpS.y.toFixed(1)}" r="${vpR.toFixed(1)}"
              fill="none" stroke="#ffffff" stroke-width="1.6" stroke-opacity="0.48" stroke-dasharray="5 4" pointer-events="none"/>
            <circle cx="${vpS.x.toFixed(1)}" cy="${vpS.y.toFixed(1)}" r="${vpR.toFixed(1)}"
              fill="none" stroke="var(--chi-accent, #3446c5)" stroke-width="1" stroke-opacity="0.72" stroke-dasharray="5 4" pointer-events="none"/>
          `;
          const hlLen = clamp(Number(sp.gradHighlightLen || 0), -95, 95) / 100;
          const hlAng = ((Number(sp.gradHighlightAngle || 0)) * Math.PI) / 180;
          const rLoc = Math.max(2, Math.hypot(ep.ex - ep.sx, ep.ey - ep.sy));
          const vpHl = localToVp(ep.sx + Math.cos(hlAng) * rLoc * hlLen, ep.sy + Math.sin(hlAng) * rLoc * hlLen);
          if (Math.abs(hlLen) > 0.02 || this.activeTool === 'gradient') {
            highlightSvg = `
              <g data-gizmo="grad-highlight" style="cursor:move; pointer-events:all;" title="Drag Radial Highlight Center">
                <circle cx="${vpHl.x.toFixed(1)}" cy="${vpHl.y.toFixed(1)}" r="10" fill="transparent"/>
                <rect x="${(vpHl.x - 4).toFixed(1)}" y="${(vpHl.y - 4).toFixed(1)}" width="8" height="8"
                  transform="rotate(45 ${vpHl.x.toFixed(1)} ${vpHl.y.toFixed(1)})"
                  fill="#ffffff" stroke="var(--chi-accent, #3446c5)" stroke-width="1.6"/>
              </g>
            `;
          }
        }
        // Interactive interior stop dots directly on the gradient vector line!
        const midStopsSvg = sortedStops.map((st) => {
          const frac = clamp((st.pos ?? 0) / 100, 0, 1);
          if (frac <= 0.02 || frac >= 0.98) return '';
          const sx = vpS.x + (vpE.x - vpS.x) * frac;
          const sy = vpS.y + (vpE.y - vpS.y) * frac;
          const isSelStop = st.origIdx === (clip._selGradStopIdx ?? 0);
          return `
            <g data-gizmo="grad-stop" data-gstop-idx="${st.origIdx}" style="cursor:ew-resize; pointer-events:all;">
              <circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="10" fill="transparent"/>
              <circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="${isSelStop ? 5.2 : 4.2}" fill="${esc(st.color)}" stroke="#ffffff" stroke-width="1.8"/>
              <circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="${isSelStop ? 6.6 : 5.4}" fill="none" stroke="var(--chi-accent, #3446c5)" stroke-width="1.2"/>
            </g>`;
        }).join('');
        gradHandlesSvg = `
          ${radialRingSvg}
          <line x1="${vpS.x.toFixed(1)}" y1="${vpS.y.toFixed(1)}" x2="${vpE.x.toFixed(1)}" y2="${vpE.y.toFixed(1)}"
            stroke="#ffffff" stroke-width="2.2" stroke-opacity="0.75" stroke-dasharray="4 3" pointer-events="none"/>
          <line x1="${vpS.x.toFixed(1)}" y1="${vpS.y.toFixed(1)}" x2="${vpE.x.toFixed(1)}" y2="${vpE.y.toFixed(1)}"
            stroke="var(--chi-accent, #3446c5)" stroke-width="1.3" stroke-dasharray="4 3" pointer-events="none"/>
          ${midStopsSvg}
          <g data-gizmo="grad-start" style="cursor:move; pointer-events:all;">
            <circle cx="${vpS.x.toFixed(1)}" cy="${vpS.y.toFixed(1)}" r="12" fill="transparent"/>
            <circle cx="${vpS.x.toFixed(1)}" cy="${vpS.y.toFixed(1)}" r="6" fill="${esc(cStart)}" stroke="#ffffff" stroke-width="2"/>
            <circle cx="${vpS.x.toFixed(1)}" cy="${vpS.y.toFixed(1)}" r="7.5" fill="none" stroke="var(--chi-accent, #3446c5)" stroke-width="1.4"/>
          </g>
          <g data-gizmo="grad-end" style="cursor:move; pointer-events:all;">
            <circle cx="${vpE.x.toFixed(1)}" cy="${vpE.y.toFixed(1)}" r="12" fill="transparent"/>
            <circle cx="${vpE.x.toFixed(1)}" cy="${vpE.y.toFixed(1)}" r="6" fill="${esc(cEnd)}" stroke="#ffffff" stroke-width="2"/>
            <circle cx="${vpE.x.toFixed(1)}" cy="${vpE.y.toFixed(1)}" r="7.5" fill="none" stroke="var(--chi-accent, #3446c5)" stroke-width="1.4"/>
          </g>
          ${highlightSvg}
        `;
      } else if (clip.effects && (this.activeTool === 'select' || this.activeTool === 'gradient')) {
        // On-Canvas Crosshair Guides for Effect -> Generate -> Gradient Ramp!
        const rampFx = clip.effects.find((f) => f.enabled && f.effectId === 'ae_gradient_ramp');
        if (rampFx) {
          const rp = rampFx.effectSettings?.ae?.ae_gradient_ramp || { startX: 50, startY: 0, endX: 50, endY: 100, startColor: '#1d4ed8', endColor: '#ec4899' };
          const vpS = compToVp((rp.startX / 100) * this.comp.width, (rp.startY / 100) * this.comp.height);
          const vpE = compToVp((rp.endX / 100) * this.comp.width, (rp.endY / 100) * this.comp.height);
          gradHandlesSvg = `
            <line x1="${vpS.x.toFixed(1)}" y1="${vpS.y.toFixed(1)}" x2="${vpE.x.toFixed(1)}" y2="${vpE.y.toFixed(1)}"
              stroke="#ffffff" stroke-width="2" stroke-opacity="0.7" stroke-dasharray="4 3" pointer-events="none"/>
            <line x1="${vpS.x.toFixed(1)}" y1="${vpS.y.toFixed(1)}" x2="${vpE.x.toFixed(1)}" y2="${vpE.y.toFixed(1)}"
              stroke="var(--chi-accent, #3446c5)" stroke-width="1.2" stroke-dasharray="4 3" pointer-events="none"/>
            <g data-gizmo="ramp-start" data-ramp-fxid="${esc(rampFx.id)}" style="cursor:move; pointer-events:all;">
              <circle cx="${vpS.x.toFixed(1)}" cy="${vpS.y.toFixed(1)}" r="12" fill="transparent"/>
              <circle cx="${vpS.x.toFixed(1)}" cy="${vpS.y.toFixed(1)}" r="6" fill="${esc(rp.startColor || '#1d4ed8')}" stroke="#ffffff" stroke-width="2"/>
              <circle cx="${vpS.x.toFixed(1)}" cy="${vpS.y.toFixed(1)}" r="7.5" fill="none" stroke="var(--chi-accent, #3446c5)" stroke-width="1.4"/>
            </g>
            <g data-gizmo="ramp-end" data-ramp-fxid="${esc(rampFx.id)}" style="cursor:move; pointer-events:all;">
              <circle cx="${vpE.x.toFixed(1)}" cy="${vpE.y.toFixed(1)}" r="12" fill="transparent"/>
              <circle cx="${vpE.x.toFixed(1)}" cy="${vpE.y.toFixed(1)}" r="6" fill="${esc(rp.endColor || '#ec4899')}" stroke="#ffffff" stroke-width="2"/>
              <circle cx="${vpE.x.toFixed(1)}" cy="${vpE.y.toFixed(1)}" r="7.5" fill="none" stroke="var(--chi-accent, #3446c5)" stroke-width="1.4"/>
            </g>
          `;
        }
      }

      const hideBBoxForPen = (clip.kind === 'shape' && this.activeTool === 'pen' && !this.toolForceMaskOnShape) || clip.kind === 'adjustment';
      svg.innerHTML = `
        ${extraSvg}
        ${hideBBoxForPen ? '' : `
          <polygon class="tl-gizmo-box ${isNull ? 'null-box' : ''}" data-gizmo="${isAnchorMode ? 'anchor' : 'move'}" points="${pts}" />
          <line class="tl-gizmo-stem" x1="${tc.x.toFixed(1)}" y1="${tc.y.toFixed(1)}" x2="${rotPt.x.toFixed(1)}" y2="${rotPt.y.toFixed(1)}" />
          <circle class="tl-gizmo-rot" data-gizmo="rotate" cx="${rotPt.x.toFixed(1)}" cy="${rotPt.y.toFixed(1)}" r="4.8" />
          <g class="chi-anchor-gizmo" data-gizmo="anchor" style="cursor:crosshair; pointer-events:all;">
            <circle cx="${anc.x.toFixed(1)}" cy="${anc.y.toFixed(1)}" r="${isAnchorMode ? 7 : 5}" fill="rgba(91,168,255,0.16)" stroke="#5ba8ff" stroke-width="1.3"/>
            <line class="tl-gizmo-anchor" x1="${(anc.x - 8).toFixed(1)}" y1="${anc.y.toFixed(1)}" x2="${(anc.x + 8).toFixed(1)}" y2="${anc.y.toFixed(1)}" />
            <line class="tl-gizmo-anchor" x1="${anc.x.toFixed(1)}" y1="${(anc.y - 8).toFixed(1)}" x2="${anc.x.toFixed(1)}" y2="${(anc.y + 8).toFixed(1)}" />
          </g>
          <rect class="tl-gizmo-handle" data-gizmo="${cornerAction}" data-corner="tl" x="${(tlPt.x - hs / 2).toFixed(1)}" y="${(tlPt.y - hs / 2).toFixed(1)}" width="${hs}" height="${hs}" />
          <rect class="tl-gizmo-handle ne-sw" data-gizmo="${cornerAction}" data-corner="tr" x="${(trPt.x - hs / 2).toFixed(1)}" y="${(trPt.y - hs / 2).toFixed(1)}" width="${hs}" height="${hs}" />
          <rect class="tl-gizmo-handle" data-gizmo="${cornerAction}" data-corner="br" x="${(brPt.x - hs / 2).toFixed(1)}" y="${(brPt.y - hs / 2).toFixed(1)}" width="${hs}" height="${hs}" />
          <rect class="tl-gizmo-handle ne-sw" data-gizmo="${cornerAction}" data-corner="bl" x="${(blPt.x - hs / 2).toFixed(1)}" y="${(blPt.y - hs / 2).toFixed(1)}" width="${hs}" height="${hs}" />
          ${edgeHandlesSvg}
          ${roundDotsSvg}
        `}
        ${gradHandlesSvg}
        ${penPtsSvg}
      `;
    };

    // Extended AE Blend Mode Compositor Helper (delegates to window.__chiBlendModes when available + full Canvas2D/pixel fallback!)
    const NATIVE_CANVAS_BLENDS = new Set([
      'source-over', 'multiply', 'screen', 'overlay', 'darken', 'lighten',
      'color-dodge', 'color-burn', 'hard-light', 'soft-light', 'difference',
      'exclusion', 'hue', 'saturation', 'color', 'luminosity', 'lighter',
      'destination-in', 'destination-out',
    ]);
    const BLEND_OP_ALIASES = {
      normal: 'source-over',
      add: 'lighter',
      'linear-dodge': 'lighter',
      'stencil-alpha': 'destination-in',
      'silhouette-alpha': 'destination-out',
    };

    function resolveNativeBlendOp(mode) {
      const m = String(mode || 'source-over').toLowerCase();
      if (window.__chiBlendModes) {
        const bm = window.__chiBlendModes;
        if (typeof bm.getCanvasOp === 'function') {
          const op = bm.getCanvasOp(m);
          if (op && NATIVE_CANVAS_BLENDS.has(op)) return op;
          if (op === null) return null;
        }
        if (typeof bm.toCanvasOp === 'function') {
          const op = bm.toCanvasOp(m);
          if (op && NATIVE_CANVAS_BLENDS.has(op)) return op;
          if (op === null) return null;
        }
        if (typeof bm.isNative === 'function' && !bm.isNative(m)) return null;
      }
      if (BLEND_OP_ALIASES[m]) return BLEND_OP_ALIASES[m];
      if (NATIVE_CANVAS_BLENDS.has(m)) return m;
      return null;
    }

    function compositeWithBlendMode(dstCtx, srcCanvas, mode, alpha, w, h, transformFn = null) {
      const op = clamp(Number(alpha ?? 1), 0, 1);
      if (op <= 0.001 || !dstCtx || !srcCanvas) return;
      const m = String(mode || 'source-over').toLowerCase();

      // Unified delegation to window.__chiBlendModes (from chi-ae-effects.js) for all 29 AE blend modes!
      const bm = window.__chiBlendModes;
      if (bm && typeof bm.composite === 'function') {
        const needsCust = typeof bm.needsCustom === 'function' ? bm.needsCustom(m, op) : !resolveNativeBlendOp(m);
        if (needsCust || m === 'stencil-alpha' || m === 'silhouette-alpha') {
          if (bm.composite(dstCtx, srcCanvas, m, op, w, h, transformFn) !== false) return;
        }
      }

      const nativeOp = resolveNativeBlendOp(m);

      // Fast GPU native Canvas2D composite path
      if (nativeOp && nativeOp !== 'destination-in' && nativeOp !== 'destination-out') {
        dstCtx.save();
        dstCtx.globalAlpha = op;
        dstCtx.globalCompositeOperation = nativeOp;
        if (typeof transformFn === 'function') {
          transformFn(dstCtx, srcCanvas);
        } else {
          dstCtx.drawImage(srcCanvas, 0, 0, w, h);
        }
        dstCtx.restore();
        return;
      }

      // Render transformed source into a comp-sized scratch canvas for exact pixel blending / stencil / silhouette
      if (!tl._blendWorkCanvas) {
        tl._blendWorkCanvas = document.createElement('canvas');
        tl._blendWorkCtx = tl._blendWorkCanvas.getContext('2d', { alpha: true, willReadFrequently: true });
      }
      const bw = tl._blendWorkCanvas;
      const bCtx = tl._blendWorkCtx;
      if (bw.width !== w || bw.height !== h) {
        bw.width = w;
        bw.height = h;
      }
      bCtx.save();
      bCtx.setTransform(1, 0, 0, 1, 0, 0);
      bCtx.globalCompositeOperation = 'source-over';
      bCtx.globalAlpha = 1;
      bCtx.clearRect(0, 0, w, h);
      if (typeof transformFn === 'function') {
        transformFn(bCtx, srcCanvas);
      } else {
        bCtx.drawImage(srcCanvas, 0, 0, w, h);
      }
      bCtx.restore();

      // Stencil Alpha / Silhouette Alpha (uses layer alpha to cut or mask everything underneath!)
      if (nativeOp === 'destination-in' || nativeOp === 'destination-out') {
        dstCtx.save();
        dstCtx.setTransform(1, 0, 0, 1, 0, 0);
        dstCtx.globalAlpha = op;
        dstCtx.globalCompositeOperation = nativeOp;
        dstCtx.drawImage(bw, 0, 0, w, h);
        dstCtx.restore();
        return;
      }

      // Secondary delegation if custom helper uses alternate method name
      if (bm) {
        if (typeof bm.composite === 'function') {
          if (bm.composite(dstCtx, bw, m, op, w, h) !== false) return;
        } else if (typeof bm.blendCanvas === 'function') {
          if (bm.blendCanvas(dstCtx, bw, m, op, w, h) !== false) return;
        } else if (typeof bm.applyBlend === 'function') {
          if (bm.applyBlend(dstCtx, bw, m, op, w, h) !== false) return;
        }
      }

      // Built-in Pixel Blend Fallback for AE modes Canvas2D lacks
      // (dissolve, linear-burn, darker-color, lighter-color, vivid-light, linear-light, pin-light, hard-mix, subtract, divide)
      try {
        const dstImg = dstCtx.getImageData(0, 0, w, h);
        const srcImg = bCtx.getImageData(0, 0, w, h);
        const d = dstImg.data;
        const s = srcImg.data;
        const len = d.length;
        const clamp255 = (v) => (v <= 0 ? 0 : (v >= 255 ? 255 : v));
        const blendChan = (bc, sc) => {
          const b = bc / 255;
          const f = sc / 255;
          let r = f;
          if (m === 'linear-burn') {
            r = Math.max(0, b + f - 1);
          } else if (m === 'vivid-light') {
            if (f <= 0.5) r = f <= 0.0001 ? 0 : Math.max(0, 1 - (1 - b) / (2 * f));
            else r = f >= 0.9999 ? 1 : Math.min(1, b / (2 * (1 - f)));
          } else if (m === 'linear-light') {
            r = Math.max(0, Math.min(1, b + 2 * f - 1));
          } else if (m === 'pin-light') {
            r = f <= 0.5 ? Math.min(b, 2 * f) : Math.max(b, 2 * f - 1);
          } else if (m === 'hard-mix') {
            r = (b + f) >= 1 ? 1 : 0;
          } else if (m === 'subtract') {
            r = Math.max(0, b - f);
          } else if (m === 'divide') {
            r = f <= 0.0001 ? 1 : Math.min(1, b / f);
          }
          return clamp255(Math.round(r * 255));
        };

        for (let i = 0; i < len; i += 4) {
          const saRaw = (s[i + 3] / 255) * op;
          if (saRaw <= 0.0005) continue;
          const da = d[i + 3] / 255;

          if (m === 'dissolve') {
            // Deterministic spatial hash dither based on pixel index
            const px = (i >> 2);
            const hval = (((px * 374761393) ^ (px >> 13)) * 1274126177) >>> 0;
            if ((hval / 4294967296) > saRaw) continue;
            d[i] = s[i];
            d[i + 1] = s[i + 1];
            d[i + 2] = s[i + 2];
            d[i + 3] = 255;
            continue;
          }

          let br, bg, bb;
          if (m === 'darker-color') {
            const lumD = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
            const lumS = 0.299 * s[i] + 0.587 * s[i + 1] + 0.114 * s[i + 2];
            if (lumS < lumD) { br = s[i]; bg = s[i + 1]; bb = s[i + 2]; }
            else { br = d[i]; bg = d[i + 1]; bb = d[i + 2]; }
          } else if (m === 'lighter-color') {
            const lumD = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
            const lumS = 0.299 * s[i] + 0.587 * s[i + 1] + 0.114 * s[i + 2];
            if (lumS > lumD) { br = s[i]; bg = s[i + 1]; bb = s[i + 2]; }
            else { br = d[i]; bg = d[i + 1]; bb = d[i + 2]; }
          } else {
            br = blendChan(d[i], s[i]);
            bg = blendChan(d[i + 1], s[i + 1]);
            bb = blendChan(d[i + 2], s[i + 2]);
          }

          const outA = saRaw + da * (1 - saRaw);
          if (outA <= 0.0005) continue;
          const invOutA = 1 / outA;
          // Standard Porter-Duff source-over with blended RGB where both alphas overlap
          const sr = (1 - da) * s[i] + da * br;
          const sg = (1 - da) * s[i + 1] + da * bg;
          const sb = (1 - da) * s[i + 2] + da * bb;
          d[i] = clamp255(Math.round((saRaw * sr + da * (1 - saRaw) * d[i]) * invOutA));
          d[i + 1] = clamp255(Math.round((saRaw * sg + da * (1 - saRaw) * d[i + 1]) * invOutA));
          d[i + 2] = clamp255(Math.round((saRaw * sb + da * (1 - saRaw) * d[i + 2]) * invOutA));
          d[i + 3] = clamp255(Math.round(outA * 255));
        }
        dstCtx.putImageData(dstImg, 0, 0);
      } catch {
        // Fallback to standard source-over if tainted canvas prevents getImageData
        dstCtx.save();
        dstCtx.globalAlpha = op;
        dstCtx.globalCompositeOperation = 'source-over';
        dstCtx.drawImage(bw, 0, 0, w, h);
        dstCtx.restore();
      }
    }
    tl.resolveNativeBlendOp = resolveNativeBlendOp;
    tl.compositeWithBlendMode = compositeWithBlendMode;

    // 6. Compositor renderFrameAt with World Matrix Parenting, Motion Blur, 3D Pass & Live MS Render Timer!
    tl.renderShapeClipToCtx = renderShapeClipToCtx;
    tl.renderFrameAt = function (timeSec, isExport = false) {
      if (!this.compCtx) return;
      const tStart = performance.now();
      this.resizeCompCanvas(isExport);

      const { w, h, scale } = this.getRenderDims(isExport);
      const ctx = this.compCtx;

      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      const in3DHideChecker = Boolean(
        this.is3DMode ||
        (this.engine3D && (this.engine3D.viewMode !== 'active' || this.engine3D.hasActive3DContent?.(timeSec)))
      );
      const useTransBg = !isExport && !in3DHideChecker && Boolean(this.showTransparencyGrid);
      if (this.compCanvas) {
        this.compCanvas.classList.toggle('show-trans-grid', useTransBg);
      }
      if (!useTransBg && this.comp.bgColor && this.comp.bgColor !== 'transparent') {
        ctx.fillStyle = this.comp.bgColor;
        ctx.fillRect(0, 0, w, h);
      } else {
        ctx.clearRect(0, 0, w, h);
      }
      ctx.restore();

      // O(1) Folder Visibility & Active-Clip Spatial Index (eliminates O(tracks*clips) 250k scans at 500 layers!)
      const folderVisible = new Map();
      let hasSolo = false;
      for (let i = 0; i < this.tracks.length; i++) {
        const t = this.tracks[i];
        if (t.kind === 'folder') folderVisible.set(t.id, Boolean(t.visible));
        else if (t.kind !== 'audio' && t.solo) hasSolo = true;
      }
      const activeByTrack = new Map();
      for (let i = 0; i < this.clips.length; i++) {
        const c = this.clips[i];
        if (timeSec >= c.start && timeSec < c.start + c.duration) {
          let arr = activeByTrack.get(c.trackId);
          if (!arr) { arr = []; activeByTrack.set(c.trackId, arr); }
          arr.push(c);
        }
      }

      const has3DPass = typeof this.render3DScenePass === 'function' && this.hasActive3DContent && this.hasActive3DContent(timeSec);
      let did3DPass = false;
      let drewAnyLayer = false;

      // Active Regular Camera 2D Framing (Focal Length / Zoom / X,Y,Z Dolly / Roll / DoF)
      const activeCam2D = this.clips.find((c) => {
        if (c.kind !== 'camera') return false;
        const trk = this.tracks.find((t) => t.id === c.trackId);
        return trk && trk.visible && timeSec >= c.start && timeSec < c.start + c.duration && (c.cameraProps?.affect2D !== false);
      });
      let cam2DXform = null;
      if (activeCam2D && (!this.engine3D || this.engine3D.viewMode === 'active' || isExport)) {
        const clt = clamp(timeSec - activeCam2D.start, 0, activeCam2D.duration);
        const ckf = activeCam2D.keyframes || {};
        const cp = activeCam2D.cameraProps || {};
        const cr = this.getLocalTransformRaw ? this.getLocalTransformRaw(activeCam2D, timeSec) : { px: activeCam2D.transform?.x || 0, py: activeCam2D.transform?.y || 0, pz: activeCam2D.transform?.z || 0, rotDeg: activeCam2D.transform?.rotation || 0 };
        const compW = this.comp.width || 1920;
        const filmSize = Math.max(8, Number(cp.filmSize) || 36);
        const focalMm = clamp(evalKf(cp.focalLength ?? 50, ckf['cam:focalLength'], clt), 5, 500);
        const zoomPx = (compW * focalMm) / filmSize;
        const defCamZ = this.engine3D?.defaultCamZ ? Math.abs(this.engine3D.defaultCamZ()) : ((this.comp.height || 1080) / (2 * Math.tan((39.6 * Math.PI) / 360)));
        const camDist = Math.max(80, Math.abs(cr.pz || -defCamZ));
        const baseZoom = (compW * 50) / 36;
        const zoomFactor = clamp((zoomPx / Math.max(1, baseZoom)) * (defCamZ / camDist), 0.1, 12);
        const poiX = cp.twoNode ? evalKf(cp.poiX ?? 0, ckf['cam:poiX'], clt) : cr.px;
        const poiY = cp.twoNode ? evalKf(cp.poiY ?? 0, ckf['cam:poiY'], clt) : cr.py;
        const panX = (cr.px * 0.55 + poiX * 0.45) * scale;
        const panY = (cr.py * 0.55 + poiY * 0.45) * scale;
        const rollRad = ((cr.rotDeg || 0) * Math.PI) / 180;
        let dofBlurPx = 0;
        if (cp.dofEnabled) {
          const focusDist = evalKf(cp.focusDist ?? defCamZ, ckf['cam:focusDist'], clt);
          const aperture = evalKf(cp.aperture ?? 20, ckf['cam:aperture'], clt);
          const blurLvl = (cp.blurLevel ?? 100) / 100;
          const distDelta = Math.abs(camDist - focusDist);
          dofBlurPx = clamp((distDelta / Math.max(120, focusDist)) * aperture * 0.25 * blurLvl * scale, 0, 28);
        }
        if (Math.abs(zoomFactor - 1) > 0.002 || Math.abs(panX) > 0.2 || Math.abs(panY) > 0.2 || Math.abs(rollRad) > 0.001 || dofBlurPx > 0.15) {
          cam2DXform = { zoomFactor, panX, panY, rollRad, dofBlurPx };
        }
      }

      const isTrackVisible = (trk) => {
        if (!trk || !trk.visible) return false;
        if (trk.folderId && folderVisible.get(trk.folderId) === false) return false;
        return true;
      };

      for (let ti = this.tracks.length - 1; ti >= 0; ti--) {
        const trk = this.tracks[ti];
        if (trk.kind === 'audio' || trk.kind === 'folder') continue;
        if (!isTrackVisible(trk)) continue;
        if (hasSolo && !trk.solo) continue;

        const activeClips = activeByTrack.get(trk.id);
        if (!activeClips || activeClips.length === 0) continue;

        for (const clip of activeClips) {
          if (clip.kind === 'null' || clip.kind === 'camera' || clip.kind === 'light') continue;

          if (has3DPass && (clip.is3D || clip.kind === 'model3d')) {
            if (!did3DPass) {
              did3DPass = true;
              const passCanvas = this.render3DScenePass(timeSec, w, h, scale, isExport);
              if (passCanvas) {
                ctx.save();
                ctx.globalCompositeOperation = 'source-over';
                ctx.globalAlpha = 1;
                ctx.drawImage(passCanvas, 0, 0, w, h);
                ctx.restore();
                drewAnyLayer = true;
              }
            }
            continue;
          }

          const effTimeSec = this.getPosterizedTimeForClip(clip, timeSec);
          const localT = clamp(effTimeSec - clip.start, 0, clip.duration);
          const kf = clip.keyframes || {};
          const tr = clip.transform || {};

          let rawOpacityPct = evalKf(tr.opacity ?? 100, kf.opacity, localT);
          if (typeof this.evalOpacityWithExpr === 'function') rawOpacityPct = this.evalOpacityWithExpr(clip, rawOpacityPct, effTimeSec);
          let opacity = clamp(rawOpacityPct, 0, 100) / 100;
          if (clip.fadeIn > 0.005 && localT < clip.fadeIn) opacity *= clamp(localT / clip.fadeIn, 0, 1);
          if (clip.fadeOut > 0.005 && localT > clip.duration - clip.fadeOut) opacity *= clamp((clip.duration - localT) / clip.fadeOut, 0, 1);
          if (opacity <= 0.001) continue;

          if (clip.kind === 'adjustment') {
            if (clip.effects && clip.effects.some((f) => f.enabled && f.effectId && f.effectId !== 'none')) {
              if (this.layerCanvas.width !== w || this.layerCanvas.height !== h) {
                this.layerCanvas.width = w; this.layerCanvas.height = h;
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
              if (typeof this.applyClipMaskAndMatte === 'function' && clip.masks && clip.masks.length > 0) {
                current = this.applyClipMaskAndMatte(clip, current, w, h, scale, localT, timeSec);
              }

              compositeWithBlendMode(ctx, current, tr.blendMode || 'source-over', opacity, w, h);
            }
            continue;
          }

          const drawVectorDirect = (targetCtx, lt, tSample) => {
            if (clip.kind === 'shape') {
              if (typeof this.renderShapeWithPathOpsToCtx === 'function' && this.hasShapePathOps?.(clip)) {
                this.renderShapeWithPathOpsToCtx(targetCtx, clip, w, h, scale, lt, tSample);
              } else {
                renderShapeClipToCtx(targetCtx, clip, w, h, scale, lt);
              }
              return true;
            }
            if (clip.kind === 'text') {
              this.renderTextClipToCtx(targetCtx, clip, w, h, scale, lt, tSample);
              return true;
            }
            if (clip.kind === 'image') {
              const el = this.mediaElements.get(clip.mediaId);
              if (el && el instanceof HTMLImageElement && el.complete && el.naturalWidth > 0) {
                const sw = el.naturalWidth, sh = el.naturalHeight;
                const fit = Math.min(w / sw, h / sh);
                const dw = sw * fit, dh = sh * fit;
                targetCtx.imageSmoothingEnabled = true;
                targetCtx.imageSmoothingQuality = 'high';
                targetCtx.drawImage(el, (w - dw) / 2, (h - dh) / 2, dw, dh);
                return true;
              }
            }
            return false;
          };

          const drawSingleAt = (tSample, alphaMul = 1) => {
            const effT = this.getPosterizedTimeForClip(clip, tSample);
            const lt = clamp(effT - clip.start, 0, clip.duration);
            const wm = this.getWorldMatrix2D(clip, tSample);
            const useVectorCR = this.isVectorClip(clip) && clip.kind !== 'precomp' && clip.continuouslyRasterize !== false;
            const usePrecompCR = clip.kind === 'precomp' && clip.continuouslyRasterize === true;
            const hasFx = Boolean(clip.effects && clip.effects.some((f) => f.enabled && f.effectId && f.effectId !== 'none'));
            const cg = clip.colorGrade;
            const hasColor = Boolean(cg && cg.enabled && (cg.exposure || cg.contrast || cg.saturation || cg.temperature || cg.hue || cg.vignette));
            const hasTrans = Boolean((clip.transitionIn && clip.transitionIn.type && clip.transitionIn.type !== 'none') || (clip.transitionOut && clip.transitionOut.type && clip.transitionOut.type !== 'none'));
            const hasMaskMatte = Boolean((clip.masks && clip.masks.length > 0) || (clip.trackMatte && clip.trackMatte.mode !== 'none'));

            // Explicit Adjustment Layer Backdrop Effects (ONLY when clip.isAdjustmentLayer === true!):
            // NEVER auto-hijack semi-transparent overlays/shapes/solids at <100% opacity — lowering opacity
            // from 100% to 99% MUST smoothly blend the layer's own pixels rather than discarding them!
            const OUTER_SILHOUETTE_FX = new Set([
              'ae_drop_shadow', 'ae_glow', 'ae_stroke_vegas', 'ae_roughen_edges',
              'ae_simple_choker', 'ae_matte_choker', 'ae_minimax', 'ae_grow_bounds',
            ]);
            const SELF_GENERATE_FX = new Set([
              'ae_fill', 'ae_gradient_ramp', 'ae_4color_gradient', 'ae_checkerboard',
              'ae_grid', 'ae_beam', 'ae_radio_waves', 'ae_numbers', 'ae_timecode', 'ae_fractal_noise',
            ]);
            const backdropFx = [];
            const outerFx = [];
            let hasSelfGenFx = false;
            if (hasFx) {
              for (const fx of clip.effects) {
                if (!fx.enabled || !fx.effectId || fx.effectId === 'none') continue;
                if (OUTER_SILHOUETTE_FX.has(fx.effectId)) outerFx.push(fx);
                else if (SELF_GENERATE_FX.has(fx.effectId)) { hasSelfGenFx = true; backdropFx.push(fx); }
                else backdropFx.push(fx);
              }
            }
            if (clip.isAdjustmentLayer === true && !clip._adjExplicitOff && drewAnyLayer && !hasSelfGenFx && hasFx && backdropFx.length > 0) {

              if (!this._adjShapeMaskCanvas) {
                this._adjShapeMaskCanvas = document.createElement('canvas');
                this._adjShapeMaskCtx = this._adjShapeMaskCanvas.getContext('2d', { alpha: true });
              }
              if (this._adjShapeMaskCanvas.width !== w || this._adjShapeMaskCanvas.height !== h) {
                this._adjShapeMaskCanvas.width = w;
                this._adjShapeMaskCanvas.height = h;
              }
              const mCtx = this._adjShapeMaskCtx;
              mCtx.save();
              mCtx.setTransform(1, 0, 0, 1, 0, 0);
              mCtx.globalCompositeOperation = 'source-over';
              mCtx.globalAlpha = 1;
              mCtx.clearRect(0, 0, w, h);
              if (useVectorCR) {
                mCtx.translate(w / 2, h / 2);
                mCtx.transform(wm.a, wm.b, wm.c, wm.d, wm.e * scale, wm.f * scale);
                mCtx.translate(-w / 2, -h / 2);
                drawVectorDirect(mCtx, lt, tSample);
              } else {
                const srcL = this.renderClipSourceToLayer(clip, w, h, scale, lt, tSample);
                if (srcL) {
                  mCtx.translate(w / 2, h / 2);
                  mCtx.transform(wm.a, wm.b, wm.c, wm.d, wm.e * scale, wm.f * scale);
                  mCtx.drawImage(srcL, -w / 2, -h / 2, w, h);
                }
              }
              mCtx.restore();

              let maskFinal = this._adjShapeMaskCanvas;
              if (typeof this.applyClipMaskAndMatte === 'function' && hasMaskMatte) {
                maskFinal = this.applyClipMaskAndMatte(clip, maskFinal, w, h, scale, lt, tSample);
              }

              // Snapshot live layers underneath (compCanvas) and apply backdrop effects!
              if (this.layerCanvas.width !== w || this.layerCanvas.height !== h) {
                this.layerCanvas.width = w;
                this.layerCanvas.height = h;
              }
              this.layerCtx.clearRect(0, 0, w, h);
              this.layerCtx.drawImage(this.compCanvas, 0, 0, w, h);

              let current = this.layerCanvas;
              for (const fx of backdropFx) {
                const evalFx = this.evaluateClipEffectAt(clip, fx, lt);
                current = this.applyGrainradEffectToCanvas(current, evalFx, tSample, isExport, { preserveAlpha: false, clip, localT: lt });
              }
              if (typeof this.applyClipColorAndTransition === 'function') {
                current = this.applyClipColorAndTransition(clip, current, w, h, scale, lt, tSample);
              }

              // Clip refracted/frosted backdrop strictly to the Shape/Layer's exact silhouette!
              if (!this._adjOutCanvas) {
                this._adjOutCanvas = document.createElement('canvas');
                this._adjOutCtx = this._adjOutCanvas.getContext('2d', { alpha: true });
              }
              if (this._adjOutCanvas.width !== w || this._adjOutCanvas.height !== h) {
                this._adjOutCanvas.width = w;
                this._adjOutCanvas.height = h;
              }
              const oCtx = this._adjOutCtx;
              oCtx.save();
              oCtx.globalCompositeOperation = 'source-over';
              oCtx.globalAlpha = 1;
              oCtx.clearRect(0, 0, w, h);
              oCtx.drawImage(current, 0, 0, w, h);
              oCtx.globalCompositeOperation = 'destination-in';
              oCtx.drawImage(maskFinal, 0, 0, w, h);
              oCtx.restore();

              // Apply outer silhouette effects (e.g. Drop Shadow, Glow, Stroke) AFTER clipping so they extend cleanly outside the glass bounds!
              let finalOut = this._adjOutCanvas;
              for (const fx of outerFx) {
                const evalFx = this.evaluateClipEffectAt(clip, fx, lt);
                finalOut = this.applyGrainradEffectToCanvas(finalOut, evalFx, tSample, isExport, { preserveAlpha: false, clip, localT: lt });
              }

              compositeWithBlendMode(ctx, finalOut, tr.blendMode || 'source-over', opacity * alphaMul, w, h);
              drewAnyLayer = true;
              return;
            }

            const blendMode = tr.blendMode || 'source-over';
            const nativeBlendOp = resolveNativeBlendOp(blendMode);
            const canDirectBlend = Boolean(nativeBlendOp && nativeBlendOp !== 'destination-in' && nativeBlendOp !== 'destination-out');

            // Collapse Transformations (☀️ Switch ON for Precomps): pass through transforms, vectors, blend modes & adjustment layers directly!
            if (usePrecompCR && canDirectBlend && !hasFx && !hasColor && !hasTrans && !hasMaskMatte && typeof this.renderCollapsedPrecompToCtx === 'function') {
              const drewPc = this.renderCollapsedPrecompToCtx(ctx, clip, wm, w, h, scale, lt, tSample, opacity * alphaMul, 0);
              if (drewPc) { drewAnyLayer = true; return; }
            }

            // Continuously Rasterize (Preserve Vector Quality): rasterize AFTER applying world transform so scaling 400%-800% stays razor-sharp!
            if (clip.kind === 'text' && !isExport && this._inlineEditingClipId && this._inlineEditingClipId === clip.id) {
              return;
            }
            // Route semi-transparent text-with-bg or filled+stroked shapes through layerCanvas so group opacity blends cleanly without seams!
            const needsGroupOpacityBuf = opacity * alphaMul < 0.999 && (
              (clip.kind === 'text' && (clip.textProps?.bgAlpha || 0) > 0) ||
              (clip.kind === 'shape' && clip.shapeProps?.strokeEnabled && clip.shapeProps?.fillMode !== 'none')
            );
            if (useVectorCR && canDirectBlend && !needsGroupOpacityBuf && !hasFx && !hasColor && !hasTrans && !hasMaskMatte && !cam2DXform) {
              ctx.save();
              ctx.globalAlpha = opacity * alphaMul;
              ctx.globalCompositeOperation = nativeBlendOp;
              ctx.translate(w / 2, h / 2);
              ctx.transform(wm.a, wm.b, wm.c, wm.d, wm.e * scale, wm.f * scale);
              ctx.translate(-w / 2, -h / 2);
              const drew = drawVectorDirect(ctx, lt, tSample);
              ctx.restore();
              if (drew) { drewAnyLayer = true; return; }
            }

            // Zero-Copy Direct Hardware Video Blit Fast-Path during live uncached forward playback
            // (MUST bypass whenever AE sequential caching, Rust video decode, reverse, or freeze-frame is active —
            // otherwise it blits the un-seeked Chromium <video> stuck at t=0 and freezes every cached frame!)
            const effRevFast = Boolean(this._renderEffectiveReversed) !== Boolean(clip.reversed);
            const useRustVidFast = Boolean(this.chiEngine?.shouldUseRustVideo?.(clip, effRevFast));
            if (this.isPlaying && !this._isBgCachingRender && !this._aeCachingPass && !useRustVidFast && !clip.reversed && !clip.freezeFrame && canDirectBlend && !cam2DXform && clip.kind === 'video' && !hasFx && !hasColor && !hasTrans && !hasMaskMatte && !clip.isAdjustmentLayer) {
              const v = this.ensureClipMediaElement(clip);
              if (v && v.readyState >= 2 && v.videoWidth > 0 && !v.seeking) {
                const sw = v.videoWidth, sh = v.videoHeight;
                const fit = Math.min(w / sw, h / sh);
                const dw = sw * fit, dh = sh * fit;
                ctx.save();
                ctx.globalAlpha = opacity * alphaMul;
                ctx.globalCompositeOperation = nativeBlendOp;
                ctx.translate(w / 2, h / 2);
                ctx.transform(wm.a, wm.b, wm.c, wm.d, wm.e * scale, wm.f * scale);
                ctx.drawImage(v, -dw / 2, -dh / 2, dw, dh);
                ctx.restore();
                drewAnyLayer = true;
                return;
              }
            }

            let layer = null;
            let preTransformed = false;
            if (useVectorCR) {
              if (this.layerCanvas.width !== w || this.layerCanvas.height !== h) {
                this.layerCanvas.width = w;
                this.layerCanvas.height = h;
              }
              this.layerCtx.save();
              this.layerCtx.setTransform(1, 0, 0, 1, 0, 0);
              this.layerCtx.globalCompositeOperation = 'source-over';
              this.layerCtx.globalAlpha = 1;
              this.layerCtx.clearRect(0, 0, w, h);
              this.layerCtx.translate(w / 2, h / 2);
              this.layerCtx.transform(wm.a, wm.b, wm.c, wm.d, wm.e * scale, wm.f * scale);
              this.layerCtx.translate(-w / 2, -h / 2);
              preTransformed = drawVectorDirect(this.layerCtx, lt, tSample);
              this.layerCtx.restore();
              if (preTransformed) layer = this.layerCanvas;
            }
            if (!layer) {
              const effScale = usePrecompCR ? scale * clamp(Math.max(Math.hypot(wm.a, wm.b), Math.hypot(wm.c, wm.d)), 1, 3) : scale;
              const rw = usePrecompCR ? Math.min(4096, Math.round((this.comp.width || 1920) * effScale)) : w;
              const rh = usePrecompCR ? Math.min(4096, Math.round((this.comp.height || 1080) * effScale)) : h;
              layer = this.renderClipSourceToLayer(clip, rw, rh, effScale, lt, tSample);
              if (!layer) return;
            }

            // AE Render Order: apply closed Masks BEFORE Effects on raster layers so effects respect mask alpha bounds!
            let masksAppliedBeforeFx = false;
            if (hasFx && typeof this.applyClipMaskAndMatte === 'function' && clip.masks && clip.masks.length > 0 && !(clip.trackMatte && clip.trackMatte.mode !== 'none')) {
              layer = this.applyClipMaskAndMatte(clip, layer, w, h, scale, lt, tSample);
              masksAppliedBeforeFx = true;
            }
            if (hasFx) {
              for (const fx of clip.effects) {
                if (fx.enabled && fx.effectId && fx.effectId !== 'none') {
                  const evalFx = this.evaluateClipEffectAt(clip, fx, lt);
                  layer = this.applyGrainradEffectToCanvas(layer, evalFx, tSample, isExport, { preserveAlpha: true, clip, localT: lt });
                }
              }
            }
            if (typeof this.applyClipColorAndTransition === 'function') {
              layer = this.applyClipColorAndTransition(clip, layer, w, h, scale, lt, tSample);
            }
            if (!masksAppliedBeforeFx && typeof this.applyClipMaskAndMatte === 'function' && hasMaskMatte) {
              layer = this.applyClipMaskAndMatte(clip, layer, w, h, scale, lt, tSample);
            }

            const dw = layer.__drawW || w;
            const dh = layer.__drawH || h;
            const dox = layer.__drawOffX || 0;
            const doy = layer.__drawOffY || 0;
            compositeWithBlendMode(ctx, layer, blendMode, opacity * alphaMul, w, h, (tCtx, srcImg) => {
              if (cam2DXform) {
                if (cam2DXform.dofBlurPx > 0.2) tCtx.filter = `blur(${cam2DXform.dofBlurPx.toFixed(1)}px)`;
                tCtx.translate(w / 2, h / 2);
                if (cam2DXform.rollRad !== 0) tCtx.rotate(-cam2DXform.rollRad);
                tCtx.scale(cam2DXform.zoomFactor, cam2DXform.zoomFactor);
                tCtx.translate(-cam2DXform.panX, -cam2DXform.panY);
                if (preTransformed) {
                  tCtx.drawImage(srcImg, -dw / 2 + dox, -dh / 2 + doy, dw, dh);
                } else {
                  tCtx.transform(wm.a, wm.b, wm.c, wm.d, wm.e * scale, wm.f * scale);
                  tCtx.drawImage(srcImg, -dw / 2 + dox, -dh / 2 + doy, dw, dh);
                }
              } else if (preTransformed) {
                tCtx.drawImage(srcImg, (w - dw) / 2 + dox, (h - dh) / 2 + doy, dw, dh);
              } else {
                tCtx.translate(w / 2, h / 2);
                tCtx.transform(wm.a, wm.b, wm.c, wm.d, wm.e * scale, wm.f * scale);
                tCtx.drawImage(srcImg, -dw / 2 + dox, -dh / 2 + doy, dw, dh);
              }
            });
            drewAnyLayer = true;
          };

          if (this.comp.motionBlur && clip.motionBlur) {
            const cfgSamples = (this.chiGraphics && Number(this.chiGraphics.motionBlurSamples)) || 8;
            const samples = isExport ? Math.max(6, cfgSamples) : Math.max(2, Math.min(16, cfgSamples));
            const shutterSec = ((this.comp.shutterAngle || 180) / 360) / (this.comp.fps || 30);
            for (let s = 0; s < samples; s++) {
              const frac = samples > 1 ? (s / (samples - 1)) - 0.5 : 0;
              drawSingleAt(timeSec + frac * shutterSec, 1 / samples);
            }
          } else {
            drawSingleAt(timeSec, 1);
          }
        }
      }

      if (!did3DPass && !isExport && typeof this.render3DScenePass === 'function' && (this.is3DMode || (this.engine3D && this.engine3D.viewMode !== 'active'))) {
        const passCanvas = this.render3DScenePass(timeSec, w, h, scale, isExport);
        if (passCanvas) {
          ctx.save();
          ctx.globalCompositeOperation = 'source-over';
          ctx.globalAlpha = 1;
          ctx.drawImage(passCanvas, 0, 0, w, h);
          ctx.restore();
        }
      }

      if (typeof this.drawMonitorGuidesOverlay === 'function' && !isExport) {
        this.drawMonitorGuidesOverlay(ctx, w, h);
      }

      // Calm, fixed-width Render Time MS readout (throttled every 220ms so UI never jitters!)
      const renderMs = performance.now() - tStart;
      this.lastRenderMs = renderMs;
      if (!isExport) {
        const nowTs = performance.now();
        this._smoothRenderMs = this._smoothRenderMs == null ? renderMs : (this._smoothRenderMs * 0.72 + renderMs * 0.28);
        if (!this._lastMsUiUpdate || nowTs - this._lastMsUiUpdate > 220) {
          this._lastMsUiUpdate = nowTs;
          const disp = this._smoothRenderMs;
          const msEl = document.getElementById('chi-render-ms');
          if (msEl) {
            const span = msEl.querySelector('span');
            if (span) span.textContent = `${disp.toFixed(1)} ms`;
            msEl.classList.toggle('fast', disp < 16.7);
            msEl.classList.toggle('med', disp >= 16.7 && disp < 33.4);
            msEl.classList.toggle('slow', disp >= 33.4);
          }
        }
        if (!this.isPlaying) this.updateMonitorGizmo();
      }
    };

    // 7. Monitor Interactions: Independent Shape Corner/Edge Resize + 4 Live Roundness Dots + Anchor Pan-Behind + Pen Tool!
    const wireMonitorInteractions = () => {
      const monVp = document.getElementById('tl-monitor-viewport');
      if (!monVp || monVp._chiPhase3Wired) return;
      monVp._chiPhase3Wired = true;

      monVp.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;

        // 0) On-Canvas Gradient Start / End / Highlight / Interior Stop / Gradient Ramp Handle Drag!
        const gStopH = e.target.closest && e.target.closest('[data-gizmo="grad-stop"]');
        if (gStopH) {
          const sel = tl.getPrimarySelectedClip();
          if (!sel || sel.kind !== 'shape' || !sel.shapeProps || !Array.isArray(sel.shapeProps.gradStops)) return;
          e.preventDefault();
          e.stopPropagation();
          tl.pause();
          tl.pushUndo();
          const sp = sel.shapeProps;
          const sIdx = parseInt(gStopH.dataset.gstopIdx, 10);
          if (Number.isNaN(sIdx) || !sp.gradStops[sIdx]) return;
          sel._selGradStopIdx = sIdx;
          const ep = getShapeGradEndpointsLocal(sp, sp.width || 300, sp.height || 220, sp.fillMode);
          const vx = ep.ex - ep.sx, vy = ep.ey - ep.sy;
          const lenSq = Math.max(1, vx * vx + vy * vy);
          const inv = matInv(tl.getWorldMatrix2D(sel, tl.playhead));
          const onMove = (me) => {
            const p = tl.clientToComp(me.clientX, me.clientY);
            if (!p) return;
            const loc = matApply(inv, p.x - tl.comp.width / 2, p.y - tl.comp.height / 2);
            const t = clamp(((loc.x - ep.sx) * vx + (loc.y - ep.sy) * vy) / lenSq, 0, 1);
            sp.gradStops[sIdx].pos = Math.round(t * 100);
            tl.requestCompRender();
            tl.updateMonitorGizmo();
          };
          const onUp = () => {
            window.removeEventListener('mousemove', onMove);
            window.removeEventListener('mouseup', onUp);
            if (tl.fxDrawerOpen && tl.fxDrawerTab === 'props') tl.renderFxDrawer();
          };
          window.addEventListener('mousemove', onMove);
          window.addEventListener('mouseup', onUp);
          return;
        }
        const gHlH = e.target.closest && e.target.closest('[data-gizmo="grad-highlight"]');
        if (gHlH) {
          const sel = tl.getPrimarySelectedClip();
          if (!sel || sel.kind !== 'shape' || !sel.shapeProps) return;
          e.preventDefault();
          e.stopPropagation();
          tl.pause();
          tl.pushUndo();
          const sp = sel.shapeProps;
          const ep = getShapeGradEndpointsLocal(sp, sp.width || 300, sp.height || 220, sp.fillMode);
          const rLoc = Math.max(2, Math.hypot(ep.ex - ep.sx, ep.ey - ep.sy));
          const inv = matInv(tl.getWorldMatrix2D(sel, tl.playhead));
          const onMove = (me) => {
            const p = tl.clientToComp(me.clientX, me.clientY);
            if (!p) return;
            const loc = matApply(inv, p.x - tl.comp.width / 2, p.y - tl.comp.height / 2);
            const dx = loc.x - ep.sx, dy = loc.y - ep.sy;
            sp.gradHighlightLen = Math.round(clamp((Math.hypot(dx, dy) / rLoc) * 100, 0, 95));
            sp.gradHighlightAngle = Math.round((Math.atan2(dy, dx) * 180) / Math.PI);
            tl.requestCompRender();
            tl.updateMonitorGizmo();
          };
          const onUp = () => {
            window.removeEventListener('mousemove', onMove);
            window.removeEventListener('mouseup', onUp);
            if (tl.fxDrawerOpen && tl.fxDrawerTab === 'props') tl.renderFxDrawer();
          };
          window.addEventListener('mousemove', onMove);
          window.addEventListener('mouseup', onUp);
          return;
        }
        const rampH = e.target.closest && e.target.closest('[data-gizmo="ramp-start"], [data-gizmo="ramp-end"]');
        if (rampH) {
          const sel = tl.getPrimarySelectedClip();
          const fx = sel?.effects?.find((f) => f.id === rampH.dataset.rampFxid);
          if (!sel || !fx) return;
          e.preventDefault();
          e.stopPropagation();
          tl.pause();
          tl.pushUndo();
          const isStart = rampH.dataset.gizmo === 'ramp-start';
          fx.effectSettings = fx.effectSettings || {};
          fx.effectSettings.ae = fx.effectSettings.ae || {};
          const rp = fx.effectSettings.ae.ae_gradient_ramp || (fx.effectSettings.ae.ae_gradient_ramp = { startX: 50, startY: 0, endX: 50, endY: 100, startColor: '#1d4ed8', endColor: '#ec4899', shape: 'linear', blend: 0 });
          const onMove = (me) => {
            const p = tl.clientToComp(me.clientX, me.clientY);
            if (!p) return;
            const px = clamp(Math.round((p.x / Math.max(1, tl.comp.width)) * 100), 0, 100);
            const py = clamp(Math.round((p.y / Math.max(1, tl.comp.height)) * 100), 0, 100);
            if (isStart) { rp.startX = px; rp.startY = py; }
            else { rp.endX = px; rp.endY = py; }
            tl.requestCompRender();
            tl.updateMonitorGizmo();
          };
          const onUp = () => {
            window.removeEventListener('mousemove', onMove);
            window.removeEventListener('mouseup', onUp);
            tl.renderFxDrawer?.();
          };
          window.addEventListener('mousemove', onMove);
          window.addEventListener('mouseup', onUp);
          return;
        }
        const gHandle = e.target.closest && e.target.closest('[data-gizmo="grad-start"], [data-gizmo="grad-end"]');
        if (gHandle) {
          const sel = tl.getPrimarySelectedClip();
          if (!sel || sel.kind !== 'shape' || !sel.shapeProps) return;
          e.preventDefault();
          e.stopPropagation();
          tl.pause();
          tl.pushUndo();
          const sp = sel.shapeProps;
          const isStart = gHandle.dataset.gizmo === 'grad-start';
          const ep0 = getShapeGradEndpointsLocal(sp, sp.width || 300, sp.height || 220, sp.fillMode);
          sp.gradStartX = ep0.sx; sp.gradStartY = ep0.sy;
          sp.gradEndX = ep0.ex; sp.gradEndY = ep0.ey;
          const inv = matInv(tl.getWorldMatrix2D(sel, tl.playhead));

          const onMove = (me) => {
            const p = tl.clientToComp(me.clientX, me.clientY);
            if (!p) return;
            const loc = matApply(inv, p.x - tl.comp.width / 2, p.y - tl.comp.height / 2);
            let nx = Math.round(loc.x);
            let ny = Math.round(loc.y);
            if (me.shiftKey) {
              const ox = isStart ? sp.gradEndX : sp.gradStartX;
              const oy = isStart ? sp.gradEndY : sp.gradStartY;
              const dist = Math.hypot(nx - ox, ny - oy);
              const ang = Math.round(Math.atan2(ny - oy, nx - ox) / (Math.PI / 4)) * (Math.PI / 4);
              nx = Math.round(ox + Math.cos(ang) * dist);
              ny = Math.round(oy + Math.sin(ang) * dist);
            }
            if (isStart) { sp.gradStartX = nx; sp.gradStartY = ny; }
            else { sp.gradEndX = nx; sp.gradEndY = ny; }
            tl.requestCompRender();
            tl.updateMonitorGizmo();
          };
          const onUp = () => {
            window.removeEventListener('mousemove', onMove);
            window.removeEventListener('mouseup', onUp);
          };
          window.addEventListener('mousemove', onMove);
          window.addEventListener('mouseup', onUp);
          return;
        }

        // 0b) Gradient Tool (G): Click & drag on canvas to draw/reposition Linear (or Alt+Drag Radial) Gradient!
        if (tl.activeTool === 'gradient') {
          const p0 = tl.clientToComp(e.clientX, e.clientY);
          if (!p0) return;
          e.preventDefault();
          e.stopPropagation();
          tl.pause();
          let sel = tl.getPrimarySelectedClip();
          const wantRadial = Boolean(e.altKey);
          if (!sel || sel.kind !== 'shape') {
            // Create a comp-sized transparent gradient shape layer ready for vignette / fade overlays!
            sel = tl.addShapeClip('rect', {
              name: wantRadial ? 'Radial Gradient' : 'Gradient',
              shapeProps: {
                width: tl.comp.width || 1920,
                height: tl.comp.height || 1080,
                fillMode: wantRadial ? 'radial' : 'linear',
                gradStops: wantRadial
                  ? [
                      { pos: 0, color: '#000000', alpha: 0 },
                      { pos: 55, color: '#000000', alpha: 0 },
                      { pos: 100, color: '#000000', alpha: 90 },
                    ]
                  : [
                      { pos: 0, color: '#000000', alpha: 0 },
                      { pos: 100, color: '#000000', alpha: 88 },
                    ],
                strokeEnabled: false,
              },
            });
          } else {
            tl.pushUndo();
            if (!sel.shapeProps) sel.shapeProps = defaultShapeProps('rect');
            if (wantRadial) sel.shapeProps.fillMode = 'radial';
            else if (sel.shapeProps.fillMode !== 'linear' && sel.shapeProps.fillMode !== 'radial') {
              sel.shapeProps.fillMode = 'linear';
            }
            if (!Array.isArray(sel.shapeProps.gradStops) || sel.shapeProps.gradStops.length < 2) {
              sel.shapeProps.gradStops = getShapeGradStops(sel.shapeProps, false).map((s) => ({ ...s }));
            }
          }
          const sp = sel.shapeProps;
          const inv = matInv(tl.getWorldMatrix2D(sel, tl.playhead));
          const loc0 = matApply(inv, p0.x - tl.comp.width / 2, p0.y - tl.comp.height / 2);
          sp.gradStartX = Math.round(loc0.x);
          sp.gradStartY = Math.round(loc0.y);
          sp.gradEndX = Math.round(loc0.x + 40);
          sp.gradEndY = Math.round(loc0.y);
          tl.requestCompRender();
          tl.updateMonitorGizmo();

          const onMove = (me) => {
            const p = tl.clientToComp(me.clientX, me.clientY);
            if (!p) return;
            const loc = matApply(inv, p.x - tl.comp.width / 2, p.y - tl.comp.height / 2);
            let nx = Math.round(loc.x);
            let ny = Math.round(loc.y);
            if (me.shiftKey) {
              const dist = Math.hypot(nx - sp.gradStartX, ny - sp.gradStartY);
              const ang = Math.round(Math.atan2(ny - sp.gradStartY, nx - sp.gradStartX) / (Math.PI / 4)) * (Math.PI / 4);
              nx = Math.round(sp.gradStartX + Math.cos(ang) * dist);
              ny = Math.round(sp.gradStartY + Math.sin(ang) * dist);
            }
            sp.gradEndX = nx;
            sp.gradEndY = ny;
            tl.requestCompRender();
            tl.updateMonitorGizmo();
          };
          const onUp = () => {
            window.removeEventListener('mousemove', onMove);
            window.removeEventListener('mouseup', onUp);
            if (tl.fxDrawerOpen && tl.fxDrawerTab === 'props') tl.renderFxDrawer();
          };
          window.addEventListener('mousemove', onMove);
          window.addEventListener('mouseup', onUp);
          return;
        }

        // A) Shape Corner Roundness Dot Drag (4 live dots near corners!)
        const rDot = e.target.closest && e.target.closest('[data-gizmo="shape-roundness"]');
        if (rDot) {
          const sel = tl.getPrimarySelectedClip();
          if (!sel || sel.kind !== 'shape') return;
          e.preventDefault();
          e.stopPropagation();
          tl.pause();
          tl.pushUndo();
          const sp = sel.shapeProps;
          const m = tl.getWorldMatrix2D(sel, tl.playhead);
          const inv = matInv(m);
          const b = tl.getClipLocalBounds(sel);
          const maxR = Math.min(b.halfW, b.halfH);
          const corner = rDot.dataset.rcorner || 'tl';
          const cxSign = (corner === 'tl' || corner === 'bl') ? -1 : 1;
          const cySign = (corner === 'tl' || corner === 'tr') ? -1 : 1;
          const cornerX = b.cx + cxSign * b.halfW;
          const cornerY = b.cy + cySign * b.halfH;

          const onMove = (me) => {
            const p = tl.clientToComp(me.clientX, me.clientY);
            if (!p) return;
            const loc = matApply(inv, p.x - tl.comp.width / 2, p.y - tl.comp.height / 2);
            const dxIn = (loc.x - cornerX) * (-cxSign);
            const dyIn = (loc.y - cornerY) * (-cySign);
            const nextR = Math.round(clamp(Math.min(dxIn, dyIn), 0, maxR));
            sp.roundness = nextR;
            if (sel.keyframes?.['shp:roundness']?.length > 0) tl.setClipPropValue(sel, 'shp:roundness', nextR);
            tl.showToast(`Corner Roundness: ${nextR}px`, 900);
            tl.requestCompRender();
            tl.updateMonitorGizmo();
          };
          const onUp = () => {
            window.removeEventListener('mousemove', onMove);
            window.removeEventListener('mouseup', onUp);
            if (tl.fxDrawerOpen && tl.fxDrawerTab === 'props') tl.renderFxDrawer();
          };
          window.addEventListener('mousemove', onMove);
          window.addEventListener('mouseup', onUp);
          return;
        }

        // B) Independent Single-Corner & Edge Shape Resize (changes shapeProps.width & height directly, anchoring opposite side!)
        const sHandle = e.target.closest && e.target.closest('[data-gizmo="shape-resize"]');
        if (sHandle) {
          const sel = tl.getPrimarySelectedClip();
          if (!sel || sel.kind !== 'shape') return;
          e.preventDefault();
          e.stopPropagation();
          tl.pause();
          tl.pushUndo();
          const sp = sel.shapeProps;
          const corner = sHandle.dataset.corner || 'br';
          const m0 = tl.getWorldMatrix2D(sel, tl.playhead);
          const inv0 = matInv(m0);
          const r0 = m0.raw;
          const p0 = tl.clientToComp(e.clientX, e.clientY);
          if (!p0) return;
          const loc0 = matApply(inv0, p0.x - tl.comp.width / 2, p0.y - tl.comp.height / 2);
          const origW = sp.width || 300;
          const origH = sp.height || 220;
          const aspect = origW / Math.max(1, origH);

          const hasL = corner.includes('l'), hasR = corner.includes('r');
          const hasT = corner.includes('t'), hasB = corner.includes('b');

          const onMove = (me) => {
            const p1 = tl.clientToComp(me.clientX, me.clientY);
            if (!p1) return;
            const loc1 = matApply(inv0, p1.x - tl.comp.width / 2, p1.y - tl.comp.height / 2);
            const dLx = loc1.x - loc0.x;
            const dLy = loc1.y - loc0.y;
            const fromCenter = me.altKey;
            const mult = fromCenter ? 2 : 1;

            let nextW = origW;
            let nextH = origH;
            if (hasR) nextW = Math.max(8, origW + dLx * mult);
            else if (hasL) nextW = Math.max(8, origW - dLx * mult);
            if (hasB) nextH = Math.max(8, origH + dLy * mult);
            else if (hasT) nextH = Math.max(8, origH - dLy * mult);

            // Default (NO Shift) = proportional uniform scaling; Hold Shift = free independent X & Y scaling!
            if (!me.shiftKey && (hasL || hasR) && (hasT || hasB)) {
              if (Math.abs(nextW - origW) >= Math.abs(nextH - origH)) nextH = Math.max(8, nextW / aspect);
              else nextW = Math.max(8, nextH * aspect);
            }

            nextW = Math.round(nextW);
            nextH = Math.round(nextH);
            sp.width = nextW;
            sp.height = nextH;

            // Anchor opposite corner/edge in place unless Alt (resize from center) is held!
            if (!fromCenter) {
              const shiftLx = hasR ? (nextW - origW) / 2 : (hasL ? -(nextW - origW) / 2 : 0);
              const shiftLy = hasB ? (nextH - origH) / 2 : (hasT ? -(nextH - origH) / 2 : 0);
              const cos = Math.cos(r0.rotRad), sin = Math.sin(r0.rotRad);
              const sWx = (shiftLx * r0.scX) * cos - (shiftLy * r0.scY) * sin;
              const sWy = (shiftLx * r0.scX) * sin + (shiftLy * r0.scY) * cos;
              tl.setClipTransformProp(sel, 'x', Math.round(r0.px + sWx), false);
              tl.setClipTransformProp(sel, 'y', Math.round(r0.py + sWy), false);
            }
            if (sel.keyframes?.['shp:width']?.length > 0) tl.setClipPropValue(sel, 'shp:width', nextW);
            if (sel.keyframes?.['shp:height']?.length > 0) tl.setClipPropValue(sel, 'shp:height', nextH);
            tl.requestCompRender();
            tl.updateMonitorGizmo();
          };
          const onUp = () => {
            window.removeEventListener('mousemove', onMove);
            window.removeEventListener('mouseup', onUp);
            if (tl.fxDrawerOpen && tl.fxDrawerTab === 'props') tl.renderFxDrawer();
          };
          window.addEventListener('mousemove', onMove);
          window.addEventListener('mouseup', onUp);
          return;
        }

        // C-PRE) Pen Tool on ANY Parametric Shape: Clicking/Dragging a Vertex or Edge Converts to Bezier Immediately!
        const shpConvVert = e.target.closest && e.target.closest('[data-shape-convert-vidx]');
        if (shpConvVert && tl.activeTool === 'pen') {
          const sel = tl.getPrimarySelectedClip();
          if (!sel || sel.kind !== 'shape' || !sel.shapeProps) return;
          e.preventDefault();
          e.stopPropagation();
          tl.pause();
          tl.pushUndo();
          const vIdx = parseInt(shpConvVert.dataset.shapeConvertVidx, 10);
          tl.convertShapeToBezierPath(sel.shapeProps);
          tl._penFinishedPath = true;
          tl._penActiveVIdx = vIdx;
          const pt = sel.shapeProps.pathPoints[vIdx];
          const inv = matInv(tl.getWorldMatrix2D(sel, tl.playhead));
          const startX = e.clientX, startY = e.clientY;
          let pulled = false;
          const onMove = (me) => {
            const cp = tl.clientToComp(me.clientX, me.clientY);
            if (!cp || !pt) return;
            const loc = matApply(inv, cp.x - tl.comp.width / 2, cp.y - tl.comp.height / 2);
            if (me.altKey) {
              pulled = true;
              const ox = +(loc.x - pt.x).toFixed(1), oy = +(loc.y - pt.y).toFixed(1);
              pt.outX = ox; pt.outY = oy; pt.inX = -ox; pt.inY = -oy; pt.broken = false;
            } else {
              pt.x = Math.round(loc.x); pt.y = Math.round(loc.y);
            }
            tl.requestCompRender();
            tl.updateMonitorGizmo();
          };
          const onUp = () => {
            window.removeEventListener('mousemove', onMove);
            window.removeEventListener('mouseup', onUp);
            if (e.altKey && !pulled && pt) {
              pt.inX = 0; pt.inY = 0; pt.outX = 0; pt.outY = 0;
            }
            if (tl.fxDrawerOpen && tl.fxDrawerTab === 'props') tl.renderFxDrawer();
            tl.requestCompRender();
            tl.updateMonitorGizmo();
          };
          window.addEventListener('mousemove', onMove);
          window.addEventListener('mouseup', onUp);
          tl.requestCompRender();
          tl.updateMonitorGizmo();
          void startX; void startY;
          return;
        }
        const shpConvSeg = e.target.closest && e.target.closest('[data-shape-convert-seg]');
        if (shpConvSeg && tl.activeTool === 'pen') {
          const sel = tl.getPrimarySelectedClip();
          if (!sel || sel.kind !== 'shape' || !sel.shapeProps) return;
          e.preventDefault();
          e.stopPropagation();
          tl.pause();
          const cp = tl.clientToComp(e.clientX, e.clientY);
          if (!cp) return;
          const segIdx = parseInt(shpConvSeg.dataset.shapeConvertSeg, 10);
          tl.pushUndo();
          tl.convertShapeToBezierPath(sel.shapeProps);
          tl._penFinishedPath = true;
          const pts = sel.shapeProps.pathPoints;
          const inv = matInv(tl.getWorldMatrix2D(sel, tl.playhead));
          const loc = matApply(inv, cp.x - tl.comp.width / 2, cp.y - tl.comp.height / 2);
          const a = normPenPt(pts[segIdx]);
          const nextIdx = (segIdx + 1) % pts.length;
          const b = normPenPt(pts[nextIdx]);
          let bestU = 0.5, bestD = Infinity;
          for (let s = 1; s < 40; s++) {
            const u = s / 40;
            const q = evalCubicPt(a, b, u);
            const d = Math.hypot(q.x - loc.x, q.y - loc.y);
            if (d < bestD) { bestD = d; bestU = u; }
          }
          const split = splitCubicSegmentAt(a, b, bestU);
          pts[segIdx] = { ...a, outX: +split.p0Out.x.toFixed(1), outY: +split.p0Out.y.toFixed(1) };
          pts[nextIdx] = { ...b, inX: +split.p1In.x.toFixed(1), inY: +split.p1In.y.toFixed(1) };
          pts.splice(segIdx + 1, 0, {
            x: Math.round(split.mid.x), y: Math.round(split.mid.y),
            inX: +split.mid.inX.toFixed(1), inY: +split.mid.inY.toFixed(1),
            outX: +split.mid.outX.toFixed(1), outY: +split.mid.outY.toFixed(1),
            broken: false,
          });
          tl._penActiveVIdx = segIdx + 1;
          if (tl.fxDrawerOpen && tl.fxDrawerTab === 'props') tl.renderFxDrawer();
          tl.requestCompRender();
          tl.updateMonitorGizmo();
          return;
        }

        // C0) Drag Existing Bézier Tangent Handle (Works in BOTH Select & Pen Tools!)
        const penHandleEl = e.target.closest && e.target.closest('[data-pen-handle]');
        if (penHandleEl) {
          const sel = tl.getPrimarySelectedClip();
          const pts = sel?.shapeProps?.pathPoints;
          const vIdx = parseInt(penHandleEl.dataset.penVidx, 10);
          const which = penHandleEl.dataset.penHandle; // 'in' | 'out'
          if (!sel || !Array.isArray(pts) || !pts[vIdx]) return;
          e.preventDefault();
          e.stopPropagation();
          tl.pause();
          tl.pushUndo();
          tl._penActiveVIdx = vIdx;
          const pt = pts[vIdx] = normPenPt(pts[vIdx]);
          const inv = matInv(tl.getWorldMatrix2D(sel, tl.playhead));
          const oppLen0 = which === 'out' ? Math.hypot(pt.inX, pt.inY) : Math.hypot(pt.outX, pt.outY);

          const onMove = (me) => {
            const cp = tl.clientToComp(me.clientX, me.clientY);
            if (!cp) return;
            const loc = matApply(inv, cp.x - tl.comp.width / 2, cp.y - tl.comp.height / 2);
            let hx = loc.x - pt.x;
            let hy = loc.y - pt.y;
            if (me.shiftKey) {
              const ang = Math.round(Math.atan2(hy, hx) / (Math.PI / 4)) * (Math.PI / 4);
              const len = Math.hypot(hx, hy);
              hx = Math.cos(ang) * len;
              hy = Math.sin(ang) * len;
            }
            if (me.altKey) pt.broken = true;
            if (which === 'out') {
              pt.outX = +hx.toFixed(1);
              pt.outY = +hy.toFixed(1);
              if (!pt.broken) {
                const curLen = Math.hypot(hx, hy);
                if (curLen > 0.5) {
                  const k = (oppLen0 > 0.5 ? oppLen0 : curLen) / curLen;
                  pt.inX = +(-hx * k).toFixed(1);
                  pt.inY = +(-hy * k).toFixed(1);
                }
              }
            } else {
              pt.inX = +hx.toFixed(1);
              pt.inY = +hy.toFixed(1);
              if (!pt.broken) {
                const curLen = Math.hypot(hx, hy);
                if (curLen > 0.5) {
                  const k = (oppLen0 > 0.5 ? oppLen0 : curLen) / curLen;
                  pt.outX = +(-hx * k).toFixed(1);
                  pt.outY = +(-hy * k).toFixed(1);
                }
              }
            }
            tl.requestCompRender();
            tl.updateMonitorGizmo();
          };
          const onUp = () => {
            window.removeEventListener('mousemove', onMove);
            window.removeEventListener('mouseup', onUp);
          };
          window.addEventListener('mousemove', onMove);
          window.addEventListener('mouseup', onUp);
          return;
        }

        // C1) Click / Drag / Convert Existing Pen Vertex (Works in BOTH Select & Pen Tools!)
        const penVertEl = e.target.closest && e.target.closest('[data-pen-vidx]');
        if (penVertEl && !penVertEl.dataset.penHandle) {
          const sel = tl.getPrimarySelectedClip();
          const pts = sel?.shapeProps?.pathPoints;
          const vIdx = parseInt(penVertEl.dataset.penVidx, 10);
          if (!sel || !Array.isArray(pts) || !pts[vIdx]) return;
          e.preventDefault();
          e.stopPropagation();
          tl.pause();
          const inv = matInv(tl.getWorldMatrix2D(sel, tl.playhead));

          // In Pen Tool on an OPEN path: clicking vertex 0 closes the path (and click-dragging pulls smooth close handles!)
          if (tl.activeTool === 'pen' && !sel.shapeProps.closed && !tl._penFinishedPath && vIdx === 0 && pts.length >= 2 && !e.altKey) {
            tl.pushUndo();
            sel.shapeProps.closed = true;
            if (sel.shapeProps.fillMode === 'none') sel.shapeProps.fillMode = 'solid';
            tl._penActiveVIdx = 0;
            tl._penFinishedPath = true;
            const p0 = pts[0] = normPenPt(pts[0]);
            const startX = e.clientX, startY = e.clientY;
            let dragged = false;
            const onMove = (me) => {
              if (!dragged && Math.hypot(me.clientX - startX, me.clientY - startY) < 4) return;
              dragged = true;
              const cp = tl.clientToComp(me.clientX, me.clientY);
              if (!cp) return;
              const loc = matApply(inv, cp.x - tl.comp.width / 2, cp.y - tl.comp.height / 2);
              const ox = +(loc.x - p0.x).toFixed(1);
              const oy = +(loc.y - p0.y).toFixed(1);
              p0.outX = ox; p0.outY = oy;
              p0.inX = -ox; p0.inY = -oy;
              p0.broken = false;
              tl.requestCompRender();
              tl.updateMonitorGizmo();
            };
            const onUp = () => {
              window.removeEventListener('mousemove', onMove);
              window.removeEventListener('mouseup', onUp);
              tl.showToast('Closed Bézier path');
              tl.requestCompRender();
              tl.updateMonitorGizmo();
            };
            window.addEventListener('mousemove', onMove);
            window.addEventListener('mouseup', onUp);
            tl.requestCompRender();
            tl.updateMonitorGizmo();
            return;
          }

          // Alt + Click / Drag = Convert Vertex (pull new smooth handles OR convert smooth -> corner!)
          if (e.altKey) {
            tl.pushUndo();
            tl._penActiveVIdx = vIdx;
            const pt = pts[vIdx] = normPenPt(pts[vIdx]);
            const startX = e.clientX, startY = e.clientY;
            let pulled = false;
            const onMove = (me) => {
              if (!pulled && Math.hypot(me.clientX - startX, me.clientY - startY) < 4) return;
              pulled = true;
              const cp = tl.clientToComp(me.clientX, me.clientY);
              if (!cp) return;
              const loc = matApply(inv, cp.x - tl.comp.width / 2, cp.y - tl.comp.height / 2);
              const ox = +(loc.x - pt.x).toFixed(1);
              const oy = +(loc.y - pt.y).toFixed(1);
              pt.outX = ox; pt.outY = oy;
              pt.inX = -ox; pt.inY = -oy;
              pt.broken = false;
              tl.requestCompRender();
              tl.updateMonitorGizmo();
            };
            const onUp = () => {
              window.removeEventListener('mousemove', onMove);
              window.removeEventListener('mouseup', onUp);
              if (!pulled) {
                pt.inX = 0; pt.inY = 0; pt.outX = 0; pt.outY = 0; pt.broken = false;
                tl.showToast('Converted to corner vertex');
              }
              tl.requestCompRender();
              tl.updateMonitorGizmo();
            };
            window.addEventListener('mousemove', onMove);
            window.addEventListener('mouseup', onUp);
            return;
          }

          // Drag vertex position (carrying handles cleanly!)
          tl.pushUndo();
          tl._penActiveVIdx = vIdx;
          const pt = pts[vIdx] = normPenPt(pts[vIdx]);
          const onMove = (me) => {
            const cp = tl.clientToComp(me.clientX, me.clientY);
            if (!cp) return;
            const loc = matApply(inv, cp.x - tl.comp.width / 2, cp.y - tl.comp.height / 2);
            pt.x = Math.round(loc.x);
            pt.y = Math.round(loc.y);
            tl.requestCompRender();
            tl.updateMonitorGizmo();
          };
          const onUp = () => {
            window.removeEventListener('mousemove', onMove);
            window.removeEventListener('mouseup', onUp);
          };
          window.addEventListener('mousemove', onMove);
          window.addEventListener('mouseup', onUp);
          tl.updateMonitorGizmo();
          return;
        }

        // C2) Click on a Bézier Curve Segment in Pen Tool -> Insert Vertex via Exact De Casteljau Split!
        const penSegEl = e.target.closest && e.target.closest('[data-pen-seg]');
        if (penSegEl && tl.activeTool === 'pen') {
          const sel = tl.getPrimarySelectedClip();
          const pts = sel?.shapeProps?.pathPoints;
          const segIdx = parseInt(penSegEl.dataset.penSeg, 10);
          if (sel && Array.isArray(pts) && pts.length >= 2 && (sel.shapeProps.closed || tl._penFinishedPath || e.shiftKey)) {
            e.preventDefault();
            e.stopPropagation();
            const cp = tl.clientToComp(e.clientX, e.clientY);
            if (!cp) return;
            const inv = matInv(tl.getWorldMatrix2D(sel, tl.playhead));
            const loc = matApply(inv, cp.x - tl.comp.width / 2, cp.y - tl.comp.height / 2);
            const a = normPenPt(pts[segIdx]);
            const nextIdx = (segIdx + 1) % pts.length;
            const b = normPenPt(pts[nextIdx]);
            let bestU = 0.5, bestD = Infinity;
            for (let s = 1; s < 40; s++) {
              const u = s / 40;
              const q = evalCubicPt(a, b, u);
              const d = Math.hypot(q.x - loc.x, q.y - loc.y);
              if (d < bestD) { bestD = d; bestU = u; }
            }
            tl.pushUndo();
            const split = splitCubicSegmentAt(a, b, bestU);
            pts[segIdx] = { ...a, outX: +split.p0Out.x.toFixed(1), outY: +split.p0Out.y.toFixed(1) };
            pts[nextIdx] = { ...b, inX: +split.p1In.x.toFixed(1), inY: +split.p1In.y.toFixed(1) };
            pts.splice(segIdx + 1, 0, {
              x: Math.round(split.mid.x), y: Math.round(split.mid.y),
              inX: +split.mid.inX.toFixed(1), inY: +split.mid.inY.toFixed(1),
              outX: +split.mid.outX.toFixed(1), outY: +split.mid.outY.toFixed(1),
              broken: false,
            });
            tl._penActiveVIdx = segIdx + 1;
            tl.requestCompRender();
            tl.updateMonitorGizmo();
            tl.showToast('Inserted Bézier vertex');
            return;
          }
        }

        // C3) True Cubic Bézier Pen Tool: Click = Corner, Click+Drag = Smooth Curve Handles!
        // (If a visual layer is selected for Masking, yield cleanly to chi-masks-pro.js!)
        if (tl.activeTool === 'pen') {
          if (tl.shouldDrawMask && tl.shouldDrawMask()) return;
          e.preventDefault();
          e.stopPropagation();
          tl.pause();
          const cp = tl.clientToComp(e.clientX, e.clientY);
          if (!cp) return;
          let sel = tl.getPrimarySelectedClip();
          let isNewPath = !sel || sel.kind !== 'shape' || sel.shapeProps?.type !== 'path' || sel.shapeProps.closed || tl._penFinishedPath;
          let loc;
          if (isNewPath) {
            const cx = Math.round(cp.x - tl.comp.width / 2);
            const cy = Math.round(cp.y - tl.comp.height / 2);
            tl._penFinishedPath = false;
            sel = tl.addShapeClip('path', {
              shapeProps: {
                type: 'path', fillMode: 'none', strokeEnabled: true, strokeColor: '#5ba8ff', strokeWidth: 5,
                pathPoints: [{ x: cx, y: cy, inX: 0, inY: 0, outX: 0, outY: 0, broken: false }],
                closed: false,
              },
            });
            loc = { x: cx, y: cy };
            tl._penActiveVIdx = 0;
          } else {
            const inv = matInv(tl.getWorldMatrix2D(sel, tl.playhead));
            loc = matApply(inv, cp.x - tl.comp.width / 2, cp.y - tl.comp.height / 2);
            tl.pushUndo();
            const pts = sel.shapeProps.pathPoints || (sel.shapeProps.pathPoints = []);
            if (pts.length >= 2 && Math.hypot(pts[0].x - loc.x, pts[0].y - loc.y) < 16) {
              sel.shapeProps.closed = true;
              if (sel.shapeProps.fillMode === 'none') sel.shapeProps.fillMode = 'solid';
              tl._penActiveVIdx = 0;
              tl._penFinishedPath = true;
            } else {
              pts.push({ x: Math.round(loc.x), y: Math.round(loc.y), inX: 0, inY: 0, outX: 0, outY: 0, broken: false });
              tl._penActiveVIdx = pts.length - 1;
            }
          }

          const activePt = sel.shapeProps.pathPoints[tl._penActiveVIdx];
          const inv = matInv(tl.getWorldMatrix2D(sel, tl.playhead));
          const startX = e.clientX, startY = e.clientY;
          let pulledCurve = false;

          const onMove = (me) => {
            if (!pulledCurve && Math.hypot(me.clientX - startX, me.clientY - startY) < 4) return;
            pulledCurve = true;
            const pNow = tl.clientToComp(me.clientX, me.clientY);
            if (!pNow || !activePt) return;
            const locNow = matApply(inv, pNow.x - tl.comp.width / 2, pNow.y - tl.comp.height / 2);
            let ox = locNow.x - activePt.x;
            let oy = locNow.y - activePt.y;
            if (me.shiftKey) {
              const ang = Math.round(Math.atan2(oy, ox) / (Math.PI / 4)) * (Math.PI / 4);
              const len = Math.hypot(ox, oy);
              ox = Math.cos(ang) * len;
              oy = Math.sin(ang) * len;
            }
            activePt.outX = +ox.toFixed(1);
            activePt.outY = +oy.toFixed(1);
            if (!me.altKey) {
              activePt.inX = +(-ox).toFixed(1);
              activePt.inY = +(-oy).toFixed(1);
              activePt.broken = false;
            } else {
              activePt.broken = true;
            }
            tl.requestCompRender();
            tl.updateMonitorGizmo();
          };
          const onUp = () => {
            window.removeEventListener('mousemove', onMove);
            window.removeEventListener('mouseup', onUp);
            tl.requestCompRender();
            tl.updateMonitorGizmo();
          };
          window.addEventListener('mousemove', onMove);
          window.addEventListener('mouseup', onUp);
          tl.requestCompRender();
          tl.updateMonitorGizmo();
          return;
        }

        // D) Anchor Point (Pan Behind) Drag
        const hitAnchorGizmo = e.target.closest && e.target.closest('[data-gizmo="anchor"]');
        if (tl.activeTool === 'anchor' || hitAnchorGizmo) {
          const sel = tl.getPrimarySelectedClip();
          if (!sel || sel.kind === 'audio' || sel.kind === 'adjustment') return;
          e.preventDefault();
          e.stopPropagation();
          tl.pause();
          const p0 = tl.clientToComp(e.clientX, e.clientY);
          if (!p0) return;
          tl.pushUndo();
          const r0 = tl.getLocalTransformRaw(sel, tl.playhead);
          const cos = Math.cos(r0.rotRad), sin = Math.sin(r0.rotRad);
          const sx = r0.scX * (r0.flipH ? -1 : 1), sy = r0.scY * (r0.flipV ? -1 : 1);

          const onMove = (me) => {
            const p1 = tl.clientToComp(me.clientX, me.clientY);
            if (!p1) return;
            const dWx = p1.x - p0.x, dWy = p1.y - p0.y;
            const rx = dWx * cos + dWy * sin, ry = -dWx * sin + dWy * cos;
            const nextAx = Math.round(r0.ax + rx / (Math.abs(sx) < 0.05 ? 0.05 : sx));
            const nextAy = Math.round(r0.ay + ry / (Math.abs(sy) < 0.05 ? 0.05 : sy));
            tl.setClipTransformProp(sel, 'anchorX', nextAx, false);
            tl.setClipTransformProp(sel, 'anchorY', nextAy, false);
            tl.setClipTransformProp(sel, 'x', Math.round(r0.px + dWx), false);
            tl.setClipTransformProp(sel, 'y', Math.round(r0.py + dWy), false);
            tl.requestCompRender();
            tl.updateMonitorGizmo();
          };
          const onUp = () => {
            window.removeEventListener('mousemove', onMove);
            window.removeEventListener('mouseup', onUp);
            if (tl.fxDrawerOpen && tl.fxDrawerTab === 'props') tl.renderFxDrawer();
          };
          window.addEventListener('mousemove', onMove);
          window.addEventListener('mouseup', onUp);
        }
      }, true);

      // Live rubber-band Pen Tool hover curve preview
      monVp.addEventListener('mousemove', (e) => {
        if (tl.activeTool !== 'pen' || e.buttons !== 0) return;
        const sel = tl.getPrimarySelectedClip();
        if (!sel || sel.kind !== 'shape' || sel.shapeProps?.type !== 'path' || sel.shapeProps.closed || tl._penFinishedPath) {
          if (tl._penHoverLocal) { tl._penHoverLocal = null; tl.updateMonitorGizmo(); }
          return;
        }
        const cp = tl.clientToComp(e.clientX, e.clientY);
        if (!cp) return;
        const inv = matInv(tl.getWorldMatrix2D(sel, tl.playhead));
        tl._penHoverLocal = matApply(inv, cp.x - tl.comp.width / 2, cp.y - tl.comp.height / 2);
        tl.updateMonitorGizmo();
      });
      monVp.addEventListener('mouseleave', () => {
        if (tl._penHoverLocal) { tl._penHoverLocal = null; tl.updateMonitorGizmo(); }
      });
    };

    const setChiTool = (t) => {
      if (tl._setTool) tl._setTool(t);
      else tl.activeTool = t;
    };
    tl.setChiTool = setChiTool;

    // 8. Wire Dedicated Tools Bar (Anchor, Pen, Text, Cam — Shape Tool owned by chi-masks-pro.js!)
    const wireToolsBar = () => {
      const yBtn = document.getElementById('tl-tool-anchor');
      if (yBtn) yBtn.onclick = (e) => { e.currentTarget.blur(); tl.toolForceMaskOnShape = false; setChiTool('anchor'); };
      const penBtn = document.getElementById('tl-tool-pen');
      if (penBtn) penBtn.onclick = (e) => { e.currentTarget.blur(); tl.toolForceMaskOnShape = false; tl._maskPenFinished = false; setChiTool('pen'); };
      const txtBtn = document.getElementById('chi-tool-text');
      if (txtBtn && !txtBtn.dataset.chiTextProWired) {
        txtBtn.onclick = (e) => { e.currentTarget.blur(); setChiTool('text'); };
      }
      wireMonitorInteractions();
    };

    // 9. Timeline Layer Headers: Fixed-Width Vertically Aligned Switches, CR, 3D, Modes, Matte & Parent Columns!
    const origRenderTracks = tl.renderTracks.bind(tl);
    tl.renderTracks = function (...args) {
      origRenderTracks(...args);
      const list = document.getElementById('tl-tracks-list');
      if (!list) return;

      const makeSwSpacer = (wPx = 18) => {
        const sp = document.createElement('span');
        sp.className = wPx === 18 ? 'chi-tl-sw-spacer' : 'chi-tl-col-spacer';
        sp.setAttribute('aria-hidden', 'true');
        sp.style.cssText = `display:inline-block;width:${wPx}px;height:18px;flex:0 0 ${wPx}px;visibility:hidden;pointer-events:none;`;
        return sp;
      };

      const showSwitches = this.tlShowSwitches !== undefined
        ? Boolean(this.tlShowSwitches)
        : (this.tlColumnMode !== 'modes');
      const showParent = this.tlShowParent !== false;

      list.querySelectorAll('.tl-track-row[data-track-id]').forEach((row) => {
        const tid = row.dataset.trackId;
        const trk = this.tracks.find((t) => t.id === tid);
        if (!trk || trk.kind === 'folder') return;
        const clip = this.clips.find((c) => c.trackId === tid) || null;
        const isAudio = trk.kind === 'audio' || clip?.kind === 'audio';

        const hdr = row.querySelector('.tl-track-header');
        const ctrls = row.querySelector('.tl-track-controls');
        if (!hdr || !ctrls || ctrls.dataset.chiEnhanced === '1') return;
        ctrls.dataset.chiEnhanced = '1';

        // 1) Switches group: insert crisp [CR | 3D] right after Lock (no blank spacer holes!)
        if (showSwitches) {
          const modeOrMatte = ctrls.querySelector('.chi-tl-mode-sel, .chi-tl-matte-sel, .chi-tl-mode-spacer, .chi-tl-matte-spacer');

          let crNode = null;
          if (!isAudio && clip && this.isVectorClip(clip)) {
            const bCr = document.createElement('button');
            bCr.type = 'button';
            const crOn = clip.kind === 'precomp' ? clip.continuouslyRasterize === true : clip.continuouslyRasterize !== false;
            bCr.className = `tl-tbtn chi-cr-btn ${crOn ? 'on-cr' : ''}`;
            bCr.style.cssText = 'width:18px;flex:0 0 18px;';
            bCr.title = clip.kind === 'precomp' ? 'Collapse Transformations' : 'Continuously Rasterize';
            bCr.innerHTML = '<i class="ph ph-sun"></i>';
            bCr.onclick = (e) => {
              e.stopPropagation();
              e.currentTarget.blur();
              this.pushUndo();
              clip.continuouslyRasterize = !crOn;
              this.renderTracks();
              if (this.fxDrawerOpen && this.fxDrawerTab === 'props') this.renderFxDrawer();
              this.requestCompRender();
            };
            crNode = bCr;
          }

          let d3Node = null;
          if (!isAudio && clip && clip.kind !== 'adjustment' && clip.kind !== 'camera' && clip.kind !== 'light') {
            const b3 = document.createElement('button');
            b3.type = 'button';
            b3.className = `tl-tbtn chi-3d-btn ${clip.is3D ? 'on-3d' : ''}`;
            b3.style.setProperty('width', '18px', 'important');
            b3.style.flex = '0 0 18px';
            b3.title = 'Toggle 3D Layer';
            b3.innerHTML = '<i class="ph ph-cube"></i>';
            b3.onclick = (e) => {
              e.stopPropagation();
              e.currentTarget.blur();
              this.pushUndo();
              clip.is3D = !clip.is3D;
              if (clip.is3D) this._3dModeUserOff = false;
              this.sync3DToolbarVisibility?.();
              this.renderTracks();
              if (this.fxDrawerOpen && this.fxDrawerTab === 'props') this.renderFxDrawer();
              this.renderContextBar?.();
              this.requestCompRender();
            };
            d3Node = b3;
          }

          const lockBtn = ctrls.querySelector('[data-tact="lock"]');
          const insertNode = (node, ref) => {
            if (!node) return;
            if (ref && ref.parentNode === ctrls) ctrls.insertBefore(node, ref);
            else ctrls.appendChild(node);
          };
          if (modeOrMatte) {
            insertNode(crNode, modeOrMatte);
            insertNode(d3Node, modeOrMatte);
          } else if (lockBtn && lockBtn.nextSibling) {
            const afterLock = lockBtn.nextSibling;
            insertNode(crNode, afterLock);
            insertNode(d3Node, afterLock);
          } else {
            insertNode(crNode, null);
            insertNode(d3Node, null);
          }
        } else if (!isAudio && clip) {
          // Minimal default: show only active CR / 3D / Parent badges when collapsed
          const crActive = clip.kind === 'precomp' && clip.continuouslyRasterize === true;
          if (crActive) {
            const bCr = document.createElement('button');
            bCr.type = 'button';
            bCr.className = 'tl-tbtn chi-cr-btn on-cr';
            bCr.title = 'Collapse Transformations (On)';
            bCr.innerHTML = '<i class="ph ph-sun"></i>';
            bCr.onclick = (e) => { e.stopPropagation(); e.currentTarget.blur(); this.pushUndo(); clip.continuouslyRasterize = false; this.renderTracks(); this.requestCompRender(); };
            ctrls.appendChild(bCr);
          }
          if (clip.is3D) {
            const b3 = document.createElement('button');
            b3.type = 'button';
            b3.className = 'tl-tbtn chi-3d-btn on-3d';
            b3.title = '3D Layer (On)';
            b3.innerHTML = '<i class="ph ph-cube"></i>';
            b3.onclick = (e) => { e.stopPropagation(); e.currentTarget.blur(); this.pushUndo(); clip.is3D = false; this.sync3DToolbarVisibility?.(); this.renderTracks(); this.requestCompRender(); };
            ctrls.appendChild(b3);
          }
        }

        // 2) Parent column alignment: ALWAYS append fixed-width [PickWhip (18px) | ParentDropdown (68px)] at right end of controls
        if (showParent) {
          if (!isAudio && clip) {
            const pClip = clip.parentId ? this.clips.find((c) => c.id === clip.parentId) : null;
            const pSel = document.createElement('select');
            pSel.className = `chi-tl-parent-sel ${pClip ? 'linked' : ''}`;
            pSel.style.cssText = 'width:68px;flex:0 0 68px;';
            pSel.title = 'Parent Layer';
            const populateParentOpts = () => {
              if (pSel.dataset.populated === '1') return;
              pSel.dataset.populated = '1';
              const candidates = this.clips.filter((c) => c.id !== clip.id && c.kind !== 'audio' && !this.wouldCreateParentCycle(clip.id, c.id));
              pSel.innerHTML = `<option value="">None</option>` + candidates.map((c) => `<option value="${esc(c.id)}" ${clip.parentId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('');
            };
            if (this.clips.length <= 30) {
              populateParentOpts();
            } else {
              pSel.innerHTML = pClip
                ? `<option value="">None</option><option value="${esc(pClip.id)}" selected>${esc(pClip.name)}</option>`
                : `<option value="" selected>None</option>`;
            }
            pSel.onmousedown = (e) => { e.stopPropagation(); populateParentOpts(); };
            pSel.onfocus = () => populateParentOpts();
            pSel.onclick = (e) => e.stopPropagation();
            pSel.onchange = (e) => { e.stopPropagation(); pSel.blur(); this.setLayerParent(clip.id, pSel.value || null); };

            const pw = document.createElement('button');
            pw.type = 'button';
            pw.className = `tl-tbtn chi-pickwhip-btn ${pClip ? 'linked' : ''}`;
            pw.style.cssText = 'width:18px;flex:0 0 18px;';
            pw.dataset.pwClip = clip.id;
            pw.title = pClip ? `Parent: "${pClip.name}"` : 'Parent';
            pw.innerHTML = '<i class="ph ph-spiral"></i>';
            pw.onmousedown = (e) => {
              e.stopPropagation();
              e.preventDefault();
              if (e.altKey) { this.setLayerParent(clip.id, null); return; }
              startPickWhipDrag(clip, pw, e);
            };

            ctrls.appendChild(pw);
            ctrls.appendChild(pSel);
          } else {
            ctrls.appendChild(makeSwSpacer(18));
            ctrls.appendChild(makeSwSpacer(68));
          }
        }
      });
    };

    function startPickWhipDrag(childClip, btnEl, startEv) {
      let svg = document.getElementById('chi-pickwhip-svg');
      if (!svg) {
        svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.id = 'chi-pickwhip-svg';
        svg.setAttribute('class', 'chi-pickwhip-svg');
        document.body.appendChild(svg);
      }
      const r = btnEl.getBoundingClientRect();
      const x0 = r.left + r.width / 2, y0 = r.top + r.height / 2;
      let hoveredRow = null;
      const drawWire = (x1, y1) => {
        svg.innerHTML = `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="var(--chi-accent, #5ba8ff)" stroke-width="2" stroke-dasharray="4 2"/><circle cx="${x0}" cy="${y0}" r="3.5" fill="var(--chi-accent, #5ba8ff)"/><circle cx="${x1}" cy="${y1}" r="4.5" fill="#ffffff" stroke="var(--chi-accent, #5ba8ff)" stroke-width="1.8"/>`;
      };
      drawWire(startEv.clientX, startEv.clientY);

      const onMove = (me) => {
        drawWire(me.clientX, me.clientY);
        const el = document.elementFromPoint(me.clientX, me.clientY);
        const row = el?.closest?.('.tl-track-row[data-track-id]') || null;
        if (hoveredRow && hoveredRow !== row) hoveredRow.classList.remove('pw-target');
        hoveredRow = row;
        if (hoveredRow) hoveredRow.classList.add('pw-target');
      };
      const onUp = () => {
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
        svg.innerHTML = '';
        if (hoveredRow) {
          hoveredRow.classList.remove('pw-target');
          const tid = hoveredRow.dataset.trackId;
          const targetClip = tl.clips.find((c) => c.trackId === tid);
          if (targetClip && targetClip.id !== childClip.id) tl.setLayerParent(childClip.id, targetClip.id);
        } else {
          tl.setLayerParent(childClip.id, null);
        }
      };
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    }

    // 10. Inspector PROPS Tab: Parent Selector, Anchor Point & Full 12-Shape Controls!
    const origRenderProps = tl.renderFxPropsTab.bind(tl);
    tl.renderFxPropsTab = function (body) {
      origRenderProps(body);
      const clip = this.getPrimarySelectedClip();
      if (!clip || clip.kind === 'audio') return;

      const tr = clip.transform || {};
      const kf = clip.keyframes || {};
      const localT = clamp(this.playhead - clip.start, 0, clip.duration);

      const topDiv = body.querySelector('.tl-fx-drawer-top');
      const textTopSec = body.querySelector('#chi-props-text-section');
      const fxTopSec = body.querySelector('#chi-props-fx-section');
      const anchorAfter = fxTopSec || textTopSec || topDiv;
      if (anchorAfter && !body.querySelector('#chi-p-ax') && clip.kind !== 'adjustment') {
        const curAx = Math.round(evalKf(tr.anchorX ?? 0, kf.anchorX, localT));
        const curAy = Math.round(evalKf(tr.anchorY ?? 0, kf.anchorY, localT));
        const crOn = clip.kind === 'precomp' ? clip.continuouslyRasterize === true : clip.continuouslyRasterize !== false;
        const sec = document.createElement('div');
        sec.className = 'tl-fx-section';
        sec.innerHTML = `
          <div class="tl-fx-sec-hdr" data-sec-key="props_anchor"><span>Anchor${this.isVectorClip(clip) ? ' &amp; Rasterize' : ''}</span><span>−</span></div>
          <div class="tl-fx-sec-body">
            <div class="tl-prop-row">
              <span class="tl-prop-lbl">
                <button type="button" class="tl-kf-btn ${(kf.anchorX?.length || kf.anchorY?.length) ? 'has-kf' : ''}" id="chi-kf-anchor" title="Keyframe Anchor Point">◆</button>
                <span>Anchor</span>
              </span>
              <div class="tl-prop-pair">
                <label class="tl-prop-field"><span>X</span><input id="chi-p-ax" type="number" step="1" value="${curAx}"></label>
                <label class="tl-prop-field"><span>Y</span><input id="chi-p-ay" type="number" step="1" value="${curAy}"></label>
                <button type="button" id="chi-p-anc-ctr" class="tl-btn icon" style="height:24px; width:24px;" title="Center Anchor Point (Ctrl+Alt+Home)"><i class="ph ph-crosshair"></i></button>
              </div>
            </div>
            ${this.isVectorClip(clip) ? `
            <div class="tl-prop-row" style="margin-top:4px;">
              <span class="tl-prop-lbl"><i class="ph ph-sun" style="font-size:12px; color:var(--chi-accent);"></i>${clip.kind === 'precomp' ? 'Collapse Transformations' : 'Continuously Rasterize'}</span>
              <input id="chi-p-cr" type="checkbox" ${crOn ? 'checked' : ''} title="${clip.kind === 'precomp' ? 'Collapse Transformations' : 'Continuously Rasterize'}">
            </div>` : ''}
          </div>
        `;
        anchorAfter.insertAdjacentElement('afterend', sec);
        const aHdr = sec.querySelector('.tl-fx-sec-hdr');
        const aBd = sec.querySelector('.tl-fx-sec-body');
        if (aHdr && aBd) {
          aHdr.onclick = () => {
            const col = !aBd.classList.contains('collapsed');
            aBd.classList.toggle('collapsed', col);
            aHdr.querySelector('span:last-child').textContent = col ? '+' : '−';
          };
        }

        const axEl = sec.querySelector('#chi-p-ax'), ayEl = sec.querySelector('#chi-p-ay');
        if (axEl) { axEl.oninput = () => { const v = parseFloat(axEl.value); if (!Number.isNaN(v)) this.setClipTransformProp(clip, 'anchorX', v); }; this.bindScrubbyNumber(axEl); }
        if (ayEl) { ayEl.oninput = () => { const v = parseFloat(ayEl.value); if (!Number.isNaN(v)) this.setClipTransformProp(clip, 'anchorY', v); }; this.bindScrubbyNumber(ayEl); }
        sec.querySelector('#chi-p-anc-ctr')?.addEventListener('click', () => this.centerAnchorPoint(clip));
        sec.querySelector('#chi-kf-anchor')?.addEventListener('click', () => { this.toggleKeyframe(clip, 'anchorX'); this.toggleKeyframe(clip, 'anchorY'); });
        sec.querySelector('#chi-p-cr')?.addEventListener('change', (e) => {
          this.pushUndo();
          clip.continuouslyRasterize = e.target.checked;
          this.renderTracks();
          this.requestCompRender();
        });

        // Align & Distribute Section (After Effects style: Align to Comp or Selection + Distribute 6 modes!)
        const selVisual = Array.from(this.selectedClipIds)
          .map((id) => this.clips.find((c) => c.id === id))
          .filter((c) => c && c.kind !== 'audio' && c.kind !== 'adjustment');
        const selCount = selVisual.length;
        if (!this._chiAlignTo) this._chiAlignTo = 'auto';
        const alignRefMode = selCount >= 2 ? (this._chiAlignTo === 'comp' ? 'comp' : 'selection') : 'comp';
        const distDisabled = selCount < 2;
        const alignSec = document.createElement('div');
        alignSec.className = 'tl-fx-section';
        alignSec.id = 'chi-props-align-section';
        alignSec.innerHTML = `
          <div class="tl-fx-sec-hdr" data-sec-key="props_align"><span>Align &amp; Distribute</span><span>−</span></div>
          <div class="tl-fx-sec-body">
            <div class="chi-align-subhdr">
              <span>Align</span>
              ${selCount >= 2 ? `<select id="chi-align-ref" class="tl-select" style="height:19px; font-size:9.5px; padding:0 4px; width:86px;">
                <option value="selection" ${alignRefMode === 'selection' ? 'selected' : ''}>Selection</option>
                <option value="comp" ${alignRefMode === 'comp' ? 'selected' : ''}>Comp</option>
              </select>` : `<span style="opacity:0.65;">Comp</span>`}
            </div>
            <div class="chi-align-grid">
              <button type="button" class="chi-align-btn" data-align="left" title="Align Left Edges"><i class="ph ph-align-left-simple"></i></button>
              <button type="button" class="chi-align-btn" data-align="hcenter" title="Align Horizontal Centers"><i class="ph ph-align-center-horizontal-simple"></i></button>
              <button type="button" class="chi-align-btn" data-align="right" title="Align Right Edges"><i class="ph ph-align-right-simple"></i></button>
              <button type="button" class="chi-align-btn" data-align="top" title="Align Top Edges"><i class="ph ph-align-top-simple"></i></button>
              <button type="button" class="chi-align-btn" data-align="vcenter" title="Align Vertical Centers"><i class="ph ph-align-center-vertical-simple"></i></button>
              <button type="button" class="chi-align-btn" data-align="bottom" title="Align Bottom Edges"><i class="ph ph-align-bottom-simple"></i></button>
            </div>
            <div class="chi-align-subhdr"><span>Distribute</span></div>
            <div class="chi-align-grid">
              <button type="button" class="chi-align-btn" data-dist="left" ${distDisabled ? 'disabled' : ''} title="Distribute Left Edges"><i class="ph ph-align-left"></i></button>
              <button type="button" class="chi-align-btn" data-dist="hcenter" ${distDisabled ? 'disabled' : ''} title="Distribute Horizontally"><i class="ph ph-distribute-horizontal"></i></button>
              <button type="button" class="chi-align-btn" data-dist="right" ${distDisabled ? 'disabled' : ''} title="Distribute Right Edges"><i class="ph ph-align-right"></i></button>
              <button type="button" class="chi-align-btn" data-dist="top" ${distDisabled ? 'disabled' : ''} title="Distribute Top Edges"><i class="ph ph-align-top"></i></button>
              <button type="button" class="chi-align-btn" data-dist="vcenter" ${distDisabled ? 'disabled' : ''} title="Distribute Vertically"><i class="ph ph-distribute-vertical"></i></button>
              <button type="button" class="chi-align-btn" data-dist="bottom" ${distDisabled ? 'disabled' : ''} title="Distribute Bottom Edges"><i class="ph ph-align-bottom"></i></button>
            </div>
          </div>
        `;
        sec.insertAdjacentElement('afterend', alignSec);
        const alHdr = alignSec.querySelector('.tl-fx-sec-hdr');
        const alBd = alignSec.querySelector('.tl-fx-sec-body');
        if (alHdr && alBd) {
          alHdr.onclick = () => {
            const col = !alBd.classList.contains('collapsed');
            alBd.classList.toggle('collapsed', col);
            alHdr.querySelector('span:last-child').textContent = col ? '+' : '−';
          };
        }
        alignSec.querySelector('#chi-align-ref')?.addEventListener('change', (e) => {
          this._chiAlignTo = e.target.value;
        });
        alignSec.querySelectorAll('[data-align]').forEach((b) => {
          b.onclick = () => this.alignSelectedLayers(b.dataset.align, alignSec.querySelector('#chi-align-ref')?.value || alignRefMode);
        });
        alignSec.querySelectorAll('[data-dist]').forEach((b) => {
          b.onclick = () => this.distributeSelectedLayers(b.dataset.dist);
        });
      }

      if (clip.kind === 'shape') {
        if (!clip.shapeProps) clip.shapeProps = defaultShapeProps();
        const defs = defaultShapeProps(clip.shapeProps.type);
        for (const [dk, dv] of Object.entries(defs)) {
          if (clip.shapeProps[dk] === undefined) clip.shapeProps[dk] = dv;
        }
        const sp = clip.shapeProps;
        const shpSec = document.createElement('div');
        shpSec.className = 'tl-fx-section';
        shpSec.innerHTML = `
          <div class="tl-fx-sec-hdr" data-sec-key="props_shape"><span>Shape &amp; Vector</span><span>−</span></div>
          <div class="tl-fx-sec-body">
            <div class="tl-prop-row">
              <span class="tl-prop-lbl">Shape</span>
              <select id="chi-shp-type" class="tl-select" style="width:154px;">
                ${SHAPE_TYPES.map((st) => `<option value="${st.id}" ${sp.type === st.id ? 'selected' : ''}>${esc(st.label)}</option>`).join('')}
              </select>
            </div>
            <div class="tl-prop-row">
              <span class="tl-prop-lbl"><button type="button" class="tl-kf-btn" data-skf="shp:width">◆</button>Size</span>
              <div class="tl-prop-pair">
                <label class="tl-prop-field"><span>W</span><input id="chi-shp-w" type="number" min="2" max="4000" step="1" value="${Math.round(sp.width)}"></label>
                <label class="tl-prop-field"><span>H</span><input id="chi-shp-h" type="number" min="2" max="4000" step="1" value="${Math.round(sp.height)}"></label>
                <button type="button" id="chi-shp-fitcomp" class="tl-btn" style="height:20px; padding:0 5px; font-size:9px;" title="Match Comp Size">Comp</button>
              </div>
            </div>
            ${(sp.type === 'rect' || sp.type === 'roundRect') ? `
              <div class="tl-prop-row">
                <span class="tl-prop-lbl"><button type="button" class="tl-kf-btn" data-skf="shp:roundness">◆</button>Roundness</span>
                <label class="tl-prop-field"><input id="chi-shp-rnd" type="number" min="0" max="500" step="1" value="${Math.round(sp.roundness || 0)}"><span>px</span></label>
              </div>` : ''}
            ${(sp.type === 'polygon' || sp.type === 'star') ? `
              <div class="tl-prop-row">
                <span class="tl-prop-lbl"><button type="button" class="tl-kf-btn" data-skf="shp:points">◆</button>Points</span>
                <label class="tl-prop-field"><input id="chi-shp-pts" type="number" min="3" max="32" step="1" value="${Math.round(sp.points || 5)}"></label>
              </div>` : ''}
            ${sp.type === 'star' ? `
              <div class="tl-prop-row">
                <span class="tl-prop-lbl"><button type="button" class="tl-kf-btn" data-skf="shp:innerRadius">◆</button>Inner %</span>
                <label class="tl-prop-field"><input id="chi-shp-ir" type="number" min="5" max="95" step="1" value="${Math.round(sp.innerRadius || 48)}"><span>%</span></label>
              </div>` : ''}
            <div class="tl-prop-row">
              <span class="tl-prop-lbl">Fill</span>
              <div style="display:flex; align-items:center; gap:5px;">
                <select id="chi-shp-fillmode" class="tl-select" style="width:92px;">
                  <option value="solid" ${sp.fillMode === 'solid' ? 'selected' : ''}>Solid</option>
                  <option value="linear" ${sp.fillMode === 'linear' ? 'selected' : ''}>Linear</option>
                  <option value="radial" ${sp.fillMode === 'radial' ? 'selected' : ''}>Radial</option>
                  <option value="none" ${sp.fillMode === 'none' ? 'selected' : ''}>None</option>
                </select>
                ${sp.fillMode === 'solid' ? `<input id="chi-shp-fc1" class="chi-color-swatch" type="color" value="${sp.fillColor || '#ffffff'}">` : ''}
                ${sp.fillMode !== 'none' ? `<label class="tl-prop-field" style="width:52px;"><input id="chi-shp-fop" type="number" min="0" max="100" step="1" value="${Math.round(sp.fillOpacity ?? 100)}"><span>%</span></label>` : ''}
              </div>
            </div>
            <div class="tl-prop-row">
              <span class="tl-prop-lbl"><button type="button" class="tl-kf-btn" data-skf="shp:strokeWidth">◆</button>Stroke</span>
              <div style="display:flex; align-items:center; gap:4px;">
                <input id="chi-shp-st-on" type="checkbox" ${sp.strokeEnabled ? 'checked' : ''} title="Enable Stroke">
                <select id="chi-shp-stmode" class="tl-select" style="width:64px; padding:0 3px;">
                  <option value="solid" ${(sp.strokeMode || 'solid') === 'solid' ? 'selected' : ''}>Solid</option>
                  <option value="linear" ${sp.strokeMode === 'linear' ? 'selected' : ''}>Linear</option>
                  <option value="radial" ${sp.strokeMode === 'radial' ? 'selected' : ''}>Radial</option>
                </select>
                <input id="chi-shp-sc" class="chi-color-swatch" type="color" value="${sp.strokeColor || '#5ba8ff'}">
                <label class="tl-prop-field" style="width:48px;"><input id="chi-shp-sw" type="number" min="0" max="200" step="1" value="${sp.strokeWidth || 6}"><span>px</span></label>
              </div>
            </div>
            <div class="tl-prop-row">
              <span class="tl-prop-lbl"><button type="button" class="tl-kf-btn" data-skf="shp:trimEnd">◆</button>Trim Paths</span>
              <div class="tl-prop-pair">
                <label class="tl-prop-field"><span>S</span><input id="chi-shp-ts" type="number" min="0" max="100" step="1" value="${Math.round(sp.trimStart || 0)}"></label>
                <label class="tl-prop-field"><span>E</span><input id="chi-shp-te" type="number" min="0" max="100" step="1" value="${Math.round(sp.trimEnd ?? 100)}"></label>
                <label class="tl-prop-field"><span>°</span><input id="chi-shp-to" type="number" min="-720" max="720" step="1" value="${Math.round(sp.trimOffset || 0)}"></label>
              </div>
            </div>
            <div class="tl-prop-row">
              <span class="tl-prop-lbl"><button type="button" class="tl-kf-btn" data-skf="shp:repeaterCopies">◆</button>Repeater</span>
              <div class="tl-prop-pair">
                <label class="tl-prop-field"><span>×</span><input id="chi-shp-rc" type="number" min="1" max="24" step="1" value="${Math.round(sp.repeaterCopies || 1)}"></label>
                <label class="tl-prop-field"><span>X</span><input id="chi-shp-rx" type="number" step="1" value="${Math.round(sp.repeaterOffsetX || 40)}"></label>
                <label class="tl-prop-field"><span>°</span><input id="chi-shp-rr" type="number" step="1" value="${Math.round(sp.repeaterRotation || 0)}"></label>
              </div>
            </div>
          </div>
        `;
        // Place Shape & Vector right at the top of Props (under Footage Effects) so Fill/Gradient controls need zero scrolling!
        const fxSecTop = body.querySelector('.tl-fx-section');
        if (fxSecTop && fxSecTop.nextSibling) {
          body.insertBefore(shpSec, fxSecTop.nextSibling);
        } else {
          body.prepend(shpSec);
        }

        const setShp = (k, val, rerender = false) => {
          sp[k] = val;
          const prop = `shp:${k}`;
          if (clip.keyframes?.[prop]?.length > 0) this.setClipPropValue(clip, prop, val);
          this.requestCompRender();
          this.updateMonitorGizmo();
          if (rerender) this.renderFxDrawer();
        };
        const bNum = (sel, key) => {
          const el = shpSec.querySelector(sel);
          if (!el) return;
          el.oninput = () => { const v = parseFloat(el.value); if (!Number.isNaN(v)) setShp(key, v); };
          this.bindScrubbyNumber(el);
        };
        shpSec.querySelector('#chi-shp-type').onchange = (e) => { this.pushUndo(); setShp('type', e.target.value, true); };
        shpSec.querySelector('#chi-shp-fitcomp')?.addEventListener('click', () => {
          this.pushUndo();
          sp.width = this.comp.width || 1920;
          sp.height = this.comp.height || 1080;
          if (sp.fillMode === 'radial') {
            sp.gradStartX = 0; sp.gradStartY = 0;
            sp.gradEndX = Math.round(Math.hypot(sp.width / 2, sp.height / 2));
            sp.gradEndY = 0;
          }
          if (clip.transform) { clip.transform.x = 0; clip.transform.y = 0; }
          this.requestCompRender();
          this.updateMonitorGizmo();
          this.renderFxDrawer();
        });
        shpSec.querySelector('#chi-shp-fillmode').onchange = (e) => {
          this.pushUndo();
          const mode = e.target.value;
          if ((mode === 'linear' || mode === 'radial') && (!Array.isArray(sp.gradStops) || sp.gradStops.length < 2)) {
            sp.gradStops = getShapeGradStops(sp, false).map((s) => ({ ...s }));
          }
          sp.gradStartX = null; sp.gradStartY = null; sp.gradEndX = null; sp.gradEndY = null;
          setShp('fillMode', mode, true);
          this.renderContextBar?.();
        };
        shpSec.querySelector('#chi-shp-fc1')?.addEventListener('input', (e) => {
          if (sp.fillMode === 'none') {
            sp.fillMode = 'solid';
            const fm = shpSec.querySelector('#chi-shp-fillmode');
            if (fm) fm.value = 'solid';
          }
          setShp('fillColor', e.target.value);
          const cbFc = document.getElementById('chi-cb-shp-fc');
          if (cbFc) cbFc.value = e.target.value;
        });
        bNum('#chi-shp-fop', 'fillOpacity');

        shpSec.querySelector('#chi-shp-st-on').onchange = (e) => { this.pushUndo(); setShp('strokeEnabled', e.target.checked); this.renderContextBar?.(); };
        shpSec.querySelector('#chi-shp-stmode')?.addEventListener('change', (e) => {
          this.pushUndo();
          sp.strokeEnabled = true;
          const stOn = shpSec.querySelector('#chi-shp-st-on');
          if (stOn) stOn.checked = true;
          if (!Array.isArray(sp.strokeGradStops) || sp.strokeGradStops.length < 2) {
            sp.strokeGradStops = [
              { pos: 0, color: sp.strokeColor || '#5ba8ff', alpha: 100 },
              { pos: 100, color: '#ffffff', alpha: 0 },
            ];
          }
          setShp('strokeMode', e.target.value, true);
        });
        shpSec.querySelector('#chi-shp-sc').oninput = (e) => {
          sp.strokeEnabled = true;
          if (!sp.strokeWidth || sp.strokeWidth <= 0) sp.strokeWidth = 5;
          const stOn = shpSec.querySelector('#chi-shp-st-on');
          if (stOn) stOn.checked = true;
          if (Array.isArray(sp.strokeGradStops) && sp.strokeGradStops[0]) sp.strokeGradStops[0].color = e.target.value;
          setShp('strokeColor', e.target.value);
          const cbSc = document.getElementById('chi-cb-shp-sc');
          if (cbSc) cbSc.value = e.target.value;
        };
        bNum('#chi-shp-w', 'width'); bNum('#chi-shp-h', 'height'); bNum('#chi-shp-rnd', 'roundness');
        bNum('#chi-shp-pts', 'points'); bNum('#chi-shp-ir', 'innerRadius'); bNum('#chi-shp-sw', 'strokeWidth');
        bNum('#chi-shp-ts', 'trimStart'); bNum('#chi-shp-te', 'trimEnd'); bNum('#chi-shp-to', 'trimOffset');
        bNum('#chi-shp-rc', 'repeaterCopies'); bNum('#chi-shp-rx', 'repeaterOffsetX'); bNum('#chi-shp-rr', 'repeaterRotation');
        shpSec.querySelectorAll('[data-skf]').forEach((b) => { b.onclick = () => this.toggleKeyframe(clip, b.dataset.skf); });
      }
    };

    window.addEventListener('keydown', (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;
      if (document.querySelector('.tl-modal-backdrop')) return;
      const k = e.key.toLowerCase();
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.altKey && e.shiftKey && k === 'y') { e.preventDefault(); tl.addNullClip(); }
      else if (mod && e.altKey && e.key === 'Home') { e.preventDefault(); const sel = tl.getPrimarySelectedClip(); if (sel) tl.centerAnchorPoint(sel); }
      else if (!mod && !e.altKey && !e.shiftKey && k === 'y') { e.preventDefault(); setChiTool('anchor'); }
      else if (!mod && !e.altKey && !e.shiftKey && k === 'g') { e.preventDefault(); setChiTool('gradient'); }
      else if (!mod && !e.altKey && e.shiftKey && k === 'g') { e.preventDefault(); setChiTool('pen'); }
      else if (tl.activeTool === 'gradient' && e.key === 'Escape') { e.preventDefault(); setChiTool('select'); }
      else if (tl.activeTool === 'pen' && e.key === 'Escape') {
        e.preventDefault();
        tl._penFinishedPath = true;
        tl._penHoverLocal = null;
        setChiTool('select');
      } else if (tl.activeTool === 'pen' && e.key === 'Enter') {
        if (!tl._penFinishedPath) {
          e.preventDefault();
          tl._penFinishedPath = true;
          tl._penHoverLocal = null;
          tl.updateMonitorGizmo();
        }
      } else if ((e.key === 'Backspace' || e.key === 'Delete') && tl.activeTool === 'pen' && tl._penActiveVIdx >= 0) {
        const sel = tl.getPrimarySelectedClip();
        if (sel?.kind === 'shape' && sel.shapeProps?.type === 'path' && Array.isArray(sel.shapeProps.pathPoints) && sel.shapeProps.pathPoints.length > 1) {
          e.preventDefault();
          e.stopPropagation();
          tl.pushUndo();
          sel.shapeProps.pathPoints.splice(tl._penActiveVIdx, 1);
          tl._penActiveVIdx = Math.min(tl._penActiveVIdx, sel.shapeProps.pathPoints.length - 1);
          tl.requestCompRender();
          tl.updateMonitorGizmo();
        }
      }
    });

    // After Effects-Style Layer Bounds, Align & Distribute Engine
    tl.getLayerCompBounds = function (clip, timeSec = this.playhead) {
      const compW = this.comp.width || 1920;
      const compH = this.comp.height || 1080;
      const tr = clip.transform || {};
      const kf = clip.keyframes || {};
      const lt = clamp(timeSec - clip.start, 0, clip.duration);
      const x = evalKf(tr.x ?? 0, kf.x, lt);
      const y = evalKf(tr.y ?? 0, kf.y, lt);
      const ax = evalKf(tr.anchorX ?? 0, kf.anchorX, lt);
      const ay = evalKf(tr.anchorY ?? 0, kf.anchorY, lt);
      const scU = evalKf(tr.scale ?? 100, kf.scale, lt);
      const sx = (clip.separateScale ? evalKf(tr.scaleX ?? scU, kf.scaleX, lt) : scU) / 100;
      const sy = (clip.separateScale ? evalKf(tr.scaleY ?? scU, kf.scaleY, lt) : scU) / 100;

      let baseW = compW;
      let baseH = compH;
      if (clip.kind === 'shape' && clip.shapeProps) {
        baseW = Math.max(4, Number(clip.shapeProps.width) || 300);
        baseH = Math.max(4, Number(clip.shapeProps.height) || 200);
      } else if (clip.kind === 'text' && clip.textProps) {
        const tp = clip.textProps;
        const lines = String(tp.text || 'Text').split('\n');
        const fs = Math.max(8, Number(tp.fontSize) || 72);
        const maxChars = Math.max(1, ...lines.map((l) => l.length));
        baseW = Math.max(fs, Math.round(maxChars * fs * 0.62));
        baseH = Math.max(fs, Math.round(lines.length * fs * (tp.lineHeight || 1.18)));
      } else if (clip.kind === 'null') {
        baseW = 100; baseH = 100;
      } else if (clip.kind === 'precomp' && clip.preCompId) {
        const pc = clip.preCompId === 'root' ? this._rootCompStash : (this.preComps || []).find((p) => p.id === clip.preCompId);
        if (pc?.comp) { baseW = pc.comp.width || compW; baseH = pc.comp.height || compH; }
      } else if (clip.mediaId) {
        const m = this.mediaBin?.find((mm) => mm.id === clip.mediaId);
        if (m && m.width > 0 && m.height > 0) {
          const fit = Math.min(compW / m.width, compH / m.height);
          baseW = m.width * fit;
          baseH = m.height * fit;
        }
      }

      const w = Math.abs(baseW * sx);
      const h = Math.abs(baseH * sy);
      const cx = x - ax * sx;
      const cy = y - ay * sy;
      return {
        clip, x, y, cx, cy, w, h,
        left: cx - w / 2,
        right: cx + w / 2,
        top: cy - h / 2,
        bottom: cy + h / 2,
      };
    };

    tl.alignSelectedLayers = function (mode, refMode = 'auto') {
      const clips = Array.from(this.selectedClipIds)
        .map((id) => this.clips.find((c) => c.id === id))
        .filter((c) => c && c.kind !== 'audio' && c.kind !== 'adjustment');
      if (!clips.length) return;
      this.pushUndo();
      const compW = this.comp.width || 1920;
      const compH = this.comp.height || 1080;
      const boxes = clips.map((c) => this.getLayerCompBounds(c));
      const useSelection = clips.length >= 2 && refMode !== 'comp';

      const refLeft = useSelection ? Math.min(...boxes.map((b) => b.left)) : -compW / 2;
      const refRight = useSelection ? Math.max(...boxes.map((b) => b.right)) : compW / 2;
      const refTop = useSelection ? Math.min(...boxes.map((b) => b.top)) : -compH / 2;
      const refBottom = useSelection ? Math.max(...boxes.map((b) => b.bottom)) : compH / 2;
      const refCx = (refLeft + refRight) / 2;
      const refCy = (refTop + refBottom) / 2;

      for (const b of boxes) {
        let dx = 0, dy = 0;
        if (mode === 'left') dx = refLeft - b.left;
        else if (mode === 'right') dx = refRight - b.right;
        else if (mode === 'hcenter') dx = refCx - b.cx;
        else if (mode === 'top') dy = refTop - b.top;
        else if (mode === 'bottom') dy = refBottom - b.bottom;
        else if (mode === 'vcenter') dy = refCy - b.cy;

        if (Math.abs(dx) > 0.01) this.setClipTransformProp(b.clip, 'x', Math.round((b.x + dx) * 10) / 10);
        if (Math.abs(dy) > 0.01) this.setClipTransformProp(b.clip, 'y', Math.round((b.y + dy) * 10) / 10);
      }
      this.renderTracks();
      this.renderInspector();
      this.updateMonitorGizmo();
      this.requestCompRender();
    };

    tl.distributeSelectedLayers = function (mode) {
      const clips = Array.from(this.selectedClipIds)
        .map((id) => this.clips.find((c) => c.id === id))
        .filter((c) => c && c.kind !== 'audio' && c.kind !== 'adjustment');
      if (clips.length < 2) return;
      this.pushUndo();
      const boxes = clips.map((c) => this.getLayerCompBounds(c));
      const isHoriz = (mode === 'left' || mode === 'hcenter' || mode === 'right');

      const getKey = (b) => {
        if (mode === 'left') return b.left;
        if (mode === 'right') return b.right;
        if (mode === 'hcenter') return b.cx;
        if (mode === 'top') return b.top;
        if (mode === 'bottom') return b.bottom;
        return b.cy;
      };

      boxes.sort((a, b) => getKey(a) - getKey(b));
      if (boxes.length === 2) {
        const compSpan = isHoriz ? (this.comp.width || 1920) : (this.comp.height || 1080);
        const targets = [-compSpan / 4, compSpan / 4];
        boxes.forEach((b, i) => {
          const cur = isHoriz ? b.cx : b.cy;
          const delta = targets[i] - cur;
          this.setClipTransformProp(b.clip, isHoriz ? 'x' : 'y', Math.round(((isHoriz ? b.x : b.y) + delta) * 10) / 10);
        });
      } else {
        const firstVal = getKey(boxes[0]);
        const lastVal = getKey(boxes[boxes.length - 1]);
        const step = (lastVal - firstVal) / (boxes.length - 1);
        for (let i = 1; i < boxes.length - 1; i++) {
          const b = boxes[i];
          const target = firstVal + step * i;
          const delta = target - getKey(b);
          if (Math.abs(delta) > 0.01) {
            this.setClipTransformProp(b.clip, isHoriz ? 'x' : 'y', Math.round(((isHoriz ? b.x : b.y) + delta) * 10) / 10);
          }
        }
      }
      this.renderTracks();
      this.renderInspector();
      this.updateMonitorGizmo();
      this.requestCompRender();
    };

    wireToolsBar();
    setTimeout(wireToolsBar, 300);
    tl.renderTracks();
    tl.requestCompRender();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', installLayersAndShapes);
  else installLayersAndShapes();
  window.__installChiLayersShapes = installLayersAndShapes;
})();
