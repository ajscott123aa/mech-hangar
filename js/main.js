import { S, save, seal, erase } from './store.js';
import * as A from './audio.js';
import * as W from './world.js';
import * as F from './face.js';
import * as M from './mission.js';
import { PAINTS } from './mech.js';
const { mech, wait, V } = W, { sfx } = A, $ = id => document.getElementById(id), rnd = a => a[Math.floor(Math.random() * a.length)];
const me = () => S.name || 'Pilot', bot = () => S.mech || 'Your mech', sleep = ms => new Promise(r => setTimeout(r, ms));
let state = '', epoch = 0, busy = false, trust = 0, capT;

function say(text, quiet) { const c = $('caption'); c.textContent = text; c.classList.add('on'); clearTimeout(capT); capT = setTimeout(() => c.classList.remove('on'), 2200 + text.length * 65); if (!quiet) A.speak(text); }
function unsay() { $('caption').classList.remove('on'); A.hush(); }
const title = (t, s = '') => { $('ptitle').textContent = t; $('psub').textContent = s; };
const show = (...ids) => document.querySelectorAll('[data-part]').forEach(e => { e.hidden = !ids.includes(e.dataset.part); });
function btns(list) { const b = $('acts'); b.replaceChildren(...list.map(([label, fn, cls = '']) => { const e = document.createElement('button'); e.className = 'btn ' + cls; e.textContent = label; e.onclick = () => { sfx.click(); fn(); }; return e; })); }
function go(s, arg) { epoch++; state = s; busy = false; clearTimeout(offT); document.body.dataset.s = s; document.body.classList.remove('siren', 'parcel'); A.music(false); W.reset(); M.input && Object.keys(M.input).forEach(k => delete M.input[k]); W.place(s === 'mission' ? 'snow' : 'hangar'); box(); title(''); btns([]); $('hint').textContent = ''; $('meter').hidden = true; screens[s](arg); }

// ---- keypad
let typed = '', onCode;
function keypad(fn) { typed = ''; onCode = fn; dots(); }
const dots = () => { $('dots').replaceChildren(...[0, 1, 2, 3].map(i => { const d = document.createElement('i'); if (i < typed.length) d.className = 'on'; return d; })); };
for (const k of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫']) { const b = document.createElement('button'); b.textContent = k; if (!k) b.style.visibility = 'hidden'; if (k === '⌫') b.ariaLabel = 'Delete'; b.onclick = () => { sfx.click(); if (k === '⌫') typed = typed.slice(0, -1); else if (typed.length < 4) typed += k; dots(); if (typed.length === 4) { const t = typed; setTimeout(() => { typed = ''; dots(); onCode?.(t); }, 220); } }; $('keys').append(b); }
const wrong = () => { sfx.no(); $('dots').classList.remove('shake'); void $('dots').offsetWidth; $('dots').classList.add('shake'); };

// ---- camera overlay
function box(faces = []) { const c = $('hud'), g = c.getContext('2d'); c.width = 480; c.height = 360; g.lineWidth = 6; g.lineCap = 'round'; for (const f of faces) { const col = f.col || (f.who === 'pilot' ? '#8dff9a' : f.who === 'stranger' ? '#ff4b3b' : '#ffd15c'), v = F.video, va = v.videoWidth / v.videoHeight, ca = 4 / 3; let sx = 480, sy = 360, ox = 0, oy = 0; if (va > ca) { sx = 360 * va; ox = (480 - sx) / 2; } else { sy = 480 / va; oy = (360 - sy) / 2; } const x = f.x * sx + ox, y = f.y * sy + oy, w = f.w * sx, h = f.h * sy, l = w * .25; g.strokeStyle = col; for (const [a, b, p, q] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) { g.beginPath(); g.moveTo(a + p * l, b); g.lineTo(a, b); g.lineTo(a, b + q * l); g.stroke(); } } }
async function camOn(ep) { await F.load(); if (ep !== epoch) return false; await F.open(); return ep === epoch; }
let offT; const camOff = () => { offT = setTimeout(F.close, 400); };

const screens = {
  // ---- a grown-up does this once
  setup() {
    W.setPower(0, 1); W.shoot('dark', 9); mech.face('off'); show('setup', 'acts'); title('Grown-up setup', 'Do this once. It all stays on this iPad.');
    btns([['Save and seal', () => { const n = $('inName').value.trim(), c = $('inCode').value.trim(); if (!n || !/^\d{4}$/.test(c)) { $('psub').textContent = 'Enter a first name and a 4-digit code.'; return; } S.name = n.slice(0, 14); S.code = c; save(); navigator.storage?.persist?.(); go('sealed'); }, 'main']]);
  },
  // ---- Christmas morning starts here
  sealed() {
    // Asleep: a blinking beacon until the first touch, which is also what lets iPadOS play sound.
    W.setPower(0, 1); W.shoot('parcel', 9); W.setBeacon(true); document.body.classList.add('parcel'); $('parcelFor').textContent = `For pilot ${me()}`;
    $('parcel').onclick = async () => { $('parcel').onclick = null; A.unlock(); document.body.classList.add('opening'); sfx.rumble(); sfx.bells(16); W.forever(() => { if (document.body.classList.contains('opening')) W.shake(.07); }); await wait(1.3); mech.face('blink'); await wait(.35); mech.face('off'); await wait(.5); mech.face('blink'); await wait(.5); mech.face('off'); await wait(.7); document.body.classList.remove('opening', 'parcel'); W.shoot('dark', 2.5); sfx.clank(); };
    mech.paint(0); mech.label(''); show('keys'); title('Top secret delivery', 'Enter the pilot code from your letter.'); F.load().catch(() => {});
    keypad(c => { if (c === S.code) go('wake'); else { wrong(); $('psub').textContent = 'That code does not match. Check your letter.'; } });
  },
  async wake() {
    show(); unsay(); W.shoot('dark', 1); sfx.yes(); await wait(.7); sfx.power(); W.setPower(1); await wait(2.2); sfx.clank(); mech.face('scan'); W.shoot('close', 1.2); mech.pose({ hy: .5 }, 3); await wait(1); mech.pose({ hy: -.5 }, 3); await wait(1.1); mech.pose({ hx: .12 }, 4); mech.face('open'); await wait(.5);
    say('Systems online. Hello down there!'); await wait(3.4); mech.face('happy'); say(`The elves built me for one pilot. Are you ${me()}?`); await wait(4.2); mech.face('open'); say('Let me learn your face. Then I will obey only you.'); await wait(3.6); go('enroll');
  },
  async enroll(redo) {
    const ep = epoch; W.shoot('panel'); W.setPower(1); show('cam', 'acts'); title('Learn my pilot', 'Only the pilot should be in the picture.'); mech.face('scan'); mech.pose({ hy: .25, hx: .1 }); $('bar').style.width = 0;
    const codeOnly = () => { S.face = null; save(); redo ? go('hangar') : go('build'); };
    const begin = async () => {
      show('cam', 'acts'); btns([]); $('camMsg').textContent = 'Warming up my eyes…';
      try { if (!await camOn(ep)) return; } catch (e) { if (ep !== epoch) return; show('acts'); $('camMsg').textContent = ''; title('I can’t see', 'Ask a grown-up to allow the camera, then try again.'); btns([['Try again', begin, 'main'], ['Use the code only', codeOnly]]); return; }
      const steps = ['Look straight at me', 'Turn your head a little left', 'Now a little right', 'Chin up a tiny bit', 'Biggest smile!'], got = []; let miss = 0;
      for (let i = 0; i < steps.length; i++) {
        $('camMsg').textContent = steps[i]; say(steps[i]); await sleep(1100);
        for (let n = 0; n < 4;) {
          let f; try { f = await F.look(); } catch { f = []; } if (ep !== epoch) return; const a = f[0]; let note = '';
          if (!a) note = 'I can’t see a face yet'; else if (f.length > 1 && f[1].w > a.w * .5) note = 'One pilot at a time, please'; else if (a.w < .17) note = 'Come a little closer'; else if (got.length > 3 && !got.slice(0, 4).some(g => F.same(g, a.d))) note = 'Keep the same pilot in view';
          box(a ? [{ ...a, col: note ? '#ffd15c' : '#8dff9a' }] : []);
          if (note) { if (++miss > 5) $('camMsg').textContent = note; } else { miss = 0; got.push(a.d); n++; sfx.scan(); $('camMsg').textContent = steps[i]; $('bar').style.width = got.length / 20 * 100 + '%'; }
          await sleep(160); if (ep !== epoch) return;
        }
      }
      S.face = got; save(); box(); camOff(); sfx.yes(); mech.face('happy'); say(`Pilot locked in. I will never forget you, ${me()}.`); title('Pilot locked in', me()); $('camMsg').textContent = ''; show(); await wait(3.6); redo ? enter() : go('build');
    };
    btns([['Start face scan', begin, 'main']]);
  },
  build() {
    W.shoot('panel'); W.setPower(1); show('build', 'acts'); mech.face('open'); title('Make me yours', 'Pick my name and my paint.'); say('What will you call me?'); let n = S.mech || 'TITAN';
    const set = v => { n = v.toUpperCase().slice(0, 12); mech.label(n); $('inMech').value = n; [...$('names').children].forEach(b => b.classList.toggle('sel', b.textContent === n)); };
    $('names').replaceChildren(...['TITAN', 'BOLT', 'COMET', 'TANK', 'ROCKO', 'BLITZEN'].map(t => { const b = document.createElement('button'); b.className = 'chip'; b.textContent = t; b.onclick = () => { sfx.click(); set(t); }; return b; }));
    $('inMech').oninput = e => { n = e.target.value.toUpperCase(); mech.label(n); };
    $('paints').replaceChildren(...PAINTS.map((p, i) => { const b = document.createElement('button'); b.className = 'swatch'; b.ariaLabel = p.name; b.style.background = `linear-gradient(135deg, ${p.main} 60%, ${p.trim} 60%)`; b.classList.toggle('sel', S.paint === i); b.onclick = () => { S.paint = i; mech.paint(i); sfx.servo(); [...$('paints').children].forEach((x, j) => x.classList.toggle('sel', j === i)); }; return b; }));
    set(n); btns([['Launch!', () => { S.mech = n.trim() || 'TITAN'; save(); $('inMech').blur(); enter(true); }, 'main']]);
  },
  // ---- the lock
  lock(auto) {
    const ep = epoch; W.shoot('panel'); W.setPower(.55); mech.paint(S.paint); mech.label(S.mech); mech.face('scan'); mech.pose({ hx: .1 }); $('bar').style.width = 0; show(S.face ? 'cam' : '', 'acts'); title(`${bot()} is on guard`, S.face ? 'I obey only my pilot.' : 'Enter the pilot code to wake me.');
    const code = () => go('code');
    const scan = async () => {
      show('cam', 'acts'); btns([['Use pilot code', code]]); $('camMsg').textContent = 'Scanning…';
      try { if (!await camOn(ep)) return; } catch { if (ep !== epoch) return; show('acts'); $('camMsg').textContent = ''; title('I can’t see', 'Allow the camera, or use the pilot code.'); btns([['Try again', scan, 'main'], ['Use pilot code', code]]); return; }
      let yes = 0, no = 0, t = Date.now(), seen = 0;
      while (ep === epoch) {
        let f; try { f = await F.look(); } catch { f = []; } if (ep !== epoch) return; const a = f[0]; box(a ? [a] : []);
        if (!a) { yes = no = 0; $('camMsg').textContent = 'Look into my eyes'; $('bar').style.width = 0; t = Date.now(); } else { if (!seen++) sfx.scan(); if (a.who === 'pilot') { yes++; no = 0; } else if (a.who === 'stranger') { no++; yes = 0; } $('camMsg').textContent = 'Checking…'; $('bar').style.width = Math.max(yes / 3, no / 6) * 100 + '%'; sfx.scan(); if (yes >= 3) { granted(); return; } if (no >= 6 || Date.now() - t > 9000) { go('denied'); return; } }
        await sleep(140);
      }
    };
    S.face ? (auto ? scan() : btns([['Scan my face', scan, 'main'], ['Use pilot code', code]])) : btns([['Enter pilot code', code, 'main']]);
  },
  code() { unsay(); W.shoot('panel'); mech.face('scan'); show('keys', 'acts'); title('Pilot code', 'Four secret numbers.'); keypad(c => { if (c === S.code) { trust = Date.now() + 10 * 60e3; granted(true); } else { wrong(); $('psub').textContent = rnd(['Wrong. I am not impressed.', 'Nope. Nice try, stranger.', 'That is not my pilot’s code.']); } }); btns([['Back', () => go('lock')]]); },
  async denied() {
    camOff(); S.refused++; save(); W.shoot('panel'); W.setPower(.8); show('acts'); title('Access denied', `Strangers refused so far: ${S.refused}`); mech.face('angry'); sfx.no(); document.body.classList.add('siren'); setTimeout(() => document.body.classList.remove('siren'), 900);
    const crossed = { ax: -1.1, bx: -.65, ay: 1.3, by: 1.3, ae: -.45, be: -.9, az: .08, bz: .08 }; mech.pose(crossed, 7); say(rnd([`Access denied. You are not ${me()}.`, `I do not know you. I obey only ${me()}.`, `Stop right there. Only ${me()} commands me.`]));
    const no = lines => () => { mech.face('angry'); say(rnd(lines)); mech.loop = null; let i = 0; const shake = async () => { while (i++ < 5) { mech.pose({ ...crossed, hy: i % 2 ? .45 : -.45 }, 14); await wait(.16); } mech.pose(crossed); }; shake(); };
    btns([['“Punch something!”', no(['No.', 'I only punch for my pilot.', 'I could. I will not.'])], ['“Do a dance!”', no(['I do not dance for strangers.', 'My dance moves are classified.', 'Absolutely not.'])], ['“Pretty please?”', no(['Very polite. Still no.', `Ask ${me()}. Nicely.`, 'Good manners. Wrong face.'])], ['Scan again', () => go('lock', 1), 'main'], ['Use pilot code', () => go('code')]]);
  },
  async hangar(first) {
    const ep = epoch; W.setPower(1); W.shoot('hangar'); show(); mech.paint(S.paint); mech.label(S.mech); mech.face('open'); stat();
    if (first) { busy = true; mech.pose({ bx: -2.6, be: -.9, bh: 1, bz: .3 }, 6); mech.face('happy'); say(`I am ${S.mech}. I am very strong, and I obey only you, ${me()}. Give me a command!`); await wait(3); mech.pose(); mech.face('open'); busy = false; }
    if (ep === epoch) watch(ep);
  },
  // ---- watch the room
  async guard() {
    const ep = epoch; W.shoot('hangar'); W.setPower(.75); show(); stat(); $('hudTitle').textContent = 'Guard mode'; const stance = { az: .5, bz: .5, ae: -1.3, be: -1.3, ay: .9, by: .9 }; mech.pose(stance); say('Guard mode. Put me down and leave the room. I will watch.');
    try { if (!await camOn(ep)) return; } catch { if (ep !== epoch) return; say('I need the camera to stand guard.'); await wait(3); go('hangar'); return; }
    for (let i = 8; i > 0; i--) { $('hint').textContent = `Guarding in ${i}`; sfx.click(); await wait(1); } $('hint').textContent = 'On watch'; mech.face('scan'); let bad = 0, ok = 0, cool = 0, caught = 0;
    mech.loop = t => ({ ...stance, hy: Math.sin(t * .8) * .7, tw: Math.sin(t * .8) * .15 });
    while (ep === epoch) {
      let f; try { f = await F.look(true); } catch { f = []; } if (ep !== epoch) return; box(f); const st = f.some(a => a.who === 'stranger'), pi = f.some(a => a.who === 'pilot'); bad = st ? bad + 1 : 0; ok = pi && !st ? ok + 1 : 0;
      if (bad >= 3 && Date.now() > cool) { cool = Date.now() + 7000; bad = 0; caught++; S.refused++; save(); W.setAlarm(true); document.body.classList.add('siren'); mech.face('angry'); mech.pose({ bx: -1.5, be: -.05, bh: 0, lean: .15 }, 14); sfx.alarm(); $('hint').textContent = `INTRUDER! Caught: ${caught}`; say(rnd([`Intruder! This room belongs to ${me()}!`, `Halt! You are not ${me()}!`, 'I see you! Step away from the mech!'])); await wait(4); W.setAlarm(false); document.body.classList.remove('siren'); mech.face('scan'); mech.loop = t => ({ ...stance, hy: Math.sin(t * .8) * .7 }); $('hint').textContent = `On watch. Caught: ${caught}`; }
      else if (ok >= 3 && Date.now() > cool) { cool = Date.now() + 15000; ok = 0; mech.face('happy'); say(rnd([`Welcome back, ${me()}. All clear.`, `Hello, pilot. I caught ${caught} ${caught === 1 ? 'intruder' : 'intruders'}.`])); await wait(3); mech.face('scan'); }
      await sleep(250);
    }
  },
  async mission() {
    W.setPower(1, 1); W.shoot('mission', 5); show(); mech.face('open'); stat(); $('hudTitle').textContent = 'Clear the runway'; F.close(); const met = v => { $('meter').hidden = v === null; $('meter').firstElementChild.style.width = (v || 0) * 100 + '%'; };
    await M.run({ say, hint: t => { $('hint').textContent = t; }, meter: met, prog: (i, n) => { $('hudStat').textContent = `${i} of ${n} cleared`; }, pilot: me(), name: S.mech });
    S.missions++; S.tons += 50; save(); sfx.yes(); mech.pose({ ax: -2.9, bx: -2.9, az: .3, bz: .3 }, 7); mech.baseRy = 0; W.shoot('hangar'); mech.face('happy'); show('acts'); title('Mission complete', `Strength is now ${S.tons} tons.`); document.body.dataset.s = 'won'; say(`We did it, ${me()}! I feel stronger. I can lift ${S.tons} tons now!`); btns([['Back to the hangar', () => go('hangar'), 'main']]);
  },
};
function stat() { $('hudTitle').textContent = S.mech; $('hudStat').textContent = `Strength ${S.tons} tons`; }
async function granted(byCode) { epoch++; clearTimeout(offT); const code = byCode === true; W.reset(); sfx.yes(); box(); mech.face('happy'); show(); title('Pilot confirmed', me()); $('camMsg').textContent = ''; W.setPower(1); mech.pose({ bx: -2.35, be: -1.9, bz: .55, bh: 1 }, 9); say(rnd([`Pilot confirmed. Welcome back, ${me()}!`, `It is you! Ready for orders, ${me()}.`, `Hello ${me()}. I missed you.`])); await wait(2.6); if (code && S.face) { show('acts'); title('Didn’t recognize you?', 'I can learn your face again.'); btns([['Go to the hangar', enter, 'main'], ['Learn my face again', () => go('enroll', true)]]); } else enter(); }
const enter = first => go('hangar', first === true);

// ---- while the pilot plays, keep an eye out for strangers
let last = 'none';
async function watch(ep) {
  last = 'none'; if (!S.face || Date.now() < trust) return; try { if (!await camOn(ep)) return; } catch { return; } let bad = 0;
  while (ep === epoch) { await sleep(busy ? 400 : 1300); if (ep !== epoch) return; if (busy) continue; let f; try { f = await F.look(); } catch { continue; } if (ep !== epoch) return; const a = f[0]; last = a ? a.who : 'none'; if (f.some(x => x.who === 'pilot')) last = 'pilot'; bad = last === 'stranger' ? bad + 1 : 0; if (bad >= 4 && !busy) { go('denied'); return; } }
}
const cmds = {
  async punch() { const o = W.prop(W.crate(), 0, 14, 4.1); W.shoot('side', 3); say(rnd(['Crate detected. Crate deleted.', 'Stand back, pilot.', 'One punch. Watch this.'])); await W.each(.7, u => { o.position.y = 14 - 11 * u * u; }); sfx.thud(); W.shake(.3); mech.pose({ bx: .9, be: -2, tw: .55, cr: .35 }, 8); sfx.servo(); W.forever(() => { if (o.parent) { o.position.y = 3 + Math.sin(performance.now() / 160) * .06; } }); await wait(.9); sfx.whoosh(); mech.pose({ bx: -1.55, be: 0, bz: -.2, tw: -.6, lean: .2, lb: -.45, la: .35 }, 32); await wait(.13); W.burst(o.position, 90, { colors: ['#a06c3f', '#6b4527', '#c99058'], speed: 11, size: .42, up: 5 }); W.drop(o); sfx.smash(); W.shake(1.1); await wait(1.2); mech.face('happy'); mech.pose({ ax: -1.5, bx: -1.5, az: 1.3, bz: 1.3, ae: -2, be: -2 }); await wait(1.3); },
  async lift() { const o = W.prop(W.weight(S.tons), 0, 1.05, 2.5), h = V(); W.shoot('wide', 2.5); say(`${S.tons} tons? Easy.`); await wait(.4); sfx.servo(); mech.pose({ cr: 1, lean: .55, ax: -.95, bx: -.95, ae: -.1, be: -.1, az: .1, bz: .1 }, 5); await wait(1.1); sfx.clank(); let on = true; W.forever(() => { if (on && o.parent) { mech.hands(h); o.position.lerp(h, .35); } }); mech.pose({ ax: -1.3, bx: -1.3, ae: -1.5, be: -1.5, cr: .3 }, 3); sfx.servo(); await wait(1.1); W.shake(.15); mech.pose({ ax: -2.95, bx: -2.95, ae: -.1, be: -.1, az: .1, bz: .1 }, 3.5); sfx.servo(); await wait(1.3); mech.face('happy'); say(rnd(['I could hold this all day.', 'Light as a snowflake.', 'Do you have a heavier one?'])); await wait(2.2); mech.face('open'); mech.pose({ cr: .9, lean: .5, ax: -1, bx: -1, ae: -.1, be: -.1 }, 5); await wait(.55); on = false; const y = o.position.y; await W.each(.25, u => { o.position.y = y + (1.05 - y) * u * u; }); sfx.smash(); W.shake(1); W.burst(V(0, .3, 2.5), 26, { colors: ['#8d9390', '#bfc4c0'], speed: 6, size: .2, up: 3 }); mech.pose(); await wait(.7); sfx.servo(); await W.each(.8, u => { o.position.x = 24 * u * u; o.position.z = 2.5 + 3 * u; }); W.drop(o); },
  async shield() { W.shoot('wide', 2.5); mech.shieldOn = true; sfx.zap(); say(rnd(['Shield up. Nothing gets past me.', 'You are safe behind me, pilot.'])); mech.pose({ ax: -1.2, bx: -1.2, az: .6, bz: .6, ae: -.5, be: -.5, ah: 1, bh: 1, cr: .25, lean: .1 }, 10); await wait(.8); for (let i = 0; i < 14; i++) { const b = W.prop(W.ball(.3 + Math.random() * .3)), a = Math.random() * 3 - 1.5, from = V(Math.sin(a) * 17, 4 + Math.random() * 8, Math.cos(a) * 17), to = V(Math.sin(a) * 4.5, 2.4 + Math.random() * 1.5, Math.cos(a) * 4.5); W.each(.6, u => b.position.lerpVectors(from, to, u)).then(() => { W.burst(b.position, 10, { colors: ['#f6fbff'], speed: 5, size: .2, life: .9 }); sfx.step(); W.shake(.08); W.drop(b); }); await wait(.22); } await wait(1); mech.shieldOn = false; mech.pose(); await wait(.5); },
  async rocket() { say('Three. Two. One. Blast off!'); W.shoot('wide', 3); mech.pose({ cr: .7, az: .4, bz: .4 }, 4); sfx.servo(); await wait(2.6); mech.thrust = 1; sfx.rocket(4.6); W.shake(.9); mech.pose({ y: 11, az: .25, bz: .25, ax: .3, bx: .3 }, 1.7); await wait(1.7); mech.face('happy'); mech.pose({ y: 11.5, ax: -2.9, bx: -2.9, ry: Math.PI * 2 }, 3); await wait(2); mech.cur.ry = 0; mech.face('open'); mech.thrust = .6; mech.pose({ y: 5, az: .5, bz: .5 }, 3); await wait(.9); mech.thrust = 0; mech.pose({ y: 0, cr: .6, az: .5, bz: .5 }, 9); await wait(.42); sfx.thud(); W.shake(1.3); W.burst(V(0, .2, 1), 30, { colors: ['#8d9390', '#bfc4c0'], speed: 8, size: .2, up: 2 }); mech.pose({ cr: .95, bx: -1.1, be: 0, lean: .4 }, 14); await wait(.8); mech.pose(); await wait(.6); },
  async dance() { W.shoot('hangar', 3); W.setPower(.45); W.setParty(true); A.music(true); mech.face('happy'); say('Initiating dance protocol.'); const b = t => t * Math.PI * 2; const mv = [t => ({ cr: .25 + .2 * Math.abs(Math.sin(b(t))), tw: .4 * Math.sin(b(t)), ax: -1.4 + .8 * Math.sin(b(t)), bx: -1.4 - .8 * Math.sin(b(t)), ae: -1.5, be: -1.5 }), t => ({ ax: -2.8, bx: -2.8, az: .3 + .4 * Math.sin(b(t)), bz: .3 - .4 * Math.sin(b(t)), hy: .4 * Math.sin(b(t)), la: -.4 * Math.max(0, Math.sin(b(t))), ka: .8 * Math.max(0, Math.sin(b(t))), lb: -.4 * Math.max(0, -Math.sin(b(t))), kb: .8 * Math.max(0, -Math.sin(b(t))) }), t => ({ az: 1.4, bz: 1.4, ae: -1.5 + 1.4 * Math.sin(b(t)), be: -1.5 - 1.4 * Math.sin(b(t)), cr: .3 + .2 * Math.sin(b(t) * 2) }), t => ({ ry: (t * 2.4) % (Math.PI * 2), ax: -2.9, bx: -.2, az: .2, bz: 1.1, cr: .2 + .15 * Math.sin(b(t) * 2) })]; for (const m of [0, 1, 2, 0, 3]) { const t0 = mech.t; if (m === 3) mech.loop = t => { const u = Math.min(1, (t - t0) / 2); mech.cur.ry = u * Math.PI * 2; return { ...mv[1](t), ry: u * Math.PI * 2 }; }; else mech.loop = mv[m]; await wait(2); } mech.cur.ry = 0; A.music(false); W.setParty(false); W.setPower(1); mech.pose({ ax: -2.6, az: .7, bz: .9, be: -1.9, cr: .3, tw: .3 }, 14); sfx.yes(); say('Nailed it.'); await wait(1.6); },
  async five() { W.shoot('hangar', 3); say('Up high, pilot! Tap my hand!'); mech.pose({ bx: -1.9, be: -1.1, bz: .35, bh: 1, lean: .15 }, 7); $('hint').textContent = 'TAP for a high five!'; const hit = await Promise.race([new Promise(r => { M.input.tap = () => r(true); }), wait(7).then(() => false)]); delete M.input.tap; $('hint').textContent = ''; if (hit) { mech.pose({ bx: -1.75, be: -.35, bz: .1, bh: 1, lean: .3 }, 30); await wait(.1); sfx.clap(); W.shake(.8); const h = V(); mech.B.fg.getWorldPosition(h); W.burst(h, 40, { colors: ['#ffcf5a', '#ff7ad0', '#6fe7ff', '#8dff9a'], speed: 8, size: .16, up: 3 }); mech.face('happy'); say(rnd(['Best pilot ever.', 'Boom! Great hands.', 'I used only one percent power.'])); await wait(2); } else { say('Do not leave me hanging!'); await wait(1.8); } },
};
async function order(k) {
  if (state !== 'hangar' || busy) return; A.unlock(); sfx.click();
  if (last === 'stranger') { go('denied'); return; }
  if (k === 'guard' && !S.face) { say('I need to learn your face before I can stand guard.'); return; }
  if (k === 'guard' || k === 'mission') { go(k); return; }
  const ep = epoch; busy = true; document.body.classList.add('busy'); await cmds[k](); if (ep !== epoch) return; busy = false; document.body.classList.remove('busy'); mech.pose(); mech.face('open'); W.shoot('hangar');
}
document.querySelectorAll('[data-cmd]').forEach(b => { b.onclick = () => order(b.dataset.cmd); });
$('leave').onclick = () => { sfx.click(); document.body.classList.remove('busy'); unsay(); if (state === 'mission') go('hangar'); else { trust = 0; go('lock', state === 'guard'); } };

// ---- touch on the scene
let down = null; const cv = $('scene');
cv.addEventListener('pointerdown', e => { A.unlock(); down = { x: e.clientX, y: e.clientY, used: false }; M.input.down?.(); });
cv.addEventListener('pointermove', e => { if (down && !down.used && down.y - e.clientY > 60 && M.input.up) { down.used = true; M.input.up(); } });
const lift = e => { M.input.release?.(); if (!down) return; const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y) > 40; const used = down.used; down = null; if (used) return; if (M.input.tap) { M.input.tap(); return; } if (!moved && state === 'hangar' && !busy && W.hitMech(e.clientX, e.clientY)) boop(); };
cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);
async function boop() { if (last === 'stranger') return; busy = true; const ep = epoch; sfx.clank(); mech.face('happy'); say(rnd(['Hee hee. That tickles.', 'Beep.', `Hello, ${me()}.`, 'I am made of very strong stuff.', 'You are my favorite pilot. Also my only pilot.'])); mech.pose({ lean: -.12, hy: .35, cr: .15 }, 12); await wait(.35); mech.pose({ hy: -.2 }, 9); await wait(1); if (ep !== epoch) return; mech.pose(); mech.face('open'); busy = false; }

// ---- grown-ups: hold the star for 3 seconds
let holdT; const em = $('star'); em.addEventListener('pointerdown', () => { A.unlock(); holdT = setTimeout(gate, 3000); }); ['pointerup', 'pointerleave', 'pointercancel'].forEach(n => em.addEventListener(n, () => clearTimeout(holdT)));
let answer; function gate() { const a = 6 + Math.floor(Math.random() * 4), b = 12 + Math.floor(Math.random() * 7); answer = a * b; $('gateQ').textContent = `Grown-ups: what is ${a} × ${b}?`; $('gateA').value = ''; $('gate').hidden = false; $('panelG').hidden = true; $('grown').showModal(); }
$('gateGo').onclick = () => { if (+$('gateA').value !== answer) { sfx.no(); return; } $('gate').hidden = true; $('panelG').hidden = false; $('strict').value = S.strict; { const l = A.voices(); $('voice').replaceChildren(...l.map(v => new Option(`${v.name} (${v.lang})`, v.voiceURI))); $('voice').value = S.voice || l[0]?.voiceURI || ''; } $('reteach').hidden = !S.mech; $('test').hidden = !S.face; $('gMsg').textContent = S.face ? 'A face is saved on this iPad.' : 'No face is saved yet.'; };
$('voice').onchange = e => { S.voice = e.target.value; save(); A.speak('Hello pilot. I am very strong, and I obey only you.'); };
$('strict').oninput = e => { S.strict = +e.target.value; save(); };
$('sealBtn').onclick = () => { if (!S.code) return; if (!confirm('Seal it for delivery? This forgets the saved face, mech name and progress. The pilot name and code stay.')) return; seal(); trust = 0; F.close(); $('grown').close(); go('sealed'); };
$('reteach').onclick = () => { $('grown').close(); go('enroll', true); };
$('eraseBtn').onclick = () => { if (!confirm('Erase everything, including the pilot name and code?')) return; erase(); F.close(); $('grown').close(); go('setup'); };
let testing = false; $('test').onclick = async () => { testing = !testing; if (!testing) return; $('gMsg').textContent = 'Starting camera…'; try { await F.load(); await F.open(); } catch { $('gMsg').textContent = 'The camera is not available.'; testing = false; return; } while (testing && $('grown').open) { const f = await F.look().catch(() => []); $('gMsg').textContent = f[0] ? `${{ pilot: 'PILOT', stranger: 'STRANGER', unsure: 'NOT SURE' }[f[0].who]}  (difference ${f[0].dist.toFixed(2)}, lower is closer)` : 'No face in view'; await sleep(250); } testing = false; };
$('gClose').onclick = () => $('grown').close(); $('grown').addEventListener('close', () => { testing = false; });

// ---- lifecycle: leaving the app locks the mech
document.addEventListener('visibilitychange', () => { if (document.hidden) { A.hush(); A.music(false); F.close(); } else { wake(); if (['hangar', 'guard', 'mission', 'won', 'denied', 'code', 'lock'].includes(state) || ['won'].includes(document.body.dataset.s)) { document.body.classList.remove('busy'); trust = 0; go('lock'); } else if (state === 'enroll') go('enroll'); } });
const wake = () => navigator.wakeLock?.request('screen').catch(() => {}); document.addEventListener('pointerdown', () => { A.unlock(); wake(); }, { capture: true }); document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('dblclick', e => e.preventDefault());
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
W.start(); mech.paint(S.paint); go(!S.code ? 'setup' : !S.mech ? 'sealed' : 'lock');
F.load().catch(() => {});
