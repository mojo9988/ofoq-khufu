// محرك اللعب: شخصية بتمشي، كاميرا ورا ضهرها، ناس بيتحركوا، وحاجات تتعمل لما تقرب منها
import * as THREE from 'three';
import { tris, noise, clamp, ss, lerp, merge, MAT, rod } from './kit.js';
import * as W from './world.js';
import { POSE, plant, hero, PAL } from './people.js';
import { G, stone, glow, KIND } from './things.js';

export const TEAM = ['#d0342a', '#3a249c', '#2f9df2', '#f0b429'], N = x => Number(x).toLocaleString('ar-EG');
export const ang = a => Math.atan2(Math.sin(a), Math.cos(a)), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), pick = a => a[Math.floor(Math.random() * a.length)], R = (a, b) => a + Math.random() * (b - a), shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const BOX = { x0: 121, x1: 155.4, z0: 188, z1: 228 };
export class Play {
  constructor(C) {
    this.C = C; this.g = new THREE.Group(); C.scene.add(this.g); this.P = { x: 0, z: 0, y: 0, r: 0, v: 0, vx: 0, vz: 0 }; this.yaw = 0; this.pitch = .3; this.men = []; this.w = 0; this.role = 'chief'; this.lost = 0;
    this.land = { y: (x, z) => x > BOX.x0 && x < BOX.x1 && z > BOX.z0 && z < BOX.z1 ? (x > 143 ? .31 : .16) : W.surfaceY(x, z), ok: () => true };
    this.high = { y: () => C.top.floor, ok: (x, z) => { const h = W.half(C.top.floor) - 1.1; return Math.abs(x) < h && Math.abs(z) < h; } };
  }
  /* ---------- بداية ونهاية مهمة ---------- */
  clear() {
    this.g.traverse(o => { if (o.userData.own) { o.geometry.dispose(); o.material.dispose(); } }); this.g.clear(); this.men = []; this.acts = []; this.solids = []; this.bubbles = []; this.goals = []; this.flames = []; this.mission = null; this.storm = 0; this.drive = null; this.slow = 1; this.anim = null; this.busy = 0; this.area = this.land; this.nid = 0; this.extra = null; this.dist = 6.6; this.zoneA = null; for (const k in this.C.H) this.C.H[k].root.visible = false; if (this.viz) this.viz.root.visible = false; this.npcs = []; this.wait = []; this.soggy = 0; this.touchCam = 0;
  }
  load(def, lv) {
    this.clear(); this.def = def; this.lv = lv; this.t = 0; this.stuck = 0; this.over = null; this.bad = 0; this.left = def.time || 0; this.max = this.left; const m = this.mission = def.make(this, lv) || {}; this.goals = (m.goals || []).map(g => ({ n: 0, of: 1, ...g })); this.P.v = this.P.vx = this.P.vz = 0; this.pitch = this.area === this.high ? .42 : .3; this.near = null; for (const x of this.men) this.moveMan(x, 0); this.C.snap?.();
  }
  start(x, z, yaw = 0) { Object.assign(this.P, { x, z, r: yaw, y: this.area.y(x, z) }); this.yaw = yaw; }
  later(sec, f) { this.wait.push({ t: sec, f }); }
  // المنحدر سور: لو الهدف الناحية التانية لفّ من أوله
  via(k) { const P = this.P; if (this.area === this.land && Math.abs(P.x) < 9.9 && P.z > 55 && P.z < 190 && k.z < 183 && Math.abs(k.x) > 9.9 && k.x < 100) return P.z < 187 ? { x: P.x, z: 189 } : { x: Math.sign(k.x) * 13, z: 192 }; if (this.area !== this.land || k.x > 100 || Math.min(P.z, k.z) > 183 || P.x * k.x >= 0 || Math.abs(P.x) < 9 || Math.abs(k.x) < 9) return k; return P.z < 187 ? { x: Math.sign(P.x) * 12, z: 192 } : { x: Math.sign(k.x) * 12, z: 192 }; }
  goal(i, n) { const g = this.goals[i]; if (!g || this.over) return; const v = n === undefined ? g.of : n; if (v > g.n) { this.stuck = 0; this.C.good?.(); } g.n = Math.min(g.of, v); if (this.goals.every(q => q.opt || q.n >= q.of)) this.end(true); }
  end(win, why) { if (this.over) return; this.over = { win, why, t: 0 }; if (win) { this.C.spark([this.P.x, this.P.y + 2.5, this.P.z], '#ffd27a', 26); this.C.say('تمام يا ريس!', 'good'); } else this.C.say(why || 'ضاعت!', 'bad'); }
  get stars() { if (!this.over?.win) return 0; const m = this.mission; return 1 + ((m.bonus ? m.bonus() : this.bad < 1) ? 1 : 0) + ((this.max ? this.left > this.max * .25 : this.t < (this.def.par || 90)) ? 1 : 0); }
  say(t, k) { this.C.say(t, k); } miss(t) { this.bad++; this.C.shake(.35); this.C.say(t, 'bad'); }
  /* ---------- حاجات وناس ---------- */
  y(x, z) { return this.area.y(x, z); }
  prop(geo, x, z, o = {}) { const m = new THREE.Mesh(geo, o.mat || MAT.flat); m.castShadow = o.cast !== false && !o.mat; m.receiveShadow = true; this.g.add(m); m.rotation.order = 'YXZ'; if (o.s) m.scale.setScalar(o.s); this.put(m, x, z, o.r || 0, o.dy || 0); if (o.solid) m.solid = this.wall(x, z, o.solid); return m; }
  put(m, x, z, r = m.r0 || 0, dy = 0) { m.x = x; m.z = z; m.r0 = r; m.position.set(x, this.y(x, z) + dy, z); m.rotation.y = r; return m; }
  kill(m) { this.g.remove(m); if (m.solid) this.solids = this.solids.filter(s => s !== m.solid); }
  wall(x, z, r) { const s = typeof r === 'number' ? { x, z, r } : { x, z, hx: r[0], hz: r[1], ry: r[2] || 0, h: r[3] || 1 }; this.solids.push(s); return s; }
  ring(x, z, r = 2.4, c = '#ffd27a') { const g = new THREE.RingGeometry(r - .28, r, 30).rotateX(-Math.PI / 2), p = g.attributes.position, y0 = this.y(x, z); for (let i = 0; i < p.count; i++) p.setY(i, this.y(x + p.getX(i), z + p.getZ(i)) - y0 + .2); const m = this.prop(g, x, z, { mat: glow(c, .85) }); m.userData.own = 1; return m; }
  // غطا مفرود على الأرض: رملة ناعمة، طين، ترعة
  drape(x0, z0, x1, z1, color, inside = () => true, dy = .17, st = 1.6) { const l = []; for (let x = x0; x < x1; x += st) for (let z = z0; z < z1; z += st) { if (!inside(x + st / 2, z + st / 2)) continue; const q = (a, b) => [a, this.y(a, b) + dy, b], A = q(x, z), B = q(x + st, z), C = q(x + st, z + st), D = q(x, z + st); l.push([A, C, B], [A, D, C]); } if (!l.length) return null; const m = new THREE.Mesh(tris(l, color, .05, true), MAT.ground.clone()); m.receiveShadow = true; m.userData.own = 1; this.g.add(m); return m; }
  man(x, z, o = {}) { const id = this.C.ids[this.nid++ % this.C.ids.length], m = { id, x, z, r: o.r ?? 0, pose: o.pose || POSE.idle, tx: x, tz: z, sp: o.sp || 9, v: 0, ph: R(0, 6), team: o.team ?? 0, ...o }; this.C.crowd.redress(id, { team: TEAM[m.team], tool: o.tool || null, head: o.head, h: o.h }); this.men.push(m); return m; }
  npc(kind, x, z, r, pose = POSE.hip) { this.npcs.push({ kind, x, z, r, pose }); }
  to(m, x, z, r, pose) { m.follow = 0; m.tx = x; m.tz = z; if (r !== undefined) m.tr = r; if (pose) m.pose = pose; }
  follow(m, i) { m.follow = 1; m.slot = i; m.pose = POSE.idle; }
  act(o) { this.acts.push(o); return o; } // {p:()=>obj, r, label:()=>نص أو null, do}
  bubble(o, h, sec = 3, dy = 2.6) { this.bubbles = this.bubbles.filter(b => b.o !== o); this.bubbles.push({ o, h, t: sec, dy }); }
  box(w, h, d, c, o = .35) { const g = new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), m = new THREE.Mesh(g, glow(c, o)), e = new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({ color: '#fff0c0' })); m.userData.own = 1; e.raycast = () => {}; m.add(e); this.g.add(m); return m; }
  /* ---------- حركة ---------- */
  solve(o, rad) {
    let hit = false; for (const L of [W.SOLID, this.solids]) for (const s of L) {
      const dx = o.x - s.x, dz = o.z - s.z; if (s.r) { const q = s.r + rad, d2 = dx * dx + dz * dz; if (d2 < q * q) { if (this.area === this.high && L === W.SOLID) continue; const d = Math.sqrt(d2) || .01; o.x = s.x + dx / d * q; o.z = s.z + dz / d * q; hit = s; } }
      else { if (this.area === this.high && L === W.SOLID) continue; if (Math.abs(dx) > s.hx + s.hz + rad || Math.abs(dz) > s.hx + s.hz + rad) continue; const c = Math.cos(s.ry), n = Math.sin(s.ry), u = dx * c - dz * n, v = dx * n + dz * c, a = s.hx + rad - Math.abs(u), b = s.hz + rad - Math.abs(v); if (a > 0 && b > 0) { let U = u, V = v; if (a < b) U += a * (u < 0 ? -1 : 1); else V += b * (v < 0 ? -1 : 1); o.x = s.x + U * c + V * n; o.z = s.z - U * n + V * c; hit = s; } }
    } return hit;
  }
  can(x, z, y0) { const y = this.y(x, z); return y > -1 && Math.abs(y - y0) < .95 && this.area.ok(x, z) && (!this.zoneA || (x > this.zoneA[0] && x < this.zoneA[2] && z > this.zoneA[1] && z < this.zoneA[3]) || this.zoneA[4]?.(x, z)); }
  moveMan(m, dt) {
    if (m.hide) return; let tx = m.tx, tz = m.tz, tr = m.tr ?? m.r; const P = this.P;
    if (m.follow) { const i = m.slot, sd = i % 2 ? 1 : -1, k = 1.7 + (i >> 1) * .95, b = .5 + (i >> 1) * .55, c = Math.cos(P.r), s = Math.sin(P.r); tx = P.x + c * sd * k - s * b; tz = P.z - s * sd * k - c * b; tr = P.r; }
    const dx = tx - m.x, dz = tz - m.z, d = Math.hypot(dx, dz), sp = m.follow ? Math.max(m.sp, 11) : m.sp, g = Math.min(d, sp * dt); m.v = d > .35 ? sp : 0; if (d > .001) { m.x += dx / d * g; m.z += dz / d * g; } if (m.solid) this.solve(m, .4);
    m.r += ang((d > .35 ? Math.atan2(dx, dz) : tr) - m.r) * Math.min(1, dt * 11); m.w = (m.w ?? m.ph) + dt * (m.v ? clamp(m.v / 9, .5, 1.25) : 1); const mv = m.v && !m.glide; this.C.crowd.set(m.id, m.x, m.ya ?? this.y(m.x, m.z) + (m.dy || 0), m.z, m.r, mv ? (m.sp < 4 ? POSE.walk : m.mp || POSE.run) : m.pose, m.w, m.o); if (!mv && m.arrive && d < .4) { const f = m.arrive; m.arrive = null; f(m); }
  }
  step(dt, inp) {
    const P = this.P, M = this.mission; this.t += dt; for (const w of this.wait.slice()) if ((w.t -= dt) <= 0) { this.wait.splice(this.wait.indexOf(w), 1); w.f(); } if (this.over) { this.over.t += dt; inp = { x: 0, z: 0 }; } else { this.stuck += dt; if (this.max) { this.left -= dt; if (this.left <= 0) { this.left = 0; M.timeup ? M.timeup() : this.end(false, 'الوقت خلص'); } } }
    // الاتجاه بالنسبة للكاميرا
    const l = Math.hypot(inp.x, inp.z), k = l > 1 ? 1 / l : 1, c = Math.cos(this.yaw), s = Math.sin(this.yaw), ix = (inp.z * s - inp.x * c) * k, iz = (inp.z * c + inp.x * s) * k; this.busy = Math.max(0, this.busy - dt);
    if (this.drive) this.drive.steer(dt, ix, iz, Math.min(1, l)); else {
      const sp = 8.6 * this.slow * (this.busy > 0 ? 0 : 1), q = 1 - Math.exp(-dt * (this.soggy || 11)); P.vx += (ix * sp - P.vx) * q; P.vz += (iz * sp - P.vz) * q; const nx = P.x + P.vx * dt, nz = P.z + P.vz * dt; if (this.can(nx, P.z, P.y)) P.x = nx; else P.vx = 0; if (this.can(P.x, nz, this.y(P.x, P.z))) P.z = nz; else P.vz = 0; this.solve(P, .45); P.v = Math.hypot(P.vx, P.vz); if (P.v > .6) P.r += ang(Math.atan2(P.vx, P.vz) - P.r) * Math.min(1, dt * 12);
    }
    P.y += (this.y(P.x, P.z) - P.y) * Math.min(1, dt * 18); if (!this.over) M.step?.(dt); else M.after?.(dt); for (const m of this.men) this.moveMan(m, dt); this.hero(dt);
    for (const f of this.flames) if (f.visible) f.scale.set(f.k * (1 + Math.sin(this.t * 13 + f.x) * .1), f.k * (1 + Math.sin(this.t * 17 + f.z) * .16), f.k);
    this.bubbles = this.bubbles.filter(b => (b.t -= dt) > 0);
    // أقرب حاجة ينفع تتعمل
    let best = null, bd = 1e9; if (!this.over && this.busy <= 0) for (const a of this.acts) { const p = a.p ? a.p() : P; if (!p) continue; const d = Math.hypot(p.x - P.x, p.z - P.z) - (a.pri || 0); if (d + (a.pri || 0) > (a.r || 3) || d >= bd) continue; const t = a.label(); if (!t) continue; best = { a, t, p }; bd = d; } this.near = best;
  }
  press() { if (this.over || !this.near) return; const n = this.near; this.stuck = 0; this.touch = this.t; n.a.do(n.p); }
  alt() { if (!this.over) this.mission.alt?.(); }
  hero(dt) {
    const P = this.P, h = this.C.H[this.role]; this.w += dt * clamp(P.v / 8, .25, 1.75); h.root.visible = true; h.root.position.set(P.x, P.y, P.z); h.root.rotation.y = P.r; if (this.anim) this.anim(h, this.t); else if (P.v > 4.5) POSE.run(h, this.w); else if (P.v > .6) POSE.walk(h, this.w * 1.5); else (this.gest > this.t ? POSE.point : POSE.hip)(h, this.t); plant(h);
    for (const n of this.npcs) { const r = n.kind === 'viz' ? (this.viz ||= (() => { const v = hero('engineer'); this.C.scene.add(v.root); return v; })()) : this.C.H[n.kind]; r.root.visible = true; if (n.tx !== undefined) { const dx = n.tx - n.x, dz = n.tz - n.z, d = Math.hypot(dx, dz), g = Math.min(d, (n.sp || 3) * dt); if (d > .05) { n.x += dx / d * g; n.z += dz / d * g; n.r += ang(Math.atan2(dx, dz) - n.r) * Math.min(1, dt * 8); } n.mv = d > .1; } (n.mv ? POSE.walk : n.pose)(r, this.t); r.root.position.set(n.x, this.y(n.x, n.z), n.z); r.root.rotation.y = n.r; plant(r); }
  }
  point() { this.gest = this.t + .9; }
  fwd(d = 3.4) { const a = this.P.r; return { x: this.P.x + Math.sin(a) * d, z: this.P.z + Math.cos(a) * d }; }
  /* ---------- الكاميرا ---------- */
  camera(cam, dt, asp, k = 1) {
    const P = this.P, d0 = (this.drive ? this.drive.cam || 12 : this.dist) * (asp < .8 ? 1.22 : 1), fy = P.y + (this.drive ? 2.1 : 1.75), sp = Math.sin(this.pitch + (this.drive?.dp || 0)), cp = Math.cos(this.pitch + (this.drive?.dp || 0)); let d = d0; const dx = -Math.sin(this.yaw) * cp, dz = -Math.cos(this.yaw) * cp;
    for (let q = 1.5; q < d0; q += .3) { const x = P.x + dx * q, z = P.z + dz * q, y = fy + sp * q; let hit = false; for (const s of this.area === this.high ? this.solids : W.SOLID.concat(this.solids)) if (s.hx && (s.h || 1) > 2.5 && y < this.y(s.x, s.z) + s.h && Math.abs(x - s.x) < s.hx + .3 && Math.abs(z - s.z) < s.hz + .3) { hit = true; break; } if (hit) { d = Math.max(1.6, q - .5); break; } }
    // تقرب بنعومة، وماتبعدش تاني غير لما السكة تفضى شوية، عشان ماتتهزش عند حرف حيطة
    if (this.cd === undefined || k >= 1) this.cd = d; else if (d < this.cd - .02) { this.cd += (d - this.cd) * (1 - Math.exp(-dt * 11)); this.ct = .45; } else if ((this.ct = (this.ct || 0) - dt) < 0) this.cd += (d - this.cd) * (1 - Math.exp(-dt * 3)); if (Math.hypot(P.x - this.fx, P.z - this.fz) > 14) k = 1; const q = k >= 1 ? 1 : 1 - Math.exp(-dt * 16); this.fx = this.fx === undefined || k >= 1 ? P.x : this.fx + (P.x - this.fx) * q; this.fz = this.fz === undefined || k >= 1 ? P.z : this.fz + (P.z - this.fz) * q; this.fy = this.fy === undefined || k >= 1 ? fy : this.fy + (fy - this.fy) * q;
    const x = this.fx + dx * this.cd, z = this.fz + dz * this.cd; cam.position.set(x, Math.max(this.fy + sp * this.cd, (this.hy ? this.hy(x, z) : this.y(x, z)) + .5, x > 156 ? W.WATER + 1.5 : -9), z); cam.lookAt(this.fx, this.fy, this.fz); const F = (asp < .8 ? 68 : 56) + (this.drive?.fov || 0); this.fv = this.fv === undefined || k >= 1 ? F : this.fv + (F - this.fv) * (1 - Math.exp(-dt * 3)); if (Math.abs(cam.fov - this.fv) > .02) { cam.fov = this.fv; cam.updateProjectionMatrix(); }
  }
}

/* ---------- فرقة شيل: حجر على روسهم وماشيين جنبك ---------- */
export class Carry {
  constructor(S, x, z, team = 0, side = -1) { this.S = S; this.side = side; this.men = Array.from({ length: 6 }, (_, i) => { const m = S.man(x + (i % 3) * 1.1, z + (i >> 1) * 1.1, { team }); return m; }); this.st = null; this.mode = 'idle'; this.x = x; this.z = z; }
  spot(i, s) { const a = s.r0 || 0, u = ((i % 3) - 1) * (s.w / 2 - .5), v = (i > 2 ? 1 : -1) * Math.min(.8, s.d / 2 - .3); return [s.x + u * Math.cos(a) + v * Math.sin(a), s.z - u * Math.sin(a) + v * Math.cos(a)]; }
  get free() { return this.mode === 'idle'; }
  pick(st) { this.st = st; this.mode = 'pick'; this.k = 0; this.S.point(); }
  place(x, z, r, cb, dy = 0) { this.mode = 'place'; this.a = { x: this.st.x, z: this.st.z, y: this.st.position.y }; this.b = { x, z, r, dy }; this.cb = cb; this.k = 0; this.S.point(); }
  step(dt) {
    const S = this.S, P = S.P, s = this.st, sd = this.side, hx = P.x + Math.cos(P.r) * -sd * -4.3 * 1 + Math.sin(P.r) * 1.6, hz = P.z - Math.sin(P.r) * -sd * -4.3 + Math.cos(P.r) * 1.6;
    if (this.mode === 'idle') { this.men.forEach((m, i) => { m.pose = POSE.idle; m.glide = 0; m.sp = 10; m.tx = hx + ((i % 3) - 1) * 1.1; m.tz = hz + (i > 2 ? .7 : -.7); m.tr = P.r; }); this.x = hx; this.z = hz; return; }
    if (this.mode === 'pick') { let far = 0; this.men.forEach((m, i) => { const [x, z] = this.spot(i, s); m.tx = x; m.tz = z; m.sp = 15; far = Math.max(far, Math.hypot(x - m.x, z - m.z)); }); this.k += dt; if (far < 1.2 || this.k > 1.6) { this.mode = 'hold'; this.k = 0; S.C.puff([s.x, S.y(s.x, s.z) + .3, s.z]); } return; }
    let x, z, y, r = s.r0; if (this.mode === 'hold') { const dx = hx - s.x, dz = hz - s.z, d = Math.hypot(dx, dz), g = Math.min(d, 13 * dt); x = s.x + (d ? dx / d * g : 0); z = s.z + (d ? dz / d * g : 0); this.k = Math.min(1, this.k + dt * 3); const g0 = S.y(x, z) + 2.12; y = lerp(s.position.y, g0, Math.min(1, dt * 9)); r = s.r0 + ang((s.want ?? s.r0) - s.r0) * Math.min(1, dt * 9); }
    else { this.k = Math.min(1, this.k + dt / clamp(Math.hypot(this.b.x - this.a.x, this.b.z - this.a.z) / 11, .45, 1.6)); const q = ss(0, 1, this.k); x = lerp(this.a.x, this.b.x, q); z = lerp(this.a.z, this.b.z, q); y = this.k < .85 ? S.y(x, z) + 2.12 + this.b.dy : lerp(S.y(x, z) + 2.12 + this.b.dy, S.y(x, z) + this.b.dy, (this.k - .85) / .15); r = s.r0 + ang(this.b.r - s.r0) * Math.min(1, dt * 9); }
    s.x = x; s.z = z; s.r0 = r; s.position.set(x, y, z); s.rotation.y = r; const done = this.mode === 'place' && this.k >= 1; this.men.forEach((m, i) => { const [a, b] = this.spot(i, s); m.tx = a; m.tz = b; m.x += (a - m.x) * Math.min(1, dt * 14); m.z += (b - m.z) * Math.min(1, dt * 14); m.tr = P.r; m.pose = POSE.lift; m.mp = POSE.lift; m.glide = 1; });
    if (done) { S.put(s, this.b.x, this.b.z, this.b.r, this.b.dy); S.C.boom([s.x, s.position.y + .8, s.z], .5); this.mode = 'idle'; this.st = null; this.men.forEach(m => { m.mp = null; }); this.cb?.(s); }
  }
}
/* ---------- شبكة: مخزن مِرِر ورصّة المهندس ---------- */
export class Grid {
  constructor(x, z, W, D, c) { Object.assign(this, { x, z, W, D, c, items: [] }); }
  pos(i, j, w, d) { return [this.x + (i + w / 2) * this.c, this.z + (j + d / 2) * this.c]; }
  cell(x, z, w, d) { return [clamp(Math.round((x - this.x) / this.c - w / 2), 0, this.W - w), clamp(Math.round((z - this.z) / this.c - d / 2), 0, this.D - d)]; }
  inside(x, z, m = 2) { return x > this.x - m && x < this.x + this.W * this.c + m && z > this.z - m && z < this.z + this.D * this.c + m; }
  can(i, j, w, d, skip) { return i >= 0 && j >= 0 && i + w <= this.W && j + d <= this.D && !this.items.some(o => o !== skip && i < o.i + o.w && o.i < i + w && j < o.j + o.d && o.j < j + d); }
  // فيه سكة على الأرض من الخانة دي لحد باب المخزن (غرب أو شرق)؟
  reach(i, j, w, d, skip, door = 0) { const seen = new Set(), q = [[i, j]]; while (q.length) { const [a, b] = q.shift(), k = a * 50 + b; if (seen.has(k) || !this.can(a, b, w, d, skip)) continue; seen.add(k); if (a === 0 || (door && a === this.W - w)) return true; q.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]); } return false; }
}
export { KINDS } from './things.js';
export { POSE, G, stone, glow, KIND, W, clamp, ss, lerp, noise, THREE, MAT, merge, rod };
