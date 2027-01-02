// صخور زي ما طلعت من الجبل: كل صخرة شوية نقط، وشكلها هو الغلاف المحدّب حواليهم. القطع بيشيل وعمره ما يزوّد
import * as THREE from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import { paint } from './kit.js';
const R = (a, b) => a + Math.random() * (b - a), V = (x, y, z) => new THREE.Vector3(x, y, z);
const jig = (p, k) => p.map(v => V(v.x + R(-k, k), v.y + R(-k, k), v.z + R(-k, k)));
const boxy = (w, h, d) => [-1, 1].flatMap(x => [-1, 1].flatMap(y => [-1, 1].map(z => V(x * w / 2, y * h / 2, z * d / 2))));
const ball = (n, a, b, c, k) => Array.from({ length: n }, (_, i) => { const y = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - y * y), t = i * 2.39996, s = 1 - Math.random() * k; return V(Math.cos(t) * r * a * s, y * b * s, Math.sin(t) * r * c * s); });
export const KIND = {
  tri: () => { const w = R(.8, 1.05), h = R(1.2, 1.6), d = R(.5, .8), o = R(-.35, .35); return jig([V(-w, -h / 2, -d), V(w, -h / 2, -d), V(o, h / 2, -d), V(-w, -h / 2, d), V(w, -h / 2, d), V(o, h / 2, d)], .07); },
  round: () => { const a = R(.68, .9); return ball(46, a, a * R(.9, 1), a * R(.92, 1.05), .05); },
  long: () => { const l = R(2.3, 3), h = R(.55, .8), o = R(.25, .6); return jig(boxy(l, h, R(.7, .95)).map(v => V(v.x + Math.sign(v.y) * o, v.y, v.z)), .07); },
  blocky: () => jig(boxy(R(1.2, 1.7), R(.9, 1.25), R(1.1, 1.5)), .1),
  slab: () => jig(boxy(R(1.8, 2.3), R(.42, .58), R(1.2, 1.6)), .05),
  wedge: () => { const w = R(.8, 1.1), d = R(.55, .8), h = R(.9, 1.2); return jig([V(-w, -h / 2, -d), V(w, -h / 2, -d), V(-w, h / 2, -d), V(w, -h / 4, -d), V(-w, -h / 2, d), V(w, -h / 2, d), V(-w, h / 2, d), V(w, -h / 4, d)], .06); },
  lump: () => ball(15, R(.8, 1.15), R(.55, .8), R(.7, 1), .25),
};
export const MIX = ['blocky', 'tri', 'long', 'lump', 'slab', 'round', 'wedge', 'blocky', 'lump', 'long', 'tri', 'slab'];
const TINT = ['#ecc48c', '#e2b57c', '#f0cd9c', '#d9aa74'];
// نقط مرتّبة حوالين مركز الكتلة + حجمها + شكلها
export function build(pts, tint) {
  let g; try { g = new ConvexGeometry(pts); } catch { return null; } const a = g.attributes.position; if (!a || a.count < 12) return null; let vol = 0; const c = V(0, 0, 0), A = V(), B = V(), C = V(), k = new Map();
  for (let i = 0; i < a.count; i += 3) { A.fromBufferAttribute(a, i); B.fromBufferAttribute(a, i + 1); C.fromBufferAttribute(a, i + 2); const v = A.dot(V().crossVectors(B, C)) / 6; vol += v; c.addScaledVector(V().add(A).add(B).add(C), v / 4); for (const p of [A, B, C]) k.set([p.x, p.y, p.z].map(q => Math.round(q * 50)).join(), p.clone()); }
  if (!(vol > .004)) return null; c.divideScalar(vol); g.translate(-c.x, -c.y, -c.z); const p = [...k.values()].map(v => v.sub(c)), geo = paint(g, tint ||= TINT[Math.floor(Math.random() * 4)], .07);
  return { pts: p, c, vol, geo, tint, rad: Math.max(...p.map(v => v.length())), flat: new Float32Array(p.flatMap(v => [v.x, v.y, v.z])) };
}
// قطع بمستوى: كل ناحية نقطها + نقط التقاطع. n·v = d
export function slice(pts, n, d) {
  const a = [], b = [], x = []; for (const p of pts) (n.dot(p) > d ? a : b).push(p); if (!a.length || !b.length) return null;
  for (const p of a) for (const q of b) { const u = n.dot(p) - d, w = n.dot(q) - d; x.push(p.clone().lerp(q, u / (u - w))); } return [a.concat(x), b.concat(x)];
}
