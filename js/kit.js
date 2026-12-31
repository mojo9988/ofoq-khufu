// أدوات بناء أشكال low-poly: كل حاجة هنا هندسة بالكود، مفيش ملفات موديلات
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';

let seed = 1234567;
export const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
export const rr = (a, b) => a + (b - a) * rnd();
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

const _c = new THREE.Color();
export const col = h => (h && h.isColor) ? h : new THREE.Color(h);
// يلوّن كل مثلث لوحده، مع فرق بسيط بين المثلثات
export function paint(geo, color, vary = 0.05, quad = false) {
  let g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute('uv'); g.deleteAttribute('normal');
  const p = g.attributes.position, n = p.count, a = new Float32Array(n * 3);
  const fixed = typeof color === 'function' ? null : col(color);
  const q = quad ? 6 : 3; // quad: كل مثلثين جنب بعض ياخدوا لون واحد
  for (let i = 0; i < n; i += q) {
    let x = 0, y = 0, z = 0; for (let j = 0; j < q; j++) { x += p.getX(i + j) / q; y += p.getY(i + j) / q; z += p.getZ(i + j) / q; }
    _c.copy(fixed || col(color(x, y, z, i / 3)));
    const k = 1 + (rnd() - .5) * 2 * vary;
    for (let j = 0; j < q; j++) { a[(i + j) * 3] = _c.r * k; a[(i + j) * 3 + 1] = _c.g * k; a[(i + j) * 3 + 2] = _c.b * k; }
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.computeVertexNormals();
  return g;
}
export const merge = list => mergeGeometries(list.flat(), false);
export function at(g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s));
  g.applyMatrix4(m); return g;
}
export function tint(geo, c) {
  const g = geo.clone(), a = g.attributes.color, k = col(c);
  for (let i = 0; i < a.count; i++) a.setXYZ(i, a.getX(i) * k.r, a.getY(i) * k.g, a.getZ(i) * k.b);
  return g;
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const hull = (pts, color, vary) => paint(new ConvexGeometry(pts.map(p => V(...p))), color, vary);
// صندوق مشطوف الحواف، مع خشونة اختيارية كأنه منحوت باليد
export function block(w, h, d, bev, color, rough = 0, vary) {
  const pts = [], a = w / 2, b = h / 2, c = d / 2;
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    const j = () => rough ? (rnd() - .5) * rough : 0, jx = j(), jy = j(), jz = j();
    pts.push([sx * (a - bev) + jx, sy * (b - bev) + jy, sz * c + jz], [sx * (a - bev) + jx, sy * b + jy, sz * (c - bev) + jz], [sx * a + jx, sy * (b - bev) + jy, sz * (c - bev) + jz]);
  }
  return hull(pts, color, vary);
}
export const box = (w, h, d, color, vary) => paint(new THREE.BoxGeometry(w, h, d), color, vary);
// لوفت: حلقات [y, نصف العرض, نصف العمق, إزاحة x, إزاحة z] بمقطع مثمّن
export function loft(rings, color, { c = .55, n = 0, cap = true, vary } = {}) {
  const prof = n ? Array.from({ length: n }, (_, i) => { const a = (i + .5) / n * Math.PI * 2; return [Math.cos(a), Math.sin(a)]; })
    : [[1, -c], [1, c], [c, 1], [-c, 1], [-1, c], [-1, -c], [-c, -1], [c, -1]];
  const R = rings.map(([y, rx, rz = rx, ox = 0, oz = 0]) => prof.map(([a, b]) => [ox + a * rx, y, oz + b * rz]));
  const o = [], t = (a, b, d) => o.push(...a, ...b, ...d), N = prof.length, up = rings[rings.length - 1][0] > rings[0][0];
  const tri = up ? t : (a, b, d) => t(a, d, b);
  for (let i = 0; i < R.length - 1; i++) for (let k = 0; k < N; k++) {
    const a = R[i][k], b = R[i][(k + 1) % N], d = R[i + 1][(k + 1) % N], e = R[i + 1][k];
    tri(a, d, b); tri(a, e, d);
  }
  if (cap) for (let k = 1; k < N - 1; k++) { tri(R[0][0], R[0][k], R[0][k + 1]); const T = R[R.length - 1]; tri(T[0], T[k + 1], T[k]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o, 3));
  return paint(g, color, vary, true);
}
export function tris(list, color, vary, quad) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list.flat(2), 3)); return paint(g, color, vary, quad);
}
// أسطوانة بين نقطتين
export function rod(a, b, r0, r1, color, n = 6) {
  const A = V(...a), B = V(...b), L = A.distanceTo(B), g = new THREE.CylinderGeometry(r1, r0, L, n, 1);
  g.translate(0, L / 2, 0);
  g.applyMatrix4(new THREE.Matrix4().compose(A, new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), B.sub(A).normalize()), V(1, 1, 1)));
  return paint(g, color);
}

/* ---------- المواد ---------- */
export const SUN = new THREE.Vector3(-.86, .40, .33).normalize();
export const FOG = { color: '#e3c8a0', sun: '#ffdca6', density: .0021 };
export const time = { value: 0 };
{ // ضباب بيدفى ناحية الشمس وبيخف كل ما نطلع لفوق
  const f = v => { const c = new THREE.Color(v); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; };
  const s = `vec3(${SUN.x.toFixed(4)},${SUN.y.toFixed(4)},${SUN.z.toFixed(4)})`;
  THREE.ShaderChunk.fog_pars_vertex = `#ifdef USE_FOG\n varying float vFogDepth; varying vec3 vFogW;\n#endif`;
  THREE.ShaderChunk.fog_vertex = `#ifdef USE_FOG\n vFogDepth=-mvPosition.z; vFogW=transpose(mat3(viewMatrix))*mvPosition.xyz;\n#endif`;
  THREE.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG\n uniform vec3 fogColor; uniform float fogDensity; varying float vFogDepth; varying vec3 vFogW;\n#endif`;
  THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
    float fd=length(vFogW); float fy=max(cameraPosition.y+vFogW.y*.6,0.);
    float ff=1.-exp(-fd*fogDensity*(.22+.78*exp(-fy/38.)));
    float fs=pow(max(dot(vFogW/max(fd,.001),${s}),0.),3.);
    gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(fogColor,${f(FOG.sun)}*1.15,fs),clamp(ff,0.,.86+.14*smoothstep(900.,1700.,fd)));
  #endif`;
}
function rim(m, k = .55, sway = false) {
  m.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
      float rimF=pow(1.-saturate(dot(normalize(vViewPosition),normal)),3.);
      outgoingLight+=rimF*${k.toFixed(2)}*vec3(1.,.72,.46)*(diffuseColor.rgb+.06);
      #include <opaque_fragment>`);
    if (sway) {
      s.uniforms.uT = time;
      s.vertexShader = 'attribute float sway; uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec3 wp=vec3(modelMatrix[3].xyz); 
        #ifdef USE_INSTANCING
          wp+=instanceMatrix[3].xyz;
        #endif
        float ph=uT*2.6+wp.x*.7+wp.z*.4; transformed.z+=sway*(sin(ph-sway*3.2)*.28+.12); transformed.y+=sway*cos(ph-sway*2.4)*.07; }`);
    }
  };
  m.customProgramCacheKey = () => 'rim' + k + sway;
  return m;
}
const base = { vertexColors: true, flatShading: true, roughness: .95, metalness: 0 };
export const MAT = {
  flat: rim(new THREE.MeshStandardMaterial({ ...base })),
  skin: rim(new THREE.MeshStandardMaterial({ ...base, roughness: .62 }), .8),
  ground: new THREE.MeshStandardMaterial({ ...base }),
  leaf: rim(new THREE.MeshStandardMaterial({ ...base, side: THREE.DoubleSide, emissive: '#1c2a10', emissiveIntensity: .6 }), .3),
  cloth: rim(new THREE.MeshStandardMaterial({ ...base, side: THREE.DoubleSide }), .3, true),
  gold: new THREE.MeshStandardMaterial({ color: '#ffc247', flatShading: true, roughness: .32, metalness: .55, emissive: '#7a4300', emissiveIntensity: .5 }),
};
// رمل ناعم: موج خفيف من الريح ولون مش ثابت، كله في الشيدر من غير صور
export const SAND = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
SAND.onBeforeCompile = s => {
  s.vertexShader = 'varying vec3 vS;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vS=position;');
  s.fragmentShader = `varying vec3 vS;
    float sH(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
    float sN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sH(i),sH(i+vec2(1,0)),f.x),mix(sH(i+vec2(0,1)),sH(i+vec2(1,1)),f.x),f.y);}\n` + s.fragmentShader
    .replace('#include <color_fragment>', `#include <color_fragment>
      float sd=length(vViewPosition),sk=smoothstep(.04,.14,diffuseColor.r-diffuseColor.b)*smoothstep(-.02,.05,diffuseColor.r-diffuseColor.g);
      float s1=sN(vS.xz*.16),s2=sN(vS.xz*.9+7.); diffuseColor.rgb*=1.+((s1-.5)*.20+(s2-.5)*.09)*sk;`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { float w=s1*5.+s2*1.1, ph=dot(vS.xz,vec2(4.6,1.7))+w*2.2, am=sk*smoothstep(38.,6.,sd)*smoothstep(.30,.62,s1+.15)*.20; float c=cos(ph); 
        vec3 dn=vec3(4.6,0.,1.7)*.2*c*am; normal=normalize(normal-(viewMatrix*vec4(dn,0.)).xyz); }`);
};
// حجر ناعم الحواف للعواميد
export const SMOOTH = rim(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, metalness: 0 }), .4);
{ const f = SMOOTH.onBeforeCompile; SMOOTH.onBeforeCompile = s => { f(s); s.vertexShader = 'varying vec3 vS;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vS=position;'); // عروق وبقع خفيفة زي الحجر القديم
  s.fragmentShader = `varying vec3 vS;float sH(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}float sN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(sH(i),sH(i+vec3(1,0,0)),f.x),mix(sH(i+vec3(0,1,0)),sH(i+vec3(1,1,0)),f.x),f.y),mix(mix(sH(i+vec3(0,0,1)),sH(i+vec3(1,0,1)),f.x),mix(sH(i+vec3(0,1,1)),sH(i+vec3(1)),f.x),f.y),f.z);}\n` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    diffuseColor.rgb*=1.+(sN(vS*vec3(.7,1.6,.7))-.5)*.24+(sN(vS*vec3(2.,9.,2.))-.5)*.12;`); }; SMOOTH.customProgramCacheKey = () => 'smooth'; }
const _o = new THREE.Object3D();
export function inst(geo, mat, list, { cast = true, receive = true } = {}) {
  const m = new THREE.InstancedMesh(geo, mat, list.length);
  list.forEach((e, i) => {
    _o.position.set(...e.p); _o.rotation.set(...(e.r || [0, 0, 0]), 'YXZ');
    const s = e.s ?? 1; typeof s === 'number' ? _o.scale.setScalar(s) : _o.scale.set(...s);
    _o.updateMatrix(); m.setMatrixAt(i, _o.matrix); if (e.c) m.setColorAt(i, col(e.c));
  });
  m.castShadow = cast; m.receiveShadow = receive; m.frustumCulled = false; return m;
}
