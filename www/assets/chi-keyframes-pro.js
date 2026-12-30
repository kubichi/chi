/* ==========================================================================
   chi — After Effects Pro Keyframes Engine
   Full AE Temporal Keyframe Types (Linear, Auto Bezier, Continuous Bezier,
   Easy Ease, Easy Ease In, Easy Ease Out, Hold, Roving Across Time),
   Crisp Split-Half SVG Icons, Ctrl+Click / Ctrl+Alt+Click / F9 / Ctrl+Alt+H,
   Right-Click Context Menu, Keyframe Velocity Modal, and Exact t=0 Alignment.
   ========================================================================== */
(function () {
  'use strict';

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const round3 = (v) => +Number(v).toFixed(3);
  const round4 = (v) => +Number(v).toFixed(4);

  const SPATIAL_POS_PROPS = new Set(['x', 'y', 'z', 'pos']);
  const SPATIAL_ANCHOR_PROPS = new Set(['anchorX', 'anchorY', 'anchorZ', 'anchor']);

  function getSpatialGroup(prop) {
    if (SPATIAL_POS_PROPS.has(prop)) return 'pos';
    if (SPATIAL_ANCHOR_PROPS.has(prop)) return 'anchor';
    return null;
  }

  function getSpatialAxes(clip, group) {
    const is3d = Boolean(clip && (clip.is3D || clip.kind === 'model3d' || clip.kind === 'camera' || clip.kind === 'light'));
    if (group === 'pos') return is3d ? ['x', 'y', 'z'] : ['x', 'y'];
    if (group === 'anchor') return is3d ? ['anchorX', 'anchorY', 'anchorZ'] : ['anchorX', 'anchorY'];
    return [];
  }

  function isHexColor(v) {
    return typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
  }

  function isHoldOut(kf) {
    if (!kf) return false;
    return kf.outType === 'hold' || kf.kfType === 'hold' || kf.ease === 'hold';
  }

  function inferBaseHalfType(kf) {
    if (!kf) return 'linear';
    if (kf.kfType === 'autoBezier' || kf.ease === 'autoBezier') return 'autoBezier';
    if (kf.kfType === 'linear' || kf.ease === 'linear') return 'linear';
    if (kf.kfType === 'hold' || kf.ease === 'hold') return 'hold';
    return 'bezier';
  }

  function normalizeKeyframeMeta(kf, prevKf = null) {
    if (!kf) return;
    if (kf.kfType && kf.inType && kf.outType) return;

    const e = kf.ease || 'bezier';
    if (e === 'hold' || kf.kfType === 'hold') {
      kf.kfType = 'hold';
      kf.outType = 'hold';
      if (!kf.inType) {
        if (prevKf && isHoldOut(prevKf)) kf.inType = 'hold';
        else if (prevKf && prevKf.outType && prevKf.outType !== 'hold') kf.inType = prevKf.outType === 'autoBezier' ? 'bezier' : prevKf.outType;
        else kf.inType = 'linear';
      }
      if (!kf.prevOutType) kf.prevOutType = 'linear';
      kf.continuous = false;
      kf.roving = false;
      return;
    }

    if (e === 'linear' || kf.kfType === 'linear') {
      kf.kfType = 'linear';
      kf.inType = kf.inType || 'linear';
      kf.outType = kf.outType || 'linear';
      if (kf.continuous === undefined) kf.continuous = false;
      return;
    }

    if (e === 'autoBezier' || kf.kfType === 'autoBezier') {
      kf.kfType = 'autoBezier';
      kf.inType = 'autoBezier';
      kf.outType = 'autoBezier';
      kf.continuous = true;
      return;
    }

    if (e === 'easeIn' || kf.kfType === 'easeIn') {
      kf.kfType = 'easeIn';
      kf.inType = kf.inType || 'bezier';
      kf.outType = kf.outType || 'linear';
      if (kf.continuous === undefined) kf.continuous = false;
      return;
    }

    if (e === 'easeOut' || kf.kfType === 'easeOut') {
      kf.kfType = 'easeOut';
      kf.inType = kf.inType || 'linear';
      kf.outType = kf.outType || 'bezier';
      if (kf.continuous === undefined) kf.continuous = false;
      return;
    }

    // Default Chi keyframes (no explicit AE kfType set yet) preserve the original crisp Chi diamond icon!
    if (!kf.kfType && (e === 'easeInOut' || e === 'bezier' || !kf.ease)) {
      kf.kfType = 'linear';
      kf.inType = 'linear';
      kf.outType = 'linear';
      if (kf.continuous === undefined) kf.continuous = false;
      return;
    }

    // Explicit eased curve: bezier / continuousBezier / easyEase
    kf.kfType = kf.kfType || (e === 'continuousBezier' ? 'continuousBezier' : (e === 'easyEase' ? 'easyEase' : 'bezier'));
    kf.inType = kf.inType || 'bezier';
    kf.outType = kf.outType || 'bezier';
    if (kf.continuous === undefined) {
      kf.continuous = kf.kfType === 'continuousBezier' || kf.kfType === 'easyEase';
    }
  }

  function getKeyframeVisualSpec(list, idx) {
    const kf = Array.isArray(list) ? list[idx] : list;
    const prevKf = (Array.isArray(list) && idx > 0) ? list[idx - 1] : null;
    if (!kf) {
      return { inType: 'linear', outType: 'linear', kfType: 'linear', roving: false, label: 'Linear', shortLabel: 'Linear' };
    }
    normalizeKeyframeMeta(kf, prevKf);

    const isInterior = Array.isArray(list) && idx > 0 && idx < list.length - 1;
    if (kf.roving && isInterior && !isHoldOut(kf)) {
      return {
        inType: 'roving',
        outType: 'roving',
        kfType: 'roving',
        roving: true,
        label: 'Roving Across Time',
        shortLabel: 'Roving',
      };
    }

    const prevHold = Boolean(prevKf && isHoldOut(prevKf));
    const curHold = isHoldOut(kf);

    let inType = kf.inType || inferBaseHalfType(kf);
    let outType = curHold ? 'hold' : (kf.outType || inferBaseHalfType(kf));

    if (prevHold) {
      inType = 'hold';
    } else if (curHold && inType === 'hold') {
      // Previous is NOT hold, so left half must show incoming linear/bezier/autoBezier (split half-square!)
      inType = kf.prevInType && kf.prevInType !== 'hold'
        ? kf.prevInType
        : (prevKf && (prevKf.outType === 'bezier' || prevKf.outType === 'autoBezier') ? 'bezier' : 'linear');
    }

    let label = 'Bezier';
    let shortLabel = 'Bezier';
    if (curHold) {
      label = prevHold ? 'Hold' : 'Toggle Hold';
      shortLabel = 'Hold';
    } else if (kf.kfType === 'autoBezier') {
      label = 'Auto Bezier';
      shortLabel = 'Auto Bezier';
    } else if (kf.kfType === 'linear' && inType === 'linear' && outType === 'linear') {
      label = 'Linear';
      shortLabel = 'Linear';
    } else if (kf.kfType === 'easeIn' || (inType === 'bezier' && outType === 'linear')) {
      label = 'Easy Ease In';
      shortLabel = 'Ease In';
    } else if (kf.kfType === 'easeOut' || (inType === 'linear' && outType === 'bezier')) {
      label = 'Easy Ease Out';
      shortLabel = 'Ease Out';
    } else if (kf.kfType === 'easyEase') {
      label = 'Easy Ease';
      shortLabel = 'Easy Ease';
    } else if (kf.kfType === 'continuousBezier' || kf.continuous) {
      label = 'Continuous Bezier';
      shortLabel = 'Cont. Bezier';
    }

    return {
      inType,
      outType,
      kfType: curHold ? 'hold' : (kf.kfType || 'bezier'),
      roving: false,
      label,
      shortLabel,
    };
  }

  /**
   * Builds a single unified SVG path centered in [0..size]x[0..size] composing
   * AE's exact split left/right half silhouettes:
   * - linear: diamond half (< / >)
   * - autoBezier: semicircle half
   * - bezier: concave hourglass half (pinched waist)
   * - hold: flat vertical square half ([ / ])
   * - roving: small centered dot
   */
  function buildKeyframeGeometry(inType, outType, size = 14) {
    const cx = size * 0.5;
    const cy = size * 0.5;
    if (inType === 'roving' || outType === 'roving') {
      return { isDot: true, cx, cy, r: +(size * 0.23).toFixed(2) };
    }
    const m = size * 0.105;
    const top = m;
    const bot = size - m;
    const left = m;
    const right = size - m;
    const r = (bot - top) * 0.5;
    const sqL = left + size * 0.045;
    const sqR = right - size * 0.045;
    const waistL = cx - size * 0.125;
    const waistR = cx + size * 0.125;

    const f = (n) => n.toFixed(2);
    let d = `M ${f(cx)} ${f(top)} `;

    // Left half: from (cx, top) down to (cx, bot)
    if (inType === 'hold') {
      d += `L ${f(sqL)} ${f(top)} L ${f(sqL)} ${f(bot)} L ${f(cx)} ${f(bot)} `;
    } else if (inType === 'autoBezier') {
      d += `A ${f(r)} ${f(r)} 0 0 0 ${f(cx)} ${f(bot)} `;
    } else if (inType === 'bezier') {
      d += `L ${f(sqL)} ${f(top)} Q ${f(waistL)} ${f(cy)} ${f(sqL)} ${f(bot)} L ${f(cx)} ${f(bot)} `;
    } else {
      // linear
      d += `L ${f(left)} ${f(cy)} L ${f(cx)} ${f(bot)} `;
    }

    // Right half: from (cx, bot) back up to (cx, top)
    if (outType === 'hold') {
      d += `L ${f(sqR)} ${f(bot)} L ${f(sqR)} ${f(top)} L ${f(cx)} ${f(top)} Z`;
    } else if (outType === 'autoBezier') {
      d += `A ${f(r)} ${f(r)} 0 0 0 ${f(cx)} ${f(top)} Z`;
    } else if (outType === 'bezier') {
      d += `L ${f(sqR)} ${f(bot)} Q ${f(waistR)} ${f(cy)} ${f(sqR)} ${f(top)} L ${f(cx)} ${f(top)} Z`;
    } else {
      // linear
      d += `L ${f(right)} ${f(cy)} L ${f(cx)} ${f(top)} Z`;
    }

    return { isDot: false, d };
  }

  function buildKeyframeIconSvg(spec, opts = {}) {
    const size = opts.size || 10;
    const fill = opts.fill || 'currentColor';
    const cls = opts.className ? ` class="${opts.className}"` : '';
    const geom = buildKeyframeGeometry(spec.inType, spec.outType, size);
    if (geom.isDot) {
      return `<svg${cls} width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true"><circle cx="${geom.cx}" cy="${geom.cy}" r="${geom.r}" fill="${fill}" stroke="none"/></svg>`;
    }
    return `<svg${cls} width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true"><path d="${geom.d}" fill="${fill}" stroke="none"/></svg>`;
  }

  function buildGraphNodeShapeSvg(spec, cx, cy, fill, _stroke, size = 11) {
    const geom = buildKeyframeGeometry(spec.inType, spec.outType, size);
    const ox = (cx - size * 0.5).toFixed(1);
    const oy = (cy - size * 0.5).toFixed(1);
    if (geom.isDot) {
      return `<circle class="chi-aeg-node-shape" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${Math.max(3, geom.r).toFixed(1)}" fill="${fill}" stroke="none"/>`;
    }
    return `<path class="chi-aeg-node-shape" d="${geom.d}" transform="translate(${ox} ${oy})" fill="${fill}" stroke="none"/>`;
  }

  // --- Segment Bezier & Velocity Mathematics ---

  function getSegBezierSafe(kf) {
    if (!kf) return [0.33, 0, 0.67, 1];
    if (kf.ease === 'linear') return [0.333, 0.333, 0.667, 0.667];
    if (Array.isArray(kf.bezier) && kf.bezier.length === 4) return [...kf.bezier];
    if (kf.ease === 'easeIn') return [0.42, 0, 1, 1];
    if (kf.ease === 'easeOut') return [0, 0, 0.58, 1];
    return [0.33, 0, 0.67, 1];
  }

  function computeSegmentInOutMetrics(a, b) {
    const dt = Math.max(1e-4, b.t - a.t);
    const va = typeof a.v === 'number' ? a.v : 0;
    const vb = typeof b.v === 'number' ? b.v : va;
    const avg = (vb - va) / dt;
    if (isHoldOut(a)) {
      return { outSpeed: 0, outInfluence: 0.01, inSpeed: 0, inInfluence: 0.01, avg };
    }
    if (a.ease === 'linear' && a.outType === 'linear' && b.inType === 'linear') {
      return { outSpeed: avg, outInfluence: 33.33, inSpeed: avg, inInfluence: 33.33, avg };
    }
    const [x1, y1, x2, y2] = getSegBezierSafe(a);
    const outInf = clamp(x1, 0.01, 1);
    const inInf = clamp(1 - x2, 0.01, 1);
    const outSlope = y1 / Math.max(0.01, outInf);
    const inSlope = (1 - y2) / Math.max(0.01, inInf);
    return {
      outSpeed: avg * outSlope,
      outInfluence: +(outInf * 100).toFixed(2),
      inSpeed: avg * inSlope,
      inInfluence: +(inInf * 100).toFixed(2),
      avg,
    };
  }

  function setSegmentOutgoingFromVelocity(a, b, speed, influencePct) {
    if (!a || !b || isHoldOut(a)) return;
    const dt = Math.max(1e-4, b.t - a.t);
    const dv = (typeof b.v === 'number' && typeof a.v === 'number') ? (b.v - a.v) : 0;
    const avg = dv / dt;
    const inf = clamp(influencePct / 100, 0.01, 0.99);
    const slope = Math.abs(avg) > 1e-5 ? clamp(speed / avg, -12, 12) : 0;
    const y1 = clamp(slope * inf, -0.75, 1.75);
    const cur = getSegBezierSafe(a);
    a.bezier = [round3(inf), round3(y1), cur[2], cur[3]];
  }

  function setSegmentIncomingFromVelocity(a, b, speed, influencePct) {
    if (!a || !b || isHoldOut(a)) return;
    const dt = Math.max(1e-4, b.t - a.t);
    const dv = (typeof b.v === 'number' && typeof a.v === 'number') ? (b.v - a.v) : 0;
    const avg = dv / dt;
    const inf = clamp(influencePct / 100, 0.01, 0.99);
    const slope = Math.abs(avg) > 1e-5 ? clamp(speed / avg, -12, 12) : 0;
    const y2 = clamp(1 - slope * inf, -0.75, 1.75);
    const cur = getSegBezierSafe(a);
    a.bezier = [cur[0], cur[1], round3(1 - inf), round3(y2)];
  }

  /**
   * Auto-slides interior Roving Across Time keyframes for spatial Position or Anchor
   * groups so Euclidean travel speed between bounding non-roving keyframes is uniform.
   */
  function recomputeSpatialRoving(tl, clip, group) {
    if (!clip || !clip.keyframes || !group) return false;
    const axes = getSpatialAxes(clip, group);
    if (axes.length < 2) return false;

    // Collect unified timestamp groups across axes
    const groups = [];
    for (const ax of axes) {
      const list = clip.keyframes[ax] || [];
      for (const k of list) {
        let g = groups.find((item) => !item.map[ax] && Math.abs(item.t - k.t) < 0.02);
        if (!g) {
          g = { t: k.t, map: {} };
          groups.push(g);
        }
        g.map[ax] = k;
      }
    }
    groups.sort((a, b) => a.t - b.t);
    if (groups.length < 2) {
      for (const g of groups) {
        for (const k of Object.values(g.map)) k.roving = false;
      }
      return false;
    }

    // Endpoints can NEVER be roving
    for (const k of Object.values(groups[0].map)) k.roving = false;
    for (const k of Object.values(groups[groups.length - 1].map)) k.roving = false;

    const getVec = (g) => axes.map((ax) => {
      if (g.map[ax] && typeof g.map[ax].v === 'number') return g.map[ax].v;
      const base = tl?.getPropBaseValue ? tl.getPropBaseValue(clip, ax) : (clip.transform?.[ax] ?? 0);
      return Number(base) || 0;
    });

    const isGroupRoving = (g) => Object.values(g.map).some((k) => k && k.roving && !isHoldOut(k));

    let changed = false;
    let i = 1;
    while (i < groups.length - 1) {
      if (!isGroupRoving(groups[i])) {
        i++;
        continue;
      }
      const startIdx = i - 1;
      let endIdx = i + 1;
      while (endIdx < groups.length - 1 && isGroupRoving(groups[endIdx])) {
        endIdx++;
      }

      const t0 = groups[startIdx].t;
      const t1 = groups[endIdx].t;
      const totalTime = Math.max(1e-4, t1 - t0);

      // Compute cumulative Euclidean spatial arc length across startIdx..endIdx
      const cumDist = [0];
      let totalDist = 0;
      for (let j = startIdx; j < endIdx; j++) {
        const vA = getVec(groups[j]);
        const vB = getVec(groups[j + 1]);
        let sq = 0;
        for (let d = 0; d < axes.length; d++) {
          const diff = vB[d] - vA[d];
          sq += diff * diff;
        }
        totalDist += Math.sqrt(sq);
        cumDist.push(totalDist);
      }

      for (let j = startIdx + 1; j < endIdx; j++) {
        const frac = totalDist > 1e-5
          ? cumDist[j - startIdx] / totalDist
          : (j - startIdx) / (endIdx - startIdx);
        const targetT = clamp(round4(t0 + totalTime * frac), 0, clip.duration || 9999);
        const g = groups[j];
        for (const ax of axes) {
          const k = g.map[ax];
          if (!k) continue;
          if (Math.abs(k.t - targetT) > 1e-4) {
            k.t = targetT;
            changed = true;
          }
          k.roving = true;
          k.kfType = 'autoBezier';
          k.inType = 'autoBezier';
          k.outType = 'autoBezier';
          k.continuous = true;
        }
        g.t = targetT;
      }

      i = endIdx + 1;
    }

    if (changed) {
      for (const ax of axes) {
        clip.keyframes[ax]?.sort((a, b) => a.t - b.t);
      }
    }
    return changed;
  }

  /**
   * Recomputes Auto Bezier velocities (Fritsch-Carlson monotone tangent matching AE),
   * and synchronizes every segment's `a.bezier` & `a.ease` so `timeline-studio.js`'s
   * `evalKeyframed` evaluates the exact temporal curve!
   */
  function recomputePropertyKeyframes(tl, clip, prop, skipRoving = false) {
    if (!clip || !clip.keyframes) return;
    const list = clip.keyframes[prop];
    if (!Array.isArray(list) || list.length === 0) return;

    list.sort((a, b) => a.t - b.t);

    if (!skipRoving) {
      const grp = getSpatialGroup(prop);
      if (grp) {
        const axes = getSpatialAxes(clip, grp);
        const anyRoving = axes.some((ax) => (clip.keyframes[ax] || []).some((k) => k.roving));
        if (anyRoving) {
          recomputeSpatialRoving(tl, clip, grp);
          // Also recompute peer axes cleanly without recursion
          for (const ax of axes) {
            if (ax !== prop) recomputePropertyKeyframes(tl, clip, ax, true);
          }
        }
      }
    }

    const n = list.length;
    const forceHold = Boolean(tl?.isHoldProp?.(clip, prop));

    // Step 1: Normalize metadata & enforce endpoint roving rules
    for (let i = 0; i < n; i++) {
      const k = list[i];
      if (i === 0 || i === n - 1) k.roving = false;
      if (forceHold) {
        k.kfType = 'hold';
        k.outType = 'hold';
        k.inType = i > 0 ? 'hold' : 'linear';
        k.ease = 'hold';
        k.bezier = [0, 0, 1, 1];
        k.roving = false;
        continue;
      }
      normalizeKeyframeMeta(k, i > 0 ? list[i - 1] : null);
    }

    if (forceHold) return;

    // Step 2: Compute Auto Bezier velocities (smooth Catmull-Rom with AE monotone overshoot clamping)
    for (let i = 0; i < n; i++) {
      const k = list[i];
      if (k.kfType !== 'autoBezier' || isHoldOut(k)) continue;
      if (typeof k.v !== 'number') {
        k._autoSpeed = 0;
        continue;
      }
      if (i === 0 || i === n - 1) {
        k._autoSpeed = 0;
      } else {
        const prev = list[i - 1];
        const next = list[i + 1];
        if (isHoldOut(prev)) {
          k._autoSpeed = 0;
        } else {
          const dPrev = (k.v - prev.v) / Math.max(1e-4, k.t - prev.t);
          const dNext = (next.v - k.v) / Math.max(1e-4, next.t - k.t);
          // AE Auto Bezier: zero tangent at local peaks/valleys to avoid overshoot!
          if (dPrev * dNext <= 0) {
            k._autoSpeed = 0;
          } else {
            k._autoSpeed = (next.v - prev.v) / Math.max(1e-4, next.t - prev.t);
          }
        }
      }
      k.inSpeed = k._autoSpeed;
      k.outSpeed = k._autoSpeed;
      k.inInfluence = 33.33;
      k.outInfluence = 33.33;
    }

    // Step 3: Bake segment [i -> i+1] into a.bezier & a.ease
    for (let i = 0; i < n - 1; i++) {
      const a = list[i];
      const b = list[i + 1];

      if (isHoldOut(a)) {
        a.ease = 'hold';
        a.bezier = [0, 0, 1, 1];
        continue;
      }

      const outT = a.outType || 'bezier';
      const inT = b.inType || 'bezier';

      if (outT === 'linear' && inT === 'linear' && (a.ease === 'linear' || !Array.isArray(a.bezier) || a.bezier.length !== 4)) {
        a.ease = 'linear';
        a.bezier = [0.333, 0.333, 0.667, 0.667];
        continue;
      }

      const cur = Array.isArray(a.bezier) && a.bezier.length === 4 ? [...a.bezier] : [0.33, 0, 0.67, 1];
      const dt = Math.max(1e-4, b.t - a.t);
      const dv = (typeof b.v === 'number' && typeof a.v === 'number') ? (b.v - a.v) : 0;
      const avg = dv / dt;

      let x1 = cur[0];
      let y1 = cur[1];
      let x2 = cur[2];
      let y2 = cur[3];

      // Preserve explicit custom cubic-bezier curves from Flow Graph / Graph Editor!
      const hasCustomBezier = (a.ease === 'bezier' || a.ease === 'easyEase' || a.ease === 'continuousBezier') && Array.isArray(a.bezier) && a.bezier.length === 4;

      // Outgoing side (from a)
      if (outT === 'linear' && !hasCustomBezier) {
        x1 = 0.333;
        y1 = 0.333;
      } else if (a.kfType === 'autoBezier') {
        x1 = 0.333;
        const slopeOut = Math.abs(avg) > 1e-5 ? clamp((a._autoSpeed ?? 0) / avg, -6, 6) : 0;
        y1 = clamp(slopeOut * x1, -0.75, 1.75);
      }

      // Incoming side (into b)
      if (inT === 'linear' && !hasCustomBezier) {
        x2 = 0.667;
        y2 = 0.667;
      } else if (b.kfType === 'autoBezier') {
        const infIn = 0.333;
        x2 = 1 - infIn;
        const slopeIn = Math.abs(avg) > 1e-5 ? clamp((b._autoSpeed ?? 0) / avg, -6, 6) : 0;
        y2 = clamp(1 - slopeIn * infIn, -0.75, 1.75);
      }

      a.bezier = [round3(clamp(x1, 0.01, 0.99)), round3(clamp(y1, -0.75, 1.75)), round3(clamp(x2, 0.01, 0.99)), round3(clamp(y2, -0.75, 1.75))];
      // Keep a.ease non-linear so timeline-studio.js evalKeyframed always evaluates a.bezier!
      if (a.kfType === 'autoBezier') a.ease = 'autoBezier';
      else if (a.kfType === 'continuousBezier') a.ease = 'continuousBezier';
      else if (a.kfType === 'easyEase') a.ease = 'easyEase';
      else if (a.kfType === 'easeOut') a.ease = 'easeOut';
      else a.ease = 'bezier';
    }

    // Last keyframe's own ease label
    const last = list[n - 1];
    if (isHoldOut(last)) {
      last.ease = 'hold';
      last.bezier = [0, 0, 1, 1];
    } else if (last.kfType === 'linear') {
      last.ease = 'linear';
      last.bezier = [0.333, 0.333, 0.667, 0.667];
    } else if (last.kfType === 'autoBezier') {
      last.ease = 'autoBezier';
    } else if (last.kfType === 'easeIn') {
      last.ease = 'easeIn';
    } else if (last.kfType === 'easeOut') {
      last.ease = 'easeOut';
    } else {
      last.ease = last.kfType || 'bezier';
    }
  }

  // --- CSS Injection ---
  function injectStyles() {
    if (document.getElementById('chi-keyframes-pro-css')) return;
    const style = document.createElement('style');
    style.id = 'chi-keyframes-pro-css';
    style.textContent = `
      /* Ensure t=0 keyframes sit dead-center on 0s, 100% visible, unclipped & clickable */
      .tl-sub-lane {
        overflow: visible !important;
      }
      .tl-sub-kf.chi-kf-pro {
        width: 10px !important;
        height: 10px !important;
        transform: translate(-50%, -50%) !important;
        background: transparent !important;
        border: none !important;
        border-radius: 0 !important;
        box-shadow: none !important;
        filter: none !important;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 0;
        color: #9aa0ac;
        cursor: ew-resize;
        z-index: 6;
        transition: none !important;
        animation: none !important;
      }
      .tl-sub-kf.chi-kf-pro::after {
        content: '';
        position: absolute;
        inset: -6px;
      }
      .tl-sub-kf.chi-kf-pro .chi-kf-svg {
        display: block;
        width: 10px;
        height: 10px;
        pointer-events: none;
        overflow: visible;
      }
      .tl-sub-kf.chi-kf-pro.kf-linear,
      .tl-sub-kf.chi-kf-pro.kf-bezier,
      .tl-sub-kf.chi-kf-pro.kf-easyEase,
      .tl-sub-kf.chi-kf-pro.kf-continuousBezier,
      .tl-sub-kf.chi-kf-pro.kf-easeIn,
      .tl-sub-kf.chi-kf-pro.kf-easeOut,
      .tl-sub-kf.chi-kf-pro.kf-autoBezier,
      .tl-sub-kf.chi-kf-pro.kf-hold,
      .tl-sub-kf.chi-kf-pro.kf-roving {
        color: #9aa0ac;
      }
      .tl-sub-kf.chi-kf-pro:hover {
        color: #d0d5df;
        z-index: 9;
      }
      .tl-sub-kf.chi-kf-pro.selected {
        color: var(--chi-accent, #3446c5) !important;
        background: transparent !important;
        box-shadow: none !important;
        filter: none !important;
        z-index: 10;
      }
      /* When timeline is not horizontally scrolled, let t=0 keyframe paint cleanly above the sub-header right edge */
      #tl-tracks-inner:not(.tl-scrolled-x) .tl-sub-kf.chi-kf-pro.at-zero {
        z-index: 26 !important;
      }
      #tl-tracks-inner:not(.tl-scrolled-x) .tl-sub-kf.chi-kf-pro.at-zero.selected {
        z-index: 27 !important;
      }
      body[data-chi-theme="white"] .tl-sub-kf.chi-kf-pro,
      body[data-chi-theme="white"] .tl-sub-kf.chi-kf-pro.kf-linear,
      body[data-chi-theme="white"] .tl-sub-kf.chi-kf-pro.kf-bezier,
      body[data-chi-theme="white"] .tl-sub-kf.chi-kf-pro.kf-easyEase,
      body[data-chi-theme="white"] .tl-sub-kf.chi-kf-pro.kf-continuousBezier,
      body[data-chi-theme="white"] .tl-sub-kf.chi-kf-pro.kf-easeIn,
      body[data-chi-theme="white"] .tl-sub-kf.chi-kf-pro.kf-easeOut,
      body[data-chi-theme="white"] .tl-sub-kf.chi-kf-pro.kf-autoBezier,
      body[data-chi-theme="white"] .tl-sub-kf.chi-kf-pro.kf-hold,
      body[data-chi-theme="white"] .tl-sub-kf.chi-kf-pro.kf-roving {
        color: #7c8494;
      }
      body[data-chi-theme="white"] .tl-sub-kf.chi-kf-pro:hover {
        color: #475569;
      }
      body[data-chi-theme="white"] .tl-sub-kf.chi-kf-pro.selected {
        color: var(--chi-accent, #3446c5) !important;
        box-shadow: none !important;
        filter: none !important;
      }

      /* AE Keyframe Right-Click Context Menu */
      .chi-kf-ctx-menu {
        position: fixed;
        z-index: 99990;
        min-width: 214px;
        background: #14161a;
        border: 1px solid #2c313a;
        border-radius: 6px;
        padding: 4px;
        box-shadow: 0 12px 32px rgba(0, 0, 0, 0.55);
        font-family: 'Geist', -apple-system, BlinkMacSystemFont, sans-serif;
        font-size: 11.5px;
        color: #e4e7ee;
        user-select: none;
      }
      .chi-kf-ctx-item {
        display: flex;
        align-items: center;
        gap: 8px;
        width: 100%;
        padding: 5px 8px;
        background: transparent;
        border: none;
        border-radius: 4px;
        color: inherit;
        font: inherit;
        text-align: left;
        cursor: pointer;
      }
      .chi-kf-ctx-item:hover:not(:disabled) {
        background: rgba(var(--chi-accent-rgb, 59, 158, 255), 0.22);
        color: #ffffff;
      }
      .chi-kf-ctx-item:disabled {
        opacity: 0.38;
        cursor: default;
      }
      .chi-kf-ctx-item .ic {
        width: 14px;
        height: 14px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        color: #9fb7d6;
      }
      .chi-kf-ctx-item .lbl {
        flex: 1;
        white-space: nowrap;
      }
      .chi-kf-ctx-item .chk {
        width: 12px;
        text-align: center;
        color: var(--chi-accent, #3b9eff);
        font-weight: 700;
        font-size: 11px;
      }
      .chi-kf-ctx-item .kbd {
        font-size: 10px;
        color: #7c8594;
        margin-left: 8px;
        font-family: 'Geist Mono', monospace;
      }
      .chi-kf-ctx-sep {
        height: 1px;
        background: #252932;
        margin: 4px 6px;
      }
      body[data-chi-theme="white"] .chi-kf-ctx-menu {
        background: #ffffff;
        border-color: #d1d6e0;
        color: #111827;
        box-shadow: 0 10px 28px rgba(15, 23, 42, 0.16);
      }
      body[data-chi-theme="white"] .chi-kf-ctx-item:hover:not(:disabled) {
        background: rgba(var(--chi-accent-rgb, 37, 99, 235), 0.12);
        color: #0f172a;
      }
      body[data-chi-theme="white"] .chi-kf-ctx-sep {
        background: #e5e8ef;
      }
      body[data-chi-theme="white"] .chi-kf-ctx-item .ic {
        color: #334155;
      }

      /* Keyframe Velocity Modal */
      .chi-kf-vel-backdrop {
        position: fixed;
        inset: 0;
        z-index: 99995;
        background: rgba(0, 0, 0, 0.56);
        display: flex;
        align-items: center;
        justify-content: center;
        backdrop-filter: blur(2px);
      }
      .chi-kf-vel-modal {
        width: 340px;
        background: #14161a;
        border: 1px solid #2d323c;
        border-radius: 8px;
        box-shadow: 0 20px 50px rgba(0, 0, 0, 0.65);
        color: #e6e9f0;
        font-family: 'Geist', -apple-system, BlinkMacSystemFont, sans-serif;
        overflow: hidden;
      }
      .chi-kf-vel-hdr {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 10px 14px;
        border-bottom: 1px solid #242830;
        background: #181b20;
      }
      .chi-kf-vel-title {
        font-size: 12.5px;
        font-weight: 600;
      }
      .chi-kf-vel-sub {
        font-size: 10.5px;
        color: #8892a4;
      }
      .chi-kf-vel-body {
        padding: 12px 14px;
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .chi-kf-vel-sec {
        border: 1px solid #232730;
        border-radius: 6px;
        padding: 9px 10px;
        background: #101216;
      }
      .chi-kf-vel-sec-title {
        font-size: 10px;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        color: #8b95a7;
        margin-bottom: 8px;
      }
      .chi-kf-vel-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
      }
      .chi-kf-vel-field {
        display: flex;
        flex-direction: column;
        gap: 3px;
      }
      .chi-kf-vel-field label {
        font-size: 10.5px;
        color: #a6b0c0;
      }
      .chi-kf-vel-inp-wrap {
        display: flex;
        align-items: center;
        background: #0a0b0e;
        border: 1px solid #2b303a;
        border-radius: 4px;
        padding: 0 6px;
        height: 26px;
      }
      .chi-kf-vel-inp-wrap:focus-within {
        border-color: var(--chi-accent, #3b9eff);
      }
      .chi-kf-vel-inp-wrap input {
        width: 100%;
        background: transparent;
        border: none;
        outline: none;
        color: #f3f5f8;
        font-size: 11.5px;
        font-variant-numeric: tabular-nums;
      }
      .chi-kf-vel-inp-wrap span {
        font-size: 10px;
        color: #7c8594;
        margin-left: 4px;
        flex-shrink: 0;
      }
      .chi-kf-vel-check {
        display: flex;
        align-items: center;
        gap: 7px;
        font-size: 11.5px;
        color: #d6dce6;
        cursor: pointer;
      }
      .chi-kf-vel-ftr {
        display: flex;
        justify-content: flex-end;
        gap: 8px;
        padding: 10px 14px;
        border-top: 1px solid #242830;
        background: #171a1f;
      }
      .chi-kf-vel-btn {
        height: 27px;
        padding: 0 13px;
        border-radius: 4px;
        border: 1px solid #2f3542;
        background: #1f232b;
        color: #e2e6ee;
        font-size: 11.5px;
        font-weight: 500;
        cursor: pointer;
      }
      .chi-kf-vel-btn:hover {
        background: #282d38;
      }
      .chi-kf-vel-btn.primary {
        background: var(--chi-accent, #3b9eff);
        border-color: var(--chi-accent, #3b9eff);
        color: #ffffff;
      }
      body[data-chi-theme="white"] .chi-kf-vel-modal {
        background: #ffffff;
        border-color: #cbd2de;
        color: #111827;
      }
      body[data-chi-theme="white"] .chi-kf-vel-hdr,
      body[data-chi-theme="white"] .chi-kf-vel-ftr {
        background: #f5f7fa;
        border-color: #e2e6ee;
      }
      body[data-chi-theme="white"] .chi-kf-vel-sec {
        background: #f9fafc;
        border-color: #e2e6ee;
      }
      body[data-chi-theme="white"] .chi-kf-vel-inp-wrap {
        background: #ffffff;
        border-color: #cbd2de;
      }
      body[data-chi-theme="white"] .chi-kf-vel-inp-wrap input {
        color: #111827;
      }
      body[data-chi-theme="white"] .chi-kf-vel-check {
        color: #1f2937;
      }
      body[data-chi-theme="white"] .chi-kf-vel-btn {
        background: #ffffff;
        border-color: #cbd2de;
        color: #111827;
      }

      /* Prominent Graph Editor Focus Button & Icon-Crisp Ease Buttons */
      #chi-aeg-focus.chi-aeg-focus-btn {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 0 9px;
        height: 24px;
        border: 1px solid rgba(var(--chi-accent-rgb, 59, 158, 255), 0.48);
        background: rgba(var(--chi-accent-rgb, 59, 158, 255), 0.14);
        color: #e8f2ff;
        font-weight: 500;
        border-radius: 4px;
      }
      #chi-aeg-focus.chi-aeg-focus-btn:hover {
        background: rgba(var(--chi-accent-rgb, 59, 158, 255), 0.28);
        border-color: var(--chi-accent, #3b9eff);
        color: #ffffff;
      }
      #chi-aeg-focus.chi-aeg-focus-btn svg {
        width: 13px;
        height: 13px;
        display: block;
        flex-shrink: 0;
      }
      body[data-chi-theme="white"] #chi-aeg-focus.chi-aeg-focus-btn {
        color: #1d4ed8;
        background: rgba(37, 99, 235, 0.1);
        border-color: rgba(37, 99, 235, 0.35);
      }
      body[data-chi-theme="white"] #chi-aeg-focus.chi-aeg-focus-btn:hover {
        background: rgba(37, 99, 235, 0.2);
        color: #1e40af;
      }
      .chi-aeg-bar .chi-aeg-ease-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 26px;
        padding: 0;
      }
      .chi-aeg-bar .chi-aeg-ease-btn svg {
        width: 13px;
        height: 13px;
        display: block;
      }
    `;
    document.head.appendChild(style);
  }

  class ChiKeyframesProEngine {
    constructor(tl) {
      this.tl = tl;
      this._ctxMenuEl = null;
      this._velModalEl = null;
      this._scrollBound = false;
    }

    parseToken(token) {
      if (!token) return null;
      const sep1 = token.indexOf('|');
      const sep2 = token.lastIndexOf('|');
      if (sep1 === -1 || sep2 <= sep1) return null;
      const clipId = token.slice(0, sep1);
      const prop = token.slice(sep1 + 1, sep2);
      const kfId = token.slice(sep2 + 1);
      const clip = this.tl.clips.find((c) => c.id === clipId);
      if (!clip || !clip.keyframes || !clip.keyframes[prop]) return null;
      const list = clip.keyframes[prop];
      const idx = list.findIndex((k) => k.id === kfId);
      if (idx === -1) return null;
      return { token, clip, prop, list, kf: list[idx], idx };
    }

    getTokensFromEl(el) {
      if (!el) return [];
      const multi = el.dataset.kfTokens;
      if (multi) return multi.split(',').filter(Boolean);
      return el.dataset.kfToken ? [el.dataset.kfToken] : [];
    }

    getRefsFromTokens(tokens) {
      const refs = [];
      const seen = new Set();
      for (const tk of tokens) {
        if (seen.has(tk)) continue;
        seen.add(tk);
        const r = this.parseToken(tk);
        if (r) refs.push(r);
      }
      return refs;
    }

    getSelectedRefs() {
      return this.getRefsFromTokens([...this.tl.selectedKeyframes]);
    }

    /**
     * Expands spatial refs to include peer axes at the same timestamp when Position/Anchor
     * is combined, so Hold/Roving/AutoBezier/EasyEase stay synchronized across X/Y/Z.
     */
    expandSpatialPeerRefs(refs) {
      const out = [];
      const seen = new Set();
      const pushRef = (r) => {
        if (!r || !r.kf) return;
        const key = `${r.clip.id}|${r.prop}|${r.kf.id}`;
        if (seen.has(key)) return;
        seen.add(key);
        out.push(r);
      };

      for (const r of refs) {
        pushRef(r);
        const grp = getSpatialGroup(r.prop);
        if (grp === 'pos' && !r.clip.separatePosition) {
          for (const ax of getSpatialAxes(r.clip, 'pos')) {
            const list = r.clip.keyframes?.[ax] || [];
            const idx = list.findIndex((k) => Math.abs(k.t - r.kf.t) < 0.02);
            if (idx !== -1) {
              pushRef({ token: `${r.clip.id}|${ax}|${list[idx].id}`, clip: r.clip, prop: ax, list, kf: list[idx], idx });
            }
          }
        } else if (grp === 'anchor' && !r.clip.separateAnchor) {
          for (const ax of getSpatialAxes(r.clip, 'anchor')) {
            const list = r.clip.keyframes?.[ax] || [];
            const idx = list.findIndex((k) => Math.abs(k.t - r.kf.t) < 0.02);
            if (idx !== -1) {
              pushRef({ token: `${r.clip.id}|${ax}|${list[idx].id}`, clip: r.clip, prop: ax, list, kf: list[idx], idx });
            }
          }
        }
      }
      return out;
    }

    canRoveRefs(refs) {
      if (!refs || refs.length === 0) return false;
      return refs.some((r) => {
        const grp = getSpatialGroup(r.prop);
        if (!grp) return false;
        const list = r.clip.keyframes?.[r.prop] || [];
        const idx = list.indexOf(r.kf);
        return idx > 0 && idx < list.length - 1;
      });
    }

    setKeyframeType(refs, type, opts = {}) {
      const tl = this.tl;
      const expanded = this.expandSpatialPeerRefs(refs);
      if (expanded.length === 0) return 0;

      const recordUndo = opts.recordUndo !== false;
      const labelMap = {
        linear: 'Linear Keyframe',
        autoBezier: 'Auto Bezier Keyframe',
        continuousBezier: 'Continuous Bezier',
        bezier: 'Bezier Keyframe',
        easyEase: 'Easy Ease',
        easeIn: 'Easy Ease In',
        easeOut: 'Easy Ease Out',
        hold: 'Hold Keyframe',
        toggleHold: 'Toggle Hold Keyframe',
        toggleRoving: 'Rove Across Time',
      };
      if (recordUndo) tl.pushUndo(labelMap[type] || 'Keyframe Type');

      const touchedProps = new Map();
      const markProp = (clip, prop) => touchedProps.set(`${clip.id}|${prop}`, { clip, prop });

      // For toggleHold: determine shared toggle target from first keyframe
      const firstRef = expanded[0];
      const toggleHoldTarget = type === 'toggleHold' ? !isHoldOut(firstRef.kf) : (type === 'hold');
      const toggleRoveTarget = type === 'toggleRoving' ? !Boolean(firstRef.kf.roving) : false;

      for (const r of expanded) {
        const { clip, prop, kf } = r;
        const list = clip.keyframes?.[prop] || [];
        const idx = list.indexOf(kf);
        if (idx === -1) continue;
        if (tl.isHoldProp?.(clip, prop)) continue;

        normalizeKeyframeMeta(kf, idx > 0 ? list[idx - 1] : null);
        markProp(clip, prop);

        if (type === 'linear') {
          kf.kfType = 'linear';
          kf.inType = 'linear';
          kf.outType = 'linear';
          kf.continuous = false;
          kf.roving = false;
          kf.ease = 'linear';
          kf.bezier = [0.333, 0.333, 0.667, 0.667];
        } else if (type === 'autoBezier') {
          kf.kfType = 'autoBezier';
          kf.inType = 'autoBezier';
          kf.outType = 'autoBezier';
          kf.continuous = true;
          kf.roving = false;
          kf.ease = 'autoBezier';
        } else if (type === 'easyEase' || type === 'continuousBezier' || type === 'bezier') {
          kf.kfType = type === 'easyEase' ? 'easyEase' : (type === 'continuousBezier' ? 'continuousBezier' : 'bezier');
          kf.inType = 'bezier';
          kf.outType = 'bezier';
          kf.continuous = type !== 'bezier';
          kf.roving = false;
          kf.ease = kf.kfType;
          // Apply standard Easy Ease 33.3% zero-velocity handles on incoming & outgoing segments
          if (type === 'easyEase') {
            if (idx < list.length - 1) {
              const b = getSegBezierSafe(kf);
              kf.bezier = [0.333, 0, b[2], b[3]];
            } else {
              kf.bezier = [0.333, 0, 0.667, 1];
            }
            if (idx > 0 && !isHoldOut(list[idx - 1])) {
              const prev = list[idx - 1];
              const pb = getSegBezierSafe(prev);
              prev.bezier = [pb[0], pb[1], 0.667, 1];
              if (prev.ease === 'linear') prev.ease = 'bezier';
            }
          }
        } else if (type === 'easeIn') {
          kf.kfType = 'easeIn';
          kf.inType = 'bezier';
          if (kf.outType !== 'hold') kf.outType = 'linear';
          kf.continuous = false;
          kf.roving = false;
          if (idx > 0 && !isHoldOut(list[idx - 1])) {
            const prev = list[idx - 1];
            const pb = getSegBezierSafe(prev);
            prev.bezier = [pb[0], pb[1], 0.667, 1];
            if (prev.ease === 'linear') prev.ease = 'bezier';
          }
          if (idx < list.length - 1 && kf.outType !== 'hold') {
            const b = getSegBezierSafe(kf);
            kf.bezier = [0.333, 0.333, b[2], b[3]];
          }
        } else if (type === 'easeOut') {
          kf.kfType = 'easeOut';
          if (kf.inType !== 'hold') kf.inType = 'linear';
          kf.outType = 'bezier';
          kf.continuous = false;
          kf.roving = false;
          if (idx < list.length - 1) {
            const b = getSegBezierSafe(kf);
            kf.bezier = [0.333, 0, b[2], b[3]];
          } else {
            kf.bezier = [0.333, 0, 0.667, 1];
          }
          if (idx > 0 && !isHoldOut(list[idx - 1])) {
            const prev = list[idx - 1];
            const pb = getSegBezierSafe(prev);
            prev.bezier = [pb[0], pb[1], 0.667, 0.667];
          }
        } else if (type === 'hold' || type === 'toggleHold') {
          if (toggleHoldTarget) {
            if (!isHoldOut(kf)) {
              kf.prevOutType = kf.outType || 'linear';
              kf.prevInType = kf.inType || 'linear';
            }
            kf.kfType = 'hold';
            kf.outType = 'hold';
            kf.ease = 'hold';
            kf.bezier = [0, 0, 1, 1];
            kf.roving = false;
            kf.continuous = false;
          } else {
            const restoredOut = (kf.prevOutType && kf.prevOutType !== 'hold') ? kf.prevOutType : 'linear';
            const restoredIn = (kf.prevInType && kf.prevInType !== 'hold')
              ? kf.prevInType
              : (kf.inType && kf.inType !== 'hold' ? kf.inType : 'linear');
            kf.outType = restoredOut;
            kf.inType = restoredIn;
            if (restoredIn === 'autoBezier' && restoredOut === 'autoBezier') kf.kfType = 'autoBezier';
            else if (restoredIn === 'bezier' && restoredOut === 'bezier') kf.kfType = 'bezier';
            else if (restoredIn === 'bezier' && restoredOut === 'linear') kf.kfType = 'easeIn';
            else if (restoredIn === 'linear' && restoredOut === 'bezier') kf.kfType = 'easeOut';
            else kf.kfType = 'linear';
            kf.ease = kf.kfType;
            if (kf.kfType === 'linear') kf.bezier = [0.333, 0.333, 0.667, 0.667];
            else kf.bezier = [0.333, 0, 0.667, 1];
          }
        } else if (type === 'toggleRoving') {
          const grp = getSpatialGroup(prop);
          if (grp && idx > 0 && idx < list.length - 1) {
            if (toggleRoveTarget) {
              kf.roving = true;
              kf.kfType = 'autoBezier';
              kf.inType = 'autoBezier';
              kf.outType = 'autoBezier';
              kf.continuous = true;
              kf.ease = 'autoBezier';
            } else {
              kf.roving = false;
              kf.kfType = 'continuousBezier';
              kf.inType = 'bezier';
              kf.outType = 'bezier';
              kf.continuous = true;
              kf.ease = 'continuousBezier';
            }
          }
        }
      }

      for (const { clip, prop } of touchedProps.values()) {
        recomputePropertyKeyframes(tl, clip, prop);
      }

      tl.syncFlowFromSelectedKeyframes?.();
      tl.renderTracks();
      if (tl.aeGraph?.open) tl.aeGraph.render();
      tl.refreshFlowGraphPanel?.();
      tl.requestCompRender();
      return expanded.length;
    }

    /**
     * Exact AE Ctrl+Click behavior:
     * Linear -> Auto Bezier; Auto Bezier / Bezier / Easy Ease / Ease In / Ease Out / Hold -> Linear.
     */
    handleCtrlClick(refs) {
      if (!refs || refs.length === 0) return false;
      const first = refs[0];
      const list = first.clip.keyframes?.[first.prop] || [];
      const idx = list.indexOf(first.kf);
      const spec = getKeyframeVisualSpec(list, idx);
      const nextType = (!spec.roving && spec.kfType === 'linear' && spec.inType === 'linear' && spec.outType === 'linear')
        ? 'autoBezier'
        : 'linear';
      this.setKeyframeType(refs, nextType, { recordUndo: true });
      return true;
    }

    handleCtrlAltClick(refs) {
      if (!refs || refs.length === 0) return false;
      this.setKeyframeType(refs, 'toggleHold', { recordUndo: true });
      return true;
    }

    breakRovingOnRefs(refs) {
      let broke = false;
      const expanded = this.expandSpatialPeerRefs(refs);
      for (const r of expanded) {
        if (r.kf && r.kf.roving) {
          r.kf.roving = false;
          r.kf.kfType = 'continuousBezier';
          r.kf.inType = 'bezier';
          r.kf.outType = 'bezier';
          r.kf.continuous = true;
          broke = true;
        }
      }
      return broke;
    }

    /**
     * Called by Graph Editor when a handle is dragged:
     * - Auto Bezier converts to Continuous Bezier
     * - Alt+Drag breaks continuity (Continuous Bezier -> Bezier)
     * - Continuous keyframes lock opposite handle speed for C1 smoothness!
     */
    onHandleDragged(clip, prop, segStartKf, segEndKf, end, altKey = false) {
      if (!clip || !segStartKf) return;
      const list = clip.keyframes?.[prop] || [];
      const idxA = list.indexOf(segStartKf);
      const idxB = segEndKf ? list.indexOf(segEndKf) : (idxA + 1);
      const isOut = (end === 'out' || end === 'speed-out');
      const targetKf = isOut ? segStartKf : (list[idxB] || segEndKf);
      if (!targetKf) return;

      normalizeKeyframeMeta(targetKf, isOut ? (idxA > 0 ? list[idxA - 1] : null) : segStartKf);

      if (targetKf.kfType === 'autoBezier') {
        targetKf.kfType = 'continuousBezier';
        targetKf.inType = 'bezier';
        targetKf.outType = 'bezier';
        targetKf.continuous = true;
      }

      if (isOut) {
        targetKf.outType = 'bezier';
        if (targetKf.inType === 'linear') targetKf.kfType = 'easeOut';
        else targetKf.kfType = targetKf.continuous ? 'continuousBezier' : 'bezier';
      } else {
        targetKf.inType = 'bezier';
        if (targetKf.outType === 'linear') targetKf.kfType = 'easeIn';
        else if (targetKf.outType !== 'hold') targetKf.kfType = targetKf.continuous ? 'continuousBezier' : 'bezier';
      }

      if (altKey) {
        targetKf.continuous = false;
        if (targetKf.kfType === 'continuousBezier') targetKf.kfType = 'bezier';
      }

      // Enforce C1 speed continuity across the shared keyframe if continuous && !altKey
      if (targetKf.continuous && !altKey && idxA >= 0 && list[idxB]) {
        const metrics = computeSegmentInOutMetrics(list[idxA], list[idxB]);
        if (isOut && idxA > 0 && !isHoldOut(list[idxA - 1])) {
          const prevSeg = list[idxA - 1];
          const prevM = computeSegmentInOutMetrics(prevSeg, list[idxA]);
          setSegmentIncomingFromVelocity(prevSeg, list[idxA], metrics.outSpeed, prevM.inInfluence || 33.33);
          if (prevSeg.ease === 'linear') prevSeg.ease = 'bezier';
        } else if (!isOut && idxB >= 0 && idxB < list.length - 1 && !isHoldOut(list[idxB])) {
          const nextKf = list[idxB + 1];
          const nextM = computeSegmentInOutMetrics(list[idxB], nextKf);
          setSegmentOutgoingFromVelocity(list[idxB], nextKf, metrics.inSpeed, nextM.outInfluence || 33.33);
          if (list[idxB].ease === 'linear') list[idxB].ease = 'bezier';
        }
      }
    }

    // --- Context Menu ---
    closeContextMenu() {
      if (this._ctxMenuEl) {
        this._ctxMenuEl.remove();
        this._ctxMenuEl = null;
      }
    }

    openContextMenu(clientX, clientY, targetRefs) {
      this.closeContextMenu();
      this.tl.closeContextMenu?.();
      if (!targetRefs || targetRefs.length === 0) return;

      const primary = targetRefs[0];
      const list = primary.clip.keyframes?.[primary.prop] || [];
      const idx = list.indexOf(primary.kf);
      const spec = getKeyframeVisualSpec(list, idx);
      const isDiscrete = Boolean(this.tl.isHoldProp?.(primary.clip, primary.prop));
      const canRove = !isDiscrete && this.canRoveRefs(targetRefs);
      const isHold = isHoldOut(primary.kf);
      const isRoving = Boolean(primary.kf.roving && canRove);

      const miniIcon = (inT, outT) => buildKeyframeIconSvg(
        { inType: inT, outType: outT },
        { size: 13, fill: 'currentColor', stroke: 'none', strokeWidth: 0 }
      );

      const menu = document.createElement('div');
      menu.className = 'chi-kf-ctx-menu';
      menu.setAttribute('role', 'menu');

      const items = [
        { id: 'linear', label: 'Linear', icon: miniIcon('linear', 'linear'), kbd: 'Ctrl+Click', checked: !isHold && !isRoving && spec.kfType === 'linear', disabled: isDiscrete },
        { id: 'autoBezier', label: 'Auto Bezier', icon: miniIcon('autoBezier', 'autoBezier'), kbd: 'Ctrl+Click', checked: !isHold && !isRoving && spec.kfType === 'autoBezier', disabled: isDiscrete },
        { sep: true },
        { id: 'easyEase', label: 'Easy Ease', icon: miniIcon('bezier', 'bezier'), kbd: 'F9', checked: !isHold && !isRoving && (spec.kfType === 'easyEase' || (spec.inType === 'bezier' && spec.outType === 'bezier')), disabled: isDiscrete },
        { id: 'easeIn', label: 'Easy Ease In', icon: miniIcon('bezier', 'linear'), kbd: 'Shift+F9', checked: !isHold && !isRoving && spec.kfType === 'easeIn', disabled: isDiscrete },
        { id: 'easeOut', label: 'Easy Ease Out', icon: miniIcon('linear', 'bezier'), kbd: 'Ctrl+Shift+F9', checked: !isHold && !isRoving && spec.kfType === 'easeOut', disabled: isDiscrete },
        { sep: true },
        { id: 'toggleHold', label: 'Toggle Hold Keyframe', icon: miniIcon('linear', 'hold'), kbd: 'Ctrl+Alt+H', checked: isHold, disabled: isDiscrete },
      ];

      if (canRove) {
        items.push({
          id: 'toggleRoving',
          label: 'Rove Across Time',
          icon: miniIcon('roving', 'roving'),
          kbd: '',
          checked: isRoving,
          disabled: false,
        });
      }

      items.push(
        { sep: true },
        { id: 'velocity', label: 'Keyframe Velocity...', icon: '<i class="ph ph-sliders-horizontal" style="font-size:13px;"></i>', kbd: '', checked: false, disabled: isDiscrete || typeof primary.kf.v !== 'number' }
      );

      for (const it of items) {
        if (it.sep) {
          const sep = document.createElement('div');
          sep.className = 'chi-kf-ctx-sep';
          menu.appendChild(sep);
          continue;
        }
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'chi-kf-ctx-item';
        btn.dataset.kfAction = it.id;
        if (it.disabled) btn.disabled = true;
        btn.innerHTML = `
          <span class="chk">${it.checked ? '✓' : ''}</span>
          <span class="ic">${it.icon}</span>
          <span class="lbl">${it.label}</span>
          ${it.kbd ? `<span class="kbd">${it.kbd}</span>` : ''}
        `;
        btn.onclick = (ev) => {
          ev.stopPropagation();
          this.closeContextMenu();
          if (it.id === 'velocity') {
            this.openVelocityModal(targetRefs);
          } else {
            this.setKeyframeType(targetRefs, it.id, { recordUndo: true });
          }
        };
        menu.appendChild(btn);
      }

      document.body.appendChild(menu);
      const r = menu.getBoundingClientRect();
      const left = clamp(clientX, 6, window.innerWidth - r.width - 8);
      const top = clamp(clientY, 6, window.innerHeight - r.height - 8);
      menu.style.left = `${left}px`;
      menu.style.top = `${top}px`;
      this._ctxMenuEl = menu;
    }

    // --- Keyframe Velocity Modal ---
    closeVelocityModal() {
      if (this._velModalEl) {
        this._velModalEl.remove();
        this._velModalEl = null;
      }
    }

    openVelocityModal(targetRefs) {
      this.closeVelocityModal();
      if (!targetRefs || targetRefs.length === 0) return;

      const primary = targetRefs[0];
      const list = primary.clip.keyframes?.[primary.prop] || [];
      const idx = list.indexOf(primary.kf);
      if (idx === -1) return;

      let initInSpeed = 0;
      let initInInf = 33.33;
      let initOutSpeed = 0;
      let initOutInf = 33.33;

      if (idx > 0) {
        const mIn = computeSegmentInOutMetrics(list[idx - 1], list[idx]);
        initInSpeed = +mIn.inSpeed.toFixed(2);
        initInInf = +clamp(mIn.inInfluence, 0.01, 100).toFixed(2);
      }
      if (idx < list.length - 1) {
        const mOut = computeSegmentInOutMetrics(list[idx], list[idx + 1]);
        initOutSpeed = +mOut.outSpeed.toFixed(2);
        initOutInf = +clamp(mOut.outInfluence, 0.01, 100).toFixed(2);
      }

      const initCont = Boolean(primary.kf.continuous || primary.kf.kfType === 'continuousBezier' || primary.kf.kfType === 'autoBezier');

      const backdrop = document.createElement('div');
      backdrop.className = 'chi-kf-vel-backdrop';
      backdrop.innerHTML = `
        <div class="chi-kf-vel-modal" role="dialog" aria-modal="true" aria-label="Keyframe Velocity">
          <div class="chi-kf-vel-hdr">
            <div>
              <div class="chi-kf-vel-title">Keyframe Velocity</div>
              <div class="chi-kf-vel-sub">${primary.prop} · ${(primary.clip.start + primary.kf.t).toFixed(2)}s${targetRefs.length > 1 ? ` (+${targetRefs.length - 1} more)` : ''}</div>
            </div>
          </div>
          <div class="chi-kf-vel-body">
            <div class="chi-kf-vel-sec">
              <div class="chi-kf-vel-sec-title">Incoming Velocity</div>
              <div class="chi-kf-vel-grid">
                <div class="chi-kf-vel-field">
                  <label for="chi-vel-in-sp">Speed</label>
                  <div class="chi-kf-vel-inp-wrap">
                    <input type="number" id="chi-vel-in-sp" step="1" value="${initInSpeed}">
                    <span>/s</span>
                  </div>
                </div>
                <div class="chi-kf-vel-field">
                  <label for="chi-vel-in-inf">Influence</label>
                  <div class="chi-kf-vel-inp-wrap">
                    <input type="number" id="chi-vel-in-inf" step="1" min="0.01" max="100" value="${initInInf}">
                    <span>%</span>
                  </div>
                </div>
              </div>
            </div>
            <div class="chi-kf-vel-sec">
              <div class="chi-kf-vel-sec-title">Outgoing Velocity</div>
              <div class="chi-kf-vel-grid">
                <div class="chi-kf-vel-field">
                  <label for="chi-vel-out-sp">Speed</label>
                  <div class="chi-kf-vel-inp-wrap">
                    <input type="number" id="chi-vel-out-sp" step="1" value="${initOutSpeed}">
                    <span>/s</span>
                  </div>
                </div>
                <div class="chi-kf-vel-field">
                  <label for="chi-vel-out-inf">Influence</label>
                  <div class="chi-kf-vel-inp-wrap">
                    <input type="number" id="chi-vel-out-inf" step="1" min="0.01" max="100" value="${initOutInf}">
                    <span>%</span>
                  </div>
                </div>
              </div>
            </div>
            <label class="chi-kf-vel-check">
              <input type="checkbox" id="chi-vel-continuous" ${initCont ? 'checked' : ''}>
              <span>Continuous (lock incoming &amp; outgoing speed)</span>
            </label>
          </div>
          <div class="chi-kf-vel-ftr">
            <button type="button" class="chi-kf-vel-btn" id="chi-vel-cancel">Cancel</button>
            <button type="button" class="chi-kf-vel-btn primary" id="chi-vel-ok">OK</button>
          </div>
        </div>
      `;

      const inSp = backdrop.querySelector('#chi-vel-in-sp');
      const inInf = backdrop.querySelector('#chi-vel-in-inf');
      const outSp = backdrop.querySelector('#chi-vel-out-sp');
      const outInf = backdrop.querySelector('#chi-vel-out-inf');
      const contCb = backdrop.querySelector('#chi-vel-continuous');

      inSp.oninput = () => { if (contCb.checked) outSp.value = inSp.value; };
      outSp.oninput = () => { if (contCb.checked) inSp.value = outSp.value; };
      contCb.onchange = () => {
        if (contCb.checked) {
          const avg = ((parseFloat(inSp.value) || 0) + (parseFloat(outSp.value) || 0)) * 0.5;
          inSp.value = +avg.toFixed(2);
          outSp.value = +avg.toFixed(2);
        }
      };

      const applyAndClose = () => {
        const spIn = parseFloat(inSp.value) || 0;
        const infIn = clamp(parseFloat(inInf.value) || 33.33, 0.01, 100);
        const spOut = contCb.checked ? spIn : (parseFloat(outSp.value) || 0);
        const infOut = clamp(parseFloat(outInf.value) || 33.33, 0.01, 100);
        const isCont = contCb.checked;

        const expanded = this.expandSpatialPeerRefs(targetRefs);
        this.tl.pushUndo('Keyframe Velocity');
        const touched = new Map();

        for (const r of expanded) {
          const kList = r.clip.keyframes?.[r.prop] || [];
          const kIdx = kList.indexOf(r.kf);
          if (kIdx === -1 || this.tl.isHoldProp?.(r.clip, r.prop)) continue;
          const kf = r.kf;

          kf.roving = false;
          kf.continuous = isCont;
          kf.inSpeed = spIn;
          kf.inInfluence = infIn;
          kf.outSpeed = spOut;
          kf.outInfluence = infOut;
          kf.inType = 'bezier';
          if (kf.outType !== 'hold') kf.outType = 'bezier';
          kf.kfType = kf.outType === 'hold' ? 'hold' : (isCont ? 'continuousBezier' : 'bezier');

          if (kIdx > 0 && !isHoldOut(kList[kIdx - 1])) {
            setSegmentIncomingFromVelocity(kList[kIdx - 1], kf, spIn, infIn);
            if (kList[kIdx - 1].ease === 'linear') kList[kIdx - 1].ease = 'bezier';
          }
          if (kIdx < kList.length - 1 && !isHoldOut(kf)) {
            setSegmentOutgoingFromVelocity(kf, kList[kIdx + 1], spOut, infOut);
            kf.ease = kf.kfType;
          }
          touched.set(`${r.clip.id}|${r.prop}`, { clip: r.clip, prop: r.prop });
        }

        for (const { clip, prop } of touched.values()) {
          recomputePropertyKeyframes(this.tl, clip, prop);
        }

        this.closeVelocityModal();
        this.tl.syncFlowFromSelectedKeyframes?.();
        this.tl.renderTracks();
        if (this.tl.aeGraph?.open) this.tl.aeGraph.render();
        this.tl.refreshFlowGraphPanel?.();
        this.tl.requestCompRender();
      };

      backdrop.querySelector('#chi-vel-cancel').onclick = () => this.closeVelocityModal();
      backdrop.querySelector('#chi-vel-ok').onclick = applyAndClose;
      backdrop.onclick = (e) => { if (e.target === backdrop) this.closeVelocityModal(); };
      backdrop.onkeydown = (e) => {
        if (e.key === 'Escape') { e.preventDefault(); this.closeVelocityModal(); }
        else if (e.key === 'Enter') { e.preventDefault(); applyAndClose(); }
      };

      document.body.appendChild(backdrop);
      this._velModalEl = backdrop;
      inSp.focus();
      inSp.select();
    }

    // --- Timeline Keyframe Decoration & Exact t=0 Alignment ---
    syncScrollClass() {
      const scroll = document.getElementById('tl-tracks-scroll');
      const inner = document.getElementById('tl-tracks-inner');
      if (!scroll || !inner) return;
      inner.classList.toggle('tl-scrolled-x', scroll.scrollLeft > 4);
    }

    bindScrollObserver() {
      if (this._scrollBound) return;
      const scroll = document.getElementById('tl-tracks-scroll');
      if (!scroll) return;
      this._scrollBound = true;
      scroll.addEventListener('scroll', () => this.syncScrollClass(), { passive: true });
      this.syncScrollClass();
    }

    decorateTimelineKeyframes() {
      const tl = this.tl;
      this.bindScrollObserver();
      this.syncScrollClass();

      const container = document.getElementById('tl-tracks-list');
      if (!container) return;

      container.querySelectorAll('.tl-sub-kf[data-kf-token]').forEach((el) => {
        const tokens = this.getTokensFromEl(el);
        const refs = this.getRefsFromTokens(tokens);
        if (refs.length === 0) return;

        const r0 = refs[0];
        const absT = r0.clip.start + r0.kf.t;
        // Exact t=0 alignment: sit dead center on 0s red line (NO 5px offset!)
        const exactX = Math.max(0, absT * tl.pxPerSec);
        el.style.left = `${exactX}px`;
        el.classList.toggle('at-zero', absT <= 0.001);

        const spec = getKeyframeVisualSpec(r0.list, r0.idx);
        const isColorKf = isHexColor(r0.kf.v);
        const fill = isColorKf ? r0.kf.v : 'currentColor';

        el.classList.add('chi-kf-pro');
        el.classList.remove('kf-linear', 'kf-autoBezier', 'kf-bezier', 'kf-continuousBezier', 'kf-easyEase', 'kf-easeIn', 'kf-easeOut', 'kf-hold', 'kf-roving');
        el.classList.add(`kf-${spec.roving ? 'roving' : spec.kfType}`);
        el.dataset.kfType = spec.roving ? 'roving' : spec.kfType;
        el.dataset.kfIn = spec.inType;
        el.dataset.kfOut = spec.outType;

        if (isColorKf) {
          el.style.background = 'transparent';
          el.style.borderColor = 'transparent';
        }

        el.innerHTML = buildKeyframeIconSvg(spec, { size: 10, fill, className: 'chi-kf-svg' });

        // Enrich tooltip with exact AE keyframe type & shortcuts
        const valText = isColorKf
          ? String(r0.kf.v).toUpperCase()
          : (typeof r0.kf.v === 'number' ? (Number.isInteger(r0.kf.v) ? String(r0.kf.v) : r0.kf.v.toFixed(2)) : String(r0.kf.v));
        el.title = `${r0.prop} = ${valText} @ ${absT.toFixed(2)}s (${spec.label}) · Ctrl+Click: Toggle Linear/Auto Bezier · Ctrl+Alt+Click: Hold · Right-Click: Keyframe Menu`;

        // Wrap mousedown for AE Ctrl+Click & Ctrl+Alt+Click (preserve existing drag/select behavior!)
        const origDown = el.onmousedown;
        el.onmousedown = (e) => {
          if (e.button === 0 && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            e.stopPropagation();
            if (!tokens.some((tk) => tl.selectedKeyframes.has(tk))) {
              tl.selectedKeyframes = new Set(tokens);
            }
            const activeRefs = this.getSelectedRefs();
            const targetRefs = activeRefs.length > 0 ? activeRefs : refs;
            if (e.altKey) this.handleCtrlAltClick(targetRefs);
            else this.handleCtrlClick(targetRefs);
            return;
          }
          if (typeof origDown === 'function') origDown.call(el, e);
        };

        // Right-click context menu on keyframe
        el.oncontextmenu = (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (!tokens.some((tk) => tl.selectedKeyframes.has(tk))) {
            tl.selectedKeyframes = new Set(tokens);
            document.querySelectorAll('.tl-sub-kf[data-kf-token]').forEach((kEl) => {
              kEl.classList.toggle('selected', this.getTokensFromEl(kEl).some((tk) => tl.selectedKeyframes.has(tk)));
            });
            tl.syncFlowFromSelectedKeyframes?.();
            tl.refreshFlowGraphPanel?.();
            if (tl.aeGraph?.open) tl.aeGraph.render();
          }
          const activeRefs = this.getSelectedRefs();
          this.openContextMenu(e.clientX, e.clientY, activeRefs.length > 0 ? activeRefs : refs);
        };
      });
    }

    installHooks() {
      const tl = this.tl;

      // 1. Wrap renderTracks to normalize & decorate all keyframe icons + exact t=0 alignment
      const origRenderTracks = tl.renderTracks.bind(tl);
      tl.renderTracks = (...args) => {
        origRenderTracks(...args);
        this.decorateTimelineKeyframes();
      };

      // 2. Wrap applyCurveToSelectedKeyframes so Flow panel / legacy callers stay synced with AE kfType
      //    AND NEVER wipe either endpoint of an affected segment back to linear!
      if (typeof tl.applyCurveToSelectedKeyframes === 'function') {
        const origApplyCurve = tl.applyCurveToSelectedKeyframes.bind(tl);
        tl.applyCurveToSelectedKeyframes = (mode, bezier, recordUndo = true) => {
          const res = origApplyCurve(mode, bezier, recordUndo);
          const refs = this.getSelectedRefs();
          const touched = new Map();
          const appliedBz = Array.isArray(tl.flowBezier) && tl.flowBezier.length === 4 ? [...tl.flowBezier] : [0.33, 0, 0.67, 1];
          for (const r of refs) {
            if (tl.isHoldProp?.(r.clip, r.prop)) continue;
            const list = r.clip.keyframes?.[r.prop] || [];
            const idx = list.indexOf(r.kf);
            if (idx === -1) continue;
            const kf = r.kf;
            kf.roving = false;
            if (mode === 'hold') {
              if (idx === list.length - 1 && idx > 0) {
                const prev = list[idx - 1];
                prev.kfType = 'hold'; prev.outType = 'hold'; prev.ease = 'hold'; prev.continuous = false;
              }
              kf.kfType = 'hold';
              kf.outType = 'hold';
              kf.ease = 'hold';
              kf.continuous = false;
            } else if (mode === 'linear') {
              if (idx === list.length - 1 && idx > 0) {
                const prev = list[idx - 1];
                prev.outType = 'linear'; prev.ease = 'linear'; prev.bezier = [0.333, 0.333, 0.667, 0.667];
                if (prev.inType === 'linear') prev.kfType = 'linear';
              }
              kf.kfType = 'linear';
              kf.inType = 'linear';
              kf.outType = 'linear';
              kf.ease = 'linear';
              kf.continuous = false;
            } else {
              // Ensure BOTH sides of every eased segment are marked 'bezier' so recomputePropertyKeyframes preserves the exact curve!
              if (idx === list.length - 1 && idx > 0) {
                const prev = list[idx - 1];
                const prevTok = `${r.clip.id}|${r.prop}|${prev.id}`;
                if (!tl.selectedKeyframes.has(prevTok)) {
                  prev.roving = false;
                  prev.outType = 'bezier';
                  if (prev.kfType === 'linear' || prev.kfType === 'hold' || prev.kfType === 'autoBezier') prev.kfType = 'bezier';
                  prev.ease = 'bezier';
                  prev.bezier = [...appliedBz];
                }
              }
              if (idx < list.length - 1) {
                const next = list[idx + 1];
                kf.outType = 'bezier';
                if (kf.kfType === 'linear' || kf.kfType === 'hold' || kf.kfType === 'autoBezier') kf.kfType = 'bezier';
                kf.ease = 'bezier';
                kf.bezier = [...appliedBz];
                next.inType = 'bezier';
                if (next.kfType === 'linear') next.kfType = 'bezier';
              } else {
                kf.inType = 'bezier';
                if (kf.kfType === 'linear' || kf.kfType === 'hold' || kf.kfType === 'autoBezier') kf.kfType = 'bezier';
                kf.ease = 'bezier';
                kf.bezier = [...appliedBz];
              }
            }
            touched.set(`${r.clip.id}|${r.prop}`, { clip: r.clip, prop: r.prop });
          }
          for (const { clip, prop } of touched.values()) {
            recomputePropertyKeyframes(tl, clip, prop);
          }
          this.decorateTimelineKeyframes();
          if (tl.aeGraph?.open) tl.aeGraph.render();
          if (tl.chiEngine) tl.chiEngine.hashesDirty = true;
          tl.requestCompRender();
          return res;
        };
      }

      // 3. Wrap setClipPropValue so editing a spatial/numeric keyframe value updates roving & autoBezier
      if (typeof tl.setClipPropValue === 'function') {
        const origSetProp = tl.setClipPropValue.bind(tl);
        tl.setClipPropValue = (clip, prop, val, ...rest) => {
          const out = origSetProp(clip, prop, val, ...rest);
          if (clip && clip.keyframes?.[prop]?.length > 1) {
            const list = clip.keyframes[prop];
            const needsRecompute = list.some((k) => k.kfType === 'autoBezier' || k.roving);
            if (needsRecompute) {
              recomputePropertyKeyframes(tl, clip, prop);
              this.decorateTimelineKeyframes();
              if (tl.aeGraph?.open) tl.aeGraph.render();
            }
          }
          return out;
        };
      }

      // 4. Observe timeline keyframe dragging to break roving on dragged KFs & recompute bounding/autoBezier!
      let lastDragTracked = null;
      window.addEventListener('mousemove', () => {
        const dk = tl._draggingKf;
        if (!dk || !dk.moved) return;
        const dragRefs = dk.items.map((it) => ({ clip: it.clip, prop: it.prop, kf: it.kf }));
        if (lastDragTracked !== dk) {
          lastDragTracked = dk;
          this.breakRovingOnRefs(dragRefs);
        }
        const props = new Map();
        for (const it of dk.items) props.set(`${it.clip.id}|${it.prop}`, { clip: it.clip, prop: it.prop });
        for (const { clip, prop } of props.values()) {
          recomputePropertyKeyframes(tl, clip, prop);
        }
      }, false);

      window.addEventListener('mouseup', () => {
        if (lastDragTracked) {
          const dk = lastDragTracked;
          lastDragTracked = null;
          const props = new Map();
          for (const it of (dk.items || [])) props.set(`${it.clip.id}|${it.prop}`, { clip: it.clip, prop: it.prop });
          for (const { clip, prop } of props.values()) {
            recomputePropertyKeyframes(tl, clip, prop);
          }
          this.decorateTimelineKeyframes();
          if (tl.aeGraph?.open) tl.aeGraph.render();
        }
      }, false);

      // 5. Close keyframe context menu on outside click / Escape
      window.addEventListener('mousedown', (e) => {
        if (this._ctxMenuEl && !e.target.closest('.chi-kf-ctx-menu')) {
          this.closeContextMenu();
        }
      }, true);

      // 6. Global AE Keyframe Keyboard Shortcuts (F9, Shift+F9, Ctrl+Shift+F9, Ctrl+Alt+H)
      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && this._ctxMenuEl) {
          this.closeContextMenu();
          return;
        }
        if (this._velModalEl) return;

        const tag = (document.activeElement?.tagName || '').toLowerCase();
        const isEditingText = tag === 'input' || tag === 'textarea' || tag === 'select' || document.activeElement?.isContentEditable;
        const mod = e.ctrlKey || e.metaKey;

        // F9 / Shift+F9 / Ctrl+Shift+F9
        if (e.key === 'F9') {
          const refs = this.getSelectedRefs();
          if (refs.length === 0) return;
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          if (mod && e.shiftKey) {
            this.setKeyframeType(refs, 'easeOut', { recordUndo: true });
          } else if (e.shiftKey) {
            this.setKeyframeType(refs, 'easeIn', { recordUndo: true });
          } else {
            this.setKeyframeType(refs, 'easyEase', { recordUndo: true });
          }
          return;
        }

        // Ctrl+Alt+H: Toggle Hold Keyframe
        if (!isEditingText && mod && e.altKey && !e.shiftKey && e.key.toLowerCase() === 'h') {
          const refs = this.getSelectedRefs();
          if (refs.length === 0) return;
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          this.setKeyframeType(refs, 'toggleHold', { recordUndo: true });
        }
      }, true);

      // Initial decoration if timeline already rendered
      this.decorateTimelineKeyframes();
    }
  }

  // Expose static helpers immediately (even before DOM ready / studio init)
  const api = {
    getSpatialGroup,
    getSpatialAxes,
    isHoldOut,
    normalizeKeyframeMeta,
    getKeyframeVisualSpec,
    buildKeyframeGeometry,
    buildKeyframeIconSvg,
    buildGraphNodeShapeSvg,
    computeSegmentInOutMetrics,
    recomputeSpatialRoving,
    recomputePropertyKeyframes,
    instance: null,
  };
  window.ChiKeyframesPro = api;

  function installKeyframesPro() {
    injectStyles();
    const tl = window.__chi || window.__grainrad_timeline;
    if (!tl || tl.keyframesPro) return;
    const eng = new ChiKeyframesProEngine(tl);
    tl.keyframesPro = eng;
    api.instance = eng;
    eng.installHooks();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', installKeyframesPro);
  } else {
    installKeyframesPro();
  }
  setTimeout(installKeyframesPro, 120);
  window.__installChiKeyframesPro = installKeyframesPro;
})();
