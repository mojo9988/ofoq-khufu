// لعب أونلاين لاتنين: لينك مباشر بين الجهازين (WebRTC). صاحب الأوضة بيشغّل العالم، والضيف بيبعت حركته وأوامره
import * as X from './sim.js';
import { HUB, Relay, Via } from './relay.js';
const PV = 1, HOME = 'https://mojo9988.github.io/ofoq-khufu/', F = Number.isFinite, hyp = Math.hypot, SRC = ['https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js', 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js'], SRI = 'sha384-nlUQ8ZqCbvStErob+biJNzSgltf6urV3VGqhfIfzhmg9RXmpeRm76ELw0pYnKlTR';
const lib = async () => { if (window.Peer) return; for (const src of SRC) { const ok = await new Promise(r => { const s = document.createElement('script'); s.src = src; s.integrity = SRI; s.crossOrigin = 'anonymous'; s.onload = () => r(1); s.onerror = () => r(0); document.head.append(s); }); if (ok && window.Peer) return; } throw new Error('lib'); };
const rid = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), v => 'abcdefghjkmnpqrstuvwxyz23456789'[v % 31]).join('');
const J = v => JSON.stringify(v, (k, x) => typeof x === 'number' ? Math.round(x * 1000) / 1000 : x), SKIP = new Set(['ai', 'snap', 'want', 'job', 'wt2', 'hg']), LIST = new Set(['crews', 'boats', 'sleds', 'seats']);
export const link = id => HOME + '?room=' + id;
export class Net {
  // ev: {state(نص الحالة), full(عالم، كرسي), seat(كرسي), gone()}
  constructor(S, ev) { this.S = S; this.ev = ev; this.guest = false; this.id = null; this.c = null; this.seat = -1; this.acc = 0; this.up = false; this.dead = false; }
  on(i) { return !this.guest && this.up && this.seat === i; }
  async host(want) { this.seat = want; let id; try { id = sessionStorage.getItem('khufuRoom'); } catch { /* عادي */ } id ||= rid(); try { await lib(); } catch { return this.hub(id, 1); } this.mk(id); }
  // محطات الطريق البديل: بنسمع عليها من أول ما الأوضة تفتح
  hub(id, only) { if (this.dead || this.hubId === id) return; this.hubId = id; this.hubs?.forEach(r => r.close()); this.hubs = HUB.map(u => { const r = new Relay(u, id, 'h', t => this.hubMsg(r, t), up => { if (up && only && !this.id) { this.id = id; try { sessionStorage.setItem('khufuRoom', id); } catch { /* عادي */ } this.ev.state('wait'); } }); return r; }); if (only) setTimeout(() => { if (!this.id && !this.dead) this.ev.state('fail'); }, 9000); }
  hubMsg(r, t) { let m; try { m = JSON.parse(t); } catch { return; } if (typeof m?.k !== 'string' || typeof m.d !== 'string') return; const c = this.c; if (c instanceof Via && c.r === r && c.metadata === m.k && c.open) return m.d === '{"t":"bye"}' ? (c.open = false, this.lost()) : this.fromGuest(c, m.d); if (!m.d.startsWith('{"t":"hi"')) return; const v = new Via(r, m.k); this.take(v); this.fromGuest(v, m.d); }
  take(c) { if (this.c?.open && this.up && c.metadata !== this.tok) { c.send(J({ t: 'busy' })); setTimeout(() => c.close(), 800); return; } const o = this.c; this.c = c; this.tok = c.metadata; this.pend = 0; if (o && o !== c) { if (o instanceof Via) o.open = false; else o.close(); } }
  mk(id) {
    if (this.dead) return; const p = this.p = new window.Peer('khufu-' + id, { debug: 0 }); p.on('open', () => { this.id = id; this.try = 0; try { sessionStorage.setItem('khufuRoom', id); } catch { /* عادي */ } this.ev.state(this.up ? 'in' : 'wait'); this.hub(id); });
    p.on('connection', c => { c.on('open', () => this.take(c)); c.on('data', d => this.fromGuest(c, d)); const bye = () => { if (this.c === c) this.lost(); }; c.on('close', bye); c.on('error', bye); });
    p.on('disconnected', () => { if (!this.dead) setTimeout(() => { if (!this.dead && !p.destroyed && p.disconnected) p.reconnect(); }, 2500); });
    p.on('error', e => { if (this.dead) return; if (e.type === 'unavailable-id') { p.destroy(); this.mk(rid()); } else if (!this.id) { p.destroy(); this.try = (this.try || 0) + 1; this.try < 4 ? setTimeout(() => this.mk(id), 2500) : this.hub(id, 1); } });
  }
  lost() { const w = this.S.w, i = this.seat; this.c = null; if (!this.up) return; this.up = false; if (w) this.toAI(i); this.ev.state('wait', 1); }
  toAI(i) { const w = this.S.w, s = w?.seats[i]; if (!s || i === this.S.me) return; X.DO.leave(w, i); X.DO.unlead(w, i); X.DO.solo(w, i, 1); w.cv[i] = 0; s.h = 0; s.ix = s.iz = 0; w.ai[i] = {}; }
  toMan(i) { const w = this.S.w; if (!w) return; w.seats[i].h = 1; w.ai[i] = {}; X.DO.solo(w, i, 0); this.tg = null; }
  fromGuest(c, d) {
    let m; try { m = JSON.parse(d); } catch { return; } const S = this.S, w = S.w; if (!m || c !== this.c) return; this.seen = performance.now();
    if (m.t === 'hi') { if (m.v !== PV) { c.send(J({ t: 'old' })); return; } this.pend = 1; if (w) this.join(); return; } if (!w || !this.up) return; const s = w.seats[this.seat];
    if (m.t === 'k') { s.ix = s.iz = s.run = s.v = 0; return; }
    if (m.t === 'p' && F(m.x) && F(m.z) && F(m.r)) { if (X.ZONE[this.seat](w, m.x, m.z) || X.pilot(w, this.seat) >= 0 || (this.seat === 1 && m.x > 119)) this.tg = m; s.ix = X.clamp(+m.ix || 0, -1, 1); s.iz = X.clamp(+m.iz || 0, -1, 1); s.run = m.run ? 1 : 0; s.v = X.clamp(+m.s || 0, 0, 12); }
    else if (m.t === 'c' && typeof m.n === 'string' && Array.isArray(m.a) && m.n !== 'retry') { try { X.cmd(w, this.seat, m.n, ...m.a.slice(0, 5)); } catch { /* أمر ملخبط من الضيف */ } }
  }
  // عالم جديد أو دخول: الحالة كلها مرة واحدة
  join() { if (!this.c?.open || !this.pend) return; if (this.seat === this.S.me) this.seat = this.S.me === 0 ? 2 : 0; this.up = true; this.toMan(this.seat); this.full(); this.ev.state('in', 1); }
  full() { const w = this.S.w; if (!this.up || !w) return; this.prev = {}; this.diff(); this.c.send(J({ t: 'full', me: this.seat, w: J({ ...w, ai: undefined, snap: '' }) })); }
  swap(old) { if (!this.up) { if (this.seat === this.S.me) this.seat = old; return; } this.seat = old; this.toMan(old); this.full(); }
  diff() { const w = this.S.w, P = this.prev, o = {}; let any = 0; for (const k of Object.keys(w)) { if (SKIP.has(k)) continue; const v = w[k]; if (k === 'stones') { const q = P.stones ||= new Map(), u = [], live = new Set(); for (const s of v) { live.add(s.i); const j = J(s); if (q.get(s.i) !== j) { q.set(s.i, j); u.push(s); } } const d = [...q.keys()].filter(i => !live.has(i)); for (const i of d) q.delete(i); if (u.length || d.length) { o.stones = [u, d]; any = 1; } } else if (LIST.has(k)) { const q = P[k] ||= [], u = {}; let c = q.length !== v.length; v.forEach((s, i) => { const j = J(s); if (q[i] !== j) { q[i] = j; u[i] = s; c = 1; } }); if (c) { o[k] = u; any = 1; } } else { const j = J(v); if (P[k] !== j) { P[k] = j; o[k] = v; any = 1; } } } return any ? o : null; }
  // المضيف: كل فريم
  pump(dt) { const w = this.S.w; if (this.guest || !w || !this.up) return; const s = w.seats[this.seat], g = this.tg; if (performance.now() - this.seen > 25000) { const c = this.c; this.lost(); c?.close(); return; } if (g && X.pilot(w, this.seat) < 0) { const d = hyp(g.x - s.x, g.z - s.z), k = d > 12 ? 1 : 1 - Math.exp(-dt * 13); s.x += (g.x - s.x) * k; s.z += (g.z - s.z) * k; s.r = g.r; } const c = this.c; if ((this.acc += dt) < (c?.slow ? .2 : .1)) return; this.acc = 0; if (!c?.open || c.dataChannel?.bufferedAmount > 3e5) return; const o = this.diff(); c.send(J({ t: 'd', o: o || {} })); }
  /* ---------- الضيف ---------- */
  async join2(id) { this.guest = true; this.room = id; this.ev.state('link'); await lib().catch(() => {}); this.dial(); }
  // كل محاولة طريق: مباشر، وبعدين المحطتين
  dial() {
    if (this.dead) return; clearTimeout(this.tm); this.p?.destroy(); this.p = null; if (this.c instanceof Via) { this.c.open = false; this.c.r.close(); } this.c = null; this.up = false; this.tok ||= rid(); const k = (this.n = (this.n || 0) + 1, this.rt = window.Peer ? (this.n + (this.best || 0) - 1) % 3 : 1 + this.n % 2), id = this.try2 = {}; if (this.n > 36) return this.ev.state('fail'); const again = ms => { if (id !== this.try2 || this.dead) return; clearTimeout(this.tm); this.tm = setTimeout(() => this.dial(), ms); }, gone = () => { if (id !== this.try2) return; this.up = false; if (!this.stop && !this.dead) { this.ev.state('link', 1); again(1200); } };
    if (k) { again(7000); const r = new Relay(HUB[k - 1], this.room, 'g', t => { let m; try { m = JSON.parse(t); } catch { return; } if (m.k !== this.tok || this.c?.r !== r || typeof m.d !== 'string') return; if (m.d === '{"t":"bye"}') return gone(); if (this.up && m.n !== this.ln + 1) this.c.send(J({ t: 'hi', v: PV })); this.ln = m.n; this.fromHost(m.d); }, up => { if (id !== this.try2) return r.close(); if (!up) return this.up ? gone() : again(300); this.c = new Via(r, this.tok, 1); this.c.send(J({ t: 'hi', v: PV })); }); this.c = { r, open: false, close: () => r.close() }; return; }
    const p = this.p = new window.Peer({ debug: 0 }); p.on('error', e => { if (id !== this.try2 || this.up) return; this.ev.state(e.type === 'peer-unavailable' ? 'none' : 'link'); again(1500); }); again(10000);
    p.on('open', () => { if (id !== this.try2) return; const c = this.c = p.connect('khufu-' + this.room, { reliable: true, metadata: this.tok }); c.on('open', () => c.send(J({ t: 'hi', v: PV }))); c.on('data', d => { if (c === this.c) this.fromHost(d, c); }); c.on('close', gone); });
  }
  fromHost(d) {
    let m; try { m = JSON.parse(d); } catch { return; } if (m.t === 'busy') { this.stop = 1; clearTimeout(this.tm); return this.ev.state('busy'); } if (m.t === 'old') { this.stop = 1; clearTimeout(this.tm); return this.ev.state('old'); } this.seen = performance.now();
    if (m.t === 'full') { const w = JSON.parse(m.w); if (w.v !== 6) return this.ev.state('old'); w.ai = [{}, {}, {}, {}]; w.snap = ''; clearTimeout(this.tm); this.n = 0; this.best = this.rt; this.up = true; this.seat = m.me; this.ev.full(w, m.me); this.ev.state('in', 1); } else if (m.t === 'd' && this.up && this.S.w) this.apply(m.o);
  }
  apply(o) { const w = this.S.w, me = this.seat, keep = (n, a) => { if (!a) return n; n._x = n.x; n._z = n.z; if (hyp(n.x - a.x, n.z - a.z) < 18) { n.x = a.x; n.z = a.z; } return n; }; for (const k in o) { const v = o[k]; if (k === 'stones') { const [u, d] = v, M = new Map(w.stones.map((s, i) => [s.i, i])); for (const s of u) { const i = M.get(s.i); if (i === undefined) w.stones.push(s); else w.stones[i] = s; } if (d.length) w.stones = w.stones.filter(s => !d.includes(s.i)); } else if (LIST.has(k)) { for (const i in v) { const a = w[k][i], n = v[i]; if (k === 'seats' && +i === me) { Object.assign(a, n, { x: a.x, z: a.z, r: a.r, v: a.v, run: a.run, ix: a.ix, iz: a.iz }); continue; } if (k === 'sleds') { n._d = n.d; if (a && Math.abs(a.d - n.d) < 15) n.d = a.d; w[k][i] = n; } else { if (k === 'boats' && a) { n._h = n.h; n.h = a.h; } w[k][i] = keep(n, a); } } } else if (k === 'msg') w.msg = keep(v, w.msg); else w[k] = v; } }
  send(n, a) { if (this.up && this.c?.open) this.c.send(J({ t: 'c', n, a })); }
  // الضيف: مابيشغّلش قوانين، بينعّم الحركة بس ويبعت مكانه
  // الضيف سايب الصفحة (بيبص على Discord مثلا): نبضة تقول إنه لسه موجود
  beat() { const t = performance.now(); if (this.up && this.c?.open && t - (this.bt || 0) > 900) { this.bt = t; this.c.send('{"t":"k"}'); } }
  tick(dt) { const w = this.S.w, k = 1 - Math.exp(-dt * 11), mv = o => { if (o._x !== undefined) { o.x += (o._x - o.x) * k; o.z += (o._z - o.z) * k; } }; if (this.up) { w.t += dt; w.due -= dt; } w.crews.forEach(mv); w.seats.forEach((s, i) => i !== this.seat && mv(s)); mv(w.msg); for (const b of w.boats) { mv(b); if (b._h !== undefined) b.h += Math.atan2(Math.sin(b._h - b.h), Math.cos(b._h - b.h)) * k; } for (const s of w.sleds) if (s._d !== undefined) s.d += (s._d - s.d) * k; if ((this.acc += dt) < (this.c?.slow ? .16 : .08)) return; this.acc = 0; const s = w.seats[this.seat], P = this.S.P; if (this.up && this.c?.open) { this.c.send(J({ t: 'p', x: P.x, z: P.z, r: P.r, s: P.v || 0, run: s.run, ix: s.ix, iz: s.iz })); if (performance.now() - this.seen > 9000) { this.ev.state('link', 1); this.dial(); } } }
  close() { this.dead = true; clearTimeout(this.tm); if (!this.guest && this.up) { this.up = false; this.toAI(this.seat); } if (this.c instanceof Via) this.c.close(); this.hubs?.forEach(r => r.close()); this.p?.destroy(); this.c = null; }
}
