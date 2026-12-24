import * as T from 'three';
import { toon, ink, blk } from './toon.js';
export const PAINTS = [
  { name: 'Ember', main: '#e8322a', trim: '#fbf3e4', dark: '#2a2d3d', gold: '#ffc22e', glow: '#ffd23e' },
  { name: 'Ocean', main: '#1f63e0', trim: '#f3f8ff', dark: '#22283c', gold: '#ffc22e', glow: '#5ff2ff' },
  { name: 'Pine', main: '#15955a', trim: '#f6f3e2', dark: '#222f33', gold: '#ffc22e', glow: '#b8ff4a' },
  { name: 'Sunny', main: '#ffb30f', trim: '#fffaf0', dark: '#33343f', gold: '#e8322a', glow: '#fff36b' },
  { name: 'Grape', main: '#7a35d8', trim: '#f4ecff', dark: '#2a2340', gold: '#ff8bd8', glow: '#ff7df0' },
  { name: 'Shadow', main: '#2c2f3f', trim: '#d32638', dark: '#15161f', gold: '#c9ced8', glow: '#ff3b3b' },
];
const REST = { y: 0, ry: 0, lean: 0, tw: 0, hx: 0, hy: 0, ax: .08, az: .2, ay: 0, ae: -.35, ah: 0, bx: .08, bz: .2, by: 0, be: -.35, bh: 0, la: 0, ka: 0, lb: 0, kb: 0, cr: .06, st: .1 };
export class Mech {
  constructor() {
    Object.assign(this, { root: new T.Group(), cur: { ...REST }, target: { ...REST }, rate: 7, baseRy: 0, loop: null, t: 0, thrust: 0, flame: 0, mood: 'off', power: 1, level: 0, aura: 0, auraT: 0, freeze: 0 });
    const M = this.mats = { main: toon('#e33'), trim: toon('#fff'), dark: toon('#223'), steel: toon('#aab4c8'), gold: toon('#fc3'), glow: new T.MeshBasicMaterial({ color: '#ff0', toneMapped: false }) };
    const add = (g, m, x, y, z, p, w = .04) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); if (w) ink(o, w); return o; };
    const B = (w, h, d, m, x, y, z, p, o, iw) => add(blk(w, h, d, o), m, x, y, z, p, iw), G = (x, y, z, p) => { const g = new T.Group(); g.position.set(x, y, z); p.add(g); return g; };
    const cyl = (a, b, h, m, x, y, z, p, ax, n = 12) => { const o = add(new T.CylinderGeometry(a, b, h, n), m, x, y, z, p); if (ax === 'x') o.rotation.z = Math.PI / 2; if (ax === 'z') o.rotation.x = Math.PI / 2; return o; };
    const rot = (o, x = 0, y = 0, z = 0) => { o.rotation.set(x, y, z); return o; };
    this.tiers = [0, 1, 2, 3, 4, 5, 6].map(() => []); const T_ = (n, o) => { this.tiers[n].push(o); o.visible = false; return o; };
    const body = this.body = G(0, 0, 0, this.root), HIP = 3.0;
    // hips
    B(.95, .55, .85, M.dark, 0, HIP + .05, 0, body); rot(B(.42, .72, .2, M.main, 0, HIP - .1, .5, body, { tx: 1.5 }), -.1);
    [-1, 1].forEach(s => { rot(B(.55, .72, .16, M.trim, s * .5, HIP - .12, .47, body, { tx: .8 }), -.22, 0, s * .1); rot(B(.18, .8, .75, M.main, s * .92, HIP - .1, 0, body, { tz: .7 }), 0, 0, s * .22); });
    // torso
    const tor = this.torso = G(0, HIP + .3, 0, body);
    cyl(.42, .36, .55, M.dark, 0, .2, 0, tor); B(1.15, .55, .9, M.trim, 0, .62, .03, tor, { tx: 1.35, tz: 1.15 });
    B(1.7, 1.15, 1.25, M.main, 0, 1.38, 0, tor, { tx: 1.45, tz: 1.12, r: .1 });
    [-1, 1].forEach(s => { rot(B(.92, .62, .34, M.main, s * .56, 1.62, .66, tor, { tx: 1.12 }), -.24, s * .2, s * .1); rot(B(.56, .2, .12, M.gold, s * .62, 1.68, .88, tor, {}, .025), -.24, s * .2, s * .1); rot(B(.2, 1.0, .3, M.trim, s * .98, 1.95, .3, tor, { tz: .5 }), -.5, 0, -s * .5); });
    this.core = cyl(.27, .27, .22, M.glow, 0, 1.18, .72, tor, 'z', 6); cyl(.38, .38, .16, M.dark, 0, 1.18, .68, tor, 'z', 6);
    this.plateCv = document.createElement('canvas'); this.plateCv.width = 512; this.plateCv.height = 128; this.plateTx = new T.CanvasTexture(this.plateCv); this.plateTx.colorSpace = T.SRGBColorSpace;
    const pl = new T.Mesh(new T.PlaneGeometry(1.05, .26), new T.MeshBasicMaterial({ map: this.plateTx, transparent: true })); pl.position.set(0, .64, .535); tor.add(pl);
    // backpack
    B(1.3, 1.1, .55, M.dark, 0, 1.45, -.85, tor); this.flames = [];
    [-1, 1].forEach(s => { rot(B(.46, 1.5, .55, M.trim, s * .6, 1.5, -1.3, tor, { tx: .75, tz: .7 }), .12, 0, -s * .1); cyl(.2, .32, .35, M.steel, s * .68, .62, -1.38, tor); const f = new T.Group(); f.position.set(s * .68, .42, -1.38); tor.add(f); [[.34, 2.6, '#ff7a1a'], [.2, 1.8, '#fff3a8']].forEach(([r, h, c]) => { const m = new T.Mesh(new T.ConeGeometry(r, h, 7), new T.MeshBasicMaterial({ color: c })); m.rotation.x = Math.PI; m.position.y = -h / 2; f.add(m); }); f.visible = false; this.flames.push(f); });
    // head: small and high, crest forward
    cyl(.2, .26, .3, M.dark, 0, 2.05, .02, tor); const hd = this.head = G(0, 2.12, .05, tor);
    B(.72, .66, .82, M.main, 0, .42, -.02, hd, { tx: .82, tz: .8, r: .1 }); B(.56, .32, .2, M.dark, 0, .4, .36, hd, {}, .02); B(.36, .24, .24, M.trim, 0, .16, .36, hd, { tx: 1.4 }, .03); B(.14, .12, .14, M.main, 0, .06, .46, hd, {}, .02);
    [-1, 1].forEach(s => { rot(B(.2, .46, .5, M.trim, s * .39, .32, .06, hd, { tz: 1.2 }, .03), 0, 0, -s * .08); const v = B(.13, .95, .07, M.gold, s * .3, .98, .34, hd, { tx: .25 }, .025); rot(v, -.18, 0, -s * .72); }); B(.16, .24, .16, M.glow, 0, .74, .38, hd, { tx: .6 }, .025);
    this.eyeCv = document.createElement('canvas'); this.eyeCv.width = 256; this.eyeCv.height = 128; this.eyeTx = new T.CanvasTexture(this.eyeCv); this.eyeTx.colorSpace = T.SRGBColorSpace;
    const ey = new T.Mesh(new T.PlaneGeometry(.58, .29), new T.MeshBasicMaterial({ map: this.eyeTx, transparent: true, toneMapped: false })); ey.position.set(0, .42, .475); hd.add(ey);
    // arms
    const arm = s => {
      const sh = G(s * 1.5, 1.72, 0, tor); sh.rotation.order = 'ZXY'; add(new T.SphereGeometry(.34, 14, 10), M.dark, 0, 0, 0, sh);
      const pd = G(s * .22, .16, 0, sh); rot(pd, 0, 0, -s * .12); B(.95, .85, 1.2, M.main, 0, .1, 0, pd, { tx: .78, tz: .8, r: .09 }); B(1.02, .16, 1.26, M.trim, 0, -.32, 0, pd); rot(B(.16, .5, .85, M.gold, s * .5, .22, 0, pd, { tz: .6 }, .03), 0, 0, -s * .1);
      B(.42, .85, .46, M.steel, s * .06, -.62, 0, sh); const el = G(s * .06, -1.08, 0, sh); cyl(.27, .27, .56, M.dark, 0, 0, 0, el, 'x');
      const fa = this['fa' + (s > 0 ? 'A' : 'B')] = G(0, 0, 0, el); B(.9, 1.2, 1, M.main, 0, -.72, 0, fa, { tx: .68, tz: .7, r: .09 }); B(.96, .2, 1.06, M.trim, 0, -1.22, 0, fa); rot(B(.14, .95, .5, M.trim, s * .42, -.7, 0, fa, { tz: .5 }, .03), 0, 0, -s * .12); B(.3, .5, .08, M.glow, 0, -.75, .46, fa, { tx: .6 }, .025);
      B(.7, .36, .68, M.dark, 0, -1.46, 0, fa); const fg = G(0, -1.62, .06, fa); for (let i = -1; i <= 1; i++) B(.22, .5, .3, M.steel, i * .235, -.2, 0, fg, {}, .03); const th = G(-s * .36, -1.45, .14, fa); B(.19, .42, .24, M.steel, 0, -.12, 0, th, {}, .03);
      T_(1, rot(B(.16, .75, .5, M.gold, s * .3, .72, 0, pd, { tx: .5, tz: .2 }, .03), 0, 0, -s * .5)); T_(2, rot(B(.12, 1.3, .34, M.glow, s * .56, -.62, 0, fa, { tz: .15 }, .03), 0, 0, -s * .1)); T_(4, rot(B(.62, .62, 1.05, M.trim, s * .3, .55, 0, pd, { tx: .5, tz: .6 }), 0, 0, -s * .35)); T_(4, (() => { const o = new T.Mesh(new T.TorusGeometry(.66, .05, 6, 28), M.glow); o.rotation.x = Math.PI / 2; o.position.y = -1.02; fa.add(o); return o; })());
      return { sh, el, fa, fg, th, s };
    }; this.A = arm(1); this.B = arm(-1);
    // legs
    const leg = s => {
      const hip = G(s * .5, HIP - .1, 0, body); add(new T.SphereGeometry(.27, 12, 8), M.dark, 0, 0, 0, hip); B(.56, 1.05, .68, M.trim, s * .03, -.62, 0, hip, { tx: 1.18, tz: 1.1 });
      const kn = G(s * .03, -1.3, 0, hip); cyl(.23, .23, .58, M.dark, 0, 0, 0, kn, 'x'); rot(B(.42, .55, .26, M.gold, 0, .08, .36, kn, { tx: .55 }, .03), -.12); B(.82, 1.15, .95, M.main, 0, -.68, -.02, kn, { tx: .66, tz: .7, r: .08 }); B(.3, .8, .14, M.trim, 0, -.62, .42, kn, { tx: .6 }, .03);
      const an = G(0, -1.25, 0, kn); B(.7, .3, 1.35, M.dark, 0, -.2, .16, an); rot(B(.66, .36, .7, M.main, 0, -.02, .42, an, { tz: .5 }), .12); B(.5, .3, .4, M.trim, 0, -.08, -.4, an, {}, .03);
      T_(1, rot(B(.14, .85, .5, M.gold, s * .44, -.55, -.1, kn, { tz: .3 }, .03), 0, 0, -s * .12)); T_(3, rot(B(.12, .9, .4, M.glow, 0, -.75, -.6, kn, { tz: .2 }, .03), .3)); return { hip, kn, an };
    }; this.LA = leg(1); this.LB = leg(-1);
    // evolutions: chest armor, energy wings, halo
    T_(2, rot(B(.5, .75, .2, M.gold, 0, 1.78, .84, tor, { tx: 2.1 }, .03), -.15)); T_(2, B(.14, .62, .5, M.gold, 0, .98, .02, hd, { tx: .5, tz: .3 }, .025));
    this.wings = [-1, 1].map(s => { const g = T_(3, G(s * .55, 1.9, -1.35, tor)); [[3.1, .95], [2.7, 1.45], [2.1, 1.95]].forEach(([l, a], i) => { const b = B(.34, l, .1, M.glow, 0, 0, 0, g, { tx: .15 }, .03); b.geometry.translate(0, l / 2, 0); b.children[0].geometry.translate(0, l / 2, 0); b.rotation.z = -s * a; b.position.z = -.08 * i; }); return g; });
    const halo = new T.Group(); const hr = new T.Mesh(new T.TorusGeometry(1.75, .07, 6, 48), M.glow); halo.add(hr); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, b = B(.16, .7, .1, M.gold, Math.cos(a) * 1.95, Math.sin(a) * 1.95, 0, halo, { tx: .1 }, .025); b.rotation.z = a - Math.PI / 2; } halo.position.set(0, 2.0, -1.75); tor.add(halo); this.halo = T_(5, halo);
    T_(6, (() => { const g = G(0, 0, 0, hd); [-1, 1].forEach(s => rot(B(.12, 1.25, .1, M.glow, s * .62, 1.0, .1, g, { tx: .1 }, .025), 0, 0, -s * .5)); return g; })());
    // aura: stepped flame shells
    const am = c => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { t: { value: 0 }, a: { value: 0 }, c: { value: new T.Color(c) } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 u;uniform float t,a;uniform vec3 c;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){float x=u.x*14.;x=mod(x,14.);float v=n(vec2(x,u.y*3.-t*3.2))*.6+n(vec2(x*2.1,u.y*7.-t*5.5))*.4;float e=v-u.y*1.05+.18*a;float s=step(.12,e)*.34+step(.3,e)*.3;gl_FragColor=vec4(mix(c,vec3(1.),step(.42,e)*.7),s*a);}` });
    this.auraM = [am('#ffd23e'), am('#ffd23e')]; this.auraG = new T.Group(); this.auraM.forEach((m, i) => { const o = new T.Mesh(new T.CylinderGeometry(2.1 + i * .5, 1.7 + i * .35, 8.8 - i * 1.4, 40, 1, true), m); o.position.y = 4.4 - i * .7; this.auraG.add(o); }); this.root.add(this.auraG);
    this.paint(0); this.label('TITAN'); this.face('open');
  }
  paint(i) { const p = this.pal = PAINTS[i] || PAINTS[0]; for (const k of ['main', 'trim', 'dark', 'gold', 'glow']) this.mats[k].color.set(p[k]); this.auraM.forEach(m => m.uniforms.c.value.set(p.glow)); this.face(this.mood); }
  setLevel(n) { this.level = n; this.tiers.forEach((t, i) => t.forEach(o => { o.visible = i <= n; })); this.root.scale.setScalar(1 + n * .035); this.auraT = n >= 5 ? .55 : 0; if (n >= 6) { this.mats.trim.color.set('#ffd75a'); this.mats.gold.color.set('#fff'); } else this.paint(PAINTS.indexOf(this.pal)); }
  label(n) { this.name = n; const c = this.plateCv.getContext('2d'); c.clearRect(0, 0, 512, 128); if (n) { let z = 100; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#14151f'; do { c.font = `italic 900 ${z}px "Avenir Next Condensed","Arial Narrow",sans-serif`; z -= 4; } while (c.measureText(n).width > 480 && z > 20); c.fillText(n, 256, 68); } this.plateTx.needsUpdate = true; }
  face(m) { this.mood = m; const c = this.eyeCv.getContext('2d'); c.clearRect(0, 0, 256, 128); if (m !== 'off') { c.fillStyle = m === 'angry' ? '#ff3b2e' : this.pal.glow; c.shadowColor = c.fillStyle; c.shadowBlur = 14; for (const s of [-1, 1]) { const x = 128 + s * 58; c.beginPath(); if (m === 'happy') { c.lineWidth = 15; c.strokeStyle = c.fillStyle; c.lineCap = 'round'; c.arc(x, 84, 32, Math.PI * 1.12, Math.PI * 1.88); c.stroke(); continue; } if (m === 'blink') { c.rect(x - 34, 66, 68, 8); c.fill(); continue; } const k = m === 'fierce' ? 1.25 : 1; c.moveTo(x - s * 40, 78); c.lineTo(x + s * 46, 34 - 8 * (k - 1) * 4); c.lineTo(x + s * 38, 78); c.lineTo(x - s * 20, 94); c.closePath(); c.fill(); } } this.eyeTx.needsUpdate = true; }
  pose(p = {}, rate = 7) { this.loop = null; this.target = { ...REST, ...p }; this.rate = rate; }
  snap(p) { this.loop = null; this.target = { ...REST, ...p }; Object.assign(this.cur, this.target); }
  hands(v) { const a = new T.Vector3(), b = new T.Vector3(); this.A.fg.getWorldPosition(a); this.B.fg.getWorldPosition(b); return v.copy(a).add(b).multiplyScalar(.5); }
  update(dt) {
    this.t += dt; const t = this.t, c = this.cur; if (this.loop) { this.target = { ...REST, ...this.loop(t) }; this.rate = 14; }
    const k = 1 - Math.exp(-this.rate * dt); for (const j in c) c[j] += (this.target[j] - c[j]) * k; const br = this.power * Math.sin(t * 2), D = 2.6 * (1 - Math.cos(c.cr));
    this.root.rotation.y = this.baseRy + c.ry; this.root.position.y = c.y; this.body.position.y = -D; this.torso.rotation.set(c.lean + br * .015, c.tw, 0); this.head.rotation.set(c.hx - c.lean * .5 - br * .02, c.hy - c.tw * .7, 0);
    const arm = (o, x, y, z, e, h) => { o.sh.rotation.set(x + br * .025, -o.s * y, o.s * z); o.el.rotation.x = e; o.fg.rotation.x = -1.75 * (1 - h); o.th.rotation.x = -1.1 * (1 - h); o.th.rotation.z = -o.s * h * .7; o.fa.scale.lerp(ONE, Math.min(1, dt * 12)); };
    arm(this.A, c.ax, c.ay, c.az, c.ae, c.ah); arm(this.B, c.bx, c.by, c.bz, c.be, c.bh);
    const leg = (o, l, kn, s) => { o.hip.rotation.set(l - c.cr, 0, s * c.st); o.kn.rotation.x = kn + 2 * c.cr; o.an.rotation.set(-(l + kn + c.cr), 0, -s * c.st); }; leg(this.LA, c.la, c.ka, 1); leg(this.LB, c.lb, c.kb, -1);
    this.flame += (this.thrust - this.flame) * Math.min(1, dt * 9); for (const f of this.flames) { f.visible = this.flame > .03; f.scale.set(1, this.flame * (.8 + Math.random() * .45), 1); }
    this.aura += (this.auraT - this.aura) * Math.min(1, dt * 7); this.auraG.visible = this.aura > .02; this.auraM.forEach((m, i) => { m.uniforms.t.value = t * (1 + i * .3); m.uniforms.a.value = this.aura * .75; });
    this.wings.forEach((w, i) => { w.rotation.y = (i ? 1 : -1) * (.35 + .12 * Math.sin(t * 2.2)); }); this.halo.rotation.z = t * .5;
    if (this.mood === 'open' && Math.random() < dt / 4) { this.face('blink'); this.blinkT = .1; } else if (this.mood === 'blink' && (this.blinkT -= dt) <= 0) this.face('open');
  }
}
const ONE = new T.Vector3(1, 1, 1);
