// الشخصيات: هيكل واحد، وأجزاء low-poly، وحركات محسوبة بالكود
import * as THREE from 'three';
import { paint, merge, at, tint, hull, block, box, loft, rod, rr, rnd, col, MAT } from './kit.js';

export const PAL = { linen: '#f6ead2', carmine: '#c8352b', lapis: '#2456b8', teal: '#1f9c94', ochre: '#e79a2b', gold: '#f3b63c', hair: '#1b1420', wood: '#8a5630' };
export const SKINS = ['#b5713f', '#9a5a30', '#c4824b', '#85492a', '#a9663a'];

/* ---------- الأجزاء (البشرة بيضا هنا وبتتلوّن بعدين) ---------- */
const W = '#ffffff';
const P = {};
P.torso = merge([loft([[-.05, .165, .115], [.10, .165, .115, 0, .005], [.24, .215, .145, 0, .02], [.38, .265, .16, 0, .02], [.48, .235, .125, 0, 0], [.53, .10, .085, 0, 0], [.64, .072, .075, 0, .015]], W, { vary: .035 }),
  // عضلات الصدر
  hull([[.02, .30, .15], [.20, .31, .13], [.20, .43, .13], [.02, .43, .15], [.05, .33, .20], [.17, .34, .185], [.15, .41, .175], [.05, .41, .19]], '#fff4ec', .02),
  hull([[-.02, .30, .15], [-.20, .31, .13], [-.20, .43, .13], [-.02, .43, .15], [-.05, .33, .20], [-.17, .34, .185], [-.15, .41, .175], [-.05, .41, .19]], '#fff4ec', .02)]);
const eye = s => [].concat(
  hull([[s * .018, .168, .125], [s * .075, .176, .118], [s * .110, .180, .085], [s * .075, .202, .118], [s * .020, .198, .125], [s * .05, .187, .133]], '#17101a', 0),
  hull([[s * .024, .177, .132], [s * .074, .180, .127], [s * .071, .198, .127], [s * .026, .197, .132], [s * .048, .187, .143]], new THREE.Color(1.9, 1.95, 2.0), 0),
  hull([[s * .043, .180, .139], [s * .055, .180, .139], [s * .055, .195, .139], [s * .043, .195, .139], [s * .049, .187, .1465]], '#17101a', 0),
  hull([[s * .018, .226, .128], [s * .085, .224, .112], [s * .080, .235, .112], [s * .020, .238, .128], [s * .05, .234, .138]], '#2a1a1c', 0)).map(g => { g.translate(-s * .06, -.195, 0); g.scale(1.28, 1.42, 1); return g.translate(s * .064, .192, .004); });
P.head = merge([
  loft([[-.03, .062, .066, 0, 0], [.035, .078, .088, 0, .028], [.09, .104, .118, 0, .012], [.17, .118, .128, 0, 0], [.26, .114, .124, 0, -.006], [.325, .070, .078, 0, -.012]], W, { vary: .025 }),
  hull([[0, .205, .122], [.026, .112, .118], [-.026, .112, .118], [.014, .120, .164], [-.014, .120, .164], [0, .108, .128]], '#fff1e6', .02),
  hull([[.036, .076, .112], [-.036, .076, .112], [.02, .087, .126], [-.02, .087, .126], [.018, .064, .120], [-.018, .064, .120]], '#c98574', 0),
  ...eye(1), ...eye(-1),
  hull([[.112, .13, .02], [.140, .145, -.012], [.142, .205, -.018], [.112, .205, .012]], W, .02), hull([[-.112, .13, .02], [-.140, .145, -.012], [-.142, .205, -.018], [-.112, .205, .012]], W, .02)]);
P.hair = loft([[.185, .126, .125, 0, -.022], [.27, .126, .134, 0, -.012], [.335, .092, .098, 0, -.014], [.362, .04, .045, 0, -.014]], PAL.hair, { vary: .15 });
P.band = merge([loft([[.236, .131, .142, 0, -.004], [.285, .127, .139, 0, -.006]], W), hull([[.02, .27, -.14], [-.02, .27, -.14], [.06, .12, -.19], [.015, .10, -.18], [.02, .25, -.15]], W), hull([[-.01, .27, -.14], [-.03, .27, -.14], [-.06, .15, -.20], [-.02, .13, -.18], [-.02, .25, -.15]], W)]);
P.wrap = loft([[.20, .138, .142, 0, -.014], [.29, .143, .150, 0, -.012], [.355, .10, .108, 0, -.02], [.38, .045, .05, 0, -.02]], W);
P.kilt = merge([loft([[-.40, .245, .215], [-.20, .226, .188], [-.06, .208, .160], [.07, .176, .130]], (x, y, z) => (Math.atan2(z, x) * 5.1 % 1 + 1) % 1 > .5 ? '#ffffff' : '#ece2d2', { vary: .03 }),
  hull([[-.075, .03, .125], [.075, .03, .125], [-.11, -.40, .225], [.11, -.40, .225], [0, -.36, .255], [0, .03, .15]], '#ffffff', .03)]);
P.belt = merge([loft([[.03, .186, .140], [.10, .176, .130]], W), hull([[-.045, .05, .13], [.045, .05, .13], [.035, -.24, .235], [-.035, -.24, .235], [0, -.22, .262], [0, .05, .16]], W)]);
P.arm = loft([[.075, .045, .055], [.03, .086, .092], [-.05, .090, .094], [-.15, .068, .076, .002, .004], [-.30, .048, .050]], W, { vary: .035 });
P.fore = merge([loft([[.03, .046, .050], [-.07, .057, .058], [-.25, .036, .040]], W, { vary: .035 }), block(.078, .13, .10, .022, W).translate(0, -.305, .008), hull([[0, -.27, .04], [.02, -.27, .05], [.015, -.33, .075], [-.01, -.33, .07], [0, -.30, .085]], W)]);
P.thigh = loft([[.03, .060, .070], [-.14, .088, .096, 0, .006], [-.42, .062, .068]], W, { vary: .035 });
P.shin = merge([loft([[.03, .060, .066], [-.12, .066, .076, 0, -.014], [-.36, .040, .044]], W, { vary: .035 }), hull([[-.04, -.36, -.06], [.04, -.36, -.06], [-.045, -.46, -.075], [.045, -.46, -.075], [-.055, -.46, .15], [.055, -.46, .15], [-.03, -.36, .05], [.03, -.36, .05], [0, -.42, .175], [-.03, -.46, .19], [.03, -.46, .19]], W)]);
P.jar = loft([[.0, .07], [.10, .15], [.26, .165], [.38, .09], [.44, .075], [.48, .10]], (x, y) => y > .22 && y < .30 ? '#3f6fb0' : '#cf7a45', { n: 8 }).translate(0, .33, -.01);
P.mallet = merge([rod([0, -.32, -.02], [0, -.32, .34], .016, .016, PAL.wood), loft([[-.09, .065], [.09, .075]], '#6d4224', { n: 7 }).translate(0, -.32, .36)]);
P.roll = merge([rod([-.24, -.33, .04], [.24, -.33, .04], .045, .045, '#f0dba4', 8), rod([-.03, -.33, .04], [.03, -.33, .04], .052, .052, PAL.carmine, 8)]);
export const PARTS = P;

/* ---------- الهيكل ---------- */
export class Rig {
  constructor() {
    const o = (p, x, y, z) => { const n = new THREE.Object3D(); n.position.set(x, y, z); n.rotation.order = 'YXZ'; p && p.add(n); return n; };
    this.root = o(null, 0, 0, 0); this.pelvis = o(this.root, 0, .9, 0);
    this.torso = o(this.pelvis, 0, 0, 0); this.kilt = o(this.pelvis, 0, 0, 0);
    this.head = o(this.torso, 0, .62, .01); this.head.scale.set(1.30, 1.16, 1.22);
    this.armL = o(this.torso, .268, .435, .0); this.foreL = o(this.armL, 0, -.30, 0);
    this.armR = o(this.torso, -.268, .435, .0); this.foreR = o(this.armR, 0, -.30, 0);
    this.legL = o(this.pelvis, .10, -.02, 0); this.shinL = o(this.legL, 0, -.42, 0);
    this.legR = o(this.pelvis, -.10, -.02, 0); this.shinR = o(this.legR, 0, -.42, 0);
  }
  ground() { // ينزّل الحوض لحد ما القدم تلمس الأرض
    const f = (l, s) => .42 * Math.cos(l.rotation.x) + .46 * Math.cos(l.rotation.x + s.rotation.x);
    this.pelvis.position.y = .02 + Math.max(f(this.legL, this.shinL), f(this.legR, this.shinR));
  }
}
const S = Math.sin, C = Math.cos, mx = Math.max;
function base(r) { for (const k of ['torso', 'kilt', 'head', 'armL', 'foreL', 'armR', 'foreR', 'legL', 'shinL', 'legR', 'shinR']) r[k].rotation.set(0, 0, 0); r.pelvis.rotation.set(0, 0, 0); if (r.footL) { r.footL.rotation.set(0, 0, 0); r.footR.rotation.set(0, 0, 0); } }
function step(r, p, amp, bend, back = 0) {
  r.legL.rotation.x = back - S(p) * amp; r.legR.rotation.x = back + S(p) * amp;
  r.shinL.rotation.x = .12 + mx(0, C(p)) * bend; r.shinR.rotation.x = .12 + mx(0, -C(p)) * bend;
}
export const POSE = {
  walk(r, t) { base(r); const p = t * 5.4; step(r, p, .46, .8); r.torso.rotation.set(.06, S(p) * .10, 0); r.armL.rotation.set(S(p) * .5, 0, .12); r.armR.rotation.set(-S(p) * .5, 0, -.12); r.foreL.rotation.x = r.foreR.rotation.x = -.35; r.ground(); },
  run(r, t) { base(r); const p = t * 9; step(r, p, .78, 1.25); r.torso.rotation.set(.24, S(p) * .16, 0); r.armL.rotation.set(S(p) * .8, 0, .15); r.armR.rotation.set(-S(p) * .8, 0, -.15); r.foreL.rotation.x = r.foreR.rotation.x = -1.2; r.ground(); },
  // شد الحبل: heave من 0 لـ 1 مع الضربة
  pull(r, t, { heave = 0, side = 1 } = {}) {
    base(r); const p = t * 2.6; step(r, p, .42, .75, .30 + heave * .12);
    r.torso.rotation.set(.52 + heave * .26, -side * .18, 0); r.kilt.rotation.x = .24; r.head.rotation.x = -.34 - heave * .12;
    r.armL.rotation.set(-.95 + heave * .35, 0, side > 0 ? -.30 : -.05); r.armR.rotation.set(-.95 + heave * .35, 0, side > 0 ? .05 : .30);
    r.foreL.rotation.x = -.55 - heave * .55; r.foreR.rotation.x = -.95 - heave * .45; r.ground();
  },
  push(r, t, { heave = 0 } = {}) { base(r); step(r, t * 2.6, .4, .7, .45); r.torso.rotation.x = .75 + heave * .1; r.kilt.rotation.x = .3; r.head.rotation.x = -.5; r.armL.rotation.set(-1.75, 0, .1); r.armR.rotation.set(-1.75, 0, -.1); r.foreL.rotation.x = r.foreR.rotation.x = -.35 + heave * .25; r.ground(); },
  pour(r, t) { base(r); step(r, t * 3, .3, .5); r.torso.rotation.x = .42; r.head.rotation.x = .1; r.armL.rotation.set(-1.0, 0, -.18); r.armR.rotation.set(-1.0, 0, .18); r.foreL.rotation.x = r.foreR.rotation.x = -.55 + S(t * 3) * .06; r.ground(); },
  carry(r, t) { POSE.walk(r, t * .85); r.torso.rotation.set(0, 0, 0); r.armR.rotation.set(-.35, 0, -2.45); r.foreR.rotation.set(0, 0, 1.0); },
  stand(r, t) { base(r); const b = S(t * 1.6); r.torso.rotation.set(.02 + b * .012, S(t * .5) * .06, 0); r.head.rotation.set(0, S(t * .43) * .3, 0); r.armL.rotation.set(.05, 0, .14); r.armR.rotation.set(.05, 0, -.14); r.foreL.rotation.x = r.foreR.rotation.x = -.25; r.legL.rotation.z = .06; r.legR.rotation.z = -.06; r.ground(); },
  chisel(r, t) { base(r); const k = Math.pow(mx(0, S(t * 6)), 2); r.legL.rotation.x = -.5; r.shinL.rotation.x = .75; r.legR.rotation.x = .25; r.shinR.rotation.x = .35; r.torso.rotation.x = .5; r.head.rotation.x = .1; r.armL.rotation.set(-1.0, 0, -.1); r.foreL.rotation.x = -.5; r.armR.rotation.set(-.6 - k * 1.2, 0, 0); r.foreR.rotation.x = -.9 - k * .5; r.ground(); },
  lever(r, t) { base(r); const k = S(t * 1.8) * .5 + .5; step(r, 0.9, .25, .4); r.torso.rotation.x = .1 + k * .55; r.armL.rotation.set(-2.2 + k * 1.0, 0, 0); r.armR.rotation.set(-2.2 + k * 1.0, 0, 0); r.foreL.rotation.x = r.foreR.rotation.x = -.4; r.ground(); },
  sit(r, t) { base(r); r.legL.rotation.set(-1.5, .75, 0); r.legR.rotation.set(-1.5, -.75, 0); r.shinL.rotation.set(1.9, 0, 0); r.shinR.rotation.set(1.9, 0, 0); r.torso.rotation.x = .16 + S(t * 1.4) * .02; r.armL.rotation.set(-.6, 0, .1); r.armR.rotation.set(-.6, 0, -.1); r.foreL.rotation.x = -.9; r.foreR.rotation.x = -.9 + S(t * 2.2) * .12; r.pelvis.position.y = .16; },
  // رئيس الفرقة: العصاية في اليمين والشمال بتنادي
  call(r, t, { heave = 0, walk = 0 } = {}) {
    base(r); if (walk) step(r, t * 4.2, .34, .6); else { r.legL.rotation.set(-.10, 0, .10); r.legR.rotation.set(.10, 0, -.10); }
    r.torso.rotation.set(.04 + heave * .10, .12, 0); r.head.rotation.set(-.08 - heave * .12, -.15, 0);
    r.armL.rotation.set(-1.0 - heave * 1.35, 0, .45); r.foreL.rotation.x = -1.05 + heave * .75;
    r.armR.rotation.set(-.62, 0, -.22); r.foreR.rotation.x = -.95; r.ground();
  },
  hip(r, t) { POSE.staff(r, t); r.armL.rotation.set(.25, 0, .85); r.foreL.rotation.set(-.35, 0, -1.65); r.torso.rotation.y = -.10; },
  scroll(r, t) { POSE.staff(r, t); r.armL.rotation.set(-.25, 0, .14); r.foreL.rotation.x = -1.15; },
  read(r, t) { base(r); r.legL.rotation.set(-.06, 0, .07); r.legR.rotation.set(.06, 0, -.07); r.torso.rotation.x = .06; r.head.rotation.x = .28; r.armL.rotation.set(-.75, 0, .10); r.armR.rotation.set(-.75, 0, -.10); r.foreL.rotation.set(-1.0, 0, -.25); r.foreR.rotation.set(-1.0, 0, .25); r.ground(); },
  point(r, t, { yaw = 0, k = 1 } = {}) { POSE.staff(r, t); r.torso.rotation.y = yaw * .35; r.head.rotation.set(.08, yaw * .5, 0); r.armL.rotation.set(-1.45 * k, yaw * .65, .15); r.foreL.rotation.x = -.12; },
  // المرسال: بيجري والبردية مرفوعة في إيده
  dash(r, t) { POSE.run(r, t); r.armR.rotation.set(-2.5 + S(t * 9) * .12, 0, -.25); r.foreR.rotation.set(-.35, 0, 0); },
  lift(r, t) { POSE.walk(r, t * 1.1); r.torso.rotation.set(0, 0, 0); r.armL.rotation.set(-2.85, 0, .12); r.armR.rotation.set(-2.85, 0, -.12); r.foreL.rotation.set(-.2, 0, 0); r.foreR.rotation.set(-.2, 0, 0); },
  idle(r, t) { POSE.stand(r, t); r.torso.rotation.x = .16; r.head.rotation.x = .1; },
  staff(r, t) { POSE.stand(r, t); r.armR.rotation.set(-.62, 0, -.22); r.foreR.rotation.x = -.95; },
  hold(r, t) { POSE.stand(r, t); r.armL.rotation.set(-.55, 0, -.12); r.foreL.rotation.x = -1.25; r.armR.rotation.set(-.55, 0, .02); r.foreR.rotation.x = -1.15 + S(t * 2.4) * .08; r.head.rotation.x = .16; },
};

/* ---------- الزحمة ---------- */
const SLOT = [['torso', 'torso'], ['head', 'head'], ['kilt', 'kilt'], ['kilt', 'belt'], ['armL', 'arm'], ['armR', 'arm'], ['foreL', 'fore'], ['foreR', 'fore'], ['legL', 'thigh'], ['legR', 'thigh'], ['shinL', 'shin'], ['shinR', 'shin']];
export class Crowd {
  constructor(n) {
    this.n = n; this.rig = new Rig(); this.m = {}; this.extra = []; this.far = 420;
    const two = { arm: 1, fore: 1, thigh: 1, shin: 1 };
    for (const k in P) {
      const cap = two[k] ? n * 2 : n, m = new THREE.InstancedMesh(P[k], ['torso', 'head', 'arm', 'fore', 'thigh', 'shin'].includes(k) ? MAT.skin : MAT.flat, cap);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceMatrix.array.fill(0); m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; this.m[k] = m;
      for (let i = 0; i < cap; i++) m.setColorAt(i, col(W));
    }
    this.meshes = Object.values(this.m);
  }
  dress(i, team, tool) {
    const skin = col(SKINS[Math.floor(rnd() * SKINS.length)]).clone().multiplyScalar(rr(.9, 1.1));
    for (const k of ['torso', 'head']) this.m[k].setColorAt(i, skin);
    for (const k of ['arm', 'fore', 'thigh', 'shin']) { this.m[k].setColorAt(i * 2, skin); this.m[k].setColorAt(i * 2 + 1, skin); }
    this.m.kilt.setColorAt(i, col(['#f6ead2', '#efdfc0', '#fbf3e2', '#e2cda4'][Math.floor(rnd() * 4)]));
    for (const k of ['belt', 'band', 'wrap']) this.m[k].setColorAt(i, col(team));
    const h = rnd(); this.extra[i] = [h < .6 ? ['hair', 'band'] : h < .85 ? ['wrap'] : ['hair'], tool, rr(.95, 1.07)];
  }
  // كل فريم بنرص اللي باينين بس ورا بعض، فاللي بعيد أو ورا الكاميرا مالوش تكلفة
  put(k, i, mat) { const m = this.m[k]; if (this.c[k] * 16 + 16 > m.instanceMatrix.array.length) return; const s = this.c[k]++, a = m.instanceColor.array, b = this.src[k]; mat.toArray(m.instanceMatrix.array, s * 16); a[s * 3] = b[i * 3]; a[s * 3 + 1] = b[i * 3 + 1]; a[s * 3 + 2] = b[i * 3 + 2]; }
  look(cam) { this.eye = cam.position; cam.getWorldDirection(this.dir ??= new THREE.Vector3()); }
  set(i, x, y, z, ry, pose, t, o) {
    if (!this.src) { this.src = {}; this.c = {}; for (const k in this.m) { this.src[k] = this.m[k].instanceColor.array.slice(); this.c[k] = 0; } }
    if (this.eye) { const a = x - this.eye.x, b = y - this.eye.y, c = z - this.eye.z; if (a * this.dir.x + b * this.dir.y + c * this.dir.z < -14 || a * a + b * b + c * c > this.far * this.far) return; }
    const r = this.rig, e = this.extra[i];
    pose(r, t, o || undefined); r.root.position.set(x, y, z); r.root.rotation.set(0, ry, 0); r.root.scale.setScalar(e[2]); r.root.updateMatrixWorld(true);
    for (let s = 0; s < 12; s++) { const [n, k] = SLOT[s]; this.put(k, s > 3 ? i * 2 + (s & 1) : i, r[n].matrixWorld); }
    for (const k of e[0]) this.put(k, i, r.head.matrixWorld);
    if (e[1]) this.put(e[1], i, e[1] === 'jar' ? r.head.matrixWorld : r.foreR.matrixWorld);
  }
  // لبس جديد لراجل من رجالة المهمات: لون الفرقة، والراس، والعدة، والطول
  redress(i, { team, tool = null, head, h } = {}) { if (!this.src) this.set(i, 0, -90, 0, 0, POSE.stand, 0); if (team) { const c = col(team); for (const k of ['belt', 'band', 'wrap', 'kilt']) this.src[k].set([c.r, c.g, c.b], i * 3); } this.extra[i] = [head || this.extra[i][0], tool, h || this.extra[i][2]]; }
  tool(i, k) { this.extra[i][1] = k; }
  jar(i, on) { this.extra[i][1] = on ? 'jar' : null; }
  done() { for (const k in this.m) { const m = this.m[k]; m.count = this.c[k]; this.c[k] = 0; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; } }
}

/* ---------- الأبطال الأربعة ---------- */
const collar = (a, b, c) => merge([
  loft([[.555, .094, .092, 0, .01], [.525, .15, .125, 0, .012]], c), loft([[.527, .148, .122, 0, .012], [.492, .215, .155, 0, .014]], (x, y, z) => (Math.atan2(z, x) * 6 % 1 + 1) % 1 > .5 ? a : b, { vary: .02 }), loft([[.494, .213, .153, 0, .014], [.452, .262, .184, 0, .016]], c)]);
// العصاية تفضل واقفة مهما الدراع اتحرك
const _a = new THREE.Quaternion(), _b = new THREE.Quaternion();
export function plant(r, lean = 0) { if (!r.staff) return; r.root.updateMatrixWorld(true); r.foreR.getWorldQuaternion(_a).invert(); r.root.getWorldQuaternion(_b); r.staff.quaternion.copy(_a.multiply(_b)); if (lean) r.staff.rotateX(lean); }
const cuff = (y, r, c) => loft([[y - .03, r, r * 1.05], [y + .03, r, r * 1.05]], c);
const stripes = (a, b, f = 34) => (x, y) => Math.floor(y * f) & 1 ? a : b;
function khat(a, b) { // غطا الراس المقلّم
  let n = 0; const s = () => (n++ >> 3) & 1 ? a : b; // خط كل حلقة
  const dense = (R, h = .036) => { const o = [R[0]]; for (let i = 1; i < R.length; i++) { const p = R[i - 1], q = R[i], m = Math.max(1, Math.round((q[0] - p[0]) / h)); for (let j = 1; j <= m; j++) o.push([0, 1, 2, 3, 4].map(e => (p[e] ?? 0) + ((q[e] ?? 0) - (p[e] ?? 0)) * j / m)); } n = 0; return o; };
  return merge([loft(dense([[.205, .146, .140, 0, -.022], [.245, .150, .152, 0, -.012], [.29, .150, .155, 0, -.014], [.325, .122, .128, 0, -.02], [.350, .07, .075, 0, -.02]]), s, { vary: .02 }),
    loft(dense([[-.10, .15, .055, 0, -.12], [-.02, .172, .065, 0, -.112], [.08, .178, .075, 0, -.10], [.16, .168, .085, 0, -.085], [.25, .146, .09, 0, -.07]]), s, { vary: .02 }),
    ...[1, -1].map(k => loft(dense([[-.13, .032, .030, k * .118, .065], [-.02, .045, .036, k * .132, .045], [.10, .040, .040, k * .140, .015], [.22, .024, .05, k * .136, 0]]), s, { vary: .02 })),
    loft([[-.34, .022, .022, 0, -.150], [-.30, .040, .032, 0, -.155], [-.12, .036, .030, 0, -.165], [.04, .05, .03, 0, -.165]], (x, y) => y < -.27 ? PAL.gold : y < -.2 ? a : b, { n: 6 }),
    loft([[.222, .151, .150, 0, -.006], [.252, .153, .157, 0, -.008]], PAL.gold)]);
}
const wig = merge([loft([[.20, .142, .135, 0, -.024], [.29, .143, .150, 0, -.012], [.35, .10, .105, 0, -.016], [.375, .04, .045, 0, -.016]], PAL.hair, { vary: .3 }),
  ...[1, -1].map(k => loft([[-.01, .036, .10, k * .142, -.03], [.12, .036, .108, k * .146, -.02], [.24, .026, .11, k * .134, -.015]], PAL.hair, { vary: .35 })),
  loft([[-.01, .145, .035, 0, -.13], [.22, .135, .035, 0, -.125]], PAL.hair, { vary: .35 }), loft([[.225, .147, .152, 0, -.008], [.243, .147, .153, 0, -.008]], PAL.gold)]);
const beard = hull([[-.095, .10, .075], [.095, .10, .075], [-.05, .072, .125], [.05, .072, .125], [-.05, -.03, .10], [.05, -.03, .10], [0, -.055, .115], [0, .03, .150], [-.08, .02, .07], [.08, .02, .07]], '#241820', .12);
const longKilt = (a, b, e) => merge([loft([[-.76, .235, .215], [-.70, .236, .214], [-.35, .226, .192], [-.06, .210, .162], [.07, .180, .134]], (x, y, z) => y < -.71 ? e : (Math.atan2(z, x) * 5.1 % 1 + 1) % 1 > .5 ? a : b, { vary: .025 }), hull([[-.05, .05, .125], [.05, .05, .125], [-.075, -.66, .235], [.075, -.66, .235], [0, -.62, .262], [0, .05, .155]], e)]);
const SHIN = loft([[.03, .060, .066], [-.12, .066, .076, 0, -.014], [-.39, .040, .044]], W, { vary: .035 }), FOOT = hull([[-.04, .02, -.06], [.04, .02, -.06], [-.045, -.08, -.075], [.045, -.08, -.075], [-.055, -.08, .15], [.055, -.08, .15], [-.03, .02, .05], [.03, .02, .05], [0, -.04, .175], [-.03, -.08, .19], [.03, -.08, .19]], W);
export function hero(kind) {
  const r = new Rig(), g = r.root, add = (n, geo, mat = MAT.flat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; r[n].add(m); return m; };
  const K = { chief: '#a8622f', engineer: '#bd7a45', merer: '#8a4d2b', scribe: '#c98a55' }[kind];
  for (const [n, k] of SLOT) if (k !== 'belt' && !(k === 'kilt' && kind !== 'chief' && kind !== 'merer') && k !== 'shin') add(n, k === 'kilt' ? tint(P.kilt, PAL.linen) : tint(P[k], K), k === 'kilt' ? MAT.flat : MAT.skin);
  // القدم مفصل لوحده، عشان تلمس الأرض بالكعب وتزق بالمشط
  for (const [sh, ft] of [['shinL', 'footL'], ['shinR', 'footR']]) { add(sh, tint(SHIN, K), MAT.skin); const o = r[ft] = new THREE.Object3D(); o.position.y = -.38; r[sh].add(o); add(ft, tint(FOOT, K), MAT.skin); }
  const gold = '#f7bd45';
  if (kind === 'chief') {
    add('kilt', tint(P.belt, PAL.carmine)); add('kilt', merge([cuff(.075, .0, gold), block(.09, .075, .03, .01, gold).translate(0, .07, .150)]));
    add('torso', collar(PAL.lapis, PAL.carmine, gold)); add('head', khat(PAL.lapis, '#f7ecd6')); add('head', hull([[-.03, .035, .105], [.03, .035, .105], [-.022, -.05, .115], [.022, -.05, .115], [0, .0, .140]], '#241820'));
    // وشاح الفرقة الأحمر
    add('torso', merge([hull([[.20, .47, .11], [.27, .43, .11], [-.12, .04, .125], [-.17, .10, .11], [.10, .33, .215], [.13, .28, .21], [-.10, .10, .150]], PAL.carmine), hull([[.20, .48, -.08], [.27, .44, -.08], [-.13, .04, -.12], [-.17, .10, -.10], [.08, .30, -.160]], PAL.carmine), hull([[.17, .49, .10], [.26, .46, .10], [.17, .51, -.08], [.26, .48, -.08], [.20, .53, 0]], PAL.carmine)]));
    for (const a of ['foreL', 'foreR']) add(a, cuff(-.20, .050, '#7b4826')); for (const a of ['armL', 'armR']) add(a, cuff(-.15, .080, gold));
    const st = add('foreR', merge([rod([0, -1.12, 0], [0, .78, 0], .021, .024, PAL.wood), loft([[.70, .034], [.80, .046]], gold, { n: 7 }), loft([[.80, .03], [.86, .066], [.93, .055], [.98, .02]], PAL.carmine, { n: 7 }), loft([[.52, .029], [.60, .029]], PAL.lapis, { n: 7 })])); st.position.set(0, -.30, .035); r.staff = st;
  }
  if (kind === 'engineer') {
    add('kilt', longKilt('#fffaf0', '#efe4cf', gold)); add('torso', collar(PAL.teal, PAL.lapis, gold));
    add('torso', merge([loft([[.02, .19, .135, 0, 0], [.24, .236, .200, 0, .016], [.42, .282, .206, 0, .010], [.50, .245, .15, 0, .002]], (x, y, z) => x + y * .9 > .28 ? '#fffaf0' : '#f1e6d2', { cap: false }), hull([[.27, .47, -.05], [.31, .44, .0], [.27, .10, .02], [.24, .08, -.10], [.29, .45, .09], [.27, .12, .08]], '#fffaf0')]));
    add('kilt', loft([[.03, .190, .142], [.095, .182, .136]], gold)); add('head', loft([[.262, .119, .129, 0, -.006], [.284, .114, .124, 0, -.006]], gold));
    add('foreL', merge([rod([-.02, -.30, -.18], [-.02, -.30, .42], .042, .042, '#efd9a4', 8), rod([-.02, -.30, .10], [-.02, -.30, .15], .047, .047, PAL.carmine, 8)]));
    const st = add('foreR', merge([box(.045, 1.55, .03, (x, y) => Math.floor(y * 8 + 50) & 1 ? '#8a5630' : '#f0cf8a'), block(.075, .09, .06, .015, gold).translate(0, .80, 0)])); st.position.set(0, -.42, .035); r.staff = st;
  }
  if (kind === 'merer') {
    add('kilt', tint(P.belt, PAL.teal)); add('head', P.hair.clone()); add('head', beard); add('head', loft([[.228, .131, .141, 0, -.004], [.27, .129, .140, 0, -.006]], PAL.teal));
    add('torso', merge([loft([[.18, .262, .20, .02, -.025], [.22, .30, .225, .01, -.02], [.40, .325, .225, 0, -.008], [.50, .262, .165, 0, -.002], [.555, .125, .115, 0, .008]], (x, y) => y < .205 ? gold : PAL.teal, { cap: false }), hull([[-.24, .30, -.18], [.24, .30, -.18], [-.26, -.50, -.27], [.26, -.50, -.27], [0, -.48, -.34], [0, .42, -.18], [-.2, .28, -.13], [.2, .28, -.13], [.24, -.48, -.23], [-.24, -.48, -.23]], (x, y) => y < -.42 ? gold : PAL.teal), block(.08, .08, .03, .015, gold).translate(.10, .40, .225)]));
    for (const a of ['foreL', 'foreR']) add(a, cuff(-.20, .050, '#7b4826'));
    const st = add('foreR', merge([rod([0, -1.1, 0], [0, 1.0, 0], .023, .023, PAL.wood), hull([[-.10, 1.02, 0], [.10, 1.02, 0], [-.09, 1.55, 0], [.09, 1.55, 0], [0, 1.65, 0], [0, 1.0, .02], [0, 1.3, .025], [0, 1.3, -.025]], (x, y) => y > 1.42 ? PAL.teal : '#b97b45')])); st.position.set(0, -.30, .035); r.staff = st;
  }
  if (kind === 'scribe') {
    r.torso.scale.set(1.04, 1, 1.12); add('kilt', longKilt('#f8eedb', '#ead9ba', PAL.ochre)); add('kilt', tint(P.belt, PAL.ochre)); add('head', wig); add('torso', collar(PAL.ochre, PAL.carmine, gold));
    add('torso', merge([hull([[-.20, .47, .11], [-.27, .43, .11], [.13, .02, .135], [.18, .08, .11], [-.10, .33, .215], [-.13, .28, .21], [.10, .10, .155]], '#fff7e6'), hull([[-.20, .48, -.08], [-.27, .44, -.08], [.13, .02, -.12], [.17, .08, -.10], [-.08, .30, -.16]], '#fff7e6')]));
    add('foreL', at(merge([block(.34, .025, .46, .008, '#7b4826'), box(.29, .012, .40, '#f4e3b5').translate(0, .018, 0), ...[0, 1, 2, 3, 4].map(i => box(.20 - (i % 3) * .035, .004, .016, i ? '#3a2a2c' : PAL.carmine, 0).translate((i % 3) * .012, .027, -.13 + i * .062))]), -.11, -.36, .10, .75, 0, 0));
    add('foreR', rod([.0, -.31, -.05], [.0, -.36, .20], .010, .007, PAL.carmine));
  }
  // البردية المفتوحة، بتظهر لما اللاعب يفتحها
  { const p = add('torso', merge([box(.46, .34, .012, (x, y) => Math.abs(x) < .17 && Math.floor(y * 26) & 1 ? '#8a4a2a' : '#f2dca6', .02), rod([-.26, .17, 0], [.26, .17, 0], .026, .026, '#dcb676'), rod([-.26, -.17, 0], [.26, -.17, 0], .026, .026, '#dcb676')])); p.position.set(0, .34, .50); p.rotation.x = -.75; p.visible = false; r.sheet = p; }
  if (kind === 'chief') add('kilt', rod([.12, .10, .15], [.20, -.14, .24], .032, .032, '#efd9a4', 7));
  r.long = kind === 'engineer' || kind === 'scribe'; g.scale.setScalar(kind === 'chief' ? 1.10 : 1.05);
  return r;
}

/* ---------- حركة الأبطال: خطوة بتلمس الأرض، ومزج بين كل حركة والتانية، ولكل واحد طبعه ---------- */
const JN = ['pelvis', 'torso', 'kilt', 'head', 'armL', 'foreL', 'armR', 'foreR', 'legL', 'shinL', 'legR', 'shinR', 'footL', 'footR'], cl = (x, a, b) => mx(a, Math.min(b, x)), mixr = (a, b, k) => a + (b - a) * k, sm = x => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); };
const pr = (r, o) => { for (const k in o) r[k].rotation.set(...o[k]); };
// أوطى نقطة في الرجل، بالكعب والمشط
const reach = (l, s, f) => { const a = l.rotation.x, b = a + s.rotation.x, c = b + f.rotation.x; return .42 * C(a) + .38 * C(b) + mx(.08 * C(c) + .17 * S(c), .08 * C(c) - .07 * S(c)); };
function gait(r, p, k, o) { // k: صفر ماشي، واحد بيجري بأقصى سرعة
  const A = mixr(.5, .92, k) * (r.long ? .74 : 1), K = mixr(.95, 1.75, k), back = mixr(0, -.12, k);
  for (const [l, s, f, q] of [[r.legL, r.shinL, r.footL, p], [r.legR, r.shinR, r.footR, p + Math.PI]]) { const a = ((q % 6.2832) + 6.2832) % 6.2832, c = C(a), sw = mx(0, C(a - .3)), off = Math.exp(-(((a - 4.35) / .5) ** 2)), hit = Math.exp(-(((a - 1.9) / .45) ** 2)); l.rotation.x = back - S(a) * A; s.rotation.x = .1 + Math.pow(sw, 1.25) * K + hit * mixr(.16, .4, k); const flat = -(l.rotation.x + s.rotation.x), st = sm(-c * 2.2 + .5); f.rotation.x = cl(flat * st + off * mixr(.45, .7, k) - (1 - st) * .12, -.75, .8); }
  const s1 = S(p), c2 = C(p * 2);
  r.pelvis.rotation.set(0, -s1 * mixr(.13, .2, k), C(p) * mixr(.05, .035, k)); r.torso.rotation.set(mixr(.07, .3, k) + c2 * .025 + (o.push || 0), s1 * mixr(.24, .38, k), -C(p) * .045 - (o.turn || 0)); r.head.rotation.set(-mixr(.03, .2, k) - c2 * .02, -s1 * mixr(.1, .17, k), (o.turn || 0) * .5);
  r.kilt.rotation.set(mixr(.02, .14, k), 0, 0); r.kilt.scale.z = 1 + Math.abs(s1) * mixr(.12, .3, k) * (r.long ? 2 : 1);
  const sw = mixr(.5, .95, k), el = mixr(-.45, -1.45, k); r.armL.rotation.set(s1 * sw + .06, 0, mixr(.13, .2, k)); r.foreL.rotation.set(el - mx(0, -s1) * .35, 0, -.12); r.armR.rotation.set(-s1 * sw + .06, 0, -mixr(.13, .2, k)); r.foreR.rotation.set(el - mx(0, s1) * .35, 0, .12);
  if (r.staff) { r.armR.rotation.set(-.5 - s1 * mixr(.28, .3, k), 0, -.24); r.foreR.rotation.set(mixr(-.95, -.75, k) + s1 * .16, 0, 0); r.lean = mixr(.16 + s1 * .2, .95 + s1 * .08, k); } else r.lean = 0;
  return mixr(.012, .075, k) * mx(0, -c2);
}
// وقفة: نفَس، ونقل الوزن من رجل لرجل، والراس بتبص حواليها
function rest(r, t, side = 1) {
  const b = S(t * 1.9), w = S(t * .37) * .5 + side * .5; r.lean = 0; r.kilt.scale.z = 1; r.pelvis.rotation.set(0, side * .1, w * .055); r.torso.rotation.set(.015 + b * .016, -side * .08 + S(t * .5) * .05, -w * .075); r.head.rotation.set(-.02 + S(t * .61) * .05, S(t * .43) * .42 + S(t * 1.13) * .08, w * .03);
  r.legL.rotation.set(-.05, .1, .06 - w * .055); r.legR.rotation.set(.04, -.2, -.1 - w * .055); r.shinL.rotation.x = .06 + mx(0, -w) * .3; r.shinR.rotation.x = .07 + mx(0, w) * .34; r.legR.rotation.x -= mx(0, w) * .15; r.legL.rotation.x -= mx(0, -w) * .15; r.footL.rotation.x = -(r.legL.rotation.x + r.shinL.rotation.x); r.footR.rotation.x = -(r.legR.rotation.x + r.shinR.rotation.x);
  r.armL.rotation.set(.04 + b * .015, 0, .13); r.foreL.rotation.set(-.28, 0, 0); r.armR.rotation.set(.04, 0, -.13); r.foreR.rotation.set(-.28, 0, 0); if (r.staff) { r.armR.rotation.set(-.62 + b * .02, 0, -.24); r.foreR.rotation.set(-.95, 0, 0); }
}
const HOLDS = { armL: [-.55, 0, -.14], foreL: [-1.25, 0, 0], armR: [-.55, 0, .1], foreR: [-1.2, 0, 0] };
const DO = {
  hip(r, t) { rest(r, t, 1); pr(r, { armL: [.28, 0, .88], foreL: [-.38, 0, -1.68] }); },
  read(r, t) { rest(r, t, -1); const l = (t * .5) % 1; pr(r, { armL: [-.78, 0, .1], armR: [-.78, 0, -.1], foreL: [-1.02, 0, -.25], foreR: [-1.02, 0, .25], head: [.34 + l * .1, S(t * 3.1) * .1, 0] }); r.torso.rotation.x += .05; },
  // المشرف بيشاور بالعصاية ويبص على رجالته
  boss(r, t) { rest(r, t, -1); const k = S(t * 1.5) * .5 + .5; pr(r, { armL: [-1.42 - k * .12, .55 + S(t * .8) * .25, .2], foreL: [-.16, 0, 0], head: [.04, .4 + S(t * .8) * .22, 0] }); r.torso.rotation.y += .22; },
  // المهندس بيقيس بعينه على القصبة
  sight(r, t) { rest(r, t, 1); pr(r, { armR: [-1.42, -.1, -.06], foreR: [-.12, 0, 0], armL: [-1.15, -.35, .1], foreL: [-1.05, 0, 0], head: [.03, -.08 + S(t * .9) * .03, -.14] }); r.torso.rotation.y -= .16; r.lean = S(t * 1.3) * .05; },
  // مِرِر إيده فوق عينه وبيمسح النيل
  shade(r, t) { rest(r, t, -1); const y = S(t * .7) * .5; pr(r, { armL: [-1.75, 0, .62], foreL: [-1.95, 0, -.62], head: [-.05, y, 0] }); r.torso.rotation.y = y * .35; r.torso.rotation.x += .07; },
  // الكاتب بيكتب، ويرفع راسه يفكّر
  write(r, t) { rest(r, t, -1); const th = sm((S(t * .8) - .55) * 4), q = t * 9; pr(r, { armL: [-.5, 0, .02], foreL: [-1.2, 0, -.3], armR: [-.62 - th * .3, .42, .1], foreR: [-1.28 - th * .55 + S(q) * .05 * (1 - th), S(q * .5) * .14 * (1 - th), .28], head: [.42 - th * .52, th * .35, th * .12] }); r.torso.rotation.x += .08; },
  tally(r, t) { rest(r, t, 1); const k = S(t * 3.4) * .5 + .5; pr(r, { armL: [-.5, 0, .02], foreL: [-1.2, 0, -.3], armR: [-1.15 - k * .16, -.2 + S(t * .7) * .4, -.1], foreR: [-.5 + k * .25, 0, 0], head: [.03, S(t * .7) * .4, 0] }); },
  hold(r, t) { rest(r, t, 1); pr(r, HOLDS); },
  // أمر: خطوة لقدام ودراع يتفرد بحماس ويرجع
  point(r, t, o) { rest(r, t, 1); const q = cl(o.q ?? 1, 0, 1), k = sm(q / .22) * (1 + S(cl(q / .4, 0, 1) * Math.PI) * .12); pr(r, { armL: [-1.5 * k, .12, .12], foreL: [-.9 * (1 - k) - .1, 0, 0], legL: [-.42 * k, .1, .04], shinL: [.3 * k, 0, 0], legR: [.3 * k, -.2, -.06], shinR: [.1, 0, 0], head: [.03, .1, 0] }); r.footL.rotation.x = .12 * k; r.footR.rotation.x = -.4 * k; r.torso.rotation.set(.13 * k, -.3 * k, 0); },
  // ينادي الشدّادين: دراع يلف ويزق الهوا مع كل شدّة
  call(r, t, o) { rest(r, t, 1); const h = o.beat || 0; pr(r, { armL: [-1.9 + h * 1.25, 0, .4 - h * .2], foreL: [-1.0 + h * .8, 0, 0], armR: [-.95 - h * .25, 0, -.3] }); r.torso.rotation.x = .1 + h * .22; r.torso.rotation.y = -.15 + h * .3; r.head.rotation.x = -.12; },
  pour(r, t, o) { rest(r, t, 1); const q = cl(o.q ?? .5, 0, 1), k = S(q * Math.PI); pr(r, { armL: [-1.25 * k, .5 - q * 1.0, .1], foreL: [-.35, 0, 0], armR: [-1.25 * k, .5 - q * 1.0, -.1], foreR: [-.35, 0, 0], legL: [-.4 * k, .1, .05], shinL: [.55 * k, 0, 0], legR: [.25 * k, -.1, -.05], shinR: [.4 * k, 0, 0] }); r.torso.rotation.set(.5 * k, .35 - q * .7, 0); r.footL.rotation.x = -.15 * k; r.footR.rotation.x = -.6 * k; },
  give(r, t, o) { rest(r, t, 1); const k = sm(S(cl(o.q ?? .5, 0, 1) * Math.PI) * 1.8); pr(r, { armL: [-1.25 * k, 0, -.12], foreL: [-.5, 0, 0], armR: [-1.25 * k, 0, .12], foreR: [-.5, 0, 0], legL: [-.3 * k, 0, .04], shinL: [.25 * k, 0, 0] }); r.torso.rotation.x = .2 * k; r.head.rotation.set(.12, 0, 0); r.footL.rotation.x = .05 * k; },
  // الدفّة: الإيدين عليها والجسم بيميل مع اللفّة
  steer(r, t, o) { rest(r, t, 1); const s = o.turn || 0; pr(r, { armL: [-1.05 + s * .2, -s * .5, -.06], foreL: [-.55, 0, 0], armR: [-1.05 - s * .2, -s * .5, .06], foreR: [-.55, 0, 0], legL: [-.22, .15, .12], legR: [.2, -.15, -.12], head: [-.05, -s * .5 + S(t * .5) * .15, 0] }); r.torso.rotation.set(.1 + S(t * 1.2) * .03, -s * .35, s * .12 + S(t * .9) * .03); r.footL.rotation.x = .1; r.footR.rotation.x = -.25; r.lean = .5; },
};
const IDLE = { chief: ['hip', 'boss', 'read'], engineer: ['hip', 'sight', 'read'], merer: ['shade', 'hip'], scribe: ['write', 'tally'] };
// o: v السرعة، t الوقت، m حركة مطلوبة، q تقدّمها، turn، hand شايل حاجة، lead بيقود زلاجة، sheet معاه بردية
export function act(r, kind, dt, o) {
  if (!r.from) { r.from = JN.map(() => [0, 0, 0]); r.fy = .88; r.mix = 0; r.ph = 0; r.vs = 0; }
  const go = o.v > .7; r.vs += (o.v - r.vs) * Math.min(1, dt * 9); let m = o.m; if (!m) { if (go) m = 'go'; else if (o.hand) m = 'hold'; else if (o.lead) m = 'call'; else { const l = IDLE[kind], a = (o.t + (kind.length * 3.3)) / 6.5; m = l[Math.floor(a) % l.length]; if (m === 'read' && !o.sheet) m = l[0]; } }
  if (m !== r.mode) { if (r.mode) { JN.forEach((k, i) => { const e = r[k].rotation; r.from[i] = [e.x, e.y, e.z]; }); r.fy = r.pelvis.position.y; r.mix = 1; } r.mode = m; } r.mix = mx(0, r.mix - dt / (m === 'point' || m === 'go' ? .16 : .32));
  base(r); let y = 0; r.pu = (r.pu || 0) + (cl((o.v - r.vs) * .035, -.22, .22) - (r.pu || 0)) * Math.min(1, dt * 8);
  if (m === 'go') { const k = sm((r.vs - 3) / 13); r.ph += dt * mixr(5.5, 15.2, cl(r.vs / 16, 0, 1)); y = gait(r, r.ph, k, { turn: o.turn, push: r.pu }); if (o.hand) pr(r, HOLDS); else if (o.lead) { const h = o.beat || 0; pr(r, { armL: [-1.9 + h * 1.2, 0, .4], foreL: [-1.0 + h * .8, 0, 0] }); } } else (DO[m] || DO.hip)(r, o.t, o);
  if (r.sheet) r.sheet.visible = m === 'read' || (m === 'give' && o.q > .12 && o.q < .7);
  if (r.staff) { r.staff.visible = m !== 'read' && m !== 'give' && m !== 'pour'; }
  const f = sm(r.mix); if (f) JN.forEach((k, i) => { const e = r[k].rotation, a = r.from[i]; e.set(mixr(e.x, a[0], f), mixr(e.y, a[1], f), mixr(e.z, a[2], f)); });
  r.pelvis.position.y = mx(reach(r.legL, r.shinL, r.footL), reach(r.legR, r.shinR, r.footR)) + y; r.ln = (r.ln || 0) + ((r.lean || 0) - (r.ln || 0)) * Math.min(1, dt * 12 || 1); plant(r, r.ln);
}
