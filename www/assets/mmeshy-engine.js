/**
 * Grainrad Mesh Gradient Engine (Powered by mmeshy WebGL Core)
 * Offline multi-node mesh, arc, line, stroke & occluding gradient engine.
 */
(function () {
  'use strict';

  // --- 1. Constants ---
// Shared limits and tunables. Anything that also appears in CSS is noted.

const MAXN = 40;               // uniform slots in the shader; an unlinked arc/line uses two
const MAX_STROKE_PTS = 192;     // points per brush stroke; the columns of the renderer's stroke texture
const MAX_GRAD_STOPS = 8;      // stops per node's linear gradient; the columns of the renderer's gradient-stop texture
const HARD_K_MIN = 1, HARD_K_MAX = 40; // the range the hardness rings drag through (circles)
const LINE_K_MAX = 5000;             // lines, arcs and strokes can go far harder, down to a hairline
const MOBILE_BREAKPOINT = 820; // must match the @media (max-width) in styles.css
const CANVAS_MIN = 150, CANVAS_MAX = 8192, EXPORT_MAX = 16384;
// a brush stroke's stop hardness reaches far past the rings' range so a tip can narrow to a point
// The published gradient a first-time visit opens on (its slug in the gradients table): fetched so the byline and Share link are real.
const STARTER_SLUG = 'e31578ec6d';
const STROKE_START_K = 2.5; // every new pencil stroke's hardness (the dotted ring)
const STROKE_K_MAX = 10000;
const ZOOM_MIN = 0.25, ZOOM_MAX = 8;
const ARM_FRAC = 0.12, ARM_MIN = 12; // a circle spread of 1 draws an arm 12% of the frame's long side (~100px on a typical desktop frame)
const UNDO_LIMIT = 60;
// An occluding node's edge feather is a linear blend between two user-set px amounts (os1, the side facing
// away from its blur angle; os2, the side facing it) — not scaled by the global softness slider. Both are
// clamped to this range; OCC_SOFT_DEFAULT_PX seeds a freshly-toggled node's os1 and os2 (equal, so there's no
// directional variation until the user spreads them apart).
const OCC_SOFT_MAX_PX = 120, OCC_SOFT_DEFAULT_PX = 3;
// An occluding node's hard edge sits at half its configured size — matching how the same size value reads
// on a non-occluding node, whose soft core sits around size × the global softness slider's default (~0.5).
const OCC_SIZE_SCALE = 0.5;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const isNum = v => typeof v === 'number' && Number.isFinite(v);

// A Twitter / X handle from whatever the user typed (@name, a profile URL, or just the name): letters, digits and
// underscores, at most 15, or '' if nothing usable.
function cleanHandle(v) {
  const m = String(v || '').trim().replace(/^https?:\/\/(www\.)?(twitter|x)\.com\//i, '').replace(/^@/, '').match(/^[A-Za-z0-9_]{1,15}/);
  return m ? m[0] : '';
}


  // --- 2. Color Utilities ---
// Colour conversions. Hex strings are '#rrggbb' lowercase everywhere in state.

const HEX6 = /^#[0-9a-f]{6}$/i;

function hexToRgb(h) {
  const n = parseInt(h.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
const rgbToHex = (r, g, b) => '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
const rgb01ToHex = (r, g, b) => rgbToHex(...[r, g, b].map(v => Math.round(v * 255)));

function rgbaCss(hex, a) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)},${a})`;
}

// Relative luminance (0–1) of a hex colour; handles use it to flip their outlines to black over light colours.
const LIGHT_LUM = .6;
function hexLuminance(hex) {
  const [r, g, b] = hexToRgb(hex).map(v => (v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4));
  return .2126 * r + .7152 * g + .0722 * b;
}
const isLightColor = hex => hexLuminance(hex) > LIGHT_LUM;

// Hue sector of the standard HSV/HSL → RGB conversion, before the lightness offset `m` is added.
function hueSector(h, c, x) {
  return h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
}
function hsvToHex(h, s, v) {
  const c = v * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = v - c;
  return rgb01ToHex(...hueSector(h, c, x).map(k => k + m));
}
function hslToHex(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2;
  return rgb01ToHex(...hueSector(h, c, x).map(k => k + m));
}
function randomColor() {
  return hslToHex(Math.random() * 360, (55 + Math.random() * 35) / 100, (45 + Math.random() * 25) / 100);
}
function hexToHsv(hex) {
  const [r, g, b] = hexToRgb(hex);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  let h = 0;
  if (d) {
    if (max === r) h = ((g - b) / d) % 6; else if (max === g) h = (b - r) / d + 2; else h = (r - g) / d + 4;
    h *= 60; if (h < 0) h += 360;
  }
  return { h, s: max === 0 ? 0 : d / max, v: max };
}
function hexWithAlpha(hex, a) {
  return (a >= 0.999 ? hex : hex + Math.round(a * 255).toString(16).padStart(2, '0')).toUpperCase();
}
// Parses user input: '#abc', 'abc', '#aabbcc', '#aabbccdd' (alpha). Returns null when it isn't a colour yet.
function parseHexInput(str) {
  let v = str.trim().replace(/^#?/, '#'), alpha = null;
  if (/^#[0-9a-f]{3}$/i.test(v)) v = '#' + v[1] + v[1] + v[2] + v[2] + v[3] + v[3];
  if (/^#[0-9a-f]{8}$/i.test(v)) { alpha = parseInt(v.slice(7, 9), 16) / 255; v = v.slice(0, 7); }
  if (!HEX6.test(v)) return null;
  return { hex: v.toLowerCase(), alpha };
}


  // --- 3. Arc Geometry ---
// Pure arc geometry. No DOM, no state: everything comes in through arguments so it can be unit-tested.

const wrapAngle = a => Math.atan2(Math.sin(a), Math.cos(a));

// The circle through C, tangent to angle `th` there, bent by `phi`, for an arm of length `len`. Built from signed
// curvature (2·sin(phi)/len) rather than fitting through three points, so the arm-end handles always sit exactly on
// the drawn curve. As phi → 0 the radius grows very large and flips sign at 0. `eps` floors |sin(phi)| purely to
// dodge a divide-by-zero: the GPU path passes a real cap (0.03) so float32 stays precise near the snap; the
// on-screen handle path passes nothing and gets a negligible one.
function arcCircle(C, th, phi, len, eps) {
  let s = Math.sin(phi || 0);
  const EPS = eps ?? 1e-6;
  if (Math.abs(s) < EPS) s = s < 0 ? -EPS : EPS;
  const R = len / (2 * s);
  const cx = C.x - R * Math.sin(th), cy = C.y + R * Math.cos(th);
  return { cx, cy, R, aC: Math.atan2(C.y - cy, C.x - cx) };
}
const angleOn = (c, P) => wrapAngle(Math.atan2(P.y - c.cy, P.x - c.cx) - c.aC);

// One shared circle spanning P1 → C → P2 (a linked arc).
function arcGeom(C, th, phi, P1, P2, len, eps) {
  const c = arcCircle(C, th, phi, len, eps);
  const d1 = angleOn(c, P1);
  let d2 = angleOn(c, P2);
  if (d1 * d2 > 0) d2 -= (d2 < 0 ? -1 : 1) * 2 * Math.PI; // take the arc that passes through C
  return { cx: c.cx, cy: c.cy, R: Math.abs(c.R), angleMid: c.aC + (d1 + d2) / 2, halfSpan: Math.abs(d1 - d2) / 2 };
}
// One independent half, C → P (each side of an unlinked arc gets its own circle; they only meet at C).
function halfArcGeom(C, th, phi, P, len, eps) {
  const c = arcCircle(C, th, phi, len, eps);
  const d = angleOn(c, P);
  return { cx: c.cx, cy: c.cy, R: Math.abs(c.R), angleMid: c.aC + d / 2, halfSpan: Math.abs(d) / 2 };
}


  // --- 4. GLSL Shaders ---
const MAXP = MAX_STROKE_PTS;
const MAXG = MAX_GRAD_STOPS;
// GLSL sources. Per-slot uniform layout (see renderer.js for the packing):
//   uType 0 circle:          uNode = (x, y, sl, sr)            uNode2 = (st, sb, k, th)        uTh2 = th2
//   uType 1 arc (or half):   uNode = (cx, cy, sw, sw)          uNode2 = (R, angleMid, halfSpan, k)
//   uType 2 unlinked circle: uNode = (x, y, lenL, lenR)        uNode2 = (lenT, lenB, k, angR)  uTh2 = angL  uNode3 = (angT, angB)
//   uType 3 line:            uNode = (Ax, Ay, Bx, By)          uNode2 = (sw, k, 0, 0)
//   uType 4 stroke:          uNode = (pointCount, sw, 0, 0)    points in row `slot` of uPts, one texel each: (x, y, k, 0)
// Circle x/y are normalized canvas coords; arc, line and stroke coords are already in scaled render space (× sc).
// uGrad[slot]: 1 if that slot fills with a screen-space linear gradient across its own `gradStops` instead of a
// flat uColor. uGradInfo[slot]: (pivotX, pivotY, halfSize, angleRad) in the same render-space units as `p` in
// main() below — t=0 sits at pivot - halfSize·dir, t=1 at pivot + halfSize·dir, dir = (cos, sin)(angleRad).
// uGradCount[slot]: number of stops (>= 2, <= MAX_GRAD_STOPS). uGradStopT[slot*MAX_GRAD_STOPS + j]: stop j's
// t. uGradStops: a MAX_GRAD_STOPS × MAXN float texture, one column per stop, one row per slot — texel
// (j, slot) is that stop's (r, g, b, a). A pixel's colour/alpha is interpolated between the two stops
// bracketing its t (flat beyond the first/last stop), after easing the 0..1 segment factor per uGradEase[slot]
// (0 linear, 1 ease-in, 2 ease-out, 3 ease-in-out — see gradEase() below and nodes.js's GRAD_EASE_TYPES).
// uOcc[slot]: 1 if that slot's node occludes (composites over the averaged base via alpha-over, in slot order)
// rather than joining the weighted-mean base layer. See the compositing step after the uBlendMode branch below.
// uOccSoft1[slot]/uOccSoft2[slot]: an occluding node's two user-set edge feather half-widths (already
// normalized, pre-divided by the canvas's reference long side in renderer.js) — uOccSoft1 on the side facing
// away from uOccAngle, uOccSoft2 on the side facing it, blended between around the shape. Equal values read
// as uniform softness. Occluding nodes ignore uSoft AND their own hardness (k) — they're rendered as a
// hard-edged shape at half its configured size (OCC_SIZE_SCALE, to read the same size as a non-occluding
// node), smoothstep-feathered by this per-direction width, instead of the continuous (1/(1+d²))^k falloff
// every non-occluding shape uses.

const VS = `attribute vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }`;

const FS = `
  precision highp float;
  uniform vec2 uRes, uOff; uniform int uCount; uniform float uSoft, uGrain, uGrainSize, uSeed, uBlendMode, uRefW, uGrainType, uDensity; uniform vec3 uGrainM, uGrainA, uGrainB;
  uniform vec4 uNode[${MAXN}]; uniform vec4 uNode2[${MAXN}]; uniform float uTh2[${MAXN}]; uniform float uType[${MAXN}]; uniform vec4 uColor[${MAXN}]; uniform vec4 uAdj; uniform vec2 uNode3[${MAXN}]; uniform float uOcc[${MAXN}]; uniform float uOccSoft1[${MAXN}]; uniform float uOccSoft2[${MAXN}]; uniform float uOccAngle[${MAXN}];
  uniform float uGrad[${MAXN}]; uniform vec4 uGradInfo[${MAXN}]; uniform float uGradCount[${MAXN}]; uniform float uGradEase[${MAXN}];
  uniform float uGradStopT[${MAXN * MAXG}]; uniform sampler2D uGradStops;
  uniform sampler2D uPts;
  const float OCC_SIZE_SCALE = 0.5;
  float hash(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
  vec3 toLin(vec3 c){ return pow(c, vec3(2.2)); }
  vec3 toSrgb(vec3 c){ return pow(max(c, 0.0), vec3(1.0/2.2)); }
  // OKLab (Ottosson): a perceptually even space, so averaging in it keeps hue and brightness steady between distant colours
  vec3 toOklab(vec3 c){
    vec3 l = toLin(c);
    vec3 q = pow(max(vec3(dot(l, vec3(0.4122214708, 0.5363325363, 0.0514459929)), dot(l, vec3(0.2119034982, 0.6806995451, 0.1073969566)), dot(l, vec3(0.0883024619, 0.2817188376, 0.6299787005))), 0.0), vec3(1.0/3.0));
    return vec3(dot(q, vec3(0.2104542553, 0.7936177850, -0.0040720468)), dot(q, vec3(1.9779984951, -2.4285922050, 0.4505937099)), dot(q, vec3(0.0259040371, 0.7827717662, -0.8086757660)));
  }
  vec3 fromOklab(vec3 o){
    vec3 q = vec3(o.x + 0.3963377774 * o.y + 0.2158037573 * o.z, o.x - 0.1055613458 * o.y - 0.0638541728 * o.z, o.x - 0.0894841775 * o.y - 1.2914855480 * o.z);
    q = q * q * q;
    return toSrgb(vec3(dot(q, vec3(4.0767416621, -3.3077115913, 0.2309699292)), dot(q, vec3(-1.2684380046, 2.6097574011, -0.3413193965)), dot(q, vec3(-0.0041960863, -0.7034186147, 1.7076147010))));
  }
  // Eases a 0..1 factor within one gradient stop-to-stop segment. Quadratic, not cubic — cheap and plenty
  // smooth at the size these ramps render.
  float gradEase(float f, float mode) {
    if (mode < 0.5) return f;
    if (mode < 1.5) return f * f;
    if (mode < 2.5) return f * (2.0 - f);
    return f < 0.5 ? 2.0 * f * f : -1.0 + (4.0 - 2.0 * f) * f;
  }
  // Feather half-width for an occluding shape at a boundary point offset dv from its centre: soft1 on the
  // side facing away from that node's blur angle, blending up to soft2 on the side facing it.
  float occFeather(vec2 dv, float angle, float soft1, float soft2){
    float len = length(dv);
    float cosA = len > 1e-6 ? dot(dv / len, vec2(cos(angle), sin(angle))) : 0.0;
    return max(mix(soft1, soft2, 0.5 + 0.5 * cosA), 1e-4);
  }
  // Polynomial smooth minimum: like min(a, b) but rounds off the crease where two values cross, by up to k/4.
  // The caller scales k with the value itself, so beside the path (values near 0) it vanishes and adjacent segments
  // don't leave a bead at every vertex; only in the far field, where creases form, does the rounding apply.
  float smin(float a, float b, float k) {
    float h = max(k - abs(a - b), 0.0) / k;
    return min(a, b) - h * h * k * 0.25;
  }
  void main(){
    // uRes is the whole image's size; uOff is where this render's pixels sit inside it (zero unless only the visible part
    // of a zoomed-in preview is being drawn), so every pixel gets exactly the value it would in a full render
    vec2 fc = gl_FragCoord.xy + uOff;
    vec2 uv = fc / uRes; uv.y = 1.0 - uv.y;
    vec2 sc = uRes / max(uRes.x, uRes.y);
    vec2 p = uv * sc;
    vec3 acc = vec3(0.0); vec3 accLin = vec3(0.0); vec3 accLogM = vec3(0.0); vec3 accLogS = vec3(0.0); vec3 accMx = vec3(0.0); vec3 accMn = vec3(0.0); vec3 accLab = vec3(0.0); float wsum = 0.0;
    // occluding nodes composite with a running "over" op, back to front in array order, on top of the averaged
    // base below (non-occluding nodes always flatten into that base regardless of array position)
    vec3 stackPM = vec3(0.0); float stackA = 0.0;
    for (int i = 0; i < ${MAXN}; i++) {
      if (i >= uCount) break;
      float w;
      if (uType[i] > 3.5) {
        // stroke: a polyline with a hardness per point. Each segment's weight is (1/(1+d²))^k with k interpolated
        // along it; keeping the strongest segment keeps the field continuous where the nearest segment switches.
        // Compared as k·log(1+d²) so each segment costs one log, and there's a single exp at the end.
        float cnt = uNode[i].x;
        float trueSize = uNode[i].y;
        float rr = max(uOcc[i] > 0.5 ? trueSize * OCC_SIZE_SCALE : trueSize * uSoft, 1e-4);
        float row = (float(i) + 0.5) / ${MAXN}.0;
        vec3 P0 = texture2D(uPts, vec2(0.5 / ${MAXP}.0, row)).xyz;
        float best = 1e9, minD2 = 1e9;
        for (int j = 1; j < ${MAXP}; j++) {
          if (float(j) >= cnt) break;
          vec3 P1 = texture2D(uPts, vec2((float(j) + 0.5) / ${MAXP}.0, row)).xyz;
          vec2 AB = P1.xy - P0.xy; float len2 = dot(AB, AB);
          float t = len2 > 1e-10 ? clamp(dot(p - P0.xy, AB) / len2, 0.0, 1.0) : 0.0;
          vec2 dv = (p - (P0.xy + t * AB)) / rr;
          float d2 = dot(dv, dv);
          float bj = mix(P0.z, P1.z, t) * log(1.0 + d2);
          best = smin(best, bj, 0.2 * min(best, bj) + 1e-4);
          minD2 = min(minD2, d2);
          P0 = P1;
        }
        if (uOcc[i] > 0.5) {
          // hard-edged tube of half-width trueSize × OCC_SIZE_SCALE, feathered by the average of uOccSoft1/2;
          // ignores per-point hardness. No directional blur here (no single centre to project against along
          // a whole path).
          float excess = (sqrt(minD2) - 1.0) * (trueSize * OCC_SIZE_SCALE);
          float feather = max((uOccSoft1[i] + uOccSoft2[i]) * 0.5, 1e-4);
          w = 1.0 - smoothstep(-feather, feather, excess);
        } else {
          w = exp(-best) + 1e-7 / (1.0 + minD2);
        }
      } else if (uType[i] > 2.5) {
        // line: a straight capsule between two explicit endpoints — distance to the nearest point on segment A -> B
        vec2 A = uNode[i].xy, B = uNode[i].zw;
        float sw = uNode2[i].x, kLine = uNode2[i].y;
        vec2 AB = B - A; float len2 = dot(AB, AB);
        float t = len2 > 1e-8 ? clamp(dot(p - A, AB) / len2, 0.0, 1.0) : 0.0;
        float dist = length(p - (A + t * AB));
        if (uOcc[i] > 0.5) {
          // hard-edged band of half-width sw × OCC_SIZE_SCALE, feathered by uOccSoft1/2; ignores kLine.
          // Direction projects against the offset from the segment's midpoint.
          vec2 mid = (A + B) * 0.5;
          float feather = occFeather(p - mid, uOccAngle[i], uOccSoft1[i], uOccSoft2[i]);
          float excess = dist - sw * OCC_SIZE_SCALE;
          w = 1.0 - smoothstep(-feather, feather, excess);
        } else {
          float rr = max(sw * uSoft, 1e-4);
          float dnorm = dist / rr;
          float d2 = dnorm * dnorm;
          w = pow(1.0 / (1.0 + d2), kLine) + 1e-7 / (1.0 + d2);
        }
      } else if (uType[i] > 1.5) {
        // unlinked circle: 4 independently angled/lengthed arms. The "radius" at a pixel's angle is an
        // inverse-angular-distance blend of the 4 arm lengths — exact at each arm's own angle, smooth between.
        vec2 ctr = uNode[i].xy * sc;
        float lenL = uNode[i].z, lenR = uNode[i].w, lenT = uNode2[i].x, lenB = uNode2[i].y, kUn = uNode2[i].z;
        float angR = uNode2[i].w, angL = uTh2[i], angT = uNode3[i].x, angB = uNode3[i].y;
        vec2 dv = p - ctr;
        float dist = length(dv);
        float ap = atan(dv.y, dv.x);
        float dR = ap - angR; dR = atan(sin(dR), cos(dR)); float wR = 1.0 / (dR * dR + 0.015);
        float dT = ap - angT; dT = atan(sin(dT), cos(dT)); float wT = 1.0 / (dT * dT + 0.015);
        float dL = ap - angL; dL = atan(sin(dL), cos(dL)); float wL = 1.0 / (dL * dL + 0.015);
        float dB = ap - angB; dB = atan(sin(dB), cos(dB)); float wB = 1.0 / (dB * dB + 0.015);
        float Rr = (wR * lenR + wT * lenT + wL * lenL + wB * lenB) / (wR + wT + wL + wB);
        if (uOcc[i] > 0.5) {
          // hard-edged disc of radius Rr × OCC_SIZE_SCALE, feathered by uOccSoft1/2; ignores kUn
          float excess = dist - Rr * OCC_SIZE_SCALE;
          float feather = occFeather(dv, uOccAngle[i], uOccSoft1[i], uOccSoft2[i]);
          w = 1.0 - smoothstep(-feather, feather, excess);
        } else {
          float excess = dist - Rr;
          float rr = max(Rr * uSoft, 1e-4);
          float dnorm = excess / rr;
          float d2 = dnorm * dnorm;
          w = pow(1.0 / (1.0 + d2), kUn) + 1e-7 / (1.0 + d2);
        }
      } else if (uType[i] > 0.5) {
        // arc: the circle is fit on the CPU each frame; inside the angular span measure radial distance to the
        // ring, outside it measure distance to the nearer endpoint
        vec2 ctr = uNode[i].xy;
        float so = uNode[i].z, si = uNode[i].w;
        float R = uNode2[i].x, angleMid = uNode2[i].y, halfSpan = uNode2[i].z, kArc = uNode2[i].w;
        vec2 dv = p - ctr;
        float dist = length(dv);
        float adiff = atan(dv.y, dv.x) - angleMid;
        adiff = atan(sin(adiff), cos(adiff));
        if (uOcc[i] > 0.5) {
          // hard-edged band around the ring (or endpoint caps beyond the span) at OCC_SIZE_SCALE of its
          // configured width, feathered by uOccSoft1/2; ignores kArc. Direction projects against the offset
          // from the arc's own centre (used for both the ring and its endpoint caps).
          float soOcc = so * OCC_SIZE_SCALE, siOcc = si * OCC_SIZE_SCALE;
          float excess;
          if (abs(adiff) <= halfSpan) {
            float d0 = dist - R;
            excess = abs(d0) - (d0 >= 0.0 ? soOcc : siOcc);
          } else {
            vec2 e1 = ctr + R * vec2(cos(angleMid - halfSpan), sin(angleMid - halfSpan));
            vec2 e2 = ctr + R * vec2(cos(angleMid + halfSpan), sin(angleMid + halfSpan));
            float de = min(length(p - e1), length(p - e2));
            excess = de - (soOcc + siOcc) * 0.5;
          }
          float feather = occFeather(dv, uOccAngle[i], uOccSoft1[i], uOccSoft2[i]);
          w = 1.0 - smoothstep(-feather, feather, excess);
        } else {
          float dnorm;
          if (abs(adiff) <= halfSpan) {
            float excess = dist - R;
            float rr = max((excess >= 0.0 ? so : si) * uSoft, 1e-4);
            dnorm = excess / rr;
          } else {
            vec2 e1 = ctr + R * vec2(cos(angleMid - halfSpan), sin(angleMid - halfSpan));
            vec2 e2 = ctr + R * vec2(cos(angleMid + halfSpan), sin(angleMid + halfSpan));
            float de = min(length(p - e1), length(p - e2));
            float rr = max(((so + si) * 0.5) * uSoft, 1e-4);
            dnorm = de / rr;
          }
          float d2 = dnorm * dnorm;
          w = pow(1.0 / (1.0 + d2), kArc) + 1e-7 / (1.0 + d2);
        }
      } else {
        // circle: two independent axes; express the offset in the (u1, u2) basis and pick the per-side spread
        vec2 q = uNode[i].xy * sc; vec2 dd = p - q;
        vec2 u1 = vec2(cos(uNode2[i].w), sin(uNode2[i].w)), u2 = vec2(cos(uTh2[i]), sin(uTh2[i]));
        float det = u1.x * u2.y - u1.y * u2.x; det = abs(det) < 0.05 ? (det < 0.0 ? -0.05 : 0.05) : det;
        vec2 ab = vec2(dd.x * u2.y - dd.y * u2.x, u1.x * dd.y - u1.y * dd.x) / det;
        vec2 rBase = vec2(ab.x < 0.0 ? uNode[i].z : uNode[i].w, ab.y < 0.0 ? uNode2[i].x : uNode2[i].y);
        if (uOcc[i] > 0.5) {
          // hard-edged ellipse at OCC_SIZE_SCALE of its configured radii, feathered by uOccSoft1/2; ignores
          // its own hardness. The boundary distance is approximate (anisotropic radii aren't a true SDF) but
          // close enough for a thin edge feather.
          vec2 rOcc = rBase * OCC_SIZE_SCALE;
          vec2 dNorm = abs(ab) / max(rOcc, 1e-4);
          float excess = (length(dNorm) - 1.0) * ((rOcc.x + rOcc.y) * 0.5);
          float feather = occFeather(dd, uOccAngle[i], uOccSoft1[i], uOccSoft2[i]);
          w = 1.0 - smoothstep(-feather, feather, excess);
        } else {
          vec2 r = max(rBase * uSoft, 1e-4);
          vec2 d = abs(ab) / r; float d2 = dot(d, d);
          w = pow(1.0 / (1.0 + d2), uNode2[i].z) + 1e-7 / (1.0 + d2);
        }
      }
      vec3 c = uColor[i].rgb; float effA = uColor[i].a;
      if (uGrad[i] > 0.5) {
        // screen-space linear gradient across the shape's own extent, independent of the weight mask above
        vec2 piv = uGradInfo[i].xy, dirv = vec2(cos(uGradInfo[i].w), sin(uGradInfo[i].w));
        float t = clamp(0.5 + dot(p - piv, dirv) / (2.0 * max(uGradInfo[i].z, 1e-4)), 0.0, 1.0);
        int cnt = int(uGradCount[i]);
        float row = (float(i) + 0.5) / ${MAXN}.0;
        vec4 s0 = texture2D(uGradStops, vec2(0.5 / ${MAXG}.0, row));
        float t0 = uGradStopT[i * ${MAXG}];
        vec3 gc = s0.rgb; float ga = s0.a;
        for (int j = 1; j < ${MAXG}; j++) {
          if (j >= cnt) break;
          vec4 s1 = texture2D(uGradStops, vec2((float(j) + 0.5) / ${MAXG}.0, row));
          float t1 = uGradStopT[i * ${MAXG} + j];
          if (t <= t1 || j == cnt - 1) {
            float f = gradEase(clamp((t - t0) / max(t1 - t0, 1e-5), 0.0, 1.0), uGradEase[i]);
            gc = mix(s0.rgb, s1.rgb, f); ga = mix(s0.a, s1.a, f);
            break;
          }
          s0 = s1; t0 = t1;
        }
        c = gc; effA *= ga;
      }
      if (uOcc[i] > 0.5) {
        float ai = clamp(w * effA, 0.0, 1.0);
        stackPM = ai * c + (1.0 - ai) * stackPM;
        stackA = ai + (1.0 - ai) * stackA;
      } else {
        float wA = w * effA;
        acc += c * wA; accLin += toLin(c) * wA;
        if (uBlendMode > 7.5) accLab += toOklab(c) * wA;
        accLogM += log(max(c, 1e-4)) * wA; accLogS += log(max(1.0 - c, 1e-4)) * wA;
        if (uBlendMode > 4.5) {
          if (uBlendMode > 6.5 && uBlendMode < 7.5) accMn += pow(max(1.0 - c, 1e-4), vec3(6.0)) * wA;
          else if (uBlendMode > 5.5) accMx += pow(max(c, 1e-4), vec3(6.0)) * wA;
        }
        wsum += wA;
      }
    }
    vec3 normalCol = wsum > 0.0 ? acc / wsum : vec3(0.5);
    vec3 col;
    if (uBlendMode < 0.5) {
      col = normalCol;
    } else if (uBlendMode < 1.5) {
      // linear: average in linear light, not sRGB, so overlaps don't darken as much
      col = wsum > 0.0 ? toSrgb(accLin / wsum) : vec3(0.5);
    } else if (uBlendMode < 2.5) {
      // multiply: weighted geometric mean, order-independent generalization of Photoshop multiply
      col = wsum > 0.0 ? exp(accLogM / wsum) : vec3(0.5);
    } else if (uBlendMode < 3.5) {
      // screen: multiply on the inverted colours, then invert back — lightens overlaps
      col = wsum > 0.0 ? 1.0 - exp(accLogS / wsum) : vec3(0.5);
    } else if (uBlendMode < 4.5) {
      // overlay: a per-channel contrast curve applied to the normal blend
      vec3 b = normalCol;
      col = mix(2.0 * b * b, 1.0 - 2.0 * (1.0 - b) * (1.0 - b), step(0.5, b));
    } else if (uBlendMode < 5.5) {
      // soft light: the same idea, gentler — a smoothstep contrast curve on the normal blend
      vec3 b = normalCol;
      col = b * b * (3.0 - 2.0 * b);
    } else if (uBlendMode < 6.5) {
      // lighten: a weighted power mean (p = 6) leans hard toward the lightest colour in range, without a hard edge
      col = wsum > 0.0 ? pow(accMx / wsum, vec3(1.0 / 6.0)) : vec3(0.5);
    } else if (uBlendMode < 7.5) {
      // darken: the same on the inverted colours, so the darkest wins
      col = wsum > 0.0 ? 1.0 - pow(accMn / wsum, vec3(1.0 / 6.0)) : vec3(0.5);
    } else {
      // oklab: average in OKLab, a perceptual space, so distant hues blend without going muddy
      col = wsum > 0.0 ? clamp(fromOklab(accLab / wsum), 0.0, 1.0) : vec3(0.5);
    }
    // occluding nodes punch through the averaged base rather than blending into it
    col = stackPM + (1.0 - stackA) * col;
    // global variation: hue rotate, saturation, brightness, temperature
    const vec3 kk = vec3(0.57735), luma = vec3(0.2126, 0.7152, 0.0722);
    float ca = cos(uAdj.x), sa = sin(uAdj.x);
    col = col * ca + cross(kk, col) * sa + kk * dot(kk, col) * (1.0 - ca);
    float lum = dot(col, luma);
    col = mix(vec3(lum), col, uAdj.y) * uAdj.z;
    if (uAdj.w != 0.0) {
      // temperature (-1 cool .. 1 warm): a white-balance gain, red and blue pulled in opposite directions, then
      // divided by its own luminance so it shifts the colour without brightening or darkening (Brightness does that)
      vec3 gain = vec3(1.0 + 0.3 * uAdj.w, 1.0 + 0.05 * uAdj.w, 1.0 - 0.3 * uAdj.w);
      col *= gain / dot(gain, luma);
    }
    // grain cell size is relative to the canvas's logical width (uRefW), not device pixels, so it looks the
    // same in the small preview and a large export
    float grainPx = uGrainSize * (uRes.x / uRefW);
    vec2 cell = floor(fc / grainPx);
    float nR = hash(cell + uSeed);
    float nG = hash(cell + uSeed + 17.23);
    float nB = hash(cell + uSeed + 41.71);
    // density: fraction of cells that carry grain at all, so higher density reads as heavier speckle coverage
    float coverage = clamp(uDensity, 0.0, 2.0) * 0.5;
    float mask = step(1.0 - coverage, hash(cell + uSeed + 91.13));
    // mono tints one noise channel with its colour (white = plain speckle); duo mixes two noise channels, one per colour
    vec3 g = uGrainType > 1.5 ? vec3(nR, nG, nB) : (uGrainType > 0.5 ? nR * uGrainA + nG * uGrainB : vec3(nR) * uGrainM);
    col += (g - 0.5) * uGrain * mask;
    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }`;


  // --- 5. Stroke Geometry ---
// Brush-stroke geometry: pure maths on paths of [x, y] pairs, no DOM.
//
// A stroke node keeps its drawn path in `pts`: points relative to the node's pivot (its x, y) in fractions of the
// canvas's long side (the same units as arcs and lines), before rotation; `th` rotates the whole path about the
// pivot. `stops` shape hardness along the path: [{ t, m }] sorted by t, where t is the arc-length fraction (0 at
// the first point, 1 at the last) and m multiplies the node's own `k`, so the main hardness ring still scales the
// whole profile at once. There is always a stop at t = 0 and one at t = 1.

const STOP_M_MIN = 0.01, STOP_M_MAX = 10000;
const defaultStops = () => [{ t: 0, m: 1 }, { t: 1, m: 1 }];

function cumLengths(pts) {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return cum;
}

// The point `s` along segment i-1 → i, where s is an arc length that falls within that segment.
function onSegment(pts, cum, i, s) {
  const A = pts[i - 1], B = pts[i], seg = cum[i] - cum[i - 1], u = seg > 0 ? (s - cum[i - 1]) / seg : 0;
  return [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u];
}

// The point at arc-length fraction t along the path.
function pointAt(pts, cum, t) {
  const s = clamp(t, 0, 1) * cum[cum.length - 1];
  let i = 1; while (i < pts.length - 1 && cum[i] < s) i++;
  return onSegment(pts, cum, i, s);
}

// The arc-length fraction of the path point nearest to p, and the distance to it.
function nearestT(pts, cum, p) {
  let best = Infinity, bestS = 0;
  for (let i = 1; i < pts.length; i++) {
    const A = pts[i - 1], B = pts[i], dx = B[0] - A[0], dy = B[1] - A[1], len2 = dx * dx + dy * dy;
    const u = len2 > 0 ? clamp(((p[0] - A[0]) * dx + (p[1] - A[1]) * dy) / len2, 0, 1) : 0;
    const d = Math.hypot(p[0] - (A[0] + dx * u), p[1] - (A[1] + dy * u));
    if (d < best) { best = d; bestS = cum[i - 1] + (cum[i] - cum[i - 1]) * u; }
  }
  const total = cum[cum.length - 1];
  return { t: total > 0 ? bestS / total : 0, dist: best };
}

// n points evenly spaced by arc length, first and last kept exactly.
function resample(pts, n) {
  const cum = cumLengths(pts), total = cum[cum.length - 1], out = [];
  let i = 1;
  for (let j = 0; j < n; j++) {
    const s = n === 1 ? 0 : total * j / (n - 1);
    while (i < pts.length - 1 && cum[i] < s) i++;
    out.push(onSegment(pts, cum, i, s));
  }
  return out;
}

// Raw pointer samples (px) → a smooth path of at most MAX_STROKE_PTS points roughly `spacing` px apart. The
// samples are first made dense and even (3px), then box-filtered with a window that narrows toward the ends so the
// stroke still starts and stops exactly where the pointer did.
const DENSE_PX = 3, SMOOTH_RADIUS = 10, SMOOTH_PASSES = 3;
function smoothStroke(raw, spacing) {
  if (raw.length < 2) return raw.map(p => [p[0], p[1]]);
  const len = cumLengths(raw)[raw.length - 1];
  const dense = resample(raw, clamp(Math.round(len / DENSE_PX), 2, 4000));
  // a few passes of the box filter approximate a gaussian: no flat runs or kinks survive the jitter of a hand
  let smooth = dense;
  for (let pass = 0; pass < SMOOTH_PASSES; pass++) {
    const src = smooth;
    smooth = src.map((p, i) => {
      const r = Math.min(SMOOTH_RADIUS, i, src.length - 1 - i);
      let x = 0, y = 0;
      for (let j = -r; j <= r; j++) { x += src[i + j][0]; y += src[i + j][1]; }
      return [x / (2 * r + 1), y / (2 * r + 1)];
    });
  }
  return resample(smooth, clamp(Math.round(len / spacing) + 1, 2, MAX_STROKE_PTS));
}

// A drawn path in frame px → the node fields: pivot at the middle of the line (half its length along it, so the
// node always sits on the stroke), points relative to it in long-side units, unrotated. `dims` is maxDim().
function strokeFromPath(path, dims) {
  const [cx, cy] = pointAt(path, cumLengths(path), 0.5), r5 = v => Math.round(v * 1e5) / 1e5;
  return { x: cx / dims.w, y: cy / dims.h, th: 0, pts: path.map(([x, y]) => [r5((x - cx) / dims.m), r5((y - cy) / dims.m)]) };
}

// Moves the pivot back to the middle of the line after its ends have been dragged, without changing the shape.
function recenterStroke(n, dims) {
  const [mx, my] = pointAt(n.pts, cumLengths(n.pts), 0.5), c = Math.cos(n.th), s = Math.sin(n.th);
  n.x += (mx * c - my * s) * dims.m / dims.w; n.y += (mx * s + my * c) * dims.m / dims.h;
  n.pts = n.pts.map(([x, y]) => [Math.round((x - mx) * 1e5) / 1e5, Math.round((y - my) * 1e5) / 1e5]);
}

// The path in world space: rotated by th about centre C, lengths × scale.
function strokeWorld(n, C, scale) {
  const c = Math.cos(n.th) * scale, s = Math.sin(n.th) * scale;
  return n.pts.map(([x, y]) => [C.x + x * c - y * s, C.y + x * s + y * c]);
}

// The stop multiplier at t: eased between neighbouring stops, in log space so a 1 → 4 ramp reads as even as 4 → 16.
function stopFactor(stops, t) {
  let i = 1; while (i < stops.length - 1 && stops[i].t < t) i++;
  const a = stops[i - 1], b = stops[i], span = b.t - a.t;
  const u = span > 0 ? clamp((t - a.t) / span, 0, 1) : 1, e = u * u * (3 - 2 * u);
  return Math.exp(Math.log(a.m) + (Math.log(b.m) - Math.log(a.m)) * e);
}
const strokeK = (n, t) => clamp(n.k * stopFactor(n.stops, t), HARD_K_MIN, STROKE_K_MAX);

// A coarse path (an older stroke, or a preset) made fine: a Catmull-Rom spline through its points, re-sampled evenly at
// FINE_SPACING. The renderer measures distance to the polyline, which is circular around every corner, so a sparse
// polyline shows as a string of beads; at this spacing the corners turn too little to see.
const FINE_SPACING = 0.004; // of the long side, ~4px on a 1000px canvas
function refine(pts) {
  const n = pts.length, dense = [pts[0]];
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[Math.max(i - 1, 0)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(i + 2, n - 1)];
    for (let s = 1; s <= 8; s++) {
      const t = s / 8, t2 = t * t, t3 = t2 * t;
      dense.push([0, 1].map(c => 0.5 * (2 * p1[c] + (p2[c] - p0[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * t3)));
    }
  }
  const len = cumLengths(dense).pop();
  return resample(dense, clamp(Math.round(len / FINE_SPACING) + 1, 2, MAX_STROKE_PTS)).map(([x, y]) => [Math.round(x * 1e5) / 1e5, Math.round(y * 1e5) / 1e5]);
}

// ---------- normalizer helpers (nodes.js) ----------
function sanitizePts(raw) {
  const pts = Array.isArray(raw) ? raw.filter(p => Array.isArray(p) && isNum(p[0]) && isNum(p[1])).map(p => [p[0], p[1]]) : [];
  if (pts.length < 2) return [[-0.1, 0], [0.1, 0]];
  if (pts.length > MAX_STROKE_PTS) return resample(pts, MAX_STROKE_PTS);
  const len = cumLengths(pts).pop();
  return pts.length < MAX_STROKE_PTS && len / (pts.length - 1) > FINE_SPACING * 1.5 ? refine(pts) : pts;
}
function sanitizeStops(raw) {
  const stops = Array.isArray(raw)
    ? raw.filter(s => s && isNum(s.t) && isNum(s.m)).map(s => ({ t: clamp(s.t, 0, 1), m: clamp(s.m, STOP_M_MIN, STOP_M_MAX) }))
    : [];
  if (!stops.length) return defaultStops();
  stops.sort((a, b) => a.t - b.t);
  if (stops[0].t > 0) stops.unshift({ t: 0, m: stops[0].m });
  if (stops[stops.length - 1].t < 1) stops.push({ t: 1, m: stops[stops.length - 1].m });
  return stops;
}


  // --- 6. Node Model ---
// The node model. Every node in state passes through normalizeNode(), so readers can rely on every field below
// being present and never need inline fallbacks.
//
// Common:  id, type ('circle'|'arc'|'line'|'stroke'), x, y (0..1 of the canvas), a (alpha), k (hardness), color,
//          th (primary axis angle), linked (true unless the arms have been unlinked), sl, sr (left/right arm lengths)
// circle:  st, sb (top/bottom arm lengths), th2 (second axis angle). Lengths are in "spread" units (× ARM_FRAC of the frame's long side
//          on screen, × softness in the shader).
// arc:     phi (bend at the apex), sw (band width). Lengths are a fraction of the canvas's long side.
// line:    sw. Same length units as an arc.
// stroke:  pts (the drawn path), stops (hardness along it), sw; see stroke.js. No arms: no sl/sr, always linked,
//          never converts to or from another type. th rotates the path about x, y.
// unlinked: ar, al (and at, ab for circles) hold each arm's own angle. Linked nodes derive them from th/th2/phi.
// grad: true if this node's fill is a screen-space linear gradient (angle gradAngle degrees, 0 = left-to-right)
// across `gradStops` instead of a flat color (named apart from a stroke's own `stops`, its hardness curve —
// see below). gradStops, gradAngle, gradEase are only meaningful when grad is true. gradStops is always at
// least 2 entries, sorted ascending by t (0..1 position along the gradient axis); each has its own color and
// alpha (a, independent of the node's own overall `a`, which still scales everything). gradEase is the easing
// curve applied to the interpolation factor within each stop-to-stop segment: 'linear' (default), 'in', 'out',
// or 'inout' (see GRAD_EASE_TYPES).
// occ: true if this node punches through (opaque, alpha-over) rather than blending into the averaged base layer.
// Occluding nodes stack in array order (later = on top); non-occluding nodes always form the flattened floor
// beneath the whole stack, regardless of where they sit in the array.
// os1, os2: occluding edge feather widths in real px, only meaningful when occ is true, independent of the
// global softness slider (which never touches occluding nodes). os1 is the width on the side facing away
// from `oa`; os2 is the side facing it — a linear (cosine) blend runs between them around the shape, so
// os1 === os2 reads as uniform softness and spreading them apart makes the blur directional.
// oa: occluding blur angle in degrees, only meaningful when occ is true; see os1/os2.




const NODE_TYPES = ['circle', 'arc', 'line', 'stroke'];
const GRAD_EASE_TYPES = ['linear', 'in', 'out', 'inout'];
const SIDE_KEY = { l: 'sl', r: 'sr', t: 'st', b: 'sb' };
const ANGLE_KEY = { l: 'al', r: 'ar', t: 'at', b: 'ab' };
const OPPOSITE_SIDE = { l: 'r', r: 'l', t: 'b', b: 't' };
const DEFAULTS = { k: 2.2, spread: 0.5, phi: 0.35, sw: 0.3, strokeSw: 0.15, arcArm: 0.32, lineArm: 0.4 };

const clamp01 = v => Math.min(1, Math.max(0, v));

// Accepts any historical/foreign shape for a gradient's stops and returns a clean, sorted, ≥2-entry array.
function sanitizeGradStops(raw, fallbackColor) {
  let list = Array.isArray(raw) ? raw.map(s => ({
    t: isNum(s?.t) ? clamp01(s.t) : 0,
    color: typeof s?.color === 'string' && HEX6.test(s.color) ? s.color.toLowerCase() : fallbackColor,
    a: isNum(s?.a) ? clamp01(s.a) : 1,
  })) : [];
  if (list.length < 2) list = [{ t: 0, color: fallbackColor, a: 1 }, { t: 1, color: fallbackColor, a: 1 }];
  list.sort((a, b) => a.t - b.t);
  return list.slice(0, MAX_GRAD_STOPS);
}

// Accepts any historical node shape (single `r`, `rx/ry`, absent type, arc `thr/thl`) and returns a clean node.
// Does not touch `id`; the caller owns ids.
function normalizeNode(raw) {
  const n = { ...raw };
  n.type = NODE_TYPES.includes(n.type) ? n.type : 'circle';
  if (!isNum(n.x)) n.x = 0.5;
  if (!isNum(n.y)) n.y = 0.5;
  n.a = isNum(n.a) ? n.a : 1;
  n.occ = n.occ === true;
  if (!isNum(n.os1) && !isNum(n.os2) && isNum(n.os)) {
    // legacy: a single 0..1 slider over a fixed 3..60px range, with a fixed 3px floor on the other side
    n.os1 = 3; n.os2 = 3 + clamp01(n.os) * (60 - 3);
  }
  n.os1 = isNum(n.os1) ? clamp(n.os1, 0, OCC_SOFT_MAX_PX) : OCC_SOFT_DEFAULT_PX;
  n.os2 = isNum(n.os2) ? clamp(n.os2, 0, OCC_SOFT_MAX_PX) : OCC_SOFT_DEFAULT_PX;
  delete n.os;
  n.oa = isNum(n.oa) ? n.oa : 0;
  n.k = isNum(n.k) && n.k > 0 ? n.k : DEFAULTS.k;
  n.th = isNum(n.th) ? n.th : 0;
  n.color = typeof n.color === 'string' && HEX6.test(n.color) ? n.color.toLowerCase() : randomColor();
  n.grad = n.grad === true;
  n.gradAngle = isNum(n.gradAngle) ? clamp(n.gradAngle, -180, 180) : 0;
  n.gradEase = GRAD_EASE_TYPES.includes(n.gradEase) ? n.gradEase : 'linear';
  n.gradStops = sanitizeGradStops(n.gradStops, n.color);
  if (n.type === 'stroke') {
    n.pts = sanitizePts(n.pts); n.stops = sanitizeStops(n.stops);
    n.sw = isNum(n.sw) && n.sw > 0 ? n.sw : DEFAULTS.strokeSw;
    n.linked = true;
    for (const f of ['sl', 'sr', 'st', 'sb', 'th2', 'phi', 'ar', 'al', 'at', 'ab', 'r', 'rx', 'ry', 'thr', 'thl']) delete n[f];
    return n;
  }
  delete n.pts; delete n.stops;
  const rx = n.rx ?? n.r ?? DEFAULTS.spread, ry = n.ry ?? n.r ?? DEFAULTS.spread;
  n.sl = isNum(n.sl) ? n.sl : rx;
  n.sr = isNum(n.sr) ? n.sr : rx;
  if (n.type === 'circle') {
    n.st = isNum(n.st) ? n.st : ry;
    n.sb = isNum(n.sb) ? n.sb : ry;
    n.th2 = isNum(n.th2) ? n.th2 : n.th + Math.PI / 2;
    delete n.phi; delete n.sw;
  } else {
    delete n.st; delete n.sb; delete n.th2;
    n.sw = isNum(n.sw) ? n.sw : DEFAULTS.sw;
    if (n.type === 'arc') n.phi = isNum(n.phi) ? n.phi : DEFAULTS.phi; else delete n.phi;
  }
  n.linked = n.linked !== false;
  if (n.linked) {
    delete n.ar; delete n.al; delete n.at; delete n.ab;
  } else {
    // arcs used to store their unlinked angles as thr/thl; anything missing falls back to the linked-derived angle
    const asLinked = { ...n, linked: true };
    n.ar = n.ar ?? n.thr ?? armAngle(asLinked, 'r');
    n.al = n.al ?? n.thl ?? armAngle(asLinked, 'l');
    if (n.type === 'circle') { n.at = n.at ?? armAngle(asLinked, 't'); n.ab = n.ab ?? armAngle(asLinked, 'b'); }
    else { delete n.at; delete n.ab; }
  }
  delete n.r; delete n.rx; delete n.ry; delete n.thr; delete n.thl;
  return n;
}

function createNode(type, x, y, color, spread) {
  const base = { type, x, y, color: color || randomColor() };
  if (type === 'arc') { base.sl = base.sr = DEFAULTS.arcArm; }
  else if (type === 'line') { base.sl = base.sr = DEFAULTS.lineArm; }
  else if (spread != null) { base.sl = base.sr = base.st = base.sb = spread; }
  return normalizeNode(base);
}

// A single arm's current angle. The one place both the drag code and the renderers read an arm's angle from.
function armAngle(n, side) {
  if (!n.linked) { const v = n[ANGLE_KEY[side]]; if (v != null) return v; }
  if (n.type === 'arc') return side === 'r' ? n.th + n.phi : n.th + Math.PI - n.phi;
  return side === 'r' ? n.th : side === 'l' ? n.th + Math.PI : side === 'b' ? n.th2 : n.th2 + Math.PI;
}

// Left/right arm endpoints around centre C, with arm lengths scaled by `scale`.
function armEnds(n, C, scale) {
  const thl = armAngle(n, 'l'), thr = armAngle(n, 'r'), lenL = n.sl * scale, lenR = n.sr * scale;
  return { l: { x: C.x + lenL * Math.cos(thl), y: C.y + lenL * Math.sin(thl) }, r: { x: C.x + lenR * Math.cos(thr), y: C.y + lenR * Math.sin(thr) } };
}

// The circle(s) an arc node draws: one shared circle when linked, two independent halves (right first) when not.
function arcCurves(n, C, scale, eps) {
  const { l: P1, r: P2 } = armEnds(n, C, scale);
  if (n.linked) return [arcGeom(C, n.th, n.phi, P1, P2, (n.sl + n.sr) / 2 * scale, eps)];
  // each half's implied bend relative to the shared tangent, mirroring how phi works when linked
  const phiR = wrapAngle(armAngle(n, 'r') - n.th), phiL = wrapAngle(n.th + Math.PI - armAngle(n, 'l'));
  return [halfArcGeom(C, n.th, phiR, P2, n.sr * scale, eps), halfArcGeom(C, n.th, phiL, P1, n.sl * scale, eps)];
}

// Returns a fresh node of the new type (same id/position/colour), or null if already that type.
// The three arm-based kinds keep independent-axis state in different fields, so a conversion always starts linked.
// A stroke's shape is its drawn path, which none of them can hold, so strokes never convert either way.
function convertNodeType(n, to) {
  if (n.type === to || n.type === 'stroke' || to === 'stroke') return null;
  const len = (n.sl + n.sr) / 2;
  const base = {
    id: n.id, type: to, x: n.x, y: n.y, a: n.a, k: n.k, color: n.color, th: n.th, sl: len, sr: len, occ: n.occ,
    grad: n.grad, gradStops: n.gradStops, gradAngle: n.gradAngle, gradEase: n.gradEase,
  };
  if (to === 'circle') { base.st = len; base.sb = len; }
  return normalizeNode(base);
}

// Mirrors a node in place about its own centre: axis 'x' flips horizontally (left ↔ right), 'y' vertically.
// Mirroring across the x-axis negates every angle; mirroring across the y-axis is that plus a half turn. Doing it
// that way (rather than swapping l/r fields) keeps every arm's own length with its mirrored arm, and an arc's
// circle follows because arcCircle() is built from th and the sign of phi. A stroke negates its local y instead:
// with th negated too, R(-th)·(x, -y) is exactly the mirrored path.
function flipNode(n, axis) {
  const f = a => wrapAngle((axis === 'x' ? Math.PI : 0) - a);
  n.th = f(n.th);
  if (n.type === 'stroke') { n.pts = n.pts.map(([x, y]) => [x, y === 0 ? 0 : -y]); return; }
  if (n.type === 'circle') n.th2 = f(n.th2);
  if (n.type === 'arc') n.phi = -n.phi;
  if (!n.linked) for (const k of ['ar', 'al', 'at', 'ab']) if (k in n) n[k] = f(n[k]);
}

function toggleLinked(n) {
  if (n.type === 'stroke') return; // one path, no arms to unlink
  if (!n.linked) {
    // relink: fold the independent angles back into one shared angle (+ half the split, for an arc); the other
    // end snaps to the now-enforced opposite angle, which is the point of relinking
    if (n.type === 'arc') {
      const thr = armAngle(n, 'r'), thl = armAngle(n, 'l');
      n.th = wrapAngle((thr + thl - Math.PI) / 2); n.phi = wrapAngle(thr - n.th);
    } else {
      n.th = armAngle(n, 'r');
      if (n.type === 'circle') n.th2 = armAngle(n, 't');
    }
    n.linked = true; delete n.ar; delete n.al; delete n.at; delete n.ab;
  } else {
    // unlink: capture each arm's current angle explicitly so nothing jumps at the moment of unlinking
    const ar = armAngle(n, 'r'), al = armAngle(n, 'l');
    if (n.type === 'circle') { n.at = armAngle(n, 't'); n.ab = armAngle(n, 'b'); }
    n.ar = ar; n.al = al; n.linked = false;
  }
}


  // --- 7. WebGL Renderer ---
// WebGL renderer. makeRenderer(canvas) compiles the program once; render(w, h, scene) packs the scene's nodes
// into uniform slots and draws. `scene` is the state object (nodes, soft, grain, grainSize, grainType, density,
// seed, blendMode, w, adj).





const GPU_ARC_EPS = 0.03; // keeps arc circle centres within float32 precision near the phi = 0 snap
const GRAIN_TYPE_INDEX = { mono: 0, duo: 1, multi: 2 };
const BLEND_MODE_INDEX = { normal: 0, linear: 1, multiply: 2, screen: 3, overlay: 4, softlight: 5, lighten: 6, darken: 7, oklab: 8 };
const GRAD_EASE_INDEX = { linear: 0, in: 1, out: 2, inout: 3 };

function makeRenderer(canvas, opts) {
  const gl = canvas.getContext('webgl', Object.assign({ antialias: false, alpha: false, premultipliedAlpha: false }, opts || {}));
  if (!gl) return null;
  const sh = (t, s) => {
    const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
    return o;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog); gl.useProgram(prog);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = {};
  for (const n of ['uRes', 'uOff', 'uCount', 'uSoft', 'uGrain', 'uGrainSize', 'uSeed', 'uBlendMode', 'uRefW', 'uGrainType', 'uDensity', 'uGrainM', 'uGrainA', 'uGrainB', 'uNode', 'uNode2', 'uTh2', 'uType', 'uColor', 'uAdj', 'uNode3', 'uPts', 'uOcc', 'uOccSoft1', 'uOccSoft2', 'uOccAngle', 'uGrad', 'uGradInfo', 'uGradCount', 'uGradEase', 'uGradStopT', 'uGradStops']) U[n] = gl.getUniformLocation(prog, n);

  const nodeArr = new Float32Array(MAXN * 4), node2Arr = new Float32Array(MAXN * 4), colArr = new Float32Array(MAXN * 4);
  const th2Arr = new Float32Array(MAXN), typeArr = new Float32Array(MAXN), node3Arr = new Float32Array(MAXN * 2);
  const occArr = new Float32Array(MAXN), occSoft1Arr = new Float32Array(MAXN), occSoft2Arr = new Float32Array(MAXN), occAngleArr = new Float32Array(MAXN);
  const gradArr = new Float32Array(MAXN), gradInfoArr = new Float32Array(MAXN * 4), gradCountArr = new Float32Array(MAXN), gradEaseArr = new Float32Array(MAXN);
  const gradStopTArr = new Float32Array(MAXN * MAX_GRAD_STOPS), gradStopsArr = new Float32Array(MAXN * MAX_GRAD_STOPS * 4);

  // Stroke points: too many for uniforms, so they go in a float texture, one row per slot, one texel per point.
  // Without float textures (rare) strokes are skipped rather than failing the whole render.
  const canFloat = !!gl.getExtension('OES_texture_float');
  const ptsArr = new Float32Array(MAXN * MAX_STROKE_PTS * 4);
  const ptsTex = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, ptsTex);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  if (canFloat) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, MAX_STROKE_PTS, MAXN, 0, gl.RGBA, gl.FLOAT, ptsArr);
  gl.uniform1i(U.uPts, 0);

  // Gradient stop colours: too many per node for uniforms once several nodes have several stops, so they go in
  // a float texture too, one row per slot, one column per stop (positions stay in the uGradStopT uniform array).
  const gradStopsTex = gl.createTexture();
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, gradStopsTex);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  if (canFloat) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, MAX_GRAD_STOPS, MAXN, 0, gl.RGBA, gl.FLOAT, gradStopsArr);
  gl.uniform1i(U.uGradStops, 1);

  const put4 = (arr, slot, a, b, c, d) => { arr[slot * 4] = a; arr[slot * 4 + 1] = b; arr[slot * 4 + 2] = c; arr[slot * 4 + 3] = d; };
  // occSoft1Norm/occSoft2Norm are already an occluding node's two px feather widths divided by the canvas's
  // reference long side, so they drop straight into the shader's already-normalized size units.
  const putColor = (slot, rgb, a, occ, occSoft1Norm, occSoft2Norm, occAngleRad) => {
    put4(colArr, slot, rgb[0], rgb[1], rgb[2], a); occArr[slot] = occ ? 1 : 0;
    occSoft1Arr[slot] = occSoft1Norm || 0; occSoft2Arr[slot] = occSoft2Norm || 0; occAngleArr[slot] = occAngleRad || 0;
  };
  // Screen-space linear gradient for a node with grad: true — pivot/size are that slot's own centre and a
  // reference half-extent, both in the same render-space units as the shader's `p`. See shader.js's uGradInfo.
  const putGrad = (slot, n, px, py, size) => {
    gradArr[slot] = (n.grad && canFloat) ? 1 : 0;
    put4(gradInfoArr, slot, px, py, Math.max(size, 1e-4), (n.gradAngle || 0) * Math.PI / 180);
    gradEaseArr[slot] = GRAD_EASE_INDEX[n.gradEase] || 0;
    const cnt = Math.min(n.gradStops.length, MAX_GRAD_STOPS);
    gradCountArr[slot] = cnt;
    for (let j = 0; j < cnt; j++) {
      const s = n.gradStops[j], rgb = hexToRgb(s.color), o = (slot * MAX_GRAD_STOPS + j) * 4;
      gradStopsArr[o] = rgb[0]; gradStopsArr[o + 1] = rgb[1]; gradStopsArr[o + 2] = rgb[2]; gradStopsArr[o + 3] = s.a;
      gradStopTArr[slot * MAX_GRAD_STOPS + j] = s.t;
    }
  };
  const putArc = (slot, g, sw, k) => { put4(nodeArr, slot, g.cx, g.cy, sw, sw); put4(node2Arr, slot, g.R, g.angleMid, g.halfSpan, k); th2Arr[slot] = 0; typeArr[slot] = 1; };
  const putLine = (slot, A, B, sw, k) => { put4(nodeArr, slot, A.x, A.y, B.x, B.y); put4(node2Arr, slot, sw, k, 0, 0); th2Arr[slot] = 0; typeArr[slot] = 3; };
  function putStroke(slot, n, C) {
    const P = strokeWorld(n, C, 1), cum = cumLengths(P), total = cum[cum.length - 1] || 1, row = slot * MAX_STROKE_PTS * 4;
    let maxDist = 0;
    P.forEach(([x, y], j) => {
      const o = row + j * 4; ptsArr[o] = x; ptsArr[o + 1] = y; ptsArr[o + 2] = strokeK(n, cum[j] / total); ptsArr[o + 3] = 0;
      maxDist = Math.max(maxDist, Math.hypot(x - C.x, y - C.y));
    });
    put4(nodeArr, slot, P.length, n.sw, 0, 0); put4(node2Arr, slot, 0, 0, 0, 0); th2Arr[slot] = 0; typeArr[slot] = 4;
    return maxDist;
  }

  // Number of slots used, and whether any stroke was packed (its points then need uploading).
  function packNodes(nodes, w, h, refLong) {
    const scX = w >= h ? 1 : w / h, scY = w >= h ? h / w : 1; // mirrors the shader's `sc`
    let slot = 0, strokes = false;
    for (const n of nodes) {
      if (slot >= MAXN) break;
      const rgb = hexToRgb(n.color);
      // an occluding node's two px feather widths normalize against the canvas's reference long side — same
      // units the shader already uses for every shape's own size.
      const occSoft1Norm = n.occ ? n.os1 / refLong : 0;
      const occSoft2Norm = n.occ ? n.os2 / refLong : 0;
      const occAngleRad = n.occ ? (n.oa || 0) * Math.PI / 180 : 0;
      if (n.type === 'stroke') {
        if (!canFloat) continue;
        const C = { x: n.x * scX, y: n.y * scY };
        const maxDist = putStroke(slot, n, C);
        putColor(slot, rgb, n.a, n.occ, occSoft1Norm, occSoft2Norm, occAngleRad); putGrad(slot, n, C.x, C.y, maxDist); slot++; strokes = true;
      } else if (n.type === 'arc') {
        // an unlinked arc is two independent half-circles, so it costs two slots
        const C = { x: n.x * scX, y: n.y * scY };
        for (const g of arcCurves(n, C, 1, GPU_ARC_EPS)) {
          if (slot >= MAXN) break;
          putArc(slot, g, n.sw, n.k); putColor(slot, rgb, n.a, n.occ, occSoft1Norm, occSoft2Norm, occAngleRad);
          putGrad(slot, n, g.cx, g.cy, g.R); slot++;
        }
      } else if (n.type === 'line') {
        // unlinked costs two slots too: one ray from the centre per arm
        const C = { x: n.x * scX, y: n.y * scY }, { l, r } = armEnds(n, C, 1);
        const segs = n.linked ? [[l, r]] : [[C, r], [C, l]];
        for (const [A, B] of segs) {
          if (slot >= MAXN) break;
          putLine(slot, A, B, n.sw, n.k); putColor(slot, rgb, n.a, n.occ, occSoft1Norm, occSoft2Norm, occAngleRad);
          putGrad(slot, n, (A.x + B.x) / 2, (A.y + B.y) / 2, Math.hypot(B.x - A.x, B.y - A.y) / 2); slot++;
        }
      } else {
        put4(nodeArr, slot, n.x, n.y, n.sl, n.sr);
        if (n.linked) {
          put4(node2Arr, slot, n.st, n.sb, n.k, n.th); th2Arr[slot] = n.th2; typeArr[slot] = 0;
        } else {
          put4(node2Arr, slot, n.st, n.sb, n.k, armAngle(n, 'r'));
          th2Arr[slot] = armAngle(n, 'l'); node3Arr[slot * 2] = armAngle(n, 't'); node3Arr[slot * 2 + 1] = armAngle(n, 'b');
          typeArr[slot] = 2;
        }
        putColor(slot, rgb, n.a, n.occ, occSoft1Norm, occSoft2Norm, occAngleRad);
        putGrad(slot, n, n.x * scX, n.y * scY, (n.sl + n.sr + n.st + n.sb) / 4); slot++;
      }
    }
    return { count: slot, strokes };
  }

  return {
    gl,
    // Draws the w × h image. With `region` ({ x0, y0, w, h } in that image's pixels, y from the top) only that part is
    // drawn, onto a canvas of the region's size; each pixel comes out exactly as in the full render.
    render(w, h, s, region = null) {
      const cw = region ? region.w : w, ch = region ? region.h : h;
      if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.useProgram(prog);
      const fullW = region ? w : gl.drawingBufferWidth, fullH = region ? h : gl.drawingBufferHeight;
      const refLong = Math.max(s.w, s.h) || 1;
      const { count, strokes } = packNodes(s.nodes, fullW, fullH, refLong);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, ptsTex);
      if (strokes) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, MAX_STROKE_PTS, MAXN, gl.RGBA, gl.FLOAT, ptsArr);
      if (canFloat) {
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, gradStopsTex);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, MAX_GRAD_STOPS, MAXN, gl.RGBA, gl.FLOAT, gradStopsArr);
      }
      gl.uniform2f(U.uRes, fullW, fullH);
      gl.uniform2f(U.uOff, region ? region.x0 : 0, region ? fullH - region.y0 - region.h : 0); // gl's y runs upward
      gl.uniform1i(U.uCount, count);
      gl.uniform1f(U.uSoft, s.soft / 0.2); gl.uniform1f(U.uGrain, s.grain); gl.uniform1f(U.uGrainSize, s.grainSize);
      gl.uniform1f(U.uSeed, s.seed); gl.uniform1f(U.uBlendMode, BLEND_MODE_INDEX[s.blendMode] || 0); gl.uniform1f(U.uRefW, s.w);
      gl.uniform1f(U.uGrainType, GRAIN_TYPE_INDEX[s.grainType] || 0); gl.uniform1f(U.uDensity, s.density);
      const gcol = s.grainColors || {};
      gl.uniform3fv(U.uGrainM, hexToRgb(gcol.mono || '#ffffff')); gl.uniform3fv(U.uGrainA, hexToRgb(gcol.duoA || '#ffff00')); gl.uniform3fv(U.uGrainB, hexToRgb(gcol.duoB || '#0000ff'));
      gl.uniform4f(U.uAdj, s.adj.hue * Math.PI / 180, s.adj.sat, s.adj.bri, (s.adj.temp || 0) / 100);
      gl.uniform4fv(U.uNode, nodeArr); gl.uniform4fv(U.uNode2, node2Arr); gl.uniform2fv(U.uNode3, node3Arr);
      gl.uniform1fv(U.uTh2, th2Arr); gl.uniform1fv(U.uType, typeArr); gl.uniform4fv(U.uColor, colArr);
      gl.uniform1fv(U.uOcc, occArr); gl.uniform1fv(U.uOccSoft1, occSoft1Arr); gl.uniform1fv(U.uOccSoft2, occSoft2Arr);
      gl.uniform1fv(U.uOccAngle, occAngleArr);
      gl.uniform1fv(U.uGrad, gradArr); gl.uniform4fv(U.uGradInfo, gradInfoArr);
      gl.uniform1fv(U.uGradCount, gradCountArr); gl.uniform1fv(U.uGradEase, gradEaseArr); gl.uniform1fv(U.uGradStopT, gradStopTArr);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    // Renders once with grain off; used by the eyedropper so samples aren't noisy.
    renderClean(w, h, s, region = null) {
      const g = s.grain; s.grain = 0;
      try { this.render(w, h, s, region); } finally { s.grain = g; }
    },
  };
}


  let _nextNodeId = 1;
  function uid() {
    return 'mn_' + (_nextNodeId++);
  }

  function cloneScene(raw, targetW, targetH) {
    const w = targetW || raw.w || 1080;
    const h = targetH || raw.h || 1080;
    const nodes = (raw.nodes || []).map((n) => {
      const norm = normalizeNode(JSON.parse(JSON.stringify(n)));
      norm.id = norm.id || uid();
      return norm;
    });
    return {
      w,
      h,
      soft: typeof raw.soft === 'number' ? raw.soft : 0.115,
      grain: typeof raw.grain === 'number' ? raw.grain : 0.04,
      grainSize: typeof raw.grainSize === 'number' ? raw.grainSize : 1,
      grainType: raw.grainType || 'multi',
      grainColors: Object.assign({ mono: '#ffffff', duoA: '#ffff00', duoB: '#0000ff' }, raw.grainColors || {}),
      density: typeof raw.density === 'number' ? raw.density : 1.5,
      seed: typeof raw.seed === 'number' ? raw.seed : 427.48,
      blendMode: raw.blendMode || 'oklab',
      adj: Object.assign({ hue: 0, sat: 1, bri: 1, temp: 0 }, raw.adj || {}),
      nodes
    };
  }

  const STARTER_SCENE = {"adj":{"bri":1,"hue":0,"sat":1,"temp":0},"blendMode":"screen","density":2,"grain":0.084,"grainSize":1,"grainType":"multi","h":1081,"nodes":[{"a":1,"ab":29.845130209103033,"al":3.141592653589793,"ar":0,"at":32.98672286269283,"color":"#1f2946","grad":false,"gradAngle":0,"gradEase":"linear","gradStops":[{"a":1,"color":"#1f2946","t":0},{"a":1,"color":"#1f2946","t":1}],"k":2.2,"linked":false,"oa":0,"occ":false,"os1":3,"os2":3,"sb":0.5,"sl":0.5,"sr":0.5,"st":0.5,"th":0,"th2":29.845130209103033,"type":"circle","x":0.004054582345133166,"y":0.8209636018613341},{"a":0.27400962752525254,"ab":29.845130209103033,"al":3.141592653589793,"ar":0,"at":32.98672286269283,"color":"#1f2946","grad":false,"gradAngle":0,"gradEase":"linear","gradStops":[{"a":1,"color":"#5571c6","t":0},{"a":1,"color":"#5571c6","t":1}],"k":2.2,"linked":false,"oa":0,"occ":false,"os1":3,"os2":3,"sb":0.5,"sl":0.5,"sr":0.5,"st":0.5,"th":0,"th2":29.845130209103033,"type":"circle","x":0.9921799619838976,"y":0.14206537047370238},{"a":1,"ab":24.999255257670157,"al":4.041107245221641,"ar":0.8995145916318483,"at":28.14084791125995,"color":"#e4eeff","grad":false,"gradAngle":0,"gradEase":"linear","gradStops":[{"a":1,"color":"#e4eeff","t":0},{"a":1,"color":"#e4eeff","t":1}],"k":1.6,"linked":false,"oa":0,"occ":false,"os1":3,"os2":3,"sb":1.4729262406058927,"sl":0.01,"sr":0.01,"st":0.01,"th":0.8995145916318483,"th2":24.999255257670157,"type":"circle","x":0.22243952995676142,"y":0.13947848670997204}],"seed":427.4845391509211,"soft":0.11420000000000001,"w":800};

  const PRESETS = [
    {
      id: 'mmeshy_starter',
      name: 'Mmeshy Sapphire',
      scene: STARTER_SCENE
    },
    {
      id: 'aurora_oklab',
      name: 'Aurora OKLab',
      scene: {
        blendMode: 'oklab',
        soft: 0.125,
        grain: 0.045,
        grainSize: 1,
        grainType: 'multi',
        density: 1.6,
        seed: 108.2,
        nodes: [
          { type: 'circle', x: 0.08, y: 0.90, color: '#070b19', sl: 0.75, sr: 0.75, st: 0.75, sb: 0.75, k: 2.0 },
          { type: 'circle', x: 0.92, y: 0.85, color: '#1b1464', sl: 0.65, sr: 0.65, st: 0.65, sb: 0.65, k: 2.1 },
          { type: 'circle', x: 0.24, y: 0.28, color: '#00ff88', sl: 0.55, sr: 0.62, st: 0.42, sb: 0.48, th: -0.35, k: 2.3 },
          { type: 'circle', x: 0.74, y: 0.24, color: '#00d4ff', sl: 0.52, sr: 0.52, st: 0.45, sb: 0.55, th: 0.4, k: 2.2 },
          { type: 'arc', x: 0.52, y: 0.54, color: '#8b5cf6', sl: 0.38, sr: 0.38, sw: 0.28, phi: 0.42, th: -0.2, k: 2.4 }
        ]
      }
    },
    {
      id: 'cyber_neon',
      name: 'Cyber Neon',
      scene: {
        blendMode: 'screen',
        soft: 0.11,
        grain: 0.06,
        grainSize: 1,
        grainType: 'multi',
        density: 1.8,
        seed: 312.5,
        nodes: [
          { type: 'circle', x: 0.5, y: 0.5, color: '#080512', sl: 0.95, sr: 0.95, st: 0.95, sb: 0.95, k: 1.6 },
          { type: 'circle', x: 0.18, y: 0.22, color: '#ff007f', sl: 0.52, sr: 0.64, st: 0.48, sb: 0.48, th: 0.5, k: 2.4 },
          { type: 'circle', x: 0.84, y: 0.78, color: '#00f0ff', sl: 0.58, sr: 0.48, st: 0.52, sb: 0.52, th: -0.4, k: 2.2 },
          { type: 'arc', x: 0.55, y: 0.46, color: '#7000ff', sl: 0.42, sr: 0.42, sw: 0.26, phi: -0.48, th: 0.3, k: 2.6 }
        ]
      }
    },
    {
      id: 'solar_flare',
      name: 'Solar Flare',
      scene: {
        blendMode: 'oklab',
        soft: 0.12,
        grain: 0.05,
        grainSize: 1,
        grainType: 'mono',
        density: 1.5,
        seed: 77.1,
        nodes: [
          { type: 'circle', x: 0.12, y: 0.88, color: '#160406', sl: 0.8, sr: 0.8, st: 0.8, sb: 0.8, k: 1.9 },
          { type: 'circle', x: 0.88, y: 0.15, color: '#2b060b', sl: 0.75, sr: 0.75, st: 0.75, sb: 0.75, k: 2.0 },
          { type: 'circle', x: 0.48, y: 0.52, color: '#ff3b1f', sl: 0.6, sr: 0.6, st: 0.55, sb: 0.55, k: 2.2 },
          { type: 'arc', x: 0.44, y: 0.42, color: '#ffb800', sl: 0.36, sr: 0.36, sw: 0.24, phi: 0.55, th: -0.6, k: 2.8 },
          { type: 'circle', x: 0.34, y: 0.32, color: '#fff3d1', sl: 0.24, sr: 0.24, st: 0.24, sb: 0.24, k: 3.2 }
        ]
      }
    },
    {
      id: 'editorial_silk',
      name: 'Editorial Silk',
      scene: {
        blendMode: 'linear',
        soft: 0.14,
        grain: 0.04,
        grainSize: 1,
        grainType: 'mono',
        density: 1.4,
        seed: 519.0,
        nodes: [
          { type: 'circle', x: 0.15, y: 0.18, color: '#f6efe6', sl: 0.7, sr: 0.7, st: 0.7, sb: 0.7, k: 1.8 },
          { type: 'circle', x: 0.82, y: 0.24, color: '#f2b5d4', sl: 0.58, sr: 0.58, st: 0.58, sb: 0.58, k: 2.1 },
          { type: 'circle', x: 0.68, y: 0.78, color: '#e06d53', sl: 0.62, sr: 0.62, st: 0.52, sb: 0.52, th: 0.4, k: 2.2 },
          { type: 'circle', x: 0.18, y: 0.84, color: '#2a2d34', sl: 0.55, sr: 0.55, st: 0.55, sb: 0.55, k: 2.0 }
        ]
      }
    },
    {
      id: 'iridescent_glass',
      name: 'Iridescent Glass',
      scene: {
        blendMode: 'oklab',
        soft: 0.13,
        grain: 0.03,
        grainSize: 1,
        grainType: 'multi',
        density: 1.3,
        seed: 88.4,
        nodes: [
          { type: 'circle', x: 0.12, y: 0.15, color: '#eef6ff', sl: 0.65, sr: 0.65, st: 0.65, sb: 0.65, k: 2.0 },
          { type: 'circle', x: 0.85, y: 0.20, color: '#c4a7ff', sl: 0.58, sr: 0.58, st: 0.58, sb: 0.58, k: 2.2 },
          { type: 'circle', x: 0.26, y: 0.78, color: '#7ef9d4', sl: 0.56, sr: 0.56, st: 0.56, sb: 0.56, k: 2.2 },
          { type: 'circle', x: 0.82, y: 0.82, color: '#5aa9ff', sl: 0.60, sr: 0.60, st: 0.60, sb: 0.60, k: 2.1 },
          { type: 'line', x: 0.50, y: 0.50, color: '#ffffff', sl: 0.42, sr: 0.42, sw: 0.18, th: -0.72, k: 3.4 }
        ]
      }
    },
    {
      id: 'prism_arc',
      name: 'Prism Arcs',
      scene: {
        blendMode: 'screen',
        soft: 0.095,
        grain: 0.05,
        grainSize: 1,
        grainType: 'multi',
        density: 1.7,
        seed: 204.8,
        nodes: [
          { type: 'circle', x: 0.5, y: 0.5, color: '#090a10', sl: 1.1, sr: 1.1, st: 1.1, sb: 1.1, k: 1.5 },
          { type: 'arc', x: 0.45, y: 0.46, color: '#ff3366', sl: 0.38, sr: 0.38, sw: 0.22, phi: 0.62, th: -0.3, k: 3.2 },
          { type: 'arc', x: 0.52, y: 0.52, color: '#33ccff', sl: 0.40, sr: 0.40, sw: 0.22, phi: 0.62, th: -0.3, k: 3.2 },
          { type: 'arc', x: 0.58, y: 0.58, color: '#ffcc00', sl: 0.36, sr: 0.36, sw: 0.18, phi: 0.62, th: -0.3, k: 3.5 }
        ]
      }
    },
    {
      id: 'occlude_cutout',
      name: 'Occlude Cutout',
      scene: {
        blendMode: 'oklab',
        soft: 0.13,
        grain: 0.045,
        grainSize: 1,
        grainType: 'mono',
        density: 1.5,
        seed: 641.2,
        nodes: [
          { type: 'circle', x: 0.2, y: 0.2, color: '#ff5964', sl: 0.7, sr: 0.7, st: 0.7, sb: 0.7, k: 2.0 },
          { type: 'circle', x: 0.8, y: 0.8, color: '#35a7ff', sl: 0.7, sr: 0.7, st: 0.7, sb: 0.7, k: 2.0 },
          { type: 'circle', x: 0.8, y: 0.2, color: '#ffe74c', sl: 0.55, sr: 0.55, st: 0.55, sb: 0.55, k: 2.2 },
          { type: 'circle', x: 0.5, y: 0.52, color: '#0d0f14', sl: 0.52, sr: 0.52, st: 0.52, sb: 0.52, occ: true, os1: 4, os2: 46, oa: 45 }
        ]
      }
    },
    {
      id: 'deep_ocean',
      name: 'Deep Ocean',
      scene: {
        blendMode: 'oklab',
        soft: 0.13,
        grain: 0.04,
        grainSize: 1,
        grainType: 'mono',
        density: 1.5,
        seed: 912.0,
        nodes: [
          { type: 'circle', x: 0.15, y: 0.88, color: '#030b17', sl: 0.85, sr: 0.85, st: 0.85, sb: 0.85, k: 1.9 },
          { type: 'circle', x: 0.85, y: 0.80, color: '#0a369d', sl: 0.68, sr: 0.68, st: 0.68, sb: 0.68, k: 2.1 },
          { type: 'circle', x: 0.35, y: 0.36, color: '#008c9e', sl: 0.60, sr: 0.60, st: 0.60, sb: 0.60, k: 2.2 },
          { type: 'arc', x: 0.62, y: 0.22, color: '#00ffcc', sl: 0.36, sr: 0.36, sw: 0.22, phi: 0.38, th: 0.25, k: 2.7 }
        ]
      }
    },
    {
      id: 'acid_lime',
      name: 'Acid Phosphor',
      scene: {
        blendMode: 'overlay',
        soft: 0.115,
        grain: 0.065,
        grainSize: 1,
        grainType: 'mono',
        density: 1.8,
        seed: 55.3,
        nodes: [
          { type: 'circle', x: 0.12, y: 0.14, color: '#080c08', sl: 0.8, sr: 0.8, st: 0.8, sb: 0.8, k: 2.0 },
          { type: 'circle', x: 0.88, y: 0.86, color: '#0b2915', sl: 0.75, sr: 0.75, st: 0.75, sb: 0.75, k: 2.0 },
          { type: 'circle', x: 0.42, y: 0.56, color: '#00ff66', sl: 0.54, sr: 0.54, st: 0.44, sb: 0.44, th: -0.5, k: 2.4 },
          { type: 'line', x: 0.64, y: 0.36, color: '#d9ff00', sl: 0.36, sr: 0.36, sw: 0.22, th: -0.65, k: 3.0 }
        ]
      }
    },
    {
      id: 'noir_spotlight',
      name: 'Noir Spotlight',
      scene: {
        blendMode: 'linear',
        soft: 0.11,
        grain: 0.075,
        grainSize: 1,
        grainType: 'mono',
        density: 1.9,
        seed: 707.7,
        nodes: [
          { type: 'circle', x: 0.5, y: 0.85, color: '#07080a', sl: 0.95, sr: 0.95, st: 0.95, sb: 0.95, k: 1.8 },
          { type: 'circle', x: 0.14, y: 0.25, color: '#14171c', sl: 0.75, sr: 0.75, st: 0.75, sb: 0.75, k: 2.0 },
          { type: 'circle', x: 0.68, y: 0.26, color: '#e8ecf2', sl: 0.38, sr: 0.38, st: 0.22, sb: 0.78, th: 0.55, k: 2.1 }
        ]
      }
    },
    {
      id: 'ultraviolet',
      name: 'Ultraviolet',
      scene: {
        blendMode: 'oklab',
        soft: 0.12,
        grain: 0.05,
        grainSize: 1,
        grainType: 'multi',
        density: 1.6,
        seed: 414.4,
        nodes: [
          { type: 'circle', x: 0.12, y: 0.85, color: '#0b032d', sl: 0.85, sr: 0.85, st: 0.85, sb: 0.85, k: 1.9 },
          { type: 'circle', x: 0.35, y: 0.35, color: '#5e17eb', sl: 0.65, sr: 0.65, st: 0.65, sb: 0.65, k: 2.1 },
          { type: 'circle', x: 0.78, y: 0.28, color: '#ff2a85', sl: 0.52, sr: 0.52, st: 0.52, sb: 0.52, k: 2.3 },
          { type: 'circle', x: 0.76, y: 0.78, color: '#00bbf9', sl: 0.48, sr: 0.48, st: 0.48, sb: 0.48, k: 2.4 }
        ]
      }
    },
    {
      id: 'pastel_cloud',
      name: 'Pastel Cloud',
      scene: {
        blendMode: 'oklab',
        soft: 0.15,
        grain: 0.025,
        grainSize: 1,
        grainType: 'mono',
        density: 1.2,
        seed: 199.1,
        nodes: [
          { type: 'circle', x: 0.2, y: 0.22, color: '#ffd1ba', sl: 0.68, sr: 0.68, st: 0.68, sb: 0.68, k: 1.9 },
          { type: 'circle', x: 0.8, y: 0.24, color: '#dcd3ff', sl: 0.66, sr: 0.66, st: 0.66, sb: 0.66, k: 1.9 },
          { type: 'circle', x: 0.24, y: 0.80, color: '#bde0fe', sl: 0.68, sr: 0.68, st: 0.68, sb: 0.68, k: 1.9 },
          { type: 'circle', x: 0.78, y: 0.78, color: '#fff3b0', sl: 0.64, sr: 0.64, st: 0.64, sb: 0.64, k: 2.0 }
        ]
      }
    },
    {
      id: 'molten_ember',
      name: 'Molten Ember',
      scene: {
        blendMode: 'lighten',
        soft: 0.115,
        grain: 0.06,
        grainSize: 1,
        grainType: 'mono',
        density: 1.7,
        seed: 832.1,
        nodes: [
          { type: 'circle', x: 0.5, y: 0.5, color: '#0a0707', sl: 1.0, sr: 1.0, st: 1.0, sb: 1.0, k: 1.6 },
          { type: 'circle', x: 0.26, y: 0.72, color: '#d92b04', sl: 0.56, sr: 0.56, st: 0.56, sb: 0.56, k: 2.3 },
          { type: 'arc', x: 0.54, y: 0.52, color: '#ff7700', sl: 0.38, sr: 0.38, sw: 0.24, phi: -0.45, th: 0.4, k: 2.6 },
          { type: 'circle', x: 0.70, y: 0.34, color: '#ffcc33', sl: 0.32, sr: 0.32, st: 0.32, sb: 0.32, k: 2.9 }
        ]
      }
    },
    {
      id: 'forest_mist',
      name: 'Forest Mist',
      scene: {
        blendMode: 'linear',
        soft: 0.135,
        grain: 0.045,
        grainSize: 1,
        grainType: 'mono',
        density: 1.5,
        seed: 350.6,
        nodes: [
          { type: 'circle', x: 0.18, y: 0.84, color: '#0d1f16', sl: 0.82, sr: 0.82, st: 0.82, sb: 0.82, k: 1.9 },
          { type: 'circle', x: 0.78, y: 0.72, color: '#3b6e4c', sl: 0.65, sr: 0.65, st: 0.65, sb: 0.65, k: 2.1 },
          { type: 'circle', x: 0.32, y: 0.30, color: '#9ec5ab', sl: 0.58, sr: 0.58, st: 0.58, sb: 0.58, k: 2.1 },
          { type: 'circle', x: 0.76, y: 0.20, color: '#e8f1f2', sl: 0.52, sr: 0.52, st: 0.52, sb: 0.52, k: 2.3 }
        ]
      }
    },
    {
      id: 'spotify_noir_2025',
      name: 'Spotify Noir 2025',
      scene: {
        blendMode: 'screen',
        soft: 0.11,
        grain: 0.07,
        grainSize: 1,
        grainType: 'multi',
        density: 1.8,
        seed: 420.5,
        nodes: [
          { type: 'circle', x: 0.5, y: 0.5, color: '#000000', sl: 0.95, sr: 0.95, st: 0.95, sb: 0.95, k: 1.6 },
          { type: 'circle', x: 0.22, y: 0.25, color: '#1ed760', sl: 0.62, sr: 0.68, st: 0.52, sb: 0.52, th: 0.4, k: 2.3 },
          { type: 'circle', x: 0.82, y: 0.80, color: '#121212', sl: 0.70, sr: 0.70, st: 0.70, sb: 0.70, k: 1.8 },
          { type: 'circle', x: 0.76, y: 0.32, color: '#ffffff', sl: 0.38, sr: 0.38, st: 0.32, sb: 0.42, th: -0.3, k: 2.6 }
        ]
      }
    },
    {
      id: 'chrome_liquid',
      name: 'Chrome Liquid',
      scene: {
        blendMode: 'oklab',
        soft: 0.09,
        grain: 0.05,
        grainSize: 1,
        grainType: 'mono',
        density: 1.8,
        seed: 712.3,
        nodes: [
          { type: 'circle', x: 0.15, y: 0.85, color: '#0d0e12', sl: 0.85, sr: 0.85, st: 0.85, sb: 0.85, k: 1.9 },
          { type: 'circle', x: 0.85, y: 0.18, color: '#ffffff', sl: 0.55, sr: 0.55, st: 0.55, sb: 0.55, k: 2.5 },
          { type: 'circle', x: 0.45, y: 0.48, color: '#7c8594', sl: 0.60, sr: 0.60, st: 0.60, sb: 0.60, k: 2.1 },
          { type: 'arc', x: 0.62, y: 0.62, color: '#cfd8dc', sl: 0.42, sr: 0.42, sw: 0.22, phi: 0.5, th: 0.8, k: 2.7 }
        ]
      }
    },
    {
      id: 'acid_sun',
      name: 'Acid Sun',
      scene: {
        blendMode: 'screen',
        soft: 0.12,
        grain: 0.065,
        grainSize: 1,
        grainType: 'multi',
        density: 1.7,
        seed: 888.8,
        nodes: [
          { type: 'circle', x: 0.1, y: 0.1, color: '#0a0a0a', sl: 0.9, sr: 0.9, st: 0.9, sb: 0.9, k: 1.8 },
          { type: 'circle', x: 0.35, y: 0.65, color: '#ffd60a', sl: 0.58, sr: 0.58, st: 0.52, sb: 0.52, k: 2.2 },
          { type: 'circle', x: 0.85, y: 0.35, color: '#ff3b00', sl: 0.52, sr: 0.52, st: 0.52, sb: 0.52, k: 2.4 }
        ]
      }
    },
    {
      id: 'monochrome_noir',
      name: 'Monochrome Noir',
      scene: {
        blendMode: 'oklab',
        soft: 0.10,
        grain: 0.04,
        grainSize: 1,
        grainType: 'mono',
        density: 1.6,
        seed: 555.5,
        nodes: [
          { type: 'circle', x: 0.2, y: 0.2, color: '#000000', sl: 0.8, sr: 0.8, st: 0.8, sb: 0.8, k: 1.8 },
          { type: 'circle', x: 0.8, y: 0.8, color: '#ffffff', sl: 0.6, sr: 0.6, st: 0.6, sb: 0.6, k: 2.2 },
          { type: 'circle', x: 0.5, y: 0.5, color: '#2a2a2a', sl: 0.7, sr: 0.7, st: 0.7, sb: 0.7, k: 2.0 }
        ]
      }
    },
    {
      id: 'brutalist_contrast',
      name: 'Swiss Signal',
      scene: {
        blendMode: 'oklab',
        soft: 0.105,
        grain: 0.055,
        grainSize: 1,
        grainType: 'mono',
        density: 1.7,
        seed: 901.9,
        nodes: [
          { type: 'circle', x: 0.15, y: 0.15, color: '#101010', sl: 0.85, sr: 0.85, st: 0.85, sb: 0.85, k: 2.0 },
          { type: 'circle', x: 0.85, y: 0.85, color: '#f2f0eb', sl: 0.75, sr: 0.75, st: 0.75, sb: 0.75, k: 2.1 },
          { type: 'circle', x: 0.52, y: 0.48, color: '#ff3b00', sl: 0.48, sr: 0.48, st: 0.48, sb: 0.48, occ: true, os1: 2, os2: 34, oa: -30 }
        ]
      }
    }
  ];

  const BLEND_MODES = [
    { id: 'oklab', label: 'OKLab' },
    { id: 'screen', label: 'Screen' },
    { id: 'linear', label: 'Linear' },
    { id: 'normal', label: 'Normal' },
    { id: 'overlay', label: 'Overlay' },
    { id: 'softlight', label: 'Soft Light' },
    { id: 'multiply', label: 'Multiply' },
    { id: 'lighten', label: 'Lighten' },
    { id: 'darken', label: 'Darken' }
  ];

  function getPresetScene(presetId, w, h) {
    const found = PRESETS.find((p) => p.id === presetId) || PRESETS[0];
    return cloneScene(found.scene, w, h);
  }

  function randomizeScene(prevScene, w, h) {
    const baseHue = Math.random() * 360;
    const count = 4 + Math.floor(Math.random() * 3);
    const modes = ['oklab', 'screen', 'linear', 'overlay', 'softlight'];
    const blendMode = modes[Math.floor(Math.random() * modes.length)];
    const nodes = [];
    // Anchor dark/base corner + vibrant harmonic nodes
    nodes.push(normalizeNode({
      id: uid(),
      type: 'circle',
      x: 0.1 + Math.random() * 0.25,
      y: 0.7 + Math.random() * 0.22,
      color: hslToHex(baseHue, 0.45, 0.08 + Math.random() * 0.08),
      sl: 0.8, sr: 0.8, st: 0.8, sb: 0.8,
      k: 1.9
    }));
    for (let i = 1; i < count; i++) {
      const roll = Math.random();
      const type = roll < 0.65 ? 'circle' : (roll < 0.86 ? 'arc' : 'line');
      const hue = (baseHue + i * (55 + Math.random() * 45)) % 360;
      const sat = 0.65 + Math.random() * 0.3;
      const lit = 0.42 + Math.random() * 0.34;
      const raw = {
        id: uid(),
        type,
        x: 0.14 + Math.random() * 0.72,
        y: 0.14 + Math.random() * 0.72,
        color: hslToHex(hue, sat, lit),
        th: (Math.random() - 0.5) * Math.PI * 2,
        k: 2.0 + Math.random() * 1.4
      };
      if (type === 'circle') {
        const sp = 0.35 + Math.random() * 0.4;
        raw.sl = raw.sr = sp;
        raw.st = raw.sb = sp * (0.7 + Math.random() * 0.6);
      } else if (type === 'arc') {
        raw.sl = raw.sr = 0.28 + Math.random() * 0.2;
        raw.sw = 0.18 + Math.random() * 0.14;
        raw.phi = (Math.random() < 0.5 ? -1 : 1) * (0.25 + Math.random() * 0.45);
      } else {
        raw.sl = raw.sr = 0.3 + Math.random() * 0.2;
        raw.sw = 0.16 + Math.random() * 0.14;
      }
      nodes.push(normalizeNode(raw));
    }
    return {
      w: w || (prevScene && prevScene.w) || 1080,
      h: h || (prevScene && prevScene.h) || 1080,
      soft: 0.105 + Math.random() * 0.04,
      grain: prevScene ? prevScene.grain : 0.045,
      grainSize: 1,
      grainType: 'multi',
      grainColors: { mono: '#ffffff', duoA: '#ffff00', duoB: '#0000ff' },
      density: 1.5,
      seed: Math.round(Math.random() * 1000 * 10) / 10,
      blendMode,
      adj: { hue: 0, sat: 1, bri: 1, temp: 0 },
      nodes
    };
  }

  // --- 8. Shared Singleton WebGL Surface + Interactive Handle Helper ---
  let _glCanvas = null;
  let _renderer = null;

  function ensureRenderer() {
    if (_renderer && _glCanvas) return { canvas: _glCanvas, renderer: _renderer };
    _glCanvas = document.createElement('canvas');
    _renderer = makeRenderer(_glCanvas, { preserveDrawingBuffer: true });
    return { canvas: _glCanvas, renderer: _renderer };
  }

  function renderSceneToCanvas(scene, width, height) {
    const { canvas, renderer } = ensureRenderer();
    if (!renderer) return null;
    scene.w = width;
    scene.h = height;
    renderer.render(width, height, scene);
    return canvas;
  }

  function armScalePx(n, maxSide) {
    return n.type === 'circle' ? ARM_FRAC * maxSide : maxSide;
  }

  function getNodeArmEndpointsPx(n, w, h) {
    const maxSide = Math.max(w, h);
    const sc = armScalePx(n, maxSide);
    const cx = n.x * w;
    const cy = n.y * h;
    const sides = n.type === 'circle' ? ['l', 'r', 't', 'b'] : (n.type === 'stroke' ? [] : ['l', 'r']);
    const out = {};
    for (const side of sides) {
      const ang = armAngle(n, side);
      const len = Math.max(ARM_MIN, n[SIDE_KEY[side]] * sc);
      out[side] = {
        x: cx + len * Math.cos(ang),
        y: cy + len * Math.sin(ang),
        ang,
        len
      };
    }
    return { cx, cy, sc, maxSide, arms: out };
  }

  function drawHandlesOverlay(ctx, w, h, scene, selectedIdx, zoom) {
    const invZ = 1 / Math.max(0.08, zoom || 1);
    const nodeR = 6.5 * invZ;
    const armR = 4.5 * invZ;
    const lineW = 1.25 * invZ;
    const maxSide = Math.max(w, h);

    ctx.save();
    for (let i = 0; i < scene.nodes.length; i++) {
      const n = scene.nodes[i];
      const isSel = i === selectedIdx;
      const { cx, cy, arms } = getNodeArmEndpointsPx(n, w, h);
      const hiContrast = isLightColor(n.color) ? '#0a0a0a' : '#ffffff';

      if (isSel) {
        // Draw arc curve or stroke spline if applicable
        if (n.type === 'arc') {
          const curves = arcCurves(n, { x: cx, y: cy }, maxSide);
          ctx.save();
          ctx.strokeStyle = 'rgba(255,255,255,0.65)';
          ctx.lineWidth = lineW;
          ctx.setLineDash([4 * invZ, 3 * invZ]);
          for (const g of curves) {
            ctx.beginPath();
            ctx.arc(g.cx, g.cy, g.R, g.angleMid - g.halfSpan, g.angleMid + g.halfSpan);
            ctx.stroke();
          }
          ctx.restore();
        } else if (n.type === 'stroke' && Array.isArray(n.pts) && n.pts.length >= 2) {
          const P = strokeWorld(n, { x: cx, y: cy }, maxSide);
          ctx.save();
          ctx.strokeStyle = 'rgba(255,255,255,0.7)';
          ctx.lineWidth = lineW;
          ctx.setLineDash([4 * invZ, 3 * invZ]);
          ctx.beginPath();
          ctx.moveTo(P[0][0], P[0][1]);
          for (let j = 1; j < P.length; j++) ctx.lineTo(P[j][0], P[j][1]);
          ctx.stroke();
          ctx.restore();
        }

        // Draw arms & spread handles
        for (const side of Object.keys(arms)) {
          const ep = arms[side];
          ctx.save();
          ctx.strokeStyle = 'rgba(0,0,0,0.55)';
          ctx.lineWidth = lineW * 2.1;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(ep.x, ep.y);
          ctx.stroke();

          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = lineW;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(ep.x, ep.y);
          ctx.stroke();

          // Square terminal handle for spread/arm endpoint
          ctx.fillStyle = n.color;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = lineW * 1.2;
          ctx.fillRect(ep.x - armR, ep.y - armR, armR * 2, armR * 2);
          ctx.strokeRect(ep.x - armR, ep.y - armR, armR * 2, armR * 2);
          ctx.restore();
        }
      }

      // Draw center node handle
      ctx.save();
      const r = isSel ? nodeR * 1.2 : nodeR;
      ctx.fillStyle = n.color;
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = lineW * 2.4;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = isSel ? '#ffffff' : 'rgba(255,255,255,0.85)';
      ctx.lineWidth = isSel ? lineW * 1.5 : lineW;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();

      if (n.occ) {
        // Inner square marker indicating occluding cutout node
        const ir = r * 0.42;
        ctx.strokeStyle = hiContrast;
        ctx.lineWidth = lineW;
        ctx.strokeRect(cx - ir, cy - ir, ir * 2, ir * 2);
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function hitTestScene(mx, my, w, h, scene, selectedIdx, zoom) {
    const invZ = 1 / Math.max(0.08, zoom || 1);
    const armHitR = 11 * invZ;
    const nodeHitR = 13 * invZ;

    // 1. Check selected node's arm handles first
    if (selectedIdx >= 0 && selectedIdx < scene.nodes.length) {
      const selNode = scene.nodes[selectedIdx];
      const { arms } = getNodeArmEndpointsPx(selNode, w, h);
      for (const side of Object.keys(arms)) {
        const ep = arms[side];
        if (Math.hypot(mx - ep.x, my - ep.y) <= armHitR) {
          return { kind: 'arm', index: selectedIdx, side };
        }
      }
    }

    // 2. Check node centers top-to-bottom
    for (let i = scene.nodes.length - 1; i >= 0; i--) {
      const n = scene.nodes[i];
      const cx = n.x * w;
      const cy = n.y * h;
      if (Math.hypot(mx - cx, my - cy) <= nodeHitR) {
        return { kind: 'node', index: i };
      }
    }
    return null;
  }

  function applyArmDrag(node, side, mx, my, w, h, symmetric) {
    const maxSide = Math.max(w, h);
    const sc = armScalePx(node, maxSide);
    const cx = node.x * w;
    const cy = node.y * h;
    const dx = mx - cx;
    const dy = my - cy;
    const distPx = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx);
    const newLen = clamp(distPx / Math.max(1, sc), 0.02, 2.5);

    node[SIDE_KEY[side]] = newLen;
    if (symmetric) {
      const opp = OPPOSITE_SIDE[side];
      if (opp && SIDE_KEY[opp] in node) {
        node[SIDE_KEY[opp]] = newLen;
      }
    }

    if (!node.linked) {
      node[ANGLE_KEY[side]] = angle;
      return;
    }

    if (node.type === 'arc') {
      // Dragging an arc arm adjusts bend phi relative to primary axis th
      if (side === 'r') {
        node.phi = clamp(wrapAngle(angle - node.th), -1.48, 1.48);
      } else if (side === 'l') {
        node.phi = clamp(wrapAngle(node.th + Math.PI - angle), -1.48, 1.48);
      }
    } else if (node.type === 'line') {
      node.th = side === 'r' ? angle : wrapAngle(angle - Math.PI);
    } else if (node.type === 'circle') {
      if (side === 'r' || side === 'l') {
        const oldTh = node.th;
        node.th = side === 'r' ? angle : wrapAngle(angle - Math.PI);
        node.th2 = wrapAngle(node.th2 + (node.th - oldTh));
      } else {
        node.th2 = side === 'b' ? angle : wrapAngle(angle - Math.PI);
      }
    }
  }

  function createStrokeNodeFromPoints(rawPointsPx, w, h, color, sw) {
    if (!rawPointsPx || rawPointsPx.length < 2) return null;
    const maxSide = Math.max(w, h);
    const spacing = Math.max(4, maxSide * 0.008);
    const smoothed = smoothStroke(rawPointsPx, spacing);
    const fields = strokeFromPath(smoothed, { w, h, m: maxSide });
    return normalizeNode({
      id: uid(),
      type: 'stroke',
      x: fields.x,
      y: fields.y,
      th: 0,
      pts: fields.pts,
      stops: defaultStops(),
      sw: sw || DEFAULTS.strokeSw,
      k: STROKE_START_K,
      color: color || '#ffffff'
    });
  }


  function scaleNodeSize(node, factor) {
    if (!node || !factor) return;
    const f = Math.max(0.1, Math.min(4.0, factor));
    if (isNum(node.sl)) node.sl = clamp(node.sl * f, 0.05, 3.5);
    if (isNum(node.sr)) node.sr = clamp(node.sr * f, 0.05, 3.5);
    if (isNum(node.st)) node.st = clamp(node.st * f, 0.05, 3.5);
    if (isNum(node.sb)) node.sb = clamp(node.sb * f, 0.05, 3.5);
    if (isNum(node.sw)) node.sw = clamp(node.sw * f, 0.05, 2.5);
  }

  function duplicateNode(scene, nodeIdx) {
    if (!scene || !Array.isArray(scene.nodes)) return -1;
    const orig = scene.nodes[nodeIdx];
    if (!orig) return -1;
    if (scene.nodes.length >= 38) return nodeIdx;
    const dup = JSON.parse(JSON.stringify(orig));
    dup.id = uid();
    dup.x = clamp(dup.x + 0.06, 0.05, 0.95);
    dup.y = clamp(dup.y + 0.06, 0.05, 0.95);
    scene.nodes.push(dup);
    return scene.nodes.length - 1;
  }

  function invertSceneColors(scene) {
    if (!scene || !Array.isArray(scene.nodes)) return;
    for (const n of scene.nodes) {
      if (n.color && n.color.startsWith('#')) {
        const [r, g, b] = hexToRgb(n.color);
        n.color = rgb01ToHex(1 - r, 1 - g, 1 - b);
      }
    }
  }

  const PALETTES = {
    spotify: ['#000000', '#1ed760', '#121212', '#ffffff', '#222222', '#535353'],
    cyber: ['#080512', '#00f0ff', '#ff007f', '#7928ca', '#ffffff', '#140c26'],
    mono: ['#000000', '#ffffff', '#1a1a1a', '#888888', '#dddddd', '#444444'],
    sunset: ['#120404', '#ff4d00', '#ff007f', '#ffd60a', '#ffffff', '#42081f'],
    yellow: ['#0a0a0a', '#ffd60a', '#222222', '#ffffff', '#ff9500', '#161616']
  };

  function applyPalette(scene, palKey) {
    if (!scene || !Array.isArray(scene.nodes)) return;
    const pal = PALETTES[palKey] || PALETTES.spotify;
    scene.nodes.forEach((n, idx) => {
      n.color = pal[idx % pal.length];
    });
  }

  function stepMeshFlow(targetScene, baseScene, time, speed) {
    if (!targetScene || !baseScene || !Array.isArray(baseScene.nodes)) return;
    const spd = speed || 1.0;
    const t = time * spd;
    targetScene.nodes.forEach((n, idx) => {
      const bn = baseScene.nodes[idx];
      if (!bn) return;
      const ph = idx * 1.35;
      const ox = Math.sin(t * 0.8 + ph) * 0.08 + Math.cos(t * 0.5 + ph * 0.7) * 0.03;
      const oy = Math.cos(t * 0.7 + ph) * 0.08 + Math.sin(t * 0.6 + ph * 0.5) * 0.03;
      n.x = clamp(bn.x + ox, -0.1, 1.1);
      n.y = clamp(bn.y + oy, -0.1, 1.1);
      if (isNum(bn.th)) {
        n.th = bn.th + Math.sin(t * 0.9 + ph) * 0.35;
      }
    });
  }

  window.__mmeshyEngine = {
    PRESETS,
    BLEND_MODES,
    NODE_TYPES,
    uid,
    cloneScene,
    getPresetScene,
    randomizeScene,
    normalizeNode,
    createNode: (type, x, y, color, spread) => {
      const n = createNode(type, x, y, color, spread);
      n.id = uid();
      return n;
    },
    convertNodeType,
    toggleLinked,
    flipNode,
    createStrokeNodeFromPoints,
    renderSceneToCanvas,
    drawHandlesOverlay,
    hitTestScene,
    applyArmDrag,
    scaleNodeSize,
    duplicateNode,
    invertSceneColors,
    applyPalette,
    stepMeshFlow,
    PALETTES
  };
})();
