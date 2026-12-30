/* ==========================================================================
   chi — Timeline Graph Editor (Value & Speed Graph)
   Bug-Free Selection, Multi-KF Time/Value Dragging, Live Value/Time Inputs,
   Smooth Bézier & Speed Handle Sculpting, Theme-Aware (Dark / Gray / White).
   ========================================================================== */
(function () {
  'use strict';

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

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
    let lo = 0, hi = 1;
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

  function segEaseFraction(frac, kf) {
    if (!kf || kf.ease === 'linear') return clamp(frac, 0, 1);
    if (kf.ease === 'hold' || kf.outType === 'hold') return 0;
    const b = Array.isArray(kf.bezier) && kf.bezier.length === 4 ? kf.bezier : (
      kf.ease === 'easeIn' ? [0.42, 0, 1, 1] :
      kf.ease === 'easeOut' ? [0, 0, 0.58, 1] :
      [0.33, 0, 0.67, 1]
    );
    return evalCubicBezier(frac, b[0], b[1], b[2], b[3]);
  }

  function getSegBezier(kf) {
    if (!kf) return [0.33, 0, 0.67, 1];
    if (kf.ease === 'linear') return [0.333, 0.333, 0.667, 0.667];
    if (Array.isArray(kf.bezier) && kf.bezier.length === 4) return [...kf.bezier];
    if (kf.ease === 'easeIn') return [0.42, 0, 1, 1];
    if (kf.ease === 'easeOut') return [0, 0, 0.58, 1];
    return [0.33, 0, 0.67, 1];
  }

  function renderGraphNodeShape(kfs, idx, cx, cy, fill, stroke) {
    const pro = window.ChiKeyframesPro;
    if (pro && typeof pro.getKeyframeVisualSpec === 'function' && typeof pro.buildGraphNodeShapeSvg === 'function') {
      const spec = pro.getKeyframeVisualSpec(kfs, idx);
      return pro.buildGraphNodeShapeSvg(spec, cx, cy, fill, stroke, 13);
    }
    const k = kfs[idx];
    const isHold = k && (k.ease === 'hold' || k.outType === 'hold');
    return `<rect class="chi-aeg-node-shape" x="${(cx - 4.8).toFixed(1)}" y="${(cy - 4.8).toFixed(1)}" width="9.6" height="9.6" transform="${isHold ? '' : `rotate(45 ${cx.toFixed(1)} ${cy.toFixed(1)})`}" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>`;
  }

  function miniEaseIcon(inT, outT) {
    const pro = window.ChiKeyframesPro;
    if (pro && typeof pro.buildKeyframeIconSvg === 'function') {
      return pro.buildKeyframeIconSvg({ inType: inT, outType: outT }, { size: 13, fill: 'currentColor', stroke: 'none', strokeWidth: 0 });
    }
    return '<i class="ph ph-bezier-curve"></i>';
  }

  const PROP_COLORS_DARK = {
    x: '#ff5252',
    y: '#46d96e',
    z: '#4da3ff',
    anchorX: '#ff8a65',
    anchorY: '#81c784',
    anchorZ: '#64b5f6',
    scale: '#45d1e8',
    scaleX: '#45d1e8',
    scaleY: '#2ea8c4',
    scaleZ: '#2782d8',
    rotation: '#4da3ff',
    rotX: '#ff5252',
    rotY: '#46d96e',
    rotZ: '#4da3ff',
    opacity: '#c582ff',
    volume: '#3fd18a',
    'ext:depth': '#f59e0b',
    'cam:zoom': '#f5a623',
    'cam:fov': '#f5a623',
    'cam:focusDist': '#7ec2ff',
    'cam:aperture': '#e066ff',
  };

  const PROP_COLORS_LIGHT = {
    x: '#dc2626',
    y: '#16a34a',
    z: '#2563eb',
    anchorX: '#ea580c',
    anchorY: '#15803d',
    anchorZ: '#1d4ed8',
    scale: '#0891b2',
    scaleX: '#0891b2',
    scaleY: '#0e7490',
    scaleZ: '#1d4ed8',
    rotation: '#2563eb',
    rotX: '#dc2626',
    rotY: '#16a34a',
    rotZ: '#2563eb',
    opacity: '#7c3aed',
    volume: '#059669',
    'ext:depth': '#d97706',
    'cam:zoom': '#d97706',
    'cam:fov': '#d97706',
    'cam:focusDist': '#2563eb',
    'cam:aperture': '#9333ea',
  };

  const EXTRA_PALETTE = ['#ec4899', '#3b82f6', '#10b981', '#f97316', '#8b5cf6', '#06b6d4', '#eab308'];

  function colorForProp(prop, idx = 0, isLight = false) {
    const map = isLight ? PROP_COLORS_LIGHT : PROP_COLORS_DARK;
    if (map[prop]) return map[prop];
    let hash = idx;
    for (let i = 0; i < prop.length; i++) hash = (hash * 31 + prop.charCodeAt(i)) | 0;
    return EXTRA_PALETTE[Math.abs(hash) % EXTRA_PALETTE.length];
  }

  function nicePropLabel(prop) {
    const map = {
      x: 'Position X',
      y: 'Position Y',
      z: 'Position Z',
      anchorX: 'Anchor X',
      anchorY: 'Anchor Y',
      anchorZ: 'Anchor Z',
      scale: 'Scale',
      scaleX: 'Scale X',
      scaleY: 'Scale Y',
      scaleZ: 'Scale Z',
      rotation: 'Z Rotation',
      rotX: 'X Rotation',
      rotY: 'Y Rotation',
      rotZ: 'Z Rotation',
      opacity: 'Opacity',
      timeRemap: 'Time Remap',
      volume: 'Audio Wave',
      'ext:depth': 'Extrude Depth',
      'ext:bevelThickness': 'Bevel Depth',
    };
    if (map[prop]) return map[prop];
    if (prop.startsWith('txt:')) return `Text · ${prop.slice(4)}`;
    if (prop.startsWith('shp:')) return `Shape · ${prop.slice(4)}`;
    if (prop.startsWith('m3d:')) return `3D · ${prop.slice(4)}`;
    if (prop.startsWith('cam:')) return `Camera · ${prop.slice(4)}`;
    if (prop.startsWith('msk:')) return `Mask · ${prop.slice(4)}`;
    if (prop.startsWith('sld:')) return `Solid · ${prop.slice(4)}`;
    if (prop.startsWith('fx:')) {
      const parts = prop.split(':');
      const leaf = parts.slice(2).join(':').split('.').pop();
      return `FX · ${leaf}`;
    }
    return prop;
  }

  function niceStep(range, targetTicks = 5) {
    if (!isFinite(range) || range <= 1e-6) return 1;
    const rough = range / Math.max(2, targetTicks);
    const pow = Math.pow(10, Math.floor(Math.log10(rough)));
    const norm = rough / pow;
    const step = norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10;
    return step * pow;
  }

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  class ChiGraphEditor {
    constructor(studio) {
      this.tl = studio;
      this.open = false;
      this.mode = 'speed'; // Default to Speed Graph ('speed' | 'value')
      this.showRefGraph = false;
      this.hiddenSeries = new Set();
      this.customYMin = null;
      this.customYMax = null;
      this._dragYLock = null; // Locks Y-axis during active drag so curves never jump!
      this._liveReadout = '';
      this._mounted = false;
      this._lastGeom = null;
    }

    syncFlowFromSelection() {
      const tl = this.tl;
      const refs = tl.getSelectedKeyframeRefs ? tl.getSelectedKeyframeRefs() : [];
      if (refs.length > 0 && refs[0]?.kf) {
        const kf = refs[0].kf;
        if (kf.ease === 'hold') {
          tl.flowMode = 'hold';
          tl.flowBezier = [0, 0, 1, 1];
        } else if (kf.ease === 'linear') {
          tl.flowMode = 'linear';
          tl.flowBezier = [0, 0, 1, 1];
        } else {
          tl.flowMode = 'bezier';
          tl.flowBezier = getSegBezier(kf);
        }
      }
      if (typeof tl.syncFlowFromSelectedKeyframes === 'function') {
        try { tl.syncFlowFromSelectedKeyframes(); } catch {}
      }
    }

    ensureMounted() {
      if (this._mounted && document.getElementById('chi-ae-graph')) return document.getElementById('chi-ae-graph');
      const body = document.querySelector('#tl-dock .tl-body');
      if (!body) return null;

      let root = document.getElementById('chi-ae-graph');
      if (!root) {
        root = document.createElement('div');
        root.id = 'chi-ae-graph';
        root.className = 'chi-ae-graph';
        root.innerHTML = `
          <div class="chi-aeg-main">
            <div class="chi-aeg-sidebar" id="chi-aeg-sidebar"></div>
            <div class="chi-aeg-viewport" id="chi-aeg-viewport">
              <div class="chi-aeg-yaxis" id="chi-aeg-yaxis"></div>
              <div class="chi-aeg-scroll" id="chi-aeg-scroll">
                <div class="chi-aeg-stage" id="chi-aeg-stage">
                  <svg class="chi-aeg-svg" id="chi-aeg-svg"></svg>
                  <div class="chi-aeg-playhead" id="chi-aeg-playhead"></div>
                  <div class="chi-aeg-marquee" id="chi-aeg-marquee"></div>
                </div>
              </div>
            </div>
          </div>
          <div class="chi-aeg-bar">
            <div class="chi-aeg-bar-group">
              <button type="button" class="tl-btn chi-aeg-mode" data-aeg-mode="value" title="Value Graph">
                <i class="ph ph-chart-line"></i><span>Value</span>
              </button>
              <button type="button" class="tl-btn chi-aeg-mode active" data-aeg-mode="speed" title="Speed Graph">
                <i class="ph ph-wave-sine"></i><span>Speed</span>
              </button>
              <span class="tl-sep"></span>
              <button type="button" class="tl-btn icon" id="chi-aeg-ref-btn" title="Show Reference Value Graph">
                <i class="ph ph-graph"></i>
              </button>
              <button type="button" class="tl-btn chi-aeg-focus-btn" id="chi-aeg-focus" title="Focus Selected Keyframes (Zoom X & Y to Selection)">
                <svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M2.5 5.5V3.5a1 1 0 0 1 1-1h2M10.5 2.5h2a1 1 0 0 1 1 1v2M13.5 10.5v2a1 1 0 0 1-1 1h-2M5.5 13.5h-2a1 1 0 0 1-1-1v-2"/>
                  <path d="M8 5.2L10.8 8L8 10.8L5.2 8Z" fill="currentColor" stroke="none"/>
                </svg>
                <span>Focus</span>
              </button>
              <button type="button" class="tl-btn" id="chi-aeg-fit" title="Fit All Curves & Reset Zoom">
                <i class="ph ph-corners-out"></i><span>Fit</span>
              </button>
              <span class="tl-sep"></span>
              <div class="chi-aeg-kf-editor" id="chi-aeg-kf-editor" style="display:none;">
                <label class="chi-aeg-num" title="Selected Keyframe Time (click to type or drag to scrub)">
                  <span>T</span>
                  <input type="number" id="chi-aeg-kf-t" step="0.01" min="0">
                  <span class="u">s</span>
                </label>
                <label class="chi-aeg-num" title="Selected Keyframe Value (click to type or drag to scrub)">
                  <span>V</span>
                  <input type="number" id="chi-aeg-kf-v" step="1">
                </label>
                <span class="chi-aeg-ease-tag" id="chi-aeg-ease-tag"></span>
              </div>
              <span class="chi-aeg-readout" id="chi-aeg-readout"></span>
            </div>
            <div class="chi-aeg-bar-group">
              <button type="button" class="tl-btn icon chi-aeg-ease-btn" data-aeg-ease="linear" title="Linear (Ctrl+Click)">${miniEaseIcon('linear', 'linear')}</button>
              <button type="button" class="tl-btn icon chi-aeg-ease-btn" data-aeg-ease="autoBezier" title="Auto Bezier (Ctrl+Click)">${miniEaseIcon('autoBezier', 'autoBezier')}</button>
              <button type="button" class="tl-btn icon chi-aeg-ease-btn" data-aeg-ease="toggleHold" title="Toggle Hold Keyframe (Ctrl+Alt+H)">${miniEaseIcon('linear', 'hold')}</button>
              <button type="button" class="tl-btn icon chi-aeg-ease-btn" data-aeg-ease="easyEase" title="Easy Ease (F9)">${miniEaseIcon('bezier', 'bezier')}</button>
              <button type="button" class="tl-btn icon chi-aeg-ease-btn" data-aeg-ease="easeIn" title="Easy Ease In (Shift+F9)">${miniEaseIcon('bezier', 'linear')}</button>
              <button type="button" class="tl-btn icon chi-aeg-ease-btn" data-aeg-ease="easeOut" title="Easy Ease Out (Ctrl+Shift+F9)">${miniEaseIcon('linear', 'bezier')}</button>
            </div>
          </div>
        `;
        body.appendChild(root);
      }

      const gScroll = root.querySelector('#chi-aeg-scroll');
      const tScroll = document.getElementById('tl-tracks-scroll');
      if (gScroll) {
        gScroll.onscroll = () => {
          if (tScroll && Math.abs(tScroll.scrollLeft - gScroll.scrollLeft) > 1) {
            tScroll.scrollLeft = gScroll.scrollLeft;
          }
          this.tl.drawRuler();
          this.updatePlayhead();
        };
        gScroll.addEventListener('wheel', (e) => {
          if (e.altKey) {
            e.preventDefault();
            const rect = gScroll.getBoundingClientRect();
            const relX = Math.max(0, e.clientX - rect.left);
            const anchorSec = (gScroll.scrollLeft + relX) / Math.max(0.1, this.tl.pxPerSec);
            const factor = e.deltaY < 0 ? 1.18 : (1 / 1.18);
            this.tl.pxPerSec = clamp(+(this.tl.pxPerSec * factor).toFixed(2), 2, 480);
            const z = document.getElementById('tl-zoom-slider');
            if (z) z.value = clamp(this.tl.pxPerSec, 2, 240);
            this.render();
            const nextLeft = Math.max(0, anchorSec * this.tl.pxPerSec - relX);
            gScroll.scrollLeft = nextLeft;
            if (tScroll) tScroll.scrollLeft = nextLeft;
            this.tl.drawRuler();
            this.updatePlayhead();
          }
        }, { passive: false });
      }

      root.querySelectorAll('[data-aeg-mode]').forEach((btn) => {
        btn.onclick = (e) => {
          e.currentTarget.blur();
          this.mode = btn.dataset.aegMode;
          this.customYMin = null;
          this.customYMax = null;
          this._dragYLock = null;
          root.querySelectorAll('[data-aeg-mode]').forEach((b) => b.classList.toggle('active', b.dataset.aegMode === this.mode));
          this.render();
        };
      });

      const fitBtn = root.querySelector('#chi-aeg-fit');
      if (fitBtn) {
        fitBtn.onclick = (e) => {
          e.currentTarget.blur();
          this.customYMin = null;
          this.customYMax = null;
          this._dragYLock = null;
          this.tl.fitTimelineZoom();
          this.render();
        };
      }

      const refBtn = root.querySelector('#chi-aeg-ref-btn');
      if (refBtn) {
        refBtn.onclick = (e) => {
          e.currentTarget.blur();
          this.showRefGraph = !this.showRefGraph;
          refBtn.classList.toggle('active', this.showRefGraph);
          this.render();
        };
      }

      const focusBtn = root.querySelector('#chi-aeg-focus');
      if (focusBtn) {
        focusBtn.onclick = (e) => {
          e.currentTarget.blur();
          this.focusSelectedKeyframes();
        };
      }

      root.querySelectorAll('[data-aeg-ease]').forEach((btn) => {
        btn.onclick = (e) => {
          e.currentTarget.blur();
          const kind = btn.dataset.aegEase;
          const pro = window.ChiKeyframesPro?.instance;
          if (pro) {
            const refs = pro.getSelectedRefs();
            if (refs.length > 0) {
              const typeMap = {
                linear: 'linear',
                autoBezier: 'autoBezier',
                hold: 'toggleHold',
                toggleHold: 'toggleHold',
                easeInOut: 'easyEase',
                easyEase: 'easyEase',
                easeIn: 'easeIn',
                easeOut: 'easeOut',
              };
              pro.setKeyframeType(refs, typeMap[kind] || 'easyEase', { recordUndo: true });
              this.render();
              this.tl.refreshFlowGraphPanel?.();
              return;
            }
          }
          if (kind === 'linear') this.tl.applyCurveToSelectedKeyframes('linear', [0, 0, 1, 1], true);
          else if (kind === 'hold' || kind === 'toggleHold') this.tl.applyCurveToSelectedKeyframes('hold', [0, 0, 1, 1], true);
          else if (kind === 'easeIn') this.tl.applyCurveToSelectedKeyframes('bezier', [0.42, 0, 1, 1], true);
          else if (kind === 'easeOut') this.tl.applyCurveToSelectedKeyframes('bezier', [0, 0, 0.58, 1], true);
          else this.tl.applyCurveToSelectedKeyframes('bezier', [0.33, 0, 0.67, 1], true);
          this.render();
          this.tl.refreshFlowGraphPanel?.();
        };
      });

      // Live Keyframe Time & Value inputs in Graph Editor bottom bar!
      const inT = root.querySelector('#chi-aeg-kf-t');
      const inV = root.querySelector('#chi-aeg-kf-v');
      if (inT) {
        let pushedT = false;
        inT.onfocus = () => { pushedT = false; };
        inT.oninput = () => {
          const val = parseFloat(inT.value);
          if (Number.isNaN(val)) return;
          const refs = this.tl.getSelectedKeyframeRefs().filter((r) => typeof r.kf?.v === 'number');
          if (refs.length === 0) return;
          if (!pushedT) { this.tl.pushUndo(); pushedT = true; }
          const primary = refs[0];
          const delta = val - (primary.clip.start + primary.kf.t);
          for (const r of refs) {
            r.kf.t = +clamp(r.kf.t + delta, 0, r.clip.duration).toFixed(4);
            r.clip.keyframes?.[r.prop]?.sort((a, b) => a.t - b.t);
            if (r.prop === 'volume') this.tl.refreshAudioWaveRow?.(r.clip);
          }
          this.tl.requestCompRender();
          this.render(true);
        };
        inT.onkeydown = (e) => { if (e.key === 'Enter' || e.key === 'Escape') inT.blur(); };
        if (typeof this.tl.bindScrubbyNumber === 'function') this.tl.bindScrubbyNumber(inT);
      }
      if (inV) {
        let pushedV = false;
        inV.onfocus = () => { pushedV = false; };
        inV.oninput = () => {
          const val = parseFloat(inV.value);
          if (Number.isNaN(val)) return;
          const refs = this.tl.getSelectedKeyframeRefs().filter((r) => typeof r.kf?.v === 'number');
          if (refs.length === 0) return;
          if (!pushedV) { this.tl.pushUndo(); pushedV = true; }
          const primary = refs[0];
          const delta = val - primary.kf.v;
          for (const r of refs) {
            r.kf.v = +(r.kf.v + delta).toFixed(3);
            if (r.prop === 'volume') this.tl.refreshAudioWaveRow?.(r.clip);
          }
          this.tl.requestCompRender();
          this.render(true);
        };
        inV.onkeydown = (e) => { if (e.key === 'Enter' || e.key === 'Escape') inV.blur(); };
        if (typeof this.tl.bindScrubbyNumber === 'function') this.tl.bindScrubbyNumber(inV);
      }

      this._mounted = true;
      return root;
    }

    syncKfEditorBar() {
      const root = document.getElementById('chi-ae-graph');
      if (!root) return;
      const box = root.querySelector('#chi-aeg-kf-editor');
      const inT = root.querySelector('#chi-aeg-kf-t');
      const inV = root.querySelector('#chi-aeg-kf-v');
      const tag = root.querySelector('#chi-aeg-ease-tag');
      const ro = root.querySelector('#chi-aeg-readout');

      const refs = this.tl.getSelectedKeyframeRefs().filter((r) => typeof r.kf?.v === 'number' && isFinite(r.kf.v));
      if (refs.length > 0 && box && inT && inV) {
        box.style.display = 'inline-flex';
        const r = refs[0];
        const absT = r.clip.start + r.kf.t;
        if (document.activeElement !== inT) inT.value = absT.toFixed(2);
        if (document.activeElement !== inV) inV.value = Number.isInteger(r.kf.v) ? String(r.kf.v) : r.kf.v.toFixed(1);
        if (tag) {
          const pro = window.ChiKeyframesPro;
          const list = r.clip.keyframes?.[r.prop] || [];
          const idx = list.indexOf(r.kf);
          const easeName = pro?.getKeyframeVisualSpec
            ? pro.getKeyframeVisualSpec(list, idx).shortLabel
            : (r.kf.ease === 'hold' ? 'Hold' : (r.kf.ease === 'linear' ? 'Linear' : 'Bezier'));
          tag.textContent = refs.length > 1 ? `${refs.length} KFs · ${easeName}` : easeName;
        }
      } else if (box) {
        box.style.display = 'none';
      }

      if (ro) {
        ro.textContent = this._liveReadout || '';
      }
    }

    focusSelectedKeyframes() {
      const tl = this.tl;
      const scrollEl = document.getElementById('chi-aeg-scroll');
      const tScroll = document.getElementById('tl-tracks-scroll');
      const visibleSeries = this.collectSeries().filter((s) => !this.hiddenSeries.has(s.key));
      if (!scrollEl || visibleSeries.length === 0) return false;

      let refs = tl.getSelectedKeyframeRefs().filter((r) => typeof r.kf?.v === 'number' && isFinite(r.kf.v));

      // If only 1 keyframe is selected, expand to its adjacent segment(s) so user sees its full curve & handles!
      if (refs.length === 1) {
        const r0 = refs[0];
        const list = r0.clip.keyframes?.[r0.prop] || [];
        const i = list.indexOf(r0.kf);
        const expanded = [];
        if (i > 0) expanded.push({ clip: r0.clip, prop: r0.prop, kf: list[i - 1], idx: i - 1 });
        expanded.push(r0);
        if (i >= 0 && i < list.length - 1) expanded.push({ clip: r0.clip, prop: r0.prop, kf: list[i + 1], idx: i + 1 });
        refs = expanded;
      }

      if (refs.length < 2) {
        const first2 = visibleSeries.find((s) => s.kfs.length >= 2);
        if (first2) {
          refs = [
            { clip: first2.clip, prop: first2.prop, kf: first2.kfs[0], idx: 0 },
            { clip: first2.clip, prop: first2.prop, kf: first2.kfs[1], idx: 1 },
          ];
        } else {
          refs = visibleSeries.flatMap((s) => s.kfs.map((kf, idx) => ({ clip: s.clip, prop: s.prop, kf, idx })));
        }
      }
      if (refs.length === 0) return false;

      const times = refs.map((r) => r.clip.start + r.kf.t);
      let minT = Math.min(...times);
      let maxT = Math.max(...times);
      if (maxT - minT < 0.06) {
        minT = Math.max(0, minT - 0.5);
        maxT = minT + 1.0;
      }

      const vpW = Math.max(260, scrollEl.clientWidth - 48);
      const tSpan = Math.max(0.06, maxT - minT);
      const targetPx = clamp(Math.round((vpW * 0.70) / tSpan), 18, 720);
      tl.pxPerSec = targetPx;
      const zSlider = document.getElementById('tl-zoom-slider');
      if (zSlider) zSlider.value = clamp(targetPx, 15, 240);

      // Identify which visible series match the focused refs (supporting both 1D props and combined spatial 'pos')
      const refPropKeys = new Set();
      for (const r of refs) {
        refPropKeys.add(`${r.clip.id}|${r.prop}`);
        if (r.prop === 'x' || r.prop === 'y' || r.prop === 'z') refPropKeys.add(`${r.clip.id}|pos`);
      }
      const matchedSeries = visibleSeries.filter((s) => refPropKeys.has(s.key));
      const targetSeries = matchedSeries.length > 0 ? matchedSeries : visibleSeries;

      const epsT = 0.02;
      const collectSegmentsInRange = (strict) => {
        const segs = [];
        for (const s of targetSeries) {
          for (let i = 0; i < s.kfs.length - 1; i++) {
            const a = s.kfs[i], b = s.kfs[i + 1];
            const tA = s.clip.start + a.t;
            const tB = s.clip.start + b.t;
            const match = strict
              ? (tA >= minT - epsT && tB <= maxT + epsT)
              : (tB > minT + epsT && tA < maxT - epsT);
            if (match) segs.push({ s, a, b });
          }
        }
        return segs;
      };
      let focusedSegs = collectSegmentsInRange(true);
      if (focusedSegs.length === 0) focusedSegs = collectSegmentsInRange(false);

      if (this.mode === 'value') {
        let minV = Infinity;
        let maxV = -Infinity;
        for (const r of refs) {
          if (typeof r.kf?.v === 'number' && isFinite(r.kf.v)) {
            minV = Math.min(minV, r.kf.v);
            maxV = Math.max(maxV, r.kf.v);
          }
        }
        // Sample curves along focused segments so bezier overshoots are framed cleanly!
        for (const { a, b } of focusedSegs) {
          minV = Math.min(minV, a.v, b.v);
          maxV = Math.max(maxV, a.v, b.v);
          for (let j = 1; j < 24; j++) {
            const v = a.v + (b.v - a.v) * segEaseFraction(j / 24, a);
            if (isFinite(v)) {
              minV = Math.min(minV, v);
              maxV = Math.max(maxV, v);
            }
          }
        }
        if (!isFinite(minV) || !isFinite(maxV)) { minV = 0; maxV = 100; }
        const vSpan = Math.abs(maxV - minV) < 1e-3 ? Math.max(10, Math.abs(minV) * 0.25) : (maxV - minV);
        this.customYMin = minV - vSpan * 0.22;
        this.customYMax = maxV + vSpan * 0.22;
      } else {
        // Speed Graph: smartly zoom Y to the exact speed range of the selected segment(s)!
        let minSp = 0;
        let maxSp = 0;
        let sampled = false;
        for (const { s, a, b } of focusedSegs) {
          sampled = true;
          for (let j = 0; j <= 48; j++) {
            const { sp } = this.sampleSegmentSpeedAtParam(a, b, j / 48, s.isSpatial);
            if (isFinite(sp)) {
              if (sp > maxSp) maxSp = sp;
              if (sp < minSp) minSp = sp;
            }
          }
        }
        if (!sampled || (Math.abs(maxSp - minSp) < 1e-2)) {
          this.customYMin = 0;
          this.customYMax = Math.max(10, maxSp * 1.25 || 100);
        } else {
          const spSpan = Math.max(10, maxSp - minSp);
          this.customYMax = maxSp > 0 ? (maxSp + spSpan * 0.24) : Math.max(10, spSpan * 0.15);
          this.customYMin = minSp < -1e-2 ? (minSp - spSpan * 0.22) : 0;
        }
      }

      this._dragYLock = null;
      this.render();
      const midT = (minT + maxT) * 0.5;
      const targetScroll = Math.max(0, Math.round(midT * tl.pxPerSec - scrollEl.clientWidth * 0.5));
      scrollEl.scrollLeft = targetScroll;
      if (tScroll) tScroll.scrollLeft = targetScroll;
      tl.drawRuler();
      this.updatePlayhead();
      tl.updatePlayheadVisuals();
      return true;
    }

    toggle(forceState) {
      const next = typeof forceState === 'boolean' ? forceState : !this.open;
      this.open = next;
      const root = this.ensureMounted();
      const tracksScroll = document.getElementById('tl-tracks-scroll');
      const btn = document.getElementById('tl-act-graph');
      if (root) root.classList.toggle('open', this.open);
      if (tracksScroll) tracksScroll.style.display = this.open ? 'none' : '';
      if (btn) btn.classList.toggle('active', this.open);

      if (this.open) {
        const gScroll = root?.querySelector('#chi-aeg-scroll');
        if (gScroll && tracksScroll) gScroll.scrollLeft = tracksScroll.scrollLeft;
        this.render();
      } else {
        this.tl.renderTracks();
      }
      this.tl.drawRuler();
      this.tl.updatePlayheadVisuals();
    }

    collectSeries() {
      const tl = this.tl;
      const isLight = document.body.dataset.chiTheme === 'white';
      const series = [];
      let idx = 0;

      const selectedClips = tl.clips.filter((c) => tl.selectedClipIds.has(c.id));
      const candidateClips = selectedClips.length > 0 ? selectedClips : tl.clips;

      const addClipAnimated = (clip) => {
        if (!clip || !clip.keyframes) return;
        tl.ensureKeyframeIds(clip);
        const posAxes = clip.is3D ? ['x', 'y', 'z'] : ['x', 'y'];
        const combinePosInSpeed = this.mode === 'speed' && !clip.separatePosition && posAxes.some((ax) => Array.isArray(clip.keyframes[ax]) && clip.keyframes[ax].length > 0);
        if (combinePosInSpeed) {
          // True AE Speed Graph: combine Position [X, Y(, Z)] into ONE spatial velocity magnitude curve!
          const times = [];
          for (const ax of posAxes) {
            for (const k of (clip.keyframes[ax] || [])) {
              if (!times.some((t) => Math.abs(t - k.t) < 0.015)) times.push(k.t);
            }
          }
          times.sort((a, b) => a - b);
          if (times.length > 0) {
            const evalAxisAt = (ax, t) => {
              const list = clip.keyframes[ax] || [];
              const base = tl.getPropBaseValue ? tl.getPropBaseValue(clip, ax) : (clip.transform?.[ax] ?? 0);
              if (list.length === 0) return Number(base) || 0;
              if (t <= list[0].t) return list[0].v;
              if (t >= list[list.length - 1].t) return list[list.length - 1].v;
              for (let i = 0; i < list.length - 1; i++) {
                if (t >= list[i].t && t <= list[i + 1].t) {
                  const span = Math.max(1e-5, list[i + 1].t - list[i].t);
                  return list[i].v + (list[i + 1].v - list[i].v) * segEaseFraction((t - list[i].t) / span, list[i]);
                }
              }
              return list[list.length - 1].v;
            };
            const combKfs = times.map((t) => {
              const axisKfs = [];
              const tokens = [];
              let rep = null;
              for (const ax of posAxes) {
                const m = (clip.keyframes[ax] || []).find((k) => Math.abs(k.t - t) < 0.015);
                if (m) {
                  axisKfs.push({ prop: ax, kf: m });
                  tokens.push(`${clip.id}|${ax}|${m.id}`);
                  if (!rep) rep = m;
                }
              }
              const vec = posAxes.map((ax) => evalAxisAt(ax, t));
              return {
                id: rep?.id || `pos_${t.toFixed(3)}`,
                t,
                v: vec[0] ?? 0,
                vec,
                ease: rep?.ease || 'bezier',
                kfType: rep?.kfType,
                inType: rep?.inType,
                outType: rep?.outType,
                roving: Boolean(rep?.roving),
                continuous: rep?.continuous,
                bezier: rep?.bezier ? [...rep.bezier] : getSegBezier(rep),
                primaryKf: rep,
                primaryProp: axisKfs[0]?.prop || 'x',
                axisKfs,
                tokens,
              };
            });
            series.push({
              key: `${clip.id}|pos`,
              clip,
              prop: 'pos',
              isSpatial: true,
              axes: posAxes,
              label: 'Position',
              color: isLight ? '#dc2626' : '#ff5252',
              kfs: combKfs,
            });
          }
        }
        for (const [prop, list] of Object.entries(clip.keyframes)) {
          if (combinePosInSpeed && posAxes.includes(prop)) continue;
          if (!Array.isArray(list) || list.length === 0) continue;
          const numericKfs = list.filter((k) => typeof k.v === 'number' && isFinite(k.v));
          if (numericKfs.length === 0) continue;
          series.push({
            key: `${clip.id}|${prop}`,
            clip,
            prop,
            isSpatial: false,
            label: nicePropLabel(prop),
            color: colorForProp(prop, idx++, isLight),
            kfs: list,
          });
        }
      };

      for (const c of candidateClips) addClipAnimated(c);
      if (series.length === 0 && selectedClips.length > 0) {
        for (const c of tl.clips) addClipAnimated(c);
      }

      return series;
    }

    sampleSeriesValue(s, tGlobal) {
      const kfs = s.kfs;
      if (!kfs || kfs.length === 0) return 0;
      const localT = tGlobal - s.clip.start;
      if (localT <= kfs[0].t) return kfs[0].v;
      if (localT >= kfs[kfs.length - 1].t) return kfs[kfs.length - 1].v;
      for (let i = 0; i < kfs.length - 1; i++) {
        const a = kfs[i], b = kfs[i + 1];
        if (localT >= a.t && localT <= b.t) {
          const span = Math.max(1e-5, b.t - a.t);
          const frac = clamp((localT - a.t) / span, 0, 1);
          const e = segEaseFraction(frac, a);
          return a.v + (b.v - a.v) * e;
        }
      }
      return kfs[kfs.length - 1].v;
    }

    sampleSegmentSpeedAtParam(a, b, u, isSpatial = false) {
      if (a.ease === 'hold') return { x: u, sp: 0 };
      const dt = Math.max(1e-4, b.t - a.t);
      let signedDelta;
      if (isSpatial && Array.isArray(a.vec) && Array.isArray(b.vec)) {
        let sumSq = 0;
        for (let i = 0; i < Math.max(a.vec.length, b.vec.length); i++) {
          const d = (b.vec[i] ?? 0) - (a.vec[i] ?? 0);
          sumSq += d * d;
        }
        signedDelta = Math.sqrt(sumSq); // Spatial speed magnitude is always >= 0 (AE rule!)
      } else {
        signedDelta = (b.v ?? 0) - (a.v ?? 0); // Signed velocity for 1D properties (positive up, negative down!)
      }
      if (Math.abs(signedDelta) < 1e-6) return { x: u, sp: 0 };
      const avg = signedDelta / dt;
      if (a.ease === 'linear') return { x: u, sp: avg };
      const [x1, y1, x2, y2] = getSegBezier(a);
      const t = clamp(u, 0, 1);
      const mt = 1 - t;
      const x = 3 * mt * mt * t * x1 + 3 * mt * t * t * x2 + t * t * t;
      const dx = 3 * mt * mt * x1 + 6 * mt * t * (x2 - x1) + 3 * t * t * (1 - x2);
      const dy = 3 * mt * mt * y1 + 6 * mt * t * (y2 - y1) + 3 * t * t * (1 - y2);
      const safeDx = Math.max(0.015, dx);
      const slope = clamp(dy / safeDx, -18, 18);
      const sp = isSpatial ? Math.abs(avg * slope) : (avg * slope);
      return { x: clamp(x, 0, 1), sp };
    }

    sampleSeriesSpeed(s, tGlobal) {
      const kfs = s.kfs;
      if (!kfs || kfs.length < 2) return 0;
      const localT = tGlobal - s.clip.start;
      if (localT < kfs[0].t || localT > kfs[kfs.length - 1].t) return 0;
      for (let i = 0; i < kfs.length - 1; i++) {
        const a = kfs[i], b = kfs[i + 1];
        if (localT >= a.t && localT <= b.t) {
          const span = Math.max(1e-5, b.t - a.t);
          return this.sampleSegmentSpeed(a, b, clamp((localT - a.t) / span, 0, 1), s.isSpatial);
        }
      }
      return 0;
    }

    sampleSegmentSpeed(a, b, frac, isSpatial = false) {
      if (a.ease === 'hold') return 0;
      const dt = Math.max(1e-4, b.t - a.t);
      const signedDelta = (isSpatial && Array.isArray(a.vec) && Array.isArray(b.vec))
        ? Math.hypot(...a.vec.map((v, i) => (b.vec[i] ?? 0) - v))
        : ((b.v ?? 0) - (a.v ?? 0));
      if (Math.abs(signedDelta) < 1e-6) return 0;
      const avg = signedDelta / dt;
      if (a.ease === 'linear') return avg;
      const [x1, y1, x2, y2] = getSegBezier(a);
      if (frac <= 0.0005) {
        const sl = clamp(y1 / Math.max(0.015, x1), -18, 18);
        return isSpatial ? Math.abs(avg * sl) : (avg * sl);
      }
      if (frac >= 0.9995) {
        const sl = clamp((1 - y2) / Math.max(0.015, 1 - x2), -18, 18);
        return isSpatial ? Math.abs(avg * sl) : (avg * sl);
      }
      const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
      const sampleX = (u) => ((ax * u + bx) * u + cx) * u;
      let lo = 0, hi = 1, u = clamp(frac, 0, 1);
      for (let i = 0; i < 16; i++) {
        const sx = sampleX(u);
        if (Math.abs(sx - frac) < 1e-5) break;
        if (sx < frac) lo = u; else hi = u;
        u = 0.5 * (lo + hi);
      }
      return this.sampleSegmentSpeedAtParam(a, b, u, isSpatial).sp;
    }

    updatePlayhead() {
      if (!this.open) return;
      const ph = document.getElementById('chi-aeg-playhead');
      if (ph) ph.style.left = `${this.tl.playhead * this.tl.pxPerSec}px`;
    }

    render(preserveFocus = false) {
      if (!this.open) return;
      const root = this.ensureMounted();
      if (!root) return;

      const tl = this.tl;
      const theme = document.body.dataset.chiTheme || 'dark';
      const isLight = theme === 'white';
      const isGray = theme === 'gray';

      const gridColor = isLight ? '#e4e8f0' : (isGray ? '#2e333c' : '#181818');
      const gridZero = isLight ? '#aeb7c7' : (isGray ? '#4c5463' : '#303030');
      const vGridColor = isLight ? '#edf0f5' : (isGray ? '#292d35' : '#141414');
      const handleCol = isLight ? '#d97706' : '#f0c84b';
      const nodeStroke = isLight ? '#ffffff' : '#0a0a0a';
      const nodeSelStroke = isLight ? '#111827' : '#ffffff';

      const sidebar = root.querySelector('#chi-aeg-sidebar');
      const yAxisEl = root.querySelector('#chi-aeg-yaxis');
      const scrollEl = root.querySelector('#chi-aeg-scroll');
      const stageEl = root.querySelector('#chi-aeg-stage');
      const svg = root.querySelector('#chi-aeg-svg');

      const allSeries = this.collectSeries();
      const visibleSeries = allSeries.filter((s) => !this.hiddenSeries.has(s.key));

      if (allSeries.length === 0) {
        const sel = tl.getPrimarySelectedClip() || tl.clips[0] || null;
        sidebar.innerHTML = `
          <div class="chi-aeg-empty-side">
            ${sel ? `
              <div style="display:flex; flex-direction:column; gap:5px;">
                <button type="button" class="tl-btn" data-quick-key="pos" style="justify-content:flex-start;">+ Key Position</button>
                <button type="button" class="tl-btn" data-quick-key="scale" style="justify-content:flex-start;">+ Key Scale</button>
                <button type="button" class="tl-btn" data-quick-key="rotation" style="justify-content:flex-start;">+ Key Rotation</button>
                <button type="button" class="tl-btn" data-quick-key="opacity" style="justify-content:flex-start;">+ Key Opacity</button>
              </div>
            ` : ''}
          </div>
        `;
        if (sel) {
          sidebar.querySelectorAll('[data-quick-key]').forEach((b) => {
            b.onclick = () => {
              tl.toggleStopwatch(sel, b.dataset.quickKey);
              this.render();
            };
          });
        }
      } else {
        sidebar.innerHTML = allSeries.map((s) => {
          const isVis = !this.hiddenSeries.has(s.key);
          const dispVal = this.mode === 'speed'
            ? `${Math.round(this.sampleSeriesSpeed(s, tl.playhead))}/s`
            : (() => { const v = this.sampleSeriesValue(s, tl.playhead); return Number.isInteger(v) ? String(v) : v.toFixed(1); })();
          return `
            <div class="chi-aeg-prop-row ${isVis ? 'active' : 'muted'}" data-series-key="${esc(s.key)}">
              <span class="chi-aeg-line-ic" style="background:${s.color};"></span>
              <div class="chi-aeg-prop-info">
                <div class="chi-aeg-prop-name" title="${esc(s.clip.name)} · ${esc(s.label)}">${esc(s.label)}</div>
                <div class="chi-aeg-prop-clip">${esc(s.clip.name)} · ${s.kfs.length} kf</div>
              </div>
              <span class="chi-aeg-prop-val">${dispVal}</span>
            </div>
          `;
        }).join('');

        sidebar.querySelectorAll('.chi-aeg-prop-row').forEach((row) => {
          row.onclick = () => {
            const k = row.dataset.seriesKey;
            if (this.hiddenSeries.has(k)) this.hiddenSeries.delete(k);
            else this.hiddenSeries.add(k);
            this.render();
          };
        });
      }

      const padSec = Math.max(12, Math.ceil(260 / Math.max(2, tl.pxPerSec)));
      const laneW = Math.max(1400, Math.ceil((tl.comp.duration + padSec) * tl.pxPerSec));
      const rect = scrollEl.getBoundingClientRect();
      const stageH = Math.max(150, Math.floor((rect.height || 210) - 2));
      const padTop = 22;
      const padBot = 22;
      const plotH = Math.max(60, stageH - padTop - padBot);

      stageEl.style.width = `${laneW}px`;
      stageEl.style.height = `${stageH}px`;
      svg.setAttribute('width', String(laneW));
      svg.setAttribute('height', String(stageH));
      svg.setAttribute('viewBox', `0 0 ${laneW} ${stageH}`);

      let yMin = Infinity;
      let yMax = -Infinity;

      if (this._dragYLock) {
        yMin = this._dragYLock.yMin;
        yMax = this._dragYLock.yMax;
      } else if (this.customYMin !== null && this.customYMax !== null) {
        yMin = this.customYMin;
        yMax = this.customYMax;
      } else if (this.mode === 'value') {
        for (const s of visibleSeries) {
          for (const k of s.kfs) {
            yMin = Math.min(yMin, k.v);
            yMax = Math.max(yMax, k.v);
          }
          for (let i = 0; i < s.kfs.length - 1; i++) {
            const a = s.kfs[i], b = s.kfs[i + 1];
            for (let j = 1; j < 12; j++) {
              const f = j / 12;
              const v = a.v + (b.v - a.v) * segEaseFraction(f, a);
              yMin = Math.min(yMin, v);
              yMax = Math.max(yMax, v);
            }
          }
        }
        if (!isFinite(yMin) || !isFinite(yMax)) { yMin = 0; yMax = 100; }
        if (Math.abs(yMax - yMin) < 1e-3) {
          const pad = Math.max(10, Math.abs(yMin) * 0.25);
          yMin -= pad;
          yMax += pad;
        } else {
          const span = yMax - yMin;
          yMin -= span * 0.18;
          yMax += span * 0.18;
        }
      } else {
        yMin = 0;
        yMax = 10;
        for (const s of visibleSeries) {
          for (let i = 0; i < s.kfs.length - 1; i++) {
            const a = s.kfs[i], b = s.kfs[i + 1];
            const dt = Math.max(1e-4, b.t - a.t);
            const delta = (s.isSpatial && Array.isArray(a.vec) && Array.isArray(b.vec))
              ? Math.hypot(...a.vec.map((v, k) => (b.vec[k] ?? 0) - v))
              : ((b.v ?? 0) - (a.v ?? 0));
            const avg = delta / dt;
            if (isFinite(avg)) {
              if (avg >= 0) yMax = Math.max(yMax, avg * 1.35);
              else yMin = Math.min(yMin, avg * 1.35);
            }
            for (let j = 0; j <= 40; j++) {
              const { sp } = this.sampleSegmentSpeedAtParam(a, b, j / 40, s.isSpatial);
              if (isFinite(sp)) {
                if (sp > yMax) yMax = sp;
                if (sp < yMin) yMin = sp;
              }
            }
          }
        }
        const spanPos = Math.max(10, yMax);
        yMax = spanPos * 1.22;
        if (yMin < -1) yMin = yMin * 1.22;
        else yMin = 0;
      }

      const toX = (sec) => sec * tl.pxPerSec;
      const toY = (val) => padTop + (1 - (val - yMin) / Math.max(1e-6, yMax - yMin)) * plotH;
      const fromY = (py) => yMin + (1 - (py - padTop) / plotH) * (yMax - yMin);
      this._lastGeom = { toX, toY, fromY, yMin, yMax, padTop, plotH };

      const stepY = niceStep(yMax - yMin, Math.max(3, Math.floor(plotH / 34)));
      const firstTick = Math.ceil(yMin / stepY) * stepY;
      let gridHtml = '';
      let axisHtml = '';

      for (let v = firstTick; v <= yMax + stepY * 0.01; v += stepY) {
        const y = toY(v);
        if (y < 4 || y > stageH - 4) continue;
        const isZero = Math.abs(v) < stepY * 1e-4;
        gridHtml += `<line x1="0" y1="${y.toFixed(1)}" x2="${laneW}" y2="${y.toFixed(1)}" stroke="${isZero ? gridZero : gridColor}" stroke-width="${isZero ? 1.2 : 1}"/>`;
        const lbl = Math.abs(v) >= 1000 ? `${(v / 1000).toFixed(1)}k` : (Math.abs(stepY) < 1 ? v.toFixed(1) : String(Math.round(v)));
        axisHtml += `<div class="chi-aeg-ytick" style="top:${y.toFixed(1)}px;">${lbl}${this.mode === 'speed' ? '/s' : ''}</div>`;
      }
      yAxisEl.innerHTML = axisHtml;

      const secStep = tl.pxPerSec < 35 ? 2 : (tl.pxPerSec > 200 ? 0.5 : 1);
      for (let sec = 0; sec <= tl.comp.duration + 6; sec = +(sec + secStep).toFixed(3)) {
        const x = toX(sec);
        gridHtml += `<line x1="${x.toFixed(1)}" y1="0" x2="${x.toFixed(1)}" y2="${stageH}" stroke="${vGridColor}" stroke-width="1"/>`;
      }

      let curvesHtml = '';
      let handlesHtml = '';
      let nodesHtml = '';

      for (const s of visibleSeries) {
        const kfs = s.kfs;
        if (kfs.length === 0) continue;

        if (this.mode === 'value') {
          const firstX = toX(s.clip.start + kfs[0].t);
          const firstY = toY(kfs[0].v);
          const lastX = toX(s.clip.start + kfs[kfs.length - 1].t);
          const lastY = toY(kfs[kfs.length - 1].v);
          curvesHtml += `<line x1="0" y1="${firstY.toFixed(1)}" x2="${firstX.toFixed(1)}" y2="${firstY.toFixed(1)}" stroke="${s.color}" stroke-opacity="0.32" stroke-dasharray="3 3" stroke-width="1.3"/>`;
          curvesHtml += `<line x1="${lastX.toFixed(1)}" y1="${lastY.toFixed(1)}" x2="${laneW}" y2="${lastY.toFixed(1)}" stroke="${s.color}" stroke-opacity="0.32" stroke-dasharray="3 3" stroke-width="1.3"/>`;

          for (let i = 0; i < kfs.length - 1; i++) {
            const a = kfs[i], b = kfs[i + 1];
            const ax = toX(s.clip.start + a.t);
            const bx = toX(s.clip.start + b.t);
            const ay = toY(a.v);
            const by = toY(b.v);
            const tokA = `${s.clip.id}|${s.prop}|${a.id}`;
            const tokB = `${s.clip.id}|${s.prop}|${b.id}`;
            let segD = '';

            if (a.ease === 'hold' || a.outType === 'hold') {
              segD = `M ${ax.toFixed(1)} ${ay.toFixed(1)} L ${bx.toFixed(1)} ${ay.toFixed(1)} L ${bx.toFixed(1)} ${by.toFixed(1)}`;
            } else if (a.ease === 'linear') {
              segD = `M ${ax.toFixed(1)} ${ay.toFixed(1)} L ${bx.toFixed(1)} ${by.toFixed(1)}`;
            } else {
              const pts = [];
              const N = 36;
              for (let j = 0; j <= N; j++) {
                const f = j / N;
                const px = ax + (bx - ax) * f;
                const py = toY(a.v + (b.v - a.v) * segEaseFraction(f, a));
                pts.push(`${j === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${py.toFixed(1)}`);
              }
              segD = pts.join(' ');
            }
            // Wide transparent hit path so clicking a curve selects its keyframes & reveals Bézier handles!
            curvesHtml += `<path class="chi-aeg-seg-hit" d="${segD}" fill="none" stroke="transparent" stroke-width="12" style="cursor:pointer;" data-seg-toka="${esc(tokA)}" data-seg-tokb="${esc(tokB)}"/>`;
            curvesHtml += `<path d="${segD}" fill="none" stroke="${s.color}" stroke-width="2.2" pointer-events="none"/>`;

            const showOut = tl.selectedKeyframes.has(tokA) || tl.selectedKeyframes.has(tokB);
            if (showOut && a.ease !== 'hold' && a.outType !== 'hold') {
              const [x1, y1, x2, y2] = getSegBezier(a);
              const hx1 = ax + (bx - ax) * x1;
              const hy1 = toY(a.v + (b.v - a.v) * y1);
              const hx2 = ax + (bx - ax) * x2;
              const hy2 = toY(a.v + (b.v - a.v) * y2);
              handlesHtml += `
                <line x1="${ax.toFixed(1)}" y1="${ay.toFixed(1)}" x2="${hx1.toFixed(1)}" y2="${hy1.toFixed(1)}" stroke="${handleCol}" stroke-width="1.4" opacity="0.92" pointer-events="none"/>
                <g class="chi-aeg-handle" data-h-clip="${esc(s.clip.id)}" data-h-prop="${esc(s.prop)}" data-h-kfid="${esc(a.id)}" data-h-end="out">
                  <circle cx="${hx1.toFixed(1)}" cy="${hy1.toFixed(1)}" r="11" fill="transparent"/>
                  <circle cx="${hx1.toFixed(1)}" cy="${hy1.toFixed(1)}" r="4.8" fill="${handleCol}" stroke="${nodeStroke}" stroke-width="1.4"/>
                </g>
                <line x1="${bx.toFixed(1)}" y1="${by.toFixed(1)}" x2="${hx2.toFixed(1)}" y2="${hy2.toFixed(1)}" stroke="${handleCol}" stroke-width="1.4" opacity="0.92" pointer-events="none"/>
                <g class="chi-aeg-handle" data-h-clip="${esc(s.clip.id)}" data-h-prop="${esc(s.prop)}" data-h-kfid="${esc(a.id)}" data-h-end="in">
                  <circle cx="${hx2.toFixed(1)}" cy="${hy2.toFixed(1)}" r="11" fill="transparent"/>
                  <circle cx="${hx2.toFixed(1)}" cy="${hy2.toFixed(1)}" r="4.8" fill="${handleCol}" stroke="${nodeStroke}" stroke-width="1.4"/>
                </g>
              `;
            }
          }

          for (let i = 0; i < kfs.length; i++) {
            const k = kfs[i];
            const tok = `${s.clip.id}|${s.prop}|${k.id}`;
            const isSel = tl.selectedKeyframes.has(tok);
            const kx = toX(s.clip.start + k.t);
            const ky = toY(k.v);
            const nodeShape = renderGraphNodeShape(kfs, i, kx, ky, isSel ? handleCol : s.color, isSel ? nodeSelStroke : nodeStroke);
            nodesHtml += `
              <g class="chi-aeg-node ${isSel ? 'selected' : ''}" data-kx="${kx.toFixed(1)}" data-ky="${ky.toFixed(1)}"
                 data-kf-token="${esc(tok)}" data-kf-clip="${esc(s.clip.id)}" data-kf-prop="${esc(s.prop)}" data-kf-id="${esc(k.id)}">
                <circle cx="${kx.toFixed(1)}" cy="${ky.toFixed(1)}" r="14" fill="transparent"/>
                ${nodeShape}
              </g>
            `;
          }
        } else {
          const baseY = toY(0);
          // Optional faint Reference Value Graph behind Speed Graph (exact AE Show Reference Graph option)
          if (this.showRefGraph && kfs.length >= 2) {
            let rvMin = Infinity, rvMax = -Infinity;
            for (const k of kfs) { rvMin = Math.min(rvMin, k.v); rvMax = Math.max(rvMax, k.v); }
            const rvSpan = Math.max(1e-4, rvMax - rvMin);
            const toRefY = (v) => padTop + (1 - (v - rvMin) / rvSpan) * plotH;
            const refPts = [];
            for (let i = 0; i < kfs.length - 1; i++) {
              const a = kfs[i], b = kfs[i + 1];
              const ax = toX(s.clip.start + a.t), bx = toX(s.clip.start + b.t);
              for (let j = 0; j <= 20; j++) {
                const f = j / 20;
                const rx = ax + (bx - ax) * f;
                const ry = toRefY(a.v + (b.v - a.v) * segEaseFraction(f, a));
                refPts.push(`${(i === 0 && j === 0) ? 'M' : 'L'} ${rx.toFixed(1)} ${ry.toFixed(1)}`);
              }
            }
            if (refPts.length > 1) {
              curvesHtml += `<path d="${refPts.join(' ')}" fill="none" stroke="${s.color}" stroke-opacity="0.28" stroke-dasharray="4 3" stroke-width="1.3" pointer-events="none"/>`;
            }
          }
          for (let i = 0; i < kfs.length - 1; i++) {
            const a = kfs[i], b = kfs[i + 1];
            const ax = toX(s.clip.start + a.t);
            const bx = toX(s.clip.start + b.t);
            const toksA = s.isSpatial && a.tokens?.length ? a.tokens : [`${s.clip.id}|${s.prop}|${a.id}`];
            const toksB = s.isSpatial && b.tokens?.length ? b.tokens : [`${s.clip.id}|${s.prop}|${b.id}`];
            const N = 72;
            const pts = [];
            for (let j = 0; j <= N; j++) {
              const u = j / N;
              const { x, sp } = this.sampleSegmentSpeedAtParam(a, b, u, s.isSpatial);
              const px = ax + (bx - ax) * x;
              const py = clamp(toY(sp), 4, stageH - 4);
              pts.push(`${j === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${py.toFixed(1)}`);
            }
            const areaD = `${pts.join(' ')} L ${bx.toFixed(1)} ${baseY.toFixed(1)} L ${ax.toFixed(1)} ${baseY.toFixed(1)} Z`;
            curvesHtml += `<path d="${areaD}" fill="${s.color}" fill-opacity="${isLight ? '0.16' : '0.12'}" pointer-events="none"/>`;
            curvesHtml += `<path class="chi-aeg-seg-hit" d="${pts.join(' ')}" fill="none" stroke="transparent" stroke-width="12" style="cursor:pointer;" data-seg-toka="${esc(toksA.join(','))}" data-seg-tokb="${esc(toksB.join(','))}"/>`;
            curvesHtml += `<path d="${pts.join(' ')}" fill="none" stroke="${s.color}" stroke-width="2.2" pointer-events="none"/>`;

            const showH = toksA.some((t) => tl.selectedKeyframes.has(t)) || toksB.some((t) => tl.selectedKeyframes.has(t));
            if (showH && a.ease !== 'hold') {
              const [x1, , x2] = getSegBezier(a);
              const outInf = clamp(x1, 0.02, 0.98);
              const inInf = clamp(1 - x2, 0.02, 0.98);
              const spStart = this.sampleSegmentSpeedAtParam(a, b, 0, s.isSpatial).sp;
              const spEnd = this.sampleSegmentSpeedAtParam(a, b, 1, s.isSpatial).sp;
              const hyOut = clamp(toY(spStart), 6, stageH - 6);
              const hyIn = clamp(toY(spEnd), 6, stageH - 6);
              const hxOut = Math.max(ax + 10, ax + (bx - ax) * outInf);
              const hxIn = Math.min(bx - 10, bx - (bx - ax) * inInf);
              const hProp = s.isSpatial ? 'pos' : s.prop;
              const hKfId = s.isSpatial ? (a.primaryKf?.id || a.id) : a.id;
              handlesHtml += `
                <line x1="${ax.toFixed(1)}" y1="${hyOut.toFixed(1)}" x2="${hxOut.toFixed(1)}" y2="${hyOut.toFixed(1)}" stroke="${handleCol}" stroke-width="1.6" pointer-events="none"/>
                <g class="chi-aeg-handle" data-h-clip="${esc(s.clip.id)}" data-h-prop="${esc(hProp)}" data-h-kfid="${esc(hKfId)}" data-h-t="${a.t.toFixed(4)}" data-h-end="speed-out">
                  <circle cx="${hxOut.toFixed(1)}" cy="${hyOut.toFixed(1)}" r="12" fill="transparent"/>
                  <circle cx="${hxOut.toFixed(1)}" cy="${hyOut.toFixed(1)}" r="5" fill="${handleCol}" stroke="${nodeStroke}" stroke-width="1.4"/>
                </g>
                <line x1="${bx.toFixed(1)}" y1="${hyIn.toFixed(1)}" x2="${hxIn.toFixed(1)}" y2="${hyIn.toFixed(1)}" stroke="${handleCol}" stroke-width="1.6" pointer-events="none"/>
                <g class="chi-aeg-handle" data-h-clip="${esc(s.clip.id)}" data-h-prop="${esc(hProp)}" data-h-kfid="${esc(hKfId)}" data-h-t="${a.t.toFixed(4)}" data-h-end="speed-in">
                  <circle cx="${hxIn.toFixed(1)}" cy="${hyIn.toFixed(1)}" r="12" fill="transparent"/>
                  <circle cx="${hxIn.toFixed(1)}" cy="${hyIn.toFixed(1)}" r="5" fill="${handleCol}" stroke="${nodeStroke}" stroke-width="1.4"/>
                </g>
              `;
            }
          }

          for (let i = 0; i < kfs.length; i++) {
            const k = kfs[i];
            const toks = s.isSpatial && k.tokens?.length ? k.tokens : [`${s.clip.id}|${s.prop}|${k.id}`];
            const isSel = toks.some((t) => tl.selectedKeyframes.has(t));
            const kx = toX(s.clip.start + k.t);
            const sp = (i < kfs.length - 1) ? this.sampleSegmentSpeedAtParam(k, kfs[i + 1], 0, s.isSpatial).sp : (i > 0 ? this.sampleSegmentSpeedAtParam(kfs[i - 1], k, 1, s.isSpatial).sp : 0);
            const ky = clamp(toY(sp), 6, stageH - 6);
            const nodeShape = renderGraphNodeShape(kfs, i, kx, ky, isSel ? handleCol : s.color, isSel ? nodeSelStroke : nodeStroke);
            nodesHtml += `
              <g class="chi-aeg-node ${isSel ? 'selected' : ''}" data-kx="${kx.toFixed(1)}" data-ky="${ky.toFixed(1)}"
                 data-kf-token="${esc(toks[0])}" data-kf-tokens="${esc(toks.join(','))}" data-kf-clip="${esc(s.clip.id)}" data-kf-prop="${esc(s.isSpatial ? 'pos' : s.prop)}" data-kf-id="${esc(k.id)}">
                <circle cx="${kx.toFixed(1)}" cy="${ky.toFixed(1)}" r="14" fill="transparent"/>
                ${nodeShape}
              </g>
            `;
          }
        }
      }

      svg.innerHTML = `<g class="chi-aeg-grid">${gridHtml}</g><g class="chi-aeg-curves">${curvesHtml}</g><g class="chi-aeg-handles">${handlesHtml}</g><g class="chi-aeg-nodes">${nodesHtml}</g>`;
      this.updatePlayhead();
      this.syncKfEditorBar();
      this.bindSvgEvents(svg, stageEl, { toX, toY, fromY, yMin, yMax, padTop, plotH });
      void preserveFocus;
    }

    bindSvgEvents(svg, stageEl, geom) {
      const tl = this.tl;

      // Clicking a curve segment selects both endpoints & immediately shows Bezier handles!
      svg.querySelectorAll('.chi-aeg-seg-hit').forEach((seg) => {
        seg.onmousedown = (e) => {
          e.stopPropagation();
          e.preventDefault();
          const toksA = (seg.dataset.segToka || '').split(',').filter(Boolean);
          const toksB = (seg.dataset.segTokb || '').split(',').filter(Boolean);
          if (!e.shiftKey) tl.selectedKeyframes = new Set([...toksA, ...toksB]);
          else { for (const t of [...toksA, ...toksB]) tl.selectedKeyframes.add(t); }
          this.syncFlowFromSelection();
          tl.refreshFlowGraphPanel?.();
          this.render();
        };
      });

      // Keyframe Node Select + Multi-Keyframe Time/Value Drag (NEVER turns to linear!)
      svg.querySelectorAll('.chi-aeg-node').forEach((node) => {
        node.onmousedown = (e) => {
          if (e.button !== 0) return;
          e.stopPropagation();
          e.preventDefault();
          const toks = (node.dataset.kfTokens || node.dataset.kfToken || '').split(',').filter(Boolean);
          const tok = toks[0];
          const pro = window.ChiKeyframesPro?.instance;

          // AE Ctrl+Click (Linear <-> Auto Bezier / Bezier -> Linear) & Ctrl+Alt+Click (Toggle Hold)
          if (pro && (e.ctrlKey || e.metaKey)) {
            if (!toks.some((t) => tl.selectedKeyframes.has(t))) {
              tl.selectedKeyframes = new Set(toks);
            }
            const activeRefs = pro.getSelectedRefs();
            const targetRefs = activeRefs.length > 0 ? activeRefs : pro.getRefsFromTokens(toks);
            if (e.altKey) pro.handleCtrlAltClick(targetRefs);
            else pro.handleCtrlClick(targetRefs);
            this.render();
            return;
          }

          const now = performance.now();
          const isDbl = !e.shiftKey && !e.ctrlKey && !e.metaKey && this._lastNodeClick && this._lastNodeClick.tok === tok && (now - this._lastNodeClick.ts) < 360;
          this._lastNodeClick = { tok, ts: now };

          if (e.shiftKey) {
            const allIn = toks.every((t) => tl.selectedKeyframes.has(t));
            if (allIn) toks.forEach((t) => tl.selectedKeyframes.delete(t));
            else toks.forEach((t) => tl.selectedKeyframes.add(t));
          } else if (!toks.some((t) => tl.selectedKeyframes.has(t))) {
            tl.selectedKeyframes = new Set(toks);
          }
          this.syncFlowFromSelection();
          tl.refreshFlowGraphPanel?.();

          // Snapshot ALL selected numeric keyframes by direct object reference so sorting never breaks drag!
          const dragItems = tl.getSelectedKeyframeRefs()
            .filter((r) => typeof r.kf?.v === 'number' && isFinite(r.kf.v))
            .map((r) => ({ clip: r.clip, prop: r.prop, kf: r.kf, origT: r.kf.t, origV: r.kf.v }));

          if (dragItems.length === 0) {
            this.render();
            return;
          }

          const startX = e.clientX;
          const startY = e.clientY;
          const lockedGeom = { ...geom };
          let pushed = false;

          // Update selection visuals immediately without losing drag state
          this.render();

          const onMove = (me) => {
            const dx = me.clientX - startX;
            const dy = me.clientY - startY;
            if (!pushed && (Math.abs(dx) > 2 || Math.abs(dy) > 2)) {
              tl.pushUndo();
              this._dragYLock = { yMin: lockedGeom.yMin, yMax: lockedGeom.yMax };
              pushed = true;
              // Dragging breaks roving on dragged keyframes!
              window.ChiKeyframesPro?.instance?.breakRovingOnRefs(dragItems);
            }
            if (!pushed) return;

            const lockX = me.shiftKey && Math.abs(dy) > Math.abs(dx);
            const lockY = me.shiftKey && Math.abs(dx) >= Math.abs(dy);
            const dt = dx / Math.max(1, tl.pxPerSec);
            const dv = this.mode === 'value'
              ? (lockedGeom.fromY(lockedGeom.toY(0) + dy) - 0)
              : 0;

            const touchedProps = new Map();
            for (const item of dragItems) {
              if (!lockX) {
                let nextT = clamp(item.origT + dt, 0, item.clip.duration);
                if (tl.snapping && !me.altKey) {
                  const fps = tl.comp.fps || 30;
                  nextT = Math.round(nextT * fps) / fps;
                }
                item.kf.t = +nextT.toFixed(4);
                item.clip.keyframes?.[item.prop]?.sort((a, b) => a.t - b.t);
              }
              if (this.mode === 'value' && !lockY) {
                const nextV = item.origV + dv;
                item.kf.v = Math.abs(nextV) >= 10 ? Math.round(nextV) : +nextV.toFixed(2);
              }
              touchedProps.set(`${item.clip.id}|${item.prop}`, { clip: item.clip, prop: item.prop });
            }
            if (window.ChiKeyframesPro?.recomputePropertyKeyframes) {
              for (const { clip, prop } of touchedProps.values()) {
                window.ChiKeyframesPro.recomputePropertyKeyframes(tl, clip, prop);
              }
            }

            const p0 = dragItems[0];
            this._liveReadout = `T ${(p0.clip.start + p0.kf.t).toFixed(2)}s · V ${Number.isInteger(p0.kf.v) ? p0.kf.v : p0.kf.v.toFixed(1)}`;
            tl.requestCompRender();
            this.render();
          };

          const onUp = () => {
            window.removeEventListener('mousemove', onMove);
            window.removeEventListener('mouseup', onUp);
            this._dragYLock = null;
            this._liveReadout = '';
            this.render();
            if (isDbl && !pushed) {
              const inV = document.getElementById('chi-aeg-kf-v');
              if (inV) { inV.focus(); inV.select(); }
            }
          };

          window.addEventListener('mousemove', onMove);
          window.addEventListener('mouseup', onUp);
        };

        // Double-clicking a keyframe focuses the exact Value box (NEVER resets curve to linear!)
        node.ondblclick = (e) => {
          e.stopPropagation();
          e.preventDefault();
          const inV = document.getElementById('chi-aeg-kf-v');
          if (inV) {
            inV.focus();
            inV.select();
          }
        };

        // Right-click on a Graph Editor keyframe node opens the AE Keyframe Context Menu
        node.oncontextmenu = (e) => {
          e.preventDefault();
          e.stopPropagation();
          const pro = window.ChiKeyframesPro?.instance;
          if (!pro) return;
          const toks = (node.dataset.kfTokens || node.dataset.kfToken || '').split(',').filter(Boolean);
          if (!toks.some((t) => tl.selectedKeyframes.has(t))) {
            tl.selectedKeyframes = new Set(toks);
            this.syncFlowFromSelection();
            tl.refreshFlowGraphPanel?.();
            this.render();
          }
          const activeRefs = pro.getSelectedRefs();
          pro.openContextMenu(e.clientX, e.clientY, activeRefs.length > 0 ? activeRefs : pro.getRefsFromTokens(toks));
        };
      });

      // Bézier & Speed Handle Dragging (with locked Y-axis & stable keyframe ID lookup!)
      svg.querySelectorAll('.chi-aeg-handle').forEach((h) => {
        h.onmousedown = (e) => {
          if (e.button !== 0) return;
          e.stopPropagation();
          e.preventDefault();
          const clip = tl.clips.find((c) => c.id === h.dataset.hClip);
          const prop = h.dataset.hProp;
          const kfId = h.dataset.hKfid;
          const end = h.dataset.hEnd;
          if (!clip) return;
          const isSpatialPos = prop === 'pos';
          let a, b, syncPeers = [], syncPeerProps = [], syncPeerEnds = [];
          if (isSpatialPos) {
            const hT = parseFloat(h.dataset.hT);
            const axes = clip.is3D ? ['x', 'y', 'z'] : ['x', 'y'];
            const times = [];
            for (const ax of axes) {
              for (const k of (clip.keyframes?.[ax] || [])) {
                if (!times.some((t) => Math.abs(t - k.t) < 0.015)) times.push(k.t);
              }
            }
            times.sort((p, q) => p - q);
            const tIdx = times.findIndex((t) => Math.abs(t - hT) < 0.02);
            if (tIdx < 0 || tIdx + 1 >= times.length) return;
            const t0 = times[tIdx], t1 = times[tIdx + 1];
            let sumSq = 0;
            for (const ax of axes) {
              const list = clip.keyframes?.[ax] || [];
              const ka = list.find((k) => Math.abs(k.t - t0) < 0.02);
              const kb = list.find((k) => Math.abs(k.t - t1) < 0.02);
              if (ka) {
                syncPeers.push(ka);
                syncPeerProps.push(ax);
                syncPeerEnds.push(kb || null);
              }
              const va = ka ? ka.v : (clip.transform?.[ax] ?? 0);
              const vb = kb ? kb.v : va;
              sumSq += (vb - va) * (vb - va);
            }
            a = syncPeers[0];
            if (!a) return;
            b = { t: t1, v: a.v + Math.sqrt(sumSq) };
          } else {
            const kfs = clip.keyframes?.[prop] || [];
            const segIdx = kfs.findIndex((k) => k.id === kfId);
            a = kfs[segIdx];
            b = kfs[segIdx + 1];
            if (!a || !b) return;
            syncPeers = [a];
            syncPeerProps = [prop];
            syncPeerEnds = [b];
          }

          tl.pushUndo();
          for (const pk of syncPeers) {
            if (pk.ease !== 'bezier') {
              pk.bezier = getSegBezier(pk);
              pk.ease = 'bezier';
            } else if (!Array.isArray(pk.bezier) || pk.bezier.length !== 4) {
              pk.bezier = getSegBezier(pk);
            }
          }

          const lockedGeom = { ...geom };
          this._dragYLock = { yMin: lockedGeom.yMin, yMax: lockedGeom.yMax };

          const ax = lockedGeom.toX(clip.start + a.t);
          const bx = lockedGeom.toX(clip.start + b.t);
          const segW = Math.max(8, bx - ax);
          const dv = b.v - a.v;

          const onMove = (me) => {
            const liveSvg = document.getElementById('chi-aeg-svg');
            if (!liveSvg) return;
            const sRect = liveSvg.getBoundingClientRect();
            const mx = (me.clientX - sRect.left) / (sRect.width / Math.max(1, liveSvg.getAttribute('width') || sRect.width));
            const my = (me.clientY - sRect.top) / (sRect.height / Math.max(1, liveSvg.getAttribute('height') || sRect.height));

            a.ease = 'bezier';
            if (end === 'out') {
              const nx = clamp((mx - ax) / segW, 0.01, 0.99);
              const valAtY = lockedGeom.fromY(my);
              const ny = Math.abs(dv) > 1e-4 ? clamp((valAtY - a.v) / dv, -0.75, 1.75) : 0;
              a.bezier[0] = +nx.toFixed(3);
              a.bezier[1] = +ny.toFixed(3);
              this._liveReadout = `Out (${a.bezier[0].toFixed(2)}, ${a.bezier[1].toFixed(2)})`;
            } else if (end === 'in') {
              const nx = clamp((mx - ax) / segW, 0.01, 0.99);
              const valAtY = lockedGeom.fromY(my);
              const ny = Math.abs(dv) > 1e-4 ? clamp((valAtY - a.v) / dv, -0.75, 1.75) : 1;
              a.bezier[2] = +nx.toFixed(3);
              a.bezier[3] = +ny.toFixed(3);
              this._liveReadout = `In (${a.bezier[2].toFixed(2)}, ${a.bezier[3].toFixed(2)})`;
            } else if (end === 'speed-out') {
              const dt = Math.max(1e-4, b.t - a.t);
              const avgSp = (dv / dt) || 1e-4;
              const inf = clamp((mx - ax) / segW, 0.02, 0.98);
              const rawTargetSp = lockedGeom.fromY(my);
              const targetSp = isSpatialPos ? Math.max(0, rawTargetSp) : rawTargetSp;
              const slope = isSpatialPos ? (Math.abs(targetSp) / Math.max(1e-4, Math.abs(avgSp))) : (targetSp / avgSp);
              const y1 = clamp(slope * inf, -0.5, 1.55);
              a.bezier[0] = +inf.toFixed(3);
              a.bezier[1] = +y1.toFixed(3);
              if (this._dragYLock) {
                if (targetSp > this._dragYLock.yMax * 0.9) this._dragYLock.yMax = targetSp * 1.18;
                if (!isSpatialPos && targetSp < this._dragYLock.yMin * 0.9 && targetSp < 0) this._dragYLock.yMin = targetSp * 1.18;
                lockedGeom.yMax = this._dragYLock.yMax;
                lockedGeom.yMin = this._dragYLock.yMin;
                lockedGeom.fromY = (py) => lockedGeom.yMin + (1 - (py - lockedGeom.padTop) / lockedGeom.plotH) * (lockedGeom.yMax - lockedGeom.yMin);
              }
              this._liveReadout = `Out ${Math.round(targetSp)}/s · ${Math.round(inf * 100)}%`;
            } else if (end === 'speed-in') {
              const dt = Math.max(1e-4, b.t - a.t);
              const avgSp = (dv / dt) || 1e-4;
              const inf = clamp((bx - mx) / segW, 0.02, 0.98);
              const rawTargetSp = lockedGeom.fromY(my);
              const targetSp = isSpatialPos ? Math.max(0, rawTargetSp) : rawTargetSp;
              const slope = isSpatialPos ? (Math.abs(targetSp) / Math.max(1e-4, Math.abs(avgSp))) : (targetSp / avgSp);
              const y2 = 1 - clamp(slope * inf, -0.5, 1.55);
              a.bezier[2] = +(1 - inf).toFixed(3);
              a.bezier[3] = +y2.toFixed(3);
              if (this._dragYLock) {
                if (targetSp > this._dragYLock.yMax * 0.9) this._dragYLock.yMax = targetSp * 1.18;
                if (!isSpatialPos && targetSp < this._dragYLock.yMin * 0.9 && targetSp < 0) this._dragYLock.yMin = targetSp * 1.18;
                lockedGeom.yMax = this._dragYLock.yMax;
                lockedGeom.yMin = this._dragYLock.yMin;
                lockedGeom.fromY = (py) => lockedGeom.yMin + (1 - (py - lockedGeom.padTop) / lockedGeom.plotH) * (lockedGeom.yMax - lockedGeom.yMin);
              }
              this._liveReadout = `In ${Math.round(targetSp)}/s · ${Math.round(inf * 100)}%`;
            }
            for (let pi = 1; pi < syncPeers.length; pi++) {
              syncPeers[pi].ease = a.ease;
              syncPeers[pi].bezier = [...a.bezier];
            }
            // Convert Auto Bezier -> Continuous Bezier & enforce C1 continuity if continuous (Alt breaks continuity)
            const proInst = window.ChiKeyframesPro?.instance;
            if (proInst) {
              for (let pi = 0; pi < syncPeers.length; pi++) {
                proInst.onHandleDragged(clip, syncPeerProps[pi], syncPeers[pi], syncPeerEnds[pi], end, me.altKey);
              }
            }

            tl.flowMode = 'bezier';
            tl.flowBezier = [...a.bezier];
            if (tl.chiEngine) tl.chiEngine.hashesDirty = true;
            tl.refreshFlowGraphPanel?.();
            tl.requestCompRender();
            this.render();
          };

          const onUp = () => {
            window.removeEventListener('mousemove', onMove);
            window.removeEventListener('mouseup', onUp);
            this._dragYLock = null;
            this._liveReadout = '';
            this.render();
          };

          window.addEventListener('mousemove', onMove);
          window.addEventListener('mouseup', onUp);
        };
      });

      // Empty background marquee box-selection (or Alt+click to scrub playhead!)
      svg.onmousedown = (e) => {
        if (e.button !== 0) return;
        if (e.target.closest('.chi-aeg-node, .chi-aeg-handle, .chi-aeg-seg-hit')) return;
        const marquee = document.getElementById('chi-aeg-marquee');
        const sRect = svg.getBoundingClientRect();
        const scaleX = (parseFloat(svg.getAttribute('width')) || sRect.width) / Math.max(1, sRect.width);
        const scaleY = (parseFloat(svg.getAttribute('height')) || sRect.height) / Math.max(1, sRect.height);
        const x0 = (e.clientX - sRect.left) * scaleX;
        const y0 = (e.clientY - sRect.top) * scaleY;

        if (e.altKey) {
          tl.pause();
          tl.seek(Math.max(0, x0 / tl.pxPerSec));
          return;
        }

        const baseSel = e.shiftKey ? new Set(tl.selectedKeyframes) : new Set();
        if (!e.shiftKey) {
          tl.selectedKeyframes.clear();
          svg.querySelectorAll('.chi-aeg-node.selected').forEach((n) => n.classList.remove('selected'));
        }

        const onMove = (me) => {
          const x1 = (me.clientX - sRect.left) * scaleX;
          const y1 = (me.clientY - sRect.top) * scaleY;
          const lx = Math.min(x0, x1), rx = Math.max(x0, x1);
          const ty = Math.min(y0, y1), by = Math.max(y0, y1);
          if (marquee) {
            marquee.style.display = 'block';
            marquee.style.left = `${lx}px`;
            marquee.style.top = `${ty}px`;
            marquee.style.width = `${rx - lx}px`;
            marquee.style.height = `${by - ty}px`;
          }
          const hit = new Set(baseSel);
          svg.querySelectorAll('.chi-aeg-node').forEach((n) => {
            const nx = parseFloat(n.dataset.kx);
            const ny = parseFloat(n.dataset.ky);
            if (nx >= lx && nx <= rx && ny >= ty && ny <= by) {
              const toks = (n.dataset.kfTokens || n.dataset.kfToken || '').split(',').filter(Boolean);
              for (const tk of toks) hit.add(tk);
            }
          });
          tl.selectedKeyframes = hit;
          svg.querySelectorAll('.chi-aeg-node').forEach((n) => {
            const toks = (n.dataset.kfTokens || n.dataset.kfToken || '').split(',').filter(Boolean);
            n.classList.toggle('selected', toks.some((tk) => hit.has(tk)));
          });
        };

        const onUp = () => {
          if (marquee) marquee.style.display = 'none';
          window.removeEventListener('mousemove', onMove);
          window.removeEventListener('mouseup', onUp);
          this.syncFlowFromSelection();
          tl.refreshFlowGraphPanel?.();
          this.render();
        };

        window.addEventListener('mousemove', onMove);
        window.addEventListener('mouseup', onUp);
      };
    }
  }

  function installGraphEditor() {
    const tl = window.__chi || window.__grainrad_timeline;
    if (!tl || tl.aeGraph) return;

    // Define syncFlowFromSelectedKeyframes safely on studio if missing!
    if (typeof tl.syncFlowFromSelectedKeyframes !== 'function') {
      tl.syncFlowFromSelectedKeyframes = function () {
        const refs = this.getSelectedKeyframeRefs ? this.getSelectedKeyframeRefs() : [];
        if (refs.length > 0 && refs[0]?.kf) {
          const kf = refs[0].kf;
          if (kf.ease === 'hold') {
            this.flowMode = 'hold';
            this.flowBezier = [0, 0, 1, 1];
          } else if (kf.ease === 'linear') {
            this.flowMode = 'linear';
            this.flowBezier = [0, 0, 1, 1];
          } else {
            this.flowMode = 'bezier';
            this.flowBezier = getSegBezier(kf);
          }
        }
      };
    }

    const ge = new ChiGraphEditor(tl);
    tl.aeGraph = ge;
    tl.toggleAEGraphEditor = (forceState) => ge.toggle(forceState);
    tl.renderAEGraphEditor = () => ge.render();
    tl.focusGraphKeyframes = () => ge.focusSelectedKeyframes();

    const origRenderTracks = tl.renderTracks.bind(tl);
    tl.renderTracks = function (...args) {
      origRenderTracks(...args);
      if (ge.open) ge.render();
    };

    const origUpdatePH = tl.updatePlayheadVisuals.bind(tl);
    tl.updatePlayheadVisuals = function (...args) {
      origUpdatePH(...args);
      if (ge.open) ge.updatePlayhead();
    };

    const origApplyCurve = tl.applyCurveToSelectedKeyframes.bind(tl);
    tl.applyCurveToSelectedKeyframes = function (...args) {
      origApplyCurve(...args);
      if (ge.open) ge.render();
    };

    const bindBtn = () => {
      const btn = document.getElementById('tl-act-graph');
      if (btn) {
        btn.title = 'Graph Editor (F1)';
        btn.onclick = (e) => { e.currentTarget.blur(); ge.toggle(); };
      }
    };
    bindBtn();
    setTimeout(bindBtn, 300);

    window.addEventListener('keydown', (e) => {
      if (e.key === 'F1') {
        e.preventDefault();
        e.stopPropagation();
        ge.toggle();
      }
    }, true);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', installGraphEditor);
  } else {
    installGraphEditor();
  }
  window.__installChiGraphEditor = installGraphEditor;
})();
