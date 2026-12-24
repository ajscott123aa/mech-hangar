// Shared by missions, the boss battle and the runner: touch input, the fighting stance and one good punch.
import * as W from './stage.js'; import { sfx } from './audio.js';
const { mech, V, wait } = W;
export const input = {}; // tap(), up(), side(-1|1), move(x, y, dx, dy), end()
export const clear = () => { for (const k in input) delete input[k]; };
export const ask = k => new Promise(r => { clear(); input[k] = v => { clear(); r(v); }; });
export const until = (f, T = 1e9) => new Promise(r => { let t = 0, done = false; W.forever(dt => { if (done) return; t += dt; const v = f(); if (v || t > T) { done = true; r(!!v); } }); });
export const G = { ax: -.75, ae: -1.75, az: .12, ay: .25, bx: -.75, be: -1.75, bz: .12, by: .25, cr: .25, lean: .1, st: .18 };
export const calm = () => { mech.auraT = mech.level >= 5 ? .35 : 0; };
export const STONE = ['#8d93a8', '#6a7088', '#f3f7ff'], ICE = ['#7fd6f7', '#e9fbff', '#55b8ea'], SNOW = ['#ffffff', '#dfe9ff', '#b9cdf2'], FIRE = ['#a4552f', '#ff9a3a', '#ffd23e'];
let arm = 1;
export async function strike(bits, big) {
  arm *= -1; const s = arm, a = s > 0 ? 'a' : 'b'; mech.face('fierce'); mech.pose({ ...G, [a + 'x']: .75, [a + 'e']: -2.1, tw: -s * .55, lean: 0 }, 40); await wait(.05); sfx.whoosh();
  mech.pose({ ...G, [a + 'x']: -1.5, [a + 'e']: -.04, [a + 'z']: -.2, tw: s * .75, lean: .28, la: s > 0 ? -.5 : .4, lb: s > 0 ? .4 : -.5 }, 70); (s > 0 ? mech.A : mech.B).fa.scale.set(1.25, 1.5, 1.25); W.lines(.5); await wait(.05);
  const o = mech.root.position, p = V(o.x - s * .3, 4.1, o.z - 2.9); W.star(p, big ? 2.4 : 1.8); W.shock(p, '#fff', 4); W.hitstop(.035); W.shake(big ? .6 : .4); W.burst(p, 10, bits, 9, .28, V(.5, .3, -.6)); sfx.crunch(); return p;
}
export const dash = async (x, z, s = .2) => { const o = mech.root.position, x0 = o.x, z0 = o.z; await W.each(s, u => { const e = 1 - (1 - u) ** 2; o.x = x0 + (x - x0) * e; o.z = z0 + (z - z0) * e; }); };
