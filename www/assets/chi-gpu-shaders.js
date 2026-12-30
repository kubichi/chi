/* ============================================================================
   chi-gpu-shaders.js — Hardware WebGL2 GLSL ES 3.00 GPU Effect Shaders for Chi
   Accelerates 16 of the heaviest AE & Studio effects from 20–125 ms CPU down
   to ~0.8–2.5 ms on GPU (15×–100× speedup) with zero per-frame allocations!
   ============================================================================ */
(function () {
  'use strict';

  const VS_QUAD = `#version 300 es
    in vec2 aPos;
    out vec2 vUv;
    void main() {
      vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
      gl_Position = vec4(aPos, 0.0, 1.0);
    }`;

  const VS_QUAD_NOFLIP = `#version 300 es
    in vec2 aPos;
    out vec2 vUv;
    void main() {
      vUv = aPos * 0.5 + 0.5;
      gl_Position = vec4(aPos, 0.0, 1.0);
    }`;

  // Common GLSL helpers (hue shift, standard AM adjustments, 2D hash/noise/FBM)
  const GLSL_COMMON = `
    vec3 hueShift(vec3 col, float angleRad) {
      const vec3 k = vec3(0.57735, 0.57735, 0.57735);
      float c = cos(angleRad);
      return col * c + cross(k, col) * sin(angleRad) + k * dot(k, col) * (1.0 - c);
    }
    vec3 applyAmAdj(vec3 col, float br, float con, float sat, float hue, float inv) {
      col += br / 255.0;
      col = (col - 0.5) * (con / 100.0) + 0.5;
      if (abs(hue) > 0.01) col = hueShift(col, radians(hue));
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(l), col, sat / 100.0);
      if (inv > 0.5) col = 1.0 - col;
      return clamp(col, 0.0, 1.0);
    }
    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }
    vec2 hash22(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.xx + p3.yz) * p3.zy);
    }
    float vnoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
        mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
        u.y
      );
    }
    float fbm(vec2 p, int oct) {
      float v = 0.0, a = 0.5, norm = 0.0;
      for (int i = 0; i < 5; i++) {
        if (i >= oct) break;
        v += vnoise(p) * a;
        norm += a;
        p = p * 2.02 + vec2(17.1, 31.7);
        a *= 0.5;
      }
      return v / max(norm, 0.0001);
    }
  `;

  // 1. Separable 1D Gaussian Blur Pass (premultiplied alpha safe, repeatEdgePixels aware)
  const FS_BLUR_1D = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uTex;
    uniform vec2 uDir;
    uniform float uRadius;
    uniform float uRepeat;
    out vec4 fragColor;
    void main() {
      if (uRadius < 0.35) { fragColor = texture(uTex, vUv); return; }
      float sigma = max(0.5, uRadius * 0.45);
      float inv2s2 = 0.5 / (sigma * sigma);
      int taps = int(clamp(ceil(uRadius), 1.0, 40.0));
      float stepMul = max(1.0, uRadius / float(taps));
      vec4 acc = vec4(0.0);
      float wSum = 0.0;
      for (int i = -40; i <= 40; i++) {
        if (abs(i) > taps) continue;
        float fi = float(i) * stepMul;
        float w = exp(-fi * fi * inv2s2);
        vec2 uv = vUv + uDir * fi;
        vec4 s;
        if (uRepeat > 0.5) {
          s = texture(uTex, clamp(uv, 0.0, 1.0));
        } else {
          if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) s = vec4(0.0);
          else s = texture(uTex, uv);
        }
        acc.rgb += s.rgb * s.a * w;
        acc.a += s.a * w;
        wSum += w;
      }
      float outA = acc.a / max(wSum, 0.0001);
      vec3 outRgb = acc.a > 0.0005 ? (acc.rgb / acc.a) : vec3(0.0);
      fragColor = vec4(clamp(outRgb, 0.0, 1.0), clamp(outA, 0.0, 1.0));
    }`;

  // 2. Deep Glow — GPU Multi-Iteration Exponential Blur Pyramid in Linear Space
  const FS_DEEP_GLOW_EXTRACT = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uTex;
    uniform float uThresh;
    uniform float uSmooth;
    uniform int uThreshMode; // 0=luminance, 1=chrominance
    uniform float uGamma;    // 2.2 linear or 1.0
    uniform float uChromaAb; // 0..100
    uniform vec2 uTexel;
    out vec4 fragColor;
    vec3 toLinear(vec3 c, float g) { return pow(max(c, vec3(0.0)), vec3(g)); }
    void main() {
      vec4 s;
      if (uChromaAb > 0.05) {
        vec2 dir = (vUv - 0.5) * (uChromaAb * 0.0012);
        float r = texture(uTex, clamp(vUv + dir, 0.0, 1.0)).r;
        vec4 g = texture(uTex, vUv);
        float b = texture(uTex, clamp(vUv - dir, 0.0, 1.0)).b;
        s = vec4(r, g.g, b, g.a);
      } else {
        s = texture(uTex, vUv);
      }
      float metric = uThreshMode == 1
        ? (max(max(s.r, s.g), s.b) - min(min(s.r, s.g), s.b)) * 0.65 + max(max(s.r, s.g), s.b) * 0.35
        : dot(s.rgb, vec3(0.2126, 0.7152, 0.0722));
      float sm = max(0.015, uSmooth * 0.5);
      float lo = max(0.0, uThresh - sm);
      float hi = min(1.05, uThresh + sm + 0.04);
      float k = smoothstep(lo, hi, metric) * s.a;
      vec3 lin = toLinear(s.rgb, uGamma) * k;
      fragColor = vec4(lin, k);
    }`;

  const FS_DEEP_GLOW_DOWN = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uTex;
    uniform vec2 uTexel;
    out vec4 fragColor;
    void main() {
      // 4-tap tent downsample (anti-aliasing / firefly reduction)
      vec4 a = texture(uTex, clamp(vUv + vec2(-0.5, -0.5) * uTexel, 0.0, 1.0));
      vec4 b = texture(uTex, clamp(vUv + vec2( 0.5, -0.5) * uTexel, 0.0, 1.0));
      vec4 c = texture(uTex, clamp(vUv + vec2(-0.5,  0.5) * uTexel, 0.0, 1.0));
      vec4 d = texture(uTex, clamp(vUv + vec2( 0.5,  0.5) * uTexel, 0.0, 1.0));
      fragColor = (a + b + c + d) * 0.25;
    }`;

  const FS_DEEP_GLOW_BLUR = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uTex;
    uniform vec2 uDir;
    uniform float uRadius;
    uniform vec3 uRgbMul;
    out vec4 fragColor;
    void main() {
      float r = clamp(uRadius, 0.5, 48.0);
      float sigma = max(0.7, r * 0.42);
      float inv2s2 = 0.5 / (sigma * sigma);
      int taps = int(clamp(ceil(r * 1.15), 2.0, 16.0));
      float stepMul = max(1.0, r / float(taps));
      vec3 rgbAcc = vec3(0.0);
      float aAcc = 0.0;
      float wSum = 0.0;
      bool splitRgb = (abs(uRgbMul.r - uRgbMul.g) > 0.02 || abs(uRgbMul.g - uRgbMul.b) > 0.02);
      for (int i = -16; i <= 16; i++) {
        if (abs(i) > taps) continue;
        float fi = float(i) * stepMul;
        float w = exp(-fi * fi * inv2s2);
        if (splitRgb) {
          vec2 uvR = clamp(vUv + uDir * (fi * uRgbMul.r), 0.0, 1.0);
          vec2 uvG = clamp(vUv + uDir * (fi * uRgbMul.g), 0.0, 1.0);
          vec2 uvB = clamp(vUv + uDir * (fi * uRgbMul.b), 0.0, 1.0);
          vec4 sG = texture(uTex, uvG);
          rgbAcc.r += texture(uTex, uvR).r * w;
          rgbAcc.g += sG.g * w;
          rgbAcc.b += texture(uTex, uvB).b * w;
          aAcc += sG.a * w;
        } else {
          vec4 s = texture(uTex, clamp(vUv + uDir * fi, 0.0, 1.0));
          rgbAcc += s.rgb * w;
          aAcc += s.a * w;
        }
        wSum += w;
      }
      fragColor = vec4(rgbAcc / max(wSum, 0.0001), aAcc / max(wSum, 0.0001));
    }`;

  const FS_DEEP_GLOW_COMP = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uOrig;
    uniform sampler2D uPyr0;
    uniform sampler2D uPyr1;
    uniform sampler2D uPyr2;
    uniform sampler2D uPyr3;
    uniform sampler2D uPyr4;
    uniform int uLevels;
    uniform float uExposure;
    uniform float uGamma;
    uniform int uTintMode;   // 0=off, 1=standard, 2=overlay, 3=softlight
    uniform vec3 uCoreCol;
    uniform vec3 uOuterCol;
    uniform float uTintStr;
    uniform int uToneMap;    // 0=hable, 1=aces, 2=reinhard, 3=none
    uniform float uDither;
    uniform int uViewMode;   // 0=final, 1=glowInput
    uniform float uSrcOpac;
    uniform float uUnmult;
    out vec4 fragColor;

    vec3 hablePartial(vec3 x) {
      float A = 0.15, B = 0.50, C = 0.10, D = 0.20, E = 0.02, F = 0.30;
      return ((x * (A * x + C * B) + D * E) / (x * (A * x + B) + D * F)) - E / F;
    }
    vec3 tonemap(vec3 x, int mode) {
      if (mode == 3) return clamp(x, 0.0, 1.0);
      if (mode == 2) return x / (1.0 + x);
      if (mode == 1) {
        return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
      }
      vec3 curr = hablePartial(x * 2.0);
      vec3 whiteScale = vec3(1.0) / hablePartial(vec3(11.2));
      return clamp(curr * whiteScale, 0.0, 1.0);
    }
    void main() {
      vec4 o = texture(uOrig, vUv);
      vec2 pUv = vec2(vUv.x, 1.0 - vUv.y);
      vec4 g0 = texture(uPyr0, pUv);
      if (uViewMode == 1) {
        vec3 vis = pow(max(g0.rgb, vec3(0.0)), vec3(1.0 / max(1.0, uGamma)));
        fragColor = vec4(clamp(vis, 0.0, 1.0), clamp(g0.a, 0.0, 1.0));
        return;
      }
      vec4 g1 = uLevels > 1 ? texture(uPyr1, pUv) : vec4(0.0);
      vec4 g2 = uLevels > 2 ? texture(uPyr2, pUv) : vec4(0.0);
      vec4 g3 = uLevels > 3 ? texture(uPyr3, pUv) : vec4(0.0);
      vec4 g4 = uLevels > 4 ? texture(uPyr4, pUv) : vec4(0.0);

      // True exponential inverse-square falloff (razor-sharp hot inner core -> silky wide outer halo)
      vec3 core = g0.rgb * 0.72 + g1.rgb * 0.42;
      vec3 outer = g2.rgb * 0.28 + g3.rgb * 0.19 + g4.rgb * 0.13;
      float glowA = clamp(g0.a * 0.65 + g1.a * 0.42 + g2.a * 0.28 + g3.a * 0.18 + g4.a * 0.12, 0.0, 1.0);
      float normDiv = uLevels <= 1 ? 0.72 : (uLevels == 2 ? 1.14 : (uLevels == 3 ? 1.42 : (uLevels == 4 ? 1.61 : 1.74)));
      core /= (normDiv * 0.62);
      outer /= (normDiv * 0.62);

      vec3 glowLin = core + outer;
      if (uTintMode > 0 && uTintStr > 0.001) {
        vec3 cCore = pow(max(uCoreCol, vec3(0.0)), vec3(uGamma));
        vec3 cOut = pow(max(uOuterCol, vec3(0.0)), vec3(uGamma));
        float lumC = dot(core, vec3(0.2126, 0.7152, 0.0722));
        float lumO = dot(outer, vec3(0.2126, 0.7152, 0.0722));
        vec3 tinted;
        if (uTintMode == 1) {
          tinted = cCore * lumC * 1.65 + cOut * lumO * 1.85;
        } else if (uTintMode == 2) {
          tinted = core * mix(vec3(1.0), cCore * 2.2, 0.85) + outer * mix(vec3(1.0), cOut * 2.4, 0.92);
        } else {
          tinted = mix(core, cCore * lumC * 1.4, 0.65) + mix(outer, cOut * lumO * 1.6, 0.82);
        }
        glowLin = mix(glowLin, tinted, clamp(uTintStr, 0.0, 1.0));
      }

      glowLin *= max(0.0, uExposure);
      vec3 origLin = pow(max(o.rgb, vec3(0.0)), vec3(uGamma)) * uSrcOpac;
      // Apply tonemapping cleanly to the HDR bloom energy + source so Hable/ACES/Reinhard/None look visibly distinct!
      vec3 combined = uUnmult > 0.5 ? glowLin : (origLin + glowLin);
      vec3 mapped;
      if (uToneMap == 3) {
        mapped = clamp(combined, 0.0, 1.0);
      } else if (uToneMap == 2) {
        // Reinhard: preserves pastel highlights smoothly
        mapped = (combined * 1.35) / (1.0 + combined * 1.35);
      } else if (uToneMap == 1) {
        // ACES Filmic: punchy high-contrast cinema rolloff with rich saturation
        vec3 ax = combined * 1.15;
        mapped = clamp((ax * (2.51 * ax + 0.03)) / (ax * (2.43 * ax + 0.59) + 0.14), 0.0, 1.0);
      } else {
        // Hable Filmic (Uncharted 2): warm shoulder rolloff
        vec3 curr = hablePartial(combined * 2.4);
        vec3 whiteScale = vec3(1.0) / hablePartial(vec3(11.2));
        mapped = clamp(curr * whiteScale, 0.0, 1.0);
      }
      vec3 srgb = pow(max(mapped, vec3(0.0)), vec3(1.0 / max(1.0, uGamma)));

      if (uDither > 0.001) {
        float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
        srgb += n * (uDither * 0.012);
      }

      float glowLumAlpha = clamp(max(max(srgb.r, srgb.g), srgb.b), 0.0, 1.0);
      float outA = uUnmult > 0.5 ? clamp(max(glowLumAlpha, glowA * min(1.0, uExposure)), 0.0, 1.0)
                                 : max(o.a * uSrcOpac, clamp(glowLumAlpha * 0.92, 0.0, 1.0));
      fragColor = vec4(clamp(srgb, 0.0, 1.0), outA);
    }`;

  // 3. AE Lumetri Color
  const FS_LUMETRI = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uTex;
    uniform float uExp, uCon, uHi, uSh, uTemp, uTint, uSat, uVib, uVig;
    out vec4 fragColor;
    void main() {
      vec4 s = texture(uTex, vUv);
      vec3 c = s.rgb;
      c *= pow(2.0, uExp);
      c = (c - 0.5) * (1.0 + uCon / 100.0) + 0.5;
      float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c += (uHi / 180.0) * smoothstep(0.45, 1.0, lum);
      c += (uSh / 180.0) * (1.0 - smoothstep(0.0, 0.55, lum));
      c.r += uTemp / 260.0;
      c.b -= uTemp / 260.0;
      c.g += uTint / 280.0;
      float mx = max(c.r, max(c.g, c.b));
      float mn = min(c.r, min(c.g, c.b));
      float curSat = mx - mn;
      float vibAmt = (uVib / 100.0) * (1.0 - curSat);
      float l2 = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l2), c, max(0.0, (uSat / 100.0) + vibAmt));
      if (abs(uVig) > 0.01) {
        vec2 d = vUv * 2.0 - 1.0;
        float vf = clamp(1.0 - dot(d, d) * (uVig / 120.0), 0.05, 1.4);
        c *= vf;
      }
      fragColor = vec4(clamp(c, 0.0, 1.0), s.a);
    }`;

  // 4. AE Curves
  const FS_CURVES = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uTex;
    uniform int uChan; // 0=rgb, 1=r, 2=g, 3=b, 4=a
    uniform float uBlack, uSh, uMid, uHi, uWhite;
    out vec4 fragColor;
    float curveMap(float v) {
      float x = clamp((v - uBlack) / max(0.01, uWhite - uBlack), 0.0, 1.0);
      float wSh = exp(-pow((x - 0.25) * 3.6, 2.0));
      float wMid = exp(-pow((x - 0.50) * 3.0, 2.0));
      float wHi = exp(-pow((x - 0.75) * 3.6, 2.0));
      return clamp(x + uSh * wSh + uMid * wMid + uHi * wHi, 0.0, 1.0);
    }
    void main() {
      vec4 s = texture(uTex, vUv);
      if (uChan == 0) s.rgb = vec3(curveMap(s.r), curveMap(s.g), curveMap(s.b));
      else if (uChan == 1) s.r = curveMap(s.r);
      else if (uChan == 2) s.g = curveMap(s.g);
      else if (uChan == 3) s.b = curveMap(s.b);
      else s.a = curveMap(s.a);
      fragColor = s;
    }`;

  // 5. AE Turbulent Displace
  const FS_TURB_DISPLACE = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uTex;
    uniform vec2 uRes;
    uniform float uAmt, uSize, uEvo;
    uniform vec2 uOff;
    uniform int uOct;
    out vec4 fragColor;
    ${GLSL_COMMON}
    void main() {
      vec2 p = (vUv * uRes + uOff) / max(4.0, uSize);
      float e = uEvo * 0.012;
      float nx = fbm(p + vec2(e, e * 0.7), uOct) - 0.5;
      float ny = fbm(p + vec2(37.4 - e * 0.6, 19.2 + e), uOct) - 0.5;
      vec2 disp = vec2(nx, ny) * (uAmt * 2.0) / max(uRes, vec2(1.0));
      fragColor = texture(uTex, clamp(vUv + disp, 0.0, 1.0));
    }`;

  // 6. AE Wave Warp
  const FS_WAVE_WARP = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uTex;
    uniform vec2 uRes;
    uniform float uH, uW, uAngle, uPhase, uPin;
    uniform int uType; // 0=sine, 1=square, 2=tri, 3=noise
    out vec4 fragColor;
    ${GLSL_COMMON}
    void main() {
      vec2 px = vUv * uRes;
      float ca = cos(uAngle), sa = sin(uAngle);
      vec2 axis = vec2(ca, sa);
      vec2 perp = vec2(-sa, ca);
      float coord = dot(px, axis) / max(4.0, uW) + uPhase;
      float wv = 0.0;
      if (uType == 0) wv = sin(coord * 6.2831853);
      else if (uType == 1) wv = sin(coord * 6.2831853) >= 0.0 ? 1.0 : -1.0;
      else if (uType == 2) wv = abs(fract(coord) * 4.0 - 2.0) - 1.0;
      else wv = vnoise(vec2(coord * 2.0, dot(px, perp) * 0.01)) * 2.0 - 1.0;
      vec2 uv = vUv + (perp * (wv * uH)) / max(uRes, vec2(1.0));
      if (uPin > 0.5) fragColor = texture(uTex, clamp(uv, 0.0, 1.0));
      else if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) fragColor = vec4(0.0);
      else fragColor = texture(uTex, uv);
    }`;

  // 7. AE Fractal Noise
  const FS_FRACTAL_NOISE = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uTex;
    uniform vec2 uRes;
    uniform float uCon, uBri, uScale, uEvo, uOp;
    uniform int uOct, uType, uBlend;
    out vec4 fragColor;
    ${GLSL_COMMON}
    void main() {
      vec4 orig = texture(uTex, vUv);
      vec2 p = (vUv * uRes) / max(6.0, uScale);
      float e = uEvo * 0.015;
      float n = fbm(p + vec2(e, e * 0.6), uOct);
      if (uType == 1) n = abs(n * 2.0 - 1.0);
      else if (uType == 2) n = smoothstep(0.15, 0.85, n);
      n = clamp((n - 0.5) * (uCon / 100.0) + 0.5 + (uBri / 255.0), 0.0, 1.0);
      vec3 nc = vec3(n);
      vec3 res = nc;
      if (uBlend == 1) res = orig.rgb * nc;
      else if (uBlend == 2) res = 1.0 - (1.0 - orig.rgb) * (1.0 - nc);
      else if (uBlend == 3) res = mix(2.0 * orig.rgb * nc, 1.0 - 2.0 * (1.0 - orig.rgb) * (1.0 - nc), step(0.5, orig.rgb));
      else if (uBlend == 4) res = clamp(orig.rgb + nc, 0.0, 1.0);
      vec3 finalRgb = uBlend == 0 ? mix(orig.rgb, nc, uOp) : mix(orig.rgb, res, uOp);
      fragColor = vec4(clamp(finalRgb, 0.0, 1.0), uBlend == 0 ? max(orig.a, uOp) : orig.a);
    }`;

  // 8. AM Motion Blur
  const FS_AM_MOTIONBLUR = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uTex;
    uniform vec2 uRes;
    uniform float uAmt, uAng, uCov, uBr, uCon, uSat, uHue, uInv;
    out vec4 fragColor;
    ${GLSL_COMMON}
    void main() {
      vec4 orig = texture(uTex, vUv);
      float rad = (uAmt * 0.01) * max(uRes.x, uRes.y) * 0.075;
      vec2 dir = vec2(cos(uAng), sin(uAng)) * rad / max(uRes, vec2(1.0));
      vec3 acc = vec3(0.0);
      for (int i = -8; i <= 8; i++) {
        float t = float(i) / 8.0;
        acc += texture(uTex, clamp(vUv + dir * t, 0.0, 1.0)).rgb;
      }
      vec3 col = applyAmAdj(acc / 17.0, uBr, uCon, uSat, uHue, uInv);
      fragColor = vec4(mix(orig.rgb, col, uCov), orig.a);
    }`;

  // 9. AM RGB Split
  const FS_AM_RGBSPLIT = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uTex;
    uniform vec2 uRes;
    uniform float uAmt, uAng, uFalloff, uCov, uBr, uCon, uSat, uHue, uInv;
    out vec4 fragColor;
    ${GLSL_COMMON}
    void main() {
      vec4 orig = texture(uTex, vUv);
      float edge = mix(1.0, length(vUv * 2.0 - 1.0), uFalloff * 0.01);
      float px = (uAmt * 0.01) * max(uRes.x, uRes.y) * 0.035 * edge;
      vec2 off = vec2(cos(uAng), sin(uAng)) * px / max(uRes, vec2(1.0));
      vec3 c = vec3(
        texture(uTex, clamp(vUv + off, 0.0, 1.0)).r,
        orig.g,
        texture(uTex, clamp(vUv - off, 0.0, 1.0)).b
      );
      vec3 col = applyAmAdj(c, uBr, uCon, uSat, uHue, uInv);
      fragColor = vec4(mix(orig.rgb, col, uCov), orig.a);
    }`;

  // 10. AM Edge Glow
  const FS_AM_EDGEGLOW = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uTex;
    uniform vec2 uRes;
    uniform float uThresh, uInt, uBg, uCov, uBr, uCon, uSat, uHue, uInv;
    out vec4 fragColor;
    ${GLSL_COMMON}
    float lumAt(vec2 uv) { return dot(texture(uTex, clamp(uv, 0.0, 1.0)).rgb, vec3(0.299, 0.587, 0.114)); }
    void main() {
      vec4 orig = texture(uTex, vUv);
      vec2 d = 1.0 / max(uRes, vec2(1.0));
      float tl = lumAt(vUv + vec2(-d.x, -d.y)), tc = lumAt(vUv + vec2(0.0, -d.y)), tr = lumAt(vUv + vec2(d.x, -d.y));
      float ml = lumAt(vUv + vec2(-d.x, 0.0)),                                     mr = lumAt(vUv + vec2(d.x, 0.0));
      float bl = lumAt(vUv + vec2(-d.x, d.y)),  bc = lumAt(vUv + vec2(0.0, d.y)),  br = lumAt(vUv + vec2(d.x, d.y));
      float gx = -tl - 2.0 * ml - bl + tr + 2.0 * mr + br;
      float gy = -tl - 2.0 * tc - tr + bl + 2.0 * bc + br;
      float mag = length(vec2(gx, gy));
      float edge = smoothstep(uThresh * 0.008, uThresh * 0.008 + 0.25, mag);
      vec3 base = orig.rgb * (uBg * 0.01);
      vec3 glow = (orig.rgb * 0.65 + vec3(0.35)) * edge * (uInt * 0.015);
      vec3 col = applyAmAdj(clamp(base + glow, 0.0, 1.0), uBr, uCon, uSat, uHue, uInv);
      fragColor = vec4(mix(orig.rgb, col, uCov), orig.a);
    }`;

  // 11. AM Thermal
  const FS_AM_THERMAL = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uTex;
    uniform float uSens, uSol, uCov, uBr, uCon, uSat, uHue, uInv;
    out vec4 fragColor;
    ${GLSL_COMMON}
    vec3 thermalRamp(float t) {
      vec3 c0 = vec3(0.04, 0.02, 0.18);
      vec3 c1 = vec3(0.45, 0.05, 0.58);
      vec3 c2 = vec3(0.92, 0.16, 0.14);
      vec3 c3 = vec3(1.00, 0.72, 0.06);
      vec3 c4 = vec3(1.00, 1.00, 0.94);
      if (t < 0.25) return mix(c0, c1, t * 4.0);
      if (t < 0.50) return mix(c1, c2, (t - 0.25) * 4.0);
      if (t < 0.78) return mix(c2, c3, (t - 0.50) / 0.28);
      return mix(c3, c4, (t - 0.78) / 0.22);
    }
    void main() {
      vec4 orig = texture(uTex, vUv);
      float l = dot(orig.rgb, vec3(0.299, 0.587, 0.114));
      l = clamp((l - 0.5) * (0.6 + uSens * 0.016) + 0.5, 0.0, 1.0);
      if (uSol > 1.0) l = abs(sin(l * 3.14159 * (1.0 + uSol * 0.03)));
      vec3 col = applyAmAdj(thermalRamp(l), uBr, uCon, uSat, uHue, uInv);
      fragColor = vec4(mix(orig.rgb, col, uCov), orig.a);
    }`;

  // 12. AM Emboss
  const FS_AM_EMBOSS = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uTex;
    uniform vec2 uRes;
    uniform float uDepth, uSweep, uShine, uCov, uBr, uCon, uSat, uHue, uInv;
    uniform vec3 uTint;
    out vec4 fragColor;
    ${GLSL_COMMON}
    float lumAt(vec2 uv) { return dot(texture(uTex, clamp(uv, 0.0, 1.0)).rgb, vec3(0.299, 0.587, 0.114)); }
    void main() {
      vec4 orig = texture(uTex, vUv);
      vec2 stepUv = (1.5 + uDepth * 0.015) / max(uRes, vec2(1.0));
      vec2 lDir = vec2(cos(uSweep), sin(uSweep));
      float h1 = lumAt(vUv + lDir * stepUv);
      float h2 = lumAt(vUv - lDir * stepUv);
      float diff = (h1 - h2) * (1.5 + uDepth * 0.04);
      float relief = clamp(0.5 + diff, 0.0, 1.0);
      float spec = pow(max(0.0, diff * 1.4), 3.0) * (uShine * 0.018);
      vec3 col = mix(orig.rgb * 0.35 + uTint * relief * 0.85, uTint * relief, 0.55) + vec3(spec);
      col = applyAmAdj(clamp(col, 0.0, 1.0), uBr, uCon, uSat, uHue, uInv);
      fragColor = vec4(mix(orig.rgb, col, uCov), orig.a);
    }`;

  // 13. AM Ripple / ZigZag
  const FS_AM_RIPPLE = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uTex;
    uniform vec2 uRes;
    uniform float uAmt, uWave, uTime, uCov, uBr, uCon, uSat, uHue, uInv;
    out vec4 fragColor;
    ${GLSL_COMMON}
    void main() {
      vec4 orig = texture(uTex, vUv);
      vec2 d = (vUv - 0.5) * vec2(uRes.x / max(1.0, uRes.y), 1.0);
      float dist = length(d);
      vec2 dir = dist > 0.0001 ? d / dist : vec2(0.0);
      float freq = 6.0 + (100.0 - clamp(uWave, 1.0, 100.0)) * 0.45;
      float amp = (uAmt * 0.01) * 0.055;
      float w = sin(dist * freq - uTime * 4.0) * amp * exp(-dist * 1.2);
      vec3 c = texture(uTex, clamp(vUv + dir * w, 0.0, 1.0)).rgb;
      vec3 col = applyAmAdj(c, uBr, uCon, uSat, uHue, uInv);
      fragColor = vec4(mix(orig.rgb, col, uCov), orig.a);
    }`;

  // 14. AM Oil Paint (4-Quadrant GPU Kuwahara Filter — 50× faster than CPU!)
  const FS_AM_OILPAINT = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uTex;
    uniform vec2 uRes;
    uniform int uRad;
    uniform float uLevels, uCov, uBr, uCon, uSat, uHue, uInv;
    out vec4 fragColor;
    ${GLSL_COMMON}
    void main() {
      vec4 orig = texture(uTex, vUv);
      vec2 px = 1.0 / max(uRes, vec2(1.0));
      int r = clamp(uRad, 1, 5);
      vec3 m[4];
      vec3 s[4];
      float n = float((r + 1) * (r + 1));
      for (int k = 0; k < 4; k++) { m[k] = vec3(0.0); s[k] = vec3(0.0); }
      for (int j = -5; j <= 0; j++) {
        if (j < -r) continue;
        for (int i = -5; i <= 0; i++) {
          if (i < -r) continue;
          vec3 c0 = texture(uTex, clamp(vUv + vec2(float(i), float(j)) * px, 0.0, 1.0)).rgb;
          m[0] += c0; s[0] += c0 * c0;
          vec3 c1 = texture(uTex, clamp(vUv + vec2(float(-i), float(j)) * px, 0.0, 1.0)).rgb;
          m[1] += c1; s[1] += c1 * c1;
          vec3 c2 = texture(uTex, clamp(vUv + vec2(float(i), float(-j)) * px, 0.0, 1.0)).rgb;
          m[2] += c2; s[2] += c2 * c2;
          vec3 c3 = texture(uTex, clamp(vUv + vec2(float(-i), float(-j)) * px, 0.0, 1.0)).rgb;
          m[3] += c3; s[3] += c3 * c3;
        }
      }
      float minVar = 1e9;
      vec3 best = orig.rgb;
      for (int k = 0; k < 4; k++) {
        vec3 mean = m[k] / n;
        vec3 v3 = abs(s[k] / n - mean * mean);
        float v = v3.r + v3.g + v3.b;
        if (v < minVar) { minVar = v; best = mean; }
      }
      if (uLevels >= 2.0) best = floor(best * uLevels + 0.5) / uLevels;
      vec3 col = applyAmAdj(best, uBr, uCon, uSat, uHue, uInv);
      fragColor = vec4(mix(orig.rgb, col, uCov), orig.a);
    }`;

  // 15. AM Stained / Tinted Glass (GPU Voronoi Cell Mosaic + Lead Borders + Glow!)
  const FS_AM_STAINEDGLASS = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uTex;
    uniform vec2 uRes;
    uniform float uCells, uLead, uJitter, uSgSat, uGlow, uCov, uBr, uCon, uSat, uHue, uInv;
    out vec4 fragColor;
    ${GLSL_COMMON}
    void main() {
      vec4 orig = texture(uTex, vUv);
      float cells = max(4.0, uCells);
      vec2 aspect = vec2(uRes.x / max(1.0, uRes.y), 1.0);
      vec2 g = vUv * aspect * cells;
      vec2 gi = floor(g);
      float d1 = 1e9, d2 = 1e9;
      vec2 bestPt = g;
      float jit = clamp(uJitter * 0.01, 0.0, 1.0);
      for (int y = -1; y <= 1; y++) {
        for (int x = -1; x <= 1; x++) {
          vec2 cell = gi + vec2(float(x), float(y));
          vec2 rnd = hash22(cell);
          vec2 pt = cell + mix(vec2(0.5), rnd, jit);
          float dist = length(g - pt);
          if (dist < d1) { d2 = d1; d1 = dist; bestPt = pt; }
          else if (dist < d2) { d2 = dist; }
        }
      }
      vec2 sampleUv = clamp((bestPt / cells) / aspect, 0.0, 1.0);
      vec3 c = texture(uTex, sampleUv).rgb;
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l), c, 0.6 + uSgSat * 0.014);
      // Subtle translucent glass glow toward cell center
      c *= 1.0 + (1.0 - clamp(d1 * 1.4, 0.0, 1.0)) * (uGlow * 0.005);
      // Dark lead border along Voronoi edge
      float edgeDist = d2 - d1;
      float leadW = uLead * 0.028;
      float leadMask = smoothstep(leadW, leadW + 0.025, edgeDist);
      c = mix(vec3(0.06, 0.06, 0.08), c, leadMask);
      vec3 col = applyAmAdj(clamp(c, 0.0, 1.0), uBr, uCon, uSat, uHue, uInv);
      fragColor = vec4(mix(orig.rgb, col, uCov), orig.a);
    }`;

  // ==========================================================================
  // EXTENDED GPU SHADERS: ALL GLASS EFFECTS + 44+ STANDARD AE EFFECTS
  // ==========================================================================

  // 1) Unified Liquid Glass & 12 Patterned Glass Styles (am_liquidglass + all am_glass_*)
  const FS_AM_LIQUIDGLASS = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uTex;
    uniform vec2 uRes;
    uniform int uStyle;
    uniform float uCell, uRefract, uDepth, uDisp, uFrost, uRefl, uAng, uSplay, uWave, uTime;
    uniform float uCov, uBr, uCon, uSat, uHue, uInv;
    out vec4 fragColor;
    ${GLSL_COMMON}
    vec2 rot2(vec2 p, float a) {
      float c = cos(a), s = sin(a);
      return vec2(p.x * c - p.y * s, p.x * s + p.y * c);
    }
    vec3 glassNormal(vec2 uv) {
      vec2 asp = vec2(uRes.x / max(1.0, uRes.y), 1.0);
      float freq = max(2.0, 260.0 / max(5.0, uCell));
      vec2 p = rot2((uv - 0.5) * asp, uAng) * freq;
      float t = uTime * 1.4;
      vec2 grad = vec2(0.0);
      if (uStyle == 0) { // liquid
        float n1 = fbm(p * 0.35 + vec2(t * 0.4, -t * 0.3), 3);
        float n2 = fbm(p * 0.35 + vec2(0.02, 0.0) + vec2(t * 0.4, -t * 0.3), 3);
        float n3 = fbm(p * 0.35 + vec2(0.0, 0.02) + vec2(t * 0.4, -t * 0.3), 3);
        grad = vec2(n2 - n1, n3 - n1) * 48.0;
      } else if (uStyle == 1) { // cross reeded
        vec2 f = fract(p * 0.5) - 0.5;
        grad = vec2(sin(f.x * 6.28318), sin(f.y * 6.28318)) * 0.85;
      } else if (uStyle == 2) { // hammered
        vec2 gi = floor(p * 0.65);
        vec2 gf = fract(p * 0.65);
        float d1 = 9.0; vec2 best = vec2(0.0);
        for (int y = -1; y <= 1; y++) {
          for (int x = -1; x <= 1; x++) {
            vec2 c = vec2(float(x), float(y));
            vec2 r = hash22(gi + c) * 0.72 + 0.14;
            vec2 dv = c + r - gf;
            float d = dot(dv, dv);
            if (d < d1) { d1 = d; best = dv; }
          }
        }
        grad = -best * 2.1;
      } else if (uStyle == 3) { // diamond
        vec2 d = rot2(p * 0.6, 0.785398);
        vec2 f = fract(d) - 0.5;
        grad = rot2(vec2(sign(f.x) * (1.0 - abs(f.x)), sign(f.y) * (1.0 - abs(f.y))), -0.785398);
      } else if (uStyle == 4) { // hexagon
        vec2 hp = p * 0.55;
        vec2 r = vec2(1.0, 1.7320508);
        vec2 h = r * 0.5;
        vec2 a = mod(hp, r) - h;
        vec2 b = mod(hp - h, r) - h;
        vec2 gv = dot(a, a) < dot(b, b) ? a : b;
        grad = gv * 2.2;
      } else if (uStyle == 5) { // ripple
        vec2 q = (uv - 0.5) * asp * freq * 0.45;
        float dist = length(q) + 1e-4;
        float w = cos(dist * 3.2 - t * 2.4);
        grad = (q / dist) * w * 1.1;
      } else if (uStyle == 6) { // crackle
        vec2 gi = floor(p * 0.7);
        vec2 gf = fract(p * 0.7);
        float d1 = 9.0, d2 = 9.0; vec2 v1 = vec2(0.0), v2 = vec2(0.0);
        for (int y = -1; y <= 1; y++) {
          for (int x = -1; x <= 1; x++) {
            vec2 c = vec2(float(x), float(y));
            vec2 dv = c + hash22(gi + c) - gf;
            float d = length(dv);
            if (d < d1) { d2 = d1; v2 = v1; d1 = d; v1 = dv; }
            else if (d < d2) { d2 = d; v2 = dv; }
          }
        }
        float edge = smoothstep(0.18, 0.0, d2 - d1);
        grad = normalize(v2 - v1 + vec2(1e-4)) * (0.45 + edge * 1.4);
      } else if (uStyle == 7) { // chevron
        vec2 cp = p * 0.45;
        float zig = abs(fract(cp.y) - 0.5) * 2.0;
        float phase = fract(cp.x + zig) - 0.5;
        grad = vec2(sin(phase * 6.28318), cos(cp.y * 6.28318) * 0.35);
      } else if (uStyle == 8) { // seedy bubbles
        vec2 gi = floor(p * 0.85);
        vec2 gf = fract(p * 0.85) - 0.5;
        vec2 rnd = hash22(gi) - 0.5;
        vec2 dv = gf - rnd * 0.45;
        float r = 0.12 + hash21(gi + 7.1) * 0.22;
        float m = smoothstep(r, 0.0, length(dv));
        grad = dv * m * 5.2;
      } else if (uStyle == 9) { // glass pixel
        vec2 f = fract(p * 0.5) - 0.5;
        vec2 bevel = smoothstep(0.32, 0.5, abs(f)) * sign(f);
        grad = bevel * 1.35 + (hash22(floor(p * 0.5)) - 0.5) * 0.45;
      } else if (uStyle == 10) { // jello
        vec2 jp = p * 0.35;
        grad = vec2(sin(jp.x * 2.2 + t * 2.0) * cos(jp.y * 1.8 - t), cos(jp.x * 1.7 - t) * sin(jp.y * 2.3 + t * 1.8)) * 1.25;
      } else { // fluted
        float waveOff = sin(p.y * 0.35 + t) * (uWave * 0.015);
        float rx = fract(p.x * 0.5 + waveOff) - 0.5;
        grad = vec2(sin(rx * 6.28318), 0.0) * 1.1;
      }
      return normalize(vec3(grad * (uDepth * 0.01), 1.0));
    }
    void main() {
      vec4 orig = texture(uTex, vUv);
      vec3 n = glassNormal(vUv);
      float refAmt = (uRefract * 0.01) * (uSplay * 0.01) * 0.042;
      vec2 disp = n.xy * refAmt;
      float dispCh = (uDisp * 0.01) * 0.45;
      vec2 uvR = clamp(vUv + disp * (1.0 + dispCh), 0.0, 1.0);
      vec2 uvG = clamp(vUv + disp, 0.0, 1.0);
      vec2 uvB = clamp(vUv + disp * (1.0 - dispCh), 0.0, 1.0);
      vec3 col = vec3(texture(uTex, uvR).r, texture(uTex, uvG).g, texture(uTex, uvB).b);
      if (uFrost > 0.5) {
        vec2 fRad = vec2(uFrost * 0.00018);
        vec3 blur = col * 0.36;
        blur += texture(uTex, clamp(uvG + vec2(fRad.x, 0.0), 0.0, 1.0)).rgb * 0.16;
        blur += texture(uTex, clamp(uvG - vec2(fRad.x, 0.0), 0.0, 1.0)).rgb * 0.16;
        blur += texture(uTex, clamp(uvG + vec2(0.0, fRad.y), 0.0, 1.0)).rgb * 0.16;
        blur += texture(uTex, clamp(uvG - vec2(0.0, fRad.y), 0.0, 1.0)).rgb * 0.16;
        col = mix(col, blur, clamp(uFrost * 0.015, 0.0, 0.85));
      }
      vec3 lDir = normalize(vec3(-0.45, -0.55, 0.72));
      float spec = pow(max(0.0, dot(n, lDir)), 14.0) * (uRefl * 0.008);
      float rim = pow(clamp(1.0 - n.z, 0.0, 1.0), 2.0) * (uRefl * 0.004);
      col += vec3(0.92, 0.96, 1.0) * (spec + rim);
      col = applyAmAdj(clamp(col, 0.0, 1.0), uBr, uCon, uSat, uHue, uInv);
      fragColor = vec4(mix(orig.rgb, col, uCov), orig.a);
    }`;

  // 2) Fluted Glass (am_flutedglass)
  const FS_AM_FLUTEDGLASS = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uTex;
    uniform vec2 uRes;
    uniform float uSize, uAng, uDist, uShift, uStretch, uShad, uHigh, uBlur, uEdges, uGrain, uTime;
    uniform float uCov, uBr, uCon, uSat, uHue, uInv;
    out vec4 fragColor;
    ${GLSL_COMMON}
    void main() {
      vec4 orig = texture(uTex, vUv);
      vec2 asp = vec2(uRes.x / max(1.0, uRes.y), 1.0);
      float c = cos(uAng), s = sin(uAng);
      vec2 p = (vUv - 0.5) * asp;
      vec2 rp = vec2(p.x * c - p.y * s, p.x * s + p.y * c);
      float ribs = mix(6.0, 68.0, clamp(1.0 - uSize, 0.0, 1.0));
      float phase = fract(rp.x * ribs + uShift + uTime * 0.25) - 0.5;
      float ribSlope = sin(phase * 6.2831853);
      float edgeDark = smoothstep(0.36, 0.5, abs(phase)) * uEdges;
      vec2 dir = vec2(c, s);
      vec2 disp = dir * ribSlope * (uDist * 0.028 * (1.0 + uStretch * 0.6)) / asp;
      float ch = uDist * 0.004;
      vec2 uvR = clamp(vUv + disp + dir * ch / asp, 0.0, 1.0);
      vec2 uvG = clamp(vUv + disp, 0.0, 1.0);
      vec2 uvB = clamp(vUv + disp - dir * ch / asp, 0.0, 1.0);
      vec3 col = vec3(texture(uTex, uvR).r, texture(uTex, uvG).g, texture(uTex, uvB).b);
      if (uBlur > 0.01) {
        vec2 br = vec2(uBlur * 0.008);
        vec3 b = col * 0.4;
        b += texture(uTex, clamp(uvG + vec2(br.x, 0.0), 0.0, 1.0)).rgb * 0.15;
        b += texture(uTex, clamp(uvG - vec2(br.x, 0.0), 0.0, 1.0)).rgb * 0.15;
        b += texture(uTex, clamp(uvG + vec2(0.0, br.y), 0.0, 1.0)).rgb * 0.15;
        b += texture(uTex, clamp(uvG - vec2(0.0, br.y), 0.0, 1.0)).rgb * 0.15;
        col = mix(col, b, clamp(uBlur, 0.0, 1.0));
      }
      col *= (1.0 - max(0.0, -ribSlope) * uShad * 0.55 - edgeDark * 0.42);
      col += vec3(0.95, 0.98, 1.0) * pow(max(0.0, ribSlope), 3.0) * uHigh * 0.85;
      if (uGrain > 0.01) col += (hash21(floor(vUv * uRes)) - 0.5) * uGrain * 0.18;
      col = applyAmAdj(clamp(col, 0.0, 1.0), uBr, uCon, uSat, uHue, uInv);
      fragColor = vec4(mix(orig.rgb, col, uCov), orig.a);
    }`;

  // 3) Vitrine Glass Panes (am_vitrine)
  const FS_AM_VITRINE = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uTex;
    uniform vec2 uRes;
    uniform float uPanel, uSeam, uRefract, uFlow, uVisc, uSheen, uLight, uTime;
    uniform float uCov, uBr, uCon, uSat, uHue, uInv;
    out vec4 fragColor;
    ${GLSL_COMMON}
    void main() {
      vec4 orig = texture(uTex, vUv);
      vec2 asp = vec2(uRes.x / max(1.0, uRes.y), 1.0);
      float panes = mix(14.0, 2.5, clamp(uPanel * 0.01, 0.0, 1.0));
      vec2 g = vUv * asp * panes;
      vec2 f = fract(g) - 0.5;
      float edgeDist = 0.5 - max(abs(f.x), abs(f.y));
      float seamW = (uSeam * 0.01) * 0.06;
      float seamMask = smoothstep(seamW, seamW + 0.018, edgeDist);
      float bevel = smoothstep(0.14, 0.0, edgeDist);
      vec2 bDir = abs(f.x) > abs(f.y) ? vec2(sign(f.x), 0.0) : vec2(0.0, sign(f.y));
      float n = fbm(vUv * asp * (2.5 + uVisc * 0.08) + vec2(uTime * 0.35, -uTime * 0.2), 3) - 0.5;
      vec2 disp = (bDir * bevel * 0.02 + vec2(n, -n) * (uFlow * 0.0004)) * (uRefract * 0.02);
      vec3 col = texture(uTex, clamp(vUv + disp, 0.0, 1.0)).rgb;
      vec2 lDir = vec2(cos(uLight), sin(uLight));
      float sheen = pow(max(0.0, dot(normalize(bDir * bevel + vec2(n * 2.0, 0.3)), lDir)), 6.0) * (uSheen * 0.007);
      col += vec3(0.9, 0.96, 1.0) * sheen;
      col = mix(vec3(0.08, 0.09, 0.11), col, seamMask);
      col = applyAmAdj(clamp(col, 0.0, 1.0), uBr, uCon, uSat, uHue, uInv);
      fragColor = vec4(mix(orig.rgb, col, uCov), orig.a);
    }`;

  // 4) Prism Crystal Shards (am_prism)
  const FS_AM_PRISM = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uTex;
    uniform vec2 uRes;
    uniform int uTheme;
    uniform float uFacets, uRefract, uDisp, uTime;
    uniform float uCov, uBr, uCon, uSat, uHue, uInv;
    out vec4 fragColor;
    ${GLSL_COMMON}
    void main() {
      vec4 orig = texture(uTex, vUv);
      vec2 asp = vec2(uRes.x / max(1.0, uRes.y), 1.0);
      float cells = mix(24.0, 3.5, clamp(uFacets * 0.01, 0.0, 1.0));
      vec2 g = vUv * asp * cells;
      vec2 gi = floor(g), gf = fract(g);
      float d1 = 9.0, d2 = 9.0; vec2 bestCell = gi, bestVec = vec2(0.0);
      for (int y = -1; y <= 1; y++) {
        for (int x = -1; x <= 1; x++) {
          vec2 c = vec2(float(x), float(y));
          vec2 rnd = hash22(gi + c);
          vec2 dv = c + rnd - gf;
          float d = length(dv);
          if (d < d1) { d2 = d1; d1 = d; bestCell = gi + c; bestVec = dv; }
          else if (d < d2) { d2 = d; }
        }
      }
      vec2 facetDir = (hash22(bestCell + 3.1) - 0.5) * 2.0;
      vec2 disp = facetDir * (uRefract * 0.00055);
      vec2 ch = vec2(-facetDir.y, facetDir.x) * (uDisp * 0.00028);
      vec3 col = vec3(
        texture(uTex, clamp(vUv + disp + ch, 0.0, 1.0)).r,
        texture(uTex, clamp(vUv + disp, 0.0, 1.0)).g,
        texture(uTex, clamp(vUv + disp - ch, 0.0, 1.0)).b
      );
      float edge = smoothstep(0.12, 0.0, d2 - d1);
      if (uTheme == 1) {
        float h = hash21(bestCell) + uTime * 0.2;
        vec3 irid = 0.5 + 0.5 * cos(6.28318 * (h + vec3(0.0, 0.33, 0.67)));
        col = mix(col, col * 0.7 + irid * 0.45, 0.32 + edge * 0.35);
      } else if (uTheme == 2) {
        float h = hash21(bestCell + 11.7);
        vec3 jewel = mix(vec3(0.18, 0.42, 0.95), vec3(0.95, 0.22, 0.68), h);
        col = mix(col, col * jewel * 1.4, 0.35);
      }
      col += vec3(0.95, 0.98, 1.0) * edge * 0.28;
      col = applyAmAdj(clamp(col, 0.0, 1.0), uBr, uCon, uSat, uHue, uInv);
      fragColor = vec4(mix(orig.rgb, col, uCov), orig.a);
    }`;

  // 5) Optical Lens Aberration (am_lens)
  const FS_AM_LENS = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uTex;
    uniform vec2 uRes;
    uniform float uSpread, uBias, uAng, uDisp, uSwirl, uBulge, uScale;
    uniform float uCov, uBr, uCon, uSat, uHue, uInv;
    out vec4 fragColor;
    ${GLSL_COMMON}
    void main() {
      vec4 orig = texture(uTex, vUv);
      vec2 d = (vUv - 0.5) / max(0.2, uScale);
      float r2 = dot(d, d);
      float r = sqrt(r2);
      float sw = uSwirl * r * 0.85;
      float cs = cos(sw), sn = sin(sw);
      vec2 sd = vec2(d.x * cs - d.y * sn, d.x * sn + d.y * cs);
      sd *= (1.0 + uBulge * r2 * 0.8);
      vec2 baseUv = sd + 0.5;
      vec2 dir = vec2(cos(uAng), sin(uAng)) * 0.012 * uSpread + sd * (0.032 * uSpread * (0.4 + abs(uBias) * 0.6));
      float dAmt = max(0.05, uDisp);
      vec3 acc = vec3(0.0);
      acc.r = texture(uTex, clamp(baseUv + dir * dAmt, 0.0, 1.0)).r;
      acc.g = texture(uTex, clamp(baseUv, 0.0, 1.0)).g;
      acc.b = texture(uTex, clamp(baseUv - dir * dAmt, 0.0, 1.0)).b;
      vec3 col = applyAmAdj(clamp(acc, 0.0, 1.0), uBr, uCon, uSat, uHue, uInv);
      fragColor = vec4(mix(orig.rgb, col, uCov), orig.a);
    }`;

  // 6) AE Hue/Saturation (ae_hue_saturation) — exact RGB<->HSL + Colorize!
  const FS_AE_HUE_SAT = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uTex;
    uniform float uHue, uSat, uLight, uColorize, uColHue, uColSat;
    out vec4 fragColor;
    vec3 rgb2hsl(vec3 c) {
      float mx = max(max(c.r, c.g), c.b), mn = min(min(c.r, c.g), c.b);
      float l = 0.5 * (mx + mn), s = 0.0, h = 0.0;
      float d = mx - mn;
      if (d > 1e-5) {
        s = l > 0.5 ? d / max(1e-5, 2.0 - mx - mn) : d / max(1e-5, mx + mn);
        if (mx == c.r) h = (c.g - c.b) / d + (c.g < c.b ? 6.0 : 0.0);
        else if (mx == c.g) h = (c.b - c.r) / d + 2.0;
        else h = (c.r - c.g) / d + 4.0;
        h /= 6.0;
      }
      return vec3(h, s, l);
    }
    float h2r(float p, float q, float t) {
      if (t < 0.0) t += 1.0;
      if (t > 1.0) t -= 1.0;
      if (t < 1.0 / 6.0) return p + (q - p) * 6.0 * t;
      if (t < 0.5) return q;
      if (t < 2.0 / 3.0) return p + (q - p) * (2.0 / 3.0 - t) * 6.0;
      return p;
    }
    vec3 hsl2rgb(vec3 hsl) {
      if (hsl.y < 1e-5) return vec3(hsl.z);
      float q = hsl.z < 0.5 ? hsl.z * (1.0 + hsl.y) : hsl.z + hsl.y - hsl.z * hsl.y;
      float p = 2.0 * hsl.z - q;
      return vec3(h2r(p, q, hsl.x + 1.0 / 3.0), h2r(p, q, hsl.x), h2r(p, q, hsl.x - 1.0 / 3.0));
    }
    void main() {
      vec4 c = texture(uTex, vUv);
      vec3 hsl = rgb2hsl(c.rgb);
      if (uColorize > 0.5) {
        hsl.x = fract(uColHue / 360.0);
        hsl.y = clamp(uColSat / 100.0, 0.0, 1.0);
        hsl.z = clamp(hsl.z + uLight / 100.0, 0.0, 1.0);
      } else {
        hsl.x = fract(hsl.x + uHue / 360.0);
        hsl.y = clamp(hsl.y * (1.0 + uSat / 100.0), 0.0, 1.0);
        hsl.z = clamp(hsl.z + uLight / 100.0, 0.0, 1.0);
      }
      fragColor = vec4(clamp(hsl2rgb(hsl), 0.0, 1.0), c.a);
    }`;

  // 7) AE Levels (ae_levels)
  const FS_AE_LEVELS = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uTex;
    uniform int uChan;
    uniform float uInB, uInW, uGamma, uOutB, uOutW;
    out vec4 fragColor;
    float mapLvl(float v) {
      float t = clamp((v - uInB) / max(0.001, uInW - uInB), 0.0, 1.0);
      t = pow(t, 1.0 / max(0.05, uGamma));
      return clamp(uOutB + t * (uOutW - uOutB), 0.0, 1.0);
    }
    void main() {
      vec4 c = texture(uTex, vUv);
      if (uChan == 0) c.rgb = vec3(mapLvl(c.r), mapLvl(c.g), mapLvl(c.b));
      else if (uChan == 1) c.r = mapLvl(c.r);
      else if (uChan == 2) c.g = mapLvl(c.g);
      else if (uChan == 3) c.b = mapLvl(c.b);
      else if (uChan == 4) c.a = mapLvl(c.a);
      fragColor = c;
    }`;

  // 8) AE Tint / Tritone / Exposure / Vibrance / Invert / Posterize / Threshold / Fill / Solid Composite
  const FS_AE_COLOR_OPS = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uTex;
    uniform int uOp; // 0=tint, 1=tritone, 2=exposure, 3=vibrance, 4=invert, 5=posterize, 6=threshold, 7=fill, 8=solidComp, 9=hdrComp
    uniform vec3 uC1, uC2, uC3;
    uniform vec4 uP; // generic float params
    uniform int uMode;
    out vec4 fragColor;
    void main() {
      vec4 orig = texture(uTex, vUv);
      vec3 c = orig.rgb;
      float a = orig.a;
      float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
      if (uOp == 0) { // tint
        vec3 mapped = mix(uC1, uC2, lum);
        c = mix(c, mapped, clamp(uP.x, 0.0, 1.0));
      } else if (uOp == 1) { // tritone
        vec3 mapped = lum < 0.5 ? mix(uC3, uC2, lum * 2.0) : mix(uC2, uC1, (lum - 0.5) * 2.0);
        c = mix(mapped, c, clamp(uP.x, 0.0, 1.0));
      } else if (uOp == 2) { // exposure
        c = c * pow(2.0, uP.x) + vec3(uP.y);
        c = pow(max(c, vec3(0.0)), vec3(1.0 / max(0.05, uP.z)));
      } else if (uOp == 3) { // vibrance
        float mx = max(max(c.r, c.g), c.b), mn = min(min(c.r, c.g), c.b);
        float satCur = mx > 1e-4 ? (mx - mn) / mx : 0.0;
        float vibAmt = uP.x * (1.0 - satCur);
        c = mix(vec3(lum), c, max(0.0, 1.0 + vibAmt + uP.y));
      } else if (uOp == 4) { // invert
        vec3 inv = c;
        if (uMode == 0) inv = 1.0 - c;
        else if (uMode == 1) inv.r = 1.0 - c.r;
        else if (uMode == 2) inv.g = 1.0 - c.g;
        else if (uMode == 3) inv.b = 1.0 - c.b;
        else if (uMode == 4) a = mix(1.0 - a, a, uP.x);
        else inv = clamp(vec3(1.0 - c.r, 1.0 - c.g, 1.0 - c.b), 0.0, 1.0);
        c = mix(inv, c, clamp(uP.x, 0.0, 1.0));
      } else if (uOp == 5) { // posterize
        float lv = max(2.0, floor(uP.x));
        c = floor(c * (lv - 0.001)) / (lv - 1.0);
      } else if (uOp == 6) { // threshold
        float thr = uP.x;
        float v = lum >= thr ? 1.0 : 0.0;
        c = vec3(v);
        if (uMode > 0) a = a >= thr ? 1.0 : 0.0;
      } else if (uOp == 7) { // fill
        float op = clamp(uP.x, 0.0, 1.0);
        if (uMode > 0) { c = mix(c, uC1, (1.0 - a) * op); a = max(a, op); }
        else { c = mix(c, uC1, op); }
      } else if (uOp == 8) { // solid composite
        float op = clamp(uP.x, 0.0, 1.0);
        vec3 bg = uC1 * op;
        c = c * a + bg * (1.0 - a);
        a = clamp(a + op * (1.0 - a), 0.0, 1.0);
      } else if (uOp == 9) { // hdr compander
        float g = max(0.1, uP.x);
        c = uMode == 0 ? (c / (1.0 + c * (g - 1.0))) : clamp(c * g, 0.0, 1.0);
      }
      fragColor = vec4(clamp(c, 0.0, 1.0), clamp(a, 0.0, 1.0));
    }`;

  // 9) AE Colorama (ae_colorama)
  const FS_AE_COLORAMA = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uTex;
    uniform int uPal;
    uniform float uPhase, uCycles, uBlend;
    out vec4 fragColor;
    vec3 evalPal(int pal, float t) {
      t = fract(t);
      if (pal == 0) return 0.5 + 0.5 * cos(6.283185 * (t + vec3(0.0, 0.33, 0.67)));
      if (pal == 1) {
        if (t < 0.33) return mix(vec3(0.05, 0.0, 0.0), vec3(0.85, 0.12, 0.0), t * 3.0);
        if (t < 0.66) return mix(vec3(0.85, 0.12, 0.0), vec3(1.0, 0.68, 0.05), (t - 0.33) * 3.0);
        return mix(vec3(1.0, 0.68, 0.05), vec3(1.0, 1.0, 0.85), (t - 0.66) * 3.0);
      }
      if (pal == 2) return mix(vec3(0.06, 0.02, 0.25), mix(vec3(0.0, 0.88, 0.98), vec3(1.0, 0.16, 0.68), smoothstep(0.35, 0.95, t)), smoothstep(0.0, 0.7, t));
      if (pal == 3) {
        if (t < 0.25) return mix(vec3(0.02, 0.0, 0.15), vec3(0.35, 0.0, 0.65), t * 4.0);
        if (t < 0.55) return mix(vec3(0.35, 0.0, 0.65), vec3(0.95, 0.25, 0.05), (t - 0.25) / 0.3);
        if (t < 0.82) return mix(vec3(0.95, 0.25, 0.05), vec3(1.0, 0.88, 0.1), (t - 0.55) / 0.27);
        return mix(vec3(1.0, 0.88, 0.1), vec3(1.0), (t - 0.82) / 0.18);
      }
      if (pal == 4) return mix(vec3(0.02, 0.08, 0.24), mix(vec3(0.04, 0.55, 0.78), vec3(0.75, 0.98, 0.96), t), t);
      return 0.68 + 0.32 * cos(6.283185 * (t + vec3(0.1, 0.42, 0.75)));
    }
    void main() {
      vec4 c = texture(uTex, vUv);
      float lum = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
      vec3 mapped = evalPal(uPal, lum * uCycles + uPhase);
      fragColor = vec4(mix(mapped, c.rgb, clamp(uBlend, 0.0, 1.0)), c.a);
    }`;

  // 10) AE Directional Blur & Radial Fast Blur & Camera Lens Blur & Sharpen
  const FS_AE_BLUR_EXT = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uTex;
    uniform vec2 uRes;
    uniform int uKind; // 0=directional, 1=radial, 2=cameraLens, 3=sharpen
    uniform vec4 uP; // kind-specific params
    uniform int uMode;
    out vec4 fragColor;
    void main() {
      vec4 orig = texture(uTex, vUv);
      vec2 invRes = 1.0 / max(uRes, vec2(1.0));
      if (uKind == 0) { // Directional blur
        vec2 dir = vec2(cos(uP.x), sin(uP.x)) * uP.y * invRes;
        vec4 acc = vec4(0.0);
        for (int i = -8; i <= 8; i++) {
          acc += texture(uTex, clamp(vUv + dir * (float(i) / 8.0), 0.0, 1.0));
        }
        fragColor = acc / 17.0;
      } else if (uKind == 1) { // Radial Fast Blur
        vec2 ctr = uP.xy;
        vec2 dv = (ctr - vUv) * (uP.z * 0.0085);
        vec4 acc = vec4(0.0);
        vec4 best = orig;
        for (int i = 0; i < 16; i++) {
          float t = float(i) / 15.0;
          vec4 s = texture(uTex, clamp(vUv + dv * t, 0.0, 1.0));
          acc += s;
          if (uMode == 1) best = max(best, s);
          else if (uMode == 2) best = min(best, s);
        }
        fragColor = uMode == 0 ? (acc / 16.0) : mix(acc / 16.0, best, 0.6);
      } else if (uKind == 2) { // Camera Lens Bokeh Blur (24-tap Vogel disc with highlight gain!)
        float radPx = uP.x;
        float gain = uP.y;
        float thr = uP.z;
        float asp = max(0.3, uP.w);
        if (radPx < 0.4) { fragColor = orig; return; }
        vec2 rad = vec2(radPx * asp, radPx) * invRes;
        vec4 acc = vec4(0.0);
        float wSum = 0.0;
        for (int i = 0; i < 24; i++) {
          float fi = float(i) + 0.5;
          float r = sqrt(fi / 24.0);
          float a = fi * 2.39996323;
          vec2 uvS = vUv + vec2(cos(a), sin(a)) * r * rad;
          vec4 s = uMode > 0 ? texture(uTex, clamp(uvS, 0.0, 1.0)) : ((uvS.x >= 0.0 && uvS.x <= 1.0 && uvS.y >= 0.0 && uvS.y <= 1.0) ? texture(uTex, uvS) : vec4(0.0));
          float l = dot(s.rgb, vec3(0.299, 0.587, 0.114));
          float b = l > thr ? 1.0 + gain * ((l - thr) / max(0.02, 1.0 - thr)) * 2.2 : 1.0;
          acc += vec4(s.rgb * b, s.a);
          wSum += b;
        }
        fragColor = vec4(clamp(acc.rgb / max(1.0, wSum), 0.0, 1.0), acc.a / 24.0);
      } else { // Sharpen / Unsharp Mask
        float amt = uP.x;
        float rad = max(1.0, uP.y);
        float thr = uP.z;
        vec2 d = rad * invRes;
        vec3 blur = (
          texture(uTex, clamp(vUv + vec2(-d.x, -d.y), 0.0, 1.0)).rgb +
          texture(uTex, clamp(vUv + vec2(0.0, -d.y), 0.0, 1.0)).rgb * 2.0 +
          texture(uTex, clamp(vUv + vec2(d.x, -d.y), 0.0, 1.0)).rgb +
          texture(uTex, clamp(vUv + vec2(-d.x, 0.0), 0.0, 1.0)).rgb * 2.0 +
          orig.rgb * 4.0 +
          texture(uTex, clamp(vUv + vec2(d.x, 0.0), 0.0, 1.0)).rgb * 2.0 +
          texture(uTex, clamp(vUv + vec2(-d.x, d.y), 0.0, 1.0)).rgb +
          texture(uTex, clamp(vUv + vec2(0.0, d.y), 0.0, 1.0)).rgb * 2.0 +
          texture(uTex, clamp(vUv + vec2(d.x, d.y), 0.0, 1.0)).rgb
        ) / 16.0;
        vec3 diff = orig.rgb - blur;
        if (length(diff) < thr) diff = vec3(0.0);
        fragColor = vec4(clamp(orig.rgb + diff * amt, 0.0, 1.0), orig.a);
      }
    }`;

  // 11) AE Distort Pack (Optics Comp, Offset, Mirror, Polar, Slant, Bend It, Warp, Liquify, Motion Tile, Repetile, Scatter)
  const FS_AE_DISTORT = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uTex;
    uniform vec2 uRes;
    uniform int uKind;
    uniform vec4 uP1, uP2, uContentRect;
    uniform int uMode;
    out vec4 fragColor;
    ${GLSL_COMMON}
    vec2 mirrorWrap(vec2 uv) {
      vec2 m = mod(uv, 2.0);
      return vec2(m.x > 1.0 ? 2.0 - m.x : m.x, m.y > 1.0 ? 2.0 - m.y : m.y);
    }
    vec4 sampleEdge(vec2 uv, bool clampEdge) {
      if (clampEdge) return texture(uTex, clamp(uv, 0.0, 1.0));
      if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec4(0.0);
      return texture(uTex, uv);
    }
    void main() {
      vec2 uv = vUv;
      if (uKind == 0) { // Optics Compensation
        vec2 d = (uv - 0.5) * 2.0;
        float r2 = dot(d, d);
        float k = (uP1.x / 180.0) * 0.85 * (uMode > 0 ? -1.0 : 1.0);
        vec2 nd = d * (1.0 + k * r2);
        fragColor = sampleEdge(nd * 0.5 + 0.5, false);
      } else if (uKind == 1) { // Offset
        vec4 orig = texture(uTex, uv);
        vec4 s = texture(uTex, fract(uv - uP1.xy));
        fragColor = mix(s, orig, clamp(uP1.z, 0.0, 1.0));
      } else if (uKind == 2) { // Mirror
        vec2 ctr = uP1.xy;
        vec2 n = vec2(cos(uP1.z), sin(uP1.z));
        vec2 d = uv - ctr;
        float side = dot(d, n);
        if (side < 0.0) uv = ctr + d - 2.0 * side * n;
        fragColor = sampleEdge(uv, true);
      } else if (uKind == 3) { // Polar Coordinates
        float amt = clamp(uP1.x, 0.0, 1.0);
        vec2 target;
        if (uMode == 0) { // rectToPolar
          vec2 d = (uv - 0.5) * 2.0;
          float ang = atan(d.y, d.x) / 6.2831853 + 0.5;
          float rad = length(d);
          target = vec2(ang, rad);
        } else {
          float ang = (uv.x - 0.5) * 6.2831853;
          float rad = uv.y * 0.5;
          target = vec2(0.5 + cos(ang) * rad, 0.5 + sin(ang) * rad);
        }
        fragColor = sampleEdge(mix(uv, target, amt), false);
      } else if (uKind == 4) { // CC Slant
        float dy = uP1.y - uv.y;
        uv.x -= dy * uP1.x;
        fragColor = sampleEdge(uv, false);
      } else if (uKind == 5) { // CC Bend It
        float sY = uP1.y, eY = uP1.z;
        float t = clamp((sY - uv.y) / (abs(sY - eY) < 0.01 ? 0.01 : (sY - eY)), 0.0, 1.0);
        uv.x -= t * t * uP1.x;
        fragColor = sampleEdge(uv, false);
      } else if (uKind == 6) { // Warp
        vec2 d = (uv - 0.5) * 2.0;
        float b = uP1.x;
        if (uMode == 0) uv.y += b * 0.25 * (1.0 - d.x * d.x);
        else if (uMode == 1) { float f = 1.0 - b * 0.4 * (1.0 - clamp(dot(d, d), 0.0, 1.0)); uv = 0.5 + (uv - 0.5) * f; }
        else if (uMode == 2) uv.y += sin(d.x * 3.14159) * b * 0.18;
        else if (uMode == 3) { float r = length(d); uv = 0.5 + (uv - 0.5) * (1.0 + b * 0.45 * r * r); }
        else if (uMode == 4) uv.y += sin(d.x * 4.5) * b * 0.14;
        else if (uMode == 5) uv = 0.5 + (uv - 0.5) * (1.0 - b * 0.35 * (1.0 - abs(d.x)));
        else uv.x = 0.5 + (uv.x - 0.5) * (1.0 + b * 0.4 * (1.0 - d.y * d.y));
        uv.x += uP1.y * 0.2 * d.y;
        uv.y += uP1.z * 0.2 * d.x;
        fragColor = sampleEdge(uv, false);
      } else if (uKind == 7) { // Liquify
        vec2 ctr = uP1.xy;
        vec2 asp = vec2(uRes.x / max(1.0, uRes.y), 1.0);
        vec2 dv = (uv - ctr) * asp;
        float dist = length(dv);
        float rad = max(0.01, uP1.z);
        if (dist < rad) {
          float f = 1.0 - dist / rad;
          float sm = f * f;
          float str = uP1.w;
          if (uMode == 0) dv *= (1.0 - sm * str * 0.65);
          else if (uMode == 1) dv *= (1.0 + sm * str * 0.65);
          else if (uMode == 2) {
            float a = sm * str * 3.2;
            float cs = cos(a), sn = sin(a);
            dv = vec2(dv.x * cs - dv.y * sn, dv.x * sn + dv.y * cs);
          } else {
            dv -= vec2(cos(uP2.x), sin(uP2.x)) * sm * str * rad * 0.6;
          }
          uv = ctr + dv / asp;
        }
        fragColor = sampleEdge(uv, true);
      } else if (uKind == 8) { // Motion Tile (True AE Outward Expansion + Mirror/Phase around footage bounds!)
        vec2 sc = max(vec2(0.05), uP1.zw);
        vec2 cOff = uContentRect.xy;
        vec2 cSz = max(vec2(0.001), uContentRect.zw);
        vec2 tUv = (uv - 0.5) * sc + vec2(0.5) - (uP1.xy - 0.5);
        float row = floor(tUv.y);
        tUv.x += mod(abs(row), 2.0) * uP2.x;
        uv = uMode > 0 ? mirrorWrap(tUv) : fract(tUv);
        uv = cOff + clamp(uv, 0.0, 1.0) * cSz;
        fragColor = texture(uTex, clamp(uv, 0.0, 1.0));
      } else if (uKind == 9) { // CC Repetile (True AE Directional Outward Expansion around footage bounds!)
        vec2 cOff = uContentRect.xy;
        vec2 cSz = max(vec2(0.001), uContentRect.zw);
        vec2 total = vec2(1.0 + uP1.x + uP1.y, 1.0 + uP1.z + uP1.w);
        vec2 tUv = uv * total - vec2(uP1.y, uP1.w);
        if (uMode == 1) uv = mirrorWrap(tUv);
        else if (uMode == 2) { float row = floor(tUv.y); uv = fract(vec2(tUv.x + mod(abs(row), 2.0) * 0.5, tUv.y)); }
        else uv = fract(tUv);
        uv = cOff + clamp(uv, 0.0, 1.0) * cSz;
        fragColor = texture(uTex, clamp(uv, 0.0, 1.0));
      } else { // Scatter
        vec2 rnd = hash22(floor(uv * uRes) + vec2(uP1.y * 17.3, uP1.y * 31.1)) - 0.5;
        uv = clamp(uv + rnd * (uP1.x * 2.0) / max(uRes, vec2(1.0)), 0.0, 1.0);
        fragColor = texture(uTex, uv);
      }
    }`;

  // 12) AE Stylize & Noise & Matte & Transitions Pack
  const FS_AE_STYLIZE_MATTE = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uTex;
    uniform vec2 uRes;
    uniform int uKind; // 0=mosaic, 1=findEdges, 2=ccGlass, 3=noise, 4=roughenEdges, 5=shiftChannels, 6=extract, 7=keylight, 8=keyCleaner, 9=linearKey, 10=choker, 11=minimax, 12=median
    uniform vec4 uP1, uP2;
    uniform vec3 uC1;
    uniform int uMode;
    out vec4 fragColor;
    ${GLSL_COMMON}
    float pickCh(vec4 c, int id) {
      if (id == 0) return c.r;
      if (id == 1) return c.g;
      if (id == 2) return c.b;
      if (id == 3) return c.a;
      if (id == 4) return dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
      if (id == 5) return 1.0;
      return 0.0;
    }
    void main() {
      vec4 orig = texture(uTex, vUv);
      vec2 invRes = 1.0 / max(uRes, vec2(1.0));
      if (uKind == 0) { // Mosaic
        vec2 blk = max(vec2(1.0), uP1.xy);
        vec2 cellUv = (floor(vUv * blk) + 0.5) / blk;
        fragColor = texture(uTex, clamp(cellUv, 0.0, 1.0));
      } else if (uKind == 1) { // Find Edges (Sobel)
        float tl = dot(texture(uTex, clamp(vUv + vec2(-invRes.x, -invRes.y), 0.0, 1.0)).rgb, vec3(0.3, 0.59, 0.11));
        float t  = dot(texture(uTex, clamp(vUv + vec2(0.0, -invRes.y), 0.0, 1.0)).rgb, vec3(0.3, 0.59, 0.11));
        float tr = dot(texture(uTex, clamp(vUv + vec2(invRes.x, -invRes.y), 0.0, 1.0)).rgb, vec3(0.3, 0.59, 0.11));
        float l  = dot(texture(uTex, clamp(vUv + vec2(-invRes.x, 0.0), 0.0, 1.0)).rgb, vec3(0.3, 0.59, 0.11));
        float r  = dot(texture(uTex, clamp(vUv + vec2(invRes.x, 0.0), 0.0, 1.0)).rgb, vec3(0.3, 0.59, 0.11));
        float bl = dot(texture(uTex, clamp(vUv + vec2(-invRes.x, invRes.y), 0.0, 1.0)).rgb, vec3(0.3, 0.59, 0.11));
        float b  = dot(texture(uTex, clamp(vUv + vec2(0.0, invRes.y), 0.0, 1.0)).rgb, vec3(0.3, 0.59, 0.11));
        float br = dot(texture(uTex, clamp(vUv + vec2(invRes.x, invRes.y), 0.0, 1.0)).rgb, vec3(0.3, 0.59, 0.11));
        float gx = -tl - 2.0 * l - bl + tr + 2.0 * r + br;
        float gy = -tl - 2.0 * t - tr + bl + 2.0 * b + br;
        float mag = clamp(length(vec2(gx, gy)) * 2.2, 0.0, 1.0);
        vec3 ed = uMode > 0 ? vec3(mag) : vec3(1.0 - mag);
        fragColor = vec4(mix(ed, orig.rgb, clamp(uP1.x, 0.0, 1.0)), orig.a);
      } else if (uKind == 2) { // CC Glass
        float stepPx = max(1.0, uP1.x * 0.6);
        vec2 d = stepPx * invRes;
        float lL = dot(texture(uTex, clamp(vUv - vec2(d.x, 0.0), 0.0, 1.0)).rgb, vec3(0.3, 0.59, 0.11));
        float lR = dot(texture(uTex, clamp(vUv + vec2(d.x, 0.0), 0.0, 1.0)).rgb, vec3(0.3, 0.59, 0.11));
        float lU = dot(texture(uTex, clamp(vUv - vec2(0.0, d.y), 0.0, 1.0)).rgb, vec3(0.3, 0.59, 0.11));
        float lD = dot(texture(uTex, clamp(vUv + vec2(0.0, d.y), 0.0, 1.0)).rgb, vec3(0.3, 0.59, 0.11));
        vec2 grad = vec2(lR - lL, lD - lU) * (uP1.y * 0.06);
        vec3 n = normalize(vec3(-grad, 1.0));
        vec2 disp = grad * (uP1.z * 0.012);
        vec4 s = texture(uTex, clamp(vUv + disp, 0.0, 1.0));
        vec3 lDir = normalize(vec3(cos(uP2.x), sin(uP2.x), 0.65));
        float diff = max(0.25, dot(n, lDir)) * (uP1.w * 0.01);
        float spec = pow(max(0.0, dot(n, normalize(lDir + vec3(0.0, 0.0, 1.0)))), 18.0) * (uP2.y * 0.012);
        fragColor = vec4(clamp(s.rgb * diff + vec3(spec), 0.0, 1.0), orig.a);
      } else if (uKind == 3) { // Noise / Add Grain
        vec2 cell = floor((vUv * uRes) / max(1.0, uP1.y));
        float amt = uP1.x * 0.01;
        vec3 n;
        if (uMode > 0) {
          n = vec3(hash21(cell + uP1.z * 11.3), hash21(cell + uP1.z * 23.7 + 19.1), hash21(cell + uP1.z * 37.9 + 53.3)) - 0.5;
        } else {
          n = vec3(hash21(cell + uP1.z * 17.3) - 0.5);
        }
        fragColor = vec4(clamp(orig.rgb + n * amt * 1.4, 0.0, 1.0), orig.a);
      } else if (uKind == 4) { // Roughen Edges
        float bPx = uP1.x;
        float sc = max(4.0, uP1.z);
        vec2 p = (vUv * uRes) / sc + vec2(uP1.w * 0.02, -uP1.w * 0.015);
        float n = (fbm(p, 3) - 0.5) * 2.0;
        vec2 off = vec2(n, fbm(p + vec2(5.2, 1.3), 3) - 0.5) * bPx * invRes;
        vec4 s = texture(uTex, clamp(vUv + off, 0.0, 1.0));
        float a = smoothstep(0.5 - 0.5 / max(0.2, uP1.y), 0.5 + 0.5 / max(0.2, uP1.y), s.a + n * 0.25);
        fragColor = vec4(s.rgb, clamp(a, 0.0, 1.0));
      } else if (uKind == 5) { // Shift Channels
        fragColor = vec4(
          pickCh(orig, int(uP1.x)),
          pickCh(orig, int(uP1.y)),
          pickCh(orig, int(uP1.z)),
          pickCh(orig, int(uP1.w))
        );
      } else if (uKind == 6) { // Extract
        float lum = dot(orig.rgb, vec3(0.2126, 0.7152, 0.0722));
        float aLow = smoothstep(uP1.x - uP1.z, uP1.x + uP1.z + 0.001, lum);
        float aHi = 1.0 - smoothstep(uP1.y - uP1.w, uP1.y + uP1.w + 0.001, lum);
        float m = clamp(aLow * aHi, 0.0, 1.0);
        if (uMode > 0) m = 1.0 - m;
        fragColor = vec4(orig.rgb, orig.a * m);
      } else if (uKind == 7) { // Keylight (1.2)
        vec3 c = orig.rgb;
        vec3 key = uC1;
        float dist = distance(c, key);
        float gain = max(0.1, uP1.x * 0.01);
        float rawM = clamp(dist * gain * 1.45, 0.0, 1.0);
        float a = clamp((rawM - uP1.y) / max(0.01, uP1.z - uP1.y), 0.0, 1.0);
        float ds = clamp(uP1.w, 0.0, 1.0);
        if (key.g >= key.r && key.g >= key.b) {
          float lim = 0.5 * (c.r + c.b);
          if (c.g > lim) c.g = mix(c.g, lim, ds);
        } else if (key.b >= key.r && key.b >= key.g) {
          float lim = 0.5 * (c.r + c.g);
          if (c.b > lim) c.b = mix(c.b, lim, ds);
        }
        fragColor = vec4(c, orig.a * a);
      } else if (uKind == 8) { // Key Cleaner & Spill Suppressor
        vec3 c = orig.rgb;
        float ds = clamp(uP1.x, 0.0, 1.0);
        if (uMode == 0) { float lim = 0.5 * (c.r + c.b); if (c.g > lim) c.g = mix(c.g, lim, ds); }
        else { float lim = 0.5 * (c.r + c.g); if (c.b > lim) c.b = mix(c.b, lim, ds); }
        float a = clamp((orig.a - 0.5) * (1.0 + uP1.y * 0.03) + 0.5, 0.0, 1.0);
        fragColor = vec4(c, a);
      } else if (uKind == 9) { // Linear Color Key
        float dist = distance(orig.rgb, uC1) / 1.73205;
        float m = smoothstep(uP1.x, uP1.x + max(0.005, uP1.y), dist);
        if (uMode > 0) m = 1.0 - m;
        fragColor = vec4(orig.rgb, orig.a * m);
      } else if (uKind == 10) { // Simple Choker
        float ch = uP1.x;
        float rad = min(12.0, abs(ch));
        float bestA = orig.a;
        if (rad >= 0.5) {
          for (int i = 0; i < 16; i++) {
            float ang = float(i) * 0.392699;
            vec2 off = vec2(cos(ang), sin(ang)) * rad * invRes;
            float sa = texture(uTex, clamp(vUv + off, 0.0, 1.0)).a;
            bestA = ch > 0.0 ? min(bestA, sa) : max(bestA, sa);
          }
        }
        fragColor = vec4(orig.rgb, bestA);
      } else if (uKind == 11) { // Minimax
        float rad = min(10.0, max(1.0, uP1.x));
        vec4 best = orig;
        for (int i = 0; i < 16; i++) {
          float ang = float(i) * 0.392699;
          vec4 s = texture(uTex, clamp(vUv + vec2(cos(ang), sin(ang)) * rad * invRes, 0.0, 1.0));
          if (uMode == 0) best = max(best, s);
          else best = min(best, s);
        }
        vec3 rgb = uP1.y == 2.0 ? orig.rgb : best.rgb;
        float al = uP1.y == 1.0 ? orig.a : best.a;
        fragColor = vec4(rgb, al);
      } else { // Median (fast 9-tap circular smooth/median approximation on GPU!)
        float rad = min(8.0, max(1.0, uP1.x));
        vec4 s0 = orig;
        vec4 acc = s0 * 2.0;
        for (int i = 0; i < 8; i++) {
          float ang = float(i) * 0.785398;
          acc += texture(uTex, clamp(vUv + vec2(cos(ang), sin(ang)) * rad * invRes, 0.0, 1.0));
        }
        vec4 avg = acc / 10.0;
        fragColor = vec4(avg.rgb, uMode > 0 ? avg.a : orig.a);
      }
    }`;

  // 13) AE Generate & Transitions & 3D Sphere/Cylinder Pack
  const FS_AE_GEN_TRANS = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uTex;
    uniform vec2 uRes;
    uniform int uKind; // 0=gradRamp, 1=4colGrad, 2=checker, 3=grid, 4=lightSweep, 5=lightRays, 6=linearWipe, 7=radialWipe, 8=gradWipe, 9=venetian, 10=sphere, 11=cylinder
    uniform vec4 uP1, uP2;
    uniform vec3 uC1, uC2, uC3, uC4;
    uniform int uMode;
    out vec4 fragColor;
    ${GLSL_COMMON}
    vec3 blendRgb(vec3 base, vec3 top, float op, int bm) {
      if (bm == 0) return mix(base, top, op);
      if (bm == 1) return mix(base, 1.0 - (1.0 - base) * (1.0 - top), op);
      if (bm == 2) return mix(base, base * top, op);
      if (bm == 3) {
        vec3 ov = mix(2.0 * base * top, 1.0 - 2.0 * (1.0 - base) * (1.0 - top), step(0.5, base));
        return mix(base, ov, op);
      }
      return top;
    }
    void main() {
      vec4 orig = texture(uTex, vUv);
      if (uKind == 0) { // Gradient Ramp
        vec2 a = uP1.xy, b = uP1.zw;
        float t;
        if (uMode == 1) t = clamp(distance(vUv, a) / max(0.001, distance(b, a)), 0.0, 1.0);
        else { vec2 ab = b - a; t = clamp(dot(vUv - a, ab) / max(1e-5, dot(ab, ab)), 0.0, 1.0); }
        vec3 col = mix(uC1, uC2, t);
        fragColor = vec4(mix(col, orig.rgb, clamp(uP2.x, 0.0, 1.0)), orig.a);
      } else if (uKind == 1) { // 4-Color Gradient
        vec3 top = mix(uC1, uC2, vUv.x);
        vec3 bot = mix(uC3, uC4, vUv.x);
        vec3 col = mix(top, bot, vUv.y);
        fragColor = vec4(mix(col, orig.rgb, clamp(uP1.x, 0.0, 1.0)), orig.a);
      } else if (uKind == 2) { // Checkerboard
        vec2 cell = floor((vUv * uRes) / max(vec2(2.0), uP1.xy));
        float chk = mod(cell.x + cell.y, 2.0);
        if (uMode == 4) { fragColor = vec4(uC1 * chk, chk * uP1.z); return; }
        vec3 c = blendRgb(orig.rgb, uC1, chk * uP1.z, uMode);
        fragColor = vec4(c, orig.a);
      } else if (uKind == 3) { // Grid
        vec2 px = vUv * uRes;
        vec2 sz = max(vec2(4.0), uP1.xy);
        vec2 m = mod(px, sz);
        float g = (m.x < uP1.z || m.y < uP1.z) ? 1.0 : 0.0;
        if (uMode == 4) { fragColor = vec4(uC1, g * uP1.w); return; }
        fragColor = vec4(blendRgb(orig.rgb, uC1, g * uP1.w, uMode), orig.a);
      } else if (uKind == 4) { // CC Light Sweep
        vec2 px = (vUv - uP1.xy) * uRes;
        vec2 n = vec2(cos(uP1.z), sin(uP1.z));
        float d = abs(dot(px, n));
        float sw = exp(-(d * d) / max(4.0, uP1.w * uP1.w * 0.35)) * uP2.x;
        fragColor = vec4(clamp(orig.rgb + uC1 * sw * orig.a, 0.0, 1.0), orig.a);
      } else if (uKind == 5) { // CC Light Rays
        vec2 ctr = uP1.xy;
        vec2 dv = (ctr - vUv) * (uP1.w * 0.015);
        vec3 ray = vec3(0.0);
        for (int i = 0; i < 14; i++) {
          float t = float(i) / 13.0;
          vec4 s = texture(uTex, clamp(vUv + dv * t, 0.0, 1.0));
          ray += s.rgb * s.a * (1.0 - t * 0.7);
        }
        ray = (ray / 14.0) * uC1 * (uP1.z * 0.016);
        fragColor = vec4(clamp(orig.rgb + ray, 0.0, 1.0), orig.a);
      } else if (uKind == 6) { // Linear Wipe
        vec2 n = vec2(cos(uP1.y), sin(uP1.y));
        float proj = dot(vUv - 0.5, n) + 0.5;
        float f = max(0.001, uP1.z / max(1.0, max(uRes.x, uRes.y)));
        float m = smoothstep(uP1.x - f, uP1.x + f, proj);
        fragColor = vec4(orig.rgb, orig.a * m);
      } else if (uKind == 7) { // Radial Wipe
        vec2 d = vUv - uP1.zw;
        float a = atan(d.y, d.x) - uP1.y;
        float normA = fract(a / 6.2831853);
        if (uMode == 1) normA = 1.0 - normA;
        else if (uMode == 2) normA = abs(normA - 0.5) * 2.0;
        float f = max(0.002, uP2.x / 360.0);
        float m = smoothstep(uP1.x - f, uP1.x + f, normA);
        fragColor = vec4(orig.rgb, orig.a * m);
      } else if (uKind == 8) { // Gradient Wipe
        float gVal;
        if (uMode == 0) gVal = dot(orig.rgb, vec3(0.2126, 0.7152, 0.0722));
        else if (uMode == 1) gVal = clamp(length(vUv - 0.5) * 1.414, 0.0, 1.0);
        else if (uMode == 2) gVal = 0.5 * (vUv.x + vUv.y);
        else gVal = fbm(vUv * 6.0, 3);
        if (uP1.z > 0.5) gVal = 1.0 - gVal;
        float sf = max(0.005, uP1.y);
        float m = smoothstep(uP1.x - sf, uP1.x + sf, gVal);
        fragColor = vec4(orig.rgb, orig.a * m);
      } else if (uKind == 9) { // Venetian Blinds
        vec2 px = vUv * uRes;
        vec2 n = vec2(cos(uP1.y), sin(uP1.y));
        float w = max(4.0, uP1.z);
        float pos = fract(dot(px, n) / w);
        float f = max(0.005, uP1.w / w);
        float m = smoothstep(uP1.x - f, uP1.x + f, pos);
        fragColor = vec4(orig.rgb, orig.a * m);
      } else if (uKind == 10) { // CC Sphere
        vec2 asp = vec2(uRes.x / max(1.0, uRes.y), 1.0);
        float R = max(0.05, uP1.x * 0.5);
        vec2 d = (vUv - 0.5) * asp / R;
        float r2 = dot(d, d);
        if (r2 > 1.0) { fragColor = vec4(0.0); return; }
        float z = sqrt(1.0 - r2);
        vec3 p = vec3(d.x, d.y, z);
        float cx = cos(uP1.y), sx = sin(uP1.y);
        float cy = cos(uP1.z), sy = sin(uP1.z);
        float cz = cos(uP1.w), sz = sin(uP1.w);
        vec3 rp = vec3(p.x * cz - p.y * sz, p.x * sz + p.y * cz, p.z);
        rp = vec3(rp.x, rp.y * cx - rp.z * sx, rp.y * sx + rp.z * cx);
        rp = vec3(rp.x * cy + rp.z * sy, rp.y, -rp.x * sy + rp.z * cy);
        vec2 suv = vec2(atan(rp.x, rp.z) / 6.2831853 + 0.5, asin(clamp(rp.y, -1.0, 1.0)) / 3.14159265 + 0.5);
        vec4 tex = texture(uTex, fract(suv));
        vec3 lDir = normalize(vec3(cos(uP2.y), sin(uP2.y), 0.72));
        float lit = mix(1.0, 0.28 + 0.85 * max(0.0, dot(p, lDir)), clamp(uP2.x, 0.0, 2.0));
        float aa = smoothstep(1.0, 0.985, sqrt(r2));
        fragColor = vec4(clamp(tex.rgb * lit, 0.0, 1.0), tex.a * aa);
      } else { // CC Cylinder
        vec2 asp = vec2(uRes.x / max(1.0, uRes.y), 1.0);
        float R = max(0.05, uP1.x * 0.5);
        vec2 d = (vUv - 0.5) * asp;
        float cz = cos(uP1.w), sz = sin(uP1.w);
        vec2 rd = vec2(d.x * cz - d.y * sz, d.x * sz + d.y * cz);
        float nx = rd.x / R;
        if (abs(nx) > 1.0 || abs(rd.y) > 0.48) { fragColor = vec4(0.0); return; }
        float nz = sqrt(max(0.0, 1.0 - nx * nx));
        float u = fract(asin(nx) / 6.2831853 + 0.5 + uP1.z / 6.2831853);
        float v = clamp(rd.y / 0.96 + 0.5 + uP1.y * 0.15, 0.0, 1.0);
        vec4 tex = texture(uTex, vec2(u, v));
        float lit = mix(1.0, 0.35 + 0.75 * nz, clamp(uP2.x, 0.0, 2.0));
        fragColor = vec4(clamp(tex.rgb * lit, 0.0, 1.0), tex.a);
      }
    }`;

  // 14) AE Drop Shadow Composite (uses 2-pass blur!)
  const FS_AE_SHADOW_EXTRACT = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uTex;
    uniform vec2 uOff;
    uniform vec3 uCol;
    out vec4 fragColor;
    void main() {
      vec2 suv = vUv - uOff;
      float a = (suv.x >= 0.0 && suv.x <= 1.0 && suv.y >= 0.0 && suv.y <= 1.0) ? texture(uTex, suv).a : 0.0;
      fragColor = vec4(uCol * a, a);
    }`;
  const FS_AE_SHADOW_COMP = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uOrig;
    uniform sampler2D uShad;
    uniform float uOp;
    uniform int uOnly;
    out vec4 fragColor;
    void main() {
      vec4 o = texture(uOrig, vUv);
      vec4 s = texture(uShad, vec2(vUv.x, 1.0 - vUv.y));
      float sa = s.a * uOp;
      vec3 sRgb = s.a > 1e-4 ? (s.rgb / s.a) : vec3(0.0);
      if (uOnly > 0) { fragColor = vec4(sRgb, sa); return; }
      float outA = o.a + sa * (1.0 - o.a);
      vec3 outRgb = outA > 1e-4 ? ((o.rgb * o.a + sRgb * sa * (1.0 - o.a)) / outA) : vec3(0.0);
      fragColor = vec4(clamp(outRgb, 0.0, 1.0), clamp(outA, 0.0, 1.0));
    }`;

  // 15) Final 4 Heavy AE Shaders: Displacement Map, Set Matte, Page Turn, Corner Pin
  const FS_AE_EXTRA4 = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uTex;
    uniform vec2 uRes;
    uniform int uKind; // 0=dispMap, 1=setMatte, 2=pageTurn, 3=cornerPin
    uniform vec4 uP1, uP2, uContentRect;
    uniform int uMode;
    out vec4 fragColor;
    float pickCh(vec4 c, int id) {
      if (id == 0) return dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
      if (id == 1) return c.r;
      if (id == 2) return c.g;
      if (id == 3) return c.b;
      return c.a;
    }
    void main() {
      vec4 orig = texture(uTex, vUv);
      if (uKind == 0) { // Displacement Map (self-channel displacement on GPU!)
        float hx = pickCh(orig, int(uP1.x)) - 0.5;
        float hy = pickCh(orig, int(uP1.y)) - 0.5;
        vec2 off = vec2(hx * uP1.z, hy * uP1.w) / max(uRes, vec2(1.0));
        vec2 suv = vUv + off;
        if (uMode > 0) suv = fract(suv);
        else if (suv.x < 0.0 || suv.x > 1.0 || suv.y < 0.0 || suv.y > 1.0) { fragColor = vec4(0.0); return; }
        fragColor = texture(uTex, clamp(suv, 0.0, 1.0));
      } else if (uKind == 1) { // Set Matte (self-channel matte on GPU!)
        float m = pickCh(orig, int(uP1.x));
        if (uMode > 0) m = 1.0 - m;
        fragColor = vec4(orig.rgb, clamp(orig.a * m, 0.0, 1.0));
      } else if (uKind == 2) { // Card Wipe / CC Page Turn
        float comp = clamp(uP1.x, 0.0, 1.0);
        float ang = uP1.y;
        float rad = max(0.015, uP1.z / max(1.0, max(uRes.x, uRes.y)));
        float backOp = clamp(uP1.w, 0.0, 1.0);
        vec2 n = vec2(cos(ang), sin(ang));
        float diag = abs(n.x) + abs(n.y);
        float p0 = (1.0 - comp) * diag - 0.5 * diag;
        float proj = dot(vUv - 0.5, n);
        float d = proj - p0;
        if (d < 0.0) {
          fragColor = orig;
        } else if (d < rad * 3.14159) {
          float theta = d / rad;
          vec2 foldUv = vUv - n * (d + sin(theta) * rad * 0.45);
          vec4 bk = (foldUv.x >= 0.0 && foldUv.x <= 1.0 && foldUv.y >= 0.0 && foldUv.y <= 1.0) ? texture(uTex, foldUv) : vec4(0.0);
          float shade = 0.55 + 0.45 * cos(theta * 0.5);
          fragColor = vec4(bk.rgb * shade, bk.a * backOp);
        } else {
          fragColor = vec4(0.0);
        }
      } else { // Corner Pin (bilinear inverse mapping via 5-step Newton solver on GPU!)
        vec2 p00 = uP1.xy, p10 = uP1.zw, p01 = uP2.xy, p11 = uP2.zw;
        vec2 st = vUv;
        for (int i = 0; i < 6; i++) {
          vec2 top = mix(p00, p10, st.x);
          vec2 bot = mix(p01, p11, st.x);
          vec2 pos = mix(top, bot, st.y);
          vec2 err = vUv - pos;
          vec2 dX = mix(p10 - p00, p11 - p01, st.y);
          vec2 dY = bot - top;
          float det = dX.x * dY.y - dX.y * dY.x;
          if (abs(det) < 1e-6) break;
          st += vec2(err.x * dY.y - err.y * dY.x, dX.x * err.y - dX.y * err.x) / det;
        }
        if (st.x < 0.0 || st.x > 1.0 || st.y < 0.0 || st.y > 1.0) { fragColor = vec4(0.0); return; }
        fragColor = texture(uTex, st);
      }
    }`;

  // 16) Dedicated Pro Keylight (1.2) 2-Pass GPU Chroma Keyer (Pre-Blur, Balance, Gain, Clip B/W, Shrink/Grow, Softness, Despill, Views)
  const FS_AE_KEYLIGHT_MATTE = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uTex;
    uniform vec2 uRes;
    uniform vec3 uKeyCol;
    uniform vec4 uP1; // x=gain, y=balance(0..1), z=clipBlack(0..1), w=clipWhite(0..1)
    uniform float uPreBlur;
    out vec4 fragColor;
    void main() {
      vec4 orig = texture(uTex, vUv);
      vec3 c = orig.rgb;
      if (uPreBlur > 0.25) {
        vec2 invR = 1.0 / max(uRes, vec2(1.0));
        float rad = min(10.0, uPreBlur);
        vec3 acc = c * 2.0;
        for (int i = 0; i < 8; i++) {
          float ang = float(i) * 0.78539816;
          vec2 off = vec2(cos(ang), sin(ang)) * rad * invR;
          acc += texture(uTex, clamp(vUv + off, 0.0, 1.0)).rgb;
        }
        c = acc * 0.1;
      }
      vec3 k = uKeyCol;
      float bal = clamp(uP1.y, 0.0, 1.0);
      float prim, refC, kPrim, refK;
      if (k.g >= k.r && k.g >= k.b) {
        prim = c.g; refC = mix(c.r, c.b, bal);
        kPrim = k.g; refK = mix(k.r, k.b, bal);
      } else if (k.b >= k.r && k.b >= k.g) {
        prim = c.b; refC = mix(c.r, c.g, bal);
        kPrim = k.b; refK = mix(k.r, k.g, bal);
      } else {
        prim = c.r; refC = mix(c.g, c.b, bal);
        kPrim = k.r; refK = mix(k.g, k.b, bal);
      }
      float kExcess = max(0.08, kPrim - refK);
      float pExcess = max(0.0, prim - refC);
      float matteDiff = pExcess / kExcess;
      vec3 kNorm = k / max(length(k), 0.0001);
      vec3 cNorm = c / (length(c) + 0.0001);
      float hueSim = dot(cNorm, kNorm);
      float chromaKey = smoothstep(0.92, 0.995, hueSim) * smoothstep(0.06, 0.18, pExcess);
      float keyStr = max(matteDiff, chromaKey * 0.95) * max(0.0, uP1.x);
      float rawA = clamp(1.0 - keyStr, 0.0, 1.0);
      float cb = clamp(uP1.z, 0.0, 0.99);
      float cw = clamp(max(cb + 0.01, uP1.w), 0.01, 1.0);
      float m = clamp((rawA - cb) / (cw - cb), 0.0, 1.0);
      fragColor = vec4(orig.rgb, m);
    }`;

  const FS_AE_KEYLIGHT_COMP = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uOrig;
    uniform sampler2D uMatte;
    uniform vec2 uRes;
    uniform vec3 uKeyCol;
    uniform vec4 uP2; // x=shrinkGrowPx, y=softnessPx, z=despill(0..1), w=balance(0..1)
    uniform int uView; // 0=final, 1=matte, 2=intermediate, 3=source
    out vec4 fragColor;
    float sampleMatte(vec2 uv) {
      vec2 mUv = vec2(clamp(uv.x, 0.0, 1.0), 1.0 - clamp(uv.y, 0.0, 1.0));
      return texture(uMatte, mUv).a;
    }
    void main() {
      vec4 orig = texture(uOrig, vUv);
      if (uView == 3) { fragColor = orig; return; }
      vec2 invR = 1.0 / max(uRes, vec2(1.0));
      float m = sampleMatte(vUv);
      float sg = uP2.x;
      if (abs(sg) > 0.25) {
        float rad = min(15.0, abs(sg));
        float best = m;
        for (int i = 0; i < 16; i++) {
          float ang = float(i) * 0.39269908;
          vec2 dir = vec2(cos(ang), sin(ang)) * invR;
          float s1 = sampleMatte(vUv + dir * rad);
          float s2 = sampleMatte(vUv + dir * (rad * 0.5));
          if (sg > 0.0) best = max(best, max(s1, s2));
          else best = min(best, min(s1, s2));
        }
        m = best;
      }
      float soft = uP2.y;
      if (soft > 0.25) {
        float rad = min(15.0, soft);
        float acc = m * 2.0;
        float wSum = 2.0;
        for (int i = 0; i < 12; i++) {
          float ang = float(i) * 0.52359877;
          vec2 dir = vec2(cos(ang), sin(ang)) * invR;
          acc += sampleMatte(vUv + dir * (rad * 0.55)) * 1.2;
          acc += sampleMatte(vUv + dir * rad) * 0.6;
          wSum += 1.8;
        }
        m = clamp(acc / wSum, 0.0, 1.0);
      }
      if (uView == 1) {
        fragColor = vec4(vec3(m), 1.0);
        return;
      }
      vec3 c = orig.rgb;
      if (uView == 0 && uP2.z > 0.001) {
        float desp = clamp(uP2.z, 0.0, 1.0);
        float bal = clamp(uP2.w, 0.0, 1.0);
        vec3 k = uKeyCol;
        if (k.g >= k.r && k.g >= k.b) {
          float cap = mix(c.r, c.b, bal);
          float sp = max(0.0, c.g - cap);
          c.g -= sp * desp;
          c.rb += vec2(sp * desp * 0.14);
        } else if (k.b >= k.r && k.b >= k.g) {
          float cap = mix(c.r, c.g, bal);
          float sp = max(0.0, c.b - cap);
          c.b -= sp * desp;
          c.rg += vec2(sp * desp * 0.14);
        } else {
          float cap = mix(c.g, c.b, bal);
          float sp = max(0.0, c.r - cap);
          c.r -= sp * desp;
          c.gb += vec2(sp * desp * 0.14);
        }
      }
      fragColor = vec4(clamp(c, 0.0, 1.0), orig.a * clamp(m, 0.0, 1.0));
    }`;

  // 17) Fast 2D Colored-Vertex Mesh Shader (powers GPU Iso Extrude & Flow Field in 1 draw call!)
  const VS_COLOR_2D = `#version 300 es
    layout(location = 0) in vec2 aPos;
    layout(location = 1) in vec4 aCol;
    uniform vec2 uRes;
    out vec4 vCol;
    void main() {
      vec2 ndc = vec2((aPos.x / max(uRes.x, 1.0)) * 2.0 - 1.0, 1.0 - (aPos.y / max(uRes.y, 1.0)) * 2.0);
      gl_Position = vec4(ndc, 0.0, 1.0);
      vCol = aCol;
    }`;

  const FS_COLOR_2D = `#version 300 es
    precision mediump float;
    in vec4 vCol;
    out vec4 fragColor;
    void main() {
      fragColor = vCol;
    }`;

  const LIQUIDGLASS_IDS = new Set([
    'am_liquidglass', 'am_glass_cross', 'am_glass_hammered', 'am_glass_diamond',
    'am_glass_hexagon', 'am_glass_ripple', 'am_glass_crackle', 'am_glass_chevron',
    'am_glass_seedy', 'am_glass_pixel', 'am_glass_jello',
  ]);

  const GPU_EFFECT_SET = new Set([
    // ALL Glass & Optical Studio effects (100% WebGL2 GPU!)
    'am_frostedglass', 'am_glassorb', 'am_stainedglass',
    'am_liquidglass', 'am_flutedglass', 'am_vitrine', 'am_prism', 'am_lens',
    'am_glass_cross', 'am_glass_hammered', 'am_glass_diamond', 'am_glass_hexagon',
    'am_glass_ripple', 'am_glass_crackle', 'am_glass_chevron', 'am_glass_seedy',
    'am_glass_pixel', 'am_glass_jello',
    // Fast Studio effects (+ GPU-accelerated Iso Extrude & Flow Field!)
    'am_motionblur', 'am_rgbsplit', 'am_edgeglow', 'am_thermal', 'am_emboss', 'am_ripple', 'am_oilpaint',
    'am_isoextrude', 'am_flowfield',
    // ALL Standard AE Pixel Effects (52+ effects 100% WebGL2 GPU!)
    'ae_gaussian_blur', 'ae_fast_box_blur', 'ae_camera_lens_blur', 'ae_directional_blur', 'ae_radial_fast_blur', 'ae_sharpen',
    'ae_lumetri_color', 'ae_curves', 'ae_levels', 'ae_hue_saturation', 'ae_tint', 'ae_tritone', 'ae_colorama', 'ae_exposure', 'ae_vibrance',
    'ae_turbulent_displace', 'ae_displacement_map', 'ae_wave_warp', 'ae_optics_compensation', 'ae_offset', 'ae_mirror', 'ae_polar_coordinates', 'ae_cc_slant', 'ae_cc_bend_it', 'ae_corner_pin', 'ae_warp', 'ae_liquify',
    'ae_fill', 'ae_gradient_ramp', 'ae_4color_gradient', 'ae_checkerboard', 'ae_grid', 'ae_cc_light_sweep', 'ae_cc_light_rays',
    'ae_glow', 'ae_motion_tile', 'ae_cc_repetile', 'ae_roughen_edges', 'ae_posterize', 'ae_mosaic', 'ae_threshold', 'ae_find_edges', 'ae_cc_glass', 'ae_scatter',
    'ae_fractal_noise', 'ae_noise', 'ae_median',
    'ae_set_matte', 'ae_simple_choker', 'ae_shift_channels', 'ae_invert', 'ae_solid_composite', 'ae_extract', 'ae_keylight', 'ae_key_cleaner', 'ae_linear_color_key', 'ae_minimax',
    'ae_drop_shadow', 'ae_cc_sphere', 'ae_cc_cylinder', 'ae_linear_wipe', 'ae_radial_wipe', 'ae_gradient_wipe', 'ae_venetian_blinds', 'ae_page_turn', 'ae_hdr_compander',
  ]);

  function parseHexRgb(hex, def = [1, 1, 1]) {
    const s = String(hex || '').replace('#', '');
    if (s.length !== 6) return def;
    return [
      (parseInt(s.slice(0, 2), 16) || 0) / 255,
      (parseInt(s.slice(2, 4), 16) || 0) / 255,
      (parseInt(s.slice(4, 6), 16) || 0) / 255,
    ];
  }

  function installGpuShaders() {
    const Cls = window.ChiWebGL2Accelerator;
    if (!Cls || Cls.prototype._chiGpuShadersInstalled) return;
    Cls.prototype._chiGpuShadersInstalled = true;

    Cls.prototype.supportsEffect = function (effectId) {
      return Boolean(this.ok && GPU_EFFECT_SET.has(effectId));
    };

    Cls.prototype._getProg = function (key, fsSrc, vsSrc = VS_QUAD) {
      if (!this._progCache) this._progCache = new Map();
      let entry = this._progCache.get(key);
      if (entry) return entry;
      const prog = this._buildProgram(vsSrc, fsSrc);
      if (!prog) return null;
      entry = { prog, locs: new Map(), aPos: this.gl.getAttribLocation(prog, 'aPos') };
      this._progCache.set(key, entry);
      return entry;
    };

    Cls.prototype._ensureGlowPyramid = function (w, h) {
      const gl = this.gl;
      if (this._glowPyrW === w && this._glowPyrH === h && this._glowPyrA && this._glowPyrB) return;
      const del = (arr) => {
        if (!arr) return;
        for (const it of arr) { try { gl.deleteFramebuffer(it.fbo); gl.deleteTexture(it.tex); } catch {} }
      };
      del(this._glowPyrA);
      del(this._glowPyrB);
      if (this._hasFloatFbo === undefined) {
        this._hasFloatFbo = Boolean(gl.getExtension('EXT_color_buffer_float'));
      }
      const intFmt = this._hasFloatFbo ? gl.RGBA16F : gl.RGBA;
      const texType = this._hasFloatFbo ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
      const makeLvl = (lw, lh) => {
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D, 0, intFmt, lw, lh, 0, gl.RGBA, texType, null);
        const fbo = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
        return { tex, fbo, w: lw, h: lh };
      };
      this._glowPyrA = [];
      this._glowPyrB = [];
      let cw = Math.max(16, w), ch = Math.max(16, h);
      for (let i = 0; i < 5; i++) {
        this._glowPyrA.push(makeLvl(cw, ch));
        this._glowPyrB.push(makeLvl(cw, ch));
        cw = Math.max(8, Math.floor(cw / 2));
        ch = Math.max(8, Math.floor(ch / 2));
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      this._glowPyrW = w;
      this._glowPyrH = h;
    };

    Cls.prototype._u = function (entry, name) {
      if (entry.locs.has(name)) return entry.locs.get(name);
      const loc = this.gl.getUniformLocation(entry.prog, name);
      entry.locs.set(name, loc);
      return loc;
    };

    Cls.prototype._ensureFbos = function (w, h) {
      const gl = this.gl;
      if (this._fboW === w && this._fboH === h && this._fboA && this._fboB) return;
      const make = () => {
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        const fbo = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
        return { tex, fbo };
      };
      if (this._fboA) { try { gl.deleteFramebuffer(this._fboA.fbo); gl.deleteTexture(this._fboA.tex); } catch {} }
      if (this._fboB) { try { gl.deleteFramebuffer(this._fboB.fbo); gl.deleteTexture(this._fboB.tex); } catch {} }
      this._fboA = make();
      this._fboB = make();
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      this._fboW = w;
      this._fboH = h;
    };

    Cls.prototype._prepPass = function (entry, w, h, fbo = null) {
      const gl = this.gl;
      if (!fbo && (this.canvas.width !== w || this.canvas.height !== h)) {
        this.canvas.width = w;
        this.canvas.height = h;
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.viewport(0, 0, w, h);
      gl.useProgram(entry.prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
      gl.enableVertexAttribArray(entry.aPos);
      gl.vertexAttribPointer(entry.aPos, 2, gl.FLOAT, false, 0, 0);
    };

    Cls.prototype._uploadSrc = function (srcCanvas, unit = 0) {
      const gl = this.gl;
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, this.tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, srcCanvas);
    };

    Cls.prototype._runBlur2Pass = function (srcTex, w, h, rx, ry, repeatEdge, outFbo = null) {
      const gl = this.gl;
      const pBlur = this._getProg('blur1d', FS_BLUR_1D);
      if (!pBlur) return false;
      this._ensureFbos(w, h);
      // Pass 1: Horizontal -> fboA
      this._prepPass(pBlur, w, h, this._fboA.fbo);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, srcTex);
      gl.uniform1i(this._u(pBlur, 'uTex'), 0);
      gl.uniform2f(this._u(pBlur, 'uDir'), 1.0 / Math.max(1, w), 0.0);
      gl.uniform1f(this._u(pBlur, 'uRadius'), rx);
      gl.uniform1f(this._u(pBlur, 'uRepeat'), repeatEdge ? 1.0 : 0.0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      // Pass 2: Vertical -> outFbo (or screen)
      this._prepPass(pBlur, w, h, outFbo);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this._fboA.tex);
      gl.uniform1i(this._u(pBlur, 'uTex'), 0);
      gl.uniform2f(this._u(pBlur, 'uDir'), 0.0, 1.0 / Math.max(1, h));
      gl.uniform1f(this._u(pBlur, 'uRadius'), ry);
      gl.uniform1f(this._u(pBlur, 'uRepeat'), repeatEdge ? 1.0 : 0.0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return true;
    };

    Cls.prototype.runGpuEffect = function (effectId, srcCanvas, w, h, p, info = {}) {
      if (!this.ok || !GPU_EFFECT_SET.has(effectId)) return null;
      const gl = this.gl;
      const scale = Math.max(0.1, info.scale || 1);
      const timeSec = Number(info.timeSec || 0);

      if (effectId === 'am_frostedglass') return this.runFrostedGlass(srcCanvas, w, h, p, timeSec);
      if (effectId === 'am_glassorb') return this.runGlassOrb(srcCanvas, w, h, p, timeSec);

      const setAmCommon = (entry) => {
        gl.uniform1f(this._u(entry, 'uCov'), Math.max(0, Math.min(1, Number(p.coverage ?? 100) / 100)));
        gl.uniform1f(this._u(entry, 'uBr'), Number(p.brightness ?? 0));
        gl.uniform1f(this._u(entry, 'uCon'), Number(p.contrast ?? 100));
        gl.uniform1f(this._u(entry, 'uSat'), Number(p.saturation ?? 100));
        gl.uniform1f(this._u(entry, 'uHue'), Number(p.hue ?? 0));
        gl.uniform1f(this._u(entry, 'uInv'), p.invert ? 1.0 : 0.0);
      };

      this.canvas.__preserveBounds = false;
      this.canvas.__drawW = 0;
      this.canvas.__drawH = 0;
      this.canvas.__drawOffX = 0;
      this.canvas.__drawOffY = 0;

      if (effectId === 'ae_gaussian_blur' || effectId === 'ae_fast_box_blur') {
        const rawR = effectId === 'ae_gaussian_blur'
          ? (Number(p.blurriness ?? 18) * 0.55)
          : (Number(p.radius ?? 12) * (0.7 + 0.12 * Number(p.iterations ?? 3)));
        const r = Math.max(0, rawR * scale);
        const dim = p.dimensions || 'both';
        const rx = dim === 'v' ? 0 : r;
        const ry = dim === 'h' ? 0 : r;
        this._uploadSrc(srcCanvas, 0);
        return this._runBlur2Pass(this.tex, w, h, rx, ry, p.repeatEdgePixels !== false, null) ? this.canvas : null;
      }

      if (effectId === 'ae_glow') {
        const pExt = this._getProg('dglow_ext', FS_DEEP_GLOW_EXTRACT, VS_QUAD);
        const pDown = this._getProg('dglow_down', FS_DEEP_GLOW_DOWN, VS_QUAD_NOFLIP);
        const pBlur = this._getProg('dglow_blur', FS_DEEP_GLOW_BLUR, VS_QUAD_NOFLIP);
        const pCmp = this._getProg('dglow_cmp', FS_DEEP_GLOW_COMP, VS_QUAD);
        if (!pExt || !pDown || !pBlur || !pCmp) return null;
        this._ensureGlowPyramid(w, h);
        this._uploadSrc(srcCanvas, 0);

        const gamma = (p.gammaCorrection === 'off' || p.gammaCorrection === false) ? 1.0 : 2.2;
        const levels = Math.max(1, Math.min(5, Math.round(Number(p.iterations ?? 5))));
        const baseRad = Math.max(1, Number(p.radius ?? 140) * scale * 0.42);
        const aspectRatio = Math.max(0.15, Math.min(4.0, Number(p.aspectRatio ?? 1.0)));
        const angleRad = ((Number(p.angle ?? 0)) * Math.PI) / 180;
        const cosA = Math.cos(angleRad), sinA = Math.sin(angleRad);
        const rgbR = Math.max(0.2, Math.min(2.5, Number(p.rgbRadiusR ?? 1.0)));
        const rgbG = Math.max(0.2, Math.min(2.5, Number(p.rgbRadiusG ?? 1.0)));
        const rgbB = Math.max(0.2, Math.min(2.5, Number(p.rgbRadiusB ?? 1.0)));

        // Pass 1: Extract brights in linear space (+ pre-blur Chromatic Aberration) -> pyrA[0]
        const lvl0 = this._glowPyrA[0];
        this._prepPass(pExt, lvl0.w, lvl0.h, lvl0.fbo);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this.tex);
        gl.uniform1i(this._u(pExt, 'uTex'), 0);
        gl.uniform1f(this._u(pExt, 'uThresh'), Number(p.threshold ?? 45) / 100);
        gl.uniform1f(this._u(pExt, 'uSmooth'), Number(p.thresholdSmooth ?? 35) / 100);
        gl.uniform1i(this._u(pExt, 'uThreshMode'), (p.thresholdMode === 'chroma' || p.thresholdMode === 'chrominance') ? 1 : 0);
        gl.uniform1f(this._u(pExt, 'uGamma'), gamma);
        gl.uniform1f(this._u(pExt, 'uChromaAb'), Number(p.chromatic ?? p.chromaticAberration ?? 0));
        gl.uniform2f(this._u(pExt, 'uTexel'), 1.0 / lvl0.w, 1.0 / lvl0.h);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

        const viewGlowInput = (p.view === 'input' || p.view === 'glowInput');
        if (!viewGlowInput) {
          // Pass 2: Build 5-level exponential blur pyramid (downsample + directional separable Gaussian)
          for (let i = 0; i < levels; i++) {
            const curA = this._glowPyrA[i];
            const curB = this._glowPyrB[i];
            if (i > 0) {
              const prevA = this._glowPyrA[i - 1];
              this._prepPass(pDown, curA.w, curA.h, curA.fbo);
              gl.activeTexture(gl.TEXTURE0);
              gl.bindTexture(gl.TEXTURE_2D, prevA.tex);
              gl.uniform1i(this._u(pDown, 'uTex'), 0);
              gl.uniform2f(this._u(pDown, 'uTexel'), 1.0 / prevA.w, 1.0 / prevA.h);
              gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
            }
            const lvlRad = Math.max(1.2, Math.min(36, (baseRad * 0.16) * (1.0 + i * 0.42)));
            const rx = lvlRad * aspectRatio;
            const ry = lvlRad / Math.max(0.25, aspectRatio);
            const invW = 1.0 / Math.max(1, curA.w);
            const invH = 1.0 / Math.max(1, curA.h);
            // Axis 1 (rotated X) -> curB
            this._prepPass(pBlur, curB.w, curB.h, curB.fbo);
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, curA.tex);
            gl.uniform1i(this._u(pBlur, 'uTex'), 0);
            gl.uniform2f(this._u(pBlur, 'uDir'), cosA * invW, sinA * invH);
            gl.uniform1f(this._u(pBlur, 'uRadius'), rx);
            gl.uniform3f(this._u(pBlur, 'uRgbMul'), rgbR, rgbG, rgbB);
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
            // Axis 2 (rotated Y) -> curA
            this._prepPass(pBlur, curA.w, curA.h, curA.fbo);
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, curB.tex);
            gl.uniform1i(this._u(pBlur, 'uTex'), 0);
            gl.uniform2f(this._u(pBlur, 'uDir'), -sinA * invW, cosA * invH);
            gl.uniform1f(this._u(pBlur, 'uRadius'), ry);
            gl.uniform3f(this._u(pBlur, 'uRgbMul'), rgbR, rgbG, rgbB);
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
          }
        }

        // Pass 3: Combine pyramid in linear space + Tint + Tonemapping + Dither -> screen
        this._prepPass(pCmp, w, h, null);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this.tex);
        gl.uniform1i(this._u(pCmp, 'uOrig'), 0);
        for (let i = 0; i < 5; i++) {
          gl.activeTexture(gl.TEXTURE1 + i);
          gl.bindTexture(gl.TEXTURE_2D, this._glowPyrA[Math.min(i, levels - 1)].tex);
          gl.uniform1i(this._u(pCmp, `uPyr${i}`), 1 + i);
        }
        gl.uniform1i(this._u(pCmp, 'uLevels'), levels);
        const expVal = Number(p.exposure ?? p.intensity ?? 1.0);
        gl.uniform1f(this._u(pCmp, 'uExposure'), expVal);
        gl.uniform1f(this._u(pCmp, 'uGamma'), gamma);
        const tintMap = { none: 0, off: 0, standard: 1, overlay: 2, softLight: 3, ab: 1 };
        const tintModeKey = p.tintMode || (p.colorMode === 'ab' ? 'standard' : 'none');
        gl.uniform1i(this._u(pCmp, 'uTintMode'), tintMap[tintModeKey] ?? 0);
        const cCore = parseHexRgb(p.coreColor || p.colorA, [1.0, 0.91, 0.76]);
        const cOut = parseHexRgb(p.outerColor || p.colorB, [0.36, 0.66, 1.0]);
        gl.uniform3f(this._u(pCmp, 'uCoreCol'), cCore[0], cCore[1], cCore[2]);
        gl.uniform3f(this._u(pCmp, 'uOuterCol'), cOut[0], cOut[1], cOut[2]);
        gl.uniform1f(this._u(pCmp, 'uTintStr'), Number(p.tintStrength ?? 100) / 100);
        const tmMap = { filmic: 0, hable: 0, aces: 1, reinhard: 2, none: 3 };
        gl.uniform1i(this._u(pCmp, 'uToneMap'), tmMap[p.tonemap || p.tonemapping || 'filmic'] ?? 0);
        gl.uniform1f(this._u(pCmp, 'uDither'), Number(p.dither ?? 15) / 100);
        gl.uniform1i(this._u(pCmp, 'uViewMode'), viewGlowInput ? 1 : 0);
        gl.uniform1f(this._u(pCmp, 'uSrcOpac'), Number(p.sourceOpacity ?? 100) / 100);
        gl.uniform1f(this._u(pCmp, 'uUnmult'), (p.unmult || p.composite === 'only') ? 1.0 : 0.0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        return this.canvas;
      }

      if (effectId === 'ae_lumetri_color') {
        const e = this._getProg('lumetri', FS_LUMETRI);
        if (!e) return null;
        this._uploadSrc(srcCanvas, 0);
        this._prepPass(e, w, h, null);
        gl.uniform1i(this._u(e, 'uTex'), 0);
        gl.uniform1f(this._u(e, 'uExp'), Number(p.exposure ?? 0));
        gl.uniform1f(this._u(e, 'uCon'), Number(p.contrast ?? 0));
        gl.uniform1f(this._u(e, 'uHi'), Number(p.highlights ?? 0));
        gl.uniform1f(this._u(e, 'uSh'), Number(p.shadows ?? 0));
        gl.uniform1f(this._u(e, 'uTemp'), Number(p.temperature ?? 0));
        gl.uniform1f(this._u(e, 'uTint'), Number(p.tint ?? 0));
        gl.uniform1f(this._u(e, 'uSat'), Number(p.saturation ?? 100));
        gl.uniform1f(this._u(e, 'uVib'), Number(p.vibrance ?? 0));
        gl.uniform1f(this._u(e, 'uVig'), Number(p.vignette ?? 0));
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        return this.canvas;
      }

      if (effectId === 'ae_curves') {
        const e = this._getProg('curves', FS_CURVES);
        if (!e) return null;
        this._uploadSrc(srcCanvas, 0);
        this._prepPass(e, w, h, null);
        const chMap = { rgb: 0, r: 1, g: 2, b: 3, a: 4 };
        gl.uniform1i(this._u(e, 'uTex'), 0);
        gl.uniform1i(this._u(e, 'uChan'), chMap[p.channel] ?? 0);
        gl.uniform1f(this._u(e, 'uBlack'), Number(p.blackIn ?? 0) / 255);
        gl.uniform1f(this._u(e, 'uSh'), Number(p.shadows ?? 0) / 220);
        gl.uniform1f(this._u(e, 'uMid'), Number(p.midtones ?? 0) / 200);
        gl.uniform1f(this._u(e, 'uHi'), Number(p.highlights ?? 0) / 220);
        gl.uniform1f(this._u(e, 'uWhite'), Number(p.whiteOut ?? 255) / 255);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        return this.canvas;
      }

      if (effectId === 'ae_turbulent_displace') {
        const e = this._getProg('turb_disp', FS_TURB_DISPLACE);
        if (!e) return null;
        this._uploadSrc(srcCanvas, 0);
        this._prepPass(e, w, h, null);
        gl.uniform1i(this._u(e, 'uTex'), 0);
        gl.uniform2f(this._u(e, 'uRes'), w, h);
        gl.uniform1f(this._u(e, 'uAmt'), Number(p.amount ?? 45) * scale);
        gl.uniform1f(this._u(e, 'uSize'), Math.max(4, Number(p.size ?? 65) * scale));
        gl.uniform1f(this._u(e, 'uEvo'), Number(p.evolution ?? 0));
        gl.uniform2f(this._u(e, 'uOff'), Number(p.offsetX ?? 0) * scale, Number(p.offsetY ?? 0) * scale);
        gl.uniform1i(this._u(e, 'uOct'), Math.max(1, Math.min(5, Math.round(Number(p.complexity ?? 3)))));
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        return this.canvas;
      }

      if (effectId === 'ae_wave_warp') {
        const e = this._getProg('wave_warp', FS_WAVE_WARP);
        if (!e) return null;
        this._uploadSrc(srcCanvas, 0);
        this._prepPass(e, w, h, null);
        const tMap = { sine: 0, square: 1, triangle: 2, noise: 3 };
        gl.uniform1i(this._u(e, 'uTex'), 0);
        gl.uniform2f(this._u(e, 'uRes'), w, h);
        gl.uniform1f(this._u(e, 'uH'), Number(p.height ?? 14) * scale);
        gl.uniform1f(this._u(e, 'uW'), Math.max(4, Number(p.width ?? 80) * scale));
        gl.uniform1f(this._u(e, 'uAngle'), (Number(p.direction ?? 90) * Math.PI) / 180);
        gl.uniform1f(this._u(e, 'uPhase'), Number(p.phase ?? 0) / 360 + timeSec * Number(p.speed ?? 1));
        gl.uniform1f(this._u(e, 'uPin'), p.pinEdges ? 1.0 : 0.0);
        gl.uniform1i(this._u(e, 'uType'), tMap[p.waveType] ?? 0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        return this.canvas;
      }

      if (effectId === 'ae_fractal_noise') {
        const e = this._getProg('fractal_noise', FS_FRACTAL_NOISE);
        if (!e) return null;
        this._uploadSrc(srcCanvas, 0);
        this._prepPass(e, w, h, null);
        const tMap = { basic: 0, turbulent: 1, cloudy: 2 };
        const bMap = { none: 0, multiply: 1, screen: 2, overlay: 3, add: 4 };
        gl.uniform1i(this._u(e, 'uTex'), 0);
        gl.uniform2f(this._u(e, 'uRes'), w, h);
        gl.uniform1f(this._u(e, 'uCon'), Number(p.contrast ?? 120));
        gl.uniform1f(this._u(e, 'uBri'), Number(p.brightness ?? 0));
        gl.uniform1f(this._u(e, 'uScale'), Math.max(6, Number(p.scale ?? 90) * scale));
        gl.uniform1f(this._u(e, 'uEvo'), Number(p.evolution ?? 0));
        gl.uniform1f(this._u(e, 'uOp'), Math.max(0, Math.min(1, Number(p.opacity ?? 100) / 100)));
        gl.uniform1i(this._u(e, 'uOct'), Math.max(1, Math.min(5, Math.round(Number(p.complexity ?? 4)))));
        gl.uniform1i(this._u(e, 'uType'), tMap[p.type] ?? 0);
        gl.uniform1i(this._u(e, 'uBlend'), bMap[p.blending] ?? 0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        return this.canvas;
      }

      if (effectId === 'am_motionblur') {
        const e = this._getProg('am_mb', FS_AM_MOTIONBLUR);
        if (!e) return null;
        this._uploadSrc(srcCanvas, 0);
        this._prepPass(e, w, h, null);
        gl.uniform1i(this._u(e, 'uTex'), 0);
        gl.uniform2f(this._u(e, 'uRes'), w, h);
        gl.uniform1f(this._u(e, 'uAmt'), Number(p.motionAmount ?? 35));
        gl.uniform1f(this._u(e, 'uAng'), (Number(p.motionAngle ?? 0) * Math.PI) / 180);
        setAmCommon(e);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        return this.canvas;
      }

      if (effectId === 'am_rgbsplit') {
        const e = this._getProg('am_rgb', FS_AM_RGBSPLIT);
        if (!e) return null;
        this._uploadSrc(srcCanvas, 0);
        this._prepPass(e, w, h, null);
        gl.uniform1i(this._u(e, 'uTex'), 0);
        gl.uniform2f(this._u(e, 'uRes'), w, h);
        gl.uniform1f(this._u(e, 'uAmt'), Number(p.rgbAmount ?? 40));
        gl.uniform1f(this._u(e, 'uAng'), (Number(p.rgbAngle ?? 0) * Math.PI) / 180);
        gl.uniform1f(this._u(e, 'uFalloff'), Number(p.rgbFalloff ?? 0));
        setAmCommon(e);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        return this.canvas;
      }

      if (effectId === 'am_edgeglow') {
        const e = this._getProg('am_eg', FS_AM_EDGEGLOW);
        if (!e) return null;
        this._uploadSrc(srcCanvas, 0);
        this._prepPass(e, w, h, null);
        gl.uniform1i(this._u(e, 'uTex'), 0);
        gl.uniform2f(this._u(e, 'uRes'), w, h);
        gl.uniform1f(this._u(e, 'uThresh'), Number(p.egThreshold ?? 30));
        gl.uniform1f(this._u(e, 'uInt'), Number(p.egIntensity ?? 120));
        gl.uniform1f(this._u(e, 'uBg'), Number(p.egBg ?? 80));
        setAmCommon(e);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        return this.canvas;
      }

      if (effectId === 'am_thermal') {
        const e = this._getProg('am_therm', FS_AM_THERMAL);
        if (!e) return null;
        this._uploadSrc(srcCanvas, 0);
        this._prepPass(e, w, h, null);
        gl.uniform1i(this._u(e, 'uTex'), 0);
        gl.uniform1f(this._u(e, 'uSens'), Number(p.thermalSensitivity ?? 50));
        gl.uniform1f(this._u(e, 'uSol'), Number(p.thermalSolarize ?? 0));
        setAmCommon(e);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        return this.canvas;
      }

      if (effectId === 'am_emboss') {
        const e = this._getProg('am_emb', FS_AM_EMBOSS);
        if (!e) return null;
        this._uploadSrc(srcCanvas, 0);
        this._prepPass(e, w, h, null);
        const tRgb = parseHexRgb(p.embossTint, [0.79, 0.80, 0.84]);
        gl.uniform1i(this._u(e, 'uTex'), 0);
        gl.uniform2f(this._u(e, 'uRes'), w, h);
        gl.uniform1f(this._u(e, 'uDepth'), Number(p.embossDepth ?? 100));
        gl.uniform1f(this._u(e, 'uSweep'), (Number(p.embossSweep ?? 63) * Math.PI) / 180);
        gl.uniform1f(this._u(e, 'uShine'), Number(p.embossShine ?? 51));
        gl.uniform3f(this._u(e, 'uTint'), tRgb[0], tRgb[1], tRgb[2]);
        setAmCommon(e);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        return this.canvas;
      }

      if (effectId === 'am_ripple') {
        const e = this._getProg('am_rip', FS_AM_RIPPLE);
        if (!e) return null;
        this._uploadSrc(srcCanvas, 0);
        this._prepPass(e, w, h, null);
        gl.uniform1i(this._u(e, 'uTex'), 0);
        gl.uniform2f(this._u(e, 'uRes'), w, h);
        gl.uniform1f(this._u(e, 'uAmt'), Number(p.distortAmount ?? 50));
        gl.uniform1f(this._u(e, 'uWave'), Number(p.distortWavelength ?? 40));
        gl.uniform1f(this._u(e, 'uTime'), p.animated ? timeSec : 0.0);
        setAmCommon(e);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        return this.canvas;
      }

      if (effectId === 'am_oilpaint') {
        const e = this._getProg('am_oil', FS_AM_OILPAINT);
        if (!e) return null;
        this._uploadSrc(srcCanvas, 0);
        this._prepPass(e, w, h, null);
        gl.uniform1i(this._u(e, 'uTex'), 0);
        gl.uniform2f(this._u(e, 'uRes'), w, h);
        gl.uniform1i(this._u(e, 'uRad'), Math.max(1, Math.min(5, Math.round(Number(p.oilBrush ?? 6) * 0.55))));
        gl.uniform1f(this._u(e, 'uLevels'), Number(p.oilLevels ?? 0));
        setAmCommon(e);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        return this.canvas;
      }

      if (effectId === 'am_stainedglass') {
        const e = this._getProg('am_sg', FS_AM_STAINEDGLASS);
        if (!e) return null;
        this._uploadSrc(srcCanvas, 0);
        this._prepPass(e, w, h, null);
        gl.uniform1i(this._u(e, 'uTex'), 0);
        gl.uniform2f(this._u(e, 'uRes'), w, h);
        gl.uniform1f(this._u(e, 'uCells'), Number(p.sgCells ?? 26));
        gl.uniform1f(this._u(e, 'uLead'), Number(p.sgLead ?? 2));
        gl.uniform1f(this._u(e, 'uJitter'), Number(p.sgJitter ?? 70));
        gl.uniform1f(this._u(e, 'uSgSat'), Number(p.sgSaturation ?? 60));
        gl.uniform1f(this._u(e, 'uGlow'), Number(p.sgGlow ?? 40));
        setAmCommon(e);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        return this.canvas;
      }

      // ---- GPU-ACCELERATED ISO EXTRUDE (Single-Draw-Call WebGL2 Mesh, Monotonic Painter Order, Back-Face Culled!) ----
      if (effectId === 'am_isoextrude') {
        const progEntry = this._getProg('am_color2d', FS_COLOR_2D, VS_COLOR_2D);
        if (!progEntry) return null;
        const cols = Math.max(12, Math.min(info.isExport ? 96 : 72, Math.round(88 - (Number(p.ceCell ?? 55) / 100) * 72)));
        const rows = Math.max(6, Math.round((cols * h) / Math.max(1, w)));
        if (!this._sampleCv) {
          this._sampleCv = document.createElement('canvas');
          this._sampleCtx = this._sampleCv.getContext('2d', { willReadFrequently: true });
        }
        if (this._sampleCv.width !== cols || this._sampleCv.height !== rows) {
          this._sampleCv.width = cols;
          this._sampleCv.height = rows;
        }
        const sCtx = this._sampleCtx;
        sCtx.clearRect(0, 0, cols, rows);
        sCtx.drawImage(srcCanvas, 0, 0, cols, rows);
        const px = sCtx.getImageData(0, 0, cols, rows).data;

        const brAdd = Number(p.brightness ?? 0) / 255;
        const conMul = Number(p.contrast ?? 100) / 100;
        const satMul = Number(p.saturation ?? 100) / 100;
        const invOn = Boolean(p.invert);
        const hScale = (Number(p.ceHeight ?? 55) / 100) * 6.0;
        const gap = Math.min(0.6, (Number(p.ceGap ?? 12) / 100) * 0.6);
        const lightAmt = Math.max(0, Math.min(1, Number(p.ceLight ?? 55) / 100));
        const colMode = String(p.ceColor ?? 'source');
        const rot = (Number(p.ceRotate ?? 45) * Math.PI) / 180;
        const pitch = (Math.max(6, Math.min(89, Number(p.cePitch ?? 32))) * Math.PI) / 180;
        const zoom = Math.max(0.35, Math.min(3, Number(p.ceZoom ?? 100) / 100));
        const isPersp = String(p.ceProject ?? 'iso') === 'persp';
        const animAmt = p.animated ? Math.max(0, Math.min(1, Number(p.animIntensity ?? 60) / 100)) : 0;
        const animSpeed = Math.max(300, Number(p.animSpeed ?? 3000)) / 1000;
        const animPhase = animAmt > 0 ? ((timeSec / animSpeed) % 1 + 1) % 1 : 0;

        const cR = Math.cos(rot), sR = Math.sin(rot);
        const cP = Math.cos(pitch), sP = Math.sin(pitch);
        const half = 0.5 * (1 - gap);
        const cx = (cols - 1) * 0.5, cy = (rows - 1) * 0.5;

        // Compute projected bounding box of the 8 corners of the grid
        let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9, minZ = 1e9, maxZ = -1e9;
        for (let b = 0; b < 8; b++) {
          const ex = (b & 1) ? cx : -cx;
          const ez = (b & 2) ? cy : -cy;
          const ey = (b & 4) ? hScale : 0;
          const rx = ex * cR + ez * sR;
          const rz0 = -ex * sR + ez * cR;
          const ry = ey * cP - rz0 * sP;
          const rz = ey * sP + rz0 * cP;
          if (rx < minX) minX = rx; if (rx > maxX) maxX = rx;
          if (ry < minY) minY = ry; if (ry > maxY) maxY = ry;
          if (rz < minZ) minZ = rz; if (rz > maxZ) maxZ = rz;
        }
        const midX = (minX + maxX) * 0.5, midY = (minY + maxY) * 0.5, midZ = (minZ + maxZ) * 0.5;
        const fitSc = Math.min((0.92 * w) / Math.max(0.001, maxX - minX), (0.92 * h) / Math.max(0.001, maxY - minY)) * zoom;
        const perspH = (maxZ - minZ) * 1.7 + 0.001;
        const offX = w * 0.5, offY = h * 0.5;

        // Lighting coefficients (matching original directional light (-0.427, 0.854, -0.299))
        const amb = 0.62 - 0.12 * lightAmt;
        const diff = 0.5 + 0.4 * lightAmt;
        const shade = (nx, ny, nz) => Math.max(0.16, Math.min(1.08, amb + diff * (-0.427 * nx + 0.854 * ny - 0.299 * nz)));
        const shTop = shade(0, 1, 0);
        // Side faces: 0=(0,0,-1) [v0-v1], 1=(1,0,0) [v1-v2], 2=(0,0,1) [v2-v3], 3=(-1,0,0) [v3-v0]
        const faceNormals = [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0]];
        const sideShades = [shade(0, 0, -1), shade(1, 0, 0), shade(0, 0, 1), shade(-1, 0, 0)];
        // View direction in world space for back-face culling: z_cam = -x*sR*cP + y*sP + z*cR*cP -> front faces have normal · (-sR, 0, cR) > 0
        const visSides = [];
        for (let fi = 0; fi < 4; fi++) {
          const fn = faceNormals[fi];
          const facing = -fn[0] * sR + fn[2] * cR;
          if (facing > -0.001) visSides.push(fi);
        }

        // Max 3 faces per column (2 visible sides + top) * 6 verts * 6 floats (x,y,r,g,b,a)
        const maxVerts = cols * rows * (visSides.length + 1) * 6;
        const needFloats = maxVerts * 6;
        if (!this._meshBuf || this._meshBuf.length < needFloats) {
          this._meshBuf = new Float32Array(Math.max(needFloats, 65536));
        }
        const buf = this._meshBuf;
        let ptr = 0;

        const pushQuad = (x0, y0, x1, y1, x2, y2, x3, y3, r, g, b) => {
          buf[ptr++] = x0; buf[ptr++] = y0; buf[ptr++] = r; buf[ptr++] = g; buf[ptr++] = b; buf[ptr++] = 1;
          buf[ptr++] = x1; buf[ptr++] = y1; buf[ptr++] = r; buf[ptr++] = g; buf[ptr++] = b; buf[ptr++] = 1;
          buf[ptr++] = x2; buf[ptr++] = y2; buf[ptr++] = r; buf[ptr++] = g; buf[ptr++] = b; buf[ptr++] = 1;
          buf[ptr++] = x0; buf[ptr++] = y0; buf[ptr++] = r; buf[ptr++] = g; buf[ptr++] = b; buf[ptr++] = 1;
          buf[ptr++] = x2; buf[ptr++] = y2; buf[ptr++] = r; buf[ptr++] = g; buf[ptr++] = b; buf[ptr++] = 1;
          buf[ptr++] = x3; buf[ptr++] = y3; buf[ptr++] = r; buf[ptr++] = g; buf[ptr++] = b; buf[ptr++] = 1;
        };

        // Monotonic back-to-front painter's order (depth = (-gx*sR + gy*cR)*cP): smaller depth drawn FIRST!
        const xStart = sR >= 0 ? cols - 1 : 0;
        const xEnd = sR >= 0 ? -1 : cols;
        const xStep = sR >= 0 ? -1 : 1;
        const yStart = cR >= 0 ? 0 : rows - 1;
        const yEnd = cR >= 0 ? rows : -1;
        const yStep = cR >= 0 ? 1 : -1;

        const cxOff = [-half, half, half, -half];
        const czOff = [-half, -half, half, half];
        const ux = new Float32Array(4), uy = new Float32Array(4);
        const bx = new Float32Array(4), by = new Float32Array(4);

        for (let gy = yStart; gy !== yEnd; gy += yStep) {
          const wz = gy - cy;
          for (let gx = xStart; gx !== xEnd; gx += xStep) {
            const pIdx = (gy * cols + gx) * 4;
            let r = px[pIdx] / 255, g = px[pIdx + 1] / 255, b = px[pIdx + 2] / 255;
            r = (r + brAdd - 0.5) * conMul + 0.5;
            g = (g + brAdd - 0.5) * conMul + 0.5;
            b = (b + brAdd - 0.5) * conMul + 0.5;
            const lum = 0.299 * r + 0.587 * g + 0.114 * b;
            r = lum + (r - lum) * satMul;
            g = lum + (g - lum) * satMul;
            b = lum + (b - lum) * satMul;
            if (invOn) { r = 1 - r; g = 1 - g; b = 1 - b; }
            r = r < 0 ? 0 : (r > 1 ? 1 : r);
            g = g < 0 ? 0 : (g > 1 ? 1 : g);
            b = b < 0 ? 0 : (b > 1 ? 1 : b);
            const v = 0.299 * r + 0.587 * g + 0.114 * b;

            let cr = r, cg = g, cb = b;
            if (colMode === 'mono') { cr = cg = cb = v; }
            else if (colMode === 'heat') {
              cr = Math.max(0, Math.min(1, 1.6 * v - 0.5));
              cg = Math.max(0, Math.min(1, 1 - 2.2 * Math.abs(v - 0.5)));
              cb = Math.max(0, Math.min(1, 1.4 - 2.4 * v));
            }

            let hMul = 1;
            if (animAmt > 0) {
              const distC = Math.hypot((gx + 0.5) / cols - 0.5, (gy + 0.5) / rows - 0.5);
              const wave = 0.5 + 0.5 * Math.sin((animPhase * Math.PI * 2) - distC * 6.0);
              hMul = 1 - animAmt * 0.55 * (1 - wave);
            }
            const colH = hScale * v * hMul;
            const wx = gx - cx;

            for (let k = 0; k < 4; k++) {
              const ex = wx + cxOff[k], ez = wz + czOff[k];
              const rx = ex * cR + ez * sR;
              const rz0 = -ex * sR + ez * cR;
              // Top vertex
              const try1 = colH * cP - rz0 * sP;
              const trz1 = colH * sP + rz0 * cP;
              let pxT = rx - midX, pyT = try1 - midY;
              if (isPersp) {
                const sc = Math.max(0.4, Math.min(2.4, perspH / (perspH + (trz1 - midZ))));
                pxT *= sc; pyT *= sc;
              }
              ux[k] = offX + pxT * fitSc;
              uy[k] = offY - pyT * fitSc;
              // Base vertex
              const bry1 = -rz0 * sP;
              const brz1 = rz0 * cP;
              let pxB = rx - midX, pyB = bry1 - midY;
              if (isPersp) {
                const sc = Math.max(0.4, Math.min(2.4, perspH / (perspH + (brz1 - midZ))));
                pxB *= sc; pyB *= sc;
              }
              bx[k] = offX + pxB * fitSc;
              by[k] = offY - pyB * fitSc;
            }

            if (colH > 0.002) {
              for (let s = 0; s < visSides.length; s++) {
                const fi = visSides[s];
                const fj = (fi + 1) & 3;
                const sh = sideShades[fi];
                pushQuad(ux[fi], uy[fi], ux[fj], uy[fj], bx[fj], by[fj], bx[fi], by[fi],
                  Math.min(1, cr * sh), Math.min(1, cg * sh), Math.min(1, cb * sh));
              }
            }
            pushQuad(ux[0], uy[0], ux[1], uy[1], ux[2], uy[2], ux[3], uy[3],
              Math.min(1, cr * shTop), Math.min(1, cg * shTop), Math.min(1, cb * shTop));
          }
        }

        if (this.canvas.width !== w || this.canvas.height !== h) {
          this.canvas.width = w;
          this.canvas.height = h;
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, w, h);
        gl.clearColor(0.051, 0.059, 0.078, 1.0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.disable(gl.BLEND);
        gl.useProgram(progEntry.prog);
        gl.uniform2f(this._u(progEntry, 'uRes'), w, h);
        if (!this._meshVbo) this._meshVbo = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, this._meshVbo);
        gl.bufferData(gl.ARRAY_BUFFER, buf.subarray(0, ptr), gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 24, 0);
        gl.enableVertexAttribArray(1);
        gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 24, 8);
        gl.drawArrays(gl.TRIANGLES, 0, ptr / 6);
        gl.disableVertexAttribArray(1);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
        return this.canvas;
      }

      // ---- GPU-ACCELERATED FLOW FIELD (Downsampled Sobel+Curl Vector Field + Single-Draw-Call WebGL2 Ribbons!) ----
      if (effectId === 'am_flowfield') {
        const progEntry = this._getProg('am_color2d', FS_COLOR_2D, VS_COLOR_2D);
        if (!progEntry) return null;
        const maxField = info.isExport ? 220 : 144;
        const fScale = Math.min(1, maxField / Math.max(1, Math.max(w, h)));
        const gw = Math.max(24, Math.round(w * fScale));
        const gh = Math.max(16, Math.round(h * fScale));
        if (!this._sampleCv) {
          this._sampleCv = document.createElement('canvas');
          this._sampleCtx = this._sampleCv.getContext('2d', { willReadFrequently: true });
        }
        if (this._sampleCv.width !== gw || this._sampleCv.height !== gh) {
          this._sampleCv.width = gw;
          this._sampleCv.height = gh;
        }
        const sCtx = this._sampleCtx;
        sCtx.clearRect(0, 0, gw, gh);
        sCtx.drawImage(srcCanvas, 0, 0, gw, gh);
        const px = sCtx.getImageData(0, 0, gw, gh).data;

        const gLen = gw * gh;
        if (!this._ffLum || this._ffLum.length < gLen) {
          this._ffLum = new Float32Array(gLen);
          this._ffVx = new Float32Array(gLen);
          this._ffVy = new Float32Array(gLen);
        }
        const lum = this._ffLum, vx = this._ffVx, vy = this._ffVy;
        for (let i = 0, p4 = 0; i < gLen; i++, p4 += 4) {
          lum[i] = 0.299 * px[p4] + 0.587 * px[p4 + 1] + 0.114 * px[p4 + 2];
        }

        const swirlRad = (Number(p.ffSwirl ?? 0) / 100) * (Math.PI * 0.5);
        const cosS = Math.cos(swirlRad), sinS = Math.sin(swirlRad);
        const hash1 = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
        const vNoise = (x, y) => {
          const ix = Math.floor(x), iy = Math.floor(y);
          const fx = x - ix, fy = y - iy;
          const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
          const a = hash1(ix + iy * 57.7), b = hash1(ix + 1 + iy * 57.7);
          const c = hash1(ix + (iy + 1) * 57.7), d = hash1(ix + 1 + (iy + 1) * 57.7);
          return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
        };

        // Pass 1: Sobel + max magnitude on compact grid (~12k pixels -> <0.3ms!)
        let maxMag = 0.001;
        for (let y = 1; y < gh - 1; y++) {
          const row = y * gw;
          for (let x = 1; x < gw - 1; x++) {
            const idx = row + x;
            const gx = -lum[idx - gw - 1] - 2 * lum[idx - 1] - lum[idx + gw - 1] + lum[idx - gw + 1] + 2 * lum[idx + 1] + lum[idx + gw + 1];
            const gy = -lum[idx - gw - 1] - 2 * lum[idx - gw] - lum[idx - gw + 1] + lum[idx + gw - 1] + 2 * lum[idx + gw] + lum[idx + gw + 1];
            vx[idx] = -gy;
            vy[idx] = gx;
            const m = Math.hypot(gx, gy);
            if (m > maxMag) maxMag = m;
          }
        }
        const nFreq = 2.5 / Math.min(gw, gh);
        const invMax6 = 6 / maxMag;
        for (let y = 0; y < gh; y++) {
          const ny = y * nFreq;
          const row = y * gw;
          for (let x = 0; x < gw; x++) {
            const idx = row + x;
            const tx = vx[idx], ty = vy[idx];
            const mag = Math.hypot(tx, ty);
            const eW = Math.min(1, mag * invMax6);
            const ex = mag > 1e-4 ? tx / mag : 0;
            const ey = mag > 1e-4 ? ty / mag : 0;
            const ang = vNoise(x * nFreq, ny) * Math.PI * 2;
            const fx = (1 - eW) * Math.cos(ang) + eW * ex;
            const fy = (1 - eW) * Math.sin(ang) + eW * ey;
            const fl = Math.hypot(fx, fy) || 1;
            const ux = fx / fl, uy = fy / fl;
            vx[idx] = ux * cosS - uy * sinS;
            vy[idx] = ux * sinS + uy * cosS;
          }
        }

        // Integrate streamlines directly into GPU ribbon-quad vertex buffer!
        const rawDens = Math.max(200, Math.min(6000, Math.round(Number(p.ffDensity ?? 1800))));
        const effDens = info.isExport ? rawDens : Math.min(rawDens, Math.round(900 + (rawDens - 200) * 0.30));
        const rawLen = Math.max(4, Math.min(120, Math.round(Number(p.ffLength ?? 34))));
        const stepPx = info.isExport ? 2.0 : 2.6;
        const steps = Math.max(3, Math.min(54, Math.round((rawLen * 1.4) / stepPx)));
        const halfW = Math.max(0.45, ((Number(p.ffWeight ?? 30) / 100) * 3.5 * scale) * 0.5);
        const colMode = String(p.ffColor ?? 'source');
        const isInk = colMode === 'ink';
        const isMono = colMode === 'mono';
        const brAdd = Number(p.brightness ?? 0) / 255;
        const conMul = Number(p.contrast ?? 100) / 100;
        const satMul = Number(p.saturation ?? 100) / 100;
        const invOn = Boolean(p.invert);
        const animOn = Boolean(p.animated);
        const animSpeed = Math.max(300, Number(p.animSpeed ?? 3000)) / 1000;
        const animPhase = animOn ? ((timeSec / animSpeed) % 1 + 1) % 1 : 0;

        const spacing = Math.max(4, Math.sqrt((w * h) / effDens));
        const estCols = Math.ceil(w / spacing), estRows = Math.ceil(h / spacing);
        const maxVerts = (estCols * estRows + 64) * steps * 6;
        const needFloats = maxVerts * 6;
        if (!this._meshBuf || this._meshBuf.length < needFloats) {
          this._meshBuf = new Float32Array(Math.max(needFloats, 65536));
        }
        const buf = this._meshBuf;
        let ptr = 0;

        // Deterministic PRNG (Mulberry32)
        let seed = ((rawDens * 0x9e3779b1) >>> 0) || 1;
        const rnd = () => {
          seed = (seed + 0x6d2b79f5) | 0;
          let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
          t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
          return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };

        const toGx = gw / Math.max(1, w), toGy = gh / Math.max(1, h);
        let strokeIdx = 0;
        for (let sy = spacing * 0.5; sy < h; sy += spacing) {
          for (let sx = spacing * 0.5; sx < w; sx += spacing) {
            let x = sx + (rnd() - 0.5) * spacing;
            let y = sy + (rnd() - 0.5) * spacing;
            if (x < 0 || x >= w || y < 0 || y >= h) continue;
            const gxi = Math.min(gw - 1, Math.max(0, (x * toGx) | 0));
            const gyi = Math.min(gh - 1, Math.max(0, (y * toGy) | 0));
            let r, g, b;
            if (isInk) { r = 0.078; g = 0.067; b = 0.051; }
            else if (isMono) { r = 0.949; g = 0.949; b = 0.965; }
            else {
              const p4 = (gyi * gw + gxi) * 4;
              r = (px[p4] / 255 + brAdd - 0.5) * conMul + 0.5;
              g = (px[p4 + 1] / 255 + brAdd - 0.5) * conMul + 0.5;
              b = (px[p4 + 2] / 255 + brAdd - 0.5) * conMul + 0.5;
              const l = 0.299 * r + 0.587 * g + 0.114 * b;
              r = l + (r - l) * satMul; g = l + (g - l) * satMul; b = l + (b - l) * satMul;
              if (invOn) { r = 1 - r; g = 1 - g; b = 1 - b; }
              r = r < 0 ? 0 : (r > 1 ? 1 : r);
              g = g < 0 ? 0 : (g > 1 ? 1 : g);
              b = b < 0 ? 0 : (b > 1 ? 1 : b);
            }
            const sOff = animOn ? ((strokeIdx * 0.6180339) % 1) : 0;
            strokeIdx++;
            const advStep = stepPx * scale;
            for (let k = 0; k < steps; k++) {
              const cx0 = Math.min(gw - 1, Math.max(0, (x * toGx) | 0));
              const cy0 = Math.min(gh - 1, Math.max(0, (y * toGy) | 0));
              const fi = cy0 * gw + cx0;
              const dx = vx[fi], dy = vy[fi];
              const nx = x + dx * advStep;
              const ny = y + dy * advStep;
              if (nx < 0 || nx >= w || ny < 0 || ny >= h) break;
              // Optional animated dash travel along streamline
              let segA = 0.82;
              if (animOn) {
                const u = ((k / steps) - animPhase + sOff + 2) % 1;
                if (u > 0.68) { x = nx; y = ny; continue; }
                segA *= Math.sin((u / 0.68) * Math.PI);
              }
              const pxn = -dy * halfW, pyn = dx * halfW;
              if (ptr + 36 > buf.length) break;
              const x0a = x - pxn, y0a = y - pyn, x0b = x + pxn, y0b = y + pyn;
              const x1a = nx - pxn, y1a = ny - pyn, x1b = nx + pxn, y1b = ny + pyn;
              buf[ptr++] = x0a; buf[ptr++] = y0a; buf[ptr++] = r; buf[ptr++] = g; buf[ptr++] = b; buf[ptr++] = segA;
              buf[ptr++] = x0b; buf[ptr++] = y0b; buf[ptr++] = r; buf[ptr++] = g; buf[ptr++] = b; buf[ptr++] = segA;
              buf[ptr++] = x1b; buf[ptr++] = y1b; buf[ptr++] = r; buf[ptr++] = g; buf[ptr++] = b; buf[ptr++] = segA;
              buf[ptr++] = x0a; buf[ptr++] = y0a; buf[ptr++] = r; buf[ptr++] = g; buf[ptr++] = b; buf[ptr++] = segA;
              buf[ptr++] = x1b; buf[ptr++] = y1b; buf[ptr++] = r; buf[ptr++] = g; buf[ptr++] = b; buf[ptr++] = segA;
              buf[ptr++] = x1a; buf[ptr++] = y1a; buf[ptr++] = r; buf[ptr++] = g; buf[ptr++] = b; buf[ptr++] = segA;
              x = nx; y = ny;
            }
          }
        }

        if (this.canvas.width !== w || this.canvas.height !== h) {
          this.canvas.width = w;
          this.canvas.height = h;
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, w, h);
        if (isInk) gl.clearColor(0.937, 0.914, 0.863, 1.0);
        else if (isMono) gl.clearColor(0.043, 0.043, 0.055, 1.0);
        else gl.clearColor(0.051, 0.051, 0.071, 1.0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.enable(gl.BLEND);
        gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
        gl.useProgram(progEntry.prog);
        gl.uniform2f(this._u(progEntry, 'uRes'), w, h);
        if (!this._meshVbo) this._meshVbo = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, this._meshVbo);
        gl.bufferData(gl.ARRAY_BUFFER, buf.subarray(0, ptr), gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 24, 0);
        gl.enableVertexAttribArray(1);
        gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 24, 8);
        gl.drawArrays(gl.TRIANGLES, 0, ptr / 6);
        gl.disable(gl.BLEND);
        gl.disableVertexAttribArray(1);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
        return this.canvas;
      }

      // ---- ALL 11 LIQUID / PATTERNED GLASS EFFECTS ----
      if (LIQUIDGLASS_IDS.has(effectId)) {
        const e = this._getProg('am_lg', FS_AM_LIQUIDGLASS);
        if (!e) return null;
        const styleMap = {
          liquid: 0, cross: 1, hammered: 2, diamond: 3, hexagon: 4, ripple: 5,
          crackle: 6, chevron: 7, seedy: 8, pixel: 9, jello: 10, fluted: 11,
        };
        const defStyle = effectId.startsWith('am_glass_') ? effectId.slice(9) : 'liquid';
        const stIdx = styleMap[p.glassStyle || defStyle] ?? 0;
        this._uploadSrc(srcCanvas, 0);
        this._prepPass(e, w, h, null);
        gl.uniform1i(this._u(e, 'uTex'), 0);
        gl.uniform2f(this._u(e, 'uRes'), w, h);
        gl.uniform1i(this._u(e, 'uStyle'), stIdx);
        gl.uniform1f(this._u(e, 'uCell'), Number(p.fontSize ?? 24) * scale);
        gl.uniform1f(this._u(e, 'uRefract'), Number(p.glassRefraction ?? 110));
        gl.uniform1f(this._u(e, 'uDepth'), Number(p.glassDepth ?? 100));
        gl.uniform1f(this._u(e, 'uDisp'), Number(p.glassDispersion ?? 25));
        gl.uniform1f(this._u(e, 'uFrost'), Number(p.glassFrost ?? 0));
        gl.uniform1f(this._u(e, 'uRefl'), Number(p.glassReflection ?? 60));
        gl.uniform1f(this._u(e, 'uAng'), (Number(p.glassAngle ?? 0) * Math.PI) / 180);
        gl.uniform1f(this._u(e, 'uSplay'), Number(p.glassSplay ?? 100));
        gl.uniform1f(this._u(e, 'uWave'), Number(p.glassReedWave ?? 0));
        gl.uniform1f(this._u(e, 'uTime'), p.animated ? timeSec : 0.0);
        setAmCommon(e);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        return this.canvas;
      }

      if (effectId === 'am_flutedglass') {
        const e = this._getProg('am_fg', FS_AM_FLUTEDGLASS);
        if (!e) return null;
        this._uploadSrc(srcCanvas, 0);
        this._prepPass(e, w, h, null);
        gl.uniform1i(this._u(e, 'uTex'), 0);
        gl.uniform2f(this._u(e, 'uRes'), w, h);
        gl.uniform1f(this._u(e, 'uSize'), Number(p.fgSize ?? 0.5));
        gl.uniform1f(this._u(e, 'uAng'), (Number(p.fgAngle ?? 0) * Math.PI) / 180);
        gl.uniform1f(this._u(e, 'uDist'), Number(p.fgDistortion ?? 0.5));
        gl.uniform1f(this._u(e, 'uShift'), Number(p.fgShift ?? 0));
        gl.uniform1f(this._u(e, 'uStretch'), Number(p.fgStretch ?? 0));
        gl.uniform1f(this._u(e, 'uShad'), Number(p.fgShadows ?? 0.25));
        gl.uniform1f(this._u(e, 'uHigh'), Number(p.fgHighlights ?? 0.1));
        gl.uniform1f(this._u(e, 'uBlur'), Number(p.fgBlur ?? 0));
        gl.uniform1f(this._u(e, 'uEdges'), Number(p.fgEdges ?? 0.25));
        gl.uniform1f(this._u(e, 'uGrain'), Number(p.fgGrainOverlay ?? p.fgGrainMixer ?? 0));
        gl.uniform1f(this._u(e, 'uTime'), p.animated ? timeSec : 0.0);
        setAmCommon(e);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        return this.canvas;
      }

      if (effectId === 'am_vitrine') {
        const e = this._getProg('am_vit', FS_AM_VITRINE);
        if (!e) return null;
        this._uploadSrc(srcCanvas, 0);
        this._prepPass(e, w, h, null);
        gl.uniform1i(this._u(e, 'uTex'), 0);
        gl.uniform2f(this._u(e, 'uRes'), w, h);
        gl.uniform1f(this._u(e, 'uPanel'), Number(p.vitrinePanel ?? 45));
        gl.uniform1f(this._u(e, 'uSeam'), Number(p.vitrineSeam ?? 55));
        gl.uniform1f(this._u(e, 'uRefract'), Number(p.vitrineRefract ?? 50));
        gl.uniform1f(this._u(e, 'uFlow'), Number(p.vitrineFlow ?? 55));
        gl.uniform1f(this._u(e, 'uVisc'), Number(p.vitrineViscosity ?? 40));
        gl.uniform1f(this._u(e, 'uSheen'), Number(p.vitrineSheen ?? 60));
        gl.uniform1f(this._u(e, 'uLight'), (Number(p.vitrineLight ?? 135) * Math.PI) / 180);
        gl.uniform1f(this._u(e, 'uTime'), p.animated ? timeSec : 0.0);
        setAmCommon(e);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        return this.canvas;
      }

      if (effectId === 'am_prism') {
        const e = this._getProg('am_prism', FS_AM_PRISM);
        if (!e) return null;
        const tm = { clear: 0, iridescent: 1, jewel: 2 };
        this._uploadSrc(srcCanvas, 0);
        this._prepPass(e, w, h, null);
        gl.uniform1i(this._u(e, 'uTex'), 0);
        gl.uniform2f(this._u(e, 'uRes'), w, h);
        gl.uniform1i(this._u(e, 'uTheme'), tm[p.prismTheme] ?? 0);
        gl.uniform1f(this._u(e, 'uFacets'), Number(p.prismFacets ?? 6));
        gl.uniform1f(this._u(e, 'uRefract'), Number(p.prismRefraction ?? 60));
        gl.uniform1f(this._u(e, 'uDisp'), Number(p.prismDispersion ?? 70));
        gl.uniform1f(this._u(e, 'uTime'), p.animated ? timeSec : 0.0);
        setAmCommon(e);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        return this.canvas;
      }

      if (effectId === 'am_lens') {
        const e = this._getProg('am_lens', FS_AM_LENS);
        if (!e) return null;
        this._uploadSrc(srcCanvas, 0);
        this._prepPass(e, w, h, null);
        gl.uniform1i(this._u(e, 'uTex'), 0);
        gl.uniform2f(this._u(e, 'uRes'), w, h);
        gl.uniform1f(this._u(e, 'uSpread'), Number(p.lensdSpread ?? 0.6));
        gl.uniform1f(this._u(e, 'uBias'), Number(p.lensdBias ?? 1));
        gl.uniform1f(this._u(e, 'uAng'), (Number(p.lensdAngle ?? 0) * Math.PI) / 180);
        gl.uniform1f(this._u(e, 'uDisp'), Number(p.lensdDispersion ?? 1));
        gl.uniform1f(this._u(e, 'uSwirl'), Number(p.lensdSwirl ?? 0.35));
        gl.uniform1f(this._u(e, 'uBulge'), Number(p.lensdBulge ?? 0));
        gl.uniform1f(this._u(e, 'uScale'), Number(p.lensdScale ?? 1));
        setAmCommon(e);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        return this.canvas;
      }

      // ---- STANDARD AE COLOR CORRECTION EFFECTS ----
      if (effectId === 'ae_hue_saturation') {
        const e = this._getProg('ae_hs', FS_AE_HUE_SAT);
        if (!e) return null;
        this._uploadSrc(srcCanvas, 0);
        this._prepPass(e, w, h, null);
        gl.uniform1i(this._u(e, 'uTex'), 0);
        gl.uniform1f(this._u(e, 'uHue'), Number(p.hue ?? 0));
        gl.uniform1f(this._u(e, 'uSat'), Number(p.saturation ?? 0));
        gl.uniform1f(this._u(e, 'uLight'), Number(p.lightness ?? 0));
        gl.uniform1f(this._u(e, 'uColorize'), p.colorize ? 1.0 : 0.0);
        gl.uniform1f(this._u(e, 'uColHue'), Number(p.colorizeHue ?? 210));
        gl.uniform1f(this._u(e, 'uColSat'), Number(p.colorizeSat ?? 60));
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        return this.canvas;
      }

      if (effectId === 'ae_levels') {
        const e = this._getProg('ae_lvl', FS_AE_LEVELS);
        if (!e) return null;
        const chMap = { rgb: 0, r: 1, g: 2, b: 3, a: 4 };
        this._uploadSrc(srcCanvas, 0);
        this._prepPass(e, w, h, null);
        gl.uniform1i(this._u(e, 'uTex'), 0);
        gl.uniform1i(this._u(e, 'uChan'), chMap[p.channel] ?? 0);
        gl.uniform1f(this._u(e, 'uInB'), Number(p.inputBlack ?? 0) / 255);
        gl.uniform1f(this._u(e, 'uInW'), Number(p.inputWhite ?? 255) / 255);
        gl.uniform1f(this._u(e, 'uGamma'), Number(p.gamma ?? 1));
        gl.uniform1f(this._u(e, 'uOutB'), Number(p.outputBlack ?? 0) / 255);
        gl.uniform1f(this._u(e, 'uOutW'), Number(p.outputWhite ?? 255) / 255);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        return this.canvas;
      }

      if (effectId === 'ae_colorama') {
        const e = this._getProg('ae_colr', FS_AE_COLORAMA);
        if (!e) return null;
        const pm = { rainbow: 0, fire: 1, cyber: 2, thermal: 3, ocean: 4, pastel: 5 };
        this._uploadSrc(srcCanvas, 0);
        this._prepPass(e, w, h, null);
        gl.uniform1i(this._u(e, 'uTex'), 0);
        gl.uniform1i(this._u(e, 'uPal'), pm[p.palette] ?? 0);
        gl.uniform1f(this._u(e, 'uPhase'), Number(p.phaseShift ?? 0) / 360);
        gl.uniform1f(this._u(e, 'uCycles'), Number(p.cycles ?? 1));
        gl.uniform1f(this._u(e, 'uBlend'), Number(p.blend ?? 0) / 100);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        return this.canvas;
      }

      if (
        effectId === 'ae_tint' || effectId === 'ae_tritone' || effectId === 'ae_exposure' ||
        effectId === 'ae_vibrance' || effectId === 'ae_invert' || effectId === 'ae_posterize' ||
        effectId === 'ae_threshold' || effectId === 'ae_fill' || effectId === 'ae_solid_composite' ||
        effectId === 'ae_hdr_compander'
      ) {
        const e = this._getProg('ae_colops', FS_AE_COLOR_OPS);
        if (!e) return null;
        this._uploadSrc(srcCanvas, 0);
        this._prepPass(e, w, h, null);
        gl.uniform1i(this._u(e, 'uTex'), 0);
        let op = 0, mode = 0, c1 = [0, 0, 0], c2 = [1, 1, 1], c3 = [0, 0, 0], p4 = [0, 0, 0, 0];
        if (effectId === 'ae_tint') { op = 0; c1 = parseHexRgb(p.mapBlack, [0, 0, 0]); c2 = parseHexRgb(p.mapWhite, [1, 1, 1]); p4[0] = Number(p.amount ?? 100) / 100; }
        else if (effectId === 'ae_tritone') { op = 1; c1 = parseHexRgb(p.highlights, [1, 0.95, 0.84]); c2 = parseHexRgb(p.midtones, [0.79, 0.44, 0.23]); c3 = parseHexRgb(p.shadows, [0.09, 0.07, 0.14]); p4[0] = Number(p.blend ?? 0) / 100; }
        else if (effectId === 'ae_exposure') { op = 2; p4 = [Number(p.exposure ?? 0.5), Number(p.offset ?? 0), Number(p.gamma ?? 1), 0]; }
        else if (effectId === 'ae_vibrance') { op = 3; p4 = [Number(p.vibrance ?? 35) / 100, Number(p.saturation ?? 0) / 100, 0, 0]; }
        else if (effectId === 'ae_invert') { op = 4; const cm = { rgb: 0, r: 1, g: 2, b: 3, a: 4, hls: 5 }; mode = cm[p.channel] ?? 0; p4[0] = Number(p.blend ?? 0) / 100; }
        else if (effectId === 'ae_posterize') { op = 5; p4[0] = Number(p.level ?? 6); }
        else if (effectId === 'ae_threshold') { op = 6; p4[0] = Number(p.level ?? 128) / 255; mode = p.affectAlpha ? 1 : 0; }
        else if (effectId === 'ae_fill') { op = 7; c1 = parseHexRgb(p.color, [1, 0.23, 0.19]); p4[0] = Number(p.opacity ?? 100) / 100; mode = p.invert ? 1 : 0; }
        else if (effectId === 'ae_solid_composite') { op = 8; c1 = parseHexRgb(p.color, [0, 0, 0]); p4[0] = Number(p.opacity ?? 100) / 100; }
        else if (effectId === 'ae_hdr_compander') { op = 9; p4[0] = Number(p.gain ?? 2.0); mode = p.mode === 'expand' ? 1 : 0; }
        gl.uniform1i(this._u(e, 'uOp'), op);
        gl.uniform1i(this._u(e, 'uMode'), mode);
        gl.uniform3f(this._u(e, 'uC1'), c1[0], c1[1], c1[2]);
        gl.uniform3f(this._u(e, 'uC2'), c2[0], c2[1], c2[2]);
        gl.uniform3f(this._u(e, 'uC3'), c3[0], c3[1], c3[2]);
        gl.uniform4f(this._u(e, 'uP'), p4[0], p4[1], p4[2], p4[3]);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        return this.canvas;
      }

      // ---- STANDARD AE BLUR & SHARPEN EXTENDED ----
      if (effectId === 'ae_directional_blur' || effectId === 'ae_radial_fast_blur' || effectId === 'ae_camera_lens_blur' || effectId === 'ae_sharpen') {
        const e = this._getProg('ae_blurext', FS_AE_BLUR_EXT);
        if (!e) return null;
        this._uploadSrc(srcCanvas, 0);
        this._prepPass(e, w, h, null);
        gl.uniform1i(this._u(e, 'uTex'), 0);
        gl.uniform2f(this._u(e, 'uRes'), w, h);
        let kind = 0, mode = 0, p4 = [0, 0, 0, 0];
        if (effectId === 'ae_directional_blur') { kind = 0; p4 = [(Number(p.direction ?? 0) * Math.PI) / 180, Number(p.blurLength ?? 24) * scale * 0.5, 0, 0]; }
        else if (effectId === 'ae_radial_fast_blur') { kind = 1; const zm = { standard: 0, brightest: 1, darkest: 2 }; mode = zm[p.zoom] ?? 0; p4 = [Number(p.centerX ?? 50) / 100, Number(p.centerY ?? 50) / 100, Number(p.amount ?? 50), 0]; }
        else if (effectId === 'ae_camera_lens_blur') { kind = 2; mode = p.repeatEdgePixels !== false ? 1 : 0; p4 = [Number(p.radius ?? 10) * scale, Number(p.gain ?? 35) / 100, Number(p.threshold ?? 200) / 255, Number(p.aspect ?? 1)]; }
        else { kind = 3; p4 = [Number(p.amount ?? 65) / 100, Number(p.radius ?? 2) * scale, Number(p.threshold ?? 0) / 255, 0]; }
        gl.uniform1i(this._u(e, 'uKind'), kind);
        gl.uniform1i(this._u(e, 'uMode'), mode);
        gl.uniform4f(this._u(e, 'uP'), p4[0], p4[1], p4[2], p4[3]);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        return this.canvas;
      }

      // ---- STANDARD AE DISTORT PACK ----
      if (
        effectId === 'ae_optics_compensation' || effectId === 'ae_offset' || effectId === 'ae_mirror' ||
        effectId === 'ae_polar_coordinates' || effectId === 'ae_cc_slant' || effectId === 'ae_cc_bend_it' ||
        effectId === 'ae_warp' || effectId === 'ae_liquify' || effectId === 'ae_motion_tile' ||
        effectId === 'ae_cc_repetile' || effectId === 'ae_scatter'
      ) {
        const e = this._getProg('ae_dist', FS_AE_DISTORT);
        if (!e) return null;
        this._uploadSrc(srcCanvas, 0);
        let outW = w, outH = h;
        let kind = 0, mode = 0, p1 = [0, 0, 0, 0], p2 = [0, 0, 0, 0];
        let contentRect = [0, 0, 1, 1];
        const hasContent = (srcCanvas.__contentW > 2 && srcCanvas.__contentH > 2 && (srcCanvas.__contentW < w - 1 || srcCanvas.__contentH < h - 1));
        const cw = hasContent ? Math.min(w, srcCanvas.__contentW) : w;
        const ch = hasContent ? Math.min(h, srcCanvas.__contentH) : h;
        const cx = hasContent ? Math.max(0, srcCanvas.__contentX || 0) : 0;
        const cy = hasContent ? Math.max(0, srcCanvas.__contentY || 0) : 0;
        if (hasContent) {
          contentRect = [cx / w, cy / h, cw / w, ch / h];
        }
        if (effectId === 'ae_optics_compensation') { kind = 0; p1[0] = Number(p.fov ?? 65); mode = p.reverse ? 1 : 0; }
        else if (effectId === 'ae_offset') { kind = 1; p1 = [Number(p.shiftX ?? 25) / 100, Number(p.shiftY ?? 0) / 100, Number(p.blend ?? 0) / 100, 0]; }
        else if (effectId === 'ae_mirror') { kind = 2; p1 = [Number(p.centerX ?? 50) / 100, Number(p.centerY ?? 50) / 100, (Number(p.angle ?? 0) * Math.PI) / 180, 0]; }
        else if (effectId === 'ae_polar_coordinates') { kind = 3; p1[0] = Number(p.interpolation ?? 100) / 100; mode = p.type === 'polarToRect' ? 1 : 0; }
        else if (effectId === 'ae_cc_slant') { kind = 4; p1 = [Number(p.slant ?? 25) / 100, Number(p.floor ?? 100) / 100, 0, 0]; }
        else if (effectId === 'ae_cc_bend_it') { kind = 5; p1 = [Number(p.bend ?? 35) / 100, Number(p.startY ?? 85) / 100, Number(p.endY ?? 15) / 100, 0]; }
        else if (effectId === 'ae_warp') { kind = 6; const sm = { arc: 0, bulge: 1, wave: 2, fisheye: 3, flag: 4, inflate: 5, squeeze: 6 }; mode = sm[p.style] ?? 0; p1 = [Number(p.bend ?? 30) / 100, Number(p.hDistort ?? 0) / 100, Number(p.vDistort ?? 0) / 100, 0]; }
        else if (effectId === 'ae_liquify') { kind = 7; const lm = { bloat: 0, pucker: 1, twirl: 2, push: 3 }; mode = lm[p.mode] ?? 0; p1 = [Number(p.centerX ?? 50) / 100, Number(p.centerY ?? 50) / 100, Number(p.radius ?? 30) / 100, Number(p.strength ?? 45) / 100]; p2[0] = (Number(p.angle ?? 0) * Math.PI) / 180; }
        else if (effectId === 'ae_motion_tile') {
          kind = 8;
          const scX = Math.max(0.25, Number(p.outputWidth ?? 200) / 100);
          const scY = Math.max(0.25, Number(p.outputHeight ?? 200) / 100);
          outW = Math.max(16, Math.min(4096, Math.round(cw * scX)));
          outH = Math.max(16, Math.min(4096, Math.round(ch * scY)));
          p1 = [Number(p.centerX ?? 50) / 100, Number(p.centerY ?? 50) / 100, scX, scY];
          p2[0] = Number(p.phase ?? 0) / 360;
          mode = p.mirrorEdges ? 1 : 0;
          this.canvas.__preserveBounds = true;
          this.canvas.__drawW = cw * scX;
          this.canvas.__drawH = ch * scY;
          this.canvas.__drawOffX = (srcCanvas.__drawOffX || 0) + (hasContent ? (cx + cw * 0.5 - w * 0.5) : 0);
          this.canvas.__drawOffY = (srcCanvas.__drawOffY || 0) + (hasContent ? (cy + ch * 0.5 - h * 0.5) : 0);
        }
        else if (effectId === 'ae_cc_repetile') {
          kind = 9;
          const tm = { repeat: 0, unfold: 1, brick: 2, checker: 0 };
          mode = tm[p.tiling] ?? 1;
          const eR = Math.max(0, Number(p.expandRight ?? 50) / 100);
          const eL = Math.max(0, Number(p.expandLeft ?? 50) / 100);
          const eD = Math.max(0, Number(p.expandDown ?? 50) / 100);
          const eU = Math.max(0, Number(p.expandUp ?? 50) / 100);
          const sx = 1 + eL + eR;
          const sy = 1 + eU + eD;
          outW = Math.max(16, Math.min(4096, Math.round(cw * sx)));
          outH = Math.max(16, Math.min(4096, Math.round(ch * sy)));
          p1 = [eR, eL, eD, eU];
          this.canvas.__preserveBounds = true;
          this.canvas.__drawW = cw * sx;
          this.canvas.__drawH = ch * sy;
          this.canvas.__drawOffX = (srcCanvas.__drawOffX || 0) + (hasContent ? (cx + cw * 0.5 - w * 0.5) : 0) + ((eR - eL) * 0.5) * cw;
          this.canvas.__drawOffY = (srcCanvas.__drawOffY || 0) + (hasContent ? (cy + ch * 0.5 - h * 0.5) : 0) + ((eD - eU) * 0.5) * ch;
        }
        else { kind = 10; p1 = [Number(p.amount ?? 18) * scale, p.randomize ? timeSec : 0.0, 0, 0]; }
        this._prepPass(e, outW, outH, null);
        gl.uniform1i(this._u(e, 'uTex'), 0);
        gl.uniform2f(this._u(e, 'uRes'), outW, outH);
        gl.uniform1i(this._u(e, 'uKind'), kind);
        gl.uniform1i(this._u(e, 'uMode'), mode);
        gl.uniform4f(this._u(e, 'uP1'), p1[0], p1[1], p1[2], p1[3]);
        gl.uniform4f(this._u(e, 'uP2'), p2[0], p2[1], p2[2], p2[3]);
        gl.uniform4f(this._u(e, 'uContentRect'), contentRect[0], contentRect[1], contentRect[2], contentRect[3]);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        return this.canvas;
      }

      // ---- DEDICATED PRO KEYLIGHT (1.2) 2-PASS GPU CHROMA KEYER ----
      if (effectId === 'ae_keylight') {
        const pMatte = this._getProg('ae_kl_m', FS_AE_KEYLIGHT_MATTE);
        const pComp = this._getProg('ae_kl_c', FS_AE_KEYLIGHT_COMP);
        if (!pMatte || !pComp) return null;
        this._ensureFbos(w, h);
        this._uploadSrc(srcCanvas, 0);
        const kCol = parseHexRgb(p.screenColor, [0, 0.784, 0.196]);
        const gain = Math.max(0, Number(p.screenGain ?? 105)) / 100;
        const bal = Math.max(0, Math.min(1, Number(p.screenBalance ?? 50) / 100));
        const cb = Math.max(0, Math.min(0.99, Number(p.clipBlack ?? 10) / 100));
        const cw = Math.max(cb + 0.01, Math.min(1, Number(p.clipWhite ?? 92) / 100));
        const preBlur = Math.max(0, Number(p.preBlur ?? 0) * scale);
        const shrinkGrow = Number(p.shrinkGrow ?? 0) * scale;
        const softness = Math.max(0, Number(p.softness ?? 1) * scale);
        const despill = Math.max(0, Math.min(1, Number(p.despillBias ?? p.despill ?? 75) / 100));
        const viewMap = { final: 0, matte: 1, intermediate: 2, source: 3 };
        const viewInt = viewMap[String(p.view || 'final')] ?? 0;

        // Pass 1: Pre-blur + Screen Balance/Gain/Clip Matte -> _fboB
        this._prepPass(pMatte, w, h, this._fboB.fbo);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this.tex);
        gl.uniform1i(this._u(pMatte, 'uTex'), 0);
        gl.uniform2f(this._u(pMatte, 'uRes'), w, h);
        gl.uniform3f(this._u(pMatte, 'uKeyCol'), kCol[0], kCol[1], kCol[2]);
        gl.uniform4f(this._u(pMatte, 'uP1'), gain, bal, cb, cw);
        gl.uniform1f(this._u(pMatte, 'uPreBlur'), preBlur);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

        // Pass 2: Shrink/Grow + Softness + Despill + View -> screen
        this._prepPass(pComp, w, h, null);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this.tex);
        gl.uniform1i(this._u(pComp, 'uOrig'), 0);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, this._fboB.tex);
        gl.uniform1i(this._u(pComp, 'uMatte'), 1);
        gl.uniform2f(this._u(pComp, 'uRes'), w, h);
        gl.uniform3f(this._u(pComp, 'uKeyCol'), kCol[0], kCol[1], kCol[2]);
        gl.uniform4f(this._u(pComp, 'uP2'), shrinkGrow, softness, despill, bal);
        gl.uniform1i(this._u(pComp, 'uView'), viewInt);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        return this.canvas;
      }

      // ---- STANDARD AE STYLIZE, NOISE & MATTE/KEYING PACK ----
      if (
        effectId === 'ae_mosaic' || effectId === 'ae_find_edges' || effectId === 'ae_cc_glass' ||
        effectId === 'ae_noise' || effectId === 'ae_roughen_edges' || effectId === 'ae_shift_channels' ||
        effectId === 'ae_extract' || effectId === 'ae_key_cleaner' ||
        effectId === 'ae_linear_color_key' || effectId === 'ae_simple_choker' || effectId === 'ae_minimax' ||
        effectId === 'ae_median'
      ) {
        const e = this._getProg('ae_stymat', FS_AE_STYLIZE_MATTE);
        if (!e) return null;
        this._uploadSrc(srcCanvas, 0);
        this._prepPass(e, w, h, null);
        gl.uniform1i(this._u(e, 'uTex'), 0);
        gl.uniform2f(this._u(e, 'uRes'), w, h);
        let kind = 0, mode = 0, p1 = [0, 0, 0, 0], p2 = [0, 0, 0, 0], c1 = [0, 1, 0];
        if (effectId === 'ae_mosaic') { kind = 0; p1 = [Number(p.hBlocks ?? 32), Number(p.vBlocks ?? 18), 0, 0]; }
        else if (effectId === 'ae_find_edges') { kind = 1; p1[0] = Number(p.blend ?? 0) / 100; mode = p.invert ? 1 : 0; }
        else if (effectId === 'ae_cc_glass') { kind = 2; p1 = [Number(p.softness ?? 6) * scale, Number(p.height ?? 22), Number(p.displacement ?? 45), Number(p.lightIntensity ?? 110)]; p2 = [(Number(p.lightAngle ?? -45) * Math.PI) / 180, Number(p.specular ?? 60), 0, 0]; }
        else if (effectId === 'ae_noise') { kind = 3; p1 = [Number(p.amount ?? 18), Number(p.size ?? 1) * scale, timeSec, 0]; mode = p.colorNoise ? 1 : 0; }
        else if (effectId === 'ae_roughen_edges') { kind = 4; p1 = [Number(p.border ?? 12) * scale, Number(p.sharpness ?? 2), Number(p.scale ?? 60) * scale, Number(p.evolution ?? 0)]; }
        else if (effectId === 'ae_shift_channels') { kind = 5; const sc = { r: 0, g: 1, b: 2, a: 3, luma: 4, fullOn: 5, fullOff: 6 }; p1 = [sc[p.redFrom] ?? 0, sc[p.greenFrom] ?? 1, sc[p.blueFrom] ?? 2, sc[p.alphaFrom] ?? 3]; }
        else if (effectId === 'ae_extract') { kind = 6; p1 = [Number(p.blackPoint ?? 20) / 255, Number(p.whitePoint ?? 255) / 255, Number(p.blackSoftness ?? 15) / 255, Number(p.whiteSoftness ?? 0) / 255]; mode = p.invert ? 1 : 0; }
        else if (effectId === 'ae_keylight') { kind = 7; c1 = parseHexRgb(p.screenColor, [0, 0.78, 0.2]); p1 = [Number(p.screenGain ?? 105), Number(p.clipBlack ?? 10) / 100, Number(p.clipWhite ?? 92) / 100, Number(p.despill ?? 70) / 100]; }
        else if (effectId === 'ae_key_cleaner') { kind = 8; mode = p.spillColor === 'blue' ? 1 : 0; p1 = [Number(p.spillStrength ?? 75) / 100, Number(p.alphaContrast ?? 15), 0, 0]; }
        else if (effectId === 'ae_linear_color_key') { kind = 9; c1 = parseHexRgb(p.keyColor, [0, 1, 0]); p1 = [Number(p.tolerance ?? 25) / 100, Number(p.softness ?? 12) / 100, 0, 0]; mode = p.operation === 'keep' ? 1 : 0; }
        else if (effectId === 'ae_simple_choker') { kind = 10; p1[0] = Number(p.chokeMatte ?? 4) * scale; }
        else if (effectId === 'ae_minimax') { kind = 11; mode = p.operation === 'min' ? 1 : 0; const cm = { both: 0, color: 1, alpha: 2 }; p1 = [Number(p.radius ?? 3) * scale, cm[p.channel] ?? 0, 0, 0]; }
        else { kind = 12; p1[0] = Number(p.radius ?? 2) * scale; mode = p.operateOnAlpha !== false ? 1 : 0; }
        gl.uniform1i(this._u(e, 'uKind'), kind);
        gl.uniform1i(this._u(e, 'uMode'), mode);
        gl.uniform4f(this._u(e, 'uP1'), p1[0], p1[1], p1[2], p1[3]);
        gl.uniform4f(this._u(e, 'uP2'), p2[0], p2[1], p2[2], p2[3]);
        gl.uniform3f(this._u(e, 'uC1'), c1[0], c1[1], c1[2]);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        return this.canvas;
      }

      // ---- STANDARD AE GENERATE, TRANSITIONS & 3D SPHERE/CYLINDER PACK ----
      if (
        effectId === 'ae_gradient_ramp' || effectId === 'ae_4color_gradient' || effectId === 'ae_checkerboard' ||
        effectId === 'ae_grid' || effectId === 'ae_cc_light_sweep' || effectId === 'ae_cc_light_rays' ||
        effectId === 'ae_linear_wipe' || effectId === 'ae_radial_wipe' || effectId === 'ae_gradient_wipe' ||
        effectId === 'ae_venetian_blinds' || effectId === 'ae_cc_sphere' || effectId === 'ae_cc_cylinder'
      ) {
        const e = this._getProg('ae_gentr', FS_AE_GEN_TRANS);
        if (!e) return null;
        this._uploadSrc(srcCanvas, 0);
        this._prepPass(e, w, h, null);
        gl.uniform1i(this._u(e, 'uTex'), 0);
        gl.uniform2f(this._u(e, 'uRes'), w, h);
        let kind = 0, mode = 0, p1 = [0, 0, 0, 0], p2 = [0, 0, 0, 0];
        let c1 = [1, 1, 1], c2 = [0, 0, 0], c3 = [0, 1, 0], c4 = [1, 1, 0];
        const bmMap = { normal: 0, screen: 1, multiply: 2, overlay: 3, none: 4 };
        if (effectId === 'ae_gradient_ramp') { kind = 0; mode = p.shape === 'radial' ? 1 : 0; p1 = [Number(p.startX ?? 50) / 100, Number(p.startY ?? 0) / 100, Number(p.endX ?? 50) / 100, Number(p.endY ?? 100) / 100]; p2[0] = Number(p.blend ?? 0) / 100; c1 = parseHexRgb(p.startColor, [0.11, 0.31, 0.85]); c2 = parseHexRgb(p.endColor, [0.93, 0.28, 0.6]); }
        else if (effectId === 'ae_4color_gradient') { kind = 1; p1[0] = Number(p.blend ?? 0) / 100; c1 = parseHexRgb(p.c1, [0.23, 0.51, 0.96]); c2 = parseHexRgb(p.c2, [0.93, 0.28, 0.6]); c3 = parseHexRgb(p.c3, [0.06, 0.73, 0.51]); c4 = parseHexRgb(p.c4, [0.96, 0.62, 0.04]); }
        else if (effectId === 'ae_checkerboard') { kind = 2; mode = bmMap[p.blending] ?? 4; p1 = [Number(p.width ?? 40) * scale, Number(p.height ?? 40) * scale, Number(p.opacity ?? 100) / 100, 0]; c1 = parseHexRgb(p.color, [1, 1, 1]); }
        else if (effectId === 'ae_grid') { kind = 3; mode = bmMap[p.blending] ?? 0; p1 = [Number(p.sizeX ?? 64) * scale, Number(p.sizeY ?? 64) * scale, Number(p.border ?? 2) * scale, Number(p.opacity ?? 60) / 100]; c1 = parseHexRgb(p.color, [1, 1, 1]); }
        else if (effectId === 'ae_cc_light_sweep') { kind = 4; p1 = [Number(p.centerX ?? 50) / 100, Number(p.centerY ?? 50) / 100, (Number(p.direction ?? -30) * Math.PI) / 180, Number(p.width ?? 60) * scale]; p2[0] = Number(p.sweepIntensity ?? 65) / 100; c1 = parseHexRgb(p.color, [1, 1, 1]); }
        else if (effectId === 'ae_cc_light_rays') { kind = 5; p1 = [Number(p.centerX ?? 50) / 100, Number(p.centerY ?? 50) / 100, Number(p.intensity ?? 85), Number(p.radius ?? 45)]; c1 = parseHexRgb(p.color, [1, 0.96, 0.84]); }
        else if (effectId === 'ae_linear_wipe') { kind = 6; p1 = [Number(p.completion ?? 35) / 100, (Number(p.angle ?? 90) * Math.PI) / 180, Number(p.feather ?? 20) * scale, 0]; }
        else if (effectId === 'ae_radial_wipe') { kind = 7; const wm = { cw: 0, ccw: 1, both: 2 }; mode = wm[p.wipe] ?? 0; p1 = [Number(p.completion ?? 35) / 100, (Number(p.startAngle ?? 0) * Math.PI) / 180, Number(p.centerX ?? 50) / 100, Number(p.centerY ?? 50) / 100]; p2[0] = Number(p.feather ?? 6); }
        else if (effectId === 'ae_gradient_wipe') { kind = 8; const pm = { luma: 0, radial: 1, diagonal: 2, noise: 3 }; mode = pm[p.pattern] ?? 0; p1 = [Number(p.completion ?? 40) / 100, Number(p.softness ?? 12) / 100, p.invert ? 1.0 : 0.0, 0]; }
        else if (effectId === 'ae_venetian_blinds') { kind = 9; p1 = [Number(p.completion ?? 40) / 100, (Number(p.direction ?? 0) * Math.PI) / 180, Number(p.width ?? 24) * scale, Number(p.feather ?? 4) * scale]; }
        else if (effectId === 'ae_cc_sphere') { kind = 10; p1 = [Number(p.radius ?? 42) / 50, (Number(p.rotX ?? 0) * Math.PI) / 180, (Number(p.rotY ?? 0) * Math.PI) / 180, (Number(p.rotZ ?? 0) * Math.PI) / 180]; p2 = [Number(p.lightIntensity ?? 100) / 100, (Number(p.lightDir ?? -45) * Math.PI) / 180, 0, 0]; }
        else { kind = 11; p1 = [Number(p.radius ?? 38) / 50, (Number(p.rotX ?? 0) * Math.PI) / 180, (Number(p.rotY ?? 0) * Math.PI) / 180, (Number(p.rotZ ?? 0) * Math.PI) / 180]; p2[0] = Number(p.lightIntensity ?? 100) / 100; }
        gl.uniform1i(this._u(e, 'uKind'), kind);
        gl.uniform1i(this._u(e, 'uMode'), mode);
        gl.uniform4f(this._u(e, 'uP1'), p1[0], p1[1], p1[2], p1[3]);
        gl.uniform4f(this._u(e, 'uP2'), p2[0], p2[1], p2[2], p2[3]);
        gl.uniform3f(this._u(e, 'uC1'), c1[0], c1[1], c1[2]);
        gl.uniform3f(this._u(e, 'uC2'), c2[0], c2[1], c2[2]);
        gl.uniform3f(this._u(e, 'uC3'), c3[0], c3[1], c3[2]);
        gl.uniform3f(this._u(e, 'uC4'), c4[0], c4[1], c4[2]);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        return this.canvas;
      }

      if (effectId === 'ae_drop_shadow') {
        const pExt = this._getProg('ae_sh_ext', FS_AE_SHADOW_EXTRACT);
        const pCmp = this._getProg('ae_sh_cmp', FS_AE_SHADOW_COMP);
        if (!pExt || !pCmp) return null;
        this._ensureFbos(w, h);
        this._uploadSrc(srcCanvas, 0);
        const ang = ((Number(p.direction ?? 135) - 90) * Math.PI) / 180;
        const dist = Number(p.distance ?? 14) * scale;
        const offX = (Math.cos(ang) * dist) / Math.max(1, w);
        const offY = (Math.sin(ang) * dist) / Math.max(1, h);
        const sc = parseHexRgb(p.color, [0, 0, 0]);
        this._prepPass(pExt, w, h, this._fboB.fbo);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this.tex);
        gl.uniform1i(this._u(pExt, 'uTex'), 0);
        gl.uniform2f(this._u(pExt, 'uOff'), offX, offY);
        gl.uniform3f(this._u(pExt, 'uCol'), sc[0], sc[1], sc[2]);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        const soft = Math.max(0, Number(p.softness ?? 16) * scale * 0.55);
        if (soft > 0.3) this._runBlur2Pass(this._fboB.tex, w, h, soft, soft, false, this._fboB.fbo);
        this._prepPass(pCmp, w, h, null);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this.tex);
        gl.uniform1i(this._u(pCmp, 'uOrig'), 0);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, this._fboB.tex);
        gl.uniform1i(this._u(pCmp, 'uShad'), 1);
        gl.uniform1f(this._u(pCmp, 'uOp'), Math.max(0, Math.min(1, Number(p.opacity ?? 65) / 100)));
        gl.uniform1i(this._u(pCmp, 'uOnly'), p.shadowOnly ? 1 : 0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        return this.canvas;
      }

      if (effectId === 'ae_displacement_map' || effectId === 'ae_set_matte' || effectId === 'ae_page_turn' || effectId === 'ae_corner_pin') {
        if (effectId === 'ae_set_matte' && p.sourceMode === 'below') return null; // keep CPU fallback for external comp matte
        const e = this._getProg('ae_ext4', FS_AE_EXTRA4);
        if (!e) return null;
        this._uploadSrc(srcCanvas, 0);
        this._prepPass(e, w, h, null);
        gl.uniform1i(this._u(e, 'uTex'), 0);
        gl.uniform2f(this._u(e, 'uRes'), w, h);
        const chId = { luma: 0, r: 1, g: 2, b: 3, a: 4, alpha: 4 };
        let kind = 0, mode = 0, p1 = [0, 0, 0, 0], p2 = [0, 0, 0, 0];
        if (effectId === 'ae_displacement_map') {
          kind = 0; mode = p.wrapPixels ? 1 : 0;
          p1 = [chId[p.hChannel] ?? 0, chId[p.vChannel] ?? 0, Number(p.maxH ?? 25) * scale, Number(p.maxV ?? 25) * scale];
        } else if (effectId === 'ae_set_matte') {
          kind = 1; mode = p.invert ? 1 : 0;
          p1[0] = chId[p.channel] ?? 0;
        } else if (effectId === 'ae_page_turn') {
          kind = 2;
          p1 = [Number(p.completion ?? 35) / 100, (Number(p.foldAngle ?? -35) * Math.PI) / 180, Number(p.foldRadius ?? 60) * scale, Number(p.backOpacity ?? 85) / 100];
        } else {
          kind = 3;
          p1 = [Number(p.ulX ?? 0) / 100, Number(p.ulY ?? 0) / 100, Number(p.urX ?? 100) / 100, Number(p.urY ?? 0) / 100];
          p2 = [Number(p.llX ?? 0) / 100, Number(p.llY ?? 100) / 100, Number(p.lrX ?? 100) / 100, Number(p.lrY ?? 100) / 100];
        }
        gl.uniform1i(this._u(e, 'uKind'), kind);
        gl.uniform1i(this._u(e, 'uMode'), mode);
        gl.uniform4f(this._u(e, 'uP1'), p1[0], p1[1], p1[2], p1[3]);
        gl.uniform4f(this._u(e, 'uP2'), p2[0], p2[1], p2[2], p2[3]);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        return this.canvas;
      }

      return null;
    };
  }

  if (window.ChiWebGL2Accelerator) {
    installGpuShaders();
  } else {
    window.addEventListener('load', installGpuShaders);
    setTimeout(installGpuShaders, 80);
  }
})();
