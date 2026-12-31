// قمة الهرم: كل ما المهندس يخلص رسمة، الدور كله يكمل ويعلى
import * as THREE from 'three';
import { block, box, inst, rr, ss, MAT } from './kit.js';
import { TOP, CH, H, half } from './world.js';
const geo = ['#e9bd84', '#dfae74', '#f2cb95'].map(c => block(1, 1, 1, .045, c, .03, .05));
export class Top {
  constructor(scene) {
    this.g = new THREE.Group(); scene.add(this.g); this.rows = []; this.floor = TOP; const p = [], sq = (y, h) => [[-h, y, -h], [h, y, -h], [h, y, h], [-h, y, h]];
    for (let y = TOP + CH; y <= H - 2; y += CH) { const s = sq(y, half(y)); for (let i = 0; i < 4; i++) p.push(...s[i], ...s[(i + 1) % 4]); } for (const c of sq(TOP, half(TOP))) p.push(...c, 0, H, 0);
    this.wire = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)), new THREE.LineBasicMaterial({ color: '#ffe9b8', transparent: true, opacity: .8, fog: false })); this.wire.visible = false; scene.add(this.wire);
  }
  // بلاط السطح: كل حجر باين لوحده
  pave() { if (this.pv) { this.g.remove(...this.pv); this.pv[0].dispose?.(); } const h = half(this.floor) - .15, l = []; let z = -h; while (z < h - .3) { const d = Math.min(rr(1.9, 2.7), h - z); let x = -h; while (x < h - .3) { const w = h - x < 4 ? h - x : rr(2.2, 3.7), k = rr(.93, 1.05); l.push({ p: [x + w / 2, -.1, z + d / 2], r: [0, 0, 0], s: [w - .06, .3 * k, d - .06] }); x += w; } z += d; }
    const b = new THREE.Mesh(box(2 * h, .04, 2 * h, '#94643c', 0), MAT.flat), m = inst(geo[2], MAT.flat, l), c = new THREE.Color(); for (let i = 0; i < l.length; i++) m.setColorAt(i, c.setHSL(.085, .1, rr(.8, .98))); m.castShadow = false; m.receiveShadow = b.receiveShadow = true; const g = [m, b]; for (const q of g) q.position.y = this.floor; this.pv = g; this.g.add(...g); }
  z(c) { return half(TOP + c * CH + CH / 2) - 1.5; }
  set(n) { this.pf = -1; for (const r of this.rows) this.g.remove(r.g); this.rows = []; this.floor = TOP; for (let i = 0; i < n; i++) this.grow(i, true); }
  grow(c, now) {
    const g = new THREE.Group(), h = this.z(c) + 1.5, l = [];
    for (const s of [0, 1, 2, 3]) { const a = s * Math.PI / 2; let u = -h; while (u < h - .3) { const w = Math.min(rr(2.6, 4.2), h - u), m = u + w / 2; l.push({ p: [m * Math.cos(a) + (h - 1.5) * Math.sin(a), CH / 2, -m * Math.sin(a) + (h - 1.5) * Math.cos(a)], r: [0, a, 0], s: [w * .985, CH * .985, 3] }); u += w; } }
    g.add(inst(geo[c % 3], MAT.flat, l)); const k = new THREE.Mesh(box(Math.max(.1, 2 * h - 5.9), CH, Math.max(.1, 2 * h - 5.9), '#d3a26e').translate(0, CH / 2, 0), MAT.flat); k.receiveShadow = true; g.add(k);
    g.position.y = TOP + c * CH; g.scale.y = now ? 1 : .001; this.g.add(g); this.rows[c] = { g, t: now ? 1 : 0 }; if (now) this.floor = TOP + (c + 1) * CH;
  }
  step(dt) { this.rows.forEach((r, i) => { if (r.t < 1) { r.t = Math.min(1, r.t + dt / 1.6); const k = ss(0, 1, r.t); r.g.scale.y = Math.max(.001, k); this.floor = TOP + i * CH + CH * k; } }); const on = this.rows.every(r => r.t >= 1); if (this.pv) for (const q of this.pv) q.visible = on; if (on && this.pf !== this.floor) { this.pf = this.floor; this.pave(); } }
}
