/* ==========================================================================
   chi — Phases 5 & 6:
   - Layer Masks (Rect / Ellipse / Feather / Expansion / Add / Subtract / Invert)
   - Track Mattes (Alpha / Alpha Inverted / Luma / Luma Inverted)
   - Pre-Compositions (Ctrl+Shift+C Nested Comps + Live Comp Tab Bar)
   - True Multi-Subframe Motion Blur Switch
   - Built-In Color Grading & Transitions (Dissolve, Dip, Wipe, Slide, Zoom)
   - Time Controls (Reverse Layer, Freeze Frame)
   - Viewport Guides (Safe Margins, Rule of Thirds, Grid) & Stereo VU Meter
   ========================================================================== */
(function () {
  'use strict';

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const uid = (p) => `${p}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const deepClone = (o) => { try { return structuredClone(o); } catch { return JSON.parse(JSON.stringify(o)); } };

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function defaultMask(shape = 'rect') {
    return {
      id: uid('msk'),
      shape, // 'rect' | 'ellipse'
      mode: 'add', // 'add' | 'subtract'
      inverted: false,
      x: 0,
      y: 0,
      width: 520,
      height: 360,
      roundness: 0,
      feather: 0,
      opacity: 100,
      expansion: 0,
    };
  }

  function defaultColorGrade() {
    return {
      enabled: false,
      exposure: 0,    // -100..100
      contrast: 0,    // -100..100
      saturation: 0,  // -100..100
      temperature: 0, // -100..100
      hue: 0,         // -180..180
      vignette: 0,    // 0..100
    };
  }

  const TRANSITION_TYPES = [
    { id: 'none', label: 'None' },
    { id: 'dissolve', label: 'Cross Dissolve' },
    { id: 'dipBlack', label: 'Dip to Black' },
    { id: 'dipWhite', label: 'Dip to White' },
    { id: 'wipeLeft', label: 'Wipe Left' },
    { id: 'wipeRight', label: 'Wipe Right' },
    { id: 'slideUp', label: 'Slide Up' },
    { id: 'slideLeft', label: 'Slide Left' },
    { id: 'zoomIn', label: 'Zoom In' },
  ];

  function installCompositingPro() {
    const tl = window.__chi || window.__grainrad_timeline;
    if (!tl || tl._chiProInstalled) return;
    tl._chiProInstalled = true;

    tl.preComps = tl.preComps || [];
    tl.activeCompId = 'root';
    tl._rootCompStash = null;
    tl.guideMode = 'off'; // 'off' | 'safe' | 'thirds' | 'grid'

    const maskWorkCanvas = document.createElement('canvas');
    const maskWorkCtx = maskWorkCanvas.getContext('2d', { alpha: true });
    const matteWorkCanvas = document.createElement('canvas');
    const matteWorkCtx = matteWorkCanvas.getContext('2d', { alpha: true });
    const colorWorkCanvas = document.createElement('canvas');
    const colorWorkCtx = colorWorkCanvas.getContext('2d', { alpha: true });
    const precompPool = [];
    const getPrecompBuf = (depth, w, h) => {
      while (precompPool.length <= depth) {
        const cv = document.createElement('canvas');
        precompPool.push({ cv, ctx: cv.getContext('2d', { alpha: true }) });
      }
      const b = precompPool[depth];
      if (b.cv.width !== w || b.cv.height !== h) {
        b.cv.width = w;
        b.cv.height = h;
      }
      return b;
    };

    // Per-Precomp LRU Frame Cache: prevents double-rendering & re-rendering unchanged precomp frames!
    const precompFrameCache = new Map(); // cacheKey -> { cv, compId, w, h }
    const precompCacheStats = { hits: 0, misses: 0 };
    tl._precompFrameCache = precompFrameCache;
    tl._precompCacheStats = precompCacheStats;

    tl.invalidatePrecompCache = function (compId = null) {
      if (!compId) {
        for (const entry of precompFrameCache.values()) {
          if (entry?.cv) { entry.cv.width = 1; entry.cv.height = 1; }
        }
        precompFrameCache.clear();
        return;
      }
      for (const [key, entry] of precompFrameCache.entries()) {
        if (entry?.compId === compId) {
          if (entry.cv) { entry.cv.width = 1; entry.cv.height = 1; }
          precompFrameCache.delete(key);
        }
      }
    };

    function getPrecompMaxCacheEntries(w, h) {
      const bytesPerFrame = Math.max(1, w * h * 4);
      const budgetBytes = 96 * 1024 * 1024; // ~96 MB soft budget for nested precomp cache
      return clamp(Math.floor(budgetBytes / bytesPerFrame), 8, 48);
    }

    function computePrecompFingerprint(pc, compId, nestedT, pw, ph, depth = 0) {
      let h1 = 0x811c9dc5;
      const mix = (n) => {
        h1 ^= (n | 0);
        h1 = Math.imul(h1, 0x01000193);
      };
      const mixStr = (s) => {
        if (!s) { mix(0); return; }
        for (let i = 0; i < s.length; i++) mix(s.charCodeAt(i));
      };
      const mixAny = (v, d = 0) => {
        if (d > 5 || v === null || v === undefined) { mix(0); return; }
        const t = typeof v;
        if (t === 'number') { mix(Math.round(v * 1000)); return; }
        if (t === 'boolean') { mix(v ? 1 : 2); return; }
        if (t === 'string') { mixStr(v); return; }
        if (Array.isArray(v)) {
          mix(v.length + 17);
          for (let i = 0; i < v.length; i++) mixAny(v[i], d + 1);
          return;
        }
        if (t === 'object') {
          const ks = Object.keys(v);
          mix(ks.length + 31);
          for (let i = 0; i < ks.length; i++) {
            const k = ks[i];
            if (k.charCodeAt(0) === 95) continue;
            mixStr(k);
            mixAny(v[k], d + 1);
          }
        }
      };

      const pcComp = pc.comp || {};
      const pcFps = Math.max(1, pcComp.fps || tl.comp?.fps || 30);
      const quantF = Math.max(0, Math.floor(nestedT * pcFps + 1e-4));
      mixStr(compId);
      mix(pc._rev || 0);
      mix(pw);
      mix(ph);
      mix(quantF);
      mixStr(pcComp.bgColor || '');

      const pcTracks = pc.tracks || [];
      const pcClips = pc.clips || [];
      const hasSolo = pcTracks.some((t) => t.kind !== 'audio' && t.kind !== 'folder' && t.solo);
      const fldVis = new Map();
      for (let i = 0; i < pcTracks.length; i++) {
        if (pcTracks[i].kind === 'folder') fldVis.set(pcTracks[i].id, Boolean(pcTracks[i].visible));
      }

      let canCache = true;
      for (let ti = pcTracks.length - 1; ti >= 0; ti--) {
        const t = pcTracks[ti];
        if (!t.visible || t.kind === 'audio' || t.kind === 'folder') continue;
        if (t.folderId && fldVis.get(t.folderId) === false) continue;
        if (hasSolo && !t.solo) continue;

        for (let ci = 0; ci < pcClips.length; ci++) {
          const sub = pcClips[ci];
          if (sub.trackId !== t.id || nestedT < sub.start || nestedT >= sub.start + sub.duration) continue;

          const slt = nestedT - sub.start;
          const tr = sub.transform || {};
          const kf = sub.keyframes || {};
          mixStr(sub.id);
          mixStr(sub.kind);
          mixStr(sub.parentId || '');
          mix(ti);
          mix(Math.round(evalMskKf(tr.x || 0, kf.x, slt) * 100));
          mix(Math.round(evalMskKf(tr.y || 0, kf.y, slt) * 100));
          mix(Math.round(evalMskKf(tr.anchorX || 0, kf.anchorX, slt) * 100));
          mix(Math.round(evalMskKf(tr.anchorY || 0, kf.anchorY, slt) * 100));
          mix(Math.round(evalMskKf(tr.scale ?? 100, kf.scale, slt) * 100));
          mix(Math.round(evalMskKf(tr.scaleX ?? 100, kf.scaleX, slt) * 100));
          mix(Math.round(evalMskKf(tr.scaleY ?? 100, kf.scaleY, slt) * 100));
          mix(Math.round(evalMskKf(tr.rotation || 0, kf.rotation, slt) * 100));
          mix(Math.round(evalMskKf(tr.opacity ?? 100, kf.opacity, slt) * 100));
          if (sub.kind === 'null' || sub.kind === 'camera' || sub.kind === 'light') continue;
          mixStr(tr.blendMode || 'source-over');
          mix((tr.flipH ? 1 : 0) | (tr.flipV ? 2 : 0) | (sub.separateScale ? 4 : 0));
          mix(Math.round((sub.fadeIn || 0) * 1000));
          mix(Math.round((sub.fadeOut || 0) * 1000));

          if (sub.kind === 'video') {
            const v = tl.clipMediaEls?.get(sub.id);
            const spd = sub.speed || 1;
            const srcT = sub.freezeFrame
              ? (sub.freezeTime ?? sub.trimIn ?? 0)
              : (sub.reversed ? Math.max(0, (sub.trimIn || 0) + (sub.duration - slt) * spd) : ((sub.trimIn || 0) + slt * spd));
            mix(Math.round(srcT * pcFps));
            if (!v || v.readyState < 2 || v.videoWidth <= 0 || v.seeking || Math.abs((v.currentTime || 0) - srcT) > 0.28) {
              canCache = false;
            }
          } else if (sub.kind === 'precomp' && sub.preCompId && depth < 5) {
            const childPc = sub.preCompId === 'root' ? tl._rootCompStash : (tl.preComps || []).find((x) => x.id === sub.preCompId);
            if (childPc) {
              const childComp = childPc.comp || pcComp;
              const childT = evalPrecompNestedTime(sub, childComp, slt);
              const subFp = computePrecompFingerprint(childPc, sub.preCompId, childT, pw, ph, depth + 1);
              mixStr(subFp.fpHex);
              if (!subFp.canCache) canCache = false;
            }
          }

          if (sub.textProps) mixAny(sub.textProps, 1);
          if (sub.shapeProps) mixAny(sub.shapeProps, 1);
          if (sub.solidProps) mixAny(sub.solidProps, 1);
          if (sub.masks && sub.masks.length > 0) mixAny(sub.masks, 1);
          if (sub.trackMatte && sub.trackMatte.mode !== 'none') mixAny(sub.trackMatte, 1);
          if (sub.colorGrade && sub.colorGrade.enabled) mixAny(sub.colorGrade, 1);
          if (sub.transitionIn && sub.transitionIn.type !== 'none') { mixAny(sub.transitionIn, 1); mix(quantF); }
          if (sub.transitionOut && sub.transitionOut.type !== 'none') { mixAny(sub.transitionOut, 1); mix(quantF); }
          if (Array.isArray(sub.effects)) {
            for (let ei = 0; ei < sub.effects.length; ei++) {
              const fx = sub.effects[ei];
              if (!fx || !fx.enabled || !fx.effectId || fx.effectId === 'none') continue;
              mixStr(fx.effectId);
              if (fx.settings) mixAny(fx.settings, 1);
              if (fx.effectSettings) mixAny(fx.effectSettings, 1);
              if (fx.params) mixAny(fx.params, 1);
              if (
                fx.effectId === 'vhs' || fx.effectId === 'matrixRain' ||
                (fx.effectId.startsWith('ae_') && window.__chiAeEffects?.isAnimated?.(fx.effectId)) ||
                (fx.effectId.startsWith('am_') && window.__amEngine?.isAnimated?.(fx.effectId, { settings: fx.effectSettings }))
              ) {
                mix(quantF);
              }
            }
          }
          if (sub.keyframes) {
            for (const k in sub.keyframes) {
              if (k === 'x' || k === 'y' || k === 'scale' || k === 'scaleX' || k === 'scaleY' || k === 'rotation' || k === 'opacity' || k === 'volume') continue;
              const list = sub.keyframes[k];
              if (list && list.length > 0) {
                mixStr(k);
                mixAny(evalMskKf(0, list, slt), 1);
              }
            }
          }
        }
      }

      return { quantF, fpHex: (h1 >>> 0).toString(16).padStart(8, '0'), canCache };
    }

    const evalMskKf = (baseVal, list, lt) => {
      if (!Array.isArray(list) || list.length === 0) return baseVal;
      if (lt <= list[0].t) return Number(list[0].v) ?? baseVal;
      if (lt >= list[list.length - 1].t) return Number(list[list.length - 1].v) ?? baseVal;
      for (let i = 0; i < list.length - 1; i++) {
        const a = list[i], b = list[i + 1];
        if (lt >= a.t && lt <= b.t) {
          if (a.ease === 'hold') return Number(a.v) ?? baseVal;
          const f = clamp((lt - a.t) / Math.max(1e-5, b.t - a.t), 0, 1);
          const e = a.ease === 'linear' ? f : (f * f * (3 - 2 * f));
          return Number(a.v) + (Number(b.v) - Number(a.v)) * e;
        }
      }
      return Number(list[list.length - 1].v) ?? baseVal;
    };

    // ------------------------------------------------------------------------
    // 1. Layer Masks & Track Mattes Compositor Pass
    // ------------------------------------------------------------------------
    tl.applyClipMaskAndMatte = function (clip, srcCanvas, w, h, scale, localT, timeSec) {
      let out = srcCanvas;

      // A) Vector Masks (Rect / RoundRect / Ellipse / Polygon / Star / Cubic Bezier Path, All 7 AE Mask Modes!)
      if (Array.isArray(clip.masks) && clip.masks.length > 0) {
        const activeMasks = clip.masks.filter((m) => {
          if (!m || m.mode === 'none') return false;
          if (m.shape === 'path' && (!m.closed || !Array.isArray(m.pathPoints) || m.pathPoints.length < 3)) return false;
          return true;
        });
        if (activeMasks.length > 0) {
          if (maskWorkCanvas.width !== w || maskWorkCanvas.height !== h) {
            maskWorkCanvas.width = w;
            maskWorkCanvas.height = h;
          }
          if (matteWorkCanvas.width !== w || matteWorkCanvas.height !== h) {
            matteWorkCanvas.width = w;
            matteWorkCanvas.height = h;
          }
          if (!this._singleMaskCanvas) {
            this._singleMaskCanvas = document.createElement('canvas');
            this._singleMaskCtx = this._singleMaskCanvas.getContext('2d', { alpha: true });
          }
          const smCanvas = this._singleMaskCanvas;
          const smCtx = this._singleMaskCtx;
          if (smCanvas.width !== w || smCanvas.height !== h) {
            smCanvas.width = w;
            smCanvas.height = h;
          }

          const traceMaskPath = (c2d, m, sc, expPx) => {
            const mx = (m.x || 0) * sc;
            const my = (m.y || 0) * sc;
            const exp = expPx * sc;
            c2d.beginPath();
            if (m.shape === 'path' && Array.isArray(m.pathPoints) && m.pathPoints.length >= 3) {
              c2d.translate(w / 2 + mx, h / 2 + my);
              const pts = m.pathPoints;
              const p0 = pts[0];
              c2d.moveTo(p0.x * sc, p0.y * sc);
              for (let i = 0; i < pts.length; i++) {
                const a = pts[i];
                const b = pts[(i + 1) % pts.length];
                const hasCurve = (a.outX || a.outY || b.inX || b.inY);
                if (hasCurve) {
                  c2d.bezierCurveTo(
                    (a.x + (a.outX || 0)) * sc, (a.y + (a.outY || 0)) * sc,
                    (b.x + (b.inX || 0)) * sc, (b.y + (b.inY || 0)) * sc,
                    b.x * sc, b.y * sc
                  );
                } else {
                  c2d.lineTo(b.x * sc, b.y * sc);
                }
              }
              c2d.closePath();
              return exp;
            }
            const mw = Math.max(2, (m.width || 400) * sc + exp * 2);
            const mh = Math.max(2, (m.height || 300) * sc + exp * 2);
            c2d.translate(w / 2 + mx, h / 2 + my);
            if (m.shape === 'ellipse') {
              c2d.ellipse(0, 0, mw / 2, mh / 2, 0, 0, Math.PI * 2);
            } else if (m.shape === 'polygon') {
              const n = Math.max(3, Math.min(24, Math.round(m.points || 6)));
              for (let i = 0; i < n; i++) {
                const ang = -Math.PI / 2 + (i * Math.PI * 2) / n;
                const px = Math.cos(ang) * (mw / 2);
                const py = Math.sin(ang) * (mh / 2);
                if (i === 0) c2d.moveTo(px, py); else c2d.lineTo(px, py);
              }
              c2d.closePath();
            } else if (m.shape === 'star') {
              const n = Math.max(3, Math.min(24, Math.round(m.points || 5)));
              const ir = clamp((m.innerRadiusPct ?? 46) / 100, 0.12, 0.92);
              for (let i = 0; i < n * 2; i++) {
                const ang = -Math.PI / 2 + (i * Math.PI) / n;
                const rMul = i % 2 === 0 ? 1 : ir;
                const px = Math.cos(ang) * (mw / 2) * rMul;
                const py = Math.sin(ang) * (mh / 2) * rMul;
                if (i === 0) c2d.moveTo(px, py); else c2d.lineTo(px, py);
              }
              c2d.closePath();
            } else {
              const rr = clamp((m.roundness || (m.shape === 'roundRect' ? 28 : 0)) * sc, 0, Math.min(mw, mh) / 2);
              if (rr > 0.5 && c2d.roundRect) c2d.roundRect(-mw / 2, -mh / 2, mw, mh, rr);
              else c2d.rect(-mw / 2, -mh / 2, mw, mh);
            }
            return 0;
          };

          // Build combined alpha mask sheet top-to-bottom across all active masks!
          matteWorkCtx.save();
          matteWorkCtx.clearRect(0, 0, w, h);
          const firstM = activeMasks[0];
          const startsOpaque = (firstM.mode === 'subtract' && !firstM.inverted) || (firstM.mode === 'add' && firstM.inverted) || firstM.mode === 'darken';
          if (startsOpaque) {
            matteWorkCtx.fillStyle = '#ffffff';
            matteWorkCtx.fillRect(0, 0, w, h);
          }

          for (const m of activeMasks) {
            const kf = clip.keyframes || {};
            const featherVal = evalMskKf(m.feather || 0, kf[`msk:${m.id}:feather`], localT);
            const opacityVal = evalMskKf(m.opacity ?? 100, kf[`msk:${m.id}:opacity`], localT);
            const expVal = evalMskKf(m.expansion || 0, kf[`msk:${m.id}:expansion`], localT);
            const feather = Math.max(0, featherVal * scale);
            const op = clamp(opacityVal / 100, 0, 1);

            // Render single mask shape (+ optional invert + feather) cleanly onto smCanvas
            smCtx.save();
            smCtx.clearRect(0, 0, w, h);
            if (feather > 0.4) smCtx.filter = `blur(${(feather * 0.5).toFixed(1)}px)`;
            smCtx.fillStyle = '#ffffff';
            const pathExp = traceMaskPath(smCtx, m, scale, expVal);
            smCtx.fill();
            if (m.shape === 'path' && Math.abs(pathExp) > 0.5) {
              smCtx.lineJoin = 'round';
              smCtx.lineCap = 'round';
              smCtx.lineWidth = Math.abs(pathExp) * 2;
              smCtx.strokeStyle = '#ffffff';
              smCtx.globalCompositeOperation = pathExp > 0 ? 'source-over' : 'destination-out';
              smCtx.stroke();
            }
            smCtx.restore();

            // Apply Mask Mode (+ Inverted) onto matteWorkCanvas
            const mode = m.mode || 'add';
            const inv = Boolean(m.inverted);
            matteWorkCtx.save();
            matteWorkCtx.globalAlpha = op;
            if (mode === 'add') {
              matteWorkCtx.globalCompositeOperation = inv ? 'destination-out' : 'source-over';
              matteWorkCtx.drawImage(smCanvas, 0, 0, w, h);
            } else if (mode === 'subtract') {
              matteWorkCtx.globalCompositeOperation = inv ? 'source-over' : 'destination-out';
              matteWorkCtx.drawImage(smCanvas, 0, 0, w, h);
            } else if (mode === 'intersect') {
              matteWorkCtx.globalCompositeOperation = inv ? 'destination-out' : 'destination-in';
              matteWorkCtx.drawImage(smCanvas, 0, 0, w, h);
            } else if (mode === 'difference') {
              matteWorkCtx.globalCompositeOperation = 'xor';
              matteWorkCtx.drawImage(smCanvas, 0, 0, w, h);
            } else if (mode === 'lighten') {
              matteWorkCtx.globalCompositeOperation = 'lighter';
              matteWorkCtx.drawImage(smCanvas, 0, 0, w, h);
            } else if (mode === 'darken') {
              matteWorkCtx.globalCompositeOperation = 'destination-in';
              matteWorkCtx.drawImage(smCanvas, 0, 0, w, h);
            }
            matteWorkCtx.restore();
          }
          matteWorkCtx.restore();

          maskWorkCtx.save();
          maskWorkCtx.clearRect(0, 0, w, h);
          maskWorkCtx.globalCompositeOperation = 'source-over';
          maskWorkCtx.drawImage(out, 0, 0, w, h);
          maskWorkCtx.globalCompositeOperation = 'destination-in';
          maskWorkCtx.drawImage(matteWorkCanvas, 0, 0, w, h);
          maskWorkCtx.restore();
          out = maskWorkCanvas;
        }
      }

      // B) Track Matte (Alpha / Alpha Inv / Luma / Luma Inv from another layer!)
      if (clip.trackMatte && clip.trackMatte.mode && clip.trackMatte.mode !== 'none' && clip.trackMatte.sourceClipId) {
        const matteClip = this.clips.find((c) => c.id === clip.trackMatte.sourceClipId);
        if (matteClip && timeSec >= matteClip.start && timeSec < matteClip.start + matteClip.duration) {
          const mLocal = clamp(timeSec - matteClip.start, 0, matteClip.duration);
          const mSrc = this.renderClipSourceToLayer(matteClip, w, h, scale, mLocal, timeSec);
          if (mSrc) {
            if (matteWorkCanvas.width !== w || matteWorkCanvas.height !== h) {
              matteWorkCanvas.width = w;
              matteWorkCanvas.height = h;
            }
            matteWorkCtx.save();
            matteWorkCtx.clearRect(0, 0, w, h);
            const mm = this.getWorldMatrix2D(matteClip, timeSec);
            matteWorkCtx.translate(w / 2, h / 2);
            matteWorkCtx.transform(mm.a, mm.b, mm.c, mm.d, mm.e * scale, mm.f * scale);
            matteWorkCtx.drawImage(mSrc, -w / 2, -h / 2, w, h);
            matteWorkCtx.restore();

            const mode = clip.trackMatte.mode;
            if (mode === 'luma' || mode === 'lumaInv') {
              const img = matteWorkCtx.getImageData(0, 0, w, h);
              const d = img.data;
              const inv = mode === 'lumaInv';
              for (let i = 0; i < d.length; i += 4) {
                const lum = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) * (d[i + 3] / 255);
                d[i + 3] = inv ? Math.round(255 - lum) : Math.round(lum);
              }
              matteWorkCtx.putImageData(img, 0, 0);
            }

            if (maskWorkCanvas.width !== w || maskWorkCanvas.height !== h) {
              maskWorkCanvas.width = w;
              maskWorkCanvas.height = h;
            }
            if (out !== maskWorkCanvas) {
              maskWorkCtx.clearRect(0, 0, w, h);
              maskWorkCtx.drawImage(out, 0, 0, w, h);
            }
            maskWorkCtx.save();
            maskWorkCtx.globalCompositeOperation = (mode === 'alphaInv') ? 'destination-out' : 'destination-in';
            maskWorkCtx.drawImage(matteWorkCanvas, 0, 0, w, h);
            maskWorkCtx.restore();
            out = maskWorkCanvas;
          }
        }
      }

      return out;
    };

    // ------------------------------------------------------------------------
    // 2. Built-In Color Grading & Clip Transitions Pass
    // ------------------------------------------------------------------------
    tl.applyClipColorAndTransition = function (clip, srcCanvas, w, h, scale, localT) {
      const cg = clip.colorGrade;
      const trIn = clip.transitionIn;
      const trOut = clip.transitionOut;

      const hasColor = cg && cg.enabled && (cg.exposure || cg.contrast || cg.saturation || cg.temperature || cg.hue || cg.vignette);
      const inDur = (trIn && trIn.type && trIn.type !== 'none') ? clamp(trIn.duration || 0.5, 0.05, clip.duration / 2) : 0;
      const outDur = (trOut && trOut.type && trOut.type !== 'none') ? clamp(trOut.duration || 0.5, 0.05, clip.duration / 2) : 0;
      const inActive = inDur > 0 && localT < inDur;
      const outActive = outDur > 0 && localT > clip.duration - outDur;

      if (!hasColor && !inActive && !outActive) return srcCanvas;

      if (colorWorkCanvas.width !== w || colorWorkCanvas.height !== h) {
        colorWorkCanvas.width = w;
        colorWorkCanvas.height = h;
      }
      colorWorkCtx.save();
      colorWorkCtx.clearRect(0, 0, w, h);

      // Build CSS Canvas2D filter string for fast GPU color grading
      if (hasColor) {
        const br = clamp(100 + (cg.exposure || 0), 10, 300);
        const co = clamp(100 + (cg.contrast || 0), 10, 300);
        const sa = clamp(100 + (cg.saturation || 0), 0, 300);
        const hu = cg.hue || 0;
        colorWorkCtx.filter = `brightness(${br}%) contrast(${co}%) saturate(${sa}%) hue-rotate(${hu}deg)`;
      }

      // Compute active transition transform / clip
      let tType = null;
      let p = 1; // 0 = hidden/start, 1 = fully visible
      if (inActive) {
        tType = trIn.type;
        p = clamp(localT / inDur, 0, 1);
      } else if (outActive) {
        tType = trOut.type;
        p = clamp((clip.duration - localT) / outDur, 0, 1);
      }
      // Smooth cubic ease on transitions
      const e = p * p * (3 - 2 * p);

      colorWorkCtx.save();
      if (tType === 'dissolve') {
        colorWorkCtx.globalAlpha = e;
        colorWorkCtx.drawImage(srcCanvas, 0, 0, w, h);
      } else if (tType === 'wipeLeft') {
        colorWorkCtx.beginPath();
        colorWorkCtx.rect(0, 0, w * e, h);
        colorWorkCtx.clip();
        colorWorkCtx.drawImage(srcCanvas, 0, 0, w, h);
      } else if (tType === 'wipeRight') {
        colorWorkCtx.beginPath();
        colorWorkCtx.rect(w * (1 - e), 0, w * e, h);
        colorWorkCtx.clip();
        colorWorkCtx.drawImage(srcCanvas, 0, 0, w, h);
      } else if (tType === 'slideLeft') {
        colorWorkCtx.drawImage(srcCanvas, w * (1 - e), 0, w, h);
      } else if (tType === 'slideUp') {
        colorWorkCtx.drawImage(srcCanvas, 0, h * (1 - e), w, h);
      } else if (tType === 'zoomIn') {
        const s = 0.5 + 0.5 * e;
        colorWorkCtx.globalAlpha = e;
        colorWorkCtx.translate(w / 2, h / 2);
        colorWorkCtx.scale(s, s);
        colorWorkCtx.drawImage(srcCanvas, -w / 2, -h / 2, w, h);
      } else if (tType === 'dipBlack' || tType === 'dipWhite') {
        colorWorkCtx.drawImage(srcCanvas, 0, 0, w, h);
        colorWorkCtx.filter = 'none';
        colorWorkCtx.fillStyle = tType === 'dipWhite' ? '#ffffff' : '#000000';
        colorWorkCtx.globalAlpha = 1 - e;
        colorWorkCtx.fillRect(0, 0, w, h);
      } else {
        colorWorkCtx.drawImage(srcCanvas, 0, 0, w, h);
      }
      colorWorkCtx.restore();

      // Temperature tint & Vignette overlays
      colorWorkCtx.filter = 'none';
      if (hasColor && Math.abs(cg.temperature || 0) > 1) {
        const t = cg.temperature / 100;
        colorWorkCtx.save();
        colorWorkCtx.globalCompositeOperation = 'overlay';
        colorWorkCtx.fillStyle = t > 0 ? `rgba(255,160,60,${(t * 0.35).toFixed(3)})` : `rgba(60,150,255,${(-t * 0.35).toFixed(3)})`;
        colorWorkCtx.fillRect(0, 0, w, h);
        colorWorkCtx.restore();
      }
      if (hasColor && (cg.vignette || 0) > 1) {
        const v = clamp(cg.vignette / 100, 0, 1);
        const rad = Math.hypot(w / 2, h / 2);
        const g = colorWorkCtx.createRadialGradient(w / 2, h / 2, rad * (0.45 - v * 0.2), w / 2, h / 2, rad);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(1, `rgba(0,0,0,${(v * 0.85).toFixed(3)})`);
        colorWorkCtx.fillStyle = g;
        colorWorkCtx.fillRect(0, 0, w, h);
      }

      colorWorkCtx.restore();
      return colorWorkCanvas;
    };

    // ------------------------------------------------------------------------
    // 3. Pre-Compositions (Ctrl+Shift+C Nested Comps + Live Comp Tabs!)
    // ------------------------------------------------------------------------
    const ensureCompTabsBar = () => {
      const dock = document.getElementById('tl-dock');
      if (!dock) return null;
      const toolbar = dock.querySelector('.tl-toolbar');
      let bar = document.getElementById('chi-comp-tabs');
      if (!bar) {
        bar = document.createElement('div');
        bar.id = 'chi-comp-tabs';
        bar.className = 'chi-comp-tabs';
        bar.addEventListener('wheel', (e) => {
          if (Math.abs(e.deltaY) > 0 || Math.abs(e.deltaX) > 0) {
            e.preventDefault();
            bar.scrollLeft += (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * 0.85;
          }
        }, { passive: false });
      }
      if (toolbar) {
        const firstGroup = toolbar.querySelector('.tl-topbar-group');
        if (firstGroup) {
          if (bar.previousElementSibling !== firstGroup) {
            firstGroup.insertAdjacentElement('afterend', bar);
          }
        } else if (bar.parentElement !== toolbar) {
          toolbar.insertBefore(bar, toolbar.firstChild);
        }
      } else if (bar.parentElement !== dock) {
        dock.insertBefore(bar, dock.firstChild);
      }
      return bar;
    };

    tl.renderCompTabs = function () {
      const bar = ensureCompTabsBar();
      if (!bar) return;
      if (!this.preComps || this.preComps.length === 0) {
        bar.style.display = 'none';
        return;
      }
      bar.style.display = 'flex';
      const rootName = this.activeCompId === 'root' ? this.comp.name : (this._rootCompStash?.comp?.name || 'Comp 1');
      const tabs = [{ id: 'root', name: rootName }, ...this.preComps.map((pc) => ({ id: pc.id, name: pc.name }))];
      bar.innerHTML = tabs.map((t) => `
        <button type="button" class="chi-comp-tab ${this.activeCompId === t.id ? 'active' : ''}" data-comp-tab="${esc(t.id)}">
          <span>${esc(t.name)}</span>
        </button>
      `).join('');
      bar.querySelectorAll('[data-comp-tab]').forEach((b) => {
        b.onclick = () => this.switchActiveComp(b.dataset.compTab);
      });
    };

    tl.switchActiveComp = function (targetCompId) {
      if (targetCompId === this.activeCompId) return;
      try { this.pause(); } catch {}
      // Reset any in-flight rAF / AE caching pass locks cleanly before switching comp!
      if (this.rafId) {
        try { cancelAnimationFrame(this.rafId); } catch {}
        this.rafId = null;
      }
      this._aeStepGen = (this._aeStepGen || 0) + 1;
      this._aeStepInFlight = false;
      this._aeCachingPass = false;
      this._videosPausedForCache = false;
      this._lastRenderedPlayFrame = -1;
      this._uncachedRenderMs = 0;
      this._cachePaceScale = 1.0;
      this._videoFrameArrived = false;
      this._renderQueued = false;
      this.chiEngine?.cancelBackgroundCache?.();

      const prevCompId = this.activeCompId;

      // Save current comp state (bump _rev so parent comps immediately pick up edits!)
      if (this.activeCompId === 'root') {
        const prevRev = (this._rootCompStash?._rev || 0) + 1;
        this._rootCompStash = {
          comp: deepClone(this.comp),
          tracks: deepClone(this.tracks),
          clips: deepClone(this.clips),
          markers: deepClone(this.markers),
          _rev: prevRev,
        };
      } else {
        const pc = this.preComps.find((x) => x.id === this.activeCompId);
        if (pc) {
          pc.comp = deepClone(this.comp);
          pc.tracks = deepClone(this.tracks);
          pc.clips = deepClone(this.clips);
          pc.markers = deepClone(this.markers);
          pc._rev = (pc._rev || 0) + 1;
        }
      }
      this.invalidatePrecompCache?.(prevCompId);

      // Restore target comp state
      if (targetCompId === 'root' && this._rootCompStash) {
        this.comp = deepClone(this._rootCompStash.comp);
        this.tracks = deepClone(this._rootCompStash.tracks);
        this.clips = deepClone(this._rootCompStash.clips);
        this.markers = deepClone(this._rootCompStash.markers);
      } else {
        const pc = (this.preComps || []).find((x) => x.id === targetCompId);
        if (!pc) return;
        const fallbackDur = Math.max(0.5, Number(pc.duration || pc.comp?.duration) || 10);
        const safeComp = pc.comp ? deepClone(pc.comp) : {
          name: pc.name || 'Pre-comp',
          width: pc.width || 1920,
          height: pc.height || 1080,
          fps: pc.fps || 30,
          duration: fallbackDur,
          bgColor: pc.bgColor || '#000000',
          workIn: 0,
          workOut: fallbackDur,
        };
        pc.comp = safeComp;
        this.comp = deepClone(safeComp);
        this.tracks = deepClone(pc.tracks || []);
        this.clips = deepClone(pc.clips || []);
        this.markers = deepClone(pc.markers || []);
      }

      if (this.activeCompId && this.activeCompId !== targetCompId && !this._poppingCompNav) {
        if (!Array.isArray(this._compNavHistory)) this._compNavHistory = [];
        this._compNavHistory.push(this.activeCompId);
        if (this._compNavHistory.length > 24) this._compNavHistory.shift();
      }
      this.activeCompId = targetCompId;
      this.selectedClipIds.clear();
      this.selectedKeyframes.clear();
      this.playhead = clamp(this.playhead || 0, 0, Math.max(0.1, this.comp?.duration || 20));
      this._uncachedRenderMs = 0;

      // Ensure compCanvas/compCtx are still live after any dock/DOM mutations
      const liveCv = document.getElementById('tl-comp-canvas');
      if (liveCv && liveCv !== this.compCanvas) {
        this.compCanvas = liveCv;
        this.compCtx = liveCv.getContext('2d', { alpha: true });
      }

      try { this.reconcileClipMediaElements(); } catch {}
      try { this.syncMediaElementsForTime?.(this.playhead, false, true); } catch {}
      try { this.chiEngine?.onCompSwitched?.(); } catch {}
      try { this.updateCompPresetUI(); } catch {}
      try { this.resizeCompCanvas(false); } catch {}
      try { this.renderCompTabs(); } catch {}
      try { this.renderAll(); } catch {}
      try { this.requestCompRender(); } catch {}
    };
    tl.switchToComp = tl.switchActiveComp;

    tl.duplicateComposition = function (compId) {
      if (!compId) return null;
      this.pushUndo();
      let srcData = null;
      if (compId === this.activeCompId) {
        srcData = { comp: deepClone(this.comp), tracks: deepClone(this.tracks), clips: deepClone(this.clips), markers: deepClone(this.markers) };
      } else if (compId === 'root' && this._rootCompStash) {
        srcData = deepClone(this._rootCompStash);
      } else {
        const f = (this.preComps || []).find((x) => x.id === compId);
        if (f) srcData = deepClone(f);
      }
      if (!srcData) return null;
      const baseName = srcData.comp?.name || srcData.name || 'Comp';
      const newName = `${baseName} Copy`;
      const newId = uid('pcomp');
      const copy = {
        id: newId,
        name: newName,
        comp: { ...deepClone(srcData.comp), name: newName },
        tracks: deepClone(srcData.tracks || []),
        clips: deepClone(srcData.clips || []),
        markers: deepClone(srcData.markers || []),
      };
      this.preComps.push(copy);
      this.renderMediaBin?.();
      this.renderCompTabs?.();
      this.showToast(`Duplicated "${newName}"`);
      return copy;
    };

    tl.replacePrecompLayerSource = function (clipId, newCompId) {
      const clip = this.clips.find((c) => c.id === clipId);
      if (!clip || clip.kind !== 'precomp' || !newCompId || newCompId === this.activeCompId) return false;
      const targetMeta = this.getAllCompositionsMeta?.().find((m) => m.id === newCompId);
      if (!targetMeta) return false;
      this.pushUndo();
      clip.preCompId = newCompId;
      clip.name = targetMeta.name;
      this.renderTracks();
      this.renderFxDrawer();
      this.requestCompRender();
      this.showToast(`Replaced source with "${targetMeta.name}"`);
      return true;
    };

    tl.preComposeSelected = function (opts = null) {
      if (this.selectedClipIds.size === 0) {
        this.showToast('Select 1 or more layers to Pre-Compose');
        return null;
      }
      const selClips = this.clips.filter((c) => this.selectedClipIds.has(c.id));
      const canLeave = selClips.length === 1 && ['video', 'image', 'audio', 'solid', 'precomp', 'paint'].includes(selClips[0].kind);
      const defaultName = `Pre-comp ${(this.preComps?.length || 0) + 1}`;
      const parentName = this.comp?.name || 'Comp 1';

      const executePrecomp = ({ name, mode, adjustDuration, openNew }) => {
        this.pushUndo();
        const pcId = uid('pcomp');
        const pcName = (String(name || '').trim()) || defaultName;
        const useLeave = mode === 'leave' && canLeave;
        const minStart = Math.min(...selClips.map((c) => c.start));
        const maxEnd = Math.max(...selClips.map((c) => c.start + c.duration));
        const spanDur = Math.max(0.5, +(maxEnd - minStart).toFixed(4));

        let pcComp;
        let subTracks;
        let subClips;
        let pcClip;

        if (useLeave) {
          // AE "Leave all attributes in [Parent]":
          // New comp matches source layer's native dimensions; masks, effects, transforms & keyframes stay on parent layer!
          const orig = selClips[0];
          const media = orig.mediaId ? this.mediaBin.find((m) => m.id === orig.mediaId) : null;
          const nestedSrc = orig.preCompId
            ? (orig.preCompId === 'root' ? this._rootCompStash : (this.preComps || []).find((x) => x.id === orig.preCompId))
            : null;
          const nativeW = media?.width || nestedSrc?.comp?.width || this.comp.width;
          const nativeH = media?.height || nestedSrc?.comp?.height || this.comp.height;
          const srcDur = Math.max(0.5, +(orig.sourceDuration && orig.sourceDuration < 3500 ? orig.sourceDuration : orig.duration).toFixed(4));

          const innerTrackId = uid('trk');
          subTracks = [{ id: innerTrackId, name: orig.name, kind: orig.kind === 'audio' ? 'audio' : 'video', visible: true, muted: false, solo: false, locked: false }];
          const cleanInner = deepClone(orig);
          cleanInner.id = uid('clip');
          cleanInner.trackId = innerTrackId;
          cleanInner.start = 0;
          cleanInner.duration = srcDur;
          cleanInner.trimIn = 0;
          cleanInner.parentId = null;
          cleanInner.masks = [];
          cleanInner.effects = [];
          cleanInner.selectedEffectIdx = 0;
          cleanInner.colorGrade = null;
          cleanInner.transitionIn = null;
          cleanInner.transitionOut = null;
          cleanInner.trackMatte = null;
          cleanInner.transform = { x: 0, y: 0, z: 0, anchorX: 0, anchorY: 0, anchorZ: 0, scale: 100, scaleX: 100, scaleY: 100, scaleZ: 100, rotation: 0, rotX: 0, rotY: 0, opacity: 100, flipH: false, flipV: false, blendMode: 'source-over' };
          cleanInner.keyframes = { x: [], y: [], z: [], anchorX: [], anchorY: [], anchorZ: [], scale: [], scaleX: [], scaleY: [], scaleZ: [], rotation: [], rotX: [], rotY: [], opacity: [] };
          subClips = [cleanInner];

          pcComp = { ...deepClone(this.comp), name: pcName, width: nativeW, height: nativeH, duration: srcDur, workIn: 0, workOut: srcDur };
          this.preComps.push({ id: pcId, name: pcName, comp: pcComp, tracks: subTracks, clips: subClips, markers: [] });

          // Transform original layer in-place into a precomp layer keeping ALL masks, effects, transforms & keyframes!
          pcClip = orig;
          pcClip.kind = 'precomp';
          pcClip.preCompId = pcId;
          pcClip.mediaId = null;
          pcClip.name = pcName;
          pcClip.sourceDuration = srcDur;
          const trk = this.tracks.find((t) => t.id === orig.trackId);
          if (trk) trk.name = pcName;
        } else {
          // AE "Move all attributes into the new composition"
          const selTrackIds = new Set(selClips.map((c) => c.trackId));
          subTracks = deepClone(this.tracks.filter((t) => selTrackIds.has(t.id)));
          const timeShift = adjustDuration ? minStart : 0;
          const compDur = adjustDuration ? spanDur : Math.max(0.5, this.comp.duration);
          subClips = deepClone(selClips).map((c) => ({ ...c, start: Math.max(0, +(c.start - timeShift).toFixed(4)) }));
          pcComp = { ...deepClone(this.comp), name: pcName, duration: compDur, workIn: 0, workOut: compDur };
          this.preComps.push({ id: pcId, name: pcName, comp: pcComp, tracks: subTracks, clips: subClips, markers: [] });

          // Replace selected clips & empty tracks with a single clean Pre-Comp layer at the topmost selected track slot
          const firstIdx = Math.min(...selClips.map((c) => this.tracks.findIndex((t) => t.id === c.trackId)).filter((i) => i >= 0));
          this.clips = this.clips.filter((c) => !this.selectedClipIds.has(c.id));
          const usedTids = new Set(this.clips.map((c) => c.trackId));
          this.tracks = this.tracks.filter((t) => t.kind === 'folder' || usedTids.has(t.id));

          const hostTrack = { id: uid('trk'), name: pcName, kind: 'video', visible: true, muted: false, solo: false, locked: false };
          const insertIdx = Number.isFinite(firstIdx) ? clamp(firstIdx, 0, this.tracks.length) : 0;
          this.tracks.splice(insertIdx, 0, hostTrack);

          pcClip = {
            id: uid('clip'),
            trackId: hostTrack.id,
            mediaId: null,
            preCompId: pcId,
            kind: 'precomp',
            name: pcName,
            start: adjustDuration ? minStart : 0,
            duration: compDur,
            trimIn: 0,
            sourceDuration: compDur,
            speed: 1,
            volume: 1,
            fadeIn: 0,
            fadeOut: 0,
            parentId: null,
            is3D: false,
            continuouslyRasterize: false,
            transform: { x: 0, y: 0, z: 0, anchorX: 0, anchorY: 0, anchorZ: 0, scale: 100, scaleX: 100, scaleY: 100, scaleZ: 100, rotation: 0, rotX: 0, rotY: 0, opacity: 100, flipH: false, flipV: false, blendMode: 'source-over' },
            keyframes: { x: [], y: [], z: [], anchorX: [], anchorY: [], anchorZ: [], scale: [], scaleX: [], scaleY: [], scaleZ: [], rotation: [], rotX: [], rotY: [], opacity: [] },
            effects: [],
            selectedEffectIdx: 0,
          };
          this.clips.push(pcClip);
        }

        this.selectSingleClip(pcClip.id);
        this.renderMediaBin?.();
        this.renderCompTabs();
        this.renderAll();
        this.requestCompRender();
        if (openNew) this.switchActiveComp(pcId);
        return pcClip;
      };

      if (opts && typeof opts === 'object') {
        return executePrecomp({
          name: opts.name || defaultName,
          mode: opts.mode || (canLeave ? 'move' : 'move'),
          adjustDuration: opts.adjustDuration !== false,
          openNew: Boolean(opts.openNew),
        });
      }

      // Open clean minimal AE Pre-Compose Dialog!
      document.getElementById('chi-precomp-modal-bg')?.remove();
      const bg = document.createElement('div');
      bg.id = 'chi-precomp-modal-bg';
      bg.className = 'tl-modal-backdrop';
      bg.innerHTML = `
        <div class="tl-modal" style="width:420px; max-width:94vw;">
          <div class="tl-modal-header">
            <span>Pre-compose</span>
            <button type="button" id="chi-pc-close" class="tl-btn icon"><i class="ph ph-x"></i></button>
          </div>
          <div class="tl-modal-body" style="gap:10px;">
            <div class="tl-modal-row">
              <label>New composition name</label>
              <input id="chi-pc-name" class="tl-input" type="text" value="${esc(defaultName)}" style="width:210px;">
            </div>
            <div style="display:flex; flex-direction:column; gap:8px; padding:6px 0;">
              <label style="display:flex; align-items:flex-start; gap:8px; cursor:${canLeave ? 'pointer' : 'not-allowed'}; opacity:${canLeave ? '1' : '0.45'}; font-size:11px; color:var(--tl-text-bright);">
                <input type="radio" name="chi-pc-mode" value="leave" ${canLeave ? '' : 'disabled'}>
                <span>Leave all attributes in '${esc(parentName)}'</span>
              </label>
              <label style="display:flex; align-items:flex-start; gap:8px; cursor:pointer; font-size:11px; color:var(--tl-text-bright);">
                <input type="radio" name="chi-pc-mode" value="move" checked>
                <span>Move all attributes into the new composition</span>
              </label>
              <label id="chi-pc-adj-wrap" style="display:flex; align-items:center; gap:8px; margin-left:22px; cursor:pointer; font-size:10.5px; color:var(--tl-text);">
                <input type="checkbox" id="chi-pc-adj" checked>
                <span>Adjust composition duration to the time span of the selected layers</span>
              </label>
              <label style="display:flex; align-items:center; gap:8px; margin-top:4px; cursor:pointer; font-size:10.5px; color:var(--tl-text);">
                <input type="checkbox" id="chi-pc-open">
                <span>Open New Composition</span>
              </label>
            </div>
          </div>
          <div class="tl-modal-footer">
            <button type="button" id="chi-pc-cancel" class="tl-btn">Cancel</button>
            <button type="button" id="chi-pc-ok" class="tl-btn primary">OK</button>
          </div>
        </div>
      `;
      document.body.appendChild(bg);
      const close = () => {
        bg.remove();
        if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur?.();
      };
      const radios = bg.querySelectorAll('input[name="chi-pc-mode"]');
      const adjWrap = bg.querySelector('#chi-pc-adj-wrap');
      const syncModeUi = () => {
        const mode = bg.querySelector('input[name="chi-pc-mode"]:checked')?.value || 'move';
        adjWrap.style.opacity = mode === 'move' ? '1' : '0.4';
        bg.querySelector('#chi-pc-adj').disabled = mode !== 'move';
      };
      radios.forEach((r) => { r.onchange = syncModeUi; });
      syncModeUi();
      bg.onclick = (e) => { if (e.target === bg) close(); };
      bg.querySelector('#chi-pc-close').onclick = close;
      bg.querySelector('#chi-pc-cancel').onclick = close;
      const submit = () => {
        const mode = bg.querySelector('input[name="chi-pc-mode"]:checked')?.value || 'move';
        const res = executePrecomp({
          name: bg.querySelector('#chi-pc-name').value,
          mode,
          adjustDuration: bg.querySelector('#chi-pc-adj').checked,
          openNew: bg.querySelector('#chi-pc-open').checked,
        });
        close();
        return res;
      };
      bg.querySelector('#chi-pc-ok').onclick = submit;
      bg.querySelector('#chi-pc-name').onkeydown = (e) => {
        if (e.key === 'Enter') { e.preventDefault(); submit(); }
        else if (e.key === 'Escape') { e.preventDefault(); close(); }
      };
      setTimeout(() => { const n = bg.querySelector('#chi-pc-name'); n?.focus(); n?.select(); }, 20);
      return null;
    };

    const evalPrecompNestedTime = (clip, pcComp, localT) => {
      let nestedT;
      if (clip.timeRemapEnabled && clip.keyframes?.timeRemap?.length > 0) {
        nestedT = evalMskKf(localT, clip.keyframes.timeRemap, localT);
      } else {
        nestedT = (clip.trimIn || 0) + localT * (clip.speed || 1);
      }
      nestedT = clamp(nestedT, 0, Math.max(0.01, pcComp.duration || 3600));
      if (pcComp.preserveFpsWhenNested && pcComp.fps > 0) {
        nestedT = Math.floor(nestedT * pcComp.fps + 1e-4) / pcComp.fps;
      }
      return nestedT;
    };

    // Collapse Transformations (☀️ Switch ON for Precomps):
    // Concatenates transforms, keeps vectors razor-sharp & unclipped, and passes blend modes & adjustment layers into parent comp!
    tl.renderCollapsedPrecompToCtx = function (ctx, clip, parentWm, w, h, scale, localT = 0, timeSec = 0, parentOpacity = 1, depth = 0) {
      if (!clip || clip.kind !== 'precomp' || !clip.preCompId || depth >= 6) return false;
      const pc = clip.preCompId === 'root'
        ? this._rootCompStash
        : (this.preComps || []).find((x) => x.id === clip.preCompId);
      if (!pc) return false;

      const pcComp = pc.comp || { width: this.comp.width, height: this.comp.height, duration: clip.duration };
      const nestedT = evalPrecompNestedTime(clip, pcComp, localT);
      const pcTracks = pc.tracks || [];
      const pcClips = pc.clips || [];
      const hasSolo = pcTracks.some((t) => t.kind !== 'audio' && t.kind !== 'folder' && t.solo);
      const fldVis = new Map();
      for (const t of pcTracks) {
        if (t.kind === 'folder') fldVis.set(t.id, Boolean(t.visible));
      }

      const mulM = (p, c) => ({
        a: p.a * c.a + p.c * c.b,
        b: p.b * c.a + p.d * c.b,
        c: p.a * c.c + p.c * c.d,
        d: p.b * c.c + p.d * c.d,
        e: p.a * c.e + p.c * c.f + p.e,
        f: p.b * c.e + p.d * c.f + p.f,
      });

      const pcW = Math.max(64, Math.round((pcComp.width || this.comp.width) * scale));
      const pcH = Math.max(64, Math.round((pcComp.height || this.comp.height) * scale));

      const compositeSub = (targetCtx, srcCanvas, mode, alpha, cw, ch, drawFn = null) => {
        if (typeof this.compositeWithBlendMode === 'function') {
          this.compositeWithBlendMode(targetCtx, srcCanvas, mode || 'source-over', alpha, cw, ch, drawFn);
        } else {
          targetCtx.save();
          targetCtx.globalAlpha = alpha;
          targetCtx.globalCompositeOperation = mode || 'source-over';
          if (drawFn) drawFn(targetCtx, srcCanvas);
          else targetCtx.drawImage(srcCanvas, 0, 0, cw, ch);
          targetCtx.restore();
        }
      };

      for (let ti = pcTracks.length - 1; ti >= 0; ti--) {
        const t = pcTracks[ti];
        if (!t.visible || t.kind === 'audio' || t.kind === 'folder') continue;
        if (t.folderId && fldVis.get(t.folderId) === false) continue;
        if (hasSolo && !t.solo) continue;

        const act = pcClips.filter((c) => c.trackId === t.id && nestedT >= c.start && nestedT < c.start + c.duration);
        for (const sub of act) {
          if (sub.kind === 'null' || sub.kind === 'camera' || sub.kind === 'light') continue;
          const slt = nestedT - sub.start;
          const tr = sub.transform || {};
          let subOp = clamp(evalMskKf(tr.opacity ?? 100, sub.keyframes?.opacity, slt), 0, 100) / 100;
          if (sub.fadeIn > 0.005 && slt < sub.fadeIn) subOp *= clamp(slt / sub.fadeIn, 0, 1);
          if (sub.fadeOut > 0.005 && slt > sub.duration - sub.fadeOut) subOp *= clamp((sub.duration - slt) / sub.fadeOut, 0, 1);
          const effOp = subOp * parentOpacity;
          if (effOp <= 0.001) continue;

          // Adjustment layer inside collapsed precomp affects parent comp layers beneath!
          if (sub.kind === 'adjustment') {
            if (sub.effects && sub.effects.some((f) => f.enabled && f.effectId && f.effectId !== 'none')) {
              if (this.layerCanvas.width !== w || this.layerCanvas.height !== h) {
                this.layerCanvas.width = w; this.layerCanvas.height = h;
              }
              this.layerCtx.clearRect(0, 0, w, h);
              this.layerCtx.drawImage(ctx.canvas, 0, 0, w, h);
              let current = this.layerCanvas;
              for (const fx of sub.effects) {
                if (fx.enabled && fx.effectId && fx.effectId !== 'none') {
                  current = this.applyGrainradEffectToCanvas(current, this.evaluateClipEffectAt(sub, fx, slt), nestedT, false, { preserveAlpha: false, clip: sub, localT: slt });
                }
              }
              compositeSub(ctx, current, tr.blendMode || 'source-over', effOp, w, h);
            }
            continue;
          }

          const subM = this.getLocalMatrix2D(sub, nestedT);
          const combM = mulM(parentWm, subM);

          // Recursive collapsed precomp
          if (sub.kind === 'precomp' && sub.continuouslyRasterize === true && !(sub.effects?.some((f) => f.enabled && f.effectId !== 'none')) && !(sub.masks?.length > 0)) {
            this.renderCollapsedPrecompToCtx(ctx, sub, combM, w, h, scale, slt, nestedT, effOp, depth + 1);
            continue;
          }

          // Unclipped crisp vector pass-through (Shapes & Text rasterized directly at concatenated parent scale!)
          const subHasFx = Boolean(sub.effects?.some((f) => f.enabled && f.effectId && f.effectId !== 'none'));
          const subHasMask = Boolean(sub.masks && sub.masks.length > 0);
          const subNativeOp = typeof this.resolveNativeBlendOp === 'function' ? this.resolveNativeBlendOp(tr.blendMode || 'source-over') : (tr.blendMode || 'source-over');
          const subDirectOk = Boolean(subNativeOp && subNativeOp !== 'destination-in' && subNativeOp !== 'destination-out');
          if ((sub.kind === 'shape' || sub.kind === 'text') && subDirectOk && !subHasFx && !subHasMask) {
            ctx.save();
            ctx.globalAlpha = effOp;
            ctx.globalCompositeOperation = subNativeOp;
            ctx.translate(w / 2, h / 2);
            ctx.transform(combM.a, combM.b, combM.c, combM.d, combM.e * scale, combM.f * scale);
            ctx.translate(-pcW / 2, -pcH / 2);
            if (sub.kind === 'shape' && typeof this.renderShapeClipToCtx === 'function') {
              this.renderShapeClipToCtx(ctx, sub, pcW, pcH, scale, slt);
            } else if (sub.kind === 'text') {
              this.renderTextClipToCtx(ctx, sub, pcW, pcH, scale, slt, nestedT);
            }
            ctx.restore();
            continue;
          }

          let subLayer = sub.kind === 'precomp'
            ? this.renderClipSourceToLayer(sub, pcW, pcH, scale, slt, nestedT, depth + 1)
            : origRenderSource(sub, pcW, pcH, scale, slt, nestedT);
          if (!subLayer) continue;

          if (subHasFx) {
            for (const fx of sub.effects) {
              if (fx.enabled && fx.effectId && fx.effectId !== 'none') {
                subLayer = this.applyGrainradEffectToCanvas(subLayer, this.evaluateClipEffectAt(sub, fx, slt), nestedT, false, { preserveAlpha: true, clip: sub, localT: slt });
              }
            }
          }
          if (typeof this.applyClipColorAndTransition === 'function') {
            subLayer = this.applyClipColorAndTransition(sub, subLayer, pcW, pcH, scale, slt, nestedT);
          }
          if (typeof this.applyClipMaskAndMatte === 'function' && subHasMask) {
            subLayer = this.applyClipMaskAndMatte(sub, subLayer, pcW, pcH, scale, slt, nestedT);
          }

          compositeSub(ctx, subLayer, tr.blendMode || 'source-over', effOp, w, h, (tCtx, img) => {
            tCtx.translate(w / 2, h / 2);
            tCtx.transform(combM.a, combM.b, combM.c, combM.d, combM.e * scale, combM.f * scale);
            tCtx.drawImage(img, -pcW / 2, -pcH / 2, pcW, pcH);
          });
        }
      }
      return true;
    };

    // Render Pre-Comp clip source recursively WITH per-precomp LRU frame caching (ZERO double-rendering of unchanged frames!)
    const origRenderSource = tl.renderClipSourceToLayer.bind(tl);
    tl.renderClipSourceToLayer = function (clip, w, h, scale, localT = 0, timeSec = 0, depth = 0) {
      if (clip.kind === 'precomp' && clip.preCompId && depth < 6) {
        const pc = clip.preCompId === 'root'
          ? this._rootCompStash
          : (this.preComps || []).find((x) => x.id === clip.preCompId);
        if (!pc) return null;
        const pcComp = pc.comp || { width: this.comp.width, height: this.comp.height, duration: clip.duration };
        const nestedT = evalPrecompNestedTime(clip, pcComp, localT);
        const effScale = pcComp.preserveResWhenNested ? 1.0 : scale;
        const pw = Math.max(64, Math.round((pcComp.width || this.comp.width) * effScale));
        const ph = Math.max(64, Math.round((pcComp.height || this.comp.height) * effScale));
        const buf = getPrecompBuf(depth * 2, pw, ph);
        const pCtx = buf.ctx;

        // Per-precomp frame cache lookup keyed by (preCompId, quantTime, contentFingerprint, dims)
        const cacheAllowed = this.chiGraphics?.cacheEnabled !== false;
        const fpInfo = cacheAllowed ? computePrecompFingerprint(pc, clip.preCompId, nestedT, pw, ph, depth) : null;
        const cacheKey = fpInfo ? `${clip.preCompId}|${fpInfo.quantF}|${pw}x${ph}|${fpInfo.fpHex}` : null;

        if (cacheKey && precompFrameCache.has(cacheKey)) {
          const hit = precompFrameCache.get(cacheKey);
          // Refresh LRU recency
          precompFrameCache.delete(cacheKey);
          precompFrameCache.set(cacheKey, hit);
          precompCacheStats.hits++;

          if (pw === w && ph === h) {
            pCtx.save();
            pCtx.setTransform(1, 0, 0, 1, 0, 0);
            pCtx.globalCompositeOperation = 'source-over';
            pCtx.globalAlpha = 1;
            pCtx.clearRect(0, 0, pw, ph);
            pCtx.drawImage(hit.cv, 0, 0, pw, ph);
            pCtx.restore();
            return buf.cv;
          }
          const outBuf = getPrecompBuf(depth * 2 + 1, w, h);
          outBuf.ctx.save();
          outBuf.ctx.setTransform(1, 0, 0, 1, 0, 0);
          outBuf.ctx.globalCompositeOperation = 'source-over';
          outBuf.ctx.globalAlpha = 1;
          outBuf.ctx.clearRect(0, 0, w, h);
          const fit = Math.min(w / pw, h / ph);
          const dw = pw * fit;
          const dh = ph * fit;
          outBuf.ctx.drawImage(hit.cv, (w - dw) / 2, (h - dh) / 2, dw, dh);
          outBuf.ctx.restore();
          return outBuf.cv;
        }

        precompCacheStats.misses++;
        pCtx.save();
        pCtx.setTransform(1, 0, 0, 1, 0, 0);
        pCtx.globalCompositeOperation = 'source-over';
        pCtx.globalAlpha = 1;
        pCtx.clearRect(0, 0, pw, ph);
        pCtx.restore();

        const compositeSub = (targetCtx, srcCanvas, mode, alpha, cw, ch, drawFn = null) => {
          if (typeof this.compositeWithBlendMode === 'function') {
            this.compositeWithBlendMode(targetCtx, srcCanvas, mode || 'source-over', alpha, cw, ch, drawFn);
          } else {
            targetCtx.save();
            targetCtx.globalAlpha = alpha;
            targetCtx.globalCompositeOperation = mode || 'source-over';
            if (drawFn) drawFn(targetCtx, srcCanvas);
            else targetCtx.drawImage(srcCanvas, 0, 0, cw, ch);
            targetCtx.restore();
          }
        };

        const pcTracks = pc.tracks || [];
        const pcClips = pc.clips || [];
        const hasSolo = pcTracks.some((t) => t.kind !== 'audio' && t.kind !== 'folder' && t.solo);
        const fldVis = new Map();
        for (const t of pcTracks) {
          if (t.kind === 'folder') fldVis.set(t.id, Boolean(t.visible));
        }

        for (let ti = pcTracks.length - 1; ti >= 0; ti--) {
          const t = pcTracks[ti];
          if (!t.visible || t.kind === 'audio' || t.kind === 'folder') continue;
          if (t.folderId && fldVis.get(t.folderId) === false) continue;
          if (hasSolo && !t.solo) continue;

          const act = pcClips.filter((c) => c.trackId === t.id && nestedT >= c.start && nestedT < c.start + c.duration);
          for (const sub of act) {
            if (sub.kind === 'null' || sub.kind === 'camera' || sub.kind === 'light') continue;
            const slt = nestedT - sub.start;
            const tr = sub.transform || {};
            let subOp = clamp(evalMskKf(tr.opacity ?? 100, sub.keyframes?.opacity, slt), 0, 100) / 100;
            if (sub.fadeIn > 0.005 && slt < sub.fadeIn) subOp *= clamp(slt / sub.fadeIn, 0, 1);
            if (sub.fadeOut > 0.005 && slt > sub.duration - sub.fadeOut) subOp *= clamp((sub.duration - slt) / sub.fadeOut, 0, 1);
            if (subOp <= 0.001) continue;

            if (sub.kind === 'adjustment') {
              if (sub.effects && sub.effects.some((f) => f.enabled && f.effectId && f.effectId !== 'none')) {
                let current = buf.cv;
                for (const fx of sub.effects) {
                  if (fx.enabled && fx.effectId && fx.effectId !== 'none') {
                    current = this.applyGrainradEffectToCanvas(current, this.evaluateClipEffectAt(sub, fx, slt), nestedT, false, { preserveAlpha: false, clip: sub, localT: slt });
                  }
                }
                compositeSub(pCtx, current, tr.blendMode || 'source-over', subOp, pw, ph);
              }
              continue;
            }

            let subLayer = sub.kind === 'precomp'
              ? this.renderClipSourceToLayer(sub, pw, ph, effScale, slt, nestedT, depth + 1)
              : origRenderSource(sub, pw, ph, effScale, slt, nestedT);
            if (!subLayer) continue;

            if (sub.effects && sub.effects.length > 0) {
              for (const fx of sub.effects) {
                if (fx.enabled && fx.effectId && fx.effectId !== 'none') {
                  subLayer = this.applyGrainradEffectToCanvas(subLayer, this.evaluateClipEffectAt(sub, fx, slt), nestedT, false, { preserveAlpha: true, clip: sub, localT: slt });
                }
              }
            }
            if (typeof this.applyClipColorAndTransition === 'function') {
              subLayer = this.applyClipColorAndTransition(sub, subLayer, pw, ph, effScale, slt, nestedT);
            }
            if (typeof this.applyClipMaskAndMatte === 'function' && sub.masks && sub.masks.length > 0) {
              subLayer = this.applyClipMaskAndMatte(sub, subLayer, pw, ph, effScale, slt, nestedT);
            }

            const m = this.getLocalMatrix2D(sub, nestedT);
            compositeSub(pCtx, subLayer, tr.blendMode || 'source-over', subOp, pw, ph, (tCtx, img) => {
              tCtx.translate(pw / 2, ph / 2);
              tCtx.transform(m.a, m.b, m.c, m.d, m.e * effScale, m.f * effScale);
              tCtx.drawImage(img, -pw / 2, -ph / 2, pw, ph);
            });
          }
        }

        // Snapshot freshly rendered precomp frame into LRU cache (if all nested video frames were ready!)
        if (cacheKey && fpInfo && fpInfo.canCache && !this._isAdjustingFx && !this._drawingShape) {
          const maxEntries = getPrecompMaxCacheEntries(pw, ph);
          while (precompFrameCache.size >= maxEntries) {
            const oldestKey = precompFrameCache.keys().next().value;
            const oldest = precompFrameCache.get(oldestKey);
            if (oldest?.cv) { oldest.cv.width = 1; oldest.cv.height = 1; }
            precompFrameCache.delete(oldestKey);
          }
          const snapCv = document.createElement('canvas');
          snapCv.width = pw;
          snapCv.height = ph;
          const snapCtx = snapCv.getContext('2d', { alpha: true });
          snapCtx.drawImage(buf.cv, 0, 0, pw, ph);
          precompFrameCache.set(cacheKey, { cv: snapCv, compId: clip.preCompId, w: pw, h: ph });
        }

        if (pw === w && ph === h) return buf.cv;
        const outBuf = getPrecompBuf(depth * 2 + 1, w, h);
        outBuf.ctx.clearRect(0, 0, w, h);
        const fit = Math.min(w / pw, h / ph);
        const dw = pw * fit;
        const dh = ph * fit;
        outBuf.ctx.drawImage(buf.cv, (w - dw) / 2, (h - dh) / 2, dw, dh);
        return outBuf.cv;
      }
      return origRenderSource(clip, w, h, scale, localT, timeSec);
    };

    // ------------------------------------------------------------------------
    // 4. Reverse Layer, Freeze Frame & Recursive Nested Pre-Comp Video/Audio Playback!
    // ------------------------------------------------------------------------
    const origSyncMedia = tl.syncMediaElementsForTime.bind(tl);
    tl.syncMediaElementsForTime = function (timeSec, playing, forceSeek = false) {
      origSyncMedia(timeSec, playing, forceSeek);

      // Sync nested video & audio clips inside Pre-Compositions recursively!
      const nowMs = performance.now();
      const syncNestedCompClips = (compClips, compTracks, compTime, parentPlaying, parentSpeed, parentMuted, depth = 0) => {
        if (!Array.isArray(compClips) || depth > 6) return;
        const hasAudioSolo = (compTracks || []).some((t) => t.solo);
        for (const sub of compClips) {
          const trk = (compTracks || []).find((t) => t.id === sub.trackId);
          const inRange = compTime >= sub.start && compTime < sub.start + sub.duration;
          const localT = clamp(compTime - sub.start, 0, sub.duration);
          const subSpeed = clamp(sub.speed || 1, 0.25, 4.0) * parentSpeed;
          const subMuted = parentMuted || !trk || trk.muted || Boolean(sub.audioDetached) || (hasAudioSolo && !trk.solo) || (sub.kind === 'video' && !trk.visible);

          if (sub.kind === 'precomp' && sub.preCompId) {
            const pc = sub.preCompId === 'root' ? this._rootCompStash : (this.preComps || []).find((x) => x.id === sub.preCompId);
            if (pc) {
              const nextT = clamp((sub.trimIn || 0) + localT * (sub.speed || 1), 0, pc.comp?.duration || 3600);
              syncNestedCompClips(pc.clips, pc.tracks, nextT, parentPlaying && inRange, subSpeed, subMuted || !inRange, depth + 1);
            }
            continue;
          }

          if (sub.kind !== 'video' && sub.kind !== 'audio') continue;
          const el = this.ensureClipMediaElement(sub);
          if (!el) continue;
          const meta = this.clipSeekMeta.get(sub.id) || { lastSeekMs: 0, lastFrameCanvas: null };

          if (!inRange || !trk || (!trk.visible && sub.kind === 'video')) {
            if (!el.paused) try { el.pause(); } catch {}
            continue;
          }

          let targetSrcTime = clamp((sub.trimIn || 0) + localT * (sub.speed || 1), 0, Math.max(0, (sub.sourceDuration || el.duration || 100) - 0.02));
          if (sub.freezeFrame) {
            targetSrcTime = clamp(sub.freezeTime ?? sub.trimIn ?? 0, 0, Math.max(0, (el.duration || 10) - 0.02));
          } else if (sub.reversed) {
            const endT = Math.min(el.duration || sub.sourceDuration || 5, (sub.trimIn || 0) + sub.duration * (sub.speed || 1));
            targetSrcTime = clamp(endT - localT * (sub.speed || 1), 0, Math.max(0, (el.duration || 10) - 0.02));
          }

          const baseVolPct = (sub.volume ?? 1) * 100;
          const evalVolPct = (sub.keyframes?.volume?.length > 0) ? evalMskKf(baseVolPct, sub.keyframes.volume, localT) : baseVolPct;
          let vol = subMuted ? 0 : clamp(evalVolPct / 100, 0, 1);
          el.muted = vol <= 0.001;
          el.volume = clamp(vol, 0, 1);
          const targetRate = clamp(Math.abs(this.shuttleSpeed || 1) * subSpeed, 0.25, 4.0);
          if (Math.abs(el.playbackRate - targetRate) > 0.02) {
            try { el.playbackRate = targetRate; } catch {}
          }

          if (parentPlaying && this.shuttleSpeed > 0 && !sub.reversed && !sub.freezeFrame) {
            const drift = Math.abs(el.currentTime - targetSrcTime);
            const needSeek = el.ended || (forceSeek && drift > 0.04) || (drift > 0.75 && nowMs - meta.lastSeekMs > 1200 && !el.seeking);
            if (needSeek) {
              try { el.currentTime = targetSrcTime; meta.lastSeekMs = nowMs; } catch {}
            }
            if ((el.paused || el.ended) && el.readyState >= 2) el.play().catch(() => {});
          } else {
            if (!el.paused) try { el.pause(); } catch {}
            const drift = Math.abs(el.currentTime - targetSrcTime);
            if ((forceSeek && drift > 0.015) || (drift > 0.03 && !el.seeking)) {
              try { el.currentTime = targetSrcTime; meta.lastSeekMs = nowMs; } catch {}
            }
          }
        }
      };

      const hasTopSolo = this.tracks.some((t) => t.solo);
      for (const clip of this.clips) {
        if (clip.kind === 'precomp' && clip.preCompId) {
          const pc = clip.preCompId === 'root' ? this._rootCompStash : (this.preComps || []).find((x) => x.id === clip.preCompId);
          if (pc) {
            const trk = this.tracks.find((t) => t.id === clip.trackId);
            const inRange = timeSec >= clip.start && timeSec < clip.start + clip.duration;
            const localT = clamp(timeSec - clip.start, 0, clip.duration);
            const nestedT = clamp((clip.trimIn || 0) + localT * (clip.speed || 1), 0, pc.comp?.duration || 3600);
            const parentMuted = !trk || trk.muted || !trk.visible || (hasTopSolo && !trk.solo);
            syncNestedCompClips(pc.clips, pc.tracks, nestedT, playing && inRange, clamp(clip.speed || 1, 0.25, 4), parentMuted || !inRange, 0);
          }
          continue;
        }
        if (clip.kind !== 'video') continue;
        if (!clip.reversed && !clip.freezeFrame) continue;
        const el = this.clipMediaEls.get(clip.id);
        if (!el || el.readyState < 1) continue;
        if (timeSec < clip.start || timeSec >= clip.start + clip.duration) continue;
        const localT = clamp(timeSec - clip.start, 0, clip.duration);
        let targetSrcT = clip.trimIn + localT * (clip.speed || 1);
        if (clip.freezeFrame) {
          targetSrcT = clamp(clip.freezeTime ?? clip.trimIn, 0, Math.max(0, (el.duration || 10) - 0.02));
          if (!el.paused) el.pause();
        } else if (clip.reversed) {
          const endT = Math.min(el.duration || clip.sourceDuration || 5, clip.trimIn + clip.duration * (clip.speed || 1));
          targetSrcT = clamp(endT - localT * (clip.speed || 1), 0, Math.max(0, (el.duration || 10) - 0.02));
          if (!el.paused) el.pause();
        }
        if (Math.abs(el.currentTime - targetSrcT) > 0.03) {
          try { el.currentTime = targetSrcT; } catch {}
        }
      }
    };

    // ------------------------------------------------------------------------
    // 5. Viewport Guides Overlay (Safe Margins / Rule of Thirds / Grid)
    // ------------------------------------------------------------------------
    tl.drawMonitorGuidesOverlay = function (ctx, w, h) {
      if (this.guideMode === 'off') return;
      ctx.save();
      if (this.guideMode === 'safe') {
        ctx.strokeStyle = 'rgba(110, 181, 255, 0.45)';
        ctx.lineWidth = 1;
        ctx.setLineDash([5, 4]);
        // Action Safe (90%)
        ctx.strokeRect(w * 0.05, h * 0.05, w * 0.9, h * 0.9);
        // Title Safe (80%)
        ctx.strokeStyle = 'rgba(240, 196, 77, 0.5)';
        ctx.strokeRect(w * 0.1, h * 0.1, w * 0.8, h * 0.8);
        // Center crosshair
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(w / 2 - 14, h / 2); ctx.lineTo(w / 2 + 14, h / 2);
        ctx.moveTo(w / 2, h / 2 - 14); ctx.lineTo(w / 2, h / 2 + 14);
        ctx.stroke();
      } else if (this.guideMode === 'thirds') {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(w / 3, 0); ctx.lineTo(w / 3, h);
        ctx.moveTo((2 * w) / 3, 0); ctx.lineTo((2 * w) / 3, h);
        ctx.moveTo(0, h / 3); ctx.lineTo(w, h / 3);
        ctx.moveTo(0, (2 * h) / 3); ctx.lineTo(w, (2 * h) / 3);
        ctx.stroke();
      } else if (this.guideMode === 'grid') {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.lineWidth = 1;
        const step = Math.max(24, Math.round(w / 16));
        ctx.beginPath();
        for (let x = step; x < w; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
        for (let y = step; y < h; y += step) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
        ctx.stroke();
      }
      ctx.restore();
    };

    // ------------------------------------------------------------------------
    // 6. Live Stereo VU Meter + Motion Blur Toggle + Guides Button in UI
    // ------------------------------------------------------------------------
    const injectProUI = () => {
      // Master Comp Motion Blur button in Timeline Toolbar (placed right after New Folder so Graph Editor stays cleanly separated!)
      const folderBtn = document.getElementById('chi-tl-new-folder') || document.getElementById('tl-act-graph');
      if (folderBtn && !document.getElementById('chi-act-mblur')) {
        const mbBtn = document.createElement('button');
        mbBtn.type = 'button';
        mbBtn.id = 'chi-act-mblur';
        mbBtn.className = `tl-btn icon ${tl.comp.motionBlur ? 'active' : ''}`;
        mbBtn.title = 'Toggle Master Composition Motion Blur (180° Shutter)';
        mbBtn.innerHTML = '<i class="ph ph-aperture"></i>';
        mbBtn.onclick = (e) => {
          e.currentTarget.blur();
          tl.comp.motionBlur = !tl.comp.motionBlur;
          mbBtn.classList.toggle('active', !!tl.comp.motionBlur);
          tl.requestCompRender();
          tl.showToast(tl.comp.motionBlur ? 'Motion Blur ON (180°)' : 'Motion Blur OFF');
        };
        folderBtn.insertAdjacentElement('afterend', mbBtn);
      }

      // Remove any legacy inline VU meter (replaced by standalone Audio Levels dockable panel)
      document.getElementById('chi-vu-meter')?.remove();

      // Capture-phase double-click on Precomp clip bars OR Precomp layer headers in Timeline -> open immediately (even nested!)
      const tracksList = document.getElementById('tl-tracks-list');
      if (tracksList && !tracksList._chiPrecompDblWired) {
        tracksList._chiPrecompDblWired = true;
        tracksList.addEventListener('dblclick', (e) => {
          if (e.target.closest?.('button, input, select')) return;
          let clip = null;
          const clipEl = e.target.closest?.('.tl-clip[data-clip-id]');
          if (clipEl) {
            clip = tl.clips.find((c) => c.id === clipEl.dataset.clipId) || null;
          } else {
            const hdrEl = e.target.closest?.('.tl-track-header');
            const rowEl = hdrEl?.closest?.('.tl-track-row[data-track-id]');
            if (rowEl) {
              const tid = rowEl.dataset.trackId;
              clip = tl.clips.find((c) => c.trackId === tid && c.kind === 'precomp' && c.preCompId) || null;
            }
          }
          if (clip && clip.kind === 'precomp' && clip.preCompId) {
            e.preventDefault();
            e.stopPropagation();
            tl.switchActiveComp(clip.preCompId);
          }
        }, true);
      }

      // Guides Overlay Cycle Button in Monitor Bottom Bar
      const monRight = document.querySelector('#tl-monitor-bar .tl-monitor-bar-group:last-child');
      if (monRight && !document.getElementById('chi-guides-btn')) {
        const gBtn = document.createElement('button');
        gBtn.type = 'button';
        gBtn.id = 'chi-guides-btn';
        gBtn.className = 'tl-btn icon';
        gBtn.style.cssText = 'width:24px; height:24px; padding:0;';
        gBtn.title = "Viewport Guides: Off (')";
        gBtn.innerHTML = '<i class="ph ph-grid-four"></i>';
        gBtn.onclick = (e) => {
          e.currentTarget.blur();
          const order = ['off', 'safe', 'thirds', 'grid'];
          tl.guideMode = order[(order.indexOf(tl.guideMode) + 1) % order.length];
          const names = { off: 'Off', safe: 'Safe Margins', thirds: 'Rule of Thirds', grid: 'Grid' };
          gBtn.title = `Viewport Guides: ${names[tl.guideMode]} (')`;
          gBtn.classList.toggle('active', tl.guideMode !== 'off');
          tl.requestCompRender();
          tl.showToast(`Guides: ${names[tl.guideMode]}`, 1000);
        };
        const gridAnchor = document.getElementById('chi-3d-grid-btn');
        if (gridAnchor && gridAnchor.parentNode === monRight) monRight.insertBefore(gBtn, gridAnchor);
        else monRight.insertBefore(gBtn, monRight.firstChild);

        // Minimal AE Transparency Grid toggle button (checkerboard behind transparent comp pixels!)
        if (!document.getElementById('chi-trans-grid-btn')) {
          const tgBtn = document.createElement('button');
          tgBtn.type = 'button';
          tgBtn.id = 'chi-trans-grid-btn';
          tgBtn.className = 'tl-btn icon';
          tgBtn.style.cssText = 'width:24px; height:24px; padding:0;';
          tgBtn.title = 'Toggle Transparency Grid';
          tgBtn.innerHTML = '<i class="ph ph-checkerboard"></i>';
          tgBtn.onclick = (e) => {
            e.currentTarget.blur();
            tl.showTransparencyGrid = !tl.showTransparencyGrid;
            tgBtn.classList.toggle('active', tl.showTransparencyGrid);
            document.getElementById('tl-comp-canvas')?.classList.toggle('show-trans-grid', tl.showTransparencyGrid);
            tl.chiEngine?.invalidateAll?.();
            tl.requestCompRender();
          };
          monRight.insertBefore(tgBtn, gBtn);
        }
      }

      tl.renderCompTabs();
    };

    // ------------------------------------------------------------------------
    // 7. Inspector PROPS Sections: Masks, Track Matte, Color Grade, Transitions, Motion Blur & Time!
    // ------------------------------------------------------------------------
    const origRenderProps = tl.renderFxPropsTab.bind(tl);
    tl.renderFxPropsTab = function (body) {
      origRenderProps(body);
      const clip = this.getPrimarySelectedClip();
      if (!clip || clip.kind === 'audio') return;

      const wireCollapse = (secEl, key, defaultCol = false) => {
        const hdr = secEl.querySelector('.tl-fx-sec-hdr');
        const bd = secEl.querySelector('.tl-fx-sec-body');
        if (!hdr || !bd) return;
        const isCol = this.fxSectionCollapsed?.[key] !== undefined ? Boolean(this.fxSectionCollapsed[key]) : defaultCol;
        bd.classList.toggle('collapsed', isCol);
        const sign = hdr.querySelector('span:last-child');
        if (sign) sign.textContent = isCol ? '+' : '−';
        hdr.onclick = () => {
          const next = !bd.classList.contains('collapsed');
          if (!this.fxSectionCollapsed) this.fxSectionCollapsed = {};
          this.fxSectionCollapsed[key] = next;
          bd.classList.toggle('collapsed', next);
          if (sign) sign.textContent = next ? '+' : '−';
        };
      };

      const isSolidClip = Boolean(
        clip.kind === 'solid' ||
        clip.isSolid ||
        clip.solidProps ||
        (clip.mediaId && this.mediaBin.find((m) => m.id === clip.mediaId)?.isSolid)
      );

      // A) Masks Section (Cleanly Separated! Hidden on Solid Matte / Null / Camera / Light)
      if (clip.kind !== 'null' && clip.kind !== 'camera' && clip.kind !== 'light' && !isSolidClip) {
        const masks = clip.masks || [];
        const mSec = document.createElement('div');
        mSec.className = 'tl-fx-section';
        mSec.innerHTML = `
          <div class="tl-fx-sec-hdr"><span>Masks${masks.length ? ` (${masks.length})` : ''}</span><span>−</span></div>
          <div class="tl-fx-sec-body">
            <div style="display:flex; gap:4px;">
              <button type="button" id="chi-draw-msk-rect" class="tl-btn" style="flex:1; height:24px; font-size:10px;"><i class="ph ph-rectangle"></i><span>Rect</span></button>
              <button type="button" id="chi-draw-msk-ell" class="tl-btn" style="flex:1; height:24px; font-size:10px;"><i class="ph ph-circle"></i><span>Ellipse</span></button>
              <button type="button" id="chi-draw-msk-pen" class="tl-btn" style="flex:1; height:24px; font-size:10px;"><i class="ph ph-pen-nib"></i><span>Pen</span></button>
            </div>
            ${masks.map((m, idx) => `
              <div class="chi-mask-card" data-msk-idx="${idx}">
                <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:4px;">
                  <span style="font-size:10.5px; color:var(--tl-text-bright); font-weight:600;">Mask ${idx + 1}</span>
                  <div style="display:flex; gap:4px; align-items:center;">
                    <select class="tl-select" data-msk-mode="${idx}" style="height:20px; font-size:9.5px;">
                      <option value="add" ${(m.mode || 'add') === 'add' ? 'selected' : ''}>Add</option>
                      <option value="subtract" ${m.mode === 'subtract' ? 'selected' : ''}>Subtract</option>
                      <option value="intersect" ${m.mode === 'intersect' ? 'selected' : ''}>Intersect</option>
                      <option value="difference" ${m.mode === 'difference' ? 'selected' : ''}>Difference</option>
                      <option value="lighten" ${m.mode === 'lighten' ? 'selected' : ''}>Lighten</option>
                      <option value="darken" ${m.mode === 'darken' ? 'selected' : ''}>Darken</option>
                      <option value="none" ${m.mode === 'none' ? 'selected' : ''}>None</option>
                    </select>
                    <label style="font-size:9.5px; color:var(--tl-text); display:inline-flex; gap:3px; align-items:center; cursor:pointer;"><input type="checkbox" data-msk-inv="${idx}" ${m.inverted ? 'checked' : ''}>Inv</label>
                    <button type="button" class="tl-btn icon" data-msk-del="${idx}" style="width:18px; height:18px; font-size:9px;">✕</button>
                  </div>
                </div>
                ${m.shape !== 'path' ? `
                <div class="tl-prop-row">
                  <span class="tl-prop-lbl">Size</span>
                  <div class="tl-prop-pair">
                    <label class="tl-prop-field"><span>W</span><input type="number" data-msk-num="${idx}:width" value="${Math.round(m.width || 0)}" style="width:44px;"></label>
                    <label class="tl-prop-field"><span>H</span><input type="number" data-msk-num="${idx}:height" value="${Math.round(m.height || 0)}" style="width:44px;"></label>
                  </div>
                </div>` : ''}
                <div class="tl-prop-row" style="margin-top:3px;">
                  <span class="tl-prop-lbl">Feather / Op</span>
                  <div class="tl-prop-pair">
                    <label class="tl-prop-field"><span>F</span><input type="number" min="0" max="200" data-msk-num="${idx}:feather" value="${Math.round(m.feather || 0)}" style="width:44px;"></label>
                    <label class="tl-prop-field"><span>%</span><input type="number" min="0" max="100" data-msk-num="${idx}:opacity" value="${Math.round(m.opacity ?? 100)}" style="width:44px;"></label>
                  </div>
                </div>
                <div class="tl-prop-row" style="margin-top:3px;">
                  <span class="tl-prop-lbl">Expansion</span>
                  <label class="tl-prop-field"><span>px</span><input type="number" min="-300" max="300" data-msk-num="${idx}:expansion" value="${Math.round(m.expansion || 0)}" style="width:54px;"></label>
                </div>
              </div>
            `).join('')}
          </div>
        `;
        body.appendChild(mSec);
        wireCollapse(mSec, 'props_masks', false);

        mSec.querySelector('#chi-draw-msk-rect').onclick = () => {
          this.toolForceMaskOnShape = true;
          this.setShapeDrawTool?.('rect');
        };
        mSec.querySelector('#chi-draw-msk-ell').onclick = () => {
          this.toolForceMaskOnShape = true;
          this.setShapeDrawTool?.('ellipse');
        };
        mSec.querySelector('#chi-draw-msk-pen').onclick = () => {
          this.toolForceMaskOnShape = true;
          this._maskPenFinished = false;
          this.setChiTool?.('pen');
        };
        mSec.querySelectorAll('[data-msk-mode]').forEach((s) => {
          s.onchange = () => { this.pushUndo(); clip.masks[+s.dataset.mskMode].mode = s.value; this.renderTracks(); this.requestCompRender(); };
        });
        mSec.querySelectorAll('[data-msk-inv]').forEach((c) => {
          c.onchange = () => { this.pushUndo(); clip.masks[+c.dataset.mskInv].inverted = c.checked; this.renderTracks(); this.requestCompRender(); };
        });
        mSec.querySelectorAll('[data-msk-del]').forEach((b) => {
          b.onclick = () => { this.pushUndo(); clip.masks.splice(+b.dataset.mskDel, 1); this.renderTracks(); this.renderFxDrawer(); this.requestCompRender(); };
        });
        mSec.querySelectorAll('[data-msk-num]').forEach((inp) => {
          const [i, k] = inp.dataset.mskNum.split(':');
          inp.oninput = () => {
            const v = parseFloat(inp.value);
            if (!Number.isNaN(v)) {
              const m = clip.masks[+i];
              if (m) {
                if (k === 'feather' || k === 'opacity' || k === 'expansion') {
                  this.setClipPropValue(clip, `msk:${m.id}:${k}`, v);
                } else {
                  m[k] = v;
                  this.requestCompRender();
                }
              }
            }
          };
          this.bindScrubbyNumber(inp);
        });

        // A2) Track Matte Section (Cleanly Separated!)
        const tm = clip.trackMatte || { mode: 'none', sourceClipId: '' };
        const matteCandidates = this.clips.filter((c) => c.id !== clip.id && c.kind !== 'audio' && c.kind !== 'null' && c.kind !== 'camera' && c.kind !== 'light');
        const tmSec = document.createElement('div');
        tmSec.className = 'tl-fx-section';
        tmSec.innerHTML = `
          <div class="tl-fx-sec-hdr"><span>Track Matte</span><span>−</span></div>
          <div class="tl-fx-sec-body">
            <div class="tl-prop-row">
              <span class="tl-prop-lbl">Mode</span>
              <select id="chi-tm-mode" class="tl-select" style="width:146px;">
                <option value="none" ${tm.mode === 'none' ? 'selected' : ''}>None</option>
                <option value="alpha" ${tm.mode === 'alpha' ? 'selected' : ''}>Alpha Matte</option>
                <option value="alphaInv" ${tm.mode === 'alphaInv' ? 'selected' : ''}>Alpha Inverted</option>
                <option value="luma" ${tm.mode === 'luma' ? 'selected' : ''}>Luma Matte</option>
                <option value="lumaInv" ${tm.mode === 'lumaInv' ? 'selected' : ''}>Luma Inverted</option>
              </select>
            </div>
            ${tm.mode !== 'none' ? `
              <div class="tl-prop-row">
                <span class="tl-prop-lbl">Source</span>
                <select id="chi-tm-src" class="tl-select" style="width:146px;">
                  <option value="">Pick Layer...</option>
                  ${matteCandidates.map((c) => `<option value="${esc(c.id)}" ${tm.sourceClipId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
                </select>
              </div>` : ''}
          </div>
        `;
        body.appendChild(tmSec);
        wireCollapse(tmSec, 'props_matte', tm.mode === 'none');

        tmSec.querySelector('#chi-tm-mode').onchange = (e) => {
          this.pushUndo();
          clip.trackMatte = { mode: e.target.value, sourceClipId: tm.sourceClipId || (matteCandidates[0]?.id || '') };
          this.renderTracks();
          this.renderFxDrawer();
          this.requestCompRender();
        };
        const tmSrc = tmSec.querySelector('#chi-tm-src');
        if (tmSrc) tmSrc.onchange = () => { this.pushUndo(); clip.trackMatte.sourceClipId = tmSrc.value; this.requestCompRender(); };
      }

      // B) Cleanly Separated: Motion Blur & Time and Transitions (Color Grade removed from Props for clean minimalism!)
      if (clip.kind !== 'null' && clip.kind !== 'camera' && clip.kind !== 'light' && clip.kind !== 'adjustment') {
        const trIn = clip.transitionIn = { type: 'none', duration: 0.6, ...(clip.transitionIn || {}) };
        const trOut = clip.transitionOut = { type: 'none', duration: 0.6, ...(clip.transitionOut || {}) };

        // B1) Motion Blur & Time (Hidden on Solid Matte for minimal Props)
        if (!isSolidClip) {
          const mbSec = document.createElement('div');
          mbSec.className = 'tl-fx-section';
          mbSec.innerHTML = `
            <div class="tl-fx-sec-hdr"><span>Motion &amp; Time</span><span>−</span></div>
            <div class="tl-fx-sec-body">
              <div class="tl-prop-row">
                <span class="tl-prop-lbl">Motion Blur</span>
                <input id="chi-clip-mb" type="checkbox" ${clip.motionBlur ? 'checked' : ''} title="Motion Blur">
              </div>
              ${clip.kind === 'video' ? `
                <div class="tl-prop-row">
                  <span class="tl-prop-lbl">Time</span>
                  <div style="display:flex; gap:6px;">
                    <button type="button" id="chi-time-rev" class="tl-btn ${clip.reversed ? 'active' : ''}" style="height:22px; font-size:10px;">Reverse</button>
                    <button type="button" id="chi-time-frz" class="tl-btn ${clip.freezeFrame ? 'active' : ''}" style="height:22px; font-size:10px;">Freeze</button>
                  </div>
                </div>` : ''}
            </div>
          `;
          body.appendChild(mbSec);
          wireCollapse(mbSec, 'props_motion', false);

          mbSec.querySelector('#chi-clip-mb').onchange = (e) => {
            this.pushUndo();
            clip.motionBlur = e.target.checked;
            if (clip.motionBlur && !this.comp.motionBlur) {
              this.comp.motionBlur = true;
              document.getElementById('chi-act-mblur')?.classList.add('active');
            }
            this.renderTracks();
            this.requestCompRender();
          };
          const revBtn = mbSec.querySelector('#chi-time-rev');
          if (revBtn) revBtn.onclick = () => { this.pushUndo(); clip.reversed = !clip.reversed; this.renderFxDrawer(); this.requestCompRender(); };
          const frzBtn = mbSec.querySelector('#chi-time-frz');
          if (frzBtn) frzBtn.onclick = () => {
            this.pushUndo();
            clip.freezeFrame = !clip.freezeFrame;
            if (clip.freezeFrame) clip.freezeTime = clip.trimIn + clamp(this.playhead - clip.start, 0, clip.duration) * (clip.speed || 1);
            this.renderFxDrawer();
            this.requestCompRender();
          };
        }

        // B2) Transitions Section
        const trSec = document.createElement('div');
        trSec.className = 'tl-fx-section';
        trSec.innerHTML = `
          <div class="tl-fx-sec-hdr"><span>Transitions</span><span>−</span></div>
          <div class="tl-fx-sec-body">
            <div class="tl-prop-row">
              <span class="tl-prop-lbl">In</span>
              <div style="display:flex; gap:4px; align-items:center;">
                <select id="chi-trin-type" class="tl-select" style="width:116px;">
                  ${TRANSITION_TYPES.map((t) => `<option value="${t.id}" ${trIn.type === t.id ? 'selected' : ''}>${t.label}</option>`).join('')}
                </select>
                <label class="tl-prop-field"><input id="chi-trin-dur" type="number" min="0.1" max="5" step="0.1" value="${(trIn.duration || 0.6).toFixed(1)}" style="width:34px;"><span>s</span></label>
              </div>
            </div>
            <div class="tl-prop-row">
              <span class="tl-prop-lbl">Out</span>
              <div style="display:flex; gap:4px; align-items:center;">
                <select id="chi-trout-type" class="tl-select" style="width:116px;">
                  ${TRANSITION_TYPES.map((t) => `<option value="${t.id}" ${trOut.type === t.id ? 'selected' : ''}>${t.label}</option>`).join('')}
                </select>
                <label class="tl-prop-field"><input id="chi-trout-dur" type="number" min="0.1" max="5" step="0.1" value="${(trOut.duration || 0.6).toFixed(1)}" style="width:34px;"><span>s</span></label>
              </div>
            </div>
          </div>
        `;
        body.appendChild(trSec);
        wireCollapse(trSec, 'props_transitions', trIn.type === 'none' && trOut.type === 'none');

        trSec.querySelector('#chi-trin-type').onchange = (e) => { this.pushUndo(); trIn.type = e.target.value; this.requestCompRender(); };
        trSec.querySelector('#chi-trout-type').onchange = (e) => { this.pushUndo(); trOut.type = e.target.value; this.requestCompRender(); };
        const bindN = (rootEl, sel, fn) => {
          const el = rootEl.querySelector(sel);
          if (!el) return;
          el.oninput = () => { const v = parseFloat(el.value); if (!Number.isNaN(v)) { fn(v); this.requestCompRender(); } };
          this.bindScrubbyNumber(el);
        };
        bindN(trSec, '#chi-trin-dur', (v) => { trIn.duration = clamp(v, 0.05, 10); });
        bindN(trSec, '#chi-trout-dur', (v) => { trOut.duration = clamp(v, 0.05, 10); });
      }
    };

    // Add inline Open Pre-Comp action button & double-click tooltip on Precomp clip bars in Timeline!
    const origRenderTracksPro = tl.renderTracks.bind(tl);
    tl.renderTracks = function (...args) {
      origRenderTracksPro(...args);
      const list = document.getElementById('tl-tracks-list');
      if (!list) return;
      if (!list._chiPrecompDblWired) {
        list._chiPrecompDblWired = true;
        list.addEventListener('dblclick', (e) => {
          if (e.target.closest?.('button, input, select')) return;
          let clip = null;
          const clipEl = e.target.closest?.('.tl-clip[data-clip-id]');
          if (clipEl) {
            clip = this.clips.find((c) => c.id === clipEl.dataset.clipId) || null;
          } else {
            const hdrEl = e.target.closest?.('.tl-track-header');
            const rowEl = hdrEl?.closest?.('.tl-track-row[data-track-id]');
            if (rowEl) {
              const tid = rowEl.dataset.trackId;
              clip = this.clips.find((c) => c.trackId === tid && c.kind === 'precomp' && c.preCompId) || null;
            }
          }
          if (clip && clip.kind === 'precomp' && clip.preCompId) {
            e.preventDefault();
            e.stopPropagation();
            this.switchActiveComp(clip.preCompId);
          }
        }, true);
      }
      list.querySelectorAll('.tl-clip.kind-precomp[data-clip-id]').forEach((clipEl) => {
        if (clipEl.querySelector('.chi-precomp-open-btn')) return;
        const cid = clipEl.dataset.clipId;
        const clip = this.clips.find((c) => c.id === cid);
        if (!clip || !clip.preCompId) return;
        clipEl.title = `${clip.name} (Double-click to open Pre-Comp)`;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'chi-precomp-open-btn';
        btn.title = 'Open Pre-Comp';
        btn.innerHTML = '<i class="ph ph-arrow-square-out"></i>';
        btn.style.cssText = 'position:absolute;right:5px;top:50%;transform:translateY(-50%);width:17px;height:17px;padding:0;border:1px solid rgba(255,255,255,0.22);border-radius:3px;background:rgba(10,14,22,0.55);color:#e6eefc;display:inline-flex;align-items:center;justify-content:center;font-size:11px;cursor:pointer;z-index:4;';
        btn.onmousedown = (e) => { e.stopPropagation(); };
        btn.onclick = (e) => {
          e.stopPropagation();
          e.preventDefault();
          btn.blur();
          this.switchActiveComp(clip.preCompId);
        };
        clipEl.appendChild(btn);
      });
    };

    // Keyboard Shortcuts: Ctrl+Shift+C (Pre-Compose), ' (Cycle Guides)
    window.addEventListener('keydown', (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;
      if (document.querySelector('.tl-modal-backdrop')) return;
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.shiftKey && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        tl.preComposeSelected();
      } else if (e.shiftKey && e.key === 'Escape') {
        // Shift+Esc: Bounce back to previous parent composition (AE Composition Navigator!)
        if (Array.isArray(tl._compNavHistory) && tl._compNavHistory.length > 0) {
          e.preventDefault();
          const prevId = tl._compNavHistory.pop();
          tl._poppingCompNav = true;
          tl.switchActiveComp(prevId);
          tl._poppingCompNav = false;
        }
      } else if (mod && e.altKey && e.key.toLowerCase() === 't') {
        // Ctrl+Alt+T: Enable / Toggle Time Remapping on selected video or precomp layer!
        const c = tl.getPrimarySelectedClip();
        if (c && (c.kind === 'precomp' || c.kind === 'video')) {
          e.preventDefault();
          tl.pushUndo();
          c.timeRemapEnabled = !c.timeRemapEnabled;
          if (c.timeRemapEnabled) {
            c.keyframes = c.keyframes || {};
            if (!c.keyframes.timeRemap || c.keyframes.timeRemap.length === 0) {
              c.keyframes.timeRemap = [
                { id: uid('kf'), t: 0, v: c.trimIn || 0, mode: 'linear', bezier: [0.33, 0, 0.67, 1] },
                { id: uid('kf'), t: c.duration, v: Math.max(0.05, (c.trimIn || 0) + c.duration - (1 / (tl.comp.fps || 30))), mode: 'linear', bezier: [0.33, 0, 0.67, 1] },
              ];
            }
          }
          tl.renderTracks();
          tl.requestCompRender();
        }
      } else if (!mod && !e.altKey && e.key === "'") {
        e.preventDefault();
        document.getElementById('chi-guides-btn')?.click();
      }
    });

    // Pre-Render a nested Pre-Comp layer to video, import into Media Bin, and replace ONLY the timeline layer
    // while keeping the original composition intact in the Media Bin!
    tl.preRenderCompClip = async function (clip) {
      if (!clip || clip.kind !== 'precomp' || !clip.preCompId) return false;
      const pc = (this.preComps || []).find((p) => p.id === clip.preCompId);
      if (!pc) return false;

      const safeName = String(pc.name || 'precomp').replace(/[^a-z0-9_\- ]+/gi, '_').trim() || 'precomp';
      let outPath = null;
      try {
        const pickRes = await fetch('/api/export/pick-path', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ext: 'mp4', defaultName: `${safeName}_prerender` }),
        });
        const pickJson = await pickRes.json();
        outPath = pickJson?.path || null;
      } catch {}
      if (!outPath) return false;

      const prevActiveId = this.activeCompId || 'root';
      const origClipSnapshot = {
        id: clip.id,
        trackId: clip.trackId,
        start: clip.start,
        duration: clip.duration,
        trimIn: 0,
        speed: clip.speed ?? 1,
        volume: clip.volume ?? 1,
        fadeIn: clip.fadeIn ?? 0,
        fadeOut: clip.fadeOut ?? 0,
        parentId: clip.parentId || null,
        is3D: Boolean(clip.is3D),
        transform: JSON.parse(JSON.stringify(clip.transform || {})),
        keyframes: JSON.parse(JSON.stringify(clip.keyframes || {})),
        effects: JSON.parse(JSON.stringify(clip.effects || [])),
        masks: JSON.parse(JSON.stringify(clip.masks || [])),
        selectedEffectIdx: clip.selectedEffectIdx || 0,
        separatePosition: Boolean(clip.separatePosition),
        separateScale: Boolean(clip.separateScale),
        separateRotation: Boolean(clip.separateRotation),
      };

      const pill = document.createElement('div');
      pill.id = 'chi-prerender-pill';
      pill.style.cssText = 'position:fixed;right:18px;bottom:18px;z-index:99999;padding:8px 14px;border-radius:7px;background:var(--tl-panel,#181a1f);border:1px solid var(--tl-border,#323640);color:var(--tl-text-bright,#f1f5f9);font-family:Geist Mono,monospace;font-size:11px;box-shadow:0 8px 24px rgba(0,0,0,0.35);';
      pill.textContent = `Pre-rendering ${pc.name}... 0%`;
      document.body.appendChild(pill);

      this.pause();
      let sessionId = null;
      try {
        // Switch temporarily into the composition to render it cleanly at full resolution
        if (prevActiveId !== pc.id) this.switchActiveComp(pc.id);
        const w = Math.max(16, (this.comp.width || 1920) & ~1);
        const h = Math.max(16, (this.comp.height || 1080) & ~1);
        const fps = Math.max(1, Math.round(this.comp.fps || 30));
        const dur = Math.max(0.1, Number(this.comp.duration) || 5);
        const totalFrames = Math.max(1, Math.ceil(dur * fps));

        const startRes = await fetch('/api/export/start', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            outputPath: outPath,
            width: w,
            height: h,
            fps,
            codec: 'h264',
            bitrate: '16M',
            quality: 'high',
            hasAudio: false,
            keepAlpha: false,
          }),
        });
        const startJson = await startRes.json();
        if (!startJson?.sessionId) throw new Error(startJson?.error || 'Export start failed');
        sessionId = startJson.sessionId;

        const readCanvas = document.createElement('canvas');
        readCanvas.width = w; readCanvas.height = h;
        const readCtx = readCanvas.getContext('2d', { willReadFrequently: true });

        for (let f = 0; f < totalFrames; f++) {
          const t = f / fps;
          await this.chiEngine?.seekAllVideosToTime?.(t);
          this.renderFrameAt(t, true);
          readCtx.clearRect(0, 0, w, h);
          readCtx.drawImage(this.compCanvas, 0, 0, w, h);
          const rgba = readCtx.getImageData(0, 0, w, h).data;
          const fr = await fetch(`/api/export/frame?id=${encodeURIComponent(sessionId)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/octet-stream' },
            body: rgba,
          });
          if (!fr.ok) throw new Error('Frame write failed');
          if (f % 4 === 0 || f === totalFrames - 1) {
            const pct = Math.round(((f + 1) / totalFrames) * 100);
            pill.textContent = `Pre-rendering ${pc.name}... ${pct}%`;
            await new Promise((r) => setTimeout(r, 0));
          }
        }

        const finRes = await fetch(`/api/export/finish?id=${encodeURIComponent(sessionId)}`, { method: 'POST' });
        const finJson = await finRes.json();
        sessionId = null;
        if (!finJson?.ok) throw new Error(finJson?.error || 'Export finish failed');

        // Restore parent composition! Original preComp remains untouched in Media Bin!
        if ((this.activeCompId || 'root') !== prevActiveId) this.switchActiveComp(prevActiveId);

        const mediaUrl = `/media?path=${encodeURIComponent(finJson.outputPath)}`;
        const baseFile = finJson.outputPath.split(/[\\/]/).pop() || `${safeName}_prerender.mp4`;
        const mediaId = uid('med');
        const newMedia = {
          id: mediaId,
          kind: 'video',
          name: baseFile,
          path: finJson.outputPath,
          url: mediaUrl,
          width: w,
          height: h,
          fps,
          duration: dur,
          hasAudio: false,
          preRenderedFromCompId: pc.id,
        };
        this.mediaBin.push(newMedia);
        this.preloadMediaElement?.(newMedia);

        // Replace ONLY this timeline layer with the pre-rendered video clip
        this.pushUndo('Pre-Render Comp');
        const liveIdx = this.clips.findIndex((c) => c.id === origClipSnapshot.id);
        const videoClip = {
          ...origClipSnapshot,
          mediaId,
          kind: 'video',
          name: baseFile,
          sourceDuration: dur,
          preCompId: null,
        };
        if (liveIdx !== -1) this.clips[liveIdx] = videoClip;
        else this.clips.push(videoClip);

        this.selectSingleClip(videoClip.id);
        this.renderAll();
        this.requestCompRender();
        this.showToast?.(`Pre-rendered ${pc.name}`, 1800);
        return true;
      } catch (e) {
        if (sessionId) {
          try { await fetch(`/api/export/cancel?id=${encodeURIComponent(sessionId)}`, { method: 'POST' }); } catch {}
        }
        if ((this.activeCompId || 'root') !== prevActiveId) {
          try { this.switchActiveComp(prevActiveId); } catch {}
        }
        console.error('[Pre-Render failed]', e);
        this.showToast?.(`Pre-render failed: ${e.message || e}`, 2600);
        return false;
      } finally {
        pill.remove();
      }
    };

    // Preserve preComps when loading a .chi project & reset precomp cache cleanly
    const origLoadJson = tl.loadProjectJson.bind(tl);
    tl.loadProjectJson = async function (jsonStr) {
      this.invalidatePrecompCache?.();
      await origLoadJson(jsonStr);
      try {
        const parsed = JSON.parse(jsonStr);
        this.preComps = Array.isArray(parsed.preComps) ? parsed.preComps : [];
        this.activeCompId = 'root';
        this._rootCompStash = null;
        this.invalidatePrecompCache?.();
        this.renderCompTabs();
      } catch {}
    };

    injectProUI();
    setTimeout(injectProUI, 400);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', installCompositingPro);
  } else {
    installCompositingPro();
  }
  window.__installChiCompositingPro = installCompositingPro;
})();
