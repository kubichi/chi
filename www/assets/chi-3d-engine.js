/* ==========================================================================
   chi — True GPU 3D Space, 3D Layers, 13 Parametric 3D Primitives,
   3D Vector Extrusion (SVG / Shapes / Text / Footage), 3D Camera & Lights,
   Interactive RGB 3D Gizmo, Conditional 3D Toolbar & Raycast Picking!
   ========================================================================== */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { MTLLoader } from 'three/addons/loaders/MTLLoader.js';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const uid = (p) => `${p}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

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

const CAMERA_LENS_PRESETS = [
  { id: '15mm', label: '15mm Ultra Wide', focalLength: 15 },
  { id: '20mm', label: '20mm Wide', focalLength: 20 },
  { id: '24mm', label: '24mm Wide', focalLength: 24 },
  { id: '28mm', label: '28mm', focalLength: 28 },
  { id: '35mm', label: '35mm Cine', focalLength: 35 },
  { id: '50mm', label: '50mm Standard', focalLength: 50 },
  { id: '80mm', label: '80mm Portrait', focalLength: 80 },
  { id: '135mm', label: '135mm Telephoto', focalLength: 135 },
  { id: '200mm', label: '200mm Super Tele', focalLength: 200 },
];

function focalToVertFovDeg(focalMm, filmSizeMm = 36, aspect = 16 / 9) {
  const fl = Math.max(5, Number(focalMm) || 50);
  const fs = Math.max(8, Number(filmSizeMm) || 36);
  const sensorH = fs / Math.max(0.2, aspect);
  return clamp((2 * Math.atan(sensorH / (2 * fl)) * 180) / Math.PI, 4, 150);
}

function focalToHorizAovDeg(focalMm, filmSizeMm = 36) {
  const fl = Math.max(5, Number(focalMm) || 50);
  const fs = Math.max(8, Number(filmSizeMm) || 36);
  return clamp((2 * Math.atan(fs / (2 * fl)) * 180) / Math.PI, 4, 165);
}

function focalToZoomPx(focalMm, filmSizeMm = 36, compW = 1920) {
  const fl = Math.max(5, Number(focalMm) || 50);
  const fs = Math.max(8, Number(filmSizeMm) || 36);
  return Math.round((compW * fl) / fs);
}

function zoomPxToFocal(zoomPx, filmSizeMm = 36, compW = 1920) {
  const zp = Math.max(50, Number(zoomPx) || 2667);
  const fs = Math.max(8, Number(filmSizeMm) || 36);
  return Math.round(((zp * fs) / Math.max(1, compW)) * 10) / 10;
}

const PRIMITIVE_3D_TYPES = [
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

function defaultCameraProps() {
  return {
    twoNode: true,
    focalLength: 50,
    filmSize: 36,
    measureFilm: 'horizontal',
    fov: 22.6,
    poiX: 0,
    poiY: 0,
    poiZ: 0,
    near: 1,
    far: 20000,
    dofEnabled: false,
    focusDist: 2667,
    lockToZoom: false,
    aperture: 20,
    fStop: 5.6,
    blurLevel: 100,
    nearBlurLevel: 100,
    farBlurLevel: 100,
    affect2D: true,
  };
}

function defaultModel3DProps(geomType = 'box') {
  return {
    geomType,
    size: 240,
    width: 240,
    height: 240,
    depth: 240,
    tubeRadius: 42,
    innerRadius: 90,
    radiusTop: 100,
    radiusBottom: 100,
    segments: 36,
    radialSegments: 20,
    tubularSegments: 48,
    heightSegments: 24,
    arcDeg: 360,
    p: 2,
    q: 3,
    detail: 0,
    openEnded: false,
    color: '#d8e4f0',
    emissive: '#000000',
    metalness: 0.25,
    roughness: 0.35,
    wireframe: false,
    flatShading: false,
    autoSpinY: 0,
  };
}

function defaultExtrudeProps() {
  return {
    depth: 0,
    bevelEnabled: true,
    bevelThickness: 4,
    bevelSize: 3,
    bevelSegments: 3,
    useCustomSide: false,
    sideColor: '#3b82f6',
    metalness: 0.18,
    roughness: 0.38,
  };
}

function defaultLightProps(lightType = 'point') {
  return {
    lightType,
    color: '#ffffff',
    intensity: lightType === 'ambient' ? 0.8 : 2.4,
    angle: 45,
    penumbra: 0.35,
    decay: 0,
  };
}

function isSvgMedia(media) {
  if (!media) return false;
  const n = String(media.name || '').toLowerCase();
  const u = String(media.url || '').toLowerCase();
  const p = String(media.path || '').toLowerCase();
  return n.endsWith('.svg') || p.endsWith('.svg') || u.includes('.svg') || u.startsWith('data:image/svg+xml');
}

function darkenHex(hex, factor = 0.55) {
  try {
    const c = new THREE.Color(hex || '#cccccc');
    c.multiplyScalar(factor);
    return c;
  } catch {
    return new THREE.Color(0x555555);
  }
}

class Chi3DEngine {
  constructor(studio) {
    this.tl = studio;
    this.viewMode = 'active'; // 'active' | 'custom' | 'front' | 'top' | 'left' | 'right' | 'back'
    this.shadingMode = 'material'; // 'wireframe' | 'solid' | 'material' | 'rendered'
    this.gizmoMode = 'translate'; // 'translate' | 'rotate' | 'scale'
    this.gizmoSpace = 'local'; // 'local' | 'world' | 'view'
    this.showGrid = true;
    this._forceShowGrid = false;
    this._isNavDragging = false;
    this._wasdActive = false;
    this._assetReadyRev = 0;
    this.hoveredGizmoAxis = null;
    this.activeDrag = null;
    this.customYaw = 0.52;
    this.customPitch = 0.34;
    this.customDist = 1150;
    this.customTarget = new THREE.Vector3(0, 0, 0);
    this._solidMat = new THREE.MeshStandardMaterial({ color: 0xd0d6df, metalness: 0.04, roughness: 0.62, side: THREE.DoubleSide });
    this._wireMat = new THREE.MeshBasicMaterial({ color: 0x94a3b8, wireframe: true });
    this._gridTheme = '';

    this.renderer = null;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(39.6, 16 / 9, 1, 25000);
    this.raycaster = new THREE.Raycaster();
    this.gltfLoader = new GLTFLoader();
    this.objLoader = new OBJLoader();
    this.mtlLoader = new MTLLoader();
    this.svgLoader = new SVGLoader();
    this.gltfCache = new Map();
    this.objCache = new Map();
    this.svgCache = new Map(); // mediaId -> { status, data, bbox }
    this.extrudeCache = new Map(); // clipId -> { key, group }
    this.layerTextures = new Map();
    this.meshCache = new Map();
    this._modelInstances = new Map();
    this._lightHelpers = new Map();
    this.pickables = [];
    this.gridHelper = new THREE.GridHelper(3200, 24, 0x3b5978, 0x1b2430);
    this.gridHelper.position.y = -360;
    this._ready = false;
  }

  ensureRenderer(w, h) {
    if (!this.renderer) {
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
      this.renderer.setPixelRatio(1);
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this._ready = true;
    }
    const c = this.renderer.domElement;
    if (c.width !== w || c.height !== h) this.renderer.setSize(w, h, false);
    return this.renderer;
  }

  defaultCamZ() {
    const h = this.tl.comp.height || 1080;
    return -(h / (2 * Math.tan((39.6 * Math.PI) / 360)));
  }

  getWorldMatrix3D(clip, timeSec, depth = 0) {
    const r = this.tl.getLocalTransformRaw(clip, timeSec);
    const tPos = new THREE.Matrix4().makeTranslation(r.px, -r.py, -r.pz);
    const q = new THREE.Quaternion().setFromEuler(
      new THREE.Euler((r.rotXDeg * Math.PI) / 180, (-r.rotYDeg * Math.PI) / 180, (-r.rotDeg * Math.PI) / 180, 'YXZ')
    );
    const tRot = new THREE.Matrix4().makeRotationFromQuaternion(q);
    const sx = (r.scX || 1) * (r.flipH ? -1 : 1);
    const sy = (r.scY || 1) * (r.flipV ? -1 : 1);
    const sz = r.scZ || 1;
    const tScl = new THREE.Matrix4().makeScale(sx, sy, sz);
    const tAnc = new THREE.Matrix4().makeTranslation(-r.ax, r.ay, r.az);
    const local = new THREE.Matrix4().multiply(tPos).multiply(tRot).multiply(tScl).multiply(tAnc);
    if (!clip.parentId || depth > 16) return local;
    const parent = this.tl.clips.find((c) => c.id === clip.parentId);
    if (!parent) return local;
    return new THREE.Matrix4().multiplyMatrices(this.getWorldMatrix3D(parent, timeSec, depth + 1), local);
  }

  buildPrimitiveGeometry(mp, sz) {
    const type = mp.geomType || 'box';
    const s = Math.max(8, sz || mp.size || 240);
    const segs = clamp(Math.round(mp.segments ?? 36), 3, 160);
    const radSegs = clamp(Math.round(mp.radialSegments ?? 20), 3, 96);
    const tubSegs = clamp(Math.round(mp.tubularSegments ?? 48), 3, 200);
    const hSegs = clamp(Math.round(mp.heightSegments ?? 24), 2, 96);
    const arc = (clamp(Number(mp.arcDeg ?? 360), 10, 360) * Math.PI) / 180;
    const det = clamp(Math.round(mp.detail ?? 0), 0, 5);

    switch (type) {
      case 'sphere':
        return new THREE.SphereGeometry(s * 0.55, segs, hSegs, 0, arc);
      case 'torus': {
        const tube = clamp(Number(mp.tubeRadius ?? s * 0.16), 2, s * 0.9);
        return new THREE.TorusGeometry(s * 0.45, tube, radSegs, tubSegs, arc);
      }
      case 'torusknot': {
        const tube = clamp(Number(mp.tubeRadius ?? s * 0.11), 2, s * 0.6);
        const p = clamp(Math.round(mp.p ?? 2), 1, 12);
        const q = clamp(Math.round(mp.q ?? 3), 1, 12);
        return new THREE.TorusKnotGeometry(s * 0.36, tube, tubSegs, radSegs, p, q);
      }
      case 'circle':
        return new THREE.CircleGeometry(s * 0.58, segs, 0, arc);
      case 'ring': {
        const outer = s * 0.58;
        const inner = clamp(Number(mp.innerRadius ?? outer * 0.52), 2, outer - 2);
        return new THREE.RingGeometry(inner, outer, segs, clamp(Math.round(radSegs / 4), 1, 16), 0, arc);
      }
      case 'cylinder': {
        const rTop = Math.max(0, Number(mp.radiusTop ?? s * 0.4));
        const rBot = Math.max(0, Number(mp.radiusBottom ?? s * 0.4));
        const ht = Math.max(8, Number(mp.height ?? s * 0.95));
        return new THREE.CylinderGeometry(rTop, rBot, ht, segs, 1, !!mp.openEnded, 0, arc);
      }
      case 'cone': {
        const ht = Math.max(8, Number(mp.height ?? s * 0.95));
        return new THREE.ConeGeometry(s * 0.48, ht, segs, 1, !!mp.openEnded, 0, arc);
      }
      case 'capsule': {
        const ht = Math.max(8, Number(mp.height ?? s * 0.65));
        return new THREE.CapsuleGeometry(s * 0.3, ht, clamp(radSegs, 4, 32), segs);
      }
      case 'icosahedron':
        return new THREE.IcosahedronGeometry(s * 0.56, det);
      case 'octahedron':
        return new THREE.OctahedronGeometry(s * 0.56, det);
      case 'dodecahedron':
        return new THREE.DodecahedronGeometry(s * 0.56, det);
      case 'plane': {
        const pw = Math.max(8, Number(mp.width ?? s * 1.4));
        const ph = Math.max(8, Number(mp.height ?? s * 1.4));
        const ps = clamp(Math.round(mp.segments ?? 8), 1, 64);
        return new THREE.PlaneGeometry(pw, ph, ps, ps);
      }
      default: {
        const bw = Math.max(8, Number(mp.width ?? s));
        const bh = Math.max(8, Number(mp.height ?? s));
        const bd = Math.max(8, Number(mp.depth ?? s));
        const bs = clamp(Math.round(mp.segments ?? 1), 1, 24);
        return new THREE.BoxGeometry(bw, bh, bd, bs, bs, bs);
      }
    }
  }

  getOrLoadOBJ(media) {
    const key = media?.url || media?.path || '';
    if (!key) return null;
    const entry = this.objCache.get(key);
    if (entry) return entry.scene || null;
    const rec = { status: 'loading', scene: null, hasMtl: false, texCount: 0 };
    this.objCache.set(key, rec);

    const pathDir = (p) => {
      const s = String(p || '').replace(/\\/g, '/');
      const idx = s.lastIndexOf('/');
      return idx >= 0 ? s.slice(0, idx) : '';
    };
    const joinPath = (dir, rel) => {
      let cleanRel = String(rel || '').trim().replace(/^["']|["']$/g, '').replace(/\\/g, '/').replace(/^\.\//, '');
      // Strip any accidental origin prefix added by Three.js loaders
      if (/^https?:\/\//i.test(cleanRel)) {
        try { cleanRel = decodeURIComponent(new URL(cleanRel).pathname).replace(/^\/+/, ''); } catch {}
      }
      if (/^[a-zA-Z]:\//.test(cleanRel) || cleanRel.startsWith('/')) return cleanRel;
      return dir ? `${dir}/${cleanRel}` : cleanRel;
    };
    const objDir = pathDir(media.path || '');

    const makeMediaManager = (baseDir) => {
      const mgr = new THREE.LoadingManager();
      mgr.setURLModifier((u) => {
        if (!u || u.startsWith('data:') || u.startsWith('blob:') || u.includes('/media?path=')) return u;
        let rel = u;
        try {
          if (/^https?:\/\//i.test(u)) {
            const parsed = new URL(u);
            if (parsed.pathname === '/media' && parsed.searchParams.get('path')) return u;
            rel = decodeURIComponent(parsed.pathname).replace(/^\/+/, '');
          } else {
            rel = decodeURIComponent(u);
          }
        } catch {}
        const full = joinPath(baseDir, rel);
        return `/media?path=${encodeURIComponent(full)}`;
      });
      mgr.onLoad = () => {
        this._assetReadyRev = (this._assetReadyRev || 0) + 1;
        this.tl.requestCompRender();
      };
      return mgr;
    };

    const ensureTexSRGB = (tex) => {
      if (!tex) return null;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      return tex;
    };

    const finalizeObj = (root) => {
      if (!root) { rec.status = 'error'; return; }
      let texCount = 0;
      const toStandard = (oldMat) => {
        if (!oldMat) {
          return new THREE.MeshStandardMaterial({
            color: 0xd8e4f0, metalness: 0.04, roughness: 0.65, side: THREE.DoubleSide,
          });
        }
        if (oldMat.map) { ensureTexSRGB(oldMat.map); texCount++; }
        if (oldMat.emissiveMap) ensureTexSRGB(oldMat.emissiveMap);
        if (oldMat.isMeshStandardMaterial) {
          oldMat.side = THREE.DoubleSide;
          if (oldMat.map && oldMat.color && (oldMat.color.r + oldMat.color.g + oldMat.color.b) < 0.02) {
            oldMat.color.setHex(0xffffff);
          }
          oldMat.needsUpdate = true;
          return oldMat;
        }
        const rawCol = oldMat.color ? oldMat.color.clone() : new THREE.Color(0xd8e4f0);
        if (oldMat.map && (rawCol.r + rawCol.g + rawCol.b) < 0.02) rawCol.setHex(0xffffff);
        const isTrans = Boolean(oldMat.opacity !== undefined && oldMat.opacity < 0.995);
        return new THREE.MeshStandardMaterial({
          color: rawCol,
          map: oldMat.map || null,
          normalMap: oldMat.normalMap || null,
          bumpMap: oldMat.bumpMap || null,
          emissive: oldMat.emissive ? oldMat.emissive.clone() : new THREE.Color(0x000000),
          emissiveMap: oldMat.emissiveMap || null,
          alphaMap: oldMat.alphaMap || null,
          alphaTest: oldMat.alphaMap ? 0.2 : 0,
          transparent: isTrans,
          opacity: oldMat.opacity !== undefined ? oldMat.opacity : 1,
          depthWrite: !isTrans,
          metalness: 0.0,
          roughness: 0.72,
          side: THREE.DoubleSide,
        });
      };
      root.traverse((child) => {
        if (child.isMesh && child.geometry) {
          const nAttr = child.geometry.attributes?.normal;
          let badNorm = !nAttr || nAttr.count === 0;
          if (!badNorm && nAttr.count > 0) {
            let maxLen = 0;
            const checkN = Math.min(nAttr.count, 32);
            for (let i = 0; i < checkN; i++) {
              const l = Math.hypot(nAttr.getX(i), nAttr.getY(i), nAttr.getZ(i));
              if (l > maxLen) maxLen = l;
            }
            if (maxLen < 1e-4) badNorm = true;
          }
          if (badNorm) child.geometry.computeVertexNormals();
          if (Array.isArray(child.material)) child.material = child.material.map(toStandard);
          else child.material = toStandard(child.material);
        }
      });
      rec.texCount = texCount;
      const box = new THREE.Box3().setFromObject(root);
      const sz = new THREE.Vector3(), ctr = new THREE.Vector3();
      box.getSize(sz); box.getCenter(ctr);
      const norm = 360 / Math.max(sz.x, sz.y, sz.z, 0.001);
      const normGrp = new THREE.Group();
      root.position.sub(ctr);
      normGrp.add(root);
      normGrp.scale.setScalar(norm);
      const wrap = new THREE.Group();
      wrap.add(normGrp);
      rec.scene = wrap;
      rec.status = 'ready';
      this._assetReadyRev = (this._assetReadyRev || 0) + 1;
      this.tl.requestCompRender();
    };

    const parseObjWithMtl = (objText, mtlText = null, mtlDir = objDir) => {
      try {
        const loader = new OBJLoader();
        if (mtlText) {
          const mgr = makeMediaManager(mtlDir);
          const mLoader = new MTLLoader(mgr);
          // Normalize backslashes on map_* directives so Windows paths parse reliably
          const cleanMtl = mtlText.replace(/^(map_[A-Za-z_]+\s+)(.+)$/gm, (_, k, p) => k + p.trim().replace(/\\/g, '/'));
          const mats = mLoader.parse(cleanMtl, '');
          mats.preload();
          loader.setMaterials(mats);
          rec.hasMtl = true;
        }
        const root = loader.parse(objText);
        finalizeObj(root);
      } catch {
        rec.status = 'error';
      }
    };

    const objFetchUrl = media.path ? `/media?path=${encodeURIComponent(media.path)}` : media.url;
    fetch(objFetchUrl).then((r) => {
      if (!r.ok) throw new Error('OBJ fetch failed');
      return r.text();
    }).then((objText) => {
      if (!media.path) { parseObjWithMtl(objText, null, ''); return; }
      const mLib = objText.match(/^\s*mtllib\s+(.+)$/m);
      const candidates = [];
      if (mLib && mLib[1]) candidates.push(joinPath(objDir, mLib[1].trim()));
      const sameName = media.path.replace(/\.obj$/i, '.mtl');
      if (!candidates.includes(sameName)) candidates.push(sameName);

      const tryNextMtl = (idx) => {
        if (idx >= candidates.length) { parseObjWithMtl(objText, null, objDir); return; }
        const mp = candidates[idx];
        fetch(`/media?path=${encodeURIComponent(mp)}`).then((mr) => {
          if (!mr.ok) { tryNextMtl(idx + 1); return; }
          return mr.text().then((mtlText) => parseObjWithMtl(objText, mtlText, pathDir(mp)));
        }).catch(() => tryNextMtl(idx + 1));
      };
      tryNextMtl(0);
    }).catch(() => { rec.status = 'error'; });
    return null;
  }

  shouldShowFloorGrid(isExport = false) {
    if (!this.showGrid || isExport) return false;
    if (this._forceShowGrid) return true;
    if (this.viewMode !== 'active') return true;
    if (this.activeDrag || this._isNavDragging) return true;
    const tool = this.tl.activeTool;
    if (tool === '3d_orbit' || tool === '3d_pan' || tool === '3d_dolly' || tool === 'camera') return true;
    const sel = this.tl.getPrimarySelectedClip?.();
    return Boolean(sel && (sel.is3D || sel.kind === 'model3d' || sel.kind === 'camera' || sel.kind === 'light'));
  }

  getTopmostActiveCamera(timeSec) {
    const tl = this.tl;
    const order = new Map();
    for (let i = 0; i < tl.tracks.length; i++) order.set(tl.tracks[i].id, i);
    let best = null, bestIdx = Infinity;
    for (const c of tl.clips) {
      if (c.kind !== 'camera') continue;
      if (timeSec < c.start || timeSec >= c.start + c.duration) continue;
      const trk = tl.tracks.find((t) => t.id === c.trackId);
      if (!trk || !trk.visible) continue;
      const oi = order.get(c.trackId) ?? 9999;
      if (oi < bestIdx) { bestIdx = oi; best = c; }
    }
    return best;
  }

  getOrLoadGLB(url) {
    if (!url) return null;
    const entry = this.gltfCache.get(url);
    if (entry) return entry.scene || null;
    const rec = { status: 'loading', scene: null };
    this.gltfCache.set(url, rec);
    this.gltfLoader.load(
      url,
      (gltf) => {
        const root = gltf.scene || gltf.scenes?.[0];
        if (root) {
          const box = new THREE.Box3().setFromObject(root);
          const sz = new THREE.Vector3(), ctr = new THREE.Vector3();
          box.getSize(sz); box.getCenter(ctr);
          const norm = 360 / Math.max(sz.x, sz.y, sz.z, 0.001);
          const normGrp = new THREE.Group();
          root.position.sub(ctr);
          normGrp.add(root);
          normGrp.scale.setScalar(norm);
          const wrap = new THREE.Group();
          wrap.add(normGrp);
          rec.scene = wrap;
          rec.status = 'ready';
          this._assetReadyRev = (this._assetReadyRev || 0) + 1;
          this.tl.requestCompRender();
        }
      },
      undefined,
      () => { rec.status = 'error'; }
    );
    return null;
  }

  getOrLoadSvgData(media) {
    if (!media || !media.url) return null;
    const entry = this.svgCache.get(media.id);
    if (entry) return entry.status === 'ready' ? entry : null;
    const rec = { status: 'loading', data: null, vbW: media.width || 512, vbH: media.height || 512, minX: 0, minY: 0 };
    this.svgCache.set(media.id, rec);

    const parseText = (txt) => {
      try {
        const data = this.svgLoader.parse(txt);
        const vbM = txt.match(/viewBox=["']\s*([-\d.]+)[,\s]+([-\d.]+)[,\s]+([-\d.]+)[,\s]+([-\d.]+)\s*["']/i);
        if (vbM) {
          rec.minX = parseFloat(vbM[1]) || 0;
          rec.minY = parseFloat(vbM[2]) || 0;
          rec.vbW = parseFloat(vbM[3]) || media.width || 512;
          rec.vbH = parseFloat(vbM[4]) || media.height || 512;
        }
        rec.data = data;
        rec.status = 'ready';
        this._assetReadyRev = (this._assetReadyRev || 0) + 1;
        this.tl.requestCompRender();
      } catch {
        rec.status = 'error';
      }
    };

    if (media.url.startsWith('data:image/svg+xml')) {
      try {
        const comma = media.url.indexOf(',');
        const meta = media.url.slice(0, comma);
        const raw = media.url.slice(comma + 1);
        parseText(meta.includes('base64') ? atob(raw) : decodeURIComponent(raw));
      } catch {
        rec.status = 'error';
      }
    } else {
      fetch(media.url)
        .then((r) => r.text())
        .then(parseText)
        .catch(() => { rec.status = 'error'; });
    }
    return null;
  }

  disposeGroup(grp) {
    if (!grp) return;
    grp.traverse((child) => {
      if (child.geometry) child.geometry.dispose?.();
      if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose?.());
      else child.material?.dispose?.();
    });
  }

  // Build TRUE 3D Extruded SVG Mesh from SVGLoader paths!
  buildExtrudedSvgGroup(clip, media, ep, depth, opacity, compW, compH) {
    const svgRec = this.getOrLoadSvgData(media);
    if (!svgRec || !svgRec.data || !svgRec.data.paths || svgRec.data.paths.length === 0) return null;

    const bevOn = ep.bevelEnabled !== false && depth > 1;
    const bevT = bevOn ? clamp(Number(ep.bevelThickness ?? 4), 0, Math.min(40, depth * 0.45)) : 0;
    const bevS = bevOn ? clamp(Number(ep.bevelSize ?? 3), 0, 30) : 0;
    const bevSeg = bevOn ? clamp(Math.round(ep.bevelSegments ?? 3), 1, 8) : 1;

    const key = `svg|${media.id}|${depth.toFixed(1)}|${bevOn}|${bevT.toFixed(1)}|${bevS.toFixed(1)}|${bevSeg}|${ep.useCustomSide}|${ep.sideColor}|${(ep.metalness ?? 0.18).toFixed(2)}|${(ep.roughness ?? 0.38).toFixed(2)}|${opacity.toFixed(2)}|${compW}x${compH}`;
    let cached = this.extrudeCache.get(clip.id);
    if (cached && cached.key === key) return cached.group;
    if (cached) this.disposeGroup(cached.group);

    const inner = new THREE.Group();
    const fitScale = Math.min(compW / Math.max(1, svgRec.vbW), compH / Math.max(1, svgRec.vbH));
    const localDepth = depth / Math.max(0.01, fitScale);
    const localBevT = bevT / Math.max(0.01, fitScale);
    const localBevS = bevS / Math.max(0.01, fitScale);

    let meshCount = 0;
    svgRec.data.paths.forEach((svgPath, pIdx) => {
      const style = svgPath.userData?.style || {};
      const fillCol = style.fill;
      if (fillCol === 'none') return;
      const fillOp = style.fillOpacity !== undefined ? parseFloat(style.fillOpacity) : 1;
      if (fillOp <= 0.01) return;

      const shapes = SVGLoader.createShapes(svgPath);
      if (!shapes || shapes.length === 0) return;

      const frontColor = new THREE.Color(fillCol || svgPath.color || '#ffffff');
      const sideCol = ep.useCustomSide ? new THREE.Color(ep.sideColor || '#3b82f6') : frontColor.clone().multiplyScalar(0.62);
      const effOp = clamp(opacity * fillOp, 0, 1);

      const frontMat = new THREE.MeshStandardMaterial({
        color: frontColor,
        metalness: ep.metalness ?? 0.18,
        roughness: ep.roughness ?? 0.38,
        transparent: effOp < 0.999,
        opacity: effOp,
        side: THREE.DoubleSide,
      });
      const sideMat = new THREE.MeshStandardMaterial({
        color: sideCol,
        metalness: clamp((ep.metalness ?? 0.18) + 0.1, 0, 1),
        roughness: clamp((ep.roughness ?? 0.38) + 0.08, 0.05, 1),
        transparent: effOp < 0.999,
        opacity: effOp,
        side: THREE.DoubleSide,
      });

      const flipSvgShape = (rawShape) => {
        const pts = rawShape.getPoints(12);
        if (!pts || pts.length < 3) return null;
        const s = new THREE.Shape();
        s.moveTo(pts[0].x, -pts[0].y);
        for (let k = 1; k < pts.length; k++) s.lineTo(pts[k].x, -pts[k].y);
        s.closePath();
        if (rawShape.holes && rawShape.holes.length > 0) {
          for (const hole of rawShape.holes) {
            const hPts = hole.getPoints(10);
            if (hPts && hPts.length >= 3) {
              const hp = new THREE.Path();
              hp.moveTo(hPts[0].x, -hPts[0].y);
              for (let k = 1; k < hPts.length; k++) hp.lineTo(hPts[k].x, -hPts[k].y);
              hp.closePath();
              s.holes.push(hp);
            }
          }
        }
        return s;
      };

      for (const rawShape of shapes) {
        try {
          const shape = flipSvgShape(rawShape);
          if (!shape) continue;
          const geom = new THREE.ExtrudeGeometry(shape, {
            depth: localDepth,
            bevelEnabled: bevOn && localBevT > 0.05,
            bevelThickness: localBevT,
            bevelSize: localBevS,
            bevelSegments: bevSeg,
            curveSegments: 12,
          });
          geom.translate(0, 0, -localDepth * 0.5 + pIdx * 0.02);
          geom.computeVertexNormals();
          const mesh = new THREE.Mesh(geom, [frontMat, sideMat]);
          inner.add(mesh);
          meshCount++;
        } catch {}
      }
    });

    if (meshCount === 0) return null;

    // Positive uniform scale keeps outward +Z normals crisp & brightly lit!
    const cx = svgRec.minX + svgRec.vbW * 0.5;
    const cy = svgRec.minY + svgRec.vbH * 0.5;
    inner.position.set(-cx * fitScale, cy * fitScale, 0);
    inner.scale.set(fitScale, fitScale, fitScale);

    const wrap = new THREE.Group();
    wrap.add(inner);
    wrap.matrixAutoUpdate = false;
    this.extrudeCache.set(clip.id, { key, group: wrap });
    return wrap;
  }

  // Build TRUE 3D Extruded Shape Layer (Rect, Star, Polygon, Rounded Rect, Custom Bézier Pen Path!)
  buildExtrudedShapeGroup(clip, ep, depth, opacity, localT) {
    if (typeof this.tl.sampleShapePolyline !== 'function') return null;
    const sp = { ...(this.tl.defaultShapeProps?.() || {}), ...(clip.shapeProps || {}) };
    const kf = clip.keyframes || {};
    const ev = (k, def) => (kf[`shp:${k}`]?.length > 0 ? evalKf(sp[k] ?? def, kf[`shp:${k}`], localT) : (sp[k] ?? def));

    const sw = Math.max(2, Number(ev('width', 300)));
    const sh = Math.max(2, Number(ev('height', 220)));
    const roundness = Math.max(0, Number(ev('roundness', 0)));
    const ptsCount = Number(ev('points', 5));
    const innerPct = Number(ev('innerRadius', 48));
    const fillColor = String(ev('fillColor', '#ffffff'));
    const bevOn = ep.bevelEnabled !== false && depth > 1;
    const bevT = bevOn ? clamp(Number(ep.bevelThickness ?? 4), 0, Math.min(40, depth * 0.45)) : 0;
    const bevS = bevOn ? clamp(Number(ep.bevelSize ?? 3), 0, 30) : 0;
    const bevSeg = bevOn ? clamp(Math.round(ep.bevelSegments ?? 3), 1, 8) : 1;

    const pathSig = sp.type === 'path' ? JSON.stringify(sp.pathPoints || []) : '';
    const key = `shp|${sp.type}|${Math.round(sw)}|${Math.round(sh)}|${Math.round(roundness)}|${Math.round(ptsCount)}|${Math.round(innerPct)}|${fillColor}|${depth.toFixed(1)}|${bevOn}|${bevT.toFixed(1)}|${bevS.toFixed(1)}|${ep.useCustomSide}|${ep.sideColor}|${(ep.metalness ?? 0.18).toFixed(2)}|${(ep.roughness ?? 0.38).toFixed(2)}|${opacity.toFixed(2)}|${pathSig}`;
    let cached = this.extrudeCache.get(clip.id);
    if (cached && cached.key === key) return cached.group;
    if (cached) this.disposeGroup(cached.group);

    const { pts, closed } = this.tl.sampleShapePolyline(sp, sw, sh, roundness, ptsCount, innerPct, 1);
    if (!pts || pts.length < 3 || !closed) return null;

    const shape = new THREE.Shape();
    shape.moveTo(pts[0].x, -pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      shape.lineTo(pts[i].x, -pts[i].y);
    }
    shape.closePath();

    const geom = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: bevOn && bevT > 0.2,
      bevelThickness: bevT,
      bevelSize: bevS,
      bevelSegments: bevSeg,
      curveSegments: 12,
    });
    geom.translate(0, 0, -depth * 0.5);

    const frontMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(fillColor || '#ffffff'),
      metalness: ep.metalness ?? 0.18,
      roughness: ep.roughness ?? 0.38,
      transparent: opacity < 0.999,
      opacity,
      side: THREE.DoubleSide,
    });
    const sideMat = new THREE.MeshStandardMaterial({
      color: ep.useCustomSide ? new THREE.Color(ep.sideColor || '#3b82f6') : darkenHex(fillColor, 0.6),
      metalness: clamp((ep.metalness ?? 0.18) + 0.1, 0, 1),
      roughness: clamp((ep.roughness ?? 0.38) + 0.08, 0.05, 1),
      transparent: opacity < 0.999,
      opacity,
      side: THREE.DoubleSide,
    });

    const grp = new THREE.Group();
    grp.add(new THREE.Mesh(geom, [frontMat, sideMat]));
    grp.matrixAutoUpdate = false;
    this.extrudeCache.set(clip.id, { key, group: grp });
    return grp;
  }

  // Build Volumetric 3D Extruded Layer for Text / PNG Cutouts / Video / Solids!
  updateExtrudedTexturedLayer(clip, texRec, ep, depth, opacity, compW, compH) {
    const isSolidBox = clip.isSolid || clip.kind === 'video';
    const sideTint = ep.useCustomSide ? new THREE.Color(ep.sideColor || '#3b82f6') : new THREE.Color(0x8a95a8);
    const sig = `${isSolidBox ? 'box' : 'vol'}|${Math.round(depth)}|${compW}x${compH}|${ep.useCustomSide}|${ep.sideColor}`;

    if (!texRec.extGroup || texRec.extSig !== sig) {
      if (texRec.extGroup) this.disposeGroup(texRec.extGroup);
      const grp = new THREE.Group();
      grp.matrixAutoUpdate = false;

      if (isSolidBox) {
        const frontMat = new THREE.MeshBasicMaterial({ map: texRec.tex, transparent: true, opacity, side: THREE.DoubleSide });
        const sideMat = new THREE.MeshStandardMaterial({
          color: sideTint,
          metalness: ep.metalness ?? 0.18,
          roughness: ep.roughness ?? 0.42,
          transparent: opacity < 0.999,
          opacity,
        });
        const box = new THREE.Mesh(
          new THREE.BoxGeometry(compW, compH, depth),
          [sideMat, sideMat, sideMat, sideMat, frontMat, frontMat]
        );
        grp.add(box);
      } else {
        // Alpha-aware crisp volumetric 3D extrusion for Text & transparent PNG logos!
        const slices = clamp(Math.round(depth / 3), 8, 28);
        const planeGeo = new THREE.PlaneGeometry(compW, compH);
        const frontMat = new THREE.MeshBasicMaterial({
          map: texRec.tex, transparent: true, alphaTest: 0.08, opacity, side: THREE.DoubleSide,
        });
        const front = new THREE.Mesh(planeGeo, frontMat);
        front.position.z = depth * 0.5;
        grp.add(front);

        for (let i = 1; i < slices; i++) {
          const frac = i / slices;
          const shade = 0.48 + 0.24 * (1 - frac);
          const col = ep.useCustomSide
            ? new THREE.Color(ep.sideColor || '#3b82f6').multiplyScalar(0.65 + 0.35 * (1 - frac))
            : new THREE.Color(shade, shade, shade);
          const sMat = new THREE.MeshBasicMaterial({
            map: texRec.tex,
            color: col,
            transparent: true,
            alphaTest: 0.14,
            opacity,
            side: THREE.DoubleSide,
          });
          const sl = new THREE.Mesh(planeGeo, sMat);
          sl.position.z = depth * 0.5 - frac * depth;
          grp.add(sl);
        }
        const backMat = new THREE.MeshBasicMaterial({
          map: texRec.tex, color: new THREE.Color(0x666666), transparent: true, alphaTest: 0.08, opacity, side: THREE.DoubleSide,
        });
        const back = new THREE.Mesh(planeGeo, backMat);
        back.position.z = -depth * 0.5;
        grp.add(back);
      }

      texRec.extGroup = grp;
      texRec.extSig = sig;
    }

    texRec.extGroup.traverse((ch) => {
      if (ch.material) {
        const mats = Array.isArray(ch.material) ? ch.material : [ch.material];
        mats.forEach((m) => { m.opacity = opacity; });
      }
    });
    return texRec.extGroup;
  }

  hasAny3DInComp() {
    return this.tl.clips.some((c) => c.is3D || c.kind === 'model3d' || c.kind === 'camera' || c.kind === 'light');
  }

  hasActive3DContent(timeSec) {
    return this.tl.clips.some((c) => {
      if (timeSec < c.start || timeSec >= c.start + c.duration) return false;
      const trk = this.tl.tracks.find((t) => t.id === c.trackId);
      if (!trk || !trk.visible) return false;
      return c.is3D || c.kind === 'model3d' || c.kind === 'camera' || c.kind === 'light';
    });
  }

  projectToVp(vec3, canvasRect, vpRect) {
    const v = vec3.clone().project(this.camera);
    const sx = (canvasRect.left - vpRect.left) + ((v.x + 1) * 0.5) * canvasRect.width;
    const sy = (canvasRect.top - vpRect.top) + ((1 - v.y) * 0.5) * canvasRect.height;
    return { x: sx, y: sy, z: v.z };
  }

  hitTest3D(compX, compY) {
    if (!this._ready || this.pickables.length === 0) return null;
    const compW = this.tl.comp.width || 1920;
    const compH = this.tl.comp.height || 1080;
    const ndc = new THREE.Vector2((compX / compW) * 2 - 1, -(compY / compH) * 2 + 1);
    this.camera.updateMatrixWorld(true);
    this.raycaster.setFromCamera(ndc, this.camera);
    let bestClipId = null;
    let bestDist = Infinity;
    for (const item of this.pickables) {
      item.obj.matrixWorldNeedsUpdate = true;
      item.obj.updateMatrixWorld(true);
      const hits = this.raycaster.intersectObject(item.obj, true);
      if (hits.length > 0 && hits[0].distance < bestDist) {
        bestDist = hits[0].distance;
        bestClipId = item.clipId;
      }
    }
    if (bestClipId) return this.tl.clips.find((c) => c.id === bestClipId) || null;
    for (const item of this.pickables) {
      const box = new THREE.Box3().setFromObject(item.obj);
      const sphere = new THREE.Sphere();
      box.getBoundingSphere(sphere);
      if (sphere.radius > 0 && this.raycaster.ray.intersectsSphere(sphere)) {
        const d = sphere.center.distanceTo(this.camera.position);
        if (d < bestDist) { bestDist = d; bestClipId = item.clipId; }
      }
    }
    return bestClipId ? this.tl.clips.find((c) => c.id === bestClipId) || null : null;
  }

  ensureCameraReady() {
    const compW = this.tl.comp.width || 1920;
    const compH = this.tl.comp.height || 1080;
    if (this.camera.position.lengthSq() < 1) {
      this.camera.fov = 39.6;
      this.camera.aspect = compW / Math.max(1, compH);
      this.camera.near = 1;
      this.camera.far = 25000;
      this.camera.position.set(0, 0, -this.defaultCamZ());
      this.camera.up.set(0, 1, 0);
      this.camera.lookAt(0, 0, 0);
      this.camera.updateProjectionMatrix();
    }
    this.camera.updateMatrixWorld(true);
  }

  getPivotWorldTransform(clip, timeSec) {
    const r = this.tl.getLocalTransformRaw(clip, timeSec);
    const D2R = Math.PI / 180;
    const localQuat = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(r.rotXDeg * D2R, -r.rotYDeg * D2R, -r.rotDeg * D2R, 'YXZ')
    );
    let parentMat = new THREE.Matrix4();
    let parentQuat = new THREE.Quaternion();
    if (clip.parentId) {
      const parent = this.tl.clips.find((c) => c.id === clip.parentId);
      if (parent) {
        parentMat = this.getWorldMatrix3D(parent, timeSec, 1);
        const pp = new THREE.Vector3(), pq = new THREE.Quaternion(), ps = new THREE.Vector3();
        parentMat.decompose(pp, pq, ps);
        parentQuat = pq.normalize();
      }
    }
    const invParentMat = parentMat.clone().invert();
    const invParentQuat = parentQuat.clone().invert();
    const origin = new THREE.Vector3(r.px, -r.py, -r.pz).applyMatrix4(parentMat);
    const worldQuat = parentQuat.clone().multiply(localQuat).normalize();
    return { origin, worldQuat, localQuat, parentMat, invParentMat, parentQuat, invParentQuat, localRaw: r };
  }

  getGizmoBasis(clip, timeSec, spaceOverride = null) {
    const piv = this.getPivotWorldTransform(clip, timeSec);
    // Scale mode always operates in Local space; Translate/Rotate respect Local / World / View
    const effSpace = spaceOverride || (this.gizmoMode === 'scale' ? 'local' : (this.gizmoSpace || 'local'));
    let bx, by, bz;
    if (effSpace === 'world') {
      bx = new THREE.Vector3(1, 0, 0);
      by = new THREE.Vector3(0, 1, 0);
      bz = new THREE.Vector3(0, 0, 1);
    } else if (effSpace === 'view') {
      this.ensureCameraReady();
      const e = this.camera.matrixWorld.elements;
      bx = new THREE.Vector3(e[0], e[1], e[2]).normalize();
      by = new THREE.Vector3(e[4], e[5], e[6]).normalize();
      bz = new THREE.Vector3(e[8], e[9], e[10]).normalize();
    } else {
      // Local Space: strictly orthonormal basis from worldQuat (never contaminated by scale/shear!)
      bx = new THREE.Vector3(1, 0, 0).applyQuaternion(piv.worldQuat).normalize();
      by = new THREE.Vector3(0, 1, 0).applyQuaternion(piv.worldQuat).normalize();
      bz = new THREE.Vector3(0, 0, 1).applyQuaternion(piv.worldQuat).normalize();
    }
    return { ...piv, bx, by, bz, space: effSpace };
  }

  quatToChiEulerClosest(localQuat, prevRx, prevRy, prevRz) {
    const R2D = 180 / Math.PI;
    const e = new THREE.Euler().setFromQuaternion(localQuat, 'YXZ');
    const unwrap = (ang, ref) => {
      let v = ang;
      while (v - ref > 180) v -= 360;
      while (v - ref < -180) v += 360;
      return v;
    };
    return {
      rotX: Math.round(unwrap(e.x * R2D, prevRx) * 10) / 10,
      rotY: Math.round(unwrap(-e.y * R2D, prevRy) * 10) / 10,
      rotation: Math.round(unwrap(-e.z * R2D, prevRz) * 10) / 10,
    };
  }

  screenToRay(clientX, clientY, canvasRect) {
    this.ensureCameraReady();
    const ndcX = ((clientX - canvasRect.left) / Math.max(1, canvasRect.width)) * 2 - 1;
    const ndcY = -(((clientY - canvasRect.top) / Math.max(1, canvasRect.height)) * 2 - 1);
    this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);
    return this.raycaster.ray.clone();
  }

  getConstantGizmoScale(origin, canvasRect, targetPx = 78) {
    const dist = Math.max(20, origin.distanceTo(this.camera.position));
    const fovRad = ((this.camera.fov || 39.6) * Math.PI) / 180;
    const worldHeightAtDist = 2 * dist * Math.tan(fovRad * 0.5);
    const vpH = Math.max(180, canvasRect.height || 540);
    return (targetPx / vpH) * worldHeightAtDist;
  }

  projectSegmentClipped(a3, b3, canvasRect, vpRect) {
    const invCam = this.camera.matrixWorldInverse;
    const ca = a3.clone().applyMatrix4(invCam);
    const cb = b3.clone().applyMatrix4(invCam);
    const nearZ = -(this.camera.near || 1) - 8;
    if (ca.z > nearZ && cb.z > nearZ) return null;
    const pA = a3.clone();
    const pB = b3.clone();
    if (ca.z > nearZ) {
      const t = (nearZ - ca.z) / (cb.z - ca.z);
      pA.lerpVectors(a3, b3, clamp(t, 0, 1));
    } else if (cb.z > nearZ) {
      const t = (nearZ - cb.z) / (ca.z - cb.z);
      pB.lerpVectors(b3, a3, clamp(t, 0, 1));
    }
    return [this.projectToVp(pA, canvasRect, vpRect), this.projectToVp(pB, canvasRect, vpRect)];
  }

  is3DWorkspaceOpen() {
    const tl = this.tl;
    return Boolean(
      this.viewMode !== 'active' ||
      tl.is3DMode ||
      (this.hasAny3DInComp() && !tl._3dModeUserOff)
    );
  }

  getOrBuildLightHelper(clipId, lightType, colorHex) {
    let rec = this._lightHelpers.get(clipId);
    if (rec && rec.lightType === lightType) {
      if (rec.colorHex !== colorHex) {
        rec.colorHex = colorHex;
        rec.mat.color.set(colorHex || '#ffffff');
      }
      return rec.grp;
    }
    if (rec) this.disposeGroup(rec.grp);
    const grp = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(colorHex || '#ffffff'), wireframe: false });
    const lineMat = new THREE.LineBasicMaterial({ color: new THREE.Color(colorHex || '#ffffff') });
    // Core glowing bulb dot
    grp.add(new THREE.Mesh(new THREE.SphereGeometry(8, 12, 8), mat));
    if (lightType === 'spot') {
      // Conical lamp head flaring along local -Z
      const coneGeo = new THREE.ConeGeometry(22, 38, 12, 1, true);
      coneGeo.rotateX(Math.PI / 2);
      coneGeo.translate(0, 0, -19);
      const coneWire = new THREE.LineSegments(new THREE.WireframeGeometry(coneGeo), lineMat);
      coneGeo.dispose();
      grp.add(coneWire);
      const aimGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, -38), new THREE.Vector3(0, 0, -210)]);
      grp.add(new THREE.Line(aimGeo, lineMat));
    } else if (lightType === 'directional') {
      const ringGeo = new THREE.RingGeometry(13, 15, 20);
      grp.add(new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: mat.color, side: THREE.DoubleSide })));
      const rays = [];
      for (const [rx, ry] of [[0, 0], [-14, 0], [14, 0]]) {
        rays.push(new THREE.Vector3(rx, ry, -8), new THREE.Vector3(rx, ry, -165));
      }
      grp.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(rays), lineMat));
    } else {
      // Point / Ambient crisp starburst rays + halo ring
      const haloGeo = new THREE.TorusGeometry(17, 0.9, 6, 24);
      grp.add(new THREE.Mesh(haloGeo, mat));
      const pts = [];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * 20, Math.sin(a) * 20, 0), new THREE.Vector3(Math.cos(a) * 30, Math.sin(a) * 30, 0));
      }
      grp.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), lineMat));
    }
    rec = { grp, lightType, colorHex, mat, lineMat };
    this._lightHelpers.set(clipId, rec);
    return grp;
  }

  renderGizmoSvg(clip, canvasRect, vpRect) {
    this.ensureCameraReady();
    const basis = this.getGizmoBasis(clip, this.tl.playhead);
    const { origin, bx, by, bz } = basis;
    const camPos = this.camera.position;

    const p0 = this.projectToVp(origin, canvasRect, vpRect);
    const outOfView = p0.z > 1 || p0.z < -1 || p0.x < 12 || p0.x > vpRect.width - 12 || p0.y < 12 || p0.y > vpRect.height - 12;
    if (outOfView) {
      // Show a crisp clickable directional edge indicator so users can instantly jump back to the selected 3D object!
      const vcx = vpRect.width * 0.5, vcy = vpRect.height * 0.5;
      let dx = p0.x - vcx, dy = p0.y - vcy;
      if (p0.z > 1) { dx = -dx; dy = -dy; }
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len, uy = dy / len;
      const pad = 26;
      const maxX = Math.max(40, vcx - pad), maxY = Math.max(40, vcy - pad);
      const t = Math.min(Math.abs(ux) > 1e-4 ? maxX / Math.abs(ux) : 1e6, Math.abs(uy) > 1e-4 ? maxY / Math.abs(uy) : 1e6);
      const ex = clamp(vcx + ux * t, pad, vpRect.width - pad);
      const ey = clamp(vcy + uy * t, pad, vpRect.height - pad);
      const ang = (Math.atan2(uy, ux) * 180) / Math.PI;
      return `
        <g data-3d-focus="1" transform="translate(${ex.toFixed(1)}, ${ey.toFixed(1)})" style="cursor:pointer; pointer-events:all;">
          <circle r="14" fill="rgba(52,70,197,0.92)" stroke="#ffffff" stroke-width="1.5"/>
          <g transform="rotate(${ang.toFixed(1)})">
            <path d="M -4 -4.5 L 5 0 L -4 4.5 Z" fill="#ffffff"/>
          </g>
        </g>`;
    }

    const mode = this.gizmoMode || 'translate';
    const L = this.getConstantGizmoScale(origin, canvasRect, 78);
    const viewDir = camPos.clone().sub(origin).normalize();

    const COL_X = '#E53935';
    const COL_Y = '#43A047';
    const COL_Z = '#1E88E5';
    const COL_W = '#F1F5F9';
    const COL_HI = '#FFD600';

    const drag = this.activeDrag && this.activeDrag.clipId === clip.id ? this.activeDrag : null;
    const activeAx = drag ? drag.axis : null;
    const hoverAx = activeAx ? null : this.hoveredGizmoAxis;

    const colorFor = (axName, baseCol) => (activeAx === axName || hoverAx === axName ? COL_HI : baseCol);
    const alphaFor = (axName, baseAlpha = 1) => {
      if (!activeAx) return baseAlpha;
      return activeAx === axName ? 1 : 0.25;
    };

    const parts = [];

    // 0) Live Visual Drag Guides (infinite axis line / swept pie wedge / delta pill)
    if (drag) {
      if (drag.guideLineAxis) {
        const halfSpan = L * 40;
        const seg = this.projectSegmentClipped(
          drag.startWorldPos.clone().addScaledVector(drag.guideLineAxis, -halfSpan),
          drag.startWorldPos.clone().addScaledVector(drag.guideLineAxis, halfSpan),
          canvasRect, vpRect
        );
        if (seg) {
          parts.push(`<line x1="${seg[0].x.toFixed(1)}" y1="${seg[0].y.toFixed(1)}" x2="${seg[1].x.toFixed(1)}" y2="${seg[1].y.toFixed(1)}" stroke="${drag.guideColor || COL_HI}" stroke-width="1.25" stroke-opacity="0.55" stroke-dasharray="5 4" pointer-events="none"/>`);
        }
        const ps = this.projectToVp(drag.startWorldPos, canvasRect, vpRect);
        if (ps.z >= -1 && ps.z <= 1) {
          parts.push(`<circle cx="${ps.x.toFixed(1)}" cy="${ps.y.toFixed(1)}" r="3.5" fill="${COL_HI}" stroke="#0a0a0a" stroke-width="1" pointer-events="none"/>`);
        }
      } else if (drag.kind === 'planar' || drag.kind === 'screen') {
        const ps = this.projectToVp(drag.startWorldPos, canvasRect, vpRect);
        if (ps.z >= -1 && ps.z <= 1) {
          parts.push(`<line x1="${ps.x.toFixed(1)}" y1="${ps.y.toFixed(1)}" x2="${p0.x.toFixed(1)}" y2="${p0.y.toFixed(1)}" stroke="${COL_HI}" stroke-width="1.3" stroke-dasharray="4 3" stroke-opacity="0.7" pointer-events="none"/>`);
          parts.push(`<circle cx="${ps.x.toFixed(1)}" cy="${ps.y.toFixed(1)}" r="3" fill="${COL_HI}" pointer-events="none"/>`);
        }
      } else if (drag.kind === 'rotate' && drag.rotRefU && drag.rotRefV && Math.abs(drag.displayAngleRad || 0) > 0.002) {
        const R = L * 0.96;
        const ang = clamp(drag.displayAngleRad, -Math.PI * 2, Math.PI * 2);
        const steps = Math.max(8, Math.ceil((Math.abs(ang) / (Math.PI * 2)) * 60));
        const wedgePts = [`M ${p0.x.toFixed(1)} ${p0.y.toFixed(1)}`];
        let startVp = null, endVp = null;
        for (let i = 0; i <= steps; i++) {
          const a = (i / steps) * ang;
          const pt3 = origin.clone()
            .addScaledVector(drag.rotRefU, Math.cos(a) * R)
            .addScaledVector(drag.rotRefV, Math.sin(a) * R);
          const vp = this.projectToVp(pt3, canvasRect, vpRect);
          if (i === 0) startVp = vp;
          if (i === steps) endVp = vp;
          wedgePts.push(`L ${vp.x.toFixed(1)} ${vp.y.toFixed(1)}`);
        }
        wedgePts.push('Z');
        parts.push(`<path d="${wedgePts.join(' ')}" fill="rgba(255,214,0,0.22)" stroke="${COL_HI}" stroke-width="1.4" stroke-opacity="0.85" pointer-events="none"/>`);
        if (startVp) parts.push(`<line x1="${p0.x.toFixed(1)}" y1="${p0.y.toFixed(1)}" x2="${startVp.x.toFixed(1)}" y2="${startVp.y.toFixed(1)}" stroke="${COL_HI}" stroke-width="1.2" stroke-dasharray="3 2" stroke-opacity="0.7" pointer-events="none"/>`);
        if (endVp) parts.push(`<line x1="${p0.x.toFixed(1)}" y1="${p0.y.toFixed(1)}" x2="${endVp.x.toFixed(1)}" y2="${endVp.y.toFixed(1)}" stroke="${COL_HI}" stroke-width="1.8" pointer-events="none"/>`);
      }
    }

    const drawPlanarQuad = (uVec, vVec, excludedAxis, baseCol, axName) => {
      // Hide planar square when viewed edge-on (spec: abs(dot(viewDir, excludedAxis)) < 0.15)
      if (Math.abs(viewDir.dot(excludedAxis)) < 0.15 && activeAx !== axName) return '';
      const su = viewDir.dot(uVec) >= -0.05 ? 1 : -1;
      const sv = viewDir.dot(vVec) >= -0.05 ? 1 : -1;
      const lo = L * 0.25, hi = L * 0.48;
      const q0 = origin.clone().addScaledVector(uVec, lo * su).addScaledVector(vVec, lo * sv);
      const q1 = origin.clone().addScaledVector(uVec, hi * su).addScaledVector(vVec, lo * sv);
      const q2 = origin.clone().addScaledVector(uVec, hi * su).addScaledVector(vVec, hi * sv);
      const q3 = origin.clone().addScaledVector(uVec, lo * su).addScaledVector(vVec, hi * sv);
      const v0 = this.projectToVp(q0, canvasRect, vpRect);
      const v1 = this.projectToVp(q1, canvasRect, vpRect);
      const v2 = this.projectToVp(q2, canvasRect, vpRect);
      const v3 = this.projectToVp(q3, canvasRect, vpRect);
      const col = colorFor(axName, baseCol);
      const op = alphaFor(axName, 1);
      const isHi = activeAx === axName || hoverAx === axName;
      return `
        <polygon class="chi-3dg-plane" data-3d-axis="${axName}"
          points="${v0.x.toFixed(1)},${v0.y.toFixed(1)} ${v1.x.toFixed(1)},${v1.y.toFixed(1)} ${v2.x.toFixed(1)},${v2.y.toFixed(1)} ${v3.x.toFixed(1)},${v3.y.toFixed(1)}"
          fill="${col}" fill-opacity="${(isHi ? 0.42 : 0.22) * op}" stroke="${col}" stroke-opacity="${0.92 * op}" stroke-width="${isHi ? 1.8 : 1.3}"
          style="cursor:move; pointer-events:all;"/>`;
    };

    const drawArrow = (axisVec, baseCol, axName, label) => {
      const align = Math.abs(viewDir.dot(axisVec));
      if (align > 0.985 && activeAx !== axName) return null;
      const tip3 = origin.clone().addScaledVector(axisVec, L);
      const p1 = this.projectToVp(tip3, canvasRect, vpRect);
      const dx = p1.x - p0.x, dy = p1.y - p0.y;
      const len = Math.hypot(dx, dy);
      if (len < 4 && activeAx !== axName) return null;
      const ux = dx / Math.max(1, len), uy = dy / Math.max(1, len);
      const px = -uy, py = ux;
      const coneLen = Math.min(14, len * 0.42);
      const tipX = p1.x, tipY = p1.y;
      const baseX = tipX - ux * coneLen, baseY = tipY - uy * coneLen;
      const a1x = baseX + px * 5.2, a1y = baseY + py * 5.2;
      const a2x = baseX - px * 5.2, a2y = baseY - py * 5.2;
      const lblX = tipX + ux * 11, lblY = tipY + uy * 11;
      const col = colorFor(axName, baseCol);
      const fadeAlign = align > 0.92 && activeAx !== axName ? clamp((0.985 - align) / 0.065, 0.15, 1) : 1;
      const op = alphaFor(axName, fadeAlign);
      const isHi = activeAx === axName || hoverAx === axName;
      const svg = `
        <g class="chi-3dg-axis" data-3d-axis="${axName}" opacity="${op.toFixed(2)}" style="cursor:pointer; pointer-events:all;">
          <line x1="${p0.x.toFixed(1)}" y1="${p0.y.toFixed(1)}" x2="${tipX.toFixed(1)}" y2="${tipY.toFixed(1)}" stroke="transparent" stroke-width="15"/>
          <line x1="${p0.x.toFixed(1)}" y1="${p0.y.toFixed(1)}" x2="${baseX.toFixed(1)}" y2="${baseY.toFixed(1)}" stroke="${col}" stroke-width="${isHi ? 3.2 : 2.5}" stroke-linecap="round"/>
          <polygon points="${tipX.toFixed(1)},${tipY.toFixed(1)} ${a1x.toFixed(1)},${a1y.toFixed(1)} ${a2x.toFixed(1)},${a2y.toFixed(1)}" fill="${col}"/>
          <text x="${lblX.toFixed(1)}" y="${lblY.toFixed(1)}" fill="${col}" font-size="10.5" font-weight="700" font-family="Geist Mono, monospace" text-anchor="middle" dominant-baseline="central" style="pointer-events:none;">${label}</text>
        </g>`;
      return { depth: tip3.distanceTo(camPos), svg };
    };

    const drawScaleShaft = (axisVec, baseCol, axName, label) => {
      const align = Math.abs(viewDir.dot(axisVec));
      if (align > 0.985 && activeAx !== axName) return null;
      const stretch = (drag && drag.axis === axName && drag.visualScaleRatio) ? clamp(drag.visualScaleRatio, 0.22, 2.35) : 1;
      const tip3 = origin.clone().addScaledVector(axisVec, L * stretch);
      const p1 = this.projectToVp(tip3, canvasRect, vpRect);
      const dx = p1.x - p0.x, dy = p1.y - p0.y;
      const len = Math.hypot(dx, dy);
      if (len < 4 && activeAx !== axName) return null;
      const ux = dx / Math.max(1, len), uy = dy / Math.max(1, len);
      const lblX = p1.x + ux * 12, lblY = p1.y + uy * 12;
      const col = colorFor(axName, baseCol);
      const fadeAlign = align > 0.92 && activeAx !== axName ? clamp((0.985 - align) / 0.065, 0.15, 1) : 1;
      const op = alphaFor(axName, fadeAlign);
      const isHi = activeAx === axName || hoverAx === axName;
      const half = isHi ? 5.2 : 4.5;
      const svg = `
        <g class="chi-3dg-axis" data-3d-axis="${axName}" opacity="${op.toFixed(2)}" style="cursor:pointer; pointer-events:all;">
          <line x1="${p0.x.toFixed(1)}" y1="${p0.y.toFixed(1)}" x2="${p1.x.toFixed(1)}" y2="${p1.y.toFixed(1)}" stroke="transparent" stroke-width="15"/>
          <line x1="${p0.x.toFixed(1)}" y1="${p0.y.toFixed(1)}" x2="${p1.x.toFixed(1)}" y2="${p1.y.toFixed(1)}" stroke="${col}" stroke-width="${isHi ? 3.2 : 2.5}"/>
          <rect x="${(p1.x - half).toFixed(1)}" y="${(p1.y - half).toFixed(1)}" width="${(half * 2).toFixed(1)}" height="${(half * 2).toFixed(1)}" rx="1" fill="${col}" stroke="#0a0a0a" stroke-width="1"/>
          <text x="${lblX.toFixed(1)}" y="${lblY.toFixed(1)}" fill="${col}" font-size="10.5" font-weight="700" font-family="Geist Mono, monospace" text-anchor="middle" dominant-baseline="central" style="pointer-events:none;">${label}</text>
        </g>`;
      return { depth: tip3.distanceTo(camPos), svg };
    };

    const drawHemisphereRotRing = (uVec, vVec, baseCol, axName, label) => {
      const R = L * 0.96;
      const N = 72;
      const frontSegs = [];
      const backSegs = [];
      let curFront = [], curBack = [];
      let bestLabelPt = null;
      let bestLabelDot = -2;

      for (let i = 0; i <= N; i++) {
        const a = (i / N) * Math.PI * 2;
        const dir3 = uVec.clone().multiplyScalar(Math.cos(a)).addScaledVector(vVec, Math.sin(a));
        const visDot = dir3.dot(viewDir);
        const pt3 = origin.clone().addScaledVector(dir3, R);
        const vp = this.projectToVp(pt3, canvasRect, vpRect);
        const isFront = visDot >= -0.08;
        if (isFront) {
          curFront.push(vp);
          if (curBack.length >= 2) backSegs.push(curBack);
          curBack = [];
          if (visDot > bestLabelDot) { bestLabelDot = visDot; bestLabelPt = vp; }
        } else {
          curBack.push(vp);
          if (curFront.length >= 2) frontSegs.push(curFront);
          curFront = [];
        }
      }
      if (curFront.length >= 2) frontSegs.push(curFront);
      if (curBack.length >= 2) backSegs.push(curBack);
      if (frontSegs.length === 0 && backSegs.length === 0) return '';

      const toPath = (segs) => segs.map((seg) => seg.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')).join(' ');
      const dFront = toPath(frontSegs);
      const dBack = toPath(backSegs);
      const col = colorFor(axName, baseCol);
      const op = alphaFor(axName, 0.96);
      const isHi = activeAx === axName || hoverAx === axName;
      const lblHtml = bestLabelPt
        ? `<text x="${(bestLabelPt.x + 9).toFixed(1)}" y="${(bestLabelPt.y - 7).toFixed(1)}" fill="${col}" font-size="10" font-weight="700" font-family="Geist Mono, monospace" style="pointer-events:none;">${label}</text>`
        : '';
      return `
        <g class="chi-3dg-ring" data-3d-axis="${axName}" opacity="${op.toFixed(2)}" style="pointer-events:none;">
          ${dBack ? `<path d="${dBack}" fill="none" stroke="${col}" stroke-width="1.3" stroke-opacity="0.22" stroke-dasharray="3 3" stroke-linecap="round" pointer-events="none"/>` : ''}
          ${dFront ? `<path d="${dFront}" fill="none" stroke="transparent" stroke-width="12" stroke-linecap="round" style="cursor:grab; pointer-events:stroke;"/>
          <path d="${dFront}" fill="none" stroke="${col}" stroke-width="${isHi ? 3.5 : 2.6}" stroke-linecap="round" style="pointer-events:none;"/>` : ''}
          ${lblHtml}
        </g>`;
    };

    if (mode === 'rotate') {
      // Measure actual screen radius of L for outer screen ring & trackball sphere
      const camRight = new THREE.Vector3().setFromMatrixColumn(this.camera.matrixWorld, 0).normalize();
      const pEdge = this.projectToVp(origin.clone().addScaledVector(camRight, L * 0.96), canvasRect, vpRect);
      const rScreen = clamp(Math.hypot(pEdge.x - p0.x, pEdge.y - p0.y), 32, 160);
      const outerR = rScreen * 1.15;
      const tbOp = alphaFor('rotTrackball', 1);
      const scCol = colorFor('rotScreen', COL_W);
      const scOp = alphaFor('rotScreen', 0.88);
      const scHi = activeAx === 'rotScreen' || hoverAx === 'rotScreen';

      // Inner Trackball Sphere
      parts.push(`
        <circle cx="${p0.x.toFixed(1)}" cy="${p0.y.toFixed(1)}" r="${(rScreen * 0.96).toFixed(1)}"
          fill="rgba(255,255,255,${hoverAx === 'rotTrackball' || activeAx === 'rotTrackball' ? '0.09' : '0.03'})"
          stroke="${hoverAx === 'rotTrackball' || activeAx === 'rotTrackball' ? COL_HI : 'rgba(255,255,255,0.16)'}"
          stroke-width="1" stroke-dasharray="3 3" opacity="${tbOp.toFixed(2)}"
          data-3d-axis="rotTrackball" style="cursor:grab; pointer-events:all;"/>`);

      // Outer Screen-Space Rotation Ring (White)
      parts.push(`
        <g data-3d-axis="rotScreen" opacity="${scOp.toFixed(2)}" style="pointer-events:none;">
          <circle cx="${p0.x.toFixed(1)}" cy="${p0.y.toFixed(1)}" r="${outerR.toFixed(1)}" fill="none" stroke="transparent" stroke-width="14" style="cursor:grab; pointer-events:stroke;"/>
          <circle cx="${p0.x.toFixed(1)}" cy="${p0.y.toFixed(1)}" r="${outerR.toFixed(1)}" fill="none" stroke="${scCol}" stroke-width="${scHi ? 2.6 : 1.7}" style="pointer-events:none;"/>
        </g>`);

      // 3 Hemisphere-Clipped Rotation Rings aligned with Local/World/View orthonormal basis
      parts.push(drawHemisphereRotRing(by, bz, COL_X, 'rotX', 'X'));
      parts.push(drawHemisphereRotRing(bz, bx, COL_Y, 'rotY', 'Y'));
      parts.push(drawHemisphereRotRing(bx, by, COL_Z, 'rotZ', 'Z'));

      // Center pivot dot
      parts.push(`<circle cx="${p0.x.toFixed(1)}" cy="${p0.y.toFixed(1)}" r="4" fill="#ffffff" stroke="#0a0a0a" stroke-width="1.4" pointer-events="none"/>`);
    } else if (mode === 'scale') {
      // Planar scale squares (Local space)
      parts.push(drawPlanarQuad(bx, by, bz, COL_Z, 'scXY'));
      parts.push(drawPlanarQuad(by, bz, bx, COL_X, 'scYZ'));
      parts.push(drawPlanarQuad(bx, bz, by, COL_Y, 'scXZ'));

      // Depth-sorted scale shafts (back-to-front)
      const shafts = [
        drawScaleShaft(bx, COL_X, 'scX', 'X'),
        drawScaleShaft(by, COL_Y, 'scY', 'Y'),
        drawScaleShaft(bz, COL_Z, 'scZ', 'Z'),
      ].filter(Boolean).sort((a, b) => b.depth - a.depth);
      shafts.forEach((s) => parts.push(s.svg));

      // Center uniform scale cube
      const cCol = colorFor('scAll', COL_W);
      const cOp = alphaFor('scAll', 1);
      parts.push(`<rect x="${(p0.x - 6).toFixed(1)}" y="${(p0.y - 6).toFixed(1)}" width="12" height="12" rx="1.5" fill="${activeAx === 'scAll' || hoverAx === 'scAll' ? 'rgba(255,214,0,0.35)' : 'rgba(255,255,255,0.18)'}" stroke="${cCol}" stroke-width="1.8" opacity="${cOp.toFixed(2)}" data-3d-axis="scAll" style="cursor:nwse-resize; pointer-events:all;"/>`);
    } else {
      // Translate Mode: 3 planar squares (XY=Blue, YZ=Red, XZ=Green)
      parts.push(drawPlanarQuad(bx, by, bz, COL_Z, 'moveXY'));
      parts.push(drawPlanarQuad(by, bz, bx, COL_X, 'moveYZ'));
      parts.push(drawPlanarQuad(bx, bz, by, COL_Y, 'moveXZ'));

      // Depth-sorted axis arrows (back-to-front)
      const arrows = [
        drawArrow(bx, COL_X, 'moveX', 'X'),
        drawArrow(by, COL_Y, 'moveY', 'Y'),
        drawArrow(bz, COL_Z, 'moveZ', 'Z'),
      ].filter(Boolean).sort((a, b) => b.depth - a.depth);
      arrows.forEach((a) => parts.push(a.svg));

      // Center white free/screen-plane drag handle
      const cCol = colorFor('moveScreen', COL_W);
      const cOp = alphaFor('moveScreen', 1);
      parts.push(`<circle cx="${p0.x.toFixed(1)}" cy="${p0.y.toFixed(1)}" r="6.5" fill="${activeAx === 'moveScreen' || hoverAx === 'moveScreen' ? 'rgba(255,214,0,0.35)' : 'rgba(255,255,255,0.16)'}" stroke="${cCol}" stroke-width="1.8" opacity="${cOp.toFixed(2)}" data-3d-axis="moveScreen" style="cursor:move; pointer-events:all;"/>`);
    }

    if (clip.kind === 'light') {
      const lType = clip.lightProps?.lightType || 'point';
      if (lType === 'directional' || lType === 'spot') {
        const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(basis.worldQuat).normalize();
        const beamEnd = this.projectToVp(origin.clone().addScaledVector(fwd, L * 1.9), canvasRect, vpRect);
        const lCol = clip.lightProps?.color || '#ffd54f';
        parts.push(`<line x1="${p0.x.toFixed(1)}" y1="${p0.y.toFixed(1)}" x2="${beamEnd.x.toFixed(1)}" y2="${beamEnd.y.toFixed(1)}" stroke="${lCol}" stroke-width="2" stroke-dasharray="5 3" pointer-events="none"/>`);
        parts.push(`<circle cx="${beamEnd.x.toFixed(1)}" cy="${beamEnd.y.toFixed(1)}" r="3.5" fill="${lCol}" stroke="#111" stroke-width="1" pointer-events="none"/>`);
      }
    }

    return parts.join('');
  }

  renderPass(timeSec, w, h, scale, isExport = false) {
    const renderer = this.ensureRenderer(w, h);
    const tl = this.tl;
    const compW = tl.comp.width || 1920;
    const compH = tl.comp.height || 1080;

    while (this.scene.children.length > 0) this.scene.remove(this.scene.children[0]);
    this.pickables = [];

    const activeCamClip = this.getTopmostActiveCamera(timeSec);

    const aspect = compW / Math.max(1, compH);
    const defaultZ = -this.defaultCamZ();
    const showGridNow = this.shouldShowFloorGrid(isExport);

    if (this.viewMode === 'active' || isExport) {
      if (activeCamClip) {
        const cp = { ...defaultCameraProps(), ...(activeCamClip.cameraProps || {}) };
        const lt = clamp(timeSec - activeCamClip.start, 0, activeCamClip.duration);
        const kf = activeCamClip.keyframes || {};
        const filmSize = Math.max(8, Number(cp.filmSize) || 36);
        const focalMm = clamp(evalKf(cp.focalLength ?? 50, kf['cam:focalLength'], lt), 5, 500);
        const vertFov = (kf['cam:fov']?.length && !kf['cam:focalLength']?.length)
          ? clamp(evalKf(cp.fov ?? 39.6, kf['cam:fov'], lt), 4, 150)
          : focalToVertFovDeg(focalMm, filmSize, aspect);
        this.camera.fov = vertFov;
        this.camera.aspect = aspect;
        this.camera.near = cp.near || 1;
        this.camera.far = cp.far || 25000;
        this.camera.updateProjectionMatrix();

        const camMat = this.getWorldMatrix3D(activeCamClip, timeSec);
        const pos = new THREE.Vector3(), quat = new THREE.Quaternion(), scl = new THREE.Vector3();
        camMat.decompose(pos, quat, scl);
        this.camera.position.copy(pos);

        if (cp.twoNode) {
          const poiX = evalKf(cp.poiX ?? 0, kf['cam:poiX'], lt);
          const poiY = evalKf(cp.poiY ?? 0, kf['cam:poiY'], lt);
          const poiZ = evalKf(cp.poiZ ?? 0, kf['cam:poiZ'], lt);
          this.camera.up.set(0, 1, 0);
          this.camera.lookAt(poiX, -poiY, -poiZ);
          const roll = evalKf(activeCamClip.transform?.rotation ?? 0, kf.rotation, lt);
          if (Math.abs(roll) > 0.01) this.camera.rotateZ((-roll * Math.PI) / 180);
        } else {
          this.camera.quaternion.copy(quat);
        }
      } else {
        this.camera.fov = 39.6;
        this.camera.aspect = aspect;
        this.camera.near = 1;
        this.camera.far = 25000;
        this.camera.updateProjectionMatrix();
        this.camera.position.set(0, 0, defaultZ);
        this.camera.up.set(0, 1, 0);
        this.camera.lookAt(0, 0, 0);
      }
      if (showGridNow) this.scene.add(this.gridHelper);
    } else if (this.viewMode === 'top') {
      this.camera.fov = 45; this.camera.aspect = aspect; this.camera.updateProjectionMatrix();
      this.camera.position.set(this.customTarget.x, this.customTarget.y + 2200, this.customTarget.z + 1);
      this.camera.up.set(0, 0, -1); this.camera.lookAt(this.customTarget);
      if (showGridNow) this.scene.add(this.gridHelper);
    } else if (this.viewMode === 'bottom') {
      this.camera.fov = 45; this.camera.aspect = aspect; this.camera.updateProjectionMatrix();
      this.camera.position.set(this.customTarget.x, this.customTarget.y - 2200, this.customTarget.z + 1);
      this.camera.up.set(0, 0, 1); this.camera.lookAt(this.customTarget);
      if (showGridNow) this.scene.add(this.gridHelper);
    } else if (this.viewMode === 'front') {
      this.camera.fov = 45; this.camera.aspect = aspect; this.camera.updateProjectionMatrix();
      this.camera.position.set(this.customTarget.x, this.customTarget.y, this.customTarget.z + defaultZ * 1.35);
      this.camera.up.set(0, 1, 0); this.camera.lookAt(this.customTarget);
      if (showGridNow) this.scene.add(this.gridHelper);
    } else if (this.viewMode === 'back') {
      this.camera.fov = 45; this.camera.aspect = aspect; this.camera.updateProjectionMatrix();
      this.camera.position.set(this.customTarget.x, this.customTarget.y, this.customTarget.z - defaultZ * 1.35);
      this.camera.up.set(0, 1, 0); this.camera.lookAt(this.customTarget);
      if (showGridNow) this.scene.add(this.gridHelper);
    } else if (this.viewMode === 'left') {
      this.camera.fov = 45; this.camera.aspect = aspect; this.camera.updateProjectionMatrix();
      this.camera.position.set(this.customTarget.x - defaultZ * 1.35, this.customTarget.y, this.customTarget.z);
      this.camera.up.set(0, 1, 0); this.camera.lookAt(this.customTarget);
      if (showGridNow) this.scene.add(this.gridHelper);
    } else if (this.viewMode === 'right') {
      this.camera.fov = 45; this.camera.aspect = aspect; this.camera.updateProjectionMatrix();
      this.camera.position.set(this.customTarget.x + defaultZ * 1.35, this.customTarget.y, this.customTarget.z);
      this.camera.up.set(0, 1, 0); this.camera.lookAt(this.customTarget);
      if (showGridNow) this.scene.add(this.gridHelper);
    } else {
      this.camera.fov = 45; this.camera.aspect = aspect; this.camera.updateProjectionMatrix();
      const d = clamp(this.customDist, 120, 9000);
      this.camera.position.set(
        this.customTarget.x + d * Math.cos(this.customPitch) * Math.sin(this.customYaw),
        this.customTarget.y + d * Math.sin(this.customPitch),
        this.customTarget.z + d * Math.cos(this.customPitch) * Math.cos(this.customYaw)
      );
      this.camera.up.set(0, 1, 0);
      this.camera.lookAt(this.customTarget);
      if (showGridNow) this.scene.add(this.gridHelper);
    }
    this.camera.updateMatrixWorld(true);
    if (!isExport && typeof this.updateNavGizmoOrientation === 'function') {
      this.updateNavGizmoOrientation();
    }

    const userLights = tl.clips.filter((c) => {
      if (c.kind !== 'light') return false;
      const trk = tl.tracks.find((t) => t.id === c.trackId);
      return trk && trk.visible && timeSec >= c.start && timeSec < c.start + c.duration;
    });

    const shadeMode = isExport ? 'rendered' : (this.shadingMode || 'material');
    const curTheme = document.body?.dataset?.chiTheme || 'dark';
    const isWhiteTheme = curTheme === 'white';
    const isGrayTheme = curTheme === 'gray';
    const isTransComp = Boolean(tl.showTransparencyGrid || !tl.comp.bgColor || tl.comp.bgColor === 'transparent');
    let bgIsLight = false;
    if (!isExport && isTransComp) {
      bgIsLight = isWhiteTheme;
    } else if (tl.comp.bgColor && /^#[0-9a-f]{6}$/i.test(tl.comp.bgColor)) {
      const n = parseInt(tl.comp.bgColor.slice(1), 16);
      const lum = (((n >> 16) & 255) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000;
      bgIsLight = lum > 140;
    }
    const gridKey = `${curTheme}|${bgIsLight ? 'L' : 'D'}`;
    if (this._gridTheme !== gridKey) {
      this._gridTheme = gridKey;
      const centerCol = bgIsLight ? 0x94a3b8 : 0x3b5978;
      const gridCol = bgIsLight ? 0xc2c8d2 : (isGrayTheme ? 0x2f3540 : 0x1e2530);
      this.gridHelper.geometry?.dispose?.();
      this.gridHelper.material?.dispose?.();
      this.gridHelper = new THREE.GridHelper(3200, 24, centerCol, gridCol);
      this.gridHelper.position.y = -360;
      this._wireMat.color.setHex(bgIsLight ? 0x334155 : 0x94a3b8);
    }

    const showLightHelpers = !isExport && (this.shouldShowFloorGrid(isExport) || tl.getPrimarySelectedClip?.()?.kind === 'light');
    const useSceneLights = shadeMode === 'rendered' && userLights.length > 0;
    if (shadeMode === 'solid') {
      const amb = new THREE.AmbientLight(0xf1f5f9, 0.72);
      const hemi = new THREE.HemisphereLight(0xffffff, 0x475569, 0.85);
      const key = new THREE.DirectionalLight(0xffffff, 1.55);
      key.position.set(600, 900, 1100);
      const fill = new THREE.DirectionalLight(0xdbeafe, 0.65);
      fill.position.set(-700, -250, 700);
      this.scene.add(amb, hemi, key, fill);
    } else if (!useSceneLights) {
      const amb = new THREE.AmbientLight(0xffffff, shadeMode === 'material' ? 0.72 : 0.85);
      const hemi = new THREE.HemisphereLight(0xffffff, 0x64748b, shadeMode === 'material' ? 0.65 : 0.8);
      const key = new THREE.DirectionalLight(0xffffff, shadeMode === 'material' ? 1.35 : 2.0);
      key.position.set(600, 900, 1100);
      const rim = new THREE.DirectionalLight(0xc7dcff, 0.55);
      rim.position.set(-700, 200, -900);
      this.scene.add(amb, hemi, key, rim);
    }
    if (userLights.length > 0) {
      for (const lc of userLights) {
        const lp = { ...defaultLightProps(), ...(lc.lightProps || {}) };
        const lt = clamp(timeSec - lc.start, 0, lc.duration);
        const intensity = Math.max(0, evalKf(lp.intensity ?? 2.4, lc.keyframes?.['lgt:intensity'], lt));
        const color = new THREE.Color(lp.color || '#ffffff');
        const lMat = this.getWorldMatrix3D(lc, timeSec);
        const pos = new THREE.Vector3(), lQuat = new THREE.Quaternion(), lScl = new THREE.Vector3();
        lMat.decompose(pos, lQuat, lScl);
        const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(lQuat).normalize();
        const aimPt = pos.clone().addScaledVector(fwd, 500);
        const decay = lp.decay !== undefined ? Number(lp.decay) : 0;
        const dist = Number(lp.distance) || 0;
        if (useSceneLights) {
          let lightObj;
          if (lp.lightType === 'ambient') {
            lightObj = new THREE.AmbientLight(color, intensity);
          } else if (lp.lightType === 'directional') {
            lightObj = new THREE.DirectionalLight(color, intensity * 1.4);
            lightObj.position.copy(pos);
            lightObj.target.position.copy(aimPt);
            this.scene.add(lightObj.target);
          } else if (lp.lightType === 'spot') {
            const angleRad = clamp(((Number(lp.angle) || 45) * Math.PI) / 180, 0.08, Math.PI / 2 - 0.02);
            const penumbra = clamp(Number(lp.penumbra) ?? 0.35, 0, 1);
            const effInt = decay === 2 ? intensity * 1200000 : intensity * 2.6;
            lightObj = new THREE.SpotLight(color, effInt, dist, angleRad, penumbra, decay);
            lightObj.position.copy(pos);
            lightObj.target.position.copy(aimPt);
            this.scene.add(lightObj.target);
          } else {
            const effInt = decay === 2 ? intensity * 1200000 : intensity * 2.2;
            lightObj = new THREE.PointLight(color, effInt, dist, decay);
            lightObj.position.copy(pos);
          }
          this.scene.add(lightObj);
        }

        if (showLightHelpers && lp.lightType !== 'ambient') {
          const helperGrp = this.getOrBuildLightHelper(lc.id, lp.lightType, lp.color || '#ffffff');
          helperGrp.position.copy(pos);
          helperGrp.quaternion.copy(lQuat);
          helperGrp.updateMatrixWorld(true);
          this.scene.add(helperGrp);
          this.pickables.push({ clipId: lc.id, obj: helperGrp });
        }
      }
    }

    const hasSolo = tl.tracks.some((t) => t.kind !== 'audio' && t.kind !== 'folder' && t.solo);
    for (let ti = tl.tracks.length - 1; ti >= 0; ti--) {
      const trk = tl.tracks[ti];
      if (!trk.visible || trk.kind === 'audio' || trk.kind === 'folder') continue;
      if (hasSolo && !trk.solo) continue;

      const active = tl.clips.filter((c) => c.trackId === trk.id && timeSec >= c.start && timeSec < c.start + c.duration);
      for (const clip of active) {
        if (!clip.is3D && clip.kind !== 'model3d') continue;
        const lt = clamp(timeSec - clip.start, 0, clip.duration);
        const kf = clip.keyframes || {};
        const tr = clip.transform || {};
        const opacity = clamp(evalKf(tr.opacity ?? 100, kf.opacity, lt), 0, 100) / 100;
        if (opacity <= 0.001) continue;

        const worldMat = this.getWorldMatrix3D(clip, timeSec);

        if (clip.kind === 'model3d') {
          const mp = { ...defaultModel3DProps(), ...(clip.model3dProps || {}) };
          let obj = null;
          if ((mp.geomType === 'glb' || mp.geomType === 'obj') && clip.mediaId) {
            const media = tl.mediaBin.find((m) => m.id === clip.mediaId);
            const isObj = mp.geomType === 'obj' || /\.obj$/i.test(media?.name || media?.path || '');
            const loaded = isObj ? this.getOrLoadOBJ(media) : this.getOrLoadGLB(media?.url);
            if (loaded) {
              let inst = this._modelInstances.get(clip.id);
              if (!inst || inst.src !== loaded) {
                const cloned = loaded.clone(true);
                const origMats = [];
                cloned.traverse((ch) => { if (ch.isMesh) origMats.push(ch.material); });
                inst = { src: loaded, obj: cloned, origMats };
                this._modelInstances.set(clip.id, inst);
              }
              if (shadeMode !== 'solid' && shadeMode !== 'wireframe') {
                let mi = 0;
                inst.obj.traverse((ch) => {
                  if (ch.isMesh && inst.origMats[mi] !== undefined) ch.material = inst.origMats[mi];
                  if (ch.isMesh) mi++;
                });
              }
              obj = inst.obj;
            }
          }
          if (!obj) {
            const evM = (k, def) => (kf[`m3d:${k}`]?.length > 0 ? evalKf(mp[k] ?? def, kf[`m3d:${k}`], lt) : (mp[k] ?? def));
            const evalMp = {
              ...mp,
              size: evM('size', 240),
              width: evM('width', mp.width ?? 240),
              height: evM('height', mp.height ?? 240),
              depth: evM('depth', mp.depth ?? 240),
              tubeRadius: evM('tubeRadius', mp.tubeRadius ?? 42),
              innerRadius: evM('innerRadius', mp.innerRadius ?? 90),
              radiusTop: evM('radiusTop', mp.radiusTop ?? 100),
              radiusBottom: evM('radiusBottom', mp.radiusBottom ?? 100),
              segments: evM('segments', mp.segments ?? 36),
              radialSegments: evM('radialSegments', mp.radialSegments ?? 20),
              tubularSegments: evM('tubularSegments', mp.tubularSegments ?? 48),
              heightSegments: evM('heightSegments', mp.heightSegments ?? 24),
              arcDeg: evM('arcDeg', mp.arcDeg ?? 360),
              p: evM('p', mp.p ?? 2),
              q: evM('q', mp.q ?? 3),
              detail: evM('detail', mp.detail ?? 0),
            };
            const metalness = clamp(evM('metalness', 0.25), 0, 1);
            const roughness = clamp(evM('roughness', 0.35), 0.02, 1);
            const cacheKey = `${evalMp.geomType}|${Math.round(evalMp.size)}|${Math.round(evalMp.width)}|${Math.round(evalMp.height)}|${Math.round(evalMp.depth)}|${Math.round(evalMp.tubeRadius)}|${Math.round(evalMp.innerRadius)}|${Math.round(evalMp.radiusTop)}|${Math.round(evalMp.radiusBottom)}|${Math.round(evalMp.segments)}|${Math.round(evalMp.radialSegments)}|${Math.round(evalMp.tubularSegments)}|${Math.round(evalMp.heightSegments)}|${Math.round(evalMp.arcDeg)}|${Math.round(evalMp.p)}|${Math.round(evalMp.q)}|${Math.round(evalMp.detail)}|${!!evalMp.openEnded}|${evalMp.color}|${evalMp.emissive}|${metalness.toFixed(2)}|${roughness.toFixed(2)}|${!!evalMp.wireframe}|${!!evalMp.flatShading}|${opacity.toFixed(2)}`;
            let cached = this.meshCache.get(clip.id);
            if (!cached || cached.key !== cacheKey) {
              if (cached?.mesh) { cached.mesh.geometry?.dispose?.(); cached.mesh.material?.dispose?.(); }
              const geom = this.buildPrimitiveGeometry(evalMp, evalMp.size);
              const mat = new THREE.MeshStandardMaterial({
                color: new THREE.Color(evalMp.color || '#d8e4f0'),
                emissive: new THREE.Color(evalMp.emissive || '#000000'),
                metalness,
                roughness,
                wireframe: !!evalMp.wireframe,
                flatShading: !!evalMp.flatShading,
                transparent: opacity < 0.999,
                opacity,
                side: THREE.DoubleSide,
              });
              cached = { key: cacheKey, mesh: new THREE.Mesh(geom, mat), origMat: mat };
              this.meshCache.set(clip.id, cached);
            }
            cached.mesh.material = cached.origMat;
            obj = cached.mesh;
          }
          if (shadeMode === 'solid' || shadeMode === 'wireframe') {
            const overrideMat = shadeMode === 'wireframe' ? this._wireMat : this._solidMat;
            obj.traverse((ch) => {
              if (ch.isMesh) ch.material = overrideMat;
            });
          }
          obj.matrixAutoUpdate = false;
          const mFinal = worldMat.clone();
          if (mp.autoSpinY) mFinal.multiply(new THREE.Matrix4().makeRotationY(((mp.autoSpinY * lt) * Math.PI) / 180));
          obj.matrix.copy(mFinal);
          obj.matrixWorld.copy(mFinal);
          obj.matrixWorldNeedsUpdate = true;
          this.scene.add(obj);
          this.pickables.push({ clipId: clip.id, obj });
        } else if (clip.kind !== 'null' && clip.kind !== 'camera' && clip.kind !== 'light' && clip.kind !== 'adjustment') {
          const ep = { ...defaultExtrudeProps(), ...(clip.extrudeProps || {}) };
          const extDepth = Math.max(0, evalKf(ep.depth ?? 0, kf['ext:depth'], lt));
          const hasEffects = clip.effects && clip.effects.some((f) => f.enabled && f.effectId && f.effectId !== 'none');

          // 1) True Vector 3D Extrusion for SVG Footage when Extrusion Depth > 0!
          if (extDepth > 0.5 && !hasEffects && clip.kind === 'image' && clip.mediaId) {
            const media = tl.mediaBin.find((m) => m.id === clip.mediaId);
            if (isSvgMedia(media)) {
              const svgGrp = this.buildExtrudedSvgGroup(clip, media, ep, extDepth, opacity, compW, compH);
              if (svgGrp) {
                svgGrp.matrix.copy(worldMat);
                svgGrp.matrixWorld.copy(worldMat);
                svgGrp.matrixWorldNeedsUpdate = true;
                this.scene.add(svgGrp);
                this.pickables.push({ clipId: clip.id, obj: svgGrp });
                continue;
              }
            }
          }

          // 2) True Vector 3D Extrusion for Shape Layers (including Bézier Pen Paths!) when Extrusion Depth > 0!
          if (extDepth > 0.5 && !hasEffects && clip.kind === 'shape') {
            const shpGrp = this.buildExtrudedShapeGroup(clip, ep, extDepth, opacity, lt);
            if (shpGrp) {
              shpGrp.matrix.copy(worldMat);
              shpGrp.matrixWorld.copy(worldMat);
              shpGrp.matrixWorldNeedsUpdate = true;
              this.scene.add(shpGrp);
              this.pickables.push({ clipId: clip.id, obj: shpGrp });
              continue;
            }
          }

          // 3) Standard 2D-in-3D-Space Textured Plane OR Volumetric/Slab 3D Extruded Layer (Text / PNG / Video / Solid)!
          let texRec = this.layerTextures.get(clip.id);
          const isFastNav = Boolean(this._isNavDragging || this.activeDrag || this._wasdActive);
          const reuseTex = Boolean(
            isFastNav && texRec && texRec.lastTimeSec === timeSec && texRec.canvas.width === w && texRec.canvas.height === h
          );
          if (!reuseTex) {
            let layer = tl.renderClipSourceToLayer(clip, w, h, scale, lt, timeSec);
            if (!layer) continue;
            if (clip.effects && clip.effects.length > 0) {
              for (const fx of clip.effects) {
                if (fx.enabled && fx.effectId && fx.effectId !== 'none') {
                  layer = tl.applyGrainradEffectToCanvas(layer, tl.evaluateClipEffectAt(clip, fx, lt), timeSec, isExport);
                }
              }
            }
            if (!texRec) {
              const c = document.createElement('canvas'); c.width = w; c.height = h;
              const tex = new THREE.CanvasTexture(c);
              tex.colorSpace = THREE.SRGBColorSpace;
              tex.minFilter = THREE.LinearFilter; tex.magFilter = THREE.LinearFilter;
              const mesh = new THREE.Mesh(
                new THREE.PlaneGeometry(compW, compH),
                new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 1, side: THREE.DoubleSide, depthWrite: opacity >= 0.99 })
              );
              mesh.matrixAutoUpdate = false;
              texRec = { canvas: c, ctx: c.getContext('2d'), tex, mesh, compW, compH, extGroup: null, extSig: '', lastTimeSec: -1 };
              this.layerTextures.set(clip.id, texRec);
            }
            if (texRec.canvas.width !== w || texRec.canvas.height !== h) { texRec.canvas.width = w; texRec.canvas.height = h; }
            if (texRec.compW !== compW || texRec.compH !== compH) {
              texRec.mesh.geometry.dispose();
              texRec.mesh.geometry = new THREE.PlaneGeometry(compW, compH);
              texRec.compW = compW; texRec.compH = compH;
            }
            texRec.ctx.clearRect(0, 0, w, h);
            texRec.ctx.drawImage(layer, 0, 0, w, h);
            texRec.tex.needsUpdate = true;
            texRec.lastTimeSec = timeSec;
          }

          if (extDepth > 0.5) {
            const extObj = this.updateExtrudedTexturedLayer(clip, texRec, ep, extDepth, opacity, compW, compH);
            extObj.matrix.copy(worldMat);
            extObj.matrixWorld.copy(worldMat);
            extObj.matrixWorldNeedsUpdate = true;
            this.scene.add(extObj);
            this.pickables.push({ clipId: clip.id, obj: extObj });
          } else {
            texRec.mesh.material.opacity = opacity;
            texRec.mesh.matrix.copy(worldMat);
            this.scene.add(texRec.mesh);
            this.pickables.push({ clipId: clip.id, obj: texRec.mesh });
          }
        }
      }
    }

    if (!isExport && (tl.showTransparencyGrid || !tl.comp.bgColor || tl.comp.bgColor === 'transparent')) {
      const calmHex = isWhiteTheme ? 0xdde1e7 : (isGrayTheme ? 0x25282e : 0x16181d);
      renderer.setClearColor(calmHex, 1);
    } else {
      renderer.setClearColor(0x000000, 0);
    }
    renderer.clear();
    renderer.render(this.scene, this.camera);
    return renderer.domElement;
  }
}

function install3DEngine() {
  const tl = window.__chi || window.__grainrad_timeline;
  if (!tl || tl.engine3D) return;

  const eng = new Chi3DEngine(tl);
  tl.engine3D = eng;
  tl.PRIMITIVE_3D_TYPES = PRIMITIVE_3D_TYPES;
  tl.defaultModel3DProps = defaultModel3DProps;
  tl.defaultExtrudeProps = defaultExtrudeProps;
  tl.hasActive3DContent = (t) => eng.hasActive3DContent(t);
  tl.render3DScenePass = (t, w, h, s, isExp) => eng.renderPass(t, w, h, s, isExp);
  tl.hitTest3DOnCanvas = (cx, cy) => eng.hitTest3D(cx, cy);
  tl.render3DGizmoSvg = (clip, cRect, vpRect) => eng.renderGizmoSvg(clip, cRect, vpRect);

  tl.is3DMode = Boolean(tl.is3DMode);
  tl._3dModeUserOff = false;

  tl.set3DMode = function (enabled, opts = {}) {
    const on = Boolean(enabled);
    tl.is3DMode = on;
    tl._3dModeUserOff = !on;
    if (!on) {
      eng.viewMode = 'active';
      const vs = document.getElementById('chi-3d-view');
      if (vs) vs.value = 'active';
      if (tl.activeTool === '3d_orbit' || tl.activeTool === '3d_pan' || tl.activeTool === '3d_dolly' || tl.activeTool === 'camera') {
        tl.setChiTool?.('select');
      }
    }
    tl.sync3DToolbarVisibility();
    if (!opts.silent) {
      tl.requestCompRender();
      tl.updateMonitorGizmo();
    }
  };

  // Show Dedicated 3D Toolbar ONLY when 3D workspace is open (explicit Exit 3D View hides it AND stops 3D navigation!)
  tl.sync3DToolbarVisibility = function () {
    const active3d = eng.is3DWorkspaceOpen();
    const tb = document.getElementById('chi-3d-toolbar');
    if (tb) tb.style.display = active3d ? 'flex' : 'none';
    const modeBtn = document.getElementById('chi-btn-3d-mode');
    if (modeBtn) modeBtn.classList.toggle('active', active3d);
    const spaceSeg = document.getElementById('chi-3d-space-seg');
    if (spaceSeg) {
      const isScale = eng.gizmoMode === 'scale';
      spaceSeg.querySelectorAll('[data-3dspace]').forEach((b) => {
        const sp = b.dataset['3dspace'];
        const activeSp = isScale ? 'local' : (eng.gizmoSpace || 'local');
        b.classList.toggle('active', sp === activeSp);
        b.disabled = isScale && sp !== 'local';
        b.style.opacity = (isScale && sp !== 'local') ? '0.4' : '';
      });
    }
    const gridBtn = document.getElementById('chi-3d-grid-btn');
    if (gridBtn) gridBtn.classList.toggle('active', Boolean(eng.showGrid));
    document.querySelectorAll('[data-3dshade]').forEach((b) => {
      b.classList.toggle('active', b.dataset['3dshade'] === (eng.shadingMode || 'material'));
    });
    if (tl.compCanvas && active3d) {
      tl.compCanvas.classList.remove('show-trans-grid');
    } else if (tl.compCanvas && tl.showTransparencyGrid) {
      tl.compCanvas.classList.add('show-trans-grid');
    }
    const navGizmo = document.getElementById('chi-3d-nav-gizmo');
    if (navGizmo) {
      navGizmo.style.display = active3d ? 'flex' : 'none';
      const camBtn = navGizmo.querySelector('[data-nav-act="camera"]');
      if (camBtn) camBtn.classList.toggle('active', eng.viewMode === 'active');
      const gBtn2 = navGizmo.querySelector('[data-nav-act="grid"]');
      if (gBtn2) gBtn2.classList.toggle('active', Boolean(eng.showGrid));
      if (active3d) eng.updateNavGizmoOrientation?.();
    }
    if (!active3d && (tl.activeTool === 'camera' || tl.activeTool === '3d_orbit' || tl.activeTool === '3d_pan' || tl.activeTool === '3d_dolly')) {
      tl.setChiTool?.('select');
    }
  };

  tl.set3DGizmoMode = (mode) => {
    eng.gizmoMode = mode;
    document.querySelectorAll('[data-3dgizmo]').forEach((b) => b.classList.toggle('active', b.dataset['3dgizmo'] === mode));
    tl.sync3DToolbarVisibility();
    tl.updateMonitorGizmo();
  };

  tl.set3DGizmoSpace = (space) => {
    if (space !== 'local' && space !== 'world' && space !== 'view') return;
    eng.gizmoSpace = space;
    tl.sync3DToolbarVisibility();
    tl.updateMonitorGizmo();
  };

  tl.set3DShadingMode = (mode) => {
    if (!['wireframe', 'solid', 'material', 'rendered'].includes(mode)) return;
    eng.shadingMode = mode;
    tl.sync3DToolbarVisibility();
    tl.requestCompRender();
  };

  eng.getSelectedFocusTarget = (timeSec = tl.playhead) => {
    const sel = tl.getPrimarySelectedClip?.();
    if (sel && (sel.kind === 'model3d' || sel.kind === 'light' || (sel.is3D && sel.kind !== 'camera'))) {
      return eng.getPivotWorldTransform(sel, timeSec).origin.clone();
    }
    return null;
  };

  tl.exit3DView = () => {
    stopWasdLoop();
    eng.viewMode = 'active';
    eng._isNavDragging = false;
    tl._chi3dFastMoving = false;
    tl.is3DMode = false;
    tl._3dModeUserOff = true;
    const vs = document.getElementById('chi-3d-view');
    if (vs) vs.value = 'active';
    if (tl.activeTool === 'camera' || tl.activeTool === '3d_orbit' || tl.activeTool === '3d_pan' || tl.activeTool === '3d_dolly') {
      tl.setChiTool?.('select');
    }
    tl.sync3DToolbarVisibility();
    tl.requestCompRender();
    tl.updateMonitorGizmo();
  };

  tl.focusSelected3DObject = () => {
    const focus = eng.getSelectedFocusTarget(tl.playhead);
    const target = focus || new THREE.Vector3(0, 0, 0);
    if (eng.viewMode === 'active') {
      eng.viewMode = 'custom';
      const vs = document.getElementById('chi-3d-view');
      if (vs) vs.value = 'custom';
    }
    eng.customTarget.copy(target);
    eng.customDist = focus ? 760 : 1150;
    tl.requestCompRender();
    tl.updateMonitorGizmo();
    tl.sync3DToolbarVisibility();
  };

  tl.reset3DView = () => {
    eng.customYaw = 0.52;
    eng.customPitch = 0.34;
    eng.customDist = 1150;
    eng.customTarget.set(0, 0, 0);
    if (eng.viewMode !== 'active') {
      eng.viewMode = 'custom';
      const vs = document.getElementById('chi-3d-view');
      if (vs) vs.value = 'custom';
    }
    tl.requestCompRender();
    tl.updateMonitorGizmo();
  };

  tl.addCameraClip = function (opts = {}) {
    this.pushUndo();
    const trk = this.addTrack('video');
    const span = this.getFootageSpan();
    const start = opts.start !== undefined ? Math.max(0, opts.start) : span.start;
    const dur = Math.max(1, opts.duration || span.duration || 8);
    const cnt = this.clips.filter((c) => c.kind === 'camera').length + 1;
    const camZ = Math.round(eng.defaultCamZ());
    const clip = {
      id: uid('clip'), trackId: trk.id, mediaId: null, kind: 'camera', name: `Camera ${cnt}`,
      start, duration: dur, trimIn: 0, sourceDuration: 3600, speed: 1, volume: 0, fadeIn: 0, fadeOut: 0,
      parentId: null, is3D: true,
      transform: { x: 0, y: 0, z: camZ, anchorX: 0, anchorY: 0, anchorZ: 0, scale: 100, scaleX: 100, scaleY: 100, scaleZ: 100, rotation: 0, rotX: 0, rotY: 0, opacity: 100, flipH: false, flipV: false, blendMode: 'source-over' },
      keyframes: { x: [], y: [], z: [], rotation: [], rotX: [], rotY: [], 'cam:focalLength': [], 'cam:fov': [], 'cam:poiX': [], 'cam:poiY': [], 'cam:poiZ': [], 'cam:focusDist': [], 'cam:aperture': [] },
      cameraProps: { ...defaultCameraProps(), focusDist: Math.abs(camZ) || 2667 }, effects: [], selectedEffectIdx: 0,
    };
    this.clips.push(clip);
    this.ensureCompFits(clip.start + clip.duration);
    this.selectSingleClip(clip.id);
    this._3dModeUserOff = false;
    this.is3DMode = true;
    this.sync3DToolbarVisibility();
    this.toggleFxDrawer(true, 'props');
    this.renderAll();
    this.requestCompRender();
    return clip;
  };

  tl.add3DPrimitiveClip = function (geomType = 'box', opts = {}) {
    this.pushUndo();
    const trk = this.addTrack('video');
    const span = this.getFootageSpan();
    const start = opts.start !== undefined ? Math.max(0, opts.start) : this.playhead;
    const dur = Math.max(1, opts.duration || span.duration || 8);
    const pretty = {
      box: 'Cube', sphere: 'Sphere', torus: 'Torus', torusknot: 'Torus Knot',
      circle: 'Circle', ring: 'Ring', cylinder: 'Cylinder', cone: 'Cone',
      capsule: 'Capsule', icosahedron: 'Icosahedron', octahedron: 'Octahedron',
      dodecahedron: 'Dodecahedron', plane: 'Plane', glb: opts.name || '3D Model', obj: opts.name || '3D Model',
    };
    const cnt = this.clips.filter((c) => c.kind === 'model3d').length + 1;
    const clip = {
      id: uid('clip'), trackId: trk.id, mediaId: opts.mediaId || null, kind: 'model3d',
      name: opts.name || `3D ${pretty[geomType] || 'Object'} ${cnt}`,
      start, duration: dur, trimIn: 0, sourceDuration: 3600, speed: 1, volume: 0, fadeIn: 0, fadeOut: 0,
      parentId: null, is3D: true,
      transform: { x: 0, y: 0, z: 0, anchorX: 0, anchorY: 0, anchorZ: 0, scale: 100, scaleX: 100, scaleY: 100, scaleZ: 100, rotation: 0, rotX: 18, rotY: 28, opacity: 100, flipH: false, flipV: false, blendMode: 'source-over' },
      keyframes: { x: [], y: [], z: [], scale: [], scaleX: [], scaleY: [], scaleZ: [], rotation: [], rotX: [], rotY: [], opacity: [] },
      model3dProps: { ...defaultModel3DProps(geomType), ...(opts.model3dProps || {}) },
      effects: [], selectedEffectIdx: 0,
    };
    this.clips.push(clip);
    this.ensureCompFits(clip.start + clip.duration);
    this.selectSingleClip(clip.id);
    this._3dModeUserOff = false;
    this.is3DMode = true;
    this.sync3DToolbarVisibility();
    this.toggleFxDrawer(true, 'props');
    this.renderAll();
    this.requestCompRender();
    return clip;
  };

  tl.addLightClip = function (lightType = 'point', opts = {}) {
    this.pushUndo();
    const trk = this.addTrack('video');
    const span = this.getFootageSpan();
    const start = opts.start !== undefined ? Math.max(0, opts.start) : span.start;
    const dur = Math.max(1, opts.duration || span.duration || 8);
    const cnt = this.clips.filter((c) => c.kind === 'light').length + 1;
    // Aim Spot & Directional lights directly at scene origin (0,0,0) on creation so they illuminate immediately!
    const lx = 400, ly = -400, lz = -600;
    const isAimed = lightType === 'spot' || lightType === 'directional';
    // In Three.js world space: pos = (lx, -ly, -lz) = (400, 400, 600), dirToOrigin = (-400, -400, -600)
    const dirX = -lx, dirY = ly, dirZ = lz;
    const dirLen = Math.hypot(dirX, dirY, dirZ) || 1;
    const aimRotX = isAimed ? Math.round((Math.asin(clamp(dirY / dirLen, -1, 1)) * 180) / Math.PI * 10) / 10 : 0;
    const aimRotY = isAimed ? Math.round((-Math.atan2(-dirX, -dirZ) * 180) / Math.PI * 10) / 10 : 0;
    const clip = {
      id: uid('clip'), trackId: trk.id, mediaId: null, kind: 'light', name: `3D Light ${cnt}`,
      start, duration: dur, trimIn: 0, sourceDuration: 3600, speed: 1, volume: 0, fadeIn: 0, fadeOut: 0,
      parentId: null, is3D: true,
      transform: { x: lx, y: ly, z: lz, anchorX: 0, anchorY: 0, anchorZ: 0, scale: 100, scaleX: 100, scaleY: 100, scaleZ: 100, rotation: 0, rotX: aimRotX, rotY: aimRotY, opacity: 100, flipH: false, flipV: false, blendMode: 'source-over' },
      keyframes: { x: [], y: [], z: [], rotation: [], rotX: [], rotY: [], 'lgt:intensity': [] },
      lightProps: defaultLightProps(lightType), effects: [], selectedEffectIdx: 0,
    };
    this.clips.push(clip);
    this.ensureCompFits(clip.start + clip.duration);
    this.selectSingleClip(clip.id);
    this._3dModeUserOff = false;
    this.is3DMode = true;
    // Switch to Rendered shading automatically when adding a scene light so illumination is immediately visible!
    eng.shadingMode = 'rendered';
    this.sync3DToolbarVisibility();
    this.toggleFxDrawer(true, 'props');
    this.renderAll();
    this.requestCompRender();
    return clip;
  };

  const origAddClipFromMedia = tl.addClipFromMedia.bind(tl);
  tl.addClipFromMedia = function (media, trackId = null, startSec = null) {
    if (media && media.kind === 'model3d') {
      const isObj = /\.obj$/i.test(media.name || media.path || '');
      return this.add3DPrimitiveClip(isObj ? 'obj' : 'glb', { mediaId: media.id, name: media.name, start: startSec !== null ? startSec : this.playhead });
    }
    return origAddClipFromMedia(media, trackId, startSec);
  };

  const origGetBase = tl.getPropBaseValue.bind(tl);
  tl.getPropBaseValue = function (clip, prop) {
    if (clip && prop?.startsWith('cam:')) return Number(clip.cameraProps?.[prop.slice(4)] ?? defaultCameraProps()[prop.slice(4)] ?? 0);
    if (clip && prop?.startsWith('m3d:')) return clip.model3dProps?.[prop.slice(4)] ?? defaultModel3DProps()[prop.slice(4)] ?? 0;
    if (clip && prop?.startsWith('lgt:')) return clip.lightProps?.[prop.slice(4)] ?? defaultLightProps()[prop.slice(4)] ?? 0;
    if (clip && prop?.startsWith('ext:')) return clip.extrudeProps?.[prop.slice(4)] ?? defaultExtrudeProps()[prop.slice(4)] ?? 0;
    return origGetBase(clip, prop);
  };
  const origSetBase = tl.setPropBaseValue.bind(tl);
  tl.setPropBaseValue = function (clip, prop, val) {
    if (clip && prop?.startsWith('cam:')) { clip.cameraProps = { ...defaultCameraProps(), ...(clip.cameraProps || {}) }; clip.cameraProps[prop.slice(4)] = val; return; }
    if (clip && prop?.startsWith('m3d:')) { clip.model3dProps = { ...defaultModel3DProps(), ...(clip.model3dProps || {}) }; clip.model3dProps[prop.slice(4)] = val; return; }
    if (clip && prop?.startsWith('lgt:')) { clip.lightProps = { ...defaultLightProps(), ...(clip.lightProps || {}) }; clip.lightProps[prop.slice(4)] = val; return; }
    if (clip && prop?.startsWith('ext:')) { clip.extrudeProps = { ...defaultExtrudeProps(), ...(clip.extrudeProps || {}) }; clip.extrudeProps[prop.slice(4)] = val; return; }
    origSetBase(clip, prop, val);
  };

  // Sync 3D toolbar automatically whenever tracks re-render (layer added/deleted/toggled/comp switched)!
  const origRenderTracks3D = tl.renderTracks.bind(tl);
  tl.renderTracks = function (...args) {
    origRenderTracks3D(...args);
    this.sync3DToolbarVisibility();
  };

  // Inspector PROPS Extensions: Geometry Options (3D Extrusion) + Camera + 13 Parametric 3D Shapes + Light!
  // (No duplicate Position/Rotation/Scale transform inputs here — those live cleanly in the Timeline!)
  const origRenderProps = tl.renderFxPropsTab.bind(tl);
  tl.renderFxPropsTab = function (body) {
    origRenderProps(body);
    const clip = this.getPrimarySelectedClip();
    if (!clip || clip.kind === 'audio') return;
    const kf = clip.keyframes || {};
    const lt = clamp(this.playhead - clip.start, 0, clip.duration);

    // A) Geometry Options (3D Extrusion!) for any 3D-enabled Footage, SVG, Shape, Text, or Solid!
    if (clip.is3D && clip.kind !== 'model3d' && clip.kind !== 'camera' && clip.kind !== 'light' && clip.kind !== 'null' && clip.kind !== 'adjustment') {
      const ep = clip.extrudeProps = { ...defaultExtrudeProps(), ...(clip.extrudeProps || {}) };
      const curDepth = Math.round(evalKf(ep.depth ?? 0, kf['ext:depth'], lt));
      const media = clip.mediaId ? this.mediaBin.find((m) => m.id === clip.mediaId) : null;
      const isSvg = isSvgMedia(media);
      const badge = isSvg ? 'SVG 3D Vector' : (clip.kind === 'shape' ? 'Shape 3D Vector' : '3D Extrusion');
      const secExt = document.createElement('div');
      secExt.className = 'tl-fx-section';
      secExt.innerHTML = `
        <div class="tl-fx-sec-hdr"><span>Geometry Options · ${badge}</span><span>−</span></div>
        <div class="tl-fx-sec-body">
          <div class="tl-prop-slider-wrap">
            <div class="tl-prop-slider-head">
              <span class="tl-prop-lbl">
                <button type="button" class="tl-kf-btn ${kf['ext:depth']?.length ? 'has-kf' : ''}" data-ekf="ext:depth" title="Keyframe Extrusion Depth">◆</button>
                <span>Extrusion Depth</span>
              </span>
              <label class="tl-prop-field"><input id="chi-ext-depth" type="number" min="0" max="400" step="1" value="${curDepth}"><span>px</span></label>
            </div>
            <input type="range" id="chi-ext-depth-rng" class="tl-fx-slider" min="0" max="200" step="1" value="${clamp(curDepth, 0, 200)}">
          </div>
          ${(isSvg || clip.kind === 'shape') ? `
            <div class="tl-prop-row">
              <span class="tl-prop-lbl">Bevel</span>
              <label style="display:inline-flex; align-items:center; gap:5px; font-size:10.5px; color:var(--tl-text-bright); cursor:pointer;">
                <input id="chi-ext-bevon" type="checkbox" ${ep.bevelEnabled !== false ? 'checked' : ''}> Enable Bevel
              </label>
            </div>
            ${ep.bevelEnabled !== false ? `
              <div class="tl-prop-row">
                <span class="tl-prop-lbl">Bevel Size / Depth</span>
                <div class="tl-prop-pair">
                  <label class="tl-prop-field"><span>S</span><input id="chi-ext-bevs" type="number" min="0" max="30" step="0.5" value="${ep.bevelSize ?? 3}"></label>
                  <label class="tl-prop-field"><span>D</span><input id="chi-ext-bevt" type="number" min="0" max="40" step="0.5" value="${ep.bevelThickness ?? 4}"></label>
                </div>
              </div>` : ''}
          ` : ''}
          <div class="tl-prop-row">
            <span class="tl-prop-lbl">Side Color</span>
            <div style="display:flex; align-items:center; gap:6px;">
              <label style="display:inline-flex; align-items:center; gap:4px; font-size:10.5px; color:var(--tl-text-bright); cursor:pointer;">
                <input id="chi-ext-cside" type="checkbox" ${ep.useCustomSide ? 'checked' : ''}> Custom
              </label>
              <input id="chi-ext-scol" class="chi-color-swatch" type="color" value="${ep.sideColor || '#3b82f6'}">
            </div>
          </div>
          <div class="tl-prop-row">
            <span class="tl-prop-lbl">Metal / Rough</span>
            <div class="tl-prop-pair">
              <label class="tl-prop-field"><span>M</span><input id="chi-ext-met" type="number" min="0" max="1" step="0.05" value="${(ep.metalness ?? 0.18).toFixed(2)}"></label>
              <label class="tl-prop-field"><span>R</span><input id="chi-ext-rgh" type="number" min="0.02" max="1" step="0.05" value="${(ep.roughness ?? 0.38).toFixed(2)}"></label>
            </div>
          </div>
        </div>
      `;
      body.appendChild(secExt);

      const setE = (k, v, rerender = false) => {
        ep[k] = v;
        if (clip.keyframes?.[`ext:${k}`]?.length > 0) this.setClipPropValue(clip, `ext:${k}`, v);
        this.requestCompRender();
        if (rerender) this.renderFxDrawer();
      };
      const depEl = secExt.querySelector('#chi-ext-depth');
      const depRng = secExt.querySelector('#chi-ext-depth-rng');
      if (depEl) {
        depEl.oninput = () => { const v = clamp(parseFloat(depEl.value) || 0, 0, 400); if (depRng) depRng.value = clamp(v, 0, 200); setE('depth', v); };
        this.bindScrubbyNumber(depEl);
      }
      if (depRng) {
        depRng.oninput = () => { const v = parseFloat(depRng.value) || 0; if (depEl) depEl.value = v; setE('depth', v); };
      }
      secExt.querySelector('#chi-ext-bevon')?.addEventListener('change', (e) => { this.pushUndo(); setE('bevelEnabled', e.target.checked, true); });
      secExt.querySelector('#chi-ext-cside')?.addEventListener('change', (e) => { this.pushUndo(); setE('useCustomSide', e.target.checked); });
      secExt.querySelector('#chi-ext-scol')?.addEventListener('input', (e) => { ep.useCustomSide = true; const cb = secExt.querySelector('#chi-ext-cside'); if (cb) cb.checked = true; setE('sideColor', e.target.value); });
      const bE = (sel, key) => { const el = secExt.querySelector(sel); if (!el) return; el.oninput = () => { const v = parseFloat(el.value); if (!Number.isNaN(v)) setE(key, v); }; this.bindScrubbyNumber(el); };
      bE('#chi-ext-bevs', 'bevelSize'); bE('#chi-ext-bevt', 'bevelThickness');
      bE('#chi-ext-met', 'metalness'); bE('#chi-ext-rgh', 'roughness');
      secExt.querySelectorAll('[data-ekf]').forEach((b) => { b.onclick = () => this.toggleKeyframe(clip, b.dataset.ekf); });
    }

    // B) Camera Options (Focal Length, Lens Presets, Film Size, Synced Zoom, Angle of View, DoF & 2D Framing)
    if (clip.kind === 'camera') {
      const cp = clip.cameraProps = { ...defaultCameraProps(), ...(clip.cameraProps || {}) };
      const compW = this.comp.width || 1920;
      const compH = this.comp.height || 1080;
      const aspect = compW / Math.max(1, compH);
      const filmSize = Math.max(8, Number(cp.filmSize) || 36);
      const focalVal = +evalKf(cp.focalLength ?? 50, kf['cam:focalLength'], lt).toFixed(1);
      const zoomVal = focalToZoomPx(focalVal, filmSize, compW);
      const aovVal = focalToHorizAovDeg(focalVal, filmSize).toFixed(1);
      const poiX = Math.round(evalKf(cp.poiX ?? 0, kf['cam:poiX'], lt));
      const poiY = Math.round(evalKf(cp.poiY ?? 0, kf['cam:poiY'], lt));
      const poiZ = Math.round(evalKf(cp.poiZ ?? 0, kf['cam:poiZ'], lt));
      const focusDist = Math.round(evalKf(cp.focusDist ?? 2667, kf['cam:focusDist'], lt));
      const aperture = +evalKf(cp.aperture ?? 20, kf['cam:aperture'], lt).toFixed(1);
      const blurLevel = Math.round(cp.blurLevel ?? 100);
      const sec = document.createElement('div');
      sec.className = 'tl-fx-section';
      sec.innerHTML = `
        <div class="tl-fx-sec-hdr"><span>Camera Options</span><span>−</span></div>
        <div class="tl-fx-sec-body">
          <div class="tl-prop-row"><span class="tl-prop-lbl">Lens Preset</span>
            <select id="chi-cam-lens" class="tl-select" style="width:146px;">
              ${CAMERA_LENS_PRESETS.map((p) => `<option value="${p.focalLength}" ${Math.abs(p.focalLength - focalVal) < 1.5 ? 'selected' : ''}>${p.label}</option>`).join('')}
              ${CAMERA_LENS_PRESETS.every((p) => Math.abs(p.focalLength - focalVal) >= 1.5) ? `<option value="${focalVal}" selected>Custom (${focalVal}mm)</option>` : ''}
            </select>
          </div>
          <div class="tl-prop-row"><span class="tl-prop-lbl"><button type="button" class="tl-kf-btn ${kf['cam:focalLength']?.length ? 'has-kf' : ''}" data-ckf="cam:focalLength">◆</button>Focal Length</span>
            <label class="tl-prop-field"><input id="chi-cam-fl" type="number" min="5" max="500" step="1" value="${focalVal}"><span>mm</span></label>
          </div>
          <div class="tl-prop-row"><span class="tl-prop-lbl">Zoom</span>
            <label class="tl-prop-field"><input id="chi-cam-zoom" type="number" min="100" max="20000" step="20" value="${zoomVal}"><span>px</span></label>
          </div>
          <div class="tl-prop-row"><span class="tl-prop-lbl">Film Size / AoV</span>
            <div class="tl-prop-pair">
              <label class="tl-prop-field"><input id="chi-cam-film" type="number" min="8" max="70" step="1" value="${filmSize}" style="width:38px;"><span>mm</span></label>
              <span id="chi-cam-aov" style="font-size:10px; font-family:var(--tl-mono); color:var(--tl-text-dim); min-width:44px; text-align:right;">${aovVal}°</span>
            </div>
          </div>
          <div class="tl-prop-row"><span class="tl-prop-lbl">Two-Node (POI)</span><input id="chi-cam-2n" type="checkbox" ${cp.twoNode ? 'checked' : ''}></div>
          ${cp.twoNode ? `<div class="tl-prop-row"><span class="tl-prop-lbl">POI X/Y/Z</span><div class="tl-prop-pair">
            <label class="tl-prop-field"><input id="chi-cam-px" type="number" step="5" value="${poiX}" style="width:42px;"></label>
            <label class="tl-prop-field"><input id="chi-cam-py" type="number" step="5" value="${poiY}" style="width:42px;"></label>
            <label class="tl-prop-field"><input id="chi-cam-pz" type="number" step="5" value="${poiZ}" style="width:42px;"></label>
          </div></div>` : ''}
          <div class="tl-prop-row"><span class="tl-prop-lbl">Depth of Field</span><input id="chi-cam-dof" type="checkbox" ${cp.dofEnabled ? 'checked' : ''}></div>
          ${cp.dofEnabled ? `
            <div class="tl-prop-row"><span class="tl-prop-lbl"><button type="button" class="tl-kf-btn ${kf['cam:focusDist']?.length ? 'has-kf' : ''}" data-ckf="cam:focusDist">◆</button>Focus Dist</span>
              <label class="tl-prop-field"><input id="chi-cam-fdist" type="number" min="10" max="20000" step="20" value="${focusDist}"><span>px</span></label>
            </div>
            <div class="tl-prop-row"><span class="tl-prop-lbl"><button type="button" class="tl-kf-btn ${kf['cam:aperture']?.length ? 'has-kf' : ''}" data-ckf="cam:aperture">◆</button>Aperture / Blur</span>
              <div class="tl-prop-pair">
                <label class="tl-prop-field"><input id="chi-cam-ap" type="number" min="0" max="400" step="2" value="${aperture}" style="width:42px;"><span>px</span></label>
                <label class="tl-prop-field"><input id="chi-cam-blvl" type="number" min="0" max="300" step="5" value="${blurLevel}" style="width:38px;"><span>%</span></label>
              </div>
            </div>` : ''}
          <div class="tl-prop-row"><span class="tl-prop-lbl">Affect 2D Layers</span><input id="chi-cam-2d" type="checkbox" ${cp.affect2D !== false ? 'checked' : ''}></div>
          <div style="display:flex; gap:5px; margin-top:4px;">
            <button type="button" id="chi-cam-open-dlg" class="tl-btn" style="flex:1; height:22px; font-size:10px;">Settings...</button>
            <button type="button" id="chi-cam-orbit-null" class="tl-btn" style="flex:1; height:22px; font-size:10px;" title="Create 3D Orbit Null &amp; Parent Camera">Orbit Null</button>
          </div>
        </div>
      `;
      body.appendChild(sec);
      const syncOptics = (newFl) => {
        const fl = clamp(Number(newFl) || 50, 5, 500);
        const fs = Math.max(8, Number(cp.filmSize) || 36);
        cp.focalLength = fl;
        cp.fov = focalToVertFovDeg(fl, fs, aspect);
        if (clip.keyframes?.['cam:focalLength']?.length > 0) this.setClipPropValue(clip, 'cam:focalLength', fl);
        const flEl = sec.querySelector('#chi-cam-fl');
        const zmEl = sec.querySelector('#chi-cam-zoom');
        const aovEl = sec.querySelector('#chi-cam-aov');
        if (flEl && document.activeElement !== flEl) flEl.value = +fl.toFixed(1);
        if (zmEl && document.activeElement !== zmEl) zmEl.value = focalToZoomPx(fl, fs, compW);
        if (aovEl) aovEl.textContent = `${focalToHorizAovDeg(fl, fs).toFixed(1)}°`;
        this.requestCompRender();
      };
      const setCam = (k, val) => { cp[k] = val; if (clip.keyframes?.[`cam:${k}`]?.length > 0) this.setClipPropValue(clip, `cam:${k}`, val); this.requestCompRender(); };
      sec.querySelector('#chi-cam-lens').onchange = (e) => { const v = parseFloat(e.target.value); if (!Number.isNaN(v)) { this.pushUndo(); syncOptics(v); } };
      const flInp = sec.querySelector('#chi-cam-fl');
      if (flInp) { flInp.oninput = () => { const v = parseFloat(flInp.value); if (!Number.isNaN(v)) syncOptics(v); }; this.bindScrubbyNumber(flInp); }
      const zmInp = sec.querySelector('#chi-cam-zoom');
      if (zmInp) { zmInp.oninput = () => { const v = parseFloat(zmInp.value); if (!Number.isNaN(v)) syncOptics(zoomPxToFocal(v, cp.filmSize || 36, compW)); }; this.bindScrubbyNumber(zmInp); }
      const filmInp = sec.querySelector('#chi-cam-film');
      if (filmInp) { filmInp.oninput = () => { const v = clamp(parseFloat(filmInp.value) || 36, 8, 70); cp.filmSize = v; syncOptics(cp.focalLength || 50); }; this.bindScrubbyNumber(filmInp); }
      sec.querySelector('#chi-cam-2n').onchange = (e) => { this.pushUndo(); cp.twoNode = e.target.checked; this.renderFxDrawer(); this.requestCompRender(); };
      sec.querySelector('#chi-cam-dof').onchange = (e) => { this.pushUndo(); cp.dofEnabled = e.target.checked; this.renderFxDrawer(); this.requestCompRender(); };
      sec.querySelector('#chi-cam-2d').onchange = (e) => { this.pushUndo(); cp.affect2D = e.target.checked; this.requestCompRender(); };
      const bindC = (sel, key) => { const el = sec.querySelector(sel); if (!el) return; el.oninput = () => { const v = parseFloat(el.value); if (!Number.isNaN(v)) setCam(key, v); }; this.bindScrubbyNumber(el); };
      bindC('#chi-cam-px', 'poiX'); bindC('#chi-cam-py', 'poiY'); bindC('#chi-cam-pz', 'poiZ');
      bindC('#chi-cam-fdist', 'focusDist'); bindC('#chi-cam-ap', 'aperture'); bindC('#chi-cam-blvl', 'blurLevel');
      sec.querySelectorAll('[data-ckf]').forEach((b) => { b.onclick = () => this.toggleKeyframe(clip, b.dataset.ckf); });
      sec.querySelector('#chi-cam-open-dlg')?.addEventListener('click', (e) => { e.currentTarget.blur(); tl.openCameraSettingsModal?.(clip); });
      sec.querySelector('#chi-cam-orbit-null')?.addEventListener('click', (e) => { e.currentTarget.blur(); tl.createCameraOrbitNull?.(clip); });
    }

    // C) 13 Parametric 3D Shapes + Per-Shape Geometry Settings (Rings, Segments, Tube, Arc, Inner Radius, Detail!)
    if (clip.kind === 'model3d') {
      const mp = clip.model3dProps = { ...defaultModel3DProps(), ...(clip.model3dProps || {}) };
      const g = mp.geomType || 'box';

      let shapeSpecificHtml = '';
      if (g === 'box') {
        shapeSpecificHtml = `
          <div class="tl-prop-row"><span class="tl-prop-lbl">W / H / D</span>
            <div class="tl-prop-pair">
              <label class="tl-prop-field"><input id="chi-m3-w" type="number" min="4" max="2000" step="5" value="${Math.round(mp.width ?? mp.size ?? 240)}" style="width:42px;"></label>
              <label class="tl-prop-field"><input id="chi-m3-h" type="number" min="4" max="2000" step="5" value="${Math.round(mp.height ?? mp.size ?? 240)}" style="width:42px;"></label>
              <label class="tl-prop-field"><input id="chi-m3-d" type="number" min="4" max="2000" step="5" value="${Math.round(mp.depth ?? mp.size ?? 240)}" style="width:42px;"></label>
            </div>
          </div>
          <div class="tl-prop-row"><span class="tl-prop-lbl">Subdivisions</span>
            <label class="tl-prop-field"><input id="chi-m3-segs" type="number" min="1" max="24" step="1" value="${Math.round(mp.segments ?? 1)}"></label>
          </div>`;
      } else if (g === 'torus') {
        shapeSpecificHtml = `
          <div class="tl-prop-row"><span class="tl-prop-lbl"><button type="button" class="tl-kf-btn" data-mkf="m3d:tubeRadius">◆</button>Tube Radius</span>
            <label class="tl-prop-field"><input id="chi-m3-tube" type="number" min="2" max="400" step="2" value="${Math.round(mp.tubeRadius ?? 42)}"><span>px</span></label>
          </div>
          <div class="tl-prop-row"><span class="tl-prop-lbl"><button type="button" class="tl-kf-btn" data-mkf="m3d:tubularSegments">◆</button>Rings / Radial</span>
            <div class="tl-prop-pair">
              <label class="tl-prop-field" title="Tubular Segments (Rings)"><span>T</span><input id="chi-m3-tseg" type="number" min="3" max="200" step="1" value="${Math.round(mp.tubularSegments ?? 48)}"></label>
              <label class="tl-prop-field" title="Radial Segments"><span>R</span><input id="chi-m3-rseg" type="number" min="3" max="96" step="1" value="${Math.round(mp.radialSegments ?? 20)}"></label>
            </div>
          </div>
          <div class="tl-prop-row"><span class="tl-prop-lbl"><button type="button" class="tl-kf-btn" data-mkf="m3d:arcDeg">◆</button>Arc Angle</span>
            <label class="tl-prop-field"><input id="chi-m3-arc" type="number" min="10" max="360" step="5" value="${Math.round(mp.arcDeg ?? 360)}"><span>°</span></label>
          </div>`;
      } else if (g === 'torusknot') {
        shapeSpecificHtml = `
          <div class="tl-prop-row"><span class="tl-prop-lbl"><button type="button" class="tl-kf-btn" data-mkf="m3d:tubeRadius">◆</button>Tube / Rings</span>
            <div class="tl-prop-pair">
              <label class="tl-prop-field"><span>T</span><input id="chi-m3-tube" type="number" min="2" max="200" step="1" value="${Math.round(mp.tubeRadius ?? 28)}"></label>
              <label class="tl-prop-field"><span>S</span><input id="chi-m3-tseg" type="number" min="8" max="200" step="2" value="${Math.round(mp.tubularSegments ?? 96)}"></label>
            </div>
          </div>
          <div class="tl-prop-row"><span class="tl-prop-lbl">Winds P / Q</span>
            <div class="tl-prop-pair">
              <label class="tl-prop-field"><span>P</span><input id="chi-m3-p" type="number" min="1" max="12" step="1" value="${Math.round(mp.p ?? 2)}"></label>
              <label class="tl-prop-field"><span>Q</span><input id="chi-m3-q" type="number" min="1" max="12" step="1" value="${Math.round(mp.q ?? 3)}"></label>
            </div>
          </div>`;
      } else if (g === 'sphere') {
        shapeSpecificHtml = `
          <div class="tl-prop-row"><span class="tl-prop-lbl">Rings W / H</span>
            <div class="tl-prop-pair">
              <label class="tl-prop-field"><span>W</span><input id="chi-m3-segs" type="number" min="3" max="128" step="1" value="${Math.round(mp.segments ?? 36)}"></label>
              <label class="tl-prop-field"><span>H</span><input id="chi-m3-hseg" type="number" min="2" max="96" step="1" value="${Math.round(mp.heightSegments ?? 24)}"></label>
            </div>
          </div>
          <div class="tl-prop-row"><span class="tl-prop-lbl"><button type="button" class="tl-kf-btn" data-mkf="m3d:arcDeg">◆</button>Slice Arc</span>
            <label class="tl-prop-field"><input id="chi-m3-arc" type="number" min="10" max="360" step="5" value="${Math.round(mp.arcDeg ?? 360)}"><span>°</span></label>
          </div>`;
      } else if (g === 'circle') {
        shapeSpecificHtml = `
          <div class="tl-prop-row"><span class="tl-prop-lbl"><button type="button" class="tl-kf-btn" data-mkf="m3d:segments">◆</button>Segments</span>
            <label class="tl-prop-field"><input id="chi-m3-segs" type="number" min="3" max="128" step="1" value="${Math.round(mp.segments ?? 48)}"></label>
          </div>
          <div class="tl-prop-row"><span class="tl-prop-lbl"><button type="button" class="tl-kf-btn" data-mkf="m3d:arcDeg">◆</button>Arc Angle</span>
            <label class="tl-prop-field"><input id="chi-m3-arc" type="number" min="10" max="360" step="5" value="${Math.round(mp.arcDeg ?? 360)}"><span>°</span></label>
          </div>`;
      } else if (g === 'ring') {
        shapeSpecificHtml = `
          <div class="tl-prop-row"><span class="tl-prop-lbl"><button type="button" class="tl-kf-btn" data-mkf="m3d:innerRadius">◆</button>Inner Radius</span>
            <label class="tl-prop-field"><input id="chi-m3-ir" type="number" min="2" max="900" step="2" value="${Math.round(mp.innerRadius ?? 75)}"><span>px</span></label>
          </div>
          <div class="tl-prop-row"><span class="tl-prop-lbl">Segments / Arc</span>
            <div class="tl-prop-pair">
              <label class="tl-prop-field"><span>S</span><input id="chi-m3-segs" type="number" min="3" max="128" step="1" value="${Math.round(mp.segments ?? 48)}"></label>
              <label class="tl-prop-field"><span>°</span><input id="chi-m3-arc" type="number" min="10" max="360" step="5" value="${Math.round(mp.arcDeg ?? 360)}"></label>
            </div>
          </div>`;
      } else if (g === 'cylinder') {
        shapeSpecificHtml = `
          <div class="tl-prop-row"><span class="tl-prop-lbl">Top / Bot R</span>
            <div class="tl-prop-pair">
              <label class="tl-prop-field"><span>T</span><input id="chi-m3-rtop" type="number" min="0" max="800" step="2" value="${Math.round(mp.radiusTop ?? 96)}"></label>
              <label class="tl-prop-field"><span>B</span><input id="chi-m3-rbot" type="number" min="0" max="800" step="2" value="${Math.round(mp.radiusBottom ?? 96)}"></label>
            </div>
          </div>
          <div class="tl-prop-row"><span class="tl-prop-lbl">Height / Segs</span>
            <div class="tl-prop-pair">
              <label class="tl-prop-field"><span>H</span><input id="chi-m3-h" type="number" min="8" max="2000" step="5" value="${Math.round(mp.height ?? 220)}"></label>
              <label class="tl-prop-field"><span>S</span><input id="chi-m3-segs" type="number" min="3" max="128" step="1" value="${Math.round(mp.segments ?? 36)}"></label>
            </div>
          </div>
          <div class="tl-prop-row"><span class="tl-prop-lbl">Open Ended</span><input id="chi-m3-open" type="checkbox" ${mp.openEnded ? 'checked' : ''}></div>`;
      } else if (g === 'cone' || g === 'capsule') {
        shapeSpecificHtml = `
          <div class="tl-prop-row"><span class="tl-prop-lbl">Height / Segs</span>
            <div class="tl-prop-pair">
              <label class="tl-prop-field"><span>H</span><input id="chi-m3-h" type="number" min="8" max="2000" step="5" value="${Math.round(mp.height ?? 220)}"></label>
              <label class="tl-prop-field"><span>S</span><input id="chi-m3-segs" type="number" min="3" max="128" step="1" value="${Math.round(mp.segments ?? 36)}"></label>
            </div>
          </div>`;
      } else if (g === 'icosahedron' || g === 'octahedron' || g === 'dodecahedron') {
        shapeSpecificHtml = `
          <div class="tl-prop-row"><span class="tl-prop-lbl"><button type="button" class="tl-kf-btn" data-mkf="m3d:detail">◆</button>Detail Level</span>
            <label class="tl-prop-field"><input id="chi-m3-det" type="number" min="0" max="5" step="1" value="${Math.round(mp.detail ?? 0)}"></label>
          </div>`;
      } else if (g === 'plane') {
        shapeSpecificHtml = `
          <div class="tl-prop-row"><span class="tl-prop-lbl">W / H / Segs</span>
            <div class="tl-prop-pair">
              <label class="tl-prop-field"><input id="chi-m3-w" type="number" min="8" max="4000" step="5" value="${Math.round(mp.width ?? 340)}" style="width:42px;"></label>
              <label class="tl-prop-field"><input id="chi-m3-h" type="number" min="8" max="4000" step="5" value="${Math.round(mp.height ?? 340)}" style="width:42px;"></label>
              <label class="tl-prop-field"><input id="chi-m3-segs" type="number" min="1" max="64" step="1" value="${Math.round(mp.segments ?? 8)}" style="width:34px;"></label>
            </div>
          </div>`;
      }

      const sec = document.createElement('div');
      sec.className = 'tl-fx-section';
      sec.innerHTML = `
        <div class="tl-fx-sec-hdr"><span>3D Object &amp; Material</span><span>−</span></div>
        <div class="tl-fx-sec-body">
          ${(g !== 'glb' && g !== 'obj') ? `
            <div class="tl-prop-row"><span class="tl-prop-lbl">Shape</span>
              <select id="chi-m3-geom" class="tl-select" style="width:146px;">
                ${PRIMITIVE_3D_TYPES.map((pt) => `<option value="${pt.id}" ${g === pt.id ? 'selected' : ''}>${pt.label}</option>`).join('')}
              </select>
            </div>
            ${(g !== 'box' && g !== 'plane') ? `
              <div class="tl-prop-row"><span class="tl-prop-lbl"><button type="button" class="tl-kf-btn" data-mkf="m3d:size">◆</button>Size / Radius</span>
                <label class="tl-prop-field"><input id="chi-m3-size" type="number" min="10" max="2000" step="5" value="${Math.round(mp.size || 240)}"><span>px</span></label>
              </div>` : ''}
            ${shapeSpecificHtml}
            <div class="tl-prop-row"><span class="tl-prop-lbl">Color / Shade</span>
              <div style="display:flex; align-items:center; gap:7px;">
                <input id="chi-m3-col" class="chi-color-swatch" type="color" value="${mp.color || '#d8e4f0'}">
                <label style="display:inline-flex; align-items:center; gap:3px; font-size:10.5px; color:var(--tl-text-bright); cursor:pointer;"><input id="chi-m3-wire" type="checkbox" ${mp.wireframe ? 'checked' : ''}>Wire</label>
                <label style="display:inline-flex; align-items:center; gap:3px; font-size:10.5px; color:var(--tl-text-bright); cursor:pointer;"><input id="chi-m3-flat" type="checkbox" ${mp.flatShading ? 'checked' : ''}>Flat</label>
              </div>
            </div>
            <div class="tl-prop-row"><span class="tl-prop-lbl">Metal / Rough</span>
              <div class="tl-prop-pair">
                <label class="tl-prop-field"><span>M</span><input id="chi-m3-met" type="number" min="0" max="1" step="0.05" value="${(mp.metalness ?? 0.25).toFixed(2)}"></label>
                <label class="tl-prop-field"><span>R</span><input id="chi-m3-rgh" type="number" min="0.02" max="1" step="0.05" value="${(mp.roughness ?? 0.35).toFixed(2)}"></label>
              </div>
            </div>` : `<div style="font-size:10.5px; color:var(--chi-accent);">${g === 'obj' ? 'OBJ 3D Mesh Loaded' : 'GLB / GLTF 3D Mesh Loaded'}</div>`}
          <div class="tl-prop-row"><span class="tl-prop-lbl">Auto Spin Y</span>
            <label class="tl-prop-field"><input id="chi-m3-spin" type="number" step="5" value="${Math.round(mp.autoSpinY || 0)}"><span>°/s</span></label>
          </div>
        </div>
      `;
      body.appendChild(sec);

      const setM = (k, val, rerender = false) => {
        mp[k] = val;
        if (clip.keyframes?.[`m3d:${k}`]?.length > 0) this.setClipPropValue(clip, `m3d:${k}`, val);
        this.requestCompRender();
        if (rerender) { this.renderFxDrawer(); this.renderContextBar?.(); }
      };
      sec.querySelector('#chi-m3-geom')?.addEventListener('change', (e) => { this.pushUndo(); setM('geomType', e.target.value, true); });
      sec.querySelector('#chi-m3-col')?.addEventListener('input', (e) => setM('color', e.target.value));
      sec.querySelector('#chi-m3-wire')?.addEventListener('change', (e) => { this.pushUndo(); setM('wireframe', e.target.checked); });
      sec.querySelector('#chi-m3-flat')?.addEventListener('change', (e) => { this.pushUndo(); setM('flatShading', e.target.checked); });
      sec.querySelector('#chi-m3-open')?.addEventListener('change', (e) => { this.pushUndo(); setM('openEnded', e.target.checked); });
      const bM = (sel, key) => { const el = sec.querySelector(sel); if (!el) return; el.oninput = () => { const v = parseFloat(el.value); if (!Number.isNaN(v)) setM(key, v); }; this.bindScrubbyNumber(el); };
      bM('#chi-m3-size', 'size'); bM('#chi-m3-w', 'width'); bM('#chi-m3-h', 'height'); bM('#chi-m3-d', 'depth');
      bM('#chi-m3-tube', 'tubeRadius'); bM('#chi-m3-tseg', 'tubularSegments'); bM('#chi-m3-rseg', 'radialSegments');
      bM('#chi-m3-segs', 'segments'); bM('#chi-m3-hseg', 'heightSegments'); bM('#chi-m3-arc', 'arcDeg');
      bM('#chi-m3-ir', 'innerRadius'); bM('#chi-m3-rtop', 'radiusTop'); bM('#chi-m3-rbot', 'radiusBottom');
      bM('#chi-m3-p', 'p'); bM('#chi-m3-q', 'q'); bM('#chi-m3-det', 'detail');
      bM('#chi-m3-met', 'metalness'); bM('#chi-m3-rgh', 'roughness'); bM('#chi-m3-spin', 'autoSpinY');
      sec.querySelectorAll('[data-mkf]').forEach((b) => { b.onclick = () => this.toggleKeyframe(clip, b.dataset.mkf); });
    }

    // D) 3D Light
    if (clip.kind === 'light') {
      const lp = clip.lightProps = { ...defaultLightProps(), ...(clip.lightProps || {}) };
      const sec = document.createElement('div');
      sec.className = 'tl-fx-section';
      sec.innerHTML = `
        <div class="tl-fx-sec-hdr"><span>3D Light</span><span>−</span></div>
        <div class="tl-fx-sec-body">
          <div class="tl-prop-row"><span class="tl-prop-lbl">Type</span>
            <select id="chi-lgt-type" class="tl-select" style="width:146px;">
              <option value="point" ${lp.lightType === 'point' ? 'selected' : ''}>Point Light</option>
              <option value="directional" ${lp.lightType === 'directional' ? 'selected' : ''}>Directional</option>
              <option value="spot" ${lp.lightType === 'spot' ? 'selected' : ''}>Spot Light</option>
              <option value="ambient" ${lp.lightType === 'ambient' ? 'selected' : ''}>Ambient</option>
            </select>
          </div>
          <div class="tl-prop-row"><span class="tl-prop-lbl"><button type="button" class="tl-kf-btn" data-lkf="lgt:intensity">◆</button>Color / Int</span>
            <div style="display:flex; align-items:center; gap:6px;">
              <input id="chi-lgt-col" class="chi-color-swatch" type="color" value="${lp.color || '#ffffff'}">
              <label class="tl-prop-field"><input id="chi-lgt-int" type="number" min="0" max="20" step="0.1" value="${(lp.intensity ?? 2.4).toFixed(1)}"></label>
            </div>
          </div>
          ${lp.lightType === 'spot' ? `
          <div class="tl-prop-row"><span class="tl-prop-lbl">Angle / Soft</span>
            <div class="tl-prop-pair">
              <label class="tl-prop-field"><input id="chi-lgt-ang" type="number" min="5" max="88" step="1" value="${Math.round(lp.angle ?? 45)}" style="width:38px;"><span>°</span></label>
              <label class="tl-prop-field"><input id="chi-lgt-pen" type="number" min="0" max="1" step="0.05" value="${(lp.penumbra ?? 0.35).toFixed(2)}" style="width:40px;"></label>
            </div>
          </div>` : ''}
        </div>
      `;
      body.appendChild(sec);
      sec.querySelector('#chi-lgt-type').onchange = (e) => { this.pushUndo(); lp.lightType = e.target.value; this.renderFxDrawer(); this.requestCompRender(); };
      sec.querySelector('#chi-lgt-col').oninput = (e) => { lp.color = e.target.value; this.requestCompRender(); };
      const iEl = sec.querySelector('#chi-lgt-int');
      iEl.oninput = () => { const v = parseFloat(iEl.value); if (!Number.isNaN(v)) { lp.intensity = v; this.requestCompRender(); } };
      this.bindScrubbyNumber(iEl);
      const aEl = sec.querySelector('#chi-lgt-ang');
      if (aEl) { aEl.oninput = () => { const v = parseFloat(aEl.value); if (!Number.isNaN(v)) { lp.angle = clamp(v, 5, 88); this.requestCompRender(); } }; this.bindScrubbyNumber(aEl); }
      const pEl = sec.querySelector('#chi-lgt-pen');
      if (pEl) { pEl.oninput = () => { const v = parseFloat(pEl.value); if (!Number.isNaN(v)) { lp.penumbra = clamp(v, 0, 1); this.requestCompRender(); } }; this.bindScrubbyNumber(pEl); }
      sec.querySelectorAll('[data-lkf]').forEach((b) => { b.onclick = () => this.toggleKeyframe(clip, b.dataset.lkf); });
    }
  };

  const openAdd3DMenu = (anchorBtn) => {
    document.querySelectorAll('.chi-3d-add-menu').forEach((m) => m.remove());
    const rect = anchorBtn.getBoundingClientRect();
    const menu = document.createElement('div');
    menu.className = 'tl-ctx-menu chi-3d-add-menu';
    menu.style.cssText = `position:fixed; left:${Math.min(window.innerWidth - 175, Math.max(6, rect.right - 160))}px; top:${rect.bottom + 4}px; min-width:158px; z-index:99999;`;
    const items = [
      { label: 'Cube', fn: () => tl.add3DPrimitiveClip('box') },
      { label: 'Sphere', fn: () => tl.add3DPrimitiveClip('sphere') },
      { label: 'Torus', fn: () => tl.add3DPrimitiveClip('torus') },
      { label: 'Cylinder', fn: () => tl.add3DPrimitiveClip('cylinder') },
      { label: 'Cone', fn: () => tl.add3DPrimitiveClip('cone') },
      { label: 'Plane', fn: () => tl.add3DPrimitiveClip('plane') },
      { label: 'Icosahedron', fn: () => tl.add3DPrimitiveClip('icosahedron') },
      { sep: true },
      { label: 'Camera', fn: () => tl.addCameraClip() },
      { label: 'Point Light', fn: () => tl.addLightClip('point') },
      { label: 'Spot Light', fn: () => tl.addLightClip('spot') },
      { label: 'Directional Light', fn: () => tl.addLightClip('directional') },
      { label: 'Ambient Light', fn: () => tl.addLightClip('ambient') },
    ];
    for (const it of items) {
      if (it.sep) {
        const s = document.createElement('div');
        s.className = 'tl-ctx-sep';
        menu.appendChild(s);
        continue;
      }
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tl-ctx-item';
      b.textContent = it.label;
      b.onclick = () => { menu.remove(); it.fn(); };
      menu.appendChild(b);
    }
    document.body.appendChild(menu);
    const close = (ev) => {
      if (!menu.contains(ev.target) && ev.target !== anchorBtn && !anchorBtn.contains(ev.target)) {
        menu.remove();
        document.removeEventListener('mousedown', close, true);
      }
    };
    setTimeout(() => document.addEventListener('mousedown', close, true), 0);
  };

  const commitSingleUndo = (preDragSnap, label) => {
    if (!preDragSnap) return;
    const lastSnap = tl.undoStack.length > 0 ? tl._extractSnap(tl.undoStack[tl.undoStack.length - 1]) : null;
    if (lastSnap && lastSnap === preDragSnap) return;
    tl.undoStack.push({ snap: preDragSnap, label: label || '3D Transform', ts: Date.now() });
    const maxU = typeof tl.getHistoryLimit === 'function' ? tl.getHistoryLimit() : 50;
    while (tl.undoStack.length > maxU) tl.undoStack.shift();
    tl.redoStack = [];
    tl.isDirty = true;
    tl.updateProjectTitleUI?.();
    tl.updateUndoButtons?.();
    tl._notifyHistoryChange?.();
  };

  const start3DViewportNav = (navKind, e) => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX, startY = e.clientY;
    const activeCam = eng.getTopmostActiveCamera(tl.playhead);

    if (eng.viewMode === 'active' && !activeCam) {
      eng.viewMode = 'custom';
      const vs = document.getElementById('chi-3d-view');
      if (vs) vs.value = 'custom';
    } else if (navKind === 'orbit' && eng.viewMode !== 'active' && eng.viewMode !== 'custom') {
      // Orbiting from an orthographic preset smoothly transitions to Custom View
      eng.viewMode = 'custom';
      const vs = document.getElementById('chi-3d-view');
      if (vs) vs.value = 'custom';
    }

    const useActiveCam = eng.viewMode === 'active' && Boolean(activeCam);
    const preSnap = useActiveCam ? tl.captureSnapshot() : null;
    let moved = false;
    let accDx = 0, accDy = 0;

    const origYaw = eng.customYaw, origPitch = eng.customPitch, origDist = eng.customDist;
    const origTarget = eng.customTarget.clone();
    eng.ensureCameraReady();
    const camRight = new THREE.Vector3().setFromMatrixColumn(eng.camera.matrixWorld, 0).normalize();
    const camUp = new THREE.Vector3().setFromMatrixColumn(eng.camera.matrixWorld, 1).normalize();
    const camFwd = new THREE.Vector3().setFromMatrixColumn(eng.camera.matrixWorld, 2).multiplyScalar(-1).normalize();

    let origCamPos = null, origPoi = null, origSpherical = null;
    if (useActiveCam) {
      const r = tl.getLocalTransformRaw(activeCam, tl.playhead);
      const cp = activeCam.cameraProps || {};
      origCamPos = new THREE.Vector3(r.px, -r.py, -r.pz);
      origPoi = cp.twoNode ? new THREE.Vector3(cp.poiX ?? 0, -(cp.poiY ?? 0), -(cp.poiZ ?? 0)) : new THREE.Vector3(0, 0, 0);
      const offset = origCamPos.clone().sub(origPoi);
      const rad = Math.max(40, offset.length());
      origSpherical = {
        rad,
        yaw: Math.atan2(offset.x, offset.z),
        pitch: Math.asin(clamp(offset.y / rad, -0.99, 0.99)),
      };
    }

    const suppressCtx = (ce) => { ce.preventDefault(); ce.stopPropagation(); };
    if (e.button === 2) window.addEventListener('contextmenu', suppressCtx, true);
    // Invisible mouse cursor + infinite pointer-lock deltas while navigating 3D (only in 3D!)
    document.body.classList.add('chi-3d-dragging-cursor');
    const lockEl = document.getElementById('tl-monitor-viewport');
    let hasPtrLock = false;
    try {
      if (lockEl && typeof lockEl.requestPointerLock === 'function') {
        const p = lockEl.requestPointerLock();
        if (p && typeof p.catch === 'function') p.catch(() => {});
        hasPtrLock = document.pointerLockElement === lockEl;
      }
    } catch {}
    eng._isNavDragging = true;
    tl._chi3dFastMoving = true;
    let navRaf = 0;

    const onMove = (me) => {
      const lockedNow = Boolean(document.pointerLockElement);
      if (lockedNow || hasPtrLock) {
        hasPtrLock = lockedNow;
        accDx += me.movementX || 0;
        accDy += me.movementY || 0;
      } else {
        accDx = me.clientX - startX;
        accDy = me.clientY - startY;
      }
      const dx = accDx, dy = accDy;
      if (Math.hypot(dx, dy) > 1.5) moved = true;
      const sens = me.shiftKey ? 0.25 : 1;

      if (useActiveCam) {
        if (navKind === 'dolly') {
          const step = dy * 8.5 * sens;
          const np = origCamPos.clone().addScaledVector(camFwd, -step);
          tl.setClipTransformProp(activeCam, 'x', Math.round(np.x), false);
          tl.setClipTransformProp(activeCam, 'y', Math.round(-np.y), false);
          tl.setClipTransformProp(activeCam, 'z', Math.round(-np.z), false);
        } else if (navKind === 'pan') {
          const panScale = Math.max(1.0, origSpherical.rad / 380) * sens;
          const shift = camRight.clone().multiplyScalar(-dx * panScale).addScaledVector(camUp, dy * panScale);
          const np = origCamPos.clone().add(shift);
          tl.setClipTransformProp(activeCam, 'x', Math.round(np.x), false);
          tl.setClipTransformProp(activeCam, 'y', Math.round(-np.y), false);
          tl.setClipTransformProp(activeCam, 'z', Math.round(-np.z), false);
          if (activeCam.cameraProps?.twoNode) {
            const nPoi = origPoi.clone().add(shift);
            activeCam.cameraProps.poiX = Math.round(nPoi.x);
            activeCam.cameraProps.poiY = Math.round(-nPoi.y);
            activeCam.cameraProps.poiZ = Math.round(-nPoi.z);
          }
        } else {
          const nyaw = origSpherical.yaw - dx * 0.0175 * sens;
          const npitch = clamp(origSpherical.pitch + dy * 0.0175 * sens, -1.48, 1.48);
          const r = origSpherical.rad;
          const np = new THREE.Vector3(
            origPoi.x + r * Math.cos(npitch) * Math.sin(nyaw),
            origPoi.y + r * Math.sin(npitch),
            origPoi.z + r * Math.cos(npitch) * Math.cos(nyaw)
          );
          tl.setClipTransformProp(activeCam, 'x', Math.round(np.x), false);
          tl.setClipTransformProp(activeCam, 'y', Math.round(-np.y), false);
          tl.setClipTransformProp(activeCam, 'z', Math.round(-np.z), false);
        }
      } else {
        if (navKind === 'dolly') {
          eng.customDist = clamp(origDist * Math.exp(dy * 0.014 * sens), 120, 9000);
        } else if (navKind === 'pan') {
          const panScale = Math.max(1.0, origDist / 360) * sens;
          eng.customTarget.copy(origTarget)
            .addScaledVector(camRight, -dx * panScale)
            .addScaledVector(camUp, dy * panScale);
        } else {
          eng.customYaw = origYaw - dx * 0.018 * sens;
          eng.customPitch = clamp(origPitch + dy * 0.018 * sens, -1.48, 1.48);
        }
      }
      if (!navRaf) {
        navRaf = requestAnimationFrame(() => {
          navRaf = 0;
          tl.renderFrameAt(tl.playhead);
          tl.updateMonitorGizmo();
          eng.updateNavGizmoOrientation?.();
        });
      }
    };

    const cleanupCursor = () => {
      document.body.classList.remove('chi-3d-dragging-cursor');
      try { if (document.pointerLockElement) document.exitPointerLock?.(); } catch {}
    };

    const onUp = () => {
      if (navRaf) { cancelAnimationFrame(navRaf); navRaf = 0; }
      eng._isNavDragging = false;
      tl._chi3dFastMoving = false;
      cleanupCursor();
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('blur', onUp);
      if (e.button === 2) setTimeout(() => window.removeEventListener('contextmenu', suppressCtx, true), 40);
      if (useActiveCam && moved) commitSingleUndo(preSnap, '3D Camera Move');
      tl.requestCompRender();
      tl.updateMonitorGizmo();
      if (useActiveCam && tl.fxDrawerOpen && tl.fxDrawerTab === 'props') tl.renderFxDrawer();
      if (useActiveCam) tl.renderTracks();
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    window.addEventListener('blur', onUp);
  };

  const start3DGizmoDrag = (sel, axis, e, monVp) => {
    e.preventDefault();
    e.stopPropagation();
    tl.pause();
    eng.ensureCameraReady();

    const canvasRect = tl.compCanvas.getBoundingClientRect();
    const vpRect = monVp.getBoundingClientRect();
    const snapBasis = eng.getGizmoBasis(sel, tl.playhead);
    const { origin: startWorldPos, worldQuat: startWorldQuat, invParentMat, invParentQuat, localRaw: r0, bx, by, bz } = snapBasis;

    const preDragSnap = tl.captureSnapshot();
    const preTransform = JSON.parse(JSON.stringify(sel.transform || {}));
    const preKeyframes = JSON.parse(JSON.stringify(sel.keyframes || {}));
    const preSepScale = Boolean(sel.separateScale);

    const startMouseX = e.clientX, startMouseY = e.clientY;
    const camPos = eng.camera.position.clone();
    const viewDir = camPos.clone().sub(startWorldPos).normalize();
    const camRight = new THREE.Vector3().setFromMatrixColumn(eng.camera.matrixWorld, 0).normalize();
    const camUp = new THREE.Vector3().setFromMatrixColumn(eng.camera.matrixWorld, 1).normalize();
    const L = eng.getConstantGizmoScale(startWorldPos, canvasRect, 78);
    const worldUnitsPerPx = L / 78;

    const startRay = eng.screenToRay(startMouseX, startMouseY, canvasRect);
    const p0Screen = eng.projectToVp(startWorldPos, canvasRect, vpRect);

    const isAxisMove = axis === 'moveX' || axis === 'moveY' || axis === 'moveZ';
    const isPlanarMove = axis === 'moveXY' || axis === 'moveYZ' || axis === 'moveXZ';
    const isScreenMove = axis === 'moveScreen';
    const isAxisRot = axis === 'rotX' || axis === 'rotY' || axis === 'rotZ' || axis === 'rotScreen';
    const isTrackball = axis === 'rotTrackball';
    const isScale = axis === 'scX' || axis === 'scY' || axis === 'scZ' || axis === 'scXY' || axis === 'scYZ' || axis === 'scXZ' || axis === 'scAll';

    let dragKind = 'axis';
    let dragLabel = '3D Move';
    if (isPlanarMove) dragKind = 'planar';
    else if (isScreenMove) dragKind = 'screen';
    else if (isAxisRot || isTrackball) { dragKind = 'rotate'; dragLabel = '3D Rotate'; }
    else if (isScale) { dragKind = 'scale'; dragLabel = '3D Scale'; }

    // Precompute axis / plane geometry from snapshot
    let axisDir = bx.clone();
    let guideColor = '#E53935';
    let axisShort = 'X';
    if (axis === 'moveY' || axis === 'rotY' || axis === 'scY') { axisDir = by.clone(); guideColor = '#43A047'; axisShort = 'Y'; }
    else if (axis === 'moveZ' || axis === 'rotZ' || axis === 'scZ') { axisDir = bz.clone(); guideColor = '#1E88E5'; axisShort = 'Z'; }
    else if (axis === 'rotScreen') { axisDir = viewDir.clone(); guideColor = '#F1F5F9'; axisShort = 'View'; }

    // Virtual plane for single-axis move or planar move
    let movePlane = null;
    let startPlaneHit = null;
    let useGrazingMove = false;
    let screenAxis2D = { x: 1, y: 0 };
    let planeU = bx.clone(), planeV = by.clone();

    if (isAxisMove || isScale) {
      const pTip = eng.projectToVp(startWorldPos.clone().addScaledVector(axisDir, L), canvasRect, vpRect);
      const svx = pTip.x - p0Screen.x, svy = pTip.y - p0Screen.y;
      const slen = Math.hypot(svx, svy);
      if (slen > 3) screenAxis2D = { x: svx / slen, y: svy / slen };

      const tangent = new THREE.Vector3().crossVectors(viewDir, axisDir);
      if (tangent.lengthSq() > 1e-4 && Math.abs(viewDir.dot(axisDir)) < 0.92) {
        const planeN = new THREE.Vector3().crossVectors(axisDir, tangent).normalize();
        movePlane = new THREE.Plane().setFromNormalAndCoplanarPoint(planeN, startWorldPos);
        const hit = new THREE.Vector3();
        if (Math.abs(startRay.direction.dot(planeN)) >= 0.05 && startRay.intersectPlane(movePlane, hit)) {
          startPlaneHit = hit;
        } else {
          useGrazingMove = true;
        }
      } else {
        useGrazingMove = true;
      }
    } else if (isPlanarMove || isScreenMove) {
      let planeN = viewDir.clone();
      if (axis === 'moveXY') { planeN = bz.clone(); planeU = bx.clone(); planeV = by.clone(); axisShort = 'XY'; }
      else if (axis === 'moveYZ') { planeN = bx.clone(); planeU = by.clone(); planeV = bz.clone(); axisShort = 'YZ'; }
      else if (axis === 'moveXZ') { planeN = by.clone(); planeU = bx.clone(); planeV = bz.clone(); axisShort = 'XZ'; }
      else { planeN = viewDir.clone(); planeU = camRight.clone(); planeV = camUp.clone(); axisShort = 'Free'; }
      movePlane = new THREE.Plane().setFromNormalAndCoplanarPoint(planeN, startWorldPos);
      const hit = new THREE.Vector3();
      if (Math.abs(startRay.direction.dot(planeN)) >= 0.05 && startRay.intersectPlane(movePlane, hit)) {
        startPlaneHit = hit;
      }
    }

    // Rotation state (Face-on ray-plane vs Edge-on 2D tangent projection!)
    let rotPlane = null;
    let rotEdgeOn = false;
    let rotPrevVec = null;
    let rotRefU = null, rotRefV = null;
    let rotScreenTan = { x: 1, y: 0 };
    let totalRotRad = 0;
    let prevClientX = startMouseX, prevClientY = startMouseY;
    let lastEuler = { rotX: r0.rotXDeg, rotY: r0.rotYDeg, rotation: r0.rotDeg };

    if (isAxisRot) {
      rotPlane = new THREE.Plane().setFromNormalAndCoplanarPoint(axisDir, startWorldPos);
      const faceDot = Math.abs(viewDir.dot(axisDir));
      rotEdgeOn = faceDot < 0.25;

      // Build reference U/V in rotation plane for pie-wedge visual
      const hit0 = new THREE.Vector3();
      if (!rotEdgeOn && Math.abs(startRay.direction.dot(axisDir)) >= 0.05 && startRay.intersectPlane(rotPlane, hit0)) {
        rotPrevVec = hit0.clone().sub(startWorldPos);
        if (rotPrevVec.lengthSq() > 1e-4) {
          rotPrevVec.normalize();
          rotRefU = rotPrevVec.clone();
          rotRefV = new THREE.Vector3().crossVectors(axisDir, rotRefU).normalize();
        } else {
          rotEdgeOn = true;
        }
      } else {
        rotEdgeOn = true;
      }

      if (rotEdgeOn) {
        // Compute 3D tangent at the click point projected onto 2D screen!
        let radial = viewDir.clone().addScaledVector(axisDir, -viewDir.dot(axisDir));
        if (radial.lengthSq() < 1e-4) radial = bx.clone();
        radial.normalize();
        rotRefU = radial.clone();
        rotRefV = new THREE.Vector3().crossVectors(axisDir, rotRefU).normalize();
        const tan3 = rotRefV.clone();
        const pA = eng.projectToVp(startWorldPos.clone().addScaledVector(rotRefU, L * 0.96), canvasRect, vpRect);
        const pB = eng.projectToVp(startWorldPos.clone().addScaledVector(rotRefU, L * 0.96).addScaledVector(tan3, L * 0.5), canvasRect, vpRect);
        const tx = pB.x - pA.x, ty = pB.y - pA.y;
        const tl2 = Math.hypot(tx, ty);
        if (tl2 > 2) rotScreenTan = { x: tx / tl2, y: ty / tl2 };
      }
    }

    eng.activeDrag = {
      clipId: sel.id,
      axis,
      kind: dragKind,
      startWorldPos: startWorldPos.clone(),
      guideLineAxis: isAxisMove ? axisDir.clone() : null,
      guideColor,
      rotRefU,
      rotRefV,
      displayAngleRad: 0,
      visualScaleRatio: 1,
      readoutText: '',
    };

    let changed = false;
    let cancelled = false;
    let prevDistRaw = 0;
    let accumDeltaDist = 0;
    let accumPlanar = new THREE.Vector3();
    let prevPlanarRaw = new THREE.Vector3();
    let trackballYaw = 0, trackballPitch = 0;
    let accumScaleDelta = 0;

    const setFastProp = (prop, val) => {
      sel.transform = sel.transform || {};
      sel.transform[prop] = val;
      if (sel.keyframes?.[prop]?.length > 0) {
        const lt = clamp(tl.playhead - sel.start, 0, sel.duration);
        const existing = sel.keyframes[prop].find((k) => Math.abs(k.t - lt) < 0.04);
        if (existing) existing.v = val;
      }
    };
    const applyWorldPos = (newWorldPos) => {
      const localPos = newWorldPos.clone().applyMatrix4(invParentMat);
      setFastProp('x', Math.round(localPos.x * 10) / 10);
      setFastProp('y', Math.round(-localPos.y * 10) / 10);
      setFastProp('z', Math.round(-localPos.z * 10) / 10);
    };

    const applyWorldQuat = (newWorldQuat) => {
      const newLocalQuat = invParentQuat.clone().multiply(newWorldQuat).normalize();
      const eu = eng.quatToChiEulerClosest(newLocalQuat, lastEuler.rotX, lastEuler.rotY, lastEuler.rotation);
      lastEuler = eu;
      setFastProp('rotX', eu.rotX);
      setFastProp('rotY', eu.rotY);
      setFastProp('rotation', eu.rotation);
    };

    tl._chi3dFastMoving = true;
    let dragRaf = 0;
    const finishDrag = (doCancel) => {
      tl._chi3dFastMoving = false;
      if (dragRaf) { cancelAnimationFrame(dragRaf); dragRaf = 0; }
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('mousedown', onCancelRightClick, true);
      window.removeEventListener('contextmenu', onSuppressCtx, true);

      if (doCancel) {
        cancelled = true;
        sel.transform = preTransform;
        sel.keyframes = preKeyframes;
        sel.separateScale = preSepScale;
      } else if (changed) {
        commitSingleUndo(preDragSnap, dragLabel);
      }

      eng.activeDrag = null;
      tl.requestCompRender();
      tl.updateMonitorGizmo();
      tl.renderTracks();
      if (tl.fxDrawerOpen && tl.fxDrawerTab === 'props') tl.renderFxDrawer();
    };

    const onSuppressCtx = (ce) => { ce.preventDefault(); ce.stopPropagation(); };
    const onCancelRightClick = (re) => {
      if (re.button === 2) {
        re.preventDefault();
        re.stopPropagation();
        finishDrag(true);
      }
    };
    const onKeyDown = (ke) => {
      if (ke.key === 'Escape') {
        ke.preventDefault();
        ke.stopPropagation();
        finishDrag(true);
      }
    };

    const onMove = (me) => {
      if (cancelled) return;
      const stepDx = me.clientX - prevClientX;
      const stepDy = me.clientY - prevClientY;
      prevClientX = me.clientX;
      prevClientY = me.clientY;
      const precision = me.shiftKey ? 0.1 : 1.0;
      const snapOn = me.ctrlKey || me.metaKey;

      if (isAxisMove) {
        let rawDist = prevDistRaw;
        if (!useGrazingMove && movePlane && startPlaneHit) {
          const curRay = eng.screenToRay(me.clientX, me.clientY, canvasRect);
          const hit = new THREE.Vector3();
          if (Math.abs(curRay.direction.dot(movePlane.normal)) >= 0.05 && curRay.intersectPlane(movePlane, hit)) {
            rawDist = hit.sub(startPlaneHit).dot(axisDir);
          }
        } else {
          const totalProjPx = (me.clientX - startMouseX) * screenAxis2D.x + (me.clientY - startMouseY) * screenAxis2D.y;
          rawDist = totalProjPx * worldUnitsPerPx;
        }
        const stepDist = (rawDist - prevDistRaw) * precision;
        prevDistRaw = rawDist;
        accumDeltaDist += stepDist;
        const finalDist = snapOn ? Math.round(accumDeltaDist / 10) * 10 : accumDeltaDist;
        if (Math.abs(finalDist) > 0.05) changed = true;
        applyWorldPos(startWorldPos.clone().addScaledVector(axisDir, finalDist));
        eng.activeDrag.readoutText = `${axisShort} ${finalDist >= 0 ? '+' : ''}${Math.round(finalDist)}px`;
      } else if (isPlanarMove || isScreenMove) {
        let curRaw = prevPlanarRaw.clone();
        if (movePlane && startPlaneHit) {
          const curRay = eng.screenToRay(me.clientX, me.clientY, canvasRect);
          const hit = new THREE.Vector3();
          if (Math.abs(curRay.direction.dot(movePlane.normal)) >= 0.05 && curRay.intersectPlane(movePlane, hit)) {
            curRaw = hit.sub(startPlaneHit);
          }
        } else {
          const dx = (me.clientX - startMouseX) * worldUnitsPerPx;
          const dy = -(me.clientY - startMouseY) * worldUnitsPerPx;
          curRaw = camRight.clone().multiplyScalar(dx).addScaledVector(camUp, dy);
        }
        const stepVec = curRaw.clone().sub(prevPlanarRaw).multiplyScalar(precision);
        prevPlanarRaw.copy(curRaw);
        accumPlanar.add(stepVec);
        let du = accumPlanar.dot(planeU);
        let dv = accumPlanar.dot(planeV);
        if (snapOn) { du = Math.round(du / 10) * 10; dv = Math.round(dv / 10) * 10; }
        const finalVec = planeU.clone().multiplyScalar(du).addScaledVector(planeV, dv);
        if (finalVec.length() > 0.05) changed = true;
        applyWorldPos(startWorldPos.clone().add(finalVec));
        eng.activeDrag.readoutText = `${axisShort} ${du >= 0 ? '+' : ''}${Math.round(du)}, ${dv >= 0 ? '+' : ''}${Math.round(dv)}`;
      } else if (isAxisRot) {
        if (!rotEdgeOn && rotPlane && rotPrevVec) {
          const curRay = eng.screenToRay(me.clientX, me.clientY, canvasRect);
          const hit = new THREE.Vector3();
          if (Math.abs(curRay.direction.dot(axisDir)) >= 0.05 && curRay.intersectPlane(rotPlane, hit)) {
            const curVec = hit.sub(startWorldPos);
            if (curVec.lengthSq() > 1e-4) {
              curVec.normalize();
              const cross = new THREE.Vector3().crossVectors(rotPrevVec, curVec);
              const dTheta = Math.atan2(cross.dot(axisDir), clamp(rotPrevVec.dot(curVec), -1, 1));
              totalRotRad += dTheta * 1.35 * precision;
              rotPrevVec.copy(curVec);
            }
          }
        } else {
          const projPx = stepDx * rotScreenTan.x + stepDy * rotScreenTan.y;
          totalRotRad += projPx * 0.026 * precision;
        }
        let finalDeg = (totalRotRad * 180) / Math.PI;
        if (snapOn) finalDeg = Math.round(finalDeg / 15) * 15;
        const finalRad = (finalDeg * Math.PI) / 180;
        if (Math.abs(finalDeg) > 0.05) changed = true;
        const deltaQ = new THREE.Quaternion().setFromAxisAngle(axisDir, finalRad);
        const newWorldQ = deltaQ.multiply(startWorldQuat).normalize();
        applyWorldQuat(newWorldQ);
        eng.activeDrag.displayAngleRad = finalRad;
        eng.activeDrag.readoutText = `${axisShort} ${finalDeg >= 0 ? '+' : ''}${finalDeg.toFixed(1)}°`;
      } else if (isTrackball) {
        trackballYaw += stepDx * 0.019 * precision;
        trackballPitch += stepDy * 0.019 * precision;
        let yDeg = (trackballYaw * 180) / Math.PI;
        let pDeg = (trackballPitch * 180) / Math.PI;
        if (snapOn) { yDeg = Math.round(yDeg / 15) * 15; pDeg = Math.round(pDeg / 15) * 15; }
        if (Math.abs(yDeg) > 0.05 || Math.abs(pDeg) > 0.05) changed = true;
        const qYaw = new THREE.Quaternion().setFromAxisAngle(camUp, (yDeg * Math.PI) / 180);
        const qPitch = new THREE.Quaternion().setFromAxisAngle(camRight, (pDeg * Math.PI) / 180);
        const newWorldQ = qYaw.multiply(qPitch).multiply(startWorldQuat).normalize();
        applyWorldQuat(newWorldQ);
        eng.activeDrag.readoutText = `Trackball ${yDeg.toFixed(0)}°, ${pDeg.toFixed(0)}°`;
      } else if (isScale) {
        const stepProj = (axis === 'scAll' || axis === 'scXY' || axis === 'scYZ' || axis === 'scXZ')
          ? (stepDx - stepDy)
          : (stepDx * screenAxis2D.x + stepDy * screenAxis2D.y);
        accumScaleDelta += stepProj * 0.65 * precision;
        const applyScaleVal = (basePct, deltaPct) => {
          let nv = Math.max(1, basePct + deltaPct);
          if (snapOn) nv = Math.max(10, Math.round(nv / 10) * 10);
          return Math.round(nv * 10) / 10;
        };
        const baseX = (r0.scX || 1) * 100;
        const baseY = (r0.scY || 1) * 100;
        const baseZ = (r0.scZ || 1) * 100;
        if (Math.abs(accumScaleDelta) > 0.1) changed = true;

        if (axis === 'scAll') {
          const ratio = Math.max(0.05, 1 + accumScaleDelta / 100);
          if (sel.separateScale) {
            tl.setClipTransformProp(sel, 'scaleX', applyScaleVal(baseX, baseX * (ratio - 1)), false);
            tl.setClipTransformProp(sel, 'scaleY', applyScaleVal(baseY, baseY * (ratio - 1)), false);
            tl.setClipTransformProp(sel, 'scaleZ', applyScaleVal(baseZ, baseZ * (ratio - 1)), false);
          } else {
            tl.setClipTransformProp(sel, 'scale', applyScaleVal(baseX, accumScaleDelta), false);
          }
          eng.activeDrag.readoutText = `Scale ${Math.round(applyScaleVal(baseX, accumScaleDelta))}%`;
        } else {
          if (!sel.separateScale) {
            sel.separateScale = true;
            sel.transform.scaleX = baseX;
            sel.transform.scaleY = baseY;
            sel.transform.scaleZ = baseZ;
          }
          if (axis === 'scX') {
            const nv = applyScaleVal(baseX, accumScaleDelta);
            tl.setClipTransformProp(sel, 'scaleX', nv, false);
            eng.activeDrag.visualScaleRatio = nv / Math.max(1, baseX);
            eng.activeDrag.readoutText = `Scale X ${Math.round(nv)}%`;
          } else if (axis === 'scY') {
            const nv = applyScaleVal(baseY, accumScaleDelta);
            tl.setClipTransformProp(sel, 'scaleY', nv, false);
            eng.activeDrag.visualScaleRatio = nv / Math.max(1, baseY);
            eng.activeDrag.readoutText = `Scale Y ${Math.round(nv)}%`;
          } else if (axis === 'scZ') {
            const nv = applyScaleVal(baseZ, accumScaleDelta);
            tl.setClipTransformProp(sel, 'scaleZ', nv, false);
            eng.activeDrag.visualScaleRatio = nv / Math.max(1, baseZ);
            eng.activeDrag.readoutText = `Scale Z ${Math.round(nv)}%`;
          } else if (axis === 'scXY') {
            const nx = applyScaleVal(baseX, accumScaleDelta), ny = applyScaleVal(baseY, accumScaleDelta);
            tl.setClipTransformProp(sel, 'scaleX', nx, false);
            tl.setClipTransformProp(sel, 'scaleY', ny, false);
            eng.activeDrag.readoutText = `Scale XY ${Math.round(nx)}%`;
          } else if (axis === 'scYZ') {
            const ny = applyScaleVal(baseY, accumScaleDelta), nz = applyScaleVal(baseZ, accumScaleDelta);
            tl.setClipTransformProp(sel, 'scaleY', ny, false);
            tl.setClipTransformProp(sel, 'scaleZ', nz, false);
            eng.activeDrag.readoutText = `Scale YZ ${Math.round(ny)}%`;
          } else if (axis === 'scXZ') {
            const nx = applyScaleVal(baseX, accumScaleDelta), nz = applyScaleVal(baseZ, accumScaleDelta);
            tl.setClipTransformProp(sel, 'scaleX', nx, false);
            tl.setClipTransformProp(sel, 'scaleZ', nz, false);
            eng.activeDrag.readoutText = `Scale XZ ${Math.round(nx)}%`;
          }
        }
      }

      if (!dragRaf) {
        dragRaf = requestAnimationFrame(() => {
          dragRaf = 0;
          tl.requestCompRender();
          tl.updateMonitorGizmo();
        });
      }
    };

    const onUp = () => finishDrag(false);

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('mousedown', onCancelRightClick, true);
    window.addEventListener('contextmenu', onSuppressCtx, true);
    tl.updateMonitorGizmo();
  };

  const wirePhase4UI = () => {
    document.querySelectorAll('[data-3dgizmo]').forEach((b) => {
      b.onclick = (e) => { e.currentTarget.blur(); tl.set3DGizmoMode(b.dataset['3dgizmo']); };
    });

    document.querySelectorAll('[data-3dspace]').forEach((b) => {
      b.onclick = (e) => { e.currentTarget.blur(); tl.set3DGizmoSpace(b.dataset['3dspace']); };
    });

    document.querySelectorAll('[data-3dnav]').forEach((b) => {
      b.onclick = (e) => {
        e.currentTarget.blur();
        const t = b.dataset['3dnav'];
        tl.setChiTool?.(tl.activeTool === t ? 'select' : t);
      };
    });

    const modeBtn = document.getElementById('chi-btn-3d-mode');
    if (modeBtn) {
      modeBtn.onclick = (e) => {
        e.currentTarget.blur();
        const currentlyOn = Boolean(tl.is3DMode || (eng.hasAny3DInComp() && !tl._3dModeUserOff));
        tl.set3DMode(!currentlyOn);
      };
    }

    const resetBtn = document.getElementById('chi-3d-reset-view');
    if (resetBtn) resetBtn.onclick = (e) => { e.currentTarget.blur(); tl.reset3DView(); };

    const ensureNavGizmoCss = () => {
      if (document.getElementById('chi-3d-nav-gizmo-css')) return;
      const st = document.createElement('style');
      st.id = 'chi-3d-nav-gizmo-css';
      st.textContent = `
        #chi-3d-nav-gizmo {
          position: absolute;
          top: 10px;
          right: 10px;
          z-index: 48;
          display: none;
          flex-direction: column;
          align-items: center;
          gap: 6px;
          user-select: none;
          pointer-events: none;
        }
        #chi-3d-nav-gizmo-svg {
          width: 82px;
          height: 82px;
          pointer-events: all;
          cursor: grab;
          overflow: visible;
        }
        #chi-3d-nav-gizmo-svg:active { cursor: grabbing; }
        body.chi-3d-dragging-cursor, body.chi-3d-dragging-cursor * { cursor: none !important; }
        #chi-3d-nav-gizmo-svg .c3g-sph { cursor: pointer; transition: r 0.08s ease; }
        .c3g-btn-stack {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 5px;
          pointer-events: all;
        }
        .c3g-btn {
          width: 28px;
          height: 28px;
          border-radius: 999px;
          border: 1px solid rgba(255,255,255,0.14);
          background: rgba(24,26,31,0.78);
          color: #e2e8f0;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 0;
          cursor: pointer;
          font-size: 13px;
          backdrop-filter: blur(6px);
          transition: background 0.12s, border-color 0.12s, color 0.12s;
        }
        .c3g-btn:hover { background: rgba(42,46,56,0.92); color: #fff; border-color: rgba(255,255,255,0.28); }
        .c3g-btn.active { background: var(--chi-accent, #3446c5); color: #fff; border-color: var(--chi-accent, #3446c5); }
        body[data-chi-theme="white"] .c3g-btn {
          background: rgba(255,255,255,0.86);
          color: #1e293b;
          border-color: rgba(15,23,42,0.16);
        }
        body[data-chi-theme="white"] .c3g-btn:hover { background: #fff; color: #0f172a; }
        body[data-chi-theme="white"] .c3g-btn.active { background: var(--chi-accent, #3446c5); color: #fff; border-color: var(--chi-accent, #3446c5); }
        /* AE-style Camera Settings Modal */
        .chi-cam-modal {
          width: 590px; max-width: 94vw;
          background: var(--tl-panel, #1b1d22);
          border: 1px solid var(--tl-border, #323640);
          border-radius: 8px;
          box-shadow: 0 18px 48px rgba(0,0,0,0.48);
          color: var(--tl-text-bright, #f1f5f9);
          font-family: 'Geist', -apple-system, sans-serif;
          overflow: hidden;
        }
        .chi-cam-hdr {
          padding: 9px 14px;
          border-bottom: 1px solid var(--tl-border, #2b2f38);
          font-family: 'Geist Mono', monospace;
          font-size: 11px; font-weight: 600;
          letter-spacing: 0.02em;
          display: flex; align-items: center; justify-content: space-between;
          background: var(--tl-bg, #14161a);
        }
        .chi-cam-body { padding: 14px 16px; display: flex; flex-direction: column; gap: 10px; font-size: 11px; }
        .chi-cam-top { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 18px; }
        .chi-cam-field { display: flex; align-items: center; gap: 8px; }
        .chi-cam-field label { width: 80px; text-align: right; color: var(--tl-text-dim, #94a3b8); font-size: 10.5px; flex-shrink: 0; }
        .chi-cam-field input[type="text"], .chi-cam-field input[type="number"], .chi-cam-field select {
          flex: 1; height: 24px; min-width: 0; padding: 0 6px;
          background: var(--tl-bg, #111317); border: 1px solid var(--tl-border, #343944);
          border-radius: 4px; color: var(--tl-text-bright, #f1f5f9); font-size: 11px;
        }
        .chi-cam-diagram-box {
          position: relative;
          border: 1px solid var(--tl-border, #2b2f38);
          border-radius: 6px;
          background: var(--tl-bg, #121418);
          padding: 8px;
        }
        .chi-cam-metrics {
          display: grid; grid-template-columns: 1fr 1fr; gap: 8px 18px;
          padding-top: 2px;
        }
        .chi-cam-ftr {
          display: flex; align-items: center; justify-content: space-between;
          padding: 10px 16px; border-top: 1px solid var(--tl-border, #2b2f38);
          background: var(--tl-bg, #14161a);
        }
        .chi-cam-blue { color: #5aa9ff; font-family: 'Geist Mono', monospace; font-size: 10.5px; font-weight: 600; }
        body[data-chi-theme="white"] .chi-cam-blue { color: var(--chi-accent, #3446c5); }
      `;
      document.head.appendChild(st);
    };

    const ensureNavGizmoDom = (monVp) => {
      if (!monVp) return null;
      ensureNavGizmoCss();
      let gz = document.getElementById('chi-3d-nav-gizmo');
      if (!gz) {
        gz = document.createElement('div');
        gz.id = 'chi-3d-nav-gizmo';
        gz.innerHTML = `
          <svg id="chi-3d-nav-gizmo-svg" viewBox="0 0 82 82" width="82" height="82" aria-label="3D Viewport Orientation"></svg>
          <div class="c3g-btn-stack">
            <button type="button" class="c3g-btn" data-nav-act="dolly" title="Zoom / Dolly 3D View (drag)"><i class="ph ph-magnifying-glass-plus"></i></button>
            <button type="button" class="c3g-btn" data-nav-act="pan" title="Pan 3D View (drag)"><i class="ph ph-hand"></i></button>
            <button type="button" class="c3g-btn" data-nav-act="focus" title="Focus Selected 3D Object (/)"><i class="ph ph-crosshair-simple"></i></button>
            <button type="button" class="c3g-btn" data-nav-act="camera" title="Toggle Active Camera / Custom View"><i class="ph ph-video-camera"></i></button>
            <button type="button" class="c3g-btn" data-nav-act="grid" title="Toggle 3D Floor Grid"><i class="ph ph-grid-four"></i></button>
          </div>
        `;
        monVp.appendChild(gz);

        const svgEl = gz.querySelector('#chi-3d-nav-gizmo-svg');
        const syncCustomFromLiveCamera = () => {
          eng.ensureCameraReady();
          const distNow = Math.max(120, Math.min(9000, eng.camera.position.distanceTo(eng.customTarget)));
          eng.customDist = distNow;
          const off = eng.camera.position.clone().sub(eng.customTarget);
          eng.customYaw = Math.atan2(off.x, off.z);
          eng.customPitch = clamp(Math.asin(clamp(off.y / Math.max(1, off.length()), -0.99, 0.99)), -1.48, 1.48);
        };
        svgEl.addEventListener('mousedown', (e) => {
          const sph = e.target?.closest?.('[data-nav-axis]');
          e.stopPropagation();
          e.preventDefault();
          if (sph && e.button === 0) {
            const ax = sph.dataset.navAxis;
            const startX = e.clientX, startY = e.clientY;
            let dragged = false;
            const onCheckMove = (me) => {
              if (!dragged && Math.hypot(me.clientX - startX, me.clientY - startY) > 4) {
                dragged = true;
                window.removeEventListener('mousemove', onCheckMove);
                window.removeEventListener('mouseup', onCheckUp);
                start3DViewportNav('orbit', e);
              }
            };
            const onCheckUp = () => {
              window.removeEventListener('mousemove', onCheckMove);
              window.removeEventListener('mouseup', onCheckUp);
              if (!dragged) {
                // Keep user's exact distance & target when snapping via Blender ball!
                if (eng.viewMode === 'active') syncCustomFromLiveCamera();
                const snapAngles = {
                  px: { yaw: Math.PI / 2, pitch: 0, mode: 'right' },
                  nx: { yaw: -Math.PI / 2, pitch: 0, mode: 'left' },
                  py: { yaw: 0, pitch: 1.48, mode: 'top' },
                  ny: { yaw: 0, pitch: -1.48, mode: 'bottom' },
                  pz: { yaw: 0, pitch: 0, mode: 'front' },
                  nz: { yaw: Math.PI, pitch: 0, mode: 'back' },
                };
                const snap = snapAngles[ax] || snapAngles.pz;
                eng.customYaw = snap.yaw;
                eng.customPitch = snap.pitch;
                eng.viewMode = snap.mode;
                const d = clamp(eng.customDist, 120, 9000);
                eng.camera.position.set(
                  eng.customTarget.x + d * Math.cos(eng.customPitch) * Math.sin(eng.customYaw),
                  eng.customTarget.y + d * Math.sin(eng.customPitch),
                  eng.customTarget.z + d * Math.cos(eng.customPitch) * Math.cos(eng.customYaw)
                );
                eng.camera.up.set(0, 1, 0);
                eng.camera.lookAt(eng.customTarget);
                eng.camera.updateMatrixWorld(true);
                const vs = document.getElementById('chi-3d-view');
                if (vs) vs.value = snap.mode;
                tl.requestCompRender();
                tl.updateMonitorGizmo();
                tl.sync3DToolbarVisibility();
                eng.updateNavGizmoOrientation?.();
              }
            };
            window.addEventListener('mousemove', onCheckMove);
            window.addEventListener('mouseup', onCheckUp);
            return;
          }
          start3DViewportNav('orbit', e);
        });

        gz.querySelector('[data-nav-act="dolly"]')?.addEventListener('mousedown', (e) => {
          if (e.button !== 0) return;
          start3DViewportNav('dolly', e);
        });
        gz.querySelector('[data-nav-act="pan"]')?.addEventListener('mousedown', (e) => {
          if (e.button !== 0) return;
          start3DViewportNav('pan', e);
        });
        gz.querySelector('[data-nav-act="focus"]')?.addEventListener('click', (e) => {
          e.stopPropagation();
          e.currentTarget.blur();
          tl.focusSelected3DObject();
        });
        gz.querySelector('[data-nav-act="camera"]')?.addEventListener('click', (e) => {
          e.stopPropagation();
          e.currentTarget.blur();
          if (eng.viewMode === 'active') {
            syncCustomFromLiveCamera();
            eng.viewMode = 'custom';
          } else {
            eng.viewMode = 'active';
          }
          const vs = document.getElementById('chi-3d-view');
          if (vs) vs.value = eng.viewMode;
          tl.requestCompRender();
          tl.updateMonitorGizmo();
          tl.sync3DToolbarVisibility();
        });
        gz.querySelector('[data-nav-act="grid"]')?.addEventListener('click', (e) => {
          e.stopPropagation();
          e.currentTarget.blur();
          eng.showGrid = !eng.showGrid;
          eng._forceShowGrid = eng.showGrid;
          tl.sync3DToolbarVisibility();
          tl.requestCompRender();
        });
      }
      return gz;
    };

    // Persistent SVG Blender-style Orientation Ball (zero innerHTML thrashing, tracks live camera!)
    const navAxisNodes = new Map();
    eng.updateNavGizmoOrientation = () => {
      const svgEl = document.getElementById('chi-3d-nav-gizmo-svg');
      if (!svgEl) return;
      if (!svgEl._chiInit) {
        svgEl._chiInit = true;
        const NS = 'http://www.w3.org/2000/svg';
        const bgC = document.createElementNS(NS, 'circle');
        bgC.setAttribute('cx', '41'); bgC.setAttribute('cy', '41'); bgC.setAttribute('r', '36');
        bgC.setAttribute('fill', 'rgba(128,128,128,0.10)');
        bgC.setAttribute('pointer-events', 'none');
        svgEl.appendChild(bgC);

        const defs = [
          { id: 'px', label: 'X', col: '#e53935', pos: true },
          { id: 'nx', label: '', col: '#e53935', pos: false },
          { id: 'py', label: 'Y', col: '#69c236', pos: true },
          { id: 'ny', label: '', col: '#69c236', pos: false },
          { id: 'pz', label: 'Z', col: '#2f80ed', pos: true },
          { id: 'nz', label: '', col: '#2f80ed', pos: false },
        ];
        for (const d of defs) {
          const line = document.createElementNS(NS, 'line');
          line.setAttribute('x1', '41'); line.setAttribute('y1', '41');
          line.setAttribute('stroke', d.col);
          line.setAttribute('stroke-width', d.pos ? '2' : '1.2');
          line.setAttribute('stroke-opacity', d.pos ? '0.9' : '0.35');
          line.setAttribute('pointer-events', 'none');
          svgEl.appendChild(line);

          const g = document.createElementNS(NS, 'g');
          g.setAttribute('class', 'c3g-sph');
          g.dataset.navAxis = d.id;
          const circ = document.createElementNS(NS, 'circle');
          circ.setAttribute('r', d.pos ? '9' : '6.5');
          circ.setAttribute('fill', d.col);
          circ.setAttribute('stroke', d.pos ? 'none' : d.col);
          circ.setAttribute('stroke-width', '1.2');
          g.appendChild(circ);
          if (d.label) {
            const txt = document.createElementNS(NS, 'text');
            txt.setAttribute('text-anchor', 'middle');
            txt.setAttribute('dominant-baseline', 'central');
            txt.setAttribute('font-family', 'Geist Mono, monospace');
            txt.setAttribute('font-size', '9.5');
            txt.setAttribute('font-weight', '700');
            txt.setAttribute('fill', '#111827');
            txt.setAttribute('pointer-events', 'none');
            txt.textContent = d.label;
            g.appendChild(txt);
          }
          svgEl.appendChild(g);
          navAxisNodes.set(d.id, { line, g, circ, txt: g.querySelector('text'), d });
        }
      }

      const qInv = eng.camera.quaternion.clone().invert();
      const cx = 41, cy = 41, R = 27;
      const vecMap = {
        px: new THREE.Vector3(1, 0, 0), nx: new THREE.Vector3(-1, 0, 0),
        py: new THREE.Vector3(0, 1, 0), ny: new THREE.Vector3(0, -1, 0),
        pz: new THREE.Vector3(0, 0, 1), nz: new THREE.Vector3(0, 0, -1),
      };
      const items = Object.keys(vecMap).map((id) => {
        const p = vecMap[id].applyQuaternion(qInv);
        return { id, sx: cx + p.x * R, sy: cy - p.y * R, sz: p.z };
      }).sort((a, b) => a.sz - b.sz);

      for (const it of items) {
        const n = navAxisNodes.get(it.id);
        if (!n) continue;
        const front = it.sz >= -0.05;
        n.line.setAttribute('x2', it.sx.toFixed(1));
        n.line.setAttribute('y2', it.sy.toFixed(1));
        n.circ.setAttribute('cx', it.sx.toFixed(1));
        n.circ.setAttribute('cy', it.sy.toFixed(1));
        n.circ.setAttribute('r', n.d.pos ? (front ? '9' : '7.8') : (front ? '6.5' : '5.5'));
        n.circ.setAttribute('fill-opacity', n.d.pos ? (front ? '1' : '0.68') : (front ? '0.45' : '0.18'));
        n.circ.setAttribute('stroke-opacity', n.d.pos ? '0' : (front ? '0.85' : '0.4'));
        if (n.txt) {
          n.txt.setAttribute('x', it.sx.toFixed(1));
          n.txt.setAttribute('y', (it.sy + 0.4).toFixed(1));
          n.txt.setAttribute('fill-opacity', front ? '1' : '0.7');
        }
        // Re-order back-to-front cleanly in SVG DOM
        svgEl.appendChild(n.line);
      }
      for (const it of items) {
        const n = navAxisNodes.get(it.id);
        if (n) svgEl.appendChild(n.g);
      }
    };

    tl.createCameraOrbitNull = function (camClip) {
      if (!camClip || camClip.kind !== 'camera') return null;
      this.pushUndo('Create Orbit Null');
      const cp = camClip.cameraProps || defaultCameraProps();
      const trk = this.addTrack('video');
      const nullClip = {
        id: uid('clip'), trackId: trk.id, mediaId: null, kind: 'null', name: `${camClip.name} Orbit Null`,
        start: camClip.start, duration: camClip.duration, trimIn: 0, sourceDuration: 3600, speed: 1, volume: 0, fadeIn: 0, fadeOut: 0,
        parentId: null, is3D: true,
        transform: { x: Math.round(cp.poiX || 0), y: Math.round(cp.poiY || 0), z: Math.round(cp.poiZ || 0), anchorX: 0, anchorY: 0, anchorZ: 0, scale: 100, scaleX: 100, scaleY: 100, scaleZ: 100, rotation: 0, rotX: 0, rotY: 0, opacity: 100, flipH: false, flipV: false, blendMode: 'source-over' },
        keyframes: { x: [], y: [], z: [], rotation: [], rotX: [], rotY: [] },
        effects: [], selectedEffectIdx: 0,
      };
      this.clips.push(nullClip);
      camClip.parentId = nullClip.id;
      this.selectSingleClip(nullClip.id);
      this.renderAll();
      this.requestCompRender();
      return nullClip;
    };

    tl.openCameraSettingsModal = function (camClip) {
      if (!camClip || camClip.kind !== 'camera') return;
      ensureNavGizmoCss();
      const existing = document.getElementById('chi-cam-modal-bg');
      if (existing) existing.remove();

      const compW = this.comp.width || 1920;
      const compH = this.comp.height || 1080;
      const aspect = compW / Math.max(1, compH);
      const cpOrig = { ...defaultCameraProps(), ...(camClip.cameraProps || {}) };
      const origName = camClip.name;
      const draft = { ...cpOrig };

      const getFilmSpan = (fs, mode) => {
        if (mode === 'vertical') return fs / Math.max(0.2, aspect);
        if (mode === 'diagonal') return Math.hypot(fs, fs / Math.max(0.2, aspect));
        return fs;
      };
      const getCompRef = (mode) => (mode === 'vertical' ? compH : mode === 'diagonal' ? Math.hypot(compW, compH) : compW);
      const flToZoom = (fl, fs, mode) => (fl / Math.max(1, getFilmSpan(fs, mode))) * getCompRef(mode);
      const zoomToFl = (zm, fs, mode) => (zm / Math.max(1, getCompRef(mode))) * getFilmSpan(fs, mode);
      const flToAov = (fl, fs, mode) => (2 * Math.atan(getFilmSpan(fs, mode) / (2 * Math.max(1, fl))) * 180) / Math.PI;
      const aovToFl = (aov, fs, mode) => getFilmSpan(fs, mode) / (2 * Math.tan((clamp(aov, 3, 160) * Math.PI) / 360));

      const bg = document.createElement('div');
      bg.id = 'chi-cam-modal-bg';
      bg.className = 'tl-modal-backdrop';
      bg.style.zIndex = '99992';
      bg.innerHTML = `
        <div class="chi-cam-modal" role="dialog" aria-modal="true" aria-label="Camera Settings">
          <div class="chi-cam-hdr"><span>Camera Settings</span><button type="button" id="cc-x" class="tl-btn" style="height:20px; width:20px; padding:0;">✕</button></div>
          <div class="chi-cam-body">
            <div class="chi-cam-top">
              <div class="chi-cam-field"><label>Type</label>
                <select id="cc-type">
                  <option value="one" ${!draft.twoNode ? 'selected' : ''}>One-Node Camera</option>
                  <option value="two" ${draft.twoNode ? 'selected' : ''}>Two-Node Camera</option>
                </select>
              </div>
              <div class="chi-cam-field"><label>Name</label><input id="cc-name" type="text" value="${(camClip.name || 'Camera 1').replace(/"/g, '&quot;')}"></div>
              <div class="chi-cam-field"><label>Measure</label>
                <select id="cc-meas">
                  <option value="horizontal" ${draft.measureFilm === 'horizontal' ? 'selected' : ''}>Horizontally</option>
                  <option value="vertical" ${draft.measureFilm === 'vertical' ? 'selected' : ''}>Vertically</option>
                  <option value="diagonal" ${draft.measureFilm === 'diagonal' ? 'selected' : ''}>Diagonally</option>
                </select>
              </div>
              <div class="chi-cam-field"><label>Preset</label>
                <select id="cc-preset">
                  ${CAMERA_LENS_PRESETS.map((p) => `<option value="${p.focalLength}" ${Math.abs(p.focalLength - draft.focalLength) < 1.2 ? 'selected' : ''}>${p.label}</option>`).join('')}
                  <option value="custom" ${CAMERA_LENS_PRESETS.every((p) => Math.abs(p.focalLength - draft.focalLength) >= 1.2) ? 'selected' : ''}>Custom</option>
                </select>
              </div>
            </div>
            <div class="chi-cam-diagram-box">
              <svg id="cc-svg" viewBox="0 0 540 160" width="100%" height="150" aria-hidden="true" style="display:block;">
                <g fill="none" stroke="currentColor" stroke-opacity="0.32" stroke-width="1.4">
                  <circle cx="96" cy="40" r="24"/><circle cx="140" cy="40" r="24"/>
                  <rect x="64" y="64" width="110" height="58" rx="4"/>
                  <rect x="174" y="76" width="24" height="34" rx="2"/>
                  <line x1="208" y1="16" x2="208" y2="148" stroke-dasharray="3 3"/>
                  <line x1="76" y1="74" x2="432" y2="132" stroke-opacity="0.58"/>
                  <line x1="76" y1="112" x2="432" y2="34" stroke-opacity="0.58"/>
                  <line x1="76" y1="74" x2="76" y2="112" stroke-opacity="0.72"/>
                  <line x1="432" y1="34" x2="432" y2="132" stroke-opacity="0.72"/>
                  <line id="cc-focus-line" x1="392" y1="42" x2="392" y2="124" stroke="#5aa9ff" stroke-dasharray="4 3" stroke-opacity="0.8"/>
                  <circle cx="208" cy="83" r="3.5" fill="currentColor" fill-opacity="0.7"/>
                </g>
                <rect x="78" y="84" width="100" height="17" rx="3" fill="var(--tl-bg,#121418)" fill-opacity="0.92"/>
                <text x="128" y="96" text-anchor="middle" font-family="Geist Mono, monospace" font-size="10" fill="currentColor" fill-opacity="0.88">Film: <tspan id="cc-dg-film" fill="#5aa9ff">${draft.filmSize.toFixed(1)} mm</tspan></text>
                <text x="142" y="142" text-anchor="middle" font-family="Geist Mono, monospace" font-size="10" fill="currentColor" fill-opacity="0.88">Focal: <tspan id="cc-dg-fl" fill="#5aa9ff">${draft.focalLength.toFixed(1)} mm</tspan></text>
                <text x="320" y="24" text-anchor="middle" font-family="Geist Mono, monospace" font-size="10" fill="currentColor" fill-opacity="0.88">Zoom: <tspan id="cc-dg-zm" fill="#5aa9ff">${Math.round(flToZoom(draft.focalLength, draft.filmSize, draft.measureFilm))} px</tspan></text>
                <rect x="274" y="75" width="92" height="18" rx="3" fill="var(--tl-bg,#121418)" fill-opacity="0.92"/>
                <text x="320" y="88" text-anchor="middle" font-family="Geist Mono, monospace" font-size="10" fill="currentColor" fill-opacity="0.88">AoV: <tspan id="cc-dg-aov" fill="#5aa9ff">${flToAov(draft.focalLength, draft.filmSize, draft.measureFilm).toFixed(2)}°</tspan></text>
                <text x="486" y="86" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" fill="currentColor" fill-opacity="0.72">${compW}×${compH}</text>
              </svg>
            </div>
            <div class="chi-cam-metrics">
              <div class="chi-cam-field"><label>Film Size</label><input id="cc-film" type="number" min="8" max="70" step="0.5" value="${draft.filmSize.toFixed(2)}"></div>
              <div class="chi-cam-field"><label>Focal Length</label><input id="cc-fl" type="number" min="5" max="500" step="0.5" value="${draft.focalLength.toFixed(2)}"></div>
              <div class="chi-cam-field"><label>Zoom (px)</label><input id="cc-zoom" type="number" min="50" max="25000" step="10" value="${Math.round(flToZoom(draft.focalLength, draft.filmSize, draft.measureFilm))}"></div>
              <div class="chi-cam-field"><label>Angle of View</label><input id="cc-aov" type="number" min="3" max="155" step="0.2" value="${flToAov(draft.focalLength, draft.filmSize, draft.measureFilm).toFixed(2)}"></div>
              <div class="chi-cam-field"><label style="width:auto; display:flex; align-items:center; gap:5px; color:var(--tl-text-bright);"><input id="cc-dof" type="checkbox" ${draft.dofEnabled ? 'checked' : ''}>Enable Depth of Field</label></div>
              <div class="chi-cam-field"><label style="width:auto; display:flex; align-items:center; gap:5px; color:var(--tl-text-bright);"><input id="cc-lock" type="checkbox" ${draft.lockToZoom ? 'checked' : ''}>Lock to Zoom</label></div>
              <div class="chi-cam-field"><label>Focus Dist</label><input id="cc-fdist" type="number" min="10" max="25000" step="10" value="${Math.round(draft.focusDist)}"></div>
              <div class="chi-cam-field"><label>Aperture (px)</label><input id="cc-ap" type="number" min="0" max="400" step="1" value="${(+draft.aperture).toFixed(1)}"></div>
              <div class="chi-cam-field"><label>F-Stop</label><input id="cc-fstop" type="number" min="0.7" max="64" step="0.1" value="${(+draft.fStop).toFixed(1)}"></div>
              <div class="chi-cam-field"><label>Blur Level %</label><input id="cc-blvl" type="number" min="0" max="300" step="5" value="${Math.round(draft.blurLevel)}"></div>
            </div>
          </div>
          <div class="chi-cam-ftr">
            <label style="display:inline-flex; align-items:center; gap:6px; font-size:11px; cursor:pointer;"><input id="cc-prev" type="checkbox" checked>Preview</label>
            <div style="display:flex; gap:8px;">
              <button type="button" id="cc-cancel" class="tl-btn" style="height:26px; padding:0 14px;">Cancel</button>
              <button type="button" id="cc-ok" class="tl-btn primary" style="height:26px; padding:0 16px;">OK</button>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(bg);

      const $ = (s) => bg.querySelector(s);
      const syncDiagram = (source = '') => {
        const zm = flToZoom(draft.focalLength, draft.filmSize, draft.measureFilm);
        const aov = flToAov(draft.focalLength, draft.filmSize, draft.measureFilm);
        draft.fov = focalToVertFovDeg(draft.focalLength, draft.filmSize, aspect);
        if (draft.lockToZoom) draft.focusDist = Math.round(zm);
        draft.fStop = draft.aperture > 0.01 ? +(Math.max(0.7, Math.min(64, (draft.focalLength / draft.aperture) * 2.8))).toFixed(1) : 64;
        if (source !== 'fl') $('#cc-fl').value = draft.focalLength.toFixed(2);
        if (source !== 'zoom') $('#cc-zoom').value = String(Math.round(zm));
        if (source !== 'aov') $('#cc-aov').value = aov.toFixed(2);
        if (source !== 'film') $('#cc-film').value = draft.filmSize.toFixed(2);
        if (source !== 'fdist') $('#cc-fdist').value = String(Math.round(draft.focusDist));
        if (source !== 'ap') $('#cc-ap').value = draft.aperture.toFixed(1);
        if (source !== 'fstop') $('#cc-fstop').value = draft.fStop.toFixed(1);
        $('#cc-dg-film').textContent = `${draft.filmSize.toFixed(1)} mm`;
        $('#cc-dg-fl').textContent = `${draft.focalLength.toFixed(1)} mm`;
        $('#cc-dg-zm').textContent = `${Math.round(zm)} px`;
        $('#cc-dg-aov').textContent = `${aov.toFixed(2)}°`;
        const fx = clamp(250 + (draft.focusDist / Math.max(100, zm)) * 145, 232, 428);
        $('#cc-focus-line').setAttribute('x1', fx.toFixed(1));
        $('#cc-focus-line').setAttribute('x2', fx.toFixed(1));
        if ($('#cc-prev').checked) {
          camClip.cameraProps = { ...draft };
          this.requestCompRender();
        }
      };

      $('#cc-type').onchange = (e) => { draft.twoNode = e.target.value === 'two'; syncDiagram(); };
      $('#cc-meas').onchange = (e) => { draft.measureFilm = e.target.value; syncDiagram(); };
      $('#cc-preset').onchange = (e) => {
        if (e.target.value !== 'custom') {
          draft.focalLength = clamp(parseFloat(e.target.value) || 50, 5, 500);
          syncDiagram('preset');
        }
      };
      $('#cc-film').oninput = () => { draft.filmSize = clamp(parseFloat($('#cc-film').value) || 36, 8, 70); syncDiagram('film'); };
      $('#cc-fl').oninput = () => { draft.focalLength = clamp(parseFloat($('#cc-fl').value) || 50, 5, 500); syncDiagram('fl'); };
      $('#cc-zoom').oninput = () => { draft.focalLength = clamp(zoomToFl(parseFloat($('#cc-zoom').value) || 1000, draft.filmSize, draft.measureFilm), 5, 500); syncDiagram('zoom'); };
      $('#cc-aov').oninput = () => { draft.focalLength = clamp(aovToFl(parseFloat($('#cc-aov').value) || 40, draft.filmSize, draft.measureFilm), 5, 500); syncDiagram('aov'); };
      $('#cc-dof').onchange = (e) => { draft.dofEnabled = e.target.checked; syncDiagram(); };
      $('#cc-lock').onchange = (e) => { draft.lockToZoom = e.target.checked; syncDiagram(); };
      $('#cc-fdist').oninput = () => { draft.focusDist = clamp(parseFloat($('#cc-fdist').value) || 100, 10, 25000); syncDiagram('fdist'); };
      $('#cc-ap').oninput = () => { draft.aperture = clamp(parseFloat($('#cc-ap').value) || 0, 0, 400); syncDiagram('ap'); };
      $('#cc-fstop').oninput = () => {
        const fs = clamp(parseFloat($('#cc-fstop').value) || 5.6, 0.7, 64);
        draft.fStop = fs;
        draft.aperture = clamp((draft.focalLength / fs) * 2.8, 0, 400);
        syncDiagram('fstop');
      };
      $('#cc-blvl').oninput = () => { draft.blurLevel = clamp(parseFloat($('#cc-blvl').value) || 100, 0, 300); syncDiagram(); };

      const close = (save) => {
        if (save) {
          this.pushUndo('Camera Settings');
          camClip.name = ($('#cc-name').value || origName).trim() || origName;
          camClip.cameraProps = { ...draft };
        } else {
          camClip.name = origName;
          camClip.cameraProps = { ...cpOrig };
        }
        bg.remove();
        this.renderTracks();
        if (this.fxDrawerOpen) this.renderFxDrawer();
        this.requestCompRender();
      };
      $('#cc-x').onclick = () => close(false);
      $('#cc-cancel').onclick = () => close(false);
      $('#cc-ok').onclick = () => close(true);
      bg.addEventListener('mousedown', (e) => { if (e.target === bg) close(false); });
    };

    const gridBtn = document.getElementById('chi-3d-grid-btn');
    if (gridBtn) {
      gridBtn.onclick = (e) => {
        e.currentTarget.blur();
        eng.showGrid = !eng.showGrid;
        eng._forceShowGrid = eng.showGrid;
        tl.sync3DToolbarVisibility();
        tl.requestCompRender();
      };
    }

    document.querySelectorAll('[data-3dshade]').forEach((btn) => {
      if (btn._chi3dWired) return;
      btn._chi3dWired = true;
      btn.onclick = (e) => {
        e.currentTarget.blur();
        tl.set3DShadingMode(btn.dataset['3dshade']);
      };
    });

    const exitBtn = document.getElementById('chi-3d-exit-btn');
    if (exitBtn && !exitBtn._chi3dWired) {
      exitBtn._chi3dWired = true;
      exitBtn.onclick = (e) => {
        e.currentTarget.blur();
        tl.exit3DView();
      };
    }

    const add3dBtn = document.getElementById('chi-3d-add-btn');
    if (add3dBtn) {
      add3dBtn.onclick = (e) => {
        e.stopPropagation();
        e.currentTarget.blur();
        openAdd3DMenu(add3dBtn);
      };
    }

    const viewSel = document.getElementById('chi-3d-view');
    if (viewSel && !viewSel._chi3dWired) {
      viewSel._chi3dWired = true;
      viewSel.onchange = () => {
        viewSel.blur();
        eng.viewMode = viewSel.value;
        tl.sync3DToolbarVisibility();
        tl.requestCompRender();
        tl.updateMonitorGizmo();
      };
    }

    const monVp = document.getElementById('tl-monitor-viewport');
    ensureNavGizmoDom(monVp);
    tl.sync3DToolbarVisibility();

    // Auto-hide 3D floor grid whenever selection changes away from 3D objects
    if (!tl._chi3dSelHooked && typeof tl.selectSingleClip === 'function') {
      tl._chi3dSelHooked = true;
      const origSel = tl.selectSingleClip.bind(tl);
      tl.selectSingleClip = function (...args) {
        const out = origSel(...args);
        if (eng.hasAny3DInComp() && eng.viewMode === 'active' && !eng._forceShowGrid) {
          this.requestCompRender();
        }
        return out;
      };
      if (typeof tl.clearSelection === 'function') {
        const origClr = tl.clearSelection.bind(tl);
        tl.clearSelection = function (...args) {
          const out = origClr(...args);
          if (eng.hasAny3DInComp() && eng.viewMode === 'active' && !eng._forceShowGrid) {
            this.requestCompRender();
          }
          return out;
        };
      }
      // Also watch any selection change (e.g. clicking empty space or 2D footage) so 3D floor grid auto-hides immediately!
      let _prevGridWant = eng.shouldShowFloorGrid(false);
      document.addEventListener('pointerup', () => {
        if (!eng.hasAny3DInComp() || eng._forceShowGrid || eng.viewMode !== 'active') return;
        const nowWant = eng.shouldShowFloorGrid(false);
        if (nowWant !== _prevGridWant) {
          _prevGridWant = nowWant;
          tl.requestCompRender();
        }
      }, false);
    }

    if (monVp && !monVp._chi3dWired) {
      monVp._chi3dWired = true;

      // Scroll wheel ALWAYS zooms 2D footage cleanly — NO ambiguous 3D wheel hijack!
      // 3D movement uses Game-Style WASD (+ Q down / Shift sprint) OR the on-screen top-right Blender gizmo & buttons!

      // Live Yellow (#FFD600) hover highlighting on 3D gizmo handles
      monVp.addEventListener('mousemove', (e) => {
        if (eng.activeDrag) return;
        const axEl = e.target?.closest?.('[data-3d-axis]');
        const nextHover = axEl ? (axEl.dataset['3dAxis'] || null) : null;
        if (nextHover !== eng.hoveredGizmoAxis) {
          eng.hoveredGizmoAxis = nextHover;
          tl.updateMonitorGizmo();
        }
      });

      monVp.addEventListener('mouseleave', () => {
        if (!eng.activeDrag && eng.hoveredGizmoAxis) {
          eng.hoveredGizmoAxis = null;
          tl.updateMonitorGizmo();
        }
      });

      monVp.addEventListener('mousedown', (e) => {
        // 0) Off-screen selected 3D object indicator -> click to bring straight into view!
        const focusBtn = e.target?.closest?.('[data-3d-focus]');
        if (focusBtn && e.button === 0) {
          e.preventDefault();
          e.stopPropagation();
          tl.focusSelected3DObject();
          return;
        }

        // Strict gate: when 3D view is closed/exited, do NOTHING here!
        if (!eng.is3DWorkspaceOpen()) return;

        // 1) STRICT PRIORITY: 3D Gizmo Handle Drag (locks out camera orbit completely!)
        const axisEl = e.target?.closest?.('[data-3d-axis]');
        if (axisEl && e.button === 0) {
          const sel = tl.getPrimarySelectedClip();
          if (!sel) return;
          start3DGizmoDrag(sel, axisEl.dataset['3dAxis'], e, monVp);
          return;
        }

        // 2) Boundary rule: Inside footage canvas bounds -> control 3D; outside -> interact with footage/viewport!
        const cRect = tl.compCanvas?.getBoundingClientRect?.();
        const insideFootage = Boolean(
          cRect && e.clientX >= cRect.left && e.clientX <= cRect.right && e.clientY >= cRect.top && e.clientY <= cRect.bottom
        );
        if (!insideFootage) return;

        // 3) Effortless 3D Viewport Navigation (Right-drag=Orbit, Middle-drag=Pan, Alt+Drag=Orbit/Pan/Dolly)
        if (e.altKey && (e.button === 0 || e.button === 1 || e.button === 2)) {
          const kind = e.button === 2 ? 'dolly' : (e.button === 1 ? 'pan' : 'orbit');
          start3DViewportNav(kind, e);
          return;
        }
        if (e.button === 1) {
          start3DViewportNav('pan', e);
          return;
        }
        if (e.button === 2) {
          // Only orbit if user drags >4px so plain right-click still opens context menu!
          const sx = e.clientX, sy = e.clientY;
          const onRMove = (me) => {
            if (Math.hypot(me.clientX - sx, me.clientY - sy) > 4) {
              window.removeEventListener('mousemove', onRMove);
              window.removeEventListener('mouseup', onRUp);
              start3DViewportNav('orbit', e);
            }
          };
          const onRUp = () => {
            window.removeEventListener('mousemove', onRMove);
            window.removeEventListener('mouseup', onRUp);
          };
          window.addEventListener('mousemove', onRMove);
          window.addEventListener('mouseup', onRUp);
          return;
        }
      }, true);
    }
  };

  // ========================================================================
  // Game-Style WASD (+ Q/F vertical + Shift sprint) Smooth 3D Camera Movement
  // ========================================================================
  const wasdKeys = new Set();
  let wasdRaf = 0;
  let wasdLastTs = 0;

  const stopWasdLoop = () => {
    wasdKeys.clear();
    eng._wasdActive = false;
    tl._chi3dFastMoving = false;
    if (wasdRaf) { cancelAnimationFrame(wasdRaf); wasdRaf = 0; }
  };

  const stepWasd = (ts) => {
    if (wasdKeys.size === 0) {
      eng._wasdActive = false;
      tl._chi3dFastMoving = false;
      wasdRaf = 0;
      tl.requestCompRender();
      tl.updateMonitorGizmo();
      return;
    }
    const dt = wasdLastTs ? Math.min(0.05, (ts - wasdLastTs) / 1000) : 0.016;
    wasdLastTs = ts;
    const speed = (wasdKeys.has('shift') ? 2200 : 880) * dt;
    eng.ensureCameraReady();

    const fwd = new THREE.Vector3().setFromMatrixColumn(eng.camera.matrixWorld, 2).multiplyScalar(-1).normalize();
    const right = new THREE.Vector3().setFromMatrixColumn(eng.camera.matrixWorld, 0).normalize();
    const up = new THREE.Vector3(0, 1, 0);
    const delta = new THREE.Vector3();
    if (wasdKeys.has('w')) delta.addScaledVector(fwd, speed);
    if (wasdKeys.has('s')) delta.addScaledVector(fwd, -speed);
    if (wasdKeys.has('d')) delta.addScaledVector(right, speed);
    if (wasdKeys.has('a')) delta.addScaledVector(right, -speed);
    if (wasdKeys.has('q')) delta.addScaledVector(up, -speed);
    if (wasdKeys.has('f')) delta.addScaledVector(up, speed);

    if (delta.lengthSq() > 0) {
      const activeCam = eng.viewMode === 'active' ? eng.getTopmostActiveCamera(tl.playhead) : null;
      if (activeCam) {
        activeCam.transform = activeCam.transform || {};
        activeCam.transform.x = Math.round(((activeCam.transform.x || 0) + delta.x) * 10) / 10;
        activeCam.transform.y = Math.round(((activeCam.transform.y || 0) - delta.y) * 10) / 10;
        activeCam.transform.z = Math.round(((activeCam.transform.z || 0) - delta.z) * 10) / 10;
        if (activeCam.cameraProps?.twoNode) {
          activeCam.cameraProps.poiX = Math.round((activeCam.cameraProps.poiX || 0) + delta.x);
          activeCam.cameraProps.poiY = Math.round((activeCam.cameraProps.poiY || 0) - delta.y);
          activeCam.cameraProps.poiZ = Math.round((activeCam.cameraProps.poiZ || 0) - delta.z);
        }
      } else {
        if (eng.viewMode === 'active' || (eng.viewMode !== 'custom')) {
          const distNow = Math.max(120, Math.min(9000, eng.camera.position.distanceTo(eng.customTarget)));
          const off = eng.camera.position.clone().sub(eng.customTarget);
          eng.customDist = distNow;
          eng.customYaw = Math.atan2(off.x, off.z);
          eng.customPitch = clamp(Math.asin(clamp(off.y / Math.max(1, off.length()), -0.99, 0.99)), -1.48, 1.48);
          eng.viewMode = 'custom';
          const vs = document.getElementById('chi-3d-view');
          if (vs) vs.value = 'custom';
        }
        eng.customTarget.add(delta);
      }
      tl.requestCompRender();
      tl.updateMonitorGizmo();
      eng.updateNavGizmoOrientation?.();
    }
    wasdRaf = requestAnimationFrame(stepWasd);
  };

  window.addEventListener('blur', stopWasdLoop);
  window.addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();
    wasdKeys.delete(k);
    if (!e.shiftKey) wasdKeys.delete('shift');
    if (wasdKeys.size === 0 || (!wasdKeys.has('w') && !wasdKeys.has('a') && !wasdKeys.has('s') && !wasdKeys.has('d') && !wasdKeys.has('q') && !wasdKeys.has('f'))) {
      eng._wasdActive = false;
      tl._chi3dFastMoving = false;
    }
  }, true);

  window.addEventListener('keydown', (e) => {
    const tag = e.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;
    if (document.querySelector('.tl-modal-backdrop')) return;
    const mod = e.ctrlKey || e.metaKey;
    const k = e.key.toLowerCase();
    if (mod && e.altKey && e.shiftKey && k === 'c') { e.preventDefault(); tl.addCameraClip(); return; }

    // Strict gate: when 3D view is closed/exited, ALL 3D keyboard controls & WASD stop completely!
    if (!eng.is3DWorkspaceOpen()) return;

    // '/' (or Numpad '/') focuses & brings selected 3D object right into view!
    if (!mod && !e.altKey && !e.shiftKey && (e.key === '/' || e.code === 'NumpadDivide')) {
      e.preventDefault();
      e.stopImmediatePropagation();
      tl.focusSelected3DObject();
      return;
    }

    const sel = tl.getPrimarySelectedClip();
    const is3dNavView = eng.viewMode !== 'active';
    const in3dFlyContext = Boolean(is3dNavView || tl._lastFocusedArea !== 'timeline');
    const wasdEnabled = Boolean(tl.chiSettings?.enable3DWasd);

    // Optional Game-style WASD (+ Q down / F up + Shift sprint) controlled via Settings!
    if (wasdEnabled && !mod && !e.altKey && in3dFlyContext && (k === 'w' || k === 'a' || k === 's' || k === 'd' || k === 'q' || k === 'f')) {
      e.preventDefault();
      e.stopImmediatePropagation();
      wasdKeys.add(k);
      if (e.shiftKey) wasdKeys.add('shift');
      eng._wasdActive = true;
      tl._chi3dFastMoving = true;
      if (!wasdRaf) {
        wasdLastTs = 0;
        wasdRaf = requestAnimationFrame(stepWasd);
      }
      return;
    }

    const is3dObj = Boolean(sel && (sel.kind === 'model3d' || sel.kind === 'light'));
    const is3dTarget = Boolean(tl._lastFocusedArea !== 'timeline' && (is3dObj || (sel && sel.is3D) || tl._lastFocusedArea === 'monitor'));
    if (!mod && !e.altKey && !e.shiftKey && is3dTarget) {
      if (k === '1' || k === 'g') { e.preventDefault(); e.stopImmediatePropagation(); tl.set3DGizmoMode('translate'); }
      else if (k === '2' || k === 'r' || k === 'e') { e.preventDefault(); e.stopImmediatePropagation(); tl.set3DGizmoMode('rotate'); }
      else if (k === '3') { e.preventDefault(); e.stopImmediatePropagation(); tl.set3DGizmoMode('scale'); }
      else if (k === 'x') {
        e.preventDefault();
        e.stopImmediatePropagation();
        const next = eng.gizmoSpace === 'local' ? 'world' : (eng.gizmoSpace === 'world' ? 'view' : 'local');
        tl.set3DGizmoSpace(next);
      }
    }
  }, true);

  wirePhase4UI();
  setTimeout(wirePhase4UI, 350);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install3DEngine);
else install3DEngine();
window.__installChi3DEngine = install3DEngine;
