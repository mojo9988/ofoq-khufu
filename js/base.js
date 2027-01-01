// قاعدة الهرم: شبكة خانات لازم تتقفل كلها. المهندس بيختار كل حجر ينزل فين، والطريق لازم يفضل مفتوح
import * as W from './world.js';
export const U = .96, CW = U * 2, HT = 1.8, SK = 9; // SK: حجر السلم
// # حيطة مبنية، . خانة، G خانة جرانيت، B خانة بازلت. آخر صف هو اللي على السكة
const MAPS = [
  ['.........', '.........', '.........', '.........', '.........', '.........', '.........', '.........'],
  ['.........', '.........', '.........', '.........', '.........', '.........', '.........', '###...###'],
  ['.........', '.........', '..##.##..', '.........', 'G.......G', '....#....', '####..###'],
  ['........', '.G....G.', '..####..', '..#.....', '..#..G..', '........', '###.####'],
  ['.......', '.B...G.', '..###..', '.......', 'G.....B', '###.###'],
  ['......', '.GBBG.', '..##..', '......', '##.###']];
const DBL = [24, 21, 10, 6, 4, 2], MAIN = [0, 0, 1, 1, 1, 1], PRE = [20, 10, 6, 4, 3, 2], memo = [];
export const flat = r => Math.abs(Math.sin(r)) < .5;
export function base(c) { c = Math.min(c, 5); if (memo[c]) return memo[c]; const R = MAPS[c], w = R[0].length, gw = w + 2, gd = R.length + 1, h = W.half(W.TOP + c * W.CH), Zf = Math.round((h - 14) / U) * U, N = gw * gd, ch = Array(N).fill('#'), fill = [];
  R.forEach((r, j) => [...r].forEach((k, i) => { const n = (j + 1) * gw + i + 1; ch[n] = k; if (k !== '#') fill.push(n); })); const spec = {}, m = MAIN[c]; let left = fill.length - 1; for (const n of fill) if (ch[n] !== '.') { const k = (ch[n] === 'G' ? 2 : 3) * 10 + 2; spec[k] = (spec[k] || 0) + 1; left--; } spec[m * 10 + 4] = DBL[c]; spec[m * 10 + 2] = left - DBL[c] * 2;
  const B = { c, gw, gd, N, ch, fill, spec, m, h, Zf, pre: PRE[c], x0: -gw * U, z0: Zf - gd * CW, pos: n => [(n % gw - (gw - 1) / 2) * CW, Zf - (gd - Math.floor(n / gw) - .5) * CW] }, zs = {};
  for (const n of fill) { const [x, z] = B.pos(n), k = Math.min(2, Math.floor((n % gw - 1) / w * 3)) + 3 * Math.min(1, Math.floor((Math.floor(n / gw) - 1) / (gd - 1) * 2)), q = zs[k] ||= { x: 0, z: 0, n: 0, cells: [] }; q.x += x; q.z += z; q.n++; q.cells.push(n); } B.zones = Object.values(zs).map(q => ({ x: q.x / q.n, z: q.z / q.n, cells: q.cells })); return memo[c] = B; }
export const total = w => Object.values(w.spec).reduce((a, b) => a + b, 1);
// الخانات اللي حجر بيغطيها
export function cover(B, n, r, L) { if (L < 4) return [n]; if (flat(r)) return n % B.gw < B.gw - 1 ? [n, n + 1] : []; return n + B.gw < B.N ? [n, n + B.gw] : []; }
export function mid(B, n, r, L) { const [x, z] = B.pos(n); return L < 4 ? [x, z] : flat(r) ? [x + U, z] : [x, z + U]; }
// 0 فاضية، 1 حيطة، 2 حجر، 3 سلم
let cw = null, cv = -1, cc = -1, cg = null; export function grid(w) { if (cw === w && cv === w.nv && cc === w.c) return cg; const B = base(w.c), g = new Uint8Array(B.N); for (let i = 0; i < B.N; i++) g[i] = B.ch[i] === '#' ? 1 : 0; for (const s of w.stones) if (s.l === 'x') for (const n of cover(B, s.n, s.r, s.L)) g[n] = s.k === SK ? 3 : 2; cw = w; cv = w.nv; cc = w.c; return cg = g; }
export const placed = w => w.stones.filter(s => s.l === 'x').length, open = w => { const g = grid(w); return base(w.c).fill.filter(n => !g[n]); };
// رقم الخانة، أو N لو على السكة قدام القاعدة. برّه الشبكة بتتحسب على أقرب حيطة
export function node(B, x, z) { if (z >= B.Zf) return B.N; const i = Math.max(0, Math.min(B.gw - 1, Math.floor((x - B.x0) / CW))), j = Math.max(0, Math.min(B.gd - 1, Math.floor((z - B.z0) / CW))); return j * B.gw + i; }
export const onTop = (w, x, z) => { const h = base(w.c).h + .3; return z <= h && Math.abs(x) <= h && z >= -h; };
export function lift(w, x, z) { const B = base(w.c); if (z >= B.Zf) return 0; const k = grid(w)[node(B, x, z)]; return k === 0 ? 0 : k === 3 ? HT / 2 : HT; }
function near(B, n) { const l = []; if (n === B.N) { for (let i = 0; i < B.gw; i++) l.push(B.N - B.gw + i); return l; } const i = n % B.gw; if (i) l.push(n - 1); if (i < B.gw - 1) l.push(n + 1); if (n >= B.gw) l.push(n - B.gw); l.push(n + B.gw < B.N ? n + B.gw : B.N); return l; }
const kind = (B, g, n) => n === B.N ? 0 : g[n] === 1 ? 2 : g[n];
// مسافات من نقطة. heavy: شايلين حجر، فمابيطلعوش السلم ولا يمشوا فوق
export function flood(B, g, from, heavy, block) { const d = new Int16Array(B.N + 1).fill(-1), q = []; for (const f of [from].flat()) { d[f] = 0; q.push(f); } for (let h = 0; h < q.length; h++) { const a = q[h], ka = kind(B, g, a); for (const b of near(B, a)) { if (d[b] >= 0 || block?.has(b)) continue; const kb = kind(B, g, b); if (heavy ? kb !== 0 : ka !== kb && ka !== 3 && kb !== 3) continue; d[b] = d[a] + 1; q.push(b); } } return d; }
// الخطوة الجاية في الطريق، أو فاضي لو مفيش طريق
export function nav(w, x, z, tx, tz, heavy) { const B = base(w.c), M = B.N + B.gw, id = (x, z) => { const n = node(B, x, z); return n < B.N ? n : B.N + Math.max(0, Math.min(B.gw - 1, Math.floor((x - B.x0) / CW))); }, s = id(x, z), t = id(tx, tz); if (s === t) return [tx, tz]; const g = grid(w), K = n => n >= B.N ? 0 : g[n] === 1 ? 2 : g[n], ok = (a, b) => { const p = K(a), q = K(b); return heavy ? q === 0 : p === q || p === 3 || q === 3; }, adj = n => { const l = [], i = n % B.gw; if (i) l.push(n - 1); if (i < B.gw - 1) l.push(n + 1); if (n >= B.gw) l.push(n - B.gw); if (n + B.gw < M) l.push(n + B.gw); return l; };
  const d = new Int16Array(M).fill(-1), q = [t]; d[t] = 0; for (let h = 0; h < q.length && d[s] < 0; h++) for (const b of adj(q[h])) if (d[b] < 0 && (b === s || ok(q[h], b))) { d[b] = d[q[h]] + 1; q.push(b); } if (d[s] < 0) return null; const b = adj(s).find(n => d[n] >= 0 && d[n] < d[s] && ok(s, n)); if (b === undefined) return null; return b < B.N ? B.pos(b) : [((b - B.N) - (B.gw - 1) / 2) * CW, B.Zf + .9]; }
// تقف فين عشان تنزّل أو تشيل حجر مغطي الخانات T
export function reach(w, x, z, T, heavy) { const B = base(w.c), g = grid(w), s = node(B, x, z), d = flood(B, g, s, heavy); let b = -1, bd = 1e9, at = 0; for (const t of T) for (const n of near(B, t)) { if (T.includes(n) || d[n] < 0) continue; if (n !== B.N && g[n] === 1) continue; if (d[n] < bd) { bd = d[n]; b = n; at = t; } } return b < 0 ? null : b === B.N ? [B.pos(at)[0], B.Zf + 1.2] : B.pos(b); }
// أقرب مكان لحجر عند نقطة
export function snapX(w, x, z, r, L) { const B = base(w.c), n = L / 2, f = flat(r), a = (x - B.x0) / CW, b = (z - B.z0) / CW; if (a < .6 || a > B.gw - .6 || b < .6 || b > B.gd + .5) return null; const i = Math.max(0, Math.min(B.gw - (f ? n : 1), f ? Math.round(a - n / 2) : Math.floor(a))), j = Math.max(0, Math.min(B.gd - (f ? 1 : n), f ? Math.floor(b) : Math.round(b - n / 2))), k = Math.min(j, B.gd - 1) * B.gw + i; return ['x', k, ...mid(B, k, r, L), r]; }
// خانات هتتقفل من الطريق لو الحجر نزل هنا
export function sealed(w, T) { const B = base(w.c), g = grid(w), b = new Set(T), a = flood(B, g, B.N, 1), c = flood(B, g, B.N, 1, b); return open(w).filter(n => !b.has(n) && a[n] >= 0 && c[n] < 0); }
export const kindOf = (B, n) => B.ch[n] === 'G' ? 2 : B.ch[n] === 'B' ? 3 : B.m;
// أحسن مكان لحجر: الأبعد عن السكة، ومن غير ما يقفل على حد. busy: خانات محجوزة لفرق تانية
export function best(w, s, busy) { const B = base(w.c), g = grid(w), d = flood(B, g, B.N, 1, busy), op = open(w).filter(n => !busy.has(n)); if (s.k === SK) { const n = op[0]; return op.length === 1 && !busy.size && n >= B.N - B.gw ? ['x', n, ...B.pos(n), 0] : null; }
  let b = null, bs = -1e9; if (op.length < 2) return null; for (const n of op) for (const r of s.L < 4 ? [0] : [0, Math.PI / 2]) { const T = cover(B, n, r, s.L); if (!T.length || T.some(t => g[t] || busy.has(t) || d[t] < 0 || kindOf(B, t) !== s.k)) continue; const free = T.reduce((a, t) => a + near(B, t).filter(q => q === B.N || !g[q] && !busy.has(q) && !T.includes(q)).length, 0), v = Math.max(...T.map(t => d[t])) * 3 - free * (s.L < 4 ? 2.5 : 1) + (s.L > 2 && T.every(t => kindOf(B, t) === B.m) ? 1 : 0); if (v <= bs) continue; const k = new Set([...busy, ...T]), e = flood(B, g, B.N, 1, k); if (op.some(q => d[q] >= 0 && !k.has(q) && e[q] < 0)) continue; bs = v; b = ['x', n, ...mid(B, n, r, s.L), r]; } return b; }
// حجر قافل على خانات فاضية ولازم يتشال
export function blocker(w) { const B = base(w.c), g = grid(w), d = flood(B, g, B.N, 1), bad = open(w).filter(n => d[n] < 0); if (!bad.length) return null; const c = Array(B.N).fill(1e9), pr = Array(B.N).fill(-1), q = []; for (const n of bad) { c[n] = 0; q.push(n); } for (let h = 0; h < q.length; h++) { const a = q[h]; for (const b of near(B, a)) { if (b === B.N || g[b] === 1) { if (b === B.N && g[a] > 1) return w.stones.find(s => s.l === 'x' && cover(B, s.n, s.r, s.L).includes(a)); continue; } if (d[b] >= 0 && g[a] > 1) return w.stones.find(s => s.l === 'x' && cover(B, s.n, s.r, s.L).includes(a)); if (c[b] <= c[a] + 1) continue; c[b] = c[a] + 1; pr[b] = a; q.push(b); } } return null; }
