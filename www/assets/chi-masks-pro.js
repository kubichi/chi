/* ============================================================================
   chi-masks-pro.js — After Effects-Style Interactive Layer Masking
   - Selection Rule:
       * Select any visual layer + pick Shape Tool (Q) or Pen Tool (G) ->
         drag/click directly on the Composition viewport to draw a Mask!
       * Deselect all layers (F2) + Shape Tool (Q) or Pen Tool (G) ->
         creates a new Shape Layer!
   - Parametric Shape Masks: Rectangle, Rounded Rect, Ellipse, Polygon, Star
   - Custom Cubic Bezier Path Masks with live vertex & tangent handles
   - Live Amber/Accent Mask Overlay on #tl-monitor-gizmo (drag to move,
     4-corner resize handles, Bezier point & handle editing)
   - All 7 AE Mask Modes (Add, Subtract, Intersect, Difference, Lighten, Darken, None)
   - Shortcuts: Q (cycle shape), G (pen), F2 (deselect all), M (masks), F (feather)
   ============================================================================ */
(function () {
  'use strict';

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const uid = (p) => `${p}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const MASK_SHAPES = [
    { id: 'rect', label: 'Rectangle', icon: 'ph-rectangle' },
    { id: 'roundRect', label: 'Rounded Rect', icon: 'ph-square' },
    { id: 'ellipse', label: 'Ellipse', icon: 'ph-circle' },
    { id: 'polygon', label: 'Polygon', icon: 'ph-hexagon' },
    { id: 'star', label: 'Star', icon: 'ph-star' },
  ];

  const MASK_MODES = [
    { id: 'add', label: 'Add' },
    { id: 'subtract', label: 'Subtract' },
    { id: 'intersect', label: 'Intersect' },
    { id: 'difference', label: 'Difference' },
    { id: 'lighten', label: 'Lighten' },
    { id: 'darken', label: 'Darken' },
    { id: 'none', label: 'None' },
  ];

  function matInv(m) {
    const det = m.a * m.d - m.b * m.c;
    if (Math.abs(det) < 1e-8) return { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
    const id = 1 / det;
    return {
      a: m.d * id, b: -m.b * id, c: -m.c * id, d: m.a * id,
      e: (m.c * m.f - m.d * m.e) * id, f: (m.b * m.e - m.a * m.f) * id,
    };
  }
  function matApply(m, x, y) {
    return { x: m.a * x + m.c * y + m.e, y: m.b * x + m.d * y + m.f };
  }

  function canClipReceiveMask(clip) {
    if (!clip) return false;
    return !['audio', 'null', 'camera', 'light', 'folder'].includes(clip.kind);
  }

  function installMasksPro() {
    const tl = window.__chi || window.__grainrad_timeline;
    if (!tl || tl._chiMasksProInstalled) return;
    tl._chiMasksProInstalled = true;

    tl.maskDrawShape = 'rect';
    tl.shapeToolMode = 'shape'; // 'shape' = create Shape Layer; 'mask' = draw Mask on selected layer
    tl.selectedMaskIdx = 0;
    tl.toolForceMaskOnShape = false;
    tl._maskPenActiveIdx = -1;
    tl._maskPenActiveVIdx = -1;
    tl._maskPenFinished = false;

    const evalCubicPt = (p0, p1, u) => {
      const x0 = p0.x, y0 = p0.y;
      const c1x = p0.x + (p0.outX || 0), c1y = p0.y + (p0.outY || 0);
      const c2x = p1.x + (p1.inX || 0), c2y = p1.y + (p1.inY || 0);
      const x3 = p1.x, y3 = p1.y;
      const m = 1 - u, m2 = m * m, u2 = u * u;
      return {
        x: m2 * m * x0 + 3 * m2 * u * c1x + 3 * m * u2 * c2x + u2 * u * x3,
        y: m2 * m * y0 + 3 * m2 * u * c1y + 3 * m * u2 * c2y + u2 * u * y3,
      };
    };

    const splitCubicSeg = (p0, p1, u) => {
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
        mid: { x: mx, y: my, inX: p012x - mx, inY: p012y - my, outX: p123x - mx, outY: p123y - my },
        p1In: { x: p23x - x3, y: p23y - y3 },
      };
    };

    const buildMaskBezierPoints = (m) => {
      if (typeof tl.buildParametricBezierPoints === 'function') {
        return tl.buildParametricBezierPoints(
          m.shape || 'rect',
          m.width || 300,
          m.height || 200,
          m.shape === 'roundRect' ? (m.roundness ?? 28) : (m.roundness || 0),
          m.points || (m.shape === 'star' ? 5 : 6),
          m.innerRadiusPct ?? 46
        ).points;
      }
      const hw = (m.width || 300) / 2, hh = (m.height || 200) / 2;
      return [
        { x: -hw, y: -hh, inX: 0, inY: 0, outX: 0, outY: 0 },
        { x: hw, y: -hh, inX: 0, inY: 0, outX: 0, outY: 0 },
        { x: hw, y: hh, inX: 0, inY: 0, outX: 0, outY: 0 },
        { x: -hw, y: hh, inX: 0, inY: 0, outX: 0, outY: 0 },
      ];
    };

    tl.convertMaskToBezierPath = function (m) {
      if (!m || m.shape === 'path') return m;
      m.pathPoints = buildMaskBezierPoints(m);
      m.shape = 'path';
      m.closed = true;
      return m;
    };

    const expandLayerMasksInTimeline = (clip) => {
      if (!clip || !clip.trackId) return;
      const cur = tl.expandedTracks.get(clip.trackId);
      const groups = { ...(cur?.groups || { transform: true, effects: true }), masks: true };
      tl.expandedTracks.set(clip.trackId, { open: true, filter: 'all', groups });
      tl.renderTracks();
    };

    const shouldDrawMask = () => {
      const sel = tl.getPrimarySelectedClip();
      if (!canClipReceiveMask(sel)) return false;
      if (tl.activeTool === 'shape') return tl.shapeToolMode === 'mask';
      if (sel.kind === 'shape') return Boolean(tl.toolForceMaskOnShape);
      return true;
    };
    tl.shouldDrawMask = shouldDrawMask;

    const setShapeTool = (shapeId = null) => {
      if (shapeId) tl.maskDrawShape = shapeId;
      if (tl.setChiTool) tl.setChiTool('shape');
      else if (tl._setTool) tl._setTool('shape');
      else tl.activeTool = 'shape';
    };
    tl.setShapeDrawTool = setShapeTool;

    // ------------------------------------------------------------------------
    // 1. Upgrade Shape Tool Button (#chi-tool-shape) with AE Selection Rule!
    // ------------------------------------------------------------------------
    const wireShapeButton = () => {
      const shpBtn = document.getElementById('chi-tool-shape');
      if (!shpBtn) return;
      shpBtn.onclick = (e) => {
        e.stopPropagation();
        e.currentTarget.blur();
        tl.closeContextMenu();

        const sel = tl.getPrimarySelectedClip();
        const canMaskSel = canClipReceiveMask(sel);
        if (!canMaskSel) tl.shapeToolMode = 'shape';
        const isMaskMode = canMaskSel && tl.shapeToolMode === 'mask';
        const rect = shpBtn.getBoundingClientRect();
        const menu = document.createElement('div');
        menu.id = 'tl-context-menu';
        menu.className = 'tl-ctx-menu';
        menu.innerHTML = `
          ${canMaskSel ? `
            <div style="display:flex; gap:4px; padding:4px 6px 6px; border-bottom:1px solid var(--tl-border); margin-bottom:4px;">
              <button type="button" class="tl-btn ${!isMaskMode ? 'active' : ''}" data-shape-mode="shape" style="flex:1; height:24px; font-size:11px; gap:5px; justify-content:center;"><i class="ph ph-shapes"></i>Shape</button>
              <button type="button" class="tl-btn ${isMaskMode ? 'active' : ''}" data-shape-mode="mask" style="flex:1; height:24px; font-size:11px; gap:5px; justify-content:center;"><i class="ph ph-selection-inverse"></i>Mask</button>
            </div>
          ` : ''}
          ${MASK_SHAPES.map((st) => `
            <button type="button" class="tl-ctx-item ${tl.activeTool === 'shape' && tl.maskDrawShape === st.id ? 'active' : ''}" data-pick-maskshape="${st.id}">
              <span style="display:inline-flex; align-items:center; gap:9px;"><i class="ph ${st.icon}" style="font-size:15px;"></i>${esc(st.label)}</span>
            </button>
          `).join('')}
        `;
        document.body.appendChild(menu);
        menu.style.left = `${Math.round(rect.left)}px`;
        menu.style.top = `${Math.round(rect.bottom + 4)}px`;

        menu.querySelectorAll('[data-shape-mode]').forEach((mb) => {
          mb.onclick = (ev) => {
            ev.stopPropagation();
            tl.shapeToolMode = mb.dataset.shapeMode === 'mask' ? 'mask' : 'shape';
            menu.querySelectorAll('[data-shape-mode]').forEach((x) => x.classList.toggle('active', x.dataset.shapeMode === tl.shapeToolMode));
          };
        });
        menu.querySelectorAll('[data-pick-maskshape]').forEach((b) => {
          b.onclick = (ev) => {
            ev.stopPropagation();
            const sid = b.dataset.pickMaskshape;
            tl.closeContextMenu();
            setShapeTool(sid);
          };
        });
        tl._ctxMenuEl = menu;
        setTimeout(() => window.addEventListener('mousedown', (ev) => { if (!menu.contains(ev.target)) tl.closeContextMenu(); }, { once: true }), 0);
      };
    };

    // ------------------------------------------------------------------------
    // 2. Interactive Viewport Mask Drawing (Shapes + Pen) & Handle Editing!
    // ------------------------------------------------------------------------
    const wireMaskCanvasInteractions = () => {
      const monVp = document.getElementById('tl-monitor-viewport');
      if (!monVp || monVp._chiMasksWired) return;
      monVp._chiMasksWired = true;

      monVp.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;

        // A0) Pen Tool on ANY Parametric Mask: Clicking/Dragging a Vertex or Segment Converts to Bezier Immediately!
        const mConvVert = e.target.closest && e.target.closest('[data-mask-convert-vidx]');
        if (mConvVert && tl.activeTool === 'pen') {
          const sel = tl.getPrimarySelectedClip();
          const mIdx = parseInt(mConvVert.dataset.maskIdx, 10);
          const vIdx = parseInt(mConvVert.dataset.maskConvertVidx, 10);
          const m = sel?.masks?.[mIdx];
          if (!sel || !m) return;
          e.preventDefault(); e.stopPropagation();
          tl.pause(); tl.pushUndo();
          tl.convertMaskToBezierPath(m);
          tl.selectedMaskIdx = mIdx;
          tl._maskPenActiveIdx = mIdx;
          tl._maskPenActiveVIdx = vIdx;
          tl._maskPenFinished = true;
          const pt = m.pathPoints[vIdx];
          const inv = matInv(tl.getWorldMatrix2D(sel, tl.playhead));
          let pulled = false;
          const onMove = (me) => {
            const cp = tl.clientToComp(me.clientX, me.clientY);
            if (!cp || !pt) return;
            const loc = matApply(inv, cp.x - tl.comp.width / 2, cp.y - tl.comp.height / 2);
            const lx = loc.x - (m.x || 0), ly = loc.y - (m.y || 0);
            if (me.altKey) {
              pulled = true;
              const ox = +(lx - pt.x).toFixed(1), oy = +(ly - pt.y).toFixed(1);
              pt.outX = ox; pt.outY = oy; pt.inX = -ox; pt.inY = -oy;
            } else {
              pt.x = Math.round(lx); pt.y = Math.round(ly);
            }
            tl.requestCompRender();
            tl.updateMonitorGizmo();
          };
          const onUp = () => {
            window.removeEventListener('mousemove', onMove);
            window.removeEventListener('mouseup', onUp);
            if (e.altKey && !pulled && pt) { pt.inX = 0; pt.inY = 0; pt.outX = 0; pt.outY = 0; }
            if (tl.fxDrawerOpen && tl.fxDrawerTab === 'props') tl.renderFxDrawer();
            tl.requestCompRender();
            tl.updateMonitorGizmo();
          };
          window.addEventListener('mousemove', onMove);
          window.addEventListener('mouseup', onUp);
          tl.requestCompRender();
          tl.updateMonitorGizmo();
          return;
        }
        const mConvSeg = e.target.closest && e.target.closest('[data-mask-convert-seg]');
        if (mConvSeg && tl.activeTool === 'pen') {
          const sel = tl.getPrimarySelectedClip();
          const mIdx = parseInt(mConvSeg.dataset.maskIdx, 10);
          const segIdx = parseInt(mConvSeg.dataset.maskConvertSeg, 10);
          const m = sel?.masks?.[mIdx];
          if (!sel || !m) return;
          e.preventDefault(); e.stopPropagation();
          tl.pause();
          const cp = tl.clientToComp(e.clientX, e.clientY);
          if (!cp) return;
          tl.pushUndo();
          tl.convertMaskToBezierPath(m);
          tl.selectedMaskIdx = mIdx;
          tl._maskPenActiveIdx = mIdx;
          tl._maskPenFinished = true;
          const pts = m.pathPoints;
          const inv = matInv(tl.getWorldMatrix2D(sel, tl.playhead));
          const loc = matApply(inv, cp.x - tl.comp.width / 2, cp.y - tl.comp.height / 2);
          const lx = loc.x - (m.x || 0), ly = loc.y - (m.y || 0);
          const a = pts[segIdx], nextIdx = (segIdx + 1) % pts.length, b = pts[nextIdx];
          let bestU = 0.5, bestD = Infinity;
          for (let s = 1; s < 40; s++) {
            const u = s / 40, q = evalCubicPt(a, b, u), d = Math.hypot(q.x - lx, q.y - ly);
            if (d < bestD) { bestD = d; bestU = u; }
          }
          const sp = splitCubicSeg(a, b, bestU);
          pts[segIdx] = { ...a, outX: +sp.p0Out.x.toFixed(1), outY: +sp.p0Out.y.toFixed(1) };
          pts[nextIdx] = { ...b, inX: +sp.p1In.x.toFixed(1), inY: +sp.p1In.y.toFixed(1) };
          pts.splice(segIdx + 1, 0, {
            x: Math.round(sp.mid.x), y: Math.round(sp.mid.y),
            inX: +sp.mid.inX.toFixed(1), inY: +sp.mid.inY.toFixed(1),
            outX: +sp.mid.outX.toFixed(1), outY: +sp.mid.outY.toFixed(1),
          });
          tl._maskPenActiveVIdx = segIdx + 1;
          tl.requestCompRender();
          tl.updateMonitorGizmo();
          return;
        }
        const mSeg = e.target.closest && e.target.closest('[data-mask-seg]');
        if (mSeg && tl.activeTool === 'pen') {
          const sel = tl.getPrimarySelectedClip();
          const mIdx = parseInt(mSeg.dataset.maskIdx, 10);
          const segIdx = parseInt(mSeg.dataset.maskSeg, 10);
          const m = sel?.masks?.[mIdx];
          if (!sel || !m || !Array.isArray(m.pathPoints) || m.pathPoints.length < 2) return;
          e.preventDefault(); e.stopPropagation();
          tl.pause();
          const cp = tl.clientToComp(e.clientX, e.clientY);
          if (!cp) return;
          tl.pushUndo();
          const pts = m.pathPoints;
          const inv = matInv(tl.getWorldMatrix2D(sel, tl.playhead));
          const loc = matApply(inv, cp.x - tl.comp.width / 2, cp.y - tl.comp.height / 2);
          const lx = loc.x - (m.x || 0), ly = loc.y - (m.y || 0);
          const a = pts[segIdx], nextIdx = (segIdx + 1) % pts.length, b = pts[nextIdx];
          let bestU = 0.5, bestD = Infinity;
          for (let s = 1; s < 40; s++) {
            const u = s / 40, q = evalCubicPt(a, b, u), d = Math.hypot(q.x - lx, q.y - ly);
            if (d < bestD) { bestD = d; bestU = u; }
          }
          const sp = splitCubicSeg(a, b, bestU);
          pts[segIdx] = { ...a, outX: +sp.p0Out.x.toFixed(1), outY: +sp.p0Out.y.toFixed(1) };
          pts[nextIdx] = { ...b, inX: +sp.p1In.x.toFixed(1), inY: +sp.p1In.y.toFixed(1) };
          pts.splice(segIdx + 1, 0, {
            x: Math.round(sp.mid.x), y: Math.round(sp.mid.y),
            inX: +sp.mid.inX.toFixed(1), inY: +sp.mid.inY.toFixed(1),
            outX: +sp.mid.outX.toFixed(1), outY: +sp.mid.outY.toFixed(1),
          });
          tl.selectedMaskIdx = mIdx;
          tl._maskPenActiveIdx = mIdx;
          tl._maskPenActiveVIdx = segIdx + 1;
          tl.requestCompRender();
          tl.updateMonitorGizmo();
          return;
        }

        // A) Drag Existing Mask Corner Resize Handle
        const mCorner = e.target.closest && e.target.closest('[data-mask-corner]');
        if (mCorner) {
          const sel = tl.getPrimarySelectedClip();
          const mIdx = parseInt(mCorner.dataset.maskIdx, 10);
          const m = sel?.masks?.[mIdx];
          if (!sel || !m) return;
          e.preventDefault(); e.stopPropagation();
          tl.pause(); tl.pushUndo();
          tl.selectedMaskIdx = mIdx;
          tl.selectedMaskRef = { clipId: sel.id, maskId: m.id };
          const corner = mCorner.dataset.maskCorner;
          const inv = matInv(tl.getWorldMatrix2D(sel, tl.playhead));
          const p0 = tl.clientToComp(e.clientX, e.clientY);
          if (!p0) return;
          const loc0 = matApply(inv, p0.x - tl.comp.width / 2, p0.y - tl.comp.height / 2);
          const orig = { x: m.x || 0, y: m.y || 0, w: m.width || 300, h: m.height || 200 };
          const hasL = corner.includes('l'), hasR = corner.includes('r');
          const hasT = corner.includes('t'), hasB = corner.includes('b');

          const onMove = (me) => {
            const p1 = tl.clientToComp(me.clientX, me.clientY);
            if (!p1) return;
            const loc1 = matApply(inv, p1.x - tl.comp.width / 2, p1.y - tl.comp.height / 2);
            const dx = loc1.x - loc0.x, dy = loc1.y - loc0.y;
            let nw = orig.w, nh = orig.h;
            if (hasR) nw = Math.max(8, orig.w + dx); else if (hasL) nw = Math.max(8, orig.w - dx);
            if (hasB) nh = Math.max(8, orig.h + dy); else if (hasT) nh = Math.max(8, orig.h - dy);
            if (me.shiftKey) { const s = Math.max(nw, nh); nw = s; nh = s; }
            m.width = Math.round(nw);
            m.height = Math.round(nh);
            m.x = Math.round(orig.x + (hasR ? (nw - orig.w) / 2 : hasL ? -(nw - orig.w) / 2 : 0));
            m.y = Math.round(orig.y + (hasB ? (nh - orig.h) / 2 : hasT ? -(nh - orig.h) / 2 : 0));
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

        // B) Drag Existing Mask Path Vertex / Tangent Handle
        const mVert = e.target.closest && e.target.closest('[data-mask-vidx]');
        if (mVert) {
          const sel = tl.getPrimarySelectedClip();
          const mIdx = parseInt(mVert.dataset.maskIdx, 10);
          const vIdx = parseInt(mVert.dataset.maskVidx, 10);
          const handleKind = mVert.dataset.maskHandle || '';
          const m = sel?.masks?.[mIdx];
          if (!sel || !m || !Array.isArray(m.pathPoints) || !m.pathPoints[vIdx]) return;
          e.preventDefault(); e.stopPropagation();
          tl.pause();
          tl.selectedMaskIdx = mIdx;
          const inv = matInv(tl.getWorldMatrix2D(sel, tl.playhead));

          // Clicking vertex 0 in Pen mode closes open mask path!
          if (!handleKind && tl.activeTool === 'pen' && !m.closed && vIdx === 0 && m.pathPoints.length >= 3) {
            tl.pushUndo();
            m.closed = true;
            tl._maskPenFinished = true;
            tl.requestCompRender();
            tl.updateMonitorGizmo();
            tl.renderContextBar?.();
            tl.showToast('Mask path closed');
            return;
          }

          tl.pushUndo();
          tl._maskPenActiveIdx = mIdx;
          tl._maskPenActiveVIdx = vIdx;
          const pt = m.pathPoints[vIdx];
          let altPulled = false;
          const onMove = (me) => {
            const cp = tl.clientToComp(me.clientX, me.clientY);
            if (!cp) return;
            const loc = matApply(inv, cp.x - tl.comp.width / 2, cp.y - tl.comp.height / 2);
            const lx = loc.x - (m.x || 0);
            const ly = loc.y - (m.y || 0);
            if (handleKind === 'out') {
              pt.outX = +(lx - pt.x).toFixed(1);
              pt.outY = +(ly - pt.y).toFixed(1);
              if (!me.altKey) { pt.inX = -pt.outX; pt.inY = -pt.outY; }
            } else if (handleKind === 'in') {
              pt.inX = +(lx - pt.x).toFixed(1);
              pt.inY = +(ly - pt.y).toFixed(1);
              if (!me.altKey) { pt.outX = -pt.inX; pt.outY = -pt.inY; }
            } else if (e.altKey) {
              altPulled = true;
              pt.outX = +(lx - pt.x).toFixed(1);
              pt.outY = +(ly - pt.y).toFixed(1);
              pt.inX = -pt.outX;
              pt.inY = -pt.outY;
            } else {
              pt.x = Math.round(lx);
              pt.y = Math.round(ly);
            }
            tl.requestCompRender();
            tl.updateMonitorGizmo();
          };
          const onUp = () => {
            window.removeEventListener('mousemove', onMove);
            window.removeEventListener('mouseup', onUp);
            if (!handleKind && e.altKey && !altPulled) {
              pt.inX = 0; pt.inY = 0; pt.outX = 0; pt.outY = 0;
              tl.requestCompRender();
              tl.updateMonitorGizmo();
            }
          };
          window.addEventListener('mousemove', onMove);
          window.addEventListener('mouseup', onUp);
          return;
        }

        // C) Drag Existing Mask Outline / Body to Reposition
        const mMove = e.target.closest && e.target.closest('[data-mask-move]');
        if (mMove && tl.activeTool !== 'shape' && tl.activeTool !== 'pen') {
          const sel = tl.getPrimarySelectedClip();
          const mIdx = parseInt(mMove.dataset.maskIdx, 10);
          const m = sel?.masks?.[mIdx];
          if (!sel || !m) return;
          e.preventDefault(); e.stopPropagation();
          tl.pause(); tl.pushUndo();
          tl.selectedMaskIdx = mIdx;
          tl.selectedMaskRef = { clipId: sel.id, maskId: m.id };
          const inv = matInv(tl.getWorldMatrix2D(sel, tl.playhead));
          const p0 = tl.clientToComp(e.clientX, e.clientY);
          if (!p0) return;
          const loc0 = matApply(inv, p0.x - tl.comp.width / 2, p0.y - tl.comp.height / 2);
          const ox = m.x || 0, oy = m.y || 0;
          const onMove = (me) => {
            const p1 = tl.clientToComp(me.clientX, me.clientY);
            if (!p1) return;
            const loc1 = matApply(inv, p1.x - tl.comp.width / 2, p1.y - tl.comp.height / 2);
            m.x = Math.round(ox + (loc1.x - loc0.x));
            m.y = Math.round(oy + (loc1.y - loc0.y));
            tl.requestCompRender();
            tl.updateMonitorGizmo();
          };
          const onUp = () => {
            window.removeEventListener('mousemove', onMove);
            window.removeEventListener('mouseup', onUp);
            tl.renderContextBar?.();
          };
          window.addEventListener('mousemove', onMove);
          window.addEventListener('mouseup', onUp);
          return;
        }

        // D) Interactive Shape Tool Drag (Draws Mask on Selected Layer OR Shape Layer if None Selected!)
        if (tl.activeTool === 'shape') {
          const p0 = tl.clientToComp(e.clientX, e.clientY);
          if (!p0) return;
          e.preventDefault(); e.stopPropagation();
          tl.pause();
          tl.pushUndo();

          const sel = tl.getPrimarySelectedClip();
          const drawAsMask = shouldDrawMask();

          if (drawAsMask && sel) {
            sel.masks = sel.masks || [];
            const inv = matInv(tl.getWorldMatrix2D(sel, tl.playhead));
            const loc0 = matApply(inv, p0.x - tl.comp.width / 2, p0.y - tl.comp.height / 2);
            const mask = {
              id: uid('msk'),
              shape: tl.maskDrawShape || 'rect',
              mode: 'add',
              inverted: false,
              x: Math.round(loc0.x),
              y: Math.round(loc0.y),
              width: 24,
              height: 24,
              roundness: tl.maskDrawShape === 'roundRect' ? 28 : 0,
              points: tl.maskDrawShape === 'star' ? 5 : 6,
              innerRadiusPct: 46,
              feather: 0,
              opacity: 100,
              expansion: 0,
            };
            sel.masks.push(mask);
            tl.selectedMaskIdx = sel.masks.length - 1;
            let spaceDown = false;
            let lastLoc = loc0;
            let anchorX = loc0.x, anchorY = loc0.y;
            tl._drawingShape = true;
            const onKey = (ke) => { if (ke.code === 'Space') spaceDown = ke.type === 'keydown'; };
            window.addEventListener('keydown', onKey);
            window.addEventListener('keyup', onKey);

            const onMove = (me) => {
              const p1 = tl.clientToComp(me.clientX, me.clientY);
              if (!p1) return;
              const loc1 = matApply(inv, p1.x - tl.comp.width / 2, p1.y - tl.comp.height / 2);
              if (spaceDown) {
                anchorX += loc1.x - lastLoc.x;
                anchorY += loc1.y - lastLoc.y;
              }
              lastLoc = loc1;
              let dx = loc1.x - anchorX;
              let dy = loc1.y - anchorY;
              if (me.shiftKey) {
                const s = Math.max(Math.abs(dx), Math.abs(dy));
                dx = (dx >= 0 ? 1 : -1) * s;
                dy = (dy >= 0 ? 1 : -1) * s;
              }
              mask.x = Math.round(anchorX + dx / 2);
              mask.y = Math.round(anchorY + dy / 2);
              mask.width = Math.max(8, Math.round(Math.abs(dx)));
              mask.height = Math.max(8, Math.round(Math.abs(dy)));
              tl.requestCompRender();
              tl.updateMonitorGizmo();
            };
            const onUp = () => {
              tl._drawingShape = false;
              window.removeEventListener('mousemove', onMove);
              window.removeEventListener('mouseup', onUp);
              window.removeEventListener('keydown', onKey);
              window.removeEventListener('keyup', onKey);
              if (mask.width < 12 && mask.height < 12) {
                mask.width = Math.round((tl.comp.width || 1920) * 0.45);
                mask.height = Math.round((tl.comp.height || 1080) * 0.45);
              }
              expandLayerMasksInTimeline(sel);
              if (tl.setChiTool) tl.setChiTool('select');
              tl.requestCompRender();
              tl.updateMonitorGizmo();
              if (tl.fxDrawerOpen && tl.fxDrawerTab === 'props') tl.renderFxDrawer();
            };
            window.addEventListener('mousemove', onMove);
            window.addEventListener('mouseup', onUp);
          } else {
            // Draw new Shape Layer sized accurately to drag rect (never open right drawer mid-drag -> zero viewport shift!)
            tl._drawingShape = true;
            const created = tl.addShapeClip(tl.maskDrawShape || 'rect', { skipOpenDrawer: true });
            if (!created || !created.shapeProps) { tl._drawingShape = false; return; }
            let anchorX = p0.x - tl.comp.width / 2;
            let anchorY = p0.y - tl.comp.height / 2;
            let lastX = anchorX, lastY = anchorY;
            let spaceDown = false;
            created.transform.x = Math.round(anchorX);
            created.transform.y = Math.round(anchorY);
            created.shapeProps.width = 24;
            created.shapeProps.height = 24;
            delete created._lastShapeBounds;
            const onKey = (ke) => { if (ke.code === 'Space') spaceDown = ke.type === 'keydown'; };
            window.addEventListener('keydown', onKey);
            window.addEventListener('keyup', onKey);
            const onMove = (me) => {
              const p1 = tl.clientToComp(me.clientX, me.clientY);
              if (!p1) return;
              const cx = p1.x - tl.comp.width / 2;
              const cy = p1.y - tl.comp.height / 2;
              if (spaceDown) {
                anchorX += cx - lastX;
                anchorY += cy - lastY;
              }
              lastX = cx;
              lastY = cy;
              let dx = cx - anchorX;
              let dy = cy - anchorY;
              if (me.shiftKey) {
                const s = Math.max(Math.abs(dx), Math.abs(dy));
                dx = (dx >= 0 ? 1 : -1) * s;
                dy = (dy >= 0 ? 1 : -1) * s;
              }
              created.transform.x = Math.round(anchorX + dx / 2);
              created.transform.y = Math.round(anchorY + dy / 2);
              created.shapeProps.width = Math.max(8, Math.round(Math.abs(dx)));
              created.shapeProps.height = Math.max(8, Math.round(Math.abs(dy)));
              delete created._lastShapeBounds;
              tl.requestCompRender();
              tl.updateMonitorGizmo();
            };
            const onUp = () => {
              tl._drawingShape = false;
              window.removeEventListener('mousemove', onMove);
              window.removeEventListener('mouseup', onUp);
              window.removeEventListener('keydown', onKey);
              window.removeEventListener('keyup', onKey);
              if (created.shapeProps.width < 12 && created.shapeProps.height < 12) {
                created.shapeProps.width = Math.round((tl.comp.width || 1920) * 0.32);
                created.shapeProps.height = Math.round((tl.comp.height || 1080) * 0.32);
              }
              delete created._lastShapeBounds;
              if (tl.setChiTool) tl.setChiTool('select');
              tl.toggleFxDrawer(true, 'props');
              tl.renderFrameAt(tl.playhead, false);
              tl.updateMonitorGizmo();
            };
            window.addEventListener('mousemove', onMove);
            window.addEventListener('mouseup', onUp);
          }
          return;
        }

        // E) Interactive Pen Tool on a Selected Visual Layer -> Draws Cubic Bézier Mask Path!
        if (tl.activeTool === 'pen' && shouldDrawMask()) {
          const sel = tl.getPrimarySelectedClip();
          const cp = tl.clientToComp(e.clientX, e.clientY);
          if (!sel || !cp) return;
          e.preventDefault(); e.stopPropagation();
          tl.pause();
          tl.pushUndo();
          sel.masks = sel.masks || [];
          const inv = matInv(tl.getWorldMatrix2D(sel, tl.playhead));
          const loc = matApply(inv, cp.x - tl.comp.width / 2, cp.y - tl.comp.height / 2);

          let curMask = sel.masks[tl._maskPenActiveIdx];
          if (!curMask || curMask.shape !== 'path' || curMask.closed || tl._maskPenFinished) {
            curMask = {
              id: uid('msk'),
              shape: 'path',
              mode: 'add',
              inverted: false,
              x: 0, y: 0,
              width: 0, height: 0,
              feather: 0, opacity: 100, expansion: 0,
              closed: false,
              pathPoints: [],
            };
            sel.masks.push(curMask);
            tl._maskPenActiveIdx = sel.masks.length - 1;
            tl.selectedMaskIdx = tl._maskPenActiveIdx;
            tl._maskPenFinished = false;
            expandLayerMasksInTimeline(sel);
          }

          const lx = Math.round(loc.x - (curMask.x || 0));
          const ly = Math.round(loc.y - (curMask.y || 0));

          // Close if clicking near first vertex!
          if (curMask.pathPoints.length >= 3) {
            const p0 = curMask.pathPoints[0];
            if (Math.hypot(p0.x - lx, p0.y - ly) < 18) {
              curMask.closed = true;
              tl._maskPenFinished = true;
              tl.requestCompRender();
              tl.updateMonitorGizmo();
              tl.renderContextBar?.();
              if (tl.fxDrawerOpen && tl.fxDrawerTab === 'props') tl.renderFxDrawer();
              return;
            }
          }

          const pt = { x: lx, y: ly, inX: 0, inY: 0, outX: 0, outY: 0 };
          curMask.pathPoints.push(pt);
          const startX = e.clientX, startY = e.clientY;
          const onMove = (me) => {
            if (Math.hypot(me.clientX - startX, me.clientY - startY) < 4) return;
            const p1 = tl.clientToComp(me.clientX, me.clientY);
            if (!p1) return;
            const l1 = matApply(inv, p1.x - tl.comp.width / 2, p1.y - tl.comp.height / 2);
            pt.outX = +((l1.x - (curMask.x || 0)) - pt.x).toFixed(1);
            pt.outY = +((l1.y - (curMask.y || 0)) - pt.y).toFixed(1);
            if (!me.altKey) { pt.inX = -pt.outX; pt.inY = -pt.outY; }
            tl.requestCompRender();
            tl.updateMonitorGizmo();
          };
          const onUp = () => {
            window.removeEventListener('mousemove', onMove);
            window.removeEventListener('mouseup', onUp);
          };
          window.addEventListener('mousemove', onMove);
          window.addEventListener('mouseup', onUp);
          tl.requestCompRender();
          tl.updateMonitorGizmo();
          tl.renderContextBar?.();
        }
      }, true);
    };

    // ------------------------------------------------------------------------
    // 3. Render Live Amber/Blue Vector Mask Outlines & Handles on #tl-monitor-gizmo!
    // ------------------------------------------------------------------------
    const origUpdateGizmo = tl.updateMonitorGizmo.bind(tl);
    tl.updateMonitorGizmo = function (...args) {
      origUpdateGizmo(...args);
      if (this.isPlaying) return;
      const svg = document.getElementById('tl-monitor-gizmo');
      const sel = this.getPrimarySelectedClip();
      if (!svg || !sel || !Array.isArray(sel.masks) || sel.masks.length === 0) return;
      if (this.playhead < sel.start || this.playhead >= sel.start + sel.duration) return;

      const canvas = document.getElementById('tl-comp-canvas');
      const vp = document.getElementById('tl-monitor-viewport');
      if (!canvas || !vp) return;
      const cRect = canvas.getBoundingClientRect();
      const vRect = vp.getBoundingClientRect();
      const cw = Math.max(1, this.comp.width || 1920);
      const ch = Math.max(1, this.comp.height || 1080);
      const wm = this.getWorldMatrix2D(sel, this.playhead);

      const locToVp = (lx, ly) => {
        const wpt = matApply(wm, lx, ly);
        return {
          x: (cRect.left - vRect.left) + ((wpt.x + cw / 2) / cw) * cRect.width,
          y: (cRect.top - vRect.top) + ((wpt.y + ch / 2) / ch) * cRect.height,
        };
      };

      const ns = 'http://www.w3.org/2000/svg';
      const g = document.createElementNS(ns, 'g');
      g.setAttribute('class', 'chi-mask-gizmo-layer');

      sel.masks.forEach((m, mi) => {
        const isSel = mi === (this.selectedMaskIdx || 0);
        const strokeCol = isSel ? '#f59e0b' : 'rgba(245, 158, 11, 0.55)';
        const mx = m.x || 0, my = m.y || 0;

        if (m.shape === 'path' && Array.isArray(m.pathPoints) && m.pathPoints.length >= 1) {
          const pts = m.pathPoints;
          if (pts.length >= 2) {
            let d = '';
            const p0 = locToVp(mx + pts[0].x, my + pts[0].y);
            d += `M ${p0.x.toFixed(1)} ${p0.y.toFixed(1)}`;
            const segs = m.closed ? pts.length : pts.length - 1;
            for (let i = 0; i < segs; i++) {
              const a = pts[i], b = pts[(i + 1) % pts.length];
              const sp0 = locToVp(mx + a.x, my + a.y);
              const p1 = locToVp(mx + a.x + (a.outX || 0), my + a.y + (a.outY || 0));
              const p2 = locToVp(mx + b.x + (b.inX || 0), my + b.y + (b.inY || 0));
              const p3 = locToVp(mx + b.x, my + b.y);
              const segD = `M ${sp0.x.toFixed(1)} ${sp0.y.toFixed(1)} C ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}, ${p3.x.toFixed(1)} ${p3.y.toFixed(1)}`;
              d += ` C ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}, ${p3.x.toFixed(1)} ${p3.y.toFixed(1)}`;
              if (this.activeTool === 'pen' && m.closed) {
                const segHit = document.createElementNS(ns, 'path');
                segHit.setAttribute('d', segD);
                segHit.setAttribute('fill', 'none');
                segHit.setAttribute('stroke', 'transparent');
                segHit.setAttribute('stroke-width', '12');
                segHit.setAttribute('data-mask-seg', String(i));
                segHit.setAttribute('data-mask-idx', String(mi));
                segHit.style.pointerEvents = 'stroke';
                segHit.style.cursor = 'copy';
                g.appendChild(segHit);
              }
            }
            if (m.closed) d += ' Z';
            const pathEl = document.createElementNS(ns, 'path');
            pathEl.setAttribute('d', d);
            pathEl.setAttribute('fill', isSel ? 'rgba(245,158,11,0.06)' : 'none');
            pathEl.setAttribute('stroke', strokeCol);
            pathEl.setAttribute('stroke-width', isSel ? '1.6' : '1.1');
            pathEl.setAttribute('stroke-dasharray', m.mode === 'none' ? '4 4' : '');
            if (this.activeTool !== 'pen') {
              pathEl.setAttribute('data-mask-move', '1');
              pathEl.setAttribute('data-mask-idx', String(mi));
              pathEl.style.pointerEvents = 'stroke';
              pathEl.style.cursor = 'move';
            } else {
              pathEl.style.pointerEvents = 'none';
            }
            g.appendChild(pathEl);
          }

          pts.forEach((pt, vi) => {
            const vpPt = locToVp(mx + pt.x, my + pt.y);
            if (isSel && Math.hypot(pt.inX || 0, pt.inY || 0) > 0.5) {
              const hi = locToVp(mx + pt.x + pt.inX, my + pt.y + pt.inY);
              const l = document.createElementNS(ns, 'line');
              l.setAttribute('x1', vpPt.x); l.setAttribute('y1', vpPt.y); l.setAttribute('x2', hi.x); l.setAttribute('y2', hi.y);
              l.setAttribute('stroke', '#5ba8ff'); l.setAttribute('stroke-width', '1');
              g.appendChild(l);
              const hc = document.createElementNS(ns, 'circle');
              hc.setAttribute('cx', hi.x); hc.setAttribute('cy', hi.y); hc.setAttribute('r', '3.6');
              hc.setAttribute('fill', '#5ba8ff'); hc.setAttribute('stroke', '#000');
              hc.setAttribute('data-mask-vidx', String(vi)); hc.setAttribute('data-mask-idx', String(mi)); hc.setAttribute('data-mask-handle', 'in');
              hc.style.pointerEvents = 'all'; hc.style.cursor = 'pointer';
              g.appendChild(hc);
            }
            if (isSel && Math.hypot(pt.outX || 0, pt.outY || 0) > 0.5) {
              const ho = locToVp(mx + pt.x + pt.outX, my + pt.y + pt.outY);
              const l = document.createElementNS(ns, 'line');
              l.setAttribute('x1', vpPt.x); l.setAttribute('y1', vpPt.y); l.setAttribute('x2', ho.x); l.setAttribute('y2', ho.y);
              l.setAttribute('stroke', '#f59e0b'); l.setAttribute('stroke-width', '1');
              g.appendChild(l);
              const hc = document.createElementNS(ns, 'circle');
              hc.setAttribute('cx', ho.x); hc.setAttribute('cy', ho.y); hc.setAttribute('r', '3.6');
              hc.setAttribute('fill', '#f59e0b'); hc.setAttribute('stroke', '#000');
              hc.setAttribute('data-mask-vidx', String(vi)); hc.setAttribute('data-mask-idx', String(mi)); hc.setAttribute('data-mask-handle', 'out');
              hc.style.pointerEvents = 'all'; hc.style.cursor = 'pointer';
              g.appendChild(hc);
            }
            const r = document.createElementNS(ns, 'rect');
            r.setAttribute('x', vpPt.x - 4); r.setAttribute('y', vpPt.y - 4); r.setAttribute('width', '8'); r.setAttribute('height', '8');
            r.setAttribute('fill', vi === 0 && !m.closed ? '#f59e0b' : '#ffffff');
            r.setAttribute('stroke', strokeCol); r.setAttribute('stroke-width', '1.5');
            r.setAttribute('data-mask-vidx', String(vi)); r.setAttribute('data-mask-idx', String(mi));
            r.style.pointerEvents = 'all'; r.style.cursor = 'pointer';
            g.appendChild(r);
          });
        } else {
          // Parametric Mask Outline + 4 Corner Resize Handles
          const hw = (m.width || 300) / 2, hh = (m.height || 200) / 2;
          const samples = [];
          if (m.shape === 'ellipse') {
            for (let k = 0; k < 48; k++) {
              const a = (k / 48) * Math.PI * 2;
              samples.push(locToVp(mx + Math.cos(a) * hw, my + Math.sin(a) * hh));
            }
          } else if (m.shape === 'polygon') {
            const n = Math.max(3, Math.round(m.points || 6));
            for (let k = 0; k < n; k++) {
              const a = -Math.PI / 2 + (k * Math.PI * 2) / n;
              samples.push(locToVp(mx + Math.cos(a) * hw, my + Math.sin(a) * hh));
            }
          } else if (m.shape === 'star') {
            const n = Math.max(3, Math.round(m.points || 5));
            const ir = clamp((m.innerRadiusPct ?? 46) / 100, 0.12, 0.92);
            for (let k = 0; k < n * 2; k++) {
              const a = -Math.PI / 2 + (k * Math.PI) / n;
              const rm = k % 2 === 0 ? 1 : ir;
              samples.push(locToVp(mx + Math.cos(a) * hw * rm, my + Math.sin(a) * hh * rm));
            }
          } else {
            samples.push(locToVp(mx - hw, my - hh), locToVp(mx + hw, my - hh), locToVp(mx + hw, my + hh), locToVp(mx - hw, my + hh));
          }
          const poly = document.createElementNS(ns, 'polygon');
          poly.setAttribute('points', samples.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '));
          poly.setAttribute('fill', 'none');
          poly.setAttribute('stroke', strokeCol);
          poly.setAttribute('stroke-width', isSel ? '1.6' : '1.1');
          poly.setAttribute('stroke-dasharray', m.mode === 'none' ? '4 4' : '');
          poly.setAttribute('data-mask-move', '1');
          poly.setAttribute('data-mask-idx', String(mi));
          poly.style.pointerEvents = 'stroke';
          poly.style.cursor = 'move';
          g.appendChild(poly);

          if (this.activeTool === 'pen') {
            // In Pen mode: render editable vertices & clickable segments on parametric masks (click converts immediately to Bezier!)
            const bPts = buildMaskBezierPoints(m);
            for (let i = 0; i < bPts.length; i++) {
              const a = bPts[i], b = bPts[(i + 1) % bPts.length];
              const sp0 = locToVp(mx + a.x, my + a.y);
              const c1 = locToVp(mx + a.x + a.outX, my + a.y + a.outY);
              const c2 = locToVp(mx + b.x + b.inX, my + b.y + b.inY);
              const sp1 = locToVp(mx + b.x, my + b.y);
              const segHit = document.createElementNS(ns, 'path');
              segHit.setAttribute('d', `M ${sp0.x.toFixed(1)} ${sp0.y.toFixed(1)} C ${c1.x.toFixed(1)} ${c1.y.toFixed(1)}, ${c2.x.toFixed(1)} ${c2.y.toFixed(1)}, ${sp1.x.toFixed(1)} ${sp1.y.toFixed(1)}`);
              segHit.setAttribute('fill', 'none');
              segHit.setAttribute('stroke', 'transparent');
              segHit.setAttribute('stroke-width', '12');
              segHit.setAttribute('data-mask-convert-seg', String(i));
              segHit.setAttribute('data-mask-idx', String(mi));
              segHit.style.pointerEvents = 'stroke';
              segHit.style.cursor = 'copy';
              g.appendChild(segHit);
            }
            bPts.forEach((bp, vi) => {
              const vpPt = locToVp(mx + bp.x, my + bp.y);
              const r = document.createElementNS(ns, 'rect');
              r.setAttribute('x', vpPt.x - 4); r.setAttribute('y', vpPt.y - 4);
              r.setAttribute('width', '8'); r.setAttribute('height', '8');
              r.setAttribute('rx', (Math.hypot(bp.inX, bp.inY) > 0.5 || Math.hypot(bp.outX, bp.outY) > 0.5) ? '4' : '1');
              r.setAttribute('fill', '#ffffff');
              r.setAttribute('stroke', strokeCol);
              r.setAttribute('stroke-width', '1.6');
              r.setAttribute('data-mask-convert-vidx', String(vi));
              r.setAttribute('data-mask-idx', String(mi));
              r.style.pointerEvents = 'all';
              r.style.cursor = 'move';
              g.appendChild(r);
            });
          } else if (isSel) {
            const corners = [
              ['tl', locToVp(mx - hw, my - hh)],
              ['tr', locToVp(mx + hw, my - hh)],
              ['br', locToVp(mx + hw, my + hh)],
              ['bl', locToVp(mx - hw, my + hh)],
            ];
            for (const [cid, pt] of corners) {
              const hRect = document.createElementNS(ns, 'rect');
              hRect.setAttribute('x', pt.x - 4); hRect.setAttribute('y', pt.y - 4);
              hRect.setAttribute('width', '8'); hRect.setAttribute('height', '8');
              hRect.setAttribute('fill', '#f59e0b');
              hRect.setAttribute('stroke', '#111111');
              hRect.setAttribute('stroke-width', '1.2');
              hRect.setAttribute('data-mask-corner', cid);
              hRect.setAttribute('data-mask-idx', String(mi));
              hRect.style.pointerEvents = 'all';
              hRect.style.cursor = (cid === 'tl' || cid === 'br') ? 'nwse-resize' : 'nesw-resize';
              g.appendChild(hRect);
            }
          }
        }
      });
      svg.appendChild(g);
    };

    // ------------------------------------------------------------------------
    // 4. Keep Workspace Clean (No Full-Width Tool Banner Bar — Mask Controls Live in Inspector Props!)
    // ------------------------------------------------------------------------
    tl.renderContextBar = function () {
      const bar = document.getElementById('chi-context-bar');
      if (bar) {
        bar.style.display = 'none';
        bar.innerHTML = '';
      }
    };

    // ------------------------------------------------------------------------
    // 5. After Effects Mask & Selection Shortcuts (Q, G, F2, M, Esc)
    // ------------------------------------------------------------------------
    window.addEventListener('keydown', (e) => {
      if (!tl.isOpen) return;
      const tag = (e.target && e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === 'F2') {
        e.preventDefault();
        tl.selectedClipIds.clear();
        tl.renderTracks();
        tl.updateMonitorGizmo();
      } else if (e.key === 'q' || e.key === 'Q') {
        e.preventDefault();
        if (tl.activeTool === 'shape') {
          const idx = MASK_SHAPES.findIndex((s) => s.id === tl.maskDrawShape);
          tl.maskDrawShape = MASK_SHAPES[(idx + 1) % MASK_SHAPES.length].id;
        }
        setShapeTool(tl.maskDrawShape);
      } else if (e.key === 'g' || e.key === 'G') {
        e.preventDefault();
        tl.toolForceMaskOnShape = false;
        tl._maskPenFinished = false;
        if (tl.setChiTool) tl.setChiTool('pen');
      } else if ((e.key === 'Backspace' || e.key === 'Delete') && tl.activeTool === 'pen' && tl._maskPenActiveVIdx >= 0) {
        const sel = tl.getPrimarySelectedClip();
        const m = sel?.masks?.[tl._maskPenActiveIdx];
        if (m && m.shape === 'path' && Array.isArray(m.pathPoints) && m.pathPoints.length > 3) {
          e.preventDefault();
          e.stopPropagation();
          tl.pushUndo();
          m.pathPoints.splice(tl._maskPenActiveVIdx, 1);
          tl._maskPenActiveVIdx = Math.min(tl._maskPenActiveVIdx, m.pathPoints.length - 1);
          tl.requestCompRender();
          tl.updateMonitorGizmo();
        }
      } else if (e.key === 'Escape') {
        if (tl.activeTool === 'shape' || tl.activeTool === 'pen') {
          tl._maskPenFinished = true;
          if (tl.setChiTool) tl.setChiTool('select');
        }
      }
    });

    wireShapeButton();
    setTimeout(wireShapeButton, 350);
    wireMaskCanvasInteractions();
  }

  function boot() {
    if (window.__chi || window.__grainrad_timeline) {
      installMasksPro();
    } else {
      const iv = setInterval(() => {
        if (window.__chi || window.__grainrad_timeline) {
          clearInterval(iv);
          installMasksPro();
        }
      }, 60);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
