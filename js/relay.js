// طريق بديل لما اللينك المباشر مايشتغلش: رسايل متشفّرة بمفتاح من رقم الأوضة، بتعدّي على محطة MQTT عامة
export const HUB = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
const E = new TextEncoder(), D = new TextDecoder(), str = s => { const b = E.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
const pack = (h, parts) => { const n = parts.reduce((a, p) => a + p.length, 0), l = []; let x = n; do { let b = x % 128; x = x >> 7; if (x) b |= 128; l.push(b); } while (x); const o = new Uint8Array(1 + l.length + n); o[0] = h; o.set(l, 1); let i = 1 + l.length; for (const p of parts) { o.set(p, i); i += p.length; } return o; };
export class Relay {
  // side: 'h' صاحب الأوضة، 'g' الضيف. got(رسالة)، up(فاتح ولا لأ)
  constructor(url, room, side, got, up) { Object.assign(this, { url, room, side, got, up, open: false, q: Promise.resolve(), r: Promise.resolve(), buf: new Uint8Array(0) }); this.start(); }
  async start() {
    const h = new Uint8Array(await crypto.subtle.digest('SHA-256', E.encode('khufu-topic-' + this.room))); this.topic = 'ofq/' + [...h.slice(0, 12)].map(v => v.toString(16).padStart(2, '0')).join('') + '/'; this.key = await crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', E.encode('khufu-key-' + this.room)), 'AES-GCM', false, ['encrypt', 'decrypt']); if (this.dead) return; this.link();
  }
  link() {
    if (this.dead) return; let ws; try { ws = this.ws = new WebSocket(this.url, 'mqtt'); } catch { return this.up?.(false); } ws.binaryType = 'arraybuffer'; this.buf = new Uint8Array(0);
    ws.onopen = () => ws.send(pack(0x10, [str('MQTT'), [4, 2, 0, 50], str('ofq' + Math.random().toString(36).slice(2, 14))])); ws.onmessage = e => { const a = new Uint8Array(e.data), b = new Uint8Array(this.buf.length + a.length); b.set(this.buf); b.set(a, this.buf.length); this.buf = b; this.read(); };
    ws.onclose = () => { clearInterval(this.pg); const was = this.open; this.open = false; if (this.dead) return; if (was || this.side === 'g') this.up?.(false); if (this.side === 'h') this.tm = setTimeout(() => this.link(), 5000); }; ws.onerror = () => {};
  }
  read() {
    for (;;) { const b = this.buf; if (b.length < 2) return; let n = 0, m = 1, i = 1; for (;;) { if (i >= b.length) return; const x = b[i++]; n += (x & 127) * m; m *= 128; if (!(x & 128)) break; if (i > 4) return this.ws.close(); } if (b.length < i + n) return; const t = b[0] >> 4, p = b.slice(i, i + n); this.buf = b.slice(i + n);
      if (t === 2) { if (p[1]) return this.ws.close(); this.ws.send(pack(0x82, [[0, 1], str(this.topic + this.side), [0]])); this.pg = setInterval(() => this.ws.readyState === 1 && this.ws.send(new Uint8Array([0xc0, 0])), 20000); } else if (t === 9) { this.open = true; this.up?.(true); }
      else if (t === 3) { const k = (p[0] << 8) + p[1], d = p.slice(2 + k); this.r = this.r.then(async () => { try { this.got(D.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.slice(0, 12) }, this.key, d.slice(12)))); } catch { /* رسالة غريبة */ } }); } }
  }
  send(s) { this.q = this.q.then(async () => { if (!this.open) return; const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, this.key, E.encode(s))); if (this.ws.readyState === 1) this.ws.send(pack(0x30, [str(this.topic + (this.side === 'h' ? 'g' : 'h')), iv, c])); }).catch(() => {}); }
  close() { this.q.then(() => { this.dead = true; clearInterval(this.pg); clearTimeout(this.tm); this.ws?.close(); this.open = false; }); }
}
// نفس شكل وصلة PeerJS، عشان باقي الكود مايفرقش معاه الطريق
export class Via { constructor(r, tok, own) { this.r = r; this.metadata = tok; this.own = own; this.open = true; this.slow = 1; this.n = 0; const S = this; this.dataChannel = { get bufferedAmount() { return S.r.ws?.bufferedAmount || 0; } }; }
  send(d) { if (this.open) this.r.send(JSON.stringify({ k: this.metadata, n: ++this.n, d })); }
  close() { if (!this.open) return; this.send('{"t":"bye"}'); this.open = false; if (this.own) this.r.close(); } }
