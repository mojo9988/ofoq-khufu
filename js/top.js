// موقع البنا: بلاط خفيف على الأرض تحت الهرم الصغير
import * as THREE from 'three';
import { block, box, inst, rr, MAT } from './kit.js';
import { RISE, BS } from './world.js';
export class Top {
  constructor(scene) {
    this.g = new THREE.Group(); scene.add(this.g); this.floor = RISE; const h = BS[0] + 1, l = []; let z = -h;
    while (z < h - .3) { const d = Math.min(rr(1.9, 2.7), h - z); let x = -h; while (x < h - .3) { const w = h - x < 4 ? h - x : rr(2.2, 3.7), k = rr(.93, 1.05); l.push({ p: [x + w / 2, -.11, z + d / 2], r: [0, 0, 0], s: [w - .06, .3 * k, d - .06] }); x += w; } z += d; }
    const b = new THREE.Mesh(box(2 * h, .04, 2 * h, '#94643c', 0), MAT.flat), m = inst(block(1, 1, 1, .045, '#f2cb95', .03, .05), MAT.flat, l), c = new THREE.Color(); for (let i = 0; i < l.length; i++) m.setColorAt(i, c.setHSL(.085, .1, rr(.8, .98))); m.castShadow = false; m.receiveShadow = b.receiveShadow = true; b.position.y = RISE - .06; m.position.y = RISE; for (const q of [m, b]) { this.g.add(q); }
  }
}
