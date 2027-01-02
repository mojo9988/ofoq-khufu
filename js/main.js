import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { SUN, FOG, time, MAT, inst, hull, tris, loft, paint, rnd, rr, clamp, lerp, ss, col } from './kit.js';
import { Crowd, POSE, PAL, hero, act } from './people.js';
import * as W from './world.js';
import { Top } from './top.js';
import { N } from './play.js';
import { Game } from './game.js';
import * as X from './sim.js';
import { hints, info, tags, tasks, guide, king } from './hints.js';
import { ui } from './ui.js';
import { Net, link as roomUrl } from './net.js';

const q = new URLSearchParams(location.search), $ = i => document.getElementById(i);
const lo = q.has('lo') || Math.min(innerWidth, innerHeight) < 600 || matchMedia('(pointer:coarse)').matches;
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: false, powerPreference: 'high-performance' });
// مستوى الجودة: 3 كارت شاشة قوي، 2 متوسط، 1 مدمج، 0 ضعيف جدًا. بيتظبط لوحده حسب السرعة
const gpu = (() => { const g = renderer.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''; })();
let tier = q.has('q') ? +q.get('q') : lo ? 1 : /NVIDIA|Radeon (RX|Pro)|Apple M|Arc/i.test(gpu) ? 3 : /SwiftShader|Basic Render/i.test(gpu) ? 0 : 1;
const TIER = [{ dpr: .7, sh: 1024, each: 3 }, { dpr: 1, sh: 2048, each: 2 }, { dpr: 1.25, sh: 2048, each: 1 }, { dpr: 1.5, sh: 4096, each: 1 }];
let dpr = Math.min(devicePixelRatio || 1, TIER[tier].dpr); renderer.setPixelRatio(dpr);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(FOG.color, FOG.density);
const cam = new THREE.PerspectiveCamera(42, 1, .3, 6000);

const sun = new THREE.DirectionalLight('#ffd49a', 4.9); sun.castShadow = true; sun.shadow.radius = 1.9;
sun.shadow.mapSize.setScalar(TIER[tier].sh); sun.shadow.bias = -.00012; sun.shadow.normalBias = .06; scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight('#d3cfd0', '#e2a56c', 1.75); scene.add(hemi);
const world = W.build(scene, lo), top = (W.clouds(renderer, world.sky, lo ? 1024 : 2048), new Top(scene))

/* ---------- الفرق والزلاجات ---------- */
const TEAMS = [PAL.carmine, PAL.lapis, PAL.teal, PAL.ochre, PAL.lapis], ROWS = 7, PER = ROWS * 2 + 3;
const NS = 5, NG = 47, NM = 11, NC = lo ? 10 : 22, NT = lo ? 12 : 30, NV = lo ? 8 : 22;
const crowd = new Crowd(NS * PER + NM + NC + NT + NV + NG); scene.add(...crowd.meshes);
const mine = W.RAMP_AT + 1, sleds = [];
for (let i = 0; i < NS; i++) {
  const g = new THREE.Group(), m = new THREE.Mesh(W.sledGeo(TEAMS[i]), MAT.flat); m.castShadow = m.receiveShadow = true; g.rotation.order = 'YXZ';
  const w = new THREE.Mesh(loft([[0, .03], [-.35, .05], [-.75, .035]], '#8fe0e6', { n: 5 }), MAT.flat); g.add(m); scene.add(g, w);
  sleds.push({ g, w, d: [mine, mine + 47, mine + 92, 62, 18][i], ph: i * .37 });
  for (let k = 0; k < PER; k++) crowd.dress(i * PER + k, TEAMS[i], k === ROWS * 2 ? 'jar' : null);
}
const ropeN = NS * 2 * (ROWS + 1), rope = inst(paint(new THREE.CylinderGeometry(.05, .05, 1, 6).translate(0, .5, 0), '#d8ac68'), MAT.flat, Array.from({ length: ropeN }, () => ({ p: [0, 0, 0] }))); scene.add(rope);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), U = new THREE.Vector3(0, 1, 0), A = new THREE.Vector3(), Bv = new THREE.Vector3(), D = new THREE.Vector3(), pt = {};
const link = (i, a, b) => { D.subVectors(b, a); const l = D.length(); _q.setFromUnitVectors(U, D.divideScalar(l)); _m.compose(a, _q, D.set(1, l, 1)); rope.setMatrixAt(i, _m); };

let base = NS * PER; const mason = [], carry = [], tops = [], vil = [];
[[-20, 196, 1.9, 0], [-24.5, 192, -2, .4], [-20, 186, 0, 1.9], [-26, 183, 2.1, 0], [-31, 190, 0, 1.9], [-19, 176, 2, 0], [22, 184, -2.1, 0], [21, 175, 0, 1.8], [-34, 196, 0, -1.8], [26, 179, 2.1, 0], [-25, 173, 0, 1.8]].forEach(([x, z, ox, oz]) => { mason.push({ i: base, x: x + ox, z: z + oz, ry: Math.atan2(-ox, -oz), ph: rr(0, 6) }); crowd.dress(base++, TEAMS[base % 4], 'mallet'); });
for (let k = 0; k < NC; k++) { carry.push({ i: base, d: rr(0, 1), v: rr(1.1, 1.5), up: k % 3 === 0, s: rr(6.6, 7.6) }); crowd.dress(base++, TEAMS[k % 4], k % 3 ? 'jar' : null); }
for (let k = 0; k < NT; k++) {
  const e = { i: base, ph: rr(0, 6) };
  if (k < NT * .45) { const h = X.B.HT - 1; e.x = rr(-h, h); e.z = rr(-h, h); e.y = W.RISE; e.top = true; if (Math.max(Math.abs(e.x), Math.abs(e.z)) < 11) { e.x = e.x < 0 ? -rr(11, h) : rr(11, h); } }
  else { const c = 9 + Math.floor(rnd() * 15), y = c * W.CH, s = k % 2, u = rr(-.8, .8) * W.half(y), v = W.half(y) - .4; if (!s && Math.abs(u) < 13) e.x = u + 26; else e.x = s ? -v : u; e.z = s ? u : v; e.y = y; e.x += W.BIG[0]; e.z += W.BIG[1]; e.y += W.groundY(...W.BIG) - 1; e.old = 1; }
  e.ry = rr(0, 6.3); e.pose = k % 3 ? POSE.lever : POSE.stand; tops.push(e); crowd.dress(base++, TEAMS[k % 4], null);
}
for (let k = 0; k < NV; k++) { const dock = k % 2; vil.push({ i: base, x: dock ? 124 + rr(-3, 3) : -100 + rr(-10, 8), z: dock ? 208 + rr(-15, 15) : 172 + rr(-8, 14), r: dock ? rr(.8, 2) : rr(1, 5), ph: rr(0, 6), sit: !dock && k % 4 === 0 }); crowd.dress(base++, TEAMS[k % 4], k % 4 === 1 ? 'jar' : null); }
const ids = Array.from({ length: NG }, (_, k) => { crowd.dress(base, TEAMS[k % 4], null); return base++; }); // رجالة المراحل
for (const m of crowd.meshes) if (m.instanceColor) m.instanceColor.needsUpdate = true;

/* ---------- الأبطال ---------- */
const H = {}; for (const k of ['chief', 'engineer', 'merer', 'scribe']) { H[k] = hero(k); scene.add(H[k].root); }
const CP = { chief: -2.55, engineer: -.85, merer: .85, scribe: 2.55 };

/* ---------- تراب ودخان وطيور ---------- */
const NP = lo ? 60 : 150, puff = new THREE.InstancedMesh(paint(new THREE.IcosahedronGeometry(1, 0), '#ffffff', .03), new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1, transparent: true, opacity: .32, depthWrite: false, emissive: '#b0713f', emissiveIntensity: .25 }), NP), pf = Array.from({ length: NP }, (_, i) => ({ t: rnd(), k: i })); puff.frustumCulled = false; puff.instanceMatrix.array.fill(0); scene.add(puff);
for (let i = 0; i < NP; i++) puff.setColorAt(i, col(i % 3 ? '#f2c795' : '#e9e0d6'));
const fire = [[-150, 118], [-120, 150], [-100, 112], [-62, 152]];
const birds = Array.from({ length: 16 }, (_, i) => { const m = new THREE.Mesh(tris([[[0, 0, .5], [0, 0, -.4], [1.5, .1, -.2]], [[0, 0, -.4], [0, 0, .5], [-1.5, .1, -.2]]], '#fffaf0', 0), MAT.leaf); m.scale.setScalar(1.1); scene.add(m); return { m, a: i * .05 + (i % 2) * .02, h: i % 2 ? 1 : -1, i }; });

/* ---------- كاميرا المنيو ---------- */
const V0 = { site: { t: [0, 12, 0], d: 88, yaw: .5, p: .15, fov: 40, w: 46 }, top: { t: [0, 0, 0], d: 42, yaw: .62, p: .2, fov: 44, w: 26 } };
let look = 'site', shake = 0;
function far(v) { let [x, y, z] = v.t; if (look === 'top') y = top.floor + 4; else { const k = cam.aspect > 1.1 ? 19 : 0; x += k * Math.cos(v.yaw); z -= k * Math.sin(v.yaw); y += k ? 7 : -7; } const d = Math.max(v.d, v.w / (2 * Math.tan(v.fov * Math.PI / 360) * cam.aspect)); cam.position.set(x + d * Math.sin(v.yaw) * Math.cos(v.p), y + d * Math.sin(v.p), z + d * Math.cos(v.yaw) * Math.cos(v.p)); cam.lookAt(x, y, z); if (cam.fov !== v.fov) { cam.fov = v.fov; cam.updateProjectionMatrix(); } }

/* ---------- العالم: محفوظ على الجهاز، وبتقعد في أي كرسي ---------- */
let paused = true, stormK = 0, mode = 'menu', saveT = 0, tk = 0, hl = [], endT = 0;
const KEY = 'khufu8', load = () => { try { return X.unpack(localStorage.getItem(KEY)); } catch { return null; } }, save = () => { try { if (S.w && !S.net?.guest) localStorage.setItem(KEY, X.pack(S.w)); } catch { /* المتصفح مانع الحفظ */ } };
const C = { cam, scene, crowd, ids, H, top, say: (t, k) => ui.say(t, k), feed: (t, k) => ui.feed(t, k), good: () => {}, shake: v => shake = Math.max(shake, v), now: () => time.value, foam(p, v) { sparks.push({ p, v, t: 0, s: rr(.1, .24), l: rr(.6, 1), g: 8, c: rnd() < .5 ? '#f4fbf6' : '#cdeee8' }); },
  boom(p, k = 1) { shake = Math.max(shake, .16 * k); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; bits.push({ p: [p[0] + Math.cos(a) * 1.5, p[1] - .6, p[2] + Math.sin(a) * 1.5], v: [Math.cos(a) * 2.6, .8, Math.sin(a) * 2.6], t: 0, s: rr(.16, .36) * (.5 + k * .5), l: 1.2, g: 0 }); } },
  puff(p) { bits.push({ p: [...p], v: [rr(-.4, .4), 1.1, rr(-.4, .4)], t: 0, s: rr(.14, .3), l: .9, g: 0 }); },
  spark(p, c, n = 16) { for (let i = 0; i < n; i++) { const a = rr(0, 6.28), v = rr(2, 5); sparks.push({ p: [...p], v: [Math.cos(a) * v, rr(4, 9), Math.sin(a) * v], t: 0, s: rr(.09, .2), l: rr(1, 1.5), g: 18, c: i % 3 ? c : '#ffd27a' }); } } };
function stand(k, x, y, z, ry, pose, dt, t) { const r = H[k]; r.root.visible = true; r.root.position.set(x, y, z); r.root.rotation.y = ry; act(r, k, dt, { v: 0, t, m: pose }); }
// ذرات: تراب وشرر
const bits = [], sparks = [], BN = 70, SN = 130, bm = new THREE.InstancedMesh(puff.geometry, puff.material, BN), sm = new THREE.InstancedMesh(paint(new THREE.OctahedronGeometry(1, 0), '#ffffff', 0), new THREE.MeshBasicMaterial({ vertexColors: true }), SN); for (const [m, n] of [[bm, BN], [sm, SN]]) { m.frustumCulled = false; m.count = 0; for (let i = 0; i < n; i++) m.setColorAt(i, col('#f2c795')); scene.add(m); }
function particles(dt) { for (const [l, m, n] of [[bits, bm, BN], [sparks, sm, SN]]) { if (l.length > n) l.splice(0, l.length - n); let k = 0; for (let i = l.length - 1; i >= 0; i--) { const b = l[i]; b.t += dt / b.l; if (b.t >= 1) { l.splice(i, 1); continue; } b.v[1] -= b.g * dt; for (let a = 0; a < 3; a++) b.p[a] += b.v[a] * dt * (b.g ? 1 : 1 - b.t); m.setMatrixAt(k, _m.compose(A.set(...b.p), _q.setFromAxisAngle(U, b.t * 9), D.setScalar(b.s * (b.g ? 1 - b.t : Math.sin(Math.min(1, b.t + .15) * Math.PI) * 1.5 + .001)))); if (b.c) m.setColorAt(k, col(b.c)); k++; } m.count = k; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; } }
const fogA = new THREE.Color(FOG.color), fogB = new THREE.Color('#c07d45');
function storming(dt) { const w = mode === 'play' && !S.w?.done ? S.storm || 0 : 0; stormK += (w - stormK) * Math.min(1, dt * .9); const k = stormK < .005 ? 0 : stormK; scene.fog.density = lerp(FOG.density, .03, k * k); scene.fog.color.lerpColors(fogA, fogB, k); sun.intensity = lerp(4.9, 3.2, k); world.sky.material.uniforms.storm.value = k * .8; if (k > .2) for (let i = 0; i < 2; i++) if (rnd() < k * .6) bits.push({ p: [S.P.x + rr(-14, 14) - 8, S.P.y + rr(0, 7), S.P.z + rr(-10, 10)], v: [rr(16, 26), 0, rr(-2, 2)], t: 0, s: rr(.06, .16), l: 1.1, g: 0 }); }

const S = new Game(C);
function menu() { if (mode === 'play') save(); if (S.net) { S.net.close(); if (S.net.guest) history.replaceState(null, '', location.pathname); S.net = null; ui.net(null); } S.cvClose(); S.sel = null; mode = 'menu'; paused = true; look = 'site'; S.w = null; S.fix.visible = false; for (const n in H) H[n].root.visible = true; const w = load(); touchUI(); ui.menu(w); }
function begin(role, fresh) { const w = S.w || (!fresh && load()) || X.fresh(); if (w.done) return begin2(X.fresh(), role); if (!S.w) begin2(w, role); else sit(role); }
function begin2(w, role) { S.open(w); sit(role); }
/* ---------- أونلاين: أوضة بلينك لصاحبك ---------- */
const netEv = { state(t, k) { const n = S.net; if (!n) return; n.st = t; ui.net(n, k); if (!n.guest && k) C.say(t === 'in' ? 'صاحبك دخل!' : 'صاحبك خرج، والـ AI ماسك مكانه', t === 'in' ? 'good' : 'bad'); else if (n.guest && mode === 'play' && k) C.say(t === 'in' ? 'دخلت!' : 'النت قطع، بنرجّعك', t === 'in' ? 'good' : 'bad'); }, full(w, me) { const p0 = paused, was = mode === 'play' && S.me === me; cap3.visible = false; endT = 0; cap3.on = 0; lostUp = false; S.open(w); sit(X.SEATS[me]); if (was) { paused = p0; if (!p0) { ui.close(); touchUI(); } } } };
function room(role) { cap3.visible = false; endT = 0; cap3.on = 0; S.w = null; const me = X.SEATS.indexOf(role); S.net = new Net(S, netEv); begin(role); S.net.host(me === 0 ? 2 : 0); ui.room(S.net); }
function join(id) { S.net = new Net(S, netEv); ui.join(S.net); S.net.join2(id); }
const copy = async () => { const n = S.net; if (!n?.id) return; const u = roomUrl(n.id); try { await navigator.clipboard.writeText(u); C.say('اللينك اتنسخ', 'good'); } catch { ui.room(n); const i = $('rlink'); i?.select(); } };
function sit(role) { const o0 = S.me, was = S.w && S.role; S.sit(role); { const n = S.net; if (n && !n.guest && was && S.me === n.seat && o0 !== S.me) n.swap(o0); } mode = 'play'; look = 'play'; ui.role(role); ui.card(role, S, { info: info(S), g: guide(S) }); paused = true; S.camera(cam, 1, cam.aspect, 1); touchUI(); save(); }
function finale(dt) { endT += dt; look = 'top'; V0.top.yaw += dt * .16; S.stones(dt); S.plans(); if (endT > 1.2 && !cap3.on) { cap3.on = 1; C.spark([0, top.floor + 10, 0], '#ffd27a', 60); ui.say('أفق خوفو كمل!', 'good'); } if (endT > 7 && !paused) { paused = true; touchUI(); ui.won(S.w, S.net?.guest); try { if (!S.net?.guest) localStorage.removeItem(KEY); } catch { /* عادي */ } } }
const cap3 = new THREE.Mesh(hull([[-1, 0, -1], [1, 0, -1], [1, 0, 1], [-1, 0, 1], [0, 1.27, 0]], '#ffd15c', .02), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: .5, emissive: '#b8791a', emissiveIntensity: .5, flatShading: true })); cap3.scale.setScalar(4.2); cap3.visible = false; scene.add(cap3);
let lostUp = false; const touchUI = () => document.body.classList.toggle('live', mode === 'play' && !paused);

/* ---------- ماوس وكيبورد ولمس ---------- */
const cv = $('c'), joy = { x: 0, z: 0, id: null }, eye = { id: null }, keys = {}, live = () => mode === 'play' && !paused; let runOn = false, mouse = null, camT = 0, down = null; const spin = (dx, dy, k) => { S.yaw -= dx * k * sens; S.pitch = clamp(S.pitch + dy * k * sens * .8, .04, S.me === 0 ? .85 : .62); camT = 2.5; S.touchCam = S.t + 2.5; };
// الماوس بيتمسك جوه اللعبة: يلف الكاميرا بس، ومفيش حرف شاشة يوقّفه. لو المتصفح رفض: اسحب وإنت دايس
const touch = document.documentElement.classList.contains('touch'), SK = 'khufu-sens', TURN = .0026, AIM = .4; let sens = 1, held = false, again = false, bad = 0; try { sens = clamp(+localStorage.getItem(SK) || 1, .2, 3); } catch { /* عادي */ } ui.sens = () => sens;
const noLock = () => touch || bad > 2 || !cv.requestPointerLock, lock = () => { if (held || noLock() || !live() || S.cv) return; const no = e => { bad += /WrongDoc|NotSupp|NotAllowed/.test(e?.name) ? 9 : 1; if (bad > 2) C.feed('المتصفح ده مش بيمسك الماوس: دوس واسحب عشان تلف الكاميرا'); }; try { cv.requestPointerLock()?.catch?.(no); } catch (e) { no(e); } };
document.addEventListener('pointerlockchange', () => { const was = held; held = document.pointerLockElement === cv; document.body.classList.toggle('held', held); mouse = down = null; if (held) bad = 0; else { S.ptr = null; if (was && live() && !S.cv && !again) pause(); } });
document.addEventListener('input', e => { if (e.target.id !== 'sens') return; sens = clamp(+e.target.value || 1, .2, 3); try { localStorage.setItem(SK, sens); } catch { /* عادي */ } });
function hold() { if (held) { if (S.cv || paused || mode !== 'play') { again = !!S.cv; document.exitPointerLock(); } else S.ptr = [innerWidth * .5, innerHeight * AIM]; } else if (again && !S.cv) { again = false; lock(); } }
const scr = p => { A.set(...p).project(cam); return [(A.x * .5 + .5) * innerWidth, (.5 - A.y * .5) * innerHeight, A.z]; };
let cut = null; cv.addEventListener('pointerdown', e => { if (!live()) return; e.preventDefault(); if (S.cv) { if (e.button === 2) return S.wipe(); if (cut === null && !e.button) { cut = e.pointerId; try { cv.setPointerCapture(cut); } catch { /* عادي */ } S.drag(0, e.clientX, e.clientY); } return; } if (e.pointerType === 'mouse') { down = { x: e.clientX, y: e.clientY, b: e.button, go: held || noLock() }; lock(); return; } try { cv.setPointerCapture(e.pointerId); } catch { /* اللمسة خلصت */ } const T0 = { t0: performance.now(), x0: e.clientX, y0: e.clientY }; S.ptr = null; if (e.clientX < innerWidth * .5 && joy.id === null) { Object.assign(joy, T0); Object.assign(joy, { id: e.pointerId, sx: e.clientX, sy: e.clientY, x: 0, z: 0 }); const j = $('joy'); j.classList.add('on'); j.style.left = e.clientX + 'px'; j.style.top = e.clientY + 'px'; } else if (eye.id === null) Object.assign(eye, { id: e.pointerId, x: e.clientX, y: e.clientY }, T0); });
cv.addEventListener('pointermove', e => {
  if (!live()) return; if (S.cv) { if (e.pointerId === cut) S.drag(1, e.clientX, e.clientY); mouse = null; return; } if (e.pointerType === 'mouse') { if (held) { const x = e.movementX, y = e.movementY; if (Math.abs(x) < 500 && Math.abs(y) < 500) spin(x, y, TURN); return; } S.ptr = [e.clientX, e.clientY]; if (mouse && e.buttons & 7) spin(e.clientX - mouse.x, e.clientY - mouse.y, TURN * 1.6); mouse = { x: e.clientX, y: e.clientY }; return; }
  if (e.pointerId === joy.id) { let x = e.clientX - joy.sx, y = e.clientY - joy.sy; const l = Math.hypot(x, y), R = 54; if (l > R) { x *= R / l; y *= R / l; } joy.x = x / R; joy.z = -y / R; $('joy').firstChild.style.transform = `translate(${x}px,${y}px)`; } else if (e.pointerId === eye.id) { spin(e.clientX - eye.x, e.clientY - eye.y, .0085); eye.x = e.clientX; eye.y = e.clientY; }
});
const lift = e => { if (e.pointerId === cut) { cut = null; S.drag(2, e.clientX, e.clientY); down = null; return; } if (e.pointerType === 'mouse') { if (down?.go && live() && (held || Math.hypot(e.clientX - down.x, e.clientY - down.y) < 12)) down.b === 2 ? S.cancel() : S.click(...(held ? [innerWidth * .5, innerHeight * AIM] : [e.clientX, e.clientY])); down = null; return; } const tp = e.pointerId === joy.id ? joy : e.pointerId === eye.id ? eye : null; if (tp && e.type === 'pointerup' && live() && performance.now() - tp.t0 < 320 && Math.hypot(e.clientX - tp.x0, e.clientY - tp.y0) < 14) S.click(e.clientX, e.clientY, 1); if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.z = 0; const j = $('joy'); j.classList.remove('on'); j.style.left = j.style.top = ''; j.firstChild.style.transform = ''; } if (e.pointerId === eye.id) eye.id = null; };
cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift); cv.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') mouse = S.ptr = null; }); cv.addEventListener('wheel', e => { e.preventDefault(); const t = performance.now(); if (live() && t - (S.wh || 0) > 45) { S.wh = t; S.turn(Math.sign(e.deltaY)); } }, { passive: false }); cv.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; const c = e.code, was = keys[c]; keys[c] = 1; if (/Arrow/.test(c) || (/Space/.test(c) && !e.target.closest?.('button')) || (mode === 'play' && !paused && /Space|Tab/.test(c))) e.preventDefault(); if (was || mode !== 'play') return; if (/Escape|Tab|KeyP|KeyH/.test(c)) return pause(); if (!live()) return; if (/^(Digit|Numpad)[0-9]$/.test(c)) { const d = +c.at(-1); if (d > 0 && d < 5 && !S.net) return sit(X.SEATS[d - 1]); return; } if (c === 'KeyQ' && (S.sel || S.cv)) return S.tip(); if (c === 'KeyX') return S.cancel(); if (c === 'KeyT') return S.want(); if (/KeyE|Space|Enter/.test(c)) { S.hit = 1; S.press(); } if (/KeyQ|KeyR/.test(c)) { S.altHold = 1; S.alt(); } });
addEventListener('pointerdown', () => window.focus()); // جوه فريم: الكيبورد يفضل للعبة
addEventListener('keyup', e => { keys[e.code] = 0; if (/KeyE|Space|Enter/.test(e.code)) S.hit = 0; if (/KeyQ|KeyR/.test(e.code)) S.altHold = 0; }); addEventListener('blur', () => { S.hit = S.altHold = 0; for (const k in keys) keys[k] = 0; });
function pause() { if (mode !== 'play' || S.w?.done || S.w?.lost) return; paused = !paused; S.hit = S.altHold = 0; joy.x = joy.z = 0; if (paused) ui.card(S.role, S, { info: info(S), g: guide(S) }); else ui.close(); touchUI(); lock(); }
document.addEventListener('visibilitychange', () => { if (document.hidden && live() && !S.net) pause(); });
// الصفحة مستخبية وصاحبك لسه بيلعب: العالم يفضل ماشي
let bg = 0; setInterval(() => { const n = S.net, t = performance.now(), d = Math.min(3, (t - bg) / 1000); bg = t; if (n?.guest && t - last > 700) n.beat(); if ((!document.hidden && t - last < 700) || !n || n.guest || !S.w || S.w.lost || mode !== 'play') return; for (let i = d; i > .001; i -= .1) { X.step(S.w, Math.min(.1, i)); n.pump(Math.min(.1, i)); } }, 250);
document.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; b.blur(); const [a, v] = (b.dataset.do || '').split(':'); ({ role: () => { cap3.visible = false; endT = 0; cap3.on = 0; begin(v); }, online: () => ui.online(), host: () => room(v), copy, tip: () => S.tip(), share: () => S.net?.id && navigator.share?.({ url: roomUrl(S.net.id) }).catch(() => {}), fresh: () => { if (S.net?.guest) return; try { localStorage.removeItem(KEY); } catch { /* عادي */ } if (S.net) { const n = S.net; cap3.visible = false; endT = 0; cap3.on = 0; begin2(X.fresh(), S.role); if (n.up) { n.toMan(n.seat); n.full(); } return; } S.w = null; cap3.visible = false; endT = 0; cap3.on = 0; menu(); }, retry: () => { const w = S.w; if (S.net?.guest) return; X.DO.retry(w); S.open(w); sit(S.role); if (S.net?.up) { S.net.toMan(S.net.seat); S.net.full(); } paused = false; ui.close(); lostUp = false; }, go: () => { paused = false; ui.close(); }, menu: () => { if (S.w?.done) S.w = null, cap3.visible = false, endT = 0; cap3.on = 0; mode = S.w ? mode : 'menu'; menu(); }, free: () => { S.unstick(); S.camera(cam, 1, cam.aspect, 1); paused = false; ui.close(); }, pause })[a]?.(); touchUI(); lock(); });
$('run').addEventListener('pointerdown', e => { e.preventDefault(); runOn = !runOn; $('run').setAttribute('aria-pressed', runOn); });
$('ask').addEventListener('pointerdown', e => { e.preventDefault(); if (live()) S.want(); });
for (const [id, f] of [['act', () => S.press()], ['alt', () => S.alt()]]) { $(id).addEventListener('pointerdown', e => { e.preventDefault(); if (live()) { S[id === 'act' ? 'hit' : 'altHold'] = 1; f(); } }); for (const t of ['pointerup', 'pointercancel', 'pointerleave']) $(id).addEventListener(t, () => S[id === 'act' ? 'hit' : 'altHold'] = 0); }

/* ---------- الحركة ---------- */
const beat = t => { const p = (t % 1.7) / 1.7; return ss(0, .16, p) * (1 - ss(.34, .72, p)); };
function update(dt) {
  hold(); const t = time.value += dt, busy = mode === 'play' && look === 'play'; let ri = 0; crowd.look(cam); crowd.far = busy ? 170 : 420; 
  if (busy) {
    if (!paused) { S.run = runOn || keys.ShiftLeft || keys.ShiftRight; const run = 1, h = (keys.KeyD || keys.ArrowRight || 0) - (keys.KeyA || keys.ArrowLeft || 0), f = (keys.KeyW || keys.ArrowUp || 0) - (keys.KeyS || keys.ArrowDown || 0), n = Math.max(1, Math.hypot(h, f)), b = bot; S.step(dt, b ? b(dt) : { x: (h ? h / n * run : 0) || joy.x, z: (f ? f / n * run : 0) || joy.z });
      camT -= dt; if (touch) { // على الموبايل بس: ترجع ورا ضهرك براحة
        const a = Math.atan2(Math.sin(S.P.r - S.yaw), Math.cos(S.P.r - S.yaw)), g = !S.drive && camT < 0 ? clamp(a * .8, -.9, .9) * clamp((2.4 - Math.abs(a)) / .7, 0, 1) * clamp((S.P.v - 2) / 4, 0, 1) : 0; S.yv = (S.yv || 0) + (g - (S.yv || 0)) * (1 - Math.exp(-dt * 5)); S.yaw += S.yv * dt; }
      saveT += dt; if (saveT > 6) { saveT = 0; save(); } }
    else S.step(S.net ? dt : 0, { x: 0, z: 0 }); if (S.net && !S.net.guest) S.net.pump(dt);
  } if (S.w?.done && mode === 'play') finale(dt); if (S.w?.lost > 1.6 && mode === 'play' && !lostUp) { lostUp = true; paused = true; touchUI(); ui.lost(S.w, S.net?.guest); save(); } if (!S.w?.lost && lostUp) { lostUp = false; if (S.net?.guest && mode === 'play') { paused = false; ui.close(); touchUI(); } }
  world.ghost.visible = !busy && !S.w?.done;
  // زلاجات الخلفية
  const show = mode === 'menu'; rope.visible = show; sleds.forEach((s, si) => {
    s.g.visible = s.w.visible = show; if (!show) return; const hv = beat(t + s.ph), o = si * PER; s.d += dt * (.18 + hv * 1.35); if (s.d > W.PATH - 14) s.d = 6; W.pathAt(s.d, -4.1, pt); s.g.position.set(pt.x, pt.y + .03, pt.z); s.g.rotation.set(-pt.pitch - hv * .012, pt.ry, 0);
    for (const sd of [-1, 1]) { W.pathAt(s.d + 2.4, -4.1 + sd * .8, pt); A.set(pt.x, pt.y + .62, pt.z); for (let r = 0; r <= ROWS; r++) { const e = r === ROWS; W.pathAt(s.d + 4.3 + r * 1.42 - (e ? .75 : 0), -4.1 + sd * .92, pt); Bv.set(pt.x, pt.y + (e ? .55 : .93), pt.z); link(ri++, A, Bv); A.copy(Bv); if (e) continue; const k = r % 2 ? 1 : -1; W.pathAt(s.d + 3.95 + r * 1.42, -4.1 + sd * .92 + k * .27, pt); crowd.set(o + r * 2 + (sd > 0 ? 1 : 0), pt.x, pt.y, pt.z, pt.ry, POSE.pull, t + r * .31 + sd, { heave: hv, side: k }); } }
    W.pathAt(s.d + 3.7, -4.1, pt); crowd.set(o + ROWS * 2, pt.x, pt.y, pt.z, pt.ry + Math.PI, POSE.pour, t + si); W.pathAt(s.d + 3.25, -4.1, pt); s.w.position.set(pt.x, pt.y + .85, pt.z); for (const k of [0, 1]) { W.pathAt(s.d - 2.75, -4.1 + (k ? .55 : -.55), pt); crowd.set(o + ROWS * 2 + 1 + k, pt.x, pt.y, pt.z, pt.ry, POSE.push, t + k * .6, { heave: hv }); }
  }); rope.instanceMatrix.needsUpdate = true;
  for (const m of mason) crowd.set(m.i, m.x, W.groundY(m.x, m.z), m.z, m.ry, POSE.chisel, t + m.ph);
  if (!busy) for (const c of carry) { c.d = (c.d + dt * c.v / 150) % 1; const z = c.up ? lerp(200, 34, c.d) : lerp(34, 200, c.d); crowd.set(c.i, c.s, W.surfaceY(c.s, z) + .05, z, c.up ? Math.PI : 0, crowd.extra[c.i][1] ? POSE.carry : POSE.walk, t + c.v * 9); }
  for (const e of tops) if (!e.top || mode === 'menu') crowd.set(e.i, e.x, e.top ? top.floor : e.y, e.z, e.ry, e.pose, t + e.ph);
  for (const e of vil) if (mode === 'menu' || e.x < 100) { const a = e.ph + t * .9 / e.r, x = e.x + Math.cos(a) * e.r, z = e.z + Math.sin(a) * e.r; e.sit ? crowd.set(e.i, e.x, W.groundY(e.x, e.z), e.z, e.ph, POSE.sit, t) : crowd.set(e.i, x, Math.max(.32 * (x > 120), W.groundY(x, z)), z, -a, crowd.extra[e.i][1] ? POSE.carry : POSE.walk, t + e.ph); }
  crowd.done(); if (mode === 'menu') for (const k in H) { const x = W.CAST[0] + CP[k] * .85, z = W.CAST[1] + CP[k] * .5; stand(k, x, W.groundY(x, z) + .03, z, -CP[k] * .1 - .78, null, dt, t + CP[k]); }
  for (const b of world.boats) { const u = b.userData; b.visible = mode === 'menu'; if (!b.visible) continue; u.z += u.v * dt; if (u.z > 460) u.z = -420; if (u.z < -420) u.z = 460; b.position.set(u.x, W.WATER + .25 + Math.sin(t * 1.1 + u.x) * .12, u.z); b.rotation.z = Math.sin(t * .8 + u.x) * .02; }
  storming(dt); particles(dt); puff.visible = !busy; if (!busy) { pf.forEach(p => {
    p.t += dt * (p.k % 3 ? .55 : .10); if (p.t > 1) p.t -= 1; const s = sleds[p.k % NS], h1 = (p.k * .618) % 1, h2 = (p.k * .377) % 1; let x, y, z, sc;
    if (p.k % 3) { x = s.g.position.x + (h1 < .5 ? -1.2 : 1.2) + (h2 - .5) * 1.2 + p.t * .8; y = s.g.position.y + .1 + p.t * .8; z = s.g.position.z + (h2 - .3) * 4; sc = Math.sin(p.t * Math.PI) * (.10 + h2 * .20); }
    else { const f = fire[(p.k / 3 | 0) % 4]; x = f[0] + p.t * 9 + Math.sin(p.t * 7 + p.k) * .8; y = W.groundY(...f) + 3.5 + p.t * 22; z = f[1] + Math.cos(p.t * 5 + p.k) * .8; sc = Math.sin(Math.min(1, p.t * 1.05) * Math.PI) * (.7 + p.t * 1.4); }
    puff.setMatrixAt(p.k, _m.compose(A.set(x, y, z), _q.setFromAxisAngle(U, p.k + p.t * 2), D.setScalar(Math.max(.0001, sc)))); }); puff.instanceMatrix.needsUpdate = true; }
  birds.forEach(b => { const a = t * .05 + .9 + b.a, r = 92 + b.h * Math.floor(b.i / 2) * 1.7; b.m.position.set(Math.cos(a) * r, 58 + Math.sin(t + b.i) * .7, 60 + Math.sin(a) * r); b.m.rotation.y = -a; b.m.scale.y = 6 * Math.sin(t * 6 + b.i); });

  S.stick = joy.id !== null; if (busy) S.camera(cam, dt, cam.aspect, dt ? 0 : 1); else far(V0[look]); if (shake > 0) { cam.position.y += Math.sin(t * 71) * shake * .2; cam.position.x += Math.sin(t * 57) * shake * .15; shake = Math.max(0, shake - dt * .9); } { const b = busy && S.w && S.drive ? S.w.boats[X.pilot(S.w, S.me)] : null, v = b ? Math.abs(b.v) : 0; blur += ((v > 9 ? Math.min(1, (v - 9) / 16) : 0) - blur) * Math.min(1, dt * 4); } cam.updateMatrixWorld(); world.sky.position.copy(cam.position);
  const big = !busy, R = big ? 190 : 34, P = S.P, fx = Math.sin(S.yaw) * 14, fz = Math.cos(S.yaw) * 14; sun.target.position.set(big ? 0 : Math.round(P.x + fx), big ? 10 : P.y, big ? 70 : Math.round(P.z + fz)); sun.position.copy(sun.target.position).addScaledVector(SUN, 330); const sc = sun.shadow.camera; if (sc.right !== R) { sc.left = sc.bottom = -R; sc.right = sc.top = R; sc.near = 20; sc.far = 700; sc.updateProjectionMatrix(); sun.shadow.normalBias = big ? .25 : .025; }
  if (mode === 'play') { { const l = S.drive ? 'جدّفوا أسرع' : 'اجري', r = $('run'); if (r._l !== l) { r._l = l; r.innerHTML = '<kbd>Shift</kbd>' + l; } } if ((tk -= dt) < 0 && S.w) { tk = .3; hl = hints(S); ui.side(tasks(S), info(S), guide(S).steps[guide(S).now]?.t); ui.king(king(S)); } if (S.w) { const i = X.pilot(S.w, S.me); ui.boat(S, busy && i >= 0 ? S.w.boats[i] : null, S.w); } ui.tick(S, live() && busy, scr, busy ? hl : [], busy ? tags(S) : []); }
}
let bot = null, blur = 0;

/* ---------- الصورة النهائية ---------- */
const rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: tier > 1 ? 4 : 2 }), comp = new EffectComposer(renderer, rt);
comp.addPass(new RenderPass(scene, cam));
let ao; if (tier === 3) { ao = new GTAOPass(scene, cam, 2, 2); ao.updateGtaoMaterial({ radius: .9, distanceExponent: 1.4, thickness: 1.2, scale: 1.25, samples: 12, distanceFallOff: 1, screenSpaceRadius: false }); ao.blendIntensity = .9; comp.addPass(ao); }
const bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), .18, .7, 1.0); bloom.enabled = tier > 1; comp.addPass(bloom); comp.addPass(new OutputPass());
const last2 = new ShaderPass({ uniforms: { tDiffuse: { value: null }, mb: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform sampler2D tDiffuse;uniform float mb;varying vec2 u;void main(){vec3 c=texture2D(tDiffuse,u).rgb;if(mb>.01){vec2 e=u-vec2(.5,.52);float r=smoothstep(.16,.62,length(e*vec2(1.,.8)))*mb*.13;if(r>.001){float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5;for(int i=1;i<7;i++)c+=texture2D(tDiffuse,u-e*r*(float(i)+j)/6.).rgb;c/=7.;}}float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,.97);c+=vec3(.030,.012,-.004)*(1.-smoothstep(0.,.45,l));c+=vec3(.020,.008,-.018)*smoothstep(.5,1.,l);c=mix(c,c*c*(3.-2.*c),.22);vec2 d=u-.5;c*=1.-dot(d,d)*.36;gl_FragColor=vec4(c,1.);}` }); comp.addPass(last2);
function setTier(n) {
  tier = clamp(n, 0, 3); const Q = TIER[tier]; dpr = Math.min(devicePixelRatio || 1, Q.dpr); if (ao) ao.enabled = tier === 3; bloom.enabled = tier > 1;
  if (sun.shadow.mapSize.x !== Q.sh) { sun.shadow.mapSize.setScalar(Q.sh); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  renderer.shadowMap.autoUpdate = Q.each === 1; renderer.shadowMap.needsUpdate = true; size();
}
function size() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); comp.setPixelRatio(dpr); comp.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); }
addEventListener('resize', size); size();
menu(); if (q.has('m')) { S.w = null; begin2(q.has('keep') && load() || X.fresh(), q.get('m')); paused = false; ui.close(); touchUI(); } else if (/^[a-z0-9]{6,16}$/.test(q.get('room') || '')) join(q.get('room'));
for (let i = 0, n = (+q.get('t') || 1) * 30; i < n; i++) update(1 / 30);
if (q.has('hud')) document.body.classList.add('clean');
$('load').remove();
let last = performance.now(), n0 = 0, tm = 0, warm = 0, fc = 0;
function draw() { last2.uniforms.mb.value = matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : blur; const e = TIER[tier].each; if (e > 1 && fc++ % e === 0) renderer.shadowMap.needsUpdate = true; comp.render(); }
function frame(n) {
  requestAnimationFrame(frame); const raw = n - last, dt = Math.min(.05, raw / 1000); last = n; if (document.hidden) return; try { update(Math.max(0, dt)); } catch (e) { if (!window.__err) console.error(window.__err = e); } draw();
  // لو الجهاز بطيء ننزل درجة جودة بعد ثانية ونص قياس
  if (raw > 1500 || ++warm < 40 || q.has('q')) return; n0++; tm += raw;
  if (tm > 1500) { const ms = tm / n0; n0 = tm = 0; if (ms > (tier > 1 ? 30 : 40) && tier > 0) { setTier(tier - 1); warm = 0; } else if (ms > 40 && dpr > .55) { dpr *= .85; size(); warm = 0; } }
}
setTier(tier);
// قياس: __g.bench(20) بيرجع ملّي ثانية للفريم على الجودة الحالية
function bench(n = 20) { const g = renderer.getContext(), b = new Uint8Array(4), one = f => { const t = performance.now(); for (let i = 0; i < n; i++) f(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, b); return +((performance.now() - t) / n).toFixed(1); }; renderer.info.autoReset = false; renderer.info.reset(); update(.016); draw(); const tris = renderer.info.render.triangles, calls = renderer.info.render.calls; renderer.info.autoReset = true; return { tier, dpr, gpu, tris, calls, cpu: one(() => update(.016)), all: one(() => { update(.016); draw(); }) }; }
window.__g = { join, room, get blur() { return blur; }, S, X, C, hints, begin2, sit, menu, get paused() { return paused; }, set paused(v) { paused = v; }, set bot(f) { bot = f; }, begin, joy, keys, scr, update, draw, cam, bench, setTier }; requestAnimationFrame(frame);
