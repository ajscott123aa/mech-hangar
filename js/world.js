import * as T from 'three';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';
import { Mech } from './mech.js';

const canvas = document.getElementById('scene');
const R = new T.WebGLRenderer({ canvas, antialias: true }); R.setPixelRatio(Math.min(devicePixelRatio, 2));
R.shadowMap.enabled = true; R.toneMapping = T.ACESFilmicToneMapping;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(35, 1, .1, 400);
const pm = new T.PMREMGenerator(R); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
const hemi = new T.HemisphereLight('#cfe0ff', '#5a4632', 1), key = new T.DirectionalLight('#fff0da', 2.6), rim = new T.DirectionalLight('#7fb4ff', 1.6);
key.position.set(6, 13, 10); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -10, right: 10, top: 14, bottom: -6, far: 45 }); key.shadow.bias = -.0006; key.shadow.normalBias = .03;
rim.position.set(-8, 8, -9); const siren = new T.PointLight('#ff2a1a', 0, 40, 1); siren.position.set(0, 9, 5); scene.add(hemi, key, rim, siren);
export const mech = new Mech(); scene.add(mech.root);

const tex = (w, h, draw, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...rep); } return t; };
const std = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .8, ...o });
const mesh = (g, m, x, y, z, p) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };

// ---------- hangar
const hangar = new T.Group(); scene.add(hangar); const bulbs = [];
{
  const floor = tex(1024, 1024, (c, w) => {
    c.fillStyle = '#59605f'; c.fillRect(0, 0, w, w);
    for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(${Math.random() < .5 ? '20,24,24' : '190,200,195'},${Math.random() * .06})`; const s = Math.random() * 26; c.fillRect(Math.random() * w, Math.random() * w, s, s * .5); }
    c.strokeStyle = 'rgba(15,18,18,.5)'; c.lineWidth = 3; for (let i = 0; i <= 8; i++) { c.beginPath(); c.moveTo(i * 128, 0); c.lineTo(i * 128, w); c.moveTo(0, i * 128); c.lineTo(w, i * 128); c.stroke(); }
    c.translate(512, 512); c.lineWidth = 20; for (let i = 0; i < 48; i++) { c.strokeStyle = i % 2 ? '#e2a521' : '#24272a'; c.beginPath(); c.arc(0, 0, 112, i * Math.PI / 24, (i + 1) * Math.PI / 24); c.stroke(); }
    c.strokeStyle = 'rgba(240,235,220,.6)'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 134, 0, 7); c.stroke();
  });
  const f = mesh(new T.PlaneGeometry(44, 44), std('#fff', { map: floor, roughness: .55, metalness: .1 }), 0, 0, 0, hangar); f.rotation.x = -Math.PI / 2;
  const wall = std('#46554f', { roughness: .7 }), rib = std('#33403c', { roughness: .6, metalness: .3 }), haz = std('#fff', { map: tex(256, 64, (c) => { c.fillStyle = '#e2a521'; c.fillRect(0, 0, 256, 64); c.fillStyle = '#24272a'; for (let i = -1; i < 5; i++) { c.beginPath(); c.moveTo(i * 64, 64); c.lineTo(i * 64 + 32, 64); c.lineTo(i * 64 + 96, 0); c.lineTo(i * 64 + 64, 0); c.fill(); } }, [9, 1]) });
  mesh(new T.BoxGeometry(44, 17, .6), wall, 0, 8.5, -9, hangar); [-1, 1].forEach(s => { mesh(new T.BoxGeometry(.6, 17, 40), wall, s * 15, 8.5, 6, hangar); for (let z = -6; z < 18; z += 5) mesh(new T.BoxGeometry(.7, 17, .7), rib, s * 14.5, 8.5, z, hangar); });
  for (let x = -12; x <= 12; x += 4) mesh(new T.BoxGeometry(.6, 17, .6), rib, x, 8.5, -8.5, hangar);
  mesh(new T.BoxGeometry(30, .7, .3), haz, 0, .6, -8.1, hangar);
  const door = mesh(new RoundedBoxGeometry(10, 11, .3, 2, .1), std('#5d6c66', { metalness: .3, roughness: .5 }), 0, 5.5, -8.2, hangar); for (let i = 1; i < 6; i++) mesh(new T.BoxGeometry(9.6, .1, .1), rib, 0, i * 1.8, -8, hangar);
  const sign = tex(1024, 200, (c) => { c.fillStyle = '#f2e6cf'; c.fillRect(0, 0, 1024, 200); c.strokeStyle = '#b3342a'; c.lineWidth = 12; c.strokeRect(14, 14, 996, 172); c.fillStyle = '#b3342a'; c.textAlign = 'center'; c.font = '900 92px "Avenir Next Condensed","Arial Narrow",sans-serif'; c.fillText('NORTH POLE WORKS', 512, 100); c.fillStyle = '#28313a'; c.font = '700 52px "Avenir Next Condensed","Arial Narrow",sans-serif'; c.fillText('HANGAR 25  ·  GIANT INVENTIONS', 512, 160); });
  mesh(new T.BoxGeometry(8.2, 1.6, .2), std('#fff', { map: sign }), 0, 11.9, -7.9, hangar);
  const crate = std('#8a5f3a'), present = ['#b3342a', '#2c7a4b', '#1f6fb5'];
  [[-10, 1.1, -5, 2.2], [-7.7, .8, -5.8, 1.6], [-10, 2.95, -5, 1.5], [10.5, 1.2, -5, 2.4], [8.3, .7, -5.6, 1.4]].forEach(([x, y, z, s], i) => { if (i % 2) { const c = present[(i >> 1) % 3]; mesh(new RoundedBoxGeometry(s, s, s, 2, .05), std(c), x, y, z, hangar); mesh(new T.BoxGeometry(s * 1.01, s * 1.01, s * .16), std('#f2e6cf'), x, y, z, hangar); mesh(new T.BoxGeometry(s * .16, s * 1.01, s * 1.01), std('#f2e6cf'), x, y, z, hangar); } else { mesh(new T.BoxGeometry(s, s, s), crate, x, y, z, hangar); mesh(new T.BoxGeometry(s * 1.04, s * .12, s * 1.04), std('#5d3f26'), x, y + s * .35, z, hangar); } });
  const cols = ['#ff4a3a', '#ffc43d', '#4fdc7a', '#4aa8ff', '#ff7ad0'];
  for (let i = 0; i < 44; i++) { const u = i / 43 * 2 - 1, y = 9.6 - 1.1 * Math.abs(Math.sin(u * Math.PI * 2)); const m = new T.MeshStandardMaterial({ color: '#222', emissive: cols[i % 5], emissiveIntensity: 2 }); const b = mesh(new T.SphereGeometry(.13, 10, 8), m, u * 13.8, y, -7.7, hangar); b.castShadow = false; bulbs.push(m); }
}
// ---------- north pole
const snow = new T.Group(); snow.visible = false; scene.add(snow); const scroll = [];
{
  const g = mesh(new T.PlaneGeometry(260, 260), std('#e8f1fb', { roughness: .95 }), 0, 0, -70, snow); g.rotation.x = -Math.PI / 2; g.castShadow = false;
  const path = mesh(new T.PlaneGeometry(8, 260), std('#c3d5ea', { roughness: .9 }), 0, .02, -70, snow); path.rotation.x = -Math.PI / 2; path.castShadow = false;
  const moon = new T.Mesh(new T.CircleGeometry(9, 48), new T.MeshBasicMaterial({ color: '#fff3cf', fog: false })); moon.position.set(24, 40, -130); snow.add(moon);
  const trunk = std('#5b4030'), leaf = std('#1f5a42'), white = std('#f4f9ff');
  for (let i = 0; i < 34; i++) { const t = new T.Group(), s = 1 + Math.random() * 1.6; mesh(new T.CylinderGeometry(.2, .28, .9), trunk, 0, .4, 0, t); for (let j = 0; j < 3; j++) { mesh(new T.ConeGeometry(1.5 - j * .38, 1.7, 9), leaf, 0, 1.5 + j * .95, 0, t); mesh(new T.ConeGeometry(.95 - j * .26, .95, 9), white, 0, 1.92 + j * .95, 0, t).scale.set(1.04, 1, 1.04); } t.scale.setScalar(s); t.position.set(i % 2 ? 24 + Math.random() * 14 : -7.5 - Math.random() * 20, 0, -i * 3.4 + 8); snow.add(t); scroll.push(t); }
  const cane = tex(32, 128, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 32, 128); c.fillStyle = '#d0322b'; for (let i = -1; i < 4; i++) { c.beginPath(); c.moveTo(0, i * 32 + 32); c.lineTo(32, i * 32); c.lineTo(32, i * 32 + 16); c.lineTo(0, i * 32 + 48); c.fill(); } }, [1, 2]);
  for (let i = 0; i < 20; i++) { const p = mesh(new T.CylinderGeometry(.11, .11, 1.9, 10), std('#fff', { map: cane }), (i % 2 ? 1 : -1) * 4.4, .95, -(i >> 1) * 11.5 + 8, snow); mesh(new T.SphereGeometry(.2, 10, 8), std('#ffd76a', { emissive: '#ffb82e', emissiveIntensity: 1.6 }), 0, 1.05, 0, p); scroll.push(p); }
}
const LOOP = 115; export function advance(d) { for (const o of scroll) { o.position.z += d; if (o.position.z > 14) o.position.z -= LOOP; } }
const stars = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(Array.from({ length: 700 }, () => { const a = Math.random() * 6.28, e = Math.random() * 1.4 + .08, r = 180; return [Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r]; }).flat(), 3)), new T.PointsMaterial({ color: '#fff', size: 1.1, fog: false, transparent: true, opacity: .8 })); scene.add(stars);
const flakesN = 500, fp = new Float32Array(flakesN * 3).map((_, i) => i % 3 === 1 ? Math.random() * 16 : i % 3 ? Math.random() * 44 - 32 : Math.random() * 36 - 18); const flakes = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(fp, 3)), new T.PointsMaterial({ color: '#fff', size: .11, transparent: true, opacity: .8 })); flakes.frustumCulled = false; snow.add(flakes);
export function place(where) { const s = where === 'snow'; snow.visible = s; hangar.visible = !s; scene.background = new T.Color(s ? '#16264a' : '#0f1514'); scene.fog = s ? new T.Fog('#2a4270', 35, 115) : null; mech.baseRy = s ? Math.PI : 0; hemi.color.set(s ? '#a9c4ff' : '#cfe0ff'); key.color.set(s ? '#dbe6ff' : '#fff0da'); }

// ---------- chunks
const MAX = 420, dummy = new T.Object3D(), bits = [], inst = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshStandardMaterial({ flatShading: true, roughness: .8 }), MAX); inst.frustumCulled = false; inst.castShadow = true; scene.add(inst); for (let i = 0; i < MAX; i++) inst.setColorAt(i, new T.Color('#fff'));
export function burst(p, n, { colors = ['#888'], speed = 7, size = .25, life = 1.8, up = 4, g = 16 } = {}) { for (let i = 0; i < n; i++) { if (bits.length >= MAX) bits.shift(); const d = new T.Vector3().randomDirection(); bits.push({ p: p.clone().addScaledVector(d, .5), v: d.multiplyScalar(speed * (.4 + Math.random())).add(new T.Vector3(0, up, 0)), s: size * (.4 + Math.random()), l: life * (.6 + Math.random() * .6), c: new T.Color(colors[i % colors.length]), r: Math.random() * 6, g }); } }
// ---------- props
const props = new T.Group(); scene.add(props); const falls = [];
export const V = (x, y, z) => new T.Vector3(x, y, z);
export function prop(o, x = 0, y = 0, z = 0) { o.position.set(x, y, z); o.traverse(m => { m.castShadow = m.receiveShadow = true; }); props.add(o); return o; }
export const drop = o => { props.remove(o); o.traverse(m => m.geometry?.dispose()); };
export function crate() { const g = new T.Group(), m = std('#a06c3f'), d = std('#6b4527'); mesh(new T.BoxGeometry(2.4, 2.4, 2.4), m, 0, 0, 0, g); for (const y of [-1, 0, 1]) mesh(new T.BoxGeometry(2.5, .22, 2.5), d, 0, y, 0, g); for (const x of [-1.1, 1.1]) for (const z of [-1.1, 1.1]) mesh(new T.BoxGeometry(.32, 2.5, .32), d, x, 0, z, g); return g; }
export function weight(tons) { const g = new T.Group(), dark = std('#33373d', { metalness: .7, roughness: .4 }), t = tex(256, 256, (c) => { c.fillStyle = '#33373d'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#f2e6cf'; c.textAlign = 'center'; c.font = '900 104px "Avenir Next Condensed","Arial Narrow",sans-serif'; c.fillText(tons, 128, 136); c.font = '800 58px "Avenir Next Condensed","Arial Narrow",sans-serif'; c.fillText('TONS', 128, 198); }); const bar = mesh(new T.CylinderGeometry(.13, .13, 6.4, 14), std('#c4cad0', { metalness: .9, roughness: .25 }), 0, 0, 0, g); bar.rotation.z = Math.PI / 2; for (const s of [-1, 1]) { mesh(new RoundedBoxGeometry(1.5, 2.1, 2.1, 3, .2), dark, s * 3.6, 0, 0, g); mesh(new T.PlaneGeometry(1.4, 1.4), std('#fff', { map: t }), s * 3.6, 0, 1.06, g); } return g; }
export function rock(r, icy) { const geo = new T.IcosahedronGeometry(r, 3), a = geo.attributes.position, v = new T.Vector3(), col = []; const h = (x, y, z) => Math.sin(x * 2.1 + y * 1.3) * Math.cos(z * 1.9 - y * .8) + .5 * Math.sin(x * 4.3 - z * 3.7 + y * 5); const seed = Math.random() * 20; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); const n = v.clone().divideScalar(r); v.multiplyScalar(1 + .11 * h(n.x + seed, n.y, n.z)); a.setXYZ(i, v.x, v.y, v.z); } geo.computeVertexNormals(); const nr = geo.attributes.normal, w = new T.Color('#f6fbff'), s = new T.Color(icy ? '#7fc4e8' : '#77808c'); for (let i = 0; i < a.count; i++) { const c = nr.getY(i) > .62 ? w : s; col.push(c.r, c.g, c.b); } geo.setAttribute('color', new T.Float32BufferAttribute(col, 3)); return new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: icy ? .25 : .9, metalness: icy ? .1 : 0 })); }
export function ball(r = .5) { return new T.Mesh(new T.SphereGeometry(r, 16, 12), std('#f4faff')); }
export function sleigh() {
  const g = new T.Group(), red = std('#c22f28', { emissive: '#5a0f0b' }), gold = std('#ffcf5a', { emissive: '#8a5a00', metalness: .6, roughness: .3 }), br = std('#7a5234', { emissive: '#2a1808' }), wh = std('#fff', { emissive: '#555' }), skin = std('#f0c3a0', { emissive: '#4a3020' });
  mesh(new RoundedBoxGeometry(2.6, 1, 1.5, 3, .3), red, 0, 0, 0, g); mesh(new RoundedBoxGeometry(.4, 1.5, 1.5, 3, .18), red, 1.1, .5, 0, g); for (const z of [-.6, .6]) mesh(new T.BoxGeometry(3.4, .1, .1), gold, -.1, -.8, z, g);
  mesh(new T.SphereGeometry(.62, 16, 12), red, .1, .85, 0, g); mesh(new T.SphereGeometry(.36, 16, 12), skin, 0, 1.65, 0, g); mesh(new T.SphereGeometry(.34, 16, 12), wh, -.14, 1.48, 0, g); const hat = mesh(new T.ConeGeometry(.34, .8, 14), red, .1, 2.15, 0, g); hat.rotation.z = -.35; mesh(new T.SphereGeometry(.13, 10, 8), wh, .25, 2.55, 0, g); mesh(new T.SphereGeometry(.7, 12, 10), br, 1.5, 1, 0, g);
  for (let i = 0; i < 4; i++) { const d = new T.Group(); mesh(new RoundedBoxGeometry(1.1, .5, .42, 2, .15), br, 0, 0, 0, d); mesh(new RoundedBoxGeometry(.5, .36, .32, 2, .1), br, -.75, .5, 0, d); mesh(new T.BoxGeometry(.2, .55, .2), br, -.5, .28, 0, d); for (const z of [-.12, .12]) { mesh(new T.BoxGeometry(.05, .5, .05), gold, -.62, .85, z, d); mesh(new T.BoxGeometry(.3, .05, .05), gold, -.72, .95, z, d); } for (const x of [-.4, .4]) for (const z of [-.14, .14]) { const l = mesh(new T.BoxGeometry(.11, .6, .11), br, x, -.45, z, d); l.rotation.z = x > 0 ? .6 : -.6; } if (i === 3) mesh(new T.SphereGeometry(.12, 10, 8), new T.MeshBasicMaterial({ color: '#ff3020' }), -1.02, .48, 0, d); d.position.set(-2.6 - i * 1.7, .1 + i * .1, 0); g.add(d); }
  g.scale.setScalar(1.5); return g;
}

// ---------- camera
const C = { parcel: [0, 1.9, 14.5, 0, 2.7, 0], hangar: [0, 4.6, 16.5, 0, 2.35, 0], wide: [3.5, 5.5, 22, 0, 4.5, 0], side: [9.5, 4, 12.5, 0, 2.9, 1.4], close: [1.6, 4.9, 8.6, 0, 4, 0], dark: [2.4, 1.8, 13.5, 2.6, 3.3, 0], panel: [2.4, 4.4, 14.5, 2.9, 2.9, 0], mission: [11.5, 7.6, 12.6, -.6, 3.9, -3.6], sky: [0, 4, 17, 1, 11.5, -20] };
const P = V(2.4, 1.8, 13.5), L = V(2.6, 3.3, 0); let shot = 'dark', camRate = 2.2, shakeAmt = 0;
export const shoot = (n, r = 2.2) => { shot = n; camRate = r; };
export const shake = a => { shakeAmt = Math.max(shakeAmt, a); };
function camera(dt) {
  let [x, y, z, lx, ly, lz] = C[shot]; const asp = cam.aspect;
  if (asp < 1) { if (shot === 'panel' || shot === 'dark') { x = 0; lx = 0; ly = .2; y = 4; } else if (shot === 'hangar') ly = 1.7; const f = shot === 'mission' || shot === 'sky' ? 1.15 : Math.min(1.75, 1.12 / asp + .12); x = lx + (x - lx) * f; z = lz + (z - lz) * f; }
  const k = 1 - Math.exp(-camRate * dt), up = shot === 'sky' ? 0 : mech.cur.y; P.lerp(V(x, y + up * .75, z), k); L.lerp(V(lx, ly + up, lz), k);
  cam.position.copy(P); if (shakeAmt > .002) { const s = shakeAmt; cam.position.add(V((Math.random() - .5) * s, (Math.random() - .5) * s, 0)); shakeAmt *= Math.exp(-5 * dt); } cam.lookAt(L);
}
function size() { const w = innerWidth, h = innerHeight; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); } addEventListener('resize', size); size();

// ---------- clock: waits belong to the current screen and vanish when it changes
let now = 0, waits = [], ticks = []; let power = 0, powerT = 0; export const setPower = (v, snap) => { powerT = v; if (snap) power = v; };
export const wait = s => new Promise(r => waits.push([now + s, r]));
export const each = (s, fn) => { const t0 = now; ticks.push(() => { const u = Math.min(1, (now - t0) / s); fn(u); return u < 1; }); return wait(s); };
export const forever = fn => ticks.push(dt => { fn(dt); return true; });
export let alarm = false; export const setAlarm = v => { alarm = v; };
export let beacon = false; export const setBeacon = v => { beacon = v; };
export let party = false; export const setParty = v => { party = v; };
export function reset() { waits = []; ticks = []; [...props.children].forEach(drop); mech.thrust = 0; mech.shieldOn = false; mech.pose(); alarm = party = beacon = false; }
const ray = new T.Raycaster(); export function hitMech(x, y) { ray.setFromCamera({ x: x / innerWidth * 2 - 1, y: 1 - y / innerHeight * 2 }, cam); return ray.intersectObject(mech.body, true).length > 0; }
let last = performance.now();
export function step(dt) {
  now += dt; const due = waits.filter(w => w[0] <= now); if (due.length) { waits = waits.filter(w => w[0] > now); due.forEach(w => w[1]()); }
  const cur = ticks; ticks = []; const keep = cur.filter(f => f(dt)); ticks = keep.concat(ticks);
  power += (powerT - power) * Math.min(1, dt * 1.8); mech.power = power; mech.update(dt);
  const dim = snow.visible ? 1 : .1 + .9 * power; hemi.intensity = .55 * dim; key.intensity = 2.1 * dim * (alarm ? .35 : 1); rim.intensity = (snow.visible ? 2.2 : 1.6) * (.35 + .65 * power); scene.environmentIntensity = .38 * dim; R.toneMappingExposure = .82;
  siren.color.set(party ? `hsl(${(now * 220) % 360},100%,55%)` : beacon ? '#ffa52e' : '#ff2a1a'); siren.intensity = alarm ? 90 * (.5 + .5 * Math.sin(now * 11)) : party ? 60 : beacon ? 46 * Math.max(0, Math.sin(now * 2.6)) ** 2 : 0;
  bulbs.forEach((m, i) => { m.emissiveIntensity = (.25 + 2 * power) * (party ? ((i + Math.floor(now * 8)) % 3 ? .2 : 2) : .75 + .25 * Math.sin(now * 2 + i * 1.7)); });
  if (mech.flame > .2 && Math.random() < .8) burst(V((Math.random() - .5) * 1.4, mech.cur.y + 1.4, mech.baseRy ? 1.5 : -1.5), 2, { colors: ['#ffb648', '#ff7a2e', '#cfcfcf'], speed: 1.6, size: .16, life: .7, up: -7, g: 2 });
  if (snow.visible) { for (let i = 0; i < flakesN; i++) { fp[i * 3 + 1] -= dt * (1.4 + (i % 5) * .3); fp[i * 3] += Math.sin(now + i) * dt * .3; if (fp[i * 3 + 1] < 0) fp[i * 3 + 1] = 16; } flakes.geometry.attributes.position.needsUpdate = true; }
  let n = 0; for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.l -= dt; if (b.l <= 0) { bits.splice(i, 1); continue; } b.v.y -= b.g * dt; b.p.addScaledVector(b.v, dt); if (b.p.y < b.s * .6 && b.v.y < 0) { b.p.y = b.s * .6; b.v.y *= -.35; b.v.x *= .7; b.v.z *= .7; } }
  for (const b of bits) { dummy.position.copy(b.p); dummy.rotation.set(b.r + b.l * 3, b.r, 0); dummy.scale.setScalar(b.s * Math.min(1, b.l * 3)); dummy.updateMatrix(); inst.setMatrixAt(n, dummy.matrix); inst.setColorAt(n++, b.c); } inst.count = n; inst.instanceMatrix.needsUpdate = true; inst.instanceColor.needsUpdate = true;
  camera(dt); R.render(scene, cam);
}
export function start() { place('hangar'); R.setAnimationLoop(() => { const t = performance.now(), dt = Math.min(.05, (t - last) / 1000); last = t; step(dt); }); }
