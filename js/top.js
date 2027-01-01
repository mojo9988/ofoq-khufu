// قمة الهرم: الدور اللي شغالين عليه أرضه مبنية وفيها فتحات، ولما يتقفل يعلى دور جديد فوقيه
import * as THREE from 'three';
import { block, box, inst, rr, ss, MAT, tris } from './kit.js';
import { TOP, CH, H, half } from './world.js';
const geo = ['#e9bd84', '#dfae74', '#f2cb95'].map(c => block(1, 1, 1, .045, c, .03, .05)), HT = 1.8, SZ = 27;
// قناع الفتحات: صورة صغيرة بتقول للأرض تتخرم فين
const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const g2 = cv.getContext('2d'); g2.fillRect(0, 0, 1024, 1024); const mask = new THREE.CanvasTexture(cv); mask.flipY = false; mask.generateMipmaps = false; mask.minFilter = THREE.LinearFilter; const uF = { value: 1e9 };
const FLOOR = MAT.flat.clone(); { const f = MAT.flat.onBeforeCompile; FLOOR.onBeforeCompile = s => { f(s); s.uniforms.mk = { value: mask }; s.uniforms.uF = uF; s.vertexShader = 'varying vec3 vM;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  { vec4 q=vec4(transformed,1.);
  #ifdef USE_INSTANCING
    q=instanceMatrix*q;
  #endif
  vM=(modelMatrix*q).xyz; }`); s.fragmentShader = 'varying vec3 vM;uniform sampler2D mk;uniform float uF;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  if(vM.y>uF-2.2&&texture2D(mk,vM.xz/${(SZ * 2).toFixed(1)}+.5).r>.5)discard;`); }; FLOOR.customProgramCacheKey = () => 'floor'; }
export class Top {
  constructor(scene) {
    this.g = new THREE.Group(); scene.add(this.g); this.rows = []; this.floor = TOP; const p = [], sq = (y, h) => [[-h, y, -h], [h, y, -h], [h, y, h], [-h, y, h]];
    for (let y = TOP + CH; y <= H - 2; y += CH) { const s = sq(y, half(y)); for (let i = 0; i < 4; i++) p.push(...s[i], ...s[(i + 1) % 4]); } for (const c of sq(TOP, half(TOP))) p.push(...c, 0, H, 0);
    this.wire = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)), new THREE.LineBasicMaterial({ color: '#ffe9b8', transparent: true, opacity: .8, fog: false })); this.wire.visible = false; scene.add(this.wire);
  }
  // بلاط السطح: كل حجر باين لوحده
  pave() { if (this.pv) { this.g.remove(...this.pv); this.pv[0].dispose?.(); } const h = half(this.floor) - .15, l = []; let z = -h; while (z < h - .3) { const d = Math.min(rr(1.9, 2.7), h - z); let x = -h; while (x < h - .3) { const w = h - x < 4 ? h - x : rr(2.2, 3.7), k = rr(.93, 1.05); l.push({ p: [x + w / 2, -.1, z + d / 2], r: [0, 0, 0], s: [w - .06, .3 * k, d - .06] }); x += w; } z += d; }
    const b = new THREE.Mesh(box(2 * h, .04, 2 * h, '#94643c', 0), FLOOR), m = inst(geo[2], FLOOR, l), c = new THREE.Color(); for (let i = 0; i < l.length; i++) m.setColorAt(i, c.setHSL(.085, .1, rr(.8, .98))); m.castShadow = false; m.receiveShadow = b.receiveShadow = true; m.renderOrder = -1; const g = [m, b]; for (const q of g) q.position.y = this.floor; this.pv = g; this.g.add(...g); }
  // فتحات الدور الحالي: خرم في الأرض وحيطانه وقاعه
  pits(l) { g2.fillStyle = '#000'; g2.fillRect(0, 0, 1024, 1024); if (this.pg) { this.g.remove(this.pg); this.pg.geometry.dispose(); this.pg = null; } uF.value = l.length ? this.floor : 1e9; const t = [], k = 1024 / SZ / 2; for (const q of l) { const p = q.p; g2.fillStyle = '#fff'; g2.beginPath(); for (const v of p) g2.lineTo(v[0] * k + 512, v[1] * k + 512); g2.closePath(); g2.fill(); for (const v of THREE.ShapeUtils.triangulateShape(p.map(v => new THREE.Vector2(v[0], v[1])), [])) { const a = v.map(i => [p[i][0], -HT, p[i][1]]); t.push(a, [a[0], a[2], a[1]]); } for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[j], b = p[i], A = [a[0], .06, a[1]], B = [b[0], .06, b[1]], C = [b[0], -HT, b[1]], D = [a[0], -HT, a[1]]; t.push([A, B, C], [A, C, D], [A, C, B], [A, D, C]); } } mask.needsUpdate = true; if (!t.length) return; this.pg = new THREE.Mesh(tris(t, (x, y) => y < -HT + .05 ? '#3d2517' : '#8d5f3a', .07), MAT.flat); this.pg.receiveShadow = true; this.pg.position.y = this.floor; this.g.add(this.pg); }
  z(c) { return half(TOP + c * CH + CH / 2) - 1.5; }
  set(n) { this.pf = -1; for (const r of this.rows) this.g.remove(r.g); this.rows = []; this.floor = TOP; for (let i = 0; i < n; i++) this.grow(i, true); }
  grow(c, now) {
    const g = new THREE.Group(), h = this.z(c) + 1.5, l = [];
    for (const s of [0, 1, 2, 3]) { const a = s * Math.PI / 2; let u = -h; while (u < h - .3) { const w = Math.min(rr(2.6, 4.2), h - u), m = u + w / 2; l.push({ p: [m * Math.cos(a) + (h - 1.5) * Math.sin(a), CH / 2, -m * Math.sin(a) + (h - 1.5) * Math.cos(a)], r: [0, a, 0], s: [w * .985, CH * .985, 3] }); u += w; } }
    g.add(inst(geo[c % 3], FLOOR, l)); const k = new THREE.Mesh(box(Math.max(.1, 2 * h - 5.9), CH, Math.max(.1, 2 * h - 5.9), '#d3a26e').translate(0, CH / 2, 0), FLOOR); k.receiveShadow = true; g.add(k);
    g.position.y = TOP + c * CH; g.scale.y = now ? 1 : .001; this.g.add(g); this.rows[c] = { g, t: now ? 1 : 0 }; if (now) this.floor = TOP + (c + 1) * CH;
  }
  step(dt) { this.rows.forEach((r, i) => { if (r.t < 1) { r.t = Math.min(1, r.t + dt / 1.6); const k = ss(0, 1, r.t); r.g.scale.y = Math.max(.001, k); this.floor = TOP + i * CH + CH * k; } }); const on = this.rows.every(r => r.t >= 1); if (this.pv) for (const q of this.pv) q.visible = on; if (on && this.pf !== this.floor) { this.pf = this.floor; this.pave(); } }
}
