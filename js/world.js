// الموقع: الأرض والنيل والهرم والمنحدر والقرية والمينا
import * as THREE from 'three';
import { paint, merge, at, hull, block, box, loft, tris, rod, rnd, rr, noise, ss, lerp, clamp, inst, MAT, SAND, SMOOTH, SUN, FOG, time, col } from './kit.js';
import { PAL } from './people.js';

export const CAST = [-17, 214]; // مكان وقفة الشخصيات
export const SOLID = []; // حاجات الشخصيات ماتعدّيش منها: دايرة {x,z,r} أو صندوق {x,z,hx,hz,ry,h}
export const RIVER0 = 152, RIVER1 = 262, WATER = -1.5;
export const B = 150, H = 95, CH = 2.4, COURSES = 26, TOP = CH * COURSES;
export const half = h => B / 2 * (1 - h / H);
export const FOOT = 185, HEAD = 51, RISE = 36, RW = 19;
export const rampY = z => RISE * clamp((FOOT - z) / (FOOT - HEAD), 0, 1);

export function groundY(x, z) {
  const site = ss(150, 420, Math.max(Math.abs(x + 10) * .95, Math.abs(z - 40)));
  let y = (13 * Math.sin(x * .0085 + Math.sin(z * .006) * 2.2) * Math.cos(z * .009) + 9 * noise(x * .012, z * .012) + 2) * site;
  const road = Math.min(ss(13, 26, Math.abs(z - 208) + (x < -14 || x > 135 ? 30 : 0)), ss(13, 26, Math.abs(x) + (z < 40 || z > 214 ? 30 : 0)));
  y += (noise(x * .09, z * .09) * 1.3 - .25) * road * (x < 150 ? 1 : .3);
  { const k = ss(5, 14, Math.hypot(x - CAST[0], z - CAST[1])); y = y * k; }
  if (x > RIVER0 - 60) y *= ss(RIVER0 - 4, RIVER0 - 60, x) ;
  const e = Math.min(x - (RIVER0 - 7), RIVER1 + 7 - x); if (e > 0) y -= 5 * ss(0, 13, e);
  if (x > RIVER1 + 7) y = .4 + noise(x * .03, z * .03) * 1.2 + ss(420, 700, x) * 60 * (.4 + noise(x * .01, z * .008));
  return y;
}
export const surfaceY = (x, z) => (Math.abs(x) < RW / 2 && z < FOOT && z > HEAD - 6) ? rampY(z) : groundY(x, z);

/* طريق الجر: من الرصيف، لفّة، وبعدين المنحدر */
const R = 18, L1 = 104 - R, LA = R * Math.PI / 2, LS = 190 - FOOT, LR = Math.hypot(FOOT - HEAD, RISE);
export const PATH = L1 + LA + LS + LR, RAMP_AT = L1 + LA + LS;
export function pathAt(d, side = 0, o = {}) {
  let x, y = 0, z, hx, hz, pitch = 0;
  if (d < L1) { x = 104 - d; z = 208; hx = -1; hz = 0; }
  else if (d < L1 + LA) { const f = (d - L1) / R; x = R - R * Math.sin(f); z = 190 + R * Math.cos(f); hx = -Math.cos(f); hz = -Math.sin(f); }
  else { x = 0; hx = 0; hz = -1; const k = d - L1 - LA; if (k < LS) z = 190 - k; else { const q = (k - LS) / LR; z = lerp(FOOT, HEAD, q); y = RISE * Math.min(q, 1); pitch = q < 1 ? Math.atan2(RISE, FOOT - HEAD) : 0; } }
  o.x = x - hz * side; o.z = z + hx * side; o.y = y + .06; o.ry = Math.atan2(hx, hz); o.pitch = pitch; return o;
}

/* ---------- سما ---------- */
function sky(scene) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(3000, 40, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { storm: { value: 0 }, uT: time, cl: { value: null }, sd: { value: SUN }, a: { value: col('#5b9ccb') }, b: { value: col('#a3cbdc') }, c: { value: col('#ead2ab') }, d: { value: col('#ffd59a') } },
    vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec3 sd,a,b,c,d;uniform float storm,uT;uniform sampler2D cl;varying vec3 v;void main(){vec3 n=normalize(v);float h=max(n.y,0.);float s=max(dot(n,sd),0.);
      vec3 k=mix(c,b,smoothstep(.02,.24,h));k=mix(k,a,smoothstep(.16,.75,h));k=mix(k,d,pow(s,5.)*.6*(1.-smoothstep(.1,.8,h)));
      vec4 q=texture2D(cl,vec2(atan(n.z,n.x)/6.28318+uT*.00035,asin(h)/1.5708));k=mix(k,q.rgb,q.a*smoothstep(.03,.16,h));
      k+=vec3(1.,.80,.50)*(pow(s,9.)*.16+pow(s,80.)*.6+smoothstep(.9986,.9992,s)*5.);k=mix(k,vec3(.60,.33,.14),storm*(.96-.3*h));gl_FragColor=vec4(k,1.);}`
  })); m.renderOrder = -10; m.frustumCulled = false; scene.add(m); return m;
}
// السحاب بيترسم مرة واحدة بس على صورة، فمفيش تكلفة بعد كده
export function clouds(renderer, sky, w) {
  const rt = new THREE.WebGLRenderTarget(w, w / 4, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping }), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, uniforms: { sd: { value: SUN } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 u;uniform vec3 sd;float H(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
      float N(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(H(i),H(i+vec3(1,0,0)),f.x),mix(H(i+vec3(0,1,0)),H(i+vec3(1,1,0)),f.x),f.y),mix(mix(H(i+vec3(0,0,1)),H(i+vec3(1,0,1)),f.x),mix(H(i+vec3(0,1,1)),H(i+vec3(1,1,1)),f.x),f.y),f.z);}
      float D(vec3 n){vec3 p=vec3(n.x,n.y*2.1,n.z)*4.2+vec3(7.3,2.,4.1);float big=N(p*.55),v=0.,a=.5;for(int i=0;i<6;i++){v+=a*(1.-abs(N(p)*2.-1.)*.55);p=p*2.07+3.1;a*=.5;}return v+big*.62-1.09;}
      void main(){float e=u.y*1.5708,z=u.x*6.28318;vec3 n=vec3(cos(e)*cos(z),sin(e),cos(e)*sin(z));float d=D(n);float al=smoothstep(.0,.13,d);
      float t=D(normalize(n+(sd-n*dot(sd,n))*.07+vec3(0.,.035,0.)));float lit=clamp(.62+(d-t)*2.6,0.,1.);vec3 c=mix(vec3(.66,.66,.70),vec3(1.12,1.02,.90),lit);c=mix(c,vec3(1.15,.98,.76),pow(max(dot(n,sd),0.),4.)*.5);gl_FragColor=vec4(c,al*.92);}` }));
  q.frustumCulled = false; const sc = new THREE.Scene(); sc.add(q); renderer.setRenderTarget(rt); renderer.render(sc, new THREE.Camera()); renderer.setRenderTarget(null); q.geometry.dispose(); q.material.dispose(); sky.material.uniforms.cl.value = rt.texture;
}

/* ---------- الأرض ---------- */
function terrain(scene, lo) {
  const N = lo ? 130 : 190, w = u => Math.sign(u) * (Math.abs(u) * 190 + Math.pow(Math.abs(u), 4) * 1500), P = [];
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const jx = i && i < N ? rr(-.32, .32) : 0, jz = j && j < N ? rr(-.32, .32) : 0;
    const x = 40 + w((i + jx) / N * 2 - 1), z = 90 + w((j + jz) / N * 2 - 1); P.push([x, groundY(x, z), z]);
  }
  const idx = [], f = (a, b, c) => idx.push(P[a], P[b], P[c]);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; if ((i + j) & 1) { f(a, c, b); f(b, c, d); } else { f(a, c, d); f(a, d, b); } }
  const s1 = col('#f2d6a8'), s2 = col('#e2b888'), pk = col('#cf9f80'), road = col('#c9a37c'), g1 = col('#7da03c'), g2 = col('#4f8a3f'), g3 = col('#c9b548'), mud = col('#6d5138'), rock = col('#c98d63'), t = new THREE.Color();
  const tint = (x, y, z) => {
    t.copy(s1).lerp(s2, noise(x * .022, z * .022)); t.lerp(pk, ss(.55, .9, noise(x * .05 + 9, z * .05)) * .45);
    const rd = Math.min(x > -14 && x < 135 ? Math.abs(z - 208) : 99, z > 40 && z < 214 ? Math.abs(x) : 99); t.lerp(road, ss(17, 9, rd) * .7);
    const b = RIVER0 - x; if (b > 0) t.lerp(noise(x * .08, z * .05) > .5 ? g1 : g2, ss(46, 22, b + noise(z * .04, 3) * 22) * (Math.abs(z - 208) < 26 ? .15 : .95)); 
    if (x > RIVER1) { const k = Math.floor(z / 26) + Math.floor(x / 44) * 3; t.copy([g1, g2, g3, g2, g1][((k % 5) + 5) % 5]); t.lerp(rock, ss(400, 470, x)); }
    if (x > RIVER0 - 7 && x < RIVER1 + 7) t.copy(mud);
    return t;
  }, V = P.map(([x, y, z]) => { const e = .6, a = groundY(x - e, z) - groundY(x + e, z), b = groundY(x, z - e) - groundY(x, z + e), l = Math.hypot(a, 2 * e, b), c = tint(x, y, z); return [a / l, 2 * e / l, b / l, c.r, c.g, c.b]; });
  const g = new THREE.BufferGeometry(), id = new Map(P.map((p, i) => [p, i])); g.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(V.flatMap(v => v.slice(0, 3)), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(V.flatMap(v => v.slice(3)), 3)); g.setIndex(idx.map(p => id.get(p)));
  const m = new THREE.Mesh(g, SAND); m.receiveShadow = true; scene.add(m);
  // هضاب بعيدة
  const mes = []; for (let i = 0; i < 30; i++) {
    const a = lerp(-3.05, .1, i / 29) + rr(-.04, .04), d = rr(720, 1150), x = Math.cos(a) * d, z = Math.sin(a) * d, h = rr(40, 105), r = rr(70, 170); if (x > 100 && x < 330) continue;
    mes.push(at(loft([[-20, r * 1.25, r], [h * .45, r, r * .8], [h * .5, r * .86, r * .7], [h * .92, r * .72, r * .58], [h, r * .62, r * .5]], (px, py) => py > h * .47 ? '#d9ad8c' : '#bd8a72', { n: 9, vary: .08 }), x, 0, z, 0, rr(0, 3)));
  }
  const mm = new THREE.Mesh(merge(mes), MAT.ground); mm.frustumCulled = false; scene.add(mm);
}

/* ---------- النيل ---------- */
// نفس الموجة في الشيدر وفي حركة المركب
export const wave = (x, z, t) => .30 * Math.sin(z * .16 + x * .05 - t * 1.25) + .20 * Math.sin(z * .27 - x * .19 + t * 1.6) + .12 * Math.sin(x * .42 + z * .11 - t * 2.1);
function nile(scene) {
  const g = new THREE.PlaneGeometry(RIVER1 - RIVER0 + 24, 1500, 34, 420); g.rotateX(-Math.PI / 2); g.translate((RIVER0 + RIVER1) / 2, WATER, 60);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    fog: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uT: { value: 0 }, sd: { value: SUN }, wd: { value: new THREE.Vector2(0, 1) }, deep: { value: col('#075b70') }, shal: { value: col('#2fae9f') }, sk: { value: col('#ffd2a0') }, bar: { value: Array.from({ length: 10 }, () => new THREE.Vector4(0, 9999, 1, 1)) }, wk: { value: Array.from({ length: 3 }, () => new THREE.Vector4(0, 9999, 0, 0)) } }]),
    vertexShader: `uniform float uT;varying vec3 vW;\n#include <fog_pars_vertex>\nvoid main(){vec3 p=position;p.y+=.30*sin(p.z*.16+p.x*.05-uT*1.25)+.20*sin(p.z*.27-p.x*.19+uT*1.6)+.12*sin(p.x*.42+p.z*.11-uT*2.1);vW=p;vec4 mvPosition=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}`,
    fragmentShader: `uniform float uT;uniform vec3 sd,deep,shal,sk;uniform vec2 wd;uniform vec4 bar[10],wk[3];varying vec3 vW;\n#include <fog_pars_fragment>
      float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
      float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
      void main(){vec3 vv=cameraPosition-vW;float ds=length(vv);vec3 v=vv/ds;vec2 q=vW.xz;float t=uT;
      vec2 a=vec2(.05,.16)*.30*cos(q.y*.16+q.x*.05-t*1.25)+vec2(-.19,.27)*.20*cos(q.y*.27-q.x*.19+t*1.6)+vec2(.42,.11)*.12*cos(q.x*.42+q.y*.11-t*2.1);
      vec2 w=vec2(dot(q,vec2(wd.y,-wd.x)),dot(q,wd));float nr=exp(-ds*.018),e0=.12;vec2 r1=vec2(w.x*.45,w.y*1.05-t*1.7),r2=vec2(w.x*.95+3.,w.y*1.9-t*2.6);
      float n0=ns(r1)+.5*ns(r2),nx=ns(r1+vec2(e0,0.))+.5*ns(r2+vec2(e0*2.,0.)),ny=ns(r1+vec2(0.,e0))+.5*ns(r2+vec2(0.,e0*2.));vec2 rp=vec2(nx-n0,ny-n0)/e0*(.05+.17*nr);a+=vec2(rp.x*wd.y+rp.y*wd.x,-rp.x*wd.x+rp.y*wd.y);
      vec3 n=normalize(vec3(-a.x,1.,-a.y));float f=pow(1.-max(dot(n,v),0.),4.);float e=min(q.x-${RIVER0}.,${RIVER1}.-q.x);
      vec3 c=mix(shal,deep,smoothstep(0.,24.,e));float bd=9.;for(int i=0;i<10;i++)bd=min(bd,length((q-bar[i].xy)/bar[i].zw));float sb=smoothstep(1.05,.42,bd);c=mix(c,vec3(.93,.74,.42),sb*.9);c*=.66+.5*max(dot(n,sd),0.)+.22*n0*.66;
      c=mix(c,sk,clamp(f*.78,0.,.8));vec3 hv=normalize(sd+v);float sp=max(dot(n,hv),0.);c+=vec3(1.,.78,.46)*(pow(sp,140.)*2.6+pow(sp,24.)*.22);
      float fm=smoothstep(3.4,.3,e+sin(q.y*.6+t*.6)*.8+n0)*.5;fm=max(fm,smoothstep(.12,.0,abs(bd-1.-.05*sin(t+q.y*.3)))*.22*n0);
      for(int i=0;i<3;i++){float s=abs(wk[i].w);if(s<.6)continue;vec2 d=q-wk[i].xy;float sn=sin(wk[i].z),cs=cos(wk[i].z),lz=-(d.x*sn+d.y*cs)*sign(wk[i].w),lx=d.x*cs-d.y*sn;float bk=lz+7.;if(bk<-1.||bk>75.)continue;float k=clamp(s/16.,0.,1.),ph=1.-clamp(bk/(12.+52.*k),0.,1.),wdg=1.7+max(bk,0.)*.24,ln=smoothstep(.9+bk*.035,0.,abs(abs(lx)-wdg)),md=smoothstep(2.2+bk*.05,.3,abs(lx))*step(7.,bk+3.);float nz=ns(q*1.7+vec2(0.,t*.4));fm=max(fm,(ln*.72+md*.5)*ph*k*smoothstep(.22,.72,nz+ph*.28));}
      c=mix(c,vec3(.97,.96,.88),clamp(fm,0.,.92));gl_FragColor=vec4(c,1.);\n#include <fog_fragment>\n}`
  })); m.material.uniforms.uT = time; scene.userData.bars = m.material.uniforms.bar.value; scene.userData.wake = m.material.uniforms.wk.value; scene.userData.wd = m.material.uniforms.wd.value; m.frustumCulled = false; scene.add(m);
}

/* ---------- الهرم ---------- */
const cased = (c, s, u) => c < (s === 0 ? 4 + 7 * ss(.30, .95, u) + 1.6 * noise(u * 14, 1) : s === 3 ? 9 + 2 * noise(u * 9, 4) : 6 + 3 * noise(u * 9, s));
function pyramid(scene) {
  const stones = [0, 1, 2, 3].map(() => []), casing = [], tones = ['#e9bd84', '#dfae74', '#f2cb95', '#d49c62', '#ebc490', '#e3b27c'];
  for (let c = 0; c < COURSES; c++) {
    const y = c * CH, h = half(y + CH * .5), casR = half(y);
    for (let s = 0; s < 4; s++) {
      const a = s * Math.PI / 2, cs = Math.cos(a), sn = Math.sin(a), put = (u, v) => [u * cs + v * sn, y + CH / 2, -u * sn + v * cs];
      let u = -h; while (u < h - .4) {
        const w = Math.min(rr(2.5, 4.3), h - u), mid = u + w / 2, k = mid / h * .5 + .5;
        if (s === 0 && Math.abs(mid) < RW / 2 + .5 && y > RISE - CH * 1.5 && y < RISE + 5) { u += w; continue; }
        {
          if (cased(c, s, k)) casing.push({ p: put(mid, casR - 1.6), r: [0, a, 0], s: [w * 1.004, 1.012, 1], c: ['#f6ecda', '#f2e6d2', '#f8efdf', '#eee0c9'][Math.floor(rnd() * 4)] });
          else stones[Math.floor(rnd() * 4)].push({ p: put(mid, h - 1.5 + rr(-.22, .16)), r: [0, a + rr(-.02, .02), 0], s: [w * .985, CH * .99, 3.2], c: tones[Math.floor(rnd() * 6)] });
        }
        u += w;
      }
    }
  }
  stones.forEach(l => scene.add(inst(block(1, 1, 1, .055, '#ffffff', .05, .05), MAT.flat, l)));
  const sl = (B / 2) / H * CH, hh = CH / 2;
  scene.add(inst(hull([[-.5, -hh, 1.6], [.5, -hh, 1.6], [-.5, hh, 1.6 - sl], [.5, hh, 1.6 - sl], [-.5, -hh, -1.6], [.5, -hh, -1.6], [-.5, hh, -1.6], [.5, hh, -1.6]], '#ffffff', .012), MAT.flat, casing));
  const core = []; for (let c = 0; c < COURSES; c++) { const s = 2 * half(c * CH + CH) - 3.2; core.push(box(s, CH, s, '#cf9c66').translate(0, c * CH + CH / 2, 0)); }
  const m = new THREE.Mesh(merge(core), MAT.flat); m.castShadow = m.receiveShadow = true; scene.add(m);
  // بلوكات سايبة فوق
  const l = []; for (let i = 0; i < 0; i++) { const q = half(TOP) - 3; l.push({ p: [rr(-q, q), TOP + .9, rr(-q, -4)], r: [0, rr(-.4, .4), 0], s: [rr(2, 3.2), 1.8, 2.2], c: tones[i % 6] }); }
  // الهرم المرسوم بالدهبي
  const gm = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc65a').multiplyScalar(1.5), transparent: true, opacity: .8 }), e = [], q = half(TOP), rodg = (a, b) => e.push(rod(a, b, .16, .16, '#fff', 5));
  for (const [x, z] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) rodg([x * q, TOP, z * q], [0, H, 0]);
  for (let k = 1; k < 5; k++) { const y = lerp(TOP, H, k / 5), r = half(y); rodg([-r, y, -r], [r, y, -r]); rodg([r, y, -r], [r, y, r]); rodg([r, y, r], [-r, y, r]); rodg([-r, y, r], [-r, y, -r]); }
  const ghost = new THREE.Mesh(merge(e), gm); scene.add(ghost); return ghost;
}

/* ---------- المنحدر ---------- */
function ramps(scene) {
  const parts = [], brick = (x, y) => ['#a9805f', '#b68c69', '#9c7455'][Math.abs(Math.floor(y / .9)) % 3];
  const seg = (z0, z1) => { const y0 = rampY(z0), y1 = rampY(z1), w = RW / 2, k = .16; return [[-w - y0 * k, 0, z0], [w + y0 * k, 0, z0], [-w, y0, z0], [w, y0, z0], [-w - y1 * k, 0, z1], [w + y1 * k, 0, z1], [-w, y1, z1], [w, y1, z1]]; };
  const M = 26; for (let i = 0; i < M; i++) parts.push(hull(seg(lerp(FOOT, HEAD - 6, i / M), lerp(FOOT, HEAD - 6, (i + 1) / M)), (x, y, z) => ['#a98362', '#b08a69', '#a47d5d'][i % 3], .05));
  scene.add(Object.assign(new THREE.Mesh(merge(parts), MAT.flat), { castShadow: true, receiveShadow: true }));
  const th = Math.atan2(RISE, FOOT - HEAD), but = [], cop = [], logs = [], wet = [], br = [];
  for (let z = FOOT - 12; z > HEAD + 2; z -= 7.4) { const y = rampY(z); for (const s of [-1, 1]) { const w = RW / 2 + y * .08; but.push(at(hull([[-1.3, 0, -1.5], [1.3 + y * .10, 0, -1.5], [-1.3, 0, 1.5], [1.3 + y * .10, 0, 1.5], [-1.3 - y * .06, y + .9, -1.05], [.45 - y * .02, y + .9, -1.05], [-1.3 - y * .06, y + .9, 1.05], [.45 - y * .02, y + .9, 1.05]], '#c39d79', .05), s * w, 0, z, 0, s < 0 ? Math.PI : 0)); } }
  scene.add(Object.assign(new THREE.Mesh(merge(but), MAT.flat), { castShadow: true, receiveShadow: true }));
  // طوب باين على الجناب
  for (let i = 0; i < 2200; i++) { const z = lerp(FOOT - 8, HEAD + 4, Math.sqrt(rnd())), y = rnd() * (rampY(z) - 1), s = rnd() < .5 ? -1 : 1; if (y < .3) continue; br.push({ p: [s * (RW / 2 + (rampY(z) - y) * .16 + .02), Math.round(y / .5) * .5 + .3, z], s: [.12, .42, rr(.8, 1.4)], c: ['#cda581', '#94694c', '#dab491', '#b38764'][i % 4] }); }
  scene.add(inst(box(1, 1, 1, '#ffffff'), MAT.flat, br, { cast: false }));
  for (let z = FOOT + 1; z > HEAD - 2; z -= 1.5) for (const s of [-1, 1]) cop.push({ p: [s * (RW / 2 - .38), rampY(z) + .38, z], r: [th, 0, 0], s: [.78, rr(.75, .95), 1.44], c: ['#d8b48f', '#c9a27c', '#e2c19d'][Math.floor(rnd() * 3)] });
  scene.add(inst(block(1, 1, 1, .1, '#ffffff', .05), MAT.flat, cop));
  // سطح المنحدر: طين مدكوك
  const deck = []; for (let z = FOOT + 1; z > HEAD - 4; z -= 1.35) for (let i = 0; i < 7; i++) deck.push({ p: [-1.5 + i * 1.6 + rr(-.35, .35), rampY(z) + rr(-.055, -.025), z + rr(-.3, .3)], r: [z > HEAD ? th : 0, rr(-.12, .12), 0], s: [rr(1.2, 1.9), .12, rr(1, 1.6)], c: ['#b6916f', '#b08b69', '#bd9977', '#aa8563'][Math.floor(rnd() * 4)] });
  scene.add(inst(block(1, 1, 1, .1, '#ffffff'), MAT.flat, deck, { cast: false }));
  // فلنكات خشب تحت الزلاجات
  const pt = {}; for (let d = 6; d < PATH; d += 1.75) for (const s of [-4.1, 4.1]) { if (d < RAMP_AT - 60 && s > 0) continue; pathAt(d, s, pt); logs.push({ p: [pt.x, pt.y - .06, pt.z], r: [-pt.pitch, pt.ry, 0], s: [rr(3.7, 4.3), .2, .34], c: ['#8f5d36', '#7a4c2b', '#a06c41'][Math.floor(rnd() * 3)] }); }
  scene.add(inst(box(1, 1, 1, '#ffffff', .12), MAT.flat, logs, { cast: false }));
  for (let d = 4; d < PATH - 1; d += 2.2) { pathAt(d, -4.1, pt); wet.push({ p: [pt.x, pt.y - .035, pt.z], r: [-pt.pitch, pt.ry, 0], s: [3.0, .05, 2.26] }); }
  const wm = MAT.flat.clone(); wm.roughness = .32; MAT.track = wm; scene.add(inst(box(1, 1, 1, '#8b5b3a'), wm, wet, { cast: false }));
  // منحدر ملفوف على وش الهرم
  const wrap = [], N = 12; const f = u => { const x = lerp(-RW / 2 + 2, -36, u), y = lerp(RISE, 48.5, u); return [x, y, half(y)]; };
  for (let i = 0; i < N; i++) { const a = f(i / N), b = f((i + 1) / N), q = p => [[p[0], p[1], p[2] - 1], [p[0], p[1], p[2] + 4.6], [p[0], p[1] - 8, p[2] + 6.6], [p[0], p[1] - 9, p[2] + 1]]; wrap.push(hull([...q(a), ...q(b)], i % 2 ? '#b08a69' : '#a98362', .05)); const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + .35, (a[2] + b[2]) / 2 + 4.3]; wrap.push(at(block(2.3, .8, .6, .1, '#d8b48f'), m[0], m[1], m[2], 0, .1, -.42)); }
  wrap.push(block(RW + 3, 9, 12, .4, '#ad8766').translate(0, RISE - 4.55, HEAD - 3));
  scene.add(Object.assign(new THREE.Mesh(merge(wrap), MAT.flat), { castShadow: true, receiveShadow: true }));
}

/* ---------- نخل وزرع ---------- */
function palmGeo() {
  const g = [], tr = []; for (let i = 0; i <= 9; i++) { const y = i * .95; tr.push([y, .30 - i * .012 + (i % 2) * .05, .30 - i * .012 + (i % 2) * .05, Math.pow(i / 9, 2) * .9, 0]); }
  g.push(loft(tr, (x, y) => Math.floor(y / .95) % 2 ? '#9a6a42' : '#7f5434', { n: 6 }));
  const X = .9, Y = 8.55, lv = [], cl = [];
  for (let k = 0; k < 15; k++) {
    const a = k * 2.399, up = k < 5 ? 1.05 : k < 11 ? .5 : -.05, L = rr(3.7, 4.5), n = 8, sp = []; for (let i = 0; i <= n; i++) { const t = i / n, r = L * t * (1 - .16 * t), y = up * L * .62 * t - 2.7 * t * t; sp.push([X + Math.cos(a) * r, Y + y, Math.sin(a) * r]); }
    const px = -Math.sin(a), pz = Math.cos(a);
    for (let i = 0; i < n; i++) { const t = (i + .6) / n, w = .95 * Math.sin(Math.PI * Math.min(1, t * .8 + .2)) + .12; for (const s of [-1, 1]) { const A = sp[i], C = sp[i + 1], q = sp[Math.min(n, i + 2)]; lv.push([A, C, [q[0] + px * w * s, q[1] - w * .42, q[2] + pz * w * s]]); cl.push(t); } }
  }
  g.push(tris(lv, (x, y, z, i) => col('#2f6b34').clone().lerp(col('#a9b84a'), cl[i] * .75), .12));
  for (let k = 0; k < 4; k++) { const a = k * 1.6; g.push(at(hull([[0, 0, 0], [.22, -.3, 0], [-.22, -.3, 0], [0, -.3, .22], [0, -.3, -.22], [0, -.95, 0]], '#d9772b', .1), X + Math.cos(a) * .45, Y - .15, Math.sin(a) * .45)); }
  return merge(g);
}
function plants(scene, lo) {
  const pal = [], reed = [], bush = [], n = lo ? 100 : 190;
  for (let i = 0; i < n; i++) { const e = i % 3 === 0, x = e ? RIVER1 + rr(10, 120) : RIVER0 - 10 - Math.pow(rnd(), 1.6) * 38, z = rr(-520, 520) * (i % 2 ? .55 : 1) + 60; if (!e && Math.abs(z - 208) < 32 || e && [96, -30, 440, 335, -150, -270].some(q => Math.abs(z - q) < 17) && x < 292) continue; pal.push({ p: [x, groundY(x, z) - .1, z], r: [rr(-.08, .08), rr(0, 6.3), rr(-.08, .08)], s: rr(.8, 1.35) }); }
  [[-24, 226], [-30, 221], [-27, 233], [34, 172], [39, 178], [31, 166], [-19, 238], [66, 236], [72, 241], [60, 243], [-88, 150], [-94, 156], [-70, 190]].forEach(([x, z]) => pal.push({ p: [x, groundY(x, z) - .1, z], r: [rr(-.1, .1), rr(0, 6), 0], s: rr(.85, 1.2) }));
  scene.add(inst(palmGeo(), MAT.leaf, pal)); for (const p of pal) if (p.p[0] < RIVER0) SOLID.push({ x: p.p[0], z: p.p[2], r: .45 });
  const bl = []; for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .28; bl.push([[Math.cos(a) * r - .05, 0, Math.sin(a) * r], [Math.cos(a) * r + .05, 0, Math.sin(a) * r], [Math.cos(a) * r * 2.4, rr(1.3, 2.3), Math.sin(a) * r * 2.4]]); }
  for (let i = 0; i < 1100; i++) { const w = i % 3 ? RIVER0 - rr(-3, 6) : RIVER1 + rr(-3, 6), z = rr(-360, 420); if (i % 3 && z > 176 && z < 236) continue; reed.push({ p: [w, Math.max(WATER - .2, groundY(w, z) - .1), z], r: [0, rr(0, 6), 0], s: rr(.7, 1.5), c: ['#7fa83d', '#5b9440', '#a8b04a'][i % 3] }); }
  scene.add(inst(tris(bl, '#ffffff', .15), MAT.leaf, reed, { cast: false }));
  for (let i = 0; i < 260; i++) { const x = rr(-190, 140), z = rr(60, 330); if (Math.abs(x) < 15 || Math.abs(z - 208) < 14 && x > -14 || Math.hypot(x - CAST[0], z - CAST[1]) < 14) continue; bush.push({ p: [x, groundY(x, z) + .02, z], r: [0, rr(0, 6), 0], s: rr(.15, .85), c: ['#d9a26c', '#c98f5c', '#e8bb85', '#b98457'][i % 4] }); }
  scene.add(inst(hull([[-.8, -.2, -.5], [.7, -.2, -.6], [.9, -.2, .4], [-.6, -.2, .7], [-.5, .5, -.2], [.4, .62, -.1], [.3, .4, .4], [-.2, .45, .4]], '#ffffff', .06), MAT.flat, bush));
}

/* ---------- قرية العمال ---------- */
const cloth = (w, d, a, b, n = 6, sag = .35) => { // مظلة قماش مقلّمة
  const L = []; for (let i = 0; i < n; i++) { const u0 = i / n, u1 = (i + 1) / n, y = u => -sag * Math.sin(u * Math.PI), p = (u, z) => [(u - .5) * w, y(u), z * d / 2]; L.push([p(u0, -1), p(u0, 1), p(u1, 1)], [p(u0, -1), p(u1, 1), p(u1, -1)]); }
  const g = tris(L, (x, y, z, i) => (i >> 1) & 1 ? a : b, .03, true); g.setAttribute('sway', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(.12), 1)); return g;
};
function houseGeo(v) {
  const w = [5.2, 6.4, 4.6][v], d = [5, 5.6, 6.2][v], h = [3, 3.4, 4.6][v], c = ['#e2bd95', '#f1dcbc', '#cda27c'][v], g = [];
  g.push(loft([[-1.2, w / 2 + .25, d / 2 + .25], [h, w / 2, d / 2], [h + .55, w / 2 - .02, d / 2 - .02]], c, { c: .93, cap: false }), box(w - .35, .1, d - .35, '#bb9272').translate(0, h + .05, 0));
  g.push(loft([[h + .55, w / 2 - .02, d / 2 - .02], [h + .55, w / 2 - .32, d / 2 - .32]], '#f4d9b0', { c: .93, cap: false }), loft([[h + .55, w / 2 - .32, d / 2 - .32], [h + .05, w / 2 - .32, d / 2 - .32]], c, { c: .93, cap: false }));
  g.push(box(1.15, 2.0, .3, '#4a2c22').translate(-w * .16, 1, d / 2 + .06), block(1.6, .26, .45, .05, '#8a5630').translate(-w * .16, 2.12, d / 2 + .1), box(.6, .5, .3, '#4a2c22').translate(w * .27, h * .68, d / 2));
  for (let i = -2; i <= 2; i++) g.push(rod([i * w * .19, h - .35, d / 2 - .3], [i * w * .19, h - .35, d / 2 + .5], .09, .09, '#8a5630', 5));
  g.push(box(w * .98, .28, .1, ['#c8352b', '#2456b8', '#1f9c94'][v]).translate(0, h * .9 - .75, d / 2 + .09));
  if (v === 2) g.push(rod([w / 2 + .9, -.1, .6], [w / 2 + .05, h + .7, .6], .06, .06, '#8a5630', 4), rod([w / 2 + .9, -.1, 1.2], [w / 2 + .05, h + .7, 1.2], .06, .06, '#8a5630', 4), ...[0, 1, 2, 3, 4, 5].map(i => rod([w / 2 + .82 - i * .13, .4 + i * .78, .55], [w / 2 + .82 - i * .13, .4 + i * .78, 1.25], .045, .045, '#a06c41', 4)));
  return merge(g);
}
export const jarGeo = () => loft([[.0, .10], [.18, .26], [.46, .30], [.68, .15], [.78, .12], [.86, .18]], (x, y) => y > .38 && y < .54 ? '#3f6fb0' : '#cf7a45', { n: 8 });
function village(scene) {
  const l = [[], [], []], aw = []; for (let i = 0; i < 12; i++) for (let j = 0; j < 7; j++) {
    const x = -178 + i * 9.2 + rr(-1.2, 1.2), z = 96 + j * 11 + rr(-1.4, 1.4); if (rnd() < .13 || i === 6 || (x > -84 && z > 128)) continue;
    const v = Math.floor(rnd() * 3); SOLID.push({ x, z, hx: [3, 3.6, 3.5][v], hz: [3, 3.3, 3.6][v], ry: 0, h: 5 }); l[v].push({ p: [x, groundY(x, z), z], r: [0, rr(-.07, .07) + (rnd() < .3 ? Math.PI / 2 : 0), 0], s: rr(.92, 1.1) });
    if (rnd() < .28) aw.push([x + 4.9, groundY(x, z) + 2.5, z + 1]);
  }
  l.forEach((e, v) => scene.add(inst(houseGeo(v), MAT.flat, e)));
  aw.forEach(([x, y, z], i) => { const m = new THREE.Mesh(cloth(3.6, 4.4, [PAL.carmine, PAL.lapis, PAL.ochre][i % 3], '#f8eedb'), MAT.cloth); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; scene.add(m); });
}

/* ---------- رصيف ومراكب ---------- */
export function boatGeo(cargo) {
  const g = [], n = 14, T = [], sec = t => { const k = Math.abs(t), w = 2.7 * Math.pow(1 - Math.pow(k, 2.3), .8) + .06, y = .9 + 3.6 * Math.pow(k, 3.2), b = -.7 + 4.4 * Math.pow(k, 3), z = t * 11.5; return [[-w, y, z], [-w * .72, lerp(y, b, .6), z], [0, b, z], [w * .72, lerp(y, b, .6), z], [w, y, z]]; };
  for (let i = 0; i < n; i++) { const a = sec(i / n * 2 - 1), b = sec((i + 1) / n * 2 - 1); for (let k = 0; k < 4; k++) T.push([a[k], a[k + 1], b[k + 1]], [a[k], b[k + 1], b[k]]); T.push([a[0], b[4], a[4]], [a[0], b[0], b[4]]); }
  g.push(tris(T, (x, y, z, i) => i % 10 > 7 ? '#d39b62' : i % 10 < 2 || i % 10 > 5 ? '#c5834a' : '#8d5530', .06));
  for (const s of [-1, 1]) g.push(hull([[-.2, 4.2, s * 11.2], [.2, 4.2, s * 11.2], [-.2, 4.3, s * 11.9], [.2, 4.3, s * 11.9], [-.32, 6.3, s * 11.5], [.32, 6.3, s * 11.5], [-.3, 6.7, s * 10.9], [.3, 6.7, s * 10.9], [0, 6.9, s * 11.3]], (x, y) => y > 5.6 ? '#2456b8' : '#e0a94b'));
  if (cargo) for (const z of [-4.2, -.6]) g.push(block(2.6, 1.7, 2.8, .1, '#fbf0dd', .05).translate(0, 1.8, z));
  g.push(block(2.6, 1.9, 3, .1, '#e8c27f').translate(0, 1.9, 6.3), box(2.9, .16, 3.3, PAL.carmine).translate(0, 2.92, 6.3));
  g.push(rod([0, .8, 2.6], [0, 12.6, 2.6], .17, .11, '#8a5630', 6), rod([-4.4, 11.8, 2.75], [4.4, 11.8, 2.75], .09, .09, '#8a5630', 5), rod([-4.0, 4.3, 2.95], [4.0, 4.3, 2.95], .09, .09, '#8a5630', 5));
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.push(rod([s * 1.9, 1.5, -6.5 + i * 1.8], [s * 5, -1.1, -7.3 + i * 1.8], .06, .06, '#a06c41', 4), at(block(.12, 1.1, .4, .04, '#a06c41'), s * 5, -1.1, -7.3 + i * 1.8, 0, 0, s * .9));
  return merge(g);
}
export function sailGeo(a) { const L = [], n = 6, m = 5, q = (u, v) => { const w = lerp(4.0, 4.4, v); return [(u - .5) * 2 * w, 4.3 + v * 7.5, 2.8 + 1.7 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI * .9 + .15)]; }; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) L.push([q(i / n, j / m), q((i + 1) / n, j / m), q((i + 1) / n, (j + 1) / m)], [q(i / n, j / m), q((i + 1) / n, (j + 1) / m), q(i / n, (j + 1) / m)]); return tris(L, (x, y) => y > 9.4 && y < 10.6 || y < 5.6 ? a : '#fdf1d8', .03, true); }
function harbor(scene) {
  const g = [], st = []; g.push(block(34, 3.4, 40, .3, '#cfa06c').translate(RIVER0 - 14, -1.55, 208), box(12, .3, 40.3, '#ebcb97').translate(RIVER0 - 3, .16, 208));
  for (let i = 0; i < 9; i++) g.push(rod([RIVER0 + 2.6, -3, 190 + i * 4.5], [RIVER0 + 2.6, 1.3, 190 + i * 4.5], .3, .26, '#7a4c2b', 6));
  scene.add(Object.assign(new THREE.Mesh(merge(g), MAT.flat), { castShadow: true, receiveShadow: true }));
  const boats = []; const bg = [boatGeo(true), boatGeo(false)], sg = [PAL.carmine, PAL.lapis, PAL.teal, PAL.ochre].map(sailGeo);
  for (let i = 0; i < 8; i++) { const b = new THREE.Group(), docked = i < 2, a = new THREE.Mesh(bg[docked || i % 2 ? 0 : 1], MAT.flat), s = new THREE.Mesh(sg[i % 4], MAT.leaf); a.castShadow = s.castShadow = a.receiveShadow = s.receiveShadow = true; b.add(a, s); b.userData = docked ? { x: RIVER0 + 7.4, z: 252 + i * 27, v: 0 } : { x: RIVER0 + 28 + (i % 3) * 26, z: -300 + i * 95, v: i % 2 ? 3.4 : -2.8 }; b.rotation.y = b.userData.v > 0 ? Math.PI : 0; scene.add(b); boats.push(b); }
  return boats;
}

/* ---------- ورشة النحت والرايات ---------- */
function yard(scene) {
  const st = [], props = [], jr = [], jg = jarGeo();
  [[-20, 196], [-24.5, 192], [-20, 186], [-26, 183], [-31, 190], [-34, 196], [-19, 176], [-25, 173], [22, 184], [26, 179], [21, 175]].forEach(([x, z], i) => { st.push({ p: [x, groundY(x, z) + .92, z], r: [0, rr(-.4, .4), 0], s: [2.9, 1.85, 2.3], c: i % 3 ? '#fbeed6' : '#f0d6a8' }); if (i % 4 === 1) st.push({ p: [x + .2, groundY(x, z) + 2.72, z], r: [0, rr(-.3, .3), 0], s: [2.5, 1.7, 2.1], c: '#fff6e6' }); });
  scene.add(inst(block(1, 1, 1, .06, '#ffffff', .06), MAT.flat, st)); for (const s of st) SOLID.push({ x: s.p[0], z: s.p[2], r: 1.5 }); SOLID.push({ x: CAST[0], z: CAST[1] - 2.3, r: 1.3 });
  for (const [x, z, a] of [[-29, 206, PAL.carmine], [-38, 187, PAL.lapis], [27, 192, PAL.ochre]]) { const y = groundY(x, z); for (const i of [-1, 1]) for (const j of [-1, 1]) props.push(rod([x + i * 3.1, y - .2, z + j * 2.4], [x + i * 3.1, y + 3.1, z + j * 2.4], .10, .08, '#8a5630', 5)); const m = new THREE.Mesh(cloth(6.4, 5.2, a, '#fbf0da', 8, .5), MAT.cloth); m.position.set(x, y + 3.1, z); m.castShadow = m.receiveShadow = true; scene.add(m); for (let k = 0; k < 7; k++) { const jx = x + rr(-2.4, 2.4), jz = z + rr(-1.8, 1.8); jr.push({ p: [jx, groundY(jx, jz), jz], s: rr(.8, 1.25), r: [0, rr(0, 6), 0] }); } }
  for (let k = 0; k < 5; k++) jr.push({ p: [11.6 + (k % 3) * .75, groundY(12, 186) + .02, 187 + Math.floor(k / 3) * .8], s: rr(1, 1.3) });
  scene.add(inst(jg, MAT.flat, jr));
  // ترابيزة الرسم
  props.push(at(block(3.0, .14, 1.7, .04, '#8a5630'), 0, 1, 0), ...[[-1.2, -.6], [1.2, -.6], [-1.2, .6], [1.2, .6]].map(([x, z]) => rod([x, 0, z], [x, 1, z], .07, .07, '#7a4c2b', 5)), box(2.3, .03, 1.25, '#f4e0ae').translate(0, 1.09, 0), tris([[[-.65, 1.115, .42], [.65, 1.115, .42], [0, 1.115, -.45]]], PAL.lapis), tris([[[-.5, 1.12, .34], [.5, 1.12, .34], [0, 1.12, -.32]]], '#f3b63c'));
  props.slice(-8).forEach(g => at(g, CAST[0], groundY(CAST[0], CAST[1]), CAST[1] - 2.3));
  scene.add(Object.assign(new THREE.Mesh(merge(props), MAT.flat), { castShadow: true, receiveShadow: true }));
  // روافع خشب فوق المداميك
  const lev = []; for (let i = 0; i < 9; i++) { const c = 10 + (i * 5) % 14, y = c * CH + CH, s = i % 2 ? 0 : 3, h = half(y) - 1.2, u = lerp(-.7, .75, rnd()) * h; if (s === 0 && Math.abs(u) < 14 || s === 0 && u < 0 && y > 34 && y < 52) continue; const g = merge([rod([-1, 0, .8], [0, 3.4, 0], .13, .1, '#8a5630', 5), rod([1, 0, .8], [0, 3.4, 0], .13, .1, '#8a5630', 5), rod([0, 0, -1], [0, 3.4, 0], .13, .1, '#8a5630', 5), rod([0, 4.6, -3], [0, 2.4, 3], .12, .09, '#a06c41', 5)]); lev.push(at(g, s === 0 ? u : -h, y, s === 0 ? h : u, 0, s === 0 ? 0 : -Math.PI / 2)); }
  if (lev.length) scene.add(Object.assign(new THREE.Mesh(merge(lev), MAT.flat), { castShadow: true }));
}

/* ---------- ركن المعبد جنب الورشة ---------- */
function temple(scene) {
  const parts = [], put = (g, x, z, y = 0, o = []) => { g.rotateZ(o[0] || 0); g.rotateY(o[1] || 0); g.translate(x, groundY(x, z) + y, z); parts.push(g); }, A = col('#dcbd98'), B2 = col('#cda780'), D = col('#a88460');
  const lathe = (pts, cf, n = 22) => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n), p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const k = cf(p.getY(i)); c.set([k.r, k.g, k.b], i * 3); } g.deleteAttribute('uv'); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g.toNonIndexed(); };
  const cc = col('#ffffff'), pillar = (h, cap = 1) => { const b = [[0, 0], [1.75, 0], [1.85, .12], [1.85, .55], [1.7, .7], [1.32, .72], [1.42, 1.3], [1.36, h * .35], [1.28, h * .36], [1.28, h * .375], [1.36, h * .385], [1.22, h * .72], [1.14, h * .73], [1.14, h * .745], [1.22, h * .755], [1.2, h * .84]]; if (cap) b.push([1.08, h * .85], [1.08, h * .865], [1.25, h * .88], [1.45, h * .93], [1.95, h * .985], [2.0, h], [0, h]); else b.push([1.1, h * .87], [.7, h * .9], [0, h * .88]); return lathe(b, y => cc.copy(B2).lerp(A, ss(0, h * .5, y)).lerp(D, ss(1.2, 0, y) * .45)); };
  const slab = (w, h, d, c = '#d6b48c') => { const g = block(w, h, d, .16, c, .1, .04); g.computeVertexNormals(); return g; };
  const Z = 230, X0 = 78; [0, 1, 2, 3].forEach(i => { put(pillar(i === 3 ? 6.4 : 9, i !== 3), X0 + i * 8, Z); SOLID.push({ x: X0 + i * 8, z: Z, r: 1.9 }); });
  put(slab(9.9, 1.5, 2.9), X0 + 4, Z, 9.75); put(slab(7.4, 1.5, 2.9), X0 + 12.4, Z, 9.72, [-.02]); put(slab(16.6, .7, 3.7, '#dfc19b'), X0 + 7.6, Z, 10.85);
  put(slab(5.2, 1.5, 2.6), X0 + 19.5, Z - 3.6, .5, [.2, .5]); SOLID.push({ x: X0 + 19.5, z: Z - 3.6, r: 2.4 }); put(slab(2.2, 1.6, 2), X0 + 26.6, Z - 3, .6, [.1, .9]); SOLID.push({ x: X0 + 26.6, z: Z - 3, r: 1.5 });
  // مسلة مايلة شوية براس دهب
  const ob = loft([[0, 1.5], [15, .95]], '#d0aa80', { c: .82, vary: .03 }); ob.computeVertexNormals(); put(ob, 66, 226, -.3, [.05, .3]); put(slab(4.2, 1, 4.2), 66, 226, .3); SOLID.push({ x: 66, z: 226, r: 2.4 }); const tip = loft([[0, .97], [1.9, .04]], '#ffd27a', { c: .82 }); tip.translate(0, 15, 0); tip.computeVertexNormals(); put(tip, 66, 226, -.3, [.05, .3]);
  scene.add(Object.assign(new THREE.Mesh(merge(parts), SMOOTH), { castShadow: true, receiveShadow: true, frustumCulled: false }));
}

/* ---------- الزلاجة ---------- */
export function sledGeo(team, c = '#fdf3e0', w = 1) { // c فاضي: زلاجة من غير حجر
  const g = [], run = s => hull([[s - .16, 0, -2.1], [s + .16, 0, -2.1], [s - .16, .34, -2.1], [s + .16, .34, -2.1], [s - .16, 0, 1.9], [s + .16, 0, 1.9], [s - .16, .34, 1.7], [s + .16, .34, 1.7], [s - .16, .55, 2.75], [s + .16, .55, 2.75], [s - .16, .86, 2.65], [s + .16, .86, 2.65]], '#8a5630', .08);
  g.push(run(-.95), run(.95)); for (const z of [-1.6, -.4, .8, 1.9]) g.push(block(2.5, .2, .34, .05, '#a4703f').translate(0, .42, z));
  if (!c) return merge(g);
  g.push(block(2.35, 1.75, 3.1, .10, c, .05, .03).translate(0, 1.4, -.25));
  for (const z of [-1.1, .55]) g.push(box(2.47, .09, .11, '#c89a5b').translate(0, 2.3, z), box(.09, 1.85, .11, '#c89a5b').translate(1.2, 1.38, z), box(.09, 1.85, .11, '#c89a5b').translate(-1.2, 1.38, z));
  // علامة الفرقة بالمغرة الحمرا: هرم وشمس
  for (const s of [-1, 1]) { const X = s * 1.19; g.push(tris([[[X, .95, -.68], [X, .95, .14], [X, 1.6, -.27]], [[X, .95, .14], [X, .95, -.68], [X, 1.6, -.27]]], team, .05), at(paint(new THREE.CylinderGeometry(.13, .13, .03, 8), team), X, 1.84, -.27, 0, 0, Math.PI / 2)); }
  return merge(g);
}

export function build(scene, lo) {
  const s = sky(scene); terrain(scene, lo); nile(scene); const ghost = pyramid(scene); ramps(scene); plants(scene, lo); village(scene); const boats = harbor(scene); yard(scene); temple(scene);
  return { sky: s, ghost, boats };
}
