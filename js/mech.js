import * as T from 'three';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';

export const PAINTS = [
  { name: 'Ember', main: '#d9482b', trim: '#f2e6cf', glow: '#ffb545' },
  { name: 'Ocean', main: '#1f6fb5', trim: '#e9eef0', glow: '#6fe7ff' },
  { name: 'Pine', main: '#2c7a4b', trim: '#f0dfb0', glow: '#b6ff6a' },
  { name: 'Sunny', main: '#f0ae1c', trim: '#3b4048', glow: '#fff2a0' },
  { name: 'Grape', main: '#6a46b8', trim: '#e8def5', glow: '#ff9bea' },
  { name: 'Shadow', main: '#2d3138', trim: '#c9343a', glow: '#ff5a4d' },
];
// a* = mech's left arm (+x), b* = right arm (-x). Negative x-swing is forward.
const REST = { y: 0, ry: 0, lean: 0, tw: 0, hx: 0, hy: 0, ax: .05, az: .16, ay: 0, ae: -.35, ah: 0, bx: .05, bz: .16, by: 0, be: -.35, bh: 0, la: 0, ka: 0, lb: 0, kb: 0, cr: 0 };

export class Mech {
  constructor() {
    this.root = new T.Group(); this.cur = { ...REST }; this.target = { ...REST }; this.rate = 7; this.baseRy = 0; this.loop = null; this.t = 0; this.thrust = 0; this.flame = 0; this.mood = 'off';
    const M = this.mats = {
      main: new T.MeshStandardMaterial({ metalness: .35, roughness: .38 }), trim: new T.MeshStandardMaterial({ metalness: .25, roughness: .45 }),
      dark: new T.MeshStandardMaterial({ color: '#262a30', metalness: .7, roughness: .45 }), steel: new T.MeshStandardMaterial({ color: '#9aa3ab', metalness: .9, roughness: .3 }),
      glow: new T.MeshStandardMaterial({ color: '#111', emissiveIntensity: 0 }), glass: new T.MeshStandardMaterial({ color: '#0b0d11', metalness: .3, roughness: .12 }),
    };
    const add = (g, m, x, y, z, p) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
    const box = (w, h, d, m, x, y, z, p, r = .1) => add(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), m, x, y, z, p);
    const cyl = (a, b, h, m, x, y, z, p, ax) => { const o = add(new T.CylinderGeometry(a, b, h, 24), m, x, y, z, p); if (ax === 'x') o.rotation.z = Math.PI / 2; if (ax === 'z') o.rotation.x = Math.PI / 2; return o; };
    const piv = (x, y, z, p) => { const g = new T.Group(); g.position.set(x, y, z); p.add(g); return g; };
    const R = this.root;
    this.body = piv(0, 0, 0, R);
    // pelvis + torso
    box(1.35, .55, 1, M.dark, 0, 2.45, 0, this.body); box(.5, .62, 1.12, M.main, 0, 2.42, 0, this.body);
    const tor = this.torso = piv(0, 2.7, 0, this.body);
    cyl(.5, .58, .5, M.dark, 0, .12, 0, tor); [.02, .17].forEach(y => cyl(.62, .62, .06, M.steel, 0, y, 0, tor));
    box(1.9, .6, 1.25, M.trim, 0, .55, .02, tor, .18); box(2.55, 1.45, 1.55, M.main, 0, 1.3, 0, tor, .32);
    [-1, 1].forEach(s => { box(.72, .5, .2, M.trim, s * .78, 1.68, .76, tor, .08); for (let i = 0; i < 3; i++) box(.5, .06, .06, M.dark, s * .78, 1.58 + i * .1, .87, tor, .02); });
    cyl(.4, .4, .2, M.steel, 0, 1.3, .76, tor, 'z'); this.core = cyl(.31, .31, .22, M.glow, 0, 1.3, .79, tor, 'z');
    this.star = new T.Mesh(this.starGeo(), M.trim); this.star.position.set(0, 1.3, .92); tor.add(this.star);
    this.plateCv = document.createElement('canvas'); this.plateCv.width = 512; this.plateCv.height = 128;
    this.plateTx = new T.CanvasTexture(this.plateCv); this.plateTx.colorSpace = T.SRGBColorSpace;
    const pl = new T.Mesh(new T.PlaneGeometry(1.28, .32), new T.MeshStandardMaterial({ map: this.plateTx, transparent: true, roughness: .6 })); pl.position.set(0, .405, .652); tor.add(pl);
    // backpack with rockets
    box(1.7, 1.35, .7, M.dark, 0, 1.35, -1, tor, .15); this.flames = [];
    const flame = (x, y, z, s, p) => { const m = new T.Mesh(new T.ConeGeometry(.3 * s, 1.9 * s, 16, 1, true), new T.MeshBasicMaterial({ color: '#ffb648', transparent: true, opacity: .85, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); m.rotation.x = Math.PI; m.position.set(x, y - .95 * s, z); m.visible = false; m.userData.y = y; m.userData.s = s; p.add(m); this.flames.push(m); };
    [-1, 1].forEach(s => { cyl(.33, .33, 1.5, M.trim, s * .58, 1.3, -1.45, tor); cyl(.24, .4, .4, M.steel, s * .58, .42, -1.45, tor); add(new T.SphereGeometry(.33, 20, 12), M.main, s * .58, 2.05, -1.45, tor); flame(s * .58, .25, -1.45, 1.2, tor); });
    // head
    cyl(.34, .42, .3, M.dark, 0, 2.1, 0, tor);
    const hd = this.head = piv(0, 2.2, 0, tor);
    box(1.35, .95, 1.15, M.main, 0, .5, 0, hd, .28); box(1.42, .2, 1.22, M.trim, 0, .92, 0, hd, .09); box(1.12, .52, .16, M.glass, 0, .5, .55, hd, .07); box(.62, .14, .14, M.trim, 0, .13, .57, hd, .05);
    [-1, 1].forEach(s => { cyl(.23, .23, .2, M.steel, s * .74, .5, 0, hd, 'x'); cyl(.03, .04, .7, M.steel, s * .74, .98, -.1, hd); add(new T.SphereGeometry(.075, 12, 8), M.glow, s * .74, 1.36, -.1, hd); });
    this.eyeCv = document.createElement('canvas'); this.eyeCv.width = 256; this.eyeCv.height = 112;
    this.eyeTx = new T.CanvasTexture(this.eyeCv); this.eyeTx.colorSpace = T.SRGBColorSpace;
    const eyes = new T.Mesh(new T.PlaneGeometry(1.04, .455), new T.MeshBasicMaterial({ map: this.eyeTx, transparent: true, toneMapped: false })); eyes.position.set(0, .5, .64); hd.add(eyes);
    // arms
    const arm = s => {
      const sh = piv(s * 1.72, 1.62, 0, tor); sh.rotation.order = 'ZXY';
      add(new T.SphereGeometry(.42, 24, 16), M.dark, 0, 0, 0, sh); box(1.05, .78, 1.25, M.main, s * .16, .26, 0, sh, .26); box(1.1, .14, 1.3, M.trim, s * .16, .02, 0, sh, .06);
      box(.48, .8, .52, M.steel, s * .05, -.55, 0, sh, .12);
      const el = piv(s * .05, -1, 0, sh); cyl(.32, .32, .66, M.dark, 0, 0, 0, el, 'x');
      box(.9, 1.1, 1, M.main, 0, -.66, 0, el, .2); box(.96, .2, 1.06, M.trim, 0, -1.06, 0, el, .07); box(.1, .6, .5, M.glow, s * .44, -.62, 0, el, .04);
      box(.8, .42, .74, M.dark, 0, -1.38, 0, el, .12);
      const fg = piv(0, -1.55, .08, el); for (let i = -1; i <= 1; i++) box(.23, .5, .3, M.steel, i * .27, -.2, 0, fg, .08);
      const th = piv(-s * .4, -1.35, .15, el); box(.2, .42, .26, M.steel, 0, -.12, 0, th, .07);
      return { sh, el, fg, th, s };
    };
    this.A = arm(1); this.B = arm(-1);
    // legs
    const leg = s => {
      const hip = piv(s * .68, 2.35, 0, this.body); add(new T.SphereGeometry(.34, 20, 14), M.dark, 0, 0, 0, hip); box(.66, .86, .74, M.trim, s * .04, -.5, 0, hip, .16);
      const kn = piv(s * .04, -1, 0, hip); cyl(.28, .28, .72, M.dark, 0, 0, 0, kn, 'x'); box(.5, .4, .22, M.trim, 0, 0, .34, kn, .1); box(.84, .85, .92, M.main, 0, -.52, 0, kn, .18);
      const an = piv(0, -1, 0, kn); box(.98, .36, 1.5, M.dark, 0, -.17, .18, an, .13); box(.9, .24, .56, M.main, 0, -.02, .56, an, .1);
      return { hip, kn, an };
    };
    this.LA = leg(1); this.LB = leg(-1);
    // shield
    this.dome = new T.Mesh(new T.IcosahedronGeometry(4.6, 3), new T.MeshBasicMaterial({ color: '#8fe', wireframe: true, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }));
    this.dome.position.y = 2.4; this.dome.visible = false; R.add(this.dome); this.shield = 0; this.shieldOn = false;
    this.power = 0; this.paint(0); this.label(''); this.face('off');
  }
  starGeo() { const s = new T.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? .09 : .22, a = Math.PI / 2 + i * Math.PI / 5; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } return new T.ShapeGeometry(s); }
  paint(i) { const p = PAINTS[i] || PAINTS[0]; this.mats.main.color.set(p.main); this.mats.trim.color.set(p.trim); this.mats.glow.emissive.set(p.glow); this.glowHex = p.glow; this.dome.material.color.set(p.glow); this.face(this.mood); this.label(this.name || ''); }
  label(n) {
    this.name = n; const c = this.plateCv.getContext('2d'); c.clearRect(0, 0, 512, 128);
    if (n) { let z = 92; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#23262c'; do { c.font = `900 ${z}px "Avenir Next Condensed", "Arial Narrow", sans-serif`; z -= 4; } while (c.measureText(n).width > 480 && z > 20); c.fillText(n, 256, 68); }
    this.plateTx.needsUpdate = true;
  }
  face(m) {
    this.mood = m; const c = this.eyeCv.getContext('2d'); c.clearRect(0, 0, 256, 112); if (m === 'off') { this.eyeTx.needsUpdate = true; return; }
    const col = m === 'angry' ? '#ff3b2e' : m === 'scan' ? '#ffffff' : this.glowHex; c.fillStyle = c.strokeStyle = col; c.shadowColor = col; c.shadowBlur = 16; c.lineWidth = 15; c.lineCap = 'round';
    for (const s of [-1, 1]) {
      const x = 128 + s * 54; c.beginPath();
      if (m === 'happy') { c.arc(x, 70, 26, Math.PI * 1.08, Math.PI * 1.92); c.stroke(); }
      else if (m === 'blink') { c.moveTo(x - 22, 58); c.lineTo(x + 22, 58); c.stroke(); }
      else if (m === 'angry') { c.moveTo(x - s * 30, 38 + 22); c.lineTo(x + s * 30, 36); c.lineTo(x + s * 28, 78); c.lineTo(x - s * 24, 78); c.closePath(); c.fill(); }
      else if (m === 'scan') { c.rect(x - 40, 50, 80, 12); c.fill(); }
      else { c.roundRect(x - 23, 28, 46, 58, 20); c.fill(); }
    }
    this.eyeTx.needsUpdate = true;
  }
  pose(p = {}, rate = 7) { this.loop = null; this.target = { ...REST, ...p }; this.rate = rate; }
  hands(v) { const a = new T.Vector3(), b = new T.Vector3(); this.A.fg.getWorldPosition(a); this.B.fg.getWorldPosition(b); return v.copy(a).add(b).multiplyScalar(.5); }
  update(dt) {
    this.t += dt; const t = this.t, c = this.cur; if (this.loop) { this.target = { ...REST, ...this.loop(t) }; this.rate = 14; }
    const k = 1 - Math.exp(-this.rate * dt); for (const j in c) c[j] += (this.target[j] - c[j]) * k;
    const br = this.power * Math.sin(t * 1.7), D = 1 - Math.cos(c.cr);
    this.root.rotation.y = this.baseRy + c.ry; this.root.position.y = c.y; this.body.position.y = -2 * D;
    this.torso.rotation.set(c.lean + br * .012, c.tw, 0); this.torso.position.y = 2.7 + br * .025; this.head.rotation.set(c.hx - br * .02, c.hy + this.power * Math.sin(t * .43) * .1, 0);
    const arm = (o, x, y, z, e, h) => { o.sh.rotation.set(x + br * .02, -o.s * y, o.s * z); o.el.rotation.x = e; o.fg.rotation.x = -1.75 * (1 - h); o.th.rotation.x = -1.1 * (1 - h); o.th.rotation.z = -o.s * h * .7; };
    arm(this.A, c.ax, c.ay, c.az, c.ae, c.ah); arm(this.B, c.bx, c.by, c.bz, c.be, c.bh);
    const leg = (o, l, kn) => { o.hip.rotation.x = l - c.cr; o.kn.rotation.x = kn + 2 * c.cr; o.an.rotation.x = -(l + kn + c.cr); };
    leg(this.LA, c.la, c.ka); leg(this.LB, c.lb, c.kb);
    this.flame += (this.thrust - this.flame) * Math.min(1, dt * 8);
    for (const f of this.flames) { const s = this.flame * (.85 + Math.random() * .3); f.visible = s > .03; f.scale.set(1, Math.max(s, .01), 1); f.position.y = f.userData.y - .95 * f.userData.s * s; }
    this.shield += ((this.shieldOn ? 1 : 0) - this.shield) * Math.min(1, dt * 6); this.dome.visible = this.shield > .02; this.dome.material.opacity = this.shield * (.3 + .08 * Math.sin(t * 9)); this.dome.scale.setScalar(.5 + .5 * this.shield); this.dome.rotation.y = t * .2;
    this.mats.glow.emissiveIntensity = this.power * (1.5 + .3 * br);
    if (this.mood === 'open' && Math.random() < dt / 4) { this.face('blink'); this.blinkT = .12; } else if (this.mood === 'blink' && (this.blinkT -= dt) <= 0) this.face('open');
  }
}
