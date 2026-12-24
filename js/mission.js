import * as W from './world.js';
import { sfx } from './audio.js';
const { mech, V, wait } = W, STONE = ['#77808c', '#9aa3ae', '#f6fbff', '#5c6470'], ICE = ['#7fc4e8', '#f6fbff', '#a9def5'];
export let input = {};
// say(text), hint(text), meter(0..1 or null), prog(i,n)
export async function run({ say, hint, meter, prog, name, pilot }) {
  const kinds = ['smash', 'throw', 'smash', 'storm', 'throw', 'smash', 'throw', 'final'];
  const tap = () => new Promise(r => { input = { tap: r }; }), swipe = () => new Promise(r => { input = { up: r }; });
  let walking = false, foot = 0; const walk = on => { walking = on; if (on) mech.loop = t => { const s = Math.sin(t * 5.2); return { la: -s * .55, lb: s * .55, ka: Math.max(0, Math.cos(t * 5.2)) * .7, kb: Math.max(0, -Math.cos(t * 5.2)) * .7, ax: s * .5, bx: -s * .5, ae: -.6, be: -.6, tw: s * .08, y: Math.abs(Math.cos(t * 5.2)) * .12 }; }; else mech.pose({}, 9); };
  W.forever(dt => { if (!walking) return; W.advance(dt * 8); const f = Math.floor(mech.t * 5.2 / Math.PI + .5); if (f !== foot) { foot = f; sfx.step(); W.shake(.07); } });
  const approach = async (o, y, stop) => { W.prop(o, 0, y, -46); walk(true); const d = 46 - stop; await W.each(d / 8, u => { o.position.z = -46 + d * u; }); walk(false); await wait(.25); };
  prog(0, kinds.length); say(`${pilot}, boulders have blocked Santa's sleigh runway. Let's clear it!`); walk(true); await wait(4.5);
  let arm = 0; const seen = {};
  const punch = async (o, big) => { arm ^= 1; const k = arm ? 'a' : 'b', s = arm ? 1 : -1; mech.pose({ [k + 'x']: .7, [k + 'e']: -1.9, tw: -s * .45, cr: .2 }, 26); await wait(.12); sfx.whoosh(); mech.pose({ [k + 'x']: -1.55, [k + 'e']: -.05, [k + 'z']: -.12, tw: s * .5, lean: .15, la: arm ? .3 : -.3, lb: arm ? -.3 : .3 }, 34); await wait(.1); W.shake(big ? .6 : .4); W.burst(V(0, 3.4, -4), big ? 22 : 14, { colors: STONE, speed: 7, size: .28 }); };
  for (let i = 0; i < kinds.length; i++) {
    const k = kinds[i], first = !seen[k]; seen[k] = 1;
    if (k === 'smash' || k === 'final') {
      const big = k === 'final', r = big ? 4 : 2.3, need = big ? 12 : 3, o = W.rock(r); await approach(o, r * .8, r + 2.6);
      if (big) say('That is the biggest one yet. I need all your power, pilot!'); else if (first) say('Tap to punch!');
      hint(big ? 'TAP TAP TAP! Fill the power bar' : 'TAP to smash it'); if (big) meter(0);
      for (let h = 0; h < need; h++) { await tap(); input = {}; await punch(o, big); sfx.thud(); o.scale.setScalar(1 - .28 * (h + 1) / need); o.rotation.y += .3; if (big) meter((h + 1) / need); await wait(.05); }
      hint(''); if (big) { meter(null); say('Full power. ROCKET PUNCH!'); mech.pose({ bx: .9, be: -2.1, tw: .6, cr: .5, lean: .1 }, 7); mech.thrust = 1; sfx.power(); W.shoot('mission', 1); await wait(1.7); sfx.rocket(1); mech.pose({ bx: -1.6, be: 0, bz: -.15, tw: -.6, lean: .25, y: .8 }, 30); await wait(.12); }
      sfx.smash(); W.shake(big ? 2 : .9); W.burst(o.position, big ? 150 : 60, { colors: STONE, speed: big ? 15 : 10, size: big ? .55 : .42, up: 6, life: 2.4 }); W.drop(o); await wait(big ? .7 : .3); mech.thrust = 0; mech.pose(); await wait(.7);
    } else if (k === 'throw') {
      const o = W.rock(2, true); await approach(o, 1.7, 3.7); if (first) say('Frozen solid. Swipe up and I will lift it!'); hint('SWIPE UP to lift'); await swipe(); input = {}; hint('');
      sfx.servo(); mech.pose({ cr: .85, lean: .5, ax: -1.05, bx: -1.05, ae: -.15, be: -.15, az: -.05, bz: -.05 }, 8); await wait(.6);
      const z0 = o.position.z; mech.pose({ ax: -2.95, bx: -2.95, ae: -.15, be: -.15, az: .05, bz: .05, ah: 1, bh: 1, cr: .12 }, 4); await W.each(1.2, u => { const e = u * u * (3 - 2 * u); o.position.set(0, 1.7 + 7.3 * e, z0 * (1 - e)); }); sfx.clank(); W.shake(.2);
      hint('SWIPE UP again to throw!'); await swipe(); input = {}; hint(''); sfx.whoosh(); mech.pose({ ax: -1.3, bx: -1.3, lean: .45, cr: .3, ah: 1, bh: 1 }, 20); const w = V(0, 9, 0);
      W.each(1.6, u => { o.position.set(w.x + 26 * u, w.y + 42 * u - 8 * u * u, -105 * u); o.rotation.x += .2; o.scale.setScalar(1 - .8 * u); }).then(() => { W.burst(o.position, 24, { colors: ['#fff3cf', '#ffcf5a'], speed: 9, size: .7, up: 0, g: 0, life: 1 }); sfx.bells(2); W.drop(o); }); await wait(1); mech.pose(); if (first) say('Into the stars it goes!'); await wait(1);
    } else {
      walk(true); await wait(2.5); walk(false); say('Snowball storm! Hold your finger down for my shield!'); hint('PRESS AND HOLD for the shield'); meter(0); let held = false, got = 0; input = { down: () => { held = true; sfx.zap(); }, release: () => { held = false; } }; let next = 0, bonk = 0;
      await new Promise(done => { let fin = false; W.forever(dt => { if (fin) return; mech.shieldOn = held; if (held) { got += dt; meter(Math.min(1, got / 6)); } if ((next -= dt) < 0) { next = .28; const b = W.prop(W.ball(.35 + Math.random() * .3)), a = V((Math.random() - .5) * 26, 5 + Math.random() * 8, -42), up = held; W.each(1, u => { b.position.lerpVectors(a, V(a.x * .1, 2.6 + (a.y - 8) * .2, held ? -4.6 : -1.2), u); }).then(() => { W.burst(b.position, 7, { colors: ['#f6fbff'], speed: 5, size: .2, life: .8 }); sfx.step(); W.drop(b); if (!held && !up && ++bonk === 3) say('Hee hee. That tickles. Hold to shield!'); }); } if (got >= 6) { fin = true; done(); } }); });
      input = {}; mech.shieldOn = false; meter(null); hint(''); say('Shield held. Nice work, pilot.'); await wait(1.6);
    }
    prog(i + 1, kinds.length);
  }
  say('The runway is clear. Look up!'); mech.baseRy = Math.PI; W.shoot('sky', 1.4); mech.pose({ bx: -2.7, be: -.5, bh: 1, hx: -.5 }, 5); sfx.bells(24); await wait(.8);
  const s = W.prop(W.sleigh(), 40, 6, -34); s.rotation.y = 0;
  await W.each(8, u => { s.position.set(34 - 76 * u, 7 + 14 * Math.sin(u * Math.PI * .75), -34); s.rotation.z = -Math.cos(u * Math.PI * .75) * .3; mech.target.bz = .3 + .35 * Math.sin(u * 40); if (Math.random() < .7) W.burst(V(s.position.x + 3, s.position.y - .5, -34), 2, { colors: ['#ffcf5a', '#fff3cf'], speed: 1.5, size: .22, up: -1, g: 2, life: 1.5 }); });
  W.drop(s);
}
