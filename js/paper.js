// البردية: المهندس يرسم عليها شكل الفتحات بإيده، والمشرف ينحت منها. رسم بس، من غير مقاسات
import * as X from './sim.js';
import { N } from './play.js';
const $ = i => document.getElementById(i), INK = '#3b1a0c', RED = '#a3130c';
export class Paper {
  constructor(S) {
    this.S = S; this.box = $('pap'); this.cv = $('sheet'); this.g = this.cv.getContext('2d'); this.open = false; this.draft = []; this.cur = null; this.st = null; this.key = '';
    const cv = this.cv, at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100].map(v => Math.round(Math.max(0, Math.min(100, v)) * 10) / 10); };
    cv.addEventListener('pointerdown', e => { e.preventDefault(); if (S.me === 2) return this.toggle(); if (!this.can || this.st) return; try { cv.setPointerCapture(e.pointerId); } catch { /* اللمسة خلصت */ } const r = this.shape(); if (!r) return S.C.say('البردية اتملت، ابعتها', 'bad'); this.pid = e.pointerId; this.st = at(e); r.s.push(this.st); this.sent = 0; this.dirty(); });
    cv.addEventListener('pointermove', e => { if (!this.st || e.pointerId !== this.pid) return; for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const p = at(q), n = this.st.length; if (n < 398 && Math.hypot(p[0] - this.st[n - 2], p[1] - this.st[n - 1]) > .9) this.st.push(...p); } this.dirty(); });
    const up = e => { if (e.pointerId !== this.pid) return; if (this.st && this.st.length < 6) this.cur.s.pop(); this.st = null; this.pid = null; this.dirty(); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    $('pnew').onclick = () => { if (this.cur?.s.length) this.cur = null; this.dirty(); }; $('pundo').onclick = () => { const r = this.cur || this.draft.at(-1); if (!r) return; r.s.pop(); if (!r.s.length) { this.draft = this.draft.filter(q => q !== r); this.cur = null; } else this.cur = r; this.sent = 0; this.dirty(); }; $('pclear').onclick = () => { this.draft = this.draft.filter(r => this.used(r)); this.cur = null; this.sent = 0; this.dirty(); }; $('psend').onclick = () => this.send(); $('pbtn').onclick = () => this.toggle(); $('pbig').onclick = () => this.toggle();
  }
  get can() { const w = this.S.w; return this.S.me === 0 && this.open && w && !w.full && !w.done; }
  used(r) { return this.S.w.stones.some(s => s.num === r.n) || this.S.w.pap.some(p => p.n === r.n && p.u); }
  // كل شكل بيتربط بأقرب فتحة وقت ما بدأت ترسمه
  shape() { if (this.cur) return this.cur; const w = this.S.w, P = this.S.P; let n = 1; while (this.draft.some(r => r.n === n)) n++; if (n > 9) { const d = this.draft.find(r => w.pap.some(p => p.n === r.n && p.u) && !w.stones.some(s => s.num === r.n)); if (!d) return null; this.draft = this.draft.filter(r => r !== d); n = d.n; } const a = P.r, q = X.pitNear(w, P.x + Math.sin(a) * 2, P.z + Math.cos(a) * 2)[0]; this.cur = { n, q: Math.max(0, q), s: [] }; this.draft.push(this.cur); return this.cur; }
  send() { const l = this.draft.filter(r => r.s.length); if (!l.length) return this.S.C.say('ارسم الأول'); this.S.do('bp', l); this.cur = null; this.sent = 1; this.S.C.say('المرسال نازل بيها', 'good'); this.toggle(false); }
  toggle(v = !this.open) { const S = this.S; if (v && !(S.me === 0 || (S.me === 2 && S.w?.pap.length))) return; this.open = v; this.st = null; this.key = ''; this.tick(); }
  reset() { this.open = false; this.sig = null; this.cur = this.st = null; this.sent = 1; this.draft = []; this.key = ''; }
  dirty() { this.key = ''; this.tick(); }
  // مرة كل فريم: يبان إمتى، ويترسم بس لما يتغيّر
  tick(on = this.on) {
    this.on = on; const S = this.S, w = S.w, me = S.me, ok = on && w && !w.done && !w.lost; if (!ok) { this.box.hidden = $('pbtn').hidden = true; return; }
    if (me === 0 && this.sig !== w.c + '_' + w.pits.length + '_' + w.pits[0]?.x) { this.sig = w.c + '_' + w.pits.length + '_' + w.pits[0]?.x; this.draft = w.sk.map(r => ({ ...r, s: r.s.map(s => s.slice()) })); this.cur = null; this.sent = 1; }
    const show = me === 0 ? this.open : me === 2 && w.pap.length > 0; if (me !== 0 && me !== 2) this.open = false; $('pbtn').hidden = me !== 0 || this.open; this.box.hidden = !show; if (!show) return; const big = this.open, c = `${me ? 'see' : 'draw'}${big ? ' big' : ''}`; if (this.box.className !== c) this.box.className = c; $('ptools').hidden = me !== 0; $('pbig').textContent = !me ? 'اقفل البردية' : big ? 'صغّرها' : document.documentElement.classList.contains('touch') ? 'كبّرها' : 'كبّرها F';
    const l = me ? w.pap : this.draft, done = l.map(r => me ? (r.u ? 2 : w.stones.some(s => s.num === r.n) ? 1 : 0) : this.used(r) ? 1 : 0), key = [me, big, l.map(r => r.n + ':' + r.s.length + ':' + (r.s.at(-1)?.length || 0)).join(), done.join(), this.cur?.n, w.bpT].join('|'); if (key === this.key) return; this.key = key;
    const px = Math.round(this.cv.clientWidth * Math.min(2, devicePixelRatio || 1)) || 300; if (this.cv.width !== px) this.cv.width = this.cv.height = px; const g = this.g, k = px / 100; g.clearRect(0, 0, px, px); g.lineCap = g.lineJoin = 'round';
    l.forEach((r, i) => { if (!r.s.length) return; g.globalAlpha = done[i] === 2 ? .2 : done[i] ? .45 : 1; g.strokeStyle = r === this.cur ? '#7a2b10' : INK; g.lineWidth = Math.max(1.6, 1.1 * k); let x0 = 100, y0 = 100, x1 = 0; for (const s of r.s) { g.beginPath(); for (let j = 0; j < s.length; j += 2) { g.lineTo(s[j] * k, s[j + 1] * k); x0 = Math.min(x0, s[j]); x1 = Math.max(x1, s[j]); y0 = Math.min(y0, s[j + 1]); } g.stroke(); } g.fillStyle = RED; g.font = `600 ${Math.max(13, 6.5 * k)}px Alexandria,Tahoma,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const b = r.s.flatMap(s => s.filter((_, j) => j % 2)), y1 = Math.max(...b); g.fillText(N(r.n) + (done[i] ? ' ✓' : ''), (x0 + x1) / 2 * k, (y0 + y1) / 2 * k); }); g.globalAlpha = 1;
    if (!me && !l.length) { g.fillStyle = '#43200f99'; g.font = `600 ${4.6 * k}px Alexandria,Tahoma,sans-serif`; g.textAlign = 'center'; g.fillText('ارسم هنا شكل الفتحة اللي قدامك', px / 2, px / 2); }
  }
}
