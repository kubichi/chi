/**
 * Grainrad Offline Extended Effects Engine (am-effects.js)
 * Self-contained local WebGL2 + Canvas2D effect library & UI schemas.
 * 100% offline, zero external network requests.
 */
(function () {
  "use strict";

  const __factories = new Map();
  const __rawEntries = [
[[64764,85534,32260,10308,3818,62940,99672,51067,3134,16986,3574,20118,45840,15216,17083,5428,145,29367,66084], e=>{"use strict";e.s(["STYLE_POOLS",0,{"block-chars":"█▓▒░ ",lines:"▌▍▎▏",diagonal:"╳╲⟍\\⋱",cross:"╋┼+× ",diamond:"⬥◆◇⋄ "}],64764),e.s(["drawCharFx",0,function(e,t,n,r,a,i,o,l,s,d,c){if(l<=0)return;let u=c.postEffects.charBloom,h=c.postEffects.charChroma,f=u&&u.enabled,m=h&&h.enabled,g=d||0,p=!!c.animated;if(f||g>.05){let d=Math.min(1.4,(f?(u.intensity||60)/100:0)+1.1*g),c=(a+i+o)/765;if(d>.05&&(c>(p?.2:.1)||g>.05)){let u=Math.round(a),h=Math.round(i),f=Math.round(o),m=Math.min(1,.45*d+.55*d*Math.max(c,g));if(e.shadowColor=`rgba(${u}, ${h}, ${f}, ${m})`,p)e.shadowBlur=Math.min(.8*s,Math.max(2,s*(.4+.8*d))),e.fillStyle=`rgba(${u}, ${h}, ${f}, ${Math.max(l,.5)*(.4+.6*d)})`,e.fillText(t,n,r),e.shadowBlur=0;else{let a=e.shadowBlur;e.shadowBlur=Math.max(2,s*(.6+1.6*d)),e.fillStyle=`rgba(${u}, ${h}, ${f}, ${Math.max(l,.5)*(.4+.6*d)})`,e.fillText(t,n,r),e.shadowBlur=Math.max(1,s*(.25+.7*d)),e.fillText(t,n,r),e.shadowBlur=a}}}if(m){let d=c.fontSize>0?s/c.fontSize:1,u=(h.offset||3)*d,f=e.globalCompositeOperation;e.globalCompositeOperation="lighter",e.fillStyle=`rgba(${Math.round(a)}, 0, 0, ${l})`,e.fillText(t,n-u,r),e.fillStyle=`rgba(0, ${Math.round(i)}, 0, ${l})`,e.fillText(t,n,r),e.fillStyle=`rgba(0, 0, ${Math.round(o)}, ${l})`,e.fillText(t,n+u,r),e.globalCompositeOperation=f}else e.fillStyle=`rgba(${Math.round(a)}, ${Math.round(i)}, ${Math.round(o)}, ${l})`,e.fillText(t,n,r)}],85534);let t=!1,n=null,r=null,a=null,i=null,o=null,l=null,s=null,d=null,c=null,u=null,h=null,f=null,m=!1,g=-1,p=0,b=0,y=0,M=0,v=new Map,x=new Float32Array(28672),w=0,S=`#version 300 es
layout(location=0) in vec2 aCorner;   // unit quad 0..1
layout(location=1) in vec3 aPos;      // x, y (canvas px), atlas slot index
layout(location=2) in vec4 aColor;
uniform vec2 uScale;                  // 2/w, -2/h
uniform vec2 uSlot;                   // slot size in px (also quad size)
uniform vec3 uGrid;                   // slots per row, 1/texW, 1/texH
out vec2 vUV;
out vec4 vColor;
void main() {
  vec2 px = aPos.xy + aCorner * uSlot;
  gl_Position = vec4(px * uScale + vec2(-1.0, 1.0), 0.0, 1.0);
  float col = mod(aPos.z, uGrid.x);
  float row = floor(aPos.z / uGrid.x);
  vUV = (vec2(col, row) + aCorner) * uSlot * uGrid.yz;
  vColor = aColor;
}`,T=`#version 300 es
precision mediump float;
uniform sampler2D uTex;
in vec2 vUV;
in vec4 vColor;
out vec4 outColor;
void main() {
  float a = texture(uTex, vUV).a * vColor.a;
  outColor = vec4(vColor.rgb * a, a);   // premultiplied
}`;function P(e,t,n){let r=e.createShader(t);return r?(e.shaderSource(r,n),e.compileShader(r),e.getShaderParameter(r,e.COMPILE_STATUS))?r:(console.warn("webglGlyphs shader error:",e.getShaderInfoLog(r)),e.deleteShader(r),null):null}e.s(["glyphBatchBegin",0,function(e,x,A){if(!function(){if(t)return!1;let e=window;if(void 0!==e.__WEBGL_GLYPHS)return!!e.__WEBGL_GLYPHS;if(null===n)try{n="0"!==new URLSearchParams(window.location.search).get("webgl")}catch{n=!0}return n}()||!function(){if(a)return!0;if(t||"u"<typeof document)return!1;try{(r=document.createElement("canvas")).addEventListener("webglcontextlost",()=>{t=!0});let e=r.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1});if(!e)return t=!0,!1;let n=P(e,e.VERTEX_SHADER,S),u=P(e,e.FRAGMENT_SHADER,T);if(!n||!u)return t=!0,!1;let h=e.createProgram();if(!h)return t=!0,!1;if(e.attachShader(h,n),e.attachShader(h,u),e.linkProgram(h),!e.getProgramParameter(h,e.LINK_STATUS))return console.warn("webglGlyphs link error:",e.getProgramInfoLog(h)),t=!0,!1;let m=e.createVertexArray();e.bindVertexArray(m);let g=e.createBuffer();return e.bindBuffer(e.ARRAY_BUFFER,g),e.bufferData(e.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0),l=e.createBuffer(),e.bindBuffer(e.ARRAY_BUFFER,l),e.enableVertexAttribArray(1),e.vertexAttribPointer(1,3,e.FLOAT,!1,28,0),e.vertexAttribDivisor(1,1),e.enableVertexAttribArray(2),e.vertexAttribPointer(2,4,e.FLOAT,!1,28,12),e.vertexAttribDivisor(2,1),f=e.createTexture(),e.bindTexture(e.TEXTURE_2D,f),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.useProgram(h),e.uniform1i(e.getUniformLocation(h,"uTex"),0),s=e.getUniformLocation(h,"uScale"),d=e.getUniformLocation(h,"uSlot"),c=e.getUniformLocation(h,"uGrid"),e.enable(e.BLEND),e.blendFunc(e.ONE,e.ONE_MINUS_SRC_ALPHA),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),a=e,i=h,o=m,!0}catch(e){return console.warn("webglGlyphs init failed:",e),t=!0,!1}}()||(M>0&&v.size>=M&&(g=-1),u||((u=document.createElement("canvas")).width=2048,u.height=2048,h=u.getContext("2d",{willReadFrequently:!1})),!h||(g!==A&&(g=A,p=Math.ceil(1.1*A)+4,b=Math.ceil(1.3*A)+4,M=(y=Math.floor(2048/p))*Math.floor(2048/b),v.clear(),h.clearRect(0,0,2048,2048),h.font=`${A}px "Courier New", Courier, monospace`,h.textBaseline="top",h.fillStyle="#fff",m=!0),0)||M<=0))return!1;let C=a;return r.width!==e&&(r.width=e),r.height!==x&&(r.height=x),C.drawingBufferWidth===e&&C.drawingBufferHeight===x&&(C.viewport(0,0,e,x),w=0,!0)},"glyphBatchFlush",0,function(e){let t=a;t&&r&&0!==w&&(t.clearColor(0,0,0,0),t.clear(t.COLOR_BUFFER_BIT),m&&(t.bindTexture(t.TEXTURE_2D,f),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,u),m=!1),t.useProgram(i),t.bindVertexArray(o),t.bindBuffer(t.ARRAY_BUFFER,l),t.bufferData(t.ARRAY_BUFFER,x.subarray(0,7*w),t.DYNAMIC_DRAW),t.uniform2f(s,2/r.width,-2/r.height),t.uniform2f(d,p,b),t.uniform3f(c,y,48828125e-11,48828125e-11),t.drawArraysInstanced(t.TRIANGLE_STRIP,0,4,w),e.drawImage(r,0,0),w=0)},"glyphBatchPush",0,function(e,t,n,r,a,i,o){if(o<=0)return!0;let l=function(e){let t=v.get(e);if(void 0!==t)return t;if(v.size>=M||!h)return -1;t=v.size,v.set(e,t);let n=t%y*p,r=Math.floor(t/y)*b;return h.fillText(e,n+2,r+2),m=!0,t}(e);if(l<0)return!1;if(7*w>=x.length){let e=new Float32Array(2*x.length);e.set(x),x=e}let s=7*w;return x[s]=t-2,x[s+1]=n-2,x[s+2]=l,x[s+3]=r<=0?0:r>=255?1:r/255,x[s+4]=a<=0?0:a>=255?1:a/255,x[s+5]=i<=0?0:i>=255?1:i/255,x[s+6]=o>=1?1:o,w++,!0}],32260);let A=!1,C=null;e.s(["cancelTextCapture",0,function(){A=!1,C=null},"requestTextCapture",0,function(){A=!0,C=null},"takeTextCapture",0,function(){let e=C;return A=!1,C=null,e},"textCaptureBegin",0,function(e,t){return!!A&&(C={cols:e,rows:t,ch:Array(e*t).fill(" "),rgba:new Uint8ClampedArray(e*t*4),drawn:0},!0)},"textCaptureCell",0,function(e,t,n,r,a,i,o){let l=C;if(!l||e<0||t<0||e>=l.cols||t>=l.rows)return;let s=t*l.cols+e;" "===l.ch[s]&&l.drawn++,l.ch[s]=n;let d=4*s;l.rgba[d]=r,l.rgba[d+1]=a,l.rgba[d+2]=i,l.rgba[d+3]=Math.round(255*Math.max(0,Math.min(1,o)))}],10308);let E=null;function F(e){let t=new Float32Array(e*e);for(let e=0;e<t.length;e++)t[e]=Math.random();let n=new Float32Array(e*e);for(let r=0;r<e;r++)for(let a=0;a<e;a++){let i=0,o=0;for(let n=-2;n<=2;n++)for(let l=-2;l<=2;l++){let s=(a+l+e)%e;i+=t[(r+n+e)%e*e+s],o++}n[r*e+a]=i/o}let r=1/0,a=-1/0,i=new Float32Array(e*e);for(let o=0;o<e*e;o++)i[o]=t[o]-n[o],i[o]<r&&(r=i[o]),i[o]>a&&(a=i[o]);let o=new Uint8Array(e*e),l=a-r||1;for(let t=0;t<e*e;t++)o[t]=Math.round((i[t]-r)/l*255);return o}function I(e,t){return E||(E=F(128)),E[(127&t)*128+(127&e)]}function R(){return E||(E=F(128)),E}let k={right:[1,0],left:[-1,0],up:[0,-1],down:[0,1],upright:[1,-1],upleft:[-1,-1],downright:[1,1],downleft:[-1,1]};function B(e,t,n,r,a,i,o,l,s,d=.6){if((i||o)&&d>0){let r=Math.abs(i)*(l-1)+Math.abs(o)*(s-1)||1;n=n*(1-d)+((i>0?e:i<0?l-1-e:0)+(o>0?t:o<0?s-1-t:0))/r*d}let c=0x165667b1*e+0x27d4eb2f*t|0;c=Math.imul(c^c>>>13,0x4bf19f61);let u=n+(((c^=c>>>16)>>>0&65535)/65536-.5)*.06;return u>=a&&u<r}let D=new Map;function L(e,t,n,r,a){let i=D.get(e);(!i||i.sig!==t||n<i.epoch)&&(i={epoch:n,sig:t},D.set(e,i));let o=Math.max(.25,r),l=null!=a?.4*Math.max(.2,a):4.8/o,s=.5*l,d=l+s+l,c=(n-i.epoch)/1e3%d;c<0&&(c+=d);let u=1.06,h=0;if(c<l){let e=c/l;u=(1-(1-e)*(1-e))*1.06}else{if(c<l+s)return{level:1.06,hide:0,complete:!0};let e=(c-l-s)/l;h=(1-(1-e)*(1-e))*1.06}return{level:u,hide:h,complete:!1}}let _={gain:.5,bands:1,width:.42,sharp:2.6,shoulder:.1,structure:.45,lumGamma:1.15,sparkle:.25,twinkle:2,tint:[1,.99,.95],iridescent:0,atom:()=>1},z={liquidglass:{gain:.6,bands:1,width:.6,sharp:2,shoulder:.14,structure:.55,lumGamma:.85,sparkle:.14,tint:[.86,.94,1],iridescent:.12},frostedglass:{gain:.55,bands:1,width:.7,sharp:1.6,shoulder:.06,structure:.3,lumGamma:.9,sparkle:.9,twinkle:4,tint:[.97,.99,1],atom:(e,t)=>Math.max(1,Math.round(t/640))},waves:{gain:.55,bands:3,width:.45,sharp:2.4,shoulder:.12,structure:.6,lumGamma:.95,sparkle:.25,twinkle:3,tint:[.82,.95,1],iridescent:.1},lofi:{gain:.35,bands:1,width:.6,sharp:1.8,shoulder:.1,structure:.3,sparkle:.55,twinkle:4,tint:[1,.96,.88],atom:(e,t)=>Math.max(1,Math.round(t/700))},retrostitch:{gain:.5,bands:1,width:.45,sharp:2.4,shoulder:.1,structure:.55,lumGamma:1,sparkle:.7,twinkle:2.5,tint:[1,.97,.9],atom:(e,t)=>Math.max(2,Math.round((3+(e.stitchScreen??45)/100*8)*(t/500)))},forms:{gain:.55,bands:1,width:.4,sharp:2.8,shoulder:.12,structure:.7,lumGamma:1.1,sparkle:.3,tint:[1,.97,.9]}};var N=e.i(38848),$=e.i(85537);let O=new Set(["specimen","forensics","schematic","blueprint","topography","starburst","warpbloom","neongrid","ledmatrix","lightwind","dreamdust","edgeglow","lattice","crt","keycap","crosshatch","stippling","halftone","risograph","ukiyoe","duotone","posterize","glitch","datamosh","rgbsplit","motionblur","scanline","marble","molten","glassorb","vitrine","prism","thermal","isoextrude","hexmosaic","chrome","thinfilm","emboss","oilpaint","crystallize","lowpoly","shatter","stainedglass","cutout","lens","radialblur","halftonecmyk","mezzotint","pointillize", "isoextrude", "flowfield","engraving","comic","sketch","watercolor","warhol","truchet","flowfield","smudge","gradientmap","pinch","spherize","twirl","ripple","zigzag","polar","shear","droste","tiltshift","gaussianblur","pixelsort","anaglyph",...$.SHADER_FX_MODES]),U=new Set(["crackle","chevron"]),W=new Set(["forms"]);function H(e,t){return!(O.has(e)||W.has(e))&&("liquidglass"!==e||!t||!U.has(t))}function G(e){let t=e.animType;return W.has(e.renderMode)?"shimmer":"shimmer"!==t||H(e.renderMode,e.glassStyle)?t:"signature"}let q=new Float32Array(257),V=new Float32Array(257),Y=new Float32Array(257),X=-1,j=-1,K=e=>e<0?0:e>1?1:e,J=e=>e-Math.floor(e),Q={"cascade-lr":"right","cascade-rl":"left","cascade-tb":"down","cascade-bt":"up",diagonal:"downright","diagonal-alt":"upright"};e.s(["applyShimmer",0,function(e,t,n,r,a){if(!r.animated||null==a||"shimmer"!==G(r)||"mosaic"===r.renderMode||t<=0||n<=0)return;if("dither"===r.renderMode)return void function(e,t,n,r,a){let i=r.shimmerDir||"right",o=Math.max(200,r.animSpeed||3e3)/1e3,l=(r.animRandomness??50)/100,s=.02+.22*Math.min(1,(r.animIntensity??60)/100),{level:d,hide:c,complete:u}=L("global",`${i}|${r.animSpeed}|${r.animRandomness}|${r.renderMode}`,a,1,o);if(u)return;let h="scatter"===i?[0,0]:k[i]||k.right,f="scatter"===i?0:(.6+.3)*(1-l),m=e.getImageData(0,0,t,n),g=m.data,p=R(),b=h[0],y=h[1],M=(0!==b||0!==y)&&f>0,v=1/(Math.abs(b)*(t-1)+Math.abs(y)*(n-1)||1),x=1-f;for(let e=0;e<n;e++){let r=e*t*4,a=(127&e)*128,i=y>0?e:y<0?n-1-e:0;for(let n=0;n<t;n++){let o=r+4*n;if(0===g[o+3])continue;let l=p[a+(127&n)]/255;M&&(l=l*x+((b>0?n:b<0?t-1-n:0)+i)*v*f);let u=0x165667b1*n+0x27d4eb2f*e|0;u=Math.imul(u^u>>>13,0x4bf19f61);let h=l+(((u^=u>>>16)>>>0&65535)/65536-.5)*s;h>=c&&h<d||(g[o]=g[o+1]=g[o+2]=0)}}e.putImageData(m,0,0)}(e,t,n,r,a);let i=function(e){let t=z[e.renderMode];if(!t)return _;let n={..._,...t},r=n.tintFrom?.(e);return r&&(n.tint=r),n}(r),o=W.has(r.renderMode)?Q[(0,N.normalizeCascade)(r.animPreset)]||"down":r.shimmerDir||"right",l="scatter"===o,s=l?[0,0]:k[o]||k.right,d=s[0],c=s[1],u=a/1e3,h=Math.max(.2,(r.animSpeed||3e3)/1e3),f=K((r.animRandomness??50)/100),m=K((r.animIntensity??60)/100);if(m<=0)return;let g=l?0:1-.7*f,p=l?1:.25+1.25*f,b=K(i.sparkle*(l?1.4:.35+f)),y=.015+.07*f,M=e.getImageData(0,0,t,n),v=M.data,x=R(),w=1/(Math.abs(d)*(t-1)+Math.abs(c)*(n-1)||1),S=u/h,T=u/h*i.twinkle,P=1/Math.max(1,Math.round(i.atom(r,t))),A=i.gain*m,C=i.shoulder*m;!function(e,t){if(e!==X){let t=.25*e;for(let n=0;n<=256;n++){let r=n/256;q[n]=Math.pow(r,e),V[n]=Math.pow(r,t)}X=e}if(t!==j){for(let e=0;e<=256;e++)Y[e]=Math.pow(e/256,t);j=t}}(i.sharp,i.lumGamma);let E=1/Math.max(.02,i.width),F=1-i.structure,I=i.tint,B=I[0],D=I[1],$=I[2],O=i.iridescent;for(let e=0;e<n;e++){let r=e*t,a=(127&e)*128,o=c>0?e:c<0?n-1-e:0,l=e>0?-t:t,s=(e*P|0)*0x127409f;for(let e=0;e<t;e++){let n=4*(r+e);if(0===v[n+3])continue;let c=.00392156862745098*x[a+(127&e)],u=0,h=0,f=0;if(g>0){let n=(1-Math.abs(2*(f=J((((d>0?e:d<0?t-1-e:0)+o)*w+(c-.5)*y)*i.bands-S))-1)-(1-i.width))*E;if(n>0){let e=256*n|0;u=q[e],h=V[e]}}let m=0;if(b>0){let t=(e*P|0)*0x466f45d^s;if((65535&(t=((t=Math.imul(t^t>>>13,0x4bf19f61))^t>>>16)>>>0))/65536<b){let e=1-Math.abs(2*J(T+(t>>>16&65535)/65536)-1);if(e>.7){let t=(e-.7)*3.3333333;m=t*t}}}let M=g*u+p*m;if(M<=.002&&(C<=0||h<=u))continue;let I=v[n],R=v[n+1],k=v[n+2],L=(.299*I+.587*R+.114*k)*.00392156862745098,_=Y[256*L|0];if(_<=.002)continue;let z=n+(e>0?-4:4),N=n+4*l,U=(.299*v[z]+.587*v[z+1]+.114*v[z+2])*.00392156862745098,W=(.299*v[N]+.587*v[N+1]+.114*v[N+2])*.00392156862745098,H=L-U,G=L-W,X=Math.min(1,((H<0?-H:H)+(G<0?-G:G))*3),j=X*X*(3-2*X),K=A*M*(F+i.structure*j)*_;K>1&&(K=1);let Q=C>0?C*(h-u):0;if(K<=.002&&Q<=0)continue;let Z=B,ee=D,et=$;if(O>0&&K>.004){let e=f+.25*L,t=.5+.5*Math.cos(6.28318*e),n=.5+.5*Math.cos(6.28318*(e+.3333)),r=.5+.5*Math.cos(6.28318*(e+.6667));Z=B+(t-B)*O,ee=D+(n-D)*O,et=$+(r-$)*O}let en=I,er=R,ea=k;if(Q>0){let e=1-Q;en*=e,er*=e,ea*=e}v[n]=en+(255-en)*K*Z,v[n+1]=er+(255-er)*K*ee,v[n+2]=ea+(255-ea)*K*et}}e.putImageData(M,0,0)},"effectiveAnimType",0,G,"shimmerIsSignature",0,function(e){return W.has(e)},"shimmerSupported",0,H],3818);let Z=new Set(["characters","mixed","dots","pixel","lego","mosaic","braille","3d","block-chars","disco","shapes"]);function ee(e,t){return!!e.animated&&null!=t&&"shimmer"===e.animType&&"mosaic"===e.renderMode}[...$.SHADER_FX_DIRECTED],e.s(["applyAnimStyle",0,function(e,t,n,r,a){1},"captureAnimStyleBase",0,function(e,t,n,r,a){1}],62940),e.s(["mosaicShimmerActive",0,ee,"mosaicShimmerPass",0,function(e,t,n,r){let a,i;if(!ee(e,r)||t<=0||n<=0)return null;let o=e.shimmerDir||"right",l=Math.max(200,e.animSpeed||3e3),s=(e.animRandomness??50)/100,d=.06+.34*Math.min(1,(e.animIntensity??60)/100),c=r%l/l,u="scatter"===o?[0,0]:k[o]||k.right,h=u[0],f=u[1],m="scatter"===o||0===h&&0===f,g=1/(Math.abs(h)*(t-1)+Math.abs(f)*(n-1)||1),p=.03+.6*s,b=1/d,y=m?0:.5*p,M=-y,v=1+y,x=v-M+d;if(c<.46)a=M+c/.46*x,i=M-d;else{if(c<.52)return null;a=v+d,i=M-d+(c-.46-.06)/.48000000000000004*x}let w={alpha:1,scale:1,glint:0,shade:1};return{tile(e,r){let o,l=I(e,r)/255;o=m?l:((h>0?e:h<0?t-1-e:0)+(f>0?r:f<0?n-1-r:0))*g+(l-.5)*p;let s=(a-o)*b;if(s<=0)return w.alpha=0,w;let d=(o-i)*b;if(d<=0)return w.alpha=0,w;let c=s<d?s<1?s:1:d<1?d:1;if(c>=1)return w.alpha=1,w.scale=1,w.glint=0,w.shade=1,w;let u=c*c*(3-2*c);return w.alpha=u,w.scale=.78+.21999999999999997*u,w.glint=u*(1-u)*1.3,w.shade=.82+.18000000000000005*u,w}}}],99672);var et=e.i(88884);let en=[[0,2],[3,1]],er=[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]];function ea(e){if(1===e)return[[0]];let t=ea(e/2),n=Array.from({length:e},()=>Array(e));for(let r=0;r<e/2;r++)for(let a=0;a<e/2;a++){let i=t[r][a];n[r][a]=4*i+0,n[r][a+e/2]=4*i+2,n[r+e/2][a]=4*i+3,n[r+e/2][a+e/2]=4*i+1}return n}let ei=ea(8),eo=ea(16),el=[[24,10,12,26,35,47,49,37],[8,0,2,14,45,59,61,51],[22,6,4,16,43,57,63,53],[30,20,18,28,33,41,55,39],[34,46,48,36,25,11,13,27],[44,58,60,50,9,1,3,15],[42,56,62,52,23,7,5,17],[32,40,54,38,31,21,19,29]],es={floyd:[[1,0,7/16],[-1,1,3/16],[0,1,5/16],[1,1,1/16]],atkinson:[[1,0,1/8],[2,0,1/8],[-1,1,1/8],[0,1,1/8],[1,1,1/8],[0,2,1/8]],stucki:[[1,0,8/42],[2,0,4/42],[-2,1,2/42],[-1,1,4/42],[0,1,8/42],[1,1,4/42],[2,1,2/42],[-2,2,1/42],[-1,2,2/42],[0,2,4/42],[1,2,2/42],[2,2,1/42]],sierra:[[1,0,5/32],[2,0,3/32],[-2,1,2/32],[-1,1,4/32],[0,1,5/32],[1,1,4/32],[2,1,2/32],[-1,2,2/32],[0,2,3/32],[1,2,2/32]],sierraTwo:[[1,0,.25],[2,0,3/16],[-2,1,1/16],[-1,1,2/16],[0,1,3/16],[1,1,2/16],[2,1,1/16]],sierraLite:[[1,0,.5],[-1,1,1/4],[0,1,1/4]],burkes:[[1,0,.25],[2,0,4/32],[-2,1,2/32],[-1,1,4/32],[0,1,.25],[1,1,4/32],[2,1,2/32]],jjn:[[1,0,7/48],[2,0,5/48],[-2,1,3/48],[-1,1,5/48],[0,1,7/48],[1,1,5/48],[2,1,3/48],[-2,2,1/48],[-1,2,3/48],[0,2,5/48],[1,2,3/48],[2,2,1/48]]};function ed(e){return[parseInt((e=e.replace("#","")).slice(0,2),16),parseInt(e.slice(2,4),16),parseInt(e.slice(4,6),16)]}let ec={mono:[[0,0,0],[255,255,255]],grey4:[[0,0,0],[85,85,85],[170,170,170],[255,255,255]],grey8:Array.from({length:8},(e,t)=>{let n=Math.round(255*t/7);return[n,n,n]}),rgb3:[[0,0,0],[255,0,0],[0,255,0],[0,0,255],[255,255,0],[255,0,255],[0,255,255],[255,255,255]],gameboy:[[15,56,15],[48,98,48],[139,172,15],[155,188,15]],cga0:[[0,0,0],[85,255,85],[255,85,85],[255,255,85]],cga1:[[0,0,0],[85,255,255],[255,85,255],[255,255,255]],pico8:["#000000","#1D2B53","#7E2553","#008751","#AB5236","#5F574F","#C2C3C7","#FFF1E8","#FF004D","#FFA300","#FFEC27","#00E436","#29ADFF","#83769C","#FF77A8","#FFCCAA"].map(ed),c64:["#000000","#FFFFFF","#880000","#AAFFEE","#CC44CC","#00CC55","#0000AA","#EEEE77","#DD8855","#664400","#FF7777","#333333","#777777","#AAFF66","#0088FF","#BBBBBB"].map(ed),nes16:["#000000","#7C7C7C","#0000FC","#0000BC","#4428BC","#940084","#A80020","#A81000","#881400","#503000","#007800","#006800","#005800","#004058","#FCFCFC","#F8B800"].map(ed),cyberpunk:["#0d0221","#ff2a6d","#05d9e8","#d1f7ff"].map(ed),pastel:["#2b2d42","#8d99ae","#ef8354","#f6bd60","#f7ede2","#84a59d"].map(ed),riso:["#2a2a2a","#ff4858","#ffd23f","#1b9aaa","#f6f4e6"].map(ed),sepia:["#2b1d0e","#6b4f2a","#b08d57","#e8d8b0"].map(ed),original:null},eu=Object.keys(ec);function eh(e,t,n,r){let a=r[0],i=1/0;for(let o=0;o<r.length;o++){let l=r[o],s=e-l[0],d=t-l[1],c=n-l[2],u=s*s+d*d+c*c;u<i&&(i=u,a=l)}return a}let ef=new Set(["bayer2","bayer4","bayer8","bayer16","halftone","radial","linesH","linesV","linesD","whiteNoise","blueNoise"]),em=null,eg=null,ep=null,eb=null,ey=null,eM=null;function ev(e,t){return`${e.textItalic?"italic ":""}${e.textWeight??400} ${t}px "${e.textFont||"Inter"}", sans-serif`}function ex(e,t,n){let r=e.measureText(t).width;return n?r+n*Math.max(0,t.length-1):r}function ew(e,t,n,r){let a=String(r.textContent??"");if(!r.textEnabled||!a.trim())return null;let i=Math.max(4,(Number(r.textSize)||8)/100*n),o=Number(r.textTracking??0),l=r.textAlign??"left";e.save(),e.font=ev(r,i);let s=Number(r.textBoxW??0)*t,d=(s>0?function(e,t,n,r){let a=[];for(let i of t.split("\n")){if(!i){a.push("");continue}let t=i.split(/\s+/),o="";for(let i of t){let t=o?`${o} ${i}`:i;o&&ex(e,t,r)>n?(a.push(o),o=i):o=t}a.push(o)}return a}(e,a,s,o):a.split("\n")).map(t=>({text:t,width:ex(e,t,o)}));e.restore();let c=1.18*i,u=d.reduce((e,t)=>Math.max(e,t.width),0),h=s>0?s:u,f=d.length*c,m=Number(r.textX??.5)*t;return{lines:d,px:i,lineH:c,box:{x:"center"===l?m-h/2:"right"===l?m-h:m,y:Number(r.textY??.5)*n-f/2,w:h,h:f}}}function eS(e,t,n,r,a){t.lines.forEach((i,o)=>{let l=t.box.y+o*t.lineH+t.lineH/2,s="center"===n?t.box.x+(t.box.w-i.width)/2:"right"===n?t.box.x+(t.box.w-i.width):t.box.x;if(!r){a&&e.strokeText(i.text,s,l),e.fillText(i.text,s,l);return}let d=s;for(let t of i.text)a&&e.strokeText(t,d,l),e.fillText(t,d,l),d+=e.measureText(t).width+r})}e.s(["DITHER_ALGOS",0,["bayer2","bayer4","bayer8","bayer16","halftone","radial","linesH","linesV","linesD","whiteNoise","blueNoise","floyd","atkinson","stucki","sierraLite"],"PALETTE_NAMES",0,eu,"getPaletteHexes",0,function(e){if("original"===e||"custom"===e)return[];let t=ec[e]||ec.mono;return t?t.map(e=>`rgb(${e[0]},${e[1]},${e[2]})`):[]},"renderDitherEngine",0,function(e,t,n,r,a,i=1){let o=(0,et.effectFrame)(e)||e._bgFrameSource||e.source;if(!o)return;let l=Math.max(1,0|e.ditherScale||2),s=l*(i>0?i:1),d=Math.max(1,Math.round(n/s)),c=Math.max(1,Math.round(r/s));eM||(eM=document.createElement("canvas")),eM.width!==d&&(eM.width=d),eM.height!==c&&(eM.height=c);let u=eM.getContext("2d",{willReadFrequently:!0});u.imageSmoothingEnabled=!0,u.imageSmoothingQuality="high",u.clearRect(0,0,d,c);try{u.drawImage(o,0,0,d,c)}catch(e){return}let h=u.getImageData(0,0,d,c),f=!!(e.ditherAnimate&&a),m=0,g=0,p=0,b=0,y=0,M=0,v=0,x=0;if(f){let t=a/1e3,n=Math.min(4,null!=e.ditherAnimSpeed?e.ditherAnimSpeed:4),r=e.ditherAnimDir||"right",i=e.ditherAlgo||"floyd",o={right:[1,0],left:[-1,0],up:[0,-1],down:[0,1],upright:[1,-1],upleft:[-1,-1],downright:[1,1],downleft:[-1,1]},l=o[r]||o.right,s=l[0],d=l[1];if("linesH"===i)s=0,d=d||1;else if("linesV"===i)d=0,s=s||1;else if("linesD"===i){let e=(s+d||1)>0?1:-1;s=e,d=e}let c=[s,d],u=!!e.ditherShimmer||"shimmer"===r;if("shimmer"!==r){let e=t*n*6;m=-c[0]*e,g=-c[1]*e,p=Math.floor(e)}if(u){b=1;let t=L("dither",r+"|"+n+"|"+u+"|"+(e.ditherAlgo||"floyd")+"|"+(e.ditherPalette||"mono"),a,n);y=t.level,M=t.hide,"shimmer"!==r&&(v=c[0],x=c[1])}}!function(e,t,n){let r=t.data,a=t.width,i=t.height,o=n.algo,l=n.palette,s=n.chromaMode,d="original"===l,c=function(e,t){if("custom"===e){let e=Array.isArray(t.ditherCustomPalette)?t.ditherCustomPalette:null;if(e&&e.length>=1)return e.map(ed).filter(Boolean)}return ec[e]||ec.mono}(l,e),u=(n.strength??100)/100,h=(n.contrast??100)/100,f=((n.threshold??50)-50)*2.54;for(let e=0;e<r.length;e+=4)for(let t=0;t<3;t++){let n=((r[e+t]/255-.5)*h+.5)*255;r[e+t]=n<0?0:n>255?255:n}let m=ef.has(o),g={cellSize:n.cellSize,angle:n.angle,offsetX:0|n.offsetX,offsetY:0|n.offsetY,animFx:0|n.animFx,animFy:0|n.animFy,animFrame:0|n.animFrame,shimmer:+!!n.shimmer,shimLevel:+n.shimLevel||0,shimHide:+n.shimHide||0,shimDx:0|n.shimDx,shimDy:0|n.shimDy};if(m)for(let e=0;e<i;e++)for(let t=0;t<a;t++){let n=(e*a+t)*4;if(g.shimmer&&!B(t,e,I(t,e)/255,g.shimLevel,g.shimHide,g.shimDx,g.shimDy,a,i)){r[n]=r[n+1]=r[n+2]=0;continue}let l=(function(e,t,n,r){let a=r.cellSize,i=r.offsetX+(0|r.animFx)|0,o=r.offsetY+(0|r.animFy)|0,l=t+i,s=n+o,d=Math.max(.1,a)/8,c=Math.floor(l/d),u=Math.floor(s/d);switch(e){case"bayer2":return(en[1&u][1&c]+.5)/4*255;case"bayer4":return(er[3&u][3&c]+.5)/16*255;case"bayer8":return(ei[7&u][7&c]+.5)/64*255;case"bayer16":return(eo[15&u][15&c]+.5)/256*255;case"halftone":{let e=Math.max(.1,a)/8,t=Math.floor(l/e);return(el[7&Math.floor(s/e)][7&t]+.5)/64*255}case"radial":{let e=Math.max(2,0|a),t=(r.angle||0)*Math.PI/180,n=l,i=s;if(t){let e=Math.cos(t),r=Math.sin(t);n=l*e-s*r,i=l*r+s*e}let o=(n%e+e)%e-e/2,d=(i%e+e)%e-e/2;return Math.min(255,Math.sqrt(o*o+d*d)/(.707*e)*255)}case"linesH":{let e=Math.max(2,0|a);return(s%e+e)%e*255/e}case"linesV":{let e=Math.max(2,0|a);return(l%e+e)%e*255/e}case"linesD":{let e=Math.max(2,0|a);return((l+s)%e+e)%e*255/e}case"whiteNoise":{let e=0x466f45d*l^0x127409f*s;return e=(e^e>>>13)*0x4bf19f61,(e^=e>>>16)>>>0&255}case"blueNoise":return I(l,s);default:return 128}}(o,t,e,g)-128)*u+128-f;if(l<0?l=0:l>255&&(l=255),"luminance"===s||d){let e,t=.299*r[n]+.587*r[n+1]+.114*r[n+2];if(d)if(e=255*(t>l),t>.5){let a=e/t;r[n]=Math.min(255,r[n]*a),r[n+1]=Math.min(255,r[n+1]*a),r[n+2]=Math.min(255,r[n+2]*a)}else r[n]=r[n+1]=r[n+2]=e;else{let a=eh(e=255*(t>l),e,e,c);r[n]=a[0],r[n+1]=a[1],r[n+2]=a[2]}}else if("perChannel"===s)r[n]=255*(r[n]>l),r[n+1]=255*(r[n+1]>l),r[n+2]=255*(r[n+2]>l);else{let e=(l-128)*.5,t=eh(r[n]+e,r[n+1]+e,r[n+2]+e,c);r[n]=t[0],r[n+1]=t[1],r[n+2]=t[2]}}else{let e=es[o]||es.floyd,t=a*i;(!em||em.length<t)&&(em=new Float32Array(t),eg=new Float32Array(t),ep=new Float32Array(t),eb=new Float32Array(t),ey=new Float32Array(t));let l=em,h=eg,m=ep;for(let e=0,n=0;n<t;e+=4,n++)l[n]=r[e],h[n]=r[e+1],m[n]=r[e+2];let p=null,b=null;if("luminance"===s||d){p=eb,b=ey;for(let e=0;e<t;e++){let t=.299*l[e]+.587*h[e]+.114*m[e];p[e]=t,b[e]=t}}if(0!==f)for(let e=0;e<t;e++)l[e]+=f,h[e]+=f,m[e]+=f,p&&(p[e]+=f);if(n.animate){let e=g.animFx,t=g.animFy,n=Math.hypot(e,t)||1,r=-e/n,o=-t/n,s=2*Math.PI/30;for(let e=0;e<i;e++)for(let t=0;t<a;t++){let i=e*a+t,d=11*(.55*Math.sin((t*r+e*o-n)*s)+(I(t,e)/255*2-1)*.44999999999999996);l[i]+=d,h[i]+=d,m[i]+=d,p&&(p[i]+=d)}}for(let t=0;t<i;t++){let n=(1&t)==0,o=n?0:a-1,f=n?a:-1,y=n?1:-1;for(let M=o;M!==f;M+=y){let o=t*a+M,f=g.shimmer&&!B(M,t,I(M,t)/255,g.shimLevel,g.shimHide,g.shimDx,g.shimDy,a,i);if("luminance"===s||d){let s=p[o],f=d?s<128?0:255:eh(s,s,s,c)[0],g=(s-f)*u;if(d){let e=b[o];if(e>.5){let t=f/e;r[4*o]=Math.min(255,l[o]*t),r[4*o+1]=Math.min(255,h[o]*t),r[4*o+2]=Math.min(255,m[o]*t)}else r[4*o]=r[4*o+1]=r[4*o+2]=f}else r[4*o]=f,r[4*o+1]=f,r[4*o+2]=f;p[o]=f;for(let r=0;r<e.length;r++){let o=e[r][0]*(n?1:-1),l=e[r][1],s=e[r][2],d=M+o,c=t+l;d<0||d>=a||c>=i||(p[c*a+d]+=g*s)}}else if("perChannel"===s)for(let s of[0,1,2]){let d=0===s?l:1===s?h:m,c=d[o],f=c<128?0:255,g=(c-f)*u;d[o]=f,r[4*o+s]=f;for(let r=0;r<e.length;r++){let o=e[r][0]*(n?1:-1),l=e[r][1],s=e[r][2],c=M+o,u=t+l;c<0||c>=a||u>=i||(d[u*a+c]+=g*s)}}else{let s=l[o],d=h[o],f=m[o],g=eh(s,d,f,c),p=(s-g[0])*u,b=(d-g[1])*u,y=(f-g[2])*u;l[o]=g[0],h[o]=g[1],m[o]=g[2],r[4*o]=g[0],r[4*o+1]=g[1],r[4*o+2]=g[2];for(let r=0;r<e.length;r++){let o=e[r][0]*(n?1:-1),s=e[r][1],d=e[r][2],c=M+o,u=t+s;if(c<0||c>=a||u>=i)continue;let f=u*a+c;l[f]+=p*d,h[f]+=b*d,m[f]+=y*d}}f&&(r[4*o]=r[4*o+1]=r[4*o+2]=0)}}}}(e,h,{algo:e.ditherAlgo||"floyd",palette:e.ditherPalette||"mono",chromaMode:e.ditherChromaMode||"standard",scale:l,strength:null!=e.ditherStrength?e.ditherStrength:100,contrast:null!=e.ditherContrast?e.ditherContrast:110,threshold:null!=e.ditherThreshold?e.ditherThreshold:50,cellSize:null!=e.ditherCellSize?e.ditherCellSize:8,angle:null!=e.ditherAngle?e.ditherAngle:0,offsetX:null!=e.ditherOffsetX?e.ditherOffsetX:0,offsetY:null!=e.ditherOffsetY?e.ditherOffsetY:0,animate:f,animFx:m,animFy:g,animFrame:p,shimmer:b,shimLevel:y,shimHide:M,shimDx:v,shimDy:x}),u.putImageData(h,0,0),t.globalCompositeOperation="source-over",t.globalAlpha=1,t.imageSmoothingEnabled=!1,t.clearRect(0,0,n,r),t.drawImage(eM,0,0,d,c,0,0,n,r)}],51067);let eT=null;e.s(["drawTextLayer",0,function(e,t,n,r,a=1){let i=ew(e,t,n,r);if(!i)return;let o=r.textAlign??"left",l=Number(r.textTracking??0),s=Math.max(0,Math.min(1,(r.textOpacity??100)/100));e.save(),e.globalAlpha=s,e.font=ev(r,i.px),e.textAlign="left",e.textBaseline="middle",r.textShadow&&function(e,t,n,r,a,i,o){let l=Math.max(0,Math.min(1,(a.textShadowOpacity??45)/100));if(l<=0)return;let s=r.px/100,d=Number(a.textShadowX??0)*s,c=Number(a.textShadowY??8)*s,u=Math.max(0,Number(a.textShadowBlur??16))*s,h=Math.max(0,Number(a.textShadowSpread??0))*s,f=a.textShadowColor||"#000000",m="box"!==a.textShadowType;eT||(eT=document.createElement("canvas"));let g=eT;(g.width!==t||g.height!==n)&&(g.width=t,g.height=n);let p=g.getContext("2d");if(p.clearRect(0,0,t,n),p.font=ev(a,r.px),p.textAlign="left",p.textBaseline="middle",p.fillStyle=f,h>0&&(p.strokeStyle=f,p.lineWidth=2*h,p.lineJoin="round",p.miterLimit=2),eS(p,r,i,o,h>0),e.save(),m)for(let t=1;t<=6;t++){let n=t/6;e.globalAlpha=l*(1-.82*n)*.9,e.filter=`blur(${(.3*u+u*n*1.5).toFixed(2)}px)`,e.drawImage(g,d*n,c*n)}else e.globalAlpha=l,e.filter=u>0?`blur(${u.toFixed(2)}px)`:"none",e.drawImage(g,d,c);e.restore()}(e,t,n,i,r,o,l),e.globalAlpha=s,e.filter="none",e.fillStyle=r.textColor||"#ffffff",eS(e,i,o,l,!1),e.restore()},"layoutText",0,ew],3134);let eP=e=>Number.isFinite(e)?e<0?0:e>255?255:e:0;function eA(e){let t=e??{inBlack:0,inWhite:255,gamma:1,outBlack:0,outWhite:255,channel:"rgb"},n=eP(t.inBlack),r=eP(t.inWhite),a=Number.isFinite(t.gamma)?Math.min(9.99,Math.max(.1,t.gamma)):1,i="r"===t.channel||"g"===t.channel||"b"===t.channel?t.channel:"rgb";return{inBlack:Math.min(n,r),inWhite:Math.max(n,r),gamma:a,outBlack:eP(t.outBlack),outWhite:eP(t.outWhite),channel:i}}let eC=null,eE=null;function eF(e){let t=eA(e),n=`${t.inBlack}|${t.inWhite}|${t.gamma.toFixed(4)}|${t.outBlack}|${t.outWhite}|${t.channel}`;if(n===eC)return eE;let r=null;if(function(e){if(!e)return!1;let t=eA(e);return 0!==t.inBlack||255!==t.inWhite||0!==t.outBlack||255!==t.outWhite||Math.abs(t.gamma-1)>1e-4}(t)){let e=new Uint8Array(256),n=t.inWhite-t.inBlack,a=t.outWhite-t.outBlack,i=1/t.gamma;for(let r=0;r<256;r++){let o;o=n>0?(o=(r-t.inBlack)/n)<=0?0:o>=1?1:Math.pow(o,i):r<t.inBlack?0:1,e[r]=Math.round(t.outBlack+o*a)}r=e}return eC=n,eE=r,r}e.s(["GAMMA_MAX",0,9.99,"GAMMA_MIN",0,.1,"applyLevelsToContext",0,function(e,t,n,r){if(t<=0||n<=0||!eF(r))return;let a=e.getImageData(0,0,t,n);!function(e,t){let n=eF(t);if(!n)return;let r=e.data,a=r.length,i=eA(t).channel;if("rgb"===i){for(let e=0;e<a;e+=4)r[e]=n[r[e]],r[e+1]=n[r[e+1]],r[e+2]=n[r[e+2]];return}let o="r"===i?0:"g"===i?1:2;for(let e=o;e<a;e+=4)r[e]=n[r[e]]}(a,r),e.putImageData(a,0,0)},"computeHistogram",0,function(e,t=1){let n=Array(256).fill(0),r=e.data,a=r.length,i=4*Math.max(1,Math.floor(Number.isFinite(t)?t:1));for(let e=0;e<a;e+=i){if(0===r[e+3])continue;let t=.299*r[e]+.587*r[e+1]+.114*r[e+2]+.5|0;n[t]++}return n}],16986);let eI=e=>Number.isFinite(e)?e<0?0:e>1?1:e:0;function eR(){return[{x:0,y:0},{x:1,y:1}]}function ek(e){let t=(Array.isArray(e)?e:[]).filter(e=>e&&Number.isFinite(e.x)&&Number.isFinite(e.y)).map(e=>({x:eI(e.x),y:eI(e.y)})).sort((e,t)=>e.x-t.x);return t.length<2?eR():t}function eB(e){let t=e.length,n=Array(t).fill(0);if(t<2)return n;let r=[],a=[];for(let n=0;n<t-1;n++){let t=e[n+1].x-e[n].x;r.push(t),a.push(t>0?(e[n+1].y-e[n].y)/t:0)}n[0]=a[0],n[t-1]=a[t-2];for(let e=1;e<t-1;e++){if(a[e-1]*a[e]<=0){n[e]=0;continue}let t=2*r[e]+r[e-1],i=r[e]+2*r[e-1];n[e]=(t+i)/(t/a[e-1]+i/a[e])}return n}function eD(e,t,n){let r=e.length;if(0===r)return 0;if(1===r||n<=e[0].x)return e[0].y;if(n>=e[r-1].x)return e[r-1].y;let a=0;for(;a<r-2&&n>e[a+1].x;)a++;let i=e[a+1].x-e[a].x;if(i<=0)return e[a].y;let o=(n-e[a].x)/i,l=o*o,s=l*o;return(2*s-3*l+1)*e[a].y+(s-2*l+o)*i*t[a]+(-2*s+3*l)*e[a+1].y+(s-l)*i*t[a+1]}function eL(e){if(!Array.isArray(e)||e.length<2)return!0;let t=ek(e);if(t[0].x>1e-4||t[t.length-1].x<.9999)return!1;for(let e of t)if(Math.abs(e.y-e.x)>1e-4)return!1;return!0}function e_(e,t,n){let r=new Uint8Array(256),a=eL(e)?null:ek(e),i=a?eB(a):null;for(let e=0;e<256;e++){let o=e/255;a&&i&&(o=eI(eD(a,i,o))),t&&n&&(o=eI(eD(t,n,o))),r[e]=Math.round(255*o)}return r}let ez=null,eN=null;function e$(e){if(!Array.isArray(e)||0===e.length)return"-";let t="";for(let n of e)t+=`${eI(n.x).toFixed(4)},${eI(n.y).toFixed(4)};`;return t}function eO(e){let t=e??{},n=`${e$(t.rgb)}|${e$(t.r)}|${e$(t.g)}|${e$(t.b)}`;if(n===ez)return eN;let r=null;if(t&&!(eL(t.rgb)&&eL(t.r)&&eL(t.g)&&eL(t.b))){let e=eL(t.rgb)?null:ek(t.rgb),n=e?eB(e):null;r={r:e_(t.r,e,n),g:e_(t.g,e,n),b:e_(t.b,e,n)}}return ez=n,eN=r,r}e.s(["applyCurvesToContext",0,function(e,t,n,r){if(t<=0||n<=0||!eO(r))return;let a=e.getImageData(0,0,t,n);!function(e,t){let n=eO(t);if(!n)return;let r=e.data,{r:a,g:i,b:o}=n;for(let e=0;e<r.length;e+=4)r[e]=a[r[e]],r[e+1]=i[r[e+1]],r[e+2]=o[r[e+2]]}(a,r),e.putImageData(a,0,0)},"identityCurve",0,eR,"isIdentityCurve",0,eL],3574);var eU=e.i(24092),eW=e.i(69160),eH=e.i(65443),eG=e.i(97219);let eq=e=>e-Math.floor(e),eV=(e,t)=>eq(43758.5453*Math.sin(e*t)),eY=(e,t,n)=>Math.max(t,Math.min(n,e)),eX=[],ej=[],eK="",eJ=null,eQ=null,eZ=new Map,e0=null,e1=null,e2=null,e5=!1,e3=null,e4=null,e8=null,e6=null,e7=null,e9=null,te=null,tt=null,tn=!0,tr={},ta={},ti=0,to=!1,tl=`
uniform float uTime;
uniform float uAmp;
uniform float uRand;
vec2 drift(float s) {
  float a = s * 6.2831853;
  float f1 = 0.6 + fract(s * 7.31) * 0.9 * uRand;
  float f2 = 0.5 + fract(s * 3.77) * 1.1 * uRand;
  return uAmp * vec2(sin(uTime * f1 + a), cos(uTime * f2 + a * 1.7));
}`,ts=`
uniform vec2 uCenter;   // canvas px
uniform float uFocal;   // camera distance, px
uniform float uDepth;   // relief depth scale, px
uniform float uRotX;
uniform float uRotY;
vec4 project(vec2 p, float z) {
  vec3 P = vec3(p - uCenter, z * uDepth);
  float cy = cos(uRotY), sy = sin(uRotY);
  P = vec3(P.x * cy + P.z * sy, P.y, P.z * cy - P.x * sy);
  float cx = cos(uRotX), sx = sin(uRotX);
  P = vec3(P.x, P.y * cx - P.z * sx, P.y * sx + P.z * cx);
  float persp = uFocal / max(uFocal - P.z, uFocal * 0.35);
  return vec4(uCenter + P.xy * persp, persp, P.z / max(uDepth, 1.0));
}
// Depth-of-field, measured on the node's own RELIEF depth (aZ, roughly \xb10.5),
// never on the rotated depth. The rotated value mixes in screen Y through the
// X-axis tilt — at a 0.2 rad tilt a node at the top of the plate picks up ~80px
// of "depth" it doesn't have — so whole bands of the picture went soft purely
// because of where they sat on screen. That was the blur. Now only genuinely
// deep or near nodes soften, and the dead zone covers most of the relief, so
// the dots read crisp.
float defocus(float zRelief) { return clamp(abs(zRelief) * 1.5 - 0.5, 0.0, 1.0); }`,td=`#version 300 es
layout(location=0) in vec2 aCorner;   // x: 0..1 along segment, y: 0..1 across
layout(location=1) in vec4 aEnds;     // ax ay bx by, canvas px
layout(location=2) in vec2 aSeeds;    // node seeds for endpoint drift
layout(location=3) in vec3 aMeta;     // strength, flowSeed, glow half-width px
layout(location=4) in vec3 aColor;
layout(location=5) in vec2 aDepths;   // relief z of endpoints A, B
uniform vec2 uScale;                  // 2/w, -2/h
${tl}
${ts}
out float vD;      // signed distance across the line, px
out float vT;      // 0..1 along the line
out vec3 vColor;
out vec3 vMeta;
out vec2 vDepth;   // x: near factor 0..1, y: defocus 0..1
void main() {
  vec4 A = project(aEnds.xy + drift(aSeeds.x), aDepths.x);
  vec4 B = project(aEnds.zw + drift(aSeeds.y), aDepths.y);
  vec2 dir = B.xy - A.xy;
  float len = max(length(dir), 0.0001);
  vec2 n = vec2(-dir.y, dir.x) / len;
  float persp = mix(A.z, B.z, aCorner.x);
  float zn = mix(A.w, B.w, aCorner.x);
  // Rotated depth still drives the near/far grade (vDepth.x); only the blur
  // reads the raw relief, so lines don't soften by screen position.
  float blur = defocus(mix(aDepths.x, aDepths.y, aCorner.x));
  // Perspective thins far lines; defocus widens the quad so the softened
  // glow has room to spread.
  float hw = aMeta.z * persp * (1.0 + blur * 1.2);
  vec2 px = mix(A.xy, B.xy, aCorner.x) + n * (aCorner.y - 0.5) * 2.0 * hw;
  gl_Position = vec4(px * uScale + vec2(-1.0, 1.0), 0.0, 1.0);
  vD = (aCorner.y - 0.5) * 2.0 * hw;
  vT = aCorner.x;
  vColor = aColor;
  vMeta = aMeta;
  vDepth = vec2(clamp(zn + 0.5, 0.0, 1.0), blur);
}`,tc=`#version 300 es
precision highp float;
uniform float uGain;
uniform float uCore;   // core radius px
uniform float uLoop;   // 0..1 position within one animation loop
uniform float uPulse;  // animation intensity: packet strength (0 = steady link)
// Same uniform the vertex stage declares (one program, one location): here it
// scatters the per-edge packet phase instead of drift frequency.
uniform float uRand;
uniform float uBuild;  // boot-up assembly progress 0..1 (1 = fully drawn)
uniform float uPure;   // 0 = cool glass grade, 1 = picked ink shows through
in float vD;
in float vT;
in vec3 vColor;
in vec3 vMeta;
in vec2 vDepth;
out vec4 outColor;
void main() {
  float d = abs(vD);
  float coreR = uCore * (1.0 + vDepth.y * 1.4);   // defocused lines melt wider
  // The core is a HARD, pixel-antialiased edge (fwidth gives one screen pixel
  // in vD's units), not a bare gaussian. A gaussian this thin has no edge at
  // all, so every link read as a smear with no line inside it. The gaussian
  // survives only as the halo around that solid core.
  float aa = max(fwidth(d), 1e-4);
  float core = 1.0 - smoothstep(coreR - aa, coreR + aa, d);
  float halo = exp(-pow(d / (coreR * 2.4), 2.0)) * 0.22;
  // Traveling packet: a bright pulse sweeping A -> B, phase per edge. Animation
  // Intensity sets how hard it pulses and Randomness how far the per-edge phases
  // scatter (0 = every link fires in unison) — both light, never geometry, since
  // nodes are pinned. Driven off uLoop (0..1 across one loop) times a WHOLE
  // number of traversals, so the last frame of the loop lands exactly on the
  // first: no seam on repeat or in an exported GIF.
  float ph = fract(vT - uLoop * 3.0 - vMeta.y * uRand * 2.0);
  float packet = exp(-pow((ph - 0.5) * 5.5, 2.0));
  float body = 0.34 + 0.85 * packet * uPulse;
  // Boot-up: each link draws itself A->B. Per-edge staggered start (vMeta.y is
  // the edge's phase seed); the part past the drawing front is hidden and a hot
  // tip rides the front. When uBuild reaches 1 the whole link is drawn.
  if (uBuild < 1.0) {
    float start = 0.28 + vMeta.y * 0.5;
    float front = smoothstep(start, start + 0.16, uBuild);
    if (vT > front) discard;
    body += exp(-pow((vT - front) / 0.05, 2.0)) * 1.4;
  }
  // Depth cues: near = bright and crisp, far = dim; defocus loses energy
  float depthGain = mix(0.5, 1.25, vDepth.x) / (1.0 + vDepth.y * 1.3);
  float i = (core + halo) * body * vMeta.x * uGain * depthGain;
  // cool glass tint in the halo, whiter core — both neutralise as uPure rises
  // so a picked ink reads as itself instead of drifting blue/white.
  vec3 haloG = mix(vec3(0.8, 0.95, 1.2), vec3(1.0), uPure);
  vec3 col = mix(vColor * haloG, mix(vColor, vec3(1.0), mix(0.55, 0.22, uPure)), core);
  // aerial perspective: far lines cool off and desaturate toward haze
  vec3 aerial = mix(vec3(0.55, 0.7, 1.05), vec3(0.62, 0.62, 0.62), uPure);
  col = mix(col * aerial, col, vDepth.x);
  outColor = vec4(col * i, i * 0.85);
}`,tu=`#version 300 es
layout(location=0) in vec2 aCorner;
layout(location=1) in vec3 aPos;      // x, y (canvas px), quad size px
layout(location=2) in vec2 aInfo;     // seed, strength
layout(location=3) in vec3 aColor;
layout(location=4) in float aZ;       // relief depth
uniform vec2 uScale;
${tl}
${ts}
out vec2 vUV;
out vec2 vInfo;
out vec3 vColor;
out vec2 vDepth;   // x: near factor 0..1, y: defocus 0..1
void main() {
  vec4 P = project(aPos.xy + drift(aInfo.x), aZ);
  float blur = defocus(aZ);
  float size = aPos.z * P.z * (1.0 + blur * 0.6);
  vec2 px = P.xy + (aCorner - 0.5) * size;
  gl_Position = vec4(px * uScale + vec2(-1.0, 1.0), 0.0, 1.0);
  vUV = aCorner;
  vInfo = aInfo;
  vColor = aColor;
  vDepth = vec2(clamp(P.w + 0.5, 0.0, 1.0), blur);
}`,th=`#version 300 es
precision highp float;
uniform float uGain;
uniform float uLoop;   // 0..1 position within one animation loop
uniform float uPulse;  // animation intensity: twinkle depth (0 = steady lamps)
uniform float uBuild;  // boot-up assembly progress 0..1 (1 = fully lit)
uniform float uPure;   // 0 = cool glass grade, 1 = picked ink shows through
in vec2 vUV;
in vec2 vInfo;
in vec3 vColor;
in vec2 vDepth;
out vec4 outColor;
void main() {
  float r = length((vUV - 0.5) * 2.0);
  // Defocus flattens the profile: tight bokeh point -> soft disc
  float coreK = mix(6.2, 3.0, vDepth.y);
  float haloK = mix(2.6, 1.7, vDepth.y);
  // The dot is a REAL disc with a hard, pixel-antialiased edge — a bare
  // gaussian reads as a smudge at any size. fwidth(r) gives the screen-space
  // width of one pixel in r's units, so the edge stays one pixel wide however
  // big the node quad is projected. Defocus widens and thins it (bokeh), it
  // never dissolves the edge on in-focus nodes.
  float aa = max(fwidth(r), 1e-4);
  float discR = mix(0.30, 0.44, vDepth.y);
  float disc = (1.0 - smoothstep(discR - aa, discR + aa, r)) * mix(1.0, 0.5, vDepth.y);
  // Halo and rim are deliberately tight: they existed at a spread that buried
  // the disc in bloom, which is what killed the dots' definition.
  float core = max(disc, exp(-pow(r * coreK, 2.0)) * 0.45);
  float halo = exp(-pow(r * haloK, 2.0)) * 0.30;
  // glassy rim, melts away when out of focus
  float ring = exp(-pow((r - 0.58) * 11.0, 2.0)) * 0.18 * (1.0 - vDepth.y * 0.8);
  // Twinkle depth follows Animation Intensity; at 0 the dots hold a steady lamp.
  // Per-node rate is quantised to whole cycles per loop so every dot returns to
  // its starting phase at the wrap — same seamlessness rule as the packets.
  float twF = 1.0 + floor(fract(vInfo.x * 5.1) * 4.0);
  float tw = (1.0 - 0.28 * uPulse)
           + 0.28 * uPulse * sin(uLoop * 6.2831853 * twF + vInfo.x * 6.2831853);
  // Custom ink (uPure = 1) keeps the dot hue: less blow-out to white in the
  // core, neutral halo tint instead of the cool glass grade.
  vec3 coreCol = mix(vColor, vec3(1.0), mix(0.8, 0.3, uPure));
  vec3 haloCol = vColor * mix(vec3(0.72, 0.93, 1.28), vec3(1.0), uPure);
  float depthGain = mix(0.5, 1.25, vDepth.x) / (1.0 + vDepth.y * 1.2);
  float s = vInfo.y * tw * uGain * depthGain;
  // Boot-up: nodes light up first, staggered by seed, before the links trace.
  if (uBuild < 1.0) {
    float nstart = fract(vInfo.x * 3.7) * 0.4;
    s *= smoothstep(nstart, nstart + 0.12, uBuild);
  }
  vec3 rgb = (coreCol * core + haloCol * halo + coreCol * ring) * s;
  vec3 aerial = mix(vec3(0.55, 0.7, 1.05), vec3(0.62, 0.62, 0.62), uPure);
  rgb = mix(rgb * aerial, rgb, vDepth.x);                  // aerial perspective
  outColor = vec4(rgb, (core + halo * 0.8 + ring) * s * 0.9);
}`;function tf(e,t,n){let r=e.createShader(t);return r?(e.shaderSource(r,n),e.compileShader(r),e.getShaderParameter(r,e.COMPILE_STATUS))?r:(console.warn("schematic shader error:",e.getShaderInfoLog(r)),e.deleteShader(r),null):null}function tm(e,t,n){let r=tf(e,e.VERTEX_SHADER,t),a=tf(e,e.FRAGMENT_SHADER,n);if(!r||!a)return null;let i=e.createProgram();return i?(e.attachShader(i,r),e.attachShader(i,a),e.linkProgram(i),e.getProgramParameter(i,e.LINK_STATUS))?i:(console.warn("schematic link error:",e.getProgramInfoLog(i)),null):null}function tg(e,t,n,r){let a=e.createVertexArray();e.bindVertexArray(a);let i=e.createBuffer();return e.bindBuffer(e.ARRAY_BUFFER,i),e.bufferData(e.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0),e.bindBuffer(e.ARRAY_BUFFER,t),n.forEach(([t,n],a)=>{let i=a+1;e.enableVertexAttribArray(i),e.vertexAttribPointer(i,t,e.FLOAT,!1,4*r,4*n),e.vertexAttribDivisor(i,1)}),a}function tp(e,t,n){let r={};for(let a of n)r[a]=e.getUniformLocation(t,a);return r}let tb="schematic";function ty(){(0,eG.releaseContext)(e4),(0,eG.forgetGL)(tb),e5=!1,e3=null,e4=null,e8=null,e6=null,e7=null,e9=null,te=null,tt=null,tn=!0,tr={},ta={}}let tM=new Float32Array(14336),tv=new Float32Array(2304);function tx(e,t){return Math.min(e,t)/700}e.s(["renderSchematic",0,function(e,t,n,r,a){let i;if(!e.source||(!function(e){let t,n,r=(n="video"===e.mode&&e.source?(0,eU.sourceFrameId)(e):0,[e.mode,n,e.sourceW,e.sourceH,e.transformIndex,e.fontSize,e.darkThreshold,e.coverage,e.contrast,e.brightness,e.invert,e.grayscale<100,e.schematicColorMode,e.schematicColor].join("|"));if(r===eK&&eX.length)return;eK=r;let a=e.sourceW,i=e.sourceH;if(!a||!i||(eJ||(eQ=(eJ=document.createElement("canvas")).getContext("2d",{willReadFrequently:!0})),!eQ)){eX=[],ej=[];return}let o=Math.min(1,420/Math.max(a,i)),l=Math.max(2,Math.round(a*o)),s=Math.max(2,Math.round(i*o));eJ.width!==l&&(eJ.width=l),eJ.height!==s&&(eJ.height=s);let d=(0,et.effectFrame)(e)||e._bgFrameSource||e.source;if(!d){eX=[],ej=[];return}eQ.clearRect(0,0,l,s),eQ.drawImage(d,0,0,l,s);try{t=eQ.getImageData(0,0,l,s).data}catch{eX=[],ej=[];return}let c=259*(e.contrast+255)/(255*(259-e.contrast)),u=e.brightness/100,h=l*s,[f,m,g]=((!e0||e0.length<h)&&(e0=new Float32Array(h),e1=new Float32Array(h),e2=new Float32Array(h)),[e0,e1,e2]),p=0===u?f:m;for(let n=0;n<h;n++){let r=4*n,a=c*(t[r]-128)+128,i=c*(t[r+1]-128)+128,o=c*(t[r+2]-128)+128,l=(.299*eY(a+255*u,0,255)+.587*eY(i+255*u,0,255)+.114*eY(o+255*u,0,255))/255;if(f[n]=e.invert?1-l:l,p!==f){let t=(.299*eY(a,0,255)+.587*eY(i,0,255)+.114*eY(o,0,255))/255;p[n]=e.invert?1-t:t}}g.fill(0,0,h);for(let e=1;e<s-1;e++){let t=e*l;for(let e=1;e<l-1;e++){let n=t+e,r=-p[n-l-1]-2*p[n-1]-p[n+l-1]+p[n-l+1]+2*p[n+1]+p[n+l+1],a=-p[n-l-1]-2*p[n-l]-p[n-l+1]+p[n+l-1]+2*p[n+l]+p[n+l+1];g[n]=Math.sqrt(r*r+a*a)}}let b=Math.max(4,Math.floor(l/eY(Math.round(70-1.6*e.fontSize),16,60))),y=Math.ceil(l/b),M=Math.ceil(s/b),v=.3+e.darkThreshold/100*1.1,x=e.grayscale<100,w="custom"===e.schematicColorMode,[S,T,P]=function(e){let t=/^#?([0-9a-f]{6})$/i.exec(e||"");if(!t)return[255,255,255];let n=parseInt(t[1],16);return[n>>16&255,n>>8&255,255&n]}(e.schematicColor),A=.45*("video"===e.mode),C=(0,eW.coverageAmount)(e),E=[];for(let e=0;e<M;e++)for(let n=0;n<y;n++){let r=0,a=0,i=0,o=0,d=0,h=Math.min(s,(e+1)*b),m=Math.min(l,(n+1)*b);for(let t=e*b;t<h;t++){let e=t*l;for(let l=n*b;l<m;l++){let n=e+l,s=g[n];s>r&&(r=s,a=l,i=t),o+=p[n],d++}}if(r<v)continue;let M=e*y+n,C=a/l,F=i/s,I=o/Math.max(1,d)-.5,R=eZ.get(M);A&&R&&(C=R.x+(C-R.x)*(1-A),F=R.y+(F-R.y)*(1-A),I=R.z+(I-R.z)*(1-A));let k=255,B=255,D=255;if(w){let e=.78+.44*eY(f[i*l+a],0,1);k=eY(S*e,0,255),B=eY(T*e,0,255),D=eY(P*e,0,255)}else if(x){let e=(i*l+a)*4,n=eY(c*(t[e]-128)+128+255*u,0,255),r=eY(c*(t[e+1]-128)+128+255*u,0,255),o=eY(c*(t[e+2]-128)+128+255*u,0,255),s=(.299*n+.587*r+.114*o)/255,d=255*s;k=eY(d+1.25*(n-d),0,255),B=eY(d+1.25*(r-d),0,255),D=eY(d+1.25*(o-d),0,255);let h=.5+.5*(s<.9?s/.9:1);k*=h,B*=h,D*=h}E.push({x:C,y:F,z:I,cell:M,strength:eY(r/(2.2*v),.35,1),seed:eV(M+1,127.1),r:k,g:B,b:D})}if(C<1&&E.length){let e=Math.round(E.length*C);if(e<=0)E.length=0;else if(e<E.length){let t=e=>.7*e.strength+.3*eV(73*Math.round(e.x*y/5)+Math.round(e.y*M/5),311.7);E.sort((e,n)=>t(n)-t(e)),E.length=e}}if(E.length>900&&(E.sort((e,t)=>t.strength-e.strength),E.length=900),E.length){let e=0;for(let t of E)e+=t.z;for(let t of(e/=E.length,E))t.z-=e}for(let e of(eZ.clear(),E))eZ.set(e.cell,{x:e.x,y:e.y,z:e.z});let F=l/s,I=.14*.14,R=Math.max(1,Math.ceil(F/.14)),k=Math.max(1,Math.ceil(7.142857142857142)),B=e=>{let t=eY(Math.floor(e.x*F/.14),0,R-1);return eY(Math.floor(e.y/.14),0,k-1)*R+t},D=Array.from({length:R*k},()=>[]);for(let e=0;e<E.length;e++)D[B(E[e])].push(e);let L=[],_=new Set,z=[];for(let e=0;e<E.length&&L.length<2400;e++){let t=E[e];z.length=0;let n=eY(Math.floor(t.x*F/.14),0,R-1),r=eY(Math.floor(t.y/.14),0,k-1);for(let a=Math.max(0,r-1);a<=Math.min(k-1,r+1);a++)for(let r=Math.max(0,n-1);r<=Math.min(R-1,n+1);r++)for(let n of D[a*R+r]){if(n===e)continue;let r=(E[n].x-t.x)*F,a=E[n].y-t.y,i=(E[n].z-t.z)*.7,o=r*r+a*a+i*i;o<I&&z.push({j:n,d2:o})}z.sort((e,t)=>e.d2-t.d2);for(let n=0;n<Math.min(4,z.length);n++){let r=z[n].j,a=e<r?900*e+r:900*r+e;if(_.has(a))continue;_.add(a);let i=1-Math.sqrt(z[n].d2)/.14;if(L.push({a:e,b:r,strength:Math.min(t.strength,E[r].strength)*(.3+.7*i),flowSeed:eV(a+1,311.7)}),L.length>=2400)break}}eX=E,ej=L,tn=!0,window.__TEST_schematicNodes=E.map(e=>[e.x,e.y,e.z])}(e),!eX.length))return;let o=(0,eH.animAmount)(e,a),l=void 0!==a?a/(e.animSpeed||3e3)*Math.PI*2*o:0,s=!!e.animated&&void 0!==a;s&&(!to||a<ti)&&(ti=a),to=s;let d=Math.max(300,e.animSpeed||3e3),c=d/.5,u=s&&o>0?(a-ti)%c/c:0,h=1-o*(1-(s?Math.min(1,u*c/d):1)),f=s?1-(i=eY((u-.86)/.14,0,1))*i*(3-2*i):1,m=e.animRandomness/100,g=(1+e.brightness/100)*eY(e.contrast/100,.4,2.5)*(1-o*(1-f)),p=+("custom"===e.schematicColorMode||"source"===e.schematicColorMode&&e.grayscale<100),b={cx:n/2,cy:r/2,focal:1.35*Math.max(n,r),depth:.3*Math.min(n,r),rotY:0,rotX:.209};if(!function(){if(e4&&!e4.isContextLost())return(0,eG.touchGL)(tb,ty),!0;if(e4&&ty(),e5||"u"<typeof document)return!1;try{(e3=document.createElement("canvas")).addEventListener("webglcontextlost",e=>{e.preventDefault(),ty()}),(0,eG.touchGL)(tb,ty);let e=e3.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1});if(!e||(e8=tm(e,td,tc),e6=tm(e,tu,th),!e8||!e6)||(te=e.createBuffer(),tt=e.createBuffer(),!te||!tt))return e5=!0,!1;e7=tg(e,te,[[4,0],[2,4],[3,6],[3,9],[2,12]],14),e9=tg(e,tt,[[3,0],[2,3],[3,5],[1,8]],9);let t=["uCenter","uFocal","uDepth","uRotX","uRotY"];return tr=tp(e,e8,["uScale","uTime","uAmp","uRand","uGain","uLoop","uPulse","uCore","uBuild","uPure",...t]),ta=tp(e,e6,["uScale","uTime","uAmp","uRand","uGain","uLoop","uPulse","uBuild","uPure",...t]),e.enable(e.BLEND),e.blendFunc(e.ONE,e.ONE),e.disable(e.DEPTH_TEST),e4=e,!0}catch(e){return console.warn("schematic GL init failed:",e),e5=!0,!1}}())return void function(e,t,n,r,a,i,o){e.save(),e.globalCompositeOperation="lighter";let l=eX.map(e=>{var i,l,s,d;let c,u,h,f,m,g,p,b,y,M,[v,x]=(i=e.seed,c=6.2831853*i,[0*Math.sin(r*(.6+.9*eq(7.31*i)*a)+c),0*Math.cos(r*(.5+1.1*eq(3.77*i)*a)+1.7*c)]);return l=e.x*t+v,s=e.y*n+x,d=e.z,u=l-o.cx,h=s-o.cy,f=d*o.depth,m=Math.cos(o.rotY),g=Math.sin(o.rotY),[u,f]=[u*m+f*g,f*m-u*g],p=Math.cos(o.rotX),b=Math.sin(o.rotX),[h,f]=[h*p-f*b,h*b+f*p],y=o.focal/Math.max(o.focal-f,.35*o.focal),M=eY(f/Math.max(o.depth,1)+.5,0,1),[o.cx+u*y,o.cy+h*y,y,M]}),s=tx(t,n),d=Math.max(1,s);for(let t of ej){let n=eX[t.a],r=eX[t.b],a=l[t.a],o=l[t.b],s=.5+.75*((a[3]+o[3])/2),c=eY(t.strength*i*.4*s,0,1);e.lineWidth=d*((a[2]+o[2])/2),e.strokeStyle=`rgba(${n.r+r.r>>1},${n.g+r.g>>1},${n.b+r.b>>1},${c})`,e.beginPath(),e.moveTo(a[0],a[1]),e.lineTo(o[0],o[1]),e.stroke()}let c=Math.max(1.5,2.2*s);for(let t=0;t<eX.length;t++){let n=eX[t],r=l[t],a=.5+.75*r[3];e.fillStyle=`rgba(${n.r},${n.g},${n.b},${eY(n.strength*i*.8*a,0,1)})`,e.beginPath(),e.arc(r[0],r[1],c*(.6+.4*n.strength)*r[2],0,2*Math.PI),e.fill()}e.restore()}(t,n,r,l,m,g,b);let y=e4;e3.width!==n&&(e3.width=n,tn=!0),e3.height!==r&&(e3.height=r,tn=!0),y.viewport(0,0,n,r),tn&&(!function(e,t,n){let r=tx(t,n),a=Math.max(2.5,4.5*r),i=Math.max(10,26*r),o=ej.length;tM.length<14*o&&(tM=new Float32Array(14*o*2));for(let e=0;e<o;e++){let r=ej[e],i=eX[r.a],o=eX[r.b],l=14*e;tM[l]=i.x*t,tM[l+1]=i.y*n,tM[l+2]=o.x*t,tM[l+3]=o.y*n,tM[l+4]=i.seed,tM[l+5]=o.seed,tM[l+6]=r.strength,tM[l+7]=r.flowSeed,tM[l+8]=a,tM[l+9]=(i.r+o.r)/510,tM[l+10]=(i.g+o.g)/510,tM[l+11]=(i.b+o.b)/510,tM[l+12]=i.z,tM[l+13]=o.z}e.bindBuffer(e.ARRAY_BUFFER,te),e.bufferData(e.ARRAY_BUFFER,tM.subarray(0,14*o),e.DYNAMIC_DRAW);let l=eX.length;tv.length<9*l&&(tv=new Float32Array(9*l*2));for(let e=0;e<l;e++){let r=eX[e],a=9*e;tv[a]=r.x*t,tv[a+1]=r.y*n,tv[a+2]=i*(.55+.45*r.strength),tv[a+3]=r.seed,tv[a+4]=r.strength,tv[a+5]=r.r/255,tv[a+6]=r.g/255,tv[a+7]=r.b/255,tv[a+8]=r.z}e.bindBuffer(e.ARRAY_BUFFER,tt),e.bufferData(e.ARRAY_BUFFER,tv.subarray(0,9*l),e.DYNAMIC_DRAW)}(y,n,r),tn=!1),y.clearColor(0,0,0,0),y.clear(y.COLOR_BUFFER_BIT);let M=2/n,v=-2/r,x=e=>{y.uniform2f(e.uCenter,b.cx,b.cy),y.uniform1f(e.uFocal,b.focal),y.uniform1f(e.uDepth,b.depth),y.uniform1f(e.uRotX,b.rotX),y.uniform1f(e.uRotY,b.rotY)};y.useProgram(e8),y.bindVertexArray(e7),y.uniform2f(tr.uScale,M,v),y.uniform1f(tr.uTime,l),y.uniform1f(tr.uAmp,0),y.uniform1f(tr.uRand,m),y.uniform1f(tr.uGain,g),y.uniform1f(tr.uLoop,u),y.uniform1f(tr.uPulse,1),y.uniform1f(tr.uCore,Math.max(1,tx(n,r))),y.uniform1f(tr.uBuild,h),y.uniform1f(tr.uPure,p),x(tr),y.drawArraysInstanced(y.TRIANGLE_STRIP,0,4,ej.length),y.useProgram(e6),y.bindVertexArray(e9),y.uniform2f(ta.uScale,M,v),y.uniform1f(ta.uTime,l),y.uniform1f(ta.uAmp,0),y.uniform1f(ta.uRand,m),y.uniform1f(ta.uGain,g),y.uniform1f(ta.uLoop,u),y.uniform1f(ta.uPulse,1),y.uniform1f(ta.uBuild,h),y.uniform1f(ta.uPure,p),x(ta),y.drawArraysInstanced(y.TRIANGLE_STRIP,0,4,eX.length),t.drawImage(e3,0,0),e.schematicInvertImage&&(t.save(),t.globalCompositeOperation="difference",t.fillStyle="#ffffff",t.fillRect(0,0,n,r),t.restore())}],20118);let tw={square:(e,t)=>{e.fillRect(-t/2,-t/2,t,t)},rect:(e,t)=>{e.fillRect(-t/2,-t/3,t,2*t/3)},rectV:(e,t)=>{e.fillRect(-t/3,-t/2,2*t/3,t)},rectH:(e,t)=>{e.fillRect(-t/2,-t/4,t,t/2)},circle:(e,t)=>{e.beginPath(),e.arc(0,0,t/2,0,2*Math.PI),e.fill()},triangle:(e,t)=>{let n=t*Math.sqrt(3)/2;e.beginPath(),e.moveTo(0,-(2*n)/3),e.lineTo(t/2,n/3),e.lineTo(-t/2,n/3),e.closePath(),e.fill()},diamond:(e,t)=>{e.beginPath(),e.moveTo(0,-t/2),e.lineTo(t/2,0),e.lineTo(0,t/2),e.lineTo(-t/2,0),e.closePath(),e.fill()},hexagon:(e,t)=>{let n=t/2;e.beginPath();for(let t=0;t<6;t++){let r=Math.PI/3*t-Math.PI/2,a=Math.cos(r)*n,i=Math.sin(r)*n;t?e.lineTo(a,i):e.moveTo(a,i)}e.closePath(),e.fill()},octagon:(e,t)=>{let n=t/2;e.beginPath();for(let t=0;t<8;t++){let r=Math.PI/4*t-Math.PI/8,a=Math.cos(r)*n,i=Math.sin(r)*n;t?e.lineTo(a,i):e.moveTo(a,i)}e.closePath(),e.fill()},star:(e,t)=>{let n=t/2,r=t/4.5;e.beginPath();for(let t=0;t<10;t++){let a=Math.PI/5*t-Math.PI/2,i=t%2==0?n:r,o=Math.cos(a)*i,l=Math.sin(a)*i;t?e.lineTo(o,l):e.moveTo(o,l)}e.closePath(),e.fill()},cross:(e,t)=>{let n=t/3,r=t/2;e.beginPath(),e.moveTo(-n/2,-r),e.lineTo(n/2,-r),e.lineTo(n/2,-n/2),e.lineTo(r,-n/2),e.lineTo(r,n/2),e.lineTo(n/2,n/2),e.lineTo(n/2,r),e.lineTo(-n/2,r),e.lineTo(-n/2,n/2),e.lineTo(-r,n/2),e.lineTo(-r,-n/2),e.lineTo(-n/2,-n/2),e.closePath(),e.fill()},chevron:(e,t)=>{let n=.3*t,r=t/2;e.beginPath(),e.moveTo(-r,-r),e.lineTo(-r+n,-r),e.lineTo(0,0),e.lineTo(-r+n,r),e.lineTo(-r,r),e.lineTo(-r+.7*n,0),e.closePath(),e.fill(),e.beginPath(),e.moveTo(r-n,-r),e.lineTo(r,-r),e.lineTo(r-.3*n,0),e.lineTo(r,r),e.lineTo(r-n,r),e.lineTo(.3*n,0),e.closePath(),e.fill()},trapezoid:(e,t)=>{let n=t/2,r=.85*t,a=t/2;e.beginPath(),e.moveTo(-n/2,-a/2),e.lineTo(n/2,-a/2),e.lineTo(r/2,a/2),e.lineTo(-r/2,a/2),e.closePath(),e.fill()},concentric:(e,t)=>{e.beginPath(),e.arc(0,0,t/2,0,2*Math.PI),e.fill(),e.save(),e.globalCompositeOperation="destination-out",e.beginPath(),e.arc(0,0,.35*t,0,2*Math.PI),e.fill(),e.restore(),e.beginPath(),e.arc(0,0,.18*t,0,2*Math.PI),e.fill()},gear:(e,t)=>{let n=t/2,r=.36*t;e.beginPath();for(let t=0;t<16;t++){let a=Math.PI/8*t,i=t%2==0?n:r,o=Math.cos(a)*i,l=Math.sin(a)*i;t?e.lineTo(o,l):e.moveTo(o,l)}e.closePath(),e.fill(),e.save(),e.globalCompositeOperation="destination-out",e.beginPath(),e.arc(0,0,.13*t,0,2*Math.PI),e.fill(),e.restore()},flower:(e,t)=>{let n=.48*t,r=.18*t;for(let t=0;t<6;t++)e.save(),e.rotate(2*Math.PI/6*t),e.beginPath(),e.moveTo(0,0),e.quadraticCurveTo(r,-(.45*n),0,-n),e.quadraticCurveTo(-r,-(.45*n),0,0),e.closePath(),e.fill(),e.restore();e.beginPath(),e.arc(0,0,.13*t,0,2*Math.PI),e.fill()},shuriken:(e,t)=>{let n=t/2,r=.18*t;e.beginPath(),e.moveTo(0,-n),e.lineTo(r,-r),e.lineTo(n,0),e.lineTo(r,r),e.lineTo(0,n),e.lineTo(-r,r),e.lineTo(-n,0),e.lineTo(-r,-r),e.closePath(),e.fill()},lightning:(e,t)=>{let n=t/2,r=.35*t;e.beginPath(),e.moveTo(.2*r,-n),e.lineTo(-r,-(.05*n)),e.lineTo(-(.1*r),-(.05*n)),e.lineTo(-(.4*r),n),e.lineTo(r,.05*n),e.lineTo(.1*r,.05*n),e.closePath(),e.fill()},diagonal:(e,t)=>{let n=.22*t,r=t/2;e.beginPath(),e.moveTo(-r,r-n),e.lineTo(r-n,-r),e.lineTo(r,-r+n),e.lineTo(-r+n,r),e.closePath(),e.fill()},spiral:(e,t)=>{let n=t/2-1;for(let t=0;t<24;t++){let r=t/24,a=r*Math.PI*4.8,i=r*n,o=Math.cos(a)*i,l=Math.sin(a)*i,s=.8+(1-r)*1.4;e.beginPath(),e.arc(o,l,s,0,2*Math.PI),e.fill()}},leaf:(e,t)=>{let n=t/2;e.beginPath(),e.moveTo(0,-n),e.bezierCurveTo(.9*n,-(.55*n),.55*n,.45*n,0,n),e.bezierCurveTo(-(.55*n),.45*n,-(.9*n),-(.55*n),0,-n),e.closePath(),e.fill()},hollowWindmill:(e,t)=>{let n=t/2;for(let t=0;t<4;t++)e.save(),e.rotate(Math.PI/2*t),e.beginPath(),e.moveTo(0,0),e.lineTo(n,-(.18*n)),e.lineTo(.6*n,0),e.lineTo(n,.18*n),e.closePath(),e.fill(),e.restore()},pacman:(e,t)=>{let n=Math.PI/3.4;e.beginPath(),e.moveTo(0,0),e.arc(0,0,t/2,n,2*Math.PI-n),e.closePath(),e.fill()}},tS=Object.keys(tw),tT=["#ffd700","#ff7a59","#ff3b69","#a855f7","#3b82f6","#22c55e","#06b6d4","#ffffff"];function tP(e,t){return Array.isArray(e.shapesMods)&&-1!==e.shapesMods.indexOf(t)}let tA=null,tC=null;e.s(["drawShapesPass",0,function(e,t,n,r,a,i){let o=Math.max(2,0|e.fontSize),l=Math.max(2,o*(e.shapesHSpacing||100)/100),s=Math.max(2,o*(e.shapesVSpacing||100)/100),d=Math.min(l,s);tA||(tC=(tA=document.createElement("canvas")).getContext("2d",{willReadFrequently:!0})),tA.width!==n&&(tA.width=n),tA.height!==r&&(tA.height=r),tC.clearRect(0,0,n,r);try{tC.drawImage(a,0,0,n,r)}catch(e){return}let c=function(e,t,n,r,a,i){let o=Math.max(1,Math.floor(n/a)),l=Math.max(1,Math.floor(r/i)),s=new Float32Array(o*l),d=new Uint8ClampedArray(o*l*4),c=t.getImageData(0,0,n,r).data,u=(e.brightness||0)/100*60,h=Math.max(0,1+(e.contrast||0)/200);for(let e=0;e<l;e++)for(let t=0;t<o;t++){let l=0,f=0,m=0,g=0,p=t*a|0,b=e*i|0,y=Math.min(n,p+a|0),M=Math.min(r,b+i|0);for(let e=b;e<M;e+=2)for(let t=p;t<y;t+=2){let r=(e*n+t)*4;l+=c[r],f+=c[r+1],m+=c[r+2],g++}if(!g)continue;let v=.299*(l/=g)+.587*(f/=g)+.114*(m/=g);v=Math.max(0,Math.min(255,v=(v-128)*h+128+u));let x=e*o+t;s[x]=v/255,d[4*x]=l,d[4*x+1]=f,d[4*x+2]=m,d[4*x+3]=255}return{cols:o,rows:l,brightness:s,color:d,cellW:a,cellH:i}}(e,tC,n,r,l,s);!function(e,t,n){if(tP(e,"inverse"))for(let e=0;e<t.brightness.length;e++)t.brightness[e]=1-t.brightness[e];if(tP(e,"thresholds")){let n=(e.shapesThreshold||50)/100;for(let e=0;e<t.brightness.length;e++)t.brightness[e]=+(t.brightness[e]>n)}if(tP(e,"posterize")){let n=Math.max(2,e.shapesPosterize||4);for(let e=0;e<t.brightness.length;e++)t.brightness[e]=Math.round(t.brightness[e]*(n-1))/(n-1)}if(tP(e,"edgeDetect")){let{cols:e,rows:n,brightness:r}=t,a=new Float32Array(r.length);for(let t=1;t<n-1;t++)for(let n=1;n<e-1;n++){let i=t*e+n,o=-r[i-e-1]-2*r[i-1]-r[i+e-1]+r[i-e+1]+2*r[i+1]+r[i+e+1],l=-r[i-e-1]-2*r[i-e]-r[i-e+1]+r[i+e-1]+2*r[i+e]+r[i+e+1];a[i]=Math.min(1,Math.hypot(o,l))}t.brightness=a}if(tP(e,"interference")){let{cols:e,rows:r,brightness:a}=t,i=("number"==typeof n?n:performance.now())*.001;for(let t=0;t<r;t++)for(let n=0;n<e;n++){let r=(Math.sin(.42*n+.18*t+.6*i)+1)*.5;a[t*e+n]*=.5+.5*r}}if(tP(e,"mosaic"))for(let e=0;e<t.color.length;e+=4)t.color[e]=t.color[e]>>5<<5,t.color[e+1]=t.color[e+1]>>5<<5,t.color[e+2]=t.color[e+2]>>6<<6}(e,c,i);let u=(e.coverage??85)/100,h=(e.shapesJitter||0)/100*d*.45,f=("number"==typeof i?i:performance.now())*.001,m=e.lightsEnabled&&e.lights&&e.lights.length&&"disco"!==e.renderMode?e.lights.map(e=>({x:e.x,y:e.y,r2:e.radius*e.radius,intens:(e.intensity||80)/100})):null,g=tP(e,"crosshatch")?2:1;for(let a=0;a<g;a++)for(let i=0;i<c.rows;i++)for(let o=0;o<c.cols;o++){let g=i*c.cols+o,p=c.brightness[g],b=0;if(m){let e=(o*l+l/2)/n,t=(i*s+s/2)/r;for(let n=0;n<m.length;n++){let r=m[n],a=e-r.x,i=t-r.y,o=a*a+i*i;if(o<r.r2){let e=1-o/r.r2,t=e*e*r.intens;t>b&&(b=t)}}}if(b>0&&(p=Math.min(1,p+b)),p<1-u&&b<.05||tP(e,"checkerboard")&&(o+i)%2==0)continue;let y=e.shapesKind||"square";"everything"===y&&(y=tS[(17*o+31*i)%tS.length]);let M=d,v=0,x=1,w=o*l+l/2,S=i*s+s/2,T=1,P=1;if(tP(e,"halftone")?M=d*(.15+1.05*p):tP(e,"opacity")&&(x=p),tP(e,"invertOpacity")&&(x=1-x),tP(e,"randomSize")&&(M*=.45+.9*Math.random()),tP(e,"randomRot")&&(v+=Math.random()*Math.PI*2),tP(e,"jitter")&&(w+=(Math.random()-.5)*h,S+=(Math.random()-.5)*h),tP(e,"stretchV")&&(P=.5+1.6*p),tP(e,"stretchH")&&(T=.5+1.6*p),tP(e,"breaksMold")&&(M=d*(.8+1.7*p)),tP(e,"biorganic")&&(M*=.6+1.1*((Math.sin(.41*o+.27*i+.4*f)+1)*.5)),1===a&&(v+=Math.PI/2),tP(e,"rotation")&&(v+=1.4*f),e.invert&&(x*=1),x<=.01||M<.5)continue;let A="#FFFFFF";if("source"===e.shapesColorMode){let e=0|c.color[4*g],t=0|c.color[4*g+1],n=0|c.color[4*g+2];b>0&&(e=Math.min(255,e+(255-e)*b),t=Math.min(255,t+(255-t)*b),n=Math.min(255,n+(255-n)*b)),A=`rgb(${0|e},${0|t},${0|n})`}else"palette"===e.shapesColorMode&&(A=tT[Math.min(tT.length-1,Math.floor(p*tT.length))]);if(b>0&&(x=Math.min(1,x+.4*b)),t.save(),t.fillStyle=A,t.globalAlpha=x*(e.charOpacity/100),t.translate(w,S),v&&t.rotate(v),(1!==T||1!==P)&&t.scale(T,P),"custom"===e.shapesKind&&e.shapesCustomShape){let n=e.shapesCustomShape.width/e.shapesCustomShape.height,r=n>=1?M:M*n,a=n>=1?M/n:M;t.drawImage(e.shapesCustomShape,-r/2,-a/2,r,a)}else(tw[y]||tw.square)(t,M);t.restore()}!function(e,t,n,r){if(tP(e,"eraser")){t.save(),t.globalCompositeOperation="destination-out";let e=Math.floor(n*r/1200);for(let a=0;a<e;a++){let e=Math.random()*n,a=Math.random()*r,i=2+10*Math.random();t.beginPath(),t.arc(e,a,i,0,2*Math.PI),t.fill()}t.restore()}}(e,t,n,r)}],45840);let tE=e=>e<0?0:e>1?1:e;function tF(e){let t=e.replace("#",""),n=parseInt(3===t.length?t.split("").map(e=>e+e).join(""):t,16);return[n>>16&255,n>>8&255,255&n]}function tI(e,t,n){let r=e=>{let t;return((t=Math.round(e))<0?0:t>255?255:t).toString(16).padStart(2,"0")};return"#"+r(e)+r(t)+r(n)}function tR(e,t,n){let r=Math.max(e/=255,t/=255,n/=255),a=Math.min(e,t,n),i=(r+a)/2;if(r===a)return[0,0,i];let o=r-a;return[60*(r===e?(t-n)/o+6*(t<n):r===t?(n-e)/o+2:(e-t)/o+4),i>.5?o/(2-r-a):o/(r+a),i]}function tk(e,t,n){let r=n<.5?n*(1+t):n+t-n*t,a=2*n-r,i=e=>(e=(e%1+1)%1)<1/6?a+(r-a)*6*e:e<.5?r:e<2/3?a+(r-a)*(2/3-e)*6:a;return[255*i((e=(e%360+360)%360/360)+1/3),255*i(e),255*i(e-1/3)]}let tB=(e,t,n)=>(.2126*e+.7152*t+.0722*n)/255,tD=e=>tB(e[0],e[1],e[2]),tL={source:{name:"Source image",kind:"source"},acidPop:{name:"Acid Pop",kind:"palette",colors:["#F5E500","#00B341","#FFFFFF","#0A6BFF","#FF2DA0"]},cmykShock:{name:"CMYK Shock",kind:"palette",colors:["#00E8FF","#FF00E1","#FFF200","#111111"]},yvesDots:{name:"Yves Dots",kind:"palette",colors:["#1738F0","#F7F7FF"]},candyDots:{name:"Candy Dots",kind:"palette",colors:["#FF00C8","#B01CFF","#FFF200","#FF4BA6","#0EFFA3","#FFFFFF"]},toxicGreen:{name:"Toxic Green",kind:"palette",colors:["#0DFF00","#1E4BFF","#FF1493","#FFF200","#000000"]},purplePop:{name:"Purple Pop",kind:"palette",colors:["#000000","#D84BFF"]},nightDots:{name:"Night Dots",kind:"palette",colors:["#1536FF","#0B8C4A","#FF2DA0","#FFFFFF"]},lemonade:{name:"Lemonade",kind:"palette",colors:["#FF3D8A","#FF7A00","#FFD200","#0DBE62","#0A84FF"]},neonSunset:{name:"Neon Sunset",kind:"palette",colors:["#FF0055","#FF6B00","#FFD500","#6B00FF","#00FFD1"]},cottonCandy:{name:"Cotton Candy",kind:"palette",colors:["#FF9BE0","#9BE8FF","#C9FF4B","#FFFFFF","#FF4B4B"]},laserGrid:{name:"Laser Grid",kind:"palette",colors:["#0F0F2D","#00F0FF","#FF00A8","#7BFF00","#FFFFFF"]},vapor:{name:"Vapor",kind:"palette",colors:["#3D0CFF","#FF6AD5","#00E5FF","#FFF94B"]},heat:{name:"Heat",kind:"palette",colors:["#FF2200","#FF8800","#FFEE00","#FFFFFF"]},mono:{name:"Mono",kind:"palette",colors:["#FFFFFF","#888888","#000000"]},blueprint:{name:"Blueprint",kind:"palette",colors:["#0A2A6B","#2E7CFF","#B9D4FF","#FFFFFF"]}};function t_(e,t){let n=0,r=1/0;for(let a=0;a<t.length;a++){let i=e[0]-t[a][0],o=e[1]-t[a][1],l=e[2]-t[a][2],s=i*i*.3+o*o*.59+l*l*.11;s<r&&(r=s,n=a)}return t[n]}[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]].map(e=>e.map(e=>(e+.5)/16));let tz=(()=>{let e=[[0,2],[3,1]];for(;e.length<8;){let t=e.length;e=Array.from({length:2*t},(n,r)=>Array.from({length:2*t},(n,a)=>{let i=4*e[r%t][a%t],o=+(a>=t);return i+(+(r>=t)?o?1:3:2*!!o)}))}return e.map(e=>e.map(e=>(e+.5)/64))})();e.s(["BAYER8",0,tz,"STUDIO_PALETTES",0,tL,"applyLevels",0,function(e,t){let n=t.black/100;if(e=tE(e=(e-n)/Math.max(t.white/100-n,1e-4)),1!==t.gamma&&(e=Math.pow(e,1/t.gamma)),t.contrast){let n=t.contrast/100;e=tE(259*(255*n+255)/(255*(259-255*n))*(e-.5)+.5)}if(t.posterize&&t.posterize>=2){let n=t.posterize;e=Math.round(e*(n-1))/(n-1)}return t.invert&&(e=1-e),e},"cellColor",0,function(e,t,n,r,a,i,o=0){if("source"===e||"graded"===e||!r.length)return n;if("palette"===e){if(o){let e=r.indexOf(t_(n,r));return r[((e+o)%r.length+r.length)%r.length]}return t_(n,r)}let l=r.length,s=t;return a&&(s=tE(t+(i()-.5)*a)),r[((Math.min(l-1,Math.floor(s*l))+(o||0))%l+l)%l]},"clamp01",0,tE,"extractPalette",0,function(e,t=5,n=8){let r=e.data,a=[],i=Math.max(4,4*Math.floor(r.length/4/12e3));for(let e=0;e<r.length;e+=i)r[e+3]<128||a.push([r[e],r[e+1],r[e+2]]);if(!a.length)return tL.acidPop.colors.slice();a.sort((e,t)=>tD(e)-tD(t));let o=[];for(let e=0;e<t;e++)o.push(a[Math.floor((e+.5)/t*a.length)].slice());let l=new Int32Array(a.length);for(let e=0;e<n;e++){for(let e=0;e<a.length;e++){let t=0,n=1/0;for(let r=0;r<o.length;r++){let i=a[e][0]-o[r][0],l=a[e][1]-o[r][1],s=a[e][2]-o[r][2],d=i*i+l*l+s*s;d<n&&(n=d,t=r)}l[e]=t}let e=o.map(()=>[0,0,0,0]);for(let t=0;t<a.length;t++){let n=l[t];e[n][0]+=a[t][0],e[n][1]+=a[t][1],e[n][2]+=a[t][2],e[n][3]++}o=e.map((e,t)=>e[3]?[e[0]/e[3],e[1]/e[3],e[2]/e[3]]:o[t])}o.sort((e,t)=>tD(e)-tD(t));let s=[];for(let e of o){let t=tI(e[0],e[1],e[2]);s.some(e=>{let n=tF(e),r=tF(t);return Math.abs(n[0]-r[0])+Math.abs(n[1]-r[1])+Math.abs(n[2]-r[2])<42})||s.push(t)}return s.length>=2?s:tL.acidPop.colors.slice()},"gradeRGB",0,function(e,t,n,r){if(!r)return[e,t,n];let a=tR(e,t,n),[i,o]=a,l=a[2];if(r.sat&&(o=tE(o*(1+r.sat/100))),r.vibrance&&(o=tE(o+r.vibrance/100*(1-o)*o*1.6)),r.hue&&(i+=r.hue),[e,t,n]=tk(i,o,l),r.tintAmt){let a=tF(r.tint),i=r.tintAmt/100;e+=(a[0]-e)*i,t+=(a[1]-t)*i,n+=(a[2]-n)*i}return[e,t,n]},"hexToRgb",0,tF,"hslToRgb",0,tk,"luma",0,tB,"rgbToHex",0,tI,"rgbToHsl",0,tR],15216),Array.from({length:16},(e,t)=>`motif:${t}`),e.s(["mulberry32",0,function(e){let t=e>>>0;return()=>{t|=0;let e=Math.imul((t=t+0x6d2b79f5|0)^t>>>15,1|t);return(((e=e+Math.imul(e^e>>>7,61|e)^e)^e>>>14)>>>0)/0x100000000}}],17083);let tN=2*Math.PI;e.s(["animMods",0,function(e,t,n,r,a,i,o){let l=(t+.5)/r,s=(n+.5)/a,d=e.speed,c=e.amp,u=e.freq,h=e.direction*Math.PI/180,f=l*Math.cos(h)+s*Math.sin(h),m=Math.hypot(l-e.cx,s-e.cy);switch(e.preset){case"colorRipple":{let e=m*u-o*d,t=Math.sin(tN*e);return{bandShift:.5*c*t,bandIndexAdd:Math.round(2*e),sizeMul:1+.18*c*t}}case"waveScan":return{lumAdd:.5*c*Math.sin(tN*(f*u-o*d))};case"hueCycle":return{hueAdd:360*(o*d+e.spatial*f),bandIndexAdd:Math.round((o*d+e.spatial*f)*6)};case"pulse":return{sizeMul:1+.45*c*Math.sin(tN*o*d+i*tN)};case"spinField":return{rotAdd:o*d*(.4+i)*2.2};case"paletteMarch":return{bandIndexAdd:Math.floor(o*d*2)};case"paletteDrift":return{bandShift:o*d*c*.35};case"paletteWave":{let t=Math.max(2,e.palWave.length),n=(m*u-o*d)*t,r=(Math.floor(n)%t+t)%t,a=n-Math.floor(n),i=Math.min(.5,e.palWaveBlend||0),l=0;return i>0&&a>1-i&&(l=(a-(1-i))/i),{palWaveIndex:r,palWaveMix:l,sizeMul:1+.15*c*Math.sin(tN*(m*u-o*d))}}case"rainbowRain":return{hueAdd:360*(s*u*.25-o*d),bandIndexAdd:Math.round((s*u*.6-o*d)*8)};case"glitch":{let e=43758.5453*Math.sin(127.1*t+311.7*n+74.7*Math.floor(o*d*8)),r=e-Math.floor(e);if(r>.9)return{lumAdd:(r-.95)*4*c,hueAdd:120*c,sizeMul:1+.4*c};if(r<.06)return{skip:!0};return{}}default:return{}}},"confettiPick",0,function(e,t,n,r){if(!(t.confetti>0))return null;let a=43758.5453*Math.sin(12.9898*e+78.233*t.confettiSeed);if(a-Math.floor(a)>=t.confetti)return null;let i=24634.6345*Math.sin(39.346*e+11.135*Math.floor(n*t.speed*2)+7.7*t.confettiSeed);return{colorIndex:Math.floor((i-Math.floor(i))*r)%r,sizeMul:t.confettiSize}}],5428);let t$=new Map,tO=(e,t,n,r)=>t$.set(e,{id:e,name:t,cat:n,fn:r});function tU(e,t,n,r){e.beginPath();for(let a=0;a<2*n;a++){let i=a/(2*n)*Math.PI*2-Math.PI/2,o=a%2?t*r:t,l=Math.cos(i)*o,s=Math.sin(i)*o;a?e.lineTo(l,s):e.moveTo(l,s)}e.closePath(),e.fill()}function tW(e,t,n){e.beginPath(),e.arc(0,0,t,0,2*Math.PI),e.arc(0,0,Math.max(t-n,.1),0,2*Math.PI,!0),e.fill("evenodd")}function tH(e,t,n,r,a,i){i=Math.min(i,r/2,a/2),e.beginPath(),e.moveTo(t+i,n),e.arcTo(t+r,n,t+r,n+a,i),e.arcTo(t+r,n+a,t,n+a,i),e.arcTo(t,n+a,t,n,i),e.arcTo(t,n,t+r,n,i),e.closePath()}tO("circle","Circle","Basic",(e,t)=>{e.beginPath(),e.arc(0,0,t/2,0,2*Math.PI),e.fill()}),tO("square","Square","Basic",(e,t)=>e.fillRect(-t/2,-t/2,t,t)),tO("diamond","Diamond","Basic",(e,t)=>{let n=t/2;e.beginPath(),e.moveTo(0,-n),e.lineTo(n,0),e.lineTo(0,n),e.lineTo(-n,0),e.closePath(),e.fill()}),tO("triangle","Triangle","Basic",(e,t)=>{let n=t/2,r=.866*n;e.beginPath(),e.moveTo(0,-r),e.lineTo(n,r),e.lineTo(-n,r),e.closePath(),e.fill()}),tO("hex","Hex","Basic",(e,t)=>{!function(e,t,n=0){e.beginPath();for(let r=0;r<6;r++){let a=n+r/6*Math.PI*2,i=Math.cos(a)*t,o=Math.sin(a)*t;r?e.lineTo(i,o):e.moveTo(i,o)}e.closePath()}(e,t/2,-Math.PI/2),e.fill()}),tO("pixel","Pixel","Basic",(e,t)=>e.fillRect(-(.32*t),-(.32*t),.64*t,.64*t)),tO("ring","Ring","Circles",(e,t)=>tW(e,t/2,.14*t)),tO("ringThin","Ring Thin","Circles",(e,t)=>tW(e,t/2,.07*t)),tO("donut","Donut","Circles",(e,t)=>tW(e,t/2,.3*t)),tO("dotRing","Dot + Ring","Circles",(e,t)=>{e.beginPath(),e.arc(0,0,.24*t,0,2*Math.PI),e.fill(),tW(e,t/2,.07*t)}),tO("bullseye","Bullseye","Circles",(e,t)=>{e.beginPath(),e.arc(0,0,t/2,0,2*Math.PI),e.fill(),e.save(),e.globalCompositeOperation="destination-out",e.beginPath(),e.arc(0,0,.27*t,0,2*Math.PI),e.fill(),e.globalCompositeOperation="source-over",e.beginPath(),e.arc(0,0,.12*t,0,2*Math.PI),e.fill(),e.restore()}),tO("petal","Petal","Circles",(e,t)=>{let n=t/2;e.beginPath(),e.ellipse(0,0,n,.62*n,0,0,2*Math.PI),e.fill()}),tO("squareRing","Square Ring","Squares",(e,t)=>{var n,r,a;return n=-t/2,r=-t/2,a=.14*t,void(e.fillRect(n,r,t,a),e.fillRect(n,r+t-a,t,a),e.fillRect(n,r,a,t),e.fillRect(n+t-a,r,a,t))}),tO("sqRound","Rounded Square","Squares",(e,t)=>{tH(e,-t/2,-t/2,t,t,.22*t),e.fill()}),tO("sqRoundRing","Rounded Ring","Squares",(e,t)=>{var n,r,a,i;return n=-t/2,r=-t/2,a=.22*t,i=.14*t,void(e.save(),tH(e,n,r,t,t,a),e.clip(),tH(e,n+i,r+i,t-2*i,t-2*i,Math.max(a-i,1)),e.clip("evenodd"),e.fillRect(n,r,t,t),e.restore())}),tO("sqDot","Square Dot","Squares",(e,t)=>{e.fillRect(-t/2,-t/2,t,t),e.save(),e.globalCompositeOperation="destination-out",e.beginPath(),e.arc(0,0,.2*t,0,2*Math.PI),e.fill(),e.restore()}),tO("corner","Corner","Squares",(e,t)=>{e.beginPath(),e.moveTo(-t/2,-t/2),e.lineTo(t/2,-t/2),e.lineTo(-t/2,t/2),e.closePath(),e.fill()}),tO("star4","Star 4","Stars",(e,t)=>tU(e,t/2,4,.32)),tO("star5","Star 5","Stars",(e,t)=>tU(e,t/2,5,.45)),tO("star6","Star 6","Stars",(e,t)=>tU(e,t/2,6,.5)),tO("spark","Spark","Stars",(e,t)=>{let n=t/2,r=.13*t;e.beginPath(),e.moveTo(0,-n),e.quadraticCurveTo(r,-r,n,0),e.quadraticCurveTo(r,r,0,n),e.quadraticCurveTo(-r,r,-n,0),e.quadraticCurveTo(-r,-r,0,-n),e.closePath(),e.fill()}),tO("cross","Cross","Stars",(e,t)=>{let n=.28*t;e.fillRect(-t/2,-n/2,t,n),e.fillRect(-n/2,-t/2,n,t)}),tO("asterisk","Asterisk","Stars",(e,t)=>{for(let n=0;n<4;n++)e.save(),e.rotate(n*Math.PI/4),e.fillRect(-t/2,-(.09*t),t,.18*t),e.restore()});let tG=(e,t,n)=>{let r=n[0].length,a=n.length;tO(e,t,"Retro",(e,t)=>{let i=t/r;for(let o=0;o<a;o++)for(let l=0;l<r;l++)"1"===n[o][l]&&e.fillRect(l*i-t/2,o*i-a*i/2,i,i)})};tG("invader","Invader",["00100","01110","11111","10101","01010"]),tG("invader2","Invader 8",["01000010","11111111","11011011","11111111","00111100","01100110"]),tG("ghost","Ghost",["01110","11111","10101","11111","10101"]),tG("plus","Plus Pix",["00100","00100","11111","00100","00100"]),tG("xmark","X Pix",["10001","01010","00100","01010","10001"]),tG("chevUp","Chevron up",["00100","01110","11011","10001","00000"]),tG("chevDn","Chevron dn",["00000","10001","11011","01110","00100"]),tG("checker","Checker Pix",["10101","01010","10101","01010","10101"]),tG("smiley","Smiley",["01110","10101","11111","10001","01110"]),tO("hline","H Line","Hatch",(e,t)=>e.fillRect(-t/2,-(.16*t),t,.32*t)),tO("vline","V Line","Hatch",(e,t)=>e.fillRect(-(.16*t),-t/2,.32*t,t)),tO("hatch2","Hatch x2","Hatch",(e,t)=>{e.fillRect(-t/2,-(.31*t),t,.2*t),e.fillRect(-t/2,.11*t,t,.2*t)}),tO("hatch3","Hatch x3","Hatch",(e,t)=>{for(let n=-1;n<=1;n++)e.fillRect(-t/2,n*t*.32-.08*t,t,.16*t)}),tO("grid4","Grid 4","Hatch",(e,t)=>{let n=.09*t,r=.27*t;for(let t=-1;t<=1;t+=2)for(let a=-1;a<=1;a+=2)e.fillRect(t*(r+n)/2-r/2,a*(r+n)/2-r/2,r,r)});let tq=new Map,tV=0;[...t$.values()].map(e=>({id:e.id,name:e.name,cat:e.cat}));let tY=[...t$.keys()];function tX(e,t){let n=t?14:5,r=(e.sourceW||0)*(e.sourceH||0);return r?Math.max(n,Math.ceil(Math.sqrt(r/(.6*(t?25e3:13e4))))):n}function tj(e){return tX(e,!!(e.lightsEnabled&&e.lights&&e.lights.length))}e.s(["SHAPE_IDS",0,tY,"drawShape",0,function(e,t,n){if(t.custom&&t.paths){for(let r of(e.save(),e.scale(n*(t.scale||1),n*(t.scale||1)),e.translate(-(t.cx||0),-(t.cy||0)),t.paths))e.fill(r);e.restore()}else t.fn&&t.fn(e,n)},"getShape",0,function(e){return t$.get(e)},"importSVGCached",0,function(e){if(tq.has(e))return tq.get(e);try{let t=new DOMParser().parseFromString(e,"image/svg+xml");if(t.querySelector("parsererror"))return null;let n=t.querySelector("svg");if(!n)return null;let r=(n.getAttribute("viewBox")||"").trim().split(/[\s,]+/).map(Number),a=r[2]||(n.getAttribute("width")?parseFloat(n.getAttribute("width")):100),i=r[3]||(n.getAttribute("height")?parseFloat(n.getAttribute("height")):100),o=r[0]||0,l=r[1]||0,s=[];if(t.querySelectorAll("path").forEach(e=>{let t=e.getAttribute("d");t&&s.push(new Path2D(t))}),t.querySelectorAll("circle").forEach(e=>{let t=new Path2D;t.arc(+e.getAttribute("cx")||0,+e.getAttribute("cy")||0,+e.getAttribute("r")||0,0,2*Math.PI),s.push(t)}),t.querySelectorAll("rect").forEach(e=>{let t=new Path2D;t.rect(+e.getAttribute("x")||0,+e.getAttribute("y")||0,+e.getAttribute("width")||0,+e.getAttribute("height")||0),s.push(t)}),t.querySelectorAll("ellipse").forEach(e=>{let t=new Path2D;t.ellipse(+e.getAttribute("cx")||0,+e.getAttribute("cy")||0,+e.getAttribute("rx")||0,+e.getAttribute("ry")||0,0,0,2*Math.PI),s.push(t)}),t.querySelectorAll("polygon,polyline").forEach(e=>{let t=(e.getAttribute("points")||"").trim().split(/[\s,]+/).map(Number),n=new Path2D;for(let e=0;e+1<t.length;e+=2)e?n.lineTo(t[e],t[e+1]):n.moveTo(t[e],t[e+1]);"polygon"===e.tagName&&n.closePath(),s.push(n)}),!s.length)return null;let d=1/Math.max(a||100,i||100),c={id:"custom_"+ ++tV,name:"Custom",cat:"Custom",custom:!0,paths:s,scale:d,cx:o+(a||100)/2,cy:l+(i||100)/2};return tq.set(e,c),c}catch{return null}},"pickShape",0,function(e,t,n,r,a,i){let o=t.length;if(!o)return null;switch(e){case"ramp":return t[Math.min(o-1,Math.floor(n*o))];case"interleave":{let e=n*(o-1),i=Math.floor(e),l=Math.min(o-1,i+1);return t[e-i>tz[a%8][r%8]?l:i]}case"checker":return t[(Math.min(o-1,Math.floor(n*o))+(r+a)%2)%o];case"noise":{let e=i(r,a),l=Math.min(o-1,Math.floor(n*o));return t[e<.22?Math.floor(e*o*4)%o:l]}case"stack":return t;default:return t[Math.floor(i(r,a)*o)%o]}}],145);let tK=new Set(["3d","crt","specimen","lattice","keycap","blueprint","topography","prism","marble","dreamdust","lightwind"]),tJ=-1,tQ=!1;function tZ(e){return"lego"===e.renderMode?Math.max(24,tX(e,!0)):24}let t0=-1,t1=-1,t2=0,t5=0,t3=new Map,t4=new Map;e.s(["drawLegoBrick",0,function(e,t,n,r,a,i,o,l){let qr=r&248,qa=a&248,qi=i&248,s=qr<<16|qa<<8|qi,d=t3.get(s);if(!d){if(t3.size>512)t3.clear();let e,t,n,o,l,c,u,h;(e=document.createElement("canvas")).width=t0,e.height=t1,t=e.getContext("2d"),n=t0/2,o=t1/2,c=.35*(l=Math.min(t0,t1)),t.fillStyle=`rgb(${qr}, ${qa}, ${qi})`,t.fillRect(0,0,t0,t1),t.fillStyle="rgba(0, 0, 0, 0.25)",t.beginPath(),t.arc(n+.04*l,o+.06*l,c,0,2*Math.PI),t.fill(),t.fillStyle=`rgb(${Math.min(255,qr+20)}, ${Math.min(255,qa+20)}, ${Math.min(255,qi+20)})`,t.beginPath(),t.arc(n,o,c,0,2*Math.PI),t.fill(),(u=t.createRadialGradient(n-.3*c,o-.3*c,.2*c,n,o,c)).addColorStop(0,"rgba(255, 255, 255, 0)"),u.addColorStop(.7,"rgba(0, 0, 0, 0)"),u.addColorStop(1,"rgba(0, 0, 0, 0.3)"),t.fillStyle=u,t.beginPath(),t.arc(n,o,c,0,2*Math.PI),t.fill(),(h=t.createRadialGradient(n-.3*c,o-.35*c,.05*c,n-.1*c,o-.1*c,.7*c)).addColorStop(0,"rgba(255, 255, 255, 0.5)"),h.addColorStop(1,"rgba(255, 255, 255, 0)"),t.fillStyle=h,t.beginPath(),t.arc(n,o,c,0,2*Math.PI),t.fill(),d=e,t3.set(s,d)}let c=t2*l,u=t5*l;e.globalAlpha=o,e.drawImage(d,t-c/2,n-u/2,c,u)},"enforceLegoBlockSize",0,function(e,t=!1){let n=!!t&&function(e){let t=!!e.lightsEnabled&&!tK.has(e.renderMode);if(t===tQ)return!1;if(tQ=t,t){let t=tZ(e);return!(e.fontSize>=t)&&(tJ=e.fontSize,e.fontSize=t,!0)}return tJ<0||e.fontSize!==tZ(e)?(tJ=-1,!1):(e.fontSize=tJ,tJ=-1,!0)}(e);if("lego"!==e.renderMode)return n;let r=tj(e);return e.fontSize>=r?n:(e.fontSize=r,!0)},"legoMinBlock",0,tj,"legoMinBlockUnlit",0,function(e){return tX(e,!1)},"legoTilesBegin",0,function(e,t){let n=Math.max(1,Math.min(4,Math.ceil(16/Math.max(1,Math.min(e,t))))),r=Math.max(2,Math.round(e*n)),a=Math.max(2,Math.round(t*n));if(r!==t0||a!==t1){let e=`${r}x${a}`,t=t4.get(e);if(!t)for(t=new Map,t4.set(e,t);t4.size>3;)t4.delete(t4.keys().next().value);t3=t,t0=r,t1=a}t2=e,t5=t}],29367),e.s(["drawDiscoUserGlares",0,function(e,t,n,r){if(!r||!r.length)return;let a=Math.min(t,n);for(let i of(e.save(),e.globalCompositeOperation="lighter",r)){let r=i.x*t,o=i.y*n,l=Math.max(14,(i.radius||0)*a*.5),s=(null==i.intensity?80:i.intensity)/100,d=i.blur||0;e.filter=d>0?`blur(${d}px)`:"none",function(e,t,n,r,a,i){a=null==a?1:Math.max(0,Math.min(1.4,a));let o=i||0,l=e.createRadialGradient(t,n,0,t,n,2.6*r);function s(r,i,o){e.save(),e.translate(t,n),e.rotate(r);let l=e.createLinearGradient(-i,0,i,0);l.addColorStop(0,"rgba(255, 255, 255, 0)"),l.addColorStop(.45,`rgba(255, 255, 255, ${.55*a})`),l.addColorStop(.5,`rgba(255, 255, 255, ${+a})`),l.addColorStop(.55,`rgba(255, 255, 255, ${.55*a})`),l.addColorStop(1,"rgba(255, 255, 255, 0)"),e.fillStyle=l,e.fillRect(-i,-o/2,2*i,o),e.restore()}l.addColorStop(0,`rgba(255, 255, 255, ${.7*a})`),l.addColorStop(.2,`rgba(255, 255, 255, ${.35*a})`),l.addColorStop(.5,`rgba(255, 255, 255, ${.1*a})`),l.addColorStop(1,"rgba(255, 255, 255, 0)"),e.fillStyle=l,e.beginPath(),e.arc(t,n,2.6*r,0,2*Math.PI),e.fill(),s(o+0,3.2*r,Math.max(1,.16*r)),s(o+Math.PI/2,3.2*r,Math.max(1,.16*r)),s(o+Math.PI/4,2*r,Math.max(1,.08*r)),s(o-Math.PI/4,2*r,Math.max(1,.08*r));let d=e.createRadialGradient(t,n,0,t,n,.55*r);d.addColorStop(0,`rgba(255, 255, 255, ${+a})`),d.addColorStop(.4,`rgba(255, 255, 255, ${.85*a})`),d.addColorStop(1,"rgba(255, 255, 255, 0)"),e.fillStyle=d,e.beginPath(),e.arc(t,n,.55*r,0,2*Math.PI),e.fill()}(e,r,o,l,s,(i.tilt||0)*Math.PI/180)}e.filter="none",e.restore()}],66084)}],
[[1353], e=>{"use strict";var t=e.i(88884),a=e.i(65443),o=e.i(97219),r=e.i(24092),i=e.i(93344);let n=`#version 300 es
precision mediump float;

uniform sampler2D u_image;
uniform float u_imageAspectRatio;

uniform vec4 u_colorBack;
uniform vec4 u_colorC;
uniform vec4 u_colorM;
uniform vec4 u_colorY;
uniform vec4 u_colorK;
uniform float u_size;
uniform float u_minDot;
uniform float u_contrast;
uniform float u_grainSize;
uniform float u_grainMixer;
uniform float u_grainOverlay;
uniform float u_gridNoise;
uniform float u_softness;
uniform float u_floodC;
uniform float u_floodM;
uniform float u_floodY;
uniform float u_floodK;
uniform float u_gainC;
uniform float u_gainM;
uniform float u_gainY;
uniform float u_gainK;
uniform float u_type;
uniform sampler2D u_noiseTexture;

in vec2 v_imageUV;
out vec4 fragColor;

const float shiftC = -.5;
const float shiftM = -.25;
const float shiftY = .2;
const float shiftK = 0.;

// Precomputed sin/cos for rotation angles (15\xb0, 75\xb0, 0\xb0, 45\xb0)
const float cosC = 0.9659258;  const float sinC = 0.2588190;   // 15\xb0
const float cosM = 0.2588190;  const float sinM = 0.9659258;   // 75\xb0
const float cosY = 1.0;        const float sinY = 0.0;         // 0\xb0
const float cosK = 0.7071068;  const float sinK = 0.7071068;   // 45\xb0

${i.declarePI}

vec2 randomRG(vec2 p) {
  vec2 uv = floor(p) / 100. + .5;
  return texture(u_noiseTexture, fract(uv)).rg;
}
vec3 hash23(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.3183099, 0.3678794, 0.3141592)) + 0.1;
  p3 += dot(p3, p3.yzx + 19.19);
  return fract(vec3(p3.x * p3.y, p3.y * p3.z, p3.z * p3.x));
}

float sst(float edge0, float edge1, float x) {
  return smoothstep(edge0, edge1, x);
}

vec3 valueNoise3(vec2 st) {
  vec2 i = floor(st);
  vec2 f = fract(st);
  vec3 a = hash23(i);
  vec3 b = hash23(i + vec2(1.0, 0.0));
  vec3 c = hash23(i + vec2(0.0, 1.0));
  vec3 d = hash23(i + vec2(1.0, 1.0));
  vec2 u = f * f * (3.0 - 2.0 * f);
  vec3 x1 = mix(a, b, u.x);
  vec3 x2 = mix(c, d, u.x);
  return mix(x1, x2, u.y);
}

float getUvFrame(vec2 uv, vec2 pad) {
  float left   = smoothstep(-pad.x, 0., uv.x);
  float right  = smoothstep(1. + pad.x, 1., uv.x);
  float bottom = smoothstep(-pad.y, 0., uv.y);
  float top    = smoothstep(1. + pad.y, 1., uv.y);

  return left * right * bottom * top;
}

vec4 RGBAtoCMYK(vec4 rgba) {
  float k = 1. - max(max(rgba.r, rgba.g), rgba.b);
  float denom = 1. - k;
  vec3 cmy = vec3(0.);
  if (denom > 1e-5) {
    cmy = (1. - rgba.rgb - vec3(k)) / denom;
  }
  return vec4(cmy, k) * rgba.a;
}

vec3 applyContrast(vec3 rgb) {
  return clamp((rgb - 0.5) * u_contrast + 0.5, 0.0, 1.0);
}

// Single-component CMYK extractors with contrast built-in, alpha-aware
float getCyan(vec4 rgba) {
  vec3 c = clamp((rgba.rgb - 0.5) * u_contrast + 0.5, 0.0, 1.0);
  float maxRGB = max(max(c.r, c.g), c.b);
  return (maxRGB > 1e-5 ? (maxRGB - c.r) / maxRGB : 0.) * rgba.a;
}
float getMagenta(vec4 rgba) {
  vec3 c = clamp((rgba.rgb - 0.5) * u_contrast + 0.5, 0.0, 1.0);
  float maxRGB = max(max(c.r, c.g), c.b);
  return (maxRGB > 1e-5 ? (maxRGB - c.g) / maxRGB : 0.) * rgba.a;
}
float getYellow(vec4 rgba) {
  vec3 c = clamp((rgba.rgb - 0.5) * u_contrast + 0.5, 0.0, 1.0);
  float maxRGB = max(max(c.r, c.g), c.b);
  return (maxRGB > 1e-5 ? (maxRGB - c.b) / maxRGB : 0.) * rgba.a;
}
float getBlack(vec4 rgba) {
  vec3 c = clamp((rgba.rgb - 0.5) * u_contrast + 0.5, 0.0, 1.0);
  return (1. - max(max(c.r, c.g), c.b)) * rgba.a;
}

vec2 cellCenterPos(vec2 uv, vec2 cellOffset, float channelIdx) {
  vec2 cellCenter = floor(uv) + .5 + cellOffset;
  return cellCenter + (randomRG(cellCenter + channelIdx * 50.) - .5) * u_gridNoise;
}

vec2 gridToImageUV(vec2 cellCenter, float cosA, float sinA, float shift, vec2 pad) {
  vec2 uvGrid = mat2(cosA, -sinA, sinA, cosA) * (cellCenter - shift);
  return uvGrid * pad + 0.5;
}

void colorMask(vec2 pos, vec2 cellCenter, float rad, float transparency, float grain, float channelAddon, float channelgain, float generalComp, bool isJoined, inout float outMask) {
  float dist = length(pos - cellCenter);

  float radius = rad;
  radius *= (1. + generalComp);
  radius += (.15 + channelgain * radius);
  radius = max(0., radius);
  radius = mix(0., radius, transparency);
  radius += channelAddon;
  radius *= (1. - grain);

  float mask = 1. - sst(0., radius, dist);
  if (isJoined) {
    // ink or sharp (joined)
    mask = pow(mask, 1.2);
  } else {
    // dots (separate)
    mask = sst(.5 - .5 * u_softness, .51 + .49 * u_softness, mask);
  }

  mask *= mix(1., mix(.5, 1., 1.5 * radius), u_softness);
  outMask += mask;
}

vec3 applyInk(vec3 paper, vec3 inkColor, float cov) {
  vec3 inkEffect = mix(vec3(1.0), inkColor, clamp(cov, 0.0, 1.0));
  return paper * inkEffect;
}

void main() {
  vec2 uv = v_imageUV;

  float cellsPerSide = mix(400.0, 7.0, pow(u_size, 0.7));
  float cellSizeY = 1.0 / cellsPerSide;
  vec2 pad = cellSizeY * vec2(1.0 / u_imageAspectRatio, 1.0);
  vec2 uvGrid = (uv - .5) / pad;
  float insideImageBox = getUvFrame(uv, pad);

  float generalComp = .1 * u_softness + .1 * u_gridNoise + .1 * (1. - step(0.5, u_type)) * (1.5 - u_softness);

  vec2 uvC = mat2(cosC, sinC, -sinC, cosC) * uvGrid + shiftC;
  vec2 uvM = mat2(cosM, sinM, -sinM, cosM) * uvGrid + shiftM;
  vec2 uvY = mat2(cosY, sinY, -sinY, cosY) * uvGrid + shiftY;
  vec2 uvK = mat2(cosK, sinK, -sinK, cosK) * uvGrid + shiftK;

  vec2 grainSize = mix(2000., 200., u_grainSize) * vec2(1., 1. / u_imageAspectRatio);
  vec2 grainUV = (v_imageUV - .5) * grainSize + .5;
  vec3 noiseValues = valueNoise3(grainUV);
  float grain = sst(.55, 1., noiseValues.r);
  grain *= u_grainMixer;

  vec4 outMask = vec4(0.);
  bool isJoined = u_type > 0.5;

  if (u_type < 1.5) {
    // dots or ink: per-cell color sampling
    for (int dy = -1; dy <= 1; dy++) {
      for (int dx = -1; dx <= 1; dx++) {
        vec2 cellOffset = vec2(float(dx), float(dy));

        vec2 cellCenterC = cellCenterPos(uvC, cellOffset, 0.);
        vec4 texC = texture(u_image, gridToImageUV(cellCenterC, cosC, sinC, shiftC, pad));
        colorMask(uvC, cellCenterC, getCyan(texC), insideImageBox * texC.a, grain, u_floodC, u_gainC, generalComp, isJoined, outMask[0]);

        vec2 cellCenterM = cellCenterPos(uvM, cellOffset, 1.);
        vec4 texM = texture(u_image, gridToImageUV(cellCenterM, cosM, sinM, shiftM, pad));
        colorMask(uvM, cellCenterM, getMagenta(texM), insideImageBox * texM.a, grain, u_floodM, u_gainM, generalComp, isJoined, outMask[1]);

        vec2 cellCenterY = cellCenterPos(uvY, cellOffset, 2.);
        vec4 texY = texture(u_image, gridToImageUV(cellCenterY, cosY, sinY, shiftY, pad));
        colorMask(uvY, cellCenterY, getYellow(texY), insideImageBox * texY.a, grain, u_floodY, u_gainY, generalComp, isJoined, outMask[2]);

        vec2 cellCenterK = cellCenterPos(uvK, cellOffset, 3.);
        vec4 texK = texture(u_image, gridToImageUV(cellCenterK, cosK, sinK, shiftK, pad));
        colorMask(uvK, cellCenterK, getBlack(texK), insideImageBox * texK.a, grain, u_floodK, u_gainK, generalComp, isJoined, outMask[3]);
      }
    }
  } else {
    // sharp: direct px color sampling
    vec4 tex = texture(u_image, uv);
    tex.rgb = applyContrast(tex.rgb);
    insideImageBox *= tex.a;
    vec4 cmykOriginal = RGBAtoCMYK(tex);
    for (int dy = -1; dy <= 1; dy++) {
      for (int dx = -1; dx <= 1; dx++) {
        vec2 cellOffset = vec2(float(dx), float(dy));

        colorMask(uvC, cellCenterPos(uvC, cellOffset, 0.), cmykOriginal.x, insideImageBox, grain, u_floodC, u_gainC, generalComp, isJoined, outMask[0]);
        colorMask(uvM, cellCenterPos(uvM, cellOffset, 1.), cmykOriginal.y, insideImageBox, grain, u_floodM, u_gainM, generalComp, isJoined, outMask[1]);
        colorMask(uvY, cellCenterPos(uvY, cellOffset, 2.), cmykOriginal.z, insideImageBox, grain, u_floodY, u_gainY, generalComp, isJoined, outMask[2]);
        colorMask(uvK, cellCenterPos(uvK, cellOffset, 3.), cmykOriginal.w, insideImageBox, grain, u_floodK, u_gainK, generalComp, isJoined, outMask[3]);
      }
    }
  }

  float shape;

  float C = outMask[0];
  float M = outMask[1];
  float Y = outMask[2];
  float K = outMask[3];

  if (isJoined) {
    // ink or sharp: apply threshold for joined dots
    float th = .5;
    float sLeft = th * u_softness;
    float sRight = (1. - th) * u_softness + .01;
    C = smoothstep(th - sLeft - fwidth(C), th + sRight, C);
    M = smoothstep(th - sLeft - fwidth(M), th + sRight, M);
    Y = smoothstep(th - sLeft - fwidth(Y), th + sRight, Y);
    K = smoothstep(th - sLeft - fwidth(K), th + sRight, K);
  }

  C *= u_colorC.a;
  M *= u_colorM.a;
  Y *= u_colorY.a;
  K *= u_colorK.a;

  vec3 ink = vec3(1.);
  ink = applyInk(ink, u_colorK.rgb, K);
  ink = applyInk(ink, u_colorC.rgb, C);
  ink = applyInk(ink, u_colorM.rgb, M);
  ink = applyInk(ink, u_colorY.rgb, Y);

  shape = clamp(max(max(C, M), max(Y, K)), 0., 1.);

  vec3 color = u_colorBack.rgb * u_colorBack.a;

  float opacity = u_colorBack.a;
  color = mix(color, ink, shape);
  opacity += shape;
  opacity = clamp(opacity, 0., 1.);

  float grainOverlay = mix(noiseValues.g, noiseValues.b, .5);
  grainOverlay = pow(grainOverlay, 1.3);

  float grainOverlayV = grainOverlay * 2. - 1.;
  vec3 grainOverlayColor = vec3(step(0., grainOverlayV));
  float grainOverlayStrength = u_grainOverlay * abs(grainOverlayV);
  grainOverlayStrength = pow(grainOverlayStrength, .8);
  color = mix(color, grainOverlayColor, .5 * grainOverlayStrength);

  opacity += .5 * grainOverlayStrength;
  opacity = clamp(opacity, 0., 1.);

  fragColor = vec4(color, opacity);
}
`,s=`#version 300 es
precision mediump float;

layout(location = 0) in vec4 a_position;

uniform vec2 u_resolution;
uniform float u_pixelRatio;
uniform float u_imageAspectRatio;
uniform float u_originX;
uniform float u_originY;
uniform float u_worldWidth;
uniform float u_worldHeight;
uniform float u_fit;
uniform float u_scale;
uniform float u_rotation;
uniform float u_offsetX;
uniform float u_offsetY;

out vec2 v_imageUV;

void main() {
  gl_Position = a_position;

  vec2 uv = gl_Position.xy * .5;
  vec2 boxOrigin = vec2(.5 - u_originX, u_originY - .5);
  vec2 givenBoxSize = vec2(u_worldWidth, u_worldHeight);
  givenBoxSize = max(givenBoxSize, vec2(1.)) * u_pixelRatio;
  float r = u_rotation * 3.14159265358979323846 / 180.;
  mat2 graphicRotation = mat2(cos(r), sin(r), -sin(r), cos(r));
  vec2 graphicOffset = vec2(-u_offsetX, u_offsetY);

  vec2 imageBoxSize;
  if (u_fit == 1.) { // contain
    imageBoxSize.x = min(u_resolution.x / u_imageAspectRatio, u_resolution.y) * u_imageAspectRatio;
  } else if (u_fit == 2.) { // cover
    imageBoxSize.x = max(u_resolution.x / u_imageAspectRatio, u_resolution.y) * u_imageAspectRatio;
  } else {
    imageBoxSize.x = min(10.0, 10.0 / u_imageAspectRatio * u_imageAspectRatio);
  }
  imageBoxSize.y = imageBoxSize.x / u_imageAspectRatio;
  vec2 imageBoxScale = u_resolution.xy / imageBoxSize;

  v_imageUV = uv;
  v_imageUV *= imageBoxScale;
  v_imageUV += boxOrigin * (imageBoxScale - 1.);
  v_imageUV += graphicOffset;
  v_imageUV /= u_scale;
  v_imageUV.x *= u_imageAspectRatio;
  v_imageUV = graphicRotation * v_imageUV;
  v_imageUV.x /= u_imageAspectRatio;

  v_imageUV += .5;
  v_imageUV.y = 1. - v_imageUV.y;
}`,l=["u_resolution","u_pixelRatio","u_imageAspectRatio","u_originX","u_originY","u_worldWidth","u_worldHeight","u_fit","u_scale","u_rotation","u_offsetX","u_offsetY","u_image","u_noiseTexture","u_colorBack","u_colorC","u_colorM","u_colorY","u_colorK","u_size","u_minDot","u_contrast","u_softness","u_grainSize","u_grainMixer","u_grainOverlay","u_gridNoise","u_floodC","u_floodM","u_floodY","u_floodK","u_gainC","u_gainM","u_gainY","u_gainK","u_type"],c=null,u=null,h=null,f=null,d=null,m=null,p=!1,g={},v="paperhalftone",x={dots:0,ink:1,sharp:2};function b(e,t,a){let o=e.createShader(t);return(e.shaderSource(o,a),e.compileShader(o),e.getShaderParameter(o,e.COMPILE_STATUS))?o:(console.error("paperHalftone shader:",e.getShaderInfoLog(o)),null)}function w(){(0,o.releaseContext)(u),(0,o.forgetGL)(v),p=!1,c=null,u=null,h=null,(0,r.forgetSourceTex)(f),f=null,d=null,m=null}let y=(e,t,a)=>{let o=e[t];return"number"==typeof o?o:a};function T(e,t){if("string"!=typeof e)return t;let a=/^#?([0-9a-f]{6})$/i.exec(e.trim());if(!a)return t;let o=parseInt(a[1],16);return[(o>>16&255)/255,(o>>8&255)/255,(255&o)/255,1]}function A(e,t,a){let o=a<=e?0:a>=t?1:(a-e)/(t-e);return o*o*(3-2*o)}e.s(["renderPaperHalftone",0,function(e,i,E,R,S,_=1){if(!e.source)return;if(!function(){if(p)return!1;if(u&&!u.isContextLost())return(0,o.touchGL)(v,w),!0;if(u&&w(),"u"<typeof document)return!1;try{(c=document.createElement("canvas")).addEventListener("webglcontextlost",e=>{e.preventDefault(),w()}),(0,o.touchGL)(v,w);let e=c.getContext("webgl2",{alpha:!0,depth:!1,stencil:!1,premultipliedAlpha:!1});if(!e)return p=!0,!1;let t=b(e,e.VERTEX_SHADER,s),a=b(e,e.FRAGMENT_SHADER,n);if(!t||!a)return p=!0,!1;let r=e.createProgram();if(e.attachShader(r,t),e.attachShader(r,a),e.linkProgram(r),!e.getProgramParameter(r,e.LINK_STATUS))return console.error("paperHalftone link:",e.getProgramInfoLog(r)),p=!0,!1;for(let t of l)g[t]=e.getUniformLocation(r,t);let i=e.createVertexArray();e.bindVertexArray(i);let x=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,x),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0);let y=e.createTexture();return e.bindTexture(e.TEXTURE_2D,y),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),f=y,d=function(e){let t=new Uint8Array(262144);for(let e=0;e<t.length;e++)t[e]=256*Math.random()|0;let a=e.createTexture();return e.bindTexture(e.TEXTURE_2D,a),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,256,256,0,e.RGBA,e.UNSIGNED_BYTE,t),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.REPEAT),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.REPEAT),a}(e),m=r,u=e,h=i,!0}catch(e){return console.error("paperHalftone init:",e),p=!0,!1}}())return void i.drawImage((0,t.effectFrame)(e),0,0,E,R);let C=u;(c.width!==E||c.height!==R)&&(c.width=E,c.height=R),C.activeTexture(C.TEXTURE0),C.bindTexture(C.TEXTURE_2D,f),C.pixelStorei(C.UNPACK_FLIP_Y_WEBGL,!1);try{(0,r.uploadSourceTex)(C,f,e,(0,t.effectFrame)(e))}catch{return}C.activeTexture(C.TEXTURE1),C.bindTexture(C.TEXTURE_2D,d),C.viewport(0,0,E,R),C.useProgram(m),C.bindVertexArray(h),C.clearColor(0,0,0,0),C.clear(C.COLOR_BUFFER_BIT);let k=E/R;C.uniform2f(g.u_resolution,E,R),C.uniform1f(g.u_pixelRatio,1),C.uniform1f(g.u_imageAspectRatio,k),C.uniform1f(g.u_originX,.5),C.uniform1f(g.u_originY,.5),C.uniform1f(g.u_worldWidth,0),C.uniform1f(g.u_worldHeight,0),C.uniform1f(g.u_fit,2),C.uniform1f(g.u_scale,y(e,"hcScale",1)),C.uniform1f(g.u_rotation,0),C.uniform1f(g.u_offsetX,0),C.uniform1f(g.u_offsetY,0),C.uniform1i(g.u_image,0),C.uniform1i(g.u_noiseTexture,1);let P=T(e.hcColorBack,[1,.98,.94,1]);C.uniform4f(g.u_colorBack,P[0],P[1],P[2],P[3]);let{amt:U,p:I}=(0,a.motionClock)(e,S),M=U>0?A(.86,.98,I):0,L=e=>U>0?1-U*(1-A(.03+.12*e,.17+.12*e,I)*(1-M)):1,D=T(e.hcC,[.349,.686,.773,1]);C.uniform4f(g.u_colorC,D[0],D[1],D[2],L(0));let F=T(e.hcM,[.847,.412,.486,1]);C.uniform4f(g.u_colorM,F[0],F[1],F[2],L(1));let B=T(e.hcY,[.98,.847,.361,1]);C.uniform4f(g.u_colorY,B[0],B[1],B[2],L(2));let G=T(e.hcK,[.176,.157,.141,1]);C.uniform4f(g.u_colorK,G[0],G[1],G[2],L(3)),C.uniform1f(g.u_size,y(e,"hcSize",.2)),C.uniform1f(g.u_minDot,y(e,"hcMinDot",0)),C.uniform1f(g.u_contrast,y(e,"hcContrast",1.25)),C.uniform1f(g.u_softness,y(e,"hcSoftness",.4)),C.uniform1f(g.u_grainSize,y(e,"hcGrainSize",.5)),C.uniform1f(g.u_grainMixer,y(e,"hcGrainMixer",.15)),C.uniform1f(g.u_grainOverlay,y(e,"hcGrainOverlay",.1)),C.uniform1f(g.u_gridNoise,y(e,"hcGridNoise",.45)),C.uniform1f(g.u_floodC,y(e,"hcFloodC",.15)),C.uniform1f(g.u_floodM,y(e,"hcFloodM",0)),C.uniform1f(g.u_floodY,y(e,"hcFloodY",0)),C.uniform1f(g.u_floodK,y(e,"hcFloodK",0)),C.uniform1f(g.u_gainC,y(e,"hcGainC",.3)),C.uniform1f(g.u_gainM,y(e,"hcGainM",0)),C.uniform1f(g.u_gainY,y(e,"hcGainY",.2)),C.uniform1f(g.u_gainK,y(e,"hcGainK",0)),C.uniform1f(g.u_type,x[e.hcType]??2),C.drawArrays(C.TRIANGLES,0,3),i.drawImage(c,0,0,E,R)}],1353)}],
[[36997,34472,15783,47152,7512,94228], e=>{"use strict";var t=e.i(88884),a=e.i(69160),o=e.i(97219),r=e.i(24092),i=e.i(65443),n=e.i(38848);let s=`#version 300 es
layout(location=0) in vec2 aPos;
out vec2 vUV;
void main() {
  vUV = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`,l=`
uniform float uContrast;
uniform float uBright;
uniform float uInvert;
vec3 srcAt(sampler2D t, vec2 uv) {
  vec3 c = texture(t, clamp(uv, 0.0, 1.0)).rgb;
  c = (c - 0.501961) * uContrast + 0.501961 + uBright;
  c = clamp(c, 0.0, 1.0);
  if (uInvert > 0.5) c = 1.0 - c;
  return c;
}`,c=`#version 300 es
precision highp float;
in vec2 vUV;
out vec4 outColor;
uniform sampler2D uSrc;
uniform vec2  uRes;
uniform float uTime;
uniform float uAnimated;   // ANIMATION DEPTH 0..1 (Animation Intensity): how far
                           // the loss/reconstruct cycle swings away from the
                           // still frame's full mosh. 0 = the still.
uniform float uBlock;      // 0..1 block size (higher = larger blocks)
uniform float uDisplace;   // 0..1 torn-block shift distance
uniform float uScatter;    // 0..1 fraction of blocks torn
uniform float uSmear;      // 0..1 horizontal streak smear
uniform float uSplit;      // 0..1 rgb aberration
uniform float uGrain;      // 0..1 film grain
uniform float uDuotone;    // 0..1 duotone grade blend
uniform vec3  uInks[5];    // duotone gradient inks, dark → light
uniform int   uInkCount;   // 2..5 inks actually in use
uniform vec2  uDir;        // Animation Style travel direction, GL space (y UP)
uniform float uSeed;       // shuffle seed
uniform float uIntensity;  // master gain
uniform float uCov;        // 0..1 master Coverage: how far the decode fails
${l}

const vec3 LUMA = vec3(0.299, 0.587, 0.114);

float hash11(float p) {
  p = fract(p * 0.1031);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}
float hash21(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
// N-stop duotone gradient map (inks spread evenly across luma). A function, not
// inline in main(), because the lost-block branch relocates a SECOND sample of
// the frame and it has to come back through the same grade — a relocated block
// that skipped the map was exactly the "colourful block" that broke the look.
vec3 duoGrade(vec3 c) {
  float lum = dot(c, LUMA);
  int segs = uInkCount - 1;
  float g = clamp(lum, 0.0, 1.0) * float(segs);
  int i0 = min(int(floor(g)), segs - 1);
  // smoothstep inside the segment keeps the eased ramp the 3-stop grade had.
  vec3 duo = mix(uInks[i0], uInks[i0 + 1], smoothstep(0.0, 1.0, g - float(i0)));
  return mix(c, duo, uDuotone);
}

void main() {
  // ── I-frame decode-failure cycle ──
  // One cycle per animSpeed: a CLEAN decoded frame, then the decoder "loses"
  // information — large macroblocks appear holding WRONG colours and whole areas
  // go MISSING — then the reconstruction front sweeps back and the missing areas
  // SLOWLY FILL to the correct image. All in place, like a broken MP4 recovering
  // its keyframe. Static (animation off) shows the full mosh (corr = 1).
  //
  // Both fronts are RADIAL and travel OUTWARD FROM THE FRAME CENTRE: the loss
  // edge (lossF) races out first, the heal edge (healF) follows more slowly, so
  // the corruption reads as a ring blowing out of the middle and off the edges.
  // Animation Style aims that ring (uDir) — see the rank below.
  // Ranking the fronts by a hash of the cell (as this once did) is what made the
  // decode appear to start in one corner — hash21 is near-linear for small
  // integer cells, so the rank correlated with x+y and swept diagonally.
  float corr = 1.0;      // corruption strength (0 = clean decode, 1 = full loss)
  float lossF = 1.0;     // loss front radius: blocks inside it have lost data
  float healF = 0.0;     // heal front radius: blocks inside it are decoded back
  float cycSeed = 0.0;   // ONE layout per cycle so the fill is coherent, not frantic
  if (uAnimated > 0.0) {
    float p = fract(uTime);
    float rise = smoothstep(0.08, 0.24, p);        // decoder loses info fast
    float fall = 1.0 - smoothstep(0.32, 0.92, p);  // reconstruct slowly (the fill)
    // DEPTH. The still frame is the FULLY moshed one (corr 1, nothing decoded
    // back), and the animation is the swing down to a clean decode and back, so
    // the intensity is how deep that swing cuts. At 0 corr holds at 1 and the
    // residual branch below is gated off entirely, so the paused frame stands.
    corr = mix(1.0, min(rise, fall), uAnimated);
    lossF = mix(1.0, smoothstep(0.04, 0.46, p), uAnimated);
    healF = smoothstep(0.30, 0.96, p) * uAnimated;
    // One layout for EVERY cycle. Keyed to the cycle count, the blocks jumped
    // mid-cycle below Intensity 100 and the seam frame changed at 100, so no
    // export could loop cleanly. Cycle 0 keeps the layout it always had.
    cycSeed = 0.0;
  }
  float seed = uSeed + cycSeed;
  vec2 px = vUV * uRes;

  // ── Macroblock grid. Blocks are slightly wider than tall (rectangular tiles,
  //    like real macroblocks), and the width is jittered per-row so tiles come
  //    in mixed sizes rather than a uniform checkerboard. rowJit MUST be keyed to
  //    the tile row (blockPx), not a separate band — otherwise the column width
  //    changes mid-tile and cells shred into ragged fragments instead of clean
  //    rectangles. Blocks BLOOM larger as the decode fails (big macroblocks). ──
  // Blocks bloom with the decode failure, by the animation's depth — at 0 the
  // grid is the still frame's, not a permanently doubled one.
  float blockPx = mix(18.0, 130.0, uBlock) * mix(1.0, 1.0 + corr * 1.1, uAnimated);
  float row     = floor(px.y / blockPx);
  float rowJit  = 0.7 + 0.6 * hash11(row * 1.7 + seed);
  vec2  bSize   = vec2(blockPx * 1.25 * rowJit, blockPx);
  vec2  cell    = vec2(floor(px.x / bSize.x), row);
  vec2  cf      = vec2(fract(px.x / bSize.x), fract(px.y / blockPx));

  // Per-block randoms.
  float r  = hash21(cell + seed * 3.1);
  float r2 = hash21(cell.yx * 1.7 + seed * 2.3);

  // Torn blocks: the top uScatter fraction of blocks slide out of place. At high
  // Scatter this reassembles nearly the WHOLE frame (not a sprinkle of tears).
  // Scaled by the cycle so a clean-decoded frame has no tears (corr → 0).
  float torn = step(1.0 - uScatter * corr, r);

  // Integer-block shift so torn tiles land on the block grid (reads as shuffle,
  // not a smooth warp). Signed magnitude is biased OFF zero so every torn block
  // visibly slides — no "dead" tiles that sit in place and read as untorn.
  // Horizontal tearing dominates (real macroblocks rip sideways); vertical is
  // lighter and can be zero.
  vec2  rnd = vec2(hash11(r * 91.7), hash11(r * 13.3));
  float sx  = hash11(r * 57.1) < 0.5 ? -1.0 : 1.0;
  float sy  = hash11(r * 23.9) < 0.5 ? -1.0 : 1.0;
  vec2  off = vec2(
    sx * (floor(rnd.x * (2.0 + uDisplace * 12.0)) + 1.0),
    sy *  floor(rnd.y * (1.0 + uDisplace * 6.0))
  );

  vec2 sPx = px;
  float smear = step(0.62, r2) * step(0.5, torn) * uSmear;
  if (torn > 0.5) {
    sPx = px + off * bSize;
  }
  // Chunky quantize inside EVERY tile — coarse "pixelated" datamosh blocks so the
  // WHOLE frame reads as a mosaic of macroblocks (torn tiles just sample from a
  // shifted cell), not a clean image with a few scattered blocks over it.
  // Chunky quantize fades in with the decode failure: a clean frame samples the
  // real image (quantK → 0), corruption snaps it to coarse macroblocks.
  vec2 q = bSize * 0.25;
  vec2 sPxQ = (floor(sPx / q) + 0.5) * q;
  // Coverage decides how coarse the decode gets: at 0 the tile samples the real
  // pixel (no quantize at all), so there is nothing to fade over the source.
  float quantK = ((uAnimated > 0.5) ? smoothstep(0.0, 0.35, corr) : 1.0) * uCov;
  sPx = mix(sPx, sPxQ, quantK);
  // Smear: freeze x to the tile's left column → a horizontal streak rip.
  if (smear > 0.5) {
    sPx.x = (cell.x + off.x) * bSize.x + bSize.x * 0.06;
  }
  vec2 sUV = sPx / uRes;

  // ── RGB channel split, heaviest on torn edges ──
  float ab = uSplit * 0.014 * (0.35 + torn) + uSplit * 0.002;
  vec3 c;
  c.r = srcAt(uSrc, sUV + vec2(ab, 0.0)).r;
  c.g = srcAt(uSrc, sUV).g;
  c.b = srcAt(uSrc, sUV - vec2(ab, 0.0)).b;

  // ── N-stop duotone gradient map (inks are spread evenly across luma) ──
  float lum = dot(c, LUMA);
  vec3 col = duoGrade(c);
  vec3 inkHigh = uInks[uInkCount - 1];

  // ── I-frame residual: blocks the loss front has passed but the heal front has
  // not yet reached have LOST THEIR PLACE, not their colour. Two outcomes, and
  // only two: the block shows a far-away part of the frame (relocation), or it
  // decodes to nothing and sits as a flat void plate. Injected hues are
  // deliberately absent — a real broken decode re-points at the wrong memory,
  // it does not synthesise colours the picture never had, and the confetti that
  // came out of hsv2rgb here fought the duotone grade for the whole frame.
  // Membership is by the block's RADIUS from the frame centre, so the corruption
  // expands outward from the middle and then clears from the middle, in a stable
  // spatial order rather than flickering. ──
  float voidBlk = 0.0;   // this block decoded to nothing (drives the marquee below)
  if (uAnimated > 0.0) {
    // Block centre → distance from frame centre, normalised so the corners sit
    // at 1.0 (length of the half-diagonal is sqrt(2) in half-extent units). The
    // per-block hash only JITTERS the radius, so the front is ragged instead of
    // a clean circle without reintroducing a directional bias.
    vec2  bCenter = (cell + 0.5) * bSize;
    vec2  d       = (bCenter - uRes * 0.5) / (uRes * 0.5);
    // ANIMATION STYLE. The picker aims the sweep without moving its origin: the
    // front still starts at the centre, but blocks DOWNSTREAM of the direction
    // get their rank pulled down (engulfed sooner) and upstream ones pushed up
    // (engulfed later), so the ring leaves the middle as a teardrop running the
    // way the picker points. A pure radius has no axis for a direction control
    // to steer, which is what left the picker dead in this mode.
    // uDir is unit, so |x|+|y| is the projected extent of the unit square — the
    // same span rebasing scanCoord() uses, so a diagonal reads as far as an axis.
    float span    = max(abs(uDir.x) + abs(uDir.y), 1e-4);
    float proj    = dot(d, uDir) / span;
    float rad     = clamp(length(d) * 0.70710678 - proj * 0.45 + (r - 0.5) * 0.16, 0.0, 1.0);
    float missing = step(rad, lossF) * step(healF, rad);
    if (missing > 0.5) {
      // RELOCATION. The lost block re-points at another cell entirely — a whole
      // -block jump, several blocks out, so the tile reads as a piece of the
      // picture that has travelled, not as a local warp. The jump WRAPS
      // (fract) instead of clamping: a clamped jump off the frame smears the
      // border pixel across the tile, which is the one artifact that looks like
      // a bug rather than a broken decode.
      vec2 jSgn  = vec2(hash11(r * 31.7) < 0.5 ? -1.0 : 1.0,
                        hash11(r * 51.3) < 0.5 ? -1.0 : 1.0);
      vec2 jump  = jSgn * vec2(floor(hash11(r * 9.0) * 9.0) + 2.0,
                               floor(hash11(r * 71.1) * 6.0));
      vec3 moved = duoGrade(srcAt(uSrc, fract((sPx + jump * bSize) / uRes)));
      // A share of relocated blocks land on the SAME row band, giving the long
      // horizontal runs of shifted tiles the reference frame is built out of.
      float runB = step(0.55, hash11(r * 17.9));
      vec3 run   = duoGrade(srcAt(uSrc,
                     fract((sPx + vec2(jump.x * 2.0, 0.0) * bSize) / uRes)));
      moved = mix(moved, run, runB);

      // VOID. The rest decode to nothing: a flat plate just off the darkest ink,
      // slightly varied per block so the holes do not read as one painted shape.
      voidBlk = step(0.66, hash11(r * 7.3));
      vec3 hole = uInks[0] * (0.55 + 0.5 * hash11(r * 3.7));

      col = mix(col, mix(moved, hole, voidBlk), 0.95 * uCov);
    }
  }

  // Smeared tiles read as blown-out light streaks — lift toward the highlight.
  col += inkHigh * smear * 0.22 * smoothstep(0.25, 0.9, lum);

  // ── Dashed selection marquee on a subset of torn blocks ──
  float edgePx = min(min(cf.x * bSize.x, (1.0 - cf.x) * bSize.x),
                     min(cf.y * bSize.y, (1.0 - cf.y) * bSize.y));
  float onEdge = 1.0 - step(1.4, edgePx);
  float dash   = step(0.5, fract((px.x + px.y) / 7.0));
  // Void plates keep their selection drawn around them far more often than torn
  // tiles do — an empty slot still ringed by marching ants is the tell that an
  // edit took the data out, and it is what makes the holes read as intentional.
  float sel    = max(step(0.74, r2) * torn, voidBlk * step(0.30, r2));
  float marq   = onEdge * dash * sel;
  col = mix(col, vec3(0.92), marq * mix(0.55, 0.8, voidBlk) * uCov);

  // ── Fine film grain ──
  if (uGrain > 0.001) {
    float n = hash21(vUV * uRes + vec2(fract(seed) * 137.0, fract(seed * 0.7) * 79.0));
    col += (n - 0.5) * uGrain * 0.34;
  }

  col *= uIntensity;
  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`,u=!1,h=null,f=null,d=null,m=null,p=null,g={},v=["uSrc","uRes","uTime","uAnimated","uBlock","uDisplace","uScatter","uSmear","uSplit","uGrain","uDuotone","uInks","uInkCount","uDir","uSeed","uIntensity","uCov","uContrast","uBright","uInvert"];function x(e,t,a){let o=e.createShader(t);return(e.shaderSource(o,a),e.compileShader(o),e.getShaderParameter(o,e.COMPILE_STATUS))?o:(console.error("datamosh shader:",e.getShaderInfoLog(o)),null)}let b="datamosh";function w(){(0,o.releaseContext)(f),(0,o.forgetGL)(b),u=!1,h=null,f=null,d=null,m=null,p=null}e.s(["renderDatamosh",0,function(e,l,y,T,A,E=1){if(!e.source)return;if(!function(){if(u)return!1;if(f&&!f.isContextLost())return(0,o.touchGL)(b,w),!0;f&&w();try{(h=document.createElement("canvas")).addEventListener("webglcontextlost",e=>{e.preventDefault(),w()}),(0,o.touchGL)(b,w);let e=h.getContext("webgl2",{alpha:!1,antialias:!1,depth:!1,stencil:!1,premultipliedAlpha:!1});if(!e)return u=!0,!1;let t=x(e,e.VERTEX_SHADER,s),a=x(e,e.FRAGMENT_SHADER,c);if(!t||!a)return u=!0,!1;let r=e.createProgram();if(e.attachShader(r,t),e.attachShader(r,a),e.linkProgram(r),!e.getProgramParameter(r,e.LINK_STATUS))return console.error("datamosh link:",e.getProgramInfoLog(r)),u=!0,!1;for(let t of v)g[t]=e.getUniformLocation(r,t);let i=e.createVertexArray();e.bindVertexArray(i);let n=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,n),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0);let l=e.createTexture();return e.bindTexture(e.TEXTURE_2D,l),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),m=l,p=r,f=e,d=i,!0}catch(e){return console.error("datamosh init:",e),u=!0,!1}}())return void l.drawImage((0,t.effectFrame)(e),0,0,y,T);let R=f;(h.width!==y||h.height!==T)&&(h.width=y,h.height=T),R.activeTexture(R.TEXTURE0),R.bindTexture(R.TEXTURE_2D,m),R.pixelStorei(R.UNPACK_FLIP_Y_WEBGL,!0);try{(0,r.uploadSourceTex)(R,m,e,(0,t.effectFrame)(e))}catch{return}let S=259*(e.contrast+255)/(255*(259-e.contrast)),_=e.animated&&null!=A?A/Math.max(300,e.animSpeed||3e3):0,C=(e.dmPalette?.length??0)>=2?e.dmPalette.slice(0,5):["#100a1e","#7a2ea8","#ff6a3d","#ffe9c7"],k=C.length,P=new Float32Array(15);C.forEach((e,t)=>{let[a,o,r]=function(e,t){let a=/^#?([0-9a-f]{6})$/i.exec((e||"").trim());if(!a)return t;let o=parseInt(a[1],16);return[(o>>16&255)/255,(o>>8&255)/255,(255&o)/255]}(e,[.5,.5,.5]);P[3*t]=a,P[3*t+1]=o,P[3*t+2]=r}),R.bindVertexArray(d),R.bindFramebuffer(R.FRAMEBUFFER,null),R.viewport(0,0,y,T),R.useProgram(p),R.uniform1i(g.uSrc,0),R.uniform2f(g.uRes,y,T),R.uniform1f(g.uTime,_),R.uniform1f(g.uAnimated,(0,i.animAmount)(e,A));let U=(0,a.coverageAmount)(e);R.uniform1f(g.uBlock,(e.dmBlock??22)/100),R.uniform1f(g.uDisplace,(e.dmDisplace??65)/100*U),R.uniform1f(g.uScatter,(e.dmScatter??22)/100*U),R.uniform1f(g.uSmear,(e.dmSmear??45)/100*U),R.uniform1f(g.uSplit,(e.dmSplit??45)/100*U),R.uniform1f(g.uGrain,(e.dmGrain??30)/100*U),R.uniform1f(g.uDuotone,(e.dmDuotone??90)/100*U),R.uniform3fv(g.uInks,P),R.uniform1i(g.uInkCount,k);let[I,M]=(0,n.scanUniform)(e.animPreset);R.uniform2f(g.uDir,I,-M),R.uniform1f(g.uSeed,(e.dmSeed??4)*1.7),R.uniform1f(g.uIntensity,(e.dmIntensity??100)/100),R.uniform1f(g.uCov,U),R.uniform1f(g.uContrast,S),R.uniform1f(g.uBright,e.brightness/100),R.uniform1f(g.uInvert,+!!e.invert),R.drawArrays(R.TRIANGLES,0,3),l.drawImage(h,0,0)}],36997);let y=`#version 300 es
layout(location=0) in vec2 aPos;
out vec2 vUV;
void main() {
  vUV = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`,T=`#version 300 es
precision highp float;
in vec2 vUV;
out vec4 outColor;

uniform sampler2D uSrc;
uniform vec2  uRes;
uniform float uPanel;      // grid cells across (world frequency of the tiling)
uniform float uSeam;       // 0..1 mullion darkness + glint
uniform float uRefract;    // 0..1 reed-lens bend + per-panel shift
uniform float uFlow;       // 0..1 vertical liquid warp strength
uniform float uViscosity;  // ripple scale (world frequency of the flow)
uniform float uSheen;      // 0..1 wet specular
uniform float uLight;      // light angle, radians
uniform float uPhase;      // 0..1 position inside one animation loop, 0 when still
uniform float uAnim;       // ANIMATION DEPTH 0..1 (Animation Intensity). Scales
                           // the reflection sweep, the water's advection and the
                           // gleam's swing; 0 is the still pane.
uniform float uContrast;   // global tone pipeline contrast factor
uniform float uBright;     // global brightness, -1..1
uniform float uInvert;     // 0/1
uniform sampler2D uPaneMask; // per-pane coverage: 1 = glazed, 0 = open frame
uniform vec2  uPaneCells;    // pane grid dims; x < 0.5 = every pane glazed

const vec3 LUMA = vec3(0.299, 0.587, 0.114);

// COVERAGE = HOW MANY PANES ARE GLAZED. The sheet is a grid, so coverage is
// resolved on that grid: each pane is fitted WHOLE or left as open frame. Never
// a region growing over the picture — glass comes in sheets, not in blobs.
float paneGlazed(vec2 cell) {
  if (uPaneCells.x < 0.5) return 1.0;
  return texture(uPaneMask, (cell + 0.5) / uPaneCells).r;
}

// Tone pipeline (same order as the other replacement engines), then invert.
vec3 srcAt(vec2 uv) {
  vec3 c = texture(uSrc, clamp(uv, 0.0, 1.0)).rgb;
  c = (c - 0.501961) * uContrast + 0.501961 + uBright;
  c = clamp(c, 0.0, 1.0);
  if (uInvert > 0.5) c = 1.0 - c;
  return c;
}

// ---- value-noise fbm --------------------------------------------------------
float hash(vec2 p) {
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
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
float fbm(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) {
    s += a * vnoise(p);
    p = p * 2.03 + vec2(19.1, 47.3);
    a *= 0.5;
  }
  return s;
}

// Seamlessly looping fbm: the field is advected by travel over one loop and
// crossfaded against a copy that is already one full period along, weighted by
// the phase itself. At uPhase 0 and 1 the result is the same field, so the water
// runs continuously and the export still loops.
float loopFbm(vec2 p, vec2 travel) {
  // Animation Intensity scales the TRAVEL, not the phase: shrinking the phase
  // would break the seam this function exists to hide (it needs the full 0..1
  // sweep for the crossfade to land back on the same field). Shorter travel is
  // a shallower current, and at 0 both taps collapse to fbm(p) — the still
  // water the paused frame draws.
  vec2 tr = travel * uAnim;
  float a = fbm(p + tr * uPhase);
  float b = fbm(p + tr * (uPhase - 1.0));
  return mix(a, b, uPhase);
}

// Glass height field: fluted reed bulge (per column) + liquid ripple. Feeds the
// normal that lights the wet surface.
float heightAt(vec2 uv, vec2 asp) {
  vec2 g = uv * asp * uPanel;
  float fcx = fract(g.x) * 2.0 - 1.0;              // -1..1 across the column
  float reed = sqrt(max(0.0, 1.0 - fcx * fcx));    // semicircle reed profile
  vec2 wp = uv * asp * uViscosity;
  float rip = loopFbm(wp, vec2(0.0, 0.30));
  return reed * 0.55 + rip * 0.9;
}

void main() {
  vec2 uv  = vUV;
  vec2 asp = vec2(uRes.x / uRes.y, 1.0);

  // The panel grid is resolved first: the reflection sweep needs the cell id to
  // give every sheet its own beat, and Coverage is decided on this same grid.
  vec2 g   = uv * asp * uPanel;
  vec2 cell = floor(g);
  vec2 fc  = fract(g);

  // Is this pane glazed? Whole panes only — inside one, the FULL glass (bend,
  // mullions, sheen); where a pane is missing, the bare picture through the
  // open frame.
  vec3 plain = srcAt(uv);
  float gCov = paneGlazed(cell);

  // 1. REFLECTION SWEEP — the signature animation. A reflected window travels
  //    along the light axis: one wide bar with a thin companion, the pair fully
  //    off-frame at phase 0 and 1 so the loop closes invisibly. Each sheet is
  //    delayed by its own panel hash, so the glare crosses the wall sheet by
  //    sheet instead of as one straight line — non-coplanar glass.
  vec2 Ldir = vec2(cos(uLight), sin(uLight));
  float projS = dot(uv - 0.5, Ldir);                    // ≈ -0.7 .. 0.7
  float ps  = fract(uPhase + hash(cell + 3.7) * 0.18);
  float bc  = mix(-1.05, 1.05, ps);                     // bar centre, starts/ends off-frame
  float barA = exp(-pow((projS - bc) / 0.10, 2.0));     // wide pane of the reflection
  float barB = exp(-pow((projS - bc + 0.17) / 0.042, 2.0)); // thin mullion beside it
  float sweep = min(1.5, barA * 0.85 + barB) * uAnim;

  // 2. Liquid warp — anisotropic domain warp. Sideways drag varies down the
  //    frame, so the picture smears into wavering vertical ribbons.
  vec2 wp = uv * asp * uViscosity;
  float nx = loopFbm(wp, vec2(0.0, 0.30));
  float ny = loopFbm(wp * 1.7 + vec2(5.2, 1.3), vec2(-0.22, -0.22));
  vec2 flow = vec2((nx - 0.5), (ny - 0.5) * 0.30) * (uFlow * 0.10);

  // 3. Fluted panels — reed lens bends the horizontal sample within each column;
  //    a per-cell shift jogs the whole panel so sheets misalign at the seams.
  //    Under the sweep the bend deepens: glare reads as thicker glass.
  float fcx = fc.x * 2.0 - 1.0;
  float lens = fcx * sqrt(max(0.0, 1.0 - fcx * fcx));   // reed refraction slope
  vec2 panelShift = (hash22(cell) - 0.5) * uRefract * 0.018;
  vec2 refr = (vec2(lens * uRefract * 0.05, 0.0) + panelShift) * (1.0 + sweep * 0.35);

  vec2 suv = uv + flow + refr;

  // Chromatic dispersion through the glass — thickest where it bends most.
  float disp = (uRefract * 0.004 + uFlow * 0.002);
  vec2 dv = normalize(flow + refr + 1e-5) * disp;
  vec3 col;
  col.r = srcAt(suv + dv).r;
  col.g = srcAt(suv).g;
  col.b = srcAt(suv - dv).b;

  // 4. Mullions — the seams are ROUNDED GLASS BARS, not painted lines. Each seam
  //    is a half-round glass rod: it has its own cross-section normal, so it
  //    lenses the picture behind it, carries a running specular highlight and a
  //    bright fresnel rim. Adjacent cells each render half a rod, so the full
  //    round bar forms continuously across the shared border.
  vec2 edgeD = min(fc, 1.0 - fc);
  float bw    = mix(0.045, 0.10, uSeam);      // bar half-width grows with Seam
  bool  vert  = edgeD.x < edgeD.y;            // nearer seam axis
  float e1    = vert ? edgeD.x : edgeD.y;
  float t     = clamp(e1 / bw, 0.0, 1.0);     // 0 rod centre → 1 rod edge
  float inBar = 1.0 - smoothstep(0.82, 1.0, t);
  float dome  = sqrt(max(0.0, 1.0 - t * t));  // rounded cross-section height
  // rod normal points across the bar (semicircle), flat on top, sideways at rim
  vec2 nm = vec2(0.0);
  if (vert) nm.x = (fc.x < 0.5 ? 1.0 : -1.0) * t;
  else      nm.y = (fc.y < 0.5 ? 1.0 : -1.0) * t;
  vec3 Nbar = normalize(vec3(nm * 1.6, dome + 0.05));

  if (inBar > 0.001) {
    // lens the picture through the rod — the round glass bar magnifies and bends
    // what's behind it toward its axis (stronger throw than the flat panels).
    vec2 lensUV = suv - Nbar.xy * (0.03 + uRefract * 0.04);
    vec3 glass;
    glass.r = srcAt(lensUV + dv * 2.0).r;
    glass.g = srcAt(lensUV).g;
    glass.b = srcAt(lensUV - dv * 2.0).b;
    glass = mix(glass, glass * vec3(0.88, 0.94, 1.07), 0.4);     // faint cool glass tint
    glass *= mix(0.9, 1.05, dome);                               // gentle rim shade
    col = mix(col, glass, inBar);
    // BRIGHT SPECULAR CROWN — the signature glint line running along the rod's
    // top. Absolute white so the bar reads as glass even over a dark picture.
    float crown = smoothstep(0.5, 0.0, t);                       // thin line at rod centre
    col += vec3(1.0) * crown * crown * inBar * (0.35 + 0.6 * uSheen);
    // The passing reflection sets the rod alight as it crosses it — the rods are
    // what actually announce the sweep, the panes only bloom.
    col += vec3(1.0) * crown * inBar * sweep * (0.5 + 0.8 * uSheen);
    // directional running highlight (light angle) — glides along the bar
    vec3 Lb = normalize(vec3(cos(uLight), sin(uLight), 0.7));
    vec3 Hb = normalize(Lb + vec3(0.0, 0.0, 1.0));
    float sb = pow(max(dot(Nbar, Hb), 0.0), 30.0);
    col += vec3(1.0) * sb * inBar * (0.5 + 0.9 * uSheen);
    // FRESNEL RIM — bright cool edge where the glass curves away from view
    float fres = pow(1.0 - dome, 2.0);
    col += vec3(0.8, 0.9, 1.0) * fres * inBar * (0.4 + 0.6 * uSheen) * (1.0 + sweep);
  }

  // 5. Wet sheen — normal from the glass height field, lit by a moving specular
  //    plus a broad diagonal sweep.
  vec2 e = vec2(1.5 / uRes.x, 1.5 / uRes.y);
  float hL = heightAt(uv - vec2(e.x, 0.0), asp);
  float hR = heightAt(uv + vec2(e.x, 0.0), asp);
  float hD = heightAt(uv - vec2(0.0, e.y), asp);
  float hU = heightAt(uv + vec2(0.0, e.y), asp);
  vec3 N = normalize(vec3((hL - hR) * 3.0, (hD - hU) * 3.0, 1.0));

  vec3 L = normalize(vec3(cos(uLight), sin(uLight), 0.7));
  vec3 V = vec3(0.0, 0.0, 1.0);
  vec3 H = normalize(L + V);
  float spec = pow(max(dot(N, H), 0.0), mix(12.0, 80.0, uSheen));

  // Standing diagonal gleam, one whole cycle per loop so it closes cleanly.
  // The gleam's TRAVEL is what animates (its standing shape is in the still
  // frame at uPhase 0), so the depth rides on the phase term alone.
  float gleam = 0.5 + 0.5 * sin(projS * 4.0 + uPhase * 6.28318 * uAnim);
  col += vec3(1.0) * spec * (0.5 + 0.9 * uSheen);
  col += vec3(0.9, 0.95, 1.0) * gleam * gleam * uSheen * 0.10;

  // The reflection's own bloom on the panes: cool white, scaled by how wet the
  // surface is, on top of the rod flare above.
  col += vec3(1.0, 0.99, 0.96) * sweep * (0.10 + 0.22 * uSheen);

  // 6. COVERAGE: glazed panes keep everything above; empty ones fall back to
  //    the picture at this pixel's own uv. One sample path either way, so there
  //    is never a displaced ghost blended over a sharp copy.
  col = mix(plain, col, gCov);

  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`,A=!1,E=null,R=null,S=null,_=null,C=null,k=null,P={},U=["uSrc","uRes","uPanel","uSeam","uRefract","uFlow","uViscosity","uSheen","uLight","uPhase","uAnim","uContrast","uBright","uInvert","uPaneMask","uPaneCells"];function I(e,t,a){let o=e.createShader(t);return(e.shaderSource(o,a),e.compileShader(o),e.getShaderParameter(o,e.COMPILE_STATUS))?o:(console.error("vitrine shader:",e.getShaderInfoLog(o)),null)}let M="vitrine";function L(){(0,o.releaseContext)(R),(0,o.forgetGL)(M),A=!1,E=null,R=null,S=null,_=null,C=null,k=null}function D(e){return Math.max(0,Math.min(1,e))}e.s(["renderVitrine",0,function(e,n,s,l,c,u=1){if(!e.source)return;if(!function(){if(A)return!1;if(R&&!R.isContextLost())return(0,o.touchGL)(M,L),!0;R&&L();try{(E=document.createElement("canvas")).addEventListener("webglcontextlost",e=>{e.preventDefault(),L()}),(0,o.touchGL)(M,L);let e=E.getContext("webgl2",{alpha:!1,antialias:!1,depth:!1,stencil:!1,premultipliedAlpha:!1});if(!e)return A=!0,!1;let t=I(e,e.VERTEX_SHADER,y),a=I(e,e.FRAGMENT_SHADER,T);if(!t||!a)return A=!0,!1;let r=e.createProgram();if(e.attachShader(r,t),e.attachShader(r,a),e.linkProgram(r),!e.getProgramParameter(r,e.LINK_STATUS))return console.error("vitrine link:",e.getProgramInfoLog(r)),A=!0,!1;for(let t of(e.useProgram(r),U))P[t]=e.getUniformLocation(r,t);let i=e.createVertexArray();e.bindVertexArray(i);let n=e.createBuffer();return e.bindBuffer(e.ARRAY_BUFFER,n),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0),C=e.createTexture(),e.bindTexture(e.TEXTURE_2D,C),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),k=e.createTexture(),e.bindTexture(e.TEXTURE_2D,k),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),R=e,S=r,_=i,!0}catch(e){return console.error("vitrine init:",e),A=!0,!1}}())return void n.drawImage((0,t.effectFrame)(e),0,0,s,l);let h=R;(E.width!==s||E.height!==l)&&(E.width=s,E.height=l),h.activeTexture(h.TEXTURE0),h.bindTexture(h.TEXTURE_2D,C),h.pixelStorei(h.UNPACK_FLIP_Y_WEBGL,!0);try{(0,r.uploadSourceTex)(h,C,e,(0,t.effectFrame)(e))}catch{return}let f=259*(e.contrast+255)/(255*(259-e.contrast)),d=!!e.animated&&null!=c,m=Math.max(300,e.animSpeed||3e3),p=d?c/m:0,g=p-Math.floor(p),v=d?.2*Math.sin(g*Math.PI*2)*(0,i.animAmount)(e,c):0,x=(e.vitrineLight??135)*Math.PI/180+v;h.viewport(0,0,s,l),h.useProgram(S),h.bindVertexArray(_);let b=4+22*D((e.vitrinePanel??45)/100);h.uniform1i(P.uSrc,0),h.uniform2f(P.uRes,s,l),h.uniform1f(P.uPanel,b);let w=(0,a.coverageAmount)(e),F=Math.max(1,Math.ceil(s/l*b)),B=Math.max(1,Math.ceil(b)),G=w<1?(0,a.solveCellCoverage)(e,w,F,B):null;if(h.activeTexture(h.TEXTURE1),h.bindTexture(h.TEXTURE_2D,k),h.pixelStorei(h.UNPACK_FLIP_Y_WEBGL,!1),h.pixelStorei(h.UNPACK_ALIGNMENT,1),G){let e=new Uint8Array(G.length);for(let t=0;t<B;t++)e.set(G.subarray((B-1-t)*F,(B-t)*F),t*F);h.texImage2D(h.TEXTURE_2D,0,h.R8,F,B,0,h.RED,h.UNSIGNED_BYTE,e)}else h.texImage2D(h.TEXTURE_2D,0,h.R8,1,1,0,h.RED,h.UNSIGNED_BYTE,new Uint8Array([255]));h.pixelStorei(h.UNPACK_FLIP_Y_WEBGL,!0),h.uniform1i(P.uPaneMask,1),h.uniform2f(P.uPaneCells,G?F:0,G?B:0),h.activeTexture(h.TEXTURE0),h.uniform1f(P.uSeam,D((e.vitrineSeam??55)/100)),h.uniform1f(P.uRefract,D((e.vitrineRefract??50)/100)),h.uniform1f(P.uFlow,D((e.vitrineFlow??55)/100)),h.uniform1f(P.uViscosity,2+7*D((e.vitrineViscosity??40)/100)),h.uniform1f(P.uSheen,D((e.vitrineSheen??60)/100)),h.uniform1f(P.uLight,x),h.uniform1f(P.uPhase,g),h.uniform1f(P.uAnim,(0,i.animAmount)(e,c)),h.uniform1f(P.uContrast,f),h.uniform1f(P.uBright,e.brightness/100),h.uniform1f(P.uInvert,+!!e.invert),h.drawArrays(h.TRIANGLES,0,3),n.drawImage(E,0,0)}],34472);let F=`#version 300 es
layout(location=0) in vec2 aPos;
out vec2 vUV;
void main() {
  vUV = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`,B=`#version 300 es
precision highp float;
in vec2 vUV;
out vec4 outColor;

uniform sampler2D uSrc;
uniform vec2  uRes;
uniform vec2  uCenter;      // kaleidoscope centre, uv space (0..1)
uniform float uLength;      // Zoom: radial scale of sampled source detail
uniform float uCore;        // Segments: number of mirrored wedges
uniform float uStreaks;     // Twist: radius-dependent swirl, radians
uniform float uChroma;      // 0..1 prismatic seam fringe
uniform float uSpin;        // Rotate: overall mandala rotation, radians
uniform float uVignette;    // 0..1 petal gaps + corner darkening
uniform float uCov;         // 0..1 master Coverage: how far the fold happens
uniform float uTime;        // animation phase, 0 when still
uniform float uAnim;        // ANIMATION DEPTH 0..1 (Animation Intensity), 0 still.
                            // Every motion term below is multiplied by it, so it
                            // is a continuous amplitude, not an on/off gate: at 0
                            // the mandala is frame-identical to the paused frame,
                            // at 1 it runs the full designed breathe/twist/ripple.
uniform float uContrast;    // global tone pipeline contrast factor
uniform float uBright;      // global brightness, -1..1
uniform float uInvert;      // 0/1

const float PI  = 3.14159265359;
const float TAU = 6.28318530718;

// Shared tone pipeline (same order as the other replacement engines), + invert.
vec3 tone(vec3 c) {
  c = (c - 0.501961) * uContrast + 0.501961 + uBright;
  c = clamp(c, 0.0, 1.0);
  if (uInvert > 0.5) c = 1.0 - c;
  return c;
}
// Mirror-tile a uv into 0..1 so folded coords stay continuous at the frame edge.
vec2 mirrorUV(vec2 uv) {
  uv = abs(uv);
  uv = 1.0 - abs(1.0 - mod(uv, 2.0));
  return uv;
}
vec3 srcAt(vec2 uv) {
  return tone(texture(uSrc, mirrorUV(uv)).rgb);
}

void main() {
  // Aspect-correct the geometry so the mandala is round on non-square frames.
  vec2  asp = vec2(uRes.x / uRes.y, 1.0);
  vec2  c   = uCenter;
  vec2  d   = (vUV - c) * asp;          // vector from centre, corrected
  float r   = length(d);                // radius in corrected space
  float ang = atan(d.y, d.x);

  // 1. Rotate the whole mandala (SPIN + slow animation drift) and add a
  //    radius-dependent TWIST. The twist swings back and forth over time, so
  //    the spokes bow in and out — the mandala breathes like a live pinwheel.
  // The drift is gated too — uTime keeps running at any intensity, so without
  // uAnim here the mandala would still rotate at Intensity 0.
  //
  // uTime is the LOOP phase, 0..1 across one export loop (two animation
  // cycles, engine/motionLoop.ts). Every motion term is a whole number of
  // turns of it, so the last frame of a loop runs straight into the first.
  float ph   = uTime * TAU;
  float N    = max(2.0, floor(uCore + 0.5));
  float seg  = TAU / N;
  // Drift turns a WHOLE number of mirror wedges per loop (the fold makes a
  // one-wedge turn identical to no turn), picked so the turn stays near the
  // old ~1 rad per loop whatever the mirror count.
  float wedges = max(1.0, floor(N / TAU + 0.5));
  ang += uSpin + step(0.0001, uAnim) * wedges * seg * uTime;
  ang += (uStreaks + uAnim * 0.7 * sin(ph)) * r;

  // 2. Mirror-fold the angle into one of N wedges — the kaleidoscope mirror.
  float halfSeg = seg * 0.5;
  float aw   = mod(ang, seg);
  aw = abs(aw - halfSeg);                  // reflect about the wedge midline: 0..halfSeg

  // 3. Rebuild a sample coord from the folded angle and a ZOOM-scaled radius,
  //    then read the source (with an optional prismatic seam split).
  // Zoom pulse: source detail slowly inhales toward / exhales from the centre.
  float zr   = r * uLength * (1.0 + uAnim * 0.10 * sin(ph + 2.1));
  vec2  sd   = vec2(cos(aw), sin(aw)) * zr;
  // COVERAGE: lerp the folded sample coord back toward the pixel's own uv, so
  // lowering Coverage un-folds the kaleidoscope instead of fading a finished one
  // over the source. Still ONE tap per pixel, so there is no ghosted double.
  vec2  base = mix(vUV, c + sd / asp, uCov);

  vec3 col;
  // Dispersion: the prismatic seam fringe. R and B are sampled a little to
  // either side of the wedge angle so the mandala seams split into spectrum.
  // The old 0.05 ceiling was imperceptible; 0.22 rad at the top gives a real
  // rainbow spread, and it still pulses with the animation so the seams glint.
  float chroma = uChroma * 0.22 * (1.0 + uAnim * 0.6 * sin(ph + 1.0)) * uCov;
  if (chroma > 0.0005) {
    float a1 = aw + chroma, a2 = aw - chroma;
    vec2 bR = mix(vUV, c + vec2(cos(a1), sin(a1)) * zr / asp, uCov);
    vec2 bB = mix(vUV, c + vec2(cos(a2), sin(a2)) * zr / asp, uCov);
    col = vec3(
      texture(uSrc, mirrorUV(bR)).r,
      texture(uSrc, mirrorUV(base)).g,
      texture(uSrc, mirrorUV(bB)).b
    );
    col = tone(col);
  } else {
    col = srcAt(base);
  }

  // 4. Petal gaps: carve out pure black negative space between the spokes.
  // The distance from the seam (aw) determines if we are in a spoke or a gap.
  // We make the gaps widen as radius (r) increases, creating sharp petal shapes.
  float seamDist = aw / halfSeg; // 0.0 at the bright spoke, 1.0 at the dark middle
  
  float breathe = 1.0 + uAnim * 0.12 * sin(ph + 4.2);
  
  // spoke thickness shrinks as radius grows. uVignette controls the overall gap size.
  float baseThickness = mix(1.3, 0.4, uVignette);
  float thickness = mix(baseThickness, 0.08, smoothstep(0.0, 1.0, r)) * breathe;
  
  // Sharp, elegant cutoff for the pure black gaps
  float gap = smoothstep(thickness - 0.15, thickness + 0.05, seamDist);
  
  // The gaps are ALWAYS pure black. No ghosting of the original image!
  // Coverage opens the petals back up: at 0 no gap is carved at all.
  col *= clamp(1.0 - gap * uCov, 0.0, 1.0);

  // 5. Radiating energy: bright rings race outward from the centre along the
  //    spokes, giving the burst a real sense of pulsing outward. Rides on the
  //    spoke mask (1 - gap) so the dark petals stay clean.
  float ripple = 0.5 + 0.5 * sin(r * 9.0 - ph * 2.0);
  col += col * uAnim * 0.22 * ripple * (1.0 - gap) * uCov;

  // Corner sink so the mandala sits on darkness (shares the VIGNETTE control).
  col *= 1.0 - uVignette * uCov * 0.6 * smoothstep(0.55, 1.3, r);

  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`,G=!1,V=null,O=null,N=null,X=null,z=null,W={},H=["uSrc","uRes","uCenter","uLength","uCore","uStreaks","uChroma","uSpin","uVignette","uCov","uTime","uAnim","uContrast","uBright","uInvert"];function q(e,t,a){let o=e.createShader(t);return(e.shaderSource(o,a),e.compileShader(o),e.getShaderParameter(o,e.COMPILE_STATUS))?o:(console.error("starburst shader:",e.getShaderInfoLog(o)),null)}let Y="starburst";function j(){(0,o.releaseContext)(O),(0,o.forgetGL)(Y),G=!1,V=null,O=null,N=null,X=null,z=null}function K(e){return Math.max(0,Math.min(1,e))}e.s(["renderStarburst",0,function(e,n,s,l,c,u=1){if(!e.source)return;if(!function(){if(G)return!1;if(O&&!O.isContextLost())return(0,o.touchGL)(Y,j),!0;O&&j();try{(V=document.createElement("canvas")).addEventListener("webglcontextlost",e=>{e.preventDefault(),j()}),(0,o.touchGL)(Y,j);let e=V.getContext("webgl2",{alpha:!1,antialias:!1,depth:!1,stencil:!1,premultipliedAlpha:!1});if(!e)return G=!0,!1;let t=q(e,e.VERTEX_SHADER,F),a=q(e,e.FRAGMENT_SHADER,B);if(!t||!a)return G=!0,!1;let r=e.createProgram();if(e.attachShader(r,t),e.attachShader(r,a),e.linkProgram(r),!e.getProgramParameter(r,e.LINK_STATUS))return console.error("starburst link:",e.getProgramInfoLog(r)),G=!0,!1;for(let t of(e.useProgram(r),H))W[t]=e.getUniformLocation(r,t);let i=e.createVertexArray();e.bindVertexArray(i);let n=e.createBuffer();return e.bindBuffer(e.ARRAY_BUFFER,n),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0),z=e.createTexture(),e.bindTexture(e.TEXTURE_2D,z),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),O=e,N=r,X=i,!0}catch(e){return console.error("starburst init:",e),G=!0,!1}}())return void n.drawImage((0,t.effectFrame)(e),0,0,s,l);let h=O;(V.width!==s||V.height!==l)&&(V.width=s,V.height=l),h.activeTexture(h.TEXTURE0),h.bindTexture(h.TEXTURE_2D,z),h.pixelStorei(h.UNPACK_FLIP_Y_WEBGL,!0);try{(0,r.uploadSourceTex)(h,z,e,(0,t.effectFrame)(e))}catch{return}let f=259*(e.contrast+255)/(255*(259-e.contrast)),d=!!e.animated&&null!=c,m=Math.max(300,e.animSpeed||3e3),p=K((e.starburstCenterX??50)/100),g=1-K((e.starburstCenterY??50)/100);h.viewport(0,0,s,l),h.useProgram(N),h.bindVertexArray(X),h.uniform1i(W.uSrc,0),h.uniform2f(W.uRes,s,l),h.uniform2f(W.uCenter,p,g),h.uniform1f(W.uLength,1+14*K((e.starburstLength??62)/100)),h.uniform1f(W.uCore,Math.round(3+13*K((e.starburstCore??22)/100))),h.uniform1f(W.uStreaks,-3.5+7*K((e.starburstStreaks??55)/100)),h.uniform1f(W.uChroma,K((e.starburstChroma??0)/100)),h.uniform1f(W.uSpin,-3.14159+6.28318*K((e.starburstSpin??50)/100)),h.uniform1f(W.uVignette,K((e.starburstVignette??42)/100)),h.uniform1f(W.uCov,(0,a.coverageAmount)(e)),h.uniform1f(W.uTime,d?c/m/2%1:0),h.uniform1f(W.uAnim,(0,i.animAmount)(e,c)),h.uniform1f(W.uContrast,f),h.uniform1f(W.uBright,e.brightness/100),h.uniform1f(W.uInvert,+!!e.invert),h.drawArrays(h.TRIANGLES,0,3),n.drawImage(V,0,0)}],15783);let $=`#version 300 es
layout(location=0) in vec2 aPos;
out vec2 vUV;
void main() {
  vUV = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`,J=`#version 300 es
precision highp float;
in vec2 vUV;
out vec4 outColor;

uniform sampler2D uSrc;
uniform vec2  uRes;
uniform vec2  uCenter;      // focus / pull origin, uv space (0..1)
uniform float uStrength;    // radial pull, 0..~0.85 (streak length)
uniform float uFocus;       // radius of the sharp central eye, uv space
uniform float uBloom;       // 0..1 highlight glow
uniform float uTwist;       // static spiral of the streaks, -3..3 rad at the rim (0 = radial)
uniform float uTime;        // cycle phase in radians (0..2pi), 0 when still
uniform float uAnim;        // ANIMATION DEPTH 0..1 (Animation Intensity), 0 still.
                            // Both motion terms below are multiplied by it, so
                            // it reads as a continuous amplitude: at 0 the pull
                            // and swirl sit at their still values.
uniform float uContrast;    // global tone pipeline contrast factor
uniform float uBright;      // global brightness, -1..1
uniform float uInvert;      // 0/1

const int MAX_SAMPLES = 64;

// Shared tone pipeline (same order as the other replacement engines), + invert.
vec3 tone(vec3 c) {
  c = (c - 0.501961) * uContrast + 0.501961 + uBright;
  c = clamp(c, 0.0, 1.0);
  if (uInvert > 0.5) c = 1.0 - c;
  return c;
}

// Interleaved gradient noise, 0..1. Screen-stable, no visible structure — used
// to offset each pixel's tap ladder so neighbouring pixels sample DIFFERENT
// points along the streak. Without it the taps land on the same discrete ring
// radii frame-wide and the blur reads as stacked ghost copies ("layers").
float ign(vec2 p) {
  return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
}

void main() {
  vec2  asp = vec2(uRes.x / uRes.y, 1.0);
  vec2  c   = uCenter;
  vec2  d   = vUV - c;                       // ray from centre, uv space
  float r   = length(d * asp);               // aspect-correct radius

  // Animation: the burst blooms once per cycle. The pull swells and eases
  // (streaks lengthen and retract) and the glow flares with it below. No
  // rotation: the streaks stay radial, only the static Twist control turns
  // them. uTime is the cycle phase in radians, so the loop closes with no
  // seam, and sin() is zero at phase 0, so switching Animated on starts from
  // the still frame.
  // Capped where the old breath peaked: past 1.0 the march would cross the
  // centre and smear in a mirrored copy of the frame.
  float pull  = min(uStrength * (1.0 + uAnim * 0.35 * sin(uTime)), 0.95);
  float swirl = uTwist * r;
  float cs = cos(swirl), sn = sin(swirl);
  mat2  rot = mat2(cs, -sn, sn, cs);

  // 1. Radial march: walk N taps from the pixel toward the centre, averaging.
  //    Each tap scales the ray down by up to "pull", so displacement grows w/ radius.
  //
  //    Tap COUNT is adaptive: the streak this pixel travels is (pull * r) in uv,
  //    i.e. pull*r*uRes.y pixels long. One tap per ~1.2px keeps consecutive taps
  //    inside a texel of each other (no gaps = no bands), and pixels near the
  //    centre — whose streak is a few pixels — cost only the floor of 8 taps.
  float streakPx = pull * r * uRes.y;
  int   n = int(clamp(streakPx * 0.85, 8.0, float(MAX_SAMPLES)));

  //    Tap OFFSET is jittered per pixel by up to one tap spacing, so what is
  //    left of the gap turns into fine noise instead of a hard ring edge.
  float jitter = ign(gl_FragCoord.xy);

  vec3  acc  = vec3(0.0);
  float wsum = 0.0;
  vec3  bloomAcc = vec3(0.0);
  float bsum = 0.0;
  for (int i = 0; i < MAX_SAMPLES; i++) {
    if (i >= n) break;
    float t = (float(i) + jitter) / float(n);    // 0..1 along the ray
    float scale = 1.0 - pull * t;                // pull toward centre
    vec2  off = rot * (d * scale);
    vec2  suv = c + off;
    vec3  s = tone(texture(uSrc, suv).rgb);
    // Smooth forward weighting keeps the crisp outer sample dominant so the
    // streaks read as motion off a sharp subject, not uniform mush. Smoothstep
    // (not linear) so the tail fades out instead of ending on a visible step.
    float w = mix(1.0, 0.35, smoothstep(0.0, 1.0, t));
    acc  += s * w;
    wsum += w;
    // 3. Bloom energy: brights smeared along the streak, weighted by luminance\xb2.
    float lum = dot(s, vec3(0.299, 0.587, 0.114));
    bloomAcc += s * lum * lum * w;
    bsum += w;
  }
  vec3 col = acc / max(wsum, 1e-4);
  vec3 bloom = bloomAcc / max(bsum, 1e-4);

  // 2. Focus: blend the untouched source back over the central eye so the
  //    subject stays sharp inside the calm centre of the burst.
  if (uFocus > 0.001) {
    vec3 sharp = tone(texture(uSrc, vUV).rgb);
    // Wide ramp (0.15x → 1x of the radius): a narrow one puts a visible ring
    // where the sharp eye meets the blur.
    float eye = 1.0 - smoothstep(uFocus * 0.15, uFocus, r);
    col = mix(col, sharp, eye * 0.7);
  }

  // 3. Add the bloom glow on top (soft-additive, so only brights flare). It
  //    flares with the pull, so the brights burn hardest at full stretch.
  col += bloom * uBloom * 0.9 * (1.0 + uAnim * 0.4 * sin(uTime));

  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`,Z=!1,Q=null,ee=null,et=null,ea=null,eo=null,er={},ei=["uSrc","uRes","uCenter","uStrength","uFocus","uBloom","uTwist","uTime","uAnim","uContrast","uBright","uInvert"];function en(e,t,a){let o=e.createShader(t);return(e.shaderSource(o,a),e.compileShader(o),e.getShaderParameter(o,e.COMPILE_STATUS))?o:(console.error("warpbloom shader:",e.getShaderInfoLog(o)),null)}function es(e){return Math.max(0,Math.min(1,e))}e.s(["renderWarpbloom",0,function(e,o,n,s,l,c=1){if(!e.source)return;if(!function(){if(Z)return!1;if(ee)return!0;try{(Q=document.createElement("canvas")).addEventListener("webglcontextlost",()=>{Z=!0});let e=Q.getContext("webgl2",{alpha:!1,antialias:!1,depth:!1,stencil:!1,premultipliedAlpha:!1});if(!e)return Z=!0,!1;let t=en(e,e.VERTEX_SHADER,$),a=en(e,e.FRAGMENT_SHADER,J);if(!t||!a)return Z=!0,!1;let o=e.createProgram();if(e.attachShader(o,t),e.attachShader(o,a),e.linkProgram(o),!e.getProgramParameter(o,e.LINK_STATUS))return console.error("warpbloom link:",e.getProgramInfoLog(o)),Z=!0,!1;for(let t of(e.useProgram(o),ei))er[t]=e.getUniformLocation(o,t);let r=e.createVertexArray();e.bindVertexArray(r);let i=e.createBuffer();return e.bindBuffer(e.ARRAY_BUFFER,i),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0),eo=e.createTexture(),e.bindTexture(e.TEXTURE_2D,eo),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),ee=e,et=o,ea=r,!0}catch(e){return console.error("warpbloom init:",e),Z=!0,!1}}())return void o.drawImage((0,t.effectFrame)(e),0,0,n,s);let u=ee;(Q.width!==n||Q.height!==s)&&(Q.width=n,Q.height=s),u.activeTexture(u.TEXTURE0),u.bindTexture(u.TEXTURE_2D,eo),u.pixelStorei(u.UNPACK_FLIP_Y_WEBGL,!0);try{(0,r.uploadSourceTex)(u,eo,e,(0,t.effectFrame)(e))}catch{return}let h=259*(e.contrast+255)/(255*(259-e.contrast)),{amt:f,p:d}=(0,i.motionClock)(e,l),m=es((e.warpbloomCenterX??50)/100),p=1-es((e.warpbloomCenterY??50)/100);u.viewport(0,0,n,s),u.useProgram(et),u.bindVertexArray(ea);let g=(0,a.coverageAmount)(e);u.uniform1i(er.uSrc,0),u.uniform2f(er.uRes,n,s),u.uniform2f(er.uCenter,m,p),u.uniform1f(er.uStrength,(0+.85*es((e.warpbloomStrength??58)/100))*g),u.uniform1f(er.uFocus,0+.6*es((e.warpbloomFocus??28)/100)),u.uniform1f(er.uBloom,es((e.warpbloomBloom??45)/100)*g),u.uniform1f(er.uTwist,(e.warpbloomTwist??0)/100*3*g),u.uniform1f(er.uTime,d*Math.PI*2),u.uniform1f(er.uAnim,f),u.uniform1f(er.uContrast,h),u.uniform1f(er.uBright,e.brightness/100),u.uniform1f(er.uInvert,+!!e.invert),u.drawArrays(u.TRIANGLES,0,3),o.drawImage(Q,0,0)}],47152);let el=`#version 300 es
layout(location=0) in vec2 aPos;
out vec2 vUV;
void main() {
  vUV = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`,ec=`#version 300 es
precision highp float;
in vec2 vUV;
out vec4 outColor;

uniform sampler2D uSrc;
uniform vec2  uRes;
uniform float uBlur;        // defocus disc radius, uv space
uniform float uGrain;       // 0..1 grain strength
uniform float uBloom;       // 0..1 highlight glow
uniform float uSat;         // saturation multiplier (1 = neutral)
uniform float uWarmth;      // -1..1 cool..warm grade
uniform float uVignette;    // 0..1 corner darkening
uniform float uTime;        // animation phase, 0 when still
uniform float uAnim;        // ANIMATION DEPTH 0..1 (Animation Intensity): the
                            // rate of the film-grain re-scatter. 0 = stable dust
uniform float uContrast;    // global tone pipeline contrast factor
uniform float uBright;      // global brightness, -1..1
uniform float uInvert;      // 0/1
${a.COV_GLSL}

const int SAMPLES = 32;
const float GOLDEN = 2.399963229728653; // golden angle (rad)

// Shared tone pipeline (same order as the other replacement engines), + invert.
vec3 tone(vec3 c) {
  c = (c - 0.501961) * uContrast + 0.501961 + uBright;
  c = clamp(c, 0.0, 1.0);
  if (uInvert > 0.5) c = 1.0 - c;
  return c;
}

// Dave Hoskins hash21 — decorrelated in both axes (the naive p.x*p.y hash
// bands into vertical streaks on a grain field, so we avoid it here).
float hash21(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  vec2  asp = vec2(uRes.x / uRes.y, 1.0);

  // 1. Defocus: golden-angle spiral of taps over a disc, gaussian-weighted.
  vec3  acc  = vec3(0.0);
  float wsum = 0.0;
  vec3  bloomAcc = vec3(0.0);
  for (int i = 0; i < SAMPLES; i++) {
    float fi = float(i);
    float t  = (fi + 0.5) / float(SAMPLES);   // 0..1 (radial fraction)
    float rad = sqrt(t) * uBlur;              // sqrt = even area coverage
    float ang = fi * GOLDEN;
    vec2  off = vec2(cos(ang), sin(ang)) * rad / asp;
    vec3  s   = tone(texture(uSrc, vUV + off).rgb);
    float w   = exp(-2.2 * t);                // gaussian-ish falloff
    acc  += s * w;
    wsum += w;
    // 2. Bloom energy from the brights along the disc.
    float lum = dot(s, vec3(0.299, 0.587, 0.114));
    bloomAcc += s * lum * lum * w;
  }
  vec3 col   = acc / max(wsum, 1e-4);
  vec3 bloom = bloomAcc / max(wsum, 1e-4);

  // 2. Soft-additive bloom (only brights flare).
  col += bloom * uBloom * 0.9;

  // 3a. Saturation: push colour away from its grey luminance.
  float l = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(vec3(l), col, uSat);

  // 3b. Warmth grade: tilt toward amber / steel, gently rebalanced so overall
  //     brightness holds. Warm lifts R, drops B; cool the reverse.
  col.r = clamp(col.r + uWarmth * 0.09, 0.0, 1.0);
  col.b = clamp(col.b - uWarmth * 0.09, 0.0, 1.0);
  col.g = clamp(col.g + uWarmth * 0.02, 0.0, 1.0);

  // 4. Sprinkle film grain: SCATTERED specks (impulse noise), not uniform TV
  //    static. Most pixels stay clean; a sparse set flare bright/dark, over two
  //    grain scales so the dust clumps like scanned film. Denser as grain rises.
  //    Animated => the speck field re-scatters each frame; still => stable dust.
  // A re-scatter has no amplitude to scale — a hash field is either this
  // frame's or another one's, and any non-zero offset gives a completely
  // different (not a milder) field. So the depth lands on how OFTEN the specks
  // are re-drawn, inside the floor: at uAnim 0 the frame index pins to 0, which
  // is the stable dust the still frame shows, and it climbs to the full 24
  // re-scatters per clock-second at 1.
  float frame = floor(uTime * 24.0 * uAnim);
  vec2  fo   = vec2(frame * 1.7, frame * 2.3);
  vec2  gpF  = floor(vUV * uRes / 1.4);        // fine specks
  vec2  gpC  = floor(vUV * uRes / 3.0);        // coarse dust clumps
  float hF   = hash21(gpF + fo);
  float hC   = hash21(gpC + fo * 1.31 + 7.0);
  // High threshold => only the tail of the noise becomes a speck, so the dust
  // stays SPARSE (scattered flecks, not a solid field). Opens a little as grain
  // rises but never floods (~6% coverage min .. ~16% max). uGrain is 0..0.6.
  float thr  = mix(0.965, 0.86, clamp(uGrain / 0.6, 0.0, 1.0));
  float fine   = smoothstep(thr, 1.0, hF)        - smoothstep(thr, 1.0, 1.0 - hF);
  float coarse = smoothstep(thr + 0.02, 1.0, hC) - smoothstep(thr + 0.02, 1.0, 1.0 - hC);
  float speck  = fine * 0.85 + coarse * 0.45;
  // A whisper of uniform base so flat areas aren't dead-clean — kept tiny so it
  // never reads as full-frame static on dark backgrounds.
  float base   = (hash21(gpF + fo + 3.0) - 0.5) * 0.05;
  // Per-speck chroma tint so the dust reads analogue, not pure black/white.
  vec3  cn = vec3(
    hash21(gpF + fo + 11.0),
    hash21(gpF + fo + 23.0),
    hash21(gpF + fo + 41.0)
  ) - 0.5;
  vec3  grain = vec3(speck + base) + cn * abs(speck) * 0.5;
  float lumNow = dot(col, vec3(0.299, 0.587, 0.114));
  // Film dust shows most in the low-mids; ease it off in the deep shadows too so
  // pure-black areas stay calm, and pull back in the highlights.
  float grainMod = smoothstep(0.0, 0.12, lumNow) * mix(1.0, 0.55, smoothstep(0.4, 1.0, lumNow));
  col += grain * grainMod * uGrain;

  // 5. Vignette: sink the corners.
  vec2  d = vUV - 0.5;
  float r = length(d * asp);
  col *= 1.0 - uVignette * smoothstep(0.35, 1.1, r);

  // COVERAGE: an in/out gate on the pixel, not a wind-down of the grade. Inside
  // the covered region the full look (defocus, grain, grade, vignette); outside,
  // the untouched source; a thin feather between. Never a translucent fade.
  vec3 plain = tone(texture(uSrc, vUV).rgb);
  col = mix(plain, col, srcCovGate(vUV, dot(plain, vec3(0.299, 0.587, 0.114))));

  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`,eu=!1,eh=null,ef=null,ed=null,em=null,ep=null,eg={},ev=["uSrc","uRes","uBlur","uGrain","uBloom","uSat","uWarmth","uVignette","uTime","uAnim","uContrast","uBright","uInvert","uCovC","uCovP","uCovT"];function ex(e,t,a){let o=e.createShader(t);return(e.shaderSource(o,a),e.compileShader(o),e.getShaderParameter(o,e.COMPILE_STATUS))?o:(console.error("lofi shader:",e.getShaderInfoLog(o)),null)}let eb="lofi";function ew(){(0,o.releaseContext)(ef),(0,o.forgetGL)(eb),eu=!1,eh=null,ef=null,ed=null,em=null,ep=null}function ey(e){return Math.max(0,Math.min(1,e))}e.s(["renderLofi",0,function(e,n,s,l,c,u=1){if(!e.source)return;if(!function(){if(eu)return!1;if(ef&&!ef.isContextLost())return(0,o.touchGL)(eb,ew),!0;ef&&ew();try{(eh=document.createElement("canvas")).addEventListener("webglcontextlost",e=>{e.preventDefault(),ew()}),(0,o.touchGL)(eb,ew);let e=eh.getContext("webgl2",{alpha:!1,antialias:!1,depth:!1,stencil:!1,premultipliedAlpha:!1});if(!e)return eu=!0,!1;let t=ex(e,e.VERTEX_SHADER,el),a=ex(e,e.FRAGMENT_SHADER,ec);if(!t||!a)return eu=!0,!1;let r=e.createProgram();if(e.attachShader(r,t),e.attachShader(r,a),e.linkProgram(r),!e.getProgramParameter(r,e.LINK_STATUS))return console.error("lofi link:",e.getProgramInfoLog(r)),eu=!0,!1;for(let t of(e.useProgram(r),ev))eg[t]=e.getUniformLocation(r,t);let i=e.createVertexArray();e.bindVertexArray(i);let n=e.createBuffer();return e.bindBuffer(e.ARRAY_BUFFER,n),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0),ep=e.createTexture(),e.bindTexture(e.TEXTURE_2D,ep),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),ef=e,ed=r,em=i,!0}catch(e){return console.error("lofi init:",e),eu=!0,!1}}())return void n.drawImage((0,t.effectFrame)(e),0,0,s,l);let h=ef;(eh.width!==s||eh.height!==l)&&(eh.width=s,eh.height=l),h.activeTexture(h.TEXTURE0),h.bindTexture(h.TEXTURE_2D,ep),h.pixelStorei(h.UNPACK_FLIP_Y_WEBGL,!0);try{(0,r.uploadSourceTex)(h,ep,e,(0,t.effectFrame)(e))}catch{return}let f=259*(e.contrast+255)/(255*(259-e.contrast)),d=!!e.animated&&null!=c,m=Math.max(300,e.animSpeed||3e3);h.viewport(0,0,s,l),h.useProgram(ed),h.bindVertexArray(em);let p=(0,a.coverageAmount)(e),g=(0,a.covGLUniforms)(p<1?(0,a.solveSourceCoverage)(e,p,s,l):null,!0);h.uniform2f(eg.uCovC,g.c[0],g.c[1]),h.uniform4f(eg.uCovP,g.p[0],g.p[1],g.p[2],g.p[3]),h.uniform1f(eg.uCovT,g.t),h.uniform1i(eg.uSrc,0),h.uniform2f(eg.uRes,s,l),h.uniform1f(eg.uBlur,0+.05*ey((e.lofiBlur??42)/100)),h.uniform1f(eg.uGrain,0+.6*ey((e.lofiGrain??55)/100)),h.uniform1f(eg.uBloom,ey((e.lofiBloom??30)/100)),h.uniform1f(eg.uSat,0+2*ey((e.lofiSaturation??55)/100)),h.uniform1f(eg.uWarmth,(ey((e.lofiWarmth??50)/100)-.5)*2),h.uniform1f(eg.uVignette,ey((e.lofiVignette??48)/100)),h.uniform1f(eg.uTime,d?c/m*2:0),h.uniform1f(eg.uAnim,(0,i.animAmount)(e,c)),h.uniform1f(eg.uContrast,f),h.uniform1f(eg.uBright,e.brightness/100),h.uniform1f(eg.uInvert,+!!e.invert),h.drawArrays(h.TRIANGLES,0,3),n.drawImage(eh,0,0)}],7512);let eT=`#version 300 es
layout(location=0) in vec2 aPos;
out vec2 vUV;
void main() {
  vUV = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`,eA=`#version 300 es
precision highp float;
in vec2 vUV;
out vec4 outColor;

uniform sampler2D uSrc;
uniform vec2  uRes;
uniform float uWeave;       // 0..1 fabric thread depth
uniform float uWeavePitch;  // px per thread
uniform float uHalfPitch;   // px halftone dot pitch
uniform float uReg;         // px plate misregistration throw
uniform float uInk;         // 0..2 master ink density
uniform float uFade;        // 0..1 vintage fade (desat + warm)
uniform float uGrain;       // 0..1 paper grain
uniform float uVignette;    // 0..1 corner darkening
uniform float uCov;         // 0..1 master Coverage: how much print is on the frame
uniform float uTime;        // animation phase, 0 when still
uniform float uAnim;        // ANIMATION DEPTH 0..1 (Animation Intensity): the
                            // amplitude of the weave sway and the rate of the
                            // grain re-scatter. 0 = the still cloth.
uniform float uContrast;    // global tone pipeline contrast factor
uniform float uBright;      // global brightness, -1..1
uniform float uInvert;      // 0/1

const float PI = 3.14159265;

// Shared tone pipeline (same order as the other replacement engines), + invert.
vec3 tone(vec3 c) {
  c = (c - 0.501961) * uContrast + 0.501961 + uBright;
  c = clamp(c, 0.0, 1.0);
  if (uInvert > 0.5) c = 1.0 - c;
  return c;
}

// Dave Hoskins hash21 — decorrelated in both axes (avoids grain banding).
float hash21(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

// Rotate a uv-in-pixels by angle (degrees) about the frame centre.
vec2 rot(vec2 p, float deg) {
  float a = radians(deg);
  float s = sin(a), c = cos(a);
  return mat2(c, -s, s, c) * p;
}

// One halftone plate: dot coverage 0..1 for the given ink amount, at a screen
// pitch and angle. Dot radius grows with sqrt(ink) so coverage is perceptually
// even; AA'd against the local pixel footprint so it stays crisp at any scale.
float plate(vec2 px, float pitch, float angle, float ink) {
  vec2 g = rot(px, angle) / pitch;
  vec2 c = fract(g) - 0.5;
  float d = length(c);
  float radius = sqrt(clamp(ink, 0.0, 1.0)) * 0.66;
  float aa = fwidth(d) + 0.004;
  return smoothstep(radius + aa, radius - aa, d);
}

void main() {
  vec2 asp = vec2(uRes.x / uRes.y, 1.0);
  vec2 px  = vUV * uRes;                 // pixel-space coords

  // Per-plate registration offsets, in uv, fanned to distinct directions so the
  // fringe reads as CMYK misalignment rather than a single RGB shift. Static —
  // the plates stay locked (no animated drift).
  float reg = uReg / max(uRes.x, uRes.y);
  vec2 oC = rot(vec2(reg, 0.0),  25.0);
  vec2 oM = rot(vec2(reg, 0.0), 145.0);
  vec2 oY = rot(vec2(reg, 0.0), 265.0);

  // 1. GRADE each plate's source sample toward a faded, paper-warm vintage tone.
  //    (Sampled per-plate at its own offset so the misregistration is real.)
  vec3 sC = tone(texture(uSrc, vUV + oC).rgb);
  vec3 sM = tone(texture(uSrc, vUV + oM).rgb);
  vec3 sY = tone(texture(uSrc, vUV - oC).rgb);
  vec3 sK = tone(texture(uSrc, vUV + oY).rgb);

  // Vintage fade: desaturate toward luminance and warm-tint, scaled by uFade.
  #define FADE(c) mix(c, mix(vec3(dot(c, vec3(0.299,0.587,0.114))), c, 0.45) \
                          * vec3(1.06, 1.0, 0.90) + 0.03, uFade)
  sC = FADE(sC); sM = FADE(sM); sY = FADE(sY); sK = FADE(sK);

  // 2. SEPARATE into CMYK ink amounts (with a little grey-component black gen).
  float ic = (1.0 - sC.r);
  float im = (1.0 - sM.g);
  float iy = (1.0 - sY.b);
  float ik = (1.0 - max(sK.r, max(sK.g, sK.b)));      // black from the darkest
  ik = ik * 0.65;                                     // GCR: don't oversaturate K
  // Master ink density (coverage slider) with a gentle contrast curve.
  ic = pow(clamp(ic, 0.0, 1.0), 1.15) * uInk;
  im = pow(clamp(im, 0.0, 1.0), 1.15) * uInk;
  iy = pow(clamp(iy, 0.0, 1.0), 1.15) * uInk;
  ik = pow(clamp(ik, 0.0, 1.0), 1.15) * uInk;

  // 3. HALFTONE each plate at the classic CMYK screen angles.
  float covC = plate(px, uHalfPitch, 105.0, ic);
  float covM = plate(px, uHalfPitch,  75.0, im);
  float covY = plate(px, uHalfPitch,  90.0, iy);
  float covK = plate(px, uHalfPitch,  45.0, ik);

  // 4. PRINT: subtractive ink transmittance stacked on warm paper stock.
  vec3 paper = vec3(0.94, 0.915, 0.855);
  vec3 t = vec3(1.0);
  t *= mix(vec3(1.0), vec3(0.12, 0.66, 0.86), covC);  // cyan
  t *= mix(vec3(1.0), vec3(0.92, 0.14, 0.55), covM);  // magenta
  t *= mix(vec3(1.0), vec3(0.98, 0.86, 0.10), covY);  // yellow
  t *= mix(vec3(1.0), vec3(0.10, 0.10, 0.11), covK);  // key/black
  vec3 col = paper * t;

  // 5. WEAVE: warp/weft thread grid. Alternate which thread rides on top per
  //    cell (over-under), crowns catch light, the gaps between threads sink.
  vec2 wp = px / max(uWeavePitch, 1.0);
  // Sway is a signed excursion around the still thread grid, so the depth is
  // simply its amplitude.
  wp += vec2(sin(uTime * 0.7), cos(uTime * 0.6)) * 0.15 * uAnim;
  vec2 wf = fract(wp);
  float warp = sin(wf.x * PI);          // vertical thread crown (varies in x)
  float weft = sin(wf.y * PI);          // horizontal thread crown (varies in y)
  float over = mod(floor(wp.x) + floor(wp.y), 2.0);   // checker: who's on top
  float top = mix(weft, warp, over);
  float bot = mix(warp, weft, over);
  float crown = top * 0.85 + bot * 0.15;              // top thread dominates
  float gap = smoothstep(0.0, 0.5, min(warp, weft));  // dark valley at crossings
  float shade = mix(0.66, 1.12, crown) * mix(0.82, 1.0, gap);
  col *= mix(1.0, shade, uWeave);
  // A whisper of thread-coloured tint so the cloth reads warm, not just shaded.
  col = mix(col, col * vec3(1.02, 0.99, 0.95), uWeave * 0.5);

  // 6. GRAIN: fine paper speckle, animated re-scatter when living.
  // A re-scatter has no amplitude to scale — a hash field is either this
  // frame's or another one's, and any non-zero offset gives a completely
  // different (not a milder) field. So the depth lands on how OFTEN the specks
  // are re-drawn, inside the floor: at uAnim 0 the frame index pins to 0, which
  // is the stable dust the still frame shows, and it climbs to the full 12
  // re-scatters per clock-second at 1.
  float frame = floor(uTime * 12.0 * uAnim);
  vec2 gp = floor(px / 1.3) + vec2(frame * 1.7, frame * 2.3);
  float g = hash21(gp) - 0.5;
  col += g * uGrain * 0.16;

  // 6b. VIGNETTE: sink the corners like an old print.
  vec2 d = (vUV - 0.5) * asp;
  float r = length(d);
  col *= 1.0 - uVignette * uCov * smoothstep(0.35, 1.05, r);

  // 7. COVERAGE: how much of the frame the print has been pulled over. The ink,
  //    weave and grain above already thin with Coverage; the remainder lands on
  //    the pixel's OWN source colour (never a shifted copy of it), so lowering
  //    Coverage lifts the print off the photo instead of ghosting one over it.
  col = mix(tone(texture(uSrc, vUV).rgb), col, uCov);

  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`,eE=!1,eR=null,eS=null,e_=null,eC=null,ek=null,eP={},eU=["uSrc","uRes","uWeave","uWeavePitch","uHalfPitch","uReg","uInk","uFade","uGrain","uVignette","uCov","uTime","uAnim","uContrast","uBright","uInvert"];function eI(e,t,a){let o=e.createShader(t);return(e.shaderSource(o,a),e.compileShader(o),e.getShaderParameter(o,e.COMPILE_STATUS))?o:(console.error("retrostitch shader:",e.getShaderInfoLog(o)),null)}let eM="retrostitch";function eL(){(0,o.releaseContext)(eS),(0,o.forgetGL)(eM),eE=!1,eR=null,eS=null,e_=null,eC=null,ek=null}function eD(e){return Math.max(0,Math.min(1,e))}e.s(["renderRetroStitch",0,function(e,n,s,l,c,u=1){if(!e.source)return;if(!function(){if(eE)return!1;if(eS&&!eS.isContextLost())return(0,o.touchGL)(eM,eL),!0;eS&&eL();try{(eR=document.createElement("canvas")).addEventListener("webglcontextlost",e=>{e.preventDefault(),eL()}),(0,o.touchGL)(eM,eL);let e=eR.getContext("webgl2",{alpha:!1,antialias:!1,depth:!1,stencil:!1,premultipliedAlpha:!1});if(!e)return eE=!0,!1;let t=eI(e,e.VERTEX_SHADER,eT),a=eI(e,e.FRAGMENT_SHADER,eA);if(!t||!a)return eE=!0,!1;let r=e.createProgram();if(e.attachShader(r,t),e.attachShader(r,a),e.linkProgram(r),!e.getProgramParameter(r,e.LINK_STATUS))return console.error("retrostitch link:",e.getProgramInfoLog(r)),eE=!0,!1;for(let t of(e.useProgram(r),eU))eP[t]=e.getUniformLocation(r,t);let i=e.createVertexArray();e.bindVertexArray(i);let n=e.createBuffer();return e.bindBuffer(e.ARRAY_BUFFER,n),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0),ek=e.createTexture(),e.bindTexture(e.TEXTURE_2D,ek),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),eS=e,e_=r,eC=i,!0}catch(e){return console.error("retrostitch init:",e),eE=!0,!1}}())return void n.drawImage((0,t.effectFrame)(e),0,0,s,l);let h=eS;(eR.width!==s||eR.height!==l)&&(eR.width=s,eR.height=l),h.activeTexture(h.TEXTURE0),h.bindTexture(h.TEXTURE_2D,ek),h.pixelStorei(h.UNPACK_FLIP_Y_WEBGL,!0);try{(0,r.uploadSourceTex)(h,ek,e,(0,t.effectFrame)(e))}catch{return}let f=259*(e.contrast+255)/(255*(259-e.contrast)),d=!!e.animated&&null!=c,m=Math.max(300,e.animSpeed||3e3),p=Math.max(s,l),g=(3+8*eD((e.stitchScreen??45)/100))*(p/1e3);h.viewport(0,0,s,l),h.useProgram(e_),h.bindVertexArray(eC);let v=(0,a.coverageAmount)(e);h.uniform1i(eP.uSrc,0),h.uniform2f(eP.uRes,s,l),h.uniform1f(eP.uWeave,eD((e.stitchWeave??55)/100)*v),h.uniform1f(eP.uWeavePitch,Math.max(2,p/1e3*4)),h.uniform1f(eP.uHalfPitch,Math.max(2,g)),h.uniform1f(eP.uReg,(0+6*eD((e.stitchRegister??35)/100))*(p/1e3)*v),h.uniform1f(eP.uInk,(.55+1.15*eD((e.stitchInk??60)/100))*v),h.uniform1f(eP.uFade,eD((e.stitchFade??45)/100)*v),h.uniform1f(eP.uGrain,eD((e.stitchGrain??40)/100)*v),h.uniform1f(eP.uVignette,eD((e.stitchVignette??45)/100)),h.uniform1f(eP.uCov,v),h.uniform1f(eP.uTime,d?c/m*2:0),h.uniform1f(eP.uAnim,(0,i.animAmount)(e,c)),h.uniform1f(eP.uContrast,f),h.uniform1f(eP.uBright,e.brightness/100),h.uniform1f(eP.uInvert,+!!e.invert),h.drawArrays(h.TRIANGLES,0,3),n.drawImage(eR,0,0)}],94228)}],
[[8430], e=>{"use strict";let t=!1;e.s(["isLiveFrame",0,function(){return t},"runLive",0,function(e){let a=t;t=!0;try{return e()}finally{t=a}}])}],
[[11245], t=>{"use strict";var e=t.i(65443),l=t.i(30787);let a=null,n=null;function r(){return a||(a=new Float32Array(65536)),n||(n=new Float32Array(65536)),[a,n]}let u=null,o=null,i="",h=null,m=null;function f(t,e,l,a,n,r,u,o,i){let h=Math.max(.004,u),m=h/Math.max(1e-4,i),f=Math.max(0,Math.floor((l-h)*256)),s=Math.min(255,Math.ceil((l+h)*256)),d=Math.max(0,Math.floor((a-m)*256)),g=Math.min(255,Math.ceil((a+m)*256)),c=1/(h*h),M=n*o,x=r*o;for(let n=d;n<=g;n++){let r=((n+.5)/256-a)*i;for(let a=f;a<=s;a++){let u=(a+.5)/256-l,o=(u*u+r*r)*c;if(o>1)continue;let i=.5+.5*Math.cos(Math.sqrt(o)*Math.PI),h=256*n+a;t[h]+=M*i,e[h]+=x*i}}}function s(t){let e=t.replace("#",""),l=parseInt(3===e.length?e.split("").map(t=>t+t).join(""):e,16);return[l>>16&255,l>>8&255,255&l]}let d=null,g=null,c=null;t.s(["renderSmudge",0,function(t,M,x,p,w,A=1){if(!t.source)return;let C=(0,l.sampleFrame)(t,x,p);if(!C)return;d||(g=(d=document.createElement("canvas")).getContext("2d")),(d.width!==x||d.height!==p)&&(d.width=x,d.height=p),c&&c.width===x&&c.height===p||(c=new ImageData(x,p));let y=c.data,[F,I]=t.smudgeDemo?function(t){let e=Math.max(.01,(t.smudgeRadius??18)/100),l=(t.smudgeStrength??100)/100*.35,a=`${e}:${l}`;if(u&&o&&a===i)return[u,o];for(let[t,n,r,h]of(u=new Float32Array(65536),o=new Float32Array(65536),i=a,[[.1,.3,.62,.56],[.9,.58,.46,.82]])){let a=(r-t)/64,i=(h-n)*.625/64;for(let m=1;m<=64;m++){let s=m/64;f(u,o,t+(r-t)*s,n+(h-n)*s,a,i,e,l,.625)}}return[u,o]}(t):r(),P=(t.smudgeStrength??100)/100*1.15,{amt:v,p:R}=(0,e.motionClock)(t,w);v>0&&!t.smudgeDemo&&(function(){if(!a)return!1;for(let t=0;t<a.length;t+=7)if(0!==a[t]||0!==n[t])return!0;return!1}()?P*=1+.35*v*Math.sin(2*Math.PI*R):[F,I]=function(t,e,l,a){h||(h=new Float32Array(65536),m=new Float32Array(65536)),h.fill(0),m.fill(0);let n=Math.min(1,Math.max(0,(l-.04)/.5)),r=1-Math.min(1,Math.max(0,(l-.62)/.33)),u=n*n*(3-2*n),o=r*r*(3-2*r);if(u<=0||o<=0)return[h,m];let i=Math.max(.01,(t.smudgeRadius??18)/100),s=(t.smudgeStrength??100)/100*.8*e*o,d=t=>[.1+.8*t,.34+.3*t-.08*Math.sin(2*Math.PI*t)],g=Math.max(1,Math.round(64*u));for(let t=1;t<=g;t++){let[e,l]=d((t-1)/64),[n,r]=d(t/64);f(h,m,n,r,n-e,(r-l)*a,i,s,a)}return[h,m]}(t,v,R,p/x));let S=(t.smudgeColor??70)/100,q=Math.max(.004,(t.smudgeReveal??40)/100*.5),[D,T,b]=s(t.smudgeColorA||"#1a0602"),[k,B,j]=s(t.smudgeColorB||"#ff9a1e"),K=x-1.001,O=p-1.001,U=[0,0],$=1/q;for(let t=0;t<p;t++){let e=t/p,l=t*x*4;for(let a=0;a<x;a++){!function(t,e,l,a,n){let r=256*l-.5,u=256*a-.5;r<0?r=0:r>254.999&&(r=254.999),u<0?u=0:u>254.999&&(u=254.999);let o=0|r,i=0|u,h=r-o,m=u-i,f=256*i+o,s=f+1,d=f+256,g=d+1,c=(1-h)*(1-m),M=h*(1-m),x=(1-h)*m,p=h*m;n[0]=t[f]*c+t[s]*M+t[d]*x+t[g]*p,n[1]=e[f]*c+e[s]*M+e[d]*x+e[g]*p}(F,I,a/x,e,U);let n=a-U[0]*x*P,r=t-U[1]*x*P,u=n<0?0:n>K?K:n,o=r<0?0:r>O?O:r,i=0|u,h=0|o,m=u-i,f=o-h,s=(h*x+i)*4,d=s+4,g=s+4*x,c=g+4,M=(1-m)*(1-f),p=m*(1-f),w=(1-m)*f,A=m*f,v=C[s]*M+C[d]*p+C[g]*w+C[c]*A,R=C[s+1]*M+C[d+1]*p+C[g+1]*w+C[c+1]*A,q=C[s+2]*M+C[d+2]*p+C[g+2]*w+C[c+2]*A,_=Math.sqrt(U[0]*U[0]+U[1]*U[1])*$;if(_>1&&(_=1),(_=_*_*(3-2*_)*S)>.72&&(_=.72),_>.001){let e=(t*x+a)*4,l=(.299*C[e]+.587*C[e+1]+.114*C[e+2])/255,n=D+(k-D)*l,r=T+(B-T)*l,u=b+(j-b)*l;v+=(n-v)*_,R+=(r-R)*_,q+=(u-q)*_}let E=l+4*a;y[E]=v,y[E+1]=R,y[E+2]=q,y[E+3]=255}}g.putImageData(c,0,0),M.drawImage(d,0,0)},"smudgeClear",0,function(){a&&a.fill(0),n&&n.fill(0)},"smudgePush",0,function(t,e,l,a,n,u,o){let[i,h]=r();f(i,h,t,e,l,a,n,u,o)}])}],
[[86168,81372,11339], e=>{"use strict";var t=e.i(88884),a=e.i(69160);let r=null,o=null,l=0,n=0,i=null,s=null;function u(e,t={}){let a,c=t.maxSize??220,h=t.tol??42,f=t.soft??55,d=t.radial??.6,m=t.chroma??0;if(r||(o=(r=document.createElement("canvas")).getContext("2d",{willReadFrequently:!0})),!o)return null;let g=e.naturalWidth||e.videoWidth||e.width||c,p=e.naturalHeight||e.videoHeight||e.height||c,M=Math.min(1,c/Math.max(g,p)),x=Math.max(1,Math.round(g*M)),v=Math.max(1,Math.round(p*M));(l!==x||n!==v)&&(r.width=x,r.height=v,l=x,n=v,i=new Uint8ClampedArray(x*v*4),s=new Uint8ClampedArray(x*v)),o.drawImage(e,0,0,x,v);try{a=o.getImageData(0,0,x,v).data}catch{return null}let w=0,b=0,y=0,S=0,A=Math.max(1,.05*Math.min(x,v)|0);for(let e=0;e<A;e++)for(let t=0;t<x;t++){let r=(e*x+t)*4,o=((v-1-e)*x+t)*4;w+=a[r]+a[o],b+=a[r+1]+a[o+1],y+=a[r+2]+a[o+2],S+=2}for(let e=0;e<A;e++)for(let t=A;t<v-A;t++){let r=(t*x+e)*4,o=(t*x+(x-1-e))*4;w+=a[r]+a[o],b+=a[r+1]+a[o+1],y+=a[r+2]+a[o+2],S+=2}let R=.299*(w/=S)+.587*(b/=S)+.114*(y/=S),C=w-R,E=y-R,I=s,T=(x-1)/2,F=(v-1)/2;for(let e=0;e<v;e++){let t=(e-F)/(F||1);for(let r=0;r<x;r++){let o=(r-T)/(T||1),l=1-d*function(e){let t=Math.min(1,Math.max(0,(e-.75)/.6000000000000001));return t*t*(3-2*t)}(Math.sqrt(o*o+t*t)),n=(e*x+r)*4,i=a[n]-w,s=a[n+1]-b,u=a[n+2]-y,c=Math.sqrt(i*i+s*s+u*u);if(m>0){let e=.299*a[n]+.587*a[n+1]+.114*a[n+2],t=a[n]-e-C,r=a[n+2]-e-E;c+=m*Math.sqrt(t*t+r*r)}let g=(c-h)/f;g=g<0?0:g>1?1:g,I[e*x+r]=g*l*255|0}}let k=i;for(let e=0;e<v;e++){let t=e>0?e-1:0,a=e<v-1?e+1:v-1;for(let r=0;r<x;r++){let o=r>0?r-1:0,l=r<x-1?r+1:x-1,n=(I[t*x+o]+I[t*x+r]+I[t*x+l]+I[e*x+o]+I[e*x+r]+I[e*x+l]+I[a*x+o]+I[a*x+r]+I[a*x+l])/9|0,i=(e*x+r)*4;k[i]=n,k[i+1]=n,k[i+2]=n,k[i+3]=255}}return{data:k,w:x,h:v}}function c(e,t,a){let r=Math.min(e.w-1,Math.max(0,t*e.w|0)),o=Math.min(e.h-1,Math.max(0,a*e.h|0));return e.data[(o*e.w+r)*4]/255}e.s(["buildSubjectMask",0,u,"sampleSubject",0,c],81372);var h=e.i(65443);let f=[];function d(e){let t=Math.max(.02,Math.min(1,e.w)),a=Math.max(.02,Math.min(1,e.h));return{w:t,h:a,x:Math.max(t/2,Math.min(1-t/2,e.x)),y:Math.max(a/2,Math.min(1-a/2,e.y))}}let m="#0e1117",g="#b4dc64",p=null,M=null,x=0,v=0,w=null,b=null;function y(e,t,a,r,o,l){let n=Math.ceil(2*o);w||(b=(w=document.createElement("canvas")).getContext("2d"));let i=Math.max(1,Math.round(a)+2*n),s=Math.max(1,Math.round(r)+2*n);if(!b){e.save(),e.filter="none"===l?`blur(${o}px)`:`${l} blur(${o}px)`,e.drawImage(t,0,0,a,r),e.restore();return}w.width!==i||w.height!==s?(w.width=i,w.height=s):b.clearRect(0,0,i,s),b.save(),"none"!==l&&(b.filter=l),b.drawImage(t,n,n,a,r),b.filter="none",b.drawImage(w,n,n,1,r,0,n,n,r),b.drawImage(w,i-n-1,n,1,r,i-n,n,n,r),b.drawImage(w,0,n,i,1,0,0,i,n),b.drawImage(w,0,s-n-1,i,1,0,s-n,i,n),b.restore(),e.save(),e.filter=`blur(${o}px)`,e.drawImage(w,-n,-n),e.restore()}e.s(["MAX_BOXES",0,6,"MAX_MANUAL_BOXES",0,12,"SPECIMEN_DEFAULT_INK",0,g,"clampSpecimenBox",0,d,"drawBlurredPlate",0,y,"renderSpecimen",0,function(e,r,o,l,n,i=1){if(!e.source)return;let s=(0,a.coverageAmount)(e),d=!!e.specimenManual,w=d?e.specimenBoxes??[]:[],b=(e.specimenSwatchCount??50)/100,S=e.specimenOverlay??"coords",A=(e.specimenConnectors??35)/100*s,R=Math.max(.2,(e.specimenBoxSize??100)/100),C=Math.max(.1,(e.specimenBoxWeight??30)/100),E=e.specimenBoxColor||g,I=i*C,T=Math.max(0,Math.min(100,e.specimenRadius??30))/100,F=Math.max(0,e.specimenBlur??0)*i,k=Math.round(o/i),P=Math.round(l/i),D=259*(e.contrast+255)/(255*(259-e.contrast)),L=e.brightness/100,_=!!e.invert,B=d?null:function(e,t){if(p||(M=(p=document.createElement("canvas")).getContext("2d",{willReadFrequently:!0})),!M)return null;let a=Math.min(1,600/Math.max(e,t)),r=Math.max(1,Math.round(e*a)),o=Math.max(1,Math.round(t*a));return(x!==r||v!==o)&&(p.width=r,p.height=o,x=r,v=o),M}(k,P),U=null;B&&(B.drawImage(e.source,0,0,x,v),U=B.getImageData(0,0,x,v).data);let O=!!e.animated&&null!=n,G=O?n/Math.max(300,e.animSpeed||3e3):0,z=(0,h.animAmount)(e,n),$=e=>1-z*(1-e),N=e=>e<0?0:e>1?1:e,X=e=>1-(1-e)**3,q=O?G/2%1:1,W=46*i,H=70*i,K=90*i,V=O?-W+N(q/.55)*(l+W+K):l+K,Y=$(!O||q<.86?1:1-(q-.86)/.14),j=e=>$(O?N((V-e)/W):1),Q=e=>$(O?N((V-e-W)/H):1),Z=e=>$(O?N((V-e-W)/K):1),J=2.4*W,ee=e=>O?z*N(1-N((V-e)/J)):0,et=e=>{let t=43758.5453*Math.sin(127.1*e);return t-Math.floor(t)},ea=Math.floor(20*G),er=(e,t,a,o,l,n,i)=>{if(n<=.001){r.beginPath(),r.roundRect(e,t,a,o,l),r.stroke();return}let s=.42*a*n,u=o/5,c=r.globalAlpha;for(let h=0;h<5;h++){if(et(31.7*i+7.3*h+3.1*ea)<.26*n)continue;let f=(et(11.9*i+5.1*h+2.7*ea)-.5)*2*s;r.save(),r.beginPath(),r.rect(e-2*s-I,t+u*h,a+4*s+2*I,u),r.clip(),r.globalAlpha=.6*c*n,r.strokeStyle="#ff2f4d",r.beginPath(),r.roundRect(e+f-.3*s,t,a,o,l),r.stroke(),r.strokeStyle="#2ff2ff",r.beginPath(),r.roundRect(e+f+.3*s,t,a,o,l),r.stroke(),r.globalAlpha=c,r.strokeStyle=E,r.beginPath(),r.roundRect(e+f,t,a,o,l),r.stroke(),r.restore()}};r.fillStyle=m,r.fillRect(0,0,o,l);let eo=[];0!==e.contrast&&eo.push(`contrast(${D.toFixed(4)})`),0!==e.brightness&&eo.push(`brightness(${(1+L).toFixed(4)})`),_&&eo.push("invert(1)");let el=eo.length?eo.join(" "):"none";F>.1?y(r,(0,t.effectFrame)(e),o,l,F,el):(r.save(),"none"!==el&&(r.filter=el),r.imageSmoothingEnabled=!0,r.imageSmoothingQuality="high",r.drawImage((0,t.effectFrame)(e),0,0,o,l),r.restore());let en=d?null:u(e.source,{radial:.5}),ei=(e,t)=>en?c(en,e/o,t/l):1,es=null;if(U){es=new Float32Array(x*v);for(let e=0,t=0;e<es.length;e++,t+=4){let a=D*(U[t]-128)+128+255*L,r=D*(U[t+1]-128)+128+255*L,o=D*(U[t+2]-128)+128+255*L;_&&(a=255-a,r=255-r,o=255-o),es[e]=.299*a+.587*r+.114*o}}let eu=(e,t)=>es?(e=e<0?0:e>x-1?x-1:e,es[(t=t<0?0:t>v-1?v-1:t)*x+e]):128,ec=(e,t)=>{let a=eu(e+1,t-1)+2*eu(e+1,t)+eu(e+1,t+1)-(eu(e-1,t-1)+2*eu(e-1,t)+eu(e-1,t+1)),r=eu(e-1,t+1)+2*eu(e,t+1)+eu(e+1,t+1)-(eu(e-1,t-1)+2*eu(e,t-1)+eu(e+1,t-1));return Math.sqrt(a*a+r*r)},eh=[],ef=x/k,ed=v/P;if(!d)for(let e=0;(e+.5)*26<P;e++){let t=(e+.5)*26,a=t*i;for(let r=0;(r+.5)*26<k;r++){let o=(r+.5)*26,l=o*i,n=o*ef|0,s=t*ed|0,u=(ec(n,s)+ec(n+2,s)+ec(n-2,s)+ec(n,s+2)+ec(n,s-2))/5,c=ei(l,a);eh.push({cx:l,cy:a,edge:u,subj:c,score:u*(.2+1.6*c),ix:r,iy:e})}}let em=0;for(let e of eh)e.score>em&&(em=e.score);let eg=.18*em,ep=eh.filter(e=>e.score>=eg&&(!en||e.subj>.22));ep.sort((e,t)=>t.score-e.score);let eM=Math.max(1,Math.min(6,Math.round(6*b))),ex=1e-4;for(let e of ep)e.edge>ex&&(ex=e.edge);let ev=.055*Math.min(o,l),ew=Math.max(7*i,3*I),eb=e=>Math.max(ew,ev*(.45+e.edge/ex*.75)*R),ey=e=>null!=e.hw?Math.max(ew,e.hw):eb(e),eS=e=>null!=e.hh?Math.max(ew,e.hh):eb(e),eA=Math.max(7,Math.min(12,Math.min(o,l)/i*.022))*i*Math.max(.4,(e.specimenLabelSize??100)/100),eR="coords"===S||"both"===S,eC=e=>`x: ${Math.round(e.cx/i)}  y: ${Math.round(e.cy/i)}`,eE=eR?1.5*eA:0,eI=e=>{let t=ey(e),a=eS(e),r=eR?eC(e).length*eA*.62:0,o=e.cx-t;return{x0:o,y0:e.cy-a-eE,x1:Math.max(e.cx+t,o+r),y1:e.cy+a}},eT=3*i,eF=4*i,ek=[],eP=[];if(d){for(let e of w.slice(0,12))ek.push({cx:e.x*o,cy:e.y*l,edge:0,subj:1,score:0,hw:e.w*o/2*R,hh:e.h*l/2*R});for(let e of(ek.sort((e,t)=>e.cy-t.cy),ek))eP.push(eI(e))}else{let t=e=>e.x0>=eF&&e.x1<=o-eF&&e.y0>=eF&&e.y1+eE<=l-eF,a=(e,a,r)=>{let n=Array.from({length:6},()=>[]);for(let t of e){let e=Math.min(2,Math.max(0,t.cx/o*3|0));n[3*Math.min(1,Math.max(0,t.cy/l*2|0))+e].push(t)}let i=Array(n.length).fill(0),s=[],u=[],c=!0;for(;s.length<a&&c;)for(let e of(c=!1,r)){if(s.length>=a)break;let r=n[e];for(;i[e]<r.length;){let a=r[i[e]++],o=eI(a);if(!t(o))continue;let l=!1;for(let e of u)if(o.x0-eT<e.x1&&o.x1+eT>e.x0&&o.y0-eT<e.y1&&o.y1+eT>e.y0){l=!0;break}if(!l){s.push(a),u.push(o),c=!0;break}}}return{got:s,rects:u}},r=Array.from({length:6},(e,t)=>t),n=a(ep,eM,r),i=(e.specimenSeed??0)|0;if(0!==i&&n.got.length&&em>0){let e=e=>(e^=e>>>16,e=Math.imul(e,0x7feb352d),e^=e>>>15,(e=Math.imul(e,0x846ca68b))^e>>>16),t=(t,a,r)=>((e(e(e(t)^a)+r)>>>0)+.5)/0x100000000,o=eh.filter(e=>e.score>=.05*em&&(!en||e.subj>.4)).map(e=>({c:e,key:Math.log(t(i,e.ix??0,e.iy??0))/Math.pow(e.score/em,.25)})).sort((e,t)=>t.key-e.key).map(e=>e.c),l=r.slice();for(let e=l.length-1;e>0;e--){let a=t(i,-1,e)*(e+1)|0;[l[e],l[a]]=[l[a],l[e]]}n=a(o,n.got.length,l)}for(let e of n.got.map((e,t)=>t).sort((e,t)=>n.got[t].score-n.got[e].score))ek.push(n.got[e]),eP.push(n.rects[e]);f=ek.map(e=>{let t=ey(e)/R,a=eS(e)/R;return{x:e.cx/o,y:e.cy/l,w:2*t/o,h:2*a/l}})}let eD=s>=1?ek.length:Math.floor(ek.length*s+1e-6),eL=ek.slice(0,eD);window.__TEST_specimenRects=eP.slice(0,eD);let e_=null;if(en){let e=1,t=1,a=0,r=0,n=!1;for(let o=0;o<en.h;o++)for(let l=0;l<en.w;l++)if(en.data[(o*en.w+l)*4]>150){n=!0;let i=l/en.w,s=o/en.h;i<e&&(e=i),i>a&&(a=i),s<t&&(t=s),s>r&&(r=s)}n&&a>e&&r>t&&(e_={x0:Math.max(0,e-.015)*o,y0:Math.max(0,t-.015)*l,x1:Math.min(1,a+.015)*o,y1:Math.min(1,r+.015)*l})}let eB=e_?(e_.x0+e_.x1)/2:o/2,eU=e_?(e_.y0+e_.y1)/2:l/2;if(d&&ek.length&&(eB=ek.reduce((e,t)=>e+t.cx,0)/ek.length,eU=ek.reduce((e,t)=>e+t.cy,0)/ek.length),eL.length){for(let e of(r.save(),r.strokeStyle=E,r.fillStyle=E,r.lineWidth=I,r.font=`400 ${eA}px "SF Mono","Cascadia Code","Consolas",monospace`,r.textBaseline="bottom",eL)){let t=j(e.cy);if(t<=0)continue;let a=X(t);r.globalAlpha=a*Y;let l=ey(e),n=eS(e),s=.55+.45*a,u=l*s,c=n*s,h=e.cx-u,f=e.cy-c,d=Math.min(u,c)*T;if(er(h,f,2*u,2*c,d,ee(e.cy),7.13*e.cx+3.71*e.cy),eR){let t=eC(e),a=Q(e.cy),s=a>=1?t:t.slice(0,Math.round(t.length*a));if(s){let a=r.measureText(t).width,u=e.cx-l,c=e.cy-n,h=Math.max(4*i,Math.min(u,o-4*i-a));r.fillText(s,h,c-2*i)}}}r.restore()}if(A>.01&&eL.length>=2){let e=6*i,t=4*i,a=[],o=new Set;for(let e=0;e<eL.length;e++){let t=eL.map((t,a)=>({j:a,d:(eL[e].cx-t.cx)**2+(eL[e].cy-t.cy)**2})).filter(t=>t.j!==e).sort((e,t)=>e.d-t.d);for(let r=0;r<Math.min(2,t.length);r++){let l=Math.min(e,t[r].j),n=Math.max(e,t[r].j),i=l*eL.length+n;o.has(i)||(o.add(i),a.push([eL[l],eL[n]]))}}r.save(),r.strokeStyle=E,r.lineWidth=I;let l=(e,t,a,o,l,n)=>{let i=(t+o)/2,s=(e+a)/2-(o-t)*l,u=i+(a-e)*l;if(r.beginPath(),r.moveTo(e,t),n>=1)r.quadraticCurveTo(s,u,a,o);else for(let l=1;l<=20;l++){let i=l/20*n,c=1-i;r.lineTo(c*c*e+2*c*i*s+i*i*a,c*c*t+2*c*i*u+i*i*o)}r.stroke()};for(let[t,o]of a){let a=Z(Math.max(t.cy,o.cy));a<=0||(r.globalAlpha=A*Y,a>=1?(r.setLineDash([e,.75*e]),O&&(r.lineDashOffset=-G*e*8*z)):r.setLineDash([]),l(t.cx,t.cy,o.cx,o.cy,.16,a))}for(let t of(r.setLineDash([e,.75*e]),O&&(r.lineDashOffset=-G*e*8*z),eL)){let a=Z(t.cy);!(a<=0)&&(r.globalAlpha=.4*A*Y,a<1&&r.setLineDash([]),l(eB,eU,t.cx,t.cy,.12,a),a<1&&r.setLineDash([e,.75*e]))}for(let e of(r.setLineDash([]),eL)){let a=j(e.cy);a<=0||(r.globalAlpha=A*X(a)*Y,r.beginPath(),r.moveTo(e.cx-t,e.cy),r.lineTo(e.cx+t,e.cy),r.moveTo(e.cx,e.cy-t),r.lineTo(e.cx,e.cy+t),r.stroke())}r.restore()}if(O&&z>0&&eL.length&&V>0&&V<l){let e=34*i;r.save();let t=r.createLinearGradient(0,V-e,0,V);t.addColorStop(0,"rgba(0,0,0,0)"),t.addColorStop(1,E),r.globalAlpha=.16*Y*z,r.fillStyle=t,r.fillRect(0,V-e,o,e),r.globalAlpha=.5*Y*z,r.strokeStyle=E,r.lineWidth=1.5*I,r.setLineDash([4*i,3*i]),r.beginPath(),r.moveTo(0,V),r.lineTo(o,V),r.stroke(),r.setLineDash([]),r.restore()}},"resizeSpecimenBoxes",0,function(e,t){let a=Math.max(0,Math.min(12,Math.round(t))),r=e.slice(0,a);for(let e=r.length;e<a;e++){let t=f[e];if(t){r.push(d(t));continue}let a=2.39996*e;r.push(d({x:.5+.26*Math.cos(a),y:.5+.26*Math.sin(a),w:.14,h:.14}))}return r}],86168);var S=e.i(97219),A=e.i(24092);let R=`#version 300 es
layout(location=0) in vec2 aPos;
out vec2 vUV;
void main() {
  vUV = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`,C=`#version 300 es
precision highp float;
in vec2 vUV;
out vec4 outColor;
uniform sampler2D uSrc;
uniform vec2  uRes;
uniform float uTime;
uniform float uAnimated;   // ANIMATION DEPTH 0..1 (Animation Intensity): how far
                           // the scan windows shrink back and travel from the
                           // still layout. 0 = the still layout exactly.
uniform float uScale;
// shared tone pipeline (same order as the other replacement engines)
uniform float uContrast;
uniform float uBright;
uniform float uInvert;
// x-ray base
uniform float uXContrast; // 0..1 specimen S-curve strength
uniform float uEdge;      // 0..1 sobel edge add
uniform float uNoise;     // 0..1 sensor grain
// spectral windows
uniform float uRegions;   // 0..6 window count
uniform float uShapeKind; // 0 rect | 1 circle | 2 mixed
uniform float uSize;      // 0..1 window size
uniform float uManual;    // 1 = windows anchor on uBox[], not on grid slots
uniform vec4  uBox[6];    // manual windows: xy = centre, zw = half-size (normalised)
uniform float uSoft;      // 0..1 mask edge softness
uniform float uSeed;      // layout reshuffle
uniform float uScanSpd;   // 0..1 drift / sweep speed
uniform float uWalkT;     // manual walk clock (CPU-advanced, animSpeed cycles)
uniform float uHold;      // 1 while a manual window is being dragged
uniform float uChroma;    // 0..1 RGB displacement inside windows
// finishing
uniform float uOverlay;   // 0..1 diagnostic ink
uniform float uAscii;     // 0 = smooth; >0 = glyph grid (value = pitch)
uniform float uIntensity; // 0..1 master mix vs. tone-piped source
${a.COV_GLSL}

const vec3 LUMA = vec3(0.299, 0.587, 0.114);

// 5x5 bitmap glyph ramp " .:-=+*#@" — row0 (top) in bits 24..20, MSB = left.
const uint GLYPHS[9] = uint[9](
  0x000000u, 0x000080u, 0x020080u, 0x003800u, 0x0701C0u,
  0x427C84u, 0x4ABAA4u, 0xAFABEAu, 0xEFEFEEu
);

vec3 srcAt(vec2 uv) {
  vec3 c = texture(uSrc, clamp(uv, 0.0, 1.0)).rgb;
  c = (c - 0.501961) * uContrast + 0.501961 + uBright;
  c = clamp(c, 0.0, 1.0);
  if (uInvert > 0.5) c = 1.0 - c;
  return c;
}

float hash11(float n) { return fract(sin(n * 127.1) * 43758.5453123); }

// Centre of grid slot idx (row-major, cols wide) in normalized coords.
vec2 slotCenter(float idx, int cols, float margin, float slotW, float slotH) {
  float c = float(cols);
  float row = floor(idx / c);
  float col = idx - row * c;
  return vec2(margin + (col + 0.5) * slotW, margin + (row + 0.5) * slotH);
}
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

// X-ray tone: S-curve with a lifted floor and a soft ceiling, so the specimen
// reads as translucent structure on black rather than hard black/white.
float xray(vec2 uv) {
  float l = dot(srcAt(uv), LUMA);
  float lo = mix(0.02, 0.30, uXContrast);
  float hi = 1.0 - 0.22 * uXContrast;
  l = smoothstep(lo, hi, l);
  return 0.035 + 0.93 * l;
}

void main() {
  vec2 pxl = vUV * uRes;

  // ASCII: every analysis sample snaps to its cell center so one glyph
  // carries one forensic value. uAscii also sets the pitch (fine → coarse).
  float cellPx = mix(7.0, 20.0, uAscii) * uScale;
  bool ascii = uAscii > 0.001;
  vec2 suv = ascii ? ((floor(pxl / cellPx) + 0.5) * cellPx) / uRes : vUV;

  // ── 1+2+3: x-ray base + Sobel edges + soft bloom ──
  vec2 o = (1.25 * uScale) / uRes;
  float g = xray(suv);
  float tl = xray(suv + vec2(-o.x, -o.y));
  float tc = xray(suv + vec2( 0.0, -o.y));
  float tr = xray(suv + vec2( o.x, -o.y));
  float ml = xray(suv + vec2(-o.x,  0.0));
  float mr = xray(suv + vec2( o.x,  0.0));
  float bl = xray(suv + vec2(-o.x,  o.y));
  float bc = xray(suv + vec2( 0.0,  o.y));
  float br = xray(suv + vec2( o.x,  o.y));
  float gx = -tl - 2.0 * ml - bl + tr + 2.0 * mr + br;
  float gy = -tl - 2.0 * tc - tr + bl + 2.0 * bc + br;
  g += sqrt(gx * gx + gy * gy) * uEdge * 0.9;

  vec2 ob = (3.0 * uScale) / uRes;
  float halo = (xray(suv + vec2(ob.x, 0.0)) + xray(suv - vec2(ob.x, 0.0)) +
                xray(suv + vec2(0.0, ob.y)) + xray(suv - vec2(0.0, ob.y))) * 0.25;
  g += smoothstep(0.55, 1.0, halo) * 0.28;

  // ── 4: spectral windows (travelling scan boxes) + self-drawing colour ──
  // The frame is partitioned into a grid of slots. When animated the windows do
  // not sit still: each one eases from its slot to another, holds there while it
  // reads that part of the specimen (colour wiping in on arrival), then moves on
  // — a sensor working its way across the frame. Static = one fixed layout.
  float t = uTime;
  // The still frame and the moving one are two different LAYOUTS here (a
  // parked, slot-filling window vs a smaller one hopping inside its slot), so
  // the intensity lerps between them rather than switching: amt 0 reproduces
  // the parked layout exactly, amt 1 the full patrol.
  float amt = clamp(uAnimated, 0.0, 1.0);
  int nReg = int(uRegions + 0.5);
  float mBest = 0.0;
  vec2  ctrBest = vec2(0.5);
  float tintBest = 0.0;
  float drawBest = 1.0;
  float curBest = 0.0;
  float gchBest = 0.0;
  float marks = 0.0;
  float lw = max(1.0, 1.2 * uScale);

  float margin = 0.05;
  int nGrid = max(nReg, 1);
  int cols = int(ceil(sqrt(float(nGrid))));
  int rows = (nGrid + cols - 1) / cols;
  float slotW = (1.0 - 2.0 * margin) / float(cols);
  float slotH = (1.0 - 2.0 * margin) / float(rows);

  for (int i = 0; i < 6; i++) {
    if (i >= nReg) break;
    float fi = float(i);
    float h1 = hash11(fi * 7.31 + uSeed * 13.73);
    float h2 = hash11(fi * 3.77 + uSeed * 7.19 + 11.0);
    float h3 = hash11(fi * 9.13 + uSeed * 5.41 + 29.0);
    float h4 = hash11(fi * 5.57 + uSeed * 3.91 + 47.0);
    float h5 = hash11(fi * 8.23 + uSeed * 11.27 + 71.0);

    // Each window OWNS one grid slot and never leaves it. That is what makes
    // non-overlap a guarantee rather than a hope: slots are disjoint, so no
    // timing, speed or seed can ever put two windows on top of each other.
    // (Letting windows trade slots was tried and cannot be made safe — two boxes
    // swapping cross in the middle, and even a one-slot-apart convoy around a
    // corner passes within half a slot, which at these box sizes is a collision.)
    vec2 slotC = slotCenter(fi, cols, margin, slotW, slotH);

    // Window half-size (normalized). Animated windows are drawn a little smaller
    // so there is real distance to travel inside the slot; a box that fills its
    // slot has nowhere to go.
    float fill = (0.34 + uSize * 0.54) * mix(1.0, 0.66, amt);
    vec2 halfN = 0.5 * vec2(slotW, slotH) * fill
               * vec2(0.82 + h2 * 0.30, 0.82 + h3 * 0.30);
    vec2 cap = 0.5 * vec2(slotW, slotH) * mix(0.92, 1.0, amt);
    halfN = min(halfN, cap);

    // Travel: continuous hops between random waypoints inside the slot — ease
    // out into the new spot, brief settle, then off again. room is measured from
    // the slot edge, so the box is inside its own slot at every instant.
    vec2 room = max(cap - halfN, vec2(0.0));
    float segSpd = 1.2 + uScanSpd * 3.4;   // hops per animSpeed cycle
    float ph = (t * segSpd + h5 * 3.31) * amt;
    float seg = floor(ph);
    float fseg = fract(ph);
    // The window no longer SLIDES to its next waypoint. It drops out, travels
    // while it is invisible, and tears back in at the new spot — a sensor
    // re-acquiring, not a box being dragged. So the whole move is compressed
    // into the first 12% of the segment, which is exactly the stretch the life
    // envelope below has faded out and the glitch is tearing.
    float hop = smoothstep(0.0, 1.0, clamp(fseg / 0.12, 0.0, 1.0));
    vec2 wpA = vec2(hash11(seg * 2.13 + fi * 19.7 + uSeed * 4.3),
                    hash11(seg * 5.71 + fi * 27.3 + uSeed * 8.9)) - 0.5;
    vec2 wpB = vec2(hash11((seg + 1.0) * 2.13 + fi * 19.7 + uSeed * 4.3),
                    hash11((seg + 1.0) * 5.71 + fi * 27.3 + uSeed * 8.9)) - 0.5;
    vec2 off = mix((vec2(h1, h4) - 0.5) * 2.0, mix(wpA, wpB, hop) * 2.0, amt);
    vec2 ctr = clamp(slotC + off * room, slotC - room, slotC + room);

    // MANUAL WINDOWS: exactly the rect uBox[i] says, at exactly the size the user
    // drew. Their travel is NOT solved here — it is solved on the CPU in
    // forensicsWindowRect() and already baked into uBox, so the editing overlay
    // can draw the window where it actually is. One walk, one answer, no drift
    // between what the shader paints and what the outline promises.
    if (uManual > 0.5) {
      ctr = uBox[i].xy;
      halfN = max(uBox[i].zw, vec2(0.002));
    }
    // BLINK + TEAR. Manual windows are positioned by the CPU walk, so their
    // life must be keyed to the CPU's clock (uWalkT) or the fade would run on a
    // different segment boundary than the hop it belongs to and windows would
    // wink out mid-scan. Auto windows use the shader's own phase.
    float phL = uManual > 0.5 ? (uWalkT * segSpd + h5 * 3.31) : ph;
    float segL = floor(phL);
    float fsegL = fract(phL);
    // Fade in fast, hold while it reads the specimen, drop out just before the
    // next hop. Lerped by amt so Intensity 0 is the parked, always-on layout.
    float envA = smoothstep(0.0, 0.14, fsegL) * (1.0 - smoothstep(0.88, 1.0, fsegL));
    float lifeA = mix(1.0, envA, amt);
    // Glitch burst over the fade-in only: slice tear + chroma split, gone by the
    // time the window settles.
    float gch = (1.0 - smoothstep(0.0, 0.20, fsegL)) * amt;
    // A window being dragged must stay solid and still under the cursor.
    lifeA = max(lifeA, uHold);
    gch *= 1.0 - uHold;

    // Rectangle SDF in device pixels (no rotation — keeps edges slot-aligned).
    vec2 hf = halfN * uRes;
    // Horizontal slice displacement: bands of the box slip sideways by a share
    // of its own half-width, so the tear reads the same on a small window as on
    // a big one. Quantised per band and per segment — a torn signal HOLDS an
    // offset, it does not wobble.
    float slice = floor(vUV.y * uRes.y / max(4.0, 7.0 * uScale));
    float tear = (hash11(slice * 1.73 + segL * 3.11 + fi * 17.3) - 0.5)
               * gch * 0.9 * hf.x;
    vec2 p = (vUV - ctr) * uRes - vec2(tear, 0.0);

    // No draw-in wipe for drifting boxes: they carry their colour as they hop.
    float drawA = 1.0, cur = 0.0;

    float soft = max(1.5, uSoft * min(uRes.x, uRes.y) * 0.05);
    vec2 q = abs(p) - hf;
    float d = max(q.x, q.y);
    // Dropped bands: gaps in the signal while it re-acquires.
    float band = step(hash11(slice * 5.19 + segL * 2.71 + fi * 9.7), 1.0 - 0.3 * gch);
    float m = (1.0 - smoothstep(-soft, soft, d)) * lifeA * band;
    if (m > mBest) {
      mBest = m;
      ctrBest = ctr;
      tintBest = floor(hash11(fi * 4.99 + uSeed * 17.0 + 5.0) * 3.0); // raw|thermal|ice
      drawBest = drawA;
      gchBest = gch;
      curBest = cur;
    }

    // Corner brackets hugging the window edge + plus-ticks just outside.
    vec2 aq = abs(p);
    float arm = min(hf.x, hf.y) * 0.34;
    float vA = step(abs(aq.x - hf.x), lw) * step(hf.y - arm, aq.y) * step(aq.y, hf.y + lw);
    float hA = step(abs(aq.y - hf.y), lw) * step(hf.x - arm, aq.x) * step(aq.x, hf.x + lw);
    marks = max(marks, max(vA, hA) * lifeA);
    vec2 dc = aq - hf - vec2(7.0 * uScale);
    float plus = max(step(abs(dc.x), lw) * step(abs(dc.y), 5.0 * uScale),
                     step(abs(dc.y), lw) * step(abs(dc.x), 5.0 * uScale));
    marks = max(marks, plus * 0.8 * lifeA);
  }

  // ── 5: chromatic analysis inside the winning window ──
  vec3 winCol = vec3(g);
  if (mBest > 0.001) {
    vec2 dir = vUV - ctrBest;
    dir = dot(dir, dir) > 1e-8 ? normalize(dir) : vec2(1.0, 0.0);
    // The chromatic fringe blows out during the tear — the RGB split IS the
    // glitch here, so it rides the same burst as the slice displacement.
    vec2 co = dir * (uChroma * 5.0 * uScale * (1.0 + 5.0 * gchBest)) / uRes;
    vec3 c = vec3(srcAt(suv + co).r, srcAt(suv).g, srcAt(suv - co).b);
    if (tintBest > 1.5) {        // ice — cold spectral scan
      c = vec3(pow(c.r, 3.0) * 0.45, pow(c.g, 1.35) * 0.8, pow(c.b, 0.5));
    } else if (tintBest > 0.5) { // thermal — hot signature
      c = vec3(pow(c.r, 0.5), pow(c.g, 1.6) * 0.62, pow(c.b, 3.2) * 0.4);
    }
    winCol = c * 1.08;
  }

  // Composite: the window's colour is revealed by its own draw-in (drawBest) over
  // the grey x-ray; the hot drawing front glows only inside the window.
  vec3 col = mix(vec3(g), winCol, mBest * drawBest);
  col += vec3(0.6, 0.95, 1.0) * curBest * mBest * 0.9;

  // The same frame WITHOUT the readings on it: bare x-ray grade, no scan
  // windows, no overlay, no crosses. This is the substrate the marks are drawn
  // on, and carrying it alongside is what lets Coverage stage them (see the
  // composite at the end of main() and covStages in coverage.ts).
  vec3 plate = vec3(g);

  // ── 6: ASCII conversion — glyph stamp carries the forensic value ──
  if (ascii) {
    float lum = dot(col, LUMA);
    vec2 f = fract(pxl / cellPx);
    ivec2 gc = ivec2(floor(f * vec2(6.0, 7.0))); // 5x5 glyph in a 6x7 cell
    float bit = 0.0;
    if (gc.x < 5 && gc.y > 0 && gc.y < 6) {
      int idx = int(clamp(lum, 0.0, 0.999) * 9.0);
      int b = (gc.y - 1) * 5 + (4 - gc.x);
      bit = float((GLYPHS[idx] >> uint(b)) & 1u);
    }
    col = min(col * 1.25, vec3(1.0)) * bit;
    plate = min(plate * 1.25, vec3(1.0)) * bit;   // same glyph, no readings
  }

  // ── 7: diagnostic overlay ──
  vec3 ink = vec3(0.93);
  col = mix(col, ink, marks * uOverlay);

  // Registration crosses inset in the four frame corners.
  {
    vec2 q = min(pxl, uRes - pxl);
    vec2 dc = q - vec2(20.0 * uScale);
    float plus = max(step(abs(dc.x), lw) * step(abs(dc.y), 6.0 * uScale),
                     step(abs(dc.y), lw) * step(abs(dc.x), 6.0 * uScale));
    col = mix(col, ink, plus * uOverlay * 0.7);
  }

  // Faint scanline texture — grade, so the plate takes it too.
  float scan = 1.0 - uOverlay * 0.05 * (0.5 + 0.5 * sin(pxl.y * 3.14159 / (2.0 * uScale)));
  col *= scan;
  plate *= scan;

  // ── 8: sensor noise, heavier in the shadows ──
  if (uNoise > 0.001) {
    // Sensor noise re-scatters at a rate set by the depth (a hash field has no
    // partial amplitude — see the same note in lofi.ts); at 0 the grain is the
    // still frame's fixed dust.
    float nt = floor(t * 24.0 * amt);
    float n = hash21(pxl + vec2(fract(nt * 0.7317) * 911.0, fract(nt * 0.4177) * 547.0));
    float lm = dot(col, LUMA);
    vec3 sensor = vec3((n - 0.5) * uNoise * mix(0.22, 0.07, clamp(lm * 1.8, 0.0, 1.0)));
    col += sensor;
    plate += sensor;
  }

  // Quiet lab-monitor vignette.
  vec2 vc = vUV - 0.5;
  float vig = 1.0 - 0.22 * smoothstep(0.12, 0.6, dot(vc, vc));
  col *= vig;
  plate *= vig;

  // Master mix against the untouched (tone-piped) source.
  // COVERAGE: in/out gate on the pixel (see coverage.ts) — full analysis inside
  // the covered region, untouched source outside. uIntensity stays the engine's
  // own look control; coverage no longer rides it as a global fade.
  //
  // Staged (covStages): the READINGS — spectral windows, diagnostic overlay,
  // registration crosses, the drawing front — are the marks and land first,
  // straight onto the photo, carried as the difference between the full frame
  // and the bare plate. The X-RAY GRADE itself (grey conversion, scanlines,
  // vignette) is the substrate and washes in behind them over the back half of
  // the slider. Gating both together turned the whole covered region grey
  // before a single reading was drawn.
  vec3 srcPix = srcAt(vUV);
  float sLum = dot(srcPix, LUMA);
  vec3 plateI = mix(srcPix, plate, uIntensity);
  vec3 colI = mix(srcPix, col, uIntensity);
  vec3 base = mix(srcPix, plateI, uCovSub);
  outColor = vec4(clamp(base + (colI - plateI) * srcCovGate(vUV, sLum), 0.0, 1.0), 1.0);
}`,E=new Float32Array(24);function I(e){let t=43758.5453123*Math.sin(127.1*e);return t-Math.floor(t)}let T=0,F=null,k=!1;function P(e,t,a){if(!e.animated)return t;let r=t.w/2,o=t.h/2,l=Math.min(1.6*r,Math.max(0,Math.min(t.x-r,1-r-t.x))),n=Math.min(1.6*o,Math.max(0,Math.min(t.y-o,1-o-t.y))),i=e.forensicsSeed??1,s=(e.forensicsScanSpeed??15)/100,u=I(8.23*a+11.27*i+71),c=T*(1.2+3.4*s)+3.31*u,h=Math.floor(c),f=Math.min(1,(c-h)/.12),d=f*f*(3-2*f),m=(e,t)=>I(e*t+a*(2.13===t?19.7:27.3)+i*(2.13===t?4.3:8.9))-.5,g=m(h,2.13),p=m(h,5.71),M=m(h+1,2.13),x=m(h+1,5.71);return{...t,x:t.x+(g+(M-g)*d)*2*l,y:t.y+(p+(x-p)*d)*2*n}}function D(e){let t=Math.max(.02,Math.min(1,e.w)),a=Math.max(.02,Math.min(1,e.h));return{w:t,h:a,x:Math.max(t/2,Math.min(1-t/2,e.x)),y:Math.max(a/2,Math.min(1-a/2,e.y))}}let L=["uSrc","uRes","uTime","uAnimated","uScale","uContrast","uBright","uInvert","uXContrast","uEdge","uNoise","uRegions","uShapeKind","uSize","uSoft","uSeed","uScanSpd","uChroma","uWalkT","uHold","uManual","uBox[0]","uOverlay","uAscii","uIntensity","uCovC","uCovP","uCovT","uCovSub"],_=!1,B=null,U=null,O=null,G=null,z=null,$={};function N(e,t,a){let r=e.createShader(t);return(e.shaderSource(r,a),e.compileShader(r),e.getShaderParameter(r,e.COMPILE_STATUS))?r:(console.error("forensics shader:",e.getShaderInfoLog(r)),null)}let X="forensics";function q(){(0,S.releaseContext)(U),(0,S.forgetGL)(X),_=!1,B=null,U=null,O=null,G=null,z=null,$={}}let W={rect:0,circle:1,mixed:2};e.s(["MAX_FORENSICS_BOXES",0,6,"clampForensicsBox",0,D,"forensicsWindowRect",0,P,"holdForensicsWalk",0,function(e){k=e},"renderForensics",0,function(e,r,o,l,n,i=1){if(!e.source)return;if(!function(){if(_)return!1;if(U&&!U.isContextLost())return(0,S.touchGL)(X,q),!0;U&&q();try{(B=document.createElement("canvas")).addEventListener("webglcontextlost",e=>{e.preventDefault(),q()}),(0,S.touchGL)(X,q);let e=B.getContext("webgl2",{alpha:!1,antialias:!1,depth:!1,stencil:!1,premultipliedAlpha:!1});if(!e)return _=!0,!1;let t=N(e,e.VERTEX_SHADER,R),a=N(e,e.FRAGMENT_SHADER,C);if(!t||!a)return _=!0,!1;let r=e.createProgram();if(e.attachShader(r,t),e.attachShader(r,a),e.linkProgram(r),!e.getProgramParameter(r,e.LINK_STATUS))return console.error("forensics link:",e.getProgramInfoLog(r)),_=!0,!1;for(let t of($={},L))$[t]=e.getUniformLocation(r,t);let o=e.createVertexArray();e.bindVertexArray(o);let l=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,l),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0);let n=e.createTexture();return e.bindTexture(e.TEXTURE_2D,n),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),G=n,z=r,U=e,O=o,!0}catch(e){return console.error("forensics init:",e),_=!0,!1}}())return void r.drawImage((0,t.effectFrame)(e),0,0,o,l);let s=U;(B.width!==o||B.height!==l)&&(B.width=o,B.height=l),s.activeTexture(s.TEXTURE0),s.bindTexture(s.TEXTURE_2D,G),s.pixelStorei(s.UNPACK_FLIP_Y_WEBGL,!0);try{(0,A.uploadSourceTex)(s,G,e,(0,t.effectFrame)(e))}catch{return}let u=259*(e.contrast+255)/(255*(259-e.contrast)),c=!!e.animated&&null!=n,f=c?n/Math.max(300,e.animSpeed||3e3):0;s.bindVertexArray(O),s.bindFramebuffer(s.FRAMEBUFFER,null),s.viewport(0,0,o,l),s.useProgram(z),s.uniform1i($.uSrc,0),s.uniform2f($.uRes,o,l),s.uniform1f($.uTime,f),s.uniform1f($.uAnimated,(0,h.animAmount)(e,n)),s.uniform1f($.uScale,i),s.uniform1f($.uContrast,u),s.uniform1f($.uBright,e.brightness/100),s.uniform1f($.uInvert,+!!e.invert),s.uniform1f($.uXContrast,(e.forensicsContrast??60)/100),s.uniform1f($.uEdge,(e.forensicsEdge??45)/100),s.uniform1f($.uNoise,(e.forensicsNoise??20)/100);let d=!!e.forensicsManual,m=d?(e.forensicsBoxes??[]).slice(0,6):[];if(s.uniform1f($.uManual,+!!d),d){var g;null==(g=c?f:null)?F=null:(null==F||k||(T+=g-F),F=g);for(let t=0;t<6;t++){let a=m[t],r=a?P(e,a,t):void 0;E[4*t]=r?r.x:.5,E[4*t+1]=r?1-r.y:.5,E[4*t+2]=r?r.w/2:0,E[4*t+3]=r?r.h/2:0}s.uniform4fv($["uBox[0]"],E)}s.uniform1f($.uWalkT,d?T:f),s.uniform1f($.uHold,d&&k?1:0),s.uniform1f($.uRegions,d?m.length:e.forensicsRegions??2),s.uniform1f($.uShapeKind,W[e.forensicsShape??"mixed"]??2),s.uniform1f($.uSize,(e.forensicsSize??45)/100),s.uniform1f($.uSoft,(e.forensicsSoftness??12)/100),s.uniform1f($.uSeed,e.forensicsSeed??1),s.uniform1f($.uScanSpd,(e.forensicsScanSpeed??15)/100),s.uniform1f($.uChroma,(e.forensicsChroma??35)/100),s.uniform1f($.uOverlay,(e.forensicsOverlay??55)/100),s.uniform1f($.uAscii,(e.forensicsAscii??0)/100),s.uniform1f($.uIntensity,(e.forensicsIntensity??100)/100);{let t=(0,a.covStagedGLUniforms)(e,o,l,!0);s.uniform2f($.uCovC,t.c[0],t.c[1]),s.uniform4f($.uCovP,t.p[0],t.p[1],t.p[2],t.p[3]),s.uniform1f($.uCovT,t.t),s.uniform1f($.uCovSub,t.sub)}s.drawArrays(s.TRIANGLES,0,3),r.drawImage(B,0,0)},"resizeForensicsBoxes",0,function(e,t,a=45){let r=Math.max(0,Math.min(6,Math.round(t))),o=e.slice(0,r);if(o.length>=r)return o;let l=Math.ceil(Math.sqrt(Math.max(r,1))),n=Math.ceil(Math.max(r,1)/l),i=.9/l,s=.9/n,u=.34+a/100*.54;for(let e=o.length;e<r;e++){let t=Math.floor(e/l),a=e-t*l;o.push(D({x:.05+(a+.5)*i,y:.05+(t+.5)*s,w:i*u,h:s*u}))}return o}],11339)}],
[[15267], t=>{"use strict";function e(t,e){try{let l=new URLSearchParams(window.location.search).get(t);if(null!==l)return"1"===l;return"1"===window.localStorage.getItem(e)}catch{return!1}}let l=e("perf","amPerf"),r=e("gpu2d","amGpu2d"),a=new Map,n=[],o=0,i=null;l&&(window.__perf=()=>n.map(t=>({...t}))),t.s(["gpu2dOn",0,r,"perfEnd",0,function(t,e){var h;let f;if(!l)return;let s=performance.now(),u=s-e,d=a.get(t);d||(d={n:0,total:0,max:0},a.set(t,d)),d.n++,d.total+=u,u>d.max&&(d.max=u),o||(o=s),s-o>=1e3&&(f=((h=s)-o)/1e3,n=[...a.entries()].map(([t,e])=>({stage:t,avgMs:e.total/e.n,maxMs:e.max,perSec:e.n/f})).sort((t,e)=>t.stage.localeCompare(e.stage)),a=new Map,o=h,function(){if("u"<typeof document)return;i||((i=document.createElement("div")).style.cssText="position:fixed;left:8px;bottom:8px;z-index:99999;pointer-events:none;font:11px/1.4 ui-monospace,monospace;background:rgba(0,0,0,.78);color:#9f9;padding:6px 8px;border-radius:4px;white-space:pre",document.body.appendChild(i));let t=`stage              avg ms   max ms   /s${r?"   [gpu2d]":""}`;i.textContent=[t,...n.map(t=>`${t.stage.padEnd(17)}${t.avgMs.toFixed(2).padStart(7)}${t.maxMs.toFixed(2).padStart(9)}${t.perSec.toFixed(0).padStart(5)}`)].join("\n")}())},"perfStart",0,function(){return l?performance.now():0}])}],
[[22754], e=>{"use strict";var t=e.i(88884),a=e.i(97219),o=e.i(24092),r=e.i(93344);let i=`#version 300 es
precision mediump float;

uniform vec2 u_resolution;
uniform float u_pixelRatio;
uniform float u_rotation;

uniform vec4 u_colorBack;
uniform vec4 u_colorShadow;
uniform vec4 u_colorHighlight;

uniform sampler2D u_image;
uniform float u_imageAspectRatio;

uniform float u_size;
uniform float u_shadows;
uniform float u_angle;
uniform float u_stretch;
uniform float u_shape;
uniform float u_distortion;
uniform float u_highlights;
uniform float u_distortionShape;
uniform float u_shift;
uniform float u_blur;
uniform float u_edges;
uniform float u_marginLeft;
uniform float u_marginRight;
uniform float u_marginTop;
uniform float u_marginBottom;
uniform float u_grainMixer;
uniform float u_grainOverlay;

in vec2 v_imageUV;

out vec4 fragColor;

${r.declarePI}
${r.rotation2}
${r.proceduralHash21}

float valueNoise(vec2 st) {
  vec2 i = floor(st);
  vec2 f = fract(st);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  vec2 u = f * f * (3.0 - 2.0 * f);
  float x1 = mix(a, b, u.x);
  float x2 = mix(c, d, u.x);
  return mix(x1, x2, u.y);
}

float getUvFrame(vec2 uv, float softness) {
  float aax = 2. * fwidth(uv.x);
  float aay = 2. * fwidth(uv.y);
  float left   = smoothstep(0., aax + softness, uv.x);
  float right  = 1. - smoothstep(1. - softness - aax, 1., uv.x);
  float bottom = smoothstep(0., aay + softness, uv.y);
  float top    = 1. - smoothstep(1. - softness - aay, 1., uv.y);
  return left * right * bottom * top;
}

const int MAX_RADIUS = 50;
vec4 samplePremultiplied(sampler2D tex, vec2 uv) {
  vec4 c = texture(tex, uv);
  c.rgb *= c.a;
  return c;
}
vec4 getBlur(sampler2D tex, vec2 uv, vec2 texelSize, vec2 dir, float sigma) {
  if (sigma <= .5) return texture(tex, uv);
  int radius = int(min(float(MAX_RADIUS), ceil(3.0 * sigma)));

  float twoSigma2 = 2.0 * sigma * sigma;
  float gaussianNorm = 1.0 / sqrt(TWO_PI * sigma * sigma);

  vec4 sum = samplePremultiplied(tex, uv) * gaussianNorm;
  float weightSum = gaussianNorm;

  for (int i = 1; i <= MAX_RADIUS; i++) {
    if (i > radius) break;

    float x = float(i);
    float w = exp(-(x * x) / twoSigma2) * gaussianNorm;

    vec2 offset = dir * texelSize * x;
    vec4 s1 = samplePremultiplied(tex, uv + offset);
    vec4 s2 = samplePremultiplied(tex, uv - offset);

    sum += (s1 + s2) * w;
    weightSum += 2.0 * w;
  }

  vec4 result = sum / weightSum;
  if (result.a > 0.) {
    result.rgb /= result.a;
  }

  return result;
}

vec2 rotateAspect(vec2 p, float a, float aspect) {
  p.x *= aspect;
  p = rotate(p, a);
  p.x /= aspect;
  return p;
}

float smoothFract(float x) {
  float f = fract(x);
  float w = fwidth(x);

  float edge = abs(f - 0.5) - 0.5;
  float band = smoothstep(-w, w, edge);

  return mix(f, 1.0 - f, band);
}

void main() {

  float patternRotation = -u_angle * PI / 180.;
  float patternSize = mix(200., 5., u_size);

  vec2 uv = v_imageUV;

  vec2 uvMask = gl_FragCoord.xy / u_resolution.xy;
  vec2 sw = vec2(.005);
  vec4 margins = vec4(u_marginLeft, u_marginTop, u_marginRight, u_marginBottom);
  float mask =
  smoothstep(margins[0], margins[0] + sw.x, uvMask.x + sw.x) *
  smoothstep(margins[2], margins[2] + sw.x, 1.0 - uvMask.x + sw.x) *
  smoothstep(margins[1], margins[1] + sw.y, uvMask.y + sw.y) *
  smoothstep(margins[3], margins[3] + sw.y, 1.0 - uvMask.y + sw.y);
  float maskOuter =
  smoothstep(margins[0] - sw.x, margins[0], uvMask.x + sw.x) *
  smoothstep(margins[2] - sw.x, margins[2], 1.0 - uvMask.x + sw.x) *
  smoothstep(margins[1] - sw.y, margins[1], uvMask.y + sw.y) *
  smoothstep(margins[3] - sw.y, margins[3], 1.0 - uvMask.y + sw.y);
  float maskStroke = maskOuter - mask;
  float maskInner =
  smoothstep(margins[0] - 2. * sw.x, margins[0], uvMask.x) *
  smoothstep(margins[2] - 2. * sw.x, margins[2], 1.0 - uvMask.x) *
  smoothstep(margins[1] - 2. * sw.y, margins[1], uvMask.y) *
  smoothstep(margins[3] - 2. * sw.y, margins[3], 1.0 - uvMask.y);
  float maskStrokeInner = maskInner - mask;

  uv -= .5;
  uv *= patternSize;
  uv = rotateAspect(uv, patternRotation, u_imageAspectRatio);

  float curve = 0.;
  float patternY = uv.y / u_imageAspectRatio;
  if (u_shape > 4.5) {
    // pattern
    curve = .5 + .5 * sin(.5 * PI * uv.x) * cos(.5 * PI * patternY);
  } else if (u_shape > 3.5) {
    // zigzag
    curve = 10. * abs(fract(.1 * patternY) - .5);
  } else if (u_shape > 2.5) {
    // wave
    curve = 4. * sin(.23 * patternY);
  } else if (u_shape > 1.5) {
    // lines irregular
    curve = .5 + .5 * sin(.5 * uv.x) * sin(1.7 * uv.x);
  } else {
    // lines
  }

  vec2 UvToFract = uv + curve;
  vec2 fractOrigUV = fract(uv);
  vec2 floorOrigUV = floor(uv);

  float x = smoothFract(UvToFract.x);
  float xNonSmooth = fract(UvToFract.x) + .0001;

  float highlightsWidth = 2. * max(.001, fwidth(UvToFract.x));
  highlightsWidth += 2. * maskStrokeInner;
  float highlights = smoothstep(0., highlightsWidth, xNonSmooth);
  highlights *= smoothstep(1., 1. - highlightsWidth, xNonSmooth);
  highlights = 1. - highlights;
  highlights *= u_highlights;
  highlights = clamp(highlights, 0., 1.);
  highlights *= mask;

  float shadows = pow(x, 1.3);
  float distortion = 0.;
  float fadeX = 1.;
  float frameFade = 0.;

  float aa = fwidth(xNonSmooth);
  aa = max(aa, fwidth(uv.x));
  aa = max(aa, fwidth(UvToFract.x));
  aa = max(aa, .0001);

  if (u_distortionShape == 1.) {
    distortion = -pow(1.5 * x, 3.);
    distortion += (.5 - u_shift);

    frameFade = pow(1.5 * x, 3.);
    aa = max(.2, aa);
    aa += mix(.2, 0., u_size);
    fadeX = smoothstep(0., aa, xNonSmooth) * smoothstep(1., 1. - aa, xNonSmooth);
    distortion = mix(.5, distortion, fadeX);
  } else if (u_distortionShape == 2.) {
    distortion = 2. * pow(x, 2.);
    distortion -= (.5 + u_shift);

    frameFade = pow(abs(x - .5), 4.);
    aa = max(.2, aa);
    aa += mix(.2, 0., u_size);
    fadeX = smoothstep(0., aa, xNonSmooth) * smoothstep(1., 1. - aa, xNonSmooth);
    distortion = mix(.5, distortion, fadeX);
    frameFade = mix(1., frameFade, .5 * fadeX);
  } else if (u_distortionShape == 3.) {
    distortion = pow(2. * (xNonSmooth - .5), 6.);
    distortion -= .25;
    distortion -= u_shift;

    frameFade = 1. - 2. * pow(abs(x - .4), 2.);
    aa = .15;
    aa += mix(.1, 0., u_size);
    fadeX = smoothstep(0., aa, xNonSmooth) * smoothstep(1., 1. - aa, xNonSmooth);
    frameFade = mix(1., frameFade, fadeX);

  } else if (u_distortionShape == 4.) {
    x = xNonSmooth;
    distortion = sin((x + .25) * TWO_PI);
    shadows = .5 + .5 * asin(distortion) / (.5 * PI);
    distortion *= .5;
    distortion -= u_shift;
    frameFade = .5 + .5 * sin(x * TWO_PI);
  } else if (u_distortionShape == 5.) {
    distortion -= pow(abs(x), .2) * x;
    distortion += .33;
    distortion -= 3. * u_shift;
    distortion *= .33;

    frameFade = .3 * (smoothstep(.0, 1., x));
    shadows = pow(x, 2.5);

    aa = max(.1, aa);
    aa += mix(.1, 0., u_size);
    fadeX = smoothstep(0., aa, xNonSmooth) * smoothstep(1., 1. - aa, xNonSmooth);
    distortion *= fadeX;
  }

  vec2 dudx = dFdx(v_imageUV);
  vec2 dudy = dFdy(v_imageUV);
  vec2 grainUV = v_imageUV - .5;
  grainUV *= (.8 / vec2(length(dudx), length(dudy)));
  grainUV += .5;
  float grain = valueNoise(grainUV);
  grain = smoothstep(.4, .7, grain);
  grain *= u_grainMixer;
  distortion = mix(distortion, 0., grain);

  shadows = min(shadows, 1.);
  shadows += maskStrokeInner;
  shadows *= mask;
  shadows = min(shadows, 1.);
  shadows *= pow(u_shadows, 2.);
  shadows = clamp(shadows, 0., 1.);

  distortion *= 3. * u_distortion;
  frameFade *= u_distortion;

  fractOrigUV.x += distortion;
  floorOrigUV = rotateAspect(floorOrigUV, -patternRotation, u_imageAspectRatio);
  fractOrigUV = rotateAspect(fractOrigUV, -patternRotation, u_imageAspectRatio);

  uv = (floorOrigUV + fractOrigUV) / patternSize;
  uv += pow(maskStroke, 4.);

  uv += vec2(.5);

  uv = mix(v_imageUV, uv, smoothstep(0., .7, mask));
  float blur = mix(0., 50., u_blur);
  blur = mix(0., blur, smoothstep(.5, 1., mask));

  float edgeDistortion = mix(.0, .04, u_edges);
  edgeDistortion += .06 * frameFade * u_edges;
  edgeDistortion *= mask;
  float frame = getUvFrame(uv, edgeDistortion);

  float stretch = 1. - smoothstep(0., .5, xNonSmooth) * smoothstep(1., 1. - .5, xNonSmooth);
  stretch = pow(stretch, 2.);
  stretch *= mask;
  stretch *= getUvFrame(uv, .1 + .05 * mask * frameFade);
  uv.y = mix(uv.y, .5, u_stretch * stretch);

  vec4 image = getBlur(u_image, uv, 1. / u_resolution / u_pixelRatio, vec2(0., 1.), blur);
  image.rgb *= image.a;
  vec4 backColor = u_colorBack;
  backColor.rgb *= backColor.a;
  vec4 highlightColor = u_colorHighlight;
  highlightColor.rgb *= highlightColor.a;
  vec4 shadowColor = u_colorShadow;

  vec3 color = highlightColor.rgb * highlights;
  float opacity = highlightColor.a * highlights;

  shadows = mix(shadows * shadowColor.a, 0., highlights);
  color = mix(color, shadowColor.rgb * shadowColor.a, .5 * shadows);
  color += .5 * pow(shadows, .5) * shadowColor.rgb;
  opacity += shadows;
  color = clamp(color, vec3(0.), vec3(1.));
  opacity = clamp(opacity, 0., 1.);

  color += image.rgb * (1. - opacity) * frame;
  opacity += image.a * (1. - opacity) * frame;

  color += backColor.rgb * (1. - opacity);
  opacity += backColor.a * (1. - opacity);

  float grainOverlay = valueNoise(rotate(grainUV, 1.) + vec2(3.));
  grainOverlay = mix(grainOverlay, valueNoise(rotate(grainUV, 2.) + vec2(-1.)), .5);
  grainOverlay = pow(grainOverlay, 1.3);

  float grainOverlayV = grainOverlay * 2. - 1.;
  vec3 grainOverlayColor = vec3(step(0., grainOverlayV));
  float grainOverlayStrength = u_grainOverlay * abs(grainOverlayV);
  grainOverlayStrength = pow(grainOverlayStrength, .8);
  grainOverlayStrength *= mask;
  color = mix(color, grainOverlayColor, .35 * grainOverlayStrength);

  opacity += .5 * grainOverlayStrength;
  opacity = clamp(opacity, 0., 1.);

  fragColor = vec4(color, opacity);
}
`;var n=e.i(65443);let s=`#version 300 es
precision mediump float;

layout(location = 0) in vec4 a_position;

uniform vec2 u_resolution;
uniform float u_pixelRatio;
uniform float u_imageAspectRatio;
uniform float u_originX;
uniform float u_originY;
uniform float u_worldWidth;
uniform float u_worldHeight;
uniform float u_fit;
uniform float u_scale;
uniform float u_rotation;
uniform float u_offsetX;
uniform float u_offsetY;

out vec2 v_imageUV;

void main() {
  gl_Position = a_position;

  vec2 uv = gl_Position.xy * .5;
  vec2 boxOrigin = vec2(.5 - u_originX, u_originY - .5);
  vec2 givenBoxSize = vec2(u_worldWidth, u_worldHeight);
  givenBoxSize = max(givenBoxSize, vec2(1.)) * u_pixelRatio;
  float r = u_rotation * 3.14159265358979323846 / 180.;
  mat2 graphicRotation = mat2(cos(r), sin(r), -sin(r), cos(r));
  vec2 graphicOffset = vec2(-u_offsetX, u_offsetY);

  vec2 imageBoxSize;
  if (u_fit == 1.) { // contain
    imageBoxSize.x = min(u_resolution.x / u_imageAspectRatio, u_resolution.y) * u_imageAspectRatio;
  } else if (u_fit == 2.) { // cover
    imageBoxSize.x = max(u_resolution.x / u_imageAspectRatio, u_resolution.y) * u_imageAspectRatio;
  } else {
    imageBoxSize.x = min(10.0, 10.0 / u_imageAspectRatio * u_imageAspectRatio);
  }
  imageBoxSize.y = imageBoxSize.x / u_imageAspectRatio;
  vec2 imageBoxScale = u_resolution.xy / imageBoxSize;

  v_imageUV = uv;
  v_imageUV *= imageBoxScale;
  v_imageUV += boxOrigin * (imageBoxScale - 1.);
  v_imageUV += graphicOffset;
  v_imageUV /= u_scale;
  v_imageUV.x *= u_imageAspectRatio;
  v_imageUV = graphicRotation * v_imageUV;
  v_imageUV.x /= u_imageAspectRatio;

  v_imageUV += .5;
  v_imageUV.y = 1. - v_imageUV.y;
}`,l=["u_resolution","u_pixelRatio","u_imageAspectRatio","u_originX","u_originY","u_worldWidth","u_worldHeight","u_fit","u_scale","u_rotation","u_offsetX","u_offsetY","u_image","u_colorBack","u_colorShadow","u_colorHighlight","u_size","u_shadows","u_angle","u_stretch","u_shape","u_distortion","u_highlights","u_distortionShape","u_shift","u_blur","u_edges","u_marginLeft","u_marginRight","u_marginTop","u_marginBottom","u_grainMixer","u_grainOverlay"],c=null,u=null,h=null,f=null,d=null,m=!1,p={},g="paperfluted";function v(e,t,a){let o=e.createShader(t);return(e.shaderSource(o,a),e.compileShader(o),e.getShaderParameter(o,e.COMPILE_STATUS))?o:(console.error("paperFluted shader:",e.getShaderInfoLog(o)),null)}function x(){(0,a.releaseContext)(u),(0,a.forgetGL)(g),m=!1,c=null,u=null,h=null,(0,o.forgetSourceTex)(f),f=null,d=null}let b=(e,t,a)=>{let o=e[t];return"number"==typeof o?o:a},w={lines:1,linesIrregular:2,wave:3,zigzag:4,pattern:5},y={prism:1,lens:2,contour:3,cascade:4,flat:5};e.s(["renderPaperFluted",0,function(e,r,T,A,E,R=1){if(!e.source)return;if(!function(){if(m)return!1;if(u&&!u.isContextLost())return(0,a.touchGL)(g,x),!0;if(u&&x(),"u"<typeof document)return!1;try{(c=document.createElement("canvas")).addEventListener("webglcontextlost",e=>{e.preventDefault(),x()}),(0,a.touchGL)(g,x);let e=c.getContext("webgl2",{alpha:!0,depth:!1,stencil:!1,premultipliedAlpha:!1});if(!e)return m=!0,!1;let t=v(e,e.VERTEX_SHADER,s),o=v(e,e.FRAGMENT_SHADER,i);if(!t||!o)return m=!0,!1;let r=e.createProgram();if(e.attachShader(r,t),e.attachShader(r,o),e.linkProgram(r),!e.getProgramParameter(r,e.LINK_STATUS))return console.error("paperFluted link:",e.getProgramInfoLog(r)),m=!0,!1;for(let t of l)p[t]=e.getUniformLocation(r,t);let n=e.createVertexArray();e.bindVertexArray(n);let b=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,b),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0);let w=e.createTexture();return e.bindTexture(e.TEXTURE_2D,w),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),f=w,d=r,u=e,h=n,!0}catch(e){return console.error("paperFluted init:",e),m=!0,!1}}())return void r.drawImage((0,t.effectFrame)(e),0,0,T,A);let S=u;(c.width!==T||c.height!==A)&&(c.width=T,c.height=A),S.activeTexture(S.TEXTURE0),S.bindTexture(S.TEXTURE_2D,f),S.pixelStorei(S.UNPACK_FLIP_Y_WEBGL,!1);try{(0,o.uploadSourceTex)(S,f,e,(0,t.effectFrame)(e))}catch{return}S.viewport(0,0,T,A),S.useProgram(d),S.bindVertexArray(h),S.clearColor(0,0,0,0),S.clear(S.COLOR_BUFFER_BIT);let _=T/A;S.uniform2f(p.u_resolution,T,A),S.uniform1f(p.u_pixelRatio,1),S.uniform1f(p.u_imageAspectRatio,_),S.uniform1f(p.u_originX,.5),S.uniform1f(p.u_originY,.5),S.uniform1f(p.u_worldWidth,0),S.uniform1f(p.u_worldHeight,0),S.uniform1f(p.u_fit,2),S.uniform1f(p.u_scale,1),S.uniform1f(p.u_rotation,0),S.uniform1f(p.u_offsetX,0),S.uniform1f(p.u_offsetY,0);let C=function(e,t){let a=b(e,"fgShift",0),o=b(e,"fgDistortion",.5),r=b(e,"fgHighlights",.1),i=(0,n.animAmount)(e,t);if(i<=0)return{shift:a,dist:o,hl:r};let s=t/(2*Math.max(300,e.animSpeed||3e3)),l=s-Math.floor(s),c=l+.25,u=1-Math.abs(2*(c-Math.floor(c))-1),h=u*u*u*(u*(6*u-15)+10)*2-1,f=Math.min(1,.016*(200-195*b(e,"fgSize",.5))/(3*Math.max(o,.25))),d=Math.pow(.5+.5*Math.cos(2*Math.PI*(l-.28)),6);return{shift:a+i*f*h,dist:o*(1+.12*i*h*h),hl:Math.min(1,Math.max(0,r*(1+.9*i*d)+.04*i*d))}}(e,E);S.uniform1i(p.u_image,0),S.uniform4f(p.u_colorBack,0,0,0,0),S.uniform4f(p.u_colorShadow,0,0,0,1),S.uniform4f(p.u_colorHighlight,1,1,1,1),S.uniform1f(p.u_size,b(e,"fgSize",.5)),S.uniform1f(p.u_shadows,b(e,"fgShadows",.25)),S.uniform1f(p.u_angle,b(e,"fgAngle",0)),S.uniform1f(p.u_stretch,b(e,"fgStretch",0)),S.uniform1f(p.u_shape,w[e.fgShape]??1),S.uniform1f(p.u_distortion,C.dist),S.uniform1f(p.u_highlights,C.hl),S.uniform1f(p.u_distortionShape,y[e.fgDistShape]??1),S.uniform1f(p.u_shift,C.shift),S.uniform1f(p.u_blur,b(e,"fgBlur",0)),S.uniform1f(p.u_edges,b(e,"fgEdges",.25));let k=b(e,"fgMargin",0);S.uniform1f(p.u_marginLeft,k),S.uniform1f(p.u_marginRight,k),S.uniform1f(p.u_marginTop,k),S.uniform1f(p.u_marginBottom,k),S.uniform1f(p.u_grainMixer,b(e,"fgGrainMixer",0)),S.uniform1f(p.u_grainOverlay,b(e,"fgGrainOverlay",0)),S.drawArrays(S.TRIANGLES,0,3),r.drawImage(c,0,0,T,A)}],22754)}],
[[69160,24092], e=>{"use strict";function t(e){let t=e.coverage??100;return t<=0?0:t>=100?1:t/100}function a(e,t,r,o,l=1024){let n=new Uint32Array(l);for(let a=0;a<t;a++){let t=e[a]*l|0;t>=l?t=l-1:t<0&&(t=0),n[t]++}let i=r*t,s=1/o,u=e=>{let t=0;for(let a=0;a<l;a++){let r=n[a];if(!r)continue;let i=((a+.5)/l-e+o)*s;t+=r*(i=i<0?0:i>1?1:i)*i*(3-2*i)}return t},c=-o,h=1+o;for(let e=0;e<24;e++){let e=(c+h)*.5;u(e)>i?c=e:h=e}return(c+h)*.5}let r=null,o=null;function l(e,t,a){let l=t*a;(!o||o.length<l)&&(o=new Float32Array(l));let n=o,i=Math.min(1,48/Math.max(t,a)),s=Math.max(2,Math.round(t*i)),u=Math.max(2,Math.round(a*i)),c=s*u;(!r||r.length<c)&&(r=new Float32Array(c));let h=r;h.fill(0,0,c);for(let r=0;r<a;r++){let o=r*u/a|0;for(let a=0;a<t;a++){let l=o*s+(a*s/t|0),n=e[r*t+a];n>h[l]&&(h[l]=n)}}let f=1/Math.hypot(s,u),d=f*Math.SQRT2;for(let e=0;e<u;e++){let t=e*s,a=t-s;for(let r=0;r<s;r++){let o=h[t+r];r>0&&h[t+r-1]-f>o&&(o=h[t+r-1]-f),e>0&&(h[a+r]-f>o&&(o=h[a+r]-f),r>0&&h[a+r-1]-d>o&&(o=h[a+r-1]-d),r+1<s&&h[a+r+1]-d>o&&(o=h[a+r+1]-d)),h[t+r]=o}}for(let e=u-1;e>=0;e--){let t=e*s,a=t+s;for(let r=s-1;r>=0;r--){let o=h[t+r];r+1<s&&h[t+r+1]-f>o&&(o=h[t+r+1]-f),e+1<u&&(h[a+r]-f>o&&(o=h[a+r]-f),r+1<s&&h[a+r+1]-d>o&&(o=h[a+r+1]-d),r>0&&h[a+r-1]-d>o&&(o=h[a+r-1]-d)),h[t+r]=o}}let m=1/0,g=-1/0;for(let e=0;e<c;e++){let t=h[e];t<m&&(m=t),t>g&&(g=t)}let p=g>m?1/(g-m):0;for(let e=0;e<c;e++)h[e]-=m;for(let e=0;e<a;e++){let r=(e+.5)*u/a-.5,o=0|(r=r<0?0:r>u-1?u-1:r),l=o+1<u?o+1:u-1,i=r-o,c=o*s,f=l*s;for(let a=0;a<t;a++){let r=(a+.5)*s/t-.5,o=0|(r=r<0?0:r>s-1?s-1:r),l=o+1<s?o+1:s-1,u=r-o,d=h[c+o]+(h[c+l]-h[c+o])*u,m=h[f+o]+(h[f+l]-h[f+o])*u;n[e*t+a]=(d+(m-d)*i)*p}}return n}function n(e,t){let a=43758.5453*Math.sin(127.1*e+311.7*t);return a-Math.floor(a)}function i(e,t){let a=Math.floor(e),r=Math.floor(t),o=e-a,l=t-r;o=o*o*(3-2*o),l=l*l*(3-2*l);let i=n(a,r),s=n(a+1,r),u=n(a,r+1);return i+(s-i)*o+(u+(n(a+1,r+1)-u)*o-(i+(s-i)*o))*l}function s(e,t,a){let r=(e-t+a)/a;return(r=r<0?0:r>1?1:r)*r*(3-2*r)}let u=`
uniform vec2  uCovC;   // ranking-field centroid, uv
uniform vec4  uCovP;   // aspect, invMaxD, lo, span
uniform float uCovT;   // solved coverage threshold; < -1 = full coverage
uniform float uCovSub; // substrate stage, 0..1 (staged engines only)
float covRank(vec2 uv, float lum) {
  float prox = 1.0 - length((uv - uCovC) * vec2(uCovP.x, 1.0)) * uCovP.y;
  return (lum * 0.6 + prox * 0.4 - uCovP.z) * uCovP.w;
}
float covGateAt(float f, float t) {
  if (t < -1.0) return 1.0;
  float g = clamp((f - t) * 25.0 + 1.0, 0.0, 1.0);
  return g * g * (3.0 - 2.0 * g);
}
float srcCovGate(vec2 uv, float lum) { return covGateAt(covRank(uv, lum), uCovT); }`,c=`
uniform sampler2D uCovField; // solved ranking field, R8, oriented like vUV
uniform float uCovT;         // solved coverage threshold; < -1 = full coverage
uniform float uCovSub;       // substrate stage, 0..1 (staged engines only)
float covGateAt(float f, float t) {
  if (t < -1.0) return 1.0;
  float g = clamp((f - t) * 25.0 + 1.0, 0.0, 1.0);
  return g * g * (3.0 - 2.0 * g);
}
float srcCovGate(vec2 uv) { return covGateAt(texture(uCovField, uv).r, uCovT); }`,h=null;function f(e){return{marks:2*e>1?1:2*e,sub:2*e-1<0?0:2*e-1}}let d=null,m=null,g=null;function p(e,t,r,o,n="prox"){let u,c=e._bgFrameSource||e.source;if(!c||r<=0||o<=0)return null;let h=128/Math.max(r,o),f=Math.max(2,Math.round(r*h)),M=Math.max(2,Math.round(o*h));if(d||(m=(d=document.createElement("canvas")).getContext("2d",{willReadFrequently:!0})),!m)return null;(d.width!==f||d.height!==M)&&(d.width=f,d.height=M),m.clearRect(0,0,f,M);try{m.drawImage(c,0,0,f,M),u=m.getImageData(0,0,f,M).data}catch{return null}let x=f*M;(!g||g.length<x)&&(g=new Float32Array(x));let v=g,w=e.contrast||0,b=259*(w+255)/(255*(259-w)),y=e.brightness/100*255,S=e.invert,A=0,R=0,C=0;for(let e=0;e<M;e++)for(let t=0;t<f;t++){let a=(e*f+t)*4,r=e=>e<0?0:e>255?255:e,o=r(b*(u[a]-128)+128+y),l=r(b*(u[a+1]-128)+128+y),n=r(b*(u[a+2]-128)+128+y);S&&(o=255-o,l=255-l,n=255-n);let i=(.299*o+.587*l+.114*n)/255;v[e*f+t]=i,A+=t*i,R+=e*i,C+=i}let E=C>0?A/C:(f-1)*.5,I=C>0?R/C:(M-1)*.5,T=Math.max(Math.hypot(E,I),Math.hypot(f-1-E,I),Math.hypot(E,M-1-I),Math.hypot(f-1-E,M-1-I)),F=T>0?1/T:0,k=1/0,P=-1/0;if("coat"===n){let e=l(v,f,M);for(let t=0;t<M;t++)for(let a=0;a<f;a++){var D,L;let r=t*f+a,o=(.66*i((D=a)/44,(L=t)/13)+.24*i(D/17,L/5.5)+.1*i(D/5,L/1.7))*.72+.28*e[r];v[r]=o,o<k&&(k=o),o>P&&(P=o)}}else if("nearness"===n){let e=l(v,f,M);for(let t=0;t<x;t++){let a=.6*v[t]+.4*e[t];v[t]=a,a<k&&(k=a),a>P&&(P=a)}}else for(let e=0;e<M;e++)for(let t=0;t<f;t++){let a=1-Math.hypot(t-E,e-I)*F,r=.6*v[e*f+t]+.4*a;v[e*f+t]=r,r<k&&(k=r),r>P&&(P=r)}let _=P>k?1/(P-k):0;for(let e=0;e<x;e++)v[e]=(v[e]-k)*_;let B=a(v,x,t,.04);return{gw:f,gh:M,field:v,thresh:B,cu:(E+.5)/f,cv:(I+.5)/M,aspect:f/M,invMaxD:M/T,lo:k,span:_,gateAt(e,t){let a=e*f|0,r=t*M|0;return a=a<0?0:a>=f?f-1:a,s(v[(r=r<0?0:r>=M?M-1:r)*f+a],B,.04)}}}let M=null,x=null,v=null;function w(e,t,a){let r,o=e._bgFrameSource||e.source;if(!o||t<1||a<1||(M||(x=(M=document.createElement("canvas")).getContext("2d",{willReadFrequently:!0})),!x))return null;(M.width!==t||M.height!==a)&&(M.width=t,M.height=a),x.clearRect(0,0,t,a);try{x.drawImage(o,0,0,t,a),r=x.getImageData(0,0,t,a).data}catch{return null}let l=t*a;(!v||v.length<l)&&(v=new Float32Array(l));let n=e.contrast||0,i=259*(n+255)/(255*(259-n)),s=e.brightness/100*255,u=e.invert,c=e=>e<0?0:e>255?255:e;for(let e=0;e<l;e++){let t=4*e,a=c(i*(r[t]-128)+128+s),o=c(i*(r[t+1]-128)+128+s),l=c(i*(r[t+2]-128)+128+s);u&&(a=255-a,o=255-o,l=255-l),v[e]=(.299*a+.587*o+.114*l)/255}return v}function b(e,t){return e?{c:[e.cu,t?1-e.cv:e.cv],p:[e.aspect,e.invMaxD,e.lo,e.span],t:e.thresh}:{c:[.5,.5],p:[1,0,0,1],t:-2}}e.s(["COV_FIELD_GLSL",0,c,"COV_GLSL",0,u,"covGLUniforms",0,b,"covGate",0,s,"covMix",0,function(e,t,a){return e+(t-e)*a},"covNearness",0,l,"covSolveThreshold",0,a,"covStagedGLUniforms",0,function(e,a,r,o){let l=t(e),n=f(l);return{...b(l<1?p(e,n.marks,a,r):null,o),sub:l<1?n.sub:1}},"covStages",0,f,"covUploadField",0,function(e,t,a,r){if(e.bindTexture(e.TEXTURE_2D,t),e.pixelStorei(e.UNPACK_ALIGNMENT,1),!a)return e.texImage2D(e.TEXTURE_2D,0,e.R8,1,1,0,e.RED,e.UNSIGNED_BYTE,new Uint8Array([255])),-2;let{gw:o,gh:l,field:n}=a,i=o*l;(!h||h.length<i)&&(h=new Uint8Array(i));let s=h;for(let e=0;e<l;e++){let t=(r?l-1-e:e)*o;for(let a=0;a<o;a++){let r=255*n[t+a];s[e*o+a]=r<0?0:r>255?255:r}}return e.texImage2D(e.TEXTURE_2D,0,e.R8,o,l,0,e.RED,e.UNSIGNED_BYTE,s.subarray(0,i)),a.thresh},"coverageAmount",0,t,"solveCellCoverage",0,function(e,t,r,o,l="luma"){let n=r*o,i=new Float32Array(n);if("detail"===l){let t=4*r,a=4*o,l=w(e,t,a);if(!l)return null;let s=0;for(let e=0;e<o;e++)for(let o=0;o<r;o++){let n=0;for(let r=4*e;r<(e+1)*4;r++)for(let e=4*o;e<(o+1)*4;e++){let o=r*t+e,i=e+1<t?l[o+1]:l[o],s=r+1<a?l[o+t]:l[o];n+=Math.abs(l[o]-i)+Math.abs(l[o]-s)}i[e*r+o]=n,n>s&&(s=n)}let u=s>0?1/s:0;for(let e=0;e<n;e++)i[e]=Math.pow(i[e]*u,.45)}else{let t=w(e,r,o);if(!t)return null;for(let e=0;e<n;e++)i[e]=t[e]}for(let e=0;e<n;e++)i[e]=.8200000000000001*i[e]+.18*function(e){let t=43758.5453*Math.sin(127.1*e+311.7);return t-Math.floor(t)}(e);let u=a(i,n,t,.02),c=new Uint8Array(n);for(let e=0;e<n;e++)c[e]=255*(s(i[e],u,.02)>=.5);return c},"solveSourceCoverage",0,p],69160);var y=e.i(88884);let S=new WeakMap,A=1,R=new WeakMap,C=new WeakMap;function E(e,t){let a=[function(e){if(!e||"object"!=typeof e&&"function"!=typeof e)return 0;let t=S.get(e);return void 0===t&&(t=A++,S.set(e,t)),t}(t),(0,y.backdropKey)(e),e.transformIndex??-1],r=e.source,o="u">typeof HTMLVideoElement&&r instanceof HTMLVideoElement?r:"u">typeof HTMLVideoElement&&t instanceof HTMLVideoElement?t:null;return o?a.push("v",o.currentTime,o.readyState):r&&"object"==typeof r&&R.has(r)&&a.push("n",R.get(r)),"u">typeof HTMLImageElement&&t instanceof HTMLImageElement?a.push("i",+!!t.complete,t.naturalWidth,t.naturalHeight):"u">typeof HTMLCanvasElement&&t instanceof HTMLCanvasElement&&a.push("c",t.width,t.height),a.join("|")}e.s(["bumpSourceFrame",0,function(e){R.set(e,(R.get(e)??0)+1)},"forgetSourceTex",0,function(e){e&&C.delete(e)},"sourceFrameId",0,function(e){let t=e.source;if("u">typeof HTMLVideoElement&&t instanceof HTMLVideoElement)return t.currentTime;let a=t&&"object"==typeof t?R.get(t):void 0;return void 0===a?0:"f"+a},"sourceTexKey",0,E,"uploadSourceTex",0,function(e,t,a,r){if(!r)return!1;let o=E(a,r);return(!t||C.get(t)!==o)&&(e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,r),t&&C.set(t,o),!0)}],24092)}],
[[27771,56425,48852,76028,72632,63238], e=>{"use strict";var t=e.i(30787),a=e.i(86168),o=e.i(81372),r=e.i(69160),i=e.i(65443);let n=0,s=0,l=null,c=null;e.s(["renderLattice",0,function(e,u,h,f,d,m=1){let p;if(!e.source)return;let g=(0,r.coverageAmount)(e),v=(e.latticeResolution??40)/100,x=(e.latticeThreshold??60)/100,b=(e.latticeNodeSize??20)/100,w=(e.latticeWireThickness??15)/100,y=(e.latticeWireOpacity??70)/100,T=e.latticeConnections??"both",A=e.latticeColorMode??"source",E=(e.latticeBloom??50)/100,R=(e.latticeDimming??40)/100,S=Math.max(0,e.latticeBlur??0)*m*g,_=Math.max(4,Math.round((40-36*v)*m));for(;(Math.floor(h/_)+1)*(Math.floor(f/_)+1)>9e4;)_++;let C=Math.floor(h/_)+1,k=Math.floor(f/_)+1,P=259*(e.contrast+255)/(255*(259-e.contrast)),U=e.brightness/100,I=!!e.invert;u.save();let M=[];0!==e.contrast&&M.push(`contrast(${P.toFixed(4)})`),I&&M.push("invert(1)");let L=M.length?M.join(" "):"none";(0,a.drawBlurredPlate)(u,e.source,h,f,S,L),u.restore(),R>0&&g>0&&(u.fillStyle=`rgba(0, 0, 0, ${.85*R*g})`,u.fillRect(0,0,h,f)),p=Math.min(1,600/Math.max(h,f)),n=Math.max(1,Math.round(h*p)),s=Math.max(1,Math.round(f*p));let D=(0,t.sampleFrame)(e,n,s);if(!D)return;let F=(e.latticeConfine??55)/100,B=F>0?(0,o.buildSubjectMask)(e.source,{tol:24+100*F,soft:45}):null,G=(e,t)=>!B||(0,o.sampleSubject)(B,e/h,t/f)>.35,V=(e,t)=>{let a=Math.min(n-1,Math.max(0,e/h*n|0)),o=(Math.min(s-1,Math.max(0,t/f*s|0))*n+a)*4,r=P*(D[o]-128)+128,i=P*(D[o+1]-128)+128,l=P*(D[o+2]-128)+128;I&&(r=255-r,i=255-i,l=255-l);let c=(.299*(r=Math.max(0,Math.min(255,r)))+.587*(i=Math.max(0,Math.min(255,i)))+.114*(l=Math.max(0,Math.min(255,l))))/255,u=r+255*U*1.5,d=i+255*U*1.5,m=l+255*U*1.5;return u*=1.35,d*=1.35,m*=1.35,u=Math.max(0,Math.min(255,u)),{r:u,g:d=Math.max(0,Math.min(255,d)),b:m=Math.max(0,Math.min(255,m)),lum:c}},O=Array(C*k),N=!!e.animated&&null!=d,X=N?d/Math.max(300,e.animSpeed||3e3):0,z=.15*(0,i.animAmount)(e,d);for(let e=0;e<k;e++)for(let t=0;t<C;t++){let a=t*_,o=e*_,{r,g:i,b:n,lum:s}=V(a,o),l=0;N&&(l=Math.sin(.05*a+X)*Math.cos(.05*o-.8*X)*z);let c=s+l,u=c>=x&&G(a,o);O[e*C+t]={x:a,y:o,col:t,row:e,r,g:i,b:n,lum:c,active:u}}if(g<1){let e=[];for(let t=0;t<O.length;t++)O[t].active&&e.push(t);let t=(e,t)=>{let a=43758.5453*Math.sin(127.1*e+311.7*t);return a-Math.floor(a)},a=e=>{var a,o;let r,i,n,s,l,c,u,h,f;return .7*O[e].lum+.3*(a=O[e].col/6,o=O[e].row/6,r=Math.floor(a),i=Math.floor(o),n=a-r,s=o-i,l=n*n*(3-2*n),c=s*s*(3-2*s),u=t(r,i),h=t(r+1,i),u+(h-u)*l+((f=t(r,i+1))-u)*c+(u-h-f+t(r+1,i+1))*l*c)};e.sort((e,t)=>a(t)-a(e));for(let t=Math.round(e.length*g);t<e.length;t++)O[e[t]].active=!1}let W=(e,t,a,o)=>{if("mono"===A)return`rgba(255, 255, 255, ${o})`;if("vivid"===A){let r=Math.max(e,t,a);if(r>0){let i=255/r;return`rgba(${Math.min(255,e*i)}, ${Math.min(255,t*i)}, ${Math.min(255,a*i)}, ${o})`}}return`rgba(${e}, ${t}, ${a}, ${o})`},H=(l||(c=(l=document.createElement("canvas")).getContext("2d")),c)?((l.width!==h||l.height!==f)&&(l.width=h,l.height=f),c.setTransform(1,0,0,1,0,0),c.clearRect(0,0,h,f),c):null;if(!H)return;H.lineCap="round",H.lineJoin="round",H.lineWidth=Math.max(.5,(.5+3*w)*m);let q=(e,t)=>{e.active&&t.active&&(H.strokeStyle=W((e.r+t.r)/2,(e.g+t.g)/2,(e.b+t.b)/2,y),H.beginPath(),H.moveTo(e.x,e.y),H.lineTo(t.x,t.y),H.stroke())},Y="ortho"===T||"both"===T,j="diag"===T||"both"===T;for(let e=0;e<k;e++)for(let t=0;t<C;t++){let a=O[e*C+t];a.active&&(Y&&t<C-1&&q(a,O[e*C+(t+1)]),Y&&e<k-1&&q(a,O[(e+1)*C+t]),j&&t<C-1&&e<k-1&&q(a,O[(e+1)*C+(t+1)]),j&&t>0&&e<k-1&&q(a,O[(e+1)*C+(t-1)]))}if(b>0){let e=Math.max(.5,(.5+4*b)*m);for(let t=0;t<O.length;t++){let a=O[t];if(!a.active)continue;H.fillStyle=W(a.r,a.g,a.b,1),H.beginPath();let o=e*(.5+.5*a.lum);H.arc(a.x,a.y,o,0,2*Math.PI),H.fill()}}u.save(),E>0&&l&&(u.filter=`blur(${(6*E*m).toFixed(2)}px)`,u.globalCompositeOperation="lighter",u.globalAlpha=Math.min(1,.4+.6*E),u.drawImage(l,0,0),u.filter="none",u.globalCompositeOperation="source-over",u.globalAlpha=1),l&&u.drawImage(l,0,0),u.restore()}],27771);var u=e.i(88884),h=e.i(97219),f=e.i(38848),d=e.i(24092);let m=`#version 300 es
layout(location=0) in vec2 aPos;
out vec2 vUV;
void main() {
  vUV = aPos * 0.5 + 0.5;
  vUV.y = 1.0 - vUV.y;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`,p=`#version 300 es
precision highp float;
in vec2 vUV;
out vec4 outColor;
uniform sampler2D uSrc;
uniform vec2 uRes;

uniform float uSensitivity; // 0..1 (threshold)
uniform float uThickness;   // 0..1 (dilation strength)
uniform float uSpeckle;     // 0..1 (noise grain)
uniform float uGrid;        // 0..1 (grid opacity)
uniform int uTheme;         // 0: cyanotype, 1: draft, 2: dark, 3: light
uniform float uContrast;
uniform float uBright;
uniform float uInvert;
uniform float uLod;         // mip level that matches the source -> canvas downscale
uniform float uStep;        // tap spacing in output px (holds line scale at export scale)

// Animation — signature "exposure develop" motion unique to Cyanotype. A UV
// exposure front sweeps across the print: lines ahead of it read
// faint/unexposed, lines behind are fully printed, and a bright chemical bloom
// blazes at the front itself. The whole print breathes once per cycle, like a
// sheet settling in the wash. Driven only by animated + animSpeed.
//
// WHICH WAY it sweeps is the Animation Style picker's job (engine/scanDir.ts),
// exactly as it is for CRT's beam: animStyle.ts already runs the same preset as
// a frame-wide wave over this engine's output, so a front hardcoded to the ↘
// diagonal travelled one way while the wave over it travelled another.
uniform float uAnim;          // 0 off, 1 on
uniform float uAnimTime;      // fract(animTimestamp / animSpeed), 0..1
uniform vec2  uSweepDir;      // unit travel vector, screen space y-down
uniform float uSweepMode;     // 0 linear, 1 wave (out), 2 ripple-in, 3 pulse
// HOW HARD the UV develops, 0..1 from the Animation panel's Intensity. It is
// the exposure gap — how faint the paper reads ahead of the front versus behind
// it — plus the bloom's heat and the breathe's depth, because those are the
// same physical thing: more light, more swing. At 0 the print is fully
// developed and dead still. Intensity used to reach this engine only through
// animStyle.ts, which dimmed the whole frame toward the backdrop in a SECOND
// wave on top of a sweep whose own depth was hardcoded — one slider, two
// unrelated motions. That pass now skips blueprint (see animStyle.ts).
uniform float uAnimAmt;

const float TAU = 6.2831853;

const vec3 LUMA = vec3(0.299, 0.587, 0.114);

// Hash for noise
float hash21(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

// Smooth value noise — the slow wash unevenness of a hand-coated sheet.
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i), b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0)), d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

// The tone-piped source in colour — the floor Coverage lands the drawing on.
vec3 srcRGB(vec2 uv) {
  vec3 c = texture(uSrc, uv).rgb;
  c = (c - 0.5) * uContrast + 0.5 + uBright;
  if (uInvert > 0.5) c = 1.0 - c;
  return clamp(c, 0.0, 1.0);
}

// Sample and apply contrast/brightness adjustments. Reads from uLod, not level
// 0: one output pixel can cover many source texels, and point-sampling those
// fed the Sobel film grain instead of structure.
float getLum(vec2 uv, float lod) {
  vec3 c = textureLod(uSrc, uv, lod).rgb;
  c = (c - 0.5) * uContrast + 0.5 + uBright;
  if (uInvert > 0.5) c = 1.0 - c;
  return clamp(dot(c, LUMA), 0.0, 1.0);
}

// ── Edge detection helpers, all reading one 5x5 luminance cache ──
// 5x5 is the minimum window that lets us gaussian-blur BEFORE differentiating
// (3x3 blur) and still take a 3x3 Sobel at the centre and at its neighbours.
float lumAt(float L[25], int x, int y) { return L[(y + 2) * 5 + (x + 2)]; }

// 3x3 gaussian on the cache — denoise, so the gradient tracks shapes not speckle.
float blurAt(float L[25], int ox, int oy) {
  return (      lumAt(L, ox-1, oy-1) + 2.0*lumAt(L, ox, oy-1) +      lumAt(L, ox+1, oy-1)
         + 2.0*lumAt(L, ox-1, oy  ) + 4.0*lumAt(L, ox, oy  ) + 2.0*lumAt(L, ox+1, oy  )
         +      lumAt(L, ox-1, oy+1) + 2.0*lumAt(L, ox, oy+1) +      lumAt(L, ox+1, oy+1)) / 16.0;
}

// Sobel gradient on the raw cache at an offset (|ox|,|oy| <= 1), scaled to 0..1.
vec2 gradAt(float L[25], int ox, int oy) {
  float tl = lumAt(L, ox-1, oy-1), tc = lumAt(L, ox, oy-1), tr = lumAt(L, ox+1, oy-1);
  float cl = lumAt(L, ox-1, oy  ),                          cr = lumAt(L, ox+1, oy  );
  float bl = lumAt(L, ox-1, oy+1), bc = lumAt(L, ox, oy+1), br = lumAt(L, ox+1, oy+1);
  return vec2((tr + 2.0*cr + br) - (tl + 2.0*cl + bl),
              (bl + 2.0*bc + br) - (tl + 2.0*tc + tr)) * 0.25;
}

// One full detector pass over a cache.
//   .x = ridge-thinned edge strength at the centre
//   .y = strongest raw edge in the 4-neighbourhood (feeds thickness dilation)
vec2 edgeAt(float L[25]) {
  // Sobel over the BLURRED field: differentiating raw pixels turned every grain
  // speck into a contour.
  vec2 g = vec2(
    (blurAt(L, 1,-1) + 2.0*blurAt(L, 1,0) + blurAt(L, 1,1)) - (blurAt(L,-1,-1) + 2.0*blurAt(L,-1,0) + blurAt(L,-1,1)),
    (blurAt(L,-1, 1) + 2.0*blurAt(L, 0,1) + blurAt(L, 1,1)) - (blurAt(L,-1,-1) + 2.0*blurAt(L, 0,-1) + blurAt(L, 1,-1))
  ) * 0.25;
  float mag = length(g);

  // Weber-ish normalisation: the same luminance step reads as a stronger edge in
  // shadow than in highlight, so contours stop dropping out of dark areas.
  float norm = 0.55 + 0.45 * blurAt(L, 0, 0);

  // Non-max suppression — keep only the crest of each gradient ramp, so a soft
  // boundary draws ONE line instead of a wide smear.
  float mCtr = length(gradAt(L, 0, 0));
  vec2 dir = mag > 1e-5 ? g / mag : vec2(0.0);
  dir /= max(max(abs(dir.x), abs(dir.y)), 1e-5);   // snap to one of the 8 neighbours
  ivec2 d = ivec2(round(clamp(dir, -1.0, 1.0)));
  float mFwd = length(gradAt(L,  d.x,  d.y));
  float mBck = length(gradAt(L, -d.x, -d.y));
  float ridge = mix(0.35, 1.0, smoothstep(-0.02, 0.015, mCtr - max(mFwd, mBck)));

  float nb = max(max(length(gradAt(L, 1, 0)), length(gradAt(L,-1, 0))),
                 max(length(gradAt(L, 0, 1)), length(gradAt(L, 0,-1))));
  return vec2(mag * ridge, nb) / norm;
}
${r.COV_FIELD_GLSL}

void main() {
  vec2 px = uStep / uRes;

  // ── 1. Edge detection: two scales, blur -> Sobel -> ridge test ──
  // A photograph has almost no 1-pixel edges. A jaw, a nose, the turn of a
  // cheek are shading ramps spread over many pixels, so a single 1px kernel
  // scored them below any usable threshold and the print came back with nothing
  // but eyelashes. FINE catches detail, COARSE (3px spacing, one mip up) catches
  // the soft structural boundaries that make the drawing read as a drawing.
  float Lf[25];
  float Lc[25];
  for (int y = -2; y <= 2; y++) {
    for (int x = -2; x <= 2; x++) {
      vec2 o = vec2(float(x), float(y));
      Lf[(y + 2) * 5 + (x + 2)] = getLum(vUV + o * px,       uLod);
      Lc[(y + 2) * 5 + (x + 2)] = getLum(vUV + o * px * 3.0, uLod + 1.2);
    }
  }
  float cc = lumAt(Lf, 0, 0);

  vec2 ef = edgeAt(Lf);
  vec2 ec = edgeAt(Lc);
  // Coarse gradients accumulate over a wider baseline, so scale them back before
  // the two scales compete; max() keeps whichever scale actually saw the edge.
  float edgeC  = max(ef.x, ec.x * 0.45);
  float edgeNb = max(ef.y, ec.y * 0.45);

  // ── 2. Threshold + dilation (Thickening) ──
  // Threshold range is tuned to real normalised Sobel magnitudes (roughly
  // 0.01-0.2 on a photo), not the old 0.05-0.8 which sat above nearly every
  // gradient in the image.
  float edgeThresh = mix(0.085, 0.006, pow(uSensitivity, 0.6)); // high sensitivity = low threshold
  float band = edgeThresh * 0.55 + 0.004;
  float lineWeight = smoothstep(edgeThresh, edgeThresh + band, edgeC);

  // Real dilation: take the strongest edge in the 4-neighbourhood and blend it
  // in by thickness. The old version faked this from local luminance contrast,
  // which lit flat texture as line noise instead of widening actual contours.
  if (uThickness > 0.01) {
    float lineN = smoothstep(edgeThresh, edgeThresh + band, edgeNb);
    lineWeight = mix(lineWeight, max(lineWeight, lineN), uThickness);
  }
  lineWeight = clamp(lineWeight, 0.0, 1.0);

  // ── 2b. Animation: exposure develop sweep ──
  float lineGlow = 0.0; // chemical bloom at the exposure front
  float expoLift = 0.0; // UV light lifting the background under the front
  if (uAnim > 0.5) {
    // Position along the exposure axis: 0 where the front starts, 1 where it
    // finishes, in whichever layout the Style picker asked for. vUV is already
    // screen space with y down (see VS), so it feeds the scanDir.ts formulas
    // directly.
    float axis;
    if (uSweepMode > 2.5) {
      // Pulse: no front. Every pixel shares one coordinate, so the whole sheet
      // develops and blooms together instead of anything crossing the frame.
      axis = 0.0;
    } else if (uSweepMode > 0.5) {
      // Wave / ripple-in: a ring, normalised by the half-diagonal so it reaches
      // the corners exactly as the cycle ends.
      float r = min(1.0, length(vUV - 0.5) / 0.70710678);
      axis = uSweepMode > 1.5 ? 1.0 - r : r;
    } else {
      // Linear: project onto the travel vector, rebased so the most-upstream
      // corner is 0 and the most-downstream one is 1.
      float span = abs(uSweepDir.x) + abs(uSweepDir.y);
      float lo = min(0.0, uSweepDir.x) + min(0.0, uSweepDir.y);
      axis = (dot(vUV, uSweepDir) - lo) / max(span, 1e-4);
    }
    float front = fract(uAnimTime);          // exposure front travels 0 -> 1, loops

    // Wrap-aware signed distance from this pixel to the moving front.
    float dd = axis - front;
    dd -= floor(dd + 0.5);                    // nearest copy, in [-0.5, 0.5]

    // Bright chemical bloom at the front. Wide gaussian plus a wider, weaker
    // halo: a narrow band read as a hard bright stripe scanning the sheet,
    // because its falloff died inside a couple of pixels. The halo carries the
    // energy out far enough that the front has no visible edge at all.
    float bloom = exp(-dd * dd / 0.016) * 0.72
                + exp(-dd * dd / 0.075) * 0.28;

    // Develop ramp: fully printed just behind the front (dd < 0), fading to
    // faint/unexposed ahead of it (dd > 0). Never fully blank so the image
    // stays legible. Ramp is long and cubed-smooth (smoothstep of a smoothstep)
    // — the plain ramp's endpoints still kinked, and a kink in a slow-moving
    // gradient is exactly what shows up as a rough travelling line.
    float dev = smoothstep(0.34, -0.16, dd);
    float develop = dev * dev * (3.0 - 2.0 * dev);
    // Intensity IS the exposure floor: how faint the unexposed paper reads.
    // Anchored at 1.0 so 0 % leaves a finished, motionless print rather than
    // needing the Animated toggle to say the same thing twice. The default 60 %
    // lands on 0.49, i.e. within a hair of the 0.45 this was fixed at.
    float exposure = mix(mix(1.0, 0.15, uAnimAmt), 1.0, develop);

    // Whole sheet breathes once per cycle, like settling in the wash. Written
    // as a dip from 1.0 rather than a swing about 0.9 so the amplitude can
    // scale to nothing without also darkening the still frame.
    float breathe = 1.0 - 0.2 * uAnimAmt * (0.5 - 0.5 * sin(uAnimTime * TAU));

    lineWeight *= exposure * breathe;
    lineGlow = lineWeight * bloom * uAnimAmt;  // lines flare white as the front hits
    expoLift = bloom * uAnimAmt;               // background lightens under the front
  }

  // ── 3. Theme Colors ──
  // Cyanotype is a PHOTOGRAPHIC print; the other three themes are line art on a
  // flat sheet. The photo flag splits those two worlds for the rest of the shader.
  bool photo = (uTheme == 0);
  vec3 bgCol, lineCol;
  vec3 inkDeep = vec3(0.055, 0.105, 0.36); // shadow: near-navy Prussian blue
  if (photo) {
    // Prussian blue deposits in proportion to the light that reached the paper,
    // so the WHOLE tonal range prints and the subject is visible. Painting a flat
    // blue sheet and drawing contours on it lost the sitter completely.
    //
    // Two chromatic poles only, both blue — a real print has no white and no
    // neutral grey anywhere in it, which is why white lines read as fake.
    vec3 inkMid = vec3(0.17, 0.27, 0.66);  // midtone: full Prussian blue
    vec3 paper  = vec3(0.60, 0.68, 0.88);  // highlight: pale periwinkle, NOT white

    // Contact-print curve. The gamma lift comes FIRST and matters most: the
    // ferric coating renders high-key, so a dark negative still prints as an
    // airy mid-blue. Curving without lifting just gave a dim blue photo.
    // Skip the lift on a negative print — the frame is already bright there and
    // lifting it again washed the sheet out to near-white.
    float t = pow(clamp(cc, 0.0, 1.0), uInvert > 0.5 ? 1.0 : 0.55);
    t = smoothstep(0.06, 0.95, t);
    t = mix(t, t * t * (3.0 - 2.0 * t), 0.5); // gentle S: hold the shoulder soft
    bgCol = t < 0.5 ? mix(inkDeep, inkMid, t * 2.0) : mix(inkMid, paper, (t - 0.5) * 2.0);
    // Marks are more ink, never white: contours deepen the print like a second
    // exposure instead of scratching light lines over it.
    lineCol = inkDeep * 0.72;
  } else if (uTheme == 1) { // Draft
    bgCol = vec3(0.2, 0.25, 0.35); // Slate/faded indigo
    lineCol = vec3(0.9, 0.9, 0.85); // Off-white
  } else if (uTheme == 2) { // Dark
    bgCol = vec3(0.02, 0.05, 0.1); // Near black/navy
    lineCol = vec3(0.1, 0.7, 1.0); // Neon cyan
  } else { // Light
    bgCol = vec3(0.95, 0.95, 0.95); // Off-white
    lineCol = vec3(0.05, 0.2, 0.6); // Dark blue
  }

  // Invert Mapping = swap ink and paper (white-on-blue <-> blue-on-white).
  // Inverting the source luminance alone does nothing here: Sobel magnitude is
  // unchanged by |grad(1 - L)| == |grad(L)|, so the lines came out identical.
  // Cyanotype is exempt: its sheet is a tone ramp off the (already inverted)
  // luminance, so invert gives a negative print on its own. Swapping there would
  // just flood the frame white.
  if (uInvert > 0.5 && uTheme != 0) {
    vec3 swapCol = bgCol;
    bgCol = lineCol;
    lineCol = swapCol;
  }

  // ── 4. Speckle / Grain ──
  float n = hash21(vUV * uRes);
  // Add noise mostly to the background, and subtract slightly from lines to make them look hand-drawn/chemical
  float grainBg = (n - 0.5) * 0.3 * uSpeckle;
  float grainLine = (n - 0.5) * 0.8 * uSpeckle;

  if (photo) {
    // A real cyanotype is grainy everywhere: iron salts clump on the fibre, so
    // the noise is coarse and patchy, not a per-pixel dither. Two octaves —
    // fine speckle plus 2px clumps — then a slow wash mottle for the uneven
    // brush coating. Grain shows most in the mid and upper tones; the deepest
    // shadows are saturated and hide it.
    float clump = hash21(floor(vUV * uRes * 0.5) + 7.3);
    float mottle = vnoise(vUV * 9.0) - 0.5;
    float tone = dot(bgCol, LUMA);
    grainBg = ((n - 0.5) * 0.62 + (clump - 0.5) * 0.38) * 0.55 * uSpeckle * (0.35 + 0.85 * tone)
            + mottle * 0.14 * uSpeckle;
    grainLine = grainBg;
  }

  bgCol = clamp(bgCol + grainBg, 0.0, 1.0);
  // UV exposure: lighten the paper toward the line colour under the sweep front.
  bgCol = clamp(mix(bgCol, lineCol, expoLift * 0.18), 0.0, 1.0);
  
  // ── 5. Grid Overlay ──
  float grid = 0.0;
  if (uGrid > 0.0) {
    vec2 gridUV = vUV * uRes;
    // Major grid lines
    vec2 gm = fract(gridUV / 100.0);
    float major = step(0.98, gm.x) + step(0.98, gm.y);
    // Minor grid lines
    vec2 gs = fract(gridUV / 20.0);
    float minor = step(0.95, gs.x) + step(0.95, gs.y);
    
    grid = clamp(major * 0.6 + minor * 0.2, 0.0, 1.0) * uGrid;
  }

  // ── Compose ──
  // COVERAGE = HOW MUCH SHEET IS DRAWN — an in/out gate on the pixel (see
  // coverage.ts): inside the covered region the FULL print, outside it the
  // untouched tone-piped source. Never a translucent crossfade of the sheet.
  //
  // Staged (covStages) on the LINE-ART themes only: there the DRAWN LINES are
  // the marks and go down first, over the untouched photo; the flat SHEET
  // (paper + grid + speckle) is the substrate and washes in behind them over
  // the back half of the slider. One gate for both filled the frame with flat
  // colour before a single line was legible, which read as the background
  // arriving first.
  //
  // Cyanotype is exempt: its sheet is not a substrate, it IS the print (a blue
  // tone ramp of the photo itself). Staging it put the whole effect in the back
  // half of the slider — 0..50 moved 1% of the pixels, and 50..100 was a flat
  // crossfade over every pixel at once, i.e. the opacity fade Coverage is not
  // supposed to be. Both layers share ONE area gate instead, so the print
  // develops over a growing region and the rest stays untouched photo.
  float covG = srcCovGate(vUV);
  float covS = photo ? covG : uCovSub;

  // Sheet: grid sits on top of bg, below lines. On the photo print the grid is
  // faint drafting ink over the image, not a bright overlay burning through it.
  vec3 sheet = mix(bgCol, lineCol, grid * (photo ? 0.14 : 0.3));
  vec3 compCol = mix(srcRGB(vUV), sheet, covS);

  // Marks overlay everything. On the print they are a light second exposure —
  // full-strength contours turned the portrait into a neon wire drawing, which
  // is the opposite of a contact print.
  float markAmt = lineWeight * covG * (photo ? 0.40 : 1.0);
  compCol = mix(compCol, clamp(lineCol + grainLine, 0.0, 1.0), markAmt);
  // Crest glow — nudge lit lines toward white as the wave peaks.
  compCol = clamp(compCol + lineCol * lineGlow * 0.4 * covG, 0.0, 1.0);

  outColor = vec4(compCol, 1.0);
}`,g=!1,v=null,x=null,b=null,w=null,y=null,T=null,A={};function E(e,t,a){let o=e.createShader(t);return(e.shaderSource(o,a),e.compileShader(o),e.getShaderParameter(o,e.COMPILE_STATUS))?o:(console.error("blueprint shader:",e.getShaderInfoLog(o)),null)}let R="blueprint";function S(){(0,h.releaseContext)(x),(0,h.forgetGL)(R),g=!1,v=null,x=null,b=null,w=null,y=null,T=null}e.s(["renderBlueprint",0,function(e,t,a,o,i,n=1){if(!e.source||!function(){if(g)return!1;if(x&&!x.isContextLost())return(0,h.touchGL)(R,S),!0;if(x&&S(),"u"<typeof document)return!1;try{(v=document.createElement("canvas")).addEventListener("webglcontextlost",e=>{e.preventDefault(),S()}),(0,h.touchGL)(R,S);let e=v.getContext("webgl2",{alpha:!0,depth:!1,stencil:!1,premultipliedAlpha:!1});if(!e)return g=!0,!1;let t=E(e,e.VERTEX_SHADER,m),a=E(e,e.FRAGMENT_SHADER,p);if(!t||!a)return g=!0,!1;let o=e.createProgram();if(e.attachShader(o,t),e.attachShader(o,a),e.linkProgram(o),!e.getProgramParameter(o,e.LINK_STATUS))return console.error("blueprint link:",e.getProgramInfoLog(o)),g=!0,!1;for(let t of["uSrc","uRes","uSensitivity","uThickness","uSpeckle","uGrid","uTheme","uCovField","uCovT","uCovSub","uContrast","uBright","uInvert","uAnim","uAnimTime","uSweepDir","uSweepMode","uAnimAmt","uLod","uStep"])A[t]=e.getUniformLocation(o,t);let r=e.createVertexArray();e.bindVertexArray(r);let i=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,i),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0);let n=e.createTexture();e.bindTexture(e.TEXTURE_2D,n),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE);let s=e.createTexture();return e.bindTexture(e.TEXTURE_2D,s),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),y=s,w=n,T=o,x=e,b=r,!0}catch(e){return console.error("blueprint init:",e),g=!0,!1}}())return;let s=x;(v.width!==a||v.height!==o)&&(v.width=a,v.height=o),s.viewport(0,0,a,o),s.clearColor(0,0,0,0),s.clear(s.COLOR_BUFFER_BIT),s.useProgram(T),s.bindVertexArray(b),s.activeTexture(s.TEXTURE0),s.bindTexture(s.TEXTURE_2D,w);let l=(0,d.uploadSourceTex)(s,w,e,(0,u.effectFrame)(e));s.uniform1i(A.uSrc,0);let c=e.source,_=Math.log2(Math.max((c.videoWidth||c.naturalWidth||c.width||a)/a,(c.videoHeight||c.naturalHeight||c.height||o)/o,1));s.texParameteri(s.TEXTURE_2D,s.TEXTURE_MIN_FILTER,s.LINEAR_MIPMAP_LINEAR),l&&s.generateMipmap(s.TEXTURE_2D),s.uniform1f(A.uLod,_),s.uniform1f(A.uStep,Math.max(1,n)),s.uniform2f(A.uRes,a,o);let C=0;"draft"===e.blueprintTheme?C=1:"dark"===e.blueprintTheme?C=2:"light"===e.blueprintTheme&&(C=3),s.uniform1i(A.uTheme,C),s.uniform1f(A.uSensitivity,(e.blueprintSensitivity??40)/100),s.uniform1f(A.uThickness,(e.blueprintThickness??20)/100),s.uniform1f(A.uSpeckle,(e.blueprintSpeckle??30)/100),s.uniform1f(A.uGrid,(e.blueprintGrid??25)/100);let k=(0,r.coverageAmount)(e),P=(0,r.covStages)(k),U=k<1?0===C?(0,r.solveSourceCoverage)(e,k,a,o,"coat"):(0,r.solveSourceCoverage)(e,P.marks,a,o,"nearness"):null;s.activeTexture(s.TEXTURE1),s.uniform1f(A.uCovT,(0,r.covUploadField)(s,y,U,!1)),s.uniform1i(A.uCovField,1),s.uniform1f(A.uCovSub,k<1?P.sub:1),s.activeTexture(s.TEXTURE0);let I=259*(e.contrast+255)/(255*(259-e.contrast));s.uniform1f(A.uContrast,I),s.uniform1f(A.uBright,e.brightness/100),s.uniform1f(A.uInvert,+!!e.invert);let M=e.animated&&void 0!==i;s.uniform1f(A.uAnim,+!!M);let L=e.animSpeed||3e3;s.uniform1f(A.uAnimTime,M?i/L%1:0);let[D,F,B]=(0,f.scanUniform)(e.animPreset);s.uniform2f(A.uSweepDir,D,F),s.uniform1f(A.uSweepMode,B),s.uniform1f(A.uAnimAmt,Math.min(1,Math.max(0,(e.animIntensity??60)/100))),s.drawArrays(s.TRIANGLES,0,3),t.drawImage(v,0,0)}],56425);let _=`#version 300 es
layout(location=0) in vec2 aPos;
out vec2 vUV;
void main() {
  vUV = aPos * 0.5 + 0.5;
  vUV.y = 1.0 - vUV.y;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`,C=`#version 300 es
precision highp float;
in vec2 vUV;
out vec4 outColor;
uniform sampler2D uSrc;
uniform vec2 uRes;
uniform float uTime;

uniform float uElevation; // 0..1 steepness / depth
uniform float uDensity;   // 0..1 number of contour lines
uniform float uFlow;      // 0..1 simplex noise distortion
uniform float uSmooth;    // 0..1 blur pass amount
uniform float uCov;       // 0..1 master Coverage: how much map is plotted
uniform int uTheme;       // 0:gold, 1:cyberpunk, 2:topsecret, 3:monochrome, 4:relief

uniform float uContrast;
uniform float uBright;
uniform float uInvert;
uniform vec3 uColor;

${r.COV_GLSL}

const vec3 LUMA = vec3(0.299, 0.587, 0.114);

// Simplex noise (3D)
vec4 permute(vec4 x){return mod(((x*34.0)+1.0)*x, 289.0);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159 - 0.85373472095314 * r;}
float snoise(vec3 v){ 
  const vec2  C = vec2(1.0/6.0, 1.0/3.0) ;
  const vec4  D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i  = floor(v + dot(v, C.yyy) );
  vec3 x0 = v - i + dot(i, C.xxx) ;
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min( g.xyz, l.zxy );
  vec3 i2 = max( g.xyz, l.zxy );
  vec3 x1 = x0 - i1 + 1.0 * C.xxx;
  vec3 x2 = x0 - i2 + 2.0 * C.xxx;
  vec3 x3 = x0 - 1.0 + 3.0 * C.xxx;
  i = mod(i, 289.0 ); 
  vec4 p = permute( permute( permute( 
             i.z + vec4(0.0, i1.z, i2.z, 1.0 ))
           + i.y + vec4(0.0, i1.y, i2.y, 1.0 )) 
           + i.x + vec4(0.0, i1.x, i2.x, 1.0 ));
  float n_ = 1.0/7.0; 
  vec3  ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z *ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_ );
  vec4 x = x_ *ns.x + ns.yyyy;
  vec4 y = y_ *ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4( x.xy, y.xy );
  vec4 b1 = vec4( x.zw, y.zw );
  vec4 s0 = floor(b0)*2.0 + 1.0;
  vec4 s1 = floor(b1)*2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy ;
  vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww ;
  vec3 p0 = vec3(a0.xy,h.x);
  vec3 p1 = vec3(a0.zw,h.y);
  vec3 p2 = vec3(a1.xy,h.z);
  vec3 p3 = vec3(a1.zw,h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2, p2), dot(p3,p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
  m = m * m;
  return 42.0 * dot( m*m, vec4( dot(p0,x0), dot(p1,x1), 
                                dot(p2,x2), dot(p3,x3) ) );
}

// The tone-piped source in colour — the floor Coverage lands the map on.
vec3 srcRGB(vec2 uv) {
  vec3 c = texture(uSrc, uv).rgb;
  c = (c - 0.5) * uContrast + 0.5 + uBright;
  if (uInvert > 0.5) c = 1.0 - c;
  return clamp(c, 0.0, 1.0);
}

// Multi-tap blur for smoothness
float getBaseLum(vec2 uv) {
  vec3 c = texture(uSrc, uv).rgb;
  c = (c - 0.5) * uContrast + 0.5 + uBright;
  if (uInvert > 0.5) c = 1.0 - c;
  return clamp(dot(c, LUMA), 0.0, 1.0);
}

float getSmoothLum(vec2 uv) {
  if (uSmooth <= 0.01) return getBaseLum(uv);
  
  float rad = mix(0.0, 0.02, uSmooth);
  float sum = 0.0;
  float w = 0.0;
  // 9-tap gaussian approx
  for(float x = -1.0; x <= 1.0; x++) {
    for(float y = -1.0; y <= 1.0; y++) {
      float weight = 1.0 / (1.0 + x*x + y*y);
      sum += getBaseLum(uv + vec2(x,y)*rad) * weight;
      w += weight;
    }
  }
  return sum / w;
}

float getElevation(vec2 uv) {
  float l = getSmoothLum(uv);
  
  // Inject flow noise.
  // Contour lines are level sets of this elevation, so displacing it by d sweeps
  // linesScale*d lines through every pixel. A fixed amplitude therefore strobes
  // harder and harder as Line Count climbs (0.3 * 160 = 48 lines per cycle).
  // Normalising by the contour spacing keeps the wobble moving the same ~2.4
  // lines at any density: organic at low counts, stable at high ones.
  if (uFlow > 0.0) {
    float linesScale = mix(8.0, 160.0, uDensity);
    float amp = 2.4 / linesScale;
    float n1 = snoise(vec3(uv * 3.0, uTime * 0.2));
    float n2 = snoise(vec3(uv * 6.0, uTime * 0.3));
    float n3 = snoise(vec3(uv * 15.0, uTime * 0.1)); // high freq squiggles
    float combinedNoise = (n1 + n2 * 0.5 + n3 * 0.25) * amp;
    l = mix(l, l + combinedNoise, uFlow);
  }
  
  // Apply elevation steepness curve
  return pow(clamp(l, 0.0, 1.0), mix(1.0, 3.0, 1.0 - uElevation));
}

void main() {
  vec2 px = 1.0 / uRes;
  
  // Calculate elevation and gradient (normals)
  float h = getElevation(vUV);
  float hX = getElevation(vUV + vec2(px.x*2.0, 0.0));
  float hY = getElevation(vUV + vec2(0.0, px.y*2.0));
  
  vec3 normal = normalize(vec3(h - hX, h - hY, mix(0.01, 0.2, 1.0 - uElevation)));
  
  // 3D Lighting setup
  vec3 lightDir = normalize(vec3(0.5, 0.5, 1.0));
  vec3 viewDir = vec3(0.0, 0.0, 1.0);
  vec3 halfVector = normalize(lightDir + viewDir);
  
  float diff = max(dot(normal, lightDir), 0.0);
  float spec = pow(max(dot(normal, halfVector), 0.0), 64.0); // sharp specular
  
  // Contour lines — density sets line COUNT.
  // Instead of fwidth(f) which calculates differences in 2x2 blocks on the GPU and flickers
  // wildly when animated or high-density, we calculate the exact difference over 1 pixel
  // since we already explicitly sample getElevation for the normal.
  float linesScale = mix(8.0, 160.0, uDensity);
  float f = h * linesScale;
  float fw = linesScale * length(vec2(hX - h, hY - h)); // analytical 1-pixel gradient
  float edgeDist = min(fract(f), 1.0 - fract(f));  // 0 at a contour line
  float core = uTheme == 4 ? 0.07 : 0.045;         // fixed half-width, contour units
  float aa = min(fw * 1.2, 0.1);                   // pixel-scaled soft edge, capped
  float line = 1.0 - smoothstep(core, core + aa, edgeDist);
  line *= 1.0 - smoothstep(0.4, 0.9, fw);          // fade undersampled lines → no speckle
  // A contour is a level CROSSING, so it needs slope under it. Crushed shadows
  // and blown highlights clamp to exactly one value across whole regions, and
  // every pixel there shares a single phase — when that phase lands on a line
  // the region floods solid, then flips off as Line Count shifts the phase.
  line *= smoothstep(0.0, 0.003, fw);              // no slope, no line
  line = clamp(line, 0.0, 1.0);
  
  // Theme application
  vec3 bgCol, lineCol, specCol;
  
  if (uTheme == 0) { // Gold
    bgCol = vec3(0.05, 0.04, 0.03);
    lineCol = vec3(1.0, 0.8, 0.3);
    specCol = vec3(1.0, 0.9, 0.5);
  } else if (uTheme == 1) { // Cyberpunk
    bgCol = vec3(0.05, 0.0, 0.1);
    // Gradient lines based on height
    lineCol = mix(vec3(1.0, 0.0, 0.5), vec3(0.0, 1.0, 1.0), h);
    specCol = vec3(1.0, 0.5, 1.0);
  } else if (uTheme == 2) { // Top Secret
    bgCol = vec3(0.0, 0.05, 0.0);
    lineCol = vec3(0.1, 1.0, 0.2);
    specCol = vec3(0.5, 1.0, 0.5);
  } else if (uTheme == 3) { // Monochrome
    bgCol = vec3(0.02);
    lineCol = vec3(0.95);
    specCol = vec3(1.0);
  } else if (uTheme == 4) { // Relief
    // Soft volumetric background mapped to the elevation itself
    bgCol = vec3(mix(0.15, 0.85, h));
    // Etched black lines. We set it negative so it subtracts from the composition below.
    lineCol = vec3(-0.8);
    // Soft specular
    specCol = vec3(0.4);
  } else { // Custom
    bgCol = uColor * 0.05;
    lineCol = uColor;
    specCol = mix(uColor, vec3(1.0), 0.5);
  }
  
  // Ambient occlusion trick (valleys are darker)
  if (uTheme != 4) {
    bgCol *= mix(0.3, 1.0, h);
  }
  
  // Compose
  vec3 finalCol = bgCol;
  
  if (uTheme == 4) {
    // Etched lines (subtractive blending)
    finalCol += (lineCol * line);
    // Smooth shading over everything
    finalCol += specCol * spec * uElevation;
  } else {
    finalCol += (lineCol * line) * mix(0.5, 1.5, diff); // Lines lit by diffuse
    finalCol += specCol * spec * uElevation * 2.0;       // Specular highlight on ridges
  }
  
  // Vignette
  float d = distance(vUV, vec2(0.5));
  finalCol *= mix(1.0, smoothstep(0.8, 0.2, d), uCov);

  // COVERAGE: the area gate grows the mapped effect over the source image.
  // Instead of uniformly fading the opacity, it solves a threshold based on source luminance.
  float gCov = srcCovGate(vUV, getBaseLum(vUV));
  finalCol = mix(srcRGB(vUV), finalCol, gCov);

  outColor = vec4(finalCol, 1.0);
}`,k=!1,P=null,U=null,I=null,M=null,L=null,D={};function F(e,t,a){let o=e.createShader(t);return(e.shaderSource(o,a),e.compileShader(o),e.getShaderParameter(o,e.COMPILE_STATUS))?o:(console.error("topography shader:",e.getShaderInfoLog(o)),null)}let B="topography";function G(){(0,h.releaseContext)(U),(0,h.forgetGL)(B),k=!1,P=null,U=null,I=null,M=null,L=null}e.s(["renderTopography",0,function(e,t,a,o,n,s=1){if(!e.source||!function(){if(k)return!1;if(U&&!U.isContextLost())return(0,h.touchGL)(B,G),!0;if(U&&G(),"u"<typeof document)return!1;try{(P=document.createElement("canvas")).addEventListener("webglcontextlost",e=>{e.preventDefault(),G()}),(0,h.touchGL)(B,G);let e=P.getContext("webgl2",{alpha:!0,depth:!1,stencil:!1,premultipliedAlpha:!1});if(!e)return k=!0,!1;e.getExtension("OES_standard_derivatives");let t=F(e,e.VERTEX_SHADER,_),a=F(e,e.FRAGMENT_SHADER,C);if(!t||!a)return k=!0,!1;let o=e.createProgram();if(e.attachShader(o,t),e.attachShader(o,a),e.linkProgram(o),!e.getProgramParameter(o,e.LINK_STATUS))return console.error("topography link:",e.getProgramInfoLog(o)),k=!0,!1;for(let t of["uSrc","uRes","uTime","uElevation","uDensity","uFlow","uSmooth","uTheme","uCov","uContrast","uBright","uInvert","uColor","uCovC","uCovP","uCovT","uCovSub"])D[t]=e.getUniformLocation(o,t);let r=e.createVertexArray();e.bindVertexArray(r);let i=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,i),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0);let n=e.createTexture();return e.bindTexture(e.TEXTURE_2D,n),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),M=n,L=o,U=e,I=r,!0}catch(e){return console.error("topography init:",e),k=!0,!1}}())return;let l=U;(P.width!==a||P.height!==o)&&(P.width=a,P.height=o),l.viewport(0,0,a,o),l.clearColor(0,0,0,0),l.clear(l.COLOR_BUFFER_BIT),l.useProgram(L),l.bindVertexArray(I),l.activeTexture(l.TEXTURE0),l.bindTexture(l.TEXTURE_2D,M),(0,d.uploadSourceTex)(l,M,e,(0,u.effectFrame)(e)),l.uniform1i(D.uSrc,0),l.uniform2f(D.uRes,a,o);let c=!!e.animated&&null!=n,f=3e3/Math.max(300,e.animSpeed||3e3),m=c?n/1e3*f*(0,i.animAmount)(e,n):0;l.uniform1f(D.uTime,m);let p=0;"cyberpunk"===e.topographyTheme?p=1:"topsecret"===e.topographyTheme?p=2:"monochrome"===e.topographyTheme?p=3:"relief"===e.topographyTheme?p=4:"custom"===e.topographyTheme&&(p=5),l.uniform1i(D.uTheme,p);let g=(0,r.coverageAmount)(e);l.uniform1f(D.uElevation,(e.topographyElevation??60)/100),l.uniform1f(D.uDensity,(e.topographyDensity??45)/100*g),l.uniform1f(D.uFlow,(e.topographyFlow??30)/100*g),l.uniform1f(D.uCov,g),l.uniform1f(D.uSmooth,.2);let v=(0,r.covGLUniforms)((0,r.solveSourceCoverage)(e,g,a,o),!0);l.uniform2f(D.uCovC,v.c[0],v.c[1]),l.uniform4f(D.uCovP,v.p[0],v.p[1],v.p[2],v.p[3]),l.uniform1f(D.uCovT,v.t);let x=/^#?([0-9a-f]{6})$/i.exec((e.topographyColor||"#ffb922").trim()),b=1,w=.725,y=.133;if(x){let e=parseInt(x[1],16);b=(e>>16&255)/255,w=(e>>8&255)/255,y=(255&e)/255}l.uniform3f(D.uColor,b,w,y);let T=259*(e.contrast+255)/(255*(259-e.contrast));l.uniform1f(D.uContrast,T),l.uniform1f(D.uBright,e.brightness/100),l.uniform1f(D.uInvert,+!!e.invert),l.drawArrays(l.TRIANGLES,0,3),t.drawImage(P,0,0)}],48852);let V=`#version 300 es
layout(location=0) in vec2 aPos;
out vec2 vUV;
void main() {
  vUV = aPos * 0.5 + 0.5;
  vUV.y = 1.0 - vUV.y;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`,O=`#version 300 es
precision highp float;
in vec2 vUV;
out vec4 outColor;
uniform sampler2D uSrc;
uniform vec2 uRes;
uniform float uTime;

uniform float uFacets;     // 0..1 scale of voronoi cells
uniform float uRefract;    // 0..1 UV bend strength
uniform float uDispersion; // 0..1 RGB split strength
uniform float uFrost;      // 0..1 edge blur/glow
uniform int uTheme;        // 0: clear, 1: iridescent, 2: jewel
uniform float uCov;        // 0..1 master Coverage: how much glass is in the way

uniform float uContrast;
uniform float uBright;
uniform float uInvert;

// Basic 2D Hash
vec2 hash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}

// Voronoi Cell generator. Returns vec3(distToEdge, cellCenterX, cellCenterY)
// Actually we need the facet slope. We can return distance and the random vector for that cell.
vec4 voronoi(vec2 x, float animOffset) {
  vec2 n = floor(x);
  vec2 f = fract(x);

  vec2 mg, mr;
  float md = 8.0;
  
  // First pass: find closest point
  for(int j=-1; j<=1; j++) {
    for(int i=-1; i<=1; i++) {
      vec2 g = vec2(float(i),float(j));
      vec2 o = hash22(n + g);
      // animate the points slightly
      o = 0.5 + 0.5 * sin(animOffset + 6.2831 * o);
      vec2 r = g + o - f;
      float d = dot(r,r);
      if(d < md) {
        md = d;
        mr = r;
        mg = g;
      }
    }
  }

  // Second pass: find distance to edge
  md = 8.0;
  for(int j=-2; j<=2; j++) {
    for(int i=-2; i<=2; i++) {
      vec2 g = mg + vec2(float(i),float(j));
      vec2 o = hash22(n + g);
      o = 0.5 + 0.5 * sin(animOffset + 6.2831 * o);
      vec2 r = g + o - f;
      if(dot(mr-r, mr-r) > 0.00001) {
        // Distance to the line separating the two voronoi points
        md = min(md, dot(0.5*(mr+r), normalize(r-mr)));
      }
    }
  }
  
  // Return: md = dist to edge. mr = vector to center (used for slope/refraction direction). mg = cell id
  return vec4(md, mr.x, mr.y, hash22(n + mg).x); 
}

vec3 getSample(vec2 uv) {
  vec3 c = texture(uSrc, clamp(uv, 0.0, 1.0)).rgb;
  c = (c - 0.5) * uContrast + 0.5 + uBright;
  if (uInvert > 0.5) c = 1.0 - c;
  return clamp(c, 0.0, 1.0);
}

void main() {
  float aspect = uRes.x / uRes.y;
  vec2 uv = vUV;
  vec2 p = uv;
  p.x *= aspect;

  // ── 1. Voronoi Shards ──
  // uFacets runs WITH the voronoi cell scale: low = few big shards, high =
  // dense small ones. The curve is piecewise so the bottom half can reach
  // genuinely huge shards without compressing the rest:
  //   0%   = scale 2, only a handful of shards across the frame
  //   15%  = scale 7.4 (the default: big plate-glass shards)
  //   50%  = scale 20
  //   100% = dense small scale-35 cells
  float scale = uFacets < 0.5
    ? mix(2.0, 20.0, uFacets * 2.0)
    : mix(20.0, 35.0, (uFacets - 0.5) * 2.0);
  vec4 v = voronoi(p * scale, uTime * 0.5);
  float edgeDist = v.x;
  vec2 toCenter = v.yz;
  float cellId = v.w; // random value per cell

  // ── 2. Refraction & Normals ──
  // The vector from the fragment to the cell center acts as our "slope" or normal.
  vec2 refVec = -toCenter * 0.1 * uRefract;
  
  // Add some randomness to the refraction vector per cell so facets bend differently
  float angle = cellId * 6.2831;
  mat2 rot = mat2(cos(angle), -sin(angle), sin(angle), cos(angle));
  refVec = rot * refVec;
  // COVERAGE: thin the glass itself — the facets bend the ray less, so lowering
  // it relaxes the shards back toward flat instead of fading them over the source.
  refVec *= uCov;

  // ── 3. Chromatic Dispersion (Color Split) ──
  // Split R/B along the facet's refraction DIRECTION by an absolute amount.
  // The old form was "refVec * disp" with disp <= 0.05: since refVec is itself
  // only ~0.06 UV long at default Bend, the split maxed out around 0.003 UV —
  // under one pixel — and collapsed to exactly zero whenever Bend was 0. Using a
  // normalised direction keeps the control biting independently of Bend.
  //
  // The direction is derived from the ROTATED facet slope, not from refVec, and
  // is guarded with max() instead of a branch. Normalising refVec made dispDir
  // depend on Bend: at low Bend the vector is short, so pixels near a cell centre
  // fell under the epsilon and flipped to a different (unrotated, opposite-sign)
  // fallback direction. The voronoi points drift with uTime, so that sub-epsilon
  // region crawled between frames and the split popped in and out — the flicker
  // seen dragging Bend down to 0. This form is continuous in both Bend and time.
  vec3 col = vec3(0.0);
  vec2 slopeDir = rot * (-toCenter);
  vec2 dispDir = slopeDir / max(length(slopeDir), 1e-4);
  float disp = uDispersion * 0.025 * uCov;

  // To keep performance high, we do 3 main taps (R, G, B) separated by the dispersion vector.
  // We could do more taps for smoother dispersion, but 3 is crisp and fast.
  vec2 uvR = uv + refVec + dispDir * disp;
  vec2 uvG = uv + refVec;
  vec2 uvB = uv + refVec - dispDir * disp;

  col.r = getSample(uvR).r;
  col.g = getSample(uvG).g;
  col.b = getSample(uvB).b;

  // ── 4. Edge Frost / Wear ──
  // Blur/brighten the edges of the shards
  float frostThresh = mix(0.01, 0.15, uFrost);
  float edgeMask = (1.0 - smoothstep(0.0, frostThresh, edgeDist)) * uCov;

  // Simple multi-tap blur for the frosted edges
  if (edgeMask > 0.0) {
    vec3 frostCol = vec3(0.0);
    float blurRadius = 0.02 * uFrost;
    frostCol += getSample(uv + vec2(blurRadius, 0.0));
    frostCol += getSample(uv + vec2(-blurRadius, 0.0));
    frostCol += getSample(uv + vec2(0.0, blurRadius));
    frostCol += getSample(uv + vec2(0.0, -blurRadius));
    frostCol *= 0.25;
    
    col = mix(col, frostCol + vec3(0.1), edgeMask); // Add slight white glow to cracks
  }

  // ── 5. Themes (Tints & Specular) ──
  // Fake a specular highlight on the facet based on its angle
  float spec = pow(max(dot(normalize(vec3(refVec, 0.5)), normalize(vec3(0.5, 0.5, 1.0))), 0.0), 32.0) * uCov;

  if (uTheme == 1) { // Iridescent
    // Map cell angle to a rainbow spectrum
    vec3 rainbow = 0.5 + 0.5 * cos(6.2831 * (cellId + vec3(0.0, 0.33, 0.67)));
    col = mix(col, col * rainbow * 2.0, 0.5 * uCov);
    col += spec * rainbow;
  } else if (uTheme == 2) { // Jewel (Emerald/Ruby randomly per cell)
    vec3 jewelCol = cellId > 0.5 ? vec3(0.9, 0.1, 0.3) : vec3(0.1, 0.8, 0.4);
    col *= mix(vec3(1.0), jewelCol * 1.5, uCov);
    col += spec;
  } else { // Clear
    col += spec * 0.8;
  }

  // Add thin dark line right at the very edge of the cracks (Coverage dissolves
  // the crack lines along with the rest of the glass).
  col *= mix(1.0, smoothstep(0.0, 0.02, edgeDist), uCov);

  outColor = vec4(col, 1.0);
}`,N=!1,X=null,z=null,W=null,H=null,q=null,Y={};function j(e,t,a){let o=e.createShader(t);return(e.shaderSource(o,a),e.compileShader(o),e.getShaderParameter(o,e.COMPILE_STATUS))?o:(console.error("prism shader:",e.getShaderInfoLog(o)),null)}let K="prism";function $(){(0,h.releaseContext)(z),(0,h.forgetGL)(K),N=!1,X=null,z=null,W=null,H=null,q=null}e.s(["renderPrism",0,function(e,t,a,o,n,s=1){if(!e.source||!function(){if(N)return!1;if(z&&!z.isContextLost())return(0,h.touchGL)(K,$),!0;if(z&&$(),"u"<typeof document)return!1;try{(X=document.createElement("canvas")).addEventListener("webglcontextlost",e=>{e.preventDefault(),$()}),(0,h.touchGL)(K,$);let e=X.getContext("webgl2",{alpha:!0,depth:!1,stencil:!1,premultipliedAlpha:!1});if(!e)return N=!0,!1;let t=j(e,e.VERTEX_SHADER,V),a=j(e,e.FRAGMENT_SHADER,O);if(!t||!a)return N=!0,!1;let o=e.createProgram();if(e.attachShader(o,t),e.attachShader(o,a),e.linkProgram(o),!e.getProgramParameter(o,e.LINK_STATUS))return console.error("prism link:",e.getProgramInfoLog(o)),N=!0,!1;for(let t of["uSrc","uRes","uTime","uFacets","uRefract","uDispersion","uFrost","uTheme","uCov","uContrast","uBright","uInvert"])Y[t]=e.getUniformLocation(o,t);let r=e.createVertexArray();e.bindVertexArray(r);let i=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,i),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0);let n=e.createTexture();return e.bindTexture(e.TEXTURE_2D,n),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),H=n,q=o,z=e,W=r,!0}catch(e){return console.error("prism init:",e),N=!0,!1}}())return;let l=z;(X.width!==a||X.height!==o)&&(X.width=a,X.height=o),l.viewport(0,0,a,o),l.clearColor(0,0,0,0),l.clear(l.COLOR_BUFFER_BIT),l.useProgram(q),l.bindVertexArray(W),l.activeTexture(l.TEXTURE0),l.bindTexture(l.TEXTURE_2D,H),(0,d.uploadSourceTex)(l,H,e,(0,u.effectFrame)(e)),l.uniform1i(Y.uSrc,0),l.uniform2f(Y.uRes,a,o);let c=!!e.animated&&null!=n,f=3e3/Math.max(300,e.animSpeed||3e3),m=c?n/1e3*f*(0,i.animAmount)(e,n):0;l.uniform1f(Y.uTime,m);let p=0;"iridescent"===e.prismTheme?p=1:"jewel"===e.prismTheme&&(p=2),l.uniform1i(Y.uTheme,p),l.uniform1f(Y.uFacets,(e.prismFacets??15)/100),l.uniform1f(Y.uRefract,(e.prismRefraction??60)/100),l.uniform1f(Y.uDispersion,(e.prismDispersion??70)/100),l.uniform1f(Y.uFrost,.3),l.uniform1f(Y.uCov,(0,r.coverageAmount)(e));let g=259*(e.contrast+255)/(255*(259-e.contrast));l.uniform1f(Y.uContrast,g),l.uniform1f(Y.uBright,e.brightness/100),l.uniform1f(Y.uInvert,+!!e.invert),l.drawArrays(l.TRIANGLES,0,3),t.drawImage(X,0,0)}],76028);let J=`#version 300 es
layout(location=0) in vec2 aPos;
out vec2 vUV;
void main() {
  vUV = aPos * 0.5 + 0.5;
  vUV.y = 1.0 - vUV.y;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`,Z=`#version 300 es
precision highp float;
in vec2 vUV;
out vec4 outColor;
uniform sampler2D uSrc;
uniform vec2 uRes;
uniform float uTime;

uniform float uTurbulence; // 0..1 amplitude
uniform float uViscosity;  // 0..1 scale (inverted)
uniform float uDetail;     // 0..1 iterations
uniform float uFlow;       // 0..1 animation speed
uniform int uTheme;        // 0: source, 1: monochrome, 2: oilspill, 3: goldvein

uniform float uContrast;
uniform float uBright;
uniform float uInvert;
${r.COV_GLSL}

const vec3 LUMA = vec3(0.299, 0.587, 0.114);

// Simplex noise (3D)
vec4 permute(vec4 x){return mod(((x*34.0)+1.0)*x, 289.0);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159 - 0.85373472095314 * r;}
float snoise(vec3 v){ 
  const vec2  C = vec2(1.0/6.0, 1.0/3.0) ;
  const vec4  D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i  = floor(v + dot(v, C.yyy) );
  vec3 x0 = v - i + dot(i, C.xxx) ;
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min( g.xyz, l.zxy );
  vec3 i2 = max( g.xyz, l.zxy );
  vec3 x1 = x0 - i1 + 1.0 * C.xxx;
  vec3 x2 = x0 - i2 + 2.0 * C.xxx;
  vec3 x3 = x0 - 1.0 + 3.0 * C.xxx;
  i = mod(i, 289.0 ); 
  vec4 p = permute( permute( permute( 
             i.z + vec4(0.0, i1.z, i2.z, 1.0 ))
           + i.y + vec4(0.0, i1.y, i2.y, 1.0 )) 
           + i.x + vec4(0.0, i1.x, i2.x, 1.0 ));
  float n_ = 1.0/7.0; 
  vec3  ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z *ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_ );
  vec4 x = x_ *ns.x + ns.yyyy;
  vec4 y = y_ *ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4( x.xy, y.xy );
  vec4 b1 = vec4( x.zw, y.zw );
  vec4 s0 = floor(b0)*2.0 + 1.0;
  vec4 s1 = floor(b1)*2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy ;
  vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww ;
  vec3 p0 = vec3(a0.xy,h.x);
  vec3 p1 = vec3(a0.zw,h.y);
  vec3 p2 = vec3(a1.xy,h.z);
  vec3 p3 = vec3(a1.zw,h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2, p2), dot(p3,p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
  m = m * m;
  return 42.0 * dot( m*m, vec4( dot(p0,x0), dot(p1,x1), 
                                dot(p2,x2), dot(p3,x3) ) );
}

vec3 getSample(vec2 uv) {
  vec3 c = texture(uSrc, clamp(uv, 0.0, 1.0)).rgb;
  c = (c - 0.5) * uContrast + 0.5 + uBright;
  if (uInvert > 0.5) c = 1.0 - c;
  return clamp(c, 0.0, 1.0);
}

// 2D Rotation Matrix
mat2 rot(float a) {
  float s = sin(a), c = cos(a);
  return mat2(c, -s, s, c);
}

void main() {
  vec2 uv = vUV;
  vec2 p = uv;
  
  // Basic parameters
  float speed = uTime * uFlow;
  float scale = mix(1.0, 10.0, uViscosity);
  float amp = mix(0.0, 0.5, uTurbulence);
  int iters = int(mix(1.0, 6.0, uDetail));
  
  // ── Domain Warping (fBm iteratively applied to coordinates) ──
  vec2 q = p;
  
  for(int i = 0; i < 6; i++) {
    if (i >= iters) break; // Dynamic loop limit based on detail slider
    
    // Calculate noise vector for X and Y separately
    float nx = snoise(vec3(q * scale, speed));
    float ny = snoise(vec3((q + vec2(5.2, 1.3)) * scale, speed + 10.0));
    
    vec2 offset = vec2(nx, ny) * amp;
    
    // Rotate offset slightly per iteration to create swirling folding motion
    offset *= rot(float(i) * 0.5);
    
    // Warp the domain
    q += offset;
    
    // Increase frequency and decrease amplitude for next octave
    scale *= 2.0;
    amp *= 0.5;
  }
  
  // We now have our heavily folded/swirled coordinates 'q'.
  // We can blend them slightly with original UV to prevent total chaos at high turbulence.
  vec2 finalUV = mix(uv, q, mix(0.1, 1.0, uTurbulence));

  // ── Sample the Image ──
  vec3 plain = getSample(uv);          // same pixel, unfolded — the Coverage floor
  // COVERAGE = how much of the frame is marbled. In/out gate on the pixel (see
  // coverage.ts): inside, the fully folded + themed marble; outside, the bare
  // source. vUV is already image-space here (the VS flips), so no v-flip.
  //
  // Staged (covStages): the FOLD is the mark and it goes first — the picture
  // swirls while still being the picture — and the themed WASH (palette, gold
  // plate, vignette) is the substrate that arrives behind it over the back half
  // of the slider. One gate for both dropped the flat theme colour in at the
  // same moment as the swirl, and since the wash covers every pixel while the
  // swirl only moves them, the wash was all the eye saw.
  float gCov = srcCovGate(uv, dot(plain, LUMA));
  float gSub = uCovSub;
  // Displacement scales with the gate: ONE sample per pixel, so winding the
  // fold down never leaves a ghosted double image (see coverage.ts).
  finalUV = mix(uv, finalUV, gCov);
  vec3 col = getSample(finalUV);
  float luma = dot(col, LUMA);

  // ── Thematic Mapping ──
  vec3 themed = col;
  if (uTheme == 1) { // Monochrome
    themed = vec3(luma);
  } else if (uTheme == 2) { // Oil Spill
    // Map luma to a psychedelic iridescent spectrum
    vec3 oilCol = 0.5 + 0.5 * cos(6.2831 * (luma + vec3(0.0, 0.33, 0.67) + speed * 0.2));
    // Enhance contrast and blend
    oilCol = smoothstep(0.1, 0.9, oilCol);
    themed = mix(themed, oilCol * 1.5, 0.8);

    // Add specular reflection to the folds (using derivative of noise)
    float fold = abs(snoise(vec3(q * 10.0, speed)));
    themed += vec3(0.8, 0.9, 1.0) * pow(1.0 - fold, 8.0) * 0.5;
  } else if (uTheme == 3) { // Gold Vein
    // Base is dark, rich marble
    themed = mix(vec3(0.05, 0.05, 0.08), vec3(0.2, 0.2, 0.25), luma);

    // The "veins" exist where the noise crosses zero (the folds)
    float fold = abs(snoise(vec3(q * 5.0, speed)));
    // Isolate sharp edges
    float veinMask = smoothstep(0.05, 0.0, fold);

    // Give veins a metallic gold color
    vec3 gold = vec3(1.0, 0.8, 0.3);

    // Add specular highlight to veins based on luma
    gold += vec3(1.0, 0.9, 0.7) * smoothstep(0.5, 1.0, luma) * 2.0;

    themed = mix(themed, gold, veinMask);
  }
  // If uTheme == 0 (Source), themed stays the folded sample.
  col = mix(col, themed, gSub);

  // Very subtle vignette — part of the themed plate, so it rides the substrate
  // stage with it rather than dimming photo the marble hasn't reached.
  //
  // d is normalised by the centre→corner distance (0.7071 in UV space) so the
  // corners land at exactly 1.0. Raw distance topped out at 0.707, where the
  // old smoothstep(0.8, 0.2, d) evaluated to ~0.065 and crushed all four
  // corners to near-black — the opposite of subtle. Falloff now starts past
  // mid-radius and the darkening is capped at VIG_MAX.
  const float VIG_MAX = 0.12;
  float d = distance(vUV, vec2(0.5)) / 0.70710678;
  col *= mix(1.0, 1.0 - VIG_MAX * smoothstep(0.55, 1.0, d), gSub);

  outColor = vec4(col, 1.0);
}`,Q=!1,ee=null,et=null,ea=null,eo=null,er=null,ei={};function en(e,t,a){let o=e.createShader(t);return(e.shaderSource(o,a),e.compileShader(o),e.getShaderParameter(o,e.COMPILE_STATUS))?o:(console.error("marble shader:",e.getShaderInfoLog(o)),null)}let es="marble";function el(){(0,h.releaseContext)(et),(0,h.forgetGL)(es),Q=!1,ee=null,et=null,ea=null,eo=null,er=null}e.s(["renderMarble",0,function(e,t,a,o,n,s=1){if(!e.source||!function(){if(Q)return!1;if(et&&!et.isContextLost())return(0,h.touchGL)(es,el),!0;if(et&&el(),"u"<typeof document)return!1;try{(ee=document.createElement("canvas")).addEventListener("webglcontextlost",e=>{e.preventDefault(),el()}),(0,h.touchGL)(es,el);let e=ee.getContext("webgl2",{alpha:!0,depth:!1,stencil:!1,premultipliedAlpha:!1});if(!e)return Q=!0,!1;let t=en(e,e.VERTEX_SHADER,J),a=en(e,e.FRAGMENT_SHADER,Z);if(!t||!a)return Q=!0,!1;let o=e.createProgram();if(e.attachShader(o,t),e.attachShader(o,a),e.linkProgram(o),!e.getProgramParameter(o,e.LINK_STATUS))return console.error("marble link:",e.getProgramInfoLog(o)),Q=!0,!1;for(let t of["uSrc","uRes","uTime","uTurbulence","uViscosity","uDetail","uFlow","uTheme","uContrast","uBright","uInvert","uCovC","uCovP","uCovT","uCovSub"])ei[t]=e.getUniformLocation(o,t);let r=e.createVertexArray();e.bindVertexArray(r);let i=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,i),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0);let n=e.createTexture();return e.bindTexture(e.TEXTURE_2D,n),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),eo=n,er=o,et=e,ea=r,!0}catch(e){return console.error("marble init:",e),Q=!0,!1}}())return;let l=et;(ee.width!==a||ee.height!==o)&&(ee.width=a,ee.height=o),l.viewport(0,0,a,o),l.clearColor(0,0,0,0),l.clear(l.COLOR_BUFFER_BIT),l.useProgram(er),l.bindVertexArray(ea),l.activeTexture(l.TEXTURE0),l.bindTexture(l.TEXTURE_2D,eo),(0,d.uploadSourceTex)(l,eo,e,(0,u.effectFrame)(e)),l.uniform1i(ei.uSrc,0),l.uniform2f(ei.uRes,a,o);let c=e.animated;l.uniform1f(ei.uTime,c?(n||0)/Math.max(300,e.animSpeed||3e3)*(0,i.animAmount)(e,n):0);let f=0;"monochrome"===e.marbleTheme?f=1:"oilspill"===e.marbleTheme?f=2:"goldvein"===e.marbleTheme&&(f=3),l.uniform1i(ei.uTheme,f),l.uniform1f(ei.uTurbulence,(e.marbleTurbulence??50)/100),l.uniform1f(ei.uViscosity,(e.marbleViscosity??40)/100),l.uniform1f(ei.uDetail,(e.marbleDetail??60)/100),l.uniform1f(ei.uFlow,1);let m=(0,r.covStagedGLUniforms)(e,a,o,!1);l.uniform2f(ei.uCovC,m.c[0],m.c[1]),l.uniform4f(ei.uCovP,m.p[0],m.p[1],m.p[2],m.p[3]),l.uniform1f(ei.uCovT,m.t),l.uniform1f(ei.uCovSub,m.sub);let p=259*(e.contrast+255)/(255*(259-e.contrast));l.uniform1f(ei.uContrast,p),l.uniform1f(ei.uBright,e.brightness/100),l.uniform1f(ei.uInvert,+!!e.invert),l.drawArrays(l.TRIANGLES,0,3),t.drawImage(ee,0,0)}],72632);let ec=`#version 300 es
layout(location=0) in vec2 aPos;
out vec2 vUV;
void main() {
  vUV = aPos * 0.5 + 0.5;
  vUV.y = 1.0 - vUV.y;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`,eu=`#version 300 es
precision highp float;
in vec2 vUV;
out vec4 outColor;
uniform sampler2D uSrc;
uniform vec2 uRes;
uniform float uTime;

uniform float uLength;
uniform vec2  uDir;          // unit wind direction (screen space, y-down)
uniform float uThreshold;
uniform float uGlow;
uniform float uTurb;         // turbulence 0..1
uniform float uWave;         // 0..1 coherent curl, ramps toward the streak end
uniform float uDispersion;
uniform float uDecay;        // 0..1 streak falloff (0=long trails, 1=quick fade)

uniform float uContrast;
uniform float uBright;
uniform float uInvert;

const vec3 LUMA = vec3(0.299, 0.587, 0.114);

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 345.45));
  p += dot(p, p + 34.345);
  return fract(p.x * p.y);
}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

vec3 getSample(vec2 uv) {
  vec3 c = texture(uSrc, clamp(uv, 0.0, 1.0)).rgb;
  c = (c - 0.5) * uContrast + 0.5 + uBright;
  if (uInvert > 0.5) c = 1.0 - c;
  return c;
}

void main() {
  vec2 uv = vUV;
  vec3 base = getSample(uv);

  float aspect = uRes.x / uRes.y;
  vec2 aspFwd  = vec2(aspect, 1.0);      // uv -> square flow space
  vec2 aspBack = vec2(1.0 / aspect, 1.0); // flow-space offset -> uv

  // Gather the light that lives *upstream* (along -dir) so bright pixels
  // trail a long comet tail in the +dir wind direction.
  vec2 dir  = normalize(uDir + vec2(1e-6));
  vec2 perp = vec2(-dir.y, dir.x);

  const int STEPS = 128;
  float maxDist = uLength * 2.2;   // uv units — how far the smear reaches

  // Per-pixel jitter breaks up banding in the march.
  float jitter = hash(uv * uRes + uTime) - 0.5;

  // (1) SMEAR — a one-sided directional motion blur of the WHOLE frame. Every
  //     pixel is a weighted average of what sits upstream (along -dir), so the
  //     entire image (subject, background, band) trails forward in the wind.
  // (2) GLOW — an additive boost from bright pixels only, so light sources bleed
  //     a hotter, longer streak on top of the smear.
  vec3 smear = vec3(0.0);
  float smW  = 0.0;
  vec3 glow  = vec3(0.0);

  // Falloff / decay: how fast the streak fades over distance. Low decay = a
  // gentle taper (long, far-reaching trails); high decay = a steep taper
  // (short, tight glints). Drives both the smear tail and the glow comet.
  float smearFall = mix(1.0, 5.5, uDecay);   // exp rate of the smear tail
  float glowFall  = mix(0.6, 3.8, uDecay);   // power taper of the glow comet

  for (int i = 0; i < STEPS; i++) {
    float t = (float(i) + 0.5 + jitter) / float(STEPS);   // 0..1
    float dist = t * maxDist;

    // Gentle turbulent sway — a slow curl that grows with distance and drifts
    // over time. Stays near-straight at low turbulence so the smear reads clean.
    float flow = vnoise(uv * aspFwd * 2.2 + dir * dist * 2.6
                        - vec2(uTime * 0.5, uTime * 0.12));
    float sway = (flow - 0.5) * uTurb * dist * 0.4;

    // Waviness — a COHERENT sideways bend, unlike the noise sway above.
    // The amplitude ramps with t so the tap next to the source barely moves and
    // the far end of the trail swings wide — the streak leaves straight and
    // curls as it travels, which is what makes the drift read as wind rather
    // than as a rigid smear. The ramp is pow(t, 1.2), near-linear, NOT t\xb2: the
    // smear weight is exp(-t * smearFall) and the glow taper is pow(1-t, …), so
    // the last third of the march is nearly transparent. A quadratic ramp puts
    // the whole bend out there where nothing is bright enough to show it.
    float waveAmp = maxDist * 0.45;
    // Phase is keyed off the pixel's position ACROSS the wind, so neighbouring
    // streaks bend in step instead of each curling on its own — the frame gets
    // one flowing ribbon field. The t term adds a single S along each streak's
    // own length; uTime travels the whole wave downwind when animated.
    float wavePhase = dot(uv * aspFwd, perp) * 8.0 + t * 2.6 + uTime * 1.6;
    float wave = sin(wavePhase) * uWave * waveAmp * pow(t, 1.2);

    vec2 off = (-dir * dist + perp * (sway + wave)) * aspBack;

    // Chromatic dispersion pulls R/B apart along the streak.
    vec2 dofs = dir * (uDispersion * 0.08 * dist) * aspBack;
    vec3 samp = vec3(
      getSample(uv + off - dofs).r,
      getSample(uv + off).g,
      getSample(uv + off + dofs).b
    );

    // Front-loaded weight: near samples dominate (keeps the source edge crisp)
    // while a long exponential tail drags the whole frame into a soft trail.
    float wSmear = exp(-t * smearFall);
    smear += samp * wSmear;
    smW   += wSmear;

    // Bright pixels (by MAX channel so a saturated red band still counts) emit
    // a comet-tail glow with a smooth taper.
    float bright   = max(max(samp.r, samp.g), samp.b);
    float glowMask = smoothstep(uThreshold, uThreshold + 0.25, bright);
    glow += samp * glowMask * pow(1.0 - t, glowFall);
  }

  smear /= max(smW, 1e-3);
  vec3 windGlow = glow * (uGlow * 6.0 / float(STEPS));

  // Keep the ORIGINAL sharp — max() lets the crisp base win wherever it has
  // content, and the directional blur only shows where it bleeds forward past
  // the source into darker regions ahead. The image is extended by a blur, not
  // itself blurred.
  vec3 sm  = clamp(smear, 0.0, 1.0);
  vec3 ext = max(clamp(base, 0.0, 1.0), sm);

  // Screen the hot glow over the extension so bright trails punch.
  vec3 g   = clamp(windGlow, 0.0, 1.0);
  vec3 col = 1.0 - (1.0 - ext) * (1.0 - g);

  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`,eh=!1,ef=null,ed=null,em=null,ep=null,eg=null,ev={},ex=["uSrc","uRes","uTime","uLength","uDir","uThreshold","uGlow","uTurb","uWave","uDispersion","uDecay","uContrast","uBright","uInvert"];function eb(e,t,a){let o=e.createShader(t);return(e.shaderSource(o,a),e.compileShader(o),e.getShaderParameter(o,e.COMPILE_STATUS))?o:(console.error("lightwind shader:",e.getShaderInfoLog(o)),null)}let ew="lightwind";function ey(){(0,h.releaseContext)(ed),(0,h.forgetGL)(ew),eh=!1,ef=null,ed=null,em=null,ep=null,eg=null}function eT(e){return Math.max(0,Math.min(1,e))}e.s(["renderLightwind",0,function(e,t,a,o,n,s){if(!function(){if(eh)return!1;if(ed&&!ed.isContextLost())return(0,h.touchGL)(ew,ey),!0;ed&&ey();try{(ef=document.createElement("canvas")).addEventListener("webglcontextlost",e=>{e.preventDefault(),ey()}),(0,h.touchGL)(ew,ey);let e=ef.getContext("webgl2",{alpha:!1,antialias:!1,depth:!1,stencil:!1,premultipliedAlpha:!1});if(!e)return eh=!0,!1;let t=eb(e,e.VERTEX_SHADER,ec),a=eb(e,e.FRAGMENT_SHADER,eu);if(!t||!a)return eh=!0,!1;let o=e.createProgram();if(e.attachShader(o,t),e.attachShader(o,a),e.linkProgram(o),!e.getProgramParameter(o,e.LINK_STATUS))return console.error("lightwind link:",e.getProgramInfoLog(o)),eh=!0,!1;for(let t of(e.useProgram(o),ex))ev[t]=e.getUniformLocation(o,t);let r=e.createVertexArray();e.bindVertexArray(r);let i=e.createBuffer();return e.bindBuffer(e.ARRAY_BUFFER,i),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0),eg=e.createTexture(),e.bindTexture(e.TEXTURE_2D,eg),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),ed=e,em=o,ep=r,!0}catch(e){return console.error("lightwind init:",e),eh=!0,!1}}())return;let l=ed,c=(0,u.effectFrame)(e)||e._bgFrameSource||e.source;if(!c)return;(ef.width!==a||ef.height!==o)&&(ef.width=a,ef.height=o),l.activeTexture(l.TEXTURE0),l.bindTexture(l.TEXTURE_2D,eg),(0,d.uploadSourceTex)(l,eg,e,c);let f=259*(e.contrast+255)/(255*(259-e.contrast)),m=!!e.animated&&null!=n,p=Math.max(300,e.animSpeed||3e3),g=m?n/p*2*(0,i.animAmount)(e,n):0;l.viewport(0,0,a,o),l.useProgram(em),l.bindVertexArray(ep),l.uniform1i(ev.uSrc,0),l.uniform2f(ev.uRes,a,o),l.uniform1f(ev.uTime,g);let v=(0,r.coverageAmount)(e),x=(e.lightwindAngle??0)*Math.PI/180;l.uniform1f(ev.uLength,eT((e.lightwindLength??70)/100)*v),l.uniform2f(ev.uDir,Math.cos(x),Math.sin(x)),l.uniform1f(ev.uThreshold,eT((e.lightwindThreshold??40)/100)),l.uniform1f(ev.uGlow,2*eT((e.lightwindGlow??55)/100)*v),l.uniform1f(ev.uTurb,.12),l.uniform1f(ev.uWave,eT((e.lightwindWave??25)/100)*v),l.uniform1f(ev.uDispersion,.18),l.uniform1f(ev.uDecay,eT((e.lightwindDecay??35)/100)),l.uniform1f(ev.uContrast,f),l.uniform1f(ev.uBright,e.brightness/100),l.uniform1f(ev.uInvert,+!!e.invert),l.drawArrays(l.TRIANGLES,0,3),t.drawImage(ef,0,0)}],63238)}],
[[30787], e=>{"use strict";var t=e.i(88884),a=e.i(24092);let r=[],o=null,l=null;function n(e){return e<0?0:e>255?255:e}e.s(["sampleFrame",0,function(e,i,s,u={}){if(!e.source||i<1||s<1)return null;let c=!!u.tone,h=u.blurPx||0,f=(0,t.effectFrame)(e)??e.source,d=`${(0,a.sourceTexKey)(e,f)}|${i}x${s}|b${h}|`+(c?`t${e.contrast}|${e.brightness}|${+!!e.invert}`:"t0");for(let e=0;e<r.length;e++)if(r[e].key===d){let t=r[e];return e>0&&(r.splice(e,1),r.unshift(t)),t.data}if(o||(l=(o=document.createElement("canvas")).getContext("2d",{willReadFrequently:!0})),!l)return null;(o.width!==i||o.height!==s)&&(o.width=i,o.height=s),l.filter=h>=.05?`blur(${h.toFixed(1)}px)`:"none",l.clearRect(0,0,i,s);try{l.drawImage(f,0,0,i,s)}catch{return l.filter="none",null}l.filter="none";let m=l.getImageData(0,0,i,s).data;if(c){let t=e.contrast||0,a=259*(t+255)/(255*(259-t)),r=e.brightness/100*255,o=e.invert;for(let e=0;e<m.length;e+=4){let t=m[e],l=m[e+1],i=m[e+2];o&&(t=255-t,l=255-l,i=255-i),m[e]=n(a*(t-128)+128+r),m[e+1]=n(a*(l-128)+128+r),m[e+2]=n(a*(i-128)+128+r)}}return r.unshift({key:d,data:m}),r.length>4&&(r.length=4),m}])}],
[[35022], t=>{"use strict";var e=t.i(15267);let l=new Float32Array(4097);for(let t=0;t<=4096;t++){let e=t/4096;l[t]=e<=0?0:e>=1?1:.5-Math.sin(Math.asin(1-2*e)/3)}function r(t){if(t<=0)return 0;if(t>=1)return 1;let e=4096*t,r=0|e;return l[r]+(l[r+1]-l[r])*(e-r)}function a(t){return t<=0?0:t>=1?1:t*t*(3-2*t)}let n=null,o=[0,1,1,1,0,-1,-1,-1],i=[-1,-1,0,1,1,1,0,-1];function h(t,e,l,r,a,n,o,i,h,f,s){let u=s?.5:1,d=Math.ceil(h/48),p=Math.ceil(f/48),c=new Map;for(let n=0;n<t;n++)for(let[t,o]of[[e[n],l[n]],[r[n],a[n]]]){let e=Math.min(p-1,o/48|0)*d+Math.min(d-1,t/48|0),l=c.get(e);l?l[l.length-1]!==n&&l.push(n):c.set(e,[n])}let g=new Uint8Array(t),m=new Uint8Array(t),y=[],w=[],x=n,M=o;for(let n=t;n>0;n--){let t=Math.min(d-1,Math.max(0,x/48|0)),n=Math.min(p-1,Math.max(0,M/48|0)),o=x*i.vx+M*i.vy,h=-1,f=1/0,A=0,S=0;for(let m=0;m<=Math.max(d,p)&&(!(h>=0)||!((m-1)*48*u>f));m++)for(let u=n-m;u<=n+m;u++)if(!(u<0)&&!(u>=p))for(let p=t-m;p<=t+m;p++){if(p<0||p>=d||Math.abs(p-t)!==m&&Math.abs(u-n)!==m)continue;let y=c.get(u*d+p);if(y)for(let t of y){if(g[t])continue;let n=e[t]-x,u=l[t]-M,d=r[t]-x,p=a[t]-M,c=Math.sqrt(n*n+u*u),m=Math.sqrt(d*d+p*p),y=c+1.5*Math.max(0,o-(e[t]*i.vx+l[t]*i.vy)),w=m+1.5*Math.max(0,o-(r[t]*i.vx+a[t]*i.vy)),b=Math.min(y,w)*(s?s[t]:1);(b<f||b===f&&t<h)&&(f=b,h=t,A=+(w<y),S=w<y?m:c)}}g[h]=1,m[h]=A,y.push(h),w.push(S),x=A?e[h]:r[h],M=A?l[h]:a[h]}return{order:y,rev:m,air:w}}function f(t,e){let l=0,r=t.length-1,a=-1;for(;l<=r;){let n=l+r>>1;t[n]<=e?(a=n,l=n+1):r=n-1}return a}function s(t,e,l,r,a,n,o){let i,h=(r-t.hatchT[e])/.003;h=h<=0?0:h>=1?a:h*a;let f=t.drawT[e];i=f<0?h:(i=(l-f)/.003)<=0?0:i>=1?a:i*a;let s=t.b1[e]-t.tau*t.b2[e],u=s>=t.eps?1:1+Math.tanh(t.phi*(s-t.eps));u<0?u=0:u>1&&(u=1);let d=1-n*(1-i);return(d>=1?u:1-(1-u)*d)*(1-o*(1-n*(1-h))*(1-(.2+.8*t.lum[e])))*255}let u=new WeakMap,d=new Map;t.s(["SKETCH_CYCLES",0,4,"SKETCH_SOFT",0,.003,"buildSketchPlan",0,function(t,l,a,f,s,u,d,p,c,g){let m=f*s,y=(0,e.perfStart)(),w=function(t,e){if(!n||n.w!==t||n.h!==e){let l=t*e;n={w:t,h:e,T:new Float64Array(l),ink:new Uint8Array(l),label:new Int32Array(l),queue:new Int32Array(l),skel:new Uint8Array(l),seen:new Uint8Array(l),soft:new Uint8Array(l),seg:new Int32Array(l),pad:new Uint8Array((t+2)*(e+2))}}return n}(f,s),x=w.T,M=w.ink,A=p+Math.atanh(-.4)/d,S=p+Math.atanh(.97-1)/d;for(let e=0;e<m;e++){let r=t[e]-u*l[e];if(r<S){let t=1+Math.tanh(d*(r-p));t<0&&(t=0),x[e]=t,M[e]=r<A?1:2}else M[e]=0}(0,e.perfEnd)("plan.ink",y),y=(0,e.perfStart)();let b=w.label.fill(-1),v=w.queue,I=[];for(let t=0;t<m;t++){if(1!==M[t]||-1!==b[t])continue;let e=I.length,l=0,r=0;for(v[r++]=t,b[t]=e;l<r;){let t=v[l++],a=t%f,n=(t-a)/f;for(let t=0;t<8;t++){let l=a+o[t],h=n+i[t];if(l<0||h<0||l>=f||h>=s)continue;let u=h*f+l;1===M[u]&&-1===b[u]&&(b[u]=e,v[r++]=u)}}I.push(r)}let T=w.skel;for(let t=0;t<m;t++)T[t]=+(1===M[t]);!function(t,e,l,r){let a=e+2;r.fill(0);let n=0;for(let o=0;o<l;o++)for(let l=0;l<e;l++)t[o*e+l]&&(r[(o+1)*a+l+1]=1,n++);let o=new Int32Array(n),i=0;for(let t=0;t<r.length;t++)r[t]&&(o[i++]=t);let h=new Int32Array(n);for(let t=!0;t;){t=!1;for(let e=0;e<2;e++){let l=0;for(let t=0;t<i;t++){let n=o[t];if(!r[n])continue;let i=r[n-a],f=r[n-a+1],s=r[n+1],u=r[n+a+1],d=r[n+a],p=r[n+a-1],c=r[n-1],g=r[n-a-1],m=i+f+s+u+d+p+c+g;!(m<2)&&!(m>6)&&1===+(i<f)+ +(f<s)+ +(s<u)+ +(u<d)+ +(d<p)+ +(p<c)+ +(c<g)+ +(g<i)&&((0===e?i&s&d|s&d&c:i&s&c|i&d&c)||(h[l++]=n))}if(l){t=!0;for(let t=0;t<l;t++)r[h[t]]=0}}if(t){let t=0;for(let e=0;e<i;e++)r[o[e]]&&(o[t++]=o[e]);i=t}}t.fill(0);for(let l=0;l<i;l++){let r=o[l];t[((r/a|0)-1)*e+(r%a-1)]=1}new Int32Array(0)}(T,f,s,w.pad);let C=new Int32Array(I.length);for(let t=0;t<m;t++)T[t]&&C[b[t]]++;let F=t=>I[t]/Math.max(1,C[t])>7,q=0;for(let t=0;t<m;t++)T[t]&&(F(b[t])?T[t]=0:q++);let k=new Int32Array(q);for(let t=0,e=0;t<m;t++)T[t]&&(k[e++]=t);(0,e.perfEnd)("plan.label+thin",y),y=(0,e.perfStart)();let P=w.seen.fill(0),E=t=>{let e=t%f,l=(t-e)/f,r=0;for(let t=0;t<8;t++){let a=e+o[t],n=l+i[t];a>=0&&n>=0&&a<f&&n<s&&T[n*f+a]&&r++}return r},D=[],B=(t,e)=>{let l=e>=0?[e,t]:[t];P[t]=1;let r=t,a=0,n=0;for(e>=0&&(a=t%f-e%f,n=(t/f|0)-(e/f|0));;){let t=r%f,e=(r-t)/f,h=-1,u=-1/0;for(let l=0;l<8;l++){let r=t+o[l],d=e+i[l];if(r<0||d<0||r>=f||d>=s)continue;let p=d*f+r;if(!T[p]||P[p])continue;let c=o[l]*a+i[l]*n-(o[l]&&i[l]?.01:0);c>u&&(u=c,h=p)}if(h<0)break;a=h%f-t,n=(h/f|0)-e,P[h]=1,l.push(h),r=h}D.push(l)};for(let t=0;t<q;t++){let e=k[t];!P[e]&&1>=E(e)&&B(e,-1)}for(let t=!0;t;){t=!1;for(let e=0;e<q;e++){let l=k[e];if(P[l])continue;let r=l%f,a=(l-r)/f,n=-1;for(let t=0;t<8&&n<0;t++){let e=r+o[t],l=a+i[t];e>=0&&l>=0&&e<f&&l<s&&P[l*f+e]&&(n=l*f+e)}n>=0&&(B(l,n),t=!0)}if(!t){for(let e=0;e<q;e++)if(!P[k[e]]){B(k[e],-1),t=!0;break}}}(0,e.perfEnd)("plan.trace",y),y=(0,e.perfStart)();let O=D.length,U=new Float64Array(O),L=new Float64Array(O),$=new Float64Array(O),R=new Float64Array(O);for(let t=0;t<O;t++){let e=D[t][0],l=D[t][D[t].length-1];U[t]=e%f,L[t]=e/f|0,$[t]=l%f,R[t]=l/f|0}let _=[],G=[];for(let t=0;t<O;t++)(D[t].length>=24?_:G).push(t);let K=g.vx>0?0:g.vx<0?f-1:f/2,j=g.vy>0?0:g.vy<0?s-1:s/2,z=(t,e,l)=>{let r=e=>t.map(t=>e[t]),a=h(t.length,r(U),r(L),r($),r(R),e,l,g,f,s);return{order:a.order.map(e=>t[e]),rev:a.order.map(t=>a.rev[t]),air:a.air}},H=z(_,K,j),Q=K,V=j;if(H.order.length){let t=H.order[H.order.length-1],e=H.rev[H.rev.length-1];Q=e?U[t]:$[t],V=e?L[t]:R[t]}let W=z(G,Q,V),Y=_.length&&G.length?.75:+!!_.length,J=new Float64Array(O),N=new Float64Array(O),X=new Int32Array(O),Z=new Int32Array(O),tt=new Int32Array(D.reduce((t,e)=>t+e.length,0)),te=0,tl=0,tr=(t,e,l)=>{let r=0;for(let e=0;e<t.order.length;e++)r+=5+.3*t.air[e]+8+D[t.order[e]].length;let a=0;for(let n=0;n<t.order.length;n++){let o=D[t.order[n]];a+=5+.3*t.air[n];let i=8+o.length;if(J[te]=e+a/r*l,N[te]=i/r*l,X[te]=tl,Z[te]=o.length,t.rev[n])for(let t=o.length-1;t>=0;t--)tt[tl++]=o[t];else for(let t=0;t<o.length;t++)tt[tl++]=o[t];te++,a+=i}};tr(H,0,Y),tr(W,Y,1-Y),(0,e.perfEnd)("plan.strokes",y),y=(0,e.perfStart)();let ta=new Float32Array(m).fill(-1),tn=w.soft,to=0,ti=0;for(let t=0;t<O;t++){let e=Z[t];for(let l=0;l<e;l++){let a=tt[X[t]+l];ta[a]>=0||(ta[a]=J[t]+N[t]*r(e>1?l/(e-1):1),tn[a]=0,v[ti++]=a)}}for(;to<ti;){let t=v[to++],e=t%f,l=(t-e)/f;for(let r=0;r<8;r++){let a=e+o[r],n=l+i[r];if(a<0||n<0||a>=f||n>=s)continue;let h=n*f+a;if(!(ta[h]>=0)){if(1===M[h]){if(F(b[h]))continue;tn[h]=0}else{if(2!==M[h]||tn[t]>=4)continue;tn[h]=tn[t]+1}ta[h]=ta[t],v[ti++]=h}}}for(let t=0;t<m;t++)ta[t]<0&&(ta[t]=-2);(0,e.perfEnd)("plan.inkTimes",y),y=(0,e.perfStart)();let th=Math.max(3,Math.round(Math.min(f,s)/220)),tf=11*th,ts=Math.ceil((f+s)/th),tu=Math.ceil((f+s+tf)/tf)+1,td=ts*tu,tp=new Float64Array(ts);for(let t=0;t<ts;t++){let e=Math.imul(t+1,0x9e3779b1);e=Math.imul(e^e>>>15,0x85ebca6b),e^=e>>>13,tp[t]=(e>>>0)/0x100000000*tf}let tc=1/th,tg=1/tf,tm=(t,e)=>{let l=(t+e)*tc|0;return l*tu+((t-e+s+tp[l])*tg|0)},ty=w.seg,tw=new Float64Array(td),tx=new Int32Array(td),tM=new Float64Array(td).fill(1/0),tA=new Float64Array(td).fill(-1/0);for(let t=0;t<s;t++)for(let e=0;e<f;e++){let l=t*f+e,r=tm(e,t);ty[l]=r,tw[r]+=c*(1-(.2+.8*a[l]))+(-2===ta[l]&&M[l]?1-x[l]:0),tx[r]++;let n=e-t;n<tM[r]&&(tM[r]=n),n>tA[r]&&(tA[r]=n)}let tS=[[],[]];for(let t=0;t<td;t++)tx[t]&&tw[t]/tx[t]>=.02&&tS[t/tu&1].push(t);let tb=(t,e)=>(((t/tu|0)+.5)*th+e)/2,tv=(t,e)=>(((t/tu|0)+.5)*th-e)/2,tI=new Float64Array(td),tT=new Float64Array(td),tC=new Uint8Array(td),tF=[],tq=Q,tk=V,tP=[.55,.45];for(let t=0,e=0;t<2;e+=tP[t],t++){let l=tS[t];if(!l.length)continue;let r=new Map;for(let t of l){let e=((t/tu>>1)/7|0)*tu+t%tu,l=r.get(e);l?l.push(t):r.set(e,[t])}let a=[...r.values()],n=t=>(tM[t]+tA[t])/2,o=a.map(t=>t.reduce((t,e)=>t+tb(e,n(e)),0)/t.length),i=a.map(t=>t.reduce((t,e)=>t+tv(e,n(e)),0)/t.length),u=a.map(t=>{let e=Math.imul(t[0]+7,0x27d4eb2d);return e=Math.imul(e^e>>>15,0x165667b1),.6+((e^=e>>>13)>>>0)/0x100000000*.8}),d=h(a.length,o,i,o,i,tq,tk,g,f,s,u),p=[],c=[],m=[],y=tq,w=tk;for(let t of d.order){let e=a[t].slice().sort((t,e)=>t-e),l=e[0],r=e[e.length-1];Math.hypot(tb(r,n(r))-y,tv(r,n(r))-w)<Math.hypot(tb(l,n(l))-y,tv(l,n(l))-w)&&e.reverse();for(let t=0;t<e.length;t++){let l=e[t],r=tb(l,tA[l]),a=tv(l,tA[l]),n=tb(l,tM[l]),o=tv(l,tM[l]),i=+(Math.hypot(n-y,o-w)<Math.hypot(r-y,a-w)),h=Math.hypot((i?n:r)-y,(i?o:a)-w);m.push(0===t?5+.3*h:.75+.3*h*.5),p.push(l),c.push(i),y=i?r:n,w=i?a:o}}let x=0,M=p.map(t=>3+(tA[t]-tM[t])*Math.SQRT1_2*.5);for(let t=0;t<p.length;t++)x+=m[t]+M[t];let A=0;for(let l=0;l<p.length;l++){let r=p[l];A+=m[l],tI[r]=e+A/x*tP[t],tT[r]=M[l]/x*tP[t],tC[r]=c[l],tF.push(r),A+=M[l]}tq=y,tk=w}let tE=new Float32Array(m);for(let t=0;t<s;t++)for(let e=0;e<f;e++){let l=t*f+e,a=ty[l];if(0===tT[a]){tE[l]=0;continue}let n=tA[a]-tM[a],o=n>0?(tA[a]-(e-t))/n:1;tC[a]&&(o=1-o),tE[l]=tI[a]+tT[a]*r(o)}let tD=tF.length,tB=new Float64Array(tD),tO=new Float64Array(tD),tU=new Float32Array(tD),tL=new Float32Array(tD),t$=new Float32Array(tD),tR=new Float32Array(tD);for(let t=0;t<tD;t++){let e=tF[t],l=tC[e];tB[t]=tI[e],tO[t]=tT[e];let r=l?tM[e]:tA[e],a=l?tA[e]:tM[e];tU[t]=tb(e,r),tL[t]=tv(e,r),t$[t]=tb(e,a),tR[t]=tv(e,a)}(0,e.perfEnd)("plan.hatch",y),y=(0,e.perfStart)();let t_=t=>{let e=new Int32Array(4097),l=w.seg;for(let r=0;r<m;r++){let a=t[r];if(a<0){l[r]=-1;continue}let n=a>=1?4095:4096*a|0;l[r]=n,e[n+1]++}for(let t=0;t<4096;t++)e[t+1]+=e[t];let r=e.slice(0,4096),a=new Int32Array(e[4096]);for(let t=0;t<m;t++){let e=l[t];e>=0&&(a[r[e]++]=t)}return{start:e,idx:a}},tG=t_(ta),tK=t_(tE);return(0,e.perfEnd)("plan.buckets",y),{b1:t,b2:l,lum:a,tau:u,phi:d,eps:p,lineStart:tG.start,lineIdx:tG.idx,hatchStart:tK.start,hatchIdx:tK.idx,drawT:ta,hatchT:tE,sStart:J.subarray(0,te),sDur:N.subarray(0,te),sOff:X.subarray(0,te),sLen:Z.subarray(0,te),pts:tt,hStart:tB,hDur:tO,hAx:tU,hAy:tL,hBx:t$,hBy:tR,w:f,h:s}},"drawBlankSketch",0,function(t,e,l){let{w:r,h:a}=e;if(l>=1){t.save(),t.globalCompositeOperation="source-over",t.globalAlpha=1,t.fillStyle="#fff",t.fillRect(0,0,r,a),t.restore();return}let n=t.createImageData(r,a),o=n.data,i={b1:e.b1,b2:e.b2,lum:e.lum,tau:e.tau,phi:e.phi,eps:e.eps,drawT:{length:0},hatchT:null};for(let t=0,n=0;t<r*a;t++,n+=4){let r=i.b1[t]-i.tau*i.b2[t],a=r>=i.eps?1:1+Math.tanh(i.phi*(r-i.eps));a<0?a=0:a>1&&(a=1);let h=1-l,f=(1-(1-a)*h)*(1-e.shading*h*(1-(.2+.8*i.lum[t])))*255;o[n]=f,o[n+1]=f,o[n+2]=f,o[n+3]=255}t.putImageData(n,0,0)},"drawSketchFrame",0,function(t,e,l,r,a,n,o){let{w:i,h}=e,f=i*h,d=u.get(e);if(!d){let t=document.createElement("canvas");t.width=i,t.height=h;let l=t.getContext("2d"),r=(d={canvas:t,ctx:l,img:l.createImageData(i,h),valid:!1,q:0,qh:0,amt:-1,shading:-1,start:null,startCanvas:null,startAmt:-1}).img.data;for(let t=3;t<r.length;t+=4)r[t]=255;u.set(e,d)}let p=d.img.data,c=(t,r)=>{for(let a=0,n=0;a<f;a++,n+=4){let i=s(e,a,t,r,1,l,o);p[n]=i,p[n+1]=i,p[n+2]=i}};if(!d.start||d.startAmt!==l||d.shading!==o){c(0,0),d.start=p.slice();let t=document.createElement("canvas");t.width=i,t.height=h,t.getContext("2d").putImageData(d.img,0,0),d.startCanvas=t,d.startAmt=l,d.valid=!0,d.q=0,d.qh=0,d.amt=l,d.shading=o,d.ctx.putImageData(d.img,0,0)}let g=n<1,m=g?1.003:r,y=g?1.003:a,w=i,x=h,M=-1,A=-1;if(d.valid&&l===d.amt&&o===d.shading){(m<d.q||y<d.qh)&&(p.set(d.start),d.q=0,d.qh=0,w=0,x=0,M=i-1,A=h-1);let t=(t,r,a,n)=>{let h=Math.max(0,Math.min(4095,Math.floor(4096*a))),f=Math.max(0,Math.min(4095,Math.floor(4096*n)));for(let a=t[h],n=t[f+1];a<n;a++){let t=r[a],n=t<<2,h=s(e,t,m,y,1,l,o);p[n]=h,p[n+1]=h,p[n+2]=h;let f=t%i,u=(t-f)/i;f<w&&(w=f),f>M&&(M=f),u<x&&(x=u),u>A&&(A=u)}};m>d.q&&t(e.lineStart,e.lineIdx,d.q-.003,m),y>d.qh&&t(e.hatchStart,e.hatchIdx,d.qh-.003,y)}else c(m,y),w=0,x=0,M=i-1,A=h-1;(M>=w&&d.ctx.putImageData(d.img,0,0,w,x,M-w+1,A-x+1),d.valid=!0,d.q=m,d.qh=y,d.amt=l,d.shading=o,g)?(t.save(),t.globalCompositeOperation="source-over",t.globalAlpha=1,t.drawImage(d.startCanvas,0,0),n>0&&(t.globalAlpha=n,t.drawImage(d.canvas,0,0)),t.restore()):t.drawImage(d.canvas,0,0)},"penAt",0,function(t,e,l){let{w:r}=t;if("line"===e){let e=t.sStart.length;if(!e)return null;let n=f(t.sStart,l),o=(e,l)=>{let a=t.pts[t.sOff[e]+l];return[a%r,a/r|0]};if(n>=0&&l<=t.sStart[n]+t.sDur[n]){let e=a((l-t.sStart[n])/t.sDur[n]),[r,i]=o(n,Math.round(e*(t.sLen[n]-1)));return{x:r,y:i,down:!0}}if(n+1>=e){let[l,r]=o(e-1,t.sLen[e-1]-1);return{x:l,y:r,down:!1}}let[i,h]=o(n+1,0);if(n<0)return{x:i,y:h,down:!1};let[s,u]=o(n,t.sLen[n]-1),d=t.sStart[n]+t.sDur[n],p=a((l-d)/Math.max(1e-9,t.sStart[n+1]-d));return{x:s+(i-s)*p,y:u+(h-u)*p,down:!1}}let n=t.hStart.length;if(!n)return null;let o=f(t.hStart,l);if(o>=0&&l<=t.hStart[o]+t.hDur[o]){let e=a((l-t.hStart[o])/t.hDur[o]);return{x:t.hAx[o]+(t.hBx[o]-t.hAx[o])*e,y:t.hAy[o]+(t.hBy[o]-t.hAy[o])*e,down:!0}}if(o+1>=n)return{x:t.hBx[n-1],y:t.hBy[n-1],down:!1};if(o<0)return{x:t.hAx[0],y:t.hAy[0],down:!1};let i=t.hStart[o]+t.hDur[o],h=a((l-i)/Math.max(1e-9,t.hStart[o+1]-i));return{x:t.hBx[o]+(t.hAx[o+1]-t.hBx[o])*h,y:t.hBy[o]+(t.hAy[o+1]-t.hBy[o])*h,down:!1}},"stampPen",0,function(t,e,l,r,a,n){let o=`${Math.round(r)}|${+!!n}`,i=d.get(o);if(!i){var h;let t,e,l,a,f,s,u=.26*r,p=Math.ceil(.06*r),c=Math.ceil(.6*u+2*p),g=Math.ceil(.82*u+2*p),m=document.createElement("canvas");m.width=c,m.height=g;let y=g-p;h=m.getContext("2d"),t=.26*r,e=.024*r,l=n?0:.012*r,h.save(),h.globalAlpha=1,h.globalCompositeOperation="source-over",h.save(),h.translate(p+.012*r+1.5*l,y+.02*r+2*l),h.rotate(-.95),h.filter=`blur(${Math.max(1,.008*r)}px)`,h.fillStyle="rgba(0,0,0,0.22)",h.beginPath(),h.moveTo(0,0),h.lineTo(.14*t,-(.5*e)),h.lineTo(t,-(.55*e)),h.lineTo(t,.55*e),h.lineTo(.14*t,.5*e),h.closePath(),h.fill(),h.restore(),h.translate(p,y-l),h.rotate(-.95),(a=h.createLinearGradient(0,-(.4*e),0,.4*e)).addColorStop(0,"#d9dce1"),a.addColorStop(.5,"#8a8f98"),a.addColorStop(1,"#4b4f57"),h.fillStyle=a,h.beginPath(),h.moveTo(0,0),h.lineTo(.1*t,-(.32*e)),h.lineTo(.1*t,.32*e),h.closePath(),h.fill(),(f=h.createLinearGradient(0,-(.5*e),0,.5*e)).addColorStop(0,"#5a5e66"),f.addColorStop(.35,"#2b2e34"),f.addColorStop(1,"#15171a"),h.fillStyle=f,h.beginPath(),h.moveTo(.1*t,-(.32*e)),h.lineTo(.26*t,-(.46*e)),h.lineTo(.26*t,.46*e),h.lineTo(.1*t,.32*e),h.closePath(),h.fill(),(s=h.createLinearGradient(0,-(.5*e),0,.5*e)).addColorStop(0,"#4a4f58"),s.addColorStop(.3,"#23262b"),s.addColorStop(1,"#0e0f11"),h.fillStyle=s,h.beginPath(),h.moveTo(.26*t,-(.5*e)),h.lineTo(t-.5*e,-(.5*e)),h.arc(t-.5*e,0,.5*e,-Math.PI/2,Math.PI/2),h.lineTo(.26*t,.5*e),h.closePath(),h.fill(),h.fillStyle="rgba(255,255,255,0.18)",h.fillRect(.28*t,-(.34*e),.62*t,.12*e),h.fillStyle="#9aa0a8",h.fillRect(.255*t,-(.5*e),.018*t,e),h.restore(),i={c:m,ox:p,oy:y},d.size>8&&d.clear(),d.set(o,i)}t.save(),t.globalAlpha=a,t.globalCompositeOperation="source-over",t.drawImage(i.c,Math.round(e-i.ox),Math.round(l-i.oy)),t.restore()}])}],
[[82546,35722], e=>{"use strict";let t,a,r,o,l,n,i,s,u,c,h,f,d,m="@#*+=-:. ",g={" ":0,".":128,":":131200,"-":14336,"=":459200,"+":4357252,"*":4897444,"#":0xafabea,"@":0xefefee};e.s(["BITMAP_GLYPHS",0,g,"FORENSIC_RAMP",0,m,"drawBitmapGlyph",0,function(e,t,a,r,o,l,n,i,s,u){if(u<=0||0===t)return;let c=o/6,h=l/7;e.fillStyle=`rgba(${Math.round(n)}, ${Math.round(i)}, ${Math.round(s)}, ${u})`;for(let o=0;o<5;o++){let l=(4-o)*5,n=r+(o+1)*h,i=Math.max(1,Math.round(n+h)-Math.round(n));for(let r=0;r<5;r++){if((t>>l+(4-r)&1)==0)continue;let o=a+r*c,s=Math.max(1,Math.round(o+c)-Math.round(o));e.fillRect(Math.round(o),Math.round(n),s,i)}}},"isBitmapRamp",0,function(e){return e===m}],35722);var p=e.i(74121),M=e.i(15267),x=e.i(97219);let v={pinch:0,spherize:1,twirl:2,ripple:3,zigzag:4,polar:5,shear:6},w=`#version 300 es
layout(location=0) in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`,b=`#version 300 es
precision highp float;
precision highp int;
uniform sampler2D uSrc;
uniform vec2 uSize;        // w, h
uniform bool uFlip;        // true when drawing to the canvas (row 0 is the bottom)
uniform int uKind;
uniform vec4 uA;           // per-kind parameters, see gpuWarpChain
uniform vec4 uB;
uniform int uRings;
uniform float uRing[16];
out vec4 outColor;

const float PI = 3.141592653589793;
const float TAU = 6.283185307179586;

float wave(float arg, float ph, float pm) {
  return pm != 0.0 ? (1.0 - pm) * sin(arg) + pm * sin(arg - ph) : sin(arg);
}

vec2 warpMap(vec2 p) {
  float x = p.x, y = p.y, w = uSize.x, h = uSize.y;
  if (uKind == 0 || uKind == 1) {             // pinch / spherize: cx cy R k
    vec2 d = p - uA.xy; float rp = sqrt(dot(d, d)), r = rp / uA.z;
    if (r >= 1.0 || rp < 1e-3) return p;
    float e = uKind == 0 ? 1.0 + uA.w : 1.0 - uA.w * 0.7;
    return uA.xy + d * (pow(r, e) * uA.z / rp);
  }
  if (uKind == 2) {                           // twirl: cx cy R a
    vec2 d = p - uA.xy; float rp = sqrt(dot(d, d)), r = rp / uA.z;
    if (r >= 1.0) return p;
    float ang = atan(d.y, d.x) - uA.w * (1.0 - r);
    return uA.xy + rp * vec2(cos(ang), sin(ang));
  }
  if (uKind == 3) {                           // ripple: A f ph pm
    return vec2(x + uA.x * wave(y * uA.y, uA.z, uA.w),
                y + uA.x * wave(x * uA.y, uA.z, uA.w));
  }
  if (uKind == 4) {                           // zigzag: cx cy R A | waves ph pm
    vec2 d = p - uA.xy; float rp = sqrt(dot(d, d)), r = rp / uA.z;
    if (rp < 1e-3) return p;
    float f = (rp + uA.w * wave(r * PI * uB.x, uB.y, uB.z)) / rp;
    return uA.xy + d * f;
  }
  if (uKind == 5) {                           // polar: cx cy R rot | toRect
    float cx = uA.x, cy = uA.y, R = uA.z, rot = uA.w;
    if (uB.x > 0.5) {
      float u = 1.0 - y / (h - 1.0);
      float ring = uRings > 0 ? uRing[min(uRings - 1, int(u * float(uRings)))] : 0.0;
      float a = (x / (w - 1.0)) * TAU - PI - rot - ring, rr = u * R;
      return vec2(cx + cos(a) * rr, cy + sin(a) * rr);
    }
    vec2 d = p - uA.xy; float rr = sqrt(dot(d, d)) / R, r = min(1.0, rr);
    float ang = atan(d.y, d.x) + rot;
    if (uRings > 0) ang += uRing[min(uRings - 1, int(rr * float(uRings)))];
    ang = mod(mod(ang + PI, TAU) + TAU, TAU);
    return vec2((ang / TAU) * (w - 1.0), (1.0 - r) * (h - 1.0));
  }
  // shear: A period ph pm
  float arg = (y / h) * TAU * uA.y;
  return vec2(x - uA.x * wave(arg, uA.z, uA.w), y);
}

vec3 texel(int x, int y) { return texelFetch(uSrc, ivec2(x, y), 0).rgb; }

void main() {
  ivec2 fc = ivec2(gl_FragCoord.xy);
  int H = int(uSize.y);
  vec2 p = vec2(float(fc.x), float(uFlip ? H - 1 - fc.y : fc.y));
  vec2 g = clamp(warpMap(p), vec2(0.0), uSize - 1.001);
  ivec2 i0 = ivec2(g);
  vec2 t = g - vec2(i0);
  vec3 c = texel(i0.x, i0.y) * (1.0 - t.x) * (1.0 - t.y)
         + texel(i0.x + 1, i0.y) * t.x * (1.0 - t.y)
         + texel(i0.x, i0.y + 1) * (1.0 - t.x) * t.y
         + texel(i0.x + 1, i0.y + 1) * t.x * t.y;
  outColor = vec4(c, 1.0);
}`,y=["uSrc","uSize","uFlip","uKind","uA","uB","uRings","uRing"],S="gpuWarp",A=!1,R=null,C=null,E=null,I=null,T=[],F=0,k=0,P={},D=new Float32Array(16);function L(){(0,x.releaseContext)(C),(0,x.forgetGL)(S),A=!1,R=null,C=null,E=null,I=null,T.length=0,F=k=0}function _(e,t,a){let r=e.createShader(t);return(e.shaderSource(r,a),e.compileShader(r),e.getShaderParameter(r,e.COMPILE_STATUS))?r:(console.error("gpuWarp shader:",e.getShaderInfoLog(r)),null)}function B(e){let t=e.createTexture();return e.bindTexture(e.TEXTURE_2D,t),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),t}function U(e,t,a,r){if(!r.length)return!0;if(!1===window.__GPU_WARP||t<2||a<2||!function(){if(A)return!1;if(C&&!C.isContextLost())return(0,x.touchGL)(S,L),!0;C&&L();try{(R=document.createElement("canvas")).addEventListener("webglcontextlost",e=>{e.preventDefault(),L()}),(0,x.touchGL)(S,L);let e=R.getContext("webgl2",{alpha:!1,antialias:!1,depth:!1,stencil:!1,premultipliedAlpha:!1});if(!e)return A=!0,!1;let t=_(e,e.VERTEX_SHADER,w),a=_(e,e.FRAGMENT_SHADER,b);if(!t||!a)return A=!0,!1;let r=e.createProgram();if(e.attachShader(r,t),e.attachShader(r,a),e.linkProgram(r),!e.getProgramParameter(r,e.LINK_STATUS))return console.error("gpuWarp link:",e.getProgramInfoLog(r)),A=!0,!1;for(let t of(e.useProgram(r),y))P[t]=e.getUniformLocation(r,t);e.uniform1i(P.uSrc,0);let o=e.createVertexArray();e.bindVertexArray(o);let l=e.createBuffer();return e.bindBuffer(e.ARRAY_BUFFER,l),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),I=B(e),C=e,E=o,!0}catch(e){return console.error("gpuWarp init:",e),A=!0,!1}}())return!1;let o=C,l=o.getParameter(o.MAX_TEXTURE_SIZE);if(t>l||a>l||(R.width!==t&&(R.width=t),R.height!==a&&(R.height=a),o.drawingBufferWidth!==t||o.drawingBufferHeight!==a))return!1;let n=r.length-1;if(n>0&&!function(e,t,a,r){if(F!==t||k!==a){for(let t of T)e.deleteTexture(t.tex),e.deleteFramebuffer(t.fbo);T.length=0,F=t,k=a}for(;T.length<r;){let r=B(e);e.texImage2D(e.TEXTURE_2D,0,e.RGBA8,t,a,0,e.RGBA,e.UNSIGNED_BYTE,null);let o=e.createFramebuffer();if(e.bindFramebuffer(e.FRAMEBUFFER,o),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,r,0),e.checkFramebufferStatus(e.FRAMEBUFFER)!==e.FRAMEBUFFER_COMPLETE)return e.bindFramebuffer(e.FRAMEBUFFER,null),!1;T.push({tex:r,fbo:o})}return e.bindFramebuffer(e.FRAMEBUFFER,null),!0}(o,t,a,Math.min(2,n)))return!1;o.bindVertexArray(E),o.viewport(0,0,t,a),o.uniform2f(P.uSize,t,a),o.activeTexture(o.TEXTURE0),o.bindTexture(o.TEXTURE_2D,I),o.texImage2D(o.TEXTURE_2D,0,o.RGBA,o.RGBA,o.UNSIGNED_BYTE,e.canvas);for(let e=0;e<r.length;e++){let l=e===r.length-1;if(!function(e,t,a,r){let o=t.cfg||{},l=v[t.kind];if(void 0===l)return!1;let n=(o.centerX??50)/100*a,i=(o.centerY??50)/100*r,s=Math.min(a,r)/2*((o.radius??100)/100),u=o.phase??0,c=o.phaseMix??0,h=[0,0,0,0],f=[0,0,0,0],d=0;switch(t.kind){case"pinch":case"spherize":h=[n,i,s,(o.amount??50)/100];break;case"twirl":h=[n,i,s,(o.amount??50)/100*Math.PI*1.5];break;case"ripple":h=[(o.amount??50)/100*Math.min(a,r)*.04,2*Math.PI/Math.max(6,(o.wavelength??40)/100*Math.min(a,r)*.25),u,c];break;case"zigzag":h=[n,i,s,(o.amount??50)/100*22],f=[Math.max(1,Math.round(o.ridges??7)),u,c,0];break;case"polar":{let e=o.ringRot??null;if((d=e?e.length:0)>16)return!1;for(let t=0;t<d;t++)D[t]=e[t];h=[a/2,r/2,Math.min(a,r)/2,(o.rotation??0)/100*Math.PI*2],f=[+("polar2rect"===String(o.mode??"rect2polar")),0,0,0];break}case"shear":h=[(o.amount??50)/100*a*.18,Math.max(.25,(o.period??100)/100),u,c]}return e.uniform1i(P.uKind,l),e.uniform4f(P.uA,h[0],h[1],h[2],h[3]),e.uniform4f(P.uB,f[0],f[1],f[2],f[3]),e.uniform1i(P.uRings,d),d&&e.uniform1fv(P.uRing,D),!0}(o,r[e],t,a))return o.bindFramebuffer(o.FRAMEBUFFER,null),!1;let n=l?null:T[e%2];o.bindFramebuffer(o.FRAMEBUFFER,n?n.fbo:null),o.uniform1i(P.uFlip,+!!l),o.drawArrays(o.TRIANGLES,0,3),n&&o.bindTexture(o.TEXTURE_2D,n.tex)}return e.save(),e.setTransform(1,0,0,1,0,0),e.filter="none",e.shadowBlur=0,e.shadowColor="transparent",e.globalCompositeOperation="copy",e.globalAlpha=1,e.drawImage(R,0,0),e.restore(),!0}let O=null,G=null,z=null,$=null,N=null,X=!1,q=null;function W(e,t,a){e.width!==t&&(e.width=t),e.height!==a&&(e.height=a)}function H(e,t){let a=e.postEffects?.[t];return!!a?.enabled&&(!0===e._previewTile||!(0,p.isPostFxLocked)(t))}let K=new Map;function V(e,t,a){let r=e<<16|t<<8|a,o=K.get(r);return void 0===o&&(K.size>65536&&K.clear(),o=`rgb(${e},${t},${a})`,K.set(r,o)),o}let Y={forensic:m,standard:"@%#*+=-:. ",blocks:"█▓▒░ ",dots:"●◕◑◔∙ ",minimal:"#=-. ",binary:"10 "},j={green:[80,255,130],amber:[255,190,60],white:[240,240,245]},Q=null,Z=null,J=null,ee=(new Uint32Array((d=new Uint8Array(4)).buffer)[0]=0xff000000,255===d[3]?0xff000000:255),et=new Uint16Array(256),ea=new Int32Array(0),er=new Int32Array(0),eo=new Int32Array(0);function el(e){let t=Math.imul(0|e,0x9e3779b1);return t=Math.imul((t=Math.imul(t^t>>>16,0x85ebca6b))^t>>>13,0xc2b2ae35),((t^=t>>>16)>>>0)/0x100000000}let en=null,ei=null,es=[0,0];function eu(e,t,a,r){let o=e.data,l=ex(o),n=t-1.001,i=a-1.001,s=4*t;for(let e=0;e<a;e++){let a=e*s;for(let u=0;u<t;u++){r(u,e,es);let c=es[0],h=es[1];c<0?c=0:c>n&&(c=n),h<0?h=0:h>i&&(h=i);let f=0|c,d=0|h,m=c-f,g=h-d,p=(d*t+f)*4,M=p+4,x=p+s,v=x+4,w=(1-m)*(1-g),b=m*(1-g),y=(1-m)*g,S=m*g,A=a+4*u;o[A]=l[p]*w+l[M]*b+l[x]*y+l[v]*S,o[A+1]=l[p+1]*w+l[M+1]*b+l[x+1]*y+l[v+1]*S,o[A+2]=l[p+2]*w+l[M+2]*b+l[x+2]*y+l[v+2]*S,o[A+3]=255}}}function ec(e,t,a,r,o){if(U(e,t,a,[{kind:r,cfg:o}]))return;let l=e.getImageData(0,0,t,a);eu(l,t,a,em[r](o,t,a)),e.putImageData(l,0,0)}let eh=(e,t)=>(e.centerX??50)/100*t,ef=(e,t)=>(e.centerY??50)/100*t,ed=(e,t,a)=>Math.min(t,a)/2*((e.radius??100)/100),em={pinch:(e,t,a)=>{let r=eh(e,t),o=ef(e,a),l=ed(e,t,a),n=(e.amount??50)/100;return(e,t,a)=>{let i=e-r,s=t-o,u=Math.sqrt(i*i+s*s),c=u/l;if(c>=1||u<.001){a[0]=e,a[1]=t;return}let h=Math.pow(c,1+n)*l/u;a[0]=r+i*h,a[1]=o+s*h}},spherize:(e,t,a)=>{let r=eh(e,t),o=ef(e,a),l=ed(e,t,a),n=(e.amount??50)/100;return(e,t,a)=>{let i=e-r,s=t-o,u=Math.sqrt(i*i+s*s),c=u/l;if(c>=1||u<.001){a[0]=e,a[1]=t;return}let h=Math.pow(c,1-.7*n)*l/u;a[0]=r+i*h,a[1]=o+s*h}},twirl:(e,t,a)=>{let r=eh(e,t),o=ef(e,a),l=ed(e,t,a),n=(e.amount??50)/100*Math.PI*1.5;return(e,t,a)=>{let i=e-r,s=t-o,u=Math.sqrt(i*i+s*s),c=u/l;if(c>=1){a[0]=e,a[1]=t;return}let h=Math.atan2(s,i)-n*(1-c);a[0]=r+u*Math.cos(h),a[1]=o+u*Math.sin(h)}},ripple:(e,t,a)=>{let r=(e.amount??50)/100*Math.min(t,a)*.04,o=2*Math.PI/Math.max(6,(e.wavelength??40)/100*Math.min(t,a)*.25),l=new Float64Array(t),n=new Float64Array(a),i=e.phase??0,s=e.phaseMix??0;for(let e=0;e<t;e++)l[e]=r*(s?(1-s)*Math.sin(e*o)+s*Math.sin(e*o-i):Math.sin(e*o));for(let e=0;e<a;e++)n[e]=r*(s?(1-s)*Math.sin(e*o)+s*Math.sin(e*o-i):Math.sin(e*o));return(e,t,a)=>{a[0]=e+n[t],a[1]=t+l[e]}},zigzag:(e,t,a)=>{let r=eh(e,t),o=ef(e,a),l=ed(e,t,a),n=(e.amount??50)/100*22,i=Math.max(1,Math.round(e.ridges??7)),s=e.phase??0,u=e.phaseMix??0;return(e,t,a)=>{let c=e-r,h=t-o,f=Math.sqrt(c*c+h*h);if(f<.001){a[0]=e,a[1]=t;return}let d=f/l*Math.PI*i,m=(f+n*(u?(1-u)*Math.sin(d)+u*Math.sin(d-s):Math.sin(d)))/f;a[0]=r+c*m,a[1]=o+h*m}},polar:(e,t,a)=>{let r=t/2,o=a/2,l=Math.min(t,a)/2,n=(e.rotation??0)/100*Math.PI*2,i="polar2rect"===String(e.mode??"rect2polar"),s=e.ringRot??null,u=s?s.length:0;if(i&&u){let e=new Float64Array(a),i=new Int32Array(a);for(let t=0;t<a;t++){let r=1-t/(a-1);e[t]=r*l,i[t]=Math.min(u-1,r*u|0)}return(a,l,u)=>{let c=a/(t-1)*Math.PI*2-Math.PI-n-s[i[l]],h=e[l];u[0]=r+Math.cos(c)*h,u[1]=o+Math.sin(c)*h}}if(i){let e=new Float64Array(t),i=new Float64Array(t),s=new Float64Array(a);for(let a=0;a<t;a++){let r=a/(t-1)*Math.PI*2-Math.PI-n;e[a]=Math.cos(r),i[a]=Math.sin(r)}for(let e=0;e<a;e++)s[e]=(1-e/(a-1))*l;return(t,a,l)=>{let n=s[a];l[0]=r+e[t]*n,l[1]=o+i[t]*n}}return(e,i,c)=>{let h=e-r,f=i-o,d=Math.sqrt(h*h+f*f)/l,m=Math.min(1,d),g=Math.atan2(f,h)+n;u&&(g+=s[Math.min(u-1,d*u|0)]),g=((g+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI),c[0]=g/(2*Math.PI)*(t-1),c[1]=(1-m)*(a-1)}},shear:(e,t,a)=>{let r=(e.amount??50)/100*t*.18,o=Math.max(.25,(e.period??100)/100),l=new Float64Array(a),n=e.phase??0,i=e.phaseMix??0;for(let e=0;e<a;e++){let t=e/a*Math.PI*2*o;l[e]=r*(i?(1-i)*Math.sin(t)+i*Math.sin(t-n):Math.sin(t))}return(e,t,a)=>{a[0]=e-l[t],a[1]=t}}},eg=[];function ep(e){let t=(e||"").replace("#","");3===t.length&&(t=t[0]+t[0]+t[1]+t[1]+t[2]+t[2]);let a=parseInt(t,16);return isFinite(a)?[a>>16&255,a>>8&255,255&a]:[0,0,0]}let eM=null;function ex(e){return eM&&eM.length===e.length||(eM=new Uint8ClampedArray(e.length)),eM.set(e),eM}function ev(e,t,a=0,r=0,o=.5,l=.5){let n=e.data,i=ex(n),s=e.width,u=e.height,c=a*Math.PI/180,h=Math.cos(c),f=Math.sin(c),d=o*s,m=l*u,g=.5*Math.hypot(s,u)||1,p=Math.max(0,Math.min(1,r));for(let e=0;e<u;e++)for(let a=0;a<s;a++){let r,o,l=(e*s+a)*4;if(p>0){let l=a-d,n=e-m,i=Math.hypot(l,n),s=1-p+i/g*p*2,u=i>1e-4?t*s/i:0;r=l*u,o=n*u}else r=h*t,o=f*t;let c=a-r<0?0:a-r>s-1?s-1:Math.round(a-r),M=e-o<0?0:e-o>u-1?u-1:Math.round(e-o),x=a+r<0?0:a+r>s-1?s-1:Math.round(a+r),v=e+o<0?0:e+o>u-1?u-1:Math.round(e+o);n[l]=i[(M*s+c)*4],n[l+1]=i[l+1],n[l+2]=i[(v*s+x)*4+2]}}e.s(["applyPostProcessing",0,function(e,d,p,x,v=1){let w=(0,M.perfStart)();(function(e,d,p,M,x=1){X||(t=document.createElement("canvas"),a=document.createElement("canvas"),r=document.createElement("canvas"),o=document.createElement("canvas"),l=t.getContext("2d",{willReadFrequently:!0}),n=a.getContext("2d"),i=r.getContext("2d"),s=o.getContext("2d"),u=document.createElement("canvas"),c=document.createElement("canvas"),h=u.getContext("2d"),f=c.getContext("2d"),X=!0);let v=M.postEffects,w=x>0?x:1,b=null,y=[],S=()=>{if(!y.length)return;let t=y;if(y=[],b&&(e.putImageData(b,0,0),b=null),!U(e,d,p,t))for(let a of(b=e.getImageData(0,0,d,p),t))eu(b,d,p,em[a.kind](a.cfg,d,p))},A=t=>{S(),b||(b=e.getImageData(0,0,d,p)),t(b)},R=()=>{S(),b&&(e.putImageData(b,0,0),b=null)},C=e=>{R(),e()},E=(e,t)=>{y.push({kind:e,cfg:t})};M.overlayOpacity>0&&C(()=>{e.save(),e.globalAlpha=M.overlayOpacity/100,e.globalCompositeOperation=M.overlayBlend,e.fillStyle=M.overlayColor,e.fillRect(0,0,d,p),e.restore()}),M.grayscale>0&&C(()=>{var t,a,r,o;let l;return t=e,a=d,r=p,o=M.grayscale/100,W(u,a,r),void((l=h).clearRect(0,0,a,r),l.filter="grayscale(1)",l.drawImage(t.canvas,0,0),l.filter="none",t.save(),t.globalAlpha=o,t.drawImage(u,0,0),t.restore())}),H(M,"advBlur")&&C(()=>(function(e,t,a,r,o=1){let l,n=r.type||"gaussian";if("dof"===n){let l=+r.amount||0;if(l<=0)return;let n=r.dofMode||"radial",i=2*Math.max(1,.06*l)*o,s=(null!=r.anchorX?r.anchorX:50)/100,d=(null!=r.anchorY?r.anchorY:50)/100,m=Math.max(.05,(null!=r.spread?r.spread:100)/100*2),g=r.angle||0;W(u,t,a),W(c,t,a);let p=h,M=f;for(let r of(p.filter="none",p.clearRect(0,0,t,a),p.drawImage(e.canvas,0,0),function(e,t,a,r,o,l,n,i,s){let u=n*t,c=i*a,h=Math.max(Math.hypot(u,c),Math.hypot(t-u,c),Math.hypot(u,a-c),Math.hypot(t-u,a-c))||1,f=(t,a)=>{let r=Math.max(0,h*t),o=Math.max(r+1,h*a),l=e.createRadialGradient(u,c,r,u,c,o);return l.addColorStop(0,"rgba(0,0,0,0)"),l.addColorStop(1,"rgba(0,0,0,1)"),l},d=(r,o)=>{let n=(l-90)*Math.PI/180,i=Math.cos(n),s=Math.sin(n),u=(Math.abs(i)*t+Math.abs(s)*a)/2,c=t/2,h=a/2,f=e.createLinearGradient(c-i*u,h-s*u,c+i*u,h+s*u);return f.addColorStop(Math.max(0,Math.min(1,r/100)),"rgba(0,0,0,0)"),f.addColorStop(Math.max(0,Math.min(.999,o/100)),"rgba(0,0,0,1)"),f},m=(t,r,o)=>{let l=e.createLinearGradient(0,0,0,a),n=Math.max(.001,Math.min(.999,o?t-r:t+r));return o?(l.addColorStop(0,"rgba(0,0,0,1)"),l.addColorStop(n,"rgba(0,0,0,0)")):(l.addColorStop(Math.min(.999,n),"rgba(0,0,0,0)"),l.addColorStop(1,"rgba(0,0,0,1)")),l},g=[];if("radial"===r||"lens"===r||"custom"===r){let e={radial:{m:[1,2,4,8,15],inner:[30,42,54,64,74],outer:[55,65,75,85,95],rad:50,add:30},lens:{m:[.8,1.5,3,6,10,16],inner:[40,48,55,62,70,78],outer:[65,72,78,84,90,100],rad:45,add:25},custom:{m:[1,2.5,5,10,18],inner:[20,35,48,58,68],outer:[50,60,70,80,92],rad:30,add:15}}[r],t=Math.max(.05,s)*e.rad;for(let a=0;a<e.m.length;a++)g.push({blur:o*e.m[a],grad:f(t*e.inner[a]/100/100,(t*e.outer[a]/100+e.add)/100)})}else if("tilt"===r){let e=Math.max(.04,.5*s),t=[1,2,4,8,15],a=[1,1,1,.64,.32];for(let r=0;r<t.length;r++)g.push({blur:o*t[r],grad:m(i,e*a[r],!0)});let r=[1.5,5,11],l=[1,1,.64];for(let t=0;t<r.length;t++)g.push({blur:o*r[t],grad:m(i,e*l[t],!1)})}else{let e=[1,2,4,8,15],t=[18,34,48,60,70],a=[52,62,72,82,90];for(let r=0;r<e.length;r++)g.push({blur:o*e[r],grad:d(t[r],a[r])});let r=[1.5,5,11],l=[50,72,88];for(let e=0;e<r.length;e++)g.push({blur:o*r[e],grad:d(l[e],100)})}return g}(M,t,a,n,i,g,s,d,m)))M.globalCompositeOperation="source-over",M.clearRect(0,0,t,a),M.filter="blur("+r.blur.toFixed(2)+"px)",M.drawImage(u,0,0),M.filter="none",M.globalCompositeOperation="destination-in",M.fillStyle=r.grad,M.fillRect(0,0,t,a),M.globalCompositeOperation="source-over",e.drawImage(c,0,0);return}if("progressive"===n){let l=Math.max(0,Math.min(100,+r.progNear||0)),n=Math.max(0,Math.min(100,+r.progFar||0));if(l+n<1)return;W(u,t,a),W(c,t,a);let i=h,s=f,d=Math.max(l,n);i.clearRect(0,0,t,a),i.drawImage(e.canvas,0,0),s.clearRect(0,0,t,a),s.filter="blur("+.32*d*o+"px)",s.drawImage(u,0,0),s.filter="none",s.globalCompositeOperation="destination-in";let m=(r.progAngle||0)*Math.PI/180,g=t/2,p=a/2,M=Math.cos(m)*t/2,x=Math.sin(m)*a/2,v=s.createLinearGradient(g-M,p-x,g+M,p+x);v.addColorStop(0,"rgba(0,0,0,"+(d>0?l/d:0).toFixed(3)+")"),v.addColorStop(1,"rgba(0,0,0,"+(d>0?n/d:0).toFixed(3)+")"),s.fillStyle=v,s.fillRect(0,0,t,a),s.globalCompositeOperation="source-over",e.drawImage(c,0,0);return}let i=(r.amount||0)/100;if(i<=0)return;W(u,t,a),W(c,t,a);let s=h,d=f;if("zoom"===n){let o=t/2,l=a/2;s.clearRect(0,0,t,a),s.filter="none",s.drawImage(e.canvas,0,0);let n=Math.max(10,Math.round(12+30*i)),h=1+.6*i;d.clearRect(0,0,t,a),d.globalCompositeOperation="source-over",d.globalAlpha=1,d.drawImage(u,0,0);for(let e=1;e<n;e++){d.globalAlpha=1/(e+1);let r=1+e/(n-1)*(h-1);d.drawImage(u,o-o*r,l-l*r,t*r,a*r)}d.globalAlpha=1,e.clearRect(0,0,t,a),e.drawImage(c,0,0);let f=(null!=r.focus?r.focus:40)/100,m=Math.hypot(t,a)/2;s.globalCompositeOperation="destination-in";let g=s.createRadialGradient(o,l,Math.max(1,m*f*.45),o,l,Math.max(2,m*(.28+.6*f)));g.addColorStop(0,"rgba(0,0,0,1)"),g.addColorStop(1,"rgba(0,0,0,0)"),s.fillStyle=g,s.fillRect(0,0,t,a),s.globalCompositeOperation="source-over",e.drawImage(u,0,0);return}if("glassy"===n){s.clearRect(0,0,t,a),s.filter="blur("+((3+24*i)*o).toFixed(2)+"px) saturate("+(1+.4*i).toFixed(3)+") contrast("+(1.06+.26*i).toFixed(3)+")",s.drawImage(e.canvas,0,0),s.filter="none";let r=Math.max(1,Math.round(t/4)),l=Math.max(1,Math.round(a/4));W(c,r,l),d.globalCompositeOperation="source-over",d.globalAlpha=1,d.clearRect(0,0,r,l),d.filter="blur("+((10+55*i)*o/4).toFixed(2)+"px) saturate(1.2)",d.drawImage(e.canvas,0,0,r,l),d.filter="none",e.save(),e.globalCompositeOperation="source-over",e.globalAlpha=1,e.clearRect(0,0,t,a),e.drawImage(u,0,0),e.globalCompositeOperation="screen",e.globalAlpha=.12+.2*i,e.imageSmoothingEnabled=!0,e.drawImage(c,0,0,r,l,0,0,t,a),e.globalCompositeOperation="soft-light",e.globalAlpha=.05+.07*i;let n=e.createPattern(function(){if(q)return q;let e=document.createElement("canvas");e.width=256,e.height=256;let t=e.getContext("2d"),a=t.createImageData(256,256),r=a.data;for(let e=0;e<r.length;e+=4){let t=128+(Math.random()-.5)*255;r[e]=r[e+1]=r[e+2]=t,r[e+3]=255}t.putImageData(a,0,0);let o=document.createElement("canvas");o.width=768,o.height=768;let l=o.getContext("2d");l.fillStyle=l.createPattern(e,"repeat"),l.fillRect(0,0,768,768);let n=document.createElement("canvas");n.width=256,n.height=256;let i=n.getContext("2d");return i.filter="blur(3px) contrast(1.7)",i.drawImage(o,-256,-256),i.filter="none",q=n,n}(),"repeat");if(n){let r=(1.6+2.4*i)*o;"u">typeof DOMMatrix&&n.setTransform(new DOMMatrix().scale(r,r)),e.fillStyle=n,e.fillRect(0,0,t,a)}e.globalCompositeOperation="soft-light",e.globalAlpha=.22+.22*i;let h=e.createLinearGradient(0,0,t,a);h.addColorStop(0,"rgba(255,255,255,0.55)"),h.addColorStop(.42,"rgba(255,255,255,0.10)"),h.addColorStop(.58,"rgba(0,0,0,0.10)"),h.addColorStop(1,"rgba(0,0,0,0.35)"),e.fillStyle=h,e.fillRect(0,0,t,a),e.restore();return}if("gaussian"===n){s.clearRect(0,0,t,a),s.filter="blur("+22*i*o+"px)",s.drawImage(e.canvas,0,0),s.filter="none",e.clearRect(0,0,t,a),e.drawImage(u,0,0);return}if("directional"===n||"radial"===n){s.clearRect(0,0,t,a),s.drawImage(e.canvas,0,0);let o=Math.max(5,Math.round(6+16*i));if(e.clearRect(0,0,t,a),e.save(),e.globalAlpha=1,e.drawImage(u,0,0),"directional"===n){let a=(r.angle||0)*Math.PI/180,l=i*t*.14,n=Math.cos(a),s=Math.sin(a);for(let t=1;t<o;t++){e.globalAlpha=1/(t+1);let a=(t/(o-1)-.5)*2;e.drawImage(u,n*l*a,s*l*a)}}else{let r=t/2,l=a/2,n=1+.28*i;for(let i=1;i<o;i++){e.globalAlpha=1/(i+1);let s=1+i/(o-1)*(n-1);e.drawImage(u,r-r*s,l-l*s,t*s,a*s)}}e.restore();return}s.clearRect(0,0,t,a),s.filter="blur("+(2+26*i)*o+"px)",s.drawImage(e.canvas,0,0),s.filter="none",d.globalCompositeOperation="source-over",d.clearRect(0,0,t,a),d.drawImage(u,0,0),d.globalCompositeOperation="destination-in";let m=(null!=r.focus?r.focus:50)/100;if("lens"===n){let e=t/2,r=a/2,o=Math.hypot(t,a)/2;(l=d.createRadialGradient(e,r,Math.max(1,o*(.15+.7*m)),e,r,o)).addColorStop(0,"rgba(0,0,0,0)"),l.addColorStop(1,"rgba(0,0,0,1)")}else if("tilt"===n){let e=(r.angle||0)*Math.PI/180,o=t/2,n=a/2,i=Math.cos(e)*t/2,s=Math.sin(e)*a/2;l=d.createLinearGradient(o-i,n-s,o+i,n+s);let u=Math.max(1e-4,m-.16),c=Math.min(.9999,m+.16);l.addColorStop(0,"rgba(0,0,0,1)"),l.addColorStop(u,"rgba(0,0,0,0)"),l.addColorStop(c,"rgba(0,0,0,0)"),l.addColorStop(1,"rgba(0,0,0,1)")}else{let e=(r.angle||0)*Math.PI/180,o=t/2,n=a/2,i=Math.cos(e)*t/2,s=Math.sin(e)*a/2;(l=d.createLinearGradient(o-i,n-s,o+i,n+s)).addColorStop(0,"rgba(0,0,0,0)"),l.addColorStop(Math.max(.02,1-(.2+.7*m)),"rgba(0,0,0,0)"),l.addColorStop(1,"rgba(0,0,0,1)")}d.fillStyle=l,d.fillRect(0,0,t,a),d.globalCompositeOperation="source-over",e.drawImage(c,0,0)})(e,d,p,v.advBlur,w)),H(M,"vignette")&&A(e=>(function(e,t,a,r){let o=(r.intensity??50)/100;if(o<=0)return;let l=String(r.shape??"round"),n=(r.size??50)/100,i=(r.feather??50)/100,s=(r.roundness??50)/100,u=(r.vigX??50)/100,c=(r.vigY??50)/100,[h,f,d]=ep(String(r.color??"#000000")),m=e.data,g=t/a,p="rect"===l?g:(1-s)*g+s,M=.28+.72*n,x=1/Math.max(.001,M+.03+.9*i-M);for(let e=0;e<a;e++){let r=((e+.5)/a-c)/1;for(let a=0;a<t;a++){let n=((a+.5)/t-u)/p,i=(("rect"===l?Math.max(Math.abs(n),Math.abs(r)):Math.sqrt(n*n+r*r))*2-M)*x;if(i<=0)continue;i>1&&(i=1),i=i*i*(3-2*i)*o;let s=e*t+a<<2;m[s]+=(h-m[s])*i,m[s+1]+=(f-m[s+1])*i,m[s+2]+=(d-m[s+2])*i}}})(e,d,p,v.vignette)),H(M,"scanLines")&&C(()=>(function(e,t,a,r,o,l=1,n="#000000"){let[i,s,u]=ep(n);e.save(),e.fillStyle=`rgba(${i},${s},${u},${.6*r})`;let c=Math.max(1,Math.min(Math.round(l),Math.max(1,o-1)));for(let r=0;r<a;r+=o)e.fillRect(0,r,t,c);e.restore()})(e,d,p,v.scanLines.intensity/100,Math.max(1,v.scanLines.spacing*w),Math.max(1,(v.scanLines.thickness??1)*w),v.scanLines.color??"#000000")),H(M,"bloom")&&C(()=>(function(e,r,o,i,s=1){let u=(i.intensity??40)/100,c=(i.threshold??60)/100,h=i.blur??50,f=i.spread??30,d=i.glow??0,m=String(i.tint??"#ffffff"),g=(i.tintAmount??0)/100,p=(i.vignette??0)/100,M=(i.vignetteSoftness??50)/100,x=(i.spotlightX??50)/100,v=(i.spotlightY??50)/100,w=(i.spotlightR??100)/100,b=Math.max(1,(2+.24*h)*s),y=b>=6?2:1,S=Math.max(1,Math.round(r/y)),A=Math.max(1,Math.round(o/y));W(t,S,A),W(a,S,A);let R=l;R.clearRect(0,0,S,A),R.drawImage(e.canvas,0,0,S,A);let C=R.getImageData(0,0,S,A),E=C.data,I=255*c;for(let e=0;e<E.length;e+=4).299*E[e]+.587*E[e+1]+.114*E[e+2]<I&&(E[e]=E[e+1]=E[e+2]=0);R.putImageData(C,0,0);let T=n,F=g>0&&"#ffffff"!==m.toLowerCase(),k=()=>{F&&(T.save(),T.globalCompositeOperation="multiply",T.globalAlpha=g,T.fillStyle=m,T.fillRect(0,0,S,A),T.restore())},P=w<.999,D=()=>{if(!P)return;let e=x*S,t=v*A,a=Math.max(2,.9*w*Math.min(S,A)),r=Math.max(1,.55*a);T.save(),T.globalCompositeOperation="destination-in";let o=T.createRadialGradient(e,t,r,e,t,a);o.addColorStop(0,"rgba(255,255,255,1)"),o.addColorStop(1,"rgba(255,255,255,0)"),T.fillStyle=o,T.fillRect(0,0,S,A),T.restore()};if(T.clearRect(0,0,S,A),T.filter=`blur(${(Math.round(b)/y).toFixed(2)}px)`,T.drawImage(t,0,0),T.filter="none",k(),D(),e.save(),e.globalCompositeOperation="screen",e.globalAlpha=u,e.drawImage(a,0,0,S,A,0,0,r,o),e.restore(),f>0&&(T.clearRect(0,0,S,A),T.filter=`blur(${(Math.round(b*(1+.05*f))/y).toFixed(2)}px)`,T.drawImage(t,0,0),T.filter="none",k(),D(),e.save(),e.globalCompositeOperation="screen",e.globalAlpha=f/100*u*.85,e.drawImage(a,0,0,S,A,0,0,r,o),e.restore()),d>0&&(e.save(),e.globalCompositeOperation="lighter",e.globalAlpha=d/100*u*.7,e.drawImage(a,0,0,S,A,0,0,r,o),e.restore()),p>0){let t=r/2,a=o/2,l=.72*Math.max(r,o),n=e.createRadialGradient(t,a,l*(.15+.6*M),t,a,l);n.addColorStop(0,"rgba(0,0,0,0)"),n.addColorStop(1,`rgba(0,0,0,${p})`),e.save(),e.fillStyle=n,e.fillRect(0,0,r,o),e.restore()}})(e,d,p,v.bloom,w)),H(M,"chromatic")&&A(e=>ev(e,Math.round(v.chromatic.offset*w),v.chromatic.angle??0,(v.chromatic.radial??0)/100,(v.chromatic.cx??50)/100,(v.chromatic.cy??50)/100)),H(M,"rgbSplit")&&A(e=>ev(e,Math.round(v.rgbSplit.offset*w))),H(M,"crtCurve")&&A(e=>(function(e,t){let a=.3*t,r=e.data,o=ex(r);r.fill(0);let l=e.width,n=e.height,i=l/2,s=n/2;for(let e=0;e<n;e++)for(let t=0;t<l;t++){let u=(t-i)/i,c=(e-s)/s,h=1+(u*u+c*c)*a,f=Math.round(u*h*i+i),d=Math.round(c*h*s+s);if(f>=0&&f<l&&d>=0&&d<n){let a=(d*l+f)*4,n=(e*l+t)*4;r[n]=o[a],r[n+1]=o[a+1],r[n+2]=o[a+2],r[n+3]=o[a+3]}}})(e,v.crtCurve.intensity/100)),H(M,"glitch")&&C(()=>(function(e,t,a,r,o=1,l=20,n=0){let i=Math.floor(3+15*r),s=Math.floor(r*t*.1),u=Math.max(2,l),c=null;for(let r=0;r<i;r++){let r=Math.floor(Math.random()*a),l=Math.floor((2+Math.random()*u)*o),n=Math.floor((Math.random()-.5)*2*s);n&&(c||(c=e.getImageData(0,0,t,a)),e.putImageData(c,n,0,0,r,t,Math.min(l,a-r)))}if(n>0){let r=Math.round(.14*n*o)+1,l=e.getImageData(0,0,t,a),i=l.data,s=ex(i);for(let e=0;e<a;e++){let a=e*t;for(let e=0;e<t;e++){let o=(a+e)*4,l=e-r<0?0:e-r,n=e+r>=t?t-1:e+r;i[o]=s[(a+l)*4],i[o+2]=s[(a+n)*4+2]}}e.putImageData(l,0,0)}})(e,d,p,v.glitch.intensity/100,w,v.glitch.sliceMax??20,v.glitch.rgb??0)),H(M,"filmGrain")&&A(e=>(function(e,t,a=0){let r=e.data,o=60*t,l=a<0?0:a>1?1:a,n=1-l;if(0===l){for(let e=0;e<r.length;e+=4){let t=(Math.random()-.5)*o;r[e]=Math.min(255,Math.max(0,r[e]+t)),r[e+1]=Math.min(255,Math.max(0,r[e+1]+t)),r[e+2]=Math.min(255,Math.max(0,r[e+2]+t))}return}for(let e=0;e<r.length;e+=4){let t=(Math.random()-.5)*o,a=t*n+(Math.random()-.5)*o*l,i=t*n+(Math.random()-.5)*o*l,s=t*n+(Math.random()-.5)*o*l;r[e]=Math.min(255,Math.max(0,r[e]+a)),r[e+1]=Math.min(255,Math.max(0,r[e+1]+i)),r[e+2]=Math.min(255,Math.max(0,r[e+2]+s))}})(e,v.filmGrain.intensity/100,(v.filmGrain.colour??0)/100)),H(M,"pixelate")&&C(()=>{var t,a,o,l;let n,s,u;return t=e,a=d,o=p,n=Math.ceil(a/(l=Math.max(1,Math.round(v.pixelate.size*w)))),W(r,n,s=Math.ceil(o/l)),void((u=i).imageSmoothingEnabled=!1,u.clearRect(0,0,n,s),u.drawImage(t.canvas,0,0,n,s),t.imageSmoothingEnabled=!1,t.clearRect(0,0,a,o),t.drawImage(r,0,0,a,o),t.imageSmoothingEnabled=!0)}),H(M,"halftone")&&C(()=>(function(e,t,a,r,l="dots",n="source"){let i=e.getImageData(0,0,t,a),u=i.data,c=i.width,h=i.height;W(o,t,a);let f=s;f.fillStyle="#000",f.fillRect(0,0,t,a);let d="mono"===n,m="#000";for(let e=0;e<h;e+=r)for(let t=0;t<c;t+=r){let a=0,o=0,n=0,i=0;for(let l=0;l<r&&e+l<h;l++)for(let s=0;s<r&&t+s<c;s++){let r=((e+l)*c+(t+s))*4;a+=u[r],o+=u[r+1],n+=u[r+2],i++}let s=(.299*(a/=i)+.587*(o/=i)+.114*(n/=i))/255,g=d?V(Math.round(255*s),Math.round(255*s),Math.round(255*s)):V(Math.round(a),Math.round(o),Math.round(n));if(g!==m&&(f.fillStyle=g,m=g),"lines"===l){let a=s*r;a>.3&&f.fillRect(t,e+(r-a)/2,r,a)}else if("squares"===l){let a=r*Math.sqrt(s);a>.3&&f.fillRect(t+(r-a)/2,e+(r-a)/2,a,a)}else{let a=r/2*Math.sqrt(s);a>.3&&(f.beginPath(),f.arc(t+r/2,e+r/2,a,0,2*Math.PI),f.fill())}}e.save(),e.globalAlpha=.7,e.drawImage(o,0,0),e.restore()})(e,d,p,Math.max(1,Math.round(v.halftone.size*w)),v.halftone.shape??"dots",v.halftone.colour??"source")),H(M,"pinch")&&E("pinch",v.pinch),H(M,"spherize")&&E("spherize",v.spherize),H(M,"twirl")&&E("twirl",v.twirl),H(M,"ripple")&&E("ripple",v.ripple),H(M,"zigzag")&&E("zigzag",v.zigzag),H(M,"polar")&&E("polar",v.polar),H(M,"shear")&&E("shear",v.shear),H(M,"reduceNoise")&&A(e=>{!function(e,t,a,r){let o=Math.min(1,(r.amount??60)/100);if(o<=0||t<3||a<3)return;let l=Math.max(1,Math.min(2,Math.round(r.radius??1))),n=e.data,i=ex(n);1===l?function(e,t,a,r,o){let l=4*a;ea.length<l&&(ea=new Int32Array(l),er=new Int32Array(l),eo=new Int32Array(l));let n=ea,i=er,s=eo;for(let u=0;u<r;u++){let c=(u>0?u-1:0)*l,h=u*l,f=(u<r-1?u+1:r-1)*l;for(let t=0;t<l;t++){let a,r;if((3&t)==3)continue;let o=e[c+t],l=e[h+t],u=e[f+t];o<l?(a=o,r=l):(a=l,r=o),i[t]=u<a?a:u>r?r:u,n[t]=u<a?u:a,s[t]=u>r?u:r}for(let r=0;r<3;r++){let l=n[r],u=l,c=i[r],f=c,d=s[r],m=d;for(let g=0;g<a;g++){let p=(g<a-1?g+1:a-1)*4+r,M=n[p],x=i[p],v=s[p],w=l>u?l:u;M>w&&(w=M);let b=d<m?d:m;v<b&&(b=v);let y=c,S=f;if(y>S){let e=y;y=S,S=e}let A=w,R=x<y?y:x>S?S:x;if(A>R){let e=A;A=R,R=e}let C=b<A?A:b>R?R:b,E=h+4*g+r,I=e[E];t[E]=I+(C-I)*o,l=u,u=M,c=f,f=x,d=m,m=v}}}}(i,n,t,a,o):function(e,t,a,r,o,l){let n=((2*o+1)*(2*o+1)>>1)+1;for(let i=0;i<3;i++)for(let s=0;s<r;s++){et.fill(0);for(let t=-o;t<=o;t++){let l=s+t;l<0?l=0:l>=r&&(l=r-1);let n=l*a;for(let t=-o;t<=o;t++){let a=t<0?0:t;et[e[(n+a)*4+i]]++}}let u=0,c=0,h=0;for(let e=0;e<256;e++)if((h+=et[e])>=n){u=e,c=h-et[e];break}let f=s*a*4+i;t[f]=e[f]+(u-e[f])*l;for(let h=1;h<a;h++){let d=h-o-1<0?0:h-o-1,m=h+o>=a?a-1:h+o;for(let t=-o;t<=o;t++){let o=s+t;o<0?o=0:o>=r&&(o=r-1);let l=o*a,n=e[(l+d)*4+i];et[n]--,n<u&&c--;let h=e[(l+m)*4+i];et[h]++,h<u&&c++}for(;c+et[u]<n;)c+=et[u],u++;for(;c>=n;)c-=et[--u];t[f=(s*a+h)*4+i]=e[f]+(u-e[f])*l}}}(i,n,t,a,l,o)}(e,d,p,v.reduceNoise)}),H(M,"diffuse")&&A(e=>(function(e,t,a,r){let o=e.data,l=ex(o),n=1+(r.amount??50)/100*7,i=String(r.mode??"normal"),s=function(e,t,a){let r=e+"x"+t+":"+a;for(let e of eg)if(e.key===r)return e.tab;let o=new Int32Array(e*t);for(let r=0;r<t;r++)for(let l=0;l<e;l++){let n=r*e+l,i=6.28318*el(n),s=el(~n)*a,u=l+Math.round(Math.cos(i)*s),c=r+Math.round(Math.sin(i)*s);u=u<0?0:u>e-1?e-1:u,c=c<0?0:c>t-1?t-1:c,o[n]=c*e+u}return eg.unshift({key:r,tab:o}),eg.length>2&&eg.pop(),o}(t,a,n);for(let e=0;e<a;e++)for(let a=0;a<t;a++){let r=(e*t+a)*4,n=4*s[e*t+a],u=n;if("normal"!==i){let e=.299*l[r]+.587*l[r+1]+.114*l[r+2],t=.299*l[n]+.587*l[n+1]+.114*l[n+2];u=("lighten"===i?t>e:t<e)?n:r}o[r]=l[u],o[r+1]=l[u+1],o[r+2]=l[u+2]}})(e,d,p,v.diffuse)),H(M,"threshold")&&A(e=>(function(e,t){let a=e.data,r=(t.cutoff??50)/100*255,o=(t.smoothness??0)/100*128;for(let e=0;e<a.length;e+=4){let t,l=.299*a[e]+.587*a[e+1]+.114*a[e+2];if(o<1)t=255*(l>=r);else{let e=(l-(r-o))/(2*o);t=(e<=0?0:e>=1?1:e*e*(3-2*e))*255}a[e]=t,a[e+1]=t,a[e+2]=t}})(e,v.threshold)),H(M,"fragment")&&C(()=>(function(e,t,a,r,o=1){let l=Math.max(1,Math.round((r.offset??4)*o)),n=Math.max(2,Math.min(8,Math.round(r.copies??4)));en||(ei=(en=document.createElement("canvas")).getContext("2d")),(en.width!==t||en.height!==a)&&(en.width=t,en.height=a),ei.clearRect(0,0,t,a),ei.drawImage(e.canvas,0,0),e.clearRect(0,0,t,a),e.save(),e.globalAlpha=1/n;for(let t=0;t<n;t++){let a=t/n*Math.PI*2;e.drawImage(en,Math.round(Math.cos(a)*l),Math.round(Math.sin(a)*l))}e.restore()})(e,d,p,v.fragment,w)),H(M,"ascii")&&C(()=>(function(e,t,a,r,o="forensic",l="source",n=!1){r=Math.max(3,0|r),Q||(Z=(Q=document.createElement("canvas")).getContext("2d",{willReadFrequently:!0})),(Q.width!==t||Q.height!==a)&&(Q.width=t,Q.height=a),Z.clearRect(0,0,t,a),Z.drawImage(e.canvas,0,0);let i=Z.getImageData(0,0,t,a).data,s=Y[o]||m,u=s.length-1,c=j[l],h=Math.max(1,r>>2);if("forensic"===o){J&&J.width===t&&J.height===a||(J=e.createImageData(t,a));let o=J.data;new Uint32Array(o.buffer,o.byteOffset,o.length>>2).fill(ee);let l=r/6,f=r/7;for(let e=0;e<a;e+=r){let d=Math.min(a,e+r);for(let m=0;m<t;m+=r){let p=Math.min(t,m+r),M=0,x=0,v=0,w=0;for(let a=e;a<d;a+=h){let e=(a*t+m)*4;for(let t=m;t<p;t+=h,e+=4*h)M+=i[e],x+=i[e+1],v+=i[e+2],w++}if(!w)continue;let b=(.299*(M/=w)+.587*(x/=w)+.114*(v/=w))/255,y=g[s[Math.min(u,Math.max(0,Math.round((n?b:1-b)*u)))]]||0;if(!y)continue;let S=M,A=x,R=v;if(c){let e=.35+.65*b;S=c[0]*e,A=c[1]*e,R=c[2]*e}let C=Math.round(S),E=Math.round(A),I=Math.round(R);for(let r=0;r<5;r++){let n=(4-r)*5,i=e+(r+1)*f,s=Math.round(i),u=Math.max(1,Math.round(i+f)-s),c=Math.min(a,s+u);if(!(s>=a))for(let e=0;e<5;e++){if((y>>n+(4-e)&1)==0)continue;let a=m+e*l,r=Math.round(a),i=Math.max(1,Math.round(a+l)-r),u=Math.min(t,r+i);if(!(r>=t))for(let e=s<0?0:s;e<c;e++){let a=(e*t+(r<0?0:r))*4;for(let e=r<0?0:r;e<u;e++,a+=4)o[a]=C,o[a+1]=E,o[a+2]=I}}}}}e.putImageData(J,0,0);return}e.save(),e.fillStyle="#000",e.fillRect(0,0,t,a);let f="#000";e.font=`${r}px "Courier New", ui-monospace, monospace`,e.textBaseline="top",e.textAlign="left";for(let o=0;o<a;o+=r){let l=Math.min(a,o+r);for(let a=0;a<t;a+=r){let d=Math.min(t,a+r),m=0,g=0,p=0,M=0;for(let e=o;e<l;e+=h){let r=(e*t+a)*4;for(let e=a;e<d;e+=h,r+=4*h)m+=i[r],g+=i[r+1],p+=i[r+2],M++}if(!M)continue;let x=(.299*(m/=M)+.587*(g/=M)+.114*(p/=M))/255,v=Math.min(u,Math.max(0,Math.round((n?x:1-x)*u))),w=m,b=g,y=p;if(c){let e=.35+.65*x;w=c[0]*e,b=c[1]*e,y=c[2]*e}let S=s[v];if(" "!==S){let t=V(w<0?0:w>255?255:0|w,b<0?0:b>255?255:0|b,y<0?0:y>255?255:0|y);t!==f&&(e.fillStyle=t,f=t),e.fillText(S,a,o)}}}e.restore()})(e,d,p,Math.max(4,Math.round((v.ascii.size??12)*w)),v.ascii.charset??"forensic",v.ascii.color??"source",(v.ascii.invert??0)>0)),H(M,"filmDust")&&C(()=>(function(e,t,a,r,o=1){e.save();let l=Math.random()-.5,n=Math.abs(l)*r*.1;n>.002&&(l>=0?(e.globalCompositeOperation="lighter",e.fillStyle=`rgba(255,255,255,${n})`):(e.globalCompositeOperation="source-over",e.fillStyle=`rgba(0,0,0,${n})`),e.fillRect(0,0,t,a),e.globalCompositeOperation="source-over");let i=Math.round(7*r);for(let r=0;r<i;r++){if(Math.random()>.75)continue;let r=.12+.38*Math.random();e.strokeStyle=Math.random()>.45?`rgba(255,255,255,${r})`:`rgba(0,0,0,${r})`,e.lineWidth=(.4+1.1*Math.random())*o,e.beginPath();let l=Math.random()*t;e.moveTo(l,0);for(let t=1;t<=8;t++)l+=(Math.random()-.5)*2.5*o,e.lineTo(l,a*t/8);e.stroke()}let s=Math.floor(200*r*o*o);for(let r=0;r<s;r++){let r=Math.random()*t,l=Math.random()*a;e.fillStyle=Math.random()>.6?`rgba(255,255,255,${.2+.5*Math.random()})`:`rgba(0,0,0,${.2+.4*Math.random()})`,Math.random()>.8?(e.beginPath(),e.moveTo(r,l),e.lineTo(r+(Math.random()-.5)*8*o,l+12*Math.random()*o),e.strokeStyle=e.fillStyle,e.lineWidth=.5*o,e.stroke()):(e.beginPath(),e.arc(r,l,(.3+1.2*Math.random())*o,0,2*Math.PI),e.fill())}e.restore()})(e,d,p,v.filmDust.density/100,w)),H(M,"sharpen")&&C(()=>(function(e,t,a,r){if(r<=0)return;let o=$||=document.createElement("canvas");W(o,t,a);let l=N||=o.getContext("2d",{willReadFrequently:!0});l.clearRect(0,0,t,a),l.filter="blur(1px)",l.drawImage(e.canvas,0,0),l.filter="none";let n=e.getImageData(0,0,t,a),i=n.data,s=l.getImageData(0,0,t,a).data;for(let e=0;e<i.length;e+=4)i[e]=Math.max(0,Math.min(255,i[e]+r*(i[e]-s[e]))),i[e+1]=Math.max(0,Math.min(255,i[e+1]+r*(i[e+1]-s[e+1]))),i[e+2]=Math.max(0,Math.min(255,i[e+2]+r*(i[e+2]-s[e+2])));e.putImageData(n,0,0)})(e,d,p,v.sharpen.amount/100*2)),H(M,"noise")&&C(()=>(function(e,t,a,r,o,l){if(r<=0)return;let n=Math.max(1,Math.round(o)),i=Math.max(1,Math.ceil(t/n)),s=Math.max(1,Math.ceil(a/n)),u=O||=document.createElement("canvas");W(u,i,s);let c=G||=u.getContext("2d");z&&z.width===i&&z.height===s||(z=c.createImageData(i,s));let h=z,f=h.data,d=Math.max(0,Math.min(1,l));for(let e=0;e<f.length;e+=4){let t=255*Math.random();f[e]=t+(255*Math.random()-t)*d,f[e+1]=t+(255*Math.random()-t)*d,f[e+2]=t+(255*Math.random()-t)*d,f[e+3]=255}c.putImageData(h,0,0),e.save(),e.imageSmoothingEnabled=!1,e.globalAlpha=r,e.globalCompositeOperation="overlay",e.drawImage(u,0,0,i,s,0,0,t,a),e.restore()})(e,d,p,v.noise.amount/100,v.noise.size,v.noise.colour/100)),R()})(e,d,p,x,v),(0,M.perfEnd)("postfx",w)},"hasActivePostEffects",0,function(e){if(e.overlayOpacity>0||e.grayscale>0)return!0;let t=e.postEffects;for(let a in t)if(H(e,a))return!0;return!1},"pfxPinch",0,function(e,t,a,r){ec(e,t,a,"pinch",r)},"pfxPolar",0,function(e,t,a,r){ec(e,t,a,"polar",r)},"pfxRipple",0,function(e,t,a,r){ec(e,t,a,"ripple",r)},"pfxShear",0,function(e,t,a,r){ec(e,t,a,"shear",r)},"pfxSpherize",0,function(e,t,a,r){ec(e,t,a,"spherize",r)},"pfxTwirl",0,function(e,t,a,r){ec(e,t,a,"twirl",r)},"pfxZigZag",0,function(e,t,a,r){ec(e,t,a,"zigzag",r)}],82546)}],
[[36322], e=>{"use strict";var t=e.i(88884),a=e.i(69160),o=e.i(97219),r=e.i(24092),i=e.i(38848);let n=`#version 300 es
layout(location=0) in vec2 aPos;
out vec2 vUV;
void main() {
  vUV = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`,s=`#version 300 es
precision highp float;
in vec2 vUV;
out vec4 outColor;

uniform sampler2D uSrc;
uniform vec2  uRes;
uniform float uCellPx;   // cell pitch, px
uniform float uShape;    // 0 soft 1 dot 2 heart 3 triangle 4 hourglass 5 ring 6 flower
uniform float uRange;    // 0..1 tone range: 0 = uniform stamps, 1 = full spread
uniform float uScale;    // 0..2 stamp size vs cell
uniform float uRadius;   // 0..1 per-form secondary weight
uniform float uRays;     // 2..16 flower petals
uniform float uTime;     // animation clock (0 when static)
uniform float uAnim;     // ANIMATION DEPTH 0..1 (Animation Intensity). The
                         // bloom-and-spin crest is folded into the wave term
                         // below, so
                         // it is an amplitude: 0 leaves every stamp at its still
                         // size and rotation.
uniform vec2  uMouse;    // spring-tracked cursor, px (same space as gl_FragCoord-ish)
uniform float uMouseK;   // 0..1 cursor influence (0 = off)
uniform vec2  uOrigin;   // effect position, px
uniform vec2  uSweepDir; // unit travel vector, screen space y-down (scanDir.ts)
uniform float uSweepBase;// sweep coordinate of the Effect Position, 0..1
uniform float uContrast; // tone pipeline contrast factor
uniform float uBright;   // tone pipeline brightness, -1..1
uniform float uInvert;   // 0/1
uniform float uDensity;  // master density (fixed — Coverage is the spatial gate)
uniform float uIsColor;  // 1 = color stamps, 0 = mono ink
uniform float uJitter;   // 0..1 per-stamp size randomness
uniform float uSeed;     // reshuffles the jitter draw (Randomize)

const float TAU = 6.28318530718;
const vec3 LUMA = vec3(0.299, 0.587, 0.114);
// Stamp size every cell collapses to at Tone Range 0 — a comfortable mid weight
// (~0.71 of the cell after the 0.24 floor), neither a sparse grid nor a blackout.
const float FLAT_TONE = 0.62;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

// Tone pipeline (same order as the other replacement engines), then invert.
vec3 srcAt(vec2 uv) {
  vec3 c = texture(uSrc, clamp(uv, 0.0, 1.0)).rgb;
  c = (c - 0.501961) * uContrast + 0.501961 + uBright;
  c = clamp(c, 0.0, 1.0);
  if (uInvert > 0.5) c = 1.0 - c;
  return c;
}

// Cell average: 5 taps (center + half-cell diagonals) so huge cells don't
// hinge on a single texel.
vec3 cellColor(vec2 cc) {
  vec2 o = vec2(uCellPx * 0.25) / uRes;
  vec2 uv = cc / uRes;
  vec3 c = srcAt(uv) * 0.4;
  c += srcAt(uv + o) * 0.15;
  c += srcAt(uv - o) * 0.15;
  c += srcAt(uv + vec2(o.x, -o.y)) * 0.15;
  c += srcAt(uv + vec2(-o.x, o.y)) * 0.15;
  return c;
}
${a.COV_GLSL}

// ── SDFs, unit space (stamp radius = 1). Negative inside. ──

float sdTriangle(vec2 p) {
  const float k = 1.7320508;
  p.x = abs(p.x) - 1.0;
  p.y = p.y + 1.0 / k;
  if (p.x + k * p.y > 0.0) p = vec2(p.x - k * p.y, -k * p.x - p.y) * 0.5;
  p.x -= clamp(p.x, -2.0, 0.0);
  return -length(p) * sign(p.y);
}

// Heart — the classic construction: two lobe discs unioned with the wedge that
// runs down to the point. Design space has the lobes at (\xb10.5, 0.35) r 0.55 and
// the tip at (0, -1), so the silhouette spans x \xb11.05, y -1..0.9: round lobes,
// a cleft 17% of the height (a proper dip, not a nick), and a tapered point.
//
// Why not the sextic implicit ((x\xb2+y\xb2-1)\xb3 = x\xb2y\xb3) this replaced: its edge was
// normalised by f/|∇f|, a first-order estimate whose gradient collapses at the
// tip and at the cleft, so the smoothstep band stretched over many pixels there
// and only the heart read as blurry. min() of exact primitives keeps |∇sd| ≈ 1
// all along the outline, so AA is the 1.4px the caller asks for. (fwidth is
// still not an option — screen-space derivatives of a per-cell field explode on
// cell seams.) The wedge is max() of its three half-planes: exact inside, and
// outside it only under-reads within a pixel of the tip vertex.
float sdHeartUnit(vec2 p) {
  p.x = abs(p.x);
  float lobes = length(p - vec2(0.5, 0.35)) - 0.55;
  // Top edge y = 0.35 and the side running (1.05, 0.35) → (0, -1);
  // vec2(0.78933, -0.61393) is that side's outward unit normal.
  float wedge = max(p.y - 0.35,
                    dot(p - vec2(1.05, 0.35), vec2(0.78933, -0.61393)));
  return min(lobes, wedge);
}

// Caller unit space (stamp radius 1) → design space. Two things matter here:
//   • NO y flip. Cell-local y runs the same way as gl_FragCoord, i.e. up, and
//     the design space has its lobes at +y. The old code negated y, which is
//     why hearts have always printed point-up with the cleft underneath.
//   • The -0.05 shift is the design silhouette's own midpoint (it spans
//     y -1..0.9), so the heart is centred on the cell and the per-stamp
//     rotation spins it about itself instead of swinging it around.
// K maps the design half-width onto the stamp radius.
float sdHeart(vec2 p) {
  const float K = 1.05;
  vec2 hp = p * K + vec2(0.0, -0.05);
  return sdHeartUnit(hp) / K;
}

// Hourglass / bowtie: wide top+bottom, pinched waist. uRadius opens the waist.
float sdHourglass(vec2 p, float waist) {
  float w = mix(0.12, 0.85, waist);
  float top = abs(p.y) - 1.0;
  float side = abs(p.x) - mix(w, 1.0, abs(p.y)) ;
  return max(top, side);
}

float sdRing(vec2 p, float hole) {
  float hr = mix(0.35, 0.72, hole);
  float mid = (1.0 + hr) * 0.5;
  float th = (1.0 - hr) * 0.5;
  return abs(length(p) - mid) - th;
}

// Flower: cosine petal rose with a solid center disk. uRadius fattens petals.
float sdFlower(vec2 p, float petals, float width) {
  float r = length(p);
  float th = atan(p.y, p.x);
  float pw = mix(3.2, 0.65, width);
  float lobe = pow(abs(cos(0.5 * petals * th)), pw);
  float rr = max(0.2, mix(0.16, 1.0, lobe));
  return r - rr;
}

// Coverage of one stamp at unit-space point p. aa = one pixel in unit space.
float formAlpha(vec2 p, float aa) {
  int s = int(uShape + 0.5);
  if (s == 0) {
    // Soft dot: gaussian-ish falloff; uRadius grows the solid core.
    float core = mix(0.05, 0.8, uRadius);
    return 1.0 - smoothstep(core, 1.0, length(p));
  }
  float sd;
  if (s == 1)      sd = length(p) - 1.0;
  else if (s == 2) sd = sdHeart(p);
  else if (s == 3) sd = sdTriangle(p * 0.9);
  else if (s == 4) sd = sdHourglass(p, uRadius);
  else if (s == 5) sd = sdRing(p, uRadius);
  else             sd = sdFlower(p, uRays, uRadius);
  return 1.0 - smoothstep(-aa, aa, sd);
}

// Equal-area-ish compensation so switching forms doesn't shift overall tone.
float formComp() {
  int s = int(uShape + 0.5);
  if (s == 0) return 1.12;
  if (s == 2) return 1.15;
  if (s == 3) return 1.3;
  if (s == 4) return 1.2;
  if (s == 5) return 1.12;
  if (s == 6) return 1.28;
  return 1.0;
}

void main() {
  vec2 px = vUV * uRes;
  float minDim = min(uRes.x, uRes.y);

  // Plate: flat near-black. Empty cells stay empty — the stamps ARE the image,
  // so no ghost of the source is composited underneath (it read as a blurry
  // photo showing through at large cell pitches).
  vec3 col = vec3(0.028, 0.028, 0.032);

  float comp = formComp();
  // TONE RANGE (uRange) — how far apart the smallest and biggest stamps sit.
  // 0 = every stamp the same size (tone ignored, pure pattern), 100 = full
  // spread, shadows dropping out entirely. The gamma alone can't do this: it
  // only bends the curve, so at both ends the spread stayed roughly as wide and
  // the slider read backwards (low = everything big, high = everything tiny).
  // Range is therefore a blend between a flat mid-size and the tone-driven
  // size, with the gamma riding along so the top end still has print punch.
  float gamma = mix(1.0, 2.0, uRange);

  // Cursor / rest-point influence field parameters (evaluated per cell).
  float sig = minDim * 0.16;
  float sig2 = 2.0 * sig * sig;

  float bestA = 0.0;
  vec3 bestC = vec3(0.0);

  // 3\xd73 neighbourhood: a neighbour's oversized or swollen stamp can reach
  // into this fragment's cell.
  vec2 baseCell = floor(px / uCellPx);
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 cell = baseCell + vec2(float(i), float(j));
      vec2 cc = (cell + 0.5) * uCellPx;
      if (cc.x < -uCellPx || cc.y < -uCellPx ||
          cc.x > uRes.x + uCellPx || cc.y > uRes.y + uCellPx) continue;

      vec3 c = cellColor(cc);
      float lum = dot(c, LUMA);
      float d = mix(FLAT_TONE, pow(lum, gamma) * uDensity, uRange);
      if (d < 0.03) continue;
      d = min(d, 1.0);

      // Cursor swell + animation breathing ripple.
      float mg = 0.0;
      if (uMouseK > 0.001) {
        vec2 md = cc - uMouse;
        mg = exp(-dot(md, md) / sig2) * uMouseK;
      }
      // Bloom-and-spin wave: a crest travels outward from the Effect Position;
      // as it reaches a cell, that stamp swells and gets a spin burst, then
      // settles. Only SIZE + ROTATION animate — the chosen form is unchanged.
      float wave = 0.0;
      if (uAnim > 0.0) {
        // Position along the sweep the Animation Style picker asked for: 0 at
        // the most-upstream corner, 1 at the most-downstream one (the
        // scanDir.ts linear formula). px is y-UP here (see VS), so flip v.
        // Rebased on the Effect Position so the crest still passes through it.
        vec2 uv = vec2(cc.x / uRes.x, 1.0 - cc.y / uRes.y);
        float span = abs(uSweepDir.x) + abs(uSweepDir.y);
        float lo = min(0.0, uSweepDir.x) + min(0.0, uSweepDir.y);
        float axis = (dot(uv, uSweepDir) - lo) / max(span, 1e-4) - uSweepBase;
        // Scaled here, once, so both consumers below (stamp size and the spin
        // burst) inherit the depth without either double-counting it.
        wave = uAnim * smoothstep(0.25, 1.0, sin(uTime * TAU - axis * 5.0));
      }

      // Per-stamp size jitter: one stable hash per cell (uSeed reshuffles the
      // draw) scales this stamp up or down. Tone still sets the base size —
      // jitter only widens the spread around it, so the grid reads hand-set
      // instead of machine-uniform. Centred on 1.0 so overall tone holds.
      float jr = hash(cell * 1.37 + vec2(uSeed * 13.7, uSeed * 7.31));
      float jitterK = mix(1.0, 0.3 + 1.5 * jr, uJitter);

      float sizeK = (0.24 + 0.76 * d) * jitterK * (1.0 + mg * 0.9) * (1.0 + 0.6 * wave);
      float r = 0.5 * uCellPx * uScale * comp * sizeK;
      if (r < 0.35) continue;

      // Stable per-stamp rotation jitter + slow animated twist + cursor twist.
      float h = hash(cell + 0.7);
      float rot = (h - 0.5) * 1.4
        + uAnim * uTime * TAU * 0.05 * (h > 0.5 ? 1.0 : -1.0)
        + wave * TAU * 0.5 * (h > 0.5 ? 1.0 : -1.0)  // spin burst at crest (already depth-scaled)
        + mg * 1.1;
      float cs = cos(rot), sn = sin(rot);
      vec2 q = px - cc;
      q = vec2(q.x * cs - q.y * sn, q.x * sn + q.y * cs) / r;

      float a = formAlpha(q, 1.4 / r);
      if (a <= bestA) continue;

      // Stamp ink: source color with a saturation push and a floor lift so
      // shadows print as deep colored stamps, not invisible ones. Mono mode
      // prints warm chalk scaled by tone.
      vec3 ink;
      if (uIsColor > 0.5) {
        vec3 boosted = clamp(mix(vec3(lum), c, 1.35), 0.0, 1.0);
        ink = boosted * (0.35 + 0.65 * smoothstep(0.0, 0.85, lum)) + 0.04;
      } else {
        ink = vec3(0.95, 0.93, 0.88) * (0.3 + 0.7 * lum);
      }
      bestA = a;
      bestC = ink;
    }
  }

  // COVERAGE = how much of the frame is stamped. In/out gate on the pixel (see
  // coverage.ts): inside, the print — outside, the untouched tone-piped source.
  // Stamp size is Power/Scale's job, never Coverage's, so low Coverage can't
  // fade the whole sheet to the black plate.
  //
  // NOT staged. The plate and the stamps advance TOGETHER, on the same spatial
  // gate: a stamp printed straight onto the photo is very close to the tone it
  // replaced, so this print only reads once the near-black plate is behind it.
  // Holding the plate back to the second half of the slider therefore left the
  // FIRST half doing nothing visible (measurably: the frame barely moved from
  // the source until Coverage passed 50). Inside the gate the whole print,
  // outside the bare source, which is what Coverage means.
  vec3 srcPix = srcAt(vUV);
  float sLum = dot(srcPix, LUMA);
  float gate = srcCovGate(vUV, sLum);
  vec3 base = mix(srcPix, col, gate * uCovSub);
  outColor = vec4(mix(base, bestC, bestA * gate), 1.0);
}`,l=!1,c=null,u=null,h=null,f=null,d=null,m={},p=["uSrc","uRes","uCellPx","uShape","uRange","uScale","uRadius","uRays","uTime","uAnim","uMouse","uMouseK","uOrigin","uSweepDir","uSweepBase","uContrast","uBright","uInvert","uDensity","uIsColor","uJitter","uSeed","uCovC","uCovP","uCovT","uCovSub"],g={soft:0,dot:1,heart:2,triangle:3,hourglass:4,ring:5,flower:6};function v(e,t,a){let o=e.createShader(t);return(e.shaderSource(o,a),e.compileShader(o),e.getShaderParameter(o,e.COMPILE_STATUS))?o:(console.error("forms shader:",e.getShaderInfoLog(o)),null)}let x="formHalftone";function b(){(0,o.releaseContext)(u),(0,o.forgetGL)(x),l=!1,c=null,u=null,h=null,f=null,d=null}e.s(["renderFormHalftone",0,function(e,w,y,T,A,E=1){if(!e.source)return;if(!function(){if(l)return!1;if(u&&!u.isContextLost())return(0,o.touchGL)(x,b),!0;u&&b();try{(c=document.createElement("canvas")).addEventListener("webglcontextlost",e=>{e.preventDefault(),b()}),(0,o.touchGL)(x,b);let e=c.getContext("webgl2",{alpha:!1,antialias:!1,depth:!1,stencil:!1,premultipliedAlpha:!1});if(!e)return l=!0,!1;let t=v(e,e.VERTEX_SHADER,n),a=v(e,e.FRAGMENT_SHADER,s);if(!t||!a)return l=!0,!1;let r=e.createProgram();if(e.attachShader(r,t),e.attachShader(r,a),e.linkProgram(r),!e.getProgramParameter(r,e.LINK_STATUS))return console.error("forms link:",e.getProgramInfoLog(r)),l=!0,!1;for(let t of(e.useProgram(r),p))m[t]=e.getUniformLocation(r,t);let i=e.createVertexArray();e.bindVertexArray(i);let g=e.createBuffer();return e.bindBuffer(e.ARRAY_BUFFER,g),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0),d=e.createTexture(),e.bindTexture(e.TEXTURE_2D,d),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),u=e,h=r,f=i,!0}catch(e){return console.error("forms init:",e),l=!0,!1}}())return void w.drawImage((0,t.effectFrame)(e),0,0,y,T);let R=u;(c.width!==y||c.height!==T)&&(c.width=y,c.height=T);let S=(e.formOriginX??50)/100,_=(e.formOriginY??50)/100;R.activeTexture(R.TEXTURE0),R.bindTexture(R.TEXTURE_2D,d),R.pixelStorei(R.UNPACK_FLIP_Y_WEBGL,!0);try{(0,r.uploadSourceTex)(R,d,e,(0,t.effectFrame)(e))}catch{return}let C=Math.max(6,1.6*(e.fontSize||14)*(E||1)),k=259*(e.contrast+255)/(255*(259-e.contrast)),P=e.animated&&null!=A?A/Math.max(300,e.animSpeed||3e3):0;R.viewport(0,0,y,T),R.useProgram(h),R.bindVertexArray(f),R.uniform1i(m.uSrc,0),R.uniform2f(m.uRes,y,T),R.uniform1f(m.uCellPx,C),R.uniform1f(m.uShape,g[e.formShape||"flower"]??6),R.uniform1f(m.uRange,Math.max(0,Math.min(1,(e.formPower??60)/100))),R.uniform1f(m.uScale,Math.max(.05,Math.min(2,(e.formScale??100)/100))),R.uniform1f(m.uRadius,Math.max(0,Math.min(1,(e.formRadius??50)/100))),R.uniform1f(m.uRays,Math.max(2,Math.min(16,Math.round(e.formRays??6)))),R.uniform1f(m.uTime,P),R.uniform1f(m.uAnim,0),R.uniform2f(m.uMouse,S*y,(1-_)*T),R.uniform1f(m.uMouseK,+(!1!==e.formMouse)),R.uniform2f(m.uOrigin,S*y,(1-_)*T);{let t=(0,i.scanDir)(e.animPreset);R.uniform2f(m.uSweepDir,t.vx,t.vy),R.uniform1f(m.uSweepBase,(0,i.scanCoord)(t,S,_))}R.uniform1f(m.uContrast,k),R.uniform1f(m.uBright,e.brightness/100),R.uniform1f(m.uInvert,+!!e.invert),R.uniform1f(m.uDensity,100/85);{let t=(0,a.coverageAmount)(e),o=(0,a.covGLUniforms)(t<1?(0,a.solveSourceCoverage)(e,t,y,T):null,!0);R.uniform2f(m.uCovC,o.c[0],o.c[1]),R.uniform4f(m.uCovP,o.p[0],o.p[1],o.p[2],o.p[3]),R.uniform1f(m.uCovT,o.t),R.uniform1f(m.uCovSub,1)}R.uniform1f(m.uIsColor,+(e.grayscale<100)),R.uniform1f(m.uJitter,Math.max(0,Math.min(1,(e.formJitter??0)/100))),R.uniform1f(m.uSeed,e.formSeed??1),R.drawArrays(R.TRIANGLES,0,3),w.drawImage(c,0,0)}])}],
[[38848], e=>{"use strict";var t=e.i(85537);let a=Math.SQRT1_2,r=["cascade-lr","cascade-rl","cascade-tb","cascade-bt","diagonal","diagonal-alt"],o=new Set(r),l="cascade-tb",n=new Set(["blueprint","crt","datamosh","duotone","forms","ledmatrix","liquidglass","neongrid","posterize","scanline","sketch",...t.SHADER_FX_DIRECTED]);function i(e){return e&&o.has(e)?e:l}function s(e){switch(i(e)){case"cascade-lr":return{kind:"linear",vx:1,vy:0};case"cascade-rl":return{kind:"linear",vx:-1,vy:0};case"cascade-bt":return{kind:"linear",vx:0,vy:-1};case"diagonal":return{kind:"linear",vx:a,vy:a};case"diagonal-alt":return{kind:"linear",vx:a,vy:-a};default:return{kind:"linear",vx:0,vy:1}}}e.s(["CASCADE_PRESETS",0,r,"DEFAULT_CASCADE",0,l,"DIRECTED_MODES",0,n,"normalizeCascade",0,i,"scanCoord",0,function(e,t,r){switch(e.kind){case"uniform":return 0;case"out":case"in":{let o=t-.5,l=r-.5,n=Math.min(1,Math.sqrt(o*o+l*l)/a);return"out"===e.kind?n:1-n}default:{let a=Math.abs(e.vx)+Math.abs(e.vy)||1;return(t*e.vx+r*e.vy-(Math.min(0,e.vx)+Math.min(0,e.vy)))/a}}},"scanDir",0,s,"scanPerp",0,function(e){return{kind:"linear",vx:-e.vy,vy:e.vx}},"scanSign",0,function(e,t,a){if("uniform"===e.kind)return 0;if("out"===e.kind)return 1;if("in"===e.kind)return -1;let r=e.vx*t+e.vy*a;return 1e-6>Math.abs(r)?0:Math.sign(r)},"scanUniform",0,function(e){let t=s(e),a="linear"===t.kind?0:"out"===t.kind?1:"in"===t.kind?2:3;return[t.vx,t.vy,a]}])}],
[[39190,41785,79665], t=>{"use strict";var e=t.i(88884),a=t.i(69160),l=t.i(97219),r=t.i(24092),o=t.i(65443);let n=`#version 300 es
layout(location=0) in vec2 aPos;
out vec2 vUV;
void main() {
  vUV = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`,i=`#version 300 es
precision highp float;
in vec2 vUV;
out vec4 outColor;

uniform sampler2D uSrc;
uniform vec2  uRes;
uniform float uTime;
uniform float uAnim;         // ANIMATION DEPTH 0..1 (Animation Intensity) — the
                             // amplitude of every living-print motion below
uniform float uReveal;       // 0..1 ink-wipe reveal front (1 = fully printed)
uniform sampler2D uLetter;   // r = brushed-ink coverage, g = bloom field
uniform float uLetterAlpha;  // 0..1 letter opacity (brush-in → melt fade)
uniform float uLetterDraw;   // 0..1 top→bottom brush-laid progress

uniform vec3  uPalette[8];   // pigments, pre-sorted dark → light
uniform int   uPalCount;     // pigments in use (<= 8)
uniform float uColorSteps;   // posterize bands (2..12)
uniform float uInk;          // 0..1 ink line opacity master
uniform float uEdge;         // 0..1 edge tap spread (thickness)
uniform float uGradient;     // 0..1 bokashi strength
uniform float uPaperAmt;     // 0..1 paper grain amount
uniform float uHalftone;     // 0..1 ink-dot screen amount
uniform float uBleed;        // 0..1 ink bleed blur
uniform float uOffset;       // registration offset, px
uniform float uTexScale;     // paper/dot feature scale multiplier

uniform float uContrast;     // global tone contrast factor
uniform float uBright;       // global brightness, -1..1
uniform float uInvert;       // 0/1
${a.COV_GLSL}

const vec3 LUMA = vec3(0.299, 0.587, 0.114);
const float TAU = 6.28318530718;

// ── tone: shared brightness/contrast/invert pipeline ──
vec3 toneSrc(vec2 uv) {
  vec3 c = texture(uSrc, clamp(uv, 0.0, 1.0)).rgb;
  c = (c - 0.501961) * uContrast + 0.501961 + uBright;
  c = clamp(c, 0.0, 1.0);
  if (uInvert > 0.5) c = 1.0 - c;
  return c;
}

// ── procedural noise (value-noise fbm) for paper + dither ──
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 345.45));
  p += dot(p, p + 34.345);
  return fract(p.x * p.y);
}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash(i), b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0)), d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * vnoise(p); p *= 2.03; a *= 0.5; }
  return v;
}

// ── STAGE: quantize luma into flat tonal bands ──
float quantizeLuma(float l) {
  float steps = max(2.0, uColorSteps);
  return floor(l * steps + 0.5) / steps;
}

// ── STAGE: palette map — nearest pigment in luma+chroma space ──
// Matching on luma (dominant, x3 weight) keeps the tonal ramp faithful while
// chroma steers hue so sky-blue and mountain-orange land on different pigments.
vec3 mapPalette(vec3 c, out int idx) {
  float l = dot(c, LUMA);
  vec2 chroma = c.rb - l;                 // cheap hue signature
  float best = 1e9; idx = 0; vec3 out0 = uPalette[0];
  for (int i = 0; i < 8; i++) {
    if (i >= uPalCount) break;
    vec3 p = uPalette[i];
    float pl = dot(p, LUMA);
    vec2 pc = p.rb - pl;
    float d = 3.0 * (l - pl) * (l - pl) + dot(chroma - pc, chroma - pc);
    if (d < best) { best = d; idx = i; out0 = p; }
  }
  return out0;
}

// pigment at an integer index, clamped
vec3 pigment(int i) {
  i = clamp(i, 0, uPalCount - 1);
  for (int k = 0; k < 8; k++) if (k == i) return uPalette[k];
  return uPalette[0];
}

// ── STAGE: one printed plate — tone → bokashi → quantize → pigment.
// Run once per plate so Print Offset shifts the FINISHED pigment field. Shifting
// the raw source channels (the old path) did nothing visible: the palette match
// downstream snapped the shifted channels straight back onto the same pigment,
// so the misregistration was quantized away before it could be seen.
vec3 plate(vec2 uv, float gBoost, out float lqOut) {
  vec3 s = toneSrc(uv);
  float l = dot(s, LUMA);
  float grad = (uv.y - 0.5) * uGradient * gBoost;   // bokashi, + at bottom
  float lg = clamp(l + grad, 0.0, 1.0);
  float lq = quantizeLuma(lg);
  lqOut = lq;
  vec3 toned = s * (lq / max(l, 0.02));             // re-tint toward banded luma
  int idx;
  vec3 p = mapPalette(toned, idx);
  // Soft bokashi seam: blend toward the neighbouring lighter/darker pigment by
  // the sub-band remainder so field boundaries feather like wiped ink, not a
  // hard posterized step.
  float bandF = fract(lg * max(2.0, uColorSteps));
  int nIdx = (grad + (l - lq)) > 0.0 ? idx + 1 : idx - 1;
  return mix(p, pigment(nIdx), smoothstep(0.35, 0.65, bandF) * uGradient * 0.85);
}

// Sobel gradient magnitude at an arbitrary tap spacing.
float sobelMag(vec2 uv, vec2 e) {
  float tl = dot(toneSrc(uv + vec2(-e.x,  e.y)), LUMA);
  float tc = dot(toneSrc(uv + vec2( 0.0,  e.y)), LUMA);
  float tr = dot(toneSrc(uv + vec2( e.x,  e.y)), LUMA);
  float ml = dot(toneSrc(uv + vec2(-e.x,  0.0)), LUMA);
  float mr = dot(toneSrc(uv + vec2( e.x,  0.0)), LUMA);
  float bl = dot(toneSrc(uv + vec2(-e.x, -e.y)), LUMA);
  float bc = dot(toneSrc(uv + vec2( 0.0, -e.y)), LUMA);
  float br = dot(toneSrc(uv + vec2( e.x, -e.y)), LUMA);
  float gx = (tr + 2.0 * mr + br) - (tl + 2.0 * ml + bl);
  float gy = (tl + 2.0 * tc + tr) - (bl + 2.0 * bc + br);
  return length(vec2(gx, gy));
}

void main() {
  vec2 uv = vUV;
  vec2 px = 1.0 / uRes;

  // ── LIVING-PRINT ANIMATION (uAnim) ───────────────────────────────────────
  // The block being pressed to paper. A soft "brayer" (inking roller) rolls
  // top→bottom on a slow seamless loop; where it presses, ink deepens, the line
  // bleeds wider and the pigment blooms wet, then the paper relaxes as it passes.
  // Two slower motions ride under it: a plate ORBIT (registration halo drifts on
  // a lissajous) and a re-ink BREATH (the whole plate darkens a hair on the
  // beat). Every term is SCALED by uAnim, so the slider is a depth and not a
  // switch: at 0 the roller, the orbit and the current all collapse to nothing
  // and the static print is untouched; at 1 they run at full throw.
  float roll = 0.0, breath = 0.0;
  vec2 drift = vec2(0.0);
  vec2 flow = vec2(0.0);
  if (uAnim > 0.0) {
    float t = uTime;
    float rollY = fract(t * 0.18);              // roller position, ~8s loop
    float dY = uv.y - rollY; dY -= round(dY);   // wrap so it re-enters at top
    roll   = exp(-(dY * dY) / (0.14 * 0.14)) * uAnim;  // 1 under roller → 0 away
    breath = sin(t * 0.9) * 0.5 + 0.5;           // re-ink pulse, 0..1
    drift  = vec2(sin(t * 0.6), cos(t * 0.47)) * 0.4 * uAnim;  // plate orbit
    // LIVING PIGMENT: a slow low-frequency current sways the sampled image so
    // the flat colour fields and carved lines gently undulate — the print
    // breathes like water/flowers in the wind instead of sitting frozen. Warps
    // only the image sample (below), never the paper grain, so the sheet stays
    // put while the ink flows on it.
    flow = vec2(
      sin(uv.y * 7.0 + t * 0.9) + 0.6 * sin(uv.x * 4.3 - t * 0.7),
      cos(uv.x * 6.0 - t * 0.8) + 0.6 * sin(uv.y * 3.5 + t * 0.6)
    ) * 0.006 * uAnim;
  }
  vec2 wuv = uv + flow;

  // Registration mis-alignment (Stage: print offset). Each conceptual plate is
  // pulled a sub-pixel in a different direction; we bake it into the sample UV
  // per pseudo-channel so pigment edges show a faint 3-plate halo, never glitch.
  // The orbit drifts the halo; the roller momentarily splits the plates wider.
  float off = uOffset * 7.0;                 // px, 0 = perfect registration
  vec2 wob = drift + vec2(roll * 0.7, 0.0);  // roller kick + plate orbit
  vec2 offR = vec2(-off - wob.x,  off * 0.3 + wob.y) * px;
  vec2 offB = vec2( off + wob.x, -off * 0.3 - wob.y) * px;

  // STAGE: bokashi — the hand-wiped vertical pigment fade, applied inside
  // plate() pre-quantize so it moves pixels between bands.
  // BOKASHI BRUSH: where the sweeping stroke passes, the fade is refreshed —
  // deepen the gradient in the brush band, broken up by horizontal bristle
  // streaks so it reads as a brush wiping pigment, not a bar. The base gradient
  // is always present, so the atmospheric fade never vanishes; the brush just
  // makes it flow/undulate down the print as if being re-wiped.
  float gBoost = 1.0;
  if (uAnim > 0.0) {
    float bristle = vnoise(vec2(uv.x * 34.0, fract(uTime * 0.18) * 6.0)) - 0.5;
    gBoost += roll * (0.4 + 0.55 * bristle);
  }

  // STAGE: three pigment plates, each pulled a little off register. Every plate
  // is quantized and palette-matched on its own, then one channel is taken from
  // each — so Print Offset produces a real pigment halo that survives the
  // posterize. At offset 0 all three are identical and the field is clean.
  float lqR, lqG, lqB;
  vec3 plR = plate(wuv + offR, gBoost, lqR);
  vec3 plG = plate(wuv,        gBoost, lqG);
  vec3 plB = plate(wuv + offB, gBoost, lqB);
  vec3 pig = vec3(plR.r, plG.g, plB.b);
  float lq = lqG;

  // STAGE: carved ink outline (Sobel on luma), DUAL SCALE.
  //
  // A Sobel is a differentiator: widening its tap spacing widens the kernel, so
  // past ~2px it stops resolving the edge at all. Driving the spacing from Edge
  // Thickness / Ink Bleed therefore ran the sliders BACKWARDS — turning either
  // one up smeared the outlines away instead of fattening them.
  //
  // So: a fine pass at a fixed 1px keeps the crisp carved core no matter what,
  // and a wide pass adds a halo around it whose radius grows with Thickness /
  // Bleed. max() unions them, which dilates the line — the actual thickening.
  float bleedAmt = clamp(uBleed + roll * 0.5, 0.0, 1.0);   // roller wicks wider
  // Outline Strength drives the carve threshold as well as the opacity: low =
  // only the hardest contours survive, 100% = fine detail is cut too and the
  // line lands at full ink. Threshold ramp is what makes the slider read.
  float e0 = mix(0.34, 0.07, uInk);
  float e1 = mix(0.72, 0.30, uInk);
  float inkCore = smoothstep(e0, e1, sobelMag(wuv, px));
  float spread = 1.0 + uEdge * 5.0 + bleedAmt * 3.0;
  // Bleed also softens the halo's ramp so the wick fades out instead of ending
  // on a hard rim; Thickness alone keeps it solid.
  float haloMag = sobelMag(wuv, px * spread);
  float halo = smoothstep(e0 * (1.0 - 0.45 * bleedAmt), e1 * (1.0 + 0.4 * bleedAmt), haloMag);
  halo *= mix(0.5, 1.0, max(uEdge, bleedAmt * 0.7));
  float ink = max(inkCore, halo);
  ink *= min(1.0, uInk * 2.2) * (1.0 + roll * 0.35);   // deeper under roller

  // STAGE: ink-dot screen (traditional print texture, not comic dots). A soft
  // rotated dot grid whose coverage rises with darkness, so dots only gather in
  // the shadows and mid-tones and dissolve in the highlights.
  float dotScale = mix(340.0, 45.0, clamp(uTexScale, 0.0, 1.0));
  vec2 rp = mat2(0.87, 0.5, -0.5, 0.87) * (uv * uRes / uRes.y) * dotScale;
  float cell = length(fract(rp) - 0.5);
  float darkness = 1.0 - lq;
  float dotR = mix(0.02, 0.62, clamp(darkness * 1.15, 0.0, 1.0));
  float dotCov = smoothstep(dotR + 0.06, dotR - 0.02, cell);
  float dots = dotCov * uHalftone * (0.35 + 0.65 * darkness);

  // STAGE: paper — layered fibre grain plate. Fine grain + a stretched fibre
  // band; multiplied in so it darkens like absorbed light, never as dirt.
  // ts is a FREQUENCY multiplier, so Grain Size must drive it DOWNWARD — the old
  // ramp went up, which made the paper fibre get finer while the dot screen on
  // the same slider got coarser. The two halves of "Grain Size" now agree.
  float ts = mix(7.0, 0.8, clamp(uTexScale, 0.0, 1.0));
  vec2 pcoord = uv * uRes / 320.0 * ts;
  float grain = fbm(pcoord * 6.0);
  float fibre = fbm(vec2(pcoord.x * 0.4, pcoord.y * 9.0));
  float paperN = mix(1.0, (0.60 + 0.62 * grain) * (0.86 + 0.28 * fibre), uPaperAmt);

  // ── composite ──
  // Wet bloom under the roller, biased to inked areas so paper highlights stay
  // clean and only the pigment/shadow fields read as freshly, deeply pressed.
  float wet = roll * (0.25 + 0.75 * darkness);
  vec3 inkCol = uPalette[0];                       // darkest pigment = ink

  // COVERAGE = how much of the frame is printed. In/out gate on the pixel (see
  // coverage.ts): inside the print, outside the untouched source photo.
  //
  // Staged (covStages): the CARVED OUTLINE and the DOT SCREEN are the marks and
  // are pulled first, straight onto the photo; the PIGMENT-ON-PAPER sheet is the
  // substrate and only fills in behind them over the back half of the slider.
  // One gate for both laid down flat pigment across the whole covered region
  // before any line was legible — the background arriving ahead of the print.
  vec3 photo = toneSrc(vUV);
  float pLum = dot(photo, LUMA);
  float gMark = srcCovGate(vUV, pLum);
  float gSub = uCovSub;

  vec3 sheet = pig * paperN;                        // pigment on paper
  sheet *= 1.0 - wet * 0.18;                         // fresh ink presses deeper
  vec3 col = mix(photo, sheet, gSub);
  col = mix(col, inkCol, clamp(dots, 0.0, 1.0) * gMark);  // dot screen in shadows
  col = mix(col, inkCol, clamp(ink, 0.0, 1.0) * gMark);   // carved outline on top
  col *= mix(1.0, 0.988 + 0.012 * breath, uAnim);   // re-ink breath (subtle)

  // ── CALLIGRAPHY → PRINT ──
  // uLetter.r = crisp brushed-ink coverage (dry-brush kasure + wet bleed baked in
  // on the CPU); uLetter.g = a soft bloom field radiating out from the strokes.
  // The character is brushed onto blank washi first; then the woodblock print
  // BLOOMS OUTWARD FROM THE CENTRE at a steady pace (reveal ordered by distance
  // from the middle, nudged in near the strokes so the image still reads as born
  // from the character), and the letter fades as it does.
  // Static (uReveal=1, no letter) skips it all.
  if (uReveal < 0.999 || uLetterAlpha > 0.001) {
    vec2 lt = texture(uLetter, uv).rg;
    float ink = lt.r;
    float bloom = lt.g;

    // Aged washi (no image yet) — a substrate too, so it rides the same stage
    // as the sheet and never blanks out photo the print hasn't reached.
    vec3 base = mix(photo, vec3(0.90, 0.86, 0.76) * paperN, gSub);
    // Print grows as ONE circle out of the centre. field = distance from the
    // middle normalised so 0 = centre and 1 = far corner; a linearly rising
    // uReveal therefore sweeps the wet front outward at a constant speed.
    //
    // (The old field was 1-bloom, and bloom is a small-radius blur of the glyph:
    // outside that radius it is flat 0, so most of the frame sat on one plateau
    // value and flipped in a single instant — the print appeared slowly, then
    // burst in from the sides. A real distance field has no plateau.)
    float aspect = uRes.x / max(uRes.y, 1.0);
    vec2 rv = (uv - 0.5) * vec2(aspect, 1.0);
    float field = length(rv) / max(length(vec2(aspect, 1.0)) * 0.5, 1e-4);
    field -= bloom * 0.22;                        // ink pulls the front in early
    field += (fbm(uv * 2.6) - 0.5) * 0.10;        // wet edge wanders, not a disc
    field = clamp(field, 0.0, 1.0);

    // Wide feather = soft wet front. uReveal is rescaled over [-fw, 1+fw] so the
    // sheet is genuinely empty at 0 and genuinely full at 1: no leftover band
    // snapping shut at the end of the sweep.
    const float fw = 0.20;
    float front = uReveal * (1.0 + 2.0 * fw) - fw;
    float wmask = smoothstep(field - fw, field + fw, front);
    col = mix(base, col, wmask);

    // Brushed letter on top: laid top→bottom, fades out as the print blooms.
    float lit = smoothstep((1.0 - uLetterDraw) - 0.05, (1.0 - uLetterDraw) + 0.05, uv.y);
    float lm = clamp(ink * lit * uLetterAlpha, 0.0, 1.0);
    vec3 sumi = vec3(0.08, 0.075, 0.08);
    sumi = mix(sumi, vec3(0.20, 0.19, 0.20), (1.0 - ink) * ink * 3.0); // wet rim sheen
    col = mix(col, sumi, lm * gMark);   // brushed ink is a mark
  }

  outColor = vec4(col, 1.0);
}`,h=!1,f=null,s=null,u=null,m=null,c=null,M={},d=["uSrc","uRes","uTime","uAnim","uPalette[0]","uPalCount","uColorSteps","uInk","uEdge","uGradient","uPaperAmt","uHalftone","uBleed","uOffset","uTexScale","uContrast","uBright","uInvert","uCovC","uCovP","uCovT","uCovSub","uReveal","uLetter","uLetterAlpha","uLetterDraw"],p={ukiyoBlue:["#111111","#16324F","#3D6E8A","#E85D45","#F2C6A0","#EFE4D0"],sunsetMountain:["#2B1A2E","#7A1F3D","#C1443B","#E87A3E","#F2B25C","#F6E7C8"],sakura:["#3B2B3A","#8C4A6B","#C97A9A","#E9A9C0","#F6D0DE","#FBEFF2"],nightPrint:["#0A0E1A","#141E3C","#243B6B","#3E6DA6","#8FB2D9","#D8E3F0"]};function g(t,e,a){let l=t.createShader(e);return(t.shaderSource(l,a),t.compileShader(l),t.getShaderParameter(l,t.COMPILE_STATUS))?l:(console.error("ukiyoe shader:",t.getShaderInfoLog(l)),null)}let w="ukiyoe";function b(){(0,l.releaseContext)(s),(0,l.forgetGL)(w),h=!1,f=null,s=null,u=null,m=null,c=null,y=null,A=""}let x=new Float32Array(24),y=null,A="";function v(t,e,a,l){if(l<1)return t.slice();let r=2*l+1,o=new Float32Array(e*a),n=new Float32Array(e*a);for(let n=0;n<a;n++){let a=n*e,i=0;for(let r=-l;r<=l;r++)i+=t[a+Math.min(e-1,Math.max(0,r))];for(let n=0;n<e;n++)o[a+n]=i/r,i+=t[a+Math.min(e-1,n+l+1)]-t[a+Math.max(0,n-l)]}for(let t=0;t<e;t++){let i=0;for(let r=-l;r<=l;r++)i+=o[Math.min(a-1,Math.max(0,r))*e+t];for(let h=0;h<a;h++)n[h*e+t]=i/r,i+=o[Math.min(a-1,h+l+1)*e+t]-o[Math.max(0,h-l)*e+t]}return n}function I(t){return Math.max(0,Math.min(1,t))}t.s(["UKIYOE_PALETTES",0,p,"renderUkiyoe",0,function(t,S,P,k,T,C=1){if(!t.source)return;if(!function(){if(h)return!1;if(s&&!s.isContextLost())return(0,l.touchGL)(w,b),!0;if(s&&b(),"u"<typeof document)return!1;try{(f=document.createElement("canvas")).addEventListener("webglcontextlost",t=>{t.preventDefault(),b()}),(0,l.touchGL)(w,b);let t=f.getContext("webgl2",{alpha:!1,antialias:!1,depth:!1,stencil:!1,premultipliedAlpha:!1});if(!t)return h=!0,!1;let e=g(t,t.VERTEX_SHADER,n),a=g(t,t.FRAGMENT_SHADER,i);if(!e||!a)return h=!0,!1;let r=t.createProgram();if(t.attachShader(r,e),t.attachShader(r,a),t.linkProgram(r),!t.getProgramParameter(r,t.LINK_STATUS))return console.error("ukiyoe link:",t.getProgramInfoLog(r)),h=!0,!1;for(let e of(t.useProgram(r),d))M[e]=t.getUniformLocation(r,e);let o=t.createVertexArray();t.bindVertexArray(o);let p=t.createBuffer();return t.bindBuffer(t.ARRAY_BUFFER,p),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),t.STATIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,0,0),c=t.createTexture(),t.bindTexture(t.TEXTURE_2D,c),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),s=t,u=r,m=o,!0}catch(t){return console.error("ukiyoe init:",t),h=!0,!1}}())return void S.drawImage((0,e.effectFrame)(t),0,0,P,k);let F=s;(f.width!==P||f.height!==k)&&(f.width=P,f.height=k),F.activeTexture(F.TEXTURE0),F.bindTexture(F.TEXTURE_2D,c),F.pixelStorei(F.UNPACK_FLIP_Y_WEBGL,!0);try{(0,r.uploadSourceTex)(F,c,t,(0,e.effectFrame)(t))}catch{return}let E=p[t.ukPalette]||p.ukiyoBlue,R=Math.min(8,E.length);for(let t=0;t<8;t++){let[e,a,l]=function(t){let e=/^#?([0-9a-f]{6})$/i.exec((t||"").trim());if(!e)return[0,0,0];let a=parseInt(e[1],16);return[(a>>16&255)/255,(a>>8&255)/255,(255&a)/255]}(E[Math.min(t,E.length-1)]);x[3*t]=e,x[3*t+1]=a,x[3*t+2]=l}let $=259*(t.contrast+255)/(255*(259-t.contrast)),D=!!t.animated&&null!=T,U=D?T/Math.max(300,t.animSpeed||3e3)*2:0,L=D?T/Math.max(300,t.animSpeed||3e3)%1:-1,B=(t,e,a)=>{let l=Math.min(1,Math.max(0,(a-t)/(e-t)));return l*l*(3-2*l)},G=(0,o.animAmount)(t,T),_=L<0?1:B(.04,.24,L),O=L<0?0:B(.03,.2,L)*(1-B(.34,.62,L)),N=L<0?1:B(.22,.78,L)*(1-B(.86,1,L));F.viewport(0,0,P,k),F.useProgram(u),F.bindVertexArray(m),F.uniform1i(M.uSrc,0),F.uniform2f(M.uRes,P,k),F.uniform1f(M.uTime,U),F.uniform1f(M.uAnim,G),F.uniform3fv(M["uPalette[0]"],x),F.uniform1i(M.uPalCount,R),F.uniform1f(M.uColorSteps,Math.max(2,Math.min(12,t.ukColorSteps??6))),F.uniform1f(M.uInk,I((t.ukInkStrength??60)/100)),F.uniform1f(M.uEdge,I((t.ukEdgeThickness??45)/100)),F.uniform1f(M.uGradient,I((t.ukGradient??55)/100)),F.uniform1f(M.uPaperAmt,I((t.ukPaperGrain??50)/100)),F.uniform1f(M.uHalftone,I((t.ukHalftone??35)/100));{let e=(0,a.covStagedGLUniforms)(t,P,k,!0);F.uniform2f(M.uCovC,e.c[0],e.c[1]),F.uniform4f(M.uCovP,e.p[0],e.p[1],e.p[2],e.p[3]),F.uniform1f(M.uCovT,e.t),F.uniform1f(M.uCovSub,e.sub)}F.uniform1f(M.uBleed,I((t.ukInkBleed??40)/100)),F.uniform1f(M.uOffset,I((t.ukPrintOffset??30)/100)*(C||1)),F.uniform1f(M.uTexScale,I((t.ukTextureScale??50)/100)),F.uniform1f(M.uContrast,$),F.uniform1f(M.uBright,t.brightness/100),F.uniform1f(M.uInvert,+!!t.invert),F.uniform1f(M.uReveal,1-G*(1-N)),function(t,e,a){let l=Math.min(1,720/Math.max(e,a)),r=Math.max(2,Math.round(e*l)),o=Math.max(2,Math.round(a*l)),n=`墨|${r}x${o}`;if(n===A&&y)return;A=n;let i=document.createElement("canvas");i.width=r,i.height=o;let h=i.getContext("2d");h.clearRect(0,0,r,o);let f=.5*Math.min(r,o);h.font=`700 ${f}px "Hiragino Mincho ProN","Yu Mincho","Songti SC","Noto Serif JP",serif`,h.textAlign="center",h.textBaseline="middle",h.fillStyle="#000",h.fillText("墨",r/2,o/2);let s=h.getImageData(0,0,r,o).data,u=r*o,m=new Float32Array(u);for(let t=0;t<u;t++)m[t]=s[4*t+3]/255;let c=v(m,r,o,Math.max(1,Math.round(.004*r))),M=v(m,r,o,Math.max(2,Math.round(.05*r))),d=1e-4;for(let t=0;t<u;t++)M[t]>d&&(d=M[t]);let p=new Uint8ClampedArray(4*u);for(let t=0;t<o;t++)for(let e=0;e<r;e++){let a=t*r+e,l=.6*(.5+.5*Math.sin(.5*e+4*Math.sin(.08*t)+.02*t))+.4*(.5+.5*Math.sin(1.7*e+.05*t+1.3)),o=Math.min(1,c[a]*(.42+.62*l)),n=Math.min(1,M[a]/d*1.2);p[4*a]=255*o,p[4*a+1]=255*n,p[4*a+2]=0,p[4*a+3]=255}y||(y=t.createTexture()),t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,y),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),t.pixelStorei(t.UNPACK_FLIP_Y_WEBGL,!0),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,r,o,0,t.RGBA,t.UNSIGNED_BYTE,p)}(F,P,k),F.activeTexture(F.TEXTURE1),F.bindTexture(F.TEXTURE_2D,y),F.uniform1i(M.uLetter,1),F.uniform1f(M.uLetterAlpha,G*O),F.uniform1f(M.uLetterDraw,1-G*(1-_)),F.drawArrays(F.TRIANGLES,0,3),S.drawImage(f,0,0)}],39190);let S=`#version 300 es
layout(location=0) in vec2 aPos;
out vec2 vUV;
void main() {
  vUV = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`,P=`#version 300 es
precision highp float;
in vec2 vUV;
out vec4 outColor;

uniform sampler2D uSrc;
uniform vec2  uRes;
uniform float uFlow;       // 0..1 domain-warp strength
uniform float uViscosity;  // noise scale (world frequency of the flow)
uniform float uDrip;       // 0..1 downward gravity bias
uniform float uSheen;      // 0..1 specular intensity
uniform float uRelief;     // 0..1 relief depth from tone gradient
uniform float uHeat;       // 0..1 ember rim glow
uniform float uGrain;      // 0..1 foundry grain
uniform float uGamma;      // tone gamma (from moltenContrast)
uniform float uCov;        // 0..1 master Coverage: how much metal has been poured
uniform float uLight;      // light angle, radians
uniform float uTime;       // animation phase, 0 when still
uniform vec3  uPalA;       // ramp: shadow
uniform vec3  uPalB;       // ramp: ember
uniform vec3  uPalC;       // ramp: metal
uniform vec3  uPalD;       // ramp: specular tip
uniform float uContrast;   // global tone pipeline contrast factor
uniform float uBright;     // global brightness, -1..1
uniform float uInvert;     // 0/1

const vec3  LUMA = vec3(0.299, 0.587, 0.114);

// Tone pipeline (same order as the other replacement engines), then invert.
vec3 srcAt(vec2 uv) {
  vec3 c = texture(uSrc, clamp(uv, 0.0, 1.0)).rgb;
  c = (c - 0.501961) * uContrast + 0.501961 + uBright;
  c = clamp(c, 0.0, 1.0);
  if (uInvert > 0.5) c = 1.0 - c;
  return c;
}
float lumAt(vec2 uv) { return dot(srcAt(uv), LUMA); }

// ---- value-noise fbm --------------------------------------------------------
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
float fbm(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) {
    s += a * vnoise(p);
    p = p * 2.02 + vec2(37.1, 17.7);
    a *= 0.5;
  }
  return s;
}

// Domain-warp the sample coordinate: two nested fbm layers drag the picture into
// churning liquid ribbons, plus a downward gravity drip. Aspect-corrected so the
// flow is round, not stretched, on non-square frames.
vec2 warpUV(vec2 uv) {
  vec2 asp = vec2(uRes.x / uRes.y, 1.0);
  vec2 p = uv * asp * uViscosity;
  float t = uTime;

  vec2 q = vec2(fbm(p + t * 0.10),
                fbm(p + vec2(5.2, 1.3) + t * 0.12));
  vec2 r = vec2(fbm(p + 3.5 * q + vec2(1.7, 9.2) - t * 0.14),
                fbm(p + 3.5 * q + vec2(8.3, 2.8) + t * 0.11));

  vec2 flow = (r - 0.5);
  flow.y -= uDrip * (r.x * 0.6 + 0.2);   // pour downward (vUV.y up → subtract)
  return uv + (flow / asp) * (uFlow * 0.5);
}

// 4-stop metal gradient: shadow → ember → metal → specular tip.
vec3 metalRamp(float t) {
  t = clamp(t, 0.0, 1.0);
  if (t < 0.40) return mix(uPalA, uPalB, t / 0.40);
  if (t < 0.75) return mix(uPalB, uPalC, (t - 0.40) / 0.35);
  return mix(uPalC, uPalD, (t - 0.75) / 0.25);
}

void main() {
  vec2 uv = vUV;

  // 1. Liquefy: warp the coordinate, sample the dragged tone.
  vec2 wuv = warpUV(uv);
  float lum   = lumAt(wuv);
  float toneG = pow(clamp(lum, 0.0, 1.0), uGamma);

  // 2. Relief normal from the screen-space gradient of the warped tone — every
  //    liquid ridge gets a real slope (neighbours warp themselves, so dFdx of
  //    toneG is the gradient of the flowing surface for free).
  float relief = mix(0.4, 3.0, uRelief);
  vec3 N = normalize(vec3(-dFdx(toneG) * uRes.x, -dFdy(toneG) * uRes.y, 900.0 / relief));

  // 3. Lighting: moving Blinn glint + broad diagonal sheen sweep.
  vec3 L = normalize(vec3(cos(uLight), sin(uLight), 0.75));
  vec3 V = vec3(0.0, 0.0, 1.0);
  vec3 H = normalize(L + V);
  float ndl  = max(dot(N, L), 0.0);
  float spec = pow(max(dot(N, H), 0.0), mix(8.0, 90.0, uSheen));

  vec2  ldir  = vec2(cos(uLight), sin(uLight));
  float proj  = dot(uv - 0.5, ldir);
  float sweep = 0.5 + 0.5 * sin(proj * 3.2 + uTime * 0.6);
  float macro = sweep * sweep;

  // 4. Position on the metal ramp: warped brightness, lifted by the diffuse
  //    bevel term and the sweeping sheen.
  float metalT = clamp(toneG * 0.82 + ndl * 0.14 * uRelief + macro * 0.16 * uSheen, 0.0, 1.0);
  vec3 col = metalRamp(metalT);

  // Specular glints — tinted toward the hot tip, strongest on the sweep peaks.
  vec3 specCol = mix(vec3(1.0), uPalD, 0.35);
  col += specCol * spec * (0.55 + 0.45 * macro) * (0.35 + 0.9 * uSheen);

  // 5. Ember rim from the UN-warped source edge — glowing silhouette.
  float ls = lumAt(uv);
  float edge = length(vec2(dFdx(ls), dFdy(ls))) * (uRes.x + uRes.y) * 0.5;
  float rim = clamp(edge * 0.08, 0.0, 1.0);
  rim = pow(rim, 0.7);
  vec3 ember = mix(uPalB, uPalD, 0.35) * 1.6;
  col += ember * rim * uHeat * (0.5 + 0.5 * toneG);

  // Anisotropic brushed streak along the flow — micro metal grain.
  float streak = 0.5 + 0.5 * sin((wuv.x + wuv.y) * uRes.y * 0.09 + (wuv.y - uv.y) * 40.0);
  col *= (1.0 - 0.05 * uSheen) + 0.05 * uSheen * streak;

  // 6. Foundry grain — per-pixel hash, animated, heavier where the metal is lit.
  float g = hash(gl_FragCoord.xy + floor(uTime * 24.0) * 71.7);
  float grainAmt = uGrain * (0.35 + 0.65 * toneG);
  col *= 1.0 + (g - 0.5) * grainAmt * 0.9;

  // 7. COVERAGE: the flow, drip, heat and grain above already wind down with it;
  //    this lands what is left of the metal ramp on the pixel's OWN source colour.
  //    The warp collapses at the same rate, so the two are the same pixel — the
  //    metal lifts off the photo, it never ghosts a displaced copy over it.
  col = mix(srcAt(uv), col, uCov);

  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`,k=!1,T=null,C=null,F=null,E=null,R=null,$={},D=["uSrc","uRes","uFlow","uViscosity","uDrip","uSheen","uRelief","uHeat","uGrain","uGamma","uCov","uLight","uTime","uPalA","uPalB","uPalC","uPalD","uContrast","uBright","uInvert"],U={gold:["#160a06","#8a1e10","#e8a01e","#fff2c8"],copper:["#0f0806","#5e2410","#c8712e","#ffe0b0"],mercury:["#0a0c10","#3a4756","#9fb0c0","#ffffff"],obsidian:["#050507","#241a2e","#7d6a8f","#e8dcff"],crimson:["#0c0304","#5a0a12","#d21f2a","#ff9d86"]};function L(t,e,a){let l=t.createShader(e);return(t.shaderSource(l,a),t.compileShader(l),t.getShaderParameter(l,t.COMPILE_STATUS))?l:(console.error("molten shader:",t.getShaderInfoLog(l)),null)}let B="molten";function G(){(0,l.releaseContext)(C),(0,l.forgetGL)(B),k=!1,T=null,C=null,F=null,E=null,R=null}function _(t,e){let a=/^#?([0-9a-f]{6})$/i.exec((t||"").trim());if(!a)return e;let l=parseInt(a[1],16);return[(l>>16&255)/255,(l>>8&255)/255,(255&l)/255]}function O(t,e,a){return[t[0]+(e[0]-t[0])*a,t[1]+(e[1]-t[1])*a,t[2]+(e[2]-t[2])*a]}function N(t){return Math.max(0,Math.min(1,t))}t.s(["MOLTEN_PALETTES",0,U,"renderMolten",0,function(t,n,i,h,f,s=1){let u,m,c,M;if(!t.source)return;if(!function(){if(k)return!1;if(C&&!C.isContextLost())return(0,l.touchGL)(B,G),!0;C&&G();try{(T=document.createElement("canvas")).addEventListener("webglcontextlost",t=>{t.preventDefault(),G()}),(0,l.touchGL)(B,G);let t=T.getContext("webgl2",{alpha:!1,antialias:!1,depth:!1,stencil:!1,premultipliedAlpha:!1});if(!t)return k=!0,!1;let e=L(t,t.VERTEX_SHADER,S),a=L(t,t.FRAGMENT_SHADER,P);if(!e||!a)return k=!0,!1;let r=t.createProgram();if(t.attachShader(r,e),t.attachShader(r,a),t.linkProgram(r),!t.getProgramParameter(r,t.LINK_STATUS))return console.error("molten link:",t.getProgramInfoLog(r)),k=!0,!1;for(let e of(t.useProgram(r),D))$[e]=t.getUniformLocation(r,e);let o=t.createVertexArray();t.bindVertexArray(o);let n=t.createBuffer();return t.bindBuffer(t.ARRAY_BUFFER,n),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),t.STATIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,0,0),R=t.createTexture(),t.bindTexture(t.TEXTURE_2D,R),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),C=t,F=r,E=o,!0}catch(t){return console.error("molten init:",t),k=!0,!1}}())return void n.drawImage((0,e.effectFrame)(t),0,0,i,h);let d=C;(T.width!==i||T.height!==h)&&(T.width=i,T.height=h),d.activeTexture(d.TEXTURE0),d.bindTexture(d.TEXTURE_2D,R),d.pixelStorei(d.UNPACK_FLIP_Y_WEBGL,!0);try{(0,r.uploadSourceTex)(d,R,t,(0,e.effectFrame)(t))}catch{return}let p=259*(t.contrast+255)/(255*(259-t.contrast)),g=t.moltenPalette||"gold",w=U[g]||U.gold;"custom"===g?(m=O(u=_(t.moltenColorA??"#160a06",[.086,.039,.024]),M=_(t.moltenColorB??"#fff2c8",[1,.949,.784]),.35),c=O(u,M,.72)):(u=_(w[0],[.086,.039,.024]),m=_(w[1],[.54,.12,.06]),c=_(w[2],[.91,.63,.12]),M=_(w[3],[1,.949,.784]));let b=!!t.animated&&null!=f,x=Math.max(300,t.animSpeed||3e3),y=(0,o.animAmount)(t,f),A=b?f/x*.4*y:0,v=(t.moltenLight??135)*Math.PI/180+A;d.viewport(0,0,i,h),d.useProgram(F),d.bindVertexArray(E),d.uniform1i($.uSrc,0),d.uniform2f($.uRes,i,h);let I=(0,a.coverageAmount)(t);d.uniform1f($.uFlow,N((t.moltenFlow??55)/100)*I),d.uniform1f($.uViscosity,1.5+4.5*N((t.moltenViscosity??45)/100)),d.uniform1f($.uDrip,N((t.moltenDrip??45)/100)*I),d.uniform1f($.uSheen,N((t.moltenSheen??70)/100)),d.uniform1f($.uRelief,N((t.moltenRelief??55)/100)),d.uniform1f($.uHeat,N((t.moltenHeat??55)/100)*I),d.uniform1f($.uGrain,N((t.moltenGrain??40)/100)*I),d.uniform1f($.uCov,I),d.uniform1f($.uGamma,.6+1.7999999999999998*N((t.moltenContrast??55)/100)),d.uniform1f($.uLight,v),d.uniform1f($.uTime,b?f/x*2*y:0),d.uniform3f($.uPalA,u[0],u[1],u[2]),d.uniform3f($.uPalB,m[0],m[1],m[2]),d.uniform3f($.uPalC,c[0],c[1],c[2]),d.uniform3f($.uPalD,M[0],M[1],M[2]),d.uniform1f($.uContrast,p),d.uniform1f($.uBright,t.brightness/100),d.uniform1f($.uInvert,+!!t.invert),d.drawArrays(d.TRIANGLES,0,3),n.drawImage(T,0,0)}],41785);var q=t.i(82546),z=t.i(38848),X=t.i(35022);let W=null,V=!1,H=1,Y=null,j=null,K=null;var J=t.i(8430),Z=t.i(81372);function Q(t,e,a){return .299*t+.587*e+.114*a}function tt(t){return t<0?0:t>255?255:t}function te(t){return t<0?0:t>1?1:t}let ta=null,tl=null,tr=null,to=null,tn=null,ti=null,th=null;function tf(t,a,l){if(!t.source)return null;ta||(tl=(ta=document.createElement("canvas")).getContext("2d",{willReadFrequently:!0}),to=(tr=document.createElement("canvas")).getContext("2d",{willReadFrequently:!0})),(ta.width!==a||ta.height!==l)&&(ta.width=a,ta.height=l,tr.width=a,tr.height=l);let r=tm(t,a,l);if(th&&th.key===r)return th.data;tl.clearRect(0,0,a,l);let o=(0,e.effectFrame)(t)??t.source;try{tl.drawImage(o,0,0,a,l)}catch{return null}let n=tl.getImageData(0,0,a,l).data,i=t.contrast||0,h=259*(i+255)/(255*(259-i)),f=t.brightness/100*255,s=t.invert;for(let t=0;t<n.length;t+=4){let e=n[t],a=n[t+1],l=n[t+2];s&&(e=255-e,a=255-a,l=255-l),n[t]=tt(h*(e-128)+128+f),n[t+1]=tt(h*(a-128)+128+f),n[t+2]=tt(h*(l-128)+128+f)}return th={key:r,data:n},n}let ts=new Map;function tu(t,e,a){let l=ts.get(t);if(l&&l.key===e)return l.val;let r=a();return ts.set(t,{key:e,val:r}),r}function tm(t,a,l){let o=(0,e.effectFrame)(t)??t.source;return`${(0,r.sourceTexKey)(t,o)}|${a}x${l}|${t.brightness}|${t.contrast}|${+!!t.invert}`}function tc(t,e,a){let l=a<=t?0:a>=e?1:(a-t)/(e-t);return l*l*(3-2*l)}function tM(t){let e=Math.imul(0|t,0x165667b1)+0x27d4eb2f>>>0;return(((e=Math.imul(e^e>>>13,0x4bf19f61)>>>0)^e>>>16)>>>0)/0x100000000}function td(t,e){return Math.max(3,Math.round(e/900*(4+t/100*24)))}function tp(t){let e=t.replace("#",""),a=parseInt(3===e.length?e.split("").map(t=>t+t).join(""):e,16);return[a>>16&255,a>>8&255,255&a]}function tg(t,e,a){if(!(a>=1))for(let l=0;l<t.length;l+=4)t[l]=e[l]+(t[l]-e[l])*a,t[l+1]=e[l+1]+(t[l+1]-e[l+1])*a,t[l+2]=e[l+2]+(t[l+2]-e[l+2])*a}function tw(t,e,a,l=1){a&&tg(e.data,a,l),to.putImageData(e,0,0),t.drawImage(tr,0,0)}function tb(t,e,a,l,r=1){if(l&&r<1){let t=to.getImageData(0,0,e,a);tg(t.data,l,r),to.putImageData(t,0,0)}t.drawImage(tr,0,0)}let tx=null,ty=null,tA=null,tv=null,tI=null,tS=null,tP="",tk=[1,1,0,-1,-1,-1,0,1],tT=[0,1,1,1,0,-1,-1,-1],tC=null,tF=null,tE=new Uint32Array(256),tR=new Uint32Array(256),t$=null,tD="";function tU(t){return(!tC||tC.length<t)&&(tC=new Float32Array(t),tF=new Float32Array(t),t$=new Float32Array(t),tD=""),tC}let tL=new Float32Array(256),tB=new Float32Array(16),tG=new Float32Array(16),t_=new Float32Array(256),tO=null,tN=null;function tq(t){return(!tO||tO.length<t)&&(tO=new Uint8Array(t),tN=new Uint8Array(t)),tO}function tz(t){return function(){t|=0;let e=Math.imul((t=t+0x6d2b79f5|0)^t>>>15,1|t);return(((e=e+Math.imul(e^e>>>7,61|e)^e)^e>>>14)>>>0)/0x100000000}}function tX(t,e,a,l){if(l<1)return t.slice();let r=new Float32Array(e*a),o=new Float32Array(e*a),n=1/(2*l+1);for(let o=0;o<a;o++){let a=o*e,i=0;for(let r=-l;r<=l;r++)i+=t[a+Math.min(e-1,Math.max(0,r))];for(let o=0;o<e;o++)r[a+o]=i*n,i+=t[a+Math.min(e-1,o+l+1)]-t[a+Math.max(0,o-l)]}for(let t=0;t<e;t++){let i=0;for(let o=-l;o<=l;o++)i+=r[Math.min(a-1,Math.max(0,o))*e+t];for(let h=0;h<a;h++)o[h*e+t]=i*n,i+=r[Math.min(a-1,h+l+1)*e+t]-r[Math.max(0,h-l)*e+t]}return o}let tW={steel:[[25,35,55],[210,225,255]],gold:[[50,35,8],[255,215,120]],copper:[[50,20,10],[245,150,90]],mono:[[15,15,18],[240,242,248]]},tV={inferno:[[0,0,4],[40,11,84],[101,21,110],[159,42,99],[212,72,66],[245,125,21],[250,193,39],[252,255,164]],viridis:[[68,1,84],[59,82,139],[33,145,140],[94,201,98],[253,231,37]],magma:[[0,0,4],[40,11,84],[101,21,110],[183,55,121],[240,110,120],[254,180,130],[252,253,191]],sunset:[[20,16,54],[86,32,104],[173,54,105],[240,110,80],[255,190,90]],tealorange:[[8,30,44],[18,74,92],[150,150,140],[224,150,90],[250,210,140]],noir:[[8,10,20],[60,66,86],[150,156,172],[235,238,245]],cyberpunk:[[12,4,30],[120,10,120],[220,20,140],[80,200,230],[200,255,255]],gold:[[16,10,4],[70,42,20],[150,100,44],[214,166,92],[250,232,180]]};function tH(t){let e=(t||"").replace("#","");3===e.length&&(e=e[0]+e[0]+e[1]+e[1]+e[2]+e[2]);let a=parseInt(e,16);return isFinite(a)?[a>>16&255,a>>8&255,255&a]:[0,0,0]}let tY=[{p:0,c:"#12235c"},{p:.3,c:"#7a1f6b"},{p:.55,c:"#c0392b"},{p:.78,c:"#e08a1e"},{p:1,c:"#f6d55c"}],tj={pop:[[236,64,122],[255,214,64],[38,198,218],[124,77,255],[255,112,67],[15,15,22],[255,245,225],[139,195,74],[3,169,244],[233,30,99]],neon:[[255,0,170],[0,229,255],[41,98,255],[118,255,3],[255,234,0],[124,20,160],[12,10,24]],acid:[[205,255,0],[255,145,0],[255,0,200],[0,200,180],[140,60,220],[255,255,90],[20,22,16]],warm:[[229,57,53],[255,143,0],[255,202,40],[121,85,72],[255,236,209],[136,14,79],[244,143,177]]},tK=null;function tJ(t,e,l,r,o,n){let i=l*r,h=0;for(let e=0;e<i;e++)t[e]>.15&&h++;h<.2*i&&(o=.1,n=.9);let f=(0,a.covNearness)(t,l,r),s=1/0,u=-1/0;for(let a=0;a<i;a++){let l=t[a]*o+f[a]*n;e[a]=l,l<s&&(s=l),l>u&&(u=l)}let m=u>s?1/(u-s):0;for(let t=0;t<i;t++)e[t]=(e[t]-s)*m}let tZ=null,tQ=null,t0=null,t1=null;function t2(t){return(!t0||t0.length<t)&&(t0=new Float32Array(t),t1=new Float32Array(t)),t0}function t5(t,e,l){let r=t*e,o=t1;tJ(t0,o,t,e,.6,.4);let n=(0,a.covSolveThreshold)(o,r,l,.03);for(let t=0;t<r;t++)o[t]=(0,a.covGate)(o[t],n,.03);return o}function t3(t,e,a,l){let r=to.createImageData(a,l);r.data.set(e),tw(t,r)}let t4={rainbow:[[0,"#001a55"],[.18,"#0b3fd4"],[.35,"#00a3d9"],[.5,"#1fb84d"],[.65,"#b6e02a"],[.78,"#ffd21a"],[.9,"#ff5a1a"],[1,"#ffffff"]],ironbow:[[0,"#000000"],[.13,"#10023a"],[.28,"#4a0a6b"],[.42,"#8f1a5a"],[.55,"#d21e3c"],[.68,"#f5511e"],[.8,"#ff9500"],[.9,"#ffe23d"],[1,"#ffffff"]],whitehot:[[0,"#000000"],[1,"#ffffff"]],blackhot:[[0,"#ffffff"],[1,"#000000"]],lava:[[0,"#000000"],[.3,"#4a0000"],[.55,"#c21807"],[.75,"#ff6f00"],[.9,"#ffd000"],[1,"#fffde0"]],arctic:[[0,"#00111f"],[.3,"#062f5c"],[.55,"#0a6fb5"],[.75,"#4fc3f7"],[.9,"#b3e5fc"],[1,"#ffffff"]]},t6=new Map,t8=null,t9=null,t7=null,et="",ee=1,ea=null,el=null;function er(t,e,a,l,r){if(r<1)return;let o=1/(2*r+1);for(let n=0;n<l;n++){let l=n*a,i=0;for(let e=-r;e<=r;e++)i+=t[l+Math.min(a-1,Math.max(0,e))];for(let n=0;n<a;n++){e[l+n]=i*o;let h=Math.min(a-1,n+r+1),f=Math.max(0,n-r);i+=t[l+h]-t[l+f]}}for(let n=0;n<a;n++){let i=0;for(let t=-r;t<=r;t++)i+=e[Math.min(l-1,Math.max(0,t))*a+n];for(let h=0;h<l;h++){t[h*a+n]=i*o;let f=Math.min(l-1,h+r+1),s=Math.max(0,h-r);i+=e[f*a+n]-e[s*a+n]}}}function eo(t,e,a,l,r,o){l<0?l=0:l>e-1&&(l=e-1),r<0?r=0:r>a-1&&(r=a-1);let n=0|l,i=0|r,h=n+1<e?n+1:n,f=i+1<a?i+1:i,s=l-n,u=r-i,m=(i*e+n)*4+o,c=(f*e+n)*4+o,M=t[m]+(t[(i*e+h)*4+o]-t[m])*s;return M+(t[c]+(t[(f*e+h)*4+o]-t[c])*s-M)*u}function en(t,e){if(e<=0)return 0;let a=e+e;return t<0&&(t=-t),t>a&&(t%=a),t>e?a-t:t}function ei(t,e,a,l,r,o){l=en(l,e-1),r=en(r,a-1);let n=0|l,i=0|r,h=n+1<e?n+1:n,f=i+1<a?i+1:i,s=l-n,u=r-i,m=(i*e+n)*4+o,c=(f*e+n)*4+o,M=t[m]+(t[(i*e+h)*4+o]-t[m])*s;return M+(t[c]+(t[(f*e+h)*4+o]-t[c])*s-M)*u}let eh=new Float64Array(3),ef=null,es=0,eu=0,em=null,ec=null,eM=-1,ed=null,ep=null;function eg(t){let e=43758.5453*Math.sin(127.1*t);return e-Math.floor(e)}function ew(t,e,a){let l=a;return(l<0&&(l+=1),l>1&&(l-=1),l<1/6)?t+(e-t)*6*l:l<.5?e:l<2/3?t+(e-t)*(2/3-l)*6:t}let eb=[0,0],ex=null,ey=null,eA=0,ev=0,eI=null,eS=null,eP=null,ek=null,eT=null,eC=null,eF=null,eE=null,eR=null,e$=null,eD=null,eU=null,eL=null;function eB(t,e){let a=0x165667b1*t+0x27d4eb2f*e|0;return(((a=(a^a>>>13)*0x4bf19f61)^a>>>16)>>>0)/0x100000000}t.s(["gmPresetStops",0,function(t){let e=tV[t]??tV.inferno,a=e.length;return e.map((t,e)=>{var l,r,o;let n;return{p:a>1?e/(a-1):0,c:(l=t[0],r=t[1],o=t[2],n=t=>Math.max(0,Math.min(255,Math.round(t))).toString(16).padStart(2,"0"),`#${n(l)}${n(r)}${n(o)}`)}})},"renderAnaglyph",0,function(t,e,a,l,r,n=1){let i=tf(t,a,l);if(!i){t.source&&e.drawImage(t.source,0,0,a,l);return}let h=(t.agDisparity??40)/100*32,f=(t.agFocus??50)/100,s=1+Math.round((t.agDepthBlur??60)/100*15),u=String(t.agScheme??"redcyan"),m=a*l,{lum:c,depth:M}=tu("anaglyph",`${tm(t,a,l)}|${s}`,()=>{let t=new Float32Array(m);for(let e=0,a=0;e<m;e++,a+=4)t[e]=(.299*i[a]+.587*i[a+1]+.114*i[a+2])/255;return{lum:t,depth:tX(t,a,l,s)}}),{amt:d,p:p}=(0,o.motionClock)(t,r),g=0;if(d>0){let t=2*Math.PI;f+=.3*d*Math.sin(t*p),h*=1+.3*d*Math.sin(t*p*2),g=.18*d*Math.sin(t*p)}let w=new Uint8ClampedArray(4*m);if("chromadepth"===u)for(let t=0;t<m;t++){let e=(1-(g?Math.min(1,Math.max(0,M[t]+g)):M[t]))*240,a=.35+.65*c[t],l=.85*a,r=e/60,o=l*(1-Math.abs(r%2-1)),n=a-l,i=0,h=0,f=0;r<1?(i=l,h=o):r<2?(i=o,h=l):r<3?(h=l,f=o):r<4?(h=o,f=l):r<5?(i=o,f=l):(i=l,f=o);let s=t<<2;w[s]=(i+n)*255,w[s+1]=(h+n)*255,w[s+2]=(f+n)*255,w[s+3]=255}else{let t="greenmagenta"===u;for(let e=0;e<l;e++)for(let l=0;l<a;l++){let r=e*a+l,o=h*(M[r]-f),n=Math.round(l+o);n<0?n=0:n>a-1&&(n=a-1);let s=Math.round(l-o);s<0?s=0:s>a-1&&(s=a-1);let u=(e*a+n)*4,m=(e*a+s)*4,c=r<<2;t?(w[c]=i[m],w[c+1]=i[u+1]):(w[c]=i[u],w[c+1]=i[m+1]),w[c+2]=i[m+2],w[c+3]=255}}t3(e,w,a,l)},"renderBeacon",0,function(t,e,a,l,r,o=1){let n=tf(t,a,l);if(!n){t.source&&e.drawImage(t.source,0,0,a,l);return}let i=Math.max(4,1.4*td(t.beaconScale??8,a)),h=(t.beaconBloomIntensity??45)/100,f=(t.beaconBloomRadius??0)/100,s=(t.beaconBloomOpacity??14)/100,u=h>.001&&s>.001,m=.5+1.4*h,c=Math.max(4,(t.beaconDecay??36)/100*40+4),M=t.beaconColorMode??"source",d=!!t.beaconAuto,p=t.beaconAngle??0,g=Math.max(1,Math.ceil(a/i)),w=Math.max(1,Math.ceil(l/i)),b=g*w,x=to,y=x.createImageData(a,l);y.data.set(n),x.putImageData(y,0,0),tn||(ti=(tn=document.createElement("canvas")).getContext("2d",{willReadFrequently:!0})),(tn.width!==g||tn.height!==w)&&(tn.width=g,tn.height=w),ti.imageSmoothingEnabled=!0,ti.clearRect(0,0,g,w),ti.drawImage(tr,0,0,a,l,0,0,g,w);let A=ti.getImageData(0,0,g,w).data,v=new Float32Array(b),I=new Float32Array(b),S=new Float32Array(b),P=new Float32Array(b);for(let t=0;t<b;t++){let e=A[4*t],a=A[4*t+1],l=A[4*t+2];v[t]=e,I[t]=a,S[t]=l,P[t]=Q(e,a,l)/255}if(d){let t=0,e=0;for(let a=1;a<w-1;a++)for(let l=1;l<g-1;l++){let r=a*g+l,o=P[r+1]-P[r-1],n=P[r+g]-P[r-g];t+=-o*P[r],e+=-n*P[r]}(0!==t||0!==e)&&(p=180*Math.atan2(e,t)/Math.PI)}let k=p*Math.PI/180,T=Math.cos(k),C=Math.sin(k);if(t.animated&&null!=r){let e=Math.max(300,t.animSpeed||3e3),a=te((t.animIntensity??60)/100);u&&(m*=1+.18*a*Math.sin(r%e/e*Math.PI*2))}if(e.save(),e.globalCompositeOperation="source-over",e.fillStyle="#000",e.fillRect(0,0,a,l),u){let t=Math.round(c),r=new Float32Array(b),o=new Float32Array(b),n=new Float32Array(b);for(let e=0;e<w;e++)for(let a=0;a<g;a++){let l=e*g+a,i=0,h=0,f=0;for(let l=0;l<t;l++){let t=Math.round(a-T*l),r=Math.round(e-C*l);if(t<0||r<0||t>=g||r>=w)break;let o=r*g+t,n=Math.pow(P[o],2.2)*Math.exp(-l/(.5*c));i+=v[o]*n,h+=I[o]*n,f+=S[o]*n}let s=.6*Math.pow(P[l],2.2);r[l]=i+v[l]*s,o[l]=h+I[l]*s,n[l]=f+S[l]*s}let u=ti.createImageData(g,w);for(let t=0;t<b;t++){let e=r[t]*m,a=o[t]*m,l=n[t]*m;u.data[4*t]=235*e/(e+210),u.data[4*t+1]=235*a/(a+210),u.data[4*t+2]=235*l/(l+210),u.data[4*t+3]=255}ti.putImageData(u,0,0),e.globalCompositeOperation="lighter",e.imageSmoothingEnabled=!0,e.globalAlpha=.8*s,e.filter=`blur(${(i*(.35+1.4*f)).toFixed(2)}px)`,e.drawImage(tn,0,0,g,w,0,0,a,l),e.globalAlpha=s*Math.min(1,.25+1.1*h),e.filter=`blur(${(i*(.8+11*f)).toFixed(2)}px)`,e.drawImage(tn,0,0,g,w,0,0,a,l),e.globalAlpha=1,e.filter="none"}let F=["■","8","X","*","+","·"];e.globalCompositeOperation="source-over",e.textAlign="center",e.textBaseline="middle";let E=1.12-(t.beaconSpacing??0)/100*.52;e.font=`${Math.round(i*E)}px "Courier New", Courier, monospace`;for(let t=0;t<w;t++)for(let a=0;a<g;a++){let l=t*g+a,r=P[l];if(r<.06)continue;let o=Math.min(F.length-1,Math.floor((1-r)*F.length)),n=v[l],h=I[l],f=S[l];if("white"===M)n=h=f=255;else{let t=.5+.7*r;if(n=tt(n*(1+t)),h=tt(h*(1+t)),f=tt(f*(1+t)),r>.82){let t=(r-.82)/.18;n+=(255-n)*t,h+=(255-h)*t,f+=(255-f)*t}}let s=a*i+i/2,u=t*i+i/2;r>.78?(e.shadowColor=`rgb(${0|n},${0|h},${0|f})`,e.shadowBlur=.35*i):e.shadowBlur=0,e.fillStyle=`rgb(${0|n},${0|h},${0|f})`,e.fillText(F[o],s,u)}e.shadowBlur=0,e.restore()},"renderChrome",0,function(t,e,a,l,r,n=1){let i=tf(t,a,l);if(!i){t.source&&e.drawImage(t.source,0,0,a,l);return}let h=Math.max(1,Math.min(20,Math.round(t.chBands??6))),f=1+Math.round((t.chSmooth??50)/100*12),s=(t.chLight??135)*Math.PI/180,u=2+(t.chShine??60)/100*70,m=String(t.chTint??"steel"),c="oilslick"===m,[M,d]=tW[m]??tW.steel,p=a*l,g=tu("chrome",`${tm(t,a,l)}|${f}`,()=>{let t=new Float32Array(p);for(let e=0,a=0;e<p;e++,a+=4)t[e]=(.299*i[a]+.587*i[a+1]+.114*i[a+2])/255;return tX(t,a,l,f)}),{amt:w,p:b}=(0,o.motionClock)(t,r),x=g,y=0,A=s;if(w>0){y=Math.PI*b,A=s+.5*w*Math.sin(2*Math.PI*b);let t=new Float32Array(p),e=Math.min(a,l),r=2*Math.PI*2.2/e,o=2*Math.PI*1.3/e,n=4*Math.PI*b,i=.035*w,h=new Float32Array(a),f=new Float32Array(a),u=new Float32Array(l),m=new Float32Array(l);for(let t=0;t<a;t++)h[t]=Math.sin(r*t-n),f[t]=Math.cos(r*t-n);for(let t=0;t<l;t++)u[t]=Math.sin(o*t),m[t]=Math.cos(o*t);for(let e=0,r=0;e<l;e++)for(let l=0;l<a;l++,r++)t[r]=g[r]+i*(h[l]*m[e]+f[l]*u[e]);x=t}let v=Math.cos(A),I=Math.sin(A),S=new Uint8ClampedArray(4*p);for(let t=0;t<l;t++){let e=t>0?t-1:0,r=t<l-1?t+1:l-1;for(let l=0;l<a;l++){let o,n,i,f=l>0?l-1:0,s=l<a-1?l+1:a-1,m=t*a+l,p=x[m],g=Math.abs(Math.sin(p*h*Math.PI+y)),w=x[t*a+f]-x[t*a+s],b=x[e*a+l]-x[r*a+l],A=Math.sqrt(w*w+b*b+.0225)||1,P=w/A,k=b/A,T=P*v+k*I,C=Math.pow(T>0?T:0,u),F=.55+.45*(-(.5*k)+.5);if(c){let t=(320*g+90*p)%360,e=.5+.5*g,a=.7*e,l=t/60,r=a*(1-Math.abs(l%2-1)),h=e-a,f=0,s=0,u=0;l<1?(f=a,s=r):l<2?(f=r,s=a):l<3?(s=a,u=r):l<4?(s=r,u=a):l<5?(f=r,u=a):(f=a,u=r),o=(f+h)*255,n=(s+h)*255,i=(u+h)*255}else o=M[0]+(d[0]-M[0])*g,n=M[1]+(d[1]-M[1])*g,i=M[2]+(d[2]-M[2])*g;let E=.4+.6*F,R=255*C,$=m<<2;S[$]=o*E+R,S[$+1]=n*E+R,S[$+2]=i*E+R,S[$+3]=255}}t3(e,S,a,l)},"renderComic",0,function(t,e,a,l,r,n=1){let i=tf(t,a,l);if(!i){t.source&&e.drawImage(t.source,0,0,a,l);return}let h=Math.max(2,Math.min(8,Math.round(t.cmLevels??5))),f=Math.max(0,Math.min(1,(t.cmInk??90)/100)),s=Math.max(0,Math.min(1,(t.cmThreshold??45)/100)),u=Math.max(1,Math.min(3,Math.round(t.cmThickness??1))),m=Math.max(0,Math.min(1,(t.cmSmooth??40)/100)),c=a*l,M=tu("comic",`${tm(t,a,l)}|${m}`,()=>{let t=new Float32Array(c),e=new Float32Array(c),r=new Float32Array(c);for(let a=0,l=0;a<c;a++,l+=4)t[a]=i[l],e[a]=i[l+1],r[a]=i[l+2];let o=Math.round(3*m);o>0&&(t=tX(t,a,l,o),e=tX(e,a,l,o),r=tX(r,a,l,o));let n=new Float32Array(c);for(let t=0,e=0;t<c;t++,e+=4)n[t]=.299*i[e]+.587*i[e+1]+.114*i[e+2];return{cr:t,cg:e,cb:r,lum:n}}),{cr:d,cg:p,cb:g}=M,w=M.lum,{amt:b,p:x}=(0,o.motionClock)(t,r);if(b>0){let t=Math.floor(24*x),e=1.4*b*Math.max(1,a/900),r=6.283*tM(3*t+1),o=6.283*tM(3*t+2),n=6.283*tM(3*t+3),i=new Int16Array(l),h=new Int16Array(a);for(let t=0;t<l;t++)i[t]=Math.round(e*(Math.sin(.045*t+r)+.5*Math.sin(.13*t+n)));for(let t=0;t<a;t++)h[t]=Math.round(e*(Math.sin(.041*t+o)+.5*Math.sin(.12*t+r)));let f=M.lum,s=new Float32Array(c);for(let t=0;t<l;t++){let e=i[t];for(let r=0;r<a;r++){let o=r+e,n=t+h[r];o=o<0?0:o>a-1?a-1:o,n=n<0?0:n>l-1?l-1:n,s[t*a+r]=f[n*a+o]}}w=s}let y=20+420*s,A=new Uint8Array(c);for(let t=1;t<l-1;t++)for(let e=1;e<a-1;e++){let l=t*a+e,r=-w[l-a-1]-2*w[l-1]-w[l+a-1]+w[l-a+1]+2*w[l+1]+w[l+a+1],o=-w[l-a-1]-2*w[l-a]-w[l-a+1]+w[l+a-1]+2*w[l+a]+w[l+a+1];Math.sqrt(r*r+o*o)>y&&(A[l]=1)}if(u>1){let t=new Uint8Array(A),e=u-1;for(let r=0;r<l;r++)for(let o=0;o<a;o++)if(A[r*a+o])for(let n=-e;n<=e;n++){let i=r+n;if(!(i<0)&&!(i>=l))for(let l=-e;l<=e;l++){let e=o+l;e<0||e>=a||(t[i*a+e]=1)}}A.set(t)}let v=255/(h-1),I=new Uint8ClampedArray(4*c);for(let t=0,e=0;t<c;t++,e+=4){let a=Math.round(d[t]/v)*v,l=Math.round(p[t]/v)*v,r=Math.round(g[t]/v)*v;if(A[t]){let t=1-f;a*=t,l*=t,r*=t}I[e]=a,I[e+1]=l,I[e+2]=r,I[e+3]=255}t3(e,I,a,l)},"renderCrosshatch",0,function(t,e,l,r,o,n=1){let i=tf(t,l,r);if(!i){t.source&&e.drawImage(t.source,0,0,l,r);return}let h=(0,a.coverageAmount)(t);if(h<=0)return void t3(e,i,l,r);let f=Math.max(5,td(t.hatchScale??50,l)),s=t.hatchInk??"#172044",u=t.hatchPaper??"#f2efe7",m=t.animated&&null!=o?o/Math.max(300,t.animSpeed||3e3):0,c=0!==m?.22*f:0,M=Math.ceil(l/f),d=Math.ceil(r/f),p=null;if(h<1){let t=t2(M*d);for(let e=0;e<d;e++)for(let a=0;a<M;a++){let o=(Math.min(r-1,e*f)*l+Math.min(l-1,a*f))*4;t[e*M+a]=1-Q(i[o],i[o+1],i[o+2])/255}p=t5(M,d,h)}let g=to;g.globalAlpha=1;let w=null;if(p){let t=g.createImageData(l,r);t.data.set(i),g.putImageData(t,0,0),w=new Path2D;for(let t=0;t<d;t++)for(let e=0;e<M;e++)p[t*M+e]>=.5&&w.rect(e*f,t*f,f,f);g.globalAlpha=1,g.fillStyle=u,g.fill(w),g.globalAlpha=1}else g.fillStyle=u,g.fillRect(0,0,l,r);let b=t.hatchWeight??1,x=t.hatchDarkness??50,y=(t.hatchAngle??0)*Math.PI/180,A=(x-50)/50*60,v=85+A,I=160+A,S=Math.max(.5,f/8*b),P=S>1?function(t,e,a,l){let r=`${t}|${e}|${a}|${l}`;if(tK&&tK.key===r)return tK;let o=t/2,n=Math.hypot(o,o+4)+e/2+2;return tK={key:r,size:t,lineWidth:e,cos:Math.cos(a),sin:Math.sin(a),ink:l,pad:Math.max(0,Math.ceil(n-o)),tiles:[]}}(f,S,y,s):null,k=Math.cos(y),T=Math.sin(y);P?w&&(g.save(),g.clip(w)):(g.strokeStyle=s,g.lineWidth=S,g.beginPath());for(let t=0;t<r;t+=f)for(let e=0;e<l;e+=f){if(p&&p[t/f*M+e/f]<.5)continue;let a=(Math.min(r-1,t)*l+Math.min(l-1,e))*4,o=Q(i[a],i[a+1],i[a+2]),n=o<v?3:o<I?2:1,h=c?Math.sin(m*Math.PI*2+.13*e+.07*t)*c:0,s=c?Math.cos(m*Math.PI*2+.05*e+.11*t)*c:0;if(!P){let a=e+f/2,l=t+f/2,r=(t,e,r,o)=>{let n=t-a,i=e-l,f=r-a,u=o-l;g.moveTo(a+n*k-i*T+h,l+n*T+i*k+s),g.lineTo(a+f*k-u*T+h,l+f*T+u*k+s)};for(let a=0;a<n;a++){let l=2*a;r(e,t+l,e+f,t+f+l),3===n&&r(e+f,t+l,e,t+f+l)}continue}let u=Math.floor(h),d=Math.round((h-u)*4);4===d&&(u++,d=0);let w=Math.floor(s),b=Math.round((s-w)*4);4===b&&(w++,b=0),g.drawImage(function(t,e,a,l){let r=((e-1)*4+l)*4+a,o=t.tiles[r];if(o)return o;let{size:n,pad:i,cos:h,sin:f}=t,s=document.createElement("canvas");s.width=s.height=n+2*i;let u=s.getContext("2d",{willReadFrequently:!0});u.strokeStyle=t.ink,u.lineWidth=t.lineWidth;let m=a/4,c=l/4,M=i+n/2,d=i+n/2,p=(t,e,a,l)=>{let r=t-M,o=e-d,n=a-M,i=l-d;u.moveTo(M+r*h-o*f+m,d+r*f+o*h+c),u.lineTo(M+n*h-i*f+m,d+n*f+i*h+c)};u.beginPath();for(let t=0;t<e;t++){let a=2*t;p(i,i+a,i+n,i+n+a),3===e&&p(i+n,i+a,i,i+n+a)}return u.stroke(),t.tiles[r]=s,s}(P,n,d,b),e-P.pad+u,t-P.pad+w)}P?w&&g.restore():w?(g.save(),g.clip(w),g.stroke(),g.restore()):g.stroke(),tb(e,l,r)},"renderCrystallize",0,function(t,e,a,l,r,n=1){let i=tf(t,a,l);if(!i){t.source&&e.drawImage(t.source,0,0,a,l);return}let h=Math.max(3,Math.round(t.crystalCells??24)),f=Math.max(0,Math.min(1,(t.crystalJitter??70)/100)),s=Math.max(0,Math.min(1,(t.crystalOutline??0)/100)),u=(t.crystalSeed??0)|0,m=t=>{let e=43758.5453*Math.sin((t+.61803399*u)*127.1);return e-Math.floor(e)},c=Math.ceil(a/h)+2,M=Math.ceil(l/h)+2,d=c*M,p=new Float32Array(d),g=new Float32Array(d),w=new Float64Array(d),b=new Float64Array(d),x=new Float64Array(d),y=new Float64Array(d),{amt:A,p:v}=(0,o.motionClock)(t,r),I=2*Math.PI,S=.22*A*h;for(let t=0;t<M;t++)for(let e=0;e<c;e++){let a=t*c+e;if(p[a]=(e-1+.5+(m(2*a)-.5)*f)*h,g[a]=(t-1+.5+(m(2*a+1)-.5)*f)*h,A>0){let t=m(3*a+7)*I+I*v*(.5>m(5*a+3)?1:-1);p[a]+=S*Math.cos(t),g[a]+=S*Math.sin(t)}}let P=new Int32Array(a*l);for(let t=0;t<l;t++){let e=(t/h|0)+1;for(let l=0;l<a;l++){let r=(l/h|0)+1,o=1e12,n=e*c+r;for(let a=-1;a<=1;a++){let i=e+a;if(!(i<0)&&!(i>=M))for(let e=-1;e<=1;e++){let a=r+e;if(a<0||a>=c)continue;let h=i*c+a,f=l-p[h],s=t-g[h],u=f*f+s*s;u<o&&(o=u,n=h)}}let f=(t*a+l)*4;w[n]+=i[f],b[n]+=i[f+1],x[n]+=i[f+2],y[n]++,P[t*a+l]=n}}for(let t=0;t<d;t++)y[t]&&(w[t]/=y[t],b[t]/=y[t],x[t]/=y[t]);if(A>0)for(let t=0;t<d;t++){let e=1+.16*A*Math.cos(I*v+m(11*t+5)*I);w[t]*=e,b[t]*=e,x[t]*=e}let k=new Uint8ClampedArray(a*l*4);for(let t=0;t<l;t++)for(let e=0;e<a;e++){let r=t*a+e,o=P[r],n=4*r,i=w[o],h=b[o],f=x[o];if(s>0&&(e>0&&P[r-1]!==o||e<a-1&&P[r+1]!==o||t>0&&P[r-a]!==o||t<l-1&&P[r+a]!==o)){let t=1-s;i*=t,h*=t,f*=t}k[n]=i,k[n+1]=h,k[n+2]=f,k[n+3]=255}t3(e,k,a,l)},"renderDistort",0,function(t,e,a,l,r,n=1){let i=tf(t,a,l);if(!i){t.source&&e.drawImage(t.source,0,0,a,l);return}t3(e,i,a,l);let h=t.renderMode,f=t.distortAmount??50,s={amount:f,radius:t.distortRadius??100,centerX:t.distortCenterX??50,centerY:t.distortCenterY??50,wavelength:t.distortWavelength??40,ridges:t.distortRidges??7,period:t.distortPeriod??100,rotation:f,mode:t.distortPolarMode??"rect2polar",phase:0,phaseMix:0,ringRot:null},u=null,{amt:m,p:c}=(0,o.motionClock)(t,r);if(m>0){let t=2*Math.PI;switch(h){case"pinch":s.amount=f*(1+.9*m*((Math.sin(t*c)+.3*(1-Math.cos(t*c)))/1.35));break;case"spherize":s.centerX+=16*m*Math.cos(t*c)-16*m,s.centerY+=11*m*Math.sin(t*c),s.amount=f*(1+.25*m*Math.sin(t*c*2));break;case"twirl":s.amount=f*(1+.85*m*Math.sin(t*c));break;case"ripple":case"zigzag":case"shear":s.phase=t*c,s.phaseMix=m;break;case"polar":s.ringRot=(u=function(t,e){let a=new Float64Array(7),l=new Float64Array(7);for(let r=1;r<7;r++){let o=43758.5453*Math.sin(127.1*r+311.7),n=(1&r?1:-1)*Math.PI*(.45+.95*(o-Math.floor(o)))*e,i=tc(.1+(r-1)*.016,.3+(r-1)*.016,t),h=(t-(.52+(6-r)*.056))/.1;if(h<=0)a[r]=n*i;else if(h<.45){let t=h/.45;a[r]=n*(1-t*t)}else if(h<1){let t=(h-.45)/.55;a[r]=-(.11*Math.sign(n))*e*Math.sin(3*Math.PI*t)*(1-t)*(1-t)}h>=.45&&h<1.2&&(l[r]=e*Math.max(0,1-(h-.45)/.5))}return{rot:a,flash:l}}(c,m)).rot}}switch(h){case"spherize":(0,q.pfxSpherize)(e,a,l,s);break;case"twirl":(0,q.pfxTwirl)(e,a,l,s);break;case"ripple":(0,q.pfxRipple)(e,a,l,s);break;case"zigzag":(0,q.pfxZigZag)(e,a,l,s);break;case"polar":(0,q.pfxPolar)(e,a,l,s),u&&function(t,e,a,l,r){let o=2*Math.PI,n=l.rot.length,i=Math.min(e,a)/2,h=Math.max(1.5,.024*i);t.save();for(let f=1;f<n;f++){let s=Math.abs(l.rot[f]-l.rot[f-1])%o,u=.6*Math.min(1,(s=Math.min(s,o-s))/.2),m=.7*Math.max(l.flash[f],l.flash[f-1]);if(!(u<.01)||!(m<.01)){if(t.beginPath(),r){let l=(a-1)*(1-f/n);t.moveTo(0,l),t.lineTo(e,l)}else t.arc(e/2,a/2,i*f/n,0,o);u>=.01&&(t.strokeStyle=`rgba(0,0,0,${u})`,t.lineWidth=h,t.stroke()),m>=.01&&(t.strokeStyle=`rgba(255,255,255,${m})`,t.lineWidth=.6*h,t.stroke())}}t.restore()}(e,a,l,u,"polar2rect"===s.mode);break;case"shear":(0,q.pfxShear)(e,a,l,s);break;default:(0,q.pfxPinch)(e,a,l,s)}},"renderDroste",0,function(t,e,a,l,r,n=1){let i=tf(t,a,l);if(!i){t.source&&e.drawImage(t.source,0,0,a,l);return}let h=Math.max(2,Math.min(8,t.drZoom??3)),f=(t.drTwist??20)/100*3,s=(t.drSpin??0)*Math.PI/180,u=(t.drCenterX??50)/100*a,m=(t.drCenterY??50)/100*l,c=Math.min(a,l)/2,M=Math.log(h),{amt:d,p:p}=(0,o.motionClock)(t,r),g=d>0?-M*p:0;d>0&&(f*=1+.45*d*Math.sin(2*Math.PI*p));let w=new Uint8ClampedArray(a*l*4),b=a-1,x=l-1;for(let t=0;t<l;t++)for(let e=0;e<a;e++){let l=e-u,r=t-m,o=Math.sqrt(l*l+r*r)/c;o<1e-4&&(o=1e-4);let n=Math.atan2(r,l),d=Math.log(o);n+=f*d+s,d+=g;let p=Math.exp(d=(d%M+M)%M)/h*c,y=u+p*Math.cos(n),A=m+p*Math.sin(n);y=y<0?0:y>b?b:y;let v=((0|(A=A<0?0:A>x?x:A))*a+(0|y))*4,I=t*a+e<<2;w[I]=i[v],w[I+1]=i[v+1],w[I+2]=i[v+2],w[I+3]=255}t3(e,w,a,l)},"renderDuotone",0,function(t,e,l,r,o,n=1){let i=tf(t,l,r);if(!i){t.source&&e.drawImage(t.source,0,0,l,r);return}let h=(0,a.coverageAmount)(t);if(h<=0)return void t3(e,i,l,r);let[f,s,u]=tp(t.duoShadow??"#1a1636"),[m,c,M]=tp(t.duoHighlight??"#f5c542"),d=t.animated&&null!=o,p=d?o/Math.max(300,t.animSpeed||3e3):0,g=p*Math.PI*2,w=-.2+1.4*(p-Math.floor(p)),b=d?Math.min(1,Math.max(0,(t.animIntensity??60)/100)):0,x=.22*b,y=(0,z.scanDir)(t.animPreset),A=1/Math.max(1,l-1),v=1/Math.max(1,r-1),I=null,S=1;if(h<1){var P,k,T;let t,e=t2(l*r);for(let t=0,a=0;t<l*r;t++,a+=4)e[t]=Q(i[a],i[a+1],i[a+2])/255;let o=(P=l,k=r,T=h,{marks:t5(P,k,(t=(0,a.covStages)(T)).marks),sub:t.sub});I=o.marks,S=o.sub}let C=(t.duoMidpoint??50)/100,F=(t.duoContrast??100)/100,E=to.createImageData(l,r),R=E.data;for(let t=0;t<r;t++){let e=d?(0,z.scanCoord)(y,0,t*v):0,a=d?(0,z.scanCoord)(y,1,t*v)-e:0;for(let r=0;r<l;r++){let o,n,h,p=(t*l+r)*4,P=Q(i[p],i[p+1],i[p+2])/255;if(d){let l,o="linear"===y.kind?e+r*A*a:(0,z.scanCoord)(y,r*A,t*v),n=(w-o)%1.4;n<0&&(n+=1.4),l=(l=(l=n>=1.4-.4?(n-(1.4-.4))/.4:n<=.35?1:1-(n-.35)/.5)<0?0:l>1?1:l)*l*(3-2*l);let i=.05*Math.sin(o*Math.PI*6-2*g)*b;P+=l*(x+i)*(1-P);let h=n>.7?n-1.4:n,f=-h/.06;P+=.4*Math.exp(-f*f)*b}if(P=(P=((P=P<0?0:P>1?1:P)-C)*F+C)<0?0:P>1?1:P,I){let e=I[t*l+r]*P,a=S,d=i[p]+(f-i[p])*a,g=i[p+1]+(s-i[p+1])*a,w=i[p+2]+(u-i[p+2])*a;o=d+(m-d)*e,n=g+(c-g)*e,h=w+(M-w)*e}else o=f+(m-f)*P,n=s+(c-s)*P,h=u+(M-u)*P;R[p]=o,R[p+1]=n,R[p+2]=h,R[p+3]=255}}tw(e,E)},"renderEdgeGlow",0,function(t,e,l,r,o,n=1){let i=tf(t,l,r);if(!i){t.source&&e.drawImage(t.source,0,0,l,r);return}let h=(0,a.coverageAmount)(t);if(h<=0)return void t3(e,i,l,r);let f=(t.egThreshold??30)/100*90,s=(t.egIntensity??120)/100,u=1-(t.egBg??80)/100,m=(t.egFalloff??100)/100,c=2*Math.PI,M=t.animated&&null!=o,d=M?o/Math.max(300,t.animSpeed||3e3):0,p=(t,e,a)=>{let l=Math.min(1,Math.max(0,(a-t)/(e-t)));return l*l*(3-2*l)},g=M?d-Math.floor(d):0,w=M?Math.min(1.15,g/.65):1.15,b=M?1-p(.9,1,g):1,x=M?.88+.12*Math.sin(d*c):1,y=l*r;tv&&tv.length===y||(tv=new Uint8Array(y),tI=new Float32Array(y));let A=tv,v=tI;for(let t=0;t<r;t++){let e=Math.min(r-1,t+1)*l;for(let a=0;a<l;a++){let r=t*l+a,o=4*r,n=Q(i[o],i[o+1],i[o+2]),h=(t*l+Math.min(l-1,a+1))*4,s=(e+a)*4,u=Math.abs(n-Q(i[h],i[h+1],i[h+2]))+Math.abs(n-Q(i[s],i[s+1],i[s+2]))-f;v[r]=u>0?u:0,A[r]=+(u>0)}}let I=Math.round(t.egWidth??0);if(I>0){tS&&tS.length===y||(tS=new Float32Array(y));let t=tS;for(let e=0;e<r;e++){let a=Math.max(0,e-I),o=Math.min(r-1,e+I);for(let r=0;r<l;r++){let n=Math.max(0,r-I),i=Math.min(l-1,r+I),h=0;for(let t=a;t<=o;t++){let e=t*l;for(let t=n;t<=i;t++){let a=v[e+t];a>h&&(h=a)}}t[e*l+r]=h}}v.set(t);for(let t=0;t<y;t++)A[t]=+(v[t]>0)}let S=null;if(M){let t=1e3*f|0;for(let e=0;e<y;e+=1024)t=31*t+A[e]+i[4*e]|0;let e=`${l}x${r}:${t}`;e===tP&&tx?S=tx:(tP=e,S=function(t,e,a){let l=e*a;tx&&tx.length===l||(tx=new Float32Array(l),ty=new Uint8Array(l),tA=new Int32Array(l));let r=tx,o=ty,n=tA;r.fill(2),o.fill(0);let i=0;for(let r=0;r<2;r++)for(let h=0;h<l;h++){if(!t[h]||o[h]||0===r&&function(t,e,a,l){let r=l%e,o=l/e|0,n=0;for(let l=0;l<8;l++){let i=r+tk[l],h=o+tT[l];!(i<0)&&!(h<0)&&!(i>=e)&&!(h>=a)&&t[h*e+i]&&n++}return n}(t,e,a,h)>1)continue;let l=h,f=0;for(;;){o[l]=1,n[i++]=l;let r=l%e,h=l/e|0,s=-1,u=9;for(let l=0;l<8;l++){let n=r+tk[l],i=h+tT[l];if(n<0||i<0||n>=e||i>=a)continue;let m=i*e+n;if(!t[m]||o[m])continue;let c=Math.abs(l-f);c>4&&(c=8-c),c<u&&(u=c,s=l)}if(s<0)break;f=s,l=(h+tT[s])*e+(r+tk[s])}}let h=i>0?1/i:1;for(let t=0;t<i;t++)r[n[t]]=t*h;return r}(A,l,r))}let P=null;if(h<1){let t=t2(y);for(let e=0;e<y;e++){let a=v[e]/90*s;t[e]=a>1?1:a}P=t5(l,r,h)}let k=to.createImageData(l,r),T=k.data;for(let t=0;t<y;t++){let e=4*t,a=v[t],l=Math.min(1,Math.pow(a/90,m)*s);if(M){let e=S[t],r=1-p(w-.004,w+.004,e),o=Math.exp(-Math.pow((e-w)/.006,2)),n=e<w?.45*Math.exp(-(w-e)/.05):0;l=Math.min(1,l*r*x*b);let i=Math.min(1,(o+n)*r);a>0&&(l=Math.min(1,l+.6*i))}let r=P?P[t]:1,o=1+(u-1)*r;T[e]=tt(i[e]*o+255*l*r),T[e+1]=tt(i[e+1]*o+255*l*r),T[e+2]=tt(i[e+2]*o+255*l*r),T[e+3]=255}tw(e,k)},"renderEmboss",0,function(t,e,a,l,r,n=1){let i=tf(t,a,l);if(!i){t.source&&e.drawImage(t.source,0,0,a,l);return}let h=(t.embossDepth??60)/100,{amt:f,p:s}=(0,o.motionClock)(t,r),u=(t.embossSweep??-45)+(f>0?150*f*Math.sin(2*Math.PI*s):0),m=(t.embossShine??45)/100,c=t.embossColor??"metal",M=t.embossTint??"#c9cdd6",d=parseInt(M.slice(1,3),16)||0,p=parseInt(M.slice(3,5),16)||0,g=parseInt(M.slice(5,7),16)||0,w=u*Math.PI/180,b=Math.cos(w),x=Math.sin(w),y=Math.hypot(b,x,.6)||1,A=b/y,v=x/y,I=.6/y,S=a*l,P=tu("emboss",tm(t,a,l),()=>{let t=new Float32Array(S);for(let e=0;e<S;e++)t[e]=Q(i[4*e],i[4*e+1],i[4*e+2])/255;return t}),k=1/(1+7*h),T=Math.max(1,Math.round(t.embossDetail??1)),C=to.createImageData(a,l),F=C.data;for(let t=0;t<l;t++){let e=t>=T?t-T:0,r=t+T<l?t+T:l-1;for(let l=0;l<a;l++){let o,n,h,f=t*a+l,s=l>=T?l-T:0,u=l+T<a?l+T:a-1,M=(P[t*a+u]-P[t*a+s])/T,w=(P[r*a+l]-P[e*a+l])/T,b=Math.hypot(M,w,k)||1,x=M/b*A+w/b*v+k/b*I,y=.5+.9*x;y=y<0?0:y>1?1:y;let S=Math.pow(Math.max(0,x),14)*m*255;"source"===c?(o=tt(i[4*f]*y*1.5+S),n=tt(i[4*f+1]*y*1.5+S),h=tt(i[4*f+2]*y*1.5+S)):(o=tt(d*y+S),n=tt(p*y+S),h=tt(g*y+S)),F[4*f]=o,F[4*f+1]=n,F[4*f+2]=h,F[4*f+3]=255}}tw(e,C)},"renderEngraving",0,function(t,e,a,l,r,n=1){let i,h,f=tf(t,a,l);if(!f){t.source&&e.drawImage(t.source,0,0,a,l);return}let ns=Math.max(0.1,n),s=Math.max(1.25,(t.enSpacing??6)*ns),u=(t.enWave??30)/100*1.2,m=(t.enRelief??40)/100*2,c=1+(t.enContrast??45)/100*3;switch(String(t.enColor??"ink")){case"mono":i=[15,15,15],h=[248,248,248];break;case"blueprint":i=[224,231,245],h=[16,32,66];break;case"currency":i=[18,58,42],h=[233,226,205];break;default:i=[22,19,15],h=[239,230,210]}let M=2*Math.PI*4/a,d=2*Math.PI*9/a,p=.8/s,need=a*l*4,g=(globalThis.__chiEngBuf&&globalThis.__chiEngBuf.length===need)?globalThis.__chiEngBuf:(globalThis.__chiEngBuf=new Uint8ClampedArray(need)),{amt:w,p:b}=(0,o.motionClock)(t,r),x=2*Math.PI,y=1-w,A=w>0?m*(1+.6*w*Math.sin(x*b)):m,v=new Float32Array(a),I=new Float32Array(a),S=new Float32Array(a),P=2*x*b,k=x*b;for(let t=0;t<a;t++){let e=t*M,a=t*d;v[t]=w>0?y*Math.sin(e)+w*Math.sin(e-k):Math.sin(e),I[t]=Math.sin(a),S[t]=Math.cos(a)}let T=new Float32Array(l),C=new Float32Array(l);for(let t=0;t<l;t++){let e=.02*(t/ns);T[t]=w>0?y*Math.cos(e)+w*Math.cos(e+P):Math.cos(e),C[t]=w>0?y*Math.sin(e)+w*Math.sin(e+P):Math.sin(e)}for(let t=0;t<l;t++){let e=T[t],l=C[t],r=t/s;for(let o=0;o<a;o++){let n=t*a+o<<2,s=(.299*f[n]+.587*f[n+1]+.114*f[n+2])/255,m=1-s,M=r+u*(v[o]+.5*(I[o]*e+S[o]*l))+A*(s-.5),d=(m-.5)*c+.5,w=(.5*(.05+.95*(d=d<0?0:d>1?1:d))-Math.abs(M-Math.floor(M)-.5))/p+.5;w=w<0?0:w>1?1:w,g[n]=h[0]+(i[0]-h[0])*w,g[n+1]=h[1]+(i[1]-h[1])*w,g[n+2]=h[2]+(i[2]-h[2])*w,g[n+3]=255}}t3(e,g,a,l)},"renderFlowField",0,function(t,e,a,l,r,n=1){let i=tf(t,a,l);if(!i){t.source&&e.drawImage(t.source,0,0,a,l);return}let rawD=Math.max(200,Math.min(6e3,Math.round(t.ffDensity??2200))),f=Math.min(rawD,2200),s=Math.max(4,Math.min(120,Math.round(t.ffLength??34))),u=Math.max(.4,(t.ffWeight??30)/100*3.5),m=(t.ffSwirl??0)/100*(Math.PI/2),c=String(t.ffColor??"source"),M=tu("flowfield",`${tm(t,a,l)}|${f}|${s}|${m}|${c}`,()=>{let gs=Math.min(1,144/Math.max(1,Math.max(a,l))),gw=Math.max(24,Math.round(a*gs)),gh=Math.max(16,Math.round(l*gs)),gl=gw*gh,h=new Float32Array(gl),vx=new Float32Array(gl),vy=new Float32Array(gl),mx=.001,sx=a/gw,sy=l/gh;for(let y=0;y<gh;y++){let oy=Math.min(l-1,0|y*sy)*a;for(let x=0;x<gw;x++){let p4=(oy+Math.min(a-1,0|x*sx))*4;h[y*gw+x]=.299*i[p4]+.587*i[p4+1]+.114*i[p4+2]}}for(let y=1;y<gh-1;y++){let rw=y*gw;for(let x=1;x<gw-1;x++){let idx=rw+x,gx=-h[idx-gw-1]-2*h[idx-1]-h[idx+gw-1]+h[idx-gw+1]+2*h[idx+1]+h[idx+gw+1],gy=-h[idx-gw-1]-2*h[idx-gw]-h[idx-gw+1]+h[idx+gw-1]+2*h[idx+gw]+h[idx+gw+1];vx[idx]=-gy,vy[idx]=gx;let mg=Math.hypot(gx,gy);mg>mx&&(mx=mg)}}let hn=v=>{let q=43758.5453*Math.sin(127.1*v);return q-Math.floor(q)},vn=(x,y)=>{let ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,ux=fx*fx*(3-2*fx),uy=fy*fy*(3-2*fy),q0=hn(ix+57.7*iy),q1=hn(ix+1+57.7*iy),q2=hn(ix+57.7*(iy+1));return q0+(q1-q0)*ux+(q2-q0)*uy+(q0-q1-q2+hn(ix+1+57.7*(iy+1)))*ux*uy},nf=2.5/Math.min(gw,gh),im=6/mx,cs=Math.cos(m),sn=Math.sin(m);for(let y=0;y<gh;y++){let rw=y*gw,ny=y*nf;for(let x=0;x<gw;x++){let idx=rw+x,tx=vx[idx],ty=vy[idx],mg=Math.hypot(tx,ty),ew=Math.min(1,mg*im),ex=mg>1e-4?tx/mg:0,ey=mg>1e-4?ty/mg:0,ag=vn(x*nf,ny)*6.283185,px=(1-ew)*Math.cos(ag)+ew*ex,py=(1-ew)*Math.sin(ag)+ew*ey,pl=Math.hypot(px,py)||1;px/=pl,py/=pl,vx[idx]=px*cs-py*sn,vy[idx]=px*sn+py*cs}}let S="ink"===c,P={pts:[],col:[]},st=Math.max(3,Math.min(54,Math.round(s*1.4/2.4))),k=new Float32Array((st+1)*2),T=tz(0x9e3779b1*f>>>0||1),C=Math.max(4,Math.sqrt(a*l/f)),tgx=gw/Math.max(1,a),tgy=gh/Math.max(1,l);for(let y0=C/2;y0<l;y0+=C)for(let x0=C/2;x0<a;x0+=C){let x=x0+(T()-.5)*C,y=y0+(T()-.5)*C;if(x<0||x>=a||y<0||y>=l)continue;let p4=((0|y)*a+(0|x))*4;P.col.push(S?"#14110d":"mono"===c?"#f2f2f6":`rgb(${i[p4]},${i[p4+1]},${i[p4+2]})`);let cnt=0;k[cnt++]=x,k[cnt++]=y;for(let q=0;q<st;q++){let idx=Math.min(gh-1,Math.max(0,0|y*tgy))*gw+Math.min(gw-1,Math.max(0,0|x*tgx));if(x+=2.4*vx[idx],y+=2.4*vy[idx],x<0||x>=a||y<0||y>=l)break;k[cnt++]=x,k[cnt++]=y}P.pts.push(k.slice(0,cnt))}return P}),d="ink"===c,{amt:p,p:g}=(0,o.motionClock)(t,r),w=Math.max(10,1.4*s*.6);if(e.save(),e.fillStyle=d?"#efe9dc":"mono"===c?"#0b0b0e":"#0d0d12",e.fillRect(0,0,a,l),e.lineCap="round",e.lineJoin="round",e.lineWidth=u,e.globalAlpha=.82,p>0){let q=.55*w*p;e.setLineDash([w-q,q])}if((d||"mono"===c)&&p<=0){e.strokeStyle=d?"#14110d":"#f2f2f6",e.beginPath();for(let q=0;q<M.pts.length;q++){let b=M.pts[q];e.moveTo(b[0],b[1]);for(let j=2;j<b.length;j+=2)e.lineTo(b[j],b[j+1])}e.stroke()}else for(let q=0;q<M.pts.length;q++){let b=M.pts[q];e.strokeStyle=M.col[q],p>0&&(e.lineDashOffset=-(g+tM(q))*w),e.beginPath(),e.moveTo(b[0],b[1]);for(let j=2;j<b.length;j+=2)e.lineTo(b[j],b[j+1]);e.stroke()}e.restore()},"renderFrostedGlass",0,function(t,e,a,l,r,n=1){let i=tf(t,a,l);if(!i){t.source&&e.drawImage(t.source,0,0,a,l);return}let h=t.frostScatter??45,f=t.frostHaze??40,s=(t.frostMilk??14)/100,u=(t.frostGrain??18)/100,m=t.frostTint??"#ffffff",c=parseInt(m.slice(1,3),16)||0,M=parseInt(m.slice(3,5),16)||0,d=parseInt(m.slice(5,7),16)||0,p=Math.max(a,l),g=(t.frostScale??100)/100,w=Math.round(h/100*p*.02*g),b=Math.round(f/100*p*.015*g),x=t.animated&&null!=r?Math.floor(r/90*(0,o.animAmount)(t,r)):0,y=to.createImageData(a,l),A=y.data;if(w>0)for(let t=0;t<l;t++)for(let e=0;e<a;e++){let r=(2*eB(e+x,t)-1)*w,o=(2*eB(e,t+x+9871)-1)*w,n=e+r|0,h=t+o|0;n<0?n=0:n>=a&&(n=a-1),h<0?h=0:h>=l&&(h=l-1);let f=(h*a+n)*4,s=(t*a+e)*4;A[s]=i[f],A[s+1]=i[f+1],A[s+2]=i[f+2],A[s+3]=255}else A.set(i);if(!function(t,e,a,l){if(l<1)return;let r=new Uint8ClampedArray(t.length),o=2*l+1;for(let n=0;n<a;n++){let a=0,i=0,h=0,f=n*e;for(let r=-l;r<=l;r++){let l=(f+(r<0?0:r>=e?e-1:r))*4;a+=t[l],i+=t[l+1],h+=t[l+2]}for(let n=0;n<e;n++){let s=(f+n)*4;r[s]=a/o,r[s+1]=i/o,r[s+2]=h/o,r[s+3]=255;let u=(f+(n-l<0?0:n-l))*4,m=(f+(n+l+1>=e?e-1:n+l+1))*4;a+=t[m]-t[u],i+=t[m+1]-t[u+1],h+=t[m+2]-t[u+2]}}for(let n=0;n<e;n++){let i=0,h=0,f=0;for(let t=-l;t<=l;t++){let l=((t<0?0:t>=a?a-1:t)*e+n)*4;i+=r[l],h+=r[l+1],f+=r[l+2]}for(let s=0;s<a;s++){let u=(s*e+n)*4;t[u]=i/o,t[u+1]=h/o,t[u+2]=f/o,t[u+3]=255;let m=((s-l<0?0:s-l)*e+n)*4,c=((s+l+1>=a?a-1:s+l+1)*e+n)*4;i+=r[c]-r[m],h+=r[c+1]-r[m+1],f+=r[c+2]-r[m+2]}}}(A,a,l,b),s>0||u>0)for(let t=0;t<l;t++)for(let e=0;e<a;e++){let l=(t*a+e)*4;if(s>0&&(A[l]=A[l]+(c-A[l])*s,A[l+1]=A[l+1]+(M-A[l+1])*s,A[l+2]=A[l+2]+(d-A[l+2])*s),u>0){let a=(eB(3*e+17,7*t+x)-.5)*255*u;A[l]=tt(A[l]+a),A[l+1]=tt(A[l+1]+a),A[l+2]=tt(A[l+2]+a)}}tw(e,y)},"renderGaussianBlur",0,function(t,e,a,l,r,n=1){let i=tf(t,a,l);if(!i){t.source&&e.drawImage(t.source,0,0,a,l);return}let h=Math.round((t.gbAmount??40)/100*60*n),{amt:f,p:s}=(0,o.motionClock)(t,r);f>0&&h>0&&(h=Math.max(0,Math.round(h*(1-.95*f*((1-tc(.45,.6,s))*Math.exp(-3.5*s)*Math.sin(Math.PI*s/.15))))));let u=a*l,m=new Uint8ClampedArray(4*u);if(h<1){for(let t=0,e=0;t<u;t++,e+=4)m[e]=i[e],m[e+1]=i[e+1],m[e+2]=i[e+2],m[e+3]=255;t3(e,m,a,l);return}let c=new Float32Array(u),M=new Float32Array(u),d=new Float32Array(u);for(let t=0,e=0;t<u;t++,e+=4)c[t]=i[e],M[t]=i[e+1],d[t]=i[e+2];let p=Math.max(1,Math.round(h/3));for(let t=0;t<3;t++)c=tX(c,a,l,p),M=tX(M,a,l,p),d=tX(d,a,l,p);for(let t=0,e=0;t<u;t++,e+=4)m[e]=c[t],m[e+1]=M[t],m[e+2]=d[t],m[e+3]=255;t3(e,m,a,l)},"renderGlassOrb",0,function(t,e,l,r,n,i=1){let h=tf(t,l,r);if(!h){t.source&&e.drawImage(t.source,0,0,l,r);return}let f=t.animated&&null!=n,s=(0,o.animAmount)(t,n),u=f?n/Math.max(300,t.animSpeed||3e3)*s:0,m=f?.0165+.0085*s:.0165,c=Math.min(l,r),M=l*(t.orbX??50)/100,d=r*(t.orbY??50)/100,p=(t.orbSize??55)/100,g=c*(.18+.34*p),w=Math.max(0,(p-.55)/.45),b=(g+Math.max(0,Math.hypot(Math.max(M,l-M),Math.max(d,r-d))*(f?1.03+.001832017747510628*s:1.03)-g)*w*w)*(f?1+.006*Math.sin(1.7*u)*s:1),x=(0,a.coverageAmount)(t),y=(t.orbRefraction??55)/100,A=(t.orbChroma??80)/100,v=(t.orbRim??60)/100,I=(0,a.covMix)(1,.6399999999999999,x),S=(0,a.covMix)(0,.5,x),P=(0,a.covMix)(1,1.35,x),k=(0,a.covMix)(128,130,x),T=(0,a.covMix)(128,140,x),C=1/b;ef&&es===l&&eu===r||(ef=to.createImageData(l,r),es=l,eu=r);let F=ef,E=F.data,R=M+.05*b,$=d+.05*b,D=Math.sqrt(.44999999999999996),U=-.3/D,L=-.6/D,B=U,G=L,_=.74;if(f){let t=.6*Math.sin(.85*u),e=Math.cos(t),a=Math.sin(t);B=U*e-L*a,G=U*a+L*e,_=.74+.1*Math.sin(1.15*u)}let O=f?Math.cos(.35*u):1,N=f?Math.sin(.35*u):0,q=.2*y,z=A*b*.34*(f?1+.35*Math.sin(1.25*u):1)*x,X=.4+.9*v,W=255*x,V=1-x,H=M*x,Y=d*x,j=b*(.9+.6*y)*x,K=(1-m)*(1-m),J=(1+m)*(1+m),Z=3.2*u,Q=2.1*u,te=.5*u,ta=.8*u,tl=f?.005*s:0,tr=f?.003*s:0;if(!ec||eM!==I){ec||(ec=new Uint8ClampedArray(256));for(let t=0;t<256;t++)ec[t]=t*I;eM=I}let tn=ec,ti=1.15*b+2,th=Math.max(0,Math.floor(Math.min(M,R)-ti)),ts=Math.min(l,Math.ceil(Math.max(M,R)+ti)),tu=Math.max(0,Math.floor(Math.min(d,$)-ti)),tm=Math.min(r,Math.ceil(Math.max(d,$)+ti)),tc=(t,e,a,r)=>{for(let o=a;o<r;o++){let a=(o*l+t)*4;for(let l=t;l<e;l++,a+=4)E[a]=tn[h[a]],E[a+1]=tn[h[a+1]],E[a+2]=tn[h[a+2]],E[a+3]=255}};tc(0,l,0,tu),tc(0,l,tm,r),tc(0,th,tu,tm),tc(ts,l,tu,tm);let tM=ts-th;tM>0&&(!em||em.length<6*tM)&&(em=new Float32Array(6*tM));let td=em,tp=2.2*u,tg=1.6*u,tb=1.1*u,tx=2*u,ty=1.4*u,tA=1.2*u;for(let t=th,e=0;t<ts;t++,e+=6){let a=(t-M)*C,l=5*a+tb,r=5*a-tA;td[e]=Math.sin(9*a+tp),td[e+1]=Math.sin(6*a+ty),td[e+2]=Math.sin(l),td[e+3]=Math.cos(l),td[e+4]=Math.cos(r),td[e+5]=Math.sin(r)}for(let t=tu;t<tm;t++){let e=(t-d)*C,a=e*e,o=Math.cos(9*e-tx),n=Math.cos(6*e-tg),i=Math.sin(5*e),f=Math.cos(5*e),s=(t-$)*C,u=s*s,m=Y+t*V,c=(t*l+th)*4;for(let t=th,s=0;t<ts;t++,s+=6,c+=4){let d,p=(t-M)*C,g=p*p+a;if(g<=K)d=!0;else if(g>=J)d=!1;else{let t=Math.atan2(e,p),a=1+.01*Math.sin(4*t+Z)+.006*Math.cos(7*t-Q)+Math.sin(3*t-te)*tl+Math.cos(5*t+ta)*tr;d=g<=a*a}if(d){let a,u,M,d=g<1?g:1,w=Math.sqrt(1-d),b=.6*td[s]+.4*n+.3*(td[s+2]*f-td[s+3]*i),x=.6*o+.4*td[s+1]+.3*(td[s+4]*f-td[s+5]*i),y=p+b*q,A=e+x*q,v=w,I=Math.sqrt(y*y+A*A+v*v),S=I>0?1/I:1;y*=S,A*=S;let C=2*(v*=S)*y,F=2*v*A,R=C*O-F*N,$=C*N+F*O,D=H+t*V+R*j,U=m+$*j,L=z*d;0===L?(!function(t,e,a,l,r){l=en(l,e-1),r=en(r,a-1);let o=0|l,n=0|r,i=o+1<e?o+1:o,h=n+1<a?n+1:n,f=l-o,s=r-n,u=(n*e+o)*4,m=(n*e+i)*4,c=(h*e+o)*4,M=(h*e+i)*4;for(let e=0;e<3;e++){let a=t[u+e]+(t[m+e]-t[u+e])*f,l=t[c+e]+(t[M+e]-t[c+e])*f;eh[e]=a+(l-a)*s}}(h,l,r,D,U),a=eh[0],u=eh[1],M=eh[2]):(a=ei(h,l,r,D+R*L,U+$*L,0),u=ei(h,l,r,D,U,1),M=ei(h,l,r,D-R*L,U-$*L,2)),a=(a-128)*P+128,u=(u-128)*P+k,M=(M-128)*P+T;let Y=y*B+A*G+v*_;Y<0&&(Y=0);let K=Y*Y,J=1-v,Z=(K*K*K*.32+J*J*J*X)*W;E[c]=tt(a+Z),E[c+1]=tt(u+Z),E[c+2]=tt(M+Z),E[c+3]=255}else{let e=(t-R)*C,a=e*e+u;if(a<1.3225){let t=I;if(a>1){let e=(1.15-Math.sqrt(a))/.15;t*=1-S*(e>0?e:0)}else t*=1-S;E[c]=tt(h[c]*t),E[c+1]=tt(h[c+1]*t),E[c+2]=tt(h[c+2]*t)}else E[c]=tn[h[c]],E[c+1]=tn[h[c+1]],E[c+2]=tn[h[c+2]];E[c+3]=255}}}tw(e,F)},"renderGradientMap",0,function(t,e,a,l,r,n=1){let i=tf(t,a,l);if(!i){t.source&&e.drawImage(t.source,0,0,a,l);return}let h=tV[String(t.gmPalette??"inferno")]??tV.inferno,f=t.gmStops;if(f)try{let t=JSON.parse(f);if(Array.isArray(t)&&t.length>=2){let e=t.map(t=>({p:Math.max(0,Math.min(1,Number(t.p))),rgb:tH(String(t.c))})).sort((t,e)=>t.p-e.p),a=[];for(let t=0;t<64;t++){let l=t/63,r=e[0],o=e[e.length-1];for(let t=0;t<e.length-1;t++)if(l>=e[t].p&&l<=e[t+1].p){r=e[t],o=e[t+1];break}let n=o.p-r.p||1,i=Math.max(0,Math.min(1,(l-r.p)/n));a.push([r.rgb[0]+(o.rgb[0]-r.rgb[0])*i,r.rgb[1]+(o.rgb[1]-r.rgb[1])*i,r.rgb[2]+(o.rgb[2]-r.rgb[2])*i])}h=a}}catch{}let s=Math.max(0,Math.min(1,(t.gmMix??100)/100)),u=1+(t.gmContrast??30)/100*2,m=t.gmMidpoint??50,c=m<=50?.4+m/50*.6:1+(m-50)/50*2,M=Math.max(0,Math.min(32,Math.round(t.gmBands??0))),d=h.length-1,p=new Uint8ClampedArray(a*l*4),{amt:g,p:w}=(0,o.motionClock)(t,r),b=2*Math.PI,x=.12*g,y=new Float32Array(16386);for(let t=0;t<=16385;t++){let e=(Math.min(1,t/16384)-.5)*u+.5;e=Math.pow(e=e<0?0:e>1?1:e,c),g>0&&(e+=x*Math.sin(b*(2.5*e-w)),e=e<0?0:e>1?1:e),y[t]=e}for(let t=0,e=0;t<a*l;t++,e+=4){let t=(.299*i[e]+.587*i[e+1]+.114*i[e+2])/255*16384,a=0|t,l=t-a,r=y[a]+(y[a+1]-y[a])*l;M>1&&(r=Math.round(r*(M-1))/(M-1));let o=r*d,n=Math.min(d-1,Math.floor(o)),f=o-n,u=h[n],m=h[n+1],c=u[0]+(m[0]-u[0])*f,g=u[1]+(m[1]-u[1])*f,w=u[2]+(m[2]-u[2])*f;p[e]=i[e]+(c-i[e])*s,p[e+1]=i[e+1]+(g-i[e+1])*s,p[e+2]=i[e+2]+(w-i[e+2])*s,p[e+3]=255}t3(e,p,a,l)},"renderHexMosaic",0,function(t,e,a,l,r,n=1){let i=tf(t,a,l);if(!i){t.source&&e.drawImage(t.source,0,0,a,l);return}let h=Math.max(4,Math.min(60,Math.round(t.hexSize??16))),f="flat"===String(t.hexOrient??"pointy"),s=Math.max(0,Math.min(1,(t.hexGrout??0)/100)),u=255*("white"===String(t.hexGroutColor??"black")),m=a*l,c=Math.sqrt(3),M=new Int32Array(m),d=new Uint8ClampedArray(4*m),{amt:p,p:g}=(0,o.motionClock)(t,r),w=Math.hypot(a/2,l/2)||1,b=(t,e)=>{let a,l;f?(a=2/3*t/h,l=(-1/3*t+c/3*e)/h):(a=(c/3*t-1/3*e)/h,l=2/3*e/h);let r=a,o=l,n=-r-o,i=Math.round(r),s=Math.round(n),u=Math.round(o),m=Math.abs(i-r),M=Math.abs(s-n),d=Math.abs(u-o);return m>M&&m>d?i=-s-u:M>d?s=-i-u:u=-i-s,(i+2048)*65536+(u+2048)},x=p>0?new Int32Array(m):null,y=new Map,A=[],v=[],I=[],S=[],P=-1,k=-1;for(let t=0;t<l;t++)for(let e=0;e<a;e++){let r,o,n,s;f?(r=2/3*e/h,o=(-1/3*e+c/3*t)/h):(r=(c/3*e-1/3*t)/h,o=2/3*t/h);let u=r,m=o,p=-u-m,g=Math.round(u),w=Math.round(p),b=Math.round(m),T=Math.abs(g-u),C=Math.abs(w-p),F=Math.abs(b-m);T>C&&T>F?g=-w-b:C>F?w=-g-b:b=-g-w;let E=g,R=b,$=t*a+e;M[$]=(E+2048)*65536+(R+2048),f?(n=1.5*E*h,s=h*(c/2*E+c*R)):(n=h*(c*E+c/2*R),s=1.5*R*h);let D=Math.min(a-1,Math.max(0,0|n)),U=(Math.min(l-1,Math.max(0,0|s))*a+D)*4,L=$<<2;if(d[L]=i[U],d[L+1]=i[U+1],d[L+2]=i[U+2],d[L+3]=255,x){let t=M[$];if(t!==P){P=t;let e=y.get(t);void 0===e&&(e=A.length,y.set(t,e),A.push(t),v.push(n),I.push(s),S.push(U)),k=e}x[$]=k}}if(x){let t=A.length,e=new Uint8Array(t),r=new Float32Array(t),o=new Float32Array(t),n=new Float32Array(t),s=new Float32Array(t),u=.3*p,y=Math.cos(Math.PI/6),P=Math.sin(Math.PI/6),k=[];for(let i=0;i<t;i++){let t=A[i],f=v[i]-a/2,m=I[i]-l/2,c=Math.min(1,Math.hypot(f,m)/w),M=tM(0x5bd1e995^t),d=tM(7*t+3),p=.08+.12*c+.03*M,b=p+.16,x=.5+.28*Math.min(1,Math.max(0,((f*y+m*P)/w+1)/2))+.03*d;if(g<p||g>=x+.14)continue;let S,T=0,C=0;if(g<b)S=tc(p,b,g);else if(g<x)S=1,C=Math.sin(Math.PI*(g-b)/(x-b));else{let t=(g-x)/.14,e=t-1;S=-(2.2*e*e*e+1.2*e*e),T=Math.PI/3*(d<.5?-1:1)*tc(0,1,t)}let F=u*(.9+.2*M)*S,E=(d-.5)*.06,R=Math.cos(E),$=Math.sin(E),D=M*Math.PI*2;r[i]=(f*R-m*$)*F+Math.cos(D)*h*.25*C,o[i]=(f*$+m*R)*F+Math.sin(D)*h*.25*C,n[i]=T,s[i]=Math.max(0,Math.min(1,S)),e[i]=1,k.push(i)}if(k.length){for(let t=0;t<m;t++){if(!e[x[t]])continue;let a=t<<2;d[a]=.2*d[a]+5,d[a+1]=.2*d[a+1]+5,d[a+2]=.2*d[a+2]+6}k.sort((t,e)=>s[t]-s[e]);let t=h*c/2,u=(t,e,r,o,n,i)=>{let f=Math.ceil(h*n)+2,s=v[t],u=I[t],m=A[t],c=Math.max(0,Math.floor(e-f)),M=Math.min(a-1,Math.ceil(e+f)),d=Math.max(0,Math.floor(r-f)),p=Math.min(l-1,Math.ceil(r+f)),g=Math.cos(-o)/n,w=Math.sin(-o)/n;for(let t=d;t<=p;t++)for(let l=c;l<=M;l++){let o=l-e,n=t-r,h=o*g-n*w,f=o*w+n*g;b(s+h,u+f)===m&&i(t*a+l,h,f)}};for(let t of k){let e=s[t];if(e<=.01)continue;let a=1+.08*e,l=1-.5*e;u(t,v[t]+r[t]+.3*h*e,I[t]+o[t]+.5*h*e,n[t],a,t=>{let e=t<<2;d[e]*=l,d[e+1]*=l,d[e+2]*=l})}for(let e of k){let a=s[e],l=S[e],h=A[e],m=i[l],p=i[l+1],g=i[l+2];u(e,v[e]+r[e],I[e]+o[e],n[e],1+.08*a,(e,l,r)=>{let o=1+.05*a;if(a>.01){let e=Math.abs(f?r:l);if(Math.max(e,.5*e+Math.abs(f?l:r)*c/2)>.8*t){let t=Math.hypot(l,r)||1;o+=-(.45*a*(l/t*.55+r/t*.83))}}let n=e<<2;d[n]=m*o,d[n+1]=p*o,d[n+2]=g*o,M[e]=h})}}}if(s>.02){let t=Math.max(1,Math.round(3*s)),e=new Uint8Array(m);for(let t=0;t<l;t++)for(let r=0;r<a;r++){let o=t*a+r;(r>0&&M[o-1]!==M[o]||r<a-1&&M[o+1]!==M[o]||t>0&&M[o-a]!==M[o]||t<l-1&&M[o+a]!==M[o])&&(e[o]=1)}if(t>1){let r=new Uint8Array(e),o=t-1;for(let t=0;t<l;t++)for(let n=0;n<a;n++)if(e[t*a+n])for(let e=-o;e<=o;e++){let i=t+e;if(!(i<0)&&!(i>=l))for(let t=-o;t<=o;t++){let e=n+t;e<0||e>=a||(r[i*a+e]=1)}}e.set(r)}for(let t=0;t<m;t++)if(e[t]){let e=t<<2;d[e]=u,d[e+1]=u,d[e+2]=u}}t3(e,d,a,l)},"renderIsoExtrude",0,function(t,e,a,l,r,n=1){let i=tf(t,a,l);if(!i){t.source&&e.drawImage(t.source,0,0,a,l);return}let h=Math.max(12,Math.min(72,Math.round(88-(t.ceCell??55)/100*72))),f=Math.max(6,Math.round(h*l/a)),s=(t.ceHeight??55)/100,u=Math.min(.6,(t.ceGap??12)/100*.6),m=Math.max(0,Math.min(1,(t.ceLight??55)/100)),c=String(t.ceColor??"source"),{amt:M,p:d}=(0,o.motionClock)(t,r),g=(t.ceRotate??45)*Math.PI/180,w=Math.max(6,Math.min(89,t.cePitch??32))*Math.PI/180,b=Math.max(.35,Math.min(3,(t.ceZoom??100)/100)),x="persp"===String(t.ceProject??"iso"),y=(t.ceOffX??50)/100,A=(t.ceOffY??50)/100,v=a/h,I=l/f,T=Math.cos(g),C=Math.sin(g),F=Math.cos(w),E=Math.sin(w),$=.5*(1-u),D=6*s,U=(h-1)/2,L=(f-1)/2,B=1/0,G=-1/0,_=1/0,O=-1/0,N=1/0,q=-1/0;for(let k=0;k<8;k++){let px=1&k?U:-U,pz=2&k?L:-L,py=4&k?D:0,rx=px*T+pz*C,rz0=-px*C+pz*T,ry=py*F-rz0*E,rz=py*E+rz0*F;rx<B&&(B=rx),rx>G&&(G=rx),ry<_&&(_=ry),ry>O&&(O=ry),rz<N&&(N=rz),rz>q&&(q=rz)}let z=(B+G)/2,X=(_+O)/2,W=(N+q)/2,V=Math.min(.92*a/Math.max(.001,G-B),.92*l/Math.max(.001,O-_))*b,H=(q-N)*1.7+.001,Y=a*y,j=l*A,J=.62-.12*m,Z=.5+.4*m,Q=(nx,ny,nz)=>Math.max(.16,Math.min(1.08,J+Z*(-.427*nx+.854*ny-.299*nz))),tr=Q(0,1,0),fn=[[0,0,-1],[1,0,0],[0,0,1],[-1,0,0]],sh=[Q(0,0,-1),Q(1,0,0),Q(0,0,1),Q(-1,0,0)],vs=[];for(let k=0;k<4;k++)if(-fn[k][0]*C+fn[k][2]*T>-.001)vs.push(k);let xs=C>=0?h-1:0,xe=C>=0?-1:h,xd=C>=0?-1:1,ys=T>=0?0:f-1,ye=T>=0?f:-1,yd=T>=0?1:-1,co=[-$,$,$,-$],cz=[-$, -$,$,$],ux=new Float32Array(4),uy=new Float32Array(4),bx=new Float32Array(4),by=new Float32Array(4);e.save(),e.fillStyle="#0d0f14",e.fillRect(0,0,a,l),e.lineJoin="round";for(let gy=ys;gy!==ye;gy+=yd){let sy=Math.min(l-1,Math.max(0,(gy+.5)*I|0)),wz=gy-L;for(let gx=xs;gx!==xe;gx+=xd){let sx=Math.min(a-1,Math.max(0,(gx+.5)*v|0)),p4=(sy*a+sx)*4,cr=i[p4],cg=i[p4+1],cb=i[p4+2],lv=(.299*cr+.587*cg+.114*cb)/255;if("mono"===c){let t=255*lv;cr=t,cg=t,cb=t}else if("heat"===c){cr=255*Math.max(0,Math.min(1,1.6*lv-.5)),cg=255*Math.max(0,Math.min(1,1-2.2*Math.abs(lv-.5))),cb=255*Math.max(0,Math.min(1,1.4-2.4*lv))}let hm=1;if(M>0){let dc=Math.hypot((gx+.5)/h-.5,(gy+.5)/f-.5),wv=.5+.5*Math.sin(6.283185*d-6*dc);hm=1-M*.55*(1-wv)}let nh=D*lv*hm,wx=gx-U;for(let k=0;k<4;k++){let ex=wx+co[k],ez=wz+cz[k],rx=ex*T+ez*C,rz0=-ex*C+ez*T,ryT=nh*F-rz0*E,rzT=nh*E+rz0*F,pxT=rx-z,pyT=ryT-X;if(x){let sc=Math.max(.4,Math.min(2.4,H/(H+(rzT-W))));pxT*=sc,pyT*=sc}ux[k]=Y+pxT*V,uy[k]=j-pyT*V;let ryB=-rz0*E,rzB=rz0*F,pxB=rx-z,pyB=ryB-X;if(x){let sc=Math.max(.4,Math.min(2.4,H/(H+(rzB-W))));pxB*=sc,pyB*=sc}bx[k]=Y+pxB*V,by[k]=j-pyB*V}if(nh>.001)for(let k=0;k<vs.length;k++){let f0=vs[k],f1=f0+1&3,sd=sh[f0];e.fillStyle=`rgb(${0|cr*sd},${0|cg*sd},${0|cb*sd})`,e.beginPath(),e.moveTo(ux[f0],uy[f0]),e.lineTo(ux[f1],uy[f1]),e.lineTo(bx[f1],by[f1]),e.lineTo(bx[f0],by[f0]),e.closePath(),e.fill()}e.fillStyle=`rgb(${0|cr*tr},${0|cg*tr},${0|cb*tr})`,e.beginPath(),e.moveTo(ux[0],uy[0]),e.lineTo(ux[1],uy[1]),e.lineTo(ux[2],uy[2]),e.lineTo(ux[3],uy[3]),e.closePath(),e.fill()}}e.restore()},"renderLedMatrix",0,function(t,e,l,r,o,n=1){let i=tf(t,l,r);if(!i){t.source&&e.drawImage(t.source,0,0,l,r);return}let h=(0,a.coverageAmount)(t);if(h<=0){let t=to.createImageData(l,r);t.data.set(i),tw(e,t);return}let f=Math.max(4,1.4*td(t.ledScale??45,l)),s=(t.ledGlow??60)/100,[u,m,c]=tp(t.ledColor??"#ff7a18"),M=t.ledType??"round",d=t.ledBg??"#000000",p=(t.ledBrightness??100)/100,g=(t.ledColorMode??"solid")==="source"&&"stripe"!==M,w=to,b=.5*f,x=Math.ceil(l/f),y=Math.ceil(r/f),A=x*y,v=t.animated&&null!=o,I=Math.max(300,t.animSpeed||3e3),S=v?o%I/I:0,P=v?te((t.animIntensity??60)/100):0,k=te((t.animRandomness??50)/100),T=P*(.06+.34*k),C=null,F=null;if(v){let e=.08+.14*(1-k);C=new Float32Array(A),F=new Float32Array(A);let a=(0,z.scanDir)(t.animPreset);for(let t=0;t<y;t++)for(let l=0;l<x;l++){let r=S-(0,z.scanCoord)(a,(l+.5)/x,(t+.5)/y);r-=Math.floor(r);let o=te(.45*Math.exp(-r/.025)+.7*Math.exp(-r/e)),n=t*x+l;C[n]=1+P*(o-.28*(1-o)),F[n]=.22*P*o}}let E=null;if(h<1){(!tZ||tZ.length<A)&&(tZ=new Float32Array(A),tQ=new Float32Array(A));let t=tZ;for(let e=0;e<y;e++)for(let a=0;a<x;a++){let o=Math.floor(Math.min(l-1,a*f+(f>>1))),n=(Math.floor(Math.min(r-1,e*f+(f>>1)))*l+o)*4,h=Q(i[n]||0,i[n+1]||0,i[n+2]||0)/255;t[e*x+a]=isNaN(h)?0:h}tJ(t,tQ,x,y,.5,.5);let e=tQ,o=(0,a.covSolveThreshold)(e,A,h,.02);for(let t=0;t<A;t++)e[t]=(0,a.covGate)(e[t],o,.02);E=e}if(w.globalCompositeOperation="source-over",w.globalAlpha=1,E){let t=to.createImageData(l,r);t.data.set(i),w.putImageData(t,0,0),w.fillStyle=d;for(let t=0;t<y;t++){let e=Math.round(t*f),a=Math.round((t+1)*f);for(let l=0;l<x;l++){let r=E[t*x+l];if(r<=0)continue;let o=Math.round(l*f),n=Math.round((l+1)*f);w.globalAlpha=r,w.fillRect(o,e,n-o,a-e)}}w.globalAlpha=1}else w.fillStyle=d,w.fillRect(0,0,l,r);let R=.24*f,$=1.5*b,D=.3*f;w.globalCompositeOperation="source-over",w.fillStyle=g?"rgba(255,255,255,0.05)":`rgba(${u},${m},${c},0.06)`;for(let t=0;t<y;t++)for(let e=0;e<x;e++){if(E){let a=E[t*x+e];if(a<=0)continue;w.globalAlpha=a}let a=e*f+b,l=t*f+b;if("square"===M){let t=.78*b;w.fillRect(a-t,l-t,2*t,2*t)}else if("stripe"===M)for(let t=0;t<3;t++)w.fillRect(a+(t-1)*D-.5*R,l-.5*$,R,$);else w.beginPath(),w.arc(a,l,b*("bulb"===M?.62:.42),0,2*Math.PI),w.fill()}w.globalAlpha=1,w.globalCompositeOperation="lighter";for(let t=0;t<y;t++)for(let e=0;e<x;e++){if(E){let a=E[t*x+e];if(a<=0)continue;w.globalAlpha=a}let a=e*f+b,o=t*f+b,n=Math.floor(Math.min(l-1,e*f+(f>>1))),h=(Math.floor(Math.min(r-1,t*f+(f>>1)))*l+n)*4,d=i[h]||0,y=i[h+1]||0,A=i[h+2]||0,I=Q(d,y,A)/255;if(isNaN(I))continue;let P=1,k=t*x+e;if(v){let a=43758.5453*Math.sin(12.9898*e+78.233*t),l=a-Math.floor(a);I=I*(P=C[k]*(1+T*Math.sin(2*Math.PI*(3*S+l))))+F[k]}if(I<.04)continue;if(I=te(I*p),"stripe"===M){let t=b*(.8+1.8*s),e=w.createRadialGradient(a,o,0,a,o,t);e.addColorStop(0,`rgba(${0|d},${0|y},${0|A},${.5*I*(.4+s)})`),e.addColorStop(1,`rgba(${0|d},${0|y},${0|A},0)`),w.fillStyle=e,w.beginPath(),w.arc(a,o,t,0,2*Math.PI),w.fill();let l=[d,y,A];for(let t=0;t<3;t++){let e=(l[t]||0)/255,r=255*(0===t),n=255*(1===t),i=255*(2===t),h=v?.9*e*P+.8*F[k]:.9*e;w.fillStyle=`rgba(${r},${n},${i},${te(h)})`,w.fillRect(a+(t-1)*D-.5*R,o-.5*$,R,$)}continue}let U=u,L=m,B=c;if(g){let t=Q(d,y,A),e=.5+.5*function(t){let e=Math.min(1,Math.max(0,(t-0)/.9));return e*e*(3-2*e)}(t/255);U=tt(t+1.25*(d-t))*e,L=tt(t+1.25*(y-t))*e,B=tt(t+1.25*(A-t))*e}let G=0|U,_=0|L,O=0|B,N=I*I,q=U+(255-U)*N*.7,z=L+(255-L)*N*.7,X=B+(255-B)*N*.7,W=b*(.9+2.2*s)*(.55+.45*I),V=w.createRadialGradient(a,o,0,a,o,W);if(V.addColorStop(0,`rgba(${0|q},${0|z},${0|X},${.95*I})`),V.addColorStop(.28,`rgba(${G},${_},${O},${.72*I})`),V.addColorStop(.6,`rgba(${G},${_},${O},${.28*I*(.4+s)})`),V.addColorStop(1,`rgba(${G},${_},${O},0)`),w.fillStyle=V,w.beginPath(),w.arc(a,o,W,0,2*Math.PI),w.fill(),"square"===M){let t=b*(.34+.46*I);w.fillStyle=`rgba(${0|q},${0|z},${0|X},${.85*I})`,w.fillRect(a-t,o-t,2*t,2*t)}else if("bulb"===M){let t=b*(.42+.48*I);w.fillStyle=`rgba(${0|q},${0|z},${0|X},${.8*I})`,w.beginPath(),w.arc(a,o,t,0,2*Math.PI),w.fill();let e=a-.28*t,l=o-.3*t,r=Math.max(.5,.38*t),n=w.createRadialGradient(e,l,0,e,l,r);n.addColorStop(0,`rgba(255,255,255,${.85*I})`),n.addColorStop(1,"rgba(255,255,255,0)"),w.fillStyle=n,w.beginPath(),w.arc(e,l,r,0,2*Math.PI),w.fill()}else{let t=b*(.3+.5*I);w.fillStyle=`rgba(${0|q},${0|z},${0|X},${.85*I})`,w.beginPath(),w.arc(a,o,t,0,2*Math.PI),w.fill()}}w.globalCompositeOperation="source-over",w.globalAlpha=1,tb(e,l,r)},"renderLens",0,function(t,e,a,l,r,o=1){let n=tf(t,a,l);if(!n){t.source&&e.drawImage(t.source,0,0,a,l);return}let i=(t.lensBulge??40)/100,h=(t.lensDispersion??30)/100,f=(t.lensSwirl??0)/100*Math.PI,s=1+(t.lensZoom??0)/100,u=a/2,m=l/2,c=Math.hypot(u,m)||1,M=1+i,d=to.createImageData(a,l),p=d.data,g=(t,e)=>{let r=0|t,o=0|e;return r<0?r=0:r>=a&&(r=a-1),o<0?o=0:o>=l&&(o=l-1),(o*a+r)*4};for(let t=0;t<l;t++){let e=t-m;for(let l=0;l<a;l++){let r=(t*a+l)*4,o=l-u,i=Math.hypot(o,e)/c,d=Math.atan2(e,o)+f*i*i,w=Math.pow(i,M)/s*c,b=Math.cos(d),x=Math.sin(d),y=.06*h*i,A=g(u+b*w*(1+y),m+x*w*(1+y)),v=g(u+b*w,m+x*w),I=g(u+b*w*(1-y),m+x*w*(1-y));p[r]=n[A],p[r+1]=n[v+1],p[r+2]=n[I+2],p[r+3]=255}}tw(e,d)},"renderLowPoly",0,function(t,e,a,l,r,n=1){let i=tf(t,a,l);if(!i){t.source&&e.drawImage(t.source,0,0,a,l);return}let h=Math.max(120,Math.min(3e3,Math.round(t.lpDensity??900))),f=Math.max(0,Math.min(1,(t.lpEdgeBias??60)/100)),s=Math.max(0,Math.min(1,(t.lpStroke??0)/100)),u=((t.lpSeed??0)|0)*0x9e3779b1+1,m=tu("lowpoly",`${tm(t,a,l)}|${h}|${f}|${u}`,()=>(function(t,e,a,l,r,o){let n=e*a,i=new Float32Array(n);for(let e=0,a=0;e<n;e++,a+=4)i[e]=.299*t[a]+.587*t[a+1]+.114*t[a+2];let h=new Float32Array(n),f=.001;for(let t=1;t<a-1;t++)for(let a=1;a<e-1;a++){let l=t*e+a,r=-i[l-e-1]-2*i[l-1]-i[l+e-1]+i[l-e+1]+2*i[l+1]+i[l+e+1],o=-i[l-e-1]-2*i[l-e]-i[l-e+1]+i[l+e-1]+2*i[l+e]+i[l+e+1],n=Math.sqrt(r*r+o*o);h[l]=n,n>f&&(f=n)}let s=tz(o>>>0||1),u=[[0,0],[e-1,0],[0,a-1],[e-1,a-1],[e/2|0,0],[e/2|0,a-1],[0,a/2|0],[e-1,a/2|0]],m=Math.max(6,Math.sqrt(e*a/Math.max(1,Math.floor(.4*l))));for(let t=m/2;t<a;t+=m)for(let l=m/2;l<e;l+=m){let r=Math.min(e-1,Math.max(0,l+(s()-.5)*m*.8|0)),o=Math.min(a-1,Math.max(0,t+(s()-.5)*m*.8|0));u.push([r,o])}let c=.4+4*r,M=0,d=60*l;for(;u.length<l&&M<d;){M++;let t=s()*e|0,l=s()*a|0,r=h[l*e+t]/f;s()<.03+.97*Math.pow(r,c)&&u.push([t,l])}let p=function(t){let e=t.length;if(e<3)return[];let a=1/0,l=1/0,r=-1/0,o=-1/0;for(let[e,n]of t)e<a&&(a=e),n<l&&(l=n),e>r&&(r=e),n>o&&(o=n);let n=Math.max(r-a,o-l)||1,i=(a+r)/2,h=(l+o)/2,f=t.slice(),s=f.length;f.push([i-20*n,h-n]),f.push([i,h+20*n]),f.push([i+20*n,h-n]);let u=(t,e,a)=>0>(f[e][0]-f[t][0])*(f[a][1]-f[t][1])-(f[e][1]-f[t][1])*(f[a][0]-f[t][0])?[t,a,e]:[t,e,a],m=(t,e,a)=>{let l=f[t[0]][0]-e,r=f[t[0]][1]-a,o=f[t[1]][0]-e,n=f[t[1]][1]-a,i=f[t[2]][0]-e,h=f[t[2]][1]-a;return(l*l+r*r)*(o*h-n*i)-(o*o+n*n)*(l*h-r*i)+(i*i+h*h)*(l*n-r*o)>0},c=(t,e,a)=>t[0]===e&&t[1]===a||t[1]===e&&t[2]===a||t[2]===e&&t[0]===a||t[0]===a&&t[1]===e||t[1]===a&&t[2]===e||t[2]===a&&t[0]===e,M=[u(s,s+1,s+2)];for(let t=0;t<e;t++){let e=f[t][0],a=f[t][1],l=[];for(let t of M)m(t,e,a)&&l.push(t);let r=new Set(l),o=[];for(let t of l)for(let[e,a]of[[t[0],t[1]],[t[1],t[2]],[t[2],t[0]]]){let r=!1;for(let o of l)if(o!==t&&c(o,e,a)){r=!0;break}r||o.push([e,a])}for(let[e,a]of(M=M.filter(t=>!r.has(t)),o))M.push(u(e,a,t))}return M.filter(t=>t[0]<e&&t[1]<e&&t[2]<e)}(u),g=[],w=[];for(let l of p){let r=u[l[0]][0],o=u[l[0]][1],n=u[l[1]][0],i=u[l[1]][1],h=u[l[2]][0],f=u[l[2]][1],s=Math.min(e-1,Math.max(0,(r+n+h)/3|0)),m=(Math.min(a-1,Math.max(0,(o+i+f)/3|0))*e+s)*4;g.push(`rgb(${t[m]},${t[m+1]},${t[m+2]})`),w.push([t[m],t[m+1],t[m+2]])}let b=new Float32Array(u.length);for(let t=0;t<u.length;t++)b[t]=i[(0|u[t][1])*e+(0|u[t][0])]/255;return{pts:u,tris:p,fill:g,rgb:w,vz:b,stepG:m}})(i,a,l,h,f,u)),{pts:c,tris:M}=m,{amt:d,p:p}=(0,o.motionClock)(t,r),g=c,w=null;if(d>0){let t=2*Math.PI,e=.28*d*m.stepG;g=c.map(([r,o],n)=>{if(n<4)return[r,o];let i=tM(7*n+3)*t+t*p*(.5>tM(13*n+1)?1:-1);return[r<=0||r>=a-1?r:Math.min(a-1,Math.max(0,r+e*Math.cos(i))),o<=0||o>=l-1?o:Math.min(l-1,Math.max(0,o+e*Math.sin(i)))]});let r=t*p,o=.5735199860724567*Math.cos(r),n=.5735199860724567*Math.sin(r),i=m.vz,h=.08*Math.min(a,l);w=new Float32Array(M.length);for(let t=0;t<M.length;t++){let[e,a,l]=M[t],r=g[a][0]-g[e][0],f=g[a][1]-g[e][1],s=(i[a]-i[e])*h,u=g[l][0]-g[e][0],m=g[l][1]-g[e][1],c=(i[l]-i[e])*h,p=f*c-s*m,b=s*u-r*c,x=r*m-f*u;x<0&&(p=-p,b=-b,x=-x);let y=Math.hypot(p,b,x)||1;w[t]=1+.55*d*((p*o+b*n+.8191915683009983*x)/y-.8191915683009983)}}e.save(),e.fillStyle="#000",e.fillRect(0,0,a,l);for(let t=0;t<M.length;t++){let a=M[t],l=g[a[0]][0],r=g[a[0]][1],o=g[a[1]][0],n=g[a[1]][1],i=g[a[2]][0],h=g[a[2]][1],f=m.fill[t];if(w){let e=w[t],a=m.rgb[t];f=`rgb(${0|Math.min(255,a[0]*e)},${0|Math.min(255,a[1]*e)},${0|Math.min(255,a[2]*e)})`}e.beginPath(),e.moveTo(l,r),e.lineTo(o,n),e.lineTo(i,h),e.closePath(),e.fillStyle=f,e.fill(),e.lineJoin="round",e.strokeStyle=f,e.lineWidth=1,e.stroke(),s>0&&(e.strokeStyle=`rgba(0,0,0,${s})`,e.lineWidth=1,e.stroke())}e.restore()},"renderMezzotint",0,function(t,e,a,l,r,n=1){let i=tf(t,a,l);if(!i){t.source&&e.drawImage(t.source,0,0,a,l);return}let h=String(t.mezzoType??"grain"),f=Math.max(0,Math.min(1,(t.mezzoDensity??55)/100)),s=Math.max(0,Math.min(1,(t.mezzoContrast??75)/100)),u=String(t.mezzoColor??"mono"),m=t=>{let e=43758.5453*Math.sin(127.1*t);return e-Math.floor(e)},c=(t,e,a)=>"dots"===h?m((e>>1)*263.1+(t>>1)*71.7+1.3):"coarse"===h?m((e>>2)*263.1+(t>>2)*71.7+2.7):"lines"===h?m(131.7*e+(t/6|0)*57.3+3.1):"strokes"===h?m(131.7*e+(t/24|0)*57.3+4.3):m(.15*a+.5),M=new Uint8ClampedArray(a*l*4),{amt:d,p:p}=(0,o.motionClock)(t,r),g=null,w=null,b=null,x=null;if(d>0){let t=2*Math.PI,e=.3*d;g=new Float32Array(l),w=new Float32Array(l),b=new Float32Array(a),x=new Float32Array(a);for(let a=0;a<l;a++){let r=t*(p-a/l*.35);g[a]=e*Math.sin(r),w[a]=e*Math.cos(r)}for(let e=0;e<a;e++){let l=e/a*t*.65;b[e]=Math.cos(l),x[e]=Math.sin(l)}}for(let t=0;t<l;t++)for(let e=0;e<a;e++){let l,r,o,n=4*(t*a+e),h=i[n],m=i[n+1],d=i[n+2],p=(.299*h+.587*m+.114*d)/255,y=c(e,t,n)+(f-.5)*.6;g&&(y+=g[t]*b[e]-w[t]*x[e]);let A=(p>y)*s+p*(1-s);if("source"===u)l=h*A,r=m*A,o=d*A;else if("saturated"===u){let t=255*p;l=Math.max(0,Math.min(255,(h-t)*1.9+t))*A,r=Math.max(0,Math.min(255,(m-t)*1.9+t))*A,o=Math.max(0,Math.min(255,(d-t)*1.9+t))*A}else l=r=o=255*A;M[n]=l,M[n+1]=r,M[n+2]=o,M[n+3]=255}t3(e,M,a,l)},"renderMotionBlur",0,function(t,e,a,l,r,o=1){let n=tf(t,a,l);if(!n){t.source&&e.drawImage(t.source,0,0,a,l);return}let i=t.motionAmount??35,h=t.motionPath??[],f=i/100*Math.max(a,l)*.12*(t.animated&&null!=r?1+.35*Math.sin(r/Math.max(300,t.animSpeed||3e3)):1);if(f<.5)return void tw(e,new ImageData(new Uint8ClampedArray(n),a,l));let s=h;if(s.length<4){let e=(t.motionAngle??0)*Math.PI/180;s=[-Math.cos(e),-Math.sin(e),Math.cos(e),Math.sin(e)]}let u=Math.max(3,Math.min(32,Math.round(f))),m=function(t,e){let a=t.length>>1;if(a<2||e<2)return t.slice();let l=new Float64Array(a);for(let e=1;e<a;e++){let a=t[2*e]-t[(e-1)*2],r=t[2*e+1]-t[(e-1)*2+1];l[e]=l[e-1]+Math.hypot(a,r)}let r=l[a-1];if(r<=0)return[t[0],t[1],t[0],t[1]];let o=[],n=1;for(let i=0;i<e;i++){let h=r*i/(e-1);for(;n<a-1&&l[n]<h;)n++;let f=l[n-1],s=l[n],u=s>f?(h-f)/(s-f):0;o.push(t[(n-1)*2]+(t[2*n]-t[(n-1)*2])*u,t[(n-1)*2+1]+(t[2*n+1]-t[(n-1)*2+1])*u)}return o}(s,u),c=0,M=0;for(let t=0;t<u;t++)c+=m[2*t],M+=m[2*t+1];c/=u,M/=u;let d=new Int32Array(u),p=new Int32Array(u);for(let t=0;t<u;t++)d[t]=Math.round((m[2*t]-c)*f),p[t]=Math.round((m[2*t+1]-M)*f);let g=to.createImageData(a,l),w=g.data;for(let t=0;t<l;t++)for(let e=0;e<a;e++){let r=0,o=0,i=0;for(let h=0;h<u;h++){let f=e+d[h],s=t+p[h];f<0?f=0:f>=a&&(f=a-1),s<0?s=0:s>=l&&(s=l-1);let u=(s*a+f)*4;r+=n[u],o+=n[u+1],i+=n[u+2]}let h=(t*a+e)*4;w[h]=tt(r/u),w[h+1]=tt(o/u),w[h+2]=tt(i/u),w[h+3]=255}tw(e,g)},"renderNeonGrid",0,function(t,e,l,r,n,i=1){let h=tf(t,l,r);if(!h){t.source&&e.drawImage(t.source,0,0,l,r);return}let f=(0,a.coverageAmount)(t);if(f<=0)return void t3(e,h,l,r);let s=Math.max(14,Math.round(2.1*td(t.gridScale??45,l))),u=(t.gridGlow??60)/100,m=te((t.gridWarp??35)/100),c=t.animated&&null!=n&&(0,o.animAmount)(t,n)>0?n:null,M=null==c?0:te((t.gridSolve??70)/100)*te((t.animIntensity??60)/100),[d,p,g]=tp(t.gridColor??"#69ffeb"),[w,b]=function(t,e,a){let l=Math.max(t/=255,e/=255,a/=255),r=Math.min(t,e,a),o=(l+r)/2;if(l===r)return[0,0,o];let n=l-r;return[(l===t?(e-a)/n+6*(e<a):l===e?(a-t)/n+2:(t-e)/n+4)/6,o>.5?n/(2-l-r):n/(l+r),o]}(d,p,g),x=Math.max(.55,b),y=t.animSpeed||3e3,A=null==c?0:c/y*Math.PI*2,v=Math.max(2,Math.round(.5*s)),I=Math.ceil(l/v)+1,S=Math.ceil(r/v)+1,P=I*S;(!eF||eF.length<P)&&(eF=new Float32Array(P),eE=new Float32Array(P),e$=new Float32Array(P));let k=eF,T=e$,C=t.source?(0,Z.buildSubjectMask)(t.source,{maxSize:220}):null,F=t.depthEnabled&&t.depthData?t.depthData:null;for(let t=0;t<S;t++){let e=Math.min(r-1,t*v),a=r>1?e/(r-1):0;for(let r=0;r<I;r++){let o=Math.min(l-1,r*v),n=l>1?o/(l-1):0,i=(e*l+o)*4,f=Q(h[i],h[i+1],h[i+2])/255;if(F){let t=Math.min(F.width-1,n*F.width|0),e=Math.min(F.height-1,a*F.height|0);f=F.data[e*F.width+t]}k[t*I+r]=f,T[t*I+r]=C?(0,Z.sampleSubject)(C,n,a):1}}let E=null!=C;if(E){let t=0;for(let e=0;e<P;e++)t+=T[e];let e=t/P;(e<.02||e>.9)&&(E=!1)}if(E){let t=Math.max(1,Math.round(.06*Math.min(I,S))),e=0,a=0;for(let l=0;l<S;l++){let r=l<t||l>=S-t;for(let o=0;o<I;o++)(r||!(o>=t)||!(o<I-t))&&(e+=T[l*I+o],a++)}a>0&&e/a>.5&&(E=!1)}if(!E)for(let t=0;t<P;t++)T[t]=1;{let t=new Int32Array(64);for(let e=0;e<P;e++){let a=64*k[e]|0;a<0?a=0:a>=64&&(a=63),t[a]++}let e=0,a=0,l=63,r=.04*P,o=.96*P;for(let n=0;n<64;n++){let i=e;if(e+=t[n],i<r&&e>=r&&(a=n),i<o&&e>=o){l=n;break}}let n=a/64,i=1/(Math.max(n+.05,(l+1)/64)-n);for(let t=0;t<P;t++){let e=T[t],a=te((k[t]-n)*i);k[t]=E?e*(.5+.5*a):a}}let R=te((t.gridConfine??65)/100),$=.14+.34*R,D=R>0&&E;if(D){(!eU||eU.length<P)&&(eU=new Uint8Array(P),eL=new Int32Array(P));let t=eU,e=eL;t.fill(0,0,P);let a=0,l=l=>{T[l]<$&&!t[l]&&(t[l]=1,e[a++]=l)};for(let t=0;t<I;t++)l(t),l((S-1)*I+t);for(let t=0;t<S;t++)l(t*I),l(t*I+I-1);for(;a>0;){let t=e[--a],r=t%I,o=t/I|0;r>0&&l(t-1),r<I-1&&l(t+1),o>0&&l(t-I),o<S-1&&l(t+I)}for(let e=0;e<P;e++)!t[e]&&T[e]<$&&(T[e]=1);let r=eE;for(let t=0;t<2;t++){for(let t=0;t<S;t++){let e=t*I;for(let t=0;t<I;t++){let a=T[e+(t>0?t-1:0)],l=T[e+t],o=T[e+(t<I-1?t+1:I-1)];r[e+t]=a>l?a>o?a:o:l>o?l:o}}for(let t=0;t<I;t++)for(let e=0;e<S;e++){let a=r[(e>0?e-1:0)*I+t],l=r[e*I+t],o=r[(e<S-1?e+1:S-1)*I+t];T[e*I+t]=a>l?a>o?a:o:l>o?l:o}}for(let t=0;t<S;t++){let e=t*I;for(let t=0;t<I;t++){let a=T[e+(t>0?t-1:0)],l=T[e+t],o=T[e+(t<I-1?t+1:I-1)];r[e+t]=(a+2*l+o)*.25}}for(let t=0;t<I;t++)for(let e=0;e<S;e++){let a=r[(e>0?e-1:0)*I+t],l=r[e*I+t],o=r[(e<S-1?e+1:S-1)*I+t];T[e*I+t]=(a+2*l+o)*.25}}{let t=eE;for(let e=0;e<2;e++){for(let e=0;e<S;e++){let a=e*I;for(let e=0;e<I;e++){let l=k[a+(e>0?e-1:0)],r=k[a+e],o=k[a+(e<I-1?e+1:I-1)];t[a+e]=(l+2*r+o)*.25}}for(let e=0;e<I;e++)for(let a=0;a<S;a++){let l=t[(a>0?a-1:0)*I+e],r=t[a*I+e],o=t[(a<S-1?a+1:S-1)*I+e];k[a*I+e]=(l+2*r+o)*.25}}}(!eD||eD.length<P)&&(eD=new Float32Array(P));let U=eD;{let t=new Int32Array(64),e=0;for(let a=0;a<P;a++){if(D&&T[a]<$)continue;let l=64*k[a]|0;l<0?l=0:l>=64&&(l=63),t[l]++,e++}let a=0,l=63;if(e>0){let r=0,o=.06*e,n=.97*e;for(let e=0;e<64;e++){let i=r;if(r+=t[e],i<o&&r>=o&&(a=e),i<n&&r>=n){l=e;break}}}let r=a/64,o=1/(Math.max(r+.06,(l+1)/64)-r),n=new Float32Array(65);if(e>0){let a=0;for(let l=0;l<64;l++)a+=t[l],n[l+1]=a/e}for(let t=0;t<P;t++){let e=te((k[t]-r)*o),a=64*te(k[t]);a>64&&(a=64);let l=Math.min(63,0|a),i=n[l]+(n[l+1]-n[l])*(a-l);U[t]=te(e+.62*(i-e))}}(!eR||eR.length<P)&&(eR=new Float32Array(P));let L=eR,B=eE;for(let t=0;t<S;t++){let e=t>0?t-1:0,a=t<S-1?t+1:S-1;for(let l=0;l<I;l++){let r=l>0?l-1:0,o=l<I-1?l+1:I-1;L[t*I+l]=(k[t*I+o]-k[t*I+r])*.5,B[t*I+l]=(k[a*I+l]-k[e*I+l])*.5}}let G=(t,e,a)=>{let l=e/v,r=a/v;l<0?l=0:l>I-1&&(l=I-1),r<0?r=0:r>S-1&&(r=S-1);let o=0|l,n=0|r,i=o<I-1?o+1:o,h=n<S-1?n+1:n,f=l-o,s=r-n,u=t[n*I+o],m=t[n*I+i],c=t[h*I+o];return(u+(m-u)*f)*(1-s)+(c+(t[h*I+i]-c)*f)*s},_=Math.max(1,Math.ceil(l/s)),O=Math.max(1,Math.ceil(r/s)),N=null;if(f<1){let t=t2(_*O);for(let e=0;e<O;e++)for(let a=0;a<_;a++)t[e*_+a]=G(k,a*s+.5*s,e*s+.5*s);N=t5(_,O,f)}let q=(t,e)=>{if(!N)return!0;let a=t/s|0,l=e/s|0;return a<0?a=0:a>=_&&(a=_-1),l<0?l=0:l>=O&&(l=O-1),N[l*_+a]>=.5},X=to;X.globalCompositeOperation="source-over",X.globalAlpha=1,X.filter="none";let W=X.createImageData(l,r),V=W.data;for(let t=0,e=0;t<r;t++){let a=t/s|0;for(let t=0;t<l;t++,e+=4){let l=!1;if(N){let e=Math.min(_-1,t/s|0);l=N[Math.min(O-1,a)*_+e]<.5}l?(V[e]=h[e],V[e+1]=h[e+1],V[e+2]=h[e+2]):(V[e]=.11*h[e],V[e+1]=.13*h[e+1],V[e+2]=.19*h[e+2]),V[e+3]=255}}X.putImageData(W,0,0);let H=s*(.55+3.6*m),Y=null==c?1:1+.06*Math.sin(A),j=.12*s*(.35+m),K=j>.35;K&&function(t,e,a,l){let r=(eA=Math.ceil(t/32)+2)*(ev=Math.ceil(e/32)+2);(!ex||ex.length<r)&&(ex=new Float32Array(r),ey=new Float32Array(r));for(let t=0;t<ev;t++)for(let e=0;e<eA;e++){let r=function(t,e,a,l){let r=Math.sin(.0121*e+a)+.55*Math.sin(.0287*e+.0043*t-2*a),o=Math.cos(.0134*t-a)+.55*Math.cos(.0301*t+.0047*e+2*a);return eb[0]=r*l,eb[1]=o*l,eb}(32*e,32*t,a,l);ex[t*eA+e]=r[0],ey[t*eA+e]=r[1]}}(l,r,A,j);let J=(t,e,a)=>{let l=G(k,t,e),r=G(L,t,e),o=G(B,t,e),n=l*H*Y,i=-r*H*2.2,h=-o*H*1.1-n,f=Math.hypot(i,h),u=.72*s;if(f>u){let t=u/f;i*=t,h*=t}let m=t+i,c=e+h;if(K){let a,l,r,o,n,i,h,f,s,u,M,d,p,g=(a=ex,l=ey,r=t/32,o=e/32,r<0?r=0:r>eA-1.001&&(r=eA-1.001),o<0?o=0:o>ev-1.001&&(o=ev-1.001),n=0|r,i=0|o,h=r-n,f=o-i,u=(s=i*eA+n)+1,d=(M=s+eA)+1,p=1-h,eb[0]=(a[s]*p+a[u]*h)*(1-f)+(a[M]*p+a[d]*h)*f,eb[1]=(l[s]*p+l[u]*h)*(1-f)+(l[M]*p+l[d]*h)*f,eb);m+=g[0],c+=g[1]}return a[0]=m,a[1]=c,a[2]=l,a[3]=Math.abs(r)+Math.abs(o),a[4]=G(U,t,e),a},ta=_+1,tl=O+1,tr=new Float32Array(ta*tl),tn=new Float32Array(ta*tl),ti=new Float32Array(ta*tl),th=new Uint8Array(ta*tl),ts=new Float32Array(5);for(let t=0;t<tl;t++)for(let e=0;e<ta;e++){let a=Math.min(l,e*s),o=Math.min(r,t*s);J(a,o,ts);let n=t*ta+e;tr[n]=ts[0],tn[n]=ts[1];let i=.42*(ts[3]/(ts[3]+.05));ti[n]=D?te(.2+.8*Math.pow(ts[4],1.5)+i):te(.04+.96*Math.pow(ts[4],1.9)+i),th[n]=+!!q(a,o)}let tu=(ed||(ep=(ed=document.createElement("canvas")).getContext("2d")),(ed.width!==l||ed.height!==r)&&(ed.width=l,ed.height=r),ep.clearRect(0,0,l,r),ep);tu.globalCompositeOperation="lighter";let tm=[],tc=[],tM=[];for(let t=0;t<15;t++)tm.push(new Path2D),tc.push(new Path2D),tM.push(new Path2D);let tg=0,tw=(t,e,a,l,r,o)=>{let n=(tr[e]+tr[a]+tr[l]+tr[r])*.25,i=(tn[e]+tn[a]+tn[l]+tn[r])*.25;t.moveTo(n+(tr[e]-n)*o,i+(tn[e]-i)*o),t.lineTo(n+(tr[a]-n)*o,i+(tn[a]-i)*o),t.lineTo(n+(tr[l]-n)*o,i+(tn[l]-i)*o),t.lineTo(n+(tr[r]-n)*o,i+(tn[r]-i)*o),t.closePath()},tx=(0,z.scanDir)(t.animPreset),ty=(0,z.scanPerp)(tx),tA=Math.max(1,Math.min(3,Math.floor(Math.min(_,O)/3))),tv=l>0?1/l:0,tI=r>0?1/r:0;for(let t=0;t<O;t++)for(let e=0;e<_;e++){let a=t*ta+e,l=a+1,r=a+ta+1,o=a+ta;if(!th[a]||!th[l]||!th[r]||!th[o])continue;let n=(ti[a]+ti[l]+ti[r]+ti[o])*.25,i=0;if(null!=c&&M>0){let a=(e+.5)*s*tv,l=(t+.5)*s*tI,r=((0,z.scanCoord)(tx,a,l)*tA-c/y)%1;r<0&&(r+=1);let o=Math.cos(r*Math.PI*2),h=o>0?o*o*o:0,f=((0,z.scanCoord)(ty,a,l)*(tA/1.7)+c/y*2)%1;f<0&&(f+=1);let u=Math.cos(f*Math.PI*2);i=te(.78*h+(u>0?u*u:0)*.34),n=te(n*(1-.35*M+1.5*M*i))}if(n<.1)continue;let h=5*n|0;h<0?h=0:h>=5&&(h=4);let f=(function(t,e,a){let l=eg(7.13*t+.37),r=.86+.14*l;if(null==e)return r;let o=e/Math.max(300,a||3e3)%1,n=6.2832*l,i=r*(.94+.06*Math.sin(o*Math.PI*2+n));return l<.14&&(i*=.6+.4*Math.abs(Math.sin(o*Math.PI*22+3*n)),.18>eg(3.77*Math.floor(32*o)+t)&&(i*=.22)),i}(7*e+13*t,c,y)-.72)/.28*3,u=3*h+(f=f<0?0:f>=3?2:0|f),m=.86*(1-.05*M+.16*M*i);tw(tm[u],a,l,r,o,m),tw(tc[u],a,l,r,o,.72*m),tw(tM[u],a,l,r,o,.44*m),n>.35&&(tg+=s*s*m*m)}let tS=(t,e,a,l,r)=>{let[o,n,i]=function(t,e){if(0===e){let t=0|tt(132.6);return[t,t,t]}let a=.52+e-.52*e,l=1.04-a;return[0|tt(255*ew(l,a,t+1/3)),0|tt(255*ew(l,a,t)),0|tt(255*ew(l,a,t-1/3))]}((r+1)%1,Math.min(1,x*(1.05-.15*l)));tu.fillStyle=`rgba(${o},${n},${i},${(l*(.22+.24*u)).toFixed(3)})`,tu.fill(t),tu.fillStyle=`rgba(${o},${n},${i},${(l*(.18+.2*u)).toFixed(3)})`,tu.fill(e);let h=.28+.5*l;tu.fillStyle=`rgba(${0|tt(o+(255-o)*h)},${0|tt(n+(255-n)*h)},${0|tt(i+(255-i)*h)},${(.2+.6*l).toFixed(3)})`,tu.fill(a),l>.55&&(tu.fillStyle=`rgba(255,255,255,${((l-.55)/.45*.3).toFixed(3)})`,tu.fill(a))};for(let t=0;t<5;t++){let e=(t+.5)/5,a=w+(e-.5)*.085;for(let l=0;l<3;l++){let r=3*t+l,o=Math.pow(e,1.9)*(.78+.44*(l+.5)/3);tS(tm[r],tc[r],tM[r],Math.min(1,o),a)}}if(tu.globalCompositeOperation="source-over",D){eT||(eC=(eT=document.createElement("canvas")).getContext("2d")),(eT.width!==I||eT.height!==S)&&(eT.width=I,eT.height=S);let t=eC,e=t.createImageData(I,S),a=e.data,l=$-.09;for(let t=0,e=0;t<P;t++,e+=4){let r=te((T[t]-l)/.12);a[e]=255,a[e+1]=255,a[e+2]=255,a[e+3]=r*r*(3-2*r)*255|0}t.globalCompositeOperation="copy",t.putImageData(e,0,0),tu.globalCompositeOperation="destination-in",tu.imageSmoothingEnabled=!0,tu.imageSmoothingQuality="high",tu.drawImage(eT,0,0,I*v,S*v),tu.globalCompositeOperation="source-over";let r=0;for(let t=0;t<P;t++)T[t]>=$&&r++;tg*=Math.max(.08,r/P)}let tP=Math.max(1,Math.ceil(l/4)),tk=Math.max(1,Math.ceil(r/4));eI||(eS=(eI=document.createElement("canvas")).getContext("2d")),(eI.width!==tP||eI.height!==tk)&&(eI.width=tP,eI.height=tk);let tT=eS;tT.globalCompositeOperation="source-over",tT.globalAlpha=1,tT.clearRect(0,0,tP,tk),tT.filter=`blur(${(s*(.4+.9*u)/4).toFixed(2)}px)`,tT.drawImage(ed,0,0,tP,tk),tT.filter="none";let tC=Math.max(1,Math.ceil(l/8)),tF=Math.max(1,Math.ceil(r/8));eP||(ek=(eP=document.createElement("canvas")).getContext("2d")),(eP.width!==tC||eP.height!==tF)&&(eP.width=tC,eP.height=tF);let tE=ek;tE.globalCompositeOperation="source-over",tE.globalAlpha=1,tE.clearRect(0,0,tC,tF),tE.filter=`blur(${(s*(1.6+3.2*u)/8).toFixed(2)}px)`,tE.drawImage(eI,0,0,tC,tF),tE.filter="none";let tR=Math.min(1,.22/Math.max(.03,tg/(l*r)));X.globalCompositeOperation="lighter",X.filter="none",X.globalAlpha=(.22+.6*u)*(.12+.88*tR),X.drawImage(eP,0,0,tC,tF,0,0,l,r),X.globalAlpha=(.3+.7*u)*(.38+.62*tR),X.drawImage(eI,0,0,tP,tk,0,0,l,r),X.globalAlpha=1,X.drawImage(ed,0,0),X.globalCompositeOperation="source-over",tb(e,l,r)},"renderOilPaint",0,function(t,e,a,l,r,n=1){let i=tf(t,a,l);if(!i){t.source&&e.drawImage(t.source,0,0,a,l);return}let h=Math.max(1,Math.min(15,Math.round(t.oilBrush??6))),f=Math.max(0,Math.min(1,(t.oilDetail??100)/100)),s=Math.max(0,Math.min(8,Math.round(t.oilLevels??0))),u=a*l,m=tu("oilpaint",`${tm(t,a,l)}|${h}|${f}|${s}`,()=>(function(t,e,a,l,r,o,n){let i=new Uint8ClampedArray(4*l),h=new Float32Array(l);for(let e=0,a=0;e<l;e++,a+=4)h[e]=.299*t[a]+.587*t[a+1]+.114*t[a+2];let f=e+1,s=a+1,u=new Float64Array(f*s),m=new Float64Array(f*s),c=new Float64Array(f*s),M=new Float64Array(f*s),d=new Float64Array(f*s);for(let l=0;l<a;l++){let a=0,r=0,o=0,n=0,i=0,s=l*f,p=(l+1)*f,g=l*e;for(let l=0;l<e;l++){let e=g+l<<2;a+=t[e],r+=t[e+1],o+=t[e+2];let f=h[g+l];n+=f,i+=f*f;let w=l+1;u[p+w]=u[s+w]+a,m[p+w]=m[s+w]+r,c[p+w]=c[s+w]+o,M[p+w]=M[s+w]+n,d[p+w]=d[s+w]+i}}let p=(t,e,a,l,r)=>t[(r+1)*f+(l+1)]-t[a*f+(l+1)]-t[(r+1)*f+e]+t[a*f+e],g=n>=2?255/(n-1):0,w=e-1,b=a-1;for(let l=0;l<a;l++)for(let a=0;a<e;a++){let n=1e18,h=a,f=l,s=a,x=l,y=1;for(let t=0;t<4;t++){let e=1&t?a:Math.max(0,a-r),o=1&t?Math.min(w,a+r):a,i=2&t?l:Math.max(0,l-r),u=2&t?Math.min(b,l+r):l,m=(o-e+1)*(u-i+1);if(m<=0)continue;let c=p(M,e,i,o,u)/m,g=p(d,e,i,o,u)/m-c*c;g<n&&(n=g,h=e,f=i,s=o,x=u,y=m)}let A=p(u,h,f,s,x)/y,v=p(m,h,f,s,x)/y,I=p(c,h,f,s,x)/y;g&&(A=Math.round(A/g)*g,v=Math.round(v/g)*g,I=Math.round(I/g)*g);let S=l*e+a<<2;o<1?(i[S]=t[S]+(A-t[S])*o,i[S+1]=t[S+1]+(v-t[S+1])*o,i[S+2]=t[S+2]+(I-t[S+2])*o):(i[S]=A,i[S+1]=v,i[S+2]=I),i[S+3]=255}let x=new Float32Array(l);for(let t=0,e=0;t<l;t++,e+=4)x[t]=.299*i[e]+.587*i[e+1]+.114*i[e+2];let y=tX(x,e,a,1),A=new Float32Array(l),v=new Float32Array(l);for(let t=0;t<a;t++){let l=t>0?t-1:0,r=t<a-1?t+1:a-1;for(let a=0;a<e;a++){let o=a>0?a-1:0,n=a<e-1?a+1:e-1;A[t*e+a]=(y[t*e+n]-y[t*e+o])*.03,v[t*e+a]=(y[r*e+a]-y[l*e+a])*.03}}return{out:i,gx:A,gy:v}})(i,a,l,u,h,f,s)),{amt:c,p:M}=(0,o.motionClock)(t,r);if(c<=0)return void t3(e,m.out,a,l);let d=2*Math.PI*M-.75*Math.PI,p=Math.cos(d),g=Math.sin(d),w=.75,b=Math.hypot(p,g,.75),x=p/=b,y=g/=b,A=(w/=b)+1,v=Math.hypot(x,y,A);x/=v,y/=v,A/=v;let I=m.out,S=m.gx,P=m.gy,k=new Uint8ClampedArray(4*u);for(let t=0,e=0;t<u;t++,e+=4){let a=-S[t],l=-P[t],r=Math.sqrt(a*a+l*l+1),o=(a*p+l*g+w)/r,n=(a*x+l*y+A)/r,i=n>0?n*n*n*n:0,h=i*i,f=h*h*h*c*150,s=1+.35*c*(o-w);k[e]=I[e]*s+f,k[e+1]=I[e+1]*s+f,k[e+2]=I[e+2]*s+f,k[e+3]=255}t3(e,k,a,l)},"renderPixelSort",0,function(t,e,a,l,r,n=1){let i=tf(t,a,l);if(!i){t.source&&e.drawImage(t.source,0,0,a,l);return}let h="vertical"===String(t.psortDir??"horizontal"),f=(t.psortLow??25)/100,s=Math.max(f,(t.psortHigh??80)/100),u="desc"===String(t.psortOrder??"asc"),m=String(t.psortKey??"brightness"),c=(t.psortMaxLen??0)/100,M=tu("pixelsort",`${tm(t,a,l)}|${h}|${f}|${s}|${u}|${m}|${c}`,()=>(function(t,e,a,l,r,o,n,i,h){let f=new Uint8ClampedArray(t),s=[],u=e=>(.299*t[e]+.587*t[e+1]+.114*t[e+2])/255,m=e=>{let a=t[e],l=t[e+1],r=t[e+2];if("red"===i)return a;if("hue"===i||"saturation"===i){let t=Math.max(a,l,r),e=t-Math.min(a,l,r);if("saturation"===i)return 0===t?0:e/t*255;if(0===e)return 0;let o=t===a?(l-r)/e%6:t===l?(r-a)/e+2:(a-l)/e+4;return(o*=60)<0&&(o+=360),o}return .299*a+.587*l+.114*r},c=l?e:a,M=l?a:e,d=h>0?Math.max(2,Math.round(h*M)):M,p=(t,a)=>(l?a*e+t:t*e+a)*4,g=[];for(let e=0;e<c;e++){let a=0;for(;a<M;){let l=u(p(e,a));if(l<r||l>o){a++;continue}let i=a;for(;i<M&&i-a<d;){let t=u(p(e,i));if(t<r||t>o)break;i++}if(i-a>1){g.length=0;for(let l=a;l<i;l++){let a=p(e,l);g.push({k:m(a),r:t[a],g:t[a+1],b:t[a+2]})}g.sort((t,e)=>n?e.k-t.k:t.k-e.k);for(let t=a;t<i;t++){let l=p(e,t),r=g[t-a];f[l]=r.r,f[l+1]=r.g,f[l+2]=r.b,f[l+3]=255}s.push(e,a,i)}a=i>a?i:a+1}}return{out:f,spans:Int32Array.from(s)}})(i,a,l,h,f,s,u,m,c)),{amt:d,p:p}=(0,o.motionClock)(t,r);if(d<=0)return void t3(e,M.out,a,l);let g=new Uint8ClampedArray(i),w=M.out,b=M.spans,x=h?a:l;for(let t=0;t<b.length;t+=3){let e=b[t],l=b[t+1],r=l+Math.round((b[t+2]-l)*(1-d*(.5-.5*Math.cos(2*Math.PI*(p-(e/x+.12*tM(e)))))));for(let t=l;t<r;t++){let l=(h?t*a+e:e*a+t)*4;g[l]=w[l],g[l+1]=w[l+1],g[l+2]=w[l+2]}}t3(e,g,a,l)},"renderPointillize",0,function(t,e,a,l,r,n=1){let i=tf(t,a,l);if(!i){t.source&&e.drawImage(t.source,0,0,a,l);return}let h=Math.max(3,Math.round(t.pointCell??10)),f=Math.max(.05,Math.min(1,(t.pointFill??60)/100)),s=Math.max(0,Math.min(1,(t.pointJitter??60)/100)),u=String(t.pointShape??"circle"),m=String(t.pointBg??"white"),c=t=>{let e=43758.5453*Math.sin(127.1*t);return e-Math.floor(e)};e.save(),e.fillStyle=({white:"#ffffff",black:"#000000",cream:"#efe9d9",charcoal:"#1a1a1a"})[m]||"#ffffff",e.fillRect(0,0,a,l);let M=Math.ceil(a/h),d=Math.ceil(l/h),p=.5*h*f,{amt:g,p:w}=(0,o.motionClock)(t,r),b=t=>{let e=t-1;return 1+2.7*e*e*e+1.7*e*e};for(let t=0;t<d;t++)for(let r=0;r<M;r++){let o=t*(M+1)+r,n=p;if(g>0){let t=.03+.42*tM(o),e=.8+.14*tM(o+99991),a=Math.min(1,Math.max(0,(w-t)/.1));if((n=p*(1-g*(1-(a>0?b(a):0)*(1-tc(e,e+.05,w)))))<.25)continue}let f=(r+.5+(c(o)-.5)*s)*h,m=(t+.5+(c(o+7)-.5)*s)*h,d=Math.min(a-1,Math.max(0,0|f)),x=(Math.min(l-1,Math.max(0,0|m))*a+d)*4;e.fillStyle=`rgb(${i[x]},${i[x+1]},${i[x+2]})`,"square"===u?e.fillRect(f-n,m-n,2*n,2*n):(e.beginPath(),e.arc(f,m,n,0,2*Math.PI),e.fill())}e.restore()},"renderPosterize",0,function(t,e,l,r,o,n=1){let i=tf(t,l,r);if(!i){t.source&&e.drawImage(t.source,0,0,l,r);return}let h=(0,a.coverageAmount)(t);if(h<=0)return void t3(e,i,l,r);let f=Math.max(2,Math.min(16,Math.round(t.posterizeLevels??6))),s=l*r,u=tU(s),m=(tU(s),t$),c=function(t,e,a){let l=4*Math.max(1,e*a/512|0),r=0,o=0;for(let e=0;e<t.length;e+=l)o^=(r=r+3*t[e]+5*t[e+1]+7*t[e+2]|0)+e;return`${e}x${a}:${r}:${o}`}(i,l,r);if(c!==tD){tD=c,tE.fill(0),tR.fill(0);for(let t=0,e=0;t<s;t++,e+=4){let a=i[e],l=i[e+1],r=i[e+2],o=77*a+150*l+29*r>>8;u[t]=o;let n=a-o<0?o-a:a-o,h=l-o<0?o-l:l-o,f=r-o<0?o-r:r-o,s=n>h?n>f?n:f:h>f?h:f;tR[s]++}let t=Math.min(6,Math.max(2,Math.round(Math.min(l,r)/160)));!function(t,e,a,l){if(l<1)return;let r=tF,o=2*l+1;for(let n=0;n<a;n++){let a=n*e,i=0;for(let r=-l;r<=l;r++)i+=t[a+Math.min(e-1,Math.max(0,r))];for(let n=0;n<e;n++){r[a+n]=i/o;let h=Math.min(e-1,Math.max(0,n-l));i+=t[a+Math.min(e-1,Math.max(0,n+l+1))]-t[a+h]}}for(let n=0;n<e;n++){let i=0;for(let t=-l;t<=l;t++)i+=r[Math.min(a-1,Math.max(0,t))*e+n];for(let h=0;h<a;h++){t[h*e+n]=i/o;let f=Math.min(a-1,Math.max(0,h-l));i+=r[Math.min(a-1,Math.max(0,h+l+1))*e+n]-r[f*e+n]}}}(u,l,r,t);for(let t=0;t<s;t++)tE[0|u[t]]++;let e=Math.max(2,Math.round(Math.min(l,r)/200));for(let t=0;t<r;t++){let a=(t-e<0?0:t-e)*l,o=(t+e>=r?r-1:t+e)*l;for(let r=0;r<l;r++){let n=r-e<0?0:r-e,i=r+e>=l?l-1:r+e,h=t*l,f=u[h+i]-u[h+n],s=u[o+r]-u[a+r];m[h+r]=(f<0?-f:f)+(s<0?-s:s)}}}let M=Math.max(1,Math.round(.01*s)),d=0,p=255;for(let t=0,e=0;e<256;e++)if((t+=tE[e])>=M){d=e;break}for(let t=0,e=255;e>=0;e--)if((t+=tE[e])>=M){p=e;break}d=8*Math.floor(d/8),(p=8*Math.ceil(p/8))-d<48&&(p=Math.min(255,(d=Math.max(0,Math.round((p+d)/2-24)))+48));let g=p-d,w=g/(f-1),b=f-1;for(let t=0,e=0;t<256;t++){let a=(e+.5*tE[t])/s;e+=tE[t];let l=Math.min(1,Math.max(0,(t-d)/g));tL[t]=(.6*a+.4*l)*b}tB.fill(0),tG.fill(0);for(let t=0;t<256;t++){if(!tE[t])continue;let e=Math.round(tL[t]);e<0?e=0:e>b&&(e=b),tB[e]+=t*tE[t],tG[e]+=tE[t]}let x=.55*d,y=(p+(255-p)*.45-x)/b;for(let t=0;t<=b;t++){let e=x+t*y;tB[t]=tG[t]?tB[t]/tG[t]*.35+.65*e:e}let A=Math.max(1,Math.round(.02*s)),v=0;for(let t=0,e=255;e>=0;e--)if((t+=tR[e])>=A){v=e;break}let I=(v=Math.max(12,4*Math.ceil(v/4)))/Math.max(2,Math.round(f/2)),S=t.animated&&null!=o,P=S?o/Math.max(300,t.animSpeed||3e3):0,k=Math.min(.5+(f-2)/14*2.6,55/w),T=Math.max(.001,k*w),C=S?Math.min(1,Math.max(0,(t.animIntensity??60)/100)):0,F=.35*k*C,E=S?.65*k*C*Math.sin(P*Math.PI*2):0,R=(0,z.scanDir)(t.animPreset),$=null;if(S){$=new Float32Array(1025);for(let t=0;t<=1024;t++)$[t]=Math.sin(t/1024*Math.PI*4-P*Math.PI*2)*F}let D=1/Math.max(1,l-1),U=1/Math.max(1,r-1),L=null;if(h<1){let t=t2(l*r);for(let e=0,a=0;e<l*r;e++,a+=4)t[e]=Q(i[a],i[a+1],i[a+2])/255;L=t5(l,r,h)}let B=tq(s),G="linear"===R.kind;for(let t=0,e=0;t<r;t++){let a=S?(0,z.scanCoord)(R,0,t*U):0,r=S?(0,z.scanCoord)(R,1,t*U)-a:0;for(let o=0;o<l;o++,e++){let l=0;if(S){let n=m[e]/T,i=n<=.07?0:n>=.38?1:(n-.07)/.31,h=(G?a+o*D*r:(0,z.scanCoord)(R,o*D,t*U))*1024|0;l=(E+$[h<0?0:h>1024?1024:h])*(i*i*(3-2*i))}let n=Math.round(tL[0|u[e]]+l);n<0?n=0:n>b&&(n=b),B[e]=n}}let _=(tq(s),tN);_.set(B);for(let t=1;t<r-1;t++)for(let e=1,a=t*l+1;e<l-1;e++,a++){let t=B[a-1];B[a]!==t&&B[a+1]===t&&B[a-l]===t&&B[a+l]===t&&(_[a]=t)}t_[0]=0;for(let t=1;t<256;t++)t_[t]=Math.round(t/I)*I/t;let O=to.createImageData(l,r),N=O.data;for(let t=0;t<r;t++)for(let e=0;e<l;e++){let a=(t*l+e)*4,r=i[a],o=i[a+1],n=i[a+2],h=77*r+150*o+29*n>>8,f=tB[_[t*l+e]],s=r-h,u=o-h,m=n-h,c=s<0?-s:s,M=u<0?-u:u,d=m<0?-m:m,p=t_[c>M?c>d?c:d:M>d?M:d],g=(77*(s*=p)+150*(u*=p)+29*(m*=p))/256;s-=g,u-=g,m-=g;let w=tt(f+s),b=tt(f+u),x=tt(f+m);if(L){let a=L[t*l+e];w=r+(w-r)*a,b=o+(b-o)*a,x=n+(x-n)*a}N[a]=w,N[a+1]=b,N[a+2]=x,N[a+3]=255}tw(e,O)},"renderRadialBlur",0,function(t,e,a,l,r,n=1){let i=tf(t,a,l);if(!i){t.source&&e.drawImage(t.source,0,0,a,l);return}let h=String(t.rbMode??"zoom"),f=(t.rbAmount??40)/100,s=(t.rbCenterX??50)/100*a,u=(t.rbCenterY??50)/100*l,m=new Uint8ClampedArray(a*l*4),c="spin"===h,{amt:M,p:d}=(0,o.motionClock)(t,r),p=1,g=0;if(M>0){let t=.5-.5*Math.cos(2*Math.PI*d);f*=1+M*(1.1*t*t-.25),p=1-.04*M*t,g=.07*M*Math.sin(2*Math.PI*d)}let w=new Float32Array(14),b=new Float32Array(14),x=new Float32Array(14);for(let t=0;t<14;t++){let e=t/13-.5;if(c){let a=e*f*.6+g;b[t]=Math.cos(a),x[t]=Math.sin(a)}else w[t]=(1-e*f*.5)*p}for(let t=0;t<l;t++)for(let e=0;e<a;e++){let r=e-s,o=t-u,n=0,h=0,f=0;for(let t=0;t<14;t++){let e,m;c?(e=s+r*b[t]-o*x[t],m=u+r*x[t]+o*b[t]):(e=s+r*w[t],m=u+o*w[t]);let M=0|e,d=0|m;M<0?M=0:M>=a&&(M=a-1),d<0?d=0:d>=l&&(d=l-1);let p=d*a+M<<2;n+=i[p],h+=i[p+1],f+=i[p+2]}let M=t*a+e<<2;m[M]=n/14,m[M+1]=h/14,m[M+2]=f/14,m[M+3]=255}t3(e,m,a,l)},"renderRgbSplit",0,function(t,e,l,r,o,n=1){let i=tf(t,l,r);if(!i){t.source&&e.drawImage(t.source,0,0,l,r);return}let h=t.rgbAmount??40,f=(t.rgbAngle??0)*Math.PI/180,s=t.animated&&null!=o,u=s?o/Math.max(300,t.animSpeed||3e3):0,m=(0,a.coverageAmount)(t),c=Math.max(1,h/100*l*.03)*m,M=to.createImageData(l,r),d=M.data,p=(t,e,a)=>{let o=t<0?0:t>=l?l-1:t;return i[((e<0?0:e>=r?r-1:e)*l+o)*4+a]};if(s){let t=.5-.5*Math.cos(u*Math.PI*2),e=3*c*t,a=Math.cos(f),o=Math.sin(f),n=-a*e,h=-o*e,s=a*e,M=o*e,p=.045*t*m,g=Math.cos(p),w=Math.sin(p),b=.5*l,x=.5*r;for(let t=0;t<r;t++)for(let e=0;e<l;e++){let a=(t*l+e)*4;d[a]=eo(i,l,r,e+n,t+h,0),d[a+1]=i[a+1];let o=e-b,f=t-x,u=b+o*g-f*w+s,m=x+o*w+f*g+M;d[a+2]=eo(i,l,r,u,m,2),d[a+3]=255}}else{let e=(t.rgbFalloff??0)/100,a=(t.rgbBalance??50)/50,o=2-a,n=Math.cos(f)*c,h=Math.sin(f)*c,s=.5*l,u=.5*r,m=1/Math.max(1,Math.hypot(s,u));for(let t=0;t<r;t++)for(let r=0;r<l;r++){let f=(t*l+r)*4,c=1;if(e>0){let a=Math.hypot(r-s,t-u)*m;c=1-e+e*a*a}let M=Math.round(n*c*a),g=Math.round(h*c*a),w=Math.round(n*c*o),b=Math.round(h*c*o);d[f]=p(r+M,t+g,0),d[f+1]=i[f+1],d[f+2]=p(r-w,t-b,2),d[f+3]=255}}tw(e,M)},"renderScanline",0,function(t,e,l,r,o,n=1){let i=tf(t,l,r);if(!i){t.source&&e.drawImage(t.source,0,0,l,r);return}let h=Math.max(2,Math.round(t.scanSpacing??4)),f=1-(t.scanDarkness??55)/100*.9,s=(t.scanDrift??15)/100,u=t.animated&&null!=o?o/Math.max(300,t.animSpeed||3e3):0,m=to.createImageData(l,r),c=m.data,M=(0,z.scanDir)(t.animPreset),d=(0,z.scanSign)(M,0,1),p=(0,z.scanSign)(M,1,0),g=t.animated&&null!=o?Math.min(1,Math.max(0,(t.animIntensity??60)/100)):0,w=Math.round(Math.sin(u*Math.PI*2)*h*g)*d,b=Math.max(1,Math.round(t.scanThickness??1)),x=1+(t.scanBloom??0)/100*.6,[y,A,v]=tp(t.scanTint??"#ffffff"),I=y/255,S=A/255,P=v/255;for(let t=0;t<r;t++){let e=((t+w)%h+h)%h<b?f:x,a=Math.round(Math.sin(.08*t+6*u)*s*h*2*g)*p;for(let r=0;r<l;r++){let o=(t*l+r)*4,n=Math.max(0,Math.min(l-1,r+a)),h=(t*l+n)*4;c[o]=tt(i[h]*e*I),c[o+1]=tt(i[o+1]*e*S),c[o+2]=tt(i[(t*l+Math.max(0,Math.min(l-1,r-a)))*4+2]*e*P),c[o+3]=255}}tw(e,m,i,(0,a.coverageAmount)(t))},"renderShatter",0,function(t,e,a,l,r,n=1){let i=tf(t,a,l);if(!i){t.source&&e.drawImage(t.source,0,0,a,l);return}let h=(t.shFocusX??50)/100*a,f=(t.shFocusY??42)/100*l,s=Math.max(0,Math.min(1,(t.shCracks??45)/100)),u=Math.round(8+40*s),m=Math.round(2+10*s),c=(t.shSpread??30)/100*(.03*Math.min(a,l)),M=1+(t.shSeam??45)/100*4,d=Math.max(Math.hypot(h,f),Math.hypot(a-h,f),Math.hypot(h,l-f),Math.hypot(a-h,l-f)),p=d/(m+.5),g=2*Math.PI/u,w=t=>{let e=0x165667b1*t+0x27d4eb2f>>>0;return(e=Math.imul(e^e>>>13,0x4bf19f61)>>>0)/0x100000000},b=(t,e)=>{let a=e<0?-e:e,l=t<0?-t:t,r=(a>l?l:a)/((a>l?a:l)+1e-12),o=r*r,n=((-.0464964749*o+.15931422)*o-.327622764)*o*r+r;return l>a&&(n=1.5707963267948966-n),e<0&&(n=3.141592653589793-n),t<0&&(n=-n),n},x=2*Math.PI,y=2048/x,A=new Float32Array(2048);for(let t=0;t<2048;t++)A[t]=Math.sin(x*t/2048);let v=t=>{let e=t*y%2048;return e<0&&(e+=2048),A[0|e]},{amt:I,p:S}=(0,o.motionClock)(t,r),P=I>0?I*(Math.exp(-(5.5*S))*Math.sin(S*Math.PI*5)*(1-tc(.8,1,S)))/.61:0,k=.035*Math.min(a,l),T=-.25+1.5*S,C=1/.07,F=new Uint8ClampedArray(a*l*4);for(let t=0;t<l;t++)for(let e=0;e<a;e++){let r=t*a+e<<2,o=e-h,n=t-f,s=Math.sqrt(o*o+n*n)||.001,u=b(n,o)+.15*v(.02*s+1.3),m=u/g,x=Math.floor(m),y=m-x,A=s/p+.35*v(3*u),S=Math.floor(A),E=A-S,R=131*x+17*S+1e3,$=(2*w(R)-1)*c,D=(2*w(R+7)-1)*c,U=1;if(0!==P){let a=(x+.5)*g,l=(S+.5)*p,r=Math.cos(a),o=Math.sin(a),n=w(R+29),i=P*k*(.6+.8*n)*(1+.15*S),s=.09*P*(2*w(R+31)-1),u=h+r*l,m=f+o*l,c=e-u,M=t-m,d=Math.cos(s),b=Math.sin(s);$+=u+c*d-M*b-e-r*i,D+=m+c*b+M*d-t-o*i,U=1+.3*P*(n-.5)}let L=e+$,B=t+D;L=L<0?0:L>a-1?a-1:L;let G=(0|(B=B<0?0:B>l-1?l-1:B))*a+(0|L)<<2,_=(.82+.34*w(R+13))*U,O=i[G]*_,N=i[G+1]*_,q=i[G+2]*_,z=Math.min(y,1-y)*g*s,X=Math.min(E,1-E)*p,W=z<X?z:X;if(W<M){let t=W/M;if(t<.4){let e=1-.85*(1-t/.4);O*=e,N*=e,q*=e}else{let e=1+.9*(1-(t-.4)/.6);if(I>0){let t=(s/d-T)*C;e*=1+1.6*I*Math.exp(-t*t)}O*=e,N*=e,q*=e}}F[r]=O,F[r+1]=N,F[r+2]=q,F[r+3]=255}t3(e,F,a,l)},"renderSketch",0,function(e,a,l,r,n,i=1){let h=tf(e,l,r);if(!h){e.source&&a.drawImage(e.source,0,0,l,r);return}let f=Math.max(1,Math.min(10,Math.round(e.skScale??3))),s=Math.max(.5,Math.min(1,(e.skTau??97)/100)),u=Math.max(1,Math.min(60,e.skPhi??15)),m=((e.skThreshold??50)/100-.5)*.2,c=Math.max(0,Math.min(1,(e.skShading??55)/100)),M=l*r,d=Math.max(f+1,Math.round(1.6*f)),{lum:p,b1:g,b2:w}=tu("sketch",`${tm(e,l,r)}|${f}|${d}`,()=>{let t=new Float32Array(M);for(let e=0,a=0;e<M;e++,a+=4)t[e]=(.299*h[a]+.587*h[a+1]+.114*h[a+2])/255;return{lum:t,b1:tX(t,l,r,f),b2:tX(t,l,r,d)}}),{amt:b,p:x}=(0,o.motionClock)(e,n);if(b>0&&"video"!==e.mode){let o=n/(Math.max(300,e.animSpeed||3e3)*X.SKETCH_CYCLES),i=o-Math.floor(o),h=(0,z.scanDir)(e.animPreset),M={b1:g,b2:w,lum:p,w:l,h:r,tau:s,phi:u,eps:m,shading:c,dir:h},x=function e(a,l,r){if(j&&j.key===a)return j.plan;if(r||V||"u"<typeof Worker){let t=(0,X.buildSketchPlan)(l.b1,l.b2,l.lum,l.w,l.h,l.tau,l.phi,l.eps,l.shading,l.dir);return j={key:a,plan:t},t}if(Y&&Y.key===a)return null;if(!W)try{(W=t.r(66070)(Worker)).onmessage=t=>{let{id:e,plan:a}=t.data;if(!Y||Y.id!==e)return;let l=K;j={key:Y.key,plan:{...a,b1:l.b1,b2:l.b2,lum:l.lum}},Y=null,K=null},W.onerror=()=>{V=!0,Y=null,K=null}}catch{return V=!0,e(a,l,!0)}let o=H++;return Y={id:o,key:a},K=l,W.postMessage({id:o,b1:l.b1,b2:l.b2,lum:l.lum,w:l.w,h:l.h,tau:l.tau,phi:l.phi,eps:l.eps,shading:l.shading,dir:l.dir}),null}(`${tm(e,l,r)}|${f}|${d}|${s}|${u}|${m}|${c}|${h.vx},${h.vy}`,M,!(0,J.isLiveFrame)());if(!x)return void(0,X.drawBlankSketch)(a,M,b);let y=Math.min(1,Math.max(0,(i-.02)/.56)),A=Math.min(1,Math.max(0,(i-.58)/.25)),v=1-tc(.9,.99,i),I=y*(1+X.SKETCH_SOFT),S=A*(1+X.SKETCH_SOFT);(0,X.drawSketchFrame)(a,x,b,I,S,v,c);let P=tc(.004,.02,i)*(1-tc(.83,.86,i))*Math.min(1,2*b);if(P>0&&!1!==e.skPen){let t=i<.58?(0,X.penAt)(x,"line",y):(0,X.penAt)(x,"hatch",A);t&&(0,X.stampPen)(a,t.x,t.y,Math.min(l,r),P,t.down&&i<.83)}return}let y=new Uint8ClampedArray(4*M);if(b>0){let t=Math.sqrt(tc(.02,.42,x))*(1-tc(.86,.99,x)),e=1-b*(1-tc(.25,.6,x)*(1-tc(.86,.99,x))),o=1/l,n=1/r;for(let a=0,i=0;a<r;a++){let r=a*n*.4;for(let a=0;a<l;a++,i++){let l=1.35*t-.35*(a*o*.6+r),n=m-.06*b*(1-(l=l<0?0:l>1?1:l)),h=g[i]-s*w[i],f=h>=n?1:1+Math.tanh(u*(h-n));f<0?f=0:f>1&&(f=1);let M=f*(1-c*e*(1-(.2+.8*p[i])))*255,d=i<<2;y[d]=M,y[d+1]=M,y[d+2]=M,y[d+3]=255}}t3(a,y,l,r);return}for(let t=0,e=0;t<M;t++,e+=4){let a=g[t]-s*w[t],l=a>=m?1:1+Math.tanh(u*(a-m));l<0?l=0:l>1&&(l=1);let r=l*(1-c*(1-(.2+.8*p[t])))*255;y[e]=r,y[e+1]=r,y[e+2]=r,y[e+3]=255}t3(a,y,l,r)},"renderStainedGlass",0,function(t,e,a,l,r,n=1){let i=tf(t,a,l);if(!i){t.source&&e.drawImage(t.source,0,0,a,l);return}let h=Math.max(8,Math.min(80,Math.round(t.sgCells??26))),f=Math.max(1,Math.min(6,Math.round(t.sgLead??2))),s=1+(t.sgSaturation??60)/100*1.2,u=(t.sgGlow??40)/100,m=Math.max(0,Math.min(1,(t.sgJitter??70)/100)),c=String(t.sgPattern??"shards"),M=String(t.sgColorMode??"source"),d=t.sgPalette,p=a*l,{idMap:g,aR:w,aG:b,aB:x,mask:y,cxA:A,cyA:v}=tu("stainedglass",`${tm(t,a,l)}|${h}|${f}|${m}|${c}|${M}|${d??""}`,()=>(function(t,e,a,l,r,o,n,i,h,f){let s=t=>{let e=43758.5453*Math.sin(127.1*t);return e-Math.floor(e)},u=new Int32Array(l),m=0;if("rose"===i){let t=e/2,l=a/2,o=2*Math.PI,n=Math.hypot(e,a)/2,i=Math.max(3,Math.round(n/r)),h=n/i,f=Math.max(8,Math.min(64,Math.round(Math.PI*n/r)));for(let r=0;r<a;r++)for(let a=0;a<e;a++){let n=a-t,s=r-l,c=Math.sqrt(n*n+s*s),M=Math.atan2(s,n);M<0&&(M+=o);let d=Math.min(i-1,c/h|0),p=(M/o*f+(1&d?.5:0)|0)%f,g=d*f+p;u[r*e+a]=g,g>m&&(m=g)}}else if("lattice"===i){let t=Math.ceil(e/r);for(let l=0;l<a;l++){let a=l/r|0;for(let o=0;o<e;o++){let n=a*t+(o/r|0);u[l*e+o]=n,n>m&&(m=n)}}}else if("diamond"===i){let t=.86*r,l=Math.ceil((e+a)/t)+2;for(let r=0;r<a;r++)for(let o=0;o<e;o++){let n=(o+r)/t|0,i=((o-r+a)/t|0)*l+n;u[r*e+o]=i,i>m&&(m=i)}}else if("hexagon"===i){let t=.62*r,l=Math.ceil(a/t)+6,o=Math.ceil(e/t)+l+8,n=l+4,i=Math.sqrt(3);for(let l=0;l<a;l++)for(let a=0;a<e;a++){let r=(i/3*a-l/3)/t,h=2/3*l/t,f=-r-h,s=Math.round(r),c=Math.round(f),M=Math.round(h),d=Math.abs(s-r),p=Math.abs(c-f),g=Math.abs(M-h);d>p&&d>g?s=-c-M:p>g&&(M=-s-c);let w=(M+n)*o+(s+n);u[l*e+a]=w,w>m&&(m=w)}}else if("triangle"===i){let t=Math.ceil(e/r);for(let l=0;l<a;l++)for(let a=0;a<e;a++){let o=a/r|0,n=l/r|0,i=(a-o*r)/r,h=(l-n*r)/r,f=(o+n&1)==1?i+h<1?0:1:i<h?0:1,s=(n*t+o)*2+f;u[l*e+a]=s,s>m&&(m=s)}}else if("fan"===i){let t=.5*r,l=.86*r,o=l*l,n=Math.ceil(e/r)+6;for(let l=0;l<a;l++){let a=l/t|0;for(let i=0;i<e;i++){let h=-1,f=-1e9,s=1e12,c=0;for(let e=a-1;e<=a+1;e++){let a=1&e?.5*r:0,u=e*t,m=Math.round((i-a)/r);for(let t=m-1;t<=m+1;t++){let m=i-(t*r+a),M=l-u,d=m*m+M*M,p=(e+2)*n+(t+2);d<=o&&u>f&&(f=u,h=p),d<s&&(s=d,c=p)}}let M=h>=0?h:c;u[l*e+i]=M,M>m&&(m=M)}}}else if("chevron"===i){let t=Math.ceil((e+r)/r)+4;for(let l=0;l<a;l++){let a=l/r|0,o=(1&a?-1:1)*(l-a*r)+r;for(let n=0;n<e;n++){let i=a*t+((n+o)/r|0);u[l*e+n]=i,i>m&&(m=i)}}}else{let t=Math.ceil(e/r)+2,l=Math.ceil(a/r)+2,o=t*l,i=new Float32Array(o),h=new Float32Array(o);for(let e=0;e<l;e++)for(let a=0;a<t;a++){let l=e*t+a;i[l]=(a-1+.5+(s(2*l)-.5)*n)*r,h[l]=(e-1+.5+(s(2*l+1)-.5)*n)*r}for(let o=0;o<a;o++){let a=(o/r|0)+1;for(let n=0;n<e;n++){let f=(n/r|0)+1,s=1e12,c=a*t+f;for(let e=-1;e<=1;e++){let r=a+e;if(!(r<0)&&!(r>=l))for(let e=-1;e<=1;e++){let a=f+e;if(a<0||a>=t)continue;let l=r*t+a,u=n-i[l],m=o-h[l],M=u*u+m*m;M<s&&(s=M,c=l)}}u[o*e+n]=c,c>m&&(m=c)}}}let c=m+1,M=new Float64Array(c),d=new Float64Array(c),p=new Float64Array(c),g=new Float64Array(c),w=new Float64Array(c),b=new Float64Array(c);for(let a=0,r=0;a<l;a++,r+=4){let l=u[a];M[l]+=t[r],d[l]+=t[r+1],p[l]+=t[r+2],g[l]++,w[l]+=a%e,b[l]+=a/e|0}for(let t=0;t<c;t++)g[t]&&(M[t]/=g[t],d[t]/=g[t],p[t]/=g[t],w[t]/=g[t]*e,b[t]/=g[t]*a);if("palette"===h){let t=function(t,e){let a=e;if(t)try{let e=JSON.parse(t);Array.isArray(e)&&e.length>=2&&(a=e)}catch{}let l=a.map(t=>({p:Math.max(0,Math.min(1,Number(t.p))),rgb:tH(String(t.c))})).sort((t,e)=>t.p-e.p),r=[];for(let t=0;t<64;t++){let e=t/63,a=l[0],o=l[l.length-1];for(let t=0;t<l.length-1;t++)if(e>=l[t].p&&e<=l[t+1].p){a=l[t],o=l[t+1];break}let n=o.p-a.p||1,i=Math.max(0,Math.min(1,(e-a.p)/n));r.push([a.rgb[0]+(o.rgb[0]-a.rgb[0])*i,a.rgb[1]+(o.rgb[1]-a.rgb[1])*i,a.rgb[2]+(o.rgb[2]-a.rgb[2])*i])}return r}(f,tY);for(let e=0;e<c;e++){if(!g[e])continue;let a=t[Math.max(0,Math.min(63,Math.round(63*((.299*M[e]+.587*d[e]+.114*p[e])/255))))];M[e]=a[0],d[e]=a[1],p[e]=a[2]}}let x=new Uint8Array(l);for(let t=0;t<a;t++)for(let l=0;l<e;l++){let r=t*e+l;(l>0&&u[r-1]!==u[r]||l<e-1&&u[r+1]!==u[r]||t>0&&u[r-e]!==u[r]||t<a-1&&u[r+e]!==u[r])&&(x[r]=1)}if(o>1){let t=new Uint8Array(x),l=o-1;for(let r=0;r<a;r++)for(let o=0;o<e;o++)if(x[r*e+o])for(let n=-l;n<=l;n++){let i=r+n;if(!(i<0)&&!(i>=a))for(let a=-l;a<=l;a++){let l=o+a;l<0||l>=e||(t[i*e+l]=1)}}x.set(t)}return{idMap:u,aR:M,aG:d,aB:p,mask:x,cxA:w,cyA:b}})(i,a,l,p,h,f,m,c,M,d)),{amt:I,p:S}=(0,o.motionClock)(t,r),P=null;if(I>0){P=new Float32Array(w.length);let t=-.25+1.65*S;for(let e=0;e<P.length;e++){let a=(.8*A[e]+.35*v[e]-t)*10;P[e]=I*Math.exp(-a*a)}}let k=new Uint8ClampedArray(4*p),T=1+.35*u;for(let t=0;t<p;t++){let e=g[t],a=w[e],l=b[e],r=x[e],o=.299*a+.587*l+.114*r;a=o+(a-o)*s,l=o+(l-o)*s,r=o+(r-o)*s;let n=t<<2;if(P){let t=P[e],o=T*(1+.6*t);k[n]=a*o+40*t,k[n+1]=l*o+20*t,k[n+2]=r*o*(1-.12*t),k[n+3]=255}else k[n]=a*T,k[n+1]=l*T,k[n+2]=r*T,k[n+3]=255}for(let t=0;t<p;t++)if(y[t]){let e=t<<2;k[e]=12,k[e+1]=10,k[e+2]=14}t3(e,k,a,l)},"renderThermal",0,function(t,e,l,r,o,n=1){let i=tf(t,l,r);if(!i){t.source&&e.drawImage(t.source,0,0,l,r);return}let h=function(t){let e=t6.get(t);if(e)return e;let a=t4[t]||t4.rainbow;e=new Uint8Array(768);for(let t=0;t<256;t++){let l=t/255,r=0;for(;r<a.length-2&&l>a[r+1][0];)r++;let[o,n]=a[r],[i,h]=a[Math.min(a.length-1,r+1)],f=i>o?(l-o)/(i-o):0,[s,u,m]=tp(n),[c,M,d]=tp(h);e[3*t]=tt(s+(c-s)*f),e[3*t+1]=tt(u+(M-u)*f),e[3*t+2]=tt(m+(d-m)*f)}return t6.set(t,e),e}(t.thermalPalette??"rainbow"),f=t.thermalSensitivity??50,s=(0,a.coverageAmount)(t);if(s<=0){let t=to.createImageData(l,r);t.data.set(i),tw(e,t);return}let u=Math.exp((.5-f/100)*1.4),m=Math.round((t.thermalBleed??35)/100*l*.02),c=(t.thermalNoise??20)/100*.18,M=Math.max(1,Math.round(1+30*Math.pow((t.thermalScale??0)/100,1.8)*(l/900))),d=t.animated&&null!=o?Math.floor(.012*o):0,p=t.animated&&null!=o?o/Math.max(300,t.animSpeed||3e3):0,g=l*r;(!t8||t8.length<g)&&(t8=new Float32Array(g),t9=new Float32Array(g),t7=new Float32Array(g));let w=t8;for(let t=0,e=0;t<g;t++,e+=4)w[t]=Q(i[e],i[e+1],i[e+2])/255;er(w,t9,l,r,m);let b=!!p,x=-.19+1.38*(.5-.5*Math.cos((p-Math.floor(p))*Math.PI*2)),y=x+.19,A=null,v=0;if(M>1){let t=(v=Math.ceil(l/M))*Math.ceil(r/M);!ea||ea.length<t?(ea=new Float32Array(t),el=new Float32Array(t)):(ea.fill(0,0,t),el.fill(0,0,t)),A=ea;let e=el;for(let t=0;t<r;t++){let a=t/M|0;for(let r=0;r<l;r++){let o=a*v+(r/M|0);A[o]+=w[t*l+r],e[o]++}}for(let a=0;a<t;a++)e[a]&&(A[a]/=e[a])}let I=t7,S=1.05,P=0,k=Math.max(1,g/2048|0);for(let t=0;t<g;t+=k)P=31*P+4096*w[t]|0;let T=`${l}x${r}|${m}|${s}|${P}`;if(s<1&&T===et)S=ee;else if(s<1){I.set(w.subarray(0,g)),er(I,t9,l,r,Math.max(1,Math.round(.25*Math.min(l,r))));let t=1/0,e=-1/0;for(let a=0;a<g;a++){let l=w[a]+.22*I[a];I[a]=l,l<t&&(t=l),l>e&&(e=l)}let a=e>t?1/(e-t):0,o=new Uint32Array(1024);for(let e=0;e<g;e++){let l=(I[e]-t)*a;I[e]=l;let r=1024*l|0;r>=1024&&(r=1023),o[r]++}let n=s*g,i=t=>{let e=0;for(let a=0;a<1024;a++){let l=o[a];if(!l)continue;let r=((a+.5)/1024-t+.05)*20;e+=l*(r=r<0?0:r>1?1:r)*r*(3-2*r)}return e},h=-.05,f=1.05;for(let t=0;t<24;t++){let t=(h+f)*.5;i(t)>n?h=t:f=t}S=(h+f)*.5,et=T,ee=S}let C=to.createImageData(l,r),F=C.data,E=Math.max(0,Math.min(1,(t.thermalSolarize??0)/100));for(let t=0;t<r;t++){let e=M>1?t/M|0:0;for(let a=0;a<l;a++){let r=(t*l+a)*4,o=null!==A?A[e*v+(a/M|0)]:w[t*l+a];if(o=Math.pow(o=o<0?0:o>1?1:o,u),c){let e=43758.5453*Math.sin(12.9898*a+78.233*t+43.7*d);e-=Math.floor(e),o+=(e-.5)*c}if(E>0){let t=o>.5?1-o:o;o+=(t-o)*E}let n=(o<0?0:o>1?255:255*o|0)*3,f=h[n],m=h[n+1],p=h[n+2];if(b){let t=Math.abs(o-x)-.19;if(t>0){let e=t/.05;e>1&&(e=1),e=e*e*(3-2*e);let a=26+118*o*1.02;f+=(a-f)*e,m+=(a-m)*e,p+=(a-p)*e}let e=Math.abs(o-y);if(e<.022){let t=1-e/.022,a=t*t*235;f+=a/255*(255-f),m+=a/255*(250-m),p+=a/255*(228-p)}}if(s<1){let e=(I[t*l+a]-S+.05)*20;e=(e=e<0?0:e>1?1:e)*e*(3-2*e),f=i[r]+(f-i[r])*e,m=i[r+1]+(m-i[r+1])*e,p=i[r+2]+(p-i[r+2])*e}F[r]=f,F[r+1]=m,F[r+2]=p,F[r+3]=255}}tw(e,C)},"renderThinFilm",0,function(t,e,a,l,r,n=1){let i=tf(t,a,l);if(!i){t.source&&e.drawImage(t.source,0,0,a,l);return}let h=(t.tfThickness??40)/100,f=.5+(t.tfBands??45)/100*5.5,s=(t.tfSwirl??55)/100,u=(t.tfSheen??80)/100,m=(t.tfHue??0)/360,c=t=>{let e=43758.5453*Math.sin(127.1*t);return e-Math.floor(e)},M=(t,e)=>{let a=Math.floor(t),l=Math.floor(e),r=t-a,o=e-l,n=r*r*(3-2*r),i=o*o*(3-2*o),h=c(a+57.7*l),f=c(a+1+57.7*l),s=c(a+(l+1)*57.7);return h+(f-h)*n+(s-h)*i+(h-f-s+c(a+1+(l+1)*57.7))*n*i},d=(t,e)=>{let a=0,l=.5,r=1;for(let o=0;o<3;o++)a+=l*M(t*r,e*r),l*=.5,r*=2.03;return a},p=2*Math.PI,g=3.5/Math.min(a,l),{amt:w,p:b}=(0,o.motionClock)(t,r),x=.9*w,y=x*(1+Math.cos(p*b)),A=x*(1+Math.sin(p*b)),v=.6*x*(1+Math.sin(p*b)),I=.6*x*(1+Math.cos(p*b)),S=.22*w*Math.sin(p*b),P=Math.ceil(20*(Math.max(a*g+3.6,a*g*.6+1.7)+.6+2*x))+2,k=Math.ceil(20*(Math.max(l*g+3.6,l*g*.6+9.2)+.6+2*x))+2,T=new Float32Array(P*k);for(let t=0;t<k;t++){let e=t/20;for(let a=0;a<P;a++)T[t*P+a]=d(a/20,e)}let C=(t,e)=>{let a=20*t,l=20*e;a<0?a=0:a>P-1.001&&(a=P-1.001),l<0?l=0:l>k-1.001&&(l=k-1.001);let r=0|a,o=0|l,n=a-r,i=l-o,h=o*P+r,f=T[h],s=T[h+1],u=T[h+P];return f+(s-f)*n+(u-f)*i+(f-s-u+T[h+P+1])*n*i},F=new Float32Array(3072);for(let t=0;t<3072;t++)F[t]=.5+.5*Math.cos(p*t/3072);let E=new Uint8ClampedArray(a*l*4);for(let t=0;t<l;t++)for(let e=0;e<a;e++){let l=t*a+e<<2,r=i[l],o=i[l+1],n=i[l+2],c=(.299*r+.587*o+.114*n)/255,M=e*g,d=t*g,p=C(.6*M+1.7+v,.6*d+9.2+I),w=C(M+2.4*s*p+y,d+2.4*s*p+A),b=(h+.55*c+s*(w-.5)*1.3+S)*f+m,x=(b-Math.floor(b))*3072|0;x<0?x=0:x>=3072&&(x=3071);let P=(.32+.68*c)*255,k=F[x]*P,T=F[(x+1024)%3072]*P,R=F[(x+2048)%3072]*P;E[l]=r+(k-r)*u,E[l+1]=o+(T-o)*u,E[l+2]=n+(R-n)*u,E[l+3]=255}t3(e,E,a,l)},"renderTiltShift",0,function(t,e,a,l,r,n=1){let i=tf(t,a,l);if(!i){t.source&&e.drawImage(t.source,0,0,a,l);return}let h=(t.tsFocus??50)/100*l,f=Math.max(2,(t.tsWidth??28)/100*l)/2,s=Math.max(1,Math.min(48,Math.round((t.tsBlur??45)/100*48))),u=(t.tsAngle??0)*Math.PI/180,m=Math.max(0,Math.min(2,(t.tsSat??145)/100)),{amt:c,p:M}=(0,o.motionClock)(t,r);c>0&&(h+=.2*c*l*Math.sin(2*Math.PI*M),u+=.1*c*Math.sin(2*Math.PI*M+1.1));let d=Math.sin(u),p=Math.cos(u),g=a/2,w=a*l,{r0:b,g0:x,b0:y,r1h:A,g1h:v,b1h:I,r2h:S,g2h:P,b2h:k,hw:T,hh:C}=tu("tiltshift",`${tm(t,a,l)}|${s}`,()=>(function(t,e,a,l,r){let o=new Float32Array(l),n=new Float32Array(l),i=new Float32Array(l);for(let e=0,a=0;e<l;e++,a+=4)o[e]=t[a],n[e]=t[a+1],i[e]=t[a+2];let h=Math.max(1,r>>1),f=e+1>>1,s=a+1>>1,u=f*s,m=new Float32Array(u),c=new Float32Array(u),M=new Float32Array(u);for(let t=0;t<s;t++){let l=t<<1,r=l+1<a?l+1:a-1,h=l*e,s=r*e,u=t*f;for(let t=0;t<f;t++){let a=t<<1,l=a+1<e?a+1:e-1,r=u+t;m[r]=(o[h+a]+o[h+l]+o[s+a]+o[s+l])*.25,c[r]=(n[h+a]+n[h+l]+n[s+a]+n[s+l])*.25,M[r]=(i[h+a]+i[h+l]+i[s+a]+i[s+l])*.25}}let d=Math.max(1,h>>1),p=Math.max(1,r>>1),g=tX(m,f,s,d),w=tX(c,f,s,d),b=tX(M,f,s,d),x=tX(m,f,s,p);return{r0:o,g0:n,b0:i,r1h:g,g1h:w,b1h:b,r2h:x,g2h:tX(c,f,s,p),b2h:tX(M,f,s,p),hw:f,hh:s}})(i,a,l,w,s)),F=.42*l,E=new Uint8ClampedArray(4*w),R=T-1,$=C-1;for(let t=0;t<l;t++){let e=.5*t-.25;e<0?e=0:e>$&&(e=$);let l=0|e,r=l<$?l+1:l,o=e-l,n=l*T,i=r*T;for(let e=0;e<a;e++){let l,r,s,u=t*a+e,c=Math.abs((e-g)*d+(t-h)*p),M=Math.min(1,Math.max(0,c-f)/F);M*=M;let w=.5*e-.25;w<0?w=0:w>R&&(w=R);let T=0|w,C=T<R?T+1:T,$=w-T,D=(1-$)*(1-o),U=$*(1-o),L=(1-$)*o,B=$*o,G=n+T,_=n+C,O=i+T,N=i+C,q=A[G]*D+A[_]*U+A[O]*L+A[N]*B,z=v[G]*D+v[_]*U+v[O]*L+v[N]*B,X=I[G]*D+I[_]*U+I[O]*L+I[N]*B;if(M<.5){let t=2*M;l=b[u]+(q-b[u])*t,r=x[u]+(z-x[u])*t,s=y[u]+(X-y[u])*t}else{let t=(M-.5)*2,e=S[G]*D+S[_]*U+S[O]*L+S[N]*B,a=P[G]*D+P[_]*U+P[O]*L+P[N]*B,o=k[G]*D+k[_]*U+k[O]*L+k[N]*B;l=q+(e-q)*t,r=z+(a-z)*t,s=X+(o-X)*t}let W=.299*l+.587*r+.114*s;l=W+(l-W)*m,r=W+(r-W)*m,s=W+(s-W)*m;let V=u<<2;E[V]=l,E[V+1]=r,E[V+2]=s,E[V+3]=255}}t3(e,E,a,l)},"renderTruchet",0,function(t,e,a,l,r,n=1){let i=tf(t,a,l);if(!i){t.source&&e.drawImage(t.source,0,0,a,l);return}let h=Math.max(8,Math.round(Math.min(a,l)/40*(1+(t.trTile??45)/100*6))),f=String(t.trStyle??"arcs"),s=.5+(t.trWeight??30)/100*(.45*h),u=Math.max(0,Math.min(1,(t.trTone??70)/100)),m=String(t.trColor??"mono"),c=t=>{let e=43758.5453*Math.sin(127.1*t);return e-Math.floor(e)},M="ink"===m,d=M?[244,240,230]:[11,11,11],p=M?[22,19,15]:[244,244,244],g=(t,e)=>{let r=t<0?0:t>a-1?a-1:0|t,o=((e<0?0:e>l-1?l-1:0|e)*a+r)*4;return[i[o],i[o+1],i[o+2]]},{amt:w,p:b}=(0,o.motionClock)(t,r),x="triangle"===f?4:2,y=Math.hypot(a/2,l/2)||1,A=(t,e,r,o,n)=>{let i;if(w<=0||tM(7919*t+104729*e+17)>=w)return 0;let h=b-Math.hypot(o+r/2-a/2,n+r/2-l/2)/y*.45,f=Math.floor(h=(h-Math.floor(h))*x),s=Math.min(1,(h-f)/.42);return Math.PI/2*(f+(1+2.6*(i=s-1)*i*i+1.6*i*i))};e.save(),e.fillStyle=`rgb(${d[0]},${d[1]},${d[2]})`,e.fillRect(0,0,a,l),e.lineCap="round";for(let t=0;t<l;t+=h)for(let l=0;l<a;l+=h){let a,r=A(l/h|0,t/h|0,h,l,t);r&&(e.save(),e.translate(l+h/2,t+h/2),e.rotate(r),e.translate(-(l+h/2),-(t+h/2)));let o=g(l+h/2,t+h/2),n=g(l+.25*h,t+.25*h),i=g(l+.75*h,t+.25*h),M=g(l+.25*h,t+.75*h),w=g(l+.75*h,t+.75*h),b=(o[0]+n[0]+i[0]+M[0]+w[0])/5,x=(o[1]+n[1]+i[1]+M[1]+w[1])/5,y=(o[2]+n[2]+i[2]+M[2]+w[2])/5,v=1-(.299*b+.587*x+.114*y)/255,I=c((l/h|0)+57.7*(t/h|0));if("source"===m)a=`rgb(${0|b},${0|x},${0|y})`;else{let t=u*(1-v);a=`rgb(${p[0]+(d[0]-p[0])*t|0},${p[1]+(d[1]-p[1])*t|0},${p[2]+(d[2]-p[2])*t|0})`}let S=Math.max(.4,s*(1+u*(2*v-1)));if("triangle"===f)e.beginPath(),I<.5?(e.moveTo(l,t),e.lineTo(l+h,t)):(e.moveTo(l+h,t),e.lineTo(l+h,t+h)),e.lineTo(l,t+h),e.closePath(),e.fillStyle=a,e.fill();else if("diagonal"===f)e.strokeStyle=a,e.lineWidth=S,e.beginPath(),I<.5?(e.moveTo(l,t),e.lineTo(l+h,t+h)):(e.moveTo(l+h,t),e.lineTo(l,t+h)),e.stroke();else{e.strokeStyle=a,e.lineWidth=S;let r=h/2;I<.5?(e.beginPath(),e.arc(l,t,r,0,Math.PI/2),e.stroke(),e.beginPath(),e.arc(l+h,t+h,r,Math.PI,1.5*Math.PI)):(e.beginPath(),e.arc(l+h,t,r,Math.PI/2,Math.PI),e.stroke(),e.beginPath(),e.arc(l,t+h,r,1.5*Math.PI,2*Math.PI)),e.stroke()}r&&e.restore()}e.restore()},"renderWarhol",0,function(t,e,a,l,r,n=1){let i=tf(t,a,l);if(!i){t.source&&e.drawImage(t.source,0,0,a,l);return}let h=Math.max(2,Math.min(6,Math.round(t.whGrid??2))),f=Math.max(2,Math.min(5,Math.round(t.whLevels??4))),s=1+(t.whContrast??40)/100*2.2,u=tj[String(t.whPalette??"pop")]??tj.pop,m=a/h,c=l/h,M=Math.round((t.whGap??6)/100*(.12*Math.min(m,c))),d=t=>{let e=43758.5453*Math.sin(127.1*t);return e-Math.floor(e)},p=u.length,g=Math.max(1,Math.floor(p/4)),w=[];for(let t=0;t<h*h;t++){let e=Math.floor(d(t+1)*p),a=[u[e],u[(e+g)%p],u[(e+2*g)%p],u[(e+3*g)%p]];a.sort((t,e)=>.299*t[0]+.587*t[1]+.114*t[2]-(.299*e[0]+.587*e[1]+.114*e[2])),w.push(a)}let{amt:b,p:x}=(0,o.motionClock)(t,r),y=h*h,A=new Int32Array(y),v=new Int32Array(y),I=new Float32Array(y).fill(-1);for(let t=0;t<y;t++)A[t]=t,v[t]=t;if(b>0)for(let t=0;t<y;t++){if(tM(t+77)>=b)continue;let e=4*x-((t/h|0)+t%h)*.12,a=Math.floor(e=(e%4+4)%4),l=e-a;A[t]=(t+a)%y,v[t]=(t+(a+4-1)%4)%y,l<.35?I[t]=tc(0,.35,l)*c:v[t]=A[t]}let S=Math.max(1.5,.012*c),P=new Uint8ClampedArray(a*l*4);for(let t=0;t<l;t++)for(let e=0;e<a;e++){let r=t*a+e<<2,o=Math.min(h-1,e/m|0),n=Math.min(h-1,t/c|0),u=e-o*m,d=t-n*c;if(M>0&&(u<M||d<M||u>m-M||d>c-M)){P[r]=248,P[r+1]=248,P[r+2]=248,P[r+3]=255;continue}let p=Math.min(a-1,u/m*a|0),g=Math.min(l-1,d/c*l|0)*a+p<<2,b=((.299*i[g]+.587*i[g+1]+.114*i[g+2])/255-.5)*s+.5,x=Math.min(f-1,(b=b<0?0:b>1?1:b)*f|0),y=n*h+o,k=I[y],T=w[k<0||d<k?A[y]:v[y]][Math.round(x/(f-1)*3)];if(k>=0&&Math.abs(d-k)<S){P[r]=T[0]+(255-T[0])*.7,P[r+1]=T[1]+(255-T[1])*.7,P[r+2]=T[2]+(255-T[2])*.7,P[r+3]=255;continue}P[r]=T[0],P[r+1]=T[1],P[r+2]=T[2],P[r+3]=255}t3(e,P,a,l)},"renderWatercolor",0,function(t,e,a,l,r,n=1){let i=tf(t,a,l);if(!i){t.source&&e.drawImage(t.source,0,0,a,l);return}let h=Math.max(0,Math.min(1,(t.wcWash??45)/100)),f=(t.wcWobble??40)/100*9,s=(t.wcEdge??55)/100,u=(t.wcGrain??30)/100*.4,m=.5+(t.wcPigment??60)/100,c=a*l,M=Math.max(1,2+Math.round(6*h)),{bR:d,bG:p,bB:g,edge:w}=tu("watercolor",`${tm(t,a,l)}|${M}`,()=>{let t=new Float32Array(c),e=new Float32Array(c),r=new Float32Array(c);for(let a=0,l=0;a<c;a++,l+=4)t[a]=i[l],e[a]=i[l+1],r[a]=i[l+2];let o=tX(t,a,l,M),n=tX(e,a,l,M),h=tX(r,a,l,M),f=new Float32Array(c);for(let t=0;t<c;t++)f[t]=.299*o[t]+.587*n[t]+.114*h[t];let s=new Float32Array(c);for(let t=1;t<l-1;t++)for(let e=1;e<a-1;e++){let l=t*a+e,r=f[l+1]-f[l-1],o=f[l+a]-f[l-a];s[l]=Math.min(1,Math.sqrt(r*r+o*o)/90)}return{bR:o,bG:n,bB:h,edge:s}}),{amt:b,p:x}=(0,o.motionClock)(t,r),y=2*Math.PI*x,A=2*y,v=1-b,I=b>0?f*(1+.35*b*(.5-.5*Math.cos(y))):f,S=b>0?s*(1+.35*b*Math.sin(y)):s,P=new Float32Array(l),k=new Float32Array(l),T=new Float32Array(l),C=new Float32Array(l),F=new Float32Array(l);for(let t=0;t<l;t++){let e=.031*t,a=.013*t,l=.07*t+1.3;P[t]=v*Math.sin(e)+b*Math.sin(e+y),k[t]=v*Math.cos(e)+b*Math.cos(e+y),T[t]=.5*(v*Math.sin(l)+b*Math.sin(l+A)),C[t]=v*Math.cos(a)+b*Math.cos(a-y),F[t]=v*Math.sin(a)+b*Math.sin(a-y)}let E=new Float32Array(a),R=new Float32Array(a),$=new Float32Array(a),D=new Float32Array(a),U=new Float32Array(a);for(let t=0;t<a;t++){E[t]=Math.cos(.011*t),R[t]=Math.sin(.011*t),$[t]=Math.cos(.029*t),D[t]=Math.sin(.029*t);let e=.05*t+2.1;U[t]=.5*(v*Math.sin(e)+b*Math.sin(e+A))}let L=new Uint8ClampedArray(4*c);for(let t=0;t<l;t++){let e=P[t],r=k[t],o=T[t],n=C[t],i=F[t];for(let h=0;h<a;h++){let f=I*(e*E[h]+r*R[h]+o),s=I*($[h]*n-D[h]*i+U[h]),c=h+f;c<0?c=0:c>a-1&&(c=a-1);let M=t+s;M<0?M=0:M>l-1&&(M=l-1);let b=(0|M)*a+(0|c),x=d[b],y=p[b],A=g[b],v=1-w[b]*S;x*=v,y*=v,A*=v;let P=0x165667b1*h+0x27d4eb2f*t>>>0,k=1-(P=Math.imul(P^P>>>13,0x4bf19f61)>>>0)/0x100000000*u,T=.299*(x*=k)+.587*(y*=k)+.114*(A*=k);x=T+(x-T)*m,y=T+(y-T)*m,A=T+(A-T)*m;let C=t*a+h<<2;L[C]=x,L[C+1]=y,L[C+2]=A,L[C+3]=255}}t3(e,L,a,l)},"sgDefaultPaletteStops",0,function(){return tY.map(t=>({...t}))}],79665)}],
[[44172], e=>{"use strict";var t=e.i(88884),a=e.i(69160),o=e.i(97219),r=e.i(24092),i=e.i(65443);let n=`#version 300 es
layout(location=0) in vec2 aPos;
out vec2 vUV;
void main() {
  vUV = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`,s=`#version 300 es
precision highp float;
in vec2 vUV;
out vec4 outColor;

uniform sampler2D uSrc;
uniform vec2  uRes;
uniform float uCellPx;    // screen ruling: cell pitch, px
uniform float uTexture;   // screen pattern id (0 = size-varying dots, >0 = threshold texture)
uniform float uShape;     // dot shape id (see formAlpha)
uniform float uAngle;     // screen angle, radians
uniform float uGamma;     // tone gamma (from htContrast)
uniform float uDensity;   // master dot-size multiplier (from coverage)
uniform float uSpread;    // 0..1 dot gain
uniform float uTime;      // animation clock (0 when static)
uniform float uAnim;      // ANIMATION DEPTH 0..1 (Animation Intensity) — the
                          // amplitude of the dot-gain ripple, 0 = no ripple
uniform float uSharp;     // 0..1 edge hardness
uniform float uIsColor;   // 1 = ink from source colour, 0 = mono ink
uniform vec3  uInk;       // mono ink colour
uniform vec3  uPaper;     // paper colour
uniform float uContrast;  // global tone pipeline contrast factor
uniform float uBright;    // global brightness, -1..1
uniform float uInvert;    // 0/1
${a.COV_GLSL}


const float TAU = 6.28318530718;
const vec3 LUMA = vec3(0.299, 0.587, 0.114);

// Tone pipeline (same order as the other replacement engines), then invert.
vec3 srcAt(vec2 uv) {
  vec3 c = texture(uSrc, clamp(uv, 0.0, 1.0)).rgb;
  c = (c - 0.501961) * uContrast + 0.501961 + uBright;
  c = clamp(c, 0.0, 1.0);
  if (uInvert > 0.5) c = 1.0 - c;
  return c;
}

// Cell average: 5 taps so a big cell doesn't hinge on one texel.
vec3 cellColor(vec2 cc) {
  vec2 o = vec2(uCellPx * 0.25) / uRes;
  vec2 uv = cc / uRes;
  vec3 c = srcAt(uv) * 0.4;
  c += srcAt(uv + o) * 0.15;
  c += srcAt(uv - o) * 0.15;
  c += srcAt(uv + vec2(o.x, -o.y)) * 0.15;
  c += srcAt(uv + vec2(-o.x, o.y)) * 0.15;
  return c;
}

// ── Dot SDFs, unit space (dot radius = 1). Negative inside. ──
// ids: 0 circle 1 ellipse 2 square 3 diamond 4 triangle 5 ring 6 plus 7 xmark
//      8 hexagon 9 star5 10 sparkle4 11 heart 12 petal 13 dash

float sdBox(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

float sdTriangle(vec2 p) {
  const float k = 1.7320508;
  p.x = abs(p.x) - 1.0;
  p.y = p.y + 1.0 / k;
  if (p.x + k * p.y > 0.0) p = vec2(p.x - k * p.y, -k * p.x - p.y) * 0.5;
  p.x -= clamp(p.x, -2.0, 0.0);
  return -length(p) * sign(p.y);
}

float sdNgon(vec2 p, float n) {            // regular n-gon, apothem = 1
  float a = atan(p.x, p.y);
  float r = TAU / n;
  return cos(floor(0.5 + a / r) * r - a) * length(p) - 1.0;
}

float sdStar(vec2 p, float n, float m) {   // polar star, outer radius = 1
  float an = 3.14159265 / n;
  float en = 3.14159265 / m;
  vec2 acs = vec2(cos(an), sin(an));
  vec2 ecs = vec2(cos(en), sin(en));
  float bn = mod(atan(p.x, p.y), 2.0 * an) - an;
  p = length(p) * vec2(cos(bn), abs(sin(bn)));
  p -= acs;
  p += ecs * clamp(-dot(p, ecs), 0.0, acs.y / ecs.y);
  return length(p) * sign(p.x);
}

float sdPlus(vec2 p, float t) {
  return min(sdBox(p, vec2(1.0, t)), sdBox(p, vec2(t, 1.0)));
}

float dot2(vec2 v) { return dot(v, v); }

// Exact heart distance (lobes up, tip down, spanning roughly \xb11 in unit space).
// It has to be a real SDF like every other shape here: dotAlpha runs inside the
// 3x3 cell loop under non-uniform control flow, where screen-space derivatives
// (fwidth) are undefined and leak across cell borders — an implicit curve
// normalised that way collapses into a cell grid instead of a dot.
float sdHeart(vec2 p) {
  const float S = 0.587;                     // unit space → heart space
  vec2 q = vec2(abs(p.x), p.y) * S + vec2(0.0, 0.5518);
  float d;
  if (q.y + q.x > 1.0) {
    d = sqrt(dot2(q - vec2(0.25, 0.75))) - 0.35355339;
  } else {
    d = sqrt(min(dot2(q - vec2(0.0, 1.0)),
                 dot2(q - 0.5 * max(q.x + q.y, 0.0)))) * sign(q.x - q.y);
  }
  return d / S;
}

float sdPetal(vec2 p) {                     // 4-lobe rosette
  float r = length(p);
  float th = atan(p.y, p.x);
  float lobe = pow(abs(cos(2.0 * th)), 0.9);
  return r - mix(0.18, 1.0, lobe);
}

// Coverage of the dot shape s at unit-space point p. Sharpness folds the AA band.
float dotAlpha(vec2 p, float aa, int s) {
  float sd;
  if (s == 0)       sd = length(p) - 1.0;
  else if (s == 1)  sd = length(p * vec2(1.0, 1.55)) - 1.0;
  else if (s == 2)  sd = sdBox(p, vec2(0.88));
  else if (s == 3)  sd = (abs(p.x) + abs(p.y) - 1.0) * 0.70710678;
  else if (s == 4)  sd = sdTriangle(p * 0.9);
  else if (s == 5)  sd = abs(length(p) - 0.72) - 0.28;
  else if (s == 6)  sd = sdPlus(p, 0.34);
  else if (s == 7)  { float c = 0.70710678;
                      vec2 r = vec2(p.x * c - p.y * c, p.x * c + p.y * c);
                      sd = sdPlus(r, 0.3); }
  else if (s == 8)  sd = sdNgon(p, 6.0) * 0.86;
  else if (s == 9)  sd = sdStar(p, 5.0, 2.4);
  else if (s == 10) sd = sdStar(p, 4.0, 2.0);
  else if (s == 11) sd = sdHeart(p);
  else if (s == 12) sd = sdPetal(p);
  else              sd = sdBox(p, vec2(1.0, 0.34));   // dash / line screen
  return 1.0 - smoothstep(-aa, aa, sd);
}

// Area compensation so each shape reproduces the same tone as the round dot.
float shapeComp(int s) {
  if (s == 1)  return 1.12;  // ellipse
  if (s == 2)  return 0.92;  // square
  if (s == 3)  return 1.14;  // diamond
  if (s == 4)  return 1.28;  // triangle
  if (s == 5)  return 1.35;  // ring
  if (s == 6)  return 1.2;   // plus
  if (s == 7)  return 1.2;   // x
  if (s == 8)  return 0.92;  // hexagon
  if (s == 9)  return 1.34;  // star
  if (s == 10) return 1.4;   // sparkle
  if (s == 11) return 1.10;  // heart
  if (s == 12) return 1.24;  // petal
  if (s == 13) return 1.1;   // dash
  return 1.0;                // circle
}

// -- Texture screens (ids 1+). Ordered-dither threshold in grid space: a cell's
// ink coverage cov is compared against this pattern threshold, so tone drives
// how much of the pattern inks (dark → pattern welds to solid, light → sparse).
// g = point in grid space, C = cell pitch.
//   1 checker 2 stripesV 3 stripesH 4 diagonal 5 crosshatch 6 grid
//   7 brick   8 triangle 9 dash     10 rings    11 plus
float patternThr(vec2 g, float C, int t) {
  vec2 lf = fract(g / C) - 0.5;               // local cell coord, [-0.5,0.5]
  float par = mod(floor(g.x / C) + floor(g.y / C), 2.0);
  if (t == 1) {                                // checker
    float box = max(abs(lf.x), abs(lf.y)) * 2.0;
    return par < 0.5 ? box : 1.0 - box;
  } else if (t == 2) {                         // vertical stripes
    return abs(lf.x) * 2.0;
  } else if (t == 3) {                         // horizontal stripes
    return abs(lf.y) * 2.0;
  } else if (t == 4) {                         // diagonal stripes
    return abs(fract((g.x + g.y) / C) - 0.5) * 2.0;
  } else if (t == 5) {                         // crosshatch
    float a = abs(fract((g.x + g.y) / C) - 0.5) * 2.0;
    float b = abs(fract((g.x - g.y) / C) - 0.5) * 2.0;
    return min(a, b);
  } else if (t == 6) {                         // grid (inks the cell borders)
    return 1.0 - max(abs(lf.x), abs(lf.y)) * 2.0;
  } else if (t == 7) {                         // brick (row-offset grid)
    float ox = mod(floor(g.y / C), 2.0) * 0.5;
    float bx = fract(g.x / C + ox) - 0.5;
    return 1.0 - max(abs(bx), abs(lf.y)) * 2.0;
  } else if (t == 8) {                         // triangle tiling
    return clamp(sdTriangle(lf * 1.7) * 0.7 + 0.5, 0.0, 1.0);
  } else if (t == 9) {                         // dashes
    float bar = abs(lf.y) * 2.6;
    float gap = abs(fract(g.x / C) - 0.5) * 2.0 - 0.35;
    return max(bar, gap);
  } else if (t == 10) {                        // concentric rings
    return abs(fract(length(lf) * 2.0 * 2.0) - 0.5) * 2.0;
  } else if (t == 11) {                        // plus grid
    return clamp(sdPlus(lf * 2.0, 0.34) * 0.9 + 0.5, 0.0, 1.0);
  }
  return length(lf) * 2.0;                     // fallback: round dots
}

// ── DOT-GAIN RIPPLE ── a wave of extra ink coverage travels outward from the
// sheet centre: dots fatten (that band darkens/blooms) then thin back, so the
// print breathes in tone. Signed, so highlights briefly drop to bare paper on
// the thin phase. Added straight into each cell's coverage, so it rides the
// halftone's own "size = tone" law — a size wave reads as a tone wave.
float dotGainWave(vec2 cc) {
  // uAnim is the wave's DEPTH, not a switch: the ripple is a signed excursion
  // added to each cell's coverage, so scaling it is exactly what Animation
  // Intensity means here. At 0 every cell prints its still tone.
  if (uAnim <= 0.0) return 0.0;
  vec2 ctr = uRes * 0.5;
  float dl = distance(cc, ctr) / (min(uRes.x, uRes.y) * 0.5);
  return uAnim * 0.14 * sin(uTime * TAU - dl * 6.0);
}

// COVERAGE = fewer dots printed. Halftone is a cell-grid engine, so the gate
// decides WHOLE CELLS (see the cell-grid notes in coverage.ts): a covered cell
// prints paper + its full-size dot, an uncovered one shows the bare source,
// and the print's edge follows the screen grid — never a soft pixel blob that
// slices dots in half. A small stable per-cell jitter breaks ties inside flat
// regions so equal cells don't all flip at once.
float covHash(vec2 cell) {
  return fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
}
float cellCovGate(vec2 cell, vec2 cc, float lum) {
  if (uCovT < -1.0) return 1.0;
  float l = clamp(lum + (covHash(cell) - 0.5) * 0.16, 0.0, 1.0);
  return step(0.5, srcCovGate(clamp(cc / uRes, 0.0, 1.0), l));
}
// Substrate stage (uCovSub, see covStages in coverage.ts): the dots are the
// marks and print first — by the slider's midpoint they are on every cell —
// and only then does the PAPER come up behind them. Not a per-cell gate: a
// gated cell is 100% paper, which is a white tile against untouched photo and
// reads as the page arriving before the print.

void main() {
  vec2 px = vUV * uRes;
  int shape = int(uShape + 0.5);
  int tex = int(uTexture + 0.5);
  float comp = shapeComp(shape);

  // Paper plate — the dots print onto this. A whisper of the toned source keeps
  // large flats from banding, without breaking the two-tone read.
  vec3 ghost = srcAt(vUV);
  vec3 srcPix = ghost;
  if (uIsColor < 0.5) ghost = vec3(dot(ghost, LUMA));
  vec3 paper = uPaper * (0.97 + 0.03 * ghost);

  // Screen angle: rotate the sampling/dot GRID about the canvas centre while
  // the source image stays upright — the classic rotated halftone screen.
  vec2 center = uRes * 0.5;
  float ac = cos(uAngle), as = sin(uAngle);
  mat2 R    = mat2(ac,  as, -as, ac);   // screen → grid
  mat2 Rinv = mat2(ac, -as,  as, ac);   // grid → screen
  vec2 gpx = R * (px - center) + center;

  // ── Texture screens: single-cell ordered-dither threshold (no size-varying
  // dot loop). Cheaper and covers checker / stripes / grid / hatch / etc.
  if (tex > 0) {
    vec2 cellC = (floor(gpx / uCellPx) + 0.5) * uCellPx;      // cell centre, grid
    vec2 cc = Rinv * (cellC - center) + center;                // ... in screen
    vec3 c = cellColor(cc);
    float lum = dot(c, LUMA);
    float gCov = cellCovGate(floor(gpx / uCellPx), cc, lum);
    float cov = clamp(pow(1.0 - lum, uGamma) * uDensity + uSpread + dotGainWave(cc), 0.0, 1.0);

    float thr = patternThr(gpx, uCellPx, tex);
    float aa = mix(0.16, 0.02, uSharp);                        // sharpness → edge
    float a = 1.0 - smoothstep(cov - aa, cov + aa, thr);

    vec3 ink = uIsColor > 0.5
      ? clamp(mix(vec3(lum), c, 1.25), 0.0, 1.0) * (0.5 + 0.5 * smoothstep(0.0, 0.9, lum))
      : uInk;
    outColor = vec4(mix(mix(srcPix, paper, uCovSub), ink, a * gCov), 1.0);
    return;
  }

  // AA band in unit space: crisper as sharpness rises.
  float aaBase = mix(2.4, 0.7, uSharp);

  float bestA = 0.0;
  vec3 bestInk = uInk;

  // 3\xd73 neighbourhood so fat shadow dots spill past their cell and merge into
  // solid ink (the shadow-fill that makes a halftone read as continuous tone).
  vec2 baseCell = floor(gpx / uCellPx);

  // This pixel's own cell decides paper vs. bare source (substrate stage) and
  // clips ink spilling in from a covered neighbour (marks stage); each
  // candidate dot is gated by ITS cell below, so an uncovered neighbour
  // contributes no spill either way.
  float gCov = 1.0;
  if (uCovT > -1.0) {
    vec2 gcc0 = (baseCell + 0.5) * uCellPx;
    vec2 cc0 = Rinv * (gcc0 - center) + center;
    gCov = cellCovGate(baseCell, cc0, dot(cellColor(cc0), LUMA));
  }

  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 cell = baseCell + vec2(float(i), float(j));
      vec2 gcc = (cell + 0.5) * uCellPx;               // cell centre, grid space
      vec2 cc = Rinv * (gcc - center) + center;         // ... in screen space
      if (cc.x < -uCellPx || cc.y < -uCellPx ||
          cc.x > uRes.x + uCellPx || cc.y > uRes.y + uCellPx) continue;

      vec3 c = cellColor(cc);
      float lum = dot(c, LUMA);
      if (cellCovGate(cell, cc, lum) < 0.5) continue;

      // Ink coverage = darkness, shaped by gamma / density / dot gain, plus the
      // travelling dot-gain ripple when animated.
      float cov = pow(1.0 - lum, uGamma) * uDensity + uSpread + dotGainWave(cc);
      cov = clamp(cov, 0.0, 1.0);
      if (cov < 0.004) continue;

      // Area-linear: dot area ∝ coverage → radius ∝ sqrt(coverage). fill > 1 so
      // full coverage overruns the cell and the shadow dots weld together.
      float r = sqrt(cov) * 0.5 * uCellPx * 1.32 * comp;
      if (r < 0.35) continue;

      vec2 q = (gpx - gcc) / r;
      float a = dotAlpha(q, aaBase / r, shape);
      if (a <= bestA) continue;

      // Mono → fixed ink. Colour → ink pulled from the source, floor-lifted so
      // shadow dots stay saturated instead of muddy.
      vec3 ink = uIsColor > 0.5
        ? clamp(mix(vec3(lum), c, 1.25), 0.0, 1.0) * (0.5 + 0.5 * smoothstep(0.0, 0.9, lum))
        : uInk;
      bestA = a;
      bestInk = ink;
    }
  }

  outColor = vec4(mix(mix(srcPix, paper, uCovSub), bestInk, bestA * gCov), 1.0);
}`,l=!1,c=null,u=null,h=null,f=null,d=null,m={},p=["uSrc","uRes","uCellPx","uTexture","uShape","uAngle","uGamma","uDensity","uSpread","uTime","uAnim","uSharp","uIsColor","uInk","uPaper","uContrast","uBright","uInvert","uCovC","uCovP","uCovT","uCovSub"],g={dots:0,checker:1,stripesV:2,stripesH:3,diagonal:4,crosshatch:5,grid:6,brick:7,triangle:8,dash:9,rings:10,plus:11},v={circle:0,ellipse:1,square:2,diamond:3,triangle:4,ring:5,plus:6,xmark:7,hexagon:8,star5:9,sparkle4:10,heart:11,petal:12,dash:13};function x(e,t,a){let o=e.createShader(t);return(e.shaderSource(o,a),e.compileShader(o),e.getShaderParameter(o,e.COMPILE_STATUS))?o:(console.error("halftone shader:",e.getShaderInfoLog(o)),null)}let b="halftone";function w(){(0,o.releaseContext)(u),(0,o.forgetGL)(b),l=!1,c=null,u=null,h=null,f=null,d=null}function y(e,t){let a=/^#?([0-9a-f]{6})$/i.exec((e||"").trim());if(!a)return t;let o=parseInt(a[1],16);return[(o>>16&255)/255,(o>>8&255)/255,(255&o)/255]}function T(e){return Math.max(0,Math.min(1,e))}e.s(["renderHalftone",0,function(e,A,E,R,S,_=1){if(!e.source)return;if(!function(){if(l)return!1;if(u&&!u.isContextLost())return(0,o.touchGL)(b,w),!0;u&&w();try{(c=document.createElement("canvas")).addEventListener("webglcontextlost",e=>{e.preventDefault(),w()}),(0,o.touchGL)(b,w);let e=c.getContext("webgl2",{alpha:!1,antialias:!1,depth:!1,stencil:!1,premultipliedAlpha:!1});if(!e)return l=!0,!1;let t=x(e,e.VERTEX_SHADER,n),a=x(e,e.FRAGMENT_SHADER,s);if(!t||!a)return l=!0,!1;let r=e.createProgram();if(e.attachShader(r,t),e.attachShader(r,a),e.linkProgram(r),!e.getProgramParameter(r,e.LINK_STATUS))return console.error("halftone link:",e.getProgramInfoLog(r)),l=!0,!1;for(let t of(e.useProgram(r),p))m[t]=e.getUniformLocation(r,t);let i=e.createVertexArray();e.bindVertexArray(i);let g=e.createBuffer();return e.bindBuffer(e.ARRAY_BUFFER,g),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0),d=e.createTexture(),e.bindTexture(e.TEXTURE_2D,d),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),u=e,h=r,f=i,!0}catch(e){return console.error("halftone init:",e),l=!0,!1}}())return void A.drawImage((0,t.effectFrame)(e),0,0,E,R);let C=u;(c.width!==E||c.height!==R)&&(c.width=E,c.height=R),C.activeTexture(C.TEXTURE0),C.bindTexture(C.TEXTURE_2D,d),C.pixelStorei(C.UNPACK_FLIP_Y_WEBGL,!0);try{(0,r.uploadSourceTex)(C,d,e,(0,t.effectFrame)(e))}catch{return}let k=Math.max(4,1.5*(e.fontSize||14)*(_||1)),P=259*(e.contrast+255)/(255*(259-e.contrast)),U=e.animated&&null!=S?S/Math.max(300,e.animSpeed||3e3):0,I=(e.htAngle??15)*Math.PI/180,M=y(e.htInk??"#141414",[.08,.08,.08]),L=y(e.htPaper??"#f4f1e8",[.957,.945,.91]);C.viewport(0,0,E,R),C.useProgram(h),C.bindVertexArray(f),C.uniform1i(m.uSrc,0),C.uniform2f(m.uRes,E,R),C.uniform1f(m.uCellPx,k),C.uniform1f(m.uTexture,g[e.htTexture||"dots"]??0),C.uniform1f(m.uShape,v[e.htShape||"circle"]??0),C.uniform1f(m.uAngle,I),C.uniform1f(m.uGamma,.55+1.6500000000000001*T((e.htContrast??50)/100)),C.uniform1f(m.uDensity,100/85);{let t=(0,a.covStagedGLUniforms)(e,E,R,!0);C.uniform2f(m.uCovC,t.c[0],t.c[1]),C.uniform4f(m.uCovP,t.p[0],t.p[1],t.p[2],t.p[3]),C.uniform1f(m.uCovT,t.t),C.uniform1f(m.uCovSub,t.sub)}C.uniform1f(m.uSpread,.6*T((e.htSpread??0)/100)),C.uniform1f(m.uTime,U),C.uniform1f(m.uAnim,(0,i.animAmount)(e,S)),C.uniform1f(m.uSharp,T((e.htSharpness??70)/100)),C.uniform1f(m.uIsColor,+((e.htColorMode??"mono")==="color")),C.uniform3f(m.uInk,M[0],M[1],M[2]),C.uniform3f(m.uPaper,L[0],L[1],L[2]),C.uniform1f(m.uContrast,P),C.uniform1f(m.uBright,e.brightness/100),C.uniform1f(m.uInvert,+!!e.invert),C.drawArrays(C.TRIANGLES,0,3),A.drawImage(c,0,0)}])}],
[[52872], e=>{"use strict";var t=e.i(90806),r=e.i(83268),a=e.i(76157),o=e.i(97850),i=e.i(77609),n=e.i(36322),l=e.i(44172),s=e.i(67731),u=e.i(60282),c=e.i(36997),f=e.i(39190),m=e.i(41785),d=e.i(34472),h=e.i(15783),p=e.i(47152),v=e.i(7512),g=e.i(94228),x=e.i(86168),b=e.i(27771),_=e.i(30787),w=e.i(69160),y=e.i(65443),A=e.i(88884),S=e.i(91073),M=e.i(81372),T=e.i(24092);let R={classic:".'`:;!otS%X8#@",blocks:"·░▒▓█",binary:"01",hex:"1723456980ABCDEF",letters:"ilcrvsoaeuxzkhbdgpqmwMW"},k=[".","·","'","-","o"],P={"░":.3,"▒":.55,"▓":.8,"█":1};function C(e,t){let r="string"==typeof e?/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(e.trim()):null;if(!r)return t;let a=r[1];3===a.length&&(a=a[0]+a[0]+a[1]+a[1]+a[2]+a[2]);let o=parseInt(a,16);return[o>>16&255,o>>8&255,255&o]}let U=(e,t,r)=>[e[0]+(t[0]-e[0])*r,e[1]+(t[1]-e[1])*r,e[2]+(t[2]-e[2])*r],E=(e,t)=>{let r=.299*e[0]+.587*e[1]+.114*e[2];return U(e,[r,r,r],t)},D=(e,t=1)=>t>=1?`rgb(${0|e[0]},${0|e[1]},${0|e[2]})`:`rgba(${0|e[0]},${0|e[1]},${0|e[2]},${t.toFixed(3)})`;function F(e,t,r){let a=0x165667b1*e+0x27d4eb2f*t+0x85ebca77*r|0;return a=Math.imul(a^a>>>13,0x4bf19f61),((a^=a>>>16)>>>0)/0x100000000}function B(e,t,r,a,o,i){let n=Math.max(0,Math.min(i,a/2,o/2));(e.beginPath(),"function"==typeof e.roundRect)?e.roundRect(t,r,a,o,n):(e.moveTo(t+n,r),e.arcTo(t+a,r,t+a,r+o,n),e.arcTo(t+a,r+o,t,r+o,n),e.arcTo(t,r+o,t,r,n),e.arcTo(t,r,t+a,r,n),e.closePath())}let L=new Map,I="";function V(e,t,r,a,o,i,n,l,s){let{pitchX:u,pitchY:c,keyW:f,keyH:m,gapX:d,gapY:h,radiusPx:p,borderPx:v}=t,g=function(e,t,r,a,o){let{bg:i,far:n}=e,l=0===n[0],s=U(t,n,l?.62:.46);if("inv"===r)return{fill:E(U(t,n,.45),.35),glyph:E(U(i,t,.32),.4),border:E(U(t,n,.7),.35)};if("bare"===r)return{fill:null,glyph:U(i,s,.6),border:null};if("scatter"===r)return{fill:null,glyph:U(i,s,.68),border:null};let u=a/6,c=l?U(i,t,.28+.66*u):U(i,t,.1+.42*u);return{fill:c,glyph:1===o?e.accentA:2===o?e.accentB:s,border:U(c,n,.06+.5*e.borderAmt)}}(t,s,i,n,l),x=r+d/2,b=a+h/2;g.fill&&(B(e,x,b,f,m,p),e.fillStyle=D(g.fill),e.fill(),v>0&&g.border&&(B(e,x+v/2,b+v/2,f-v,m-v,Math.max(0,p-v/2)),e.lineWidth=v,e.strokeStyle=D(g.border),e.stroke()));let _="scatter"===i?.85*t.fontPx:t.fontPx,w=P[o];if(void 0!==w){let t=Math.min(.72*f,.62*_),o=Math.min(.78*m,.86*_);e.fillStyle=D(g.glyph,w),e.fillRect(r+(u-t)/2,a+(c-o)/2,t,o);return}e.font=t.font.replace("{px}",_.toFixed(2)),e.textAlign="center",e.textBaseline="middle",e.fillStyle=D(g.glyph),e.fillText(o,r+u/2,a+c/2+.04*_)}function z(e){let t=new Uint32Array(256);for(let r=0;r<e.length;r++)t[Math.min(255,255*e[r]|0)]++;let r=.02*e.length,a=.98*e.length,o=0,i=0,n=255;for(let e=0;e<256;e++)if((o+=t[e])>=r){i=e;break}o=0;for(let e=0;e<256;e++)if((o+=t[e])>=a){n=e;break}return n-i<8&&(i=Math.max(0,i-4),n=Math.min(255,n+4)),[i/255,n/255]}let $=(e,t)=>Math.max(0,Math.min(100,e??t))/100,X="",q=null;var O=e.i(56425),G=e.i(48852),W=e.i(76028),N=e.i(72632),j=e.i(88999),H=e.i(63238),Y=e.i(11339),K=e.i(79665),J=e.i(1353),Q=e.i(97219),Z=e.i(93344);let ee=`#version 300 es
precision mediump float;

uniform sampler2D u_image;
uniform float u_imageAspectRatio;
uniform float u_spread;
uniform float u_bias;
uniform float u_angle;
uniform float u_perspective;
uniform float u_count;
uniform float u_dispersion;
uniform float u_dispersionShift;
uniform float u_dispersionColor;
uniform float u_focusCenter;
uniform float u_focusEdges;
uniform float u_swirl;
uniform float u_noise;
uniform float u_noiseFrequency;
uniform float u_noiseOffset;
uniform float u_lensBulge;
uniform float u_lensCircle;
uniform float u_grainMixer;
uniform float u_grainOverlay;
uniform float u_imageX;
uniform float u_imageY;

in vec2 v_imageUV;

out vec4 fragColor;

${Z.declarePI}
${Z.proceduralHash21}
${Z.rotation2}

float valueNoise(vec2 st) {
  vec2 i = floor(st);
  vec2 f = fract(st);
  float a = hash21(i);
  float b = hash21(i + vec2(1., 0.));
  float c = hash21(i + vec2(0., 1.));
  float d = hash21(i + vec2(1., 1.));
  vec2 u = f * f * (3. - 2. * f);
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float getUvFrame(vec2 uv) {
  vec2 invAA = 1. / clamp(fwidth(uv), 1e-5, .02);
  vec2 lo = clamp(uv * invAA + .5, 0., 1.);
  vec2 hi = clamp((1. - uv) * invAA + .5, 0., 1.);
  return lo.x * hi.x * lo.y * hi.y;
}

vec4 sampleOverWhite(vec2 uv) {
  vec4 img = texture(u_image, uv);
  float cover = img.a * getUvFrame(uv);
  vec3 colorOverWhite = mix(vec3(1.), img.rgb, cover);
  return vec4(colorOverWhite, cover);
}

vec3 hueColor(float hue) {
  vec3 rgb = clamp(abs(mod(hue * 6. + vec3(0., 4., 2.), 6.) - 3.) - 1., 0., 1.);
  rgb = rgb * rgb * (3. - 2. * rgb);
  return rgb;
}
                                            
float boxInradius() {
  return .5 * min(u_imageAspectRatio, 1.);
}

float boxOutradius() {
  return .5 * length(vec2(u_imageAspectRatio, 1.));
}

float spreadReach() {
  return .7 * pow(u_spread, 1.3 + 2.7 * u_spread);
}

float innerCircleMask(float radius, float inradius) {
  return 1. - smoothstep(.5 * inradius, 1.1 * inradius, radius);
}

float dispersionCurve(float t, float biasPow) {
  float mirroredT = u_bias < 0. ? 1. - t : t;
  float curved = pow(mirroredT, biasPow);
  return u_bias < 0. ? 1. - curved : curved;
}

vec2 getSpread(vec2 fromCenter, float radius, vec2 warpedUV, float edgeAA, float inradius, float outradius, float reach, out float outStrength) {
  float angleRad = radians(u_angle);
  vec2 uniformDir = vec2(cos(angleRad), sin(angleRad));

  float invInradius = 1. / inradius;
  vec2 radialDir = fromCenter * invInradius;
  float maxLen = (outradius + reach) * invInradius;
  float radialLen = radius * invInradius;
  if (radialLen > maxLen) radialDir *= maxLen / radialLen;
  vec2 spreadDir = mix(uniformDir, radialDir, u_perspective);

  float bandProximity = smoothstep(inradius * .8, inradius, radius);
  float lensCircleMaxing = bandProximity * u_lensCircle * u_lensCircle * u_lensCircle;
  spreadDir = mix(spreadDir, radialDir, lensCircleMaxing);

  vec2 warpedAbs = abs(warpedUV - .5);
  float inner = mix(1., smoothstep(0., mix(inradius, outradius, u_focusCenter), radius), u_focusCenter);
  float boxDist = max(warpedAbs.x, warpedAbs.y) * 2.;
  float outer = mix(1., 1. - min(boxDist, 1.), u_focusEdges);
  float strength = inner * outer;

  strength *= mix(1., mix(.15, .03, max(-u_lensBulge, 0.)), lensCircleMaxing);

  vec2 outside = max(warpedAbs - .5, 0.);
  float margin = max(reach * length(spreadDir) * (1. - u_lensCircle), edgeAA);
  strength *= 1. - smoothstep(0., margin, length(outside));

  outStrength = strength;
  vec2 axis = spreadDir * (reach * strength);

  if (u_noise > 0.) {
    float turn = (valueNoise(fromCenter * u_noiseFrequency * 18. + u_noiseOffset * 30.) - .5) * 2. * u_noise;
    float cs = cos(turn), sn = sin(turn);
    axis = mat2(cs, -sn, sn, cs) * axis;
  }

  axis.x /= u_imageAspectRatio;
  return axis;
}

vec2 lensWarp(vec2 fromCenter, float radius, float inradius, out float bulgeFade) {
  bulgeFade = 1.;
  if (u_lensBulge == 0. && u_lensCircle <= 0.) return fromCenter;
  if (radius < 1e-5) return fromCenter;
  
  float r = radius;

  if (u_lensBulge != 0.) {
    float rn = radius / inradius;
    float bulge = abs(u_lensBulge) * (u_lensBulge > 0. ? 1.4 : 1.2);
    if (u_lensBulge > 0.) bulgeFade = 1. - smoothstep(1.45, 1.53, rn * bulge);
    float map = u_lensBulge > 0.
      ? tan(min(rn * bulge, 1.53)) / tan(bulge)
      : atan(rn * tan(bulge)) / bulge;
    float bulgeScale = map / rn;
    fromCenter *= bulgeScale;
    r *= bulgeScale;
  }

  if (u_lensCircle > 0.) {
    vec2 dir = fromCenter / max(r, 1e-5);
    vec2 halfBox = vec2(u_imageAspectRatio, 1.) * .5;
    float rBox = min(halfBox.x / max(abs(dir.x), 1e-4), halfBox.y / max(abs(dir.y), 1e-4));
    float band = inradius * mix(.03, .2, .5 * (u_lensBulge + 1.));
    float innerEdge = inradius - band;
    float over = smoothstep(0., 1., (r - innerEdge) / band);
    float g = r + (rBox - inradius) * pow(over, 14.);
    fromCenter = dir * mix(r, g, u_lensCircle);
  }

  return fromCenter;
}

void main() {
  vec2 uv = v_imageUV;

  float invAspect = 1. / u_imageAspectRatio;
  float inradius = boxInradius();
  float outradius = boxOutradius();
  float reach = spreadReach();

  vec2 fromCenter = uv - .5;
  fromCenter.x *= u_imageAspectRatio;
  float radius = length(fromCenter);

  float bulgeFade;
  vec2 warpedFromCenter = lensWarp(fromCenter, radius, inradius, bulgeFade);
  vec2 baseUV = vec2(warpedFromCenter.x * invAspect, warpedFromCenter.y) + .5;

  vec2 baseDerivative = fwidth(baseUV);
  float edgeAA = clamp(2. * max(baseDerivative.x, baseDerivative.y), .001, .02);

  float spreadStrength;
  vec2 spreadAxis = getSpread(fromCenter, radius, baseUV, edgeAA, inradius, outradius, reach, spreadStrength);

  vec2 grainUV = vec2(0.);
  if (u_grainMixer > 0. || u_grainOverlay > 0.) {
    vec2 dudx = dFdx(v_imageUV);
    vec2 dudy = dFdy(v_imageUV);
    grainUV = (v_imageUV - .5) * (.8 / vec2(length(dudx), length(dudy))) + .5;
  }

  if (u_grainMixer > 0.) {
    float grainSeed = valueNoise(grainUV);
    vec2 jit = fract(grainSeed * vec2(157.31, 113.57)) * 2. - 1.;
    spreadAxis += jit * .3 * u_grainMixer * length(spreadAxis);
  }

  float count = floor(u_count);
  int countInteger = int(count);

  float invCount = 1. / count;
  float invSpan = 1. / max(count - 1., 1.);
  float hueBase = u_dispersionColor + .5;
  float biasPower = 1. + 2. * abs(u_bias);
  vec2 tapBias = .5 - vec2(u_imageX, u_imageY);

  float centerAmount = clamp(1. - u_dispersionShift, 0., 1.);
  float edgesAmount = clamp(1. + u_dispersionShift, 0., 1.);
  float dispersion = u_dispersion * mix(edgesAmount, centerAmount, innerCircleMask(radius, inradius));
  float dispersionPower = pow(dispersion, .8);

  float warpedRadius = length(warpedFromCenter);
  float swirlAngle = u_swirl * .4 * PI * spreadStrength * u_spread * min(1., inradius / max(warpedRadius, 1e-4));

  vec3 colorSum = vec3(0.);
  vec3 weightSum = vec3(0.);
  float coverSum = 0.;

  for (int i = 0; i < 50; i++) {
    if (i >= countInteger) break;

    float layer = float(i);
    float hue = hueBase + layer * invCount;

    float spread = layer * invSpan;
    if (u_bias != 0.) spread = dispersionCurve(spread, biasPower);

    // mix(axis, -axis, spread) is axis scaled by the signed position along the fan
    float fanPos = 1. - 2. * spread;
    vec2 tapUV = baseUV + spreadAxis * fanPos - .5;

    if (u_swirl != 0.) {
      tapUV.x *= u_imageAspectRatio;
      tapUV = rotate(tapUV, swirlAngle * fanPos);
      tapUV.x *= invAspect;
    }

    vec4 tap = sampleOverWhite(tapUV + tapBias);
    vec3 weight = 1. - dispersionPower * hueColor(hue);

    colorSum += tap.rgb * weight;
    weightSum += weight;
    coverSum += tap.a;
  }

  vec3 color = colorSum / max(weightSum, 1e-4);
  float coverAvg = coverSum * invCount;

  float ground = min(color.r, min(color.g, color.b));
  float alpha = max(coverAvg, 1. - ground);
  vec3 premult = max(color - (1. - alpha), 0.);
  fragColor = vec4(premult, alpha) * bulgeFade;

  if (u_grainOverlay > 0.) {
    float grain = valueNoise(rotate(grainUV, 1.) + vec2(3.));
    grain = mix(grain, valueNoise(rotate(grainUV, 2.) + vec2(-1.)), .5);
    grain = pow(grain, 1.3);
    float grainV = grain * 2. - 1.;
    float grainStrength = pow(u_grainOverlay * abs(grainV), .8) * fragColor.a;
    fragColor.rgb = mix(fragColor.rgb, vec3(step(0., grainV)) * fragColor.a, .35 * grainStrength);
  }
}
`,et=`#version 300 es
precision mediump float;

layout(location = 0) in vec4 a_position;

uniform vec2 u_resolution;
uniform float u_pixelRatio;
uniform float u_imageAspectRatio;
uniform float u_originX;
uniform float u_originY;
uniform float u_worldWidth;
uniform float u_worldHeight;
uniform float u_fit;
uniform float u_scale;
uniform float u_rotation;
uniform float u_offsetX;
uniform float u_offsetY;

out vec2 v_imageUV;

void main() {
  gl_Position = a_position;

  vec2 uv = gl_Position.xy * .5;
  vec2 boxOrigin = vec2(.5 - u_originX, u_originY - .5);
  vec2 givenBoxSize = vec2(u_worldWidth, u_worldHeight);
  givenBoxSize = max(givenBoxSize, vec2(1.)) * u_pixelRatio;
  float r = u_rotation * 3.14159265358979323846 / 180.;
  mat2 graphicRotation = mat2(cos(r), sin(r), -sin(r), cos(r));
  vec2 graphicOffset = vec2(-u_offsetX, u_offsetY);

  vec2 imageBoxSize;
  if (u_fit == 1.) { // contain
    imageBoxSize.x = min(u_resolution.x / u_imageAspectRatio, u_resolution.y) * u_imageAspectRatio;
  } else if (u_fit == 2.) { // cover
    imageBoxSize.x = max(u_resolution.x / u_imageAspectRatio, u_resolution.y) * u_imageAspectRatio;
  } else {
    imageBoxSize.x = min(10.0, 10.0 / u_imageAspectRatio * u_imageAspectRatio);
  }
  imageBoxSize.y = imageBoxSize.x / u_imageAspectRatio;
  vec2 imageBoxScale = u_resolution.xy / imageBoxSize;

  v_imageUV = uv;
  v_imageUV *= imageBoxScale;
  v_imageUV += boxOrigin * (imageBoxScale - 1.);
  v_imageUV += graphicOffset;
  v_imageUV /= u_scale;
  v_imageUV.x *= u_imageAspectRatio;
  v_imageUV = graphicRotation * v_imageUV;
  v_imageUV.x /= u_imageAspectRatio;

  v_imageUV += .5;
  v_imageUV.y = 1. - v_imageUV.y;
}`,er=["u_resolution","u_pixelRatio","u_originX","u_originY","u_worldWidth","u_worldHeight","u_fit","u_scale","u_rotation","u_offsetX","u_offsetY","u_image","u_imageAspectRatio","u_spread","u_bias","u_angle","u_perspective","u_count","u_dispersion","u_dispersionShift","u_dispersionColor","u_focusCenter","u_focusEdges","u_swirl","u_noise","u_noiseFrequency","u_noiseOffset","u_lensBulge","u_lensCircle","u_grainMixer","u_grainOverlay","u_imageX","u_imageY"],ea=null,eo=null,ei=null,en=null,el=null,es=!1,eu={},ec="paperlens";function ef(e,t,r){let a=e.createShader(t);return(e.shaderSource(a,r),e.compileShader(a),e.getShaderParameter(a,e.COMPILE_STATUS))?a:(console.error("paperLens shader:",e.getShaderInfoLog(a)),null)}function em(){(0,Q.releaseContext)(eo),(0,Q.forgetGL)(ec),es=!1,ea=null,eo=null,ei=null,(0,T.forgetSourceTex)(en),en=null,el=null}let ed=(e,t,r)=>{let a=e[t];return"number"==typeof a?a:r};var eh=e.i(22754),ep=e.i(11245);function ev(e){let t=e.replace("#",""),r=parseInt(3===t.length?t.split("").map(e=>e+e).join(""):t,16);return[r>>16&255,r>>8&255,255&r]}let eg=null,ex=null,eb=null,e_=null,ew=" .:-=+*#%@",ey=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5],eA=null,eS=null;function eM(e,t,r,a,o,i){let n=2*Math.PI,l=o*(.5-.5*Math.cos(n*i)),s=.035*o*Math.sin(n*i),u=l*a*.024,c=(r,a,o)=>{e.translate(t.cx,t.cy+r),e.rotate(a),e.scale(o,o),e.translate(-t.cx,-t.cy)};e.save(),e.fillStyle=t.bg,e.fillRect(0,0,r,a),e.save(),e.globalAlpha=.18+.3*l,e.filter=`blur(${(2+16*l).toFixed(1)}px) brightness(0)`,c(.35*u,.5*s,1+.01*l),e.drawImage(t.canvas,0,0),e.restore();let f=t.canvas,m=(i-.12)/.5;if(m>-.2&&m<1.2){eS||(eS=document.createElement("canvas")),(eS.width!==r||eS.height!==a)&&(eS.width=r,eS.height=a);let e=eS.getContext("2d");e.globalCompositeOperation="source-over",e.clearRect(0,0,r,a),e.drawImage(t.canvas,0,0),e.globalCompositeOperation="source-atop";let i=-.3*r+1.6*m*r,n=.22*r,l=e.createLinearGradient(i-n,.25*i-.5*n,i+n,.25*i+.5*n);l.addColorStop(0,"rgba(255,255,255,0)"),l.addColorStop(.5,`rgba(255,255,255,${(.32*o).toFixed(3)})`),l.addColorStop(1,"rgba(255,255,255,0)"),e.fillStyle=l,e.fillRect(0,0,r,a),f=eS}e.save(),c(-u,s,1+.03*l),e.drawImage(f,0,0),e.restore(),e.restore()}var eT=e.i(38848),eR=e.i(85537);let ek=`#version 300 es
precision highp float;
in vec2 vUV;
out vec4 outColor;

uniform sampler2D uSrc;
uniform vec2  uRes;      // output size in device px
uniform vec2  uTexel;    // 1 / uRes
uniform float uScale;    // export scale (1 on screen)
uniform float uPhase;    // animation loop phase 0..1 (0 when still)
uniform float uAnim;     // animation amount 0..1 (0 when still)
uniform float uContrast; // global contrast factor (1 = neutral)
uniform float uBright;   // global brightness offset
uniform vec2  uDir;      // Animation Style direction, unit vector, y down
uniform float uDirMode;  // 0 linear, 1 out from centre, 2 in to centre, 3 uniform

const float PI  = 3.14159265359;
const float TAU = 6.28318530718;
const vec3  LUMA = vec3(0.299, 0.587, 0.114);

// --- source -----------------------------------------------------------------
vec3 tone(vec3 c) { return clamp((c - 0.5) * uContrast + 0.5 + uBright, 0.0, 1.0); }
vec3 srcRaw(vec2 uv) { return texture(uSrc, clamp(uv, 0.0, 1.0)).rgb; }
vec3 src(vec2 uv) { return tone(srcRaw(uv)); }
float luma(vec3 c) { return dot(c, LUMA); }
float lum(vec2 uv) { return luma(src(uv)); }

// Display-px coordinates: identical feature size on screen and in exports.
vec2 PX() { return vUV * uRes / uScale; }
vec2 pxStep(float n) { return uTexel * n * uScale; }
float aspect() { return uRes.x / uRes.y; }
// uv with x scaled by aspect, for round shapes.
vec2 sq(vec2 uv) { return vec2(uv.x * aspect(), uv.y); }

// --- hash / noise -----------------------------------------------------------
float hash11(float p) { p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
vec2  hash22(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.xx + p3.yz) * p3.zy); }
vec3  hash32(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); p3 += dot(p3, p3.yxz + 33.33); return fract((p3.xxy + p3.yzz) * p3.zyx); }

float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1, 0)), u.x),
             mix(hash12(i + vec2(0, 1)), hash12(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float s = 0.0, a = 0.5;
  mat2 r = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 5; i++) { s += a * vnoise(p); p = r * p * 2.03 + 17.1; a *= 0.5; }
  return s;
}
float fbm3(vec2 p) {
  float s = 0.0, a = 0.5;
  mat2 r = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 3; i++) { s += a * vnoise(p); p = r * p * 2.03 + 17.1; a *= 0.5; }
  return s / 0.875;
}
// Domain-warped fbm, the "smoke / marble / fluid" field.
float warpfbm(vec2 p, float k, float t) {
  vec2 q = vec2(fbm(p + vec2(0.0, t)), fbm(p + vec2(5.2, 1.3 - t)));
  vec2 r = vec2(fbm(p + k * q + vec2(1.7, 9.2) + t), fbm(p + k * q + vec2(8.3, 2.8)));
  return fbm(p + k * r);
}

// Voronoi: x = distance to nearest, y = distance to edge, zw = cell id.
vec4 voronoi(vec2 p) {
  vec2 n = floor(p), f = fract(p);
  vec2 mg, mr; float md = 8.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(float(i), float(j));
    vec2 r = g + hash22(n + g) - f;
    float d = dot(r, r);
    if (d < md) { md = d; mr = r; mg = g; }
  }
  float ed = 8.0;
  for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) {
    vec2 g = mg + vec2(float(i), float(j));
    vec2 r = g + hash22(n + g) - f;
    if (dot(mr - r, mr - r) > 0.00001) ed = min(ed, dot(0.5 * (mr + r), normalize(r - mr)));
  }
  return vec4(sqrt(md), ed, n + mg);
}

// --- colour -----------------------------------------------------------------
vec3 hsv2rgb(vec3 c) { vec3 p = abs(fract(c.xxx + vec3(1.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0); return c.z * mix(vec3(1.0), clamp(p - 1.0, 0.0, 1.0), c.y); }
vec3 rgb2hsv(vec3 c) {
  vec4 K = vec4(0.0, -1.0 / 3.0, 2.0 / 3.0, -1.0);
  vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g));
  vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r));
  float d = q.x - min(q.w, q.y);
  return vec3(abs(q.z + (q.w - q.y) / (6.0 * d + 1e-10)), d / (q.x + 1e-10), q.x);
}
// Thin-film / iridescence palette, t in turns.
vec3 iridescent(float t) { return 0.5 + 0.5 * cos(TAU * (t + vec3(0.0, 0.33, 0.67))); }
vec3 sat(vec3 c, float s) { return mix(vec3(luma(c)), c, s); }
vec3 screen(vec3 a, vec3 b) { return 1.0 - (1.0 - a) * (1.0 - b); }
vec3 overlay(vec3 a, vec3 b) { return mix(2.0 * a * b, 1.0 - 2.0 * (1.0 - a) * (1.0 - b), step(0.5, a)); }
vec3 softlight(vec3 a, vec3 b) { return mix(a - (1.0 - 2.0 * b) * a * (1.0 - a), a + (2.0 * b - 1.0) * (sqrt(a) - a), step(0.5, b)); }
vec3 multiply(vec3 a, vec3 b) { return a * b; }
float sstep(float e, float w, float x) { return smoothstep(e - w, e + w, x); }

// --- motion -----------------------------------------------------------------
// Every helper here is phrased in uPhase alone and returns the STILL value when
// uAnim is 0 (the runner sends uPhase = 0 then), so Intensity 0 is frame-
// identical to animation off, and frame(p = 0) == frame(p = 1): exports loop.
float A() { return uAnim; }
// A whole-turn sine: k must be a whole number for the loop to close.
float wave(float k) { return sin(TAU * uPhase * k); }
float wave01(float k) { return 0.5 - 0.5 * cos(TAU * uPhase * k); }
// A circular offset through a noise domain: drifts without ever repeating
// visibly, and is back where it started at p = 1.
vec2 orbit(float r) { return (vec2(cos(TAU * uPhase), sin(TAU * uPhase)) - vec2(1.0, 0.0)) * r * uAnim; }
// Stepped frames for hand-made "boil": n whole frames per loop.
float boil(float n) { return floor(uPhase * n); }
// Travel along the Animation Style direction, as a 0..1 sweep position for a
// point, so a front can be placed with fract(sweep(uv) - uPhase).
float sweep(vec2 uv) {
  vec2 c = uv - 0.5;
  if (uDirMode < 0.5) return dot(c, uDir) / (abs(uDir.x) + abs(uDir.y) + 1e-4) + 0.5;
  float r = length(c * vec2(aspect(), 1.0)) / length(vec2(aspect(), 1.0) * 0.5);
  return uDirMode < 1.5 ? r : uDirMode < 2.5 ? 1.0 - r : 0.5;
}
// One-way flow through fbm that still loops: two copies of the field travel
// by vel per loop and crossfade, the second starting where the first began.
// Variance is restored across the fade so the texture never goes soft.
float flowFbm(vec2 p, vec2 vel) {
  float s = uPhase;
  vec2 v = vel * uAnim;
  float a = fbm(p + v * s) - 0.5;
  float b = fbm(p + v * (s - 1.0)) - 0.5;
  return 0.5 + ((1.0 - s) * a + s * b) / sqrt((1.0 - s) * (1.0 - s) + s * s);
}

// --- filters ----------------------------------------------------------------
// 12-tap disc blur, radius in display px.
vec3 blur(vec2 uv, float r) {
  vec2 s = pxStep(r);
  vec3 c = src(uv) * 0.2;
  float w = 0.2;
  for (int i = 0; i < 12; i++) {
    float a = float(i) * 2.39996; float d = sqrt((float(i) + 0.5) / 12.0);
    vec2 o = vec2(cos(a), sin(a)) * d * s;
    float k = 1.0 - d * 0.5;
    c += src(uv + o) * k; w += k;
  }
  return c / w;
}
// Luma gradient (Sobel), spacing in display px.
vec2 grad(vec2 uv, float r) {
  vec2 s = pxStep(r);
  float tl = lum(uv + vec2(-s.x, -s.y)), t = lum(uv + vec2(0, -s.y)), tr = lum(uv + vec2(s.x, -s.y));
  float l  = lum(uv + vec2(-s.x, 0)),                                   rr = lum(uv + vec2(s.x, 0));
  float bl = lum(uv + vec2(-s.x, s.y)),  b = lum(uv + vec2(0, s.y)),  br = lum(uv + vec2(s.x, s.y));
  return vec2(tr + 2.0 * rr + br - tl - 2.0 * l - bl, bl + 2.0 * b + br - tl - 2.0 * t - tr);
}
float edge(vec2 uv, float r) { return length(grad(uv, r)); }

// --- surface ----------------------------------------------------------------
float grain(float amt) { vec2 p = floor(PX() * uScale); return (hash12(p + floor(uPhase * 24.0) * 13.7) - 0.5) * amt; }
// Fibrous paper tooth, 0..1 around 0.5.
float paperTooth(vec2 uv) {
  vec2 p = uv * uRes / uScale;
  return vnoise(p * 0.45) * 0.5 + vnoise(p * vec2(0.12, 1.4)) * 0.3 + hash12(floor(p)) * 0.2;
}
`,eP=[["float hash11(float p) { p = fract(p * 0.1031);","float hash11(float p) { p = fract((p + uSeed * 7.137) * 0.1031);"],["float hash12(vec2 p) { vec3 p3","float hash12(vec2 p) { p += uSeed * vec2(7.137, 3.913); vec3 p3"],["vec2  hash22(vec2 p) { vec3 p3","vec2  hash22(vec2 p) { p += uSeed * vec2(7.137, 3.913); vec3 p3"],["vec3  hash32(vec2 p) { vec3 p3","vec3  hash32(vec2 p) { p += uSeed * vec2(7.137, 3.913); vec3 p3"]].reduce((e,[t,r])=>(e.includes(t)||console.warn("shaderFx: seed hook missing for",t),e.replace(t,r)),ek.replace("uniform float uDirMode;","uniform float uDirMode;\nuniform float uSeed;     // the effect's Seed")),eC=`#version 300 es
layout(location=0) in vec2 aPos;
out vec2 vUV;
void main() {
  vUV = aPos * 0.5 + 0.5;
  vUV.y = 1.0 - vUV.y;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`,eU={oilpool:`
// Oil pool: a petrol film over the picture, rainbow bands strongest where it
// lies flat and bright.
vec4 effect(vec2 uv) {
  vec3 c = src(uv);
  float l = luma(c);
  // Motion, "the slick swirls": the film drifts on a slow eddy and its
  // thickness rolls, so the rainbow bands slide across the picture and back.
  float thick = fbm(sq(uv) * u_scale * 2.0 + orbit(0.9)) * 1.5 + l * 0.8;
  vec3 film = iridescent(thick * u_bands * 2.0 + A() * 0.35 * sin(TAU * uPhase));
  float flat_ = 1.0 - smoothstep(0.05, 0.4, edge(uv, 2.0));
  float m = u_strength * (0.35 + 0.65 * flat_) * (0.4 + 0.6 * l);
  vec3 col = mix(c, softlight(c, film), m);
  col = mix(col, screen(col, film * 0.35), m * 0.6);
  // Puddle Islands: the film tears into separate slicks drifting with it.
  // Between them the water is bare, dark and clear; a bright meniscus rims
  // each island where the oil's edge curls up and catches the sky.
  if (u_islands > 0.0) {
    float ik = u_scale * 3.2;
    vec2 ip = sq(uv) * ik + vec2(7.3, 2.9) + orbit(0.9);
    float e1 = uScale / uRes.y * ik;
    float f0 = fbm3(ip);
    float gl = length(vec2(fbm3(ip + vec2(e1, 0.0)) - f0, fbm3(ip + vec2(0.0, e1)) - f0)) + 1e-5;
    float th = mix(0.22, 0.56, u_islands);
    // Signed distance to the island's edge in display px, positive inside.
    float dpx = (f0 - th) / gl;
    float inside = smoothstep(-0.8, 0.8, dpx);
    vec3 water = c * vec3(0.36, 0.40, 0.45) + vec3(0.012, 0.016, 0.022);
    float rim = exp(-(dpx - 1.2) * (dpx - 1.2) / 1.6);
    float sheen = exp(-max(dpx, 0.0) / 9.0) * inside;
    vec3 lip = mix(vec3(1.0, 0.99, 0.96), film, 0.3);
    col = mix(water, col, inside);
    col = mix(col, screen(col, film * 0.6), sheen * 0.5);
    col *= 1.0 - exp(-(dpx + 2.0) * (dpx + 2.0) / 3.0) * 0.35;
    col = mix(col, lip, rim * 0.8);
  }
  return vec4(col, 1.0);
}`,anodized:`
// Anodized titanium: the oxide layer turns the tones into bronze, violet, blue
// and gold, over a brushed metal grain.
vec4 effect(vec2 uv) {
  float l = lum(uv);
  float brush = vnoise(PX() * vec2(0.02, 1.2)) * 0.12 * u_brush;
  // Motion, "the anodising current": the voltage rises and falls, so the oxide
  // colours climb through the sequence and back; a brushed sheen glides along.
  float t = l * 0.55 + u_shift + brush + A() * 0.12 * sin(TAU * uPhase);
  // Interference sequence of titanium anodising.
  vec3 a = vec3(0.55, 0.42, 0.25), b = vec3(0.38, 0.22, 0.55), cc = vec3(0.15, 0.35, 0.85), d = vec3(0.45, 0.8, 0.95), e = vec3(0.95, 0.85, 0.45);
  float s = fract(t) * 4.0;
  vec3 col = s < 1.0 ? mix(a, b, s) : s < 2.0 ? mix(b, cc, s - 1.0) : s < 3.0 ? mix(cc, d, s - 2.0) : mix(d, e, s - 3.0);
  col *= 0.55 + 0.75 * l;
  col += pow(l, 6.0) * 0.4 * u_metal;
  col = mix(col, col * (0.9 + brush * 2.0), u_metal);
  float sx = uv.x - mix(-0.3, 1.3, uPhase);
  col += vec3(0.9, 0.95, 1.0) * exp(-sx * sx / 0.006) * (0.4 + brush * 3.0) * u_metal * A();
  // Torch Rings: a torch was held to one spot of the sheet. The oxide grows
  // thickest at the hot point and thins outward, so the interference colours
  // ring out from it (straw, bronze, purple, blue, teal) over the tone; near
  // the heat the colour passes smoothly round the sequence instead of snapping.
  if (u_torch > 0.0) {
    vec2 tq = (uv - vec2(0.7, 0.34)) * vec2(aspect(), 1.0);
    float tr = length(tq) * (1.0 + (fbm3(sq(uv) * 2.6 + 4.1) - 0.5) * 0.22);
    float heat = 1.0 - smoothstep(0.0, 0.62, tr);
    float hk = heat * u_torch;
    float tt = t + hk * (1.7 - l * 0.25);
    float s2 = fract(tt) * 4.0;
    vec3 c2 = s2 < 1.0 ? mix(a, b, s2) : s2 < 2.0 ? mix(b, cc, s2 - 1.0) : s2 < 3.0 ? mix(cc, d, s2 - 2.0) : mix(d, e, s2 - 3.0);
    c2 = mix(c2, a, smoothstep(3.6, 4.0, s2) * smoothstep(0.0, 0.3, hk));
    c2 *= 0.55 + 0.75 * l;
    c2 += pow(l, 6.0) * 0.4 * u_metal;
    c2 = mix(c2, c2 * (0.9 + brush * 2.0), u_metal);
    col = c2 + vec3(0.9, 0.95, 1.0) * exp(-sx * sx / 0.006) * (0.4 + brush * 3.0) * u_metal * A();
  }
  return vec4(clamp(col, 0.0, 1.0), 1.0);
}`},eE={...{cyanotype:`
vec4 effect(vec2 uv) {
  // Motion, "the wash": the tray rocks and a sheet of water slides across the
  // print and back, along the Animation Style direction. Under the water the
  // paper is wet: the view refracts through small ripples, the blue reads
  // deeper, and a bright sheen rides the crest.
  float crest = 0.5 + 0.62 * sin(TAU * uPhase);
  float wobble = (fbm(sq(uv) * 3.0 + orbit(0.5)) - 0.5) * 0.25;
  float sw = sweep(uv) - crest + wobble;
  float wet = A() * smoothstep(0.22, 0.0, abs(sw));
  // Shallow-water ripples: noise-shaped, so they read as water, not lines.
  vec2 wq = sq(uv) * 14.0 + orbit(1.2);
  float h0 = fbm(wq), hx = fbm(wq + vec2(0.08, 0.0)), hy = fbm(wq + vec2(0.0, 0.08));
  vec2 slope = vec2(hx - h0, hy - h0) / 0.08;
  uv += slope * 0.004 * wet;
  // Bleed: the iron salts wick into the fibres, so the print is a little soft.
  vec3 c = mix(src(uv), blur(uv, 2.5), u_bleed);
  float l = luma(c);
  if ((0.0) > 0.5) l = 1.0 - l;
  // Sun exposure bends the curve: more sun, deeper blue further up the tones.
  l = pow(l, u_exposure);
  // The process is steep: shadows print solid, anything past the upper mids
  // stays bare paper. Midpoint ~0.42 (fitted to a real sun-print response).
  float d = 1.0 - smoothstep(0.22, 0.64, l);
  // Rinse streaks: the wash in the tray ran unevenly, so long vertical runs
  // of the blue rinsed out paler, each starting where the water broke over
  // the sheet and running on down it. Only iron that took colour can lose it:
  // bare paper is untouched, the mid blues lose the most, and a faint darker
  // tide marks where the loosened blue settled at a run's edge.
  if (u_rinse > 0.0) {
    vec2 rp = PX();
    float runs = vnoise(vec2(rp.x / 70.0, rp.y / 900.0)) * 0.6
               + vnoise(vec2(rp.x / 23.0 + 5.0, rp.y / 420.0)) * 0.28
               + vnoise(vec2(rp.x / 7.0 + 9.0, rp.y / 180.0)) * 0.12;
    float start = vnoise(vec2(rp.x / 90.0, 7.0)) * 0.75 * uRes.y / uScale;
    float streak = smoothstep(0.52, 0.7, runs) * smoothstep(start, start + 160.0, rp.y);
    float mid = smoothstep(0.0, 0.3, d) * (1.0 - 0.45 * smoothstep(0.55, 1.0, d));
    float tide = streak * (1.0 - streak) * 4.0;
    d *= 1.0 - u_rinse * (0.7 * streak - 0.12 * tide) * mid;
  }
  // Prussian blue; Blue Depth runs from a washed slate to near-black navy.
  vec3 prussian = vec3(0.0, 0.105, 0.303) * mix(1.55, 0.75, u_blue) / 1.03;
  prussian += vec3(0.06, 0.07, 0.06) * (1.0 - u_blue);
  // Paper Age: fresh white rag toward old cream.
  vec3 paper = mix(vec3(0.965, 0.955, 0.89), vec3(0.925, 0.90, 0.77), u_age);
  prussian = mix(prussian, prussian + vec3(0.05, 0.05, 0.02), max(u_age - 0.5, 0.0));
  vec3 col = mix(paper, prussian, d);
  // Paper tooth: lifts the blue in the hollows, a faint fibre in the white.
  float t = paperTooth(uv) - 0.5;
  col += t * u_paper * mix(0.05, 0.2, d);
  // Uneven coating: a slow wash in the density.
  col = mix(col, col * (0.9 + 0.2 * fbm(sq(uv) * 3.0)), u_paper * d);
  // Brushed edge: the sensitiser was painted on, so the frame is ragged.
  if (u_brush > 0.0) {
    vec2 q = min(uv, 1.0 - uv);
    float m = min(q.x * aspect(), q.y);
    float rag = fbm(sq(uv) * vec2(6.0, 30.0)) * 0.06 + fbm(sq(uv) * 40.0) * 0.02;
    float inside = smoothstep(0.0, 0.01, m - u_brush * 0.12 + rag * u_brush);
    col = mix(paper + t * 0.04, col, inside);
  }
  col = mix(col, col * vec3(0.84, 0.9, 1.0), wet * 0.5);
  // Sheen where the ripple faces the light.
  col += vec3(0.92, 0.96, 1.0) * smoothstep(0.8, 0.97, dot(normalize(vec3(-slope, 1.5)), normalize(vec3(-0.5, -0.6, 0.6)))) * wet * 0.14;
  return vec4(col, 1.0);
}`,hexhalftone:`
// Hexagonal halftone: dots on a hex lattice, sized by ink coverage.
vec4 hhBody(vec2 uv, float shape) {
  float cell = u_size;
  vec2 p = PX() / cell;
  // Motion, "the screen breathes": the lattice rocks on its centre and a pulse
  // rolls outward through the dot sizes, like a halftone screen being tuned.
  float a = radians(u_angle + 12.0 * A() * sin(TAU * uPhase));
  vec2 pc = PX() - uRes / uScale * 0.5;
  p = mat2(cos(a), -sin(a), sin(a), cos(a)) * (pc / cell);
  vec2 r = vec2(1.0, 1.7320508);
  vec2 h = r * 0.5;
  vec2 ga = mod(p, r) - h, gb = mod(p - h, r) - h;
  vec2 g = dot(ga, ga) < dot(gb, gb) ? ga : gb;
  vec2 cen = p - g;
  cen = mat2(cos(a), sin(a), -sin(a), cos(a)) * cen;
  vec2 cuv = (cen * cell + uRes / uScale * 0.5) * uScale / uRes;
  float ink = 1.0 - lum(cuv);
  ink = clamp((ink - 0.5) * (1.0 + (0.4)) + 0.5, 0.0, 1.0);
  float dist = length((cuv - 0.5) * vec2(aspect(), 1.0));
  float pulse = sin(dist * 9.0 - TAU * uPhase * 2.0);
  float rad = sqrt(ink) * 0.62 * (1.0 + A() * 0.28 * pulse);
  float aa = 1.2 / (cell * uScale);
  float dotm = 1.0 - smoothstep(rad - aa, rad + aa, length(g));
  // Dot Shape: the round dot squares up into a hexagon on the lattice's own
  // axes, holding the same ink area, and stops growing a hair short of the
  // cell wall, so the darks tile into a solid honeycomb with thin paper seams.
  if (shape > 0.0) {
    vec2 ag = abs(g);
    float hexd = max(ag.x, dot(ag, vec2(0.5, 0.8660254)));
    float seam = max(0.75, cell * 0.045) / cell;
    float apo = min(rad * 0.9523, 0.5 - seam);
    float sd = mix(length(g) - rad, hexd - apo, shape);
    dotm = 1.0 - smoothstep(-aa, aa, sd);
  }
  vec3 paper = mix(vec3(0.90, 0.87, 0.80), vec3(0.62, 0.57, 0.49), u_paper);
  paper += (paperTooth(uv) - 0.5) * 0.06;
  vec3 inkc = mix(vec3(0.12, 0.11, 0.10), src(cuv) * 0.85, u_color);
  return vec4(mix(paper, inkc, dotm), 1.0);
}
// Dot Shape 0 enters the body with a literal 0, so its code compiles away and
// the default is exactly the effect without it.
vec4 effect(vec2 uv) {
  if (u_shape > 0.0) return hhBody(uv, u_shape);
  return hhBody(uv, 0.0);
}`,paperstock:`
// Paper: the photo printed on crumpled, grainy stock. The sheet's creases are
// lit from one side, fibres show in the light areas, and the ink sinks a shade.
// Torn Edge: how far in from one side the tear runs, in display px, at a
// point t (display px) along that side: a slow wander, a ragged bite, and grit.
float psTear(float t, float k, float seed) {
  return k * (12.0 + 48.0 * fbm(vec2(t / 150.0, seed * 7.1)))
       + k * 9.0 * (vnoise(vec2(t / 11.0, seed * 3.3)) - 0.5)
       + k * 2.5 * (vnoise(vec2(t / 2.5, seed * 5.7)) - 0.5);
}
// The sheet was torn out. Each side tears its own ragged line, the split
// exposes a white fibrous lip of the paper's core, loose fibres stand off it,
// and beyond lies a near-black ground in the sheet's shadow. Returns what
// covers the print here and how much of it.
vec4 psTorn(float k) {
  vec2 TR = uRes / uScale;
  vec2 P = vUV * TR;
  float dL = P.x - psTear(P.y, k, 1.0);
  float dR = TR.x - P.x - psTear(P.y, k, 2.0);
  float dT = P.y - psTear(P.x, k, 3.0);
  float dB = TR.y - P.y - psTear(P.x, k, 4.0);
  float d = min(min(dL, dR), min(dT, dB));
  float taa = 0.7 / uScale;
  float lipW = (1.5 + 7.0 * vnoise(P / 23.0 + 8.0)) * smoothstep(0.0, 0.3, k);
  float inner = d - lipW + (vnoise(P * 0.7) - 0.5) * 2.0;
  float sheet = smoothstep(-taa, taa, d);
  float fuzz = smoothstep(0.62, 0.78, vnoise(P * 0.9 + 3.0)) * smoothstep(-4.0, 0.0, d);
  vec3 core = vec3(0.95, 0.94, 0.90) - (vnoise(P * 1.3) - 0.5) * 0.06;
  vec3 ground = vec3(0.05, 0.048, 0.045) * (0.9 + 0.2 * vnoise(P * 0.4));
  ground *= mix(0.45, 1.0, smoothstep(0.0, 22.0, -d));
  float a1 = 1.0 - smoothstep(-taa, taa, inner);
  float a2 = 1.0 - max(sheet, fuzz * 0.85);
  float cov = 1.0 - (1.0 - a1) * (1.0 - a2);
  return vec4((core * a1 * (1.0 - a2) + ground * a2) / max(cov, 1e-4), cov);
}
vec4 effect(vec2 uv) {
  // The tear is worked out first and laid over the print with a mix that is
  // exactly nothing at 0, so the default print is unchanged.
  vec4 torn = vec4(0.0);
  if (u_tear > 0.0) torn = psTorn(u_tear);
  vec2 p = sq(uv) * u_crumple_scale;
  // Crumple height field and its lit normal.
  float e = 0.004;
  float h  = fbm(p) + fbm(p * 2.7 + 5.0) * 0.35;
  float hx = fbm(p + vec2(e * u_crumple_scale * 10.0, 0.0)) + fbm((p + vec2(e * u_crumple_scale * 10.0, 0.0)) * 2.7 + 5.0) * 0.35;
  float hy = fbm(p + vec2(0.0, e * u_crumple_scale * 10.0)) + fbm((p + vec2(0.0, e * u_crumple_scale * 10.0)) * 2.7 + 5.0) * 0.35;
  vec3 n = normalize(vec3((h - hx) * 60.0 / max(u_flatness, 1.0), (h - hy) * 60.0 / max(u_flatness, 1.0), 1.0));
  // Motion, "the raking light": the lamp swings across the sheet and dips low
  // at each end of its arc, so the creases throw longer shadows as it passes.
  float swing = A() * sin(TAU * uPhase);
  float la = u_light_angle * TAU + swing * 1.4;
  vec3 L = normalize(vec3(cos(la), sin(la), mix(0.2, 2.5, u_light_elev) * (1.0 - 0.35 * abs(swing))));
  float shade = dot(n, L) / L.z;
  // The creases bend the print a hair.
  vec2 disp = (n.xy) * u_displace;
  vec3 c = src(uv + disp);
  // Ink sinks into paper: everything prints a shade darker.
  c = c * 0.86 + 0.015;
  c *= 1.0 + clamp(shade - 1.0, -1.0, 1.0) * 0.07 * u_crumple * u_intensity * (1.0 + 1.1 * abs(swing));
  // Fibres and grain.
  // Long fibres read stronger as well as longer; past the default, the pulp
  // turns properly fibrous.
  float fib = vnoise(PX() * vec2(0.6, 0.08) / u_fiber_scale) * vnoise(PX() * vec2(0.08, 0.6) / u_fiber_scale);
  c += (fib - 0.25) * 0.12 * u_fiber * u_intensity * (1.0 + 1.5 * max(u_fiber - 0.44, 0.0)) * sqrt(u_fiber_scale / 1.7);
  c += (hash12(floor(PX())) - 0.5) * 0.42 * (0.26) * u_intensity;
  c = mix(c, torn.rgb, torn.a);
  return vec4(clamp(c, 0.0, 1.0), 1.0);
}`},...eU},eD="shaderfx",eF=["uSrc","uRes","uTexel","uScale","uPhase","uAnim","uContrast","uBright","uDir","uDirMode","uCoverage","uSeed"],eB=null,eL=null,eI=null,eV=null,ez=null,e$=!1,eX=new Map;function eq(e,t,r,a){let o=e.createShader(t);return(e.shaderSource(o,r),e.compileShader(o),e.getShaderParameter(o,e.COMPILE_STATUS))?o:(console.error(`shaderFx ${a}:`,e.getShaderInfoLog(o)),e.deleteShader(o),null)}function eO(){(0,Q.releaseContext)(eL),(0,Q.forgetGL)(eD),(0,T.forgetSourceTex)(eV),e$=!1,eB=null,eL=null,eI=null,eV=null,ez=null,eX.clear()}let eG=`
float amSoftD(float b) { return b <= 0.25 ? ((16.0 * b - 12.0) * b + 4.0) * b : sqrt(b); }
vec3 amSetLum(vec3 c, float l) {
  c += l - luma(c);
  float L = luma(c), n = min(min(c.r, c.g), c.b), x = max(max(c.r, c.g), c.b);
  if (n < 0.0) c = L + (c - L) * L / max(L - n, 1e-5);
  if (x > 1.0) c = L + (c - L) * (1.0 - L) / max(x - L, 1e-5);
  return c;
}
vec3 amBlend(vec3 b, vec3 s, float m) {
  if (m < 0.5) return s;
  if (m < 1.5) return b * s;
  if (m < 2.5) return 1.0 - (1.0 - b) * (1.0 - s);
  if (m < 3.5) return mix(2.0 * b * s, 1.0 - 2.0 * (1.0 - b) * (1.0 - s), step(0.5, b));
  if (m < 4.5) return vec3(
      s.r <= 0.5 ? b.r - (1.0 - 2.0 * s.r) * b.r * (1.0 - b.r) : b.r + (2.0 * s.r - 1.0) * (amSoftD(b.r) - b.r),
      s.g <= 0.5 ? b.g - (1.0 - 2.0 * s.g) * b.g * (1.0 - b.g) : b.g + (2.0 * s.g - 1.0) * (amSoftD(b.g) - b.g),
      s.b <= 0.5 ? b.b - (1.0 - 2.0 * s.b) * b.b * (1.0 - b.b) : b.b + (2.0 * s.b - 1.0) * (amSoftD(b.b) - b.b));
  if (m < 5.5) return mix(2.0 * b * s, 1.0 - 2.0 * (1.0 - b) * (1.0 - s), step(0.5, s));
  if (m < 6.5) return min(vec3(1.0), b / max(1.0 - s, 1e-4));
  if (m < 7.5) return 1.0 - min(vec3(1.0), (1.0 - b) / max(s, 1e-4));
  if (m < 8.5) return min(b, s);
  if (m < 9.5) return max(b, s);
  if (m < 10.5) return abs(b - s);
  if (m < 11.5) return b + s - 2.0 * b * s;
  if (m < 12.5) return amSetLum(b, luma(s));
  return amSetLum(s, luma(b));
}`,eW=Object.fromEntries(eR.SHADER_FX_MODES.map(e=>[e,(t,r,a,o,i,n=1)=>{if(!t.source)return;let l=(0,A.effectFrame)(t);if(!function(){if(e$)return!1;if(eL&&!eL.isContextLost())return(0,Q.touchGL)(eD,eO),!0;if(eL&&eO(),"u"<typeof document)return!1;try{(eB=document.createElement("canvas")).addEventListener("webglcontextlost",e=>{e.preventDefault(),eO()}),(0,Q.touchGL)(eD,eO);let e=eB.getContext("webgl2",{alpha:!1,depth:!1,stencil:!1,premultipliedAlpha:!1,preserveDrawingBuffer:!1});if(!e||!(ez=eq(e,e.VERTEX_SHADER,eC,"vertex")))return e$=!0,!1;let t=e.createVertexArray();e.bindVertexArray(t);let r=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,r),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0);let a=e.createTexture();return e.bindTexture(e.TEXTURE_2D,a),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),eL=e,eI=t,eV=a,!0}catch(e){return console.error("shaderFx init:",e),e$=!0,!1}}())return void r.drawImage(l,0,0,a,o);let s=eL,u=eR.SHADER_FX[e].params.find(e=>e.seed),c=u&&Number(t[(0,eR.sfxKey)(e,u.k)]??u.def)||0,f=eR.SHADER_FX[e].params.find(e=>e.blend),m=f&&Number(t[(0,eR.sfxKey)(e,f.k)]??f.def)||0,d=function(e,t,r=!1,a=!1){let o=`${t}${r?"#seed":""}${a?"#blend":""}`;if(eX.has(o))return eX.get(o);let i=eR.SHADER_FX[t].params,n=i.map(e=>`uniform float u_${e.k};`).join("\n"),l=a?`${eG}
void main() { vec4 fx = effect(vUV); vec3 bl = clamp(amBlend(src(vUV), fx.rgb, u_blendmode), 0.0, 1.0); outColor = vec4(mix(srcRaw(vUV), bl, uCoverage), 1.0); }`:"void main() { vec4 fx = effect(vUV); outColor = vec4(mix(srcRaw(vUV), fx.rgb, uCoverage), 1.0); }",s=`${r?eP:ek}
uniform float uCoverage;
${n}
${eE[t]}
${l}`,u=eq(e,e.FRAGMENT_SHADER,s,t),c=null;if(u&&ez){let r=e.createProgram();if(e.attachShader(r,ez),e.attachShader(r,u),e.linkProgram(r),e.getProgramParameter(r,e.LINK_STATUS)){let t={};for(let a of eF)t[a]=e.getUniformLocation(r,a);for(let a of i)t[`u_${a.k}`]=e.getUniformLocation(r,`u_${a.k}`);c={prog:r,uni:t}}else console.error(`shaderFx ${t} link:`,e.getProgramInfoLog(r));e.deleteShader(u)}return eX.set(o,c),c}(s,e,0!==c,0!==m);if(!d)return void r.drawImage(l,0,0,a,o);(eB.width!==a||eB.height!==o)&&(eB.width=a,eB.height=o),s.activeTexture(s.TEXTURE0),s.bindTexture(s.TEXTURE_2D,eV),s.pixelStorei(s.UNPACK_FLIP_Y_WEBGL,!1);try{(0,T.uploadSourceTex)(s,eV,t,l)}catch{return}s.viewport(0,0,a,o),s.useProgram(d.prog),s.bindVertexArray(eI);let h=d.uni;s.uniform1i(h.uSrc,0),s.uniform2f(h.uRes,a,o),s.uniform2f(h.uTexel,1/a,1/o),s.uniform1f(h.uScale,Math.max(.25,n));let{amt:p,p:v}=(0,y.motionClock)(t,i);s.uniform1f(h.uPhase,p>0?v:0),s.uniform1f(h.uAnim,p);let[g,x,b]=(0,eT.scanUniform)(t.animPreset);s.uniform2f(h.uDir,g,x),s.uniform1f(h.uDirMode,b);let _=t.contrast??0;for(let r of(s.uniform1f(h.uContrast,259*(_+255)/(255*(259-_))),s.uniform1f(h.uBright,(t.brightness??0)/100),s.uniform1f(h.uCoverage,(0,w.coverageAmount)(t)),eR.SHADER_FX[e].params)){let a=t[(0,eR.sfxKey)(e,r.k)];s.uniform1f(h[`u_${r.k}`],"number"==typeof a?a:r.def)}h.uSeed&&s.uniform1f(h.uSeed,c),s.drawArrays(s.TRIANGLES,0,3),r.drawImage(eB,0,0,a,o)}]));(0,t.registerProRenderers)({stippling:r.renderStippling,liquidglass:a.renderLiquidGlass,waves:o.renderWaves,risograph:i.renderRisograph,crt:s.renderCRT,specimen:x.renderSpecimen,lattice:b.renderLattice,keycap:function(e,t,r,a,o){let i=e.source;if(!i)return;let n=$(e.kcSize,30),l=.45+1.1*$(e.kcAspect,15),s=.3*$(e.kcGap,60),u=e.sourceW||r,c=e.sourceH||a,f=Math.max(4,Math.round(Math.min(u,c)*(.008+.12*Math.pow(n,1.5)))),m=Math.max(1,Math.ceil(u/Math.max(3,f*(1-s)*l+f*s))),d=Math.max(1,Math.ceil(c/f)),h=r/m,p=a/d,v=p*s,g=Math.min(.7*h,v),x=Math.max(1,h-g),b=Math.max(1,p-v),P=Math.min(x,b)/2*$(e.kcRadius,22),E=$(e.kcBorder,25),B=E>0?Math.max(.75,.16*Math.min(x,b)*E):0,O=$(e.kcGlyph,74),G=Math.min(b*(.36+.7*O),x*(.6+1.1*O)),W=.7*$(e.kcCutoff,26),N=.8*Math.pow($(e.kcInvert,20),1.3),j=$(e.kcFocus,50),H=$(e.kcGrid,12),Y=$(e.kcScatter,20),K=.35*Math.pow($(e.kcAccent,0),1.4),J="source"===e.kcColor,Q=(0,S.keycapFontTemplate)(e.kcFont),Z=C(e.kcBg,[8,13,15]),ee=C(e.kcTint,[74,158,150]),et=(.299*Z[0]+.587*Z[1]+.114*Z[2])/255>.5,er=et?[0,0,0]:[255,255,255],ea={pitchX:h,pitchY:p,keyW:x,keyH:b,gapX:g,gapY:v,radiusPx:P,borderAmt:E,borderPx:B,fontPx:G,font:Q,bg:Z,tint:ee,far:er,accentA:C(e.kcAccentA,[242,206,74]),accentB:C(e.kcAccentB,[255,122,168])},eo=e.kcChars??"classic",ei=Array.from("custom"===eo?String(e.kcCharsCustom??"").replace(/\s+/g,"")||"ASCII":R[eo]??R.classic).slice(0,64),en=ei.length,el=function(e,t,r,a,o,i,n,l){let s=Math.max(1,Math.min(3,Math.floor(Math.min(a,o)/2))),u=Math.max(1,Math.min(1400,Math.round(t/a*s))),c=Math.max(1,Math.min(1400,Math.round(r/o*s))),f=(0,_.sampleFrame)(e,u,c);if(!f)return null;let m=new Float32Array(i*n),d=l?new Uint8ClampedArray(i*n*3):null,h=u/t,p=c/r;for(let e=0;e<n;e++){let n=Math.min(c-1,Math.floor(Math.max(0,0+e*o)*p)),l=Math.max(n+1,Math.min(c,Math.ceil(Math.min(r,0+(e+1)*o)*p)));for(let r=0;r<i;r++){let o=Math.min(u-1,Math.floor(Math.max(0,0+r*a)*h)),s=Math.max(o+1,Math.min(u,Math.ceil(Math.min(t,0+(r+1)*a)*h))),c=0,p=0,v=0,g=0;for(let e=n;e<l;e++){let t=(e*u+o)*4;for(let e=o;e<s;e++,t+=4)c+=f[t],p+=f[t+1],v+=f[t+2],g++}let x=e*i+r;c/=g,p/=g,v/=g,m[x]=(.299*c+.587*p+.114*v)/255,d&&(d[3*x]=c,d[3*x+1]=p,d[3*x+2]=v)}}return{ox:0,oy:0,lum:m,rgb:d}}(e,r,a,h,p,m,d,J);if(!el)return;let{lum:es,rgb:eu}=el,ec=m*d,ef=null;if(j>0){let t=(0,T.sourceTexKey)(e,i);if(t!==X){let e=(0,M.buildSubjectMask)(i,{tol:45,soft:45,chroma:1.5});q=e?{data:new Uint8ClampedArray(e.data),w:e.w,h:e.h}:null,X=t}if(q){ef=new Float32Array(ec);for(let e=0;e<d;e++)for(let t=0;t<m;t++){let r=Math.min(1,Math.max(0,((0,M.sampleSubject)(q,(t+.5)/m,(e+.5)/d)-.25)/.5));ef[e*m+t]=r*r*(3-2*r)}}}let[em,ed]=z(es);if(ef){let e=[];for(let t=0;t<ec;t++)ef[t]>=.5&&e.push(es[t]);if(e.length>=Math.max(20,.03*ec)){let[t,r]=z(Float32Array.from(e)),a=Math.min(1,4*j);em+=(t-em)*a,ed+=(r-ed)*a}}let eh=Math.max(.001,ed-em),ep=259*(e.contrast+255)/(255*(259-e.contrast)),ev=e.brightness/100,eg=t=>{let r=ep*(t-.5)+.5+ev;return r=r<0?0:r>1?1:r,e.invert?1-r:r};if(eu)for(let t=0;t<eu.length;t++){let r=ep*(eu[t]-128)+128+255*ev;r=r<0?0:r>255?255:r,eu[t]=e.invert?255-r:r}let ex=(0,w.coverageAmount)(e),{amt:eb,p:e_}=(0,y.animationComingSoon)("keycap")?{amt:0,p:0}:(0,y.motionClock)(e,o),ew=new Float32Array(ec);for(let e=0;e<d;e++)for(let t=0;t<m;t++){let r=e*m+t,a=(es[r]-em)/eh;if(a=eg(a<0?0:a>1?1:a),et&&(a=1-a),ef){let o=ef[r],i=.1+.5*j;a+=o*Math.min(1,2*j)*(i+(1-i)*a-a);let n=1-o;a*=Math.pow(1-j*n,1+3*j),F(t,e,13)<Math.min(1,2*j)*n&&(a=0)}ew[r]=a+1e-4*F(t,e,11)}let ey=Math.max(W,.4),eA=(e,t)=>t+(F(e%m,e/m|0,12)-.5)*.5,eS=1/0;if(N>0){let e=[];for(let t=0;t<ec;t++)ew[t]>=ey&&e.push(eA(t,ew[t]));let t=Math.round(e.length*N);t>0&&(e.sort((e,t)=>t-e),eS=e[t-1])}if(eb>0)for(let e=0;e<d;e++)for(let t=0;t<m;t++){let r=e*m+t,a=e_-(t/m*.62+e/d*.38),o=a-Math.floor(a),i=o<.22?1-o/.22:0,n=ew[r];ew[r]=Math.min(1.0001,n+.9*eb*i*Math.min(1,2.5*n))}let eM=null;if(ex<1){eM=new Uint8Array(ec);let e=[];for(let t=0;t<ec;t++)ew[t]>=W&&e.push(t);let t=e=>.75*ew[e]+.25*F(e%m,e/m|0,7);e.sort((e,r)=>t(r)-t(e));let r=Math.round(e.length*ex);for(let t=0;t<r;t++)eM[e[t]]=1}let eT=.8*Math.pow(Y,1.1),eR=1+Math.round(3*Y),ek=null;if(eT>0){let e=new Uint8Array(ec);for(let t=0;t<d;t++)for(let r=0;r<m;r++){let a=t*m+r;if(!(ew[a]<W)&&(!eM||eM[a]))for(let a=Math.max(0,r-eR);a<=Math.min(m-1,r+eR);a++)e[t*m+a]=1}ek=new Uint8Array(ec);for(let t=0;t<d;t++)for(let r=0;r<m;r++)if(e[t*m+r])for(let e=Math.max(0,t-eR);e<=Math.min(d-1,t+eR);e++)ek[e*m+r]=1}if(t.save(),t.setTransform(1,0,0,1,0,0),t.globalCompositeOperation="source-over",t.globalAlpha=1,ex<1){let o=(0,A.revealFrame)(e,r,a,null);o?t.drawImage(o,0,0,r,a):t.clearRect(0,0,r,a)}if(ex>0&&(t.globalAlpha=ex,t.fillStyle=D(Z),t.fillRect(0,0,r,a),t.globalAlpha=1),H>0&&ex>0){let e=Math.max(.6,Math.min(h,p)*(.02+.07*H));t.lineWidth=e,t.strokeStyle=D(U(Z,et||J?er:ee,.03+.55*H),ex),t.beginPath();for(let r=0;r<=m;r++){let o=Math.round(r*h)+.5*(e<1.5);t.moveTo(o,0),t.lineTo(o,a)}for(let a=0;a<=d;a++){let o=Math.round(a*p)+.5*(e<1.5);t.moveTo(0,o),t.lineTo(r,o)}t.stroke()}let eP=[h.toFixed(3),p.toFixed(3),x.toFixed(2),b.toFixed(2),P.toFixed(2),B.toFixed(2),G.toFixed(2),Q,Z.join(","),ee.join(","),ea.accentA.join(","),ea.accentB.join(","),E.toFixed(3)].join("|"),eC=!J&&112>=Math.ceil(Math.max(h,p));eC&&eP!==I&&(L.clear(),I=eP);let eU=eb>0?.08+.1*eb:0,eE=G>b||G*((0,S.keycapFontIsMono)(e.kcFont)?.62:.95)>x;for(let e=0;e<d;e++){let r=Math.round(e*p);for(let a=0;a<m;a++){let o,i,n=e*m+a,l=Math.round(a*h),s=ew[n],u=0,c=0;if(s<W||eM&&!eM[n]){if(!ek||ex<=0||F(a,e,3)>=eT*(ek[n]?1:.02))continue;o="scatter",i=k[F(a,e,4)*k.length|0],ex<1&&(t.globalAlpha=ex)}else{let t=(s-W)/Math.max(.001,1-W),r=Math.round(t*(en-1)+(F(a,e,1)-.5)*1.6);if(eU>0){let t=3*e_+F(a,e,5);t-Math.floor(t)<eU&&(r=F(a,e,6+Math.floor(t)%3)*en|0)}if(i=ei[r<0?0:r>=en?en-1:r],s>=ey&&eA(n,s)>=eS)o="inv";else if(t<.12){if(F(a,e,8)>t/.12)continue;o="bare"}else o="tile",u=(u=1+Math.floor((t-.12)/.88*6+(F(a,e,10)-.5)*3))<1?1:u>6?6:u,K>0&&F(a,e,2)<K&&(c=.62>F(a,e,9)?1:2)}if(eC)t.drawImage(function(e,t,r,a,o){let i=`${r}|${a}|${o}|${t}`,n=L.get(i);if(n)return n;(n=document.createElement("canvas")).width=Math.ceil(e.pitchX),n.height=Math.ceil(e.pitchY);let l=n.getContext("2d");return l&&V(l,e,0,0,t,r,a,o,e.tint),L.set(i,n),n}(ea,i,o,u,c),l,r);else{let e=eu?[eu[3*n],eu[3*n+1],eu[3*n+2]]:ee;eE?(t.save(),t.beginPath(),t.rect(l,r,Math.ceil(h),Math.ceil(p)),t.clip(),V(t,ea,l,r,i,o,u,c,e),t.restore()):V(t,ea,l,r,i,o,u,c,e)}"scatter"===o&&ex<1&&(t.globalAlpha=1)}}t.restore()},blueprint:O.renderBlueprint,topography:G.renderTopography,prism:W.renderPrism,marble:N.renderMarble,dreamdust:j.renderDreamdust,lightwind:H.renderLightwind,forensics:Y.renderForensics,forms:n.renderFormHalftone,halftone:l.renderHalftone,glitch:u.renderGlitch,datamosh:c.renderDatamosh,ukiyoe:f.renderUkiyoe,molten:m.renderMolten,vitrine:d.renderVitrine,starburst:h.renderStarburst,warpbloom:p.renderWarpbloom,lofi:v.renderLofi,retrostitch:g.renderRetroStitch,frostedglass:K.renderFrostedGlass,motionblur:K.renderMotionBlur,rgbsplit:K.renderRgbSplit,duotone:K.renderDuotone,edgeglow:K.renderEdgeGlow,posterize:K.renderPosterize,scanline:K.renderScanline,crosshatch:K.renderCrosshatch,neongrid:K.renderNeonGrid,ledmatrix:K.renderLedMatrix,thermal:K.renderThermal,glassorb:K.renderGlassOrb,beacon:K.renderBeacon,emboss:K.renderEmboss,halftonecmyk:J.renderPaperHalftone,lens:function(e,t,r,a,o,i=1){if(!e.source)return;if(!function(){if(es)return!1;if(eo&&!eo.isContextLost())return(0,Q.touchGL)(ec,em),!0;if(eo&&em(),"u"<typeof document)return!1;try{(ea=document.createElement("canvas")).addEventListener("webglcontextlost",e=>{e.preventDefault(),em()}),(0,Q.touchGL)(ec,em);let e=ea.getContext("webgl2",{alpha:!0,depth:!1,stencil:!1,premultipliedAlpha:!1});if(!e)return es=!0,!1;let t=ef(e,e.VERTEX_SHADER,et),r=ef(e,e.FRAGMENT_SHADER,ee);if(!t||!r)return es=!0,!1;let a=e.createProgram();if(e.attachShader(a,t),e.attachShader(a,r),e.linkProgram(a),!e.getProgramParameter(a,e.LINK_STATUS))return console.error("paperLens link:",e.getProgramInfoLog(a)),es=!0,!1;for(let t of er)eu[t]=e.getUniformLocation(a,t);let o=e.createVertexArray();e.bindVertexArray(o);let i=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,i),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0);let n=e.createTexture();return e.bindTexture(e.TEXTURE_2D,n),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),en=n,el=a,eo=e,ei=o,!0}catch(e){return console.error("paperLens init:",e),es=!0,!1}}())return void t.drawImage((0,A.effectFrame)(e),0,0,r,a);let n=eo;(ea.width!==r||ea.height!==a)&&(ea.width=r,ea.height=a),n.activeTexture(n.TEXTURE0),n.bindTexture(n.TEXTURE_2D,en),n.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,!1);try{(0,T.uploadSourceTex)(n,en,e,(0,A.effectFrame)(e))}catch{return}n.viewport(0,0,r,a),n.useProgram(el),n.bindVertexArray(ei),n.clearColor(1,1,1,0),n.clear(n.COLOR_BUFFER_BIT),n.uniform2f(eu.u_resolution,r,a),n.uniform1f(eu.u_pixelRatio,1),n.uniform1f(eu.u_originX,.5),n.uniform1f(eu.u_originY,.5),n.uniform1f(eu.u_worldWidth,0),n.uniform1f(eu.u_worldHeight,0),n.uniform1f(eu.u_fit,1),n.uniform1f(eu.u_scale,ed(e,"lensdScale",1)),n.uniform1f(eu.u_rotation,0),n.uniform1f(eu.u_offsetX,0),n.uniform1f(eu.u_offsetY,0);let{amt:l,p:s}=(0,y.motionClock)(e,o),u=2*Math.PI,c=l>0?1+.35*l*Math.sin(u*s*2):1;n.uniform1i(eu.u_image,0),n.uniform1f(eu.u_imageAspectRatio,r/a),n.uniform1f(eu.u_spread,ed(e,"lensdSpread",.6)*c),n.uniform1f(eu.u_bias,ed(e,"lensdBias",1)),n.uniform1f(eu.u_angle,ed(e,"lensdAngle",0)+(l>0?360*s:0)),n.uniform1f(eu.u_perspective,ed(e,"lensdPerspective",.1)),n.uniform1f(eu.u_count,Math.round(ed(e,"lensdCount",35))),n.uniform1f(eu.u_dispersion,ed(e,"lensdDispersion",1)),n.uniform1f(eu.u_dispersionShift,ed(e,"lensdDispShift",0)),n.uniform1f(eu.u_dispersionColor,ed(e,"lensdDispColor",.6)+(l>0?s:0)),n.uniform1f(eu.u_focusCenter,ed(e,"lensdFocusCenter",.8)),n.uniform1f(eu.u_focusEdges,ed(e,"lensdFocusEdges",1)),n.uniform1f(eu.u_swirl,ed(e,"lensdSwirl",1)),n.uniform1f(eu.u_noise,ed(e,"lensdNoise",0)),n.uniform1f(eu.u_noiseFrequency,ed(e,"lensdNoiseFreq",.25)),n.uniform1f(eu.u_noiseOffset,ed(e,"lensdNoiseOffset",0)),n.uniform1f(eu.u_lensBulge,ed(e,"lensdBulge",-1)),n.uniform1f(eu.u_lensCircle,ed(e,"lensdCircle",0)),n.uniform1f(eu.u_grainMixer,ed(e,"lensdGrainMix",0)),n.uniform1f(eu.u_grainOverlay,ed(e,"lensdGrainOverlay",0)),n.uniform1f(eu.u_imageX,ed(e,"lensdImageX",0)),n.uniform1f(eu.u_imageY,ed(e,"lensdImageY",0)),n.drawArrays(n.TRIANGLES,0,3),t.save(),t.fillStyle="#ffffff",t.fillRect(0,0,r,a),t.drawImage(ea,0,0,r,a),t.restore()},flutedglass:eh.renderPaperFluted,smudge:ep.renderSmudge,crystallize:K.renderCrystallize,mezzotint:K.renderMezzotint,pointillize:K.renderPointillize,pinch:K.renderDistort,spherize:K.renderDistort,twirl:K.renderDistort,ripple:K.renderDistort,zigzag:K.renderDistort,polar:K.renderDistort,shear:K.renderDistort,pixelsort:K.renderPixelSort,oilpaint:K.renderOilPaint,lowpoly:K.renderLowPoly,comic:K.renderComic,sketch:K.renderSketch,watercolor:K.renderWatercolor,chrome:K.renderChrome,hexmosaic:K.renderHexMosaic,stainedglass:K.renderStainedGlass,anaglyph:K.renderAnaglyph,droste:K.renderDroste,tiltshift:K.renderTiltShift,thinfilm:K.renderThinFilm,truchet:K.renderTruchet,isoextrude:K.renderIsoExtrude,cutout:function(e,t,r,a,o,i=1){let n=(0,A.effectFrame)(e)??e.source;if(!n){e.source&&t.drawImage(e.source,0,0,r,a);return}eg||(ex=(eg=document.createElement("canvas")).getContext("2d",{willReadFrequently:!0})),eb||(e_=(eb=document.createElement("canvas")).getContext("2d",{willReadFrequently:!0})),(eg.width!==r||eg.height!==a)&&(eg.width=r,eg.height=a,eb.width=r,eb.height=a);let l=e.coThreshold??45,s=e.coBlur??40,u=String(e.coStyle??"smooth"),c=e.coOutline??30,f=e.coFeather??20,m=!!e.coInvertMask,[d,h,p]=ev(String(e.coColor??"#ffffff")),[v,g,x]=ev(String(e.coBg??"#111318")),{amt:b,p:_}=(0,y.motionClock)(e,o),w=b>0?`${(0,T.sourceTexKey)(e,n)}|${r}x${a}|${l}|${s}|${u}|${c}|${f}|${m}|${d},${h},${p}|${v},${g},${x}`:"";if(b>0&&eA&&eA.key===w)return void eM(t,eA,r,a,b,_);ex.clearRect(0,0,r,a);try{ex.drawImage(n,0,0,r,a)}catch{return}let S=ex.getImageData(0,0,r,a).data,M=Math.max(48,Math.min(340,r)),R=Math.max(1,Math.round(M*a/r)),k=new Uint8Array(M*R*3);for(let e=0;e<R;e++){let t=e*a/R|0;for(let a=0;a<M;a++){let o=a*r/M|0,i=(t*r+o)*4,n=(e*M+a)*3;k[n]=S[i],k[n+1]=S[i+1],k[n+2]=S[i+2]}}let P=0,C=0,U=0,E=0,D=e=>{P+=k[3*e],C+=k[3*e+1],U+=k[3*e+2],E++};for(let e=0;e<M;e++)D(e),D((R-1)*M+e);for(let e=0;e<R;e++)D(e*M),D(e*M+M-1);let F=P/E,B=C/E,L=U/E,I=20+l/100*230,V=new Uint8Array(M*R),z=new Int32Array(M*R),$=0,X=e=>{V[e]||Math.abs(k[3*e]-F)+Math.abs(k[3*e+1]-B)+Math.abs(k[3*e+2]-L)<I&&(V[e]=1,z[$++]=e)};for(let e=0;e<M;e++)X(e),X((R-1)*M+e);for(let e=0;e<R;e++)X(e*M),X(e*M+M-1);for(;$>0;){let e=z[--$],t=e%M,r=e/M|0;t>0&&X(e-1),t<M-1&&X(e+1),r>0&&X(e-M),r<R-1&&X(e+M)}if(m)for(let e=0;e<M*R;e++)V[e]=+!V[e];let q=new Float32Array(M*R);for(let e=0;e<M*R;e++)q[e]=1e9*!!V[e];for(let e=0;e<R;e++)for(let t=0;t<M;t++){let r=e*M+t,a=q[r];t>0&&(a=Math.min(a,q[r-1]+3)),e>0&&(a=Math.min(a,q[r-M]+3)),t>0&&e>0&&(a=Math.min(a,q[r-M-1]+4)),t<M-1&&e>0&&(a=Math.min(a,q[r-M+1]+4)),q[r]=a}for(let e=R-1;e>=0;e--)for(let t=M-1;t>=0;t--){let r=e*M+t,a=q[r];t<M-1&&(a=Math.min(a,q[r+1]+3)),e<R-1&&(a=Math.min(a,q[r+M]+3)),t<M-1&&e<R-1&&(a=Math.min(a,q[r+M+1]+4)),t>0&&e<R-1&&(a=Math.min(a,q[r+M-1]+4)),q[r]=a}let O=3+c/100*.11*M*3,G=3+f/100*.05*M*3;!function(e,t,r,a){if(e_.clearRect(0,0,r,a),e_.filter=t>.2?`blur(${t}px)`:"none",e_.drawImage(eg,0,0,r,a),e_.filter="none","smooth"===e)return;let o=e_.getImageData(0,0,r,a),i=o.data;if("dither"===e){for(let e=0;e<a;e++)for(let t=0;t<r;t++){let a=(e*r+t)*4,o=(ey[(3&e)*4+(3&t)]+.5)/16-.5;for(let e=0;e<3;e++){let t=i[a+e]/255+.5*o;i[a+e]=t<=.33?0:t<=.66?128:255}}e_.putImageData(o,0,0);return}if("ascii"===e){e_.fillStyle="rgba(10,12,16,0.5)",e_.fillRect(0,0,r,a);let e=Math.max(6,Math.round(r/120));e_.font=`${e}px ui-monospace, Menlo, Consolas, monospace`,e_.textBaseline="top";for(let t=0;t+e<=a;t+=e)for(let a=0;a+e<=r;a+=e){let o=((t+(e>>1))*r+(a+(e>>1)))*4,n=(.299*i[o]+.587*i[o+1]+.114*i[o+2])/255,l=ew[Math.min(ew.length-1,n*ew.length|0)];" "!==l&&(e_.fillStyle=`rgb(${i[o]},${i[o+1]},${i[o+2]})`,e_.fillText(l,a,t))}}}(u,s/100*22,r,a);let W=e_.getImageData(0,0,r,a).data,N=t.createImageData(r,a),j=N.data,H=(e,t)=>{let o=e*M/r-.5,i=t*R/a-.5,n=0|o,l=0|i;n<0?n=0:n>M-2&&(n=M-2),l<0?l=0:l>R-2&&(l=R-2);let s=o-n<0?0:o-n>1?1:o-n,u=i-l<0?0:i-l>1?1:i-l,c=l*M+n,f=q[c]+(q[c+1]-q[c])*s;return f+(q[c+M]+(q[c+M+1]-q[c+M])*s-f)*u},Y=b>0?new ImageData(r,a):null,K=Y?Y.data:null;for(let e=0;e<a;e++)for(let t=0;t<r;t++){let a=(e*r+t)*4,o=H(t,e),i=v,n=g,l=x;if(o<=1.5)i=W[a],n=W[a+1],l=W[a+2],K&&(K[a]=i,K[a+1]=n,K[a+2]=l,K[a+3]=255);else if(o<=O){let e=(O-o)/G;i=v+(d-v)*(e=e<0?0:e>1?1:e),n=g+(h-g)*e,l=x+(p-x)*e,K&&(K[a]=d,K[a+1]=h,K[a+2]=p,K[a+3]=255*e)}j[a]=i,j[a+1]=n,j[a+2]=l,j[a+3]=255}if(!Y)return void t.putImageData(N,0,0);let J=0,Q=0,Z=0;for(let e=0;e<a;e+=4)for(let t=0;t<r;t+=4)K[(e*r+t)*4+3]>128&&(J+=t,Q+=e,Z++);let ee=document.createElement("canvas");ee.width=r,ee.height=a,ee.getContext("2d").putImageData(Y,0,0),eM(t,eA={key:w,canvas:ee,bg:`rgb(${v},${g},${x})`,cx:Z?J/Z:r/2,cy:Z?Q/Z:a/2},r,a,b,_)},flowfield:K.renderFlowField,engraving:K.renderEngraving,gradientmap:K.renderGradientMap,warhol:K.renderWarhol,shatter:K.renderShatter,gaussianblur:K.renderGaussianBlur,radialblur:K.renderRadialBlur,...eW}),e.s([],52872)}],
[[60282], e=>{"use strict";var t=e.i(88884),a=e.i(69160),o=e.i(81372),r=e.i(97219),i=e.i(65443);let n=`#version 300 es
layout(location=0) in vec2 aPos;
out vec2 vUV;
void main() {
  vUV = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`,s=`
uniform float uContrast;
uniform float uBright;
uniform float uInvert;
vec3 srcAt(sampler2D t, vec2 uv) {
  vec3 c = texture(t, clamp(uv, 0.0, 1.0)).rgb;
  c = (c - 0.501961) * uContrast + 0.501961 + uBright;
  c = clamp(c, 0.0, 1.0);
  if (uInvert > 0.5) c = 1.0 - c;
  return c;
}`,l=`#version 300 es
precision highp float;
in vec2 vUV;
out vec4 outColor;
uniform sampler2D uSrc;
uniform vec2  uRes;
uniform float uTime;
uniform float uAnimated;   // ANIMATION DEPTH 0..1 (Animation Intensity): how far
                           // the break/heal cycle is allowed to swing away from
                           // the still frame's full corruption. 0 = the still.
uniform float uCoverage;   // 0..1 band height (this engine's own control)
uniform float uCov;        // 0..1 MASTER Coverage: how much corruption happens
uniform float uPosition;   // 0..1 band vertical center
uniform float uDisplace;   // 0..1 slice tear
uniform float uSplit;      // 0..1 rgb aberration
uniform float uBlocks;     // 0..1 macroblock datamosh corruption

uniform float uSpectrum;   // 0..1 rainbow injection
uniform float uNoise;      // 0..1 digital grain
uniform float uDesat;      // 0..1 base desaturation
uniform float uSeed;       // layout seed
uniform sampler2D uSubject; // r = subject mask (1 inside object, 0 backdrop)
uniform float uConfine;    // 0..1 clamp corruption onto the subject
${s}

const vec3 LUMA = vec3(0.299, 0.587, 0.114);

float hash11(float p) {
  p = fract(p * 0.1031);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}
float hash21(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
vec3 hsv2rgb(vec3 c) {
  vec3 p = abs(fract(c.xxx + vec3(0.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0);
  return c.z * mix(vec3(1.0), clamp(p - 1.0, 0.0, 1.0), c.y);
}

void main() {
  vec2 uv = vUV;

  // ── Animation: "Loss of Sync" ──
  // ONE fixed-position cycle per animSpeed: a clean NORMAL frame, then a small
  // corruption grows in, horizontal data blocks tear + FREEZE at the peak while
  // the RGB channels pull apart, then the image RECONSTRUCTS back to clean and
  // holds — a corrupted GPU frame coming apart and healing. The band corrupts
  // IN PLACE; it never rolls or drifts around. Static (animation off) shows the
  // full effect (corr = 1).
  float corr = 1.0;   // corruption strength this frame (0 = clean, 1 = full break)
  float peak = 0.0;   // 1 only through the violent middle of the cycle
  float churn = 0.0;  // layout reseed steps (only while corrupting)
  if (uAnimated > 0.0) {
    float p = fract(uTime);                        // cycle progress, one per animSpeed
    float up = smoothstep(0.12, 0.42, p);          // small corruption grows in
    float down = 1.0 - smoothstep(0.60, 0.86, p);  // reconstruct back to clean
    corr = min(up, down);                          // trapezoid: clean → break → clean
    peak = smoothstep(0.38, 0.48, p) * (1.0 - smoothstep(0.64, 0.72, p));
    // Unstable flicker at the peak so the break stutters instead of swelling.
    // Both reseed clocks below run on the cycle phase p, not on uTime, so every
    // cycle replays the same stutter and a GIF of whole cycles loops without a
    // jump. Cycle 0 is unchanged (p = uTime there).
    float flick = 0.65 + 0.35 * step(0.5, hash11(floor(p * 22.0) + uSeed));
    corr *= mix(1.0, flick, peak);
    // DEPTH. The still frame is FULL corruption (corr 1); the animation is the
    // swing down to clean and back. So the intensity is how deep that swing
    // cuts — at 0 corr pins to 1 and the break sits exactly where the paused
    // frame has it, at 1 the band heals all the way to clean.
    corr = mix(1.0, corr, uAnimated);
    peak *= uAnimated;
    churn = floor(p * 14.0 * uAnimated) * step(0.02, corr);
  }
  float seed = uSeed + churn;
  float center = uPosition;                         // FIXED — no drift, corrupts in place

  // Per-effect amounts scale with the cycle (identity when static: corr = 1).
  float dsp = uDisplace * corr;
  float spl = uSplit * (0.35 + 0.65 * corr);        // channels separate at the peak
  float spc = uSpectrum * corr;
  float nz  = uNoise * (0.4 + 0.6 * corr);

  // ── Glitch field: a ragged horizontal band + scattered corrupt blocks ──
  // Coverage is quartic-boosted at the top of its range: the low/mid half keeps
  // the tight band look, the last third opens up past full-frame height (the
  // band needs 2.0 to cover the image from any Position) so Coverage = 100
  // corrupts the ENTIRE frame, not a strip.
  float cov = clamp(uCoverage, 0.0, 1.0);
  float cov4 = cov * cov * cov * cov;
  float bandH = 0.04 + cov * 0.55 + cov4 * 1.75;
  float dBand = abs(uv.y - center);
  float band = 1.0 - smoothstep(bandH * 0.5 - 0.015, bandH * 0.5 + 0.03, dBand);
  // Full-coverage blend: raggedness and subject confinement both punch holes in
  // the field, so they dissolve as Coverage approaches 100 → solid full-frame.
  float full = smoothstep(0.72, 1.0, cov);
  // Ragged sliced edges: some rows extend, some cut short.
  float rowN = floor(uv.y * 90.0);
  float rag = 0.55 + 0.45 * step(0.25, hash11(rowN * 1.7 + seed));
  band *= mix(rag, 1.0, full);

  // ── Subject confinement: clamp the corruption onto the detected object so it
  // stops leaking onto the (flat) backdrop. uConfine=0 keeps the full band. ──
  float subj = texture(uSubject, uv).r;
  band *= mix(1.0, subj, uConfine * (1.0 - full));

  // Master Coverage closes the corruption field itself (the band never goes to
  // zero height on its own), so everything gated on it — tears, frozen strips,
  // block corruption, spectral streaks, scanline darkening — retreats with it.
  float field = clamp(band, 0.0, 1.0) * uCov;

  // ── Per-slice horizontal tearing ──
  float sliceH = mix(46.0, 7.0, uDisplace);
  float slice = floor(uv.y * uRes.y / sliceH);
  float isActive = step(0.55, hash11(slice * 1.13 + seed * 0.7));
  float dx = (hash11(slice * 2.31 + seed) - 0.5) * dsp * 0.22 * field * isActive;

  vec2 suv = uv + vec2(dx, 0.0);

  // Some active slices FREEZE: they repeat their top row (a stuck data strip)
  // instead of live content — the frozen-scanline hang of a desynced frame.
  // Gated by the cycle so freezing only happens while corrupting.
  float frozen = step(0.72, hash11(slice * 3.7 + seed)) * step(0.35, corr) * field;
  float sliceTopY = slice * sliceH / uRes.y;
  suv.y = mix(suv.y, sliceTopY, frozen);

  // ── Macroblocks: rectangular datamosh corruption inside the band. Each cell
  // of a coarse grid is hashed; "active" cells rip their sampled content
  // sideways (hard-edged, no AA → crisp blocks) and get flagged for a colour
  // corruption pass below. This is the signature of the reference look: chunky
  // channel-swapped / spectral rectangles sliced across the face.
  vec2 guv = suv;
  float blkCorrupt = 0.0;      // 1 = block flagged for colour corruption
  float blkR = 0.0;            // per-block hash (drives its corruption flavour)
  if (uBlocks > 0.001) {
    // Non-square cells (wider than tall) → tear-shaped blocks. Denser as uBlocks↑.
    float bw = mix(0.24, 0.05, uBlocks);
    float bh = mix(0.14, 0.032, uBlocks);
    vec2 bcell = floor(vec2(uv.x / bw, (uv.y - center) / bh));
    blkR = hash21(bcell + seed * 3.37);
    // Activation scales with the cycle: blocks vanish on the clean frame and
    // pop back (reseeded → different layout) as corruption returns.
    float isActiveBlock = step(1.0 - uBlocks * 0.7 * corr, blkR) * step(0.12, band);
    // Datamosh: displace the block's sample by a hashed vector (mostly sideways).
    float shx = (hash11(blkR * 11.3) - 0.5) * 0.30 * uBlocks;
    float shy = (hash11(blkR * 17.1) - 0.5) * 0.06 * uBlocks;
    guv += vec2(shx, shy) * isActiveBlock;
    blkCorrupt = isActiveBlock * step(0.45, hash11(blkR * 5.0));
  }

  // ── RGB channel split (samples the block-displaced UV) ──
  float ab = spl * 0.02 * field + spl * 0.003;
  vec3 c;
  c.r = srcAt(uSrc, guv + vec2(ab, 0.0)).r;
  c.g = srcAt(uSrc, guv).g;
  c.b = srcAt(uSrc, guv - vec2(ab, 0.0)).b;

  // ── Base: desaturate the whole frame, keep more color inside the field ──
  float lum = dot(c, LUMA);
  vec3 gray = vec3(lum);
  vec3 col = mix(c, gray, uDesat * (1.0 - field * 0.7));

  // ── Macroblock colour corruption: flagged blocks get a hard channel rotate +
  // posterize (flat datamosh block), and a fraction are flooded with a solid
  // spectral colour. Crisp, high-chroma rectangles — the reference's core.
  if (blkCorrupt > 0.5) {
    vec3 sw = (hash11(blkR * 9.0) > 0.5) ? col.gbr : col.brg;   // channel rotate
    vec3 q = floor(sw * 5.0) / 5.0 + 0.05;                       // posterize → flat
    vec3 inj = hsv2rgb(vec3(fract(blkR * 2.3 + seed * 0.11), 0.9, 0.55 + 0.45 * lum));
    q = mix(q, inj, step(0.68, hash11(blkR * 4.0)));             // some → solid colour
    col = mix(col, q, 0.85);
  }

  // ── Spectrum: rainbow streaks inside the band (hue varies with x) ──
  float specHue = fract(uv.x * 3.0 + seed * 0.17);
  vec3 spec = hsv2rgb(vec3(specHue, 0.85, 1.0));
  float specAmt = spc * band * step(0.8, hash11(rowN * 3.1 + seed));
  col = mix(col, spec * (0.5 + 0.5 * lum + 0.3), specAmt);

  // ── Fine digital noise (heavier inside the field) ──
  if (uNoise > 0.001) {
    float n = hash21(vUV * uRes + vec2(fract(seed) * 137.0, fract(seed * 0.7) * 79.0));
    col += (n - 0.5) * nz * 0.25 * (0.3 + 0.7 * field);
  }

  // Subtle digital scanline darkening inside the band.
  col *= 1.0 - 0.12 * field * step(0.5, fract(uv.y * uRes.y * 0.5));

  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`,c=!1,u=null,h=null,f=null,d=null,m=null,p=null,g={};function v(e,t,a){let o=e.createShader(t);return(e.shaderSource(o,a),e.compileShader(o),e.getShaderParameter(o,e.COMPILE_STATUS))?o:(console.error("glitch shader:",e.getShaderInfoLog(o)),null)}let x="glitch";function b(){(0,r.releaseContext)(h),(0,r.forgetGL)(x),c=!1,u=null,h=null,f=null,d=null,m=null,p=null}e.s(["renderGlitch",0,function(e,s,w,y,T,A=1){if(!e.source)return;if(!function(){if(c)return!1;if(h&&!h.isContextLost())return(0,r.touchGL)(x,b),!0;h&&b();try{(u=document.createElement("canvas")).addEventListener("webglcontextlost",e=>{e.preventDefault(),b()}),(0,r.touchGL)(x,b);let e=u.getContext("webgl2",{alpha:!1,antialias:!1,depth:!1,stencil:!1,premultipliedAlpha:!1});if(!e)return c=!0,!1;let t=v(e,e.VERTEX_SHADER,n),a=v(e,e.FRAGMENT_SHADER,l);if(!t||!a)return c=!0,!1;let o=e.createProgram();if(e.attachShader(o,t),e.attachShader(o,a),e.linkProgram(o),!e.getProgramParameter(o,e.LINK_STATUS))return console.error("glitch link:",e.getProgramInfoLog(o)),c=!0,!1;for(let t of["uSrc","uRes","uTime","uAnimated","uCoverage","uPosition","uDisplace","uSplit","uBlocks","uSpectrum","uNoise","uDesat","uSeed","uCov","uContrast","uBright","uInvert","uSubject","uConfine"])g[t]=e.getUniformLocation(o,t);let i=e.createVertexArray();e.bindVertexArray(i);let s=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,s),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0);let w=e.createTexture();e.bindTexture(e.TEXTURE_2D,w),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE);let y=e.createTexture();return e.bindTexture(e.TEXTURE_2D,y),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),d=w,m=y,p=o,h=e,f=i,!0}catch(e){return console.error("glitch init:",e),c=!0,!1}}())return void s.drawImage((0,t.effectFrame)(e),0,0,w,y);let E=h;(u.width!==w||u.height!==y)&&(u.width=w,u.height=y),E.activeTexture(E.TEXTURE0),E.bindTexture(E.TEXTURE_2D,d),E.pixelStorei(E.UNPACK_FLIP_Y_WEBGL,!0);try{E.texImage2D(E.TEXTURE_2D,0,E.RGBA,E.RGBA,E.UNSIGNED_BYTE,(0,t.effectFrame)(e))}catch{return}let R=(0,o.buildSubjectMask)(e.source);E.activeTexture(E.TEXTURE1),E.bindTexture(E.TEXTURE_2D,m),R?(E.pixelStorei(E.UNPACK_FLIP_Y_WEBGL,!0),E.texImage2D(E.TEXTURE_2D,0,E.RGBA,R.w,R.h,0,E.RGBA,E.UNSIGNED_BYTE,R.data)):E.texImage2D(E.TEXTURE_2D,0,E.RGBA,1,1,0,E.RGBA,E.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));let S=259*(e.contrast+255)/(255*(259-e.contrast)),_=e.animated&&null!=T?T/Math.max(300,e.animSpeed||3e3):0;E.bindVertexArray(f),E.bindFramebuffer(E.FRAMEBUFFER,null),E.viewport(0,0,w,y),E.useProgram(p),E.uniform1i(g.uSrc,0),E.uniform2f(g.uRes,w,y),E.uniform1f(g.uTime,_),E.uniform1f(g.uAnimated,(0,i.animAmount)(e,T));let C=(0,a.coverageAmount)(e);E.uniform1f(g.uCoverage,(e.glitchCoverage??35)/100),E.uniform1f(g.uCov,C),E.uniform1f(g.uPosition,(e.glitchPosition??30)/100),E.uniform1f(g.uDisplace,(e.glitchDisplace??55)/100*C),E.uniform1f(g.uSplit,(e.glitchSplit??60)/100*C),E.uniform1f(g.uBlocks,(e.glitchBlocks??55)/100*C),E.uniform1f(g.uSpectrum,(e.glitchSpectrum??70)/100*C),E.uniform1f(g.uNoise,(e.glitchNoise??20)/100*C),E.uniform1f(g.uDesat,(e.glitchDesat??85)/100*C),E.uniform1i(g.uSubject,1),E.uniform1f(g.uConfine,+!!R),E.uniform1f(g.uSeed,(e.glitchSeed??3)*1.7),E.uniform1f(g.uContrast,S),E.uniform1f(g.uBright,e.brightness/100+.25*C),E.uniform1f(g.uInvert,+!!e.invert),E.drawArrays(E.TRIANGLES,0,3),s.drawImage(u,0,0)}])}],
[[61008], e=>{"use strict";var t=e.i(85537);let i=[...t.SHADER_FX_KEYS,"renderMode","fontSize","charSet","coverage","edgeEmphasis","darkThreshold","bgMode","bgSolidColor","bgBlur","bgOpacity","charOpacity","brightness","contrast","invert","invertImage","randomChars","levelsInBlack","levelsInWhite","levelsGamma","levelsOutBlack","levelsOutWhite","levelsChannel","curvesRgb","curvesR","curvesG","curvesB","levelsEnabled","curvesEnabled","mosaicShape","shape3dCellSize","shape3dHSpacing","shape3dVSpacing","shape3dTopShade","shape3dLightShade","shape3dDarkShade","shape3dOutline","shape3dFlip","stippleShape","stippleDotSize","stippleSizeJitter","waveSheen","waveGrain","waveAngle","waveWeave","waveChop","risoRegOffset","risoLevels","risoAngle","risoChroma","formShape","formPower","formScale","formRadius","formRays","formMouse","formSpring","formOriginX","formOriginY","formJitter","formSeed","htTexture","htShape","htAngle","htContrast","htSpread","htSharpness","htColorMode","htInk","htPaper","ukPalette","ukColorSteps","ukInkStrength","ukEdgeThickness","ukGradient","ukPaperGrain","ukHalftone","ukInkBleed","ukPrintOffset","ukTextureScale","moltenPalette","moltenFlow","moltenViscosity","moltenDrip","moltenSheen","moltenRelief","moltenHeat","moltenGrain","moltenContrast","moltenLight","moltenColorA","moltenColorB","vitrinePanel","vitrineSeam","vitrineRefract","vitrineFlow","vitrineViscosity","vitrineSheen","vitrineLight","starburstCenterX","starburstCenterY","starburstLength","starburstCore","starburstStreaks","starburstSpin","starburstVignette","starburstChroma","warpbloomCenterX","warpbloomCenterY","warpbloomStrength","warpbloomFocus","warpbloomBloom","warpbloomTwist","datumFragment","datumBlockScale","datumBoxCount","datumLineAlpha","datumLabels","datumColorMode","lofiBlur","lofiGrain","lofiBloom","lofiSaturation","lofiWarmth","lofiVignette","stitchWeave","stitchScreen","stitchRegister","stitchInk","stitchFade","stitchGrain","stitchVignette","textEnabled","textContent","textFont","textSize","textWeight","textItalic","textColor","textAlign","textX","textY","textOpacity","textTracking","textShadow","textShadowType","textShadowX","textShadowY","textShadowBlur","textShadowSpread","textShadowColor","textShadowOpacity","textBoxW","frostScale","frostScatter","frostHaze","frostMilk","frostGrain","frostTint","motionPath","motionAmount","motionAngle","rgbAmount","rgbAngle","rgbFalloff","rgbBalance","duoShadow","duoHighlight","duoMidpoint","duoContrast","egThreshold","egIntensity","egBg","egWidth","egFalloff","posterizeLevels","crystalCells","crystalJitter","crystalOutline","crystalSeed","mezzoType","mezzoDensity","mezzoContrast","mezzoColor","pointCell","pointFill","pointJitter","pointShape","pointBg","distortAmount","distortRadius","distortCenterX","distortCenterY","distortWavelength","distortRidges","distortPeriod","distortPolarMode","psortDir","psortLow","psortHigh","psortKey","psortOrder","psortMaxLen","oilBrush","oilDetail","oilLevels","lpDensity","lpEdgeBias","lpStroke","lpSeed","cmLevels","cmInk","cmThreshold","cmThickness","cmSmooth","skScale","skTau","skPhi","skThreshold","skShading","skPen","wcWash","wcWobble","wcEdge","wcGrain","wcPigment","chBands","chSmooth","chLight","chShine","chTint","hexSize","hexOrient","hexGrout","hexGroutColor","sgCells","sgLead","sgSaturation","sgGlow","sgJitter","sgPattern","sgColorMode","sgPalette","agDisparity","agFocus","agDepthBlur","agScheme","drZoom","drTwist","drSpin","drCenterX","drCenterY","tsFocus","tsWidth","tsBlur","tsAngle","tsSat","gbAmount","rbMode","rbAmount","rbCenterX","rbCenterY","tfThickness","tfBands","tfSwirl","tfSheen","tfHue","trTile","trStyle","trWeight","trTone","trColor","ceCell","ceHeight","ceGap","ceLight","ceColor","ceRotate","cePitch","ceZoom","ceProject","ceOffX","ceOffY","coThreshold","coBlur","coStyle","coOutline","coFeather","coColor","coBg","coInvertMask","kcSize","kcGap","kcAspect","kcFocus","kcRadius","kcBorder","kcGlyph","kcCutoff","kcInvert","kcGrid","kcScatter","kcAccent","kcAccentA","kcAccentB","kcColor","kcFont","kcBg","kcTint","kcChars","kcCharsCustom","ffDensity","ffLength","ffWeight","ffSwirl","ffColor","enSpacing","enWave","enRelief","enContrast","enColor","gmPalette","gmMix","gmContrast","gmMidpoint","gmBands","gmStops","whGrid","whLevels","whContrast","whGap","whPalette","shFocusX","shFocusY","shCracks","shSpread","shSeam","scanSpacing","scanDarkness","scanDrift","scanThickness","scanBloom","scanTint","hatchScale","hatchInk","hatchPaper","hatchWeight","hatchDarkness","hatchAngle","gridScale","gridGlow","gridColor","gridWarp","gridSolve","gridConfine","ledScale","ledGlow","ledColor","ledColorMode","ledType","ledBg","ledBrightness","thermalPalette","thermalSensitivity","thermalBleed","thermalNoise","thermalScale","thermalSolarize","beaconScale","beaconBloomIntensity","beaconBloomRadius","beaconBloomOpacity","beaconDecay","beaconAngle","beaconAuto","beaconColorMode","beaconSpacing","asciiStudio","asciiColorMode","asciiPalette","asciiBandSpread","asciiExtractK","asciiSat","asciiVibrance","asciiHue","asciiTint","asciiTintAmt","asciiBlack","asciiWhite","asciiGamma","asciiLvContrast","asciiPosterize","asciiLvInvert","asciiAnimPreset","asciiAnimSpeed","asciiAnimAmp","asciiAnimFreq","asciiAnimDir","asciiAnimCx","asciiAnimCy","asciiAnimSpatial","asciiDrift","asciiConfetti","asciiConfettiSeed","asciiConfettiSize","asciiPalWave","asciiPalWaveBlend","asciiGlyphKind","asciiMixMode","asciiShapeCombo","embossDepth","embossSweep","embossShine","embossColor","embossTint","embossDetail","cmykAngle","cmykGain","lensBulge","lensDispersion","lensSwirl","lensZoom","lensdSpread","lensdBias","lensdAngle","lensdPerspective","lensdCount","lensdDispersion","lensdDispShift","lensdDispColor","lensdFocusCenter","lensdFocusEdges","lensdSwirl","lensdNoise","lensdNoiseFreq","lensdNoiseOffset","lensdBulge","lensdCircle","lensdGrainMix","lensdGrainOverlay","lensdImageX","lensdImageY","lensdScale","fgShape","fgDistShape","fgSize","fgShadows","fgHighlights","fgAngle","fgDistortion","fgShift","fgStretch","fgBlur","fgEdges","fgMargin","fgGrainMixer","fgGrainOverlay","hcColorBack","hcC","hcM","hcY","hcK","hcType","hcSize","hcMinDot","hcContrast","hcSoftness","hcGridNoise","hcGainC","hcGainM","hcGainY","hcGainK","hcFloodC","hcFloodM","hcFloodY","hcFloodK","hcGrainMixer","hcGrainSize","hcGrainOverlay","hcScale","orbSize","orbX","orbY","orbRefraction","orbChroma","orbBg","orbRim","dissolveScale","dissolveX","dissolveY","dissolveAmount","dissolveSpread","dissolveGap","dissolveDirection","dissolveDetect","dissolveSeed","crtPalette","crtHue","crtMask","crtPitch","crtScanlines","crtGlow","crtCurvature","crtVignette","crtNoise","crtAberration","crtIntensity","crtPersistence","specimenGridSize","specimenGap","specimenRadius","specimenSwatchCount","specimenOverlay","specimenDots","specimenGridLines","specimenConnectors","specimenBoxSize","specimenBoxWeight","specimenSeed","specimenLabelSize","specimenBoxColor","specimenBlur","smudgeStrength","smudgeRadius","smudgeColor","smudgeReveal","smudgeColorA","smudgeColorB","specimenManual","specimenBoxes","forensicsIntensity","forensicsContrast","forensicsEdge","forensicsNoise","forensicsChroma","forensicsScanSpeed","forensicsRegions","forensicsShape","forensicsSize","forensicsSoftness","forensicsSeed","forensicsOverlay","forensicsAscii","forensicsManual","forensicsBoxes","glitchCoverage","glitchPosition","glitchDisplace","glitchSplit","glitchBlocks","glitchSpectrum","glitchNoise","glitchDesat","glitchSeed","dmBlock","dmDisplace","dmScatter","dmSmear","dmSplit","dmGrain","dmDuotone","dmPalette","dmSeed","dmIntensity","latticeResolution","latticeThreshold","latticeNodeSize","latticeWireThickness","latticeWireOpacity","latticeConnections","latticeColorMode","latticeBloom","latticeDimming","latticeConfine","latticeBlur","schematicColorMode","schematicColor","schematicInvertImage","blueprintTheme","blueprintSensitivity","blueprintThickness","blueprintSpeckle","blueprintGrid","topographyTheme","topographyColor","topographyElevation","topographyDensity","topographyFlow","prismTheme","prismFacets","prismRefraction","prismDispersion","marbleTheme","marbleTurbulence","marbleViscosity","marbleDetail","dreamDensity","dreamThreshold","dreamSoftness","dreamGrain","dreamDispersion","dreamSwirl","dreamGlow","dreamColorMode","dreamPalette","lightwindLength","lightwindAngle","lightwindThreshold","lightwindGlow","lightwindDecay","lightwindWave","glassStyle","glassRefraction","glassReflection","glassDispersion","glassFrost","glassFog","glassAngle","glassDepth","glassSplay","glassReedWave","shapesKind","shapesMods","shapesColorMode","shapesJitter","shapesThreshold","shapesPosterize","shapesHSpacing","shapesVSpacing","discoUniformity","discoSeed","lights","lightsEnabled","blendMode","overlayColor","overlayOpacity","overlayBlend","grayscale","saturation","hue","vibrance","gradientMap","gradientMapAmount","animated","animSpeed","animIntensity","animRandomness","animPreset","animType","shimmerDir","ditherAlgo","ditherPalette","ditherScale","ditherStrength","ditherContrast","ditherThreshold","ditherCellSize","ditherAngle","ditherOffsetX","ditherOffsetY","ditherChromaMode","ditherAnimate","ditherAnimDir","ditherShimmer","ditherAnimSpeed","ditherCustomPalette","depthEnabled","depthParallax","depthParallaxSpeed","depthFog","depthScale"],o={...t.SHADER_FX_DEFAULTS,renderMode:"characters",htTexture:"dots",htShape:"square",htAngle:15,htContrast:50,htSpread:0,htSharpness:70,htColorMode:"mono",htInk:"#141414",htPaper:"#f4f1e8",fontSize:11,charSet:"@#S08Xx+=-;:. ",coverage:100,edgeEmphasis:0,darkThreshold:30,bgMode:"blur",bgSolidColor:"#000000",bgBlur:8,bgOpacity:100,charOpacity:100,brightness:0,contrast:20,invert:!1,invertImage:!1,levelsInBlack:0,levelsInWhite:255,levelsGamma:1,levelsOutBlack:0,levelsOutWhite:255,levelsChannel:"rgb",curvesRgb:[{x:0,y:0},{x:1,y:1}],curvesR:[{x:0,y:0},{x:1,y:1}],curvesG:[{x:0,y:0},{x:1,y:1}],curvesB:[{x:0,y:0},{x:1,y:1}],levelsEnabled:!1,curvesEnabled:!1,randomChars:!1,mosaicShape:"square",shape3dCellSize:12,shape3dHSpacing:100,shape3dVSpacing:100,shape3dTopShade:135,shape3dLightShade:100,shape3dDarkShade:55,shape3dOutline:0,shape3dFlip:!1,stippleShape:"circle",stippleDotSize:170,stippleSizeJitter:30,waveSheen:65,waveGrain:45,waveAngle:30,waveWeave:0,waveChop:50,risoRegOffset:35,risoLevels:6,risoAngle:0,risoChroma:200,formShape:"flower",formPower:60,formScale:100,formRadius:50,formRays:6,formMouse:!0,formSpring:5,formOriginX:50,formOriginY:50,textEnabled:!1,textContent:"ASCII MAGIC",textFont:"Inter",textSize:8,textWeight:600,textItalic:!1,textColor:"#ffffff",textAlign:"center",textX:.5,textY:.85,textOpacity:100,textTracking:0,textShadow:!0,textShadowType:"realistic",textShadowX:0,textShadowY:8,textShadowBlur:16,textShadowSpread:0,textShadowColor:"#000000",textShadowOpacity:45,textBoxW:0,frostScale:100,frostScatter:45,frostHaze:40,frostMilk:14,frostGrain:18,frostTint:"#ffffff",motionPath:[],motionAmount:35,motionAngle:0,rgbAmount:40,rgbAngle:0,rgbFalloff:0,rgbBalance:50,duoShadow:"#1a1636",duoHighlight:"#f5c542",duoMidpoint:50,duoContrast:100,formJitter:0,formSeed:1,egThreshold:30,egIntensity:120,egBg:80,egWidth:0,egFalloff:100,posterizeLevels:6,crystalCells:24,crystalJitter:70,crystalOutline:0,crystalSeed:0,mezzoType:"lines",mezzoDensity:40,mezzoContrast:80,mezzoColor:"source",pointCell:15,pointFill:83,pointJitter:60,pointShape:"circle",pointBg:"black",distortAmount:50,distortRadius:100,distortCenterX:50,distortCenterY:50,distortWavelength:40,distortRidges:20,distortPeriod:100,distortPolarMode:"rect2polar",psortDir:"horizontal",psortLow:25,psortHigh:80,psortKey:"brightness",psortOrder:"asc",psortMaxLen:0,oilBrush:6,oilDetail:100,oilLevels:0,lpDensity:1640,lpEdgeBias:100,lpStroke:8,lpSeed:0,cmLevels:5,cmInk:90,cmThreshold:45,cmThickness:1,cmSmooth:40,skScale:2,skTau:100,skPhi:60,skThreshold:52,skShading:54,skPen:!0,wcWash:45,wcWobble:40,wcEdge:55,wcGrain:30,wcPigment:60,chBands:6,chSmooth:50,chLight:135,chShine:60,chTint:"steel",hexSize:16,hexOrient:"pointy",hexGrout:0,hexGroutColor:"black",sgCells:26,sgLead:2,sgSaturation:60,sgGlow:40,sgJitter:70,sgPattern:"shards",sgColorMode:"source",sgPalette:"",agDisparity:40,agFocus:50,agDepthBlur:60,agScheme:"redcyan",drZoom:3,drTwist:20,drSpin:0,drCenterX:50,drCenterY:50,tsFocus:50,tsWidth:28,tsBlur:45,tsAngle:0,tsSat:145,gbAmount:40,rbMode:"zoom",rbAmount:40,rbCenterX:50,rbCenterY:50,tfThickness:40,tfBands:45,tfSwirl:55,tfSheen:80,tfHue:0,trTile:0,trStyle:"arcs",trWeight:30,trTone:0,trColor:"source",ceCell:55,ceHeight:55,ceGap:12,ceLight:55,ceColor:"source",ceRotate:45,cePitch:32,ceZoom:100,ceProject:"iso",ceOffX:50,ceOffY:50,coThreshold:45,coBlur:40,coStyle:"smooth",coOutline:30,coFeather:20,coColor:"#ffffff",coBg:"#111318",coInvertMask:!1,kcSize:30,kcGap:60,kcAspect:15,kcFocus:50,kcRadius:22,kcBorder:25,kcGlyph:74,kcCutoff:26,kcInvert:20,kcGrid:12,kcScatter:20,kcAccent:0,kcAccentA:"#f2ce4a",kcAccentB:"#ff7aa8",kcColor:"tint",kcFont:"geistmono",kcBg:"#080d0f",kcTint:"#4a9e96",kcChars:"classic",kcCharsCustom:"ASCII",ffDensity:6e3,ffLength:46,ffWeight:100,ffSwirl:0,ffColor:"source",enSpacing:20,enWave:71,enRelief:32,enContrast:30,enColor:"ink",gmPalette:"inferno",gmMix:100,gmContrast:30,gmMidpoint:50,gmBands:0,gmStops:"",whGrid:3,whLevels:4,whContrast:43,whGap:13,whPalette:"pop",shFocusX:50,shFocusY:42,shCracks:100,shSpread:30,shSeam:14,scanSpacing:4,scanDarkness:55,scanDrift:15,scanThickness:1,scanBloom:0,scanTint:"#ffffff",hatchScale:3,hatchInk:"#172044",hatchPaper:"#f2efe7",hatchWeight:1,hatchDarkness:50,hatchAngle:0,gridScale:0,gridGlow:60,gridColor:"#69ffeb",gridWarp:35,gridSolve:70,gridConfine:65,ledScale:8,ledGlow:60,ledColor:"#ff7a18",ledBg:"#000000",ledBrightness:100,ledColorMode:"solid",ledType:"round",thermalPalette:"rainbow",thermalSensitivity:50,thermalBleed:35,thermalNoise:20,thermalScale:0,thermalSolarize:0,beaconScale:8,beaconBloomIntensity:45,beaconBloomRadius:0,beaconBloomOpacity:14,beaconDecay:36,beaconAngle:0,beaconAuto:!1,beaconColorMode:"source",beaconSpacing:0,asciiStudio:!1,asciiColorMode:"band",asciiPalette:"acidPop",asciiBandSpread:0,asciiExtractK:5,asciiSat:0,asciiVibrance:0,asciiHue:0,asciiTint:"#ff2da0",asciiTintAmt:0,asciiBlack:0,asciiWhite:100,asciiGamma:1,asciiLvContrast:0,asciiPosterize:0,asciiLvInvert:!1,asciiAnimPreset:"off",asciiAnimSpeed:1,asciiAnimAmp:.5,asciiAnimFreq:3,asciiAnimDir:90,asciiAnimCx:.5,asciiAnimCy:.5,asciiAnimSpatial:1,asciiDrift:0,asciiConfetti:0,asciiConfettiSeed:1,asciiConfettiSize:1,asciiPalWave:["acidPop","candyDots","yvesDots"],asciiPalWaveBlend:.15,asciiGlyphKind:"chars",asciiMixMode:"ramp",asciiShapeCombo:["ring","circle","diamond"],embossDepth:100,embossSweep:63,embossShine:51,embossDetail:1,embossColor:"metal",embossTint:"#c9cdd6",cmykAngle:15,cmykGain:0,lensBulge:40,lensDispersion:30,lensSwirl:0,lensZoom:0,lensdSpread:.6,lensdBias:1,lensdAngle:0,lensdPerspective:.1,lensdCount:35,lensdDispersion:1,lensdDispShift:0,lensdDispColor:.6,lensdFocusCenter:.8,lensdFocusEdges:1,lensdSwirl:.35,lensdNoise:0,lensdNoiseFreq:.25,lensdNoiseOffset:0,lensdBulge:0,lensdCircle:0,lensdGrainMix:0,lensdGrainOverlay:0,lensdImageX:0,lensdImageY:0,lensdScale:1,fgShape:"lines",fgDistShape:"prism",fgSize:.5,fgShadows:.25,fgHighlights:.1,fgAngle:0,fgDistortion:.5,fgShift:0,fgStretch:0,fgBlur:0,fgEdges:.25,fgMargin:0,fgGrainMixer:0,fgGrainOverlay:0,hcColorBack:"#fffaf0",hcC:"#59afc5",hcM:"#d8697c",hcY:"#fad85c",hcK:"#2d2824",hcType:"sharp",hcSize:.2,hcMinDot:0,hcContrast:1.25,hcSoftness:.4,hcGridNoise:.45,hcGainC:.3,hcGainM:0,hcGainY:.2,hcGainK:0,hcFloodC:.15,hcFloodM:0,hcFloodY:0,hcFloodK:0,hcGrainMixer:.15,hcGrainSize:.5,hcGrainOverlay:.1,hcScale:1,orbSize:55,orbX:50,orbY:50,orbRefraction:55,orbChroma:35,orbBg:45,orbRim:60,dissolveScale:45,dissolveX:70,dissolveY:45,dissolveAmount:60,dissolveSpread:55,dissolveGap:45,dissolveDirection:"right",dissolveDetect:35,dissolveSeed:1,crtPalette:"rgb",crtHue:0,crtMask:"dots",crtPitch:30,crtScanlines:30,crtGlow:60,crtCurvature:0,crtVignette:45,crtNoise:30,crtAberration:20,crtIntensity:100,crtPersistence:55,specimenGridSize:35,specimenGap:25,specimenRadius:24,specimenSwatchCount:100,specimenOverlay:"both",specimenDots:0,specimenGridLines:25,specimenConnectors:35,specimenBoxSize:133,specimenBoxWeight:400,specimenSeed:0,smudgeStrength:100,smudgeRadius:18,smudgeColor:0,smudgeReveal:40,smudgeColorA:"#1a0602",smudgeColorB:"#ff9a1e",specimenLabelSize:100,specimenBoxColor:"#b4dc64",specimenBlur:0,specimenManual:!1,specimenBoxes:[],forensicsIntensity:100,forensicsContrast:60,forensicsEdge:45,forensicsNoise:20,forensicsChroma:35,forensicsScanSpeed:15,forensicsRegions:2,forensicsShape:"mixed",forensicsSize:45,forensicsSoftness:12,forensicsSeed:1,forensicsOverlay:55,forensicsAscii:0,forensicsManual:!1,forensicsBoxes:[],glitchCoverage:70,glitchPosition:30,glitchDisplace:55,glitchSplit:60,glitchBlocks:55,glitchSpectrum:70,glitchNoise:20,glitchDesat:85,glitchSeed:3,dmBlock:22,dmDisplace:65,dmScatter:22,dmSmear:45,dmSplit:45,dmGrain:30,dmDuotone:90,dmPalette:["#100a1e","#7a2ea8","#ff6a3d","#ffe9c7"],dmSeed:4,dmIntensity:100,ukPalette:"sunsetMountain",ukColorSteps:6,ukInkStrength:60,ukEdgeThickness:45,ukGradient:55,ukPaperGrain:20,ukHalftone:35,ukInkBleed:40,ukPrintOffset:30,ukTextureScale:31,moltenPalette:"gold",moltenFlow:55,moltenViscosity:45,moltenDrip:45,moltenSheen:70,moltenRelief:55,moltenHeat:55,moltenGrain:40,moltenContrast:55,moltenLight:135,moltenColorA:"#160a06",moltenColorB:"#fff2c8",vitrinePanel:45,vitrineSeam:55,vitrineRefract:50,vitrineFlow:55,vitrineViscosity:40,vitrineSheen:60,vitrineLight:135,starburstCenterX:50,starburstCenterY:50,starburstLength:62,starburstCore:22,starburstStreaks:55,starburstSpin:50,starburstVignette:42,starburstChroma:0,warpbloomCenterX:50,warpbloomCenterY:50,warpbloomStrength:58,warpbloomFocus:28,warpbloomBloom:45,warpbloomTwist:0,datumFragment:55,datumBlockScale:45,datumBoxCount:45,datumLineAlpha:65,datumLabels:60,datumColorMode:"source",lofiBlur:42,lofiGrain:55,lofiBloom:30,lofiSaturation:55,lofiWarmth:50,lofiVignette:48,stitchWeave:55,stitchScreen:45,stitchRegister:35,stitchInk:60,stitchFade:45,stitchGrain:40,stitchVignette:45,latticeResolution:69,latticeThreshold:60,latticeNodeSize:20,latticeWireThickness:15,latticeWireOpacity:70,latticeConnections:"both",latticeColorMode:"source",latticeBloom:50,latticeDimming:40,latticeConfine:55,latticeBlur:0,schematicColorMode:"source",schematicColor:"#7fd4ff",schematicInvertImage:!1,blueprintTheme:"cyanotype",blueprintSensitivity:57,blueprintThickness:0,blueprintSpeckle:55,blueprintGrid:49,topographyTheme:"gold",topographyColor:"#ffb922",topographyElevation:15,topographyDensity:45,topographyFlow:0,prismTheme:"clear",prismFacets:6,prismRefraction:60,prismDispersion:70,marbleTheme:"source",marbleTurbulence:50,marbleViscosity:40,marbleDetail:60,dreamDensity:100,dreamThreshold:15,dreamSoftness:66,dreamGrain:40,dreamDispersion:14,dreamSwirl:22,dreamGlow:72,dreamColorMode:"source",dreamPalette:"moonlight",lightwindLength:70,lightwindAngle:0,lightwindThreshold:40,lightwindGlow:55,lightwindDecay:35,lightwindWave:25,glassStyle:"liquid",glassRefraction:110,glassReflection:60,glassDispersion:25,glassFrost:0,glassFog:0,glassAngle:0,glassDepth:100,glassSplay:100,glassReedWave:0,shapesKind:"square",shapesMods:[],shapesColorMode:"mono",shapesJitter:30,shapesThreshold:50,shapesPosterize:4,shapesHSpacing:100,shapesVSpacing:100,discoUniformity:80,discoSeed:1,ditherAlgo:"floyd",ditherPalette:"mono",ditherScale:2,ditherStrength:100,ditherContrast:110,ditherThreshold:50,ditherCellSize:8,ditherAngle:0,ditherOffsetX:0,ditherOffsetY:0,ditherChromaMode:"standard",ditherAnimate:!1,ditherAnimDir:"right",ditherShimmer:!1,ditherAnimSpeed:4,ditherCustomPalette:["#000000","#ffffff"],lights:[],lightsEnabled:!1,blendMode:"source-over",overlayColor:"#ff0000",overlayOpacity:0,overlayBlend:"multiply",grayscale:0,saturation:100,hue:0,vibrance:0,gradientMap:"none",gradientMapAmount:100,animated:!1,animSpeed:3e3,animIntensity:60,animRandomness:50,animPreset:"wave",animType:"signature",shimmerDir:"right",depthEnabled:!1,depthParallax:40,depthParallaxSpeed:50,depthFog:0,depthScale:0};e.s(["POSTFX_DEFAULTS",0,{vignette:{enabled:!1,intensity:50,color:"#000000",shape:"round",size:50,feather:50,roundness:50,vigX:50,vigY:50},scanLines:{enabled:!1,intensity:40,spacing:3,thickness:1,color:"#000000"},crtCurve:{enabled:!1,intensity:30},chromatic:{enabled:!1,offset:3,angle:0,radial:0,cx:50,cy:50},bloom:{enabled:!1,intensity:40,threshold:60,blur:50,spread:30,glow:0,tint:"#ffffff",tintAmount:0,vignette:0,vignetteSoftness:50,spotlightX:50,spotlightY:50,spotlightR:100},charBloom:{enabled:!1,intensity:60},charChroma:{enabled:!1,offset:3},filmGrain:{enabled:!1,intensity:30,colour:0},glitch:{enabled:!1,intensity:20,sliceMax:20,rgb:0},rgbSplit:{enabled:!1,offset:2},pixelate:{enabled:!1,size:4},halftone:{enabled:!1,size:4,shape:"dots",colour:"source"},ascii:{enabled:!1,size:12,charset:"forensic",color:"source",invert:0},reduceNoise:{enabled:!1,amount:60,radius:1},diffuse:{enabled:!1,amount:50,mode:"normal"},threshold:{enabled:!1,cutoff:50,smoothness:0},pinch:{enabled:!1,amount:50,radius:100,centerX:50,centerY:50},spherize:{enabled:!1,amount:50,radius:100,centerX:50,centerY:50},twirl:{enabled:!1,amount:50,radius:100,centerX:50,centerY:50},ripple:{enabled:!1,amount:50,wavelength:40},zigzag:{enabled:!1,amount:50,ridges:7,radius:100,centerX:50,centerY:50},polar:{enabled:!1,rotation:0,mode:"rect2polar"},shear:{enabled:!1,amount:50,period:100},fragment:{enabled:!1,offset:4,copies:4},filmDust:{enabled:!1,density:20},noise:{enabled:!1,amount:40,size:2,colour:0},sharpen:{enabled:!1,amount:40},advBlur:{enabled:!1,type:"gaussian",amount:35,angle:0,focus:50,progAngle:0,progNear:0,progFar:60,dofMode:"radial",spread:100,anchorX:50,anchorY:50}},"RECIPE_DEFAULTS",0,o,"RECIPE_KEYS",0,i,"createDefaultState",0,function(){return{...t.SHADER_FX_DEFAULTS,mode:null,source:null,sourceW:0,sourceH:0,imageData:null,edgeData:null,depthData:null,depthEnabled:!1,depthParallax:40,depthParallaxSpeed:50,depthFog:0,depthScale:0,fontSize:11,charSet:"@#S08Xx+=-;:. ",coverage:100,edgeEmphasis:0,darkThreshold:30,bgMode:"blur",bgSolidColor:"#000000",bgBlur:8,bgOpacity:100,charOpacity:100,brightness:0,contrast:20,invert:!1,invertImage:!1,levelsInBlack:0,levelsInWhite:255,levelsGamma:1,levelsOutBlack:0,levelsOutWhite:255,levelsChannel:"rgb",curvesRgb:[{x:0,y:0},{x:1,y:1}],curvesR:[{x:0,y:0},{x:1,y:1}],curvesG:[{x:0,y:0},{x:1,y:1}],curvesB:[{x:0,y:0},{x:1,y:1}],levelsEnabled:!1,curvesEnabled:!1,dotGrid:!1,dotGridIntensity:100,randomChars:!1,mosaicShape:"square",shape3dCellSize:12,shape3dHSpacing:100,shape3dVSpacing:100,shape3dTopShade:135,shape3dLightShade:100,shape3dDarkShade:55,shape3dOutline:0,shape3dFlip:!1,discoUniformity:80,discoSeed:1,lights:[],lightsEnabled:!1,activeLight:-1,playing:!1,recording:!1,blendMode:"source-over",overlayColor:"#ff0000",overlayOpacity:0,overlayBlend:"multiply",grayscale:0,saturation:100,hue:0,vibrance:0,gradientMap:"none",gradientMapAmount:100,renderMode:"characters",ditherAlgo:"floyd",ditherPalette:"mono",ditherScale:2,ditherStrength:100,ditherContrast:110,ditherThreshold:50,ditherCellSize:8,ditherAngle:0,ditherOffsetX:0,ditherOffsetY:0,ditherChromaMode:"standard",ditherAnimate:!1,ditherAnimDir:"right",ditherShimmer:!1,ditherAnimSpeed:4,ditherCustomPalette:["#000000","#ffffff"],stippleShape:"circle",stippleDotSize:170,stippleSizeJitter:30,waveSheen:65,waveGrain:45,waveAngle:30,waveWeave:0,waveChop:50,risoRegOffset:35,risoLevels:6,risoAngle:0,risoChroma:200,formShape:"flower",formPower:60,formScale:100,formRadius:50,formRays:6,formMouse:!0,formSpring:5,formOriginX:50,formOriginY:50,formJitter:0,formSeed:1,htTexture:"dots",htShape:"square",htAngle:15,htContrast:50,htSpread:0,htSharpness:70,htColorMode:"mono",htInk:"#141414",htPaper:"#f4f1e8",ukPalette:"sunsetMountain",ukColorSteps:6,ukInkStrength:60,ukEdgeThickness:45,ukGradient:55,ukPaperGrain:20,ukHalftone:35,ukInkBleed:40,ukPrintOffset:30,ukTextureScale:31,moltenPalette:"gold",moltenFlow:55,moltenViscosity:45,moltenDrip:45,moltenSheen:70,moltenRelief:55,moltenHeat:55,moltenGrain:40,moltenContrast:55,moltenLight:135,moltenColorA:"#160a06",moltenColorB:"#fff2c8",vitrinePanel:45,vitrineSeam:55,vitrineRefract:50,vitrineFlow:55,vitrineViscosity:40,vitrineSheen:60,vitrineLight:135,starburstCenterX:50,starburstCenterY:50,starburstLength:62,starburstCore:22,starburstStreaks:55,starburstSpin:50,starburstVignette:42,starburstChroma:0,warpbloomCenterX:50,warpbloomCenterY:50,warpbloomStrength:58,warpbloomFocus:28,warpbloomBloom:45,warpbloomTwist:0,datumFragment:55,datumBlockScale:45,datumBoxCount:45,datumLineAlpha:65,datumLabels:60,datumColorMode:"source",lofiBlur:42,lofiGrain:55,lofiBloom:30,lofiSaturation:55,lofiWarmth:50,lofiVignette:48,stitchWeave:55,stitchScreen:45,stitchRegister:35,stitchInk:60,stitchFade:45,stitchGrain:40,stitchVignette:45,textEnabled:!1,textContent:"ASCII MAGIC",textFont:"Inter",textSize:8,textWeight:600,textItalic:!1,textColor:"#ffffff",textAlign:"center",textX:.5,textY:.85,textOpacity:100,textTracking:0,textShadow:!0,textShadowType:"realistic",textShadowX:0,textShadowY:8,textShadowBlur:16,textShadowSpread:0,textShadowColor:"#000000",textShadowOpacity:45,textBoxW:0,sourceCredit:null,frostScale:100,frostScatter:45,frostHaze:40,frostMilk:14,frostGrain:18,frostTint:"#ffffff",motionPath:[],motionAmount:35,motionAngle:0,rgbAmount:40,rgbAngle:0,rgbFalloff:0,rgbBalance:50,duoShadow:"#1a1636",duoHighlight:"#f5c542",duoMidpoint:50,duoContrast:100,egThreshold:30,egIntensity:120,egBg:80,egWidth:0,egFalloff:100,posterizeLevels:6,crystalCells:24,crystalJitter:70,crystalOutline:0,crystalSeed:0,mezzoType:"lines",mezzoDensity:40,mezzoContrast:80,mezzoColor:"source",pointCell:15,pointFill:83,pointJitter:60,pointShape:"circle",pointBg:"black",distortAmount:50,distortRadius:100,distortCenterX:50,distortCenterY:50,distortWavelength:40,distortRidges:20,distortPeriod:100,distortPolarMode:"rect2polar",psortDir:"horizontal",psortLow:25,psortHigh:80,psortKey:"brightness",psortOrder:"asc",psortMaxLen:0,oilBrush:6,oilDetail:100,oilLevels:0,lpDensity:1640,lpEdgeBias:100,lpStroke:8,lpSeed:0,cmLevels:5,cmInk:90,cmThreshold:45,cmThickness:1,cmSmooth:40,skScale:2,skTau:100,skPhi:60,skThreshold:52,skShading:54,skPen:!0,wcWash:45,wcWobble:40,wcEdge:55,wcGrain:30,wcPigment:60,chBands:6,chSmooth:50,chLight:135,chShine:60,chTint:"steel",hexSize:16,hexOrient:"pointy",hexGrout:0,hexGroutColor:"black",sgCells:26,sgLead:2,sgSaturation:60,sgGlow:40,sgJitter:70,sgPattern:"shards",sgColorMode:"source",sgPalette:"",agDisparity:40,agFocus:50,agDepthBlur:60,agScheme:"redcyan",drZoom:3,drTwist:20,drSpin:0,drCenterX:50,drCenterY:50,tsFocus:50,tsWidth:28,tsBlur:45,tsAngle:0,tsSat:145,gbAmount:40,rbMode:"zoom",rbAmount:40,rbCenterX:50,rbCenterY:50,tfThickness:40,tfBands:45,tfSwirl:55,tfSheen:80,tfHue:0,trTile:0,trStyle:"arcs",trWeight:30,trTone:0,trColor:"source",ceCell:55,ceHeight:55,ceGap:12,ceLight:55,ceColor:"source",ceRotate:45,cePitch:32,ceZoom:100,ceProject:"iso",ceOffX:50,ceOffY:50,coThreshold:45,coBlur:40,coStyle:"smooth",coOutline:30,coFeather:20,coColor:"#ffffff",coBg:"#111318",coInvertMask:!1,kcSize:30,kcGap:60,kcAspect:15,kcFocus:50,kcRadius:22,kcBorder:25,kcGlyph:74,kcCutoff:26,kcInvert:20,kcGrid:12,kcScatter:20,kcAccent:0,kcAccentA:"#f2ce4a",kcAccentB:"#ff7aa8",kcColor:"tint",kcFont:"geistmono",kcBg:"#080d0f",kcTint:"#4a9e96",kcChars:"classic",kcCharsCustom:"ASCII",ffDensity:6e3,ffLength:46,ffWeight:100,ffSwirl:0,ffColor:"source",enSpacing:20,enWave:71,enRelief:32,enContrast:30,enColor:"ink",gmPalette:"inferno",gmMix:100,gmContrast:30,gmMidpoint:50,gmBands:0,gmStops:"",whGrid:3,whLevels:4,whContrast:43,whGap:13,whPalette:"pop",shFocusX:50,shFocusY:42,shCracks:100,shSpread:30,shSeam:14,scanSpacing:4,scanDarkness:55,scanDrift:15,scanThickness:1,scanBloom:0,scanTint:"#ffffff",hatchScale:3,hatchWeight:1,hatchDarkness:50,hatchAngle:0,hatchInk:"#172044",hatchPaper:"#f2efe7",gridScale:0,gridGlow:60,gridColor:"#69ffeb",gridWarp:35,gridSolve:70,gridConfine:65,ledScale:8,ledGlow:60,ledBg:"#000000",ledBrightness:100,ledColor:"#ff7a18",ledColorMode:"solid",ledType:"round",thermalPalette:"rainbow",thermalSensitivity:50,thermalBleed:35,thermalNoise:20,thermalScale:0,thermalSolarize:0,beaconScale:8,beaconBloomIntensity:45,beaconBloomRadius:0,beaconBloomOpacity:14,beaconDecay:36,beaconAngle:0,beaconAuto:!1,beaconColorMode:"source",beaconSpacing:0,asciiStudio:!1,asciiColorMode:"band",asciiPalette:"acidPop",asciiBandSpread:0,asciiExtractK:5,asciiSat:0,asciiVibrance:0,asciiHue:0,asciiTint:"#ff2da0",asciiTintAmt:0,asciiBlack:0,asciiWhite:100,asciiGamma:1,asciiLvContrast:0,asciiPosterize:0,asciiLvInvert:!1,asciiAnimPreset:"off",asciiAnimSpeed:1,asciiAnimAmp:.5,asciiAnimFreq:3,asciiAnimDir:90,asciiAnimCx:.5,asciiAnimCy:.5,asciiAnimSpatial:1,asciiDrift:0,asciiConfetti:0,asciiConfettiSeed:1,asciiConfettiSize:1,asciiPalWave:["acidPop","candyDots","yvesDots"],asciiPalWaveBlend:.15,asciiGlyphKind:"chars",asciiMixMode:"ramp",asciiShapeCombo:["ring","circle","diamond"],asciiShapeSvgs:[],embossDepth:100,embossSweep:63,embossShine:51,embossDetail:1,embossColor:"metal",embossTint:"#c9cdd6",cmykAngle:15,cmykGain:0,lensBulge:40,lensDispersion:30,lensSwirl:0,lensZoom:0,lensdSpread:.6,lensdBias:1,lensdAngle:0,lensdPerspective:.1,lensdCount:35,lensdDispersion:1,lensdDispShift:0,lensdDispColor:.6,lensdFocusCenter:.8,lensdFocusEdges:1,lensdSwirl:.35,lensdNoise:0,lensdNoiseFreq:.25,lensdNoiseOffset:0,lensdBulge:0,lensdCircle:0,lensdGrainMix:0,lensdGrainOverlay:0,lensdImageX:0,lensdImageY:0,lensdScale:1,fgShape:"lines",fgDistShape:"prism",fgSize:.5,fgShadows:.25,fgHighlights:.1,fgAngle:0,fgDistortion:.5,fgShift:0,fgStretch:0,fgBlur:0,fgEdges:.25,fgMargin:0,fgGrainMixer:0,fgGrainOverlay:0,hcColorBack:"#fffaf0",hcC:"#59afc5",hcM:"#d8697c",hcY:"#fad85c",hcK:"#2d2824",hcType:"sharp",hcSize:.2,hcMinDot:0,hcContrast:1.25,hcSoftness:.4,hcGridNoise:.45,hcGainC:.3,hcGainM:0,hcGainY:.2,hcGainK:0,hcFloodC:.15,hcFloodM:0,hcFloodY:0,hcFloodK:0,hcGrainMixer:.15,hcGrainSize:.5,hcGrainOverlay:.1,hcScale:1,orbSize:55,orbX:50,orbY:50,orbRefraction:55,orbChroma:35,orbBg:45,orbRim:60,dissolveScale:45,dissolveX:70,dissolveY:45,dissolveAmount:60,dissolveSpread:55,dissolveGap:45,dissolveDirection:"right",dissolveDetect:35,dissolveSeed:1,crtPalette:"rgb",crtHue:0,crtMask:"dots",crtPitch:30,crtScanlines:30,crtGlow:60,crtCurvature:0,crtVignette:45,crtNoise:30,crtAberration:20,crtIntensity:100,crtPersistence:55,specimenGridSize:35,specimenGap:25,specimenRadius:24,specimenSwatchCount:100,specimenOverlay:"both",specimenDots:0,specimenGridLines:25,specimenConnectors:35,specimenBoxSize:133,specimenBoxWeight:400,specimenSeed:0,smudgeStrength:100,smudgeRadius:18,smudgeColor:0,smudgeReveal:40,smudgeColorA:"#1a0602",smudgeColorB:"#ff9a1e",specimenLabelSize:100,specimenBoxColor:"#b4dc64",specimenBlur:0,specimenManual:!1,specimenBoxes:[],specimenSelected:-1,forensicsIntensity:100,forensicsContrast:60,forensicsEdge:45,forensicsNoise:20,forensicsChroma:35,forensicsScanSpeed:15,forensicsRegions:2,forensicsShape:"mixed",forensicsSize:45,forensicsSoftness:12,forensicsSeed:1,forensicsOverlay:55,forensicsAscii:0,forensicsManual:!1,forensicsBoxes:[],forensicsSelected:-1,glitchCoverage:70,glitchPosition:30,glitchDisplace:55,glitchSplit:60,glitchBlocks:55,glitchSpectrum:70,glitchNoise:20,glitchDesat:85,glitchSeed:3,dmBlock:22,dmDisplace:65,dmScatter:22,dmSmear:45,dmSplit:45,dmGrain:30,dmDuotone:90,dmPalette:["#100a1e","#7a2ea8","#ff6a3d","#ffe9c7"],dmSeed:4,dmIntensity:100,latticeResolution:69,latticeThreshold:60,latticeNodeSize:20,latticeWireThickness:15,latticeWireOpacity:70,latticeConnections:"both",latticeColorMode:"source",latticeBloom:50,latticeDimming:40,latticeConfine:55,latticeBlur:0,schematicColorMode:"source",schematicColor:"#7fd4ff",schematicInvertImage:!1,blueprintTheme:"cyanotype",blueprintSensitivity:57,blueprintThickness:0,blueprintSpeckle:55,blueprintGrid:49,topographyTheme:"gold",topographyColor:"#ffb922",topographyElevation:15,topographyDensity:45,topographyFlow:0,prismTheme:"clear",prismFacets:6,prismRefraction:60,prismDispersion:70,marbleTheme:"source",marbleTurbulence:50,marbleViscosity:40,marbleDetail:60,dreamDensity:100,dreamThreshold:15,dreamSoftness:66,dreamGrain:40,dreamDispersion:14,dreamSwirl:22,dreamGlow:72,dreamColorMode:"source",dreamPalette:"moonlight",lightwindLength:70,lightwindAngle:0,lightwindThreshold:40,lightwindGlow:55,lightwindDecay:35,lightwindWave:25,glassStyle:"liquid",glassRefraction:110,glassReflection:60,glassDispersion:25,glassFrost:0,glassFog:0,glassAngle:0,glassDepth:100,glassSplay:100,glassReedWave:0,shapesKind:"square",shapesMods:[],shapesColorMode:"mono",shapesJitter:30,shapesThreshold:50,shapesPosterize:4,shapesHSpacing:100,shapesVSpacing:100,shapesCustomShape:null,animated:!1,animSpeed:3e3,animIntensity:60,animRandomness:50,animPreset:"wave",animType:"signature",shimmerDir:"right",animDuration:3,animFPS:15,maskEnabled:!1,maskOverlay:!0,maskInvert:!1,maskTool:"freehand",maskBrushSize:30,maskDrawing:!1,maskStartX:0,maskStartY:0,transforms:[],transformIndex:-1,transformedSource:null,transformedW:0,transformedH:0,originalSourceW:0,originalSourceH:0,postEffects:{vignette:{enabled:!1,intensity:50,color:"#000000",shape:"round",size:50,feather:50,roundness:50,vigX:50,vigY:50},scanLines:{enabled:!1,intensity:40,spacing:3,thickness:1,color:"#000000"},crtCurve:{enabled:!1,intensity:30},chromatic:{enabled:!1,offset:3,angle:0,radial:0,cx:50,cy:50},bloom:{enabled:!1,intensity:40,threshold:60,blur:50,spread:30,glow:0,tint:"#ffffff",tintAmount:0,vignette:0,vignetteSoftness:50,spotlightX:50,spotlightY:50,spotlightR:100},charBloom:{enabled:!1,intensity:60},charChroma:{enabled:!1,offset:3},filmGrain:{enabled:!1,intensity:30,colour:0},glitch:{enabled:!1,intensity:20,sliceMax:20,rgb:0},rgbSplit:{enabled:!1,offset:2},pixelate:{enabled:!1,size:4},halftone:{enabled:!1,size:4,shape:"dots",colour:"source"},ascii:{enabled:!1,size:12,charset:"forensic",color:"source",invert:0},reduceNoise:{enabled:!1,amount:60,radius:1},diffuse:{enabled:!1,amount:50,mode:"normal"},threshold:{enabled:!1,cutoff:50,smoothness:0},pinch:{enabled:!1,amount:50,radius:100,centerX:50,centerY:50},spherize:{enabled:!1,amount:50,radius:100,centerX:50,centerY:50},twirl:{enabled:!1,amount:50,radius:100,centerX:50,centerY:50},ripple:{enabled:!1,amount:50,wavelength:40},zigzag:{enabled:!1,amount:50,ridges:7,radius:100,centerX:50,centerY:50},polar:{enabled:!1,rotation:0,mode:"rect2polar"},shear:{enabled:!1,amount:50,period:100},fragment:{enabled:!1,offset:4,copies:4},filmDust:{enabled:!1,density:20},noise:{enabled:!1,amount:40,size:2,colour:0},sharpen:{enabled:!1,amount:40},advBlur:{enabled:!1,type:"gaussian",amount:35,angle:0,focus:50,progAngle:0,progNear:0,progFar:60,dofMode:"radial",spread:100,anchorX:50,anchorY:50}}}}])}],
[[65443], e=>{"use strict";function t(e,t){return e.animated&&null!=t?Math.min(1,Math.max(0,(e.animIntensity??60)/100)):0}let a=new Set(["keycap"]);e.s(["animAmount",0,t,"animationComingSoon",0,function(e){return!!e&&a.has(e)},"getAnimPhase",0,function(e,t,a,r,o,l){let n,i=(1301*e+9377*t)%1e3*l/1e3*.3,s=a>0?(e+.5)/a-.5:0,u=r>0?(t+.5)/r-.5:0,c=Math.sqrt(s*s+u*u),h=Math.atan2(u,s)/(2*Math.PI)+.5;switch(o){case"cascade-lr":n=a>0?1-e/a:0;break;case"cascade-rl":n=a>0?e/a:0;break;case"cascade-tb":n=r>0?t/r:0;break;case"cascade-bt":n=r>0?1-t/r:0;break;case"diagonal":n=a+r>0?(e+t)/(a+r):0;break;case"diagonal-alt":n=a+r>0?(e+(r-t))/(a+r):0;break;case"reveal":n=(t*a+e)*.05%1;break;case"serpentine":n=(t*a+(1&t?a-1-e:e))*.05%1;break;case"scan-h":n=.2*t%1;break;case"scan-v":n=.2*e%1;break;case"checker":n=(e+t&1)*.5;break;case"ripple-in":n=.72-c;break;case"vortex":n=h;break;case"spiral":n=(h+2*c)%1;break;case"twinkle":n=(15731*e+789221*t+12345)%1e4/1e4;break;case"pulse":n=0;break;default:n=c}return{phase:n*(1-l)+(7919*e+6271*t+e*e*3571)%1e4/1e4*l,jitter:i}},"motionClock",0,function(e,a){let r=t(e,a);if(r<=0)return{amt:0,p:0};let o=a/Math.max(300,e.animSpeed||3e3);return{amt:r,p:o-Math.floor(o)}}])}],
[[67731], e=>{"use strict";var t=e.i(88884),a=e.i(69160),o=e.i(97219),r=e.i(38848),i=e.i(24092),n=e.i(65443);let s=`#version 300 es
layout(location=0) in vec2 aPos;
out vec2 vUV;
void main() {
  vUV = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`,l=`
uniform float uContrast;
uniform float uBright;
uniform float uInvert;

// Soft shoulder above k, asymptotic to 1.0, slope-continuous at the knee.
vec3 shoulder(vec3 x, float k) {
  vec3 s = k + (1.0 - k) * (1.0 - exp(-max(x - k, 0.0) / (1.0 - k)));
  return mix(x, s, step(vec3(k), x));
}

vec3 srcAt(sampler2D t, vec2 uv) {
  vec3 c = texture(t, clamp(uv, 0.0, 1.0)).rgb;
  c = (c - 0.501961) * uContrast + 0.501961 + uBright;
  // The tube DRIVES rather than clips. A hard clamp here is what made
  // brightness/contrast blow the picture out of the frame: once whole regions
  // pin at 1.0 they lose all tonal separation, every phosphor cell grows to
  // maximum, and the image collapses into a flat lit grid with no subject in it.
  // A soft shoulder (and its mirrored toe) keeps overdriven highlights and
  // crushed shadows separated, so the picture stays legible at any drive.
  c = shoulder(c, 0.75);
  c = 1.0 - shoulder(1.0 - c, 0.75);
  c = clamp(c, 0.0, 1.0);
  if (uInvert > 0.5) c = 1.0 - c;
  return c;
}`,c=`#version 300 es
precision highp float;
in vec2 vUV;
out vec4 outColor;
uniform sampler2D uSrc;
uniform vec2  uRes;
uniform float uPitch;    // phosphor pitch, device px
uniform float uMaskKind; // 0 grille | 1 slot | 2 dots
uniform float uPalette;  // 0 phosphor | 1 amber | 2 ice | 3 magenta | 4 vapor | 5 rgb
uniform float uHue;      // hue rotation, radians (duotones only)
uniform float uScan;     // 0..1 scanline darkness
uniform float uNoise;    // 0..1 — drives sync jitter here
uniform float uTime;
uniform float uAnimated;
uniform float uBeam;     // electron-beam draw front, 0..1 along uBeamDir
uniform float uBeamAmt;  // Animation Intensity 0..1 — how hard the beam draws
uniform vec2  uBeamDir;  // sweep direction, screen space y-down (see scanDir.ts)
uniform float uBeamMode; // 0 linear | 1 radial out | 2 radial in | 3 uniform
${l}
${a.COV_GLSL}

const vec3 LUMA = vec3(0.299, 0.587, 0.114);

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
vec3 hsv2rgb(vec3 c) {
  vec3 p = abs(fract(c.xxx + vec3(0.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0);
  return c.z * mix(vec3(1.0), clamp(p - 1.0, 0.0, 1.0), c.y);
}
vec3 rgb2hsv(vec3 c) {
  vec4 K = vec4(0.0, -1.0 / 3.0, 2.0 / 3.0, -1.0);
  vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g));
  vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r));
  float d = q.x - min(q.w, q.y);
  float e = 1.0e-10;
  return vec3(abs(q.z + (q.w - q.y) / (6.0 * d + e)), d / (q.x + e), q.x);
}

// Duotone palettes: shadow ink → highlight phosphor.
vec3 shadowInk(float id) {
  if (id < 0.5) return vec3(0.004, 0.075, 0.035); // phosphor mint
  if (id < 1.5) return vec3(0.085, 0.028, 0.0);   // amber
  if (id < 2.5) return vec3(0.0, 0.045, 0.10);    // ice
  if (id < 3.5) return vec3(0.075, 0.0, 0.09);    // magenta
  return             vec3(0.10, 0.0, 0.22);       // vapor (indigo)
}
vec3 highlight(float id) {
  if (id < 0.5) return vec3(0.55, 1.0, 0.78);     // phosphor mint
  if (id < 1.5) return vec3(1.0, 0.72, 0.24);     // amber
  if (id < 2.5) return vec3(0.62, 0.90, 1.0);     // ice
  if (id < 3.5) return vec3(1.0, 0.48, 0.88);     // magenta
  return             vec3(0.42, 1.0, 0.93);       // vapor (cyan)
}

void main() {
  vec2 px = vUV * uRes;
  float pitch = uPitch;
  float rowPitch = pitch * 1.3;
  // COVERAGE = HOW MUCH TUBE — now an in/out gate on the pixel (see
  // coverage.ts): inside the covered region the FULL tube (mask, scanlines,
  // grade, duty compensation), outside it the untouched tone-piped source.
  // Never a translucent crossfade of the whole screen.
  vec3 plainC = srcAt(uSrc, vUV);
  float cov = srcCovGate(vUV, dot(plainC, LUMA));

  // Per-scanline horizontal sync jitter (signal moves, mask stays put).
  float scanRow = floor(px.y / rowPitch);
  float jx = 0.0;
  // uAnimated is the ANIMATION DEPTH (0..1), not a switch: the jitter is a
  // signed excursion around a clean row, so scaling it lands on the still tube
  // at 0, and the reseed rate rides the same amount (a hash field has no
  // partial amplitude of its own).
  if (uAnimated > 0.0 && uNoise > 0.001) {
    // Cycle phase, not wall time: every cycle replays the same jitter, so an
    // export of whole cycles loops without a jump. Cycle 0 is unchanged.
    float tt = floor(fract(uTime) * 19.0 * uAnimated);
    jx = (hash21(vec2(scanRow, tt)) - 0.5) * uNoise * 1.8;
    // Rare full tear: one scanline rips sideways for a frame.
    float tear = step(0.996, hash21(vec2(scanRow * 0.37 + 7.0, tt)));
    jx += tear * (hash21(vec2(scanRow, tt + 3.0)) - 0.5) * uNoise * 30.0;
    jx *= uAnimated;
  }

  // Fixed phosphor geometry.
  float colI = floor(px.x / pitch);
  float fx = fract(px.x / pitch);
  // Slot/dot masks stagger alternate columns by half a cell.
  float yOff = (uMaskKind > 0.5) ? mod(colI, 2.0) * 0.5 : 0.0;
  float rowI = floor(px.y / rowPitch + yOff);
  float fy = fract(px.y / rowPitch + yOff);

  // One source sample per cell (jittered signal under the fixed mask).
  vec2 suv = vec2((colI + 0.5) * pitch + jx, (rowI + 0.5 - yOff) * rowPitch) / uRes;
  vec3 srcC = srcAt(uSrc, suv);
  // RGB triads sample per TRIAD, not per stripe. A triad's three stripes are one
  // pixel of the picture, so they must all read the SAME source point — sampling
  // each stripe at its own centre pulls R, G and B from spots a whole triad
  // apart, which scrambles every colour into a rainbow grid instead of an image.
  if (uPalette > 4.5) {
    float triadX = (floor(colI / 3.0) * 3.0 + 1.5) * pitch + jx;
    srcC = srcAt(uSrc, vec2(triadX, (rowI + 0.5 - yOff) * rowPitch) / uRes);
  }
  float lum = dot(srcC, LUMA);
  // Phosphor response: slight gamma lift so midtones glow.
  float l = pow(clamp(lum, 0.0, 1.0), 0.85);

  // Cell shape. Brightness grows the cell — highlights fuse into ribbons,
  // shadows crumble into specks (the reference-photo behaviour). The growth
  // drive is capped short of full: however hard brightness/contrast push, a
  // black gap always survives between cells, so the tube can never wash out
  // into a flat lit sheet with no structure left.
  float lShape = min(l, 0.92);
  float dxs = abs(fx - 0.5);
  float shape;
  // duty = fraction of the cell the lit shape actually covers. Used below to put
  // back the light the stencil blocks, so the tube isn't near-black.
  float duty = 1.0;
  if (uMaskKind > 1.5) {
    // Dot triads: radial stamp. Radius capped well below the cell so each
    // R/G/B subpixel stays a DISCRETE round dot on a black grid — even in the
    // brightest areas the dots must not fuse into ribbons (the LED-panel /
    // phosphor look in the reference).
    float r = length(vec2(dxs, abs(fy - 0.5)) * 2.0);
    // Radius range sized so the triad actually carries the picture's light: at
    // 0.30 a dot lit barely 7% of its cell, which capped the whole screen at
    // ~7% mean brightness no matter how hard the phosphors were driven. These
    // still never touch (0.88 < 1.0 plus the soft edge), so the black grid holds.
    float rad = mix(0.52, 0.88, lShape);
    shape = 1.0 - smoothstep(rad - 0.12, rad + 0.10, r);
    // Duty is measured at MID luminance and held fixed — never per-cell. A
    // per-cell duty would divide out exactly the thing it measures (cells grow
    // with brightness), flattening every cell to the same output and erasing the
    // picture into a uniform rainbow grid.
    duty = 3.14159 * 0.70 * 0.70 * 0.25;  // r is 2x centre distance → radius = rad/2
  } else {
    float hw = mix(0.20, 0.35, lShape);
    shape = 1.0 - smoothstep(hw - 0.10, hw + 0.06, dxs);
    duty = 2.0 * 0.275;                   // stripe spans +/- hw across the cell
    if (uMaskKind > 0.5) {
      // Slot mask: vertical breaks, tighter in the dark.
      float dys = abs(fy - 0.5);
      float vh = mix(0.26, 0.45, lShape);
      shape *= 1.0 - smoothstep(vh - 0.12, vh + 0.05, dys);
      duty *= 2.0 * 0.355;
    }
  }

  // Emission color.
  vec3 emiss;
  if (uPalette > 4.5) {
    // True RGB triads: each stripe emits one channel of the source. Only one of
    // the three channels is lit per stripe, so the stripe must emit at 3x for
    // the triad to average back to the source's own colour — otherwise the tube
    // reads ~3x too dark and the user has to crank Brightness to compensate
    // (which is what blew the picture out).
    float sub = mod(colI, 3.0);
    vec3 chan = sub < 0.5 ? vec3(1.0, 0.0, 0.0)
              : sub < 1.5 ? vec3(0.0, 1.0, 0.0)
              :             vec3(0.0, 0.0, 1.0);
    float cv = pow(dot(srcC, chan), 0.9);
    // Full-strength channel split — the coverage gate below decides whether
    // this pixel is tube at all, not how strong the stripes are.
    emiss = chan * cv;
    // Very bright pixels whiten across the triad (tube blows out).
    emiss += vec3(0.30) * smoothstep(0.82, 1.0, lum);
  } else {
    float t = smoothstep(0.03, 0.92, lum);
    vec3 body = mix(shadowInk(uPalette), highlight(uPalette), t);
    // White-hot cores above ~80% — reads as an over-driven tube.
    body += vec3(0.85) * smoothstep(0.78, 1.0, lum) * 0.55;
    if (abs(uHue) > 0.001) {
      vec3 hsv = rgb2hsv(body);
      hsv.x = fract(hsv.x + uHue / 6.2831853);
      body = hsv2rgb(hsv);
    }
    emiss = body * (0.06 + 0.94 * l);
  }

  // ── ELECTRON BEAM SCAN (construction reveal) ──
  // The beam DRAWS the picture and the dots STAY lit. uBeam is the draw front:
  // cells it has already passed are lit at full brightness; cells ahead of it
  // aren't drawn yet (dark). A hot scanline flares right at the front — the
  // excited phosphor — which the persistence pass lets settle into the steady
  // image just behind it. When uBeam reaches 1 the whole picture is drawn and
  // holds.
  //
  // Which WAY it draws comes from the Animation Style picker via uBeamDir /
  // uBeamMode (engine/scanDir.ts). A real tube only ever scans top→bottom, but
  // the picker is the universal direction control and engine/animStyle.ts
  // already runs the same preset over this engine's output, so a fixed downward
  // beam contradicted the setting the user picked.
  if (uAnimated > 0.0) {
    vec2 sp = vec2(vUV.x, 1.0 - vUV.y);                // 0,0 = top-left
    float coord;
    if (uBeamMode > 2.5) {
      coord = 0.0;                                     // pulse: draws all at once
    } else if (uBeamMode > 0.5) {
      float r = min(1.0, length(sp - 0.5) / 0.70710678);
      coord = uBeamMode > 1.5 ? 1.0 - r : r;           // ripple-in / wave
    } else {
      float span = abs(uBeamDir.x) + abs(uBeamDir.y);
      float lo = min(0.0, uBeamDir.x) + min(0.0, uBeamDir.y);
      coord = (dot(sp, uBeamDir) - lo) / max(span, 1e-4);
    }
    float gate = 1.0 - smoothstep(uBeam - 0.008, uBeam + 0.008, coord);
    float head = exp(-pow((coord - uBeam) / 0.018, 2.0)); // hot line at the front
    // Intensity = HOW HARD IT DRAWS: how dark the not-yet-scanned region sits
    // and how hot the flare is. Anchored so 0 % is a tube already showing its
    // full picture, not a black screen — the slider is the draw-on's depth, not
    // an on/off for the animation. It used to reach this engine only through
    // animStyle.ts, which dimmed the whole composited frame instead.
    float g = mix(1.0, gate, uBeamAmt);
    emiss = emiss * g + vec3(head) * 0.5 * uBeamAmt;
  }

  // Coverage gate on the emission itself: outside the imaged region the pixel
  // shows the plain (un-cell-snapped) source, so no phosphor pixelation leaks.
  emiss = mix(plainC, emiss, cov);

  // Scanlines: darkest at row boundaries, clear at row centers.
  float s = 0.5 + 0.5 * cos((px.y / rowPitch) * 6.2831853);
  float scan = 1.0 - uScan * 0.65 * s * cov;

  // Coverage = HOW MUCH TUBE, never an opacity crossfade to the source (that
  // would ghost a second copy of the picture through the phosphor). It thins the
  // tube's own structure: the mask and scanlines recede toward a clean, still
  // CRT-graded image as coverage drops.
  //
  // That structure factor also rides along in ALPHA so the composite pass can
  // tell "black gap between phosphors" from "dark picture". Without it, a bright
  // or high-contrast source drives the tube to white, the bloom halo goes white
  // with it, and the added glow floods the gaps — grid and scanlines disappear
  // exactly when the drive goes up.
  float maskA = mix(1.0, shape, cov) * scan;
  // The mask and the scanlines are stencils: a dot triad lights barely 7% of its
  // cell in the shadows, so multiplying by them raw threw away ~90% of the
  // picture's light and left a near-black screen — which is exactly why
  // Brightness had to be cranked until everything blew out. Dividing by the duty
  // cycle puts that average back: lit phosphors burn brighter, gaps stay black,
  // and mean brightness tracks the graded source. Gain is capped so the sparse
  // shadow dots don't detonate, and the whole compensation fades out with
  // coverage, since a receding mask blocks less to begin with.
  float scanMean = 1.0 - uScan * 0.325 * cov;
  float d = clamp(duty, 0.25, 1.0) * scanMean;
  outColor = vec4(emiss * maskA / mix(1.0, d, cov), maskA);
}`,u=`#version 300 es
precision highp float;
in vec2 vUV;
out vec4 outColor;
uniform sampler2D uCur;   // current phosphor frame
uniform sampler2D uHist;  // previous persisted frame
uniform float uDecay;     // base trail retention 0..~0.97
void main() {
  vec4 cur = texture(uCur, vUV);
  vec3 hist = texture(uHist, vUV).rgb;
  float lum = dot(hist, vec3(0.299, 0.587, 0.114));
  // Brighter trails hold longer; darks decay faster (0.55..1.0 of base decay).
  float decay = uDecay * (0.55 + 0.45 * lum);
  // Alpha (the phosphor-mask factor) passes through untouched — it's fixed
  // screen geometry, so it must not trail.
  outColor = vec4(max(cur.rgb, hist * decay), cur.a);
}`,h=`#version 300 es
precision highp float;
in vec2 vUV;
out vec4 outColor;
uniform sampler2D uTex;
uniform vec2 uStep;   // one-tap offset in UV (direction * spacing / res)
void main() {
  vec4 acc = vec4(0.0);
  float wsum = 0.0;
  for (int i = -6; i <= 6; i++) {
    float w = exp(-float(i * i) / 18.0);
    acc += texture(uTex, vUV + uStep * float(i)) * w;
    wsum += w;
  }
  outColor = acc / wsum;
}`,f=`#version 300 es
precision highp float;
in vec2 vUV;
out vec4 outColor;
uniform sampler2D uGrille;
uniform sampler2D uHalo;
uniform vec2  uRes;
uniform float uCurve;     // 0..1 barrel amount
uniform float uVig;       // 0..1 vignette
uniform float uNoiseAmt;  // 0..1 static grain
uniform float uAberr;     // convergence error, device px
uniform float uIntensity; // master gain
uniform float uGlowGain;  // bloom gain
uniform float uTime;
uniform float uAnimated;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
vec2 warp(vec2 uv, float k) {
  vec2 c = uv - 0.5;
  float r2 = dot(c, c);
  return 0.5 + c * (1.0 + k * r2 + k * 0.6 * r2 * r2);
}

void main() {
  vec2 uv = warp(vUV, uCurve * 0.30);

  // Hard bezel outside the curved screen, with a whisper of edge falloff.
  vec2 dd = min(uv, 1.0 - uv);
  float inside = step(0.0, min(dd.x, dd.y));
  float edgeFade = smoothstep(0.0, 0.006 + uCurve * 0.006, min(dd.x, dd.y));

  // Horizontal RGB convergence error — the guns don't quite land together.
  float ab = uAberr / uRes.x;
  vec3 col = vec3(
    texture(uGrille, uv - vec2(ab, 0.0)).r,
    texture(uGrille, uv).g,
    texture(uGrille, uv + vec2(ab, 0.0)).b
  );
  vec3 halo = texture(uHalo, uv).rgb;
  // Phosphor-mask factor at this pixel (1 = lit cell, ~0 = black gap / scanline).
  float maskA = texture(uGrille, uv).a;

  // Flicker + rolling luminance band when animated.
  float I = uIntensity;
  if (uAnimated > 0.0) {
    // Both terms are phrased as a DEVIATION from the steady tube (1.0) and then
    // scaled by the depth, so Intensity 0 leaves I at exactly uIntensity — the
    // still frame — instead of parking it 3.5% down with the flicker frozen.
    float flick = -0.035 + 0.035 * sin(uTime * 12.566371)
       + 0.025 * (hash21(vec2(floor(fract(uTime) * 24.0 * uAnimated), 3.0)) - 0.5);
    I *= 1.0 + uAnimated * flick;
    // The hum bar rolls one full screen per cycle, so it is back where it
    // started when the cycle wraps (at 0.13 screens per cycle it teleported at
    // every loop point). Intensity still sets how bright the bar is.
    float bandPos = fract(uv.y - fract(uTime)) - 0.5;
    I *= 1.0 + uAnimated * 0.12 * exp(-bandPos * bandPos * 36.0);
  }

  // Soft-saturated bloom screen-added over the tube face. Held back inside the
  // mask's black gaps so a bright/high-contrast picture can't bloom the grid
  // and the scanlines shut — the structure survives at any drive level.
  vec3 glow = 1.0 - exp(-halo * (uGlowGain * I) * 1.8);
  col = col * I + glow * (1.0 - 0.5 * col);

  // Broadcast static: fine luminance grain, heavier in the shadows.
  if (uNoiseAmt > 0.001) {
    // Same rule as the sync jitter: the static re-scatters at a rate set by the
    // depth, so at 0 it is the fixed grain the paused tube shows.
    float tn = fract(uTime) * uAnimated;
    float n = hash21(vUV * uRes + vec2(fract(tn) * 913.0, fract(tn * 0.71) * 541.0));
    float lum = dot(col, vec3(0.299, 0.587, 0.114));
    col += (n - 0.5) * uNoiseAmt * mix(0.16, 0.05, clamp(lum * 2.0, 0.0, 1.0));
  }

  // Corner vignette on the warped screen.
  vec2 c = uv - 0.5;
  col *= 1.0 - uVig * smoothstep(0.08, 0.55, dot(c, c));

  col *= edgeFade * inside;
  // Everything above stacks multiplicatively — mask compensation, master gain,
  // bloom, flicker. A hard clamp here lets that stack pin whole regions at pure
  // white, which is what made Brightness/Contrast wash the picture out of the
  // frame. Roll the highlights off instead: overdrive compresses, tonal
  // separation (and the phosphor structure) survives at any drive.
  vec3 s = 0.75 + 0.25 * (1.0 - exp(-max(col - 0.75, 0.0) / 0.25));
  col = mix(col, s, step(vec3(0.75), col));
  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`,d=!1,m=null,p=null,g=null,v=null,x=null,b=null,w=null,y=null,T={},A="",E=0,R=!1,S=0,_=0;function C(e,t,a){let o=e.createShader(t);return(e.shaderSource(o,a),e.compileShader(o),e.getShaderParameter(o,e.COMPILE_STATUS))?o:(console.error("crt shader:",e.getShaderInfoLog(o)),null)}function k(e,t,a){let o=C(e,e.VERTEX_SHADER,s),r=C(e,e.FRAGMENT_SHADER,t);if(!o||!r)return null;let i=e.createProgram();if(e.attachShader(i,o),e.attachShader(i,r),e.linkProgram(i),!e.getProgramParameter(i,e.LINK_STATUS))return console.error("crt link:",e.getProgramInfoLog(i)),null;let n={};for(let t of a)n[t]=e.getUniformLocation(i,t);return{prog:i,uni:n}}function P(e){let t=e.createTexture();return e.bindTexture(e.TEXTURE_2D,t),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),t}function U(e,t,a){let o=P(e);e.texImage2D(e.TEXTURE_2D,0,e.RGBA,t,a,0,e.RGBA,e.UNSIGNED_BYTE,null);let r=e.createFramebuffer();return e.bindFramebuffer(e.FRAMEBUFFER,r),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,o,0),e.bindFramebuffer(e.FRAMEBUFFER,null),{tex:o,fbo:r,w:t,h:a}}function I(){(0,o.releaseContext)(p),(0,o.forgetGL)("crt"),d=!1,m=null,p=null,g=null,v=null,x=null,b=null,w=null,y=null,T={},A="",E=0,R=!1,S=0,_=0}function M(e,t,a,o,r){let i=p;i.bindFramebuffer(i.FRAMEBUFFER,t.fbo),i.viewport(0,0,t.w,t.h),i.useProgram(w.prog),i.activeTexture(i.TEXTURE0),i.bindTexture(i.TEXTURE_2D,e),i.uniform1i(w.uni.uTex,0),i.uniform2f(w.uni.uStep,a*r/t.w,o*r/t.h),i.drawArrays(i.TRIANGLES,0,3)}let L={phosphor:0,amber:1,ice:2,magenta:3,vapor:4,rgb:5},D={grille:0,slot:1,dots:2};e.s(["renderCRT",0,function(e,s,l,C,F,B=1){if(!e.source)return;if(!function(){if(d)return!1;if(p&&!p.isContextLost())return(0,o.touchGL)("crt",I),!0;p&&I();try{(m=document.createElement("canvas")).addEventListener("webglcontextlost",e=>{e.preventDefault(),I()}),(0,o.touchGL)("crt",I);let e=m.getContext("webgl2",{alpha:!1,antialias:!1,depth:!1,stencil:!1,premultipliedAlpha:!1});if(!e||(x=k(e,c,["uSrc","uRes","uPitch","uMaskKind","uPalette","uHue","uScan","uCovC","uCovP","uCovT","uNoise","uTime","uAnimated","uBeam","uBeamAmt","uBeamDir","uBeamMode","uContrast","uBright","uInvert"]),b=k(e,u,["uCur","uHist","uDecay"]),w=k(e,h,["uTex","uStep"]),y=k(e,f,["uGrille","uHalo","uRes","uCurve","uVig","uNoiseAmt","uAberr","uIntensity","uGlowGain","uTime","uAnimated"]),!x||!b||!w||!y))return d=!0,!1;let t=e.createVertexArray();e.bindVertexArray(t);let a=e.createBuffer();return e.bindBuffer(e.ARRAY_BUFFER,a),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0),v=P(e),p=e,g=t,!0}catch(e){return console.error("crt init:",e),d=!0,!1}}())return void s.drawImage((0,t.effectFrame)(e),0,0,l,C);let G=p;(m.width!==l||m.height!==C)&&(m.width=l,m.height=C),function(e,t){let a=`${e}x${t}`;if(A===a)return;A=a;let o=p;for(let e of Object.values(T))o.deleteTexture(e.tex),o.deleteFramebuffer(e.fbo);let r=Math.max(1,e>>2),i=Math.max(1,t>>2);T={grille:U(o,e,t),histA:U(o,e,t),histB:U(o,e,t),q0:U(o,r,i),q1:U(o,r,i),q2:U(o,r,i)},E=0}(l,C),G.activeTexture(G.TEXTURE0),G.bindTexture(G.TEXTURE_2D,v),G.pixelStorei(G.UNPACK_FLIP_Y_WEBGL,!0);try{(0,i.uploadSourceTex)(G,v,e,(0,t.effectFrame)(e))}catch{return}let V=(0,a.coverageAmount)(e),O=(0,a.covGLUniforms)(V<1?(0,a.solveSourceCoverage)(e,V,l,C):null,!0),N=Math.max(0,Math.min(1,(e.crtPitch??40)/100)),X=Math.max(2,(2.5+9.5*N+N*N*N*22)*B),z=e.crtGlow??60,W=(e.crtNoise??30)/100,H=(e.crtIntensity??100)/100,q=259*(e.contrast+255)/(255*(259-e.contrast)),Y=!!e.animated&&null!=F,j=Y?F/Math.max(300,e.animSpeed||3e3):0;G.bindVertexArray(g);let K=T;G.bindFramebuffer(G.FRAMEBUFFER,K.grille.fbo),G.viewport(0,0,l,C),G.useProgram(x.prog),G.activeTexture(G.TEXTURE0),G.bindTexture(G.TEXTURE_2D,v),G.uniform1i(x.uni.uSrc,0),G.uniform2f(x.uni.uRes,l,C),G.uniform1f(x.uni.uPitch,X),G.uniform1f(x.uni.uMaskKind,D[e.crtMask??"slot"]??1),G.uniform1f(x.uni.uPalette,L[e.crtPalette??"phosphor"]??0),G.uniform1f(x.uni.uHue,(e.crtHue??0)*Math.PI/180),G.uniform1f(x.uni.uScan,(e.crtScanlines??55)/100),G.uniform2f(x.uni.uCovC,O.c[0],O.c[1]),G.uniform4f(x.uni.uCovP,O.p[0],O.p[1],O.p[2],O.p[3]),G.uniform1f(x.uni.uCovT,O.t),G.uniform1f(x.uni.uNoise,W),G.uniform1f(x.uni.uTime,j),G.uniform1f(x.uni.uAnimated,(0,n.animAmount)(e,F)),Y&&(!R||F<_)&&(_=F);let $=Math.max(300,e.animSpeed||3e3),J=Y?Math.min(1,(F-_)/$%1/.7):0;G.uniform1f(x.uni.uBeam,J),G.uniform1f(x.uni.uBeamAmt,Math.min(1,Math.max(0,(e.animIntensity??60)/100)));let[Z,Q,ee]=(0,r.scanUniform)(e.animPreset);G.uniform2f(x.uni.uBeamDir,Z,Q),G.uniform1f(x.uni.uBeamMode,ee),G.uniform1f(x.uni.uContrast,q),G.uniform1f(x.uni.uBright,e.brightness/100),G.uniform1f(x.uni.uInvert,+!!e.invert),G.drawArrays(G.TRIANGLES,0,3);let et=(e.crtPersistence??55)/100,ea=K.grille.tex;if(Y&&et>.001){(!R||F<S)&&function(){let e=p;for(let t of[T.histA,T.histB])e.bindFramebuffer(e.FRAMEBUFFER,t.fbo),e.clearColor(0,0,0,1),e.clear(e.COLOR_BUFFER_BIT);e.bindFramebuffer(e.FRAMEBUFFER,null)}();let e=0===E?K.histA:K.histB,t=0===E?K.histB:K.histA;G.bindFramebuffer(G.FRAMEBUFFER,t.fbo),G.viewport(0,0,l,C),G.useProgram(b.prog),G.activeTexture(G.TEXTURE0),G.bindTexture(G.TEXTURE_2D,K.grille.tex),G.uniform1i(b.uni.uCur,0),G.activeTexture(G.TEXTURE1),G.bindTexture(G.TEXTURE_2D,e.tex),G.uniform1i(b.uni.uHist,1);let a=Math.min(100,Math.max(8,F-S));G.uniform1f(b.uni.uDecay,Math.pow(.5,a/((.15+1.2*et)*1e3))),G.drawArrays(G.TRIANGLES,0,3),ea=t.tex,E^=1}R=Y,S=F??0;let eo=(.7+z/100*1.6)*B;M(ea,K.q0,1,0,eo),M(K.q0.tex,K.q1,0,1,eo),M(K.q1.tex,K.q0,1,0,2*eo),M(K.q0.tex,K.q2,0,1,2*eo),G.bindFramebuffer(G.FRAMEBUFFER,null),G.viewport(0,0,l,C),G.useProgram(y.prog);let er=(e,t,a)=>{G.activeTexture(G.TEXTURE0+e),G.bindTexture(G.TEXTURE_2D,t),G.uniform1i(y.uni[a],e)};er(0,ea,"uGrille"),er(1,K.q2.tex,"uHalo"),G.uniform2f(y.uni.uRes,l,C),G.uniform1f(y.uni.uCurve,(e.crtCurvature??25)/100*V),G.uniform1f(y.uni.uVig,0),G.uniform1f(y.uni.uNoiseAmt,W*V),G.uniform1f(y.uni.uAberr,(e.crtAberration??20)/100*3*B*V),G.uniform1f(y.uni.uIntensity,1+(H-1)*V),G.uniform1f(y.uni.uGlowGain,(.35+z/100*1.15)*V),G.uniform1f(y.uni.uTime,j),G.uniform1f(y.uni.uAnimated,(0,n.animAmount)(e,F)),G.drawArrays(G.TRIANGLES,0,3),s.drawImage(m,0,0)}])}],
[[74247], e=>{"use strict";e.s(["livePaints",()=>er,"render",()=>ea]);var t=e.i(61008),n=e.i(74121),r=e.i(64764),a=e.i(65443),i=e.i(85534),o=e.i(32260),l=e.i(10308),s=e.i(35722),d=e.i(88884),c=e.i(69160),u=e.i(82546),h=e.i(3818),f=e.i(62940),m=e.i(99672),g=e.i(51067),p=e.i(3134),b=e.i(16986),y=e.i(3574),M=e.i(15267),v=e.i(20118),x=e.i(45840),w=e.i(15216),S=e.i(5428),T=e.i(17083),P=e.i(145),A=e.i(29367),C=e.i(66084),E=e.i(12553),F=e.i(90806),I=e.i(85537);function R(e,t,r,a){var i,o,l,s;let d,c=(0,M.perfStart)();i=e,o=t,l=r,s=a,d=e=>!0===s._previewTile||!(0,n.isPostFxLocked)(e),s.levelsEnabled&&d("levels")&&(0,b.applyLevelsToContext)(i,o,l,{inBlack:s.levelsInBlack,inWhite:s.levelsInWhite,gamma:s.levelsGamma,outBlack:s.levelsOutBlack,outWhite:s.levelsOutWhite,channel:s.levelsChannel}),s.curvesEnabled&&d("curves")&&(0,y.applyCurvesToContext)(i,o,l,{rgb:s.curvesRgb,r:s.curvesR,g:s.curvesG,b:s.curvesB}),(0,M.perfEnd)("tone",c)}let k=null,B="",D=new Set(["halftone","risograph","forms","waves","stippling","schematic","dreamdust","ukiyoe","crt","warpbloom","lofi","starburst","prism","retrostitch","molten","vitrine","marble","liquidglass","glitch","datamosh","lightwind","forensics","blueprint","topography","specimen","lattice","keycap","rgbsplit","duotone","edgeglow","posterize","scanline","crosshatch","neongrid","ledmatrix","thermal","glassorb",...I.SHADER_FX_MODES]),L=[0,32,8,40,2,34,10,42,48,16,56,24,50,18,58,26,12,44,4,36,14,46,6,38,60,28,52,20,62,30,54,22,3,35,11,43,1,33,9,41,51,19,59,27,49,17,57,25,15,47,7,39,13,45,5,37,63,31,55,23,61,29,53,21].map(e=>(e+.5)/64),_=null,z=-1,N=null,$=null,O=-1,U=null,W="",H=null;function G(e,t){if(H&&H.img===e&&H.k===t)return H.pal;let n=(0,w.extractPalette)(e,t);return H={img:e,k:t,pal:n},n}let q=new Float32Array(256),V=new Float32Array(256);for(let e=0;e<256;e++)q[e]=Math.pow(e/255,.4),V[e]=Math.pow(e/255,.3);let Y=new Float32Array(1024);for(let e=0;e<1024;e++)Y[e]=Math.sin(e/1024*Math.PI*2);let X={mono:[[0,0,0,0],[1,255,255,255]],fire:[[0,0,0,0],[.25,90,10,10],[.5,220,60,10],[.75,250,180,30],[1,255,255,220]],ice:[[0,4,6,20],[.3,20,50,120],[.6,40,150,220],[1,235,250,255]],sepia:[[0,30,20,10],[.5,150,110,70],[1,245,235,205]],viridis:[[0,68,1,84],[.33,49,104,142],[.66,53,183,121],[1,253,231,37]],magma:[[0,0,0,4],[.25,81,18,124],[.5,183,55,121],[.75,252,137,97],[1,252,253,191]],sunset:[[0,13,27,42],[.3,106,5,114],[.6,171,35,70],[.85,247,127,0],[1,252,191,73]]},j={},K=null;function J(e,t,n,r){let a=(0,M.perfStart)();(function(e,t,n,r){let a=r.gradientMap||"none";"none"!==a&&t>0&&n>0&&function(e,t,n,r,a){let i=function(e){if(j[e])return j[e];let t=X[e];if(!t)return null;let n=new Uint8Array(768);for(let e=0;e<256;e++){let r=e/255,a=t[0],i=t[t.length-1];for(let e=0;e<t.length-1;e++)if(r>=t[e][0]&&r<=t[e+1][0]){a=t[e],i=t[e+1];break}let o=i[0]-a[0]||1,l=Math.max(0,Math.min(1,(r-a[0])/o));n[3*e]=a[1]+(i[1]-a[1])*l,n[3*e+1]=a[2]+(i[2]-a[2])*l,n[3*e+2]=a[3]+(i[3]-a[3])*l}return j[e]=n,n}(r);if(!i||a<=0)return;let o=e.getImageData(0,0,t,n),l=o.data,s=Math.min(1,a);for(let e=0;e<l.length;e+=4){let t=3*(.299*l[e]+.587*l[e+1]+.114*l[e+2]|0);l[e]=l[e]+(i[t]-l[e])*s,l[e+1]=l[e+1]+(i[t+1]-l[e+1])*s,l[e+2]=l[e+2]+(i[t+2]-l[e+2])*s}e.putImageData(o,0,0)}(e,t,n,a,(r.gradientMapAmount??100)/100);let i=null==r.saturation?100:r.saturation,o=r.hue||0,l=r.vibrance||0;if((100!==i||0!==o||0!==l)&&!(t<=0)&&!(n<=0)){if(100!==i||0!==o){K||(K=document.createElement("canvas")),(K.width!==t||K.height!==n)&&(K.width=t,K.height=n);let r=K.getContext("2d");r&&(r.clearRect(0,0,t,n),r.drawImage(e.canvas,0,0),e.save(),e.filter=`saturate(${i}%) hue-rotate(${o}deg)`,e.clearRect(0,0,t,n),e.drawImage(K,0,0),e.restore())}0!==l&&function(e,t,n,r){let a=e.getImageData(0,0,t,n),i=a.data,o=r/100;for(let e=0;e<i.length;e+=4){let t=i[e],n=i[e+1],r=i[e+2],a=1+o*(1-((t>n?t>r?t:r:n>r?n:r)-(t<n?t<r?t:r:n<r?n:r))/255)*1.5,l=.299*t+.587*n+.114*r;i[e]=l+(t-l)*a,i[e+1]=l+(n-l)*a,i[e+2]=l+(r-l)*a}e.putImageData(a,0,0)}(e,t,n,l)}})(e,t,n,r),(0,M.perfEnd)("tone",a)}let Q=["▒░·","║┃│┊","╳╲⟍⋱","╋✚┼+","◆⬥◇⋄"],Z=[0,1,2,6,3,4,5,7],ee=[0,6,1,7,4,2,5,3],et={braille:1,lines:1,diagonal:1,mixed:1},en=0,er=()=>en;function ea(e,b,y,I,H,X,j){let K=(0,M.perfStart)();if(function(e,b,y,I,H,X,j){let K,en,er,ea;if((!(0,n.isModeLocked)(e.renderMode)||e._previewTile)&&(0,F.canDrawMode)(e.renderMode)||(e={...e,renderMode:t.RECIPE_DEFAULTS.renderMode}),!e.source||!e.imageData)return;(0,A.enforceLegoBlockSize)(e);let ei=j||1;e.source;let eo=e.fontSize*ei,el=.6*eo,es=Math.max(1,Math.round(e.sourceW*ei)),ed=Math.max(1,Math.round(e.sourceH*ei));b.width!==es&&(b.width=es),b.height!==ed&&(b.height=ed),"output-canvas"!==b.id||b.hasAttribute("data-sized")||b.setAttribute("data-sized","");let ec=e.renderMode,eu="mosaic"===ec||"lego"===ec||"dots"===ec||"pixel"===ec||"3d"===ec||"block-chars"===ec||"disco"===ec,eh=(eu?Math.ceil:Math.floor)(es/el),ef=(eu?Math.ceil:Math.floor)(ed/eo);if((0,d.paintBackdrop)(e,y,es,ed,I),(0,f.captureAnimStyleBase)(y,es,ed,e,X),"dither"===e.renderMode){(0,g.renderDitherEngine)(e,y,es,ed,X,ei),e.overlayOpacity>0&&(y.save(),y.globalAlpha=(e.overlayOpacity||0)/100,y.globalCompositeOperation=e.overlayBlend||"multiply",y.fillStyle=e.overlayColor||"#ff0000",y.fillRect(0,0,es,ed),y.restore()),e.grayscale>0&&(y.save(),y.globalAlpha=(e.grayscale||0)/100,y.globalCompositeOperation="saturation",y.fillStyle="#000",y.fillRect(0,0,es,ed),y.restore());let t=(0,E.getMaskHasContent)();if(e.maskEnabled&&t&&H){y.save(),y.globalCompositeOperation=e.maskInvert?"destination-out":"destination-in",y.drawImage(H,0,0,es,ed),y.restore(),y.save(),y.globalCompositeOperation="destination-over";let t=(0,d.revealFrame)(e,es,ed,I);t?(y.imageSmoothingEnabled=!0,y.imageSmoothingQuality="high",y.drawImage(t,0,0,es,ed)):(y.fillStyle="#000",y.fillRect(0,0,es,ed)),y.restore()}(0,u.hasActivePostEffects)(e)&&(0,u.applyPostProcessing)(y,es,ed,e,ei),(0,f.applyAnimStyle)(y,es,ed,e,X),(0,h.applyShimmer)(y,es,ed,e,X),J(y,es,ed,e),R(y,es,ed,e),(0,p.drawTextLayer)(y,es,ed,e,ei);return}if((0,F.isReplacementMode)(e.renderMode)){let t=(0,F.getProRenderer)(e.renderMode);if(t){let n=(0,M.perfStart)();t(e,y,es,ed,X,ei),(0,M.perfEnd)("engine",n)}{let t=e.coverage??100;if(t<100&&!D.has(e.renderMode)){let n=(0,d.revealFrame)(e,es,ed,I);if(n){let e=N||(N=document.createElement("canvas"));(e.width!==es||e.height!==ed)&&(e.width=es,e.height=ed);let r=e.getContext("2d");r.clearRect(0,0,es,ed),r.imageSmoothingEnabled=!0,r.imageSmoothingQuality="high",r.drawImage(n,0,0,es,ed),r.globalCompositeOperation="destination-in",r.imageSmoothingEnabled=!1;let a=r.createPattern(function(e){let t=Math.round(100*e);if(_&&z===t)return _;let n=_||document.createElement("canvas");n.width=8,n.height=8;let r=n.getContext("2d"),a=r.createImageData(8,8);for(let t=0;t<64;t++){let n=L[t]>=e;a.data[4*t+3]=255*!!n}return r.putImageData(a,0,0),_=n,z=t,n}(t/100),"repeat");r.fillStyle=a,r.fillRect(0,0,es,ed),r.globalCompositeOperation="source-over",y.save(),y.imageSmoothingEnabled=!1,y.drawImage(e,0,0),y.restore()}}}e.overlayOpacity>0&&(y.save(),y.globalAlpha=(e.overlayOpacity||0)/100,y.globalCompositeOperation=e.overlayBlend||"multiply",y.fillStyle=e.overlayColor||"#ff0000",y.fillRect(0,0,es,ed),y.restore()),e.grayscale>0&&(y.save(),y.globalAlpha=(e.grayscale||0)/100,y.globalCompositeOperation="saturation",y.fillStyle="#000",y.fillRect(0,0,es,ed),y.restore());let n=(0,E.getMaskHasContent)();if(e.maskEnabled&&n&&H){y.save(),y.globalCompositeOperation=e.maskInvert?"destination-out":"destination-in",y.drawImage(H,0,0,es,ed),y.restore(),y.save(),y.globalCompositeOperation="destination-over";let t=(0,d.revealFrame)(e,es,ed,I);t?(y.imageSmoothingEnabled=!0,y.imageSmoothingQuality="high",y.drawImage(t,0,0,es,ed)):(y.fillStyle="#000",y.fillRect(0,0,es,ed)),y.restore()}(0,u.hasActivePostEffects)(e)&&(0,u.applyPostProcessing)(y,es,ed,e,ei),(0,f.applyAnimStyle)(y,es,ed,e,X),(0,h.applyShimmer)(y,es,ed,e,X),J(y,es,ed,e),R(y,es,ed,e),(0,p.drawTextLayer)(y,es,ed,e,ei);return}if("schematic"===e.renderMode){(0,v.renderSchematic)(e,y,es,ed,X);{let t=(0,c.coverageAmount)(e);if(t<1){let n=(0,d.revealFrame)(e,es,ed,I);n&&(y.save(),y.globalCompositeOperation="destination-over",y.globalAlpha=t,y.fillStyle="#000",y.fillRect(0,0,es,ed),y.globalAlpha=1,y.imageSmoothingEnabled=!0,y.imageSmoothingQuality="high",y.drawImage(n,0,0,es,ed),y.restore())}}e.overlayOpacity>0&&(y.save(),y.globalAlpha=(e.overlayOpacity||0)/100,y.globalCompositeOperation=e.overlayBlend||"multiply",y.fillStyle=e.overlayColor||"#ff0000",y.fillRect(0,0,es,ed),y.restore()),e.grayscale>0&&(y.save(),y.globalAlpha=(e.grayscale||0)/100,y.globalCompositeOperation="saturation",y.fillStyle="#000",y.fillRect(0,0,es,ed),y.restore());let t=(0,E.getMaskHasContent)();if(e.maskEnabled&&t&&H){y.save(),y.globalCompositeOperation=e.maskInvert?"destination-out":"destination-in",y.drawImage(H,0,0,es,ed),y.restore(),y.save(),y.globalCompositeOperation="destination-over";let t=(0,d.revealFrame)(e,es,ed,I);t?(y.imageSmoothingEnabled=!0,y.imageSmoothingQuality="high",y.drawImage(t,0,0,es,ed)):(y.fillStyle="#000",y.fillRect(0,0,es,ed)),y.restore()}(0,u.hasActivePostEffects)(e)&&(0,u.applyPostProcessing)(y,es,ed,e,ei),(0,f.applyAnimStyle)(y,es,ed,e,X),(0,h.applyShimmer)(y,es,ed,e,X),J(y,es,ed,e),R(y,es,ed,e),(0,p.drawTextLayer)(y,es,ed,e,ei);return}let em=r.STYLE_POOLS;if(!(K="mixed"===e.renderMode?e.charSet:em[e.renderMode]?em[e.renderMode]:e.charSet).length)return;let eg=K.replace(/ /g,"")||K,ep=e.imageData.data,eb=e.edgeData,ey=e._imgW||e.sourceW,eM=e._imgH||e.sourceH,ev=ey/(e.sourceW*ei),ex=eM/(e.sourceH*ei);e.coverage;let ew=e.edgeEmphasis/100,eS=e.darkThreshold,eT=e.brightness/100,eP=259*(e.contrast+255)/(255*(259-e.contrast)),eA=e.charOpacity/100,eC=e.renderMode,eE="dots"===eC,eF="pixel"===eC,eI="lego"===eC,eR="mosaic"===eC,ek="braille"===eC,eB="3d"===eC,eD="disco"===eC,eL="shapes"===eC,e_=1===et[eC],ez=eb&&eb.dirs&&eb.dirs.length?eb.dirs:null,eN=eb&&eb.ridge&&eb.ridge.length?eb.ridge:null,e$="characters"===eC&&!e.randomChars&&ew>0&&!!ez&&!!eN,eO=.6-.4*ew,eU=el*ev,eW=eo*ex,eH=Math.max(1,Math.floor(eU/4)),eG=Math.max(1,Math.floor(eW/4)),eq=eb?eb.width:0,eV=255,eY=0,eX=Math.max(1,Math.floor(Math.min(ef,eh)/40));for(let e=0;e<ef;e+=eX)for(let t=0;t<eh;t+=eX){let n=Math.floor((t+.5)*el*ev),r=Math.floor((e+.5)*eo*ex);if(n>=ey||r>=eM)continue;let a=(r*ey+n)*4,i=.299*ep[a]+.587*ep[a+1]+.114*ep[a+2];i<eV&&(eV=i),i>eY&&(eY=i)}let ej=eY-eV||1,eK=null,eJ=H?H.getContext("2d"):null,eQ=(0,E.getMaskHasContent)(),eZ=e.maskEnabled&&eQ&&eJ;if(eZ&&H&&eJ){let e=`${(0,E.getMaskEpoch)()}|${H.width}x${H.height}`;B===e&&k||(k=eJ.getImageData(0,0,H.width,H.height).data,B=e),eK=k}let e0=e.blendMode||"source-over",e1="solid"===e.bgMode&&"source-over"!==e0;e1&&y.clearRect(0,0,es,ed),y.globalCompositeOperation=e0,y.font=`${eo}px "Courier New", Courier, monospace`,y.textBaseline="top";let e2=!!(e.postEffects.charBloom?.enabled||e.postEffects.charChroma?.enabled),e5=(0,s.isBitmapRamp)(K),e3=!e2&&!e5&&(0,o.glyphBatchBegin)(es,ed,eo),e4=eh>0?1/eh:0,e8=ef>0?1/ef:0,e6=e.animated&&void 0!==X,e7=e.animRandomness/100,e9=e.animIntensity/100,te=1-e9,tt=e6?X/e.animSpeed:0,tn=null;if(e6){let t=`${e.animPreset}:${e7}:${eh}:${ef}`;if(W!==t){let n=eh*ef*3;(!U||U.length<n)&&(U=new Float32Array(n));for(let t=0;t<ef;t++)for(let n=0;n<eh;n++){let{phase:r,jitter:i}=(0,a.getAnimPhase)(n,t,eh,ef,e.animPreset,e7),o=(7919*n+6271*t+n*n*3571)%1e4/1e4,l=(t*eh+n)*3;U[l]=r,U[l+1]=i,U[l+2]=o}W=t}tn=U}let tr=eR&&(0,m.mosaicShimmerActive)(e,X),ta=tr?(0,m.mosaicShimmerPass)(e,eh,ef,X):null,ti=null;!eD&&e.lightsEnabled&&e.lights&&e.lights.length&&(ti=e.lights.map(e=>({x:e.x,y:e.y,r:e.radius,r2:e.radius*e.radius,intens:e.intensity/100})));let to=!!(e.depthEnabled&&e.depthData),tl=null,ts=0,td=0,tc=0,tu=0,th=0,tf=0;if(to){let t=e.depthData;tl=t.data,ts=t.width,td=t.height,th=e.depthFog/100,tf=e.depthScale/100;let n=e.depthParallax/100*eo*2.4;if(n>0&&void 0!==X){let t=.001*X*(.25+e.depthParallaxSpeed/100*1.1);tc=Math.cos(t)*n,tu=Math.sin(.83*t)*n*.55}}if(eL){let t=e._bgFrameSource||I;t&&(0,x.drawShapesPass)(e,y,es,ed,t,X)}eI&&(0,A.legoTilesBegin)(el,eo);let tm="asciiStudio"===eC,tg="source"!==e.asciiPalette?"graded"===e.asciiColorMode||"source"===e.asciiColorMode?"band":e.asciiColorMode:"source",tp=[],tb=[],ty=0,tM=(0,T.mulberry32)(0x9e3779b1*(e.asciiConfettiSeed||1)>>>0||1);tm&&(en={sat:e.asciiSat,vibrance:e.asciiVibrance,hue:e.asciiHue,tint:e.asciiTint,tintAmt:e.asciiTintAmt},er={black:e.asciiBlack,white:e.asciiWhite,gamma:e.asciiGamma,contrast:e.asciiLvContrast,posterize:e.asciiPosterize,invert:e.asciiLvInvert},ea={enabled:"off"!==e.asciiAnimPreset,preset:e.asciiAnimPreset,speed:e.asciiAnimSpeed,amp:e.asciiAnimAmp,freq:e.asciiAnimFreq,direction:e.asciiAnimDir,cx:e.asciiAnimCx,cy:e.asciiAnimCy,spatial:e.asciiAnimSpatial,driftAmt:e.asciiDrift,confetti:e.asciiConfetti,confettiSeed:e.asciiConfettiSeed,confettiSize:e.asciiConfettiSize,palWave:e.asciiPalWave,palWaveBlend:e.asciiPalWaveBlend},tp=("extract"===e.asciiPalette?G(e.imageData,e.asciiExtractK):w.STUDIO_PALETTES[e.asciiPalette]?.colors||w.STUDIO_PALETTES.acidPop.colors).map(w.hexToRgb),ea.enabled&&"paletteWave"===ea.preset&&(tb=(e.asciiPalWave.length?e.asciiPalWave:["acidPop"]).map(t=>("extract"===t?G(e.imageData,e.asciiExtractK):w.STUDIO_PALETTES[t]?.colors||w.STUDIO_PALETTES.acidPop.colors).map(w.hexToRgb))),ty=ea.enabled&&null!=X?X/1e3:0);let tv=tm&&"shapes"===e.asciiGlyphKind,tx=[],tw=new Map;if(tv)for(let t of[...e.asciiShapeCombo.map(P.getShape).filter(Boolean),...(e.asciiShapeSvgs||[]).map(P.importSVGCached).filter(Boolean)])tw.set(t.id,t),tx.push(t.id);let tS=(t,n)=>{let r=43758.5453*Math.sin(127.1*t+311.7*n+.017*(e.asciiConfettiSeed||1));return r-Math.floor(r)},tT=!eB&&!eL&&(0,l.textCaptureBegin)(eh,ef);if(!eB&&!eL){for(let t=0;t<ef;t++)for(let n=0;n<eh;n++){let r,a,d=Math.min(ey-1,Math.floor((n+.5)*el*ev)),c=Math.min(eM-1,Math.floor((t+.5)*eo*ex));if(d>=ey||c>=eM)continue;if(eZ&&eK&&H){let r=H.width,a=H.height,i=(n+.5)*el/ei,o=(t+.5)*eo/ei,l=.5*el/ei,s=.5*eo/ei,d=0,c=0;for(let e=-1;e<=1;e++)for(let t=-1;t<=1;t++){let n=Math.max(0,Math.min(r-1,Math.floor(i+t*l*.98)));eK[(Math.max(0,Math.min(a-1,Math.floor(o+e*s*.98)))*r+n)*4+3]>128&&d++,c++}if(e.maskInvert?d===c:0===d)continue}let u=(c*ey+d)*4,h=ep[u],f=ep[u+1],m=ep[u+2],g=.299*h+.587*f+.114*m,p=0,b=0;if(ti){let e=(n+.5)*e4,r=(t+.5)*e8;for(let t=0;t<ti.length;t++){let n=ti[t],a=e-n.x,i=r-n.y,o=a*a+i*i;if(o<n.r2){let e=1-Math.sqrt(o)/n.r,t=e*e*(3-2*e),r=e*e*e*e;p+=t*n.intens,b+=(.5*t+.9*r)*n.intens}}p=Math.min(1.5,p),b=Math.min(1,b)}let M=Math.max(0,Math.min(1,(g-eV)/ej+p));e.invert&&(M=1-M);let v=eF||eI||eR||eB||eD,x=(e_?.3:.6)*(1-eS/100),T=1;if(!v){let e=.55*x,t=(M-e)/(x-e||1),n=t<0?0:t>1?1:t;T=n*n*(3-2*n)}let C=Math.max(0,Math.min(255,eP*(h-128)+128+255*eT)),E=Math.max(0,Math.min(255,eP*(f-128)+128+255*eT)),F=Math.max(0,Math.min(255,eP*(m-128)+128+255*eT));if(b>0){let e=b;C=Math.min(255,C+(255-C)*e),E=Math.min(255,E+(240-E)*e),F=Math.min(255,F+(214-F)*e)}let I=1;if(tm){let r=(0,w.gradeRGB)(h,f,m,en),a=(0,w.applyLevels)((0,w.luma)(r[0],r[1],r[2]),er),i=tp,o=null,l=0,s=0;if(ea.enabled){let e=(0,S.animMods)(ea,n,t,eh,ef,a,ty);if(e.skip)continue;if(void 0!==e.palWaveIndex&&tb.length&&(i=tb[e.palWaveIndex%tb.length],(l=e.palWaveMix||0)>0&&(o=tb[(e.palWaveIndex+1)%tb.length])),e.lumAdd&&(a=(0,w.clamp01)(a+e.lumAdd)),e.bandShift&&(a=(0,w.clamp01)(a+e.bandShift)),ea.driftAmt&&(a=(a+ty*ea.driftAmt*.08)%1),e.hueAdd){let t=(0,w.rgbToHsl)(r[0],r[1],r[2]);r=(0,w.hslToRgb)(t[0]+e.hueAdd,t[1],t[2])}e.bandIndexAdd&&(s=e.bandIndexAdd),e.sizeMul&&(I=e.sizeMul)}let d=e.asciiBandSpread/100,c=(0,w.cellColor)(tg,a,r,i,d,tM,s);if(l>0&&o){let e=(0,w.cellColor)(tg,a,r,o,d,tM,s);c=[c[0]+(e[0]-c[0])*l,c[1]+(e[1]-c[1])*l,c[2]+(e[2]-c[2])*l]}let u=(0,S.confettiPick)(t*eh+n,ea,ty,i.length);u&&(c=i[u.colorIndex],I*=u.sizeMul),C=c[0],E=c[1],F=c[2],M=a}if(tv&&tx.length){let r=(0,P.pickShape)(e.asciiMixMode,tx,M,n,t,tS);if(r){let e=Math.min(el,eo)*(.2+.85*M)*I;if(e>.6){if(y.save(),y.translate(n*el+el/2,t*eo+eo/2),y.globalAlpha=eA,y.fillStyle=(0,w.rgbToHex)(C,E,F),Array.isArray(r))for(let t=0;t<r.length;t++){let n=tw.get(r[t]);if(!n)continue;let a=e*(1-t*(.7/Math.max(r.length-1,1)));a>.6&&(0,P.drawShape)(y,n,a)}else{let t=tw.get(r);t&&(0,P.drawShape)(y,t,e)}y.globalAlpha=1,y.restore()}}continue}let R=eb?eb.data[c*eb.width+d]:0,k=0;if(e$){let e=n*eU|0,r=t*eW|0,a=Math.min(ey-1,(n+1)*eU|0),i=Math.min(eM-1,(t+1)*eW|0);for(let t=r;t<=i;t+=eG){let n=t*eq;for(let t=e;t<=a;t+=eH){let e=eN[n+t];0!==e&&e>k&&(k=e)}}}let B=e$?k:R,D=e$?1:T;if(B>.05&&ew>0&&D>0){let e=Math.min(1,B*ew*2.5)*D;C=Math.min(255,C+(255-C)*e),E=Math.min(255,E+(255-E)*e),F=Math.min(255,F+(255-F)*e)}let L=255*B|0,_=M+q[L]*ew*D;if(v){if(e.coverage<100&&M<1-e.coverage/100)continue}else if(!ek&&_<x||e.coverage<100&&((0x466f45d*n^0x127409f*t)>>>0)%1e3>10*e.coverage)continue;let z=0,N=0,$=1,O=1;if(to&&tl){let e=Math.min(ts-1,d/ey*ts|0),t=tl[Math.min(td-1,c/eM*td|0)*ts+e],n=t-.5;if(z=n*tc,N=n*tu,th>0){let e=1-t;if(($=Math.max(0,1-th*e*e*1.4))<=.02)continue}tf>0&&(O=1-.65*tf*(1-t))}if(eE){let r=.45*Math.min(el,eo)*(.15+.85*M);if(r<.3)continue;let a=eA,i=1;if(e.animated&&void 0!==X&&tn){let r=(t*eh+n)*3,o=Math.sin((tt+tn[r]+tn[r+1])%1*Math.PI*2),l=e.animIntensity/100,s=.5+.5*o;a*=1-l+l*s,i=1-l+l*s}let o=r*O*i;if(o<.3)continue;y.fillStyle=`rgba(${Math.round(C)}, ${Math.round(E)}, ${Math.round(F)}, ${a*$})`,y.beginPath(),y.arc((n+.5)*el+z,(t+.5)*eo+N,o,0,2*Math.PI),y.fill();continue}if(eF){let r=e.invert?255-C:C,a=e.invert?255-E:E,i=e.invert?255-F:F,o=Math.round(255*Math.round(r/255*5)/5),l=Math.round(255*Math.round(a/255*5)/5),s=Math.round(255*Math.round(i/255*5)/5),d=eA;if(e.animated&&void 0!==X&&tn){let r=Math.sin((tt+tn[(t*eh+n)*3])%1*Math.PI*2),a=e.animIntensity/100;d*=1-a+a*(.5+.5*r)}y.fillStyle=`rgba(${o}, ${l}, ${s}, ${d*$})`;let c=(el-1)*O,u=(eo-1)*O;y.fillRect(n*el+.5+z+(el-1-c)/2,t*eo+.5+N+(eo-1-u)/2,c,u);continue}if(eI){let r=e.invert?255-C:C,a=e.invert?255-E:E,i=e.invert?255-F:F,o=Math.round(255*Math.round(r/255*7)/7),l=Math.round(255*Math.round(a/255*7)/7),s=Math.round(255*Math.round(i/255*7)/7),d=eA;if(e.animated&&void 0!==X&&tn){let r=Math.sin((tt+tn[(t*eh+n)*3])%1*Math.PI*2),a=e.animIntensity/100;d*=1-a+a*(.5+.5*r)}let c=d*$,u=(n+.5)*el+z,h=(t+.5)*eo+N;(0,A.drawLegoBrick)(y,u,h,o,l,s,c,O);continue}if(eR){let r=e.mosaicShape||"square";if("wide"===r&&n%2!=0||"tall"===r&&t%2!=0)continue;let a="wide"===r?2:1,i="tall"===r?2:1,o=0,l=0,s=0,d=0,c=Math.floor(n*el*ev),u=Math.min(ey,Math.floor((n+1)*el*ev)),h=Math.floor(t*eo*ex),f=Math.min(eM,Math.floor((t+1)*eo*ex)),m=Math.max(1,Math.floor((u-c)/3));for(let e=h;e<f;e+=m)for(let t=c;t<u;t+=m){let n=(e*ey+t)*4;o+=Math.max(0,Math.min(255,eP*(ep[n]-128)+128+255*eT)),l+=Math.max(0,Math.min(255,eP*(ep[n+1]-128)+128+255*eT)),s+=Math.max(0,Math.min(255,eP*(ep[n+2]-128)+128+255*eT)),d++}d>0&&(o/=d,l/=d,s/=d),e.invert&&(o=255-o,l=255-l,s=255-s);let g=eA,p=1,b=0;if(ta){let e=ta.tile(n,t);if(e.alpha<=0)continue;g*=e.alpha,p=e.scale,b=e.glint,1!==e.shade&&(o*=e.shade,l*=e.shade,s*=e.shade)}else if(!tr&&e.animated&&void 0!==X&&tn){let r=Math.sin((tt+tn[(t*eh+n)*3])%1*Math.PI*2),a=e.animIntensity/100;g*=1-a+a*(.5+.5*r)}b>0&&(o+=(255-o)*b,l+=(255-l)*b,s+=(255-s)*b);let M=el*a,v=eo*i,x=.2*Math.min(M,v),w=O*p,S=(M-2)*w,T=(v-2)*w,P=n*el+1+z+(M-2-S)/2,A=t*eo+1+N+(v-2-T)/2;y.fillStyle=`rgba(${Math.round(o)}, ${Math.round(l)}, ${Math.round(s)}, ${g*$})`,y.beginPath(),y.roundRect(P,A,S,T,x*w),y.fill();continue}if(eD){let r=0,a=0,i=0,o=0,l=Math.floor(n*el*ev),s=Math.min(ey,Math.floor((n+1)*el*ev)),d=Math.floor(t*eo*ex),c=Math.min(eM,Math.floor((t+1)*eo*ex)),u=Math.max(1,Math.floor((s-l)/3));for(let e=d;e<c;e+=u)for(let t=l;t<s;t+=u){let n=(e*ey+t)*4;r+=Math.max(0,Math.min(255,eP*(ep[n]-128)+128+255*eT)),a+=Math.max(0,Math.min(255,eP*(ep[n+1]-128)+128+255*eT)),i+=Math.max(0,Math.min(255,eP*(ep[n+2]-128)+128+255*eT)),o++}o>0&&(r/=o,a/=o,i/=o),e.invert&&(r=255-r,a=255-a,i=255-i);let h=(.299*r+.587*a+.114*i)/255,f=1+.45*h,m=Math.min(255,r*f),g=Math.min(255,a*f),p=Math.min(255,i*f),b=eA;if(e.animated&&void 0!==X&&tn){let r=Math.sin((tt+tn[(t*eh+n)*3])%1*Math.PI*2),a=e.animIntensity/100;b*=1-a+a*(.5+.5*r)}let M=1+(((0x165667b1*n^0x27d4eb2f*t^0x85ebca77*((e.discoSeed||1)>>>0))>>>0)%1e4/1e4-.5)*2*(.5*(1-(null==e.discoUniformity?80:e.discoUniformity)/100)),v=Math.max(0,Math.min(255,m*M)),x=Math.max(0,Math.min(255,g*M)),w=Math.max(0,Math.min(255,p*M)),S=(el-2)*O,T=(eo-2)*O,P=n*el+1+z+(el-2-S)/2,A=t*eo+1+N+(eo-2-T)/2,C=b*$,E=.3+.45*h,F=Math.min(255,v+(255-v)*E),I=Math.min(255,x+(255-x)*E),R=Math.min(255,w+(255-w)*E),k=Math.max(0,.6*v),B=Math.max(0,.6*x),D=Math.max(0,.6*w),L=y.createLinearGradient(P,A,P,A+T);if(L.addColorStop(0,`rgba(${Math.round(F)}, ${Math.round(I)}, ${Math.round(R)}, ${C})`),L.addColorStop(.18,`rgba(${Math.round(v)},   ${Math.round(x)},   ${Math.round(w)},   ${C})`),L.addColorStop(1,`rgba(${Math.round(k)}, ${Math.round(B)}, ${Math.round(D)}, ${C})`),y.fillStyle=L,y.fillRect(P,A,S,T),h>.45){let e=C*(h-.45)*1.4;y.fillStyle=`rgba(255, 255, 255, ${e})`,y.fillRect(P,A,S,1)}if(h>.55){let e=1.6*Math.max(S,T),t=y.createRadialGradient(P+S/2,A+T/2,0,P+S/2,A+T/2,e),n=.55*C*Math.min(1,(h-.55)/.45);t.addColorStop(0,`rgba(255, 255, 255, ${n})`),t.addColorStop(.5,`rgba(255, 255, 255, ${.35*n})`),t.addColorStop(1,"rgba(255, 255, 255, 0)"),y.save(),y.globalCompositeOperation="lighter",y.fillStyle=t,y.fillRect(P-e,A-e,2*e+S,2*e+T),y.restore()}continue}if(ek){let r=0,a=el*ev/2,s=eo*ex/4,d=n*el*ev,c=t*eo*ex,u=1-x||1,h=(eS-30)/100;for(let t=0;t<2;t++)for(let n=0;n<4;n++){let i=0;for(let e=0;e<4;e++){let r=Math.min(ey-1,Math.floor(d+(t+.25+(1&e)*.5)*a)),o=(Math.min(eM-1,Math.floor(c+(n+.25+(e>>1)*.5)*s))*ey+r)*4;i+=.299*ep[o]+.587*ep[o+1]+.114*ep[o+2]}let o=Math.max(0,Math.min(1,((i=eP*(.25*i-128)+128+255*eT)-eV)/ej));e.invert&&(o=1-o);let l=4*t+n;(o-x)/u+h>(ee[l]+.5)/8&&(r|=1<<Z[l])}if(0===r)continue;let f=String.fromCharCode(10240+r),m=eA;if(e.animated&&void 0!==X&&tn){let r=Math.sin((tt+tn[(t*eh+n)*3])%1*Math.PI*2),a=e.animIntensity/100;m*=1-a+a*(.5+.5*r)}tT&&(0,l.textCaptureCell)(n,t,f,C,E,F,m*$),e3&&b<=.05&&(0,o.glyphBatchPush)(f,n*el+z,t*eo+N,C,E,F,m*$)||(0,i.drawCharFx)(y,f,n*el+z,t*eo+N,C,E,F,m*$,eo,b,e);continue}let U=M,W=(e_?(U-x)/(1-x||1):U)+.15*(V[L]*ew*4*D)+(eS-30)/100;W=Math.max(0,Math.min(1,W));let G=K,j=eg;if("mixed"===e.renderMode){let e=((0x466f45d*n^0x127409f*t)>>>0)%Q.length;G=Q[e],j=Q[e]}e.randomChars?(a=Math.floor(Math.random()*j.length),r=j[a]):(a=Math.min(G.length-1,Math.floor((1-W)*G.length)),r=G[a]);let J=!1;if(e$&&" "!==r&&k>eO){r=G[0],J=!0;let e=Math.min(1,(.3+.55*ew)*Math.min(1,1.6*k))*D;C+=(255-C)*e,E+=(255-E)*e,F+=(255-F)*e}if(" "===r)continue;let et=eA,es=r;if(e6&&tn){let e=(t*eh+n)*3,r=tn[e],i=tn[e+1],o=tn[e+2],l=Y[Math.min(1023,((tt+r+i)%1+1)%1*1024|0)];if(et=eA*(te+(1-te)*(.5+.5*l)),!J&&e9>.2&&G.length>1&&l<-.3+.5*e7){let e=(100*o+.01*X|0)%3-1,t=Math.max(0,Math.min(G.length-1,a+e));es=G[t]}}let ed=et*$;tT&&(0,l.textCaptureCell)(n,t,es,C,E,F,ed);let ec=tm?eo*I:eo,eu=e5?s.BITMAP_GLYPHS[es]:void 0;if(void 0!==eu)if(1!==O){let e=n*el+el/2+z,r=t*eo+eo/2+N;y.save(),y.translate(e,r),y.scale(O,O),(0,s.drawBitmapGlyph)(y,eu,-el/2,-eo/2,el,eo,C,E,F,ed),y.restore()}else(0,s.drawBitmapGlyph)(y,eu,n*el+z,t*eo+N,el,eo,C,E,F,ed);else if(1!==O){let r=n*el+el/2+z,a=t*eo+eo/2+N;y.save(),y.translate(r,a),y.scale(O,O),(0,i.drawCharFx)(y,es,-el/2,-eo/2,C,E,F,ed,ec,b,e),y.restore()}else e3&&b<=.05&&!tm&&(0,o.glyphBatchPush)(es,n*el+z,t*eo+N,C,E,F,ed)||(0,i.drawCharFx)(y,es,n*el+z,t*eo+N,C,E,F,ed,ec,b,e)}e3&&(0,o.glyphBatchFlush)(y),eI&&(y.globalAlpha=1)}if(eB){let t=Math.max(2,(e.shape3dCellSize||12)*ei)/2,n=Math.sqrt(3)*t,r=(e.shape3dHSpacing||100)/100,i=(e.shape3dVSpacing||100)/100,o=n*r,l=1.5*t*i,s=Math.ceil(es/o)+2,d=Math.ceil(ed/l)+2,c=(e.shape3dTopShade||135)/100,u=(e.shape3dLightShade||100)/100,h=(e.shape3dDarkShade||55)/100,f=!!e.shape3dFlip,m=(e.shape3dOutline||0)/100;for(let r=0;r<d;r++){let i=r%2==0?0:.5*o;for(let g=0;g<s;g++){let p=g*o+i,b=r*l+t;if(p<-n||p>es+n||b<-t||b>ed+t)continue;let M=Math.min(ey-1,Math.max(0,Math.floor(p*ev))),v=Math.min(eM-1,Math.max(0,Math.floor(b*ex)));if(eZ&&eK&&H){let n=H.width,r=H.height,a=p/ei,i=b/ei,o=t/ei,l=0,s=0;for(let e=-1;e<=1;e++)for(let t=-1;t<=1;t++){let d=Math.max(0,Math.min(n-1,Math.floor(a+t*o*.98)));eK[(Math.max(0,Math.min(r-1,Math.floor(i+e*o*.98)))*n+d)*4+3]>128&&l++,s++}if(e.maskInvert?l===s:0===l)continue}let x=(v*ey+M)*4,w=Math.max(0,Math.min(255,eP*(ep[x]-128)+128+255*eT)),S=Math.max(0,Math.min(255,eP*(ep[x+1]-128)+128+255*eT)),T=Math.max(0,Math.min(255,eP*(ep[x+2]-128)+128+255*eT)),P=(.299*w+.587*S+.114*T-eV)/ej;if(e.coverage<100&&P<1-e.coverage/100)continue;let A=eA;if(e.animated&&void 0!==X){let t=e.animRandomness/100,{phase:n}=(0,a.getAnimPhase)(g,r,s,d,e.animPreset,t),i=Math.sin((X/e.animSpeed+n)%1*Math.PI*2),o=e.animIntensity/100;A*=1-o+o*(.5+.5*i)}let C=A,E=e.invert?255-w:w,F=e.invert?255-S:S,I=e.invert?255-T:T,R=(e,t)=>{let n=Math.min(255,Math.max(0,Math.round(E*e))),r=Math.min(255,Math.max(0,Math.round(F*e))),a=Math.min(255,Math.max(0,Math.round(I*e)));return`rgba(${n}, ${r}, ${a}, ${t})`},k=.8660254*t,B=.5*t,D=b-t,L=p+k,_=b-B,z=p+k,N=b+B,$=b+t,O=p-k,U=b+B,W=p-k,G=b-B;y.fillStyle=R(c,C),y.beginPath(),y.moveTo(p,D),y.lineTo(L,_),y.lineTo(p,b),y.lineTo(W,G),y.closePath(),y.fill(),y.fillStyle=R(f?h:u,C),y.beginPath(),y.moveTo(L,_),y.lineTo(z,N),y.lineTo(p,$),y.lineTo(p,b),y.closePath(),y.fill(),y.fillStyle=R(f?u:h,C),y.beginPath(),y.moveTo(W,G),y.lineTo(p,b),y.lineTo(p,$),y.lineTo(O,U),y.closePath(),y.fill(),m>0&&(y.strokeStyle=`rgba(0, 0, 0, ${m*C})`,y.lineWidth=Math.max(.5,.05*t),y.beginPath(),y.moveTo(p,D),y.lineTo(L,_),y.lineTo(z,N),y.lineTo(p,$),y.lineTo(O,U),y.lineTo(W,G),y.closePath(),y.moveTo(p,b),y.lineTo(p,D),y.moveTo(p,b),y.lineTo(L,_),y.moveTo(p,b),y.lineTo(W,G),y.stroke())}}}if(y.globalCompositeOperation="source-over",e1&&(y.save(),y.globalCompositeOperation="destination-over",y.fillStyle="#000",y.fillRect(0,0,es,ed),y.restore()),ti&&e.lights&&e.lights.length){y.save(),y.globalCompositeOperation="lighter";for(let t=0;t<e.lights.length;t++){let n=e.lights[t],r=Math.max(0,Math.min(1,n.intensity/100));if(r<=0||n.radius<=0)continue;let a=n.x*es,i=n.y*ed,o=n.radius*es,l=n.radius*ed;y.save(),y.translate(a,i),y.scale(1,l/o);let s=y.createRadialGradient(0,0,0,0,0,o),d=.5*r;s.addColorStop(0,`rgba(255, 246, 226, ${d})`),s.addColorStop(.22,`rgba(255, 234, 198, ${.42*d})`),s.addColorStop(.55,`rgba(255, 222, 172, ${.12*d})`),s.addColorStop(1,"rgba(255, 214, 160, 0)"),y.fillStyle=s,y.beginPath(),y.arc(0,0,o,0,2*Math.PI),y.fill(),y.restore()}y.restore()}if(eD&&e.lightsEnabled&&e.lights&&e.lights.length&&(0,C.drawDiscoUserGlares)(y,es,ed,e.lights),e.dotGrid){let t=Math.max(0,Math.min(1,(e.dotGridIntensity??100)/100));if(t>0){let e=Math.max(2,Math.min(el,eo)),n=Math.max(1,Math.floor(es/e)),r=Math.max(1,Math.floor(ed/e)),a=(es-(n-1)*e)/2,i=(ed-(r-1)*e)/2,o=function(e){let t=Math.round(4*e);if($&&O===t)return $;let n=t/4*2.6,r=Math.max(2,Math.ceil(2*n)),a=$||document.createElement("canvas");a.width=r,a.height=r;let i=a.getContext("2d");i.clearRect(0,0,r,r);let o=r/2,l=i.createRadialGradient(o,o,0,o,o,n);return l.addColorStop(0,"rgba(255, 255, 255, 1)"),l.addColorStop(.34,"rgba(255, 255, 255, 0.92)"),l.addColorStop(.46,"rgba(224, 240, 255, 0.30)"),l.addColorStop(1,"rgba(190, 220, 255, 0)"),i.fillStyle=l,i.fillRect(0,0,r,r),$=a,O=t,a}(Math.max(.75,.11*e)),l=o.width/2;y.save(),y.globalCompositeOperation="screen",y.globalAlpha=.6*t;for(let t=0;t<r;t++){let r=i+t*e-l;for(let t=0;t<n;t++)y.drawImage(o,a+t*e-l,r)}y.restore()}}if(eZ&&H&&"dither"!==e.renderMode){y.save(),y.globalCompositeOperation=e.maskInvert?"destination-out":"destination-in",y.drawImage(H,0,0,es,ed),y.restore(),y.save(),y.globalCompositeOperation="destination-over";let t=(0,d.revealFrame)(e,es,ed,I);t?(y.imageSmoothingEnabled=!0,y.imageSmoothingQuality="high",y.drawImage(t,0,0,es,ed)):(y.fillStyle="#000",y.fillRect(0,0,es,ed)),y.restore()}(0,u.hasActivePostEffects)(e)&&(0,u.applyPostProcessing)(y,es,ed,e,ei),(0,h.applyShimmer)(y,es,ed,e,X),J(y,es,ed,e),R(y,es,ed,e),(0,p.drawTextLayer)(y,es,ed,e,ei)}(e,b,y,I,H,X,j),e.source&&e.imageData){let t=(0,M.perfStart)();!function(e,t,n,r){if(!r.invertImage)return;let a="none"===r.bgMode,i=null;a&&((i=document.createElement("canvas")).width=t,i.height=n,i.getContext("2d").drawImage(e.canvas,0,0)),e.save(),e.globalCompositeOperation="difference",e.fillStyle="#ffffff",e.fillRect(0,0,t,n),e.restore(),i&&(e.save(),e.globalCompositeOperation="destination-in",e.drawImage(i,0,0,t,n),e.restore())}(y,b.width,b.height,e),(0,M.perfEnd)("tone",t)}"output-canvas"===b.id&&en++,(0,M.perfEnd)("render",K)}}],
[[83268,76157], e=>{"use strict";let t;var a=e.i(88884),o=e.i(65443);function r(e){let t=0x9e3779b1*e>>>0;return t^=t>>>13,t=0x4bf19f61*t>>>0,(t^=t>>>16)/0x100000000}let i="",n=null,s=null,l=null,c=null,u={triangle:(t=(e,t,a=-Math.PI/2)=>{let o=new Float32Array(2*e);for(let r=0;r<e;r++){let i=a+r/e*Math.PI*2;o[2*r]=Math.cos(i)*t,o[2*r+1]=Math.sin(i)*t}return o})(3,1.55),square:t(4,1.25,-Math.PI/4),diamond:t(4,1.25),hexagon:t(6,1.1),star:(()=>{let e=new Float32Array(20);for(let t=0;t<10;t++){let a=-Math.PI/2+t/10*Math.PI*2,o=t%2==0?1.45:.62;e[2*t]=Math.cos(a)*o,e[2*t+1]=Math.sin(a)*o}return e})(),cross:((e=.36)=>new Float32Array([e,e,e,1,-e,1,-e,e,-1,e,-1,-e,-e,-e,-e,-1,e,-1,e,-e,1,-e,1,e].map(e=>1.25*e)))()},h=null,f=null,d=null,m=null,p=null,g="",v=null,x="",b=0,w=null,y=null,T=null,A=null,E=null,R="";e.s(["renderStippling",0,function(e,t,S,_,C,k=1){let P;if(!e.source)return;d||(m=(d=document.createElement("canvas")).getContext("2d",{willReadFrequently:!0}),f=(h=document.createElement("canvas")).getContext("2d")),(d.width!==S||d.height!==_)&&(d.width=S,d.height=_,h.width=S,h.height=_);let U=Math.max(3,.85*(e.fontSize||11)*(k||1)),I=Math.min(14e4,Math.ceil(S*_/(U*U))),M=`${S}x${_}x${I}`;if(M!==i){i=M,n=new Float32Array(I),s=new Float32Array(I),l=new Float32Array(I),c=new Float32Array(I);let e=.55*U;for(let t=0;t<I;t++){let a=(.5+(t+1)*.7548776662466927)%1,o=(.5+(t+1)*.5698402909980532)%1,i=a*S+(r(2*t+11)-.5)*e,u=o*_+(r(2*t+12)-.5)*e;i<0?i+=S:i>=S&&(i-=S),u<0?u+=_:u>=_&&(u-=_),n[t]=i,s[t]=u,l[t]=r(3*t+7),c[t]=r(5*t+3)}}let L=Math.max(1,Math.round(U/4)),D=S*_;(!p||p.length<D)&&(p=new Float32Array(D));let F=e.invert,B=`${S}x${_}|${L}|${e.contrast}|${e.brightness}|${+!!F}|${(0,a.backdropKey)(e)}`,G="video"!==e.mode&&B===g&&e.source===v;if(!G){m.filter=`blur(${L}px)`,m.clearRect(0,0,S,_),m.drawImage((0,a.effectFrame)(e),0,0,S,_),m.filter="none";let t=m.getImageData(0,0,S,_).data,o=259*(e.contrast+255)/(255*(259-e.contrast)),r=e.brightness/100*255;for(let e=0;e<D;e++){let a=4*e,i=(.299*Math.max(0,Math.min(255,o*(t[a]-128)+128+r))+.587*Math.max(0,Math.min(255,o*(t[a+1]-128)+128+r))+.114*Math.max(0,Math.min(255,o*(t[a+2]-128)+128+r)))/255;p[e]=F?1-i:i}g=B,v=e.source}let V=(e.coverage??85)/85,O=(e.edgeEmphasis||0)/100*2.2,N=Math.max(1,Math.round(U/3)),X=.36*U*((e.stippleDotSize||100)/100),z=(e.stippleSizeJitter??30)/100,W=e.stippleShape||"circle",H="circle"===W||"ring"===W?null:u[W]||null,q="ring"===W,Y=!!e.animated&&null!=C,j=Y?C/Math.max(300,e.animSpeed||3e3)*Math.PI*2:0,K=Y?j/(2*Math.PI)%1:0;P=K<.4?K/.4:K<.55?1:K<.95?1-(K-.55)/.4:0;let $=1-(0,o.animAmount)(e,C)*(1-(Y?P*P*(3-2*P):1)),J=3.5*U,Z=e.grayscale<100,Q=2*Math.PI,ee=`${B}|${I}|${U}|${V}|${O}|${N}|${X}|${z}`;if(!G||ee!==x||!w){x=ee,(!w||w.length<I)&&(w=new Float32Array(I),y=new Float32Array(I),T=new Float32Array(I),A=new Float32Array(I),E=new Float32Array(I));let e=O>0,t=.6/I,a=0;for(let o=0;o<I;o++){let r=n[o],i=s[o],u=0|r,h=0|i,f=1-p[h*S+u];if(e){let e=Math.max(0,u-N),t=Math.min(S-1,u+N),a=Math.max(0,h-N),o=Math.min(_-1,h+N),r=p[h*S+t]-p[h*S+e],i=p[o*S+u]-p[a*S+u];f+=O*Math.sqrt(r*r+i*i)}!(f<=0)&&(f>1&&(f=1),!((o+.5)/I>=Math.pow(f,1.5)*V)&&(w[a]=r,y[a]=i,T[a]=X*(.55+.55*f)*(1+(c[o]-.5)*.9*z),A[a]=l[o]*Q,E[a]=o*t,a++))}b=a,R=""}let et=`${x}|${Y?$.toFixed(4):"static"}|${W}|${+!!Z}|${+!!F}`,ea=f;if(et!==R){R=et,ea.clearRect(0,0,S,_),ea.fillStyle=Z?"#000":F?"#ece5d6":"#211c15",ea.beginPath();let t=0;for(let e=0;e<b;e++){let a=E[e];if(Y&&a>=$)break;let o=T[e],r=w[e],i=y[e];if(Y){let t=($-a)/.4;if(t>=1&&(t=1),t<1){let a=t*t*(3-2*t),n=A[e],s=(1-a)*J;if(r+=Math.cos(n)*s,i+=Math.sin(n)*s,(o*=a)<=.05)continue}}if(H){let t=A[e],a=Math.cos(t),n=Math.sin(t),s=H.length;for(let e=0;e<s;e+=2){let t=H[e]*o,s=H[e+1]*o,l=r+t*a-s*n,c=i+t*n+s*a;0===e?ea.moveTo(l,c):ea.lineTo(l,c)}ea.closePath()}else if(q){let e=1.25*o,t=.6*e;ea.moveTo(r+e,i),ea.arc(r,i,e,0,Q),ea.moveTo(r+t,i),ea.arc(r,i,t,0,Q,!0)}else ea.moveTo(r+o,i),ea.arc(r,i,o,0,Q);++t>=4e3&&(ea.fill(),ea.beginPath(),t=0)}t>0&&ea.fill(),Z&&(ea.save(),ea.globalCompositeOperation="source-in",ea.filter="saturate(140%) brightness(92%)",ea.drawImage((0,a.effectFrame)(e),0,0,S,_),ea.restore())}let eo=Math.max(0,Math.min(1,V));if(t.save(),t.globalCompositeOperation="source-over",t.globalAlpha=1,eo<1){let o=(0,a.effectFrame)(e);o&&t.drawImage(o,0,0,S,_)}t.globalAlpha=eo,t.fillStyle=F?"#14110d":"#f5f0e6",t.fillRect(0,0,S,_),t.globalAlpha=1,t.drawImage(h,0,0),t.restore()}],83268);var S=e.i(69160),_=e.i(38848),C=e.i(97219),k=e.i(24092);let P=`#version 300 es
layout(location=0) in vec2 aPos;
out vec2 vUV;
void main() {
  vUV = aPos * 0.5 + 0.5;
  vUV.y = 1.0 - vUV.y;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`,U=`#version 300 es
precision highp float;

in vec2 vUV;
out vec4 outColor;

uniform sampler2D uSrc;
uniform vec2 uRes;
uniform float uTime;
// Loop position, 0..1, exactly one cycle per animSpeed — the clock the rest of
// the engine animates on, and the only one that loops. uTime is seconds-ish and
// advances 3.0 per cycle, so anything keyed to it lands mid-stride at the loop
// seam. 0 when not animating.
uniform float uPhase;
uniform int uStyle;// 0=diamond 1=fluted 2=hammered 3=liquid 4=pixel 5=ripple 6=crackle 7=chevron 8=seedy 9=cross 10=hexagon 11=jello

// Pattern rotation, radians. The pane is milled at an angle: screen coords are
// rotated INTO pattern space before any height map is evaluated, and the normal
// that comes back out is rotated the other way into screen space, so refraction,
// dispersion and every glint still point where the tilted surface actually
// faces. Rotating the finished image instead would spin the picture too.
uniform float uAngle;
// Travel direction of the signature animation, screen space, y-down. This is
// the Animation Style picker (engine/scanDir.ts) — same vector every other
// replacement engine sweeps along, so the picker steers the glass as well.
uniform vec2 uDir;
// Whole-cell pane drift per cycle, in PATTERN space (applied after the rotation).
// Zero for the textures that move by seed orbit instead — see SIGNATURE MOTION.
uniform vec2 uDrift;
// Which way the reeded pane slides along its own cross-axis: +1 or -1. Derived
// from uDir on the CPU because it depends on uAngle too (a pane rotated 90 deg
// travels vertically, so "left to right" has to become "along the reed normal").
uniform float uFlow;
// ANIMATION DEPTH 0..1 (Animation Intensity), for the motions that CAN be scaled
// without breaking the export loop — the ones that are an amplitude rather than
// a travel. See the note at the uPhase uniform write in renderLiquidGlass().
uniform float uAnimAmt;

mat2 rot2(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, s, -s, c);
}

uniform float uScale;       // cell scale / frequency
uniform float uRefract;     // UV displacement throw
uniform float uReflect;     // Specular highlight strength
uniform float uDispersion;  // RGB chromatic split
uniform float uFrost;       // Edge blur
uniform float uFog;         // White haze
uniform float uDepth;       // Glass thickness — scales the refraction throw (100 = neutral)
uniform float uSplay;       // Jello: how far the domes spread toward each other (100 = default)
uniform float uReedWave;    // Fluted: how much the reeds curve into waves (0 = straight)
uniform float uCov;         // 0..1 master Coverage: how much glass is in the way

uniform float uBright;
uniform float uContrast;
uniform float uInvert;

// ── Noise Primitives ──
vec2 hash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx+p3.yz)*p3.zy);
}

// Gradient noise. The gradients MUST be centred (hash*2-1): hash22 alone is
// all-positive, which biases every cell the same way and prints a faint square
// lattice across the pane — visible as a grid once the liquid pattern is large
// and smooth enough to see through.
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f*f*(3.0-2.0*f);
  return mix( mix( dot( hash22(i + vec2(0.0,0.0)) * 2.0 - 1.0, f - vec2(0.0,0.0) ),
                   dot( hash22(i + vec2(1.0,0.0)) * 2.0 - 1.0, f - vec2(1.0,0.0) ), u.x),
              mix( dot( hash22(i + vec2(0.0,1.0)) * 2.0 - 1.0, f - vec2(0.0,1.0) ),
                   dot( hash22(i + vec2(1.0,1.0)) * 2.0 - 1.0, f - vec2(1.0,1.0) ), u.x), u.y);
}

// ── SIGNATURE MOTION ────────────────────────────────────────────────────────
// Every texture moves ONE WAY and lands back on its exact starting state after
// one cycle of uPhase, so the exported loop closes without ever reversing.
// Which mechanism a texture gets is decided by what its height map is:
//
//   PANE DRIFT (diamond, cross, hexagon, pixel, chevron, and the reeds) — the
//   sheet slides bodily across the picture along the Animation Style vector, by
//   exactly one cell per cycle. These maps are periodic on their cell, so a
//   whole-cell shift IS the identity and the loop closes for free. Applied once
//   to p in main() (uDrift), so coverage holes travel with the pane too.
//
//   SEED ORBIT (hammered, crackle, seedy, liquid) — the voronoi seeds / bubbles
//   / noise field each travel a small CIRCLE, each at its own hashed starting
//   angle. A hash lattice is NOT periodic under translation, so drifting one
//   could never close a loop; a circle closes exactly. And unlike the sin()
//   wobble this replaces, a circle never turns around: the dimples and plates
//   keep creeping the same way for as long as it runs. A sine is a circle seen
//   edge-on, which is precisely why it read as a shudder.
//
// Both are keyed to uPhase, never to uTime — uTime does not loop.

// Offset for a seed in cell, travelling a circle of the given radius once per
// cycle.
vec2 seedOrbit(vec2 cell, float radius) {
  if (uTime <= 0.0) return vec2(0.0);
  // Hashed start angle, so neighbouring seeds are never in step — in lockstep
  // the whole field reads as one sliding sheet instead of as churn.
  float a = 6.2831853 * (uPhase + hash22(cell + 7.13).x);
  // The orbit RADIUS is an amplitude, so the depth scales it directly and the
  // loop still closes (the angle sweeps a whole turn per cycle either way).
  return vec2(cos(a), sin(a)) * radius * uAnimAmt;
}

// ── Glass Height Maps (Returns Elevation) ──

// 0: Diamond (Square pyramid grid)
float mapDiamond(vec2 p) {
  vec2 f = fract(p);
  // Distance to the edge of the cell (pyramid shape)
  float d = min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y));
  return d * 2.0; // 0 at edges, 1 at peak
}

// 1: Fluted (Vertical cylinders/reeds)
float mapFluted(vec2 p) {
  float f = fract(p.x);
  // Semicircle profile: sqrt(1 - x^2)
  float x = f * 2.0 - 1.0;
  return sqrt(max(0.0, 1.0 - x*x));
}

// 2: Hammered (Smooth Voronoi bumps)
float mapHammered(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  float minDist = 1.0;
  for(int y=-1; y<=1; y++) {
    for(int x=-1; x<=1; x++) {
      vec2 neighbor = vec2(float(x), float(y));
      vec2 cell = i + neighbor;
      // Each dimple creeps round a small circle. Radius stays well under the
      // 0.5 of headroom the 3x3 neighbourhood gives, so no seed can wander far
      // enough that a cell outside the searched ring becomes the nearest one
      // (which shows up as dimples popping in and out).
      vec2 point = hash22(cell) + seedOrbit(cell, 0.18);
      vec2 diff = neighbor + point - f;
      float dist = length(diff);
      minDist = min(minDist, dist);
    }
  }
  return smoothstep(0.0, 1.0, 1.0 - minDist); // inverted voronoi spheres
}

// 3: Liquid (FBM). A pour of molten glass is a FEW large lobes, not a field of
// grain: the cell frequency that suits reeds/tiles (up to ~70 across the frame)
// turns an equal-octave FBM into burlap, which is what made this read as a
// generic texture overlay instead of liquid. So the domain is scaled well down
// and the upper octaves are damped — the base lobe carries the surface, the
// octaves only ripple its edges.
float mapLiquid(vec2 p) {
  p *= 0.25;
  // The pour circles rather than sloshing: sin/cos of the SAME angle is a
  // circle, sin/cos of two unrelated rates is a lissajous that stalls and
  // reverses twice a lap. It also loops, which the old uTime pair never did.
  p += 0.9 * seedOrbit(vec2(0.0), 1.0);
  // Octave weights are chosen by their SLOPE contribution (amp x freq), not by
  // amplitude: the normal is a derivative, so a 0.25-amplitude octave at 4x the
  // frequency dominates the surface and pebbles it. Here the base lobe carries
  // ~3x the slope of the detail octave.
  float n = noise(p);
  n += 0.16 * noise(p * 2.0 + 1.7 * seedOrbit(vec2(31.0), 1.0));
  return n * 3.0;
}

// 4: Pixel (rounded square glass tile per cell)
float mapPixel(vec2 p) {
  vec2 f = abs(fract(p) - 0.5) * 2.0;      // 0 at centre, 1 at edge
  float d = pow(pow(f.x, 6.0) + pow(f.y, 6.0), 1.0 / 6.0); // squircle
  return smoothstep(1.0, 0.6, d);          // flat top, rounded bevel, 0 in grout
}

// 5: Ripple (concentric water rings radiating from each cell centre)
float mapRipple(vec2 p) {
  vec2 f = fract(p) - 0.5;
  float d = length(f);
  // Rings travel OUTWARD from each cell centre — two full rings per cycle, so
  // the crests keep marching away and the field is identical again at uPhase 1.
  // A drifting pane is wrong for this one: concentric rings have no axis, so
  // sliding them sideways just slides a static texture.
  // Crossfaded against the STILL ring field rather than scaling the phase: the
  // phase term is two whole cycles per loop and shrinking it by a fraction is
  // exactly what would put a seam in an exported GIF. Mixing two phase-periodic
  // fields keeps every endpoint intact and costs one extra cos.
  float rings = mix(
    0.5 + 0.5 * cos(d * 26.0),
    0.5 + 0.5 * cos(d * 26.0 - uPhase * 12.5663706),
    uAnimAmt
  );
  return rings * smoothstep(0.7, 0.0, d); // fade rings toward cell edge
}

// 6: Crackle / Ice (sharp voronoi ridges between flat frozen panes)
float mapCrackle(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  float d1 = 8.0, d2 = 8.0;
  for(int y=-1; y<=1; y++) {
    for(int x=-1; x<=1; x++) {
      vec2 nb = vec2(float(x), float(y));
      vec2 cell = i + nb;
      // Small orbit only: the crack lines are the d2-d1 ridge between seeds, so
      // they move at several times the seed's own speed. 0.12 is about as far
      // as the plates can creep before the ice reads as liquid.
      vec2 pt = nb + hash22(cell) + seedOrbit(cell, 0.12);
      float d = length(pt - f);
      if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) { d2 = d; }
    }
  }
  float edge = d2 - d1;                 // 0 on the crack line, grows into the pane
  return smoothstep(0.0, 0.14, edge);   // raised flat panes, sharp valleys = cracks
}

// 7: Chevron / Prism (chevron-sheared glass bars — rounded, like reeded glass
// bent into a zigzag)
//
// The profile across each bar is a semicircle, NOT the linear sawtooth this
// used to be. A sawtooth has the SAME slope at every point of a facet, so every
// pixel of that facet carries an identical normal — and the tight specular
// (pow(dot, 110) further down) either misses a facet entirely or lights it up
// whole. Half the facets aligned with the key light, so the "sparkle" landed as
// a broad flat white wash over half the frame: measured +11 mean luminance and
// 3x the contrast sd of the source, i.e. a bland white texture laid over the
// picture instead of glass you can see through.
//
// A round bar sweeps its normal continuously from flat at the crown to steep at
// the seam, so only a thin band near each seam can catch the highlight. That
// gives the sharp zigzag glint line the style is named for, and leaves the
// crown of every bar optically clear.
float mapChevron(vec2 p) {
  float zig = abs(fract(p.y) - 0.5) * 2.0;  // vertical triangle 0..1..0
  float t = fract(p.x + zig * 0.5);         // shear x by zig => chevron V facets
  float u = t * 2.0 - 1.0;                  // -1..1 across the bar
  return sqrt(max(0.0, 1.0 - u * u));       // round bar: flat crown, steep seam
}

// 8: Seedy (sparse round bubbles trapped in the glass)
float mapSeedy(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  float h = 0.0;
  for(int y=-1; y<=1; y++) {
    for(int x=-1; x<=1; x++) {
      vec2 nb = vec2(float(x), float(y));
      vec2 rnd = hash22(i + nb);
      if (rnd.x < 0.55) continue;           // ~45% of cells hold a bubble
      vec2 c = nb + 0.25 + rnd * 0.5 + seedOrbit(i + nb, 0.10);
      float d = length(c - f) / (0.14 + rnd.y * 0.22);
      h = max(h, sqrt(max(0.0, 1.0 - d*d)));// hemispherical cap
    }
  }
  return h;
}

// 9: Cross-reeded (waffle — vertical + horizontal reeds crossed)
float mapCross(vec2 p) {
  float fx = fract(p.x) * 2.0 - 1.0;
  float fy = fract(p.y) * 2.0 - 1.0;
  float rx = sqrt(max(0.0, 1.0 - fx*fx));
  float ry = sqrt(max(0.0, 1.0 - fy*fy));
  return max(rx, ry);                       // crossed cylinders => waffle grid
}

// 10: Hexagon (honeycomb glass tiles)
float mapHex(vec2 p) {
  vec2 s = vec2(1.0, 1.7320508);
  vec2 a = mod(p, s) - s * 0.5;
  vec2 b = mod(p + s * 0.5, s) - s * 0.5;
  vec2 g = dot(a, a) < dot(b, b) ? a : b;   // offset to the nearest hex centre
  // HEXAGONAL distance, not euclidean. length(g) is a circle inscribed in the
  // cell, so the pane came out as a field of round bumps with no six-sided
  // anything — the max-projection metric traces the real cell wall, and hits
  // 0.5 exactly on it, so the tile can have flat faces and straight seams.
  vec2 q = abs(g);
  float d = max(q.x, q.x * 0.5 + q.y * 0.8660254);
  return smoothstep(0.5, 0.33, d);          // flat hex face, bevel, then seam
}

// 11: Jello (fat wobbly gummy domes — glass pixel gone soft; it jiggles like
// set jelly). Falls through to the generic refraction path (no grout/solid-tile
// branch), so the image bends THROUGH each dome like a bank of little lenses.
float mapJello(vec2 p) {
  // Undulate the lattice so the cells read as soft set jelly, not a rigid grid.
  // seedOrbit loops on uPhase, so an exported GIF stays seamless and a still
  // frame just gets a fixed, organic wobble.
  p += 0.10 * vec2(
    sin(p.y * 2.7 + 6.2831853 * seedOrbit(vec2(7.0), 1.0).x),
    cos(p.x * 2.7 + 6.2831853 * seedOrbit(vec2(23.0), 1.0).y)
  );
  vec2 f = abs(fract(p) - 0.5) * 2.0;          // 0 centre, 1 edge
  // Gummy roundness: squircle power ~2.4 is far rounder than pixel's 6, so the
  // cell is a soft blob rather than a crisp tile.
  float d = clamp(pow(pow(f.x, 2.4) + pow(f.y, 2.4), 1.0 / 2.4), 0.0, 1.0);
  // Fat hemispherical bulge = the jelly dome; the 0.65 power flattens the crown
  // and rounds the shoulders so it magnifies like a wobbly lens, not a spike.
  float dome = pow(max(0.0, 1.0 - d * d), 0.65);
  // Splay spreads the domes toward one another: high = they fill the grout and
  // nearly touch (packed jelly), low = separate blobs with dark seams between.
  float sp = clamp(uSplay / 100.0, 0.0, 2.0);
  return dome * smoothstep(1.02 + sp * 0.10, 0.90 - sp * 0.22, d);
}

// ── Coverage: HOW MUCH GLASS IS IN FRONT OF THE IMAGE ──
// Coverage is not opacity. The glass that is still there bends, splits and
// glints at FULL strength; there is simply less of it, and the bare image shows
// through where it isn't. Each style drops its own structural unit — whole
// reeds for fluted, rows for chevron, tiles for the grids, organic patches for
// liquid — picked by a stable per-cell rank, so winding coverage down uncovers
// the picture cell by cell instead of dimming the whole pane (the mark-thinning
// rule in engine/coverage.ts, same idea as stippling's dot rank test).
float hash21(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float coverageMask(vec2 p) {
  if (uCov >= 0.999) return 1.0;
  if (uCov <= 0.001) return 0.0;
  float rank;
  if (uStyle == 1) {
    rank = hash21(vec2(floor(p.x), 0.0));          // fluted: whole reeds
  } else if (uStyle == 7) {
    rank = hash21(vec2(0.0, floor(p.y)));          // chevron: whole rows
  } else if (uStyle == 3) {
    rank = clamp(noise(p * 0.15) * 2.2 + 0.5, 0.0, 1.0); // liquid: soft patches
  } else if (uStyle == 10) {
    vec2 s = vec2(1.0, 1.7320508);                 // hexagon: whole cells
    vec2 a = mod(p, s) - s * 0.5;
    vec2 b = mod(p + s * 0.5, s) - s * 0.5;
    vec2 c = dot(a, a) < dot(b, b) ? p - a : p - b;
    rank = hash21(floor(c * 4.0 + 0.5));
  } else {
    rank = hash21(floor(p));                       // grid + voronoi cells
  }
  // Soft 0.1-wide window so a cell grows in as the slider crosses its rank,
  // instead of popping. Outside the window it is fully glass or fully bare.
  return clamp((uCov - rank) / 0.1, 0.0, 1.0);
}

// Value noise on hash21, 0..1. The frost grain needs this rather than the
// gradient noise() above: gradient noise is ~0-centred and its amplitude
// collapses at the 2-3 pixel scale a ground-glass surface lives at, which
// leaves the pane looking smooth instead of etched.
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

/** Height of the ground-glass surface at a screen-pixel position. */
float frostGrain(vec2 p) {
  return vnoise(p) * 0.6 + vnoise(p * 2.3 + 11.0) * 0.4;
}

// ── Reeded pane in motion (style 1 only) ────────────────────────────────────
// A reeded panel animates by MOVING THE GLASS, not the picture: the pane shifts
// sideways in front of a fixed image, and each reed drags its own vertical slice
// of that image along with it, squeezing and releasing as it goes. That is the
// whole look of real fluted glass in motion, and it costs nothing extra — the
// normals are already derived from this height field, so shifting the field
// shifts the refraction with it.
//
// The motion is a ONE-WAY GLIDE, not a rock. A sway reverses, and a reversal is
// the one thing a sheet of glass sliding past you never does — the picture
// squeezes open and then unwinds back through exactly the states it came from,
// which reads as a wobble rather than as travel.
//
// Travel loops anyway, for free: mapFluted is periodic in p.x with period 1
// (fract), so shifting the pane by EXACTLY ONE REED over a cycle returns the
// height field to itself. uPhase runs 0..1 per animSpeed, so shifting p.x by
// uFlow * uPhase is a constant-velocity glide with a seamless export loop — no
// turnaround needed to close it.
//
// The generic flow-film noise is deliberately NOT used here: it is isotropic, so
// it puts y-structure into a surface whose entire read is "no y-structure", and
// the reeds turn to mush. Instead:
//   1. GLIDE — one reed per cycle, in the direction uFlow picks out of the
//      Animation Style vector. Each lens hands its slice of the image to its
//      neighbour at the seam and keeps going.
//   2. BOW — a lateral wave running down the reed axis, so the reeds are
//      hand-pulled rather than machine-straight and the refracted slice crawls
//      down each column. Amplitude is small (0.06 cell) on purpose: it adds
//      ~2% y-slope, enough to see, far too little to break the vertical read
//      or to wake the tilt-gated sheen into a haze. Its phase advances with the
//      glide (one cycle per loop), so it travels with the pane instead of
//      standing still and pulsing.
// Static reed wave: curves the vertical reeds by shifting each column of the
// pane sideways as a function of y. uReedWave 0 = straight (unchanged); higher
// bends the reeds into waves / folds. Applied before flutedPane's animation bow.
vec2 flutedReeds(vec2 p) {
  p.x += (uReedWave / 100.0) * 0.20 * sin(p.y * 1.2);
  return p;
}

vec2 flutedPane(vec2 p) {
  float a = uPhase * 6.2831853;
  p.x += uFlow * uPhase;
  p.x += 0.06 * sin(p.y * 0.35 + a) * uAnimAmt;   // bow: an amplitude, scalable
  return p;
}

// Get height based on style
float getHeight(vec2 p) {
  float h = 0.0;
  if (uStyle == 0) h = mapDiamond(p);
  else if (uStyle == 1) h = mapFluted(uTime > 0.0 ? flutedPane(flutedReeds(p)) : flutedReeds(p));
  else if (uStyle == 2) h = mapHammered(p);
  else if (uStyle == 3) h = mapLiquid(p);
  else if (uStyle == 4) h = mapPixel(p);
  else if (uStyle == 5) h = mapRipple(p);
  else if (uStyle == 6) h = mapCrackle(p);
  else if (uStyle == 7) h = mapChevron(p);
  else if (uStyle == 8) h = mapSeedy(p);
  else if (uStyle == 9) h = mapCross(p);
  else if (uStyle == 10) h = mapHex(p);
  else h = mapJello(p);

  // No shared "flow film" any more. It was isotropic noise added to EVERY
  // texture's height, on its own non-looping uTime clock: a second motion
  // running crosswise to whatever the texture itself was doing, which is what
  // made the animated pane read as a shimmering overlay rather than as glass
  // moving. Each map now carries its own one-way motion (SIGNATURE MOTION).
  return h;
}

// Calculate normal map via finite difference
vec3 getNormal(vec2 p) {
  vec2 e = vec2(0.01, 0.0);
  float hx = getHeight(p + e.xy) - getHeight(p - e.xy);
  float hy = getHeight(p + e.yx) - getHeight(p - e.yx);
  return normalize(vec3(-hx, -hy, 0.15)); // Z controls steepness
}

// ── Highlights: SCREEN, never sum ───────────────────────────────────────────
// Specular light on glass has to be added in a way that has somewhere to go. A
// straight col += highlight has nowhere to go once a pixel is already near
// white: it clips, and every bright region of the picture — a sky, a cloud, a
// blown background — collapses into one flat white shape with the glass texture
// erased out of it. That is the white-on-white the sheen, the glint and the
// caustics were all printing on top of each other.
//
// Screen scales the addition by the headroom left in each channel:
//   out = 1 - (1 - base)(1 - light)
// On a midtone it is within a few percent of the sum, so the highlights read
// exactly as strong as before. On something already at 0.95 it can only move
// the last 0.05, so bright areas keep their structure instead of saturating.
// It can never exceed 1, so the clamp after it is now belt-and-braces.
vec3 addLight(vec3 base, vec3 light) {
  return 1.0 - (1.0 - base) * (1.0 - clamp(light, 0.0, 1.0));
}

vec3 getSample(vec2 uv) {
  vec3 c = texture(uSrc, clamp(uv, 0.0, 1.0)).rgb;
  c = (c - 0.5) * uContrast + 0.5 + uBright;
  if (uInvert > 0.5) c = 1.0 - c;
  return clamp(c, 0.0, 1.0);
}

// Snell's law through the front face of a pane, then walk the bent ray down to
// the back face. Returns where it lands, as a lateral offset in the same units
// as the pattern grid (cells), for a pane thick cells deep.
//
// This is what makes a reed behave like a LENS instead of a smear. Offsetting
// along the surface normal — what the generic path does — is a displacement that
// grows without bound as the surface steepens, so the seams tear. A refracted
// ray cannot do that: bending is capped by the index ratio, so the offset stays
// finite right into the seam, and because it varies smoothly from zero at the
// reed's flat centre to its maximum at the rim, each reed gathers a wide slice
// of the scene and squeezes it into its own width. That compression is the whole
// optical signature of fluted glass.
vec2 lensOffset(vec3 I, vec3 N, float eta, float thick) {
  vec3 T = refract(I, N, eta);
  // refract() returns 0 on total internal reflection. Entering a denser medium
  // it cannot happen, but eta is slider-driven, so guard rather than divide by
  // a vanishing z and throw the sample to infinity.
  if (T.z > -1e-4) return vec2(0.0);
  return T.xy / (-T.z) * thick;
}

void main() {
  vec2 aspect = vec2(uRes.x / uRes.y, 1.0);
  vec2 uv = vUV;
  vec2 p = uv * aspect;
  
  // Base scale (controlled by slider)
  float scale = mix(5.0, 80.0, uScale);
  p *= scale;

  // Into pattern space. Everything below — height maps, coverage ranks, the
  // reed's analytic normal — is evaluated on p, i.e. on a pane milled along
  // the x axis; the rotation lives entirely in this one transform and its
  // inverse on the normal. aspect is already folded in, so the units are
  // isotropic and a rotation here does not shear the pattern.
  mat2 toPat = rot2(-uAngle);
  mat2 toScreen = rot2(uAngle);
  p = toPat * p;

  // The pane slides. One shift, applied here rather than inside each map, so
  // the coverage ranks travel with the glass — the cells that are missing stay
  // missing from the SAME reeds/tiles as the sheet moves, instead of the holes
  // standing still while the pattern walks through them.
  p += uDrift * uPhase;

  // Where there is no glass at all, the image is untouched — one texture read,
  // no optics, no ghosting.
  float glass = coverageMask(p);
  if (glass <= 0.001) {
    outColor = vec4(getSample(uv), 1.0);
    return;
  }

  // ── Surface normal ──
  // Fluted gets an ANALYTIC normal instead of the finite-difference one. A reed
  // is a known half-round, so its unit normal is exactly (x, 0, sqrt(1-x\xb2)) at
  // horizontal offset x — no epsilon, no sampling error, and it stays unit right
  // into the seam. getNormal cannot: mapFluted's slope runs to infinity at the
  // seam, and normalize(vec3(-hx, -hy, 0.15)) then pins the normal flat against
  // the surface, so every pixel near a seam gets the same maximal sideways
  // shove. That plateau is the tearing/smearing at the reed edges — a saturated
  // displacement, not a lens.
  float aPhase = uPhase * 6.2831853;
  vec3 n;
  float reedZ = 1.0;   // cos of the incidence angle across the reed, fluted only
  if (uStyle == 1) {
    vec2 pw = flutedReeds(p);
    vec2 pa = (uTime > 0.0) ? flutedPane(pw) : pw;
    float reedX = fract(pa.x) * 2.0 - 1.0;
    reedZ = sqrt(max(1e-4, 1.0 - reedX * reedX));
    // The reed tilts off vertical by the bow (animation) plus the wave (static),
    // each the d/dy of its own sideways shift, so the normal follows the curve.
    float bowSlope = 0.06 * 0.35 * cos(p.y * 0.35 + aPhase)
                   + (uReedWave / 100.0) * 0.20 * 1.2 * cos(p.y * 1.2);
    n = normalize(vec3(reedX, reedX * bowSlope, reedZ));
  } else {
    n = getNormal(p);
  }
  // Back to screen space. The normal was built on the unrotated pane, so every
  // optical term downstream (refraction offsets, the Fresnel rim, the key-light
  // dot products) would otherwise light and bend a surface facing the wrong way.
  // n.z is the rotation axis and is untouched.
  n.xy = toScreen * n.xy;

  // ── Optics ──
  // Refraction vector (bend amount)
  // uDepth is the glass thickness: a thicker pane throws the refracted image
  // further. 100 = neutral, so every existing style renders exactly as before.
  vec2 ref = n.xy * uRefract * 0.05 * (uDepth / 100.0);

  // Dispersion: R/B refract at different indices. Own throw along the surface
  // normal so it stays visible even at low refraction (was ref*disp — a product
  // of two small terms that collapsed to sub-pixel and read as dead).
  vec2 dispOffset = n.xy * uDispersion * 0.2;
  vec3 col = vec3(0.0);

  if (uStyle == 1) {
    // ── REEDED: real cylindrical-lens refraction ──
    // Snell through the reed's front face, down through the pane, out the flat
    // back. The bend is bounded by the index ratio and reaches ~1.3 reed-widths
    // at the seam, so a reed images roughly 2.5x its own width of scene into
    // itself: squeezed, and handed over to its neighbour at the seam. That
    // squeeze-and-handover is what a real fluted panel does to what is behind
    // it, and it is not something a shift-along-the-normal can imitate.
    //
    // Colour spread is NOT a separate pass here. R/G/B simply travel at three
    // different indices, the way they do in a real pane, so the split falls out
    // of the same refraction: zero where the reed is flat, widest where it turns
    // hardest at the seam. That angle-dependence IS what colour through thick
    // glass looks like. The constant normal-offset it replaces put identical
    // fringing on flat glass and curved alike, which reads as a registration
    // error rather than dispersion.
    //
    // The index split is exaggerated well past real crown glass (Abbe ~64 puts
    // the true R-to-B spread under a pixel here). This is a stylizer: the slider
    // is calibrated to be visible, not to be spectroscopically honest.
    float ior = 1.5;
    float spread = uDispersion * 0.35;    // R↔B index split
    // Pane depth, in reed-widths. CONSTANT while animating: the old cos-driven
    // "breathing" was keyed to the sway's turnarounds, and with the pane now
    // gliding one way at a constant speed there is no turnaround for it to
    // belong to — it survived only as the bend pumping in and out on its own
    // clock, which is the pulsing this glide is meant to be rid of.
    float thick = uRefract * 1.1;

    vec3 I = vec3(0.0, 0.0, -1.0);
    vec2 uvScale = 1.0 / (aspect * scale);   // reed-widths → UV
    // Green is the reference ray; frost and anything else downstream scatters
    // around where the image actually landed, not around the old fudge vector.
    ref = lensOffset(I, n, 1.0 / ior, thick) * uvScale;
    col.r = getSample(uv + lensOffset(I, n, 1.0 / (ior - spread), thick) * uvScale).r;
    col.g = getSample(uv + ref).g;
    col.b = getSample(uv + lensOffset(I, n, 1.0 / (ior + spread), thick) * uvScale).b;

    // Beer-Lambert through the reed, ACHROMATIC. The ray crosses more glass the
    // steeper it enters, so the seams go deep and dense while the reed centres
    // stay clear — that thickness cue is worth keeping.
    //
    // The absorption used to be tinted (vec3(0.055, 0.020, 0.045)), i.e. real
    // bottle-glass green: red out fastest, green surviving. Two problems, and
    // both got worse the further Bend went up. The cast rides path, which is
    // proportional to thick = uRefract, and the old form multiplied by
    // uRefract a SECOND time — so the hue deepened with the square of Bend, and
    // a bend slider that repaints the picture teal is a colour control wearing
    // the wrong label. This is meant to read as clear glass; density is a
    // thickness cue, hue is not.
    //
    // Linear in path (not path times uRefract) and equal in all three channels: at
    // Bend 200 the seams sit at ~0.85 and the reed centres at ~0.96, a visible
    // pane without a colour of its own.
    float path = thick / max(0.22, reedZ);
    col *= exp(-path * 0.018);
  } else if (uStyle == 4) {
    // ── Glass pixels: each tile is a solid slab of glass showing one colour ──
    float hgt = getHeight(p);
    // floor(p) is a cell index in PATTERN space; the UV it names is only correct
    // once it is rotated back out, or every tile samples its colour from
    // somewhere else in the picture as soon as the pane is turned.
    vec2 cellUV = (toScreen * (floor(p) + 0.5)) / (aspect * scale);
    // tile colour: sampled at cell centre, gently lensed by the local normal
    vec2 lens = ref * 0.35;
    // chromatic split: per-channel zoom around the tile centre (fringes at edges)
    vec2 dv = (uv - cellUV) * uDispersion * 0.6;
    vec3 tile;
    tile.r = getSample(cellUV + lens + dv).r;
    tile.g = getSample(cellUV + lens).g;
    tile.b = getSample(cellUV + lens - dv).b;
    // at the bevelled rim the glass refracts through to the real image below
    vec3 seen;
    seen.r = getSample(uv + ref + dispOffset).r;
    seen.g = getSample(uv + ref).g;
    seen.b = getSample(uv + ref - dispOffset).b;
    float body = smoothstep(0.15, 0.75, hgt);
    col = mix(seen, tile, body);
    // internal depth: faint gradient toward the lit corner of each tile
    vec2 fc = fract(p) - 0.5;
    col += (0.06 - (fc.x + fc.y) * 0.06) * hgt * (0.3 + uReflect);
    // grout between tiles
    col *= mix(0.22, 1.0, smoothstep(0.0, 0.3, hgt));
  } else {
    col.r = getSample(uv + ref + dispOffset).r;
    col.g = getSample(uv + ref).g;
    col.b = getSample(uv + ref - dispOffset).b;
  }

  // ── Glass optics: environment reflection + Fresnel rim + ridge glints ──
  // What sells "glass" is not the bent image, it is the way a smooth dielectric
  // surface reflects its surroundings and lights up at grazing angles.
  vec3 viewDir  = vec3(0.0, 0.0, 1.0);
  // Signature animation: the key light slowly orbits, so glints and sheen
  // travel across the ridges — light playing through real glass. Static when
  // not animating (uTime == 0 → fixed top-left key).
  float la = uTime * 0.9;
  vec3 lightDir = normalize(vec3(-0.6 + 0.5 * sin(la), 0.8, 0.55 + 0.35 * cos(la)));
  vec3 halfDir  = normalize(lightDir + viewDir);

  // Fresnel: steep parts of the surface (small n.z) reflect much more than the
  // flat parts. This is the single biggest "glassy" cue — bright, crisp rims.
  float fres = pow(1.0 - clamp(n.z, 0.0, 1.0), 3.0);

  // Reeded and chevron are CLEAR glass, and the cool cast every other style
  // wants is exactly what breaks them. A diamond/hammered pane has scattered
  // steep facets, so a blue-white environment lands on a few of them and reads
  // as sky. A reed — or a chevron bar, which is the same reed sheared into a
  // zigzag — puts the same slope profile in EVERY column, so fres and tilt are
  // non-zero across the whole pane and that same cast becomes a flat blue film
  // over the picture. Neutral (achromatic) environment for those two, cool for
  // the rest — the light is still there, it just stops carrying a hue.
  bool clearGlass = (uStyle == 1 || uStyle == 7);

  // Fake environment reflected off the surface: cool sky up, warm floor down.
  // Reflect the view vector about the normal and read its vertical tilt.
  vec3 rvec = reflect(-viewDir, n);
  vec3 sky  = mix(clearGlass ? vec3(0.55)          : vec3(0.42, 0.50, 0.62),
                  clearGlass ? vec3(0.99)          : vec3(0.97, 0.99, 1.0),
                  clamp(rvec.y * 0.5 + 0.5, 0.0, 1.0));
  col = mix(col, sky, fres * (0.30 + 0.45 * uReflect));

  // Chromatic fringe on the reflective rim — thin rainbow edge of thick glass.
  // Signed (one channel up, the other down), so it goes on as a screen for the
  // rising channel and a straight subtract for the falling one. Summing both
  // turned a white rim into a solid red or cyan block: the up side clipped away
  // while the down side kept cutting, which is a hue shift, not a fringe.
  float fringe = fres * uDispersion * 0.25 * n.x;
  col = addLight(col, vec3(max(fringe, 0.0), 0.0, max(-fringe, 0.0)));
  col.r -= max(-fringe, 0.0);
  col.b -= max(fringe, 0.0);

  // Broad soft sheen across the whole facet — gated on how TILTED the facet is.
  // Without the gate this is a constant additive haze, not a highlight: a flat
  // pane has n = (0,0,1), so dot(n, halfDir) = halfDir.z = 0.86 and an exponent
  // of 6 leaves 0.41 of it standing. On fluted/cross the reed body is very
  // nearly flat (the semicircle only steepens at the seams) and mapFluted has
  // no y-slope at all, so that floor lands on EVERY pixel — a ~0.12 white-blue
  // lift over the whole frame, blacks included, which reads as a haze layer
  // sitting on the picture. fres and glint already self-gate this way (they go
  // to ~0 on a flat normal); sheen was the one term that did not.
  float tilt = 1.0 - n.z * n.z;   // 0 on a flat facet, ~0.45 at a reed seam
  float sheen = pow(max(dot(n, halfDir), 0.0), 6.0) * tilt;
  col = addLight(col, (clearGlass ? vec3(1.0) : vec3(0.9, 0.95, 1.0)) * sheen * (0.12 + 0.30 * uReflect));

  // Tight mirror glint on the ridge crests — the sharp sparkle of cut glass.
  // Self-gating on a FLAT facet (pow(0.86, 110) is nothing), but not on a
  // uniformly SLOPED one: the chevron bars all carry the same slope profile, so
  // whichever band of every single bar happens to line up with the key light
  // lights up at once and the "sparkle" becomes a repeating white stripe across
  // the frame. Gate it on tilt for the clear styles, so the glint can only ride
  // the steep part near a seam and the crown of each bar stays see-through.
  float glint = pow(max(dot(n, halfDir), 0.0), 110.0) * (clearGlass ? tilt : 1.0);
  col = addLight(col, vec3(glint * (0.5 + uReflect)));

  // Signature animation: slow caustic dapple drifting across the glass, like
  // light refracted through moving water. Only when animating.
  if (uTime > 0.0 && uStyle != 1) {
    float c = noise(p * 0.6 + vec2(uTime * 0.35, -uTime * 0.28));
    c += 0.5 * noise(p * 1.3 - uTime * 0.22);
    float caust = smoothstep(0.55, 1.0, c);
    col = addLight(col, vec3(0.85, 0.93, 1.0) * caust * 0.14 * (0.5 + uReflect));
  }
  // Reeded gets a directional sweep instead of the dapple: a soft vertical bar
  // of key light walking across the pane, lighting the crest of each reed as it
  // passes. The dapple is exactly wrong here — it is a broad blobby field, so on
  // a surface this flat it lands as an unlit additive wash (the haze, back
  // again) and its round shapes fight the reeds. The sweep is multiplied by
  // tilt, so it can only ever brighten curved glass and can never touch the
  // flat picture behind it.
  // It runs on uPhase and on the same direction vector as the pane's glide, so
  // the highlight travels with the glass rather than on a second unrelated
  // clock, and it loops with everything else.
  else if (uTime > 0.0) {
    // The bar travels along the Animation Style vector and WRAPS, rather than
    // sliding back and forth: fract() of the distance behind it puts it back on
    // the upstream edge the instant it leaves the downstream one, so it always
    // moves the same way and the cycle still closes exactly.
    float span = max(0.001, abs(uDir.x) + abs(uDir.y));
    float lo = min(0.0, uDir.x) + min(0.0, uDir.y);
    float c = (dot(uv, uDir) - lo) / span;
    // Wrapped signed distance to the bar, in -0.5..0.5.
    float bd = (fract(c - uPhase + 0.5) - 0.5) * 4.0;
    // squared by hand: pow() with a negative base is undefined in GLSL ES, and
    // bd is negative on one side of the bar.
    float bar = exp(-bd * bd);
    // White, not blue-white: this bar rides tilt, which on a reed is reedX\xb2 —
    // non-zero over most of every column, so any hue here paints the whole pane.
    col = addLight(col, vec3(bar * tilt * (0.15 + 0.35 * uReflect)));
  }

  col = clamp(col, 0.0, 1.0);

  // ── FROST — etched/sandblasted glass, not a blur ──
  // Real frosted glass is a field of microscopic facets: each one bends the ray
  // its own way, so what reaches the eye is the AVERAGE of many directions. Fine
  // detail dissolves into broad colour fields while the SURFACE itself stays
  // sharp and sparkles. The old 4-tap symmetric box could not do that — a clean
  // low-radius blur keeps the picture legible through it and reads as "slightly
  // out of focus", never as etched glass.
  //
  // Two parts, and both matter:
  //   1. SCATTER — 16 taps on a golden-angle spiral whose phase is hashed per
  //      pixel, so neighbouring pixels sample different directions (the same
  //      stochastic trick as depth-of-field sampling). sqrt(i) spacing keeps the
  //      density uniform across the disc instead of piling up in the middle.
  //   2. GRAIN — the ground surface itself: fine noise with lit tops and shaded
  //      pits, so the pane is a physical rough thing in front of the picture.
  if (uFrost > 0.0) {
    // frost\xb2 so the low end stays a light haze and the top goes properly milky.
    float rad = uFrost * uFrost * 0.085;
    float ar = uRes.x / uRes.y;                  // keep the scatter disc round
    float a0 = hash21(floor(gl_FragCoord.xy)) * 6.2831853;
    vec3 acc = vec3(0.0);
    float wsum = 0.0;
    for (int i = 0; i < 16; i++) {
      float fi = (float(i) + 0.5) / 16.0;
      float ang = a0 + float(i) * 2.39996323;    // golden angle → even coverage
      vec2 dir = vec2(cos(ang), sin(ang) * ar);
      float wgt = 1.0 - fi * 0.5;                // mild centre bias
      acc += getSample(uv + ref + dir * sqrt(fi) * rad) * wgt;
      wsum += wgt;
    }
    vec3 diffuse = acc / wsum;

    // Forward scatter: etched glass throws light on, so it lifts and washes out
    // rather than just softening.
    diffuse = mix(diffuse, vec3(dot(diffuse, vec3(0.299, 0.587, 0.114))), uFrost * 0.28);
    diffuse += vec3(0.05, 0.055, 0.065) * uFrost;

    col = mix(col, diffuse, clamp(uFrost * 1.3, 0.0, 1.0));

    // The ground surface is a REAL surface, not a brightness overlay. Build its
    // normal from the grain gradient and light it with the same key the rest of
    // the pane uses: pebbles then shade directionally (lit on the key side, dark
    // opposite) and throw a tiny specular sparkle. Adding/subtracting luminance
    // by height instead just looks like noise laid on a blurred photo, which is
    // the thing that did not read as etched glass.
    // Measured in screen pixels, so the grain is the glass's own and does not
    // scale with the macro pattern.
    vec2 gp = gl_FragCoord.xy * 0.34;
    float gx = frostGrain(gp + vec2(0.7, 0.0)) - frostGrain(gp - vec2(0.7, 0.0));
    float gy = frostGrain(gp + vec2(0.0, 0.7)) - frostGrain(gp - vec2(0.0, 0.7));
    vec3 gn = normalize(vec3(-gx, -gy, 0.5));
    float gdiff = clamp(dot(gn, lightDir), 0.0, 1.0);
    float gspec = pow(max(dot(gn, halfDir), 0.0), 40.0);
    col *= mix(1.0, 0.70 + 0.58 * gdiff, uFrost);
    col = addLight(col, vec3(gspec * uFrost * 0.55));
    col = clamp(col, 0.0, 1.0);
  }

  // ── Fog / Haze ──
  if (uFog > 0.0) {
    col = mix(col, vec3(0.95, 0.97, 1.0), uFog * 0.8);
  }

  // Partially-covered cells (the slider mid-crossing a cell's rank) blend back
  // to the bare image; fully-covered cells keep the glass exactly as computed.
  if (glass < 0.999) col = mix(getSample(uv), col, glass);

  outColor = vec4(col, 1.0);
}`,I=!1,M=null,L=null,D=null,F=null,B=null,G={};function V(e,t,a){let o=e.createShader(t);return(e.shaderSource(o,a),e.compileShader(o),e.getShaderParameter(o,e.COMPILE_STATUS))?o:(console.error("liquidglass shader:",e.getShaderInfoLog(o)),null)}let O="liquidglass";function N(){(0,C.releaseContext)(L),(0,C.forgetGL)(O),I=!1,M=null,L=null,D=null,(0,k.forgetSourceTex)(F),F=null,B=null}let X={0:[1,1],4:[1,1],7:[1,1],9:[1,1],10:[1,1.7320508]},z={diamond:0,fluted:1,hammered:2,liquid:3,pixel:4,ripple:5,crackle:6,chevron:7,seedy:8,cross:9,hexagon:10,jello:11};e.s(["renderLiquidGlass",0,function(e,t,r,i,n,s=1){if(!e.source||!function(){if(I)return!1;if(L&&!L.isContextLost())return(0,C.touchGL)(O,N),!0;if(L&&N(),"u"<typeof document)return!1;try{(M=document.createElement("canvas")).addEventListener("webglcontextlost",e=>{e.preventDefault(),N()}),(0,C.touchGL)(O,N);let e=M.getContext("webgl2",{alpha:!0,depth:!1,stencil:!1,premultipliedAlpha:!1});if(!e)return I=!0,!1;let t=V(e,e.VERTEX_SHADER,P),a=V(e,e.FRAGMENT_SHADER,U);if(!t||!a)return I=!0,!1;let o=e.createProgram();if(e.attachShader(o,t),e.attachShader(o,a),e.linkProgram(o),!e.getProgramParameter(o,e.LINK_STATUS))return console.error("liquidglass link:",e.getProgramInfoLog(o)),I=!0,!1;for(let t of["uSrc","uRes","uTime","uPhase","uStyle","uScale","uRefract","uReflect","uDispersion","uFrost","uFog","uCov","uContrast","uBright","uInvert","uAngle","uDir","uFlow","uDrift","uAnimAmt","uDepth","uSplay","uReedWave"])G[t]=e.getUniformLocation(o,t);let r=e.createVertexArray();e.bindVertexArray(r);let i=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,i),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0);let n=e.createTexture();return e.bindTexture(e.TEXTURE_2D,n),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),F=n,B=o,L=e,D=r,!0}catch(e){return console.error("liquidglass init:",e),I=!0,!1}}())return;let l=L,c=e.animated&&null!=n,u=3e3/Math.max(300,e.animSpeed||3e3),h=r,f=i;if(c&&s<=1){let e=Math.max(r,i);if(e>1440){let t=1440/e;h=Math.max(1,Math.round(r*t)),f=Math.max(1,Math.round(i*t))}}(M.width!==h||M.height!==f)&&(M.width=h,M.height=f),l.viewport(0,0,h,f),l.clearColor(0,0,0,0),l.clear(l.COLOR_BUFFER_BIT),l.useProgram(B),l.bindVertexArray(D),l.activeTexture(l.TEXTURE0),l.bindTexture(l.TEXTURE_2D,F),(0,k.uploadSourceTex)(l,F,e,(0,a.effectFrame)(e)),l.uniform1i(G.uSrc,0),l.uniform2f(G.uRes,h,f);let d=(0,o.animAmount)(e,n);l.uniform1f(G.uTime,c?n/1e3*u*d:0),l.uniform1f(G.uPhase,c&&d>0?n/Math.max(300,e.animSpeed||3e3)%1:0),l.uniform1f(G.uAnimAmt,d);let m=z[e.glassStyle]??0;l.uniform1i(G.uStyle,m);let p=(e.glassAngle??0)*Math.PI/180;l.uniform1f(G.uAngle,p);let g=(0,_.scanDir)(e.animPreset);l.uniform2f(G.uDir,g.vx,g.vy);let v=Math.cos(p),x=Math.sin(p),b=g.vx*v+g.vy*x,w=-g.vx*x+g.vy*v;l.uniform1f(G.uFlow,.15>Math.abs(b)?-1:-Math.sign(b));let y=c&&d>0?X[m]:void 0;l.uniform2f(G.uDrift,y?-Math.round(b)*y[0]:0,y?-Math.round(w)*y[1]:0);let T=Math.min(1,Math.max(0,(e.fontSize-3)/77));l.uniform1f(G.uScale,1-T);let A=(0,S.coverageAmount)(e);l.uniform1f(G.uRefract,e.glassRefraction/100),l.uniform1f(G.uReflect,e.glassReflection/100),l.uniform1f(G.uDispersion,e.glassDispersion/100),l.uniform1f(G.uFrost,e.glassFrost/100),l.uniform1f(G.uFog,e.glassFog/100),l.uniform1f(G.uDepth,e.glassDepth??100),l.uniform1f(G.uSplay,e.glassSplay??100),l.uniform1f(G.uReedWave,e.glassReedWave??0),l.uniform1f(G.uCov,A);let E=259*(e.contrast+255)/(255*(259-e.contrast));l.uniform1f(G.uContrast,E),l.uniform1f(G.uBright,e.brightness/100),l.uniform1f(G.uInvert,+!!e.invert),l.drawArrays(l.TRIANGLES,0,3),t.drawImage(M,0,0,h,f,0,0,r,i)}],76157)}],
[[77609], e=>{"use strict";var t=e.i(88884),a=e.i(97219),o=e.i(24092),r=e.i(65443);let i=`#version 300 es
layout(location=0) in vec2 aPos;
out vec2 vUV;
void main() {
  vUV = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`,n=`#version 300 es
precision highp float;
in vec2 vUV;
out vec4 outColor;

uniform sampler2D uSrc;
uniform vec2  uRes;
uniform float uHtPx;      // screen pitch, px
uniform vec3  uAng;       // per-gun screen angles, radians
uniform float uReg;       // per-gun registration offset, px
uniform float uLevels;    // posterise steps per gun
uniform float uChroma;    // hue push (luminance preserved, see gunDrive)
uniform float uGain;      // output gain, compensates a pure gun's low luma
uniform float uDensity;   // master coverage (Coverage slider) → dot AREA
uniform float uCov;       // master coverage, clamped 0..1 → screen vs. picture
uniform float uContrast;  // tone pipeline contrast factor
uniform float uEmit;      // emission gain (Brightness slider), 0..2
uniform float uInvert;    // 0/1
// ---- press motion ----------------------------------------------------------
// TWO rules, both learned by getting them wrong.
//
// 1. THE MOTION MUST BE COHERENT IN TIME. Re-rolling a random offset every
//    printed frame does not read as a plate moving, it reads as a still picture
//    with noise on it, and no amount of amplitude fixes that — it only makes it
//    a noisier still. So each plate follows a SMOOTH PATH through the loop, and
//    the path is merely SAMPLED on the print clock. A moving thing sampled at
//    12fps reads as printed animation; a shaking thing does not read as
//    anything. Randomness survives only as grit, at a fraction of a pixel.
//
// 2. THE MOTION MUST BE VISIBLE AT PICTURE SCALE. What people recognise as riso
//    animation is MISREGISTRATION: the colour separations sliding apart and back
//    together, edges opening into fringes you can see across the room. That is
//    tens of pixels of plate travel, not the sub-pixel wobble a physical press
//    would actually have. Motion that only shifts dot edges is texture, and
//    texture on its own is what "looks like static" means.
//
// So a plate here moves as a RIGID BODY — slide, twist and stretch together,
// screen included, because the screen is printed on the plate — and it does so
// along a slow two-octave orbit, all frequencies integer over the loop so an
// exported loop closes on itself.
//
// Every amplitude is scaled by Animation Intensity on the JS side, so all of
// them are 0 at Intensity 0 and the plates sit exactly on their still offsets.
uniform float uFrame;     // index of the current printed frame (hash seed)
uniform float uTq;        // that frame's phase through the loop, 0..1
// The plate orbits are evaluated ONCE PER FRAME on the CPU (plateOrbits below),
// not per pixel: they are frame constants, and computing eighteen sines per
// pixel to arrive at three vectors cost ~20% of the render for nothing.
uniform vec2  uOrb[3];    // plate slide this frame, px  ← the main event
uniform vec3  uSpin;      // plate twist about frame centre, rad
uniform vec3  uBreath;    // plate stretch, fraction
uniform vec3  uInk;       // plate ink multiplier this frame
uniform float uSeat;      // per-frame random re-seat, px (grit, sub-pixel)
uniform float uGrain;     // per-frame ink boil (dot-size), 0..1
uniform vec2  uShake;     // whole-frame paper-feed slop, px

// The three guns. Near-pure primaries with a whisker of cross-bleed, which is
// what a phosphor triad actually measures — dead-pure channels read as a test
// card rather than as a lit screen.
const vec3 GUN[3] = vec3[3](
  vec3(1.00, 0.05, 0.06),
  vec3(0.04, 0.95, 0.30),
  vec3(0.10, 0.13, 1.00));

// Per-gun registration directions. A misaligned gun shifts its whole field, so
// the offset is rigid; this is what splits edges into colour fringes.
const vec2 REG_DIR[3] = vec2[3](
  vec2(-1.0, 0.5), vec2(1.0, -0.6), vec2(0.2, 1.0));

const vec3 LUMA = vec3(0.299, 0.587, 0.114);

// Cheap value hashes. They are only ever fed integers — frame index, plate
// index, cell coordinate — so a given frame of the loop always hashes to the
// same press state and the loop closes on itself.
float hash11(float p) {
  p = fract(p * 0.1031);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}
float hash21(vec2 p) {
  vec3 q = fract(p.xyx * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

// Smooth value noise on the cell lattice. The ink boil needs a SCALE: noise
// drawn per cell has none, and a texture with no scale is television static.
// This gives blotches several cells wide that swell and starve together, which
// is how ink actually pools on a drum.
float vnoise(vec2 p, float seed) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i + seed);
  float b = hash21(i + vec2(1.0, 0.0) + seed);
  float c = hash21(i + vec2(0.0, 1.0) + seed);
  float d = hash21(i + vec2(1.0, 1.0) + seed);
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

vec3 srcAt(vec2 uv) {
  vec3 c = texture(uSrc, clamp(uv, 0.0, 1.0)).rgb;
  // Brightness deliberately does NOT bias here. Anything added to the source
  // tone travels straight through gunDrive into dot AREA, which is exactly what
  // Coverage already does — the two sliders then read as one control. Brightness
  // acts on the guns' emission instead (see emit()).
  c = clamp((c - 0.501961) * uContrast + 0.501961, 0.0, 1.0);
  if (uInvert > 0.5) c = 1.0 - c;
  return c;
}

// How hot the lit dots burn, at whatever area the screen gave them.
//
// A gun is near-pure, so scaling past 1.0 would only clip one channel and pin a
// hot field to a flat primary. The overflow is spilled into the other two guns
// instead: a strongly lit region blooms through its own hue toward a white core,
// which is the highlight behaviour that makes this an emissive screen rather
// than ink. Below 1.0 it simply dims, and the dot grid stays put either way.
vec3 emit(vec3 c) {
  c *= uEmit;
  float over = max(0.0, max(max(c.r, c.g), c.b) - 1.0);
  return clamp(c + vec3(over), 0.0, 1.0);
}

// How hard each gun fires. Hue is pushed out to a near-pure primary, but the
// pixel's LUMINANCE is put back afterwards, and that second half is the whole
// trick: boosting saturation the naive way clips the dominant channel to 1.0,
// so a lit red wall and a red shadow both come out as full-strength red. Every
// coloured region then collapses to maximum dot coverage and you get flat solid
// fields with all the modelling burned out of them.
//
// Brightness has to ride on dot AREA — that is what a halftone is for — so the
// screen must be handed a value that still varies with tone.
vec3 gunDrive(vec3 c) {
  float l = dot(c, LUMA);
  vec3 s = max(mix(vec3(l), c, uChroma), vec3(0.0));   // push hue outward
  float m = max(max(s.r, s.g), s.b);
  s = m > 1e-4 ? s / m : vec3(1.0);                    // normalise to pure hue
  return clamp(s * l * uGain, 0.0, 1.0);               // luminance back on top
}

// Analytic rotated-grid halftone. MAX_R stays under half a cell diagonal
// (0.707), so even a fully lit field keeps its dark interstices and the screen
// remains visible everywhere — that grid of black specks over solid colour is
// the most recognisable thing about the look, and letting dots fuse erases it.
const float MAX_R = 0.66;
float halftone(vec2 p, float ang, float d, float blot) {
  float s = sin(ang), c = cos(ang);
  vec2 q = (mat2(c, -s, s, c) * p) / uHtPx;
  vec2 g = fract(q) - 0.5;
  float r = sqrt(clamp(d, 0.0, 1.0)) * MAX_R;
  // Ink boil. A press never lays the same dot twice, so every dot re-rolls its
  // size each printed frame. This is the motion that carries the whole effect:
  // the plate offsets only move coloured edges, while the boil makes the entire
  // ink surface breathe. Reseeded per frame so it crawls instead of sliding.
  //
  // Two octaves, weighted hard toward the coarse one: blotches a few cells wide
  // are the ink, and the per-cell speck on top is only the tooth of the paper.
  // All-speck was the first cut and it looked like static.
  //
  // The blotch field arrives from the caller because it belongs to the SHEET,
  // not to a plate: one field shared by all three guns, in unrotated screen
  // space. Evaluating it per gun meant three lots of smooth noise per pixel and
  // cost a fifth of the whole render for a difference no one can see.
  if (uGrain > 0.0) {
    float tooth = hash21(floor(q) * 1.7 + uFrame * 31.0) - 0.5;
    r *= 1.0 + (blot * 0.8 + tooth * 0.2) * uGrain;
    r = min(r, MAX_R);
  }
  float aa = 1.2 / uHtPx;
  return 1.0 - smoothstep(r - aa, r + aa, length(g));
}

void main() {
  vec2 px = vUV * uRes;
  // The ground is black. Everything below ADDS to it.
  vec3 col = vec3(0.0);

  // Ink pooling on the sheet — one field for all three plates, see halftone().
  float blot = uGrain > 0.0 ? vnoise(px / uHtPx * 0.22, uFrame * 17.0) - 0.5 : 0.0;


  for (int i = 0; i < 3; i++) {
    float fi = float(i);

    // One press state per plate per printed frame.
    float seed = uFrame * 3.0 + fi * 7.0;

    // RIGID-BODY PLATE MOVE. Twist and stretch are taken about the frame centre
    // and driven off the same orbit as the slide, because a plate that slips in
    // the press also cocks slightly — correlating them reads as one physical
    // object being badly seated, where independent wobbles read as three
    // unrelated glitches.
    float cs = cos(uSpin[i]), sn = sin(uSpin[i]);
    vec2 q = (mat2(cs, -sn, sn, cs) * (px - uRes * 0.5)) * (1.0 + uBreath[i]);

    // Grit: a sub-pixel re-seat, re-rolled per printed frame. Deliberately far
    // too small to be the motion — it is the roughness ON the motion. It was
    // the motion once, and that is exactly when this looked like static.
    vec2 seat = vec2(hash11(seed) - 0.5, hash11(seed + 41.0) - 0.5) * 2.0 * uSeat;

    // The still plate position — and, crucially, THE SCREEN. The halftone grid
    // is evaluated here and never anywhere else, so the lattice is nailed to the
    // frame while the picture slides underneath it.
    //
    // Physically the screen is printed on the plate and should travel with it,
    // and that is how this was first written. It scrambles: at this pitch a few
    // px of travel is a large fraction of a cell, so the three grids land in a
    // new beat relationship every printed frame and the rosette re-forms from
    // scratch — measurably, consecutive frames differed as much as frames half a
    // loop apart. A fixed lattice is the armature that lets the eye read the
    // movement at all: dots hold their places and only swell and shrink as the
    // image travels through them.
    vec2 sp = px + REG_DIR[i] * uReg;
    // Where this plate SAMPLES the picture: the full rigid-body move.
    vec2 ip = q + uRes * 0.5 + REG_DIR[i] * uReg + uOrb[i] + seat + uShake;

    // Inking pulses across the RUN, not frame to frame: a plate starves and
    // floods over the loop, so its colour swells and recedes. Per-frame random
    // inking was tried first and it strobes — a flat field flipping a posterise
    // level every 83ms is a flicker, not a print. Slow, and the same field
    // instead breathes through one level over half a second.
    float ink = uInk[i];

    // Posterise BEFORE screening. A flat field then maps to one dot size, which
    // is what makes a background read as a single solid colour carrying an even
    // grid, rather than a photographic ramp of ever-changing dots.
    float v = clamp(gunDrive(srcAt(ip / uRes))[i] * uDensity * ink, 0.0, 1.0);
    v = floor(v * uLevels + 0.5) / uLevels;

    // NOTE: the screen angle is NOT jittered per frame. It was, and it is the
    // single change that made this look like static: a rotation is applied
    // about the origin, so a jitter small enough to be plausible at the centre
    // still swings the far corner by whole cells and re-forms the entire
    // rosette every frame. The plates translate; the screens stay put.
    col += GUN[i] * halftone(sp, uAng[i], v, blot);
  }

  // Coverage thins the dots via uDensity, but the screen's ground is BLACK —
  // winding the guns down alone left an empty plate rather than the picture, so
  // the bottom of the slider was a black frame. Fade the whole screened result
  // onto the source at the same rate (clamped at the neutral 85, so the default
  // look and everything above it are untouched): coverage 0 is the untouched
  // source, which is what Coverage means (see engine/coverage.ts).
  outColor = vec4(mix(srcAt(vUV), emit(col), uCov), 1.0);
}`,s=!1,l=null,c=null,u=null,h=null,f=null,d={},m=["uSrc","uRes","uHtPx","uAng","uReg","uLevels","uChroma","uGain","uDensity","uCov","uContrast","uEmit","uInvert","uFrame","uTq","uOrb","uSpin","uBreath","uInk","uSeat","uGrain","uShake"];function p(e,t,a){let o=e.createShader(t);return(e.shaderSource(o,a),e.compileShader(o),e.getShaderParameter(o,e.COMPILE_STATUS))?o:(console.error("riso shader:",e.getShaderInfoLog(o)),null)}let g="risograph",v=[2,3,2],x=[0,.37,.71],b=2*Math.PI;function w(){(0,a.releaseContext)(c),(0,a.forgetGL)(g),s=!1,l=null,c=null,u=null,h=null,f=null}e.s(["renderRisograph",0,function(e,y,T,A,E,R=1){let S,_,C;if(!e.source)return;if(!function(){if(s)return!1;if(c&&!c.isContextLost())return(0,a.touchGL)(g,w),!0;c&&w();try{let e;(l=document.createElement("canvas")).addEventListener("webglcontextlost",e=>{e.preventDefault(),w()}),(0,a.touchGL)(g,w);let t=l.getContext("webgl2",{alpha:!1,antialias:!1,depth:!1,stencil:!1,premultipliedAlpha:!1});if(!t)return s=!0,!1;let o=p(t,t.VERTEX_SHADER,i),r=p(t,t.FRAGMENT_SHADER,n);if(!o||!r)return s=!0,!1;let v=t.createProgram();if(t.attachShader(v,o),t.attachShader(v,r),t.linkProgram(v),!t.getProgramParameter(v,t.LINK_STATUS))return console.error("riso link:",t.getProgramInfoLog(v)),s=!0,!1;for(let e of(t.useProgram(v),m))d[e]=t.getUniformLocation(v,e);let x=t.createVertexArray();t.bindVertexArray(x);let b=t.createBuffer();return t.bindBuffer(t.ARRAY_BUFFER,b),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),t.STATIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,0,0),e=t.createTexture(),t.bindTexture(t.TEXTURE_2D,e),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),f=e,c=t,u=v,h=x,!0}catch(e){return console.error("riso init:",e),s=!0,!1}}())return void y.drawImage((0,t.effectFrame)(e),0,0,T,A);let k=c;(l.width!==T||l.height!==A)&&(l.width=T,l.height=A),k.activeTexture(k.TEXTURE0),k.bindTexture(k.TEXTURE_2D,f),k.pixelStorei(k.UNPACK_FLIP_Y_WEBGL,!0);try{(0,o.uploadSourceTex)(k,f,e,(0,t.effectFrame)(e))}catch{return}let P=Math.max(3,(e.fontSize||11)*(R||1)*.8),U=Math.min(P,14*(R||1)),I=(e.risoRegOffset??35)/100*U*.6,M=259*(e.contrast+255)/(255*(259-e.contrast)),L=!!e.animated&&null!=E,D=Math.max(300,e.animSpeed||3e3),F=L?E/D:0,B=Math.max(6,Math.round(D/1e3*12)),G=L?(Math.floor(F*B)%B+B)%B:0,V=G/B;k.viewport(0,0,T,A),k.useProgram(u),k.bindVertexArray(h),k.uniform1i(d.uSrc,0),k.uniform2f(d.uRes,T,A),k.uniform1f(d.uHtPx,P);let O=Math.PI/180,N=(e.risoAngle??0)*O;k.uniform3f(d.uAng,15*O+N,75*O+N,N),k.uniform1f(d.uReg,I),k.uniform1f(d.uLevels,Math.max(2,Math.min(8,e.risoLevels??6))),k.uniform1f(d.uChroma,(e.risoChroma??200)/100),k.uniform1f(d.uGain,1.5);let X=Math.max(0,Math.min(2,(e.coverage??85)/85));k.uniform1f(d.uDensity,X),k.uniform1f(d.uCov,Math.min(1,X)),k.uniform1f(d.uContrast,M),k.uniform1f(d.uEmit,1+e.brightness/100),k.uniform1f(d.uInvert,+!!e.invert);let z=(0,r.animAmount)(e,E);k.uniform1f(d.uFrame,G),k.uniform1f(d.uTq,V);let W=(_=((S=[0,1,2].map(e=>{let t=b*(V+x[e]),a=v[e];return[.72*Math.sin(t)+.28*Math.sin(t*a+1.7),.72*Math.cos(t+.9)+.28*Math.cos(t*a)]}))[0][0]+S[1][0]+S[2][0])/3,C=(S[0][1]+S[1][1]+S[2][1])/3,S.map(([e,t])=>[e-_,t-C])),H=.024*Math.min(T,A)*(.55+.45*((e.risoRegOffset??35)/100))*z;k.uniform2fv(d.uOrb,new Float32Array([W[0][0]*H,W[0][1]*H,W[1][0]*H,W[1][1]*H,W[2][0]*H,W[2][1]*H]));let q=.0022*z,Y=.0015*z;k.uniform3f(d.uSpin,W[0][0]*q,W[1][0]*q,W[2][0]*q),k.uniform3f(d.uBreath,W[0][1]*Y,W[1][1]*Y,W[2][1]*Y);let j=.1*z;k.uniform3f(d.uInk,1+j*Math.sin(b*(V+x[0])),1+j*Math.sin(b*(2*V+x[1])),1+j*Math.sin(b*(3*V+x[2]))),k.uniform1f(d.uSeat,.35*(R||1)*z),k.uniform1f(d.uGrain,.12*z);let K=.1*U*z;k.uniform2f(d.uShake,Math.sin(6.2831*V*2)*K,Math.cos(6.2831*V*3)*K),k.drawArrays(k.TRIANGLES,0,3),y.drawImage(l,0,0)}])}],
[[85537], e=>{"use strict";let t=["cyanotype","hexhalftone","paperstock","oilpool","anodized"],o=(e,t,o,r=0,i=1,a=.01)=>({k:e,label:t,def:o,min:r,max:i,step:a}),r=()=>({k:"seed",label:"Seed",def:0,min:0,max:999,step:1,seed:!0}),i=["Normal","Multiply","Screen","Overlay","Soft Light","Hard Light","Color Dodge","Color Burn","Darken","Lighten","Difference","Exclusion","Luminosity","Color"],a=()=>({k:"blendmode",label:"Blend Mode",def:0,min:0,max:i.length-1,step:1,options:i,blend:!0}),l={cyanotype:{label:"Cyanotype",glyph:"◩",category:"print",tags:["retro","mono"],blurb:"A sun print: Prussian blue shadows on cream paper, with the brushed edge and soft bleed of the real process.",params:[o("exposure","Sun Time",1,.2,2),o("blue","Prussian Depth",.65),o("age","Yellowing",.5),o("paper","Paper Tooth",.3),o("bleed","Wick",.25),o("brush","Ragged Coat",0),o("rinse","Rinse Streaks",0,0,1,.01),a(),r()]},hexhalftone:{label:"Honeycomb Screen",glyph:"⬢",category:"print",tags:["retro","geometric"],blurb:"Halftone dots packed on a honeycomb, so the screen reads as hexes instead of rows.",params:[o("size","Dot Size",13,3,40,.5),o("angle","Screen Angle",0,0,60,1),o("color","Photo Colour Ink",0),o("paper","Paper Tone",.45),o("shape","Dot Shape",0,0,1,.01),a()]},paperstock:{label:"Crumpled Print",glyph:"▢",category:"print",tags:["minimal","organic"],blurb:"The photo printed on crumpled, grainy stock, the creases lit from one side and the ink sunk a shade.",params:[o("intensity","Paper Strength",.8),o("crumple","Crush",.95,0,2),o("crumple_scale","Crease Size",5,1,10,.1),o("flatness","Smoothing",7,1,60,.1),o("displace","Warp",.0016,0,.08,1e-4),o("fiber","Pulp Fibres",.44),o("fiber_scale","Fibre Length",1.7,.5,4),o("light_angle","Lamp Angle",.18),o("light_elev","Lamp Height",.52),o("tear","Torn Edge",0,0,1,.01),a(),r()]},oilpool:{label:"Petrol Sheen",glyph:"◉",category:"material",tags:["color","organic"],blurb:"A petrol film over the picture, rainbow bands strongest where it lies flat and bright.",params:[o("scale","Scale",1,.3,3),o("bands","Bands",.6),o("strength","Strength",.6),o("islands","Puddle Islands",0,0,1,.01),a(),r()]},anodized:{label:"Heat Tint",glyph:"◆",category:"material",tags:["color"],blurb:"Anodized titanium: the tones become bronze, violet, blue and gold over brushed metal.",params:[o("shift","Oxide Shift",.18),o("brush","Brushing",.5),o("metal","Metal",.6),o("torch","Torch Rings",0,0,1,.01),a()]}};for(let e of Object.values(l)){if(!e.variants)continue;let t=new Set(e.variants.flatMap(e=>Object.keys(e.set)));for(let o of e.variants)for(let r of t){if(r in o.set)continue;let t=e.params.find(e=>e.k===r);t&&(o.set[r]=t.def)}}let s=t.map(e=>({mode:e,...l[e]})),n=(e,t)=>`sfx_${e}_${t}`,d=Object.fromEntries(s.flatMap(e=>e.params.map(t=>[n(e.mode,t.k),t.def]))),g=Object.keys(d),c=new Set(t);e.s(["BLEND_MODES",0,i,"SHADER_FX",0,l,"SHADER_FX_DEFAULTS",0,d,"SHADER_FX_DIRECTED",0,["cyanotype"],"SHADER_FX_KEYS",0,g,"SHADER_FX_LIST",0,s,"SHADER_FX_MODES",0,t,"isShaderFxMode",0,e=>c.has(e),"sfxKey",0,n])}],
[[88884], e=>{"use strict";let t=null,a=null,r=!1,o=0,l=0,n=null;function i(e,t,a,r,o){if("solid"===e.bgMode){t.fillStyle=e.bgSolidColor||"#000",t.fillRect(0,0,a,r);return}if("none"===e.bgMode)return void t.clearRect(0,0,a,r);t.fillStyle="#000",t.fillRect(0,0,a,r),"blur"===e.bgMode&&e.bgBlur>0&&(t.filter=`blur(${e.bgBlur}px)`),t.globalAlpha=e.bgOpacity/100;let l=e._bgFrameSource||o;l&&(t.imageSmoothingEnabled=!0,t.imageSmoothingQuality="high",t.drawImage(l,0,0,a,r)),t.filter="none",t.globalAlpha=1}function s(e){return!("solid"!==e.bgMode||c(e.renderMode))||"original"===e.bgMode&&e.bgOpacity>=100||!e._backdropTouched}let u=new Set(["characters","asciiStudio","mixed","dots","pixel","lego","mosaic","braille","3d","block-chars","disco","shapes","cross","diamond","lines","diagonal","dither"]);function c(e){return u.has(e)}function h(e,o,l,n){return!e.source||o<=0||l<=0?null:(t||(a=(t=document.createElement("canvas")).getContext("2d")),a)?((t.width!==o||t.height!==l)&&(t.width=o,t.height=l,r=!1),r||(a.save(),a.setTransform(1,0,0,1,0,0),a.clearRect(0,0,o,l),i(e,a,o,l,n),a.restore(),r=!0),t):null}e.s(["backdropKey",0,function(e){return s(e)?"n":`${e.bgMode}|${e.bgBlur}|${e.bgOpacity}`},"effectFrame",0,function(e){return s(e)?e.source??null:h(e,o,l,n)??e.source??null},"paintBackdrop",0,function(e,t,a,s,u){r=!1,o=a,l=s,n=u,t.save(),i(e,t,a,s,u),t.restore()},"revealFrame",0,function(e,t,a,r){let o=e._bgFrameSource||e.source;return s(e)||"none"===e.bgMode?o:h(e,t,a,r)??o},"solidBackdropSupported",0,c])}],
[[88999], e=>{"use strict";var t=e.i(88884),a=e.i(30787),r=e.i(69160),o=e.i(65443);function l(e){let t=0x9e3779b1*e>>>0;return t^=t>>>13,t=0x4bf19f61*t>>>0,(t^=t>>>16)/0x100000000}let n={moonlight:{bg:"#04060f",shadow:[12,30,78],mid:[63,111,216],high:[223,233,255]},rose:{bg:"#12040a",shadow:[90,16,46],mid:[216,79,127],high:[255,227,236]},amber:{bg:"#100a02",shadow:[92,52,12],mid:[224,144,47],high:[255,242,216]},mint:{bg:"#03100c",shadow:[10,78,54],mid:[53,197,138],high:[224,255,242]},violet:{bg:"#0a0412",shadow:[58,12,104],mid:[154,79,216],high:[240,227,255]}},i="",s=null,u=null,c=null,h=null,f=null,d=null,m=null,g=new Uint32Array(256),p=null,M=0,x=1,v=null,w=null,b=null,y=null,S=null,A=null,R=null,C=null,E=null;e.s(["renderDreamdust",0,function(e,I,T,F,k,P=1){if(!e.source)return;for(let e of(!function(){if(E)return;(E=document.createElement("canvas")).width=64,E.height=64;let e=E.getContext("2d"),t=e.createRadialGradient(32,32,0,32,32,32);t.addColorStop(0,"rgba(255,255,255,1)"),t.addColorStop(.18,"rgba(255,255,255,0.72)"),t.addColorStop(.45,"rgba(255,255,255,0.26)"),t.addColorStop(.75,"rgba(255,255,255,0.06)"),t.addColorStop(1,"rgba(255,255,255,0)"),e.fillStyle=t,e.fillRect(0,0,64,64)}(),f||(d=(f=document.createElement("canvas")).getContext("2d",{willReadFrequently:!0}),w=(v=document.createElement("canvas")).getContext("2d"),y=(b=document.createElement("canvas")).getContext("2d")),[f,v,b]))(e.width!==T||e.height!==F)&&(e.width=T,e.height=F);let D=(e.dreamDensity??55)/100,L=(e.coverage??100)/100,_=(0,r.covStages)(L),B=L<1?(0,r.solveSourceCoverage)(e,_.marks,T,F,"nearness"):null,U=L<1?_.sub:1,O=Math.min(100,Math.max(0,e.dreamThreshold??15))/100*.9,G=(e.dreamSoftness??60)/100,z=(e.dreamGrain??40)/100,$=(e.dreamDispersion??50)/100,N=(e.dreamSwirl??40)/100,X=(e.dreamGlow??55)/100,q=e.dreamColorMode??"dream",W=n[e.dreamPalette??"moonlight"]??n.moonlight,H=Math.max(3,(14-10*D)*(P||1)),K=Math.min(12e4,Math.ceil(T*F/(H*H))),V=`${T}x${F}x${K}`;if(V!==i){i=V,s=new Float32Array(K),u=new Float32Array(K),c=new Float32Array(K),h=new Float32Array(K);let e=.6*H;for(let t=0;t<K;t++){let a=(.5+(t+1)*.7548776662466927)%1,r=(.5+(t+1)*.5698402909980532)%1,o=a*T+(l(2*t+11)-.5)*e,n=r*F+(l(2*t+12)-.5)*e;o<0?o+=T:o>=T&&(o-=T),n<0?n+=F:n>=F&&(n-=F),s[t]=o,u[t]=n,c[t]=l(3*t+7),h[t]=l(5*t+3)}}let Y=Math.max(1,Math.round(H/3)),j=(0,a.sampleFrame)(e,T,F,{blurPx:Y});if(!j)return;let Q=T*F;(!m||m.length<Q)&&(m=new Float32Array(Q));let Z=259*(e.contrast+255)/(255*(259-e.contrast)),J=e.brightness/100*255,ee=!e.invert;for(let e=0;e<Q;e++){let t=4*e,a=(.299*(Z*(j[t]-128)+128+J)+.587*(Z*(j[t+1]-128)+128+J)+.114*(Z*(j[t+2]-128)+128+J))/255;a<0?a=0:a>1&&(a=1),m[e]=ee?1-a:a}g.fill(0);for(let e=0;e<Q;e++)g[255*m[e]|0]++;let et=0,ea=0;for(let e=0;e<256;e++)if((et+=g[e])>=.01*Q){ea=e;break}et=0;let er=255;for(let e=255;e>=0;e--)if((et+=g[e])>=.01*Q){er=e;break}let eo=ea/255,el=er/255;el<=eo&&(eo=0,el=1);let en=null!=k;e.source!==p?(p=e.source,M=eo,x=el):en?(M+=(eo-M)*.12,x+=(el-x)*.12):(M=eo,x=el);let ei=Math.max(.12,x-M),es=1/ei;for(let e=0;e<Q;e++){let t=(m[e]-M)*es;m[e]=t<0?0:t>1?1:t}let eu=Math.max(6,3*H);if("source"===q){y.filter=`blur(${eu}px)`,y.clearRect(0,0,T,F),y.save();let a=[`blur(${eu}px)`];0!==e.contrast&&a.push(`contrast(${Z.toFixed(4)})`),0!==e.brightness&&a.push(`brightness(${(1+e.brightness/100).toFixed(4)})`);let r=.5/(.5-Math.min(.45,ee?1-x:M)),o=Math.min(4,Math.max(.25,1/(ei*r)));Math.abs(r-1)>.01&&a.push(`contrast(${r.toFixed(4)})`),Math.abs(o-1)>.01&&a.push(`brightness(${o.toFixed(4)})`),y.filter=a.join(" "),y.drawImage((0,t.effectFrame)(e),0,0,T,F),y.restore(),y.filter="none",y.globalCompositeOperation="saturation",y.fillStyle="hsl(0,60%,50%)",y.globalAlpha=.25,y.fillRect(0,0,T,F),y.globalAlpha=1,y.globalCompositeOperation="source-over"}else{let e=y.createImageData(T,F),t=e.data,a="mono"===q,r=W.shadow,o=W.mid,l=W.high;for(let e=0;e<Q;e++){let n,i,s,u=m[e];if(a)n=i=s=40+215*u;else if(u<.5){let e=2*u;n=r[0]+(o[0]-r[0])*e,i=r[1]+(o[1]-r[1])*e,s=r[2]+(o[2]-r[2])*e}else{let e=(u-.5)*2;n=o[0]+(l[0]-o[0])*e,i=o[1]+(l[1]-o[1])*e,s=o[2]+(l[2]-o[2])*e}let c=4*e;t[c]=n,t[c+1]=i,t[c+2]=s,t[c+3]=255}d.putImageData(e,0,0),y.filter=`blur(${eu}px)`,y.clearRect(0,0,T,F),y.drawImage(f,0,0),y.filter="none"}let ec=!!e.animated&&null!=k,eh=ec?k/Math.max(300,e.animSpeed||3e3)*Math.PI*2:0,ef=ec?k/Math.max(300,e.animSpeed||3e3)%1:0,ed=ef<.5?2*ef:(1-ef)*2,em=(0,o.animAmount)(e,k),eg=ec?ed*ed*(3-2*ed):1,ep=1-em*(1-eg),eM=w;eM.globalCompositeOperation="source-over",eM.fillStyle="#000",eM.fillRect(0,0,T,F),eM.globalCompositeOperation="lighter";let ex=H*(.5+1.6*G),ev=Math.max(1,Math.round(H/2)),ew=H*(2+22*$),eb=N*ew*.6,ey=H*(16+20*$),eS=E,eA=0,eR=0,eC=0,eE=0,eI=0;for(let e=0;e<K;e++){let t=s[e],a=u[e],r=0|t,o=0|a,l=m[o*T+r];if(eI+=l,l<=O){eA++;continue}if((e+.5)/K>=Math.pow((l-O)/(1-O+1e-4),1.35)*(.35+1.2*D)||B&&.5>B.gateAt(t/T,a/F)){eR++;continue}let n=r>ev?r-ev:0,i=r<T-ev?r+ev:T-1,f=o>ev?o-ev:0,d=o<F-ev?o+ev:F-1,g=m[o*T+i]-m[o*T+n],p=m[d*T+r]-m[f*T+r],M=Math.sqrt(g*g+p*p)+1e-4,x=6.2831853*c[e],v=eb*(h[e]-.5)*2,w=-g/M*ew*M*3.2+Math.cos(x)*v,b=-p/M*ew*M*3.2+Math.sin(x)*v;if(ec){w*=ep,b*=ep;let t=x+.6*eh*em,a=ey*(.4+.6*h[e])*em*eg;w+=Math.cos(t)*a,b+=Math.sin(t)*a}let y=t+w,S=a+b,A=ex*(.42+.75*l)*Math.max(.25,1+(h[e]-.5)*1.4*z),R=(.1+.55*l)*(1-.5*z*c[e]);if(R>1&&(R=1),R<.01){eC++;continue}eE++,eM.globalAlpha=R,eM.drawImage(eS,y-A,S-A,2*A,2*A)}window.__DD={nDots:K,spacing:H,rBase:ex,threshold:O,density:D,coverage:L,smLo:M,smHi:x,span:ei,meanLum:eI/K,cutThresh:eA/K,cutRank:eR/K,cutAlpha:eC/K,drawn:eE,drawnFrac:eE/K},eM.globalAlpha=1,eM.globalCompositeOperation="source-over",eM.globalCompositeOperation="multiply",eM.drawImage(b,0,0),eM.globalCompositeOperation="source-over";let eT="source"===q?"#05060a":"mono"===q?"#000000":W.bg,eF=B?(S||(A=(S=document.createElement("canvas")).getContext("2d")),(S.width!==T||S.height!==F)&&(S.width=T,S.height=F),A):I;B||I.save(),eF.globalCompositeOperation="source-over",eF.globalAlpha=U,B&&eF.clearRect(0,0,T,F),eF.fillStyle=eT,eF.fillRect(0,0,T,F),eF.globalAlpha=1,eF.globalCompositeOperation="lighter",eF.drawImage(v,0,0),X>0&&(eF.globalAlpha=.35+.6*X,eF.filter=`blur(${(H*(1.5+6*X)).toFixed(1)}px)`,eF.drawImage(v,0,0),eF.filter="none",eF.globalAlpha=1),B&&(eF.globalCompositeOperation="destination-in",eF.imageSmoothingEnabled=!0,eF.drawImage(function(e){var t,a;let r=(t=e.gw,a=e.gh,R||(C=(R=document.createElement("canvas")).getContext("2d")),(R.width!==t||R.height!==a)&&(R.width=t,R.height=a),C),o=r.createImageData(e.gw,e.gh);for(let t=0;t<e.gw*e.gh;t++){let a=(t%e.gw+.5)/e.gw,r=((t/e.gw|0)+.5)/e.gh;o.data[4*t+3]=255*e.gateAt(a,r)}return r.putImageData(o,0,0),r.canvas}(B),0,0,T,F),eF.globalCompositeOperation="source-over",I.save(),I.globalCompositeOperation="source-over",I.globalAlpha=1,I.drawImage((0,t.effectFrame)(e),0,0,T,F),I.drawImage(S,0,0)),I.restore()}])}],
[[90806], e=>{"use strict";let t=new Set(["stippling","liquidglass","waves","risograph","crt","specimen","lattice","keycap","blueprint","topography","prism","marble","dreamdust","lightwind","forensics","forms","halftone","glitch","datamosh","ukiyoe","molten","vitrine","starburst","warpbloom","lofi","retrostitch","frostedglass","motionblur","rgbsplit","duotone","edgeglow","posterize","scanline","crosshatch","neongrid","ledmatrix","thermal","glassorb","beacon","emboss","halftonecmyk","lens","flutedglass","smudge","crystallize","mezzotint","pointillize","pinch","spherize","twirl","ripple","zigzag","polar","shear","pixelsort","oilpaint","lowpoly","comic","sketch","watercolor","chrome","hexmosaic","stainedglass","anaglyph","droste","tiltshift","thinfilm","truchet","isoextrude","cutout","flowfield","engraving","gradientmap","warhol","shatter","gaussianblur","radialblur",...e.i(85537).SHADER_FX_MODES]),a=new Map;e.s(["canDrawMode",0,e=>!t.has(e)||a.has(e),"getProRenderer",0,function(e){return a.get(e)},"isReplacementMode",0,e=>t.has(e),"registerProRenderers",0,function(e){for(let[t,r]of Object.entries(e))a.set(t,r)}])}],
[[91073], e=>{"use strict";let t='ui-monospace, "SF Mono", Menlo, Consolas, "DejaVu Sans Mono", monospace',a=[{id:"geistmono",label:"Geist Mono",family:"KC Geist Mono",file:"GeistMono-Variable.woff2",range:"100 900",weight:600,mono:!0},{id:"geist",label:"Geist",family:"KC Geist",file:"Geist-Variable.woff2",range:"100 900",weight:600},{id:"pixel",label:"Geist Pixel",family:"KC Geist Pixel",file:"GeistPixel-Square.woff2",weight:400},{id:"typewriter",label:"Typewriter",stack:'"Courier New", Courier, "Nimbus Mono PS", "Liberation Mono"',weight:700,mono:!0},{id:"satoshi",label:"Satoshi",family:"KC Satoshi",file:"Satoshi-Bold.woff2",range:"700",weight:700}],r="geistmono",o=new Map(a.map(e=>[e.id,e])),l=new Set,n=new Map,i=new Map,s=null,u=null,c=0;function h(e){if(!e.family||!e.file||"u"<typeof document||"u"<typeof FontFace)return Promise.resolve();let t=n.get(e.id);if(t)return t;let a=i.get(e.id);if(void 0!==a&&Date.now()-a<3e4)return Promise.resolve();let r=new FontFace(e.family,`url(/fonts/${e.file}) format("woff2")`,e.range?{weight:e.range}:{}).load().then(t=>{document.fonts.add(t),l.add(e.id),s?.()},()=>{n.delete(e.id),i.set(e.id,Date.now())});return n.set(e.id,r),r}function f(e){return"custom"===e?u?null:o.get(r):o.get(e??"")??o.get(r)}async function d(e,t=6e3){if("keycap"!==e.renderMode)return;let a=f(e.kcFont);!a||a.stack||l.has(a.id)||await Promise.race([h(a),new Promise(e=>setTimeout(e,t))])}async function m(e){if(e.size>8388608)return{error:"size"};if("u"<typeof FontFace)return{error:"font"};let t=++c;try{let a=`KC Custom ${t}`,r=await new FontFace(a,await e.arrayBuffer()).load();if(t!==c)return null;return u&&document.fonts.delete(u.face),document.fonts.add(r),u={family:a,name:e.name.replace(/\.(ttf|otf|woff2?)$/i,""),face:r},s?.(),{name:u.name}}catch{return t===c?{error:"font"}:null}}e.s(["DEFAULT_KEYCAP_FONT",0,r,"KEYCAP_FONTS",0,a,"customKeycapFontName",0,function(){return u?.name??null},"ensureKeycapFont",0,d,"keycapFontIsMono",0,function(e){return("custom"!==e||!u)&&f(e)?.mono===!0},"keycapFontTemplate",0,function(e){if("custom"===e&&u)return`400 {px}px "${u.family}", ${t}`;let a=f(e);return a.stack?`${a.weight} {px}px ${a.stack}, ${t}`:l.has(a.id)?`${a.weight} {px}px "${a.family}", ${t}`:(h(a),`${a.weight} {px}px ${t}`)},"loadCustomKeycapFont",0,m,"registerKeycapFontRepaint",0,function(e){s=e}])}],
[[93344], e=>{"use strict";let t=`
#define TWO_PI 6.28318530718
#define PI 3.14159265358979323846
`,a=`
vec2 rotate(vec2 uv, float th) {
  return mat2(cos(th), sin(th), -sin(th), cos(th)) * uv;
}
`,o=`
  float hash21(vec2 p) {
    p = fract(p * vec2(0.3183099, 0.3678794)) + 0.1;
    p += dot(p, p + 19.19);
    return fract(p.x * p.y);
  }
`;e.s(["declarePI",0,t,"proceduralHash21",0,o,"rotation2",0,a])}],
[[97219], e=>{"use strict";let t=[],a=0;e.s(["forgetGL",0,function(e){let a=t.findIndex(t=>t.key===e);a>=0&&t.splice(a,1)},"glUsedRecently",0,function(e,t=250){return a>0&&e-a<t},"releaseContext",0,function(e){if(e)try{e.getExtension("WEBGL_lose_context")?.loseContext()}catch{}},"touchGL",0,function(e,r){a=performance.now();let o=t.findIndex(t=>t.key===e);if(0!==o)for(o>0&&t.splice(o,1),t.unshift({key:e,dispose:r});t.length>8;){let e=t.pop();try{e.dispose()}catch(t){console.error("glPool dispose",e.key,t)}}}])}],
[[97850], e=>{"use strict";var t=e.i(88884),a=e.i(65443);function o(e,t,a){let o=0x165667b1*e+0x27d4eb2f*t+0x55fdc781*a>>>0;return o=(o^o>>>13)*0x4bf19f61>>>0,(o^=o>>>16)/0x100000000}let r=(()=>{let e=new Float32Array(65536);for(let[t,a,r]of[[4,.5,11],[8,.26,23],[16,.15,37],[32,.09,53]]){let i=t-1,n=256/t;for(let t=0;t<256;t++){let s=t/n,l=0|s,c=s-l;c=c*c*(3-2*c);let u=l&i,h=l+1&i,f=256*t;for(let t=0;t<256;t++){let s=t/n,l=0|s,d=s-l;d=d*d*(3-2*d);let m=l&i,p=l+1&i,g=o(m,u,r),v=o(p,u,r),x=o(m,h,r),b=o(p,h,r);e[f+t]+=a*(g+(v-g)*d+(x-g)*c+(g-v-x+b)*d*c)}}}return e})(),i=(()=>{let e=new Float32Array(65536);for(let[t,a,r]of[[2,.68,71],[4,.32,89]]){let i=t-1,n=256/t;for(let t=0;t<256;t++){let s=t/n,l=0|s,c=s-l;c=c*c*(3-2*c);let u=l&i,h=l+1&i,f=256*t;for(let t=0;t<256;t++){let s=t/n,l=0|s,d=s-l;d=d*d*(3-2*d);let m=l&i,p=l+1&i,g=o(m,u,r),v=o(p,u,r),x=o(m,h,r),b=o(p,h,r);e[f+t]+=a*(g+(v-g)*d+(x-g)*c+(g-v-x+b)*d*c)}}}return e})();function n(e,t){let a=e-Math.floor(e),o=t-Math.floor(t),r=0|(a*=256),n=0|(o*=256),s=a-r,l=o-n,c=r+1&255,u=(255&n)*256,h=(n+1&255)*256,f=i[u+(255&r)],d=i[u+c],m=i[h+(255&r)];return f+(d-f)*s+(m-f)*l+(f-d-m+i[h+c])*s*l}let s=[0,.16,-.22,.1],l=[1.55,1,.62,.38],c=[.4,.116,.035,.011],u=l.map(e=>1/Math.sqrt(e)),h=[.17,.53,.81,.37],f=new Float64Array(5),d=new Float64Array(5),m=new Float64Array(5),p=new Float64Array(5),g=new Float64Array(5),v=new Float64Array(5),x=new Float64Array(5),b=null,w=null,y=null,T=null,A=null,E=null,R=null,S=null,_="",C=null,k="",P=null,U=null,I="",M=null,L=!0;e.s(["renderWaves",0,function(e,o,i,D,F,B=1){let G;if(!e.source)return;let V=!!e.animated&&null!=F,O=V?F/Math.max(300,e.animSpeed||3e3)*(0,a.animAmount)(e,F):0,N=V&&(0,a.animAmount)(e,F)>0&&i*D>9e5?.5:1,X=1===N?i:Math.max(2,Math.round(i*N)),z=1===N?D:Math.max(2,Math.round(D*N));b||(w=(b=document.createElement("canvas")).getContext("2d",{willReadFrequently:!0})),(b.width!==X||b.height!==z)&&(b.width=X,b.height=z),y||(T=(y=document.createElement("canvas")).getContext("2d")),(y.width!==X||y.height!==z)&&(y.width=X,y.height=z);let W=Math.min(X,z),H=Math.max(16*(B||1),W*(e.fontSize||11)/132),q=(e.coverage??85)/85,Y=Math.min(1,q),j=(e.waveSheen??65)/100,K=(e.waveGrain??45)/100,$=Math.max(0,Math.min(1,(e.waveWeave??0)/100)),J=(e.waveChop??50)/100*.44,Z=(e.waveAngle??30)*Math.PI/180,Q=Math.cos(Z),ee=Math.sin(Z),et=Z+64*Math.PI/180,ea=Math.min(1.5,Math.max(.3,.008*H))*Y,eo=`${X}x${z}|${ea.toFixed(1)}|${(0,t.backdropKey)(e)}`;if("video"!==e.mode&&U&&I===eo&&M===e.source)G=U;else{w.filter=ea>=.05?`blur(${ea.toFixed(1)}px)`:"none",w.clearRect(0,0,X,z),w.drawImage((0,t.effectFrame)(e),0,0,X,z),w.filter="none",G=w.getImageData(0,0,X,z).data;let a=!0;for(let e=0;e<G.length;e+=4){let t=G[e+3];if(255!==t)if(a=!1,0===t)G[e]=0,G[e+1]=0,G[e+2]=0;else{let a=t/255;G[e]*=a,G[e+1]*=a,G[e+2]*=a}}L=a,U=G,I=eo,M=e.source}let er=L,ei=X*z,en=Math.max(1,Math.min(8,Math.round(H/18))),es=Math.ceil(X/en)+1,el=Math.ceil(z/en)+1,ec=es*el;(!A||A.length<ec)&&(A=new Float32Array(ec)),(!E||E.length<ec)&&(E=new Float32Array(ec)),(!R||R.length<ec)&&(R=new Float32Array(ec));let eu=new Float32Array(en);for(let e=0;e<en;e++)eu[e]=e/en;let eh=2*Math.PI,ef=1/H,ed=Math.min(.12,.09*q+.03),em=.9*O,ep=.06*O,eg=4;for(let e=0;e<4;e++){let t=Z+s[e],a=ef/l[e],o=Math.cos(t),r=Math.sin(t);f[e]=o*a,d[e]=r*a,m[e]=-r*a,p[e]=o*a,g[e]=1.25*c[e],v[e]=u[e],x[e]=h[e]}if($>0){let e=Math.cos(et),t=Math.sin(et);f[4]=e*ef,d[4]=t*ef,m[4]=-t*ef,p[4]=e*ef,g[4]=.3*$*1.25,v[4]=-.8,x[4]=0,eg=5}let ev=1/(1+.55*$);for(let e=0;e<el;e++){let t=e*en,a=e*es,o=t*ee*ef,r=t*Q*ef;for(let e=0;e<es;e++){let i=e*en,s=i*Q*ef+o,l=r-i*ee*ef,c=n(.045*l+.31+ep,.018*s+.11),u=1+.3*n(.05*l+.73,.02*s+.57+ep),h=0;for(let e=0;e<eg;e++){let a=i*f[e]+t*d[e]+c*ed+em*v[e],o=g[e];if(0!==x[e]){let t=(n(.03*s+x[e],.05*l+1.7*x[e]+ep)+.22)*4.5;if(0==(o*=.4+.6*(t=(t=t<0?0:t>1?1:t)*t*(3-2*t))))continue}let r=Math.sin(eh*a);h+=o*(r+J*r*r)}A[a+e]=.5+h*u*ev}}let ex=H/(2*en);for(let e=0;e<el;e++){let t=e*es,a=e>0?t-es:t,o=e<el-1?t+es:t,r=o-a==2*es?ex:2*ex;for(let e=0;e<es;e++){let i=e>0?e-1:e,n=e<es-1?e+1:e,s=n-i==2?ex:2*ex;E[t+e]=(A[t+n]-A[t+i])*s,R[t+e]=(A[o+e]-A[a+e])*r}}let eb=`${X}x${z}`;S&&_===eb||(S=new ImageData(X,z),_=eb);let ew=S,ey=ew.data,eT=.3*e.contrast,eA=259*(eT+255)/(255*(259-eT)),eE=e.brightness/100*255,eR=e.invert,eS=e.grayscale<100,e_=Math.min(.09*H,.009*W)*q,eC=1/Math.max(4,e_),ek=V?.5*O:0,eP=-.55+.18*Math.sin(ek),eU=-.45+.18*Math.cos(.8*ek),eI=.72,eM=Math.sqrt(eP*eP+eU*eU+.5184),eL=eP/=eM,eD=eU/=eM,eF=(eI/=eM)+1,eB=Math.sqrt(eL*eL+eD*eD+eF*eF);eL/=eB,eD/=eB,eF/=eB;let eG=1/255,eV=X-1.001,eO=z-1.001,eN=4*X,eX=45*j*Y,ez=12*j*Y,eW=1-.1*Y,eH=.2*Y,eq=6*K*Y*2/254;if(!C||k!==eb){let e=new Int8Array(ei);for(let t=0;t<z;t++){let a=t*X,o=.007*t+.71;for(let t=0;t<X;t++)e[a+t]=254*function(e,t){let a=e-Math.floor(e),o=t-Math.floor(t),i=0|(a*=256),n=0|(o*=256),s=a-i,l=o-n,c=i+1&255,u=(255&n)*256,h=(n+1&255)*256,f=r[u+(255&i)],d=r[u+c],m=r[h+(255&i)];return f+(d-f)*s+(m-f)*l+(f-d-m+r[h+c])*s*l}(.007*t+.13,o)}C=e,k=eb}let eY=C;(!P||P.length<X)&&(P=new Float32Array(X));for(let e=0;e<X;e++){let t=(e<X-1-e?e:X-1-e)*eC;P[e]=t>=1?1:t*t*(3-2*t)}for(let e=0;e<el-1;e++){let t=e*es,a=t+es;for(let o=0;o<en;o++){let r=e*en+o;if(r>=z)break;let i=eu[o],n=r*X,s=(r<z-1-r?r:z-1-r)*eC,l=e_*(s>=1?1:s*s*(3-2*s));for(let e=0;e<es-1;e++){let o=e*en;if(o>=X)break;let s=E[t+e],c=s+(E[a+e]-s)*i,u=E[t+e+1],h=u+(E[a+e+1]-u)*i-c,f=R[t+e],d=f+(R[a+e]-f)*i,m=R[t+e+1],p=m+(R[a+e+1]-m)*i-d;for(let e=0;e<en;e++){let t,a,i,s=o+e;if(s>=X)break;let u=n+s,f=eu[e],m=c+h*f,g=d+p*f,v=l*P[s],x=m*v,b=g*v,w=s+x,y=r+b;w<0?w=0:w>eV&&(w=eV),y<0?y=0:y>eO&&(y=eO);let T=0|w,A=0|y,E=w-T,R=y-A,S=(A*X+T)*4,_=S+eN;if(er)t=255;else{let e=G[S+3]+(G[S+7]-G[S+3])*E;if((t=e+(G[_+3]+(G[_+7]-G[_+3])*E-e)*R)<1){let e=4*u;ey[e]=0,ey[e+1]=0,ey[e+2]=0,ey[e+3]=0;continue}}let C=G[S+1]+(G[S+5]-G[S+1])*E,k=C+(G[_+1]+(G[_+5]-G[_+1])*E-C)*R,U=.035*x,I=.035*b;if(U*U+I*I<.0625){let e=G[S]+(G[S+4]-G[S])*E;a=e+(G[_]+(G[_+4]-G[_])*E-e)*R;let t=G[S+2]+(G[S+6]-G[S+2])*E;i=t+(G[_+2]+(G[_+6]-G[_+2])*E-t)*R}else{let e=s+1.035*x,t=r+1.035*b;e<0?e=0:e>eV&&(e=eV),t<0?t=0:t>eO&&(t=eO);let o=0|e,n=0|t,l=e-o,c=t-n,u=(n*X+o)*4,h=u+eN,f=G[u]+(G[u+4]-G[u])*l;a=f+(G[h]+(G[h+4]-G[h])*l-f)*c;let d=s+.965*x,m=r+.965*b;d<0?d=0:d>eV&&(d=eV),m<0?m=0:m>eO&&(m=eO);let p=0|d,g=0|m,v=d-p,w=m-g,y=(g*X+p)*4,T=y+eN,A=G[y+2]+(G[y+6]-G[y+2])*v;i=A+(G[T+2]+(G[T+6]-G[T+2])*v-A)*w}if(!er){let e=255/t;a=Math.min(255,a*e),k=Math.min(255,k*e),i=Math.min(255,i*e)}if(a=eA*(a-128)+128+eE,k=eA*(k-128)+128+eE,i=eA*(i-128)+128+eE,!eS){let e=.299*a+.587*k+.114*i;a=e,k=e,i=e}eR&&(a=255-a,k=255-k,i=255-i);let M=1/Math.sqrt(m*m+g*g+1),L=(eI-m*eP-g*eU)*M,D=L>0?eW+eH*L:eW,F=(eF-m*eL-g*eD)*M,B=0;if(F>.35){let e=F*F,t=e*e,o=t*t,r=1/140*(.299*a+.587*k+.114*i);r>1&&(r=1),B=(o*o*eX+t*ez)*(.15+.85*(r=r*r*(3-2*r)))}let V=er?1:t*eG,O=eY[u]*eq*V,N=B*V,z=a*D,W=k*D,H=i*D,q=4*u;ey[q]=z+N*(1-z*eG)+O,ey[q+1]=W+N*(1-W*eG)+O,ey[q+2]=H+N*(1-H*eG)+O,ey[q+3]=t}}}}if(T.putImageData(ew,0,0),1===N)o.drawImage(y,0,0);else{let e=o.imageSmoothingEnabled,t=o.imageSmoothingQuality;o.imageSmoothingEnabled=!0,o.imageSmoothingQuality="low",o.drawImage(y,0,0,i,D),o.imageSmoothingEnabled=e,void 0!==t&&(o.imageSmoothingQuality=t)}}])}]
  ];
  for (let i = 0; i < __rawEntries.length; i++) {
    const ids = __rawEntries[i][0];
    const fn = __rawEntries[i][1];
    for (let j = 0; j < ids.length; j++) {
      __factories.set(ids[j], fn);
    }
  }

  // Clean offline stubs for mask (12553) and unlocked entitlements (74121)
  const __cache = new Map();
  __cache.set(12553, {
    getMaskHasContent: function () { return false; },
    getMaskEpoch: function () { return 0; },
    maskCanvas: null,
    maskCtx: null
  });
  __cache.set(74121, {
    isEntitlementKnown: function () { return true; },
    isModeLocked: function () { return false; },
    isPostFxLocked: function () { return false; },
    registerEntitlementKnown: function () {},
    registerModeGate: function () {},
    registerPostFxGate: function () {}
  });

  function __req(id) {
    if (__cache.has(id)) return __cache.get(id);
    const fn = __factories.get(id);
    if (!fn) throw new Error("[am-effects] Missing module " + id);
    const exportsMap = {};
    __cache.set(id, exportsMap);
    const ctx = {
      i: function (depId) { return __req(depId); },
      r: function () { throw new Error("sync-fallback"); },
      s: function (arr, targetId) {
        let target = exportsMap;
        if (targetId !== undefined && targetId !== id) {
          target = __cache.get(targetId);
          if (!target) {
            target = {};
            __cache.set(targetId, target);
          }
        }
        for (let i = 0; i < arr.length; ) {
          const name = arr[i];
          const next = arr[i + 1];
          if (next === 0) {
            const val = arr[i + 2];
            Object.defineProperty(target, name, { enumerable: true, configurable: true, get: function () { return val; } });
            i += 3;
          } else if (typeof next === "function") {
            Object.defineProperty(target, name, { enumerable: true, configurable: true, get: next });
            i += 2;
          } else {
            const getter = next;
            const setter = arr[i + 2];
            Object.defineProperty(target, name, { enumerable: true, configurable: true, get: getter, set: setter });
            i += 3;
          }
        }
      }
    };
    fn(ctx);
    return __cache.get(id);
  }

  // Initialize engine & register all pro WebGL2/2D renderers
  const regMod = __req(90806);
  __req(52872);
  const renderMod = __req(74247);
  const stateMod = __req(61008);
  const texMod = __req(24092);
  const kcFontMod = __req(91073);

  // Preload local offline Keycap woff2 fonts
  if (typeof document !== "undefined" && kcFontMod && kcFontMod.ensureKeycapFont) {
    for (const fid of ["geistmono", "geist", "pixel", "satoshi"]) {
      try { kcFontMod.ensureKeycapFont({ renderMode: "keycap", kcFont: fid }, 4000); } catch (e) {}
    }
  }

  const CATEGORIES = [{"id":"ascii","label":"ASCII & Text"},{"id":"print","label":"Print & Paper"},{"id":"geometric","label":"Geometric"},{"id":"distort","label":"Distort"},{"id":"blur","label":"Blur & Focus"},{"id":"glitch","label":"Glitch & Signal"},{"id":"light","label":"Light & Color"},{"id":"glass","label":"Glass"},{"id":"material","label":"Material & Texture"}];
  const EFFECTS = [{"id":"am_characters","name":"Characters","category":"ascii","mode":"characters","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"fontSize":11,"_preset_charSet":"","charSet":"@#S08Xx+=-;:. ","charOpacity":100,"edgeEmphasis":0,"darkThreshold":30,"randomChars":false,"bgMode":"blur","bgSolidColor":"#000000","saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"fontSize","label":"Font Size","min":3,"max":80,"step":1},{"type":"presetSelect","key":"_preset_charSet","label":"Character Set","options":[{"value":"","label":"Default"},{"value":"standard","label":"Standard"},{"value":"classic","label":"Classic ASCII"},{"value":"ink","label":"Ink"},{"value":"minimal","label":"Minimal"},{"value":"forensic","label":"Forensic"},{"value":"blocks","label":"Blocks"},{"value":"bars","label":"Bars"},{"value":"quadrants","label":"Quadrants"},{"value":"braille","label":"Braille"},{"value":"numeric","label":"Numeric"},{"value":"binary","label":"Binary"},{"value":"hacker","label":"Hacker"},{"value":"alpha","label":"Alpha"},{"value":"dots","label":"Dots"},{"value":"geometric","label":"Geometric"},{"value":"math","label":"Math"},{"value":"katakana","label":"Katakana"}],"patches":{"standard":{"charSet":"@#S08Xx+=-;:. "},"classic":{"charSet":"@%#*+=-:. "},"ink":{"charSet":"@&$%#?*+~:. "},"minimal":{"charSet":"█▄▀ "},"forensic":{"charSet":"@#*+=-:. "},"blocks":{"charSet":"█▓▒░ "},"bars":{"charSet":"█▇▆▅▄▃▂▁ "},"quadrants":{"charSet":"█▛▙▟▜▚▞▘▝ "},"braille":{"charSet":"⣿⣷⣦⣤⣠⣄⡄⠆⠄⠂ "},"numeric":{"charSet":"8069453271. "},"binary":{"charSet":"10 "},"hacker":{"charSet":"@#10Xx*+-. "},"alpha":{"charSet":"WMBHAXKOQwvcr:. "},"dots":{"charSet":"●◕◑◔○∙·. "},"geometric":{"charSet":"█◆◼▲▼◇△▽·. "},"math":{"charSet":"#ΣΔΨΩ×÷+·. "},"katakana":{"charSet":"ﾊﾐﾋﾂｳｼﾅﾓﾆｻﾜｵﾘｱﾎﾃﾏｹﾒｰ･ "}}},{"type":"text","key":"charSet","label":"Chars"},{"type":"select","key":"blendMode","numericValue":false,"label":"Blend Mode","options":[{"value":"source-over","label":"Normal"},{"value":"overlay","label":"Overlay"},{"value":"color-dodge","label":"Color Dodge"},{"value":"screen","label":"Screen"},{"value":"lighter","label":"Lighter"}]},{"type":"slider","key":"charOpacity","label":"Char Opacity","min":0,"max":100,"step":1},{"type":"slider","key":"edgeEmphasis","label":"Edge Emphasis","min":0,"max":100,"step":1},{"type":"slider","key":"darkThreshold","label":"Dark Threshold","min":0,"max":100,"step":1},{"type":"checkbox","key":"randomChars","label":"Random Chars"},{"type":"select","key":"bgMode","label":"Backdrop","options":[{"value":"blur","label":"Blurred Source"},{"value":"solid","label":"Solid Color"},{"value":"original","label":"Original Source"}]},{"type":"color","key":"bgSolidColor","label":"Backdrop Color"}]},{"id":"am_asciiStudio","name":"ASCII Studio","category":"ascii","mode":"asciiStudio","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"bgMode":"solid","asciiStudio":true,"fontSize":11,"asciiGlyphKind":"chars","_preset_asciiShapeCombo":"","asciiMixMode":"ramp","_preset_charSet":"","charSet":"@#S08Xx+=-;:. ","_preset_asciiPalette":"","asciiConfettiSeed":1,"charOpacity":100,"bgSolidColor":"#000000","saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"fontSize","label":"Cell Size","min":3,"max":80,"step":1},{"type":"select","key":"asciiGlyphKind","numericValue":false,"label":"Glyph","options":[{"value":"shapes","label":"Shapes"},{"value":"chars","label":"Characters"}]},{"type":"presetSelect","key":"_preset_asciiShapeCombo","label":"Shape","options":[{"value":"","label":"Default"},{"value":"dotsRings","label":"Dots & Rings"},{"value":"basic","label":"Basic geo"},{"value":"squares","label":"Squares"},{"value":"stars","label":"Stars"},{"value":"hatch","label":"Hatch"},{"value":"mixed","label":"Mixed"}],"patches":{"dotsRings":{"asciiShapeCombo":["ringThin","ring","dotRing","circle"]},"basic":{"asciiShapeCombo":["diamond","triangle","square","circle"]},"squares":{"asciiShapeCombo":["squareRing","sqRoundRing","sqRound","sqDot"]},"stars":{"asciiShapeCombo":["star6","star5","star4","spark"]},"hatch":{"asciiShapeCombo":["grid4","hatch3","hatch2","hline"]},"mixed":{"asciiShapeCombo":["ring","diamond","star5","circle"]}}},{"type":"select","key":"asciiMixMode","numericValue":false,"label":"Mix","options":[{"value":"ramp","label":"Ramp (tone -> shape)"},{"value":"interleave","label":"Interleave"},{"value":"checker","label":"Checker"},{"value":"noise","label":"Noise scatter"},{"value":"stack","label":"Stack all"},{"value":"random","label":"Random"}]},{"type":"presetSelect","key":"_preset_charSet","label":"Preset","options":[{"value":"","label":"Default"},{"value":"standard","label":"Standard"},{"value":"classic","label":"Classic ASCII"},{"value":"ink","label":"Ink"},{"value":"minimal","label":"Minimal"},{"value":"blocks","label":"Blocks"},{"value":"bars","label":"Bars"},{"value":"quadrants","label":"Quadrants"},{"value":"braille","label":"Braille"},{"value":"numeric","label":"Numeric"},{"value":"binary","label":"Binary"},{"value":"hacker","label":"Hacker"},{"value":"alpha","label":"Alpha"},{"value":"dots","label":"Dots"},{"value":"geometric","label":"Geometric"},{"value":"math","label":"Math"},{"value":"katakana","label":"Katakana"}],"patches":{"standard":{"charSet":"@#S08Xx+=-;:. "},"classic":{"charSet":"@%#*+=-:. "},"ink":{"charSet":"@&$%#?*+~:. "},"minimal":{"charSet":"█▄▀ "},"blocks":{"charSet":"█▓▒░ "},"bars":{"charSet":"█▇▆▅▄▃▂▁ "},"quadrants":{"charSet":"█▛▙▟▜▚▞▘▝ "},"braille":{"charSet":"⣿⣷⣦⣤⣠⣄⡄⠆⠄⠂ "},"numeric":{"charSet":"8069453271. "},"binary":{"charSet":"10 "},"hacker":{"charSet":"@#10Xx*+-. "},"alpha":{"charSet":"WMBHAXKOQwvcr:. "},"dots":{"charSet":"●◕◑◔○∙·. "},"geometric":{"charSet":"█◆◼▲▼◇△▽·. "},"math":{"charSet":"#ΣΔΨΩ×÷+·. "},"katakana":{"charSet":"ﾊﾐﾋﾂｳｼﾅﾓﾆｻﾜｵﾘｱﾎﾃﾏｹﾒｰ･ "}}},{"type":"text","key":"charSet","label":"Chars"},{"type":"presetSelect","key":"_preset_asciiPalette","label":"Palette","options":[{"value":"","label":"Default"},{"value":"source","label":"Source image"},{"value":"acidPop","label":"Acid Pop"},{"value":"cmykShock","label":"CMYK Shock"},{"value":"yvesDots","label":"Yves Dots"},{"value":"candyDots","label":"Candy Dots"},{"value":"toxicGreen","label":"Toxic Green"},{"value":"purplePop","label":"Purple Pop"},{"value":"nightDots","label":"Night Dots"},{"value":"lemonade","label":"Lemonade"},{"value":"neonSunset","label":"Neon Sunset"},{"value":"cottonCandy","label":"Cotton Candy"},{"value":"laserGrid","label":"Laser Grid"},{"value":"vapor","label":"Vapor"},{"value":"heat","label":"Heat"},{"value":"mono","label":"Mono"},{"value":"blueprint","label":"Blueprint"},{"value":"extract","label":"Extract from image"}],"patches":{"source":{"asciiPalette":"source","asciiColorMode":"graded"},"acidPop":{"asciiPalette":"acidPop"},"cmykShock":{"asciiPalette":"cmykShock"},"yvesDots":{"asciiPalette":"yvesDots"},"candyDots":{"asciiPalette":"candyDots"},"toxicGreen":{"asciiPalette":"toxicGreen"},"purplePop":{"asciiPalette":"purplePop"},"nightDots":{"asciiPalette":"nightDots"},"lemonade":{"asciiPalette":"lemonade"},"neonSunset":{"asciiPalette":"neonSunset"},"cottonCandy":{"asciiPalette":"cottonCandy"},"laserGrid":{"asciiPalette":"laserGrid"},"vapor":{"asciiPalette":"vapor"},"heat":{"asciiPalette":"heat"},"mono":{"asciiPalette":"mono"},"blueprint":{"asciiPalette":"blueprint"},"extract":{"asciiPalette":"extract"}}},{"type":"slider","key":"asciiConfettiSeed","label":"Variation","min":0,"max":100,"step":1},{"type":"select","key":"blendMode","numericValue":false,"label":"Blend Mode","options":[{"value":"source-over","label":"Normal"},{"value":"overlay","label":"Overlay"},{"value":"color-dodge","label":"Color Dodge"},{"value":"screen","label":"Screen"},{"value":"lighter","label":"Lighter"}]},{"type":"slider","key":"charOpacity","label":"Opacity","min":0,"max":100,"step":1},{"type":"select","key":"bgMode","label":"Backdrop","options":[{"value":"blur","label":"Blurred Source"},{"value":"solid","label":"Solid Color"},{"value":"original","label":"Original Source"}]},{"type":"color","key":"bgSolidColor","label":"Backdrop Color"}]},{"id":"am_keycap","name":"Keycap ASCII","category":"ascii","mode":"keycap","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":0,"kcSize":30,"kcAspect":15,"kcGap":60,"kcRadius":22,"kcBorder":25,"kcGlyph":74,"kcFocus":50,"kcCutoff":26,"kcInvert":20,"kcScatter":20,"kcGrid":12,"kcChars":"classic","kcFont":"geistmono","kcColor":"tint","kcTint":"#4a9e96","kcBg":"#080d0f","kcAccent":0,"kcAccentA":"#f2ce4a","kcAccentB":"#ff7aa8","saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"kcSize","label":"Tile Size","min":0,"max":100,"step":1},{"type":"slider","key":"kcAspect","label":"Key Width","min":0,"max":100,"step":1},{"type":"slider","key":"kcGap","label":"Gap","min":0,"max":100,"step":1},{"type":"slider","key":"kcRadius","label":"Corner Radius","min":0,"max":100,"step":1},{"type":"slider","key":"kcBorder","label":"Border","min":0,"max":100,"step":1},{"type":"slider","key":"kcGlyph","label":"Character Size","min":0,"max":100,"step":1},{"type":"slider","key":"kcFocus","label":"Subject Focus","min":0,"max":100,"step":1},{"type":"slider","key":"kcCutoff","label":"Empty Below","min":0,"max":100,"step":1},{"type":"slider","key":"kcInvert","label":"Inverted Keys","min":0,"max":100,"step":1},{"type":"slider","key":"kcScatter","label":"Scatter","min":0,"max":100,"step":1},{"type":"slider","key":"kcGrid","label":"Grid Lines","min":0,"max":100,"step":1},{"type":"select","key":"kcChars","numericValue":false,"label":"Set","options":[{"value":"classic","label":"Classic"},{"value":"blocks","label":"Blocks"},{"value":"binary","label":"Binary"},{"value":"hex","label":"Hex"},{"value":"letters","label":"Letters"},{"value":"custom","label":"Custom"}]},{"type":"select","key":"kcFont","numericValue":false,"label":"Font","options":[{"value":"geistmono","label":"Geist Mono"},{"value":"geist","label":"Geist"},{"value":"pixel","label":"Geist Pixel"},{"value":"typewriter","label":"Typewriter"},{"value":"satoshi","label":"Satoshi"},{"value":"__upload","label":"Upload a font..."}]},{"type":"select","key":"kcColor","numericValue":false,"label":"Mode","options":[{"value":"tint","label":"Tint"},{"value":"source","label":"Photo colours"}]},{"type":"color","key":"kcTint","label":"Tint"},{"type":"color","key":"kcBg","label":"Ground"},{"type":"slider","key":"kcAccent","label":"Accent","min":0,"max":100,"step":1},{"type":"color","key":"kcAccentA","label":"Accent A"},{"type":"color","key":"kcAccentB","label":"Accent B"}]},{"id":"am_block_chars","name":"Block Chars","category":"ascii","mode":"block-chars","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"fontSize":11,"charOpacity":100,"bgMode":"blur","bgSolidColor":"#000000","saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"fontSize","label":"Block Size","min":3,"max":80,"step":1},{"type":"select","key":"blendMode","numericValue":false,"label":"Blend Mode","options":[{"value":"source-over","label":"Normal"},{"value":"overlay","label":"Overlay"},{"value":"color-dodge","label":"Color Dodge"},{"value":"screen","label":"Screen"},{"value":"lighter","label":"Lighter"}]},{"type":"slider","key":"charOpacity","label":"Char Opacity","min":0,"max":100,"step":1},{"type":"select","key":"bgMode","label":"Backdrop","options":[{"value":"blur","label":"Blurred Source"},{"value":"solid","label":"Solid Color"},{"value":"original","label":"Original Source"}]},{"type":"color","key":"bgSolidColor","label":"Backdrop Color"}]},{"id":"am_dots","name":"Dot Grid","category":"ascii","mode":"dots","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"fontSize":11,"charOpacity":100,"bgMode":"blur","bgSolidColor":"#000000","saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"fontSize","label":"Dot Size","min":3,"max":80,"step":1},{"type":"select","key":"blendMode","numericValue":false,"label":"Blend Mode","options":[{"value":"source-over","label":"Normal"},{"value":"overlay","label":"Overlay"},{"value":"color-dodge","label":"Color Dodge"},{"value":"screen","label":"Screen"},{"value":"lighter","label":"Lighter"}]},{"type":"slider","key":"charOpacity","label":"Char Opacity","min":0,"max":100,"step":1},{"type":"select","key":"bgMode","label":"Backdrop","options":[{"value":"blur","label":"Blurred Source"},{"value":"solid","label":"Solid Color"},{"value":"original","label":"Original Source"}]},{"type":"color","key":"bgSolidColor","label":"Backdrop Color"}]},{"id":"am_mixed","name":"Mixed Ramp","category":"ascii","mode":"mixed","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"fontSize":11,"charOpacity":100,"bgMode":"blur","bgSolidColor":"#000000","saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"fontSize","label":"Font Size","min":3,"max":80,"step":1},{"type":"select","key":"blendMode","numericValue":false,"label":"Blend Mode","options":[{"value":"source-over","label":"Normal"},{"value":"overlay","label":"Overlay"},{"value":"color-dodge","label":"Color Dodge"},{"value":"screen","label":"Screen"},{"value":"lighter","label":"Lighter"}]},{"type":"slider","key":"charOpacity","label":"Char Opacity","min":0,"max":100,"step":1},{"type":"select","key":"bgMode","label":"Backdrop","options":[{"value":"blur","label":"Blurred Source"},{"value":"solid","label":"Solid Color"},{"value":"original","label":"Original Source"}]},{"type":"color","key":"bgSolidColor","label":"Backdrop Color"}]},{"id":"am_braille","name":"Braille","category":"ascii","mode":"braille","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"fontSize":11,"charOpacity":100,"bgMode":"blur","bgSolidColor":"#000000","saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"fontSize","label":"Font Size","min":3,"max":80,"step":1},{"type":"select","key":"blendMode","numericValue":false,"label":"Blend Mode","options":[{"value":"source-over","label":"Normal"},{"value":"overlay","label":"Overlay"},{"value":"color-dodge","label":"Color Dodge"},{"value":"screen","label":"Screen"},{"value":"lighter","label":"Lighter"}]},{"type":"slider","key":"charOpacity","label":"Char Opacity","min":0,"max":100,"step":1},{"type":"select","key":"bgMode","label":"Backdrop","options":[{"value":"blur","label":"Blurred Source"},{"value":"solid","label":"Solid Color"},{"value":"original","label":"Original Source"}]},{"type":"color","key":"bgSolidColor","label":"Backdrop Color"}]},{"id":"am_pixel","name":"Pixel Art","category":"geometric","mode":"pixel","defaults":{"coverage":100,"blendMode":"color-dodge","brightness":0,"invert":false,"contrast":100,"fontSize":11,"charOpacity":100,"bgMode":"blur","bgSolidColor":"#000000","saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"fontSize","label":"Pixel Size","min":3,"max":80,"step":1},{"type":"select","key":"blendMode","numericValue":false,"label":"Blend Mode","options":[{"value":"source-over","label":"Normal"},{"value":"overlay","label":"Overlay"},{"value":"color-dodge","label":"Color Dodge"},{"value":"screen","label":"Screen"},{"value":"lighter","label":"Lighter"}]},{"type":"slider","key":"charOpacity","label":"Char Opacity","min":0,"max":100,"step":1},{"type":"select","key":"bgMode","label":"Backdrop","options":[{"value":"blur","label":"Blurred Source"},{"value":"solid","label":"Solid Color"},{"value":"original","label":"Original Source"}]},{"type":"color","key":"bgSolidColor","label":"Backdrop Color"}]},{"id":"am_mosaic","name":"Mosaic","category":"geometric","mode":"mosaic","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"mosaicShape":"square","fontSize":11,"charOpacity":100,"bgMode":"blur","bgSolidColor":"#000000","saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"select","key":"mosaicShape","numericValue":false,"label":"Tile Shape","options":[{"value":"square","label":"Square"},{"value":"wide","label":"Wide"},{"value":"tall","label":"Tall"}]},{"type":"slider","key":"fontSize","label":"Block Size","min":3,"max":80,"step":1},{"type":"select","key":"blendMode","numericValue":false,"label":"Blend Mode","options":[{"value":"source-over","label":"Normal"},{"value":"overlay","label":"Overlay"},{"value":"color-dodge","label":"Color Dodge"},{"value":"screen","label":"Screen"},{"value":"lighter","label":"Lighter"}]},{"type":"slider","key":"charOpacity","label":"Char Opacity","min":0,"max":100,"step":1},{"type":"select","key":"bgMode","label":"Backdrop","options":[{"value":"blur","label":"Blurred Source"},{"value":"solid","label":"Solid Color"},{"value":"original","label":"Original Source"}]},{"type":"color","key":"bgSolidColor","label":"Backdrop Color"}]},{"id":"am_hexmosaic","name":"Hex Mosaic","category":"geometric","mode":"hexmosaic","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"hexSize":16,"hexOrient":"pointy","hexGrout":0,"hexGroutColor":"black","saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"hexSize","label":"Size","min":4,"max":60,"step":1},{"type":"select","key":"hexOrient","numericValue":false,"label":"Orientation","options":[{"value":"pointy","label":"Pointy Top"},{"value":"flat","label":"Flat Top"}]},{"type":"slider","key":"hexGrout","label":"Grout","min":0,"max":100,"step":1},{"type":"select","key":"hexGroutColor","numericValue":false,"label":"Grout Color","options":[{"value":"black","label":"Black"},{"value":"white","label":"White"}]}]},{"id":"am_ledmatrix","name":"LED Matrix","category":"geometric","mode":"ledmatrix","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"ledType":"round","ledScale":8,"ledGlow":60,"ledBrightness":100,"ledColorMode":"solid","ledColor":"#ff7a18","ledBg":"#000000","saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"select","key":"ledType","numericValue":false,"label":"LED Type","options":[{"value":"round","label":"Round Dot"},{"value":"square","label":"Square SMD"},{"value":"stripe","label":"RGB Stripe"},{"value":"bulb","label":"Marquee Bulb"}]},{"type":"slider","key":"ledScale","label":"Scale","min":0,"max":100,"step":1},{"type":"slider","key":"ledGlow","label":"Glow","min":0,"max":100,"step":1},{"type":"slider","key":"ledBrightness","label":"Brightness","min":0,"max":200,"step":1},{"type":"select","key":"ledColorMode","numericValue":false,"label":"Color","options":[{"value":"solid","label":"Solid Color"},{"value":"source","label":"Detect from Source"}]},{"type":"color","key":"ledColor","label":"LED Color"},{"type":"color","key":"ledBg","label":"Background"}]},{"id":"am_dither","name":"Dither Studio","category":"print","mode":"dither","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"ditherAlgo":"floyd","ditherPalette":"mono","ditherChromaMode":"standard","ditherScale":2,"ditherStrength":100,"ditherContrast":110,"ditherThreshold":50,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"select","key":"ditherAlgo","numericValue":false,"label":"Algorithm","options":[{"value":"bayer2","label":"Bayer 2x2"},{"value":"bayer4","label":"Bayer 4x4"},{"value":"bayer8","label":"Bayer 8x8"},{"value":"bayer16","label":"Bayer 16x16"},{"value":"halftone","label":"Halftone (clustered dot)"},{"value":"radial","label":"Radial"},{"value":"linesH","label":"Horizontal Lines"},{"value":"linesV","label":"Vertical Lines"},{"value":"linesD","label":"Diagonal Lines"},{"value":"whiteNoise","label":"White Noise"},{"value":"blueNoise","label":"Blue Noise"},{"value":"floyd","label":"Floyd-Steinberg"},{"value":"atkinson","label":"Atkinson"},{"value":"stucki","label":"Stucki"},{"value":"sierraLite","label":"Sierra Lite"}]},{"type":"select","key":"ditherPalette","numericValue":false,"label":"Palette","options":[{"value":"mono","label":"Mono 1-bit"},{"value":"grey4","label":"Grey 2-bit (4 levels)"},{"value":"grey8","label":"Grey 3-bit (8 levels)"},{"value":"gameboy","label":"Game Boy"},{"value":"cga0","label":"CGA Palette 0"},{"value":"cga1","label":"CGA Palette 1"},{"value":"pico8","label":"Pico-8 (16)"},{"value":"c64","label":"C64-ish (16)"},{"value":"nes16","label":"NES-ish (16)"},{"value":"rgb3","label":"3-bit RGB (8)"},{"value":"cyberpunk","label":"Cyberpunk"},{"value":"pastel","label":"Pastel"},{"value":"riso","label":"Risograph"},{"value":"sepia","label":"Sepia"},{"value":"original","label":"Original colours (preserve)"},{"value":"custom","label":"Custom palette..."}]},{"type":"select","key":"ditherChromaMode","numericValue":false,"label":"Chroma","options":[{"value":"standard","label":"Standard"},{"value":"luminance","label":"Luminance only"},{"value":"perChannel","label":"Per-channel R/G/B"}]},{"type":"slider","key":"ditherScale","label":"Pixel Size","min":1,"max":12,"step":1},{"type":"slider","key":"ditherStrength","label":"Effect Strength","min":0,"max":100,"step":1},{"type":"slider","key":"ditherContrast","label":"Contrast","min":0,"max":200,"step":1},{"type":"slider","key":"ditherThreshold","label":"Threshold","min":0,"max":100,"step":1}]},{"id":"am_risograph","name":"Risograph","category":"print","mode":"risograph","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"fontSize":11,"risoLevels":6,"risoRegOffset":35,"risoAngle":0,"risoChroma":200,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"fontSize","label":"Cell Size","min":3,"max":80,"step":1},{"type":"slider","key":"risoLevels","label":"Levels","min":2,"max":8,"step":1},{"type":"slider","key":"risoRegOffset","label":"Registration","min":0,"max":100,"step":1},{"type":"slider","key":"risoAngle","label":"Screen Angle","min":0,"max":90,"step":1},{"type":"slider","key":"risoChroma","label":"Ink Separation","min":0,"max":300,"step":1}]},{"id":"am_comic","name":"Comic","category":"print","mode":"comic","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"cmLevels":5,"cmInk":90,"cmThreshold":45,"cmThickness":1,"cmSmooth":40,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"cmLevels","label":"Colors","min":2,"max":8,"step":1},{"type":"slider","key":"cmInk","label":"Ink","min":0,"max":100,"step":1},{"type":"slider","key":"cmThreshold","label":"Edge Threshold","min":0,"max":100,"step":1},{"type":"slider","key":"cmThickness","label":"Thickness","min":1,"max":3,"step":0.05},{"type":"slider","key":"cmSmooth","label":"Smooth","min":0,"max":100,"step":1}]},{"id":"am_sketch","name":"Sketch","category":"print","mode":"sketch","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"skScale":2,"skTau":100,"skPhi":60,"skThreshold":52,"skShading":54,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"skScale","label":"Line Scale","min":1,"max":10,"step":1},{"type":"slider","key":"skTau","label":"Ink","min":50,"max":100,"step":1},{"type":"slider","key":"skPhi","label":"Sharpness","min":1,"max":60,"step":1},{"type":"slider","key":"skThreshold","label":"Threshold","min":0,"max":100,"step":1},{"type":"slider","key":"skShading","label":"Shading","min":0,"max":100,"step":1}]},{"id":"am_engraving","name":"Engraving","category":"print","mode":"engraving","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"enSpacing":20,"enWave":71,"enRelief":32,"enContrast":30,"enColor":"ink","saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"enSpacing","label":"Spacing","min":3,"max":20,"step":1},{"type":"slider","key":"enWave","label":"Wave","min":0,"max":100,"step":1},{"type":"slider","key":"enRelief","label":"Relief","min":0,"max":100,"step":1},{"type":"slider","key":"enContrast","label":"Contrast","min":0,"max":100,"step":1},{"type":"select","key":"enColor","numericValue":false,"label":"Color","options":[{"value":"ink","label":"Ink"},{"value":"mono","label":"Mono"},{"value":"blueprint","label":"Blueprint"},{"value":"currency","label":"Currency"}]}]},{"id":"am_warhol","name":"Warhol","category":"print","mode":"warhol","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"whGrid":3,"whLevels":4,"whContrast":43,"whGap":13,"whPalette":"pop","saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"whGrid","label":"Grid","min":2,"max":6,"step":1},{"type":"slider","key":"whLevels","label":"Levels","min":2,"max":5,"step":0.05},{"type":"slider","key":"whContrast","label":"Contrast","min":0,"max":100,"step":1},{"type":"slider","key":"whGap","label":"Gap","min":0,"max":100,"step":1},{"type":"select","key":"whPalette","numericValue":false,"label":"Palette","options":[{"value":"pop","label":"Pop"},{"value":"neon","label":"Neon"},{"value":"acid","label":"Acid"},{"value":"warm","label":"Warm"}]}]},{"id":"am_blueprint","name":"Blueprint","category":"print","mode":"blueprint","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"blueprintTheme":"cyanotype","blueprintSensitivity":57,"blueprintThickness":0,"blueprintSpeckle":55,"blueprintGrid":49,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"select","key":"blueprintTheme","numericValue":false,"label":"Theme","options":[{"value":"cyanotype","label":"Cyanotype"},{"value":"draft","label":"Draft Paper"},{"value":"dark","label":"Dark Mode"},{"value":"light","label":"Light Mode"}]},{"type":"slider","key":"blueprintSensitivity","label":"Edge Detail","min":0,"max":100,"step":1},{"type":"slider","key":"blueprintThickness","label":"Line Weight","min":0,"max":100,"step":1},{"type":"slider","key":"blueprintSpeckle","label":"Paper Grain","min":0,"max":100,"step":1},{"type":"slider","key":"blueprintGrid","label":"Grid Lines","min":0,"max":100,"step":1}]},{"id":"am_halftone","name":"Print Halftone","category":"print","mode":"halftone","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"fontSize":14,"htAngle":15,"htContrast":50,"htSpread":0,"htSharpness":70,"htColorMode":"mono","htInk":"#141414","htPaper":"#f4f1e8","saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"fontSize","label":"Dot Pitch","min":3,"max":80,"step":1},{"type":"slider","key":"htAngle","label":"Screen Angle","min":0,"max":90,"step":1},{"type":"slider","key":"htContrast","label":"Contrast","min":0,"max":100,"step":1},{"type":"slider","key":"htSpread","label":"Dot Gain","min":0,"max":100,"step":1},{"type":"slider","key":"htSharpness","label":"Sharpness","min":0,"max":100,"step":1},{"type":"select","key":"htColorMode","numericValue":false,"label":"Color","options":[{"value":"mono","label":"Mono (ink on paper)"},{"value":"color","label":"Color (from source)"}]},{"type":"color","key":"htInk","label":"Dots"},{"type":"color","key":"htPaper","label":"Paper"}]},{"id":"am_ukiyoe","name":"Woodblock","category":"print","mode":"ukiyoe","defaults":{"coverage":100,"blendMode":"source-over","brightness":64,"invert":false,"contrast":100,"ukPalette":"sunsetMountain","ukInkStrength":60,"ukEdgeThickness":45,"ukGradient":55,"ukPaperGrain":20,"ukHalftone":35,"ukInkBleed":40,"ukPrintOffset":30,"ukTextureScale":31,"ukColorSteps":6,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"select","key":"ukPalette","label":"Palette","options":[{"value":"sunsetMountain","label":"Sunset Mountain"},{"value":"ukiyoBlue","label":"Ukiyo Blue"},{"value":"sakura","label":"Sakura"},{"value":"nightPrint","label":"Night Print"}]},{"type":"slider","key":"ukInkStrength","label":"Outline Strength","min":0,"max":100,"step":1},{"type":"slider","key":"ukEdgeThickness","label":"Outline Thickness","min":0,"max":100,"step":1},{"type":"slider","key":"ukGradient","label":"Sky Fade","min":0,"max":100,"step":1},{"type":"slider","key":"ukPaperGrain","label":"Paper Grain","min":0,"max":100,"step":1},{"type":"slider","key":"ukHalftone","label":"Shadow Dots","min":0,"max":100,"step":1},{"type":"slider","key":"ukInkBleed","label":"Ink Bleed","min":0,"max":100,"step":1},{"type":"slider","key":"ukPrintOffset","label":"Misprint","min":0,"max":100,"step":1},{"type":"slider","key":"ukTextureScale","label":"Grain Size","min":0,"max":100,"step":1},{"type":"slider","key":"ukColorSteps","label":"Color Steps","min":2,"max":12,"step":1}]},{"id":"am_posterize","name":"Posterize","category":"print","mode":"posterize","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"posterizeLevels":6,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"posterizeLevels","label":"Levels","min":2,"max":16,"step":1}]},{"id":"am_mezzotint","name":"Mezzotint","category":"print","mode":"mezzotint","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"mezzoType":"lines","mezzoDensity":40,"mezzoContrast":80,"mezzoColor":"source","saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"select","key":"mezzoType","numericValue":false,"label":"Type","options":[{"value":"grain","label":"Grain"},{"value":"dots","label":"Fine Dots"},{"value":"coarse","label":"Coarse Dots"},{"value":"lines","label":"Lines"},{"value":"strokes","label":"Strokes"}]},{"type":"slider","key":"mezzoDensity","label":"Density","min":0,"max":100,"step":1},{"type":"slider","key":"mezzoContrast","label":"Contrast","min":0,"max":100,"step":1},{"type":"select","key":"mezzoColor","numericValue":false,"label":"Colour","options":[{"value":"mono","label":"Mono"},{"value":"saturated","label":"Saturated"},{"value":"source","label":"Source"}]}]},{"id":"am_pointillize","name":"Pointillize","category":"print","mode":"pointillize","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"pointCell":15,"pointFill":83,"pointJitter":60,"pointShape":"circle","pointBg":"black","saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"pointCell","label":"Dot Size","min":3,"max":80,"step":1},{"type":"slider","key":"pointFill","label":"Fill","min":10,"max":100,"step":1},{"type":"slider","key":"pointJitter","label":"Jitter","min":0,"max":100,"step":1},{"type":"select","key":"pointShape","numericValue":false,"label":"Shape","options":[{"value":"circle","label":"Circle"},{"value":"square","label":"Square"}]},{"type":"select","key":"pointBg","numericValue":false,"label":"Background","options":[{"value":"white","label":"White"},{"value":"black","label":"Black"},{"value":"cream","label":"Cream"},{"value":"charcoal","label":"Charcoal"}]}]},{"id":"am_crosshatch","name":"Etched Hatch","category":"print","mode":"crosshatch","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"hatchScale":3,"hatchWeight":1,"hatchDarkness":50,"hatchAngle":0,"_preset_hatchInk":"","hatchInk":"#172044","hatchPaper":"#f2efe7","saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"hatchScale","label":"Scale","min":0,"max":100,"step":1},{"type":"slider","key":"hatchWeight","label":"Line Weight","min":0.5,"max":3,"step":0.1},{"type":"slider","key":"hatchDarkness","label":"Darkness","min":0,"max":100,"step":1},{"type":"slider","key":"hatchAngle","label":"Angle","min":-90,"max":90,"step":1},{"type":"presetSelect","key":"_preset_hatchInk","label":"Palette","options":[{"value":"","label":"Default"},{"value":"drafting","label":"Drafting Navy"},{"value":"graphite","label":"Graphite"},{"value":"sepia","label":"Sepia"},{"value":"oxblood","label":"Oxblood"},{"value":"newsprint","label":"Newsprint"},{"value":"chalk","label":"Chalkboard"},{"value":"blueline","label":"Blue Line"}],"patches":{"drafting":{"hatchInk":"#172044","hatchPaper":"#f2efe7"},"graphite":{"hatchInk":"#2b2b2b","hatchPaper":"#ffffff"},"sepia":{"hatchInk":"#5a3a22","hatchPaper":"#e6e2d6"},"oxblood":{"hatchInk":"#7a1f2b","hatchPaper":"#d8c8a8"},"newsprint":{"hatchInk":"#111111","hatchPaper":"#d9d6cc"},"chalk":{"hatchInk":"#e8e4d8","hatchPaper":"#1a1a1e"},"blueline":{"hatchInk":"#2f6fd0","hatchPaper":"#f4f7ff"}}},{"type":"color","key":"hatchInk","label":"Ink Color"},{"type":"color","key":"hatchPaper","label":"Paper Color"}]},{"id":"am_halftonecmyk","name":"CMYK Drops","category":"print","mode":"halftonecmyk","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"hcType":"ink","hcSize":0.88,"hcGridNoise":0.5,"hcSoftness":0,"hcContrast":1.15,"hcGainC":1,"hcGainM":0.44,"hcGainY":-1,"hcGainK":0,"hcFloodC":0.15,"hcGrainMixer":0.05,"hcGrainSize":0.01,"hcGrainOverlay":0.25,"hcColorBack":"#eeefd7","hcC":"#00b2ff","hcM":"#fc4f4f","hcY":"#ffd900","hcK":"#231f20","hcMinDot":0,"hcFloodM":0,"hcFloodY":0,"hcFloodK":0,"hcScale":1,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"hcSize","label":"Size","min":0,"max":1,"step":0.01},{"type":"slider","key":"hcGridNoise","label":"Grid Noise","min":0,"max":1,"step":0.01},{"type":"slider","key":"hcContrast","label":"Contrast","min":0,"max":2,"step":0.01},{"type":"slider","key":"hcSoftness","label":"Softness","min":0,"max":1,"step":0.01},{"type":"slider","key":"hcMinDot","label":"Min Dot","min":0,"max":1,"step":0.01},{"type":"slider","key":"hcGainC","label":"Gain C","min":-1,"max":1,"step":0.01},{"type":"slider","key":"hcGainM","label":"Gain M","min":-1,"max":1,"step":0.01},{"type":"slider","key":"hcGainY","label":"Gain Y","min":-1,"max":1,"step":0.01},{"type":"slider","key":"hcGainK","label":"Gain K","min":-1,"max":1,"step":0.01},{"type":"slider","key":"hcFloodC","label":"Flood C","min":-1,"max":1,"step":0.01},{"type":"slider","key":"hcFloodM","label":"Flood M","min":-1,"max":1,"step":0.01},{"type":"slider","key":"hcFloodY","label":"Flood Y","min":-1,"max":1,"step":0.01},{"type":"slider","key":"hcFloodK","label":"Flood K","min":-1,"max":1,"step":0.01},{"type":"slider","key":"hcGrainMixer","label":"Grain Mix","min":0,"max":1,"step":0.01},{"type":"slider","key":"hcGrainSize","label":"Grain Size","min":0,"max":1,"step":0.01},{"type":"slider","key":"hcGrainOverlay","label":"Grain Overlay","min":0,"max":1,"step":0.01},{"type":"slider","key":"hcScale","label":"Zoom","min":0.1,"max":4,"step":0.01}]},{"id":"am_cyanotype","name":"Cyanotype","category":"print","mode":"cyanotype","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":0,"sfx_cyanotype_exposure":1,"sfx_cyanotype_blue":0.65,"sfx_cyanotype_age":0.5,"sfx_cyanotype_paper":0.3,"sfx_cyanotype_bleed":0.25,"sfx_cyanotype_brush":0,"sfx_cyanotype_rinse":0,"sfx_cyanotype_blendmode":0,"sfx_cyanotype_seed":0,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"sfx_cyanotype_exposure","label":"Sun Time","min":0.2,"max":2,"step":0.01},{"type":"slider","key":"sfx_cyanotype_blue","label":"Prussian Depth","min":0,"max":1,"step":0.01},{"type":"slider","key":"sfx_cyanotype_age","label":"Yellowing","min":0,"max":1,"step":0.01},{"type":"slider","key":"sfx_cyanotype_paper","label":"Paper Tooth","min":0,"max":1,"step":0.01},{"type":"slider","key":"sfx_cyanotype_bleed","label":"Wick","min":0,"max":1,"step":0.01},{"type":"slider","key":"sfx_cyanotype_brush","label":"Ragged Coat","min":0,"max":1,"step":0.01},{"type":"slider","key":"sfx_cyanotype_rinse","label":"Rinse Streaks","min":0,"max":1,"step":0.01},{"type":"select","key":"sfx_cyanotype_blendmode","label":"Blend Mode","numericValue":true,"options":[{"value":"0","label":"Normal"},{"value":"1","label":"Multiply"},{"value":"2","label":"Screen"},{"value":"3","label":"Overlay"},{"value":"4","label":"Soft Light"},{"value":"5","label":"Hard Light"},{"value":"6","label":"Color Dodge"},{"value":"7","label":"Color Burn"},{"value":"8","label":"Darken"},{"value":"9","label":"Lighten"},{"value":"10","label":"Difference"},{"value":"11","label":"Exclusion"},{"value":"12","label":"Luminosity"},{"value":"13","label":"Color"}]},{"type":"slider","key":"sfx_cyanotype_seed","label":"Seed","min":0,"max":999,"step":1}]},{"id":"am_hexhalftone","name":"Honeycomb Screen","category":"print","mode":"hexhalftone","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":0,"sfx_hexhalftone_size":13,"sfx_hexhalftone_angle":0,"sfx_hexhalftone_color":0,"sfx_hexhalftone_paper":0.45,"sfx_hexhalftone_shape":0,"sfx_hexhalftone_blendmode":0,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"sfx_hexhalftone_size","label":"Dot Size","min":3,"max":40,"step":0.5},{"type":"slider","key":"sfx_hexhalftone_angle","label":"Screen Angle","min":0,"max":60,"step":1},{"type":"slider","key":"sfx_hexhalftone_color","label":"Photo Colour Ink","min":0,"max":1,"step":0.01},{"type":"slider","key":"sfx_hexhalftone_paper","label":"Paper Tone","min":0,"max":1,"step":0.01},{"type":"slider","key":"sfx_hexhalftone_shape","label":"Dot Shape","min":0,"max":1,"step":0.01},{"type":"select","key":"sfx_hexhalftone_blendmode","label":"Blend Mode","numericValue":true,"options":[{"value":"0","label":"Normal"},{"value":"1","label":"Multiply"},{"value":"2","label":"Screen"},{"value":"3","label":"Overlay"},{"value":"4","label":"Soft Light"},{"value":"5","label":"Hard Light"},{"value":"6","label":"Color Dodge"},{"value":"7","label":"Color Burn"},{"value":"8","label":"Darken"},{"value":"9","label":"Lighten"},{"value":"10","label":"Difference"},{"value":"11","label":"Exclusion"},{"value":"12","label":"Luminosity"},{"value":"13","label":"Color"}]}]},{"id":"am_paperstock","name":"Crumpled Print","category":"print","mode":"paperstock","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":0,"sfx_paperstock_intensity":0.8,"sfx_paperstock_crumple":0.95,"sfx_paperstock_crumple_scale":5,"sfx_paperstock_flatness":7,"sfx_paperstock_displace":0.0016,"sfx_paperstock_fiber":0.44,"sfx_paperstock_fiber_scale":1.7,"sfx_paperstock_light_angle":0.18,"sfx_paperstock_light_elev":0.52,"sfx_paperstock_tear":0,"sfx_paperstock_blendmode":0,"sfx_paperstock_seed":0,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"sfx_paperstock_intensity","label":"Paper Strength","min":0,"max":1,"step":0.01},{"type":"slider","key":"sfx_paperstock_crumple","label":"Crush","min":0,"max":2,"step":0.01},{"type":"slider","key":"sfx_paperstock_crumple_scale","label":"Crease Size","min":1,"max":10,"step":0.1},{"type":"slider","key":"sfx_paperstock_flatness","label":"Smoothing","min":1,"max":60,"step":0.1},{"type":"slider","key":"sfx_paperstock_displace","label":"Warp","min":0,"max":0.08,"step":0.0001},{"type":"slider","key":"sfx_paperstock_fiber","label":"Pulp Fibres","min":0,"max":1,"step":0.01},{"type":"slider","key":"sfx_paperstock_fiber_scale","label":"Fibre Length","min":0.5,"max":4,"step":0.01},{"type":"slider","key":"sfx_paperstock_light_angle","label":"Lamp Angle","min":0,"max":1,"step":0.01},{"type":"slider","key":"sfx_paperstock_light_elev","label":"Lamp Height","min":0,"max":1,"step":0.01},{"type":"slider","key":"sfx_paperstock_tear","label":"Torn Edge","min":0,"max":1,"step":0.01},{"type":"select","key":"sfx_paperstock_blendmode","label":"Blend Mode","numericValue":true,"options":[{"value":"0","label":"Normal"},{"value":"1","label":"Multiply"},{"value":"2","label":"Screen"},{"value":"3","label":"Overlay"},{"value":"4","label":"Soft Light"},{"value":"5","label":"Hard Light"},{"value":"6","label":"Color Dodge"},{"value":"7","label":"Color Burn"},{"value":"8","label":"Darken"},{"value":"9","label":"Lighten"},{"value":"10","label":"Difference"},{"value":"11","label":"Exclusion"},{"value":"12","label":"Luminosity"},{"value":"13","label":"Color"}]},{"type":"slider","key":"sfx_paperstock_seed","label":"Seed","min":0,"max":999,"step":1}]},{"id":"am_retrostitch","name":"Retro Stitch","category":"print","mode":"retrostitch","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"stitchWeave":55,"stitchScreen":45,"stitchRegister":35,"stitchInk":60,"stitchFade":45,"stitchGrain":40,"stitchVignette":45,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"stitchWeave","label":"Thread Depth","min":0,"max":100,"step":1},{"type":"slider","key":"stitchScreen","label":"Dot Size","min":0,"max":100,"step":1},{"type":"slider","key":"stitchRegister","label":"Misprint","min":0,"max":100,"step":1},{"type":"slider","key":"stitchInk","label":"Ink Density","min":0,"max":100,"step":1},{"type":"slider","key":"stitchFade","label":"Vintage Fade","min":0,"max":100,"step":1},{"type":"slider","key":"stitchGrain","label":"Grain","min":0,"max":100,"step":1},{"type":"slider","key":"stitchVignette","label":"Edge Fade","min":0,"max":100,"step":1}]},{"id":"am_cutout","name":"Cutout","category":"print","mode":"cutout","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"coThreshold":45,"coBlur":40,"coOutline":30,"coFeather":20,"coInvertMask":false,"coColor":"#ffffff","coBg":"#111318","saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"coThreshold","label":"Isolate","min":0,"max":100,"step":1},{"type":"slider","key":"coBlur","label":"Blur","min":0,"max":100,"step":1},{"type":"slider","key":"coOutline","label":"Outline","min":0,"max":100,"step":1},{"type":"slider","key":"coFeather","label":"Feather","min":0,"max":100,"step":1},{"type":"checkbox","key":"coInvertMask","label":"Invert Mask"},{"type":"color","key":"coColor","label":"Outline Color"},{"type":"color","key":"coBg","label":"Background"}]},{"id":"am_cross","name":"Cross","category":"geometric","mode":"cross","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"fontSize":11,"charOpacity":100,"bgMode":"blur","bgSolidColor":"#000000","saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"fontSize","label":"Font Size","min":3,"max":80,"step":1},{"type":"select","key":"blendMode","numericValue":false,"label":"Blend Mode","options":[{"value":"source-over","label":"Normal"},{"value":"overlay","label":"Overlay"},{"value":"color-dodge","label":"Color Dodge"},{"value":"screen","label":"Screen"},{"value":"lighter","label":"Lighter"}]},{"type":"slider","key":"charOpacity","label":"Char Opacity","min":0,"max":100,"step":1},{"type":"select","key":"bgMode","label":"Backdrop","options":[{"value":"blur","label":"Blurred Source"},{"value":"solid","label":"Solid Color"},{"value":"original","label":"Original Source"}]},{"type":"color","key":"bgSolidColor","label":"Backdrop Color"}]},{"id":"am_diamond","name":"Diamond","category":"geometric","mode":"diamond","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"fontSize":11,"charOpacity":100,"bgMode":"blur","bgSolidColor":"#000000","saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"fontSize","label":"Font Size","min":3,"max":80,"step":1},{"type":"select","key":"blendMode","numericValue":false,"label":"Blend Mode","options":[{"value":"source-over","label":"Normal"},{"value":"overlay","label":"Overlay"},{"value":"color-dodge","label":"Color Dodge"},{"value":"screen","label":"Screen"},{"value":"lighter","label":"Lighter"}]},{"type":"slider","key":"charOpacity","label":"Char Opacity","min":0,"max":100,"step":1},{"type":"select","key":"bgMode","label":"Backdrop","options":[{"value":"blur","label":"Blurred Source"},{"value":"solid","label":"Solid Color"},{"value":"original","label":"Original Source"}]},{"type":"color","key":"bgSolidColor","label":"Backdrop Color"}]},{"id":"am_lines","name":"Lines","category":"geometric","mode":"lines","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"fontSize":11,"charOpacity":100,"bgMode":"blur","bgSolidColor":"#000000","saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"fontSize","label":"Font Size","min":3,"max":80,"step":1},{"type":"select","key":"blendMode","numericValue":false,"label":"Blend Mode","options":[{"value":"source-over","label":"Normal"},{"value":"overlay","label":"Overlay"},{"value":"color-dodge","label":"Color Dodge"},{"value":"screen","label":"Screen"},{"value":"lighter","label":"Lighter"}]},{"type":"slider","key":"charOpacity","label":"Char Opacity","min":0,"max":100,"step":1},{"type":"select","key":"bgMode","label":"Backdrop","options":[{"value":"blur","label":"Blurred Source"},{"value":"solid","label":"Solid Color"},{"value":"original","label":"Original Source"}]},{"type":"color","key":"bgSolidColor","label":"Backdrop Color"}]},{"id":"am_diagonal","name":"Diagonal","category":"geometric","mode":"diagonal","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"fontSize":11,"charOpacity":100,"bgMode":"blur","bgSolidColor":"#000000","saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"fontSize","label":"Font Size","min":3,"max":80,"step":1},{"type":"select","key":"blendMode","numericValue":false,"label":"Blend Mode","options":[{"value":"source-over","label":"Normal"},{"value":"overlay","label":"Overlay"},{"value":"color-dodge","label":"Color Dodge"},{"value":"screen","label":"Screen"},{"value":"lighter","label":"Lighter"}]},{"type":"slider","key":"charOpacity","label":"Char Opacity","min":0,"max":100,"step":1},{"type":"select","key":"bgMode","label":"Backdrop","options":[{"value":"blur","label":"Blurred Source"},{"value":"solid","label":"Solid Color"},{"value":"original","label":"Original Source"}]},{"type":"color","key":"bgSolidColor","label":"Backdrop Color"}]},{"id":"am_specimen","name":"Specimen","category":"geometric","mode":"specimen","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"specimenBoxColor":"#b4dc64","specimenSwatchCount":100,"specimenSeed":0,"specimenBoxSize":133,"specimenBoxWeight":400,"specimenRadius":24,"specimenBlur":0,"specimenOverlay":"coords","specimenLabelSize":100,"specimenConnectors":35,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"color","key":"specimenBoxColor","label":"Ink"},{"type":"slider","key":"specimenSwatchCount","label":"Box Count","min":0,"max":100,"step":1},{"type":"slider","key":"specimenSeed","label":"Seed","min":0,"max":100,"step":1},{"type":"slider","key":"specimenBoxSize","label":"Box Size","min":20,"max":200,"step":1},{"type":"slider","key":"specimenBoxWeight","label":"Box Weight","min":10,"max":400,"step":5},{"type":"slider","key":"specimenRadius","label":"Radius","min":0,"max":100,"step":1},{"type":"slider","key":"specimenBlur","label":"Backdrop Blur","min":0,"max":60,"step":1},{"type":"select","key":"specimenOverlay","numericValue":false,"label":"Annotations","options":[{"value":"coords","label":"Coordinates"},{"value":"none","label":"None"}]},{"type":"slider","key":"specimenLabelSize","label":"Coord Size","min":40,"max":250,"step":5},{"type":"slider","key":"specimenConnectors","label":"Connectors","min":0,"max":100,"step":1}]},{"id":"am_lowpoly","name":"Low Poly","category":"geometric","mode":"lowpoly","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"lpDensity":1640,"lpEdgeBias":100,"lpStroke":8,"lpSeed":0,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"lpDensity","label":"Density","min":120,"max":3000,"step":20},{"type":"slider","key":"lpEdgeBias","label":"Edge Bias","min":0,"max":100,"step":1},{"type":"slider","key":"lpStroke","label":"Stroke","min":0,"max":100,"step":1},{"type":"slider","key":"lpSeed","label":"Seed","min":0,"max":100,"step":1}]},{"id":"am_droste","name":"Droste","category":"geometric","mode":"droste","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"drZoom":3,"drTwist":20,"drSpin":0,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"drZoom","label":"Zoom","min":2,"max":8,"step":0.1},{"type":"slider","key":"drTwist","label":"Twist","min":-100,"max":100,"step":1},{"type":"slider","key":"drSpin","label":"Spin","min":0,"max":360,"step":1}]},{"id":"am_truchet","name":"Truchet","category":"geometric","mode":"truchet","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"trTile":0,"trStyle":"arcs","trWeight":30,"trTone":0,"trColor":"source","saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"trTile","label":"Tile Size","min":0,"max":100,"step":1},{"type":"select","key":"trStyle","numericValue":false,"label":"Style","options":[{"value":"arcs","label":"Arcs"},{"value":"diagonal","label":"Diagonal"},{"value":"triangle","label":"Triangle"}]},{"type":"slider","key":"trWeight","label":"Weight","min":2,"max":100,"step":1},{"type":"slider","key":"trTone","label":"Tone","min":0,"max":100,"step":1},{"type":"select","key":"trColor","numericValue":false,"label":"Color","options":[{"value":"mono","label":"Mono"},{"value":"ink","label":"Ink"},{"value":"source","label":"Source"}]}]},{"id":"am_isoextrude","name":"Iso Extrude","category":"geometric","mode":"isoextrude","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"ceCell":55,"ceHeight":55,"ceGap":12,"ceLight":55,"ceColor":"source","ceProject":"iso","ceRotate":45,"cePitch":32,"ceZoom":100,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"ceCell","label":"Cell","min":0,"max":100,"step":1},{"type":"slider","key":"ceHeight","label":"Height","min":0,"max":100,"step":1},{"type":"slider","key":"ceGap","label":"Gap","min":0,"max":100,"step":1},{"type":"slider","key":"ceLight","label":"Light","min":0,"max":100,"step":1},{"type":"select","key":"ceColor","numericValue":false,"label":"Color","options":[{"value":"source","label":"Source"},{"value":"mono","label":"Mono"},{"value":"heat","label":"Heat"}]},{"type":"select","key":"ceProject","numericValue":false,"label":"Projection","options":[{"value":"iso","label":"Isometric"},{"value":"persp","label":"Perspective"}]},{"type":"slider","key":"ceRotate","label":"Rotate","min":0,"max":360,"step":1},{"type":"slider","key":"cePitch","label":"Tilt","min":6,"max":89,"step":1},{"type":"slider","key":"ceZoom","label":"Zoom","min":35,"max":300,"step":1}]},{"id":"am_flowfield","name":"Flow Field","category":"geometric","mode":"flowfield","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"ffDensity":2200,"ffLength":46,"ffWeight":100,"ffSwirl":0,"ffColor":"source","saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"ffDensity","label":"Density","min":200,"max":6000,"step":50},{"type":"slider","key":"ffLength","label":"Length","min":4,"max":120,"step":1},{"type":"slider","key":"ffWeight","label":"Weight","min":0,"max":100,"step":1},{"type":"slider","key":"ffSwirl","label":"Swirl","min":0,"max":100,"step":1},{"type":"select","key":"ffColor","numericValue":false,"label":"Color","options":[{"value":"source","label":"Source"},{"value":"mono","label":"Mono"},{"value":"ink","label":"Ink"}]}]},{"id":"am_lattice","name":"Lattice","category":"geometric","mode":"lattice","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"latticeResolution":69,"latticeThreshold":60,"latticeNodeSize":20,"latticeWireThickness":15,"latticeWireOpacity":70,"latticeConnections":"both","latticeBloom":50,"latticeDimming":40,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"latticeResolution","label":"Grid Size","min":0,"max":100,"step":1},{"type":"slider","key":"latticeThreshold","label":"Brightness Cutoff","min":0,"max":100,"step":1},{"type":"slider","key":"latticeNodeSize","label":"Node Size","min":0,"max":100,"step":1},{"type":"slider","key":"latticeWireThickness","label":"Line Thickness","min":0,"max":100,"step":1},{"type":"slider","key":"latticeWireOpacity","label":"Line Opacity","min":0,"max":100,"step":1},{"type":"select","key":"latticeConnections","numericValue":false,"label":"Connections","options":[{"value":"both","label":"Both"},{"value":"ortho","label":"Orthogonal"},{"value":"diag","label":"Diagonal"}]},{"type":"slider","key":"latticeBloom","label":"Glow","min":0,"max":100,"step":1},{"type":"slider","key":"latticeDimming","label":"Background Dim","min":0,"max":100,"step":1}]},{"id":"am_topography","name":"Topography","category":"geometric","mode":"topography","defaults":{"coverage":100,"blendMode":"source-over","brightness":23,"invert":false,"contrast":100,"topographyTheme":"gold","topographyElevation":15,"topographyFlow":0,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"select","key":"topographyTheme","numericValue":false,"label":"Theme","options":[{"value":"gold","label":"Gold Foil"},{"value":"cyberpunk","label":"Cyberpunk"},{"value":"topsecret","label":"Top Secret"},{"value":"monochrome","label":"Monochrome"},{"value":"relief","label":"Etched Relief"},{"value":"custom","label":"Custom Color"}]},{"type":"slider","key":"topographyElevation","label":"Height","min":0,"max":100,"step":1},{"type":"slider","key":"topographyFlow","label":"Wobble","min":0,"max":100,"step":1}]},{"id":"am_forms","name":"Forms","category":"geometric","mode":"forms","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"formShape":"flower","fontSize":11,"formScale":100,"formPower":60,"formJitter":0,"formRays":6,"formOriginX":50,"formOriginY":50,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"select","key":"formShape","label":"Form Shape","options":[{"value":"flower","label":"Flower"},{"value":"soft","label":"Soft"},{"value":"dot","label":"Dot"},{"value":"ring","label":"Ring"},{"value":"triangle","label":"Triangle"},{"value":"hourglass","label":"Hourglass"},{"value":"heart","label":"Heart"}]},{"type":"slider","key":"fontSize","label":"Form Spacing","min":3,"max":80,"step":1},{"type":"slider","key":"formScale","label":"Form Size","min":10,"max":200,"step":1},{"type":"slider","key":"formPower","label":"Tone Range","min":0,"max":100,"step":1},{"type":"slider","key":"formJitter","label":"Size Variation","min":0,"max":100,"step":1},{"type":"slider","key":"formRays","label":"Petals","min":2,"max":16,"step":1},{"type":"slider","key":"formOriginX","label":"Origin X","min":0,"max":100,"step":1},{"type":"slider","key":"formOriginY","label":"Origin Y","min":0,"max":100,"step":1}]},{"id":"am_schematic","name":"Schematic","category":"geometric","mode":"schematic","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"fontSize":11,"schematicColorMode":"source","_preset_schematicColor":"","bgMode":"blur","bgSolidColor":"#000000","saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"fontSize","label":"Cell Size","min":3,"max":80,"step":1},{"type":"select","key":"schematicColorMode","numericValue":false,"label":"Dot Color","options":[{"value":"source","label":"From Source"},{"value":"custom","label":"Custom"}]},{"type":"presetSelect","key":"_preset_schematicColor","label":"Palette","options":[{"value":"","label":"Default"},{"value":"blueprint","label":"Blueprint Cyan"},{"value":"amber","label":"Amber CRT"},{"value":"phosphor","label":"Green Phosphor"},{"value":"magenta","label":"Magenta"},{"value":"white","label":"White"}],"patches":{"blueprint":{"schematicColor":"#7fd4ff"},"amber":{"schematicColor":"#ffb03a"},"phosphor":{"schematicColor":"#5cff9d"},"magenta":{"schematicColor":"#ff5ce1"},"white":{"schematicColor":"#ffffff"}}},{"type":"select","key":"bgMode","label":"Backdrop","options":[{"value":"blur","label":"Blurred Source"},{"value":"solid","label":"Solid Color"},{"value":"original","label":"Original Source"}]},{"type":"color","key":"bgSolidColor","label":"Backdrop Color"}]},{"id":"am_neongrid","name":"Neon Grid","category":"geometric","mode":"neongrid","defaults":{"coverage":100,"blendMode":"source-over","brightness":20,"invert":false,"contrast":100,"gridScale":0,"gridGlow":60,"gridConfine":65,"gridWarp":35,"_preset_gridColor":"","gridColor":"#69ffeb","saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"gridScale","label":"Scale","min":0,"max":100,"step":1},{"type":"slider","key":"gridGlow","label":"Glow","min":0,"max":100,"step":1},{"type":"slider","key":"gridConfine","label":"Confine","min":0,"max":100,"step":1},{"type":"slider","key":"gridWarp","label":"Warp","min":0,"max":100,"step":1},{"type":"presetSelect","key":"_preset_gridColor","label":"Palette","options":[{"value":"","label":"Default"},{"value":"cyan","label":"Cyan Tube"},{"value":"magenta","label":"Hot Magenta"},{"value":"acid","label":"Acid Green"},{"value":"amber","label":"Amber"},{"value":"violet","label":"Violet"},{"value":"ice","label":"Ice Blue"},{"value":"white","label":"White Hot"}],"patches":{"cyan":{"gridColor":"#69ffeb"},"magenta":{"gridColor":"#ff4fd8"},"acid":{"gridColor":"#a6ff4f"},"amber":{"gridColor":"#ffb03a"},"violet":{"gridColor":"#8a6bff"},"ice":{"gridColor":"#7fd4ff"},"white":{"gridColor":"#ffffff"}}},{"type":"color","key":"gridColor","label":"Grid Color"}]},{"id":"am_shapes","name":"Shape Grid","category":"geometric","mode":"shapes","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"fontSize":11,"shapesHSpacing":100,"shapesVSpacing":100,"shapesJitter":30,"bgMode":"blur","bgSolidColor":"#000000","saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"fontSize","label":"Size","min":3,"max":48,"step":1},{"type":"slider","key":"shapesHSpacing","label":"H Gap","min":40,"max":300,"step":1},{"type":"slider","key":"shapesVSpacing","label":"V Gap","min":40,"max":300,"step":1},{"type":"slider","key":"shapesJitter","label":"Jitter","min":0,"max":100,"step":1},{"type":"select","key":"bgMode","label":"Backdrop","options":[{"value":"blur","label":"Blurred Source"},{"value":"solid","label":"Solid Color"},{"value":"original","label":"Original Source"}]},{"type":"color","key":"bgSolidColor","label":"Backdrop Color"}]},{"id":"am_smudge","name":"Smudge","category":"distort","mode":"smudge","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"smudgeDemo":true,"smudgeColor":70,"smudgeRadius":18,"smudgeStrength":100,"smudgeReveal":40,"smudgeColorA":"#1a0602","smudgeColorB":"#ff9a1e","saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"smudgeRadius","label":"Brush Size","min":2,"max":60,"step":1},{"type":"slider","key":"smudgeStrength","label":"Strength","min":0,"max":200,"step":1},{"type":"slider","key":"smudgeColor","label":"Colour","min":0,"max":100,"step":1},{"type":"slider","key":"smudgeReveal","label":"Reveal","min":0,"max":100,"step":1},{"type":"color","key":"smudgeColorA","label":"Dark Tint"},{"type":"color","key":"smudgeColorB","label":"Bright Tint"}]},{"id":"am_pinch","name":"Pinch","category":"distort","mode":"pinch","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"distortAmount":50,"distortRadius":100,"distortCenterX":50,"distortCenterY":50,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"distortAmount","label":"Amount","min":-150,"max":150,"step":1},{"type":"slider","key":"distortRadius","label":"Radius","min":10,"max":150,"step":1},{"type":"slider","key":"distortCenterX","label":"Center X","min":0,"max":100,"step":1},{"type":"slider","key":"distortCenterY","label":"Center Y","min":0,"max":100,"step":1}]},{"id":"am_spherize","name":"Spherize","category":"distort","mode":"spherize","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"distortAmount":50,"distortRadius":100,"distortCenterX":50,"distortCenterY":50,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"distortAmount","label":"Amount","min":-150,"max":150,"step":1},{"type":"slider","key":"distortRadius","label":"Radius","min":10,"max":150,"step":1},{"type":"slider","key":"distortCenterX","label":"Center X","min":0,"max":100,"step":1},{"type":"slider","key":"distortCenterY","label":"Center Y","min":0,"max":100,"step":1}]},{"id":"am_twirl","name":"Twirl","category":"distort","mode":"twirl","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"distortAmount":50,"distortRadius":100,"distortCenterX":50,"distortCenterY":50,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"distortAmount","label":"Amount","min":-300,"max":300,"step":1},{"type":"slider","key":"distortRadius","label":"Radius","min":10,"max":150,"step":1},{"type":"slider","key":"distortCenterX","label":"Center X","min":0,"max":100,"step":1},{"type":"slider","key":"distortCenterY","label":"Center Y","min":0,"max":100,"step":1}]},{"id":"am_ripple","name":"ZigZag","category":"distort","mode":"ripple","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"distortAmount":50,"distortWavelength":40,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"distortAmount","label":"Amount","min":0,"max":100,"step":1},{"type":"slider","key":"distortWavelength","label":"Wavelength","min":5,"max":100,"step":1}]},{"id":"am_zigzag","name":"Ripple","category":"distort","mode":"zigzag","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"distortAmount":50,"distortRidges":20,"distortRadius":100,"distortCenterX":50,"distortCenterY":50,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"distortAmount","label":"Amount","min":0,"max":100,"step":1},{"type":"slider","key":"distortRidges","label":"Ridges","min":1,"max":20,"step":1},{"type":"slider","key":"distortRadius","label":"Radius","min":10,"max":150,"step":1},{"type":"slider","key":"distortCenterX","label":"Center X","min":0,"max":100,"step":1},{"type":"slider","key":"distortCenterY","label":"Center Y","min":0,"max":100,"step":1}]},{"id":"am_polar","name":"Polar","category":"distort","mode":"polar","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"distortPolarMode":"rect2polar","distortAmount":50,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"select","key":"distortPolarMode","numericValue":false,"label":"Mode","options":[{"value":"rect2polar","label":"Rect -> Polar"},{"value":"polar2rect","label":"Polar -> Rect"}]},{"type":"slider","key":"distortAmount","label":"Rotation","min":0,"max":100,"step":1}]},{"id":"am_shear","name":"Shear","category":"distort","mode":"shear","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"distortAmount":50,"distortPeriod":100,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"distortAmount","label":"Amount","min":-150,"max":150,"step":1},{"type":"slider","key":"distortPeriod","label":"Period","min":25,"max":300,"step":1}]},{"id":"am_motionblur","name":"Motion Blur","category":"blur","mode":"motionblur","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"motionAmount":35,"motionAngle":0,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"motionAmount","label":"Distance","min":0,"max":100,"step":1},{"type":"slider","key":"motionAngle","label":"Angle","min":0,"max":360,"step":1}]},{"id":"am_tiltshift","name":"Tilt-Shift","category":"blur","mode":"tiltshift","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"tsFocus":50,"tsWidth":28,"tsBlur":45,"tsAngle":0,"tsSat":145,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"tsFocus","label":"Focus","min":0,"max":100,"step":1},{"type":"slider","key":"tsWidth","label":"Width","min":4,"max":100,"step":1},{"type":"slider","key":"tsBlur","label":"Blur","min":0,"max":100,"step":1},{"type":"slider","key":"tsAngle","label":"Angle","min":-45,"max":45,"step":1},{"type":"slider","key":"tsSat","label":"Saturation","min":0,"max":200,"step":1}]},{"id":"am_gaussianblur","name":"Gaussian Blur","category":"blur","mode":"gaussianblur","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"gbAmount":40,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"gbAmount","label":"Radius","min":0,"max":100,"step":1}]},{"id":"am_radialblur","name":"Radial Blur","category":"blur","mode":"radialblur","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"rbMode":"zoom","rbAmount":40,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"select","key":"rbMode","numericValue":false,"label":"Method","options":[{"value":"zoom","label":"Zoom"},{"value":"spin","label":"Spin"}]},{"type":"slider","key":"rbAmount","label":"Amount","min":0,"max":100,"step":1}]},{"id":"am_crt","name":"CRT Screen","category":"glitch","mode":"crt","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"_preset_crtPalette":"","crtMask":"dots","crtPitch":30,"crtScanlines":30,"crtCurvature":0,"crtGlow":60,"crtNoise":30,"crtIntensity":100,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"presetSelect","key":"_preset_crtPalette","label":"Presets","options":[{"value":"","label":"Default"},{"value":"Trinitron","label":"Trinitron"},{"value":"Green Terminal","label":"Green Terminal"},{"value":"Amber Monitor","label":"Amber Monitor"},{"value":"Arcade","label":"Arcade"},{"value":"Shadow Mask","label":"Shadow Mask"},{"value":"Broken Signal","label":"Broken Signal"},{"value":"Vapor","label":"Vapor"}],"patches":{"Trinitron":{"crtPalette":"rgb","crtMask":"grille","crtPitch":35,"crtScanlines":30,"crtCurvature":8,"crtPersistence":30,"crtGlow":45,"crtAberration":12,"crtNoise":10,"crtVignette":30,"crtHue":0,"crtIntensity":120},"Green Terminal":{"crtPalette":"phosphor","crtMask":"slot","crtPitch":30,"crtScanlines":55,"crtCurvature":20,"crtPersistence":70,"crtGlow":65,"crtAberration":8,"crtNoise":18,"crtVignette":45,"crtHue":0,"crtIntensity":125},"Amber Monitor":{"crtPalette":"amber","crtMask":"slot","crtPitch":30,"crtScanlines":50,"crtCurvature":18,"crtPersistence":60,"crtGlow":60,"crtAberration":6,"crtNoise":15,"crtVignette":40,"crtHue":0,"crtIntensity":120},"Arcade":{"crtPalette":"rgb","crtMask":"slot","crtPitch":45,"crtScanlines":70,"crtCurvature":35,"crtPersistence":25,"crtGlow":75,"crtAberration":22,"crtNoise":20,"crtVignette":55,"crtHue":0,"crtIntensity":145},"Shadow Mask":{"crtPalette":"rgb","crtMask":"dots","crtPitch":50,"crtScanlines":45,"crtCurvature":45,"crtPersistence":40,"crtGlow":55,"crtAberration":28,"crtNoise":30,"crtVignette":55,"crtHue":0,"crtIntensity":120},"Broken Signal":{"crtPalette":"rgb","crtMask":"slot","crtPitch":40,"crtScanlines":40,"crtCurvature":30,"crtPersistence":85,"crtGlow":60,"crtAberration":65,"crtNoise":75,"crtVignette":60,"crtHue":0,"crtIntensity":130},"Vapor":{"crtPalette":"vapor","crtMask":"grille","crtPitch":35,"crtScanlines":35,"crtCurvature":15,"crtPersistence":55,"crtGlow":85,"crtAberration":30,"crtNoise":15,"crtVignette":40,"crtHue":0,"crtIntensity":130}}},{"type":"select","key":"crtMask","numericValue":false,"label":"Mask","options":[{"value":"grille","label":"Grille (Trinitron)"},{"value":"slot","label":"Slot Mask"},{"value":"dots","label":"Shadow Mask (dots)"}]},{"type":"slider","key":"crtPitch","label":"Pitch","min":0,"max":100,"step":1},{"type":"slider","key":"crtScanlines","label":"Scanlines","min":0,"max":100,"step":1},{"type":"slider","key":"crtCurvature","label":"Curvature","min":0,"max":100,"step":1},{"type":"slider","key":"crtGlow","label":"Glow","min":0,"max":100,"step":1},{"type":"slider","key":"crtNoise","label":"Signal Noise","min":0,"max":100,"step":1},{"type":"slider","key":"crtIntensity","label":"Effect Strength","min":0,"max":200,"step":1}]},{"id":"am_pixelsort","name":"Span Pixel Sort","category":"glitch","mode":"pixelsort","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"psortDir":"horizontal","psortLow":25,"psortHigh":80,"psortKey":"brightness","psortOrder":"asc","psortMaxLen":0,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"select","key":"psortDir","numericValue":false,"label":"Direction","options":[{"value":"horizontal","label":"Horizontal"},{"value":"vertical","label":"Vertical"}]},{"type":"slider","key":"psortLow","label":"Threshold Low","min":0,"max":100,"step":1},{"type":"slider","key":"psortHigh","label":"Threshold High","min":0,"max":100,"step":1},{"type":"select","key":"psortKey","numericValue":false,"label":"Sort By","options":[{"value":"brightness","label":"Brightness"},{"value":"hue","label":"Hue"},{"value":"saturation","label":"Saturation"},{"value":"red","label":"Red"}]},{"type":"select","key":"psortOrder","numericValue":false,"label":"Order","options":[{"value":"asc","label":"Ascending"},{"value":"desc","label":"Descending"}]},{"type":"slider","key":"psortMaxLen","label":"Max Length","min":0,"max":100,"step":1}]},{"id":"am_forensics","name":"Forensics","category":"glitch","mode":"forensics","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"forensicsEdge":45,"forensicsNoise":20,"forensicsChroma":35,"forensicsScanSpeed":15,"forensicsRegions":2,"forensicsSize":45,"forensicsSoftness":12,"forensicsSeed":1,"forensicsOverlay":55,"forensicsAscii":0,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"forensicsEdge","label":"Edge Lines","min":0,"max":100,"step":1},{"type":"slider","key":"forensicsNoise","label":"Noise","min":0,"max":100,"step":1},{"type":"slider","key":"forensicsChroma","label":"Color Shift","min":0,"max":100,"step":1},{"type":"slider","key":"forensicsScanSpeed","label":"Scan Speed","min":0,"max":100,"step":1},{"type":"slider","key":"forensicsRegions","label":"Windows","min":0,"max":6,"step":1},{"type":"slider","key":"forensicsSize","label":"Window Size","min":0,"max":100,"step":1},{"type":"slider","key":"forensicsSoftness","label":"Window Softness","min":0,"max":100,"step":1},{"type":"slider","key":"forensicsSeed","label":"Seed","min":1,"max":100,"step":1},{"type":"slider","key":"forensicsOverlay","label":"Diagnostic Ink","min":0,"max":100,"step":1},{"type":"slider","key":"forensicsAscii","label":"ASCII","min":0,"max":100,"step":1}]},{"id":"am_glitch","name":"Digital Distortion","category":"glitch","mode":"glitch","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"glitchCoverage":70,"glitchPosition":30,"glitchDisplace":55,"glitchSplit":60,"glitchBlocks":55,"glitchSpectrum":70,"glitchDesat":85,"glitchNoise":20,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"glitchCoverage","label":"Band Height","min":0,"max":100,"step":1},{"type":"slider","key":"glitchPosition","label":"Position","min":0,"max":100,"step":1},{"type":"slider","key":"glitchDisplace","label":"Displace","min":0,"max":100,"step":1},{"type":"slider","key":"glitchSplit","label":"RGB Split","min":0,"max":100,"step":1},{"type":"slider","key":"glitchBlocks","label":"Blocks","min":0,"max":100,"step":1},{"type":"slider","key":"glitchSpectrum","label":"Spectrum","min":0,"max":100,"step":1},{"type":"slider","key":"glitchDesat","label":"Desaturate","min":0,"max":100,"step":1},{"type":"slider","key":"glitchNoise","label":"Noise","min":0,"max":100,"step":1}]},{"id":"am_datamosh","name":"Datamosh","category":"glitch","mode":"datamosh","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"dmBlock":22,"dmScatter":22,"dmDisplace":65,"dmSmear":45,"dmSplit":45,"dmDuotone":90,"dmGrain":30,"dmIntensity":100,"dmPalette_0":"#100a1e","dmPalette_1":"#7a2ea8","dmPalette_2":"#ff6a3d","dmPalette_3":"#ffe9c7","saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"dmBlock","label":"Block Size","min":0,"max":100,"step":1},{"type":"slider","key":"dmScatter","label":"Scatter","min":0,"max":100,"step":1},{"type":"slider","key":"dmDisplace","label":"Displace","min":0,"max":100,"step":1},{"type":"slider","key":"dmSmear","label":"Smear","min":0,"max":100,"step":1},{"type":"slider","key":"dmSplit","label":"RGB Split","min":0,"max":100,"step":1},{"type":"slider","key":"dmDuotone","label":"Duotone","min":0,"max":100,"step":1},{"type":"slider","key":"dmGrain","label":"Noise","min":0,"max":100,"step":1},{"type":"slider","key":"dmIntensity","label":"Effect Strength","min":0,"max":200,"step":1},{"type":"color","key":"dmPalette_0","label":"Shadow Color"},{"type":"color","key":"dmPalette_1","label":"Mid Dark Color"},{"type":"color","key":"dmPalette_2","label":"Mid Light Color"},{"type":"color","key":"dmPalette_3","label":"Highlight Color"}]},{"id":"am_lofi","name":"Lofi","category":"glitch","mode":"lofi","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"lofiBlur":42,"lofiGrain":55,"lofiBloom":30,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"lofiBlur","label":"Focus","min":0,"max":100,"step":1},{"type":"slider","key":"lofiGrain","label":"Noise","min":0,"max":100,"step":1},{"type":"slider","key":"lofiBloom","label":"Glow","min":0,"max":100,"step":1}]},{"id":"am_rgbsplit","name":"RGB Split","category":"glitch","mode":"rgbsplit","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"rgbAmount":40,"rgbAngle":0,"rgbFalloff":0,"rgbBalance":50,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"rgbAmount","label":"Separation","min":0,"max":100,"step":1},{"type":"slider","key":"rgbAngle","label":"Angle","min":0,"max":360,"step":1},{"type":"slider","key":"rgbFalloff","label":"Falloff","min":0,"max":100,"step":1},{"type":"slider","key":"rgbBalance","label":"Balance","min":0,"max":100,"step":1}]},{"id":"am_scanline","name":"Scanline","category":"glitch","mode":"scanline","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"scanSpacing":4,"scanDarkness":55,"scanDrift":15,"scanThickness":1,"scanBloom":0,"scanTint":"#ffffff","saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"scanSpacing","label":"Spacing","min":2,"max":16,"step":1},{"type":"slider","key":"scanDarkness","label":"Darkness","min":0,"max":100,"step":1},{"type":"slider","key":"scanDrift","label":"Drift","min":0,"max":100,"step":1},{"type":"slider","key":"scanThickness","label":"Thickness","min":1,"max":6,"step":1},{"type":"slider","key":"scanBloom","label":"Bloom","min":0,"max":100,"step":1},{"type":"color","key":"scanTint","label":"Tint"}]},{"id":"am_thermal","name":"Thermal","category":"glitch","mode":"thermal","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"_preset_thermalPalette":"","thermalPalette":"rainbow","thermalSensitivity":50,"thermalBleed":35,"thermalNoise":20,"thermalScale":0,"thermalSolarize":0,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"presetSelect","key":"_preset_thermalPalette","label":"Presets","options":[{"value":"","label":"Default"},{"value":"FLIR","label":"FLIR"},{"value":"Predator","label":"Predator"},{"value":"Military IR","label":"Military IR"},{"value":"Night Watch","label":"Night Watch"},{"value":"Lava Cam","label":"Lava Cam"},{"value":"Arctic","label":"Arctic"},{"value":"Old Sensor","label":"Old Sensor"}],"patches":{"FLIR":{"thermalPalette":"ironbow","thermalSensitivity":50,"thermalBleed":25,"thermalNoise":12,"thermalScale":0},"Predator":{"thermalPalette":"rainbow","thermalSensitivity":65,"thermalBleed":45,"thermalNoise":20,"thermalScale":0},"Military IR":{"thermalPalette":"whitehot","thermalSensitivity":55,"thermalBleed":20,"thermalNoise":10,"thermalScale":0},"Night Watch":{"thermalPalette":"blackhot","thermalSensitivity":50,"thermalBleed":25,"thermalNoise":15,"thermalScale":0},"Lava Cam":{"thermalPalette":"lava","thermalSensitivity":70,"thermalBleed":35,"thermalNoise":15,"thermalScale":0},"Arctic":{"thermalPalette":"arctic","thermalSensitivity":45,"thermalBleed":30,"thermalNoise":12,"thermalScale":0},"Old Sensor":{"thermalPalette":"ironbow","thermalSensitivity":50,"thermalBleed":40,"thermalNoise":45,"thermalScale":55}}},{"type":"select","key":"thermalPalette","numericValue":false,"label":"Palette","options":[{"value":"rainbow","label":"Rainbow (Medical)"},{"value":"ironbow","label":"Ironbow (FLIR)"},{"value":"whitehot","label":"White Hot"},{"value":"blackhot","label":"Black Hot"},{"value":"lava","label":"Lava"},{"value":"arctic","label":"Arctic"}]},{"type":"slider","key":"thermalSensitivity","label":"Heat Spread","min":0,"max":100,"step":1},{"type":"slider","key":"thermalBleed","label":"Heat Blur","min":0,"max":100,"step":1},{"type":"slider","key":"thermalNoise","label":"Noise","min":0,"max":100,"step":1},{"type":"slider","key":"thermalScale","label":"Sensor Size","min":0,"max":100,"step":1},{"type":"slider","key":"thermalSolarize","label":"Solarize","min":0,"max":100,"step":1}]},{"id":"am_beacon","name":"Beacon","category":"glitch","mode":"beacon","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"beaconScale":8,"beaconSpacing":0,"beaconDecay":36,"beaconBloomIntensity":45,"beaconBloomRadius":0,"beaconBloomOpacity":14,"beaconColorMode":"source","saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"beaconScale","label":"Cell Size","min":0,"max":100,"step":1},{"type":"slider","key":"beaconSpacing","label":"Spacing","min":0,"max":100,"step":1},{"type":"slider","key":"beaconDecay","label":"Tail","min":0,"max":100,"step":1},{"type":"slider","key":"beaconBloomIntensity","label":"Glow","min":0,"max":100,"step":1},{"type":"slider","key":"beaconBloomRadius","label":"Glow Radius","min":0,"max":100,"step":1},{"type":"slider","key":"beaconBloomOpacity","label":"Glow Fade","min":0,"max":100,"step":1},{"type":"select","key":"beaconColorMode","numericValue":false,"label":"Colour","options":[{"value":"source","label":"From source"},{"value":"white","label":"White"}]}]},{"id":"am_disco","name":"Disco","category":"light","mode":"disco","defaults":{"coverage":100,"blendMode":"color-dodge","brightness":0,"invert":false,"contrast":100,"discoUniformity":80,"fontSize":11,"charOpacity":100,"bgMode":"blur","bgSolidColor":"#000000","saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"discoUniformity","label":"Uniformity","min":0,"max":100,"step":1},{"type":"slider","key":"fontSize","label":"Font Size","min":3,"max":80,"step":1},{"type":"select","key":"blendMode","numericValue":false,"label":"Blend Mode","options":[{"value":"source-over","label":"Normal"},{"value":"overlay","label":"Overlay"},{"value":"color-dodge","label":"Color Dodge"},{"value":"screen","label":"Screen"},{"value":"lighter","label":"Lighter"}]},{"type":"slider","key":"charOpacity","label":"Char Opacity","min":0,"max":100,"step":1},{"type":"select","key":"bgMode","label":"Backdrop","options":[{"value":"blur","label":"Blurred Source"},{"value":"solid","label":"Solid Color"},{"value":"original","label":"Original Source"}]},{"type":"color","key":"bgSolidColor","label":"Backdrop Color"}]},{"id":"am_anaglyph","name":"Anaglyph 3D","category":"light","mode":"anaglyph","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"agScheme":"redcyan","agDisparity":40,"agFocus":50,"agDepthBlur":60,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"select","key":"agScheme","numericValue":false,"label":"Scheme","options":[{"value":"redcyan","label":"Red / Cyan"},{"value":"greenmagenta","label":"Green / Magenta"},{"value":"chromadepth","label":"ChromaDepth"}]},{"type":"slider","key":"agDisparity","label":"Disparity","min":0,"max":100,"step":1},{"type":"slider","key":"agFocus","label":"Focus","min":0,"max":100,"step":1},{"type":"slider","key":"agDepthBlur","label":"Depth Blur","min":0,"max":100,"step":1}]},{"id":"am_gradientmap","name":"Gradient Map","category":"light","mode":"gradientmap","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"_preset_gmPalette":"","gmMix":100,"gmContrast":30,"gmMidpoint":50,"gmBands":0,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"presetSelect","key":"_preset_gmPalette","label":"Preset","options":[{"value":"","label":"Default"},{"value":"inferno","label":"Inferno"},{"value":"magma","label":"Magma"},{"value":"viridis","label":"Viridis"},{"value":"sunset","label":"Sunset"},{"value":"tealorange","label":"Teal / Orange"},{"value":"cyberpunk","label":"Cyberpunk"},{"value":"gold","label":"Gold"},{"value":"noir","label":"Noir"}],"patches":{"inferno":{"gmPalette":"inferno","gmStops":"[{\"p\":0,\"c\":\"#000004\"},{\"p\":0.14285714285714285,\"c\":\"#280b54\"},{\"p\":0.2857142857142857,\"c\":\"#65156e\"},{\"p\":0.42857142857142855,\"c\":\"#9f2a63\"},{\"p\":0.5714285714285714,\"c\":\"#d44842\"},{\"p\":0.7142857142857143,\"c\":\"#f57d15\"},{\"p\":0.8571428571428571,\"c\":\"#fac127\"},{\"p\":1,\"c\":\"#fcffa4\"}]"},"magma":{"gmPalette":"magma","gmStops":"[{\"p\":0,\"c\":\"#000004\"},{\"p\":0.16666666666666666,\"c\":\"#280b54\"},{\"p\":0.3333333333333333,\"c\":\"#65156e\"},{\"p\":0.5,\"c\":\"#b73779\"},{\"p\":0.6666666666666666,\"c\":\"#f06e78\"},{\"p\":0.8333333333333334,\"c\":\"#feb482\"},{\"p\":1,\"c\":\"#fcfdbf\"}]"},"viridis":{"gmPalette":"viridis","gmStops":"[{\"p\":0,\"c\":\"#440154\"},{\"p\":0.25,\"c\":\"#3b528b\"},{\"p\":0.5,\"c\":\"#21918c\"},{\"p\":0.75,\"c\":\"#5ec962\"},{\"p\":1,\"c\":\"#fde725\"}]"},"sunset":{"gmPalette":"sunset","gmStops":"[{\"p\":0,\"c\":\"#141036\"},{\"p\":0.25,\"c\":\"#562068\"},{\"p\":0.5,\"c\":\"#ad3669\"},{\"p\":0.75,\"c\":\"#f06e50\"},{\"p\":1,\"c\":\"#ffbe5a\"}]"},"tealorange":{"gmPalette":"tealorange","gmStops":"[{\"p\":0,\"c\":\"#081e2c\"},{\"p\":0.25,\"c\":\"#124a5c\"},{\"p\":0.5,\"c\":\"#96968c\"},{\"p\":0.75,\"c\":\"#e0965a\"},{\"p\":1,\"c\":\"#fad28c\"}]"},"cyberpunk":{"gmPalette":"cyberpunk","gmStops":"[{\"p\":0,\"c\":\"#0c041e\"},{\"p\":0.25,\"c\":\"#780a78\"},{\"p\":0.5,\"c\":\"#dc148c\"},{\"p\":0.75,\"c\":\"#50c8e6\"},{\"p\":1,\"c\":\"#c8ffff\"}]"},"gold":{"gmPalette":"gold","gmStops":"[{\"p\":0,\"c\":\"#100a04\"},{\"p\":0.25,\"c\":\"#462a14\"},{\"p\":0.5,\"c\":\"#96642c\"},{\"p\":0.75,\"c\":\"#d6a65c\"},{\"p\":1,\"c\":\"#fae8b4\"}]"},"noir":{"gmPalette":"noir","gmStops":"[{\"p\":0,\"c\":\"#080a14\"},{\"p\":0.3333333333333333,\"c\":\"#3c4256\"},{\"p\":0.6666666666666666,\"c\":\"#969cac\"},{\"p\":1,\"c\":\"#ebeef5\"}]"}}},{"type":"slider","key":"gmMix","label":"Mix","min":0,"max":100,"step":1},{"type":"slider","key":"gmContrast","label":"Contrast","min":0,"max":100,"step":1},{"type":"slider","key":"gmMidpoint","label":"Midpoint","min":0,"max":100,"step":1},{"type":"slider","key":"gmBands","label":"Bands","min":0,"max":32,"step":1}]},{"id":"am_prism","name":"Prism","category":"light","mode":"prism","defaults":{"coverage":100,"blendMode":"source-over","brightness":25,"invert":false,"contrast":100,"prismTheme":"clear","prismFacets":6,"prismRefraction":60,"prismDispersion":70,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"select","key":"prismTheme","numericValue":false,"label":"Glass Tint","options":[{"value":"clear","label":"Clear Crystal"},{"value":"iridescent","label":"Holographic"},{"value":"jewel","label":"Jewel Tones"}]},{"type":"slider","key":"prismFacets","label":"Shard Size","min":0,"max":100,"step":1},{"type":"slider","key":"prismRefraction","label":"Bend","min":0,"max":100,"step":1},{"type":"slider","key":"prismDispersion","label":"Color Split","min":0,"max":100,"step":1}]},{"id":"am_dreamdust","name":"Dreamdust","category":"light","mode":"dreamdust","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":true,"contrast":100,"dreamDensity":100,"dreamThreshold":15,"dreamSoftness":66,"dreamGrain":40,"dreamDispersion":14,"dreamSwirl":22,"dreamGlow":72,"dreamColorMode":"source","saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"dreamDensity","label":"Density","min":0,"max":100,"step":1},{"type":"slider","key":"dreamThreshold","label":"Threshold","min":0,"max":100,"step":1},{"type":"slider","key":"dreamSoftness","label":"Softness","min":0,"max":100,"step":1},{"type":"slider","key":"dreamGrain","label":"Sparkle","min":0,"max":100,"step":1},{"type":"slider","key":"dreamDispersion","label":"Drift Distance","min":0,"max":100,"step":1},{"type":"slider","key":"dreamSwirl","label":"Drift Swirl","min":0,"max":100,"step":1},{"type":"slider","key":"dreamGlow","label":"Glow","min":0,"max":100,"step":1},{"type":"select","key":"dreamColorMode","numericValue":false,"label":"Color Mode","options":[{"value":"dream","label":"Dream Tint"},{"value":"source","label":"Image Colors"},{"value":"mono","label":"Monochrome"}]}]},{"id":"am_lightwind","name":"Light Wind","category":"light","mode":"lightwind","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"lightwindLength":70,"lightwindAngle":0,"lightwindThreshold":40,"lightwindGlow":55,"lightwindDecay":35,"lightwindWave":25,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"lightwindLength","label":"Ray Length","min":0,"max":100,"step":1},{"type":"slider","key":"lightwindAngle","label":"Direction","min":0,"max":360,"step":1},{"type":"slider","key":"lightwindThreshold","label":"Brightness Cutoff","min":0,"max":100,"step":1},{"type":"slider","key":"lightwindGlow","label":"Glow","min":0,"max":100,"step":1},{"type":"slider","key":"lightwindDecay","label":"Trail Fade","min":0,"max":100,"step":1},{"type":"slider","key":"lightwindWave","label":"Waviness","min":0,"max":100,"step":1}]},{"id":"am_starburst","name":"Kaleidoscope","category":"light","mode":"starburst","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"starburstLength":62,"starburstCore":22,"starburstStreaks":55,"starburstSpin":50,"starburstVignette":42,"starburstChroma":0,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"starburstLength","label":"Detail Size","min":0,"max":100,"step":1},{"type":"slider","key":"starburstCore","label":"Mirrors","min":0,"max":100,"step":7.6923076923076925},{"type":"slider","key":"starburstStreaks","label":"Curve","min":0,"max":100,"step":1},{"type":"slider","key":"starburstSpin","label":"Rotation","min":0,"max":100,"step":1},{"type":"slider","key":"starburstVignette","label":"Gaps","min":0,"max":100,"step":1},{"type":"slider","key":"starburstChroma","label":"Dispersion","min":0,"max":100,"step":1}]},{"id":"am_warpbloom","name":"Warpbloom","category":"light","mode":"warpbloom","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"warpbloomStrength":58,"warpbloomFocus":28,"warpbloomBloom":45,"warpbloomTwist":0,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"warpbloomStrength","label":"Streak Length","min":0,"max":100,"step":1},{"type":"slider","key":"warpbloomFocus","label":"Sharp Center","min":0,"max":100,"step":1},{"type":"slider","key":"warpbloomBloom","label":"Glow","min":0,"max":100,"step":1},{"type":"slider","key":"warpbloomTwist","label":"Twist","min":-100,"max":100,"step":1}]},{"id":"am_duotone","name":"Duotone","category":"light","mode":"duotone","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"duoHighlight":"#f5c542","duoShadow":"#1a1636","_preset_duoShadow":"","duoMidpoint":50,"duoContrast":100,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"color","key":"duoHighlight","label":"Highlight Ink"},{"type":"color","key":"duoShadow","label":"Shadow Ink"},{"type":"presetSelect","key":"_preset_duoShadow","label":"Preset","options":[{"value":"","label":"Default"},{"value":"Amber","label":"Amber"},{"value":"Rose","label":"Rose"},{"value":"Toxic","label":"Toxic"},{"value":"Mono","label":"Mono"},{"value":"Ember","label":"Ember"}],"patches":{"Amber":{"duoShadow":"#1a1636","duoHighlight":"#f5c542"},"Rose":{"duoShadow":"#2a0d24","duoHighlight":"#ff8fb2"},"Toxic":{"duoShadow":"#101a08","duoHighlight":"#c8ff45"},"Mono":{"duoShadow":"#111111","duoHighlight":"#f2f2f2"},"Ember":{"duoShadow":"#1c0a06","duoHighlight":"#ff7a3c"}}},{"type":"slider","key":"duoMidpoint","label":"Midpoint","min":0,"max":100,"step":1},{"type":"slider","key":"duoContrast","label":"Contrast","min":0,"max":200,"step":1}]},{"id":"am_edgeglow","name":"Edge Glow","category":"light","mode":"edgeglow","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"egThreshold":30,"egIntensity":120,"egBg":80,"egWidth":0,"egFalloff":100,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"egThreshold","label":"Sensitivity","min":0,"max":100,"step":1},{"type":"slider","key":"egIntensity","label":"Effect Strength","min":0,"max":200,"step":1},{"type":"slider","key":"egBg","label":"Plate","min":0,"max":100,"step":1},{"type":"slider","key":"egWidth","label":"Line Width","min":0,"max":3,"step":0.05},{"type":"slider","key":"egFalloff","label":"Edge Falloff","min":20,"max":300,"step":1}]},{"id":"am_lens","name":"Aberration","category":"light","mode":"lens","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"lensdSpread":0.6,"lensdBias":1,"lensdAngle":0,"lensdPerspective":0.1,"lensdCount":35,"lensdDispersion":1,"lensdDispShift":0,"lensdDispColor":0.6,"lensdFocusCenter":0.8,"lensdFocusEdges":1,"lensdSwirl":0.35,"lensdNoise":0,"lensdNoiseFreq":0.25,"lensdNoiseOffset":0,"lensdBulge":0,"lensdCircle":0,"lensdGrainMix":0,"lensdGrainOverlay":0,"lensdScale":1,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"lensdSpread","label":"Spread","min":0,"max":1,"step":0.01},{"type":"slider","key":"lensdBias","label":"Bias","min":-1,"max":1,"step":0.01},{"type":"slider","key":"lensdAngle","label":"Angle","min":0,"max":360,"step":1},{"type":"slider","key":"lensdPerspective","label":"Perspective","min":0,"max":1,"step":0.01},{"type":"slider","key":"lensdCount","label":"Layers","min":2,"max":50,"step":1},{"type":"slider","key":"lensdDispersion","label":"Dispersion","min":0,"max":1,"step":0.01},{"type":"slider","key":"lensdDispShift","label":"Disp Shift","min":-1,"max":1,"step":0.01},{"type":"slider","key":"lensdDispColor","label":"Disp Hue","min":0,"max":1,"step":0.01},{"type":"slider","key":"lensdFocusCenter","label":"Focus Center","min":0,"max":1,"step":0.01},{"type":"slider","key":"lensdFocusEdges","label":"Focus Edges","min":0,"max":1,"step":0.01},{"type":"slider","key":"lensdSwirl","label":"Swirl","min":-1,"max":1,"step":0.01},{"type":"slider","key":"lensdNoise","label":"Noise","min":0,"max":1,"step":0.01},{"type":"slider","key":"lensdNoiseFreq","label":"Noise Freq","min":0,"max":1,"step":0.01},{"type":"slider","key":"lensdNoiseOffset","label":"Noise Seed","min":0,"max":1,"step":0.01},{"type":"slider","key":"lensdBulge","label":"Bulge","min":-1,"max":1,"step":0.01},{"type":"slider","key":"lensdCircle","label":"Circle","min":0,"max":1,"step":0.01},{"type":"slider","key":"lensdGrainMix","label":"Grain Mix","min":0,"max":1,"step":0.01},{"type":"slider","key":"lensdGrainOverlay","label":"Grain Overlay","min":0,"max":1,"step":0.01},{"type":"slider","key":"lensdScale","label":"Zoom","min":0.1,"max":4,"step":0.01}]},{"id":"am_frostedglass","name":"Frosted Glass","category":"glass","mode":"frostedglass","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"frostScale":100,"frostScatter":45,"frostHaze":40,"frostMilk":14,"frostGrain":18,"frostTint":"#ffffff","saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"frostScale","label":"Scale","min":25,"max":300,"step":1},{"type":"slider","key":"frostScatter","label":"Frost","min":0,"max":100,"step":1},{"type":"slider","key":"frostHaze","label":"Haze","min":0,"max":100,"step":1},{"type":"slider","key":"frostMilk","label":"Milk","min":0,"max":100,"step":1},{"type":"slider","key":"frostGrain","label":"Grain","min":0,"max":100,"step":1},{"type":"color","key":"frostTint","label":"Tint"}]},{"id":"am_stainedglass","name":"Tinted Glass","category":"glass","mode":"stainedglass","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"sgPattern":"shards","sgColorMode":"source","sgCells":26,"sgLead":2,"sgSaturation":60,"sgGlow":40,"sgJitter":70,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"select","key":"sgPattern","numericValue":false,"label":"Pattern","options":[{"value":"shards","label":"Shards"},{"value":"rose","label":"Rose Window"},{"value":"lattice","label":"Lattice"},{"value":"diamond","label":"Diamond"},{"value":"hexagon","label":"Hexagon"},{"value":"triangle","label":"Triangle"},{"value":"fan","label":"Fan (Fish-scale)"},{"value":"chevron","label":"Chevron"}]},{"type":"select","key":"sgColorMode","numericValue":false,"label":"Colour Mode","options":[{"value":"source","label":"Source (from image)"},{"value":"palette","label":"Palette (your colours)"}]},{"type":"slider","key":"sgCells","label":"Pane","min":8,"max":80,"step":1},{"type":"slider","key":"sgLead","label":"Lead","min":1,"max":6,"step":1},{"type":"slider","key":"sgSaturation","label":"Saturation","min":0,"max":100,"step":1},{"type":"slider","key":"sgGlow","label":"Glow","min":0,"max":100,"step":1},{"type":"slider","key":"sgJitter","label":"Jitter","min":0,"max":100,"step":1}]},{"id":"am_shatter","name":"Shatter","category":"glass","mode":"shatter","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"shCracks":100,"shSpread":30,"shSeam":14,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"shCracks","label":"Cracks","min":0,"max":100,"step":1},{"type":"slider","key":"shSpread","label":"Spread","min":0,"max":100,"step":1},{"type":"slider","key":"shSeam","label":"Seam","min":0,"max":100,"step":1}]},{"id":"am_vitrine","name":"Vitrine","category":"glass","mode":"vitrine","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"vitrinePanel":45,"vitrineSeam":55,"vitrineRefract":50,"vitrineFlow":55,"vitrineViscosity":40,"vitrineSheen":60,"vitrineLight":135,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"vitrinePanel","label":"Pane Size","min":0,"max":100,"step":1},{"type":"slider","key":"vitrineSeam","label":"Grout Lines","min":0,"max":100,"step":1},{"type":"slider","key":"vitrineRefract","label":"Bend","min":0,"max":100,"step":1},{"type":"slider","key":"vitrineFlow","label":"Flow","min":0,"max":100,"step":1},{"type":"slider","key":"vitrineViscosity","label":"Ripple Detail","min":0,"max":100,"step":1},{"type":"slider","key":"vitrineSheen","label":"Sheen","min":0,"max":100,"step":1},{"type":"slider","key":"vitrineLight","label":"Light Angle","min":0,"max":360,"step":1}]},{"id":"am_glassorb","name":"Glass Orb","category":"glass","mode":"glassorb","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"orbSize":55,"orbRefraction":55,"orbChroma":35,"orbRim":60,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"orbSize","label":"Size","min":0,"max":100,"step":1},{"type":"slider","key":"orbRefraction","label":"Refraction","min":0,"max":100,"step":1},{"type":"slider","key":"orbChroma","label":"Color Fringe","min":0,"max":100,"step":1},{"type":"slider","key":"orbRim","label":"Rim Glow","min":0,"max":100,"step":1}]},{"id":"am_flutedglass","name":"Fluted Glass","category":"glass","mode":"flutedglass","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"_preset_fgShape":"","fgSize":0.5,"fgAngle":0,"fgDistortion":0.5,"fgShift":0,"fgStretch":0,"fgShadows":0.25,"fgHighlights":0.1,"fgBlur":0,"fgEdges":0.25,"fgMargin":0,"fgGrainMixer":0,"fgGrainOverlay":0,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"presetSelect","key":"_preset_fgShape","label":"Presets","options":[{"value":"","label":"Default"},{"value":"Reeded","label":"Reeded"},{"value":"Cathedral","label":"Cathedral"},{"value":"Pleated","label":"Pleated"},{"value":"Rain","label":"Rain"},{"value":"Prism","label":"Prism"},{"value":"Chevron","label":"Chevron"},{"value":"Fracture","label":"Fracture"}],"patches":{"Reeded":{"fgShape":"lines","fgDistShape":"prism","fgSize":0.5,"fgAngle":0,"fgDistortion":0.5,"fgShift":0,"fgStretch":0,"fgShadows":0.25,"fgHighlights":0.1,"fgBlur":0,"fgEdges":0.25,"fgMargin":0,"fgGrainMixer":0,"fgGrainOverlay":0},"Cathedral":{"fgShape":"wave","fgDistShape":"contour","fgSize":0.9,"fgAngle":0,"fgDistortion":0.5,"fgShift":0,"fgStretch":1,"fgShadows":0,"fgHighlights":0,"fgBlur":0.1,"fgEdges":0.5,"fgMargin":0,"fgGrainMixer":0,"fgGrainOverlay":0.05},"Pleated":{"fgShape":"lines","fgDistShape":"cascade","fgSize":0.4,"fgAngle":0,"fgDistortion":0.75,"fgShift":0,"fgStretch":0,"fgShadows":0.4,"fgHighlights":0,"fgBlur":0.25,"fgEdges":0.5,"fgMargin":0.1,"fgGrainMixer":0,"fgGrainOverlay":0},"Rain":{"fgShape":"wave","fgDistShape":"lens","fgSize":0.6,"fgAngle":0,"fgDistortion":0.7,"fgShift":0,"fgStretch":0.5,"fgShadows":0.2,"fgHighlights":0.15,"fgBlur":0.2,"fgEdges":0.6,"fgMargin":0,"fgGrainMixer":0,"fgGrainOverlay":0},"Prism":{"fgShape":"pattern","fgDistShape":"prism","fgSize":0.7,"fgAngle":0,"fgDistortion":0.6,"fgShift":0,"fgStretch":0,"fgShadows":0.2,"fgHighlights":0.2,"fgBlur":0,"fgEdges":0.4,"fgMargin":0,"fgGrainMixer":0,"fgGrainOverlay":0},"Chevron":{"fgShape":"zigzag","fgDistShape":"cascade","fgSize":0.55,"fgAngle":0,"fgDistortion":0.6,"fgShift":0,"fgStretch":0.3,"fgShadows":0.3,"fgHighlights":0.1,"fgBlur":0.1,"fgEdges":0.4,"fgMargin":0,"fgGrainMixer":0,"fgGrainOverlay":0},"Fracture":{"fgShape":"linesIrregular","fgDistShape":"flat","fgSize":0.7,"fgAngle":30,"fgDistortion":1,"fgShift":0,"fgStretch":1,"fgShadows":0,"fgHighlights":0,"fgBlur":0.4,"fgEdges":0.5,"fgMargin":0,"fgGrainMixer":0.1,"fgGrainOverlay":0.1}}},{"type":"slider","key":"fgSize","label":"Size","min":0,"max":1,"step":0.01},{"type":"slider","key":"fgAngle","label":"Angle","min":0,"max":180,"step":1},{"type":"slider","key":"fgDistortion","label":"Distortion","min":0,"max":1,"step":0.01},{"type":"slider","key":"fgShift","label":"Shift","min":-1,"max":1,"step":0.01},{"type":"slider","key":"fgStretch","label":"Stretch","min":0,"max":1,"step":0.01},{"type":"slider","key":"fgShadows","label":"Shadows","min":0,"max":1,"step":0.01},{"type":"slider","key":"fgHighlights","label":"Highlights","min":0,"max":1,"step":0.01},{"type":"slider","key":"fgBlur","label":"Blur","min":0,"max":1,"step":0.01},{"type":"slider","key":"fgEdges","label":"Edges","min":0,"max":1,"step":0.01},{"type":"slider","key":"fgMargin","label":"Margin","min":0,"max":1,"step":0.01},{"type":"slider","key":"fgGrainMixer","label":"Grain Mix","min":0,"max":1,"step":0.01},{"type":"slider","key":"fgGrainOverlay","label":"Grain Overlay","min":0,"max":1,"step":0.01}]},{"id":"am_liquidglass","name":"Liquid Glass","category":"glass","mode":"liquidglass","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"glassStyle":"liquid","fontSize":11,"glassRefraction":110,"glassDepth":100,"glassDispersion":25,"glassFrost":0,"glassReflection":60,"glassAngle":0,"glassSplay":100,"glassReedWave":0,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"select","key":"glassStyle","label":"Glass Style","options":[{"value":"liquid","label":"Liquid"},{"value":"cross","label":"Cross Reeded"},{"value":"hammered","label":"Hammered"},{"value":"diamond","label":"Diamond Glass"},{"value":"hexagon","label":"Hexagon"},{"value":"ripple","label":"Ripple"},{"value":"crackle","label":"Ice Crackle"},{"value":"chevron","label":"Chevron Prism"},{"value":"seedy","label":"Seedy Bubbles"},{"value":"pixel","label":"Glass Pixel"},{"value":"jello","label":"Jello"},{"value":"fluted","label":"Fluted"}]},{"type":"slider","key":"fontSize","label":"Cell Size","min":5,"max":80,"step":1},{"type":"slider","key":"glassRefraction","label":"Bend","min":0,"max":200,"step":1},{"type":"slider","key":"glassDepth","label":"Depth","min":0,"max":200,"step":1},{"type":"slider","key":"glassDispersion","label":"Dispersion","min":0,"max":100,"step":1},{"type":"slider","key":"glassFrost","label":"Frost","min":0,"max":100,"step":1},{"type":"slider","key":"glassReflection","label":"Reflection","min":0,"max":100,"step":1},{"type":"slider","key":"glassAngle","label":"Angle","min":0,"max":360,"step":1},{"type":"slider","key":"glassSplay","label":"Splay","min":0,"max":200,"step":1},{"type":"slider","key":"glassReedWave","label":"Wave","min":0,"max":100,"step":1}]},{"id":"am_glass_cross","name":"Cross Reeded","category":"glass","mode":"liquidglass","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"glassStyle":"cross","glassFrost":20,"fontSize":45,"glassRefraction":110,"glassDepth":100,"glassDispersion":25,"glassReflection":60,"glassAngle":0,"glassSplay":100,"glassReedWave":0,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"select","key":"glassStyle","label":"Glass Style","options":[{"value":"liquid","label":"Liquid"},{"value":"cross","label":"Cross Reeded"},{"value":"hammered","label":"Hammered"},{"value":"diamond","label":"Diamond Glass"},{"value":"hexagon","label":"Hexagon"},{"value":"ripple","label":"Ripple"},{"value":"crackle","label":"Ice Crackle"},{"value":"chevron","label":"Chevron Prism"},{"value":"seedy","label":"Seedy Bubbles"},{"value":"pixel","label":"Glass Pixel"},{"value":"jello","label":"Jello"},{"value":"fluted","label":"Fluted"}]},{"type":"slider","key":"fontSize","label":"Cell Size","min":5,"max":80,"step":1},{"type":"slider","key":"glassRefraction","label":"Bend","min":0,"max":200,"step":1},{"type":"slider","key":"glassDepth","label":"Depth","min":0,"max":200,"step":1},{"type":"slider","key":"glassDispersion","label":"Dispersion","min":0,"max":100,"step":1},{"type":"slider","key":"glassFrost","label":"Frost","min":0,"max":100,"step":1},{"type":"slider","key":"glassReflection","label":"Reflection","min":0,"max":100,"step":1},{"type":"slider","key":"glassAngle","label":"Angle","min":0,"max":360,"step":1},{"type":"slider","key":"glassSplay","label":"Splay","min":0,"max":200,"step":1},{"type":"slider","key":"glassReedWave","label":"Wave","min":0,"max":100,"step":1}]},{"id":"am_glass_hammered","name":"Hammered Glass","category":"glass","mode":"liquidglass","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"glassStyle":"hammered","glassFrost":20,"fontSize":45,"glassRefraction":110,"glassDepth":100,"glassDispersion":25,"glassReflection":60,"glassAngle":0,"glassSplay":100,"glassReedWave":0,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"select","key":"glassStyle","label":"Glass Style","options":[{"value":"liquid","label":"Liquid"},{"value":"cross","label":"Cross Reeded"},{"value":"hammered","label":"Hammered"},{"value":"diamond","label":"Diamond Glass"},{"value":"hexagon","label":"Hexagon"},{"value":"ripple","label":"Ripple"},{"value":"crackle","label":"Ice Crackle"},{"value":"chevron","label":"Chevron Prism"},{"value":"seedy","label":"Seedy Bubbles"},{"value":"pixel","label":"Glass Pixel"},{"value":"jello","label":"Jello"},{"value":"fluted","label":"Fluted"}]},{"type":"slider","key":"fontSize","label":"Cell Size","min":5,"max":80,"step":1},{"type":"slider","key":"glassRefraction","label":"Bend","min":0,"max":200,"step":1},{"type":"slider","key":"glassDepth","label":"Depth","min":0,"max":200,"step":1},{"type":"slider","key":"glassDispersion","label":"Dispersion","min":0,"max":100,"step":1},{"type":"slider","key":"glassFrost","label":"Frost","min":0,"max":100,"step":1},{"type":"slider","key":"glassReflection","label":"Reflection","min":0,"max":100,"step":1},{"type":"slider","key":"glassAngle","label":"Angle","min":0,"max":360,"step":1},{"type":"slider","key":"glassSplay","label":"Splay","min":0,"max":200,"step":1},{"type":"slider","key":"glassReedWave","label":"Wave","min":0,"max":100,"step":1}]},{"id":"am_glass_diamond","name":"Diamond Glass","category":"glass","mode":"liquidglass","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"glassStyle":"diamond","glassFrost":20,"fontSize":45,"glassRefraction":110,"glassDepth":100,"glassDispersion":25,"glassReflection":60,"glassAngle":0,"glassSplay":100,"glassReedWave":0,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"select","key":"glassStyle","label":"Glass Style","options":[{"value":"liquid","label":"Liquid"},{"value":"cross","label":"Cross Reeded"},{"value":"hammered","label":"Hammered"},{"value":"diamond","label":"Diamond Glass"},{"value":"hexagon","label":"Hexagon"},{"value":"ripple","label":"Ripple"},{"value":"crackle","label":"Ice Crackle"},{"value":"chevron","label":"Chevron Prism"},{"value":"seedy","label":"Seedy Bubbles"},{"value":"pixel","label":"Glass Pixel"},{"value":"jello","label":"Jello"},{"value":"fluted","label":"Fluted"}]},{"type":"slider","key":"fontSize","label":"Cell Size","min":5,"max":80,"step":1},{"type":"slider","key":"glassRefraction","label":"Bend","min":0,"max":200,"step":1},{"type":"slider","key":"glassDepth","label":"Depth","min":0,"max":200,"step":1},{"type":"slider","key":"glassDispersion","label":"Dispersion","min":0,"max":100,"step":1},{"type":"slider","key":"glassFrost","label":"Frost","min":0,"max":100,"step":1},{"type":"slider","key":"glassReflection","label":"Reflection","min":0,"max":100,"step":1},{"type":"slider","key":"glassAngle","label":"Angle","min":0,"max":360,"step":1},{"type":"slider","key":"glassSplay","label":"Splay","min":0,"max":200,"step":1},{"type":"slider","key":"glassReedWave","label":"Wave","min":0,"max":100,"step":1}]},{"id":"am_glass_hexagon","name":"Hexagon Glass","category":"glass","mode":"liquidglass","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"glassStyle":"hexagon","glassFrost":20,"fontSize":45,"glassRefraction":110,"glassDepth":100,"glassDispersion":25,"glassReflection":60,"glassAngle":0,"glassSplay":100,"glassReedWave":0,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"select","key":"glassStyle","label":"Glass Style","options":[{"value":"liquid","label":"Liquid"},{"value":"cross","label":"Cross Reeded"},{"value":"hammered","label":"Hammered"},{"value":"diamond","label":"Diamond Glass"},{"value":"hexagon","label":"Hexagon"},{"value":"ripple","label":"Ripple"},{"value":"crackle","label":"Ice Crackle"},{"value":"chevron","label":"Chevron Prism"},{"value":"seedy","label":"Seedy Bubbles"},{"value":"pixel","label":"Glass Pixel"},{"value":"jello","label":"Jello"},{"value":"fluted","label":"Fluted"}]},{"type":"slider","key":"fontSize","label":"Cell Size","min":5,"max":80,"step":1},{"type":"slider","key":"glassRefraction","label":"Bend","min":0,"max":200,"step":1},{"type":"slider","key":"glassDepth","label":"Depth","min":0,"max":200,"step":1},{"type":"slider","key":"glassDispersion","label":"Dispersion","min":0,"max":100,"step":1},{"type":"slider","key":"glassFrost","label":"Frost","min":0,"max":100,"step":1},{"type":"slider","key":"glassReflection","label":"Reflection","min":0,"max":100,"step":1},{"type":"slider","key":"glassAngle","label":"Angle","min":0,"max":360,"step":1},{"type":"slider","key":"glassSplay","label":"Splay","min":0,"max":200,"step":1},{"type":"slider","key":"glassReedWave","label":"Wave","min":0,"max":100,"step":1}]},{"id":"am_glass_ripple","name":"Ripple Glass","category":"glass","mode":"liquidglass","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"glassStyle":"ripple","glassFrost":20,"fontSize":45,"glassRefraction":110,"glassDepth":100,"glassDispersion":25,"glassReflection":60,"glassAngle":0,"glassSplay":100,"glassReedWave":0,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"select","key":"glassStyle","label":"Glass Style","options":[{"value":"liquid","label":"Liquid"},{"value":"cross","label":"Cross Reeded"},{"value":"hammered","label":"Hammered"},{"value":"diamond","label":"Diamond Glass"},{"value":"hexagon","label":"Hexagon"},{"value":"ripple","label":"Ripple"},{"value":"crackle","label":"Ice Crackle"},{"value":"chevron","label":"Chevron Prism"},{"value":"seedy","label":"Seedy Bubbles"},{"value":"pixel","label":"Glass Pixel"},{"value":"jello","label":"Jello"},{"value":"fluted","label":"Fluted"}]},{"type":"slider","key":"fontSize","label":"Cell Size","min":5,"max":80,"step":1},{"type":"slider","key":"glassRefraction","label":"Bend","min":0,"max":200,"step":1},{"type":"slider","key":"glassDepth","label":"Depth","min":0,"max":200,"step":1},{"type":"slider","key":"glassDispersion","label":"Dispersion","min":0,"max":100,"step":1},{"type":"slider","key":"glassFrost","label":"Frost","min":0,"max":100,"step":1},{"type":"slider","key":"glassReflection","label":"Reflection","min":0,"max":100,"step":1},{"type":"slider","key":"glassAngle","label":"Angle","min":0,"max":360,"step":1},{"type":"slider","key":"glassSplay","label":"Splay","min":0,"max":200,"step":1},{"type":"slider","key":"glassReedWave","label":"Wave","min":0,"max":100,"step":1}]},{"id":"am_glass_crackle","name":"Ice Crackle","category":"glass","mode":"liquidglass","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"glassStyle":"crackle","glassFrost":20,"fontSize":45,"glassRefraction":110,"glassDepth":100,"glassDispersion":25,"glassReflection":60,"glassAngle":0,"glassSplay":100,"glassReedWave":0,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"select","key":"glassStyle","label":"Glass Style","options":[{"value":"liquid","label":"Liquid"},{"value":"cross","label":"Cross Reeded"},{"value":"hammered","label":"Hammered"},{"value":"diamond","label":"Diamond Glass"},{"value":"hexagon","label":"Hexagon"},{"value":"ripple","label":"Ripple"},{"value":"crackle","label":"Ice Crackle"},{"value":"chevron","label":"Chevron Prism"},{"value":"seedy","label":"Seedy Bubbles"},{"value":"pixel","label":"Glass Pixel"},{"value":"jello","label":"Jello"},{"value":"fluted","label":"Fluted"}]},{"type":"slider","key":"fontSize","label":"Cell Size","min":5,"max":80,"step":1},{"type":"slider","key":"glassRefraction","label":"Bend","min":0,"max":200,"step":1},{"type":"slider","key":"glassDepth","label":"Depth","min":0,"max":200,"step":1},{"type":"slider","key":"glassDispersion","label":"Dispersion","min":0,"max":100,"step":1},{"type":"slider","key":"glassFrost","label":"Frost","min":0,"max":100,"step":1},{"type":"slider","key":"glassReflection","label":"Reflection","min":0,"max":100,"step":1},{"type":"slider","key":"glassAngle","label":"Angle","min":0,"max":360,"step":1},{"type":"slider","key":"glassSplay","label":"Splay","min":0,"max":200,"step":1},{"type":"slider","key":"glassReedWave","label":"Wave","min":0,"max":100,"step":1}]},{"id":"am_glass_chevron","name":"Chevron Prism","category":"glass","mode":"liquidglass","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"glassStyle":"chevron","glassFrost":0,"fontSize":75,"glassRefraction":55,"glassDispersion":10,"glassDepth":100,"glassReflection":60,"glassAngle":0,"glassSplay":100,"glassReedWave":0,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"select","key":"glassStyle","label":"Glass Style","options":[{"value":"liquid","label":"Liquid"},{"value":"cross","label":"Cross Reeded"},{"value":"hammered","label":"Hammered"},{"value":"diamond","label":"Diamond Glass"},{"value":"hexagon","label":"Hexagon"},{"value":"ripple","label":"Ripple"},{"value":"crackle","label":"Ice Crackle"},{"value":"chevron","label":"Chevron Prism"},{"value":"seedy","label":"Seedy Bubbles"},{"value":"pixel","label":"Glass Pixel"},{"value":"jello","label":"Jello"},{"value":"fluted","label":"Fluted"}]},{"type":"slider","key":"fontSize","label":"Cell Size","min":5,"max":80,"step":1},{"type":"slider","key":"glassRefraction","label":"Bend","min":0,"max":200,"step":1},{"type":"slider","key":"glassDepth","label":"Depth","min":0,"max":200,"step":1},{"type":"slider","key":"glassDispersion","label":"Dispersion","min":0,"max":100,"step":1},{"type":"slider","key":"glassFrost","label":"Frost","min":0,"max":100,"step":1},{"type":"slider","key":"glassReflection","label":"Reflection","min":0,"max":100,"step":1},{"type":"slider","key":"glassAngle","label":"Angle","min":0,"max":360,"step":1},{"type":"slider","key":"glassSplay","label":"Splay","min":0,"max":200,"step":1},{"type":"slider","key":"glassReedWave","label":"Wave","min":0,"max":100,"step":1}]},{"id":"am_glass_seedy","name":"Seedy Bubbles","category":"glass","mode":"liquidglass","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"glassStyle":"seedy","glassFrost":20,"fontSize":45,"glassRefraction":110,"glassDepth":100,"glassDispersion":25,"glassReflection":60,"glassAngle":0,"glassSplay":100,"glassReedWave":0,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"select","key":"glassStyle","label":"Glass Style","options":[{"value":"liquid","label":"Liquid"},{"value":"cross","label":"Cross Reeded"},{"value":"hammered","label":"Hammered"},{"value":"diamond","label":"Diamond Glass"},{"value":"hexagon","label":"Hexagon"},{"value":"ripple","label":"Ripple"},{"value":"crackle","label":"Ice Crackle"},{"value":"chevron","label":"Chevron Prism"},{"value":"seedy","label":"Seedy Bubbles"},{"value":"pixel","label":"Glass Pixel"},{"value":"jello","label":"Jello"},{"value":"fluted","label":"Fluted"}]},{"type":"slider","key":"fontSize","label":"Cell Size","min":5,"max":80,"step":1},{"type":"slider","key":"glassRefraction","label":"Bend","min":0,"max":200,"step":1},{"type":"slider","key":"glassDepth","label":"Depth","min":0,"max":200,"step":1},{"type":"slider","key":"glassDispersion","label":"Dispersion","min":0,"max":100,"step":1},{"type":"slider","key":"glassFrost","label":"Frost","min":0,"max":100,"step":1},{"type":"slider","key":"glassReflection","label":"Reflection","min":0,"max":100,"step":1},{"type":"slider","key":"glassAngle","label":"Angle","min":0,"max":360,"step":1},{"type":"slider","key":"glassSplay","label":"Splay","min":0,"max":200,"step":1},{"type":"slider","key":"glassReedWave","label":"Wave","min":0,"max":100,"step":1}]},{"id":"am_glass_pixel","name":"Glass Pixel","category":"glass","mode":"liquidglass","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"glassStyle":"pixel","glassFrost":20,"fontSize":45,"glassRefraction":110,"glassDepth":100,"glassDispersion":25,"glassReflection":60,"glassAngle":0,"glassSplay":100,"glassReedWave":0,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"select","key":"glassStyle","label":"Glass Style","options":[{"value":"liquid","label":"Liquid"},{"value":"cross","label":"Cross Reeded"},{"value":"hammered","label":"Hammered"},{"value":"diamond","label":"Diamond Glass"},{"value":"hexagon","label":"Hexagon"},{"value":"ripple","label":"Ripple"},{"value":"crackle","label":"Ice Crackle"},{"value":"chevron","label":"Chevron Prism"},{"value":"seedy","label":"Seedy Bubbles"},{"value":"pixel","label":"Glass Pixel"},{"value":"jello","label":"Jello"},{"value":"fluted","label":"Fluted"}]},{"type":"slider","key":"fontSize","label":"Cell Size","min":5,"max":80,"step":1},{"type":"slider","key":"glassRefraction","label":"Bend","min":0,"max":200,"step":1},{"type":"slider","key":"glassDepth","label":"Depth","min":0,"max":200,"step":1},{"type":"slider","key":"glassDispersion","label":"Dispersion","min":0,"max":100,"step":1},{"type":"slider","key":"glassFrost","label":"Frost","min":0,"max":100,"step":1},{"type":"slider","key":"glassReflection","label":"Reflection","min":0,"max":100,"step":1},{"type":"slider","key":"glassAngle","label":"Angle","min":0,"max":360,"step":1},{"type":"slider","key":"glassSplay","label":"Splay","min":0,"max":200,"step":1},{"type":"slider","key":"glassReedWave","label":"Wave","min":0,"max":100,"step":1}]},{"id":"am_glass_jello","name":"Jello","category":"glass","mode":"liquidglass","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"glassStyle":"jello","glassFrost":18,"fontSize":58,"glassRefraction":130,"glassDispersion":50,"glassDepth":100,"glassSplay":100,"glassReflection":60,"glassAngle":0,"glassReedWave":0,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"select","key":"glassStyle","label":"Glass Style","options":[{"value":"liquid","label":"Liquid"},{"value":"cross","label":"Cross Reeded"},{"value":"hammered","label":"Hammered"},{"value":"diamond","label":"Diamond Glass"},{"value":"hexagon","label":"Hexagon"},{"value":"ripple","label":"Ripple"},{"value":"crackle","label":"Ice Crackle"},{"value":"chevron","label":"Chevron Prism"},{"value":"seedy","label":"Seedy Bubbles"},{"value":"pixel","label":"Glass Pixel"},{"value":"jello","label":"Jello"},{"value":"fluted","label":"Fluted"}]},{"type":"slider","key":"fontSize","label":"Cell Size","min":5,"max":80,"step":1},{"type":"slider","key":"glassRefraction","label":"Bend","min":0,"max":200,"step":1},{"type":"slider","key":"glassDepth","label":"Depth","min":0,"max":200,"step":1},{"type":"slider","key":"glassDispersion","label":"Dispersion","min":0,"max":100,"step":1},{"type":"slider","key":"glassFrost","label":"Frost","min":0,"max":100,"step":1},{"type":"slider","key":"glassReflection","label":"Reflection","min":0,"max":100,"step":1},{"type":"slider","key":"glassAngle","label":"Angle","min":0,"max":360,"step":1},{"type":"slider","key":"glassSplay","label":"Splay","min":0,"max":200,"step":1},{"type":"slider","key":"glassReedWave","label":"Wave","min":0,"max":100,"step":1}]},{"id":"am_waves","name":"Waves","category":"material","mode":"waves","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"fontSize":11,"waveChop":50,"waveSheen":65,"waveGrain":45,"waveWeave":0,"waveAngle":30,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"fontSize","label":"Wave Scale","min":3,"max":80,"step":1},{"type":"slider","key":"waveChop","label":"Chop","min":0,"max":100,"step":1},{"type":"slider","key":"waveSheen","label":"Sheen","min":0,"max":100,"step":1},{"type":"slider","key":"waveGrain","label":"Grain","min":0,"max":100,"step":1},{"type":"slider","key":"waveWeave","label":"Cross Weave","min":0,"max":100,"step":1},{"type":"slider","key":"waveAngle","label":"Direction","min":0,"max":360,"step":1}]},{"id":"am_oilpaint","name":"Oil Paint","category":"material","mode":"oilpaint","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"oilBrush":6,"oilDetail":100,"oilLevels":0,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"oilBrush","label":"Brush","min":1,"max":15,"step":1},{"type":"slider","key":"oilDetail","label":"Detail","min":0,"max":100,"step":1},{"type":"slider","key":"oilLevels","label":"Posterize","min":0,"max":8,"step":1}]},{"id":"am_watercolor","name":"Watercolor","category":"material","mode":"watercolor","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"wcWash":45,"wcWobble":40,"wcEdge":55,"wcGrain":30,"wcPigment":60,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"wcWash","label":"Wash","min":0,"max":100,"step":1},{"type":"slider","key":"wcWobble","label":"Wobble","min":0,"max":100,"step":1},{"type":"slider","key":"wcEdge","label":"Edge","min":0,"max":100,"step":1},{"type":"slider","key":"wcGrain","label":"Grain","min":0,"max":100,"step":1},{"type":"slider","key":"wcPigment","label":"Pigment","min":0,"max":100,"step":1}]},{"id":"am_chrome","name":"Chrome","category":"material","mode":"chrome","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"chTint":"steel","chBands":6,"chSmooth":50,"chLight":135,"chShine":60,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"select","key":"chTint","numericValue":false,"label":"Tint","options":[{"value":"steel","label":"Steel"},{"value":"gold","label":"Gold"},{"value":"copper","label":"Copper"},{"value":"mono","label":"Chrome"},{"value":"oilslick","label":"Oil Slick"}]},{"type":"slider","key":"chBands","label":"Bands","min":1,"max":20,"step":1},{"type":"slider","key":"chSmooth","label":"Smooth","min":0,"max":100,"step":1},{"type":"slider","key":"chLight","label":"Light","min":0,"max":360,"step":1},{"type":"slider","key":"chShine","label":"Shine","min":0,"max":100,"step":1}]},{"id":"am_thinfilm","name":"Thin-Film","category":"material","mode":"thinfilm","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"tfThickness":40,"tfBands":45,"tfSwirl":55,"tfSheen":80,"tfHue":0,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"tfThickness","label":"Thickness","min":0,"max":100,"step":1},{"type":"slider","key":"tfBands","label":"Bands","min":0,"max":100,"step":1},{"type":"slider","key":"tfSwirl","label":"Swirl","min":0,"max":100,"step":1},{"type":"slider","key":"tfSheen","label":"Sheen","min":0,"max":100,"step":1},{"type":"slider","key":"tfHue","label":"Hue","min":0,"max":360,"step":1}]},{"id":"am_marble","name":"Marble","category":"material","mode":"marble","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"marbleTheme":"source","marbleTurbulence":50,"marbleViscosity":40,"marbleDetail":60,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"select","key":"marbleTheme","numericValue":false,"label":"Palette","options":[{"value":"source","label":"Source Colors"},{"value":"monochrome","label":"Monochrome"},{"value":"oilspill","label":"Oil Spill"},{"value":"goldvein","label":"Gold Vein"}]},{"type":"slider","key":"marbleTurbulence","label":"Turbulence","min":0,"max":100,"step":1},{"type":"slider","key":"marbleViscosity","label":"Vein Scale","min":0,"max":100,"step":1},{"type":"slider","key":"marbleDetail","label":"Detail","min":0,"max":100,"step":20}]},{"id":"am_molten","name":"Molten Metal","category":"material","mode":"molten","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"_preset_moltenPalette":"","moltenFlow":55,"moltenViscosity":45,"moltenDrip":45,"moltenSheen":70,"moltenRelief":55,"moltenHeat":55,"moltenGrain":40,"moltenContrast":55,"moltenLight":135,"moltenColorA":"#160a06","moltenColorB":"#fff2c8","saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"presetSelect","key":"_preset_moltenPalette","label":"Presets","options":[{"value":"","label":"Default"},{"value":"Lava","label":"Lava"},{"value":"Molten Gold","label":"Molten Gold"},{"value":"Liquid Chrome","label":"Liquid Chrome"},{"value":"Copper Foundry","label":"Copper Foundry"},{"value":"Obsidian","label":"Obsidian"},{"value":"Candle Wax","label":"Candle Wax"},{"value":"Ember Storm","label":"Ember Storm"}],"patches":{"Lava":{"moltenPalette":"crimson","moltenFlow":75,"moltenViscosity":40,"moltenDrip":70,"moltenSheen":55,"moltenRelief":70,"moltenHeat":85,"moltenGrain":45,"moltenContrast":60,"moltenLight":135},"Molten Gold":{"moltenPalette":"gold","moltenFlow":55,"moltenViscosity":45,"moltenDrip":45,"moltenSheen":90,"moltenRelief":55,"moltenHeat":40,"moltenGrain":25,"moltenContrast":55,"moltenLight":135},"Liquid Chrome":{"moltenPalette":"mercury","moltenFlow":45,"moltenViscosity":65,"moltenDrip":30,"moltenSheen":100,"moltenRelief":45,"moltenHeat":5,"moltenGrain":10,"moltenContrast":65,"moltenLight":120},"Copper Foundry":{"moltenPalette":"copper","moltenFlow":50,"moltenViscosity":40,"moltenDrip":50,"moltenSheen":65,"moltenRelief":60,"moltenHeat":60,"moltenGrain":70,"moltenContrast":55,"moltenLight":150},"Obsidian":{"moltenPalette":"obsidian","moltenFlow":35,"moltenViscosity":50,"moltenDrip":35,"moltenSheen":85,"moltenRelief":65,"moltenHeat":15,"moltenGrain":20,"moltenContrast":75,"moltenLight":110},"Candle Wax":{"moltenPalette":"custom","moltenColorA":"#3a2410","moltenColorB":"#f7ebc4","moltenFlow":65,"moltenViscosity":30,"moltenDrip":90,"moltenSheen":30,"moltenRelief":45,"moltenHeat":25,"moltenGrain":30,"moltenContrast":40,"moltenLight":135},"Ember Storm":{"moltenPalette":"copper","moltenFlow":100,"moltenViscosity":80,"moltenDrip":55,"moltenSheen":60,"moltenRelief":75,"moltenHeat":100,"moltenGrain":55,"moltenContrast":65,"moltenLight":160}}},{"type":"slider","key":"moltenFlow","label":"Flow","min":0,"max":100,"step":1},{"type":"slider","key":"moltenViscosity","label":"Flow Scale","min":0,"max":100,"step":1},{"type":"slider","key":"moltenDrip","label":"Downward Pull","min":0,"max":100,"step":1},{"type":"slider","key":"moltenSheen","label":"Sheen","min":0,"max":100,"step":1},{"type":"slider","key":"moltenRelief","label":"Surface Depth","min":0,"max":100,"step":1},{"type":"slider","key":"moltenHeat","label":"Ember Glow","min":0,"max":100,"step":1},{"type":"slider","key":"moltenGrain","label":"Grain","min":0,"max":100,"step":1},{"type":"slider","key":"moltenContrast","label":"Tone Contrast","min":0,"max":100,"step":1},{"type":"slider","key":"moltenLight","label":"Light Angle","min":0,"max":360,"step":1},{"type":"color","key":"moltenColorA","label":"Dark Tone"},{"type":"color","key":"moltenColorB","label":"Bright Tone"}]},{"id":"am_crystallize","name":"Crystallize","category":"material","mode":"crystallize","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"crystalCells":24,"crystalJitter":70,"crystalOutline":0,"crystalSeed":0,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"crystalCells","label":"Cell Size","min":3,"max":200,"step":1},{"type":"slider","key":"crystalJitter","label":"Jitter","min":0,"max":100,"step":1},{"type":"slider","key":"crystalOutline","label":"Outline","min":0,"max":100,"step":1},{"type":"slider","key":"crystalSeed","label":"Seed","min":0,"max":100,"step":1}]},{"id":"am_emboss","name":"Emboss","category":"material","mode":"emboss","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":100,"embossDepth":100,"embossSweep":63,"embossShine":51,"embossDetail":1,"embossTint":"#c9cdd6","saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"embossDepth","label":"Depth","min":0,"max":100,"step":1},{"type":"slider","key":"embossSweep","label":"Sweep","min":-180,"max":180,"step":1},{"type":"slider","key":"embossShine","label":"Shine","min":0,"max":100,"step":1},{"type":"slider","key":"embossDetail","label":"Relief Detail","min":1,"max":6,"step":1},{"type":"color","key":"embossTint","label":"Metal Tint"}]},{"id":"am_oilpool","name":"Petrol Sheen","category":"material","mode":"oilpool","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":0,"sfx_oilpool_scale":1,"sfx_oilpool_bands":0.6,"sfx_oilpool_strength":0.6,"sfx_oilpool_islands":0,"sfx_oilpool_blendmode":0,"sfx_oilpool_seed":0,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"sfx_oilpool_scale","label":"Scale","min":0.3,"max":3,"step":0.01},{"type":"slider","key":"sfx_oilpool_bands","label":"Bands","min":0,"max":1,"step":0.01},{"type":"slider","key":"sfx_oilpool_strength","label":"Strength","min":0,"max":1,"step":0.01},{"type":"slider","key":"sfx_oilpool_islands","label":"Puddle Islands","min":0,"max":1,"step":0.01},{"type":"select","key":"sfx_oilpool_blendmode","label":"Blend Mode","numericValue":true,"options":[{"value":"0","label":"Normal"},{"value":"1","label":"Multiply"},{"value":"2","label":"Screen"},{"value":"3","label":"Overlay"},{"value":"4","label":"Soft Light"},{"value":"5","label":"Hard Light"},{"value":"6","label":"Color Dodge"},{"value":"7","label":"Color Burn"},{"value":"8","label":"Darken"},{"value":"9","label":"Lighten"},{"value":"10","label":"Difference"},{"value":"11","label":"Exclusion"},{"value":"12","label":"Luminosity"},{"value":"13","label":"Color"}]},{"type":"slider","key":"sfx_oilpool_seed","label":"Seed","min":0,"max":999,"step":1}]},{"id":"am_anodized","name":"Heat Tint","category":"material","mode":"anodized","defaults":{"coverage":100,"blendMode":"source-over","brightness":0,"invert":false,"contrast":0,"sfx_anodized_shift":0.18,"sfx_anodized_brush":0.5,"sfx_anodized_metal":0.6,"sfx_anodized_torch":0,"sfx_anodized_blendmode":0,"saturation":100,"hue":0,"invertImage":false,"animated":false,"animSpeed":3000,"animIntensity":60},"controls":[{"type":"slider","key":"sfx_anodized_shift","label":"Oxide Shift","min":0,"max":1,"step":0.01},{"type":"slider","key":"sfx_anodized_brush","label":"Brushing","min":0,"max":1,"step":0.01},{"type":"slider","key":"sfx_anodized_metal","label":"Metal","min":0,"max":1,"step":0.01},{"type":"slider","key":"sfx_anodized_torch","label":"Torch Rings","min":0,"max":1,"step":0.01},{"type":"select","key":"sfx_anodized_blendmode","label":"Blend Mode","numericValue":true,"options":[{"value":"0","label":"Normal"},{"value":"1","label":"Multiply"},{"value":"2","label":"Screen"},{"value":"3","label":"Overlay"},{"value":"4","label":"Soft Light"},{"value":"5","label":"Hard Light"},{"value":"6","label":"Color Dodge"},{"value":"7","label":"Color Burn"},{"value":"8","label":"Darken"},{"value":"9","label":"Lighten"},{"value":"10","label":"Difference"},{"value":"11","label":"Exclusion"},{"value":"12","label":"Luminosity"},{"value":"13","label":"Color"}]}]}];
  const EFFECT_MAP = new Map();
  for (let i = 0; i < EFFECTS.length; i++) {
    EFFECT_MAP.set(EFFECTS[i].id, EFFECTS[i]);
  }

  const baseStateTemplate = stateMod.createDefaultState();
  const DUMMY_IMAGE_DATA = { data: new Uint8ClampedArray(4), width: 1, height: 1 };

  // Performance tier classification for adaptive preview scaling (Exports ALWAYS run at 100% full 1.0 scale)
  const HEAVY_CPU_MODES = new Set([
    "oilpaint", "watercolor", "sketch", "crystallize", "lowpoly", "pointillize",
    "mezzotint", "pixelsort", "engraving", "specimen", "keycap",
    "isoextrude", "flowfield", "silkscreen", "ukiyoe", "charcoal", "pastel",
    "sumie", "gouache", "stainedglass", "woodcut", "linocut", "mosaic",
    "3d", "retrostitch", "cutout", "asciiStudio", "popart", "emboss", "smudge"
  ]);
  const CHAR_GRID_MODES = new Set([
    "characters", "block-chars", "dots", "mixed", "braille", "pixel", "cross",
    "diamond", "lines", "diagonal", "disco", "schematic", "shapes", "crosshatch", "contour"
  ]);

  let outCanvas = null;
  let outCtx = null;
  let outEpoch = 0;

  let sampleCanvas = null;
  let sampleCtx = null;

  let plateCanvas = null;
  let plateCtx = null;
  let cachedPlateSource = null;
  let cachedPlateW = 0;
  let cachedPlateH = 0;
  let cachedPlateBlur = 0;
  let cachedPlateInv = false;

  let preCanvas = null;
  let preCtx = null;

  let cachedImgSource = null;
  let cachedImgEpoch = -1;
  let cachedImgW = 0;
  let cachedImgH = 0;
  let cachedImgData = null;

  let cachedEdgeImgData = null;
  let cachedEdgeData = null;

  // Interactive drag tracking + automatic crisp settle timer
  let lastPatchSig = "";
  let lastEffectId = "";
  let lastInteractTs = 0;
  let settleTimer = null;
  let lastFrameKey = "";

  function markInteraction() {
    lastInteractTs = (typeof performance !== "undefined" ? performance.now() : Date.now());
    if (settleTimer) clearTimeout(settleTimer);
    settleTimer = setTimeout(function () {
      settleTimer = null;
      lastFrameKey = "";
      if (typeof globalThis.__grainrad_requestSettledRender === "function") {
        globalThis.__grainrad_requestSettledRender();
      }
    }, 145);
  }

  let _sobelLum = null, _sobelEdges = null, _sobelDirs = null;
  function computeSobelEdges(imgData, w, h) {
    if (cachedEdgeImgData === imgData && cachedEdgeData) return cachedEdgeData;
    const src = imgData.data;
    const n = w * h;
    if (!_sobelLum || _sobelLum.length !== n) {
      _sobelLum = new Float32Array(n);
      _sobelEdges = new Float32Array(n);
      _sobelDirs = new Uint8Array(n);
    }
    const lum = _sobelLum;
    for (let i = 0, p = 0; i < n; i++, p += 4) {
      lum[i] = (0.299 * src[p] + 0.587 * src[p + 1] + 0.114 * src[p + 2]) / 255;
    }
    const edges = _sobelEdges;
    const dirs = _sobelDirs;
    edges.fill(0);
    dirs.fill(0);
    for (let y = 1; y < h - 1; y++) {
      const row = y * w;
      for (let x = 1; x < w - 1; x++) {
        const idx = row + x;
        const gx = -lum[idx - w - 1] + lum[idx - w + 1] - 2 * lum[idx - 1] + 2 * lum[idx + 1] - lum[idx + w - 1] + lum[idx + w + 1];
        const gy = -lum[idx - w - 1] - 2 * lum[idx - w] - lum[idx - w + 1] + lum[idx + w - 1] + 2 * lum[idx + w] + lum[idx + w + 1];
        const mag = Math.min(1, Math.hypot(gx, gy));
        edges[idx] = mag;
        const ang = ((Math.atan2(gy, gx) * 180 / Math.PI) + 180) % 180;
        dirs[idx] = ang < 22.5 || ang >= 157.5 ? 1 : ang < 67.5 ? 2 : ang < 112.5 ? 3 : 4;
      }
    }
    cachedEdgeImgData = imgData;
    cachedEdgeData = { data: edges, ridge: edges, dirs: dirs, width: w, height: h };
    return cachedEdgeData;
  }

  function getSampledImageData(src, w, h, canCache, srcEpoch) {
    if (canCache && cachedImgSource === src && cachedImgEpoch === srcEpoch && cachedImgW === w && cachedImgH === h && cachedImgData) {
      return cachedImgData;
    }
    if (!sampleCanvas) {
      sampleCanvas = document.createElement("canvas");
      sampleCtx = sampleCanvas.getContext("2d", { willReadFrequently: true });
    }
    if (sampleCanvas.width !== w || sampleCanvas.height !== h) {
      sampleCanvas.width = w;
      sampleCanvas.height = h;
    } else {
      sampleCtx.clearRect(0, 0, w, h);
    }
    sampleCtx.drawImage(src, 0, 0, w, h);
    const data = sampleCtx.getImageData(0, 0, w, h);
    if (canCache) {
      cachedImgSource = src;
      cachedImgEpoch = srcEpoch;
      cachedImgW = w;
      cachedImgH = h;
      cachedImgData = data;
    }
    return data;
  }

  function isAnimated(effectId, effectsObj) {
    const meta = EFFECT_MAP.get(effectId);
    if (!meta) return false;
    const u = (effectsObj && effectsObj.settings && effectsObj.settings.am && effectsObj.settings.am[effectId]) || {};
    if (u.animated) return true;
    if (meta.mode === "dither" && u.ditherAnimate) return true;
    if (meta.mode === "asciiStudio" && u.asciiAnimPreset && u.asciiAnimPreset !== "off") return true;
    return false;
  }

  function computePreviewScale(mode, maxDim, isMovingStream, isDragging) {
    let targetMax = 960;
    if (HEAVY_CPU_MODES.has(mode)) {
      targetMax = (isDragging || isMovingStream) ? 440 : 700;
    } else if (CHAR_GRID_MODES.has(mode)) {
      targetMax = (isDragging || isMovingStream) ? 580 : 860;
    } else {
      targetMax = (isDragging || isMovingStream) ? 740 : 980;
    }
    if (maxDim <= targetMax) return 1;
    return Math.max(0.15, targetMax / maxDim);
  }

  let canvasEpochGen = 1;

  function renderEffect(effectId, source, width, height, timeSec, effectsObj, grainradSettings, isExportArg, forcedScaleArg) {
    const meta = EFFECT_MAP.get(effectId);
    if (!meta || !source || width <= 0 || height <= 0) return null;

    const storeState = globalThis.__grainrad_store && globalThis.__grainrad_store.getState ? globalThis.__grainrad_store.getState() : null;
    const isExport = !!(isExportArg || (storeState && storeState.export && storeState.export.isExporting));

    const userPatch = (effectsObj && effectsObj.settings && effectsObj.settings.am && effectsObj.settings.am[effectId]) || {};

    const patchSig = JSON.stringify(userPatch);

    if (!isExport) {
      if (effectId === lastEffectId && patchSig !== lastPatchSig) {
        markInteraction();
      }
      lastEffectId = effectId;
      lastPatchSig = patchSig;
    }

    const now = (typeof performance !== "undefined" ? performance.now() : Date.now());
    const isDragging = !isExport && (now - lastInteractTs < 140);

    const isVideoSrc = (typeof HTMLVideoElement !== "undefined" && source instanceof HTMLVideoElement);
    const isCanvasSrc = (typeof HTMLCanvasElement !== "undefined" && source instanceof HTMLCanvasElement) ||
                        (typeof OffscreenCanvas !== "undefined" && source instanceof OffscreenCanvas);
    const isStaticImg = (typeof HTMLImageElement !== "undefined" && source instanceof HTMLImageElement);

    const animOn = !!(userPatch.animated || userPatch.ditherAnimate || (userPatch.asciiAnimPreset && userPatch.asciiAnimPreset !== "off"));
    const mediaPaused = !!(storeState && storeState.mediaPaused);
    const inpType = storeState && storeState.input ? storeState.input.type : "image";
    const isLiveTex = !!(isCanvasSrc && source.__txLive);
    const isMovingStream = !isExport && !mediaPaused && (
      animOn ||
      (isVideoSrc && !source.paused) ||
      inpType === "gif" ||
      inpType === "webcam" ||
      inpType === "model3d" ||
      isLiveTex
    );

    const maxDim = Math.max(width, height);
    const autoScale = computePreviewScale(meta.mode, maxDim, isMovingStream, isDragging);
    const hasForced = !isExport && typeof forcedScaleArg === "number" && forcedScaleArg > 0 && forcedScaleArg <= 1.001;
    // Scale-aware renderers scale cell/line spacing proportionally with renderScale (fast + identical at Full/Half/Third/Quarter!).
    // Fixed-pixel CPU renderers render at a constant reference scale so Full/Half/Third/Quarter ONLY lower output resolution, never altering look!
    const TRUE_SCALE_AWARE_MODES = renderEffect._scaleAware || (renderEffect._scaleAware = new Set([
      "lines", "diagonal", "cross", "diamond", "shapes", "disco", "keycap", "forms",
      "engraving", "stippling", "risograph", "crt", "liquidglass", "waves",
      "frostedglass", "glassorb", "flutedglass", "stainedglass", "vitrine", "prism", "lens", "lensdistort",
      "motionblur", "radialblur", "rgbsplit", "duotone", "edgeglow", "posterize", "scanline", "thermal",
      "emboss", "beacon", "starburst", "warpbloom", "lofi", "molten", "chrome", "thinfilm", "marble",
      "oilpaint", "crystallize", "pinch", "spherize", "twirl", "ripple", "zigzag", "polar", "shear",
      "smudge", "glitch", "datamosh", "ukiyoe", "neongrid", "ledmatrix", "crosshatch", "mezzotint", "pointillize"
    ]));
    const isShaderMode = Boolean(__req(85537)?.isShaderFxMode?.(meta.mode));
    let renderScale = 1;
    if (!isExport) {
      if (hasForced) {
        if (TRUE_SCALE_AWARE_MODES.has(meta.mode) || isShaderMode) {
          renderScale = forcedScaleArg;
        } else {
          renderScale = Math.min(1, 840 / Math.max(1, maxDim));
        }
      } else {
        renderScale = autoScale;
      }
    }
    const rw = Math.max(1, Math.round(width * renderScale));
    const rh = Math.max(1, Math.round(height * renderScale));

    const adv = grainradSettings && grainradSettings.advanced;
    const advBlur = (adv && adv.blur) || 0;
    const advInvert = !!(adv && adv.invert);

    // Track dynamic source identity so unchanged frames memoize in 0.00ms!
    let srcFrameToken = "img";
    let srcEpochNum = 0;
    if (isVideoSrc) {
      srcFrameToken = "vid:" + Math.round((source.currentTime || 0) * 120);
      srcEpochNum = ++canvasEpochGen;
    } else if (isCanvasSrc) {
      if (inpType === "gif" || inpType === "model3d" || isLiveTex) {
        if (!mediaPaused || typeof source.__amFixedEpoch !== "number") {
          source.__amFixedEpoch = ++canvasEpochGen;
        }
        srcEpochNum = source.__amFixedEpoch;
      } else {
        // Paint Studio canvas: bump epoch when Paint Studio marks dirty or on sync
        srcEpochNum = source.__psEpoch || 1;
      }
      srcFrameToken = "cvs:" + srcEpochNum;
    }

    const timeBucket = animOn ? Math.round((timeSec || 0) * 60) : 0;
    const frameKey = !isExport
      ? (effectId + "|" + rw + "x" + rh + "|" + srcFrameToken + "|" + timeBucket + "|" + advBlur + "|" + (advInvert ? 1 : 0) + "|" + patchSig)
      : "";

    if (!isExport && outCanvas && cachedPlateSource === source && frameKey === lastFrameKey && outCanvas.width === rw && outCanvas.height === rh) {
      return outCanvas;
    }

    if (!outCanvas) {
      outCanvas = document.createElement("canvas");
      outCtx = outCanvas.getContext("2d");
    }
    if (outCanvas.width !== rw || outCanvas.height !== rh) {
      outCanvas.width = rw;
      outCanvas.height = rh;
    }

    // Prepare pre-scaled plate for static images (or Blur/Invert preprocessing) so 4K images aren't re-decoded every frame!
    let effectiveSource = source;
    if (isStaticImg && !isExport && (maxDim > Math.max(rw, rh, 1024) || advBlur > 0 || advInvert)) {
      const pw = Math.max(rw, Math.min(width, 1024));
      const ph = Math.max(rh, Math.round(height * (pw / width)));
      if (!plateCanvas) {
        plateCanvas = document.createElement("canvas");
        plateCtx = plateCanvas.getContext("2d");
      }
      if (cachedPlateSource !== source || cachedPlateW !== pw || cachedPlateH !== ph || cachedPlateBlur !== advBlur || cachedPlateInv !== advInvert) {
        plateCanvas.width = pw;
        plateCanvas.height = ph;
        plateCtx.save();
        plateCtx.clearRect(0, 0, pw, ph);
        if (advBlur > 0 || advInvert) {
          const filters = [];
          if (advBlur > 0) filters.push("blur(" + (advBlur * (pw / width)) + "px)");
          if (advInvert) filters.push("invert(1)");
          plateCtx.filter = filters.join(" ");
        }
        plateCtx.drawImage(source, 0, 0, pw, ph);
        plateCtx.restore();
        cachedPlateSource = source;
        cachedPlateW = pw;
        cachedPlateH = ph;
        cachedPlateBlur = advBlur;
        cachedPlateInv = advInvert;
        if (texMod && texMod.bumpSourceFrame) texMod.bumpSourceFrame(plateCanvas);
      }
      effectiveSource = plateCanvas;
    } else {
      cachedPlateSource = source;
      if (advBlur > 0 || advInvert) {
        if (!preCanvas) {
          preCanvas = document.createElement("canvas");
          preCtx = preCanvas.getContext("2d");
        }
        const pw = isExport ? width : rw;
        const ph = isExport ? height : rh;
        if (preCanvas.width !== pw || preCanvas.height !== ph) {
          preCanvas.width = pw;
          preCanvas.height = ph;
        }
        const filters = [];
        if (advBlur > 0) filters.push("blur(" + (advBlur * (pw / width)) + "px)");
        if (advInvert) filters.push("invert(1)");
        preCtx.save();
        preCtx.clearRect(0, 0, pw, ph);
        preCtx.filter = filters.join(" ");
        preCtx.drawImage(source, 0, 0, pw, ph);
        preCtx.restore();
        effectiveSource = preCanvas;
        if (texMod && texMod.bumpSourceFrame) texMod.bumpSourceFrame(preCanvas);
      } else if (isCanvasSrc && texMod && texMod.bumpSourceFrame) {
        if (source.__lastBumpedEpoch !== srcEpochNum) {
          source.__lastBumpedEpoch = srcEpochNum;
          texMod.bumpSourceFrame(source);
        }
      }
    }

    const st = Object.assign({}, baseStateTemplate, meta.defaults, userPatch);
    st.postEffects = baseStateTemplate.postEffects;
    st.renderMode = meta.mode;
    st.source = effectiveSource;
    st._bgFrameSource = effectiveSource;
    st.sourceW = width;
    st.sourceH = height;
    st.mode = (isVideoSrc || isMovingStream) ? "video" : "image";

    if (typeof st.asciiShapeCombo === "string") {
      st.asciiShapeCombo = st.asciiShapeCombo.split(",").filter(Boolean);
    }
    if (meta.mode === "datamosh") {
      st.dmPalette = [
        st.dmPalette_0 || "#100a1e",
        st.dmPalette_1 || "#7a2ea8",
        st.dmPalette_2 || "#ff6a3d",
        st.dmPalette_3 || "#ffe9c7"
      ];
    }

    const isRep = regMod.isReplacementMode(meta.mode);
    if (isRep) {
      st.imageData = DUMMY_IMAGE_DATA;
      st._imgW = rw;
      st._imgH = rh;
      st.edgeData = null;
    } else {
      // Sample compact ImageData in preview (74247 maps _imgW/_imgH proportionally to sourceW*ei)
      const maxSamp = isExport ? Math.max(width, height) : Math.min(Math.max(rw, rh), 640);
      const sScale = Math.max(rw, rh) > maxSamp ? (maxSamp / Math.max(rw, rh)) : 1;
      const sw = Math.max(1, Math.round(rw * sScale));
      const sh = Math.max(1, Math.round(rh * sScale));
      const canCacheImg = isStaticImg || (isCanvasSrc && !isMovingStream);
      const imgData = getSampledImageData(effectiveSource, sw, sh, canCacheImg, srcEpochNum + (advBlur * 1000) + (advInvert ? 50000 : 0));
      st.imageData = imgData;
      st._imgW = sw;
      st._imgH = sh;
      st.edgeData = (st.edgeEmphasis > 0) ? computeSobelEdges(imgData, sw, sh) : null;
    }

    outCtx.save();
    outCtx.setTransform(1, 0, 0, 1, 0, 0);
    outCtx.globalAlpha = 1;
    outCtx.globalCompositeOperation = "source-over";
    outCtx.clearRect(0, 0, rw, rh);
    outCtx.restore();

    const timeMs = animOn ? (timeSec || 0) * 1000 : 0;

    try {
      renderMod.render(st, outCanvas, outCtx, effectiveSource, null, timeMs, renderScale);
    } catch (err) {
      console.error("[am-effects] render error on " + effectId + ":", err);
      return null;
    }

    outCanvas.__amEpoch = ++outEpoch;
    if (!isExport) {
      lastFrameKey = frameKey;
    }
    return outCanvas;
  }

  globalThis.__amEngine = {
    categories: CATEGORIES,
    effects: EFFECTS,
    getEffectMeta: function (id) { return EFFECT_MAP.get(id) || null; },
    isAnimated: isAnimated,
    notifyInteraction: markInteraction,
    render: renderEffect
  };
})();
