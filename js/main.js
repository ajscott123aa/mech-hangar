import { S, save, seal, erase } from './store.js';
import * as A from './audio.js';
import * as Mu from './music.js';
import * as W from './stage.js';
import * as F from './face.js';
import * as M from './mission.js';
import * as Tr from './train.js';
import { play } from './runner.js';
import { kingName } from './boss.js';
import { LINES } from './lines.js';
import { fmt, info, progress, autoGain, missionPay } from './power.js';
import { PAINTS, FINISH, HELMET } from './mech.js';
const { mech, wait, V } = W, { sfx } = A, $ = id => document.getElementById(id), rnd = a => a[Math.floor(Math.random() * a.length)];
const me = () => S.name || 'Pilot', bot = () => S.mech || 'Your mech', sleep = ms => new Promise(r => setTimeout(r, ms));
let state = '', epoch = 0, busy = false, trust = 0, capT;

// Every spoken line is a key in lines.js, so it can have a recorded clip.
function say(key) { const l = LINES[key], i = Math.floor(Math.random() * l.length), text = l[i].replaceAll('{p}', me()), c = $('caption'); c.classList.remove('ask', 'story'); c.textContent = text; c.classList.add('on'); clearTimeout(capT); capT = setTimeout(() => c.classList.remove('on'), 2600 + text.length * 115); A.speak(key + (i + 1), text); }
// Story lines stay until he taps. Taps in the first second are ignored, so fast tapping cannot skip a line he has not read;
// the arrow shows when it is ready. The cover also swallows that tap, so it never presses what is underneath.
let told = null;
function tell(key) {
  shush(); say(key); clearTimeout(capT); // a line that is told has no timer
  const me = told = {}, el = $('tell'), c = $('caption'); let armed = false, down = false; el.hidden = false; c.classList.add('story');
  setTimeout(() => { if (told === me) { armed = true; c.classList.add('ask'); } }, 1000);
  return new Promise(done => { el.onpointerdown = () => { A.unlock(); down = armed; }; el.onpointerup = () => { if (!down || told !== me) return; sfx.click(); told = null; c.classList.remove('ask', 'on'); setTimeout(() => { if (!told) el.hidden = true; }, 300); done(); }; });
}
function shush() { told = null; $('tell').hidden = true; $('caption').classList.remove('ask', 'story'); }
function unsay() { shush(); $('caption').classList.remove('on'); A.hush(); }
const tune = (m, sec) => { if (S.music) Mu.start(m, sec); };
const lights = (v, now) => { $('dim').style.transition = now ? 'none' : ''; $('dim').style.opacity = (1 - v) * .92; };
const title = (t, s = '') => { $('ptitle').textContent = t; $('psub').textContent = s; };
const show = (...ids) => document.querySelectorAll('[data-part]').forEach(e => { e.hidden = !ids.includes(e.dataset.part); });
function btns(list) { const b = $('acts'); b.replaceChildren(...list.map(([label, fn, cls = '']) => { const e = document.createElement('button'); e.className = 'btn ' + cls; e.textContent = label; e.onclick = () => { sfx.click(); fn(); }; return e; })); }
const unlocks = l => { const a = [...FINISH.filter(f => f.lv === l).map(f => f.name + ' armor'), ...HELMET.filter(f => f.lv === l).map(f => f.name + ' helmet')]; return a.length ? 'Unlocked in the Workshop: ' + a.join(' and ') : ''; };
Tr.init({ say, unlocks, tune });
function look() { mech.finish(S.finish); mech.helmet(S.helmet); mech.label(S.mech); mech.paint(S.paint); mech.setLevel(S.level); }
function go(s, arg) {
  if (s !== 'hangar' || !['lock', 'code'].includes(state)) unsay(); // only the welcome line carries over to the next screen
  epoch++; state = s; busy = false; clearTimeout(offT); document.body.dataset.s = s; document.body.classList.remove('siren', 'parcel', 'opening', 'cine', 'busy', 'impact', 'bossing'); $('flash').classList.remove('on'); $('evo').classList.remove('on'); $('combo').textContent = ''; $('pops').replaceChildren();
  Tr.stop(); W.reset(); Object.keys(M.input).forEach(k => delete M.input[k]); W.place('hangar'); if (!['hangar', 'train', 'shop', 'mission', 'board', 'run'].includes(s)) Mu.stop(); box(); title(''); btns([]); hint(''); $('meter').hidden = true; screens[s](arg);
}
const hint = t => { $('hint').textContent = t; };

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
    lights(.1, 1); W.shoot('parcel', 9); mech.face('off'); show('setup', 'acts'); title('Grown-up setup', 'Do this once. It all stays on this iPad.');
    btns([['Save and seal', () => { const n = $('inName').value.trim(), c = $('inCode').value.trim(); if (!n || !/^\d{4}$/.test(c)) { $('psub').textContent = 'Enter a first name and a 4-digit code.'; return; } S.name = n.slice(0, 14); S.code = c; save(); navigator.storage?.persist?.(); go('sealed'); }, 'main']]);
  },
  // ---- Christmas morning starts here
  sealed() {
    // Asleep: a blinking beacon until the first touch, which is also what lets iPadOS play sound.
    lights(0, 1); W.shoot('parcel', 9); mech.setLevel(0); mech.finish(0); mech.helmet(0); mech.face('off'); document.body.classList.add('parcel'); $('parcelFor').textContent = `For pilot ${me()}`;
    $('parcel').onclick = async () => { $('parcel').onclick = null; A.unlock(); document.body.classList.add('opening'); sfx.rumble(); sfx.bells(16); W.forever(() => { if (document.body.classList.contains('opening')) W.shake(.07); }); await wait(1.3); mech.face('blink'); await wait(.35); mech.face('off'); await wait(.5); mech.face('blink'); await wait(.5); mech.face('off'); await wait(.7); document.body.classList.remove('opening', 'parcel'); sfx.clank(); };
    mech.paint(0); mech.label(''); show('keys'); title('Top secret delivery', 'Enter the pilot code from your letter.'); F.load().catch(() => {});
    keypad(c => { if (c === S.code) go('wake'); else { wrong(); $('psub').textContent = 'That code does not match. Check your letter.'; } });
  },
  async wake() {
    show(); unsay(); sfx.yes(); await wait(.7); sfx.power(); lights(1); await wait(2.2); sfx.clank(); mech.face('scan'); W.shoot('close', 1.2); mech.pose({ hy: .5 }, 3); await wait(1); mech.pose({ hy: -.5 }, 3); await wait(1.1); mech.pose({ hx: .12 }, 4); mech.face('open'); W.shoot('hero', 3); W.shock(V(0, .1, 0), '#ffd23e', 12, 1); mech.auraT = .8; sfx.boom(); W.shake(.8); await wait(.6); mech.auraT = 0; W.shoot('close', 2);
    await tell('hello'); mech.face('happy'); await tell('areyou'); mech.face('open'); await tell('learn'); go('enroll');
  },
  async enroll(redo) {
    const ep = epoch; W.shoot('panel'); lights(1); show('cam', 'acts'); title('Learn my pilot', 'Only the pilot should be in the picture.'); mech.face('scan'); mech.pose({ hy: .25, hx: .1 }); $('bar').style.width = 0;
    const codeOnly = () => { S.face = null; save(); redo ? go('hangar') : go('build'); };
    const begin = async () => {
      show('cam', 'acts'); btns([]); $('camMsg').textContent = 'Warming up my eyes…';
      try { if (!await camOn(ep)) return; } catch (e) { if (ep !== epoch) return; show('acts'); $('camMsg').textContent = ''; title('I can’t see', 'Ask a grown-up to allow the camera, then try again.'); btns([['Try again', begin, 'main'], ['Use the code only', codeOnly]]); return; }
      const steps = ['Look straight at me', 'Turn your head a little left', 'Now a little right', 'Chin up a tiny bit', 'Biggest smile!'], got = []; let miss = 0;
      for (let i = 0; i < steps.length; i++) {
        $('camMsg').textContent = steps[i]; say(['straight', 'left', 'right', 'up', 'smile'][i]); await sleep(1100);
        for (let n = 0; n < 4;) {
          let f; try { f = await F.look(); } catch { f = []; } if (ep !== epoch) return; const a = f[0]; let note = '';
          if (!a) note = 'I can’t see a face yet'; else if (f.length > 1 && f[1].w > a.w * .5) note = 'One pilot at a time, please'; else if (a.w < .17) note = 'Come a little closer'; else if (got.length > 3 && !got.slice(0, 4).some(g => F.same(g, a.d))) note = 'Keep the same pilot in view';
          box(a ? [{ ...a, col: note ? '#ffd15c' : '#8dff9a' }] : []);
          if (note) { if (++miss > 5) $('camMsg').textContent = note; } else { miss = 0; got.push(a.d); n++; sfx.scan(); $('camMsg').textContent = steps[i]; $('bar').style.width = got.length / 20 * 100 + '%'; }
          await sleep(160); if (ep !== epoch) return;
        }
      }
      S.face = got; save(); box(); camOff(); sfx.yes(); mech.face('happy'); title('Pilot locked in', me()); $('camMsg').textContent = ''; show(); await tell('locked'); redo ? enter() : go('build');
    };
    btns([['Start face scan', begin, 'main']]);
  },
  build() {
    W.shoot('panel'); lights(1); show('build', 'acts'); mech.face('open'); title('Make me yours', 'Pick my name, my colors and my helmet.'); say('name'); S.mech ||= ''; designer(S.mech || 'TITAN');
    btns([['Launch!', () => { S.mech = $('inMech').value.trim().toUpperCase() || 'TITAN'; save(); $('inMech').blur(); enter(true); }, 'main']]);
  },
  shop() {
    F.close(); W.shoot('panel'); tune('hangar'); show('build', 'acts'); look(); mech.face('happy'); title('Workshop', 'Evolve to unlock more.'); say('workshop'); designer(S.mech);
    btns([['Done', () => { S.mech = $('inMech').value.trim().toUpperCase() || S.mech; save(); $('inMech').blur(); go('hangar'); }, 'main']]);
  },
  // ---- the lock
  lock(auto) {
    const ep = epoch; W.shoot('panel'); lights(.5); look(); mech.face('scan'); mech.pose({ hx: .1 }); $('bar').style.width = 0; show(S.face ? 'cam' : '', 'acts'); title(`${bot()} is locked`, S.face ? 'I obey only my pilot.' : 'Enter the pilot code to wake me.');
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
    camOff(); S.refused++; save(); W.shoot('panel'); lights(.9); show('acts'); title('Access denied', `Strangers refused so far: ${S.refused}`); mech.face('angry'); sfx.no(); document.body.classList.add('siren'); setTimeout(() => document.body.classList.remove('siren'), 900);
    const crossed = { ax: -1.1, bx: -.65, ay: 1.3, by: 1.3, ae: -.45, be: -.9, az: .08, bz: .08 }; mech.pose(crossed, 7); say('denied');
    const no = lines => () => { mech.face('angry'); say(lines); mech.loop = null; let i = 0; const shake = async () => { while (i++ < 5) { mech.pose({ ...crossed, hy: i % 2 ? .45 : -.45 }, 14); await wait(.16); } mech.pose(crossed); }; shake(); };
    btns([['“Punch something!”', no('nopunch')], ['“Do a dance!”', no('nodance')], ['“Pretty please?”', no('noplease')], ['Scan again', () => go('lock', 1), 'main'], ['Use pilot code', () => go('code')]]);
  },
  async hangar(first) {
    const ep = epoch; lights(1); W.shoot('hangar'); show(); look(); mech.face('open'); stat(); tune('hangar');
    // Auto training goes on slowly while the app is closed: a quarter of the speed, 8 hours at most, and never past the next evolution.
    const gone = S.last ? (Date.now() - S.last) / 1000 : 0; S.last = Date.now(); let back = 0; if (gone > 120 && S.auto && S.power > 100) { back = Math.min(autoGain(S.level) * Math.min(gone, 28800) * .25, Math.max(0, info(S.level + 1).at - S.power)); S.power += back; } save(); stat();
    if (first) { busy = true; mech.pose({ bx: -2.6, be: -.9, bh: 1, bz: .3 }, 6); mech.face('happy'); await tell('first'); mech.pose(); mech.face('open'); busy = false; }
    else if (back > 0) { say('away'); await wait(.5); Tr.pop('+' + fmt(back), true, V(0, 5, 1)); sfx.yes(); }
    if (ep !== epoch) return; if (Tr.level() > S.level) { busy = true; document.body.classList.add('busy'); await wait(1.2); await Tr.evolve(Tr.level()); busy = false; document.body.classList.remove('busy'); mech.pose(); mech.face('open'); W.shoot('hangar'); stat(); tune('hangar', 'fun'); }
    if (ep === epoch) watch(ep);
  },
  train(k) {
    const ep = epoch; lights(1); show(); stat(); power = S.power; autoBtn(); tune('train'); say(k === 'lift' ? 'lift' : 'train'); hint(k === 'lift' ? 'TAP FAST to lift!' : 'TAP FAST to punch!'); Tr.start(k); W.forever(hud); wait(4).then(() => hint('')); watch(ep);
  },
  // ---- choose a mission. The boss opens once the other four are done.
  board() {
    F.close(); W.shoot('panel'); tune('hangar'); look(); mech.face('open'); show('acts'); const n = nextUp(), left = [0, 1, 2, 3].filter(i => !S.done[i]).length; title('Missions', left ? `Finish ${left} more to unlock the boss.` : 'The boss is waiting for you.');
    btns([...M.MISSIONS.map((m, i) => { const shut = i === 4 && left; return [i === 4 ? `Boss battle: ${kingName()}` : m.title, () => { if (shut) sfx.no(); else go('mission', i); }, shut ? 'shut' : i === n ? 'main' : '']; }), ['Back', () => go('hangar'), 'quiet']]);
  },
  async mission(i = nextUp()) {
    const m = M.MISSIONS[i], king = i === 4, tough = Math.min(4, S.done[i] + Math.floor(S.level / 3)); lights(1); W.place(king ? 'dread' : m.sky); show(); look(); mech.face('open'); $('hudTitle').textContent = m.title; $('hudStat').textContent = ''; F.close(); tune('mission', 'drama');
    await M.run(m, tough, { say, tell, hint, tune, meter: v => { $('meter').hidden = v === null; $('meter').firstElementChild.style.width = (v || 0) * 100 + '%'; }, prog: (n, of) => { $('hudStat').textContent = king ? `Round ${n} of ${of}` : `${n} of ${of} done`; } });
    const pay = missionPay(S.power) * (king ? 3 : 1); S.missions++; S.done[i]++; await prize(pay, king ? 'bosswon' : 'won', false, true);
    title(king ? 'Boss defeated' : 'Mission complete', `Power bonus: +${fmt(pay)}.`); const n = nextUp(); btns([[`Next: ${n === 4 ? 'Boss battle' : M.MISSIONS[n].title}`, () => go('mission', n), 'main'], ['Pick a mission', () => go('board')], ['Back to the hangar', () => go('hangar')]]);
  },
  // ---- Mech Rush, the number gate game
  async run() {
    F.close(); lights(1); look(); W.place('candy'); show(); $('hudTitle').textContent = `Mech Rush ${S.rush}`; $('hudStat').textContent = ''; const lv = S.rush;
    const r = await play(lv, Math.min(.5, S.slips * .17), { say, hint, tune, stat: n => { $('hudStat').textContent = `Army ${fmt(n)}`; }, boss: (name, u) => { document.body.classList.toggle('bossing', !!name); if (name) { $('bossbar').firstElementChild.textContent = name; $('hearts').replaceChildren(); $('bosshp').style.width = Math.max(0, u) * 100 + '%'; } } });
    const top = r.best > S.rushBest; S.rushBest = Math.max(S.rushBest, r.best); const pay = missionPay(S.power) * (r.win ? .8 : .15); if (r.win) { S.rush++; S.slips = 0; } else S.slips++; await prize(pay, r.win ? 'won' : 'rushlose', !r.win);
    title(r.win ? `Level ${lv} clear` : 'So close!', `${r.win ? `${fmt(r.army)} mechs made it. ` : `Your army reached ${fmt(r.best)}. `}${top && lv > 1 ? 'New record! ' : ''}Power bonus: +${fmt(pay)}.`); btns([[r.win ? `Play level ${S.rush}` : 'Try again', () => go('run'), 'main'], ['Back to the hangar', () => go('hangar')]]);
  },
};
const nextUp = () => { const d = S.done, lo = Math.min(...d); return d.indexOf(lo); };
// Back to the hangar in a flash, bonus power, maybe an evolution, then a results panel.
async function prize(pay, line, sad, story) {
  Tr.gainPower(pay); save(); $('flash').classList.add('on'); await wait(.15); W.reset(); hint(''); $('meter').hidden = true; W.place('hangar'); W.shoot('hero', 9, 1); await wait(.1); $('flash').classList.remove('on'); mech.face('happy'); if (sad) { mech.pose({ ax: -1.5, bx: -1.5, az: 1.1, bz: 1.1, ae: -2, be: -2 }, 8); sfx.scan(); } else { sfx.yes(); mech.pose({ ax: -2.9, bx: -2.9, az: .3, bz: .3 }, 9); } Tr.pop('+' + fmt(pay), true, V(0, 5, 1)); if (story) await tell(line); else { say(line); await wait(2.2); }
  if (Tr.level() > S.level) await Tr.evolve(Tr.level()); W.shoot('hangar'); mech.face('happy'); mech.pose({ az: 1, bz: 1, ae: -2, be: -2 }); show('acts'); document.body.dataset.s = 'won'; tune('hangar', 'fun');
}
function stat() { $('hudTitle').textContent = S.mech; $('hudStat').textContent = `Power ${fmt(S.power)}`; }
let power = 0; function hud() { power += (S.power - power) * .25; if (Math.abs(S.power - power) < 1) power = S.power; $('pow').textContent = fmt(power); $('pbar').style.width = progress(S.power) * 100 + '%'; $('next').textContent = `Next evolution at ${fmt(info(S.level + 1).at)}`; }
const autoBtn = () => { $('auto').classList.toggle('on', !!S.auto); $('auto').setAttribute('aria-pressed', !!S.auto); $('autoS').textContent = S.auto ? 'On' : 'Off'; };
$('auto').onclick = () => { sfx.click(); S.auto = S.auto ? 0 : 1; save(); autoBtn(); if (S.auto) say('auto'); };
// Name, colors, armor and helmet. Locked parts show which evolution opens them.
function designer(name) {
  const set = v => { const n = v.toUpperCase().slice(0, 12); mech.label(n); $('inMech').value = n; [...$('names').children].forEach(b => b.classList.toggle('sel', b.textContent === n)); };
  $('names').replaceChildren(...['TITAN', 'BOLT', 'COMET', 'TANK', 'ROCKO', 'BLITZEN'].map(t => { const b = document.createElement('button'); b.className = 'chip'; b.textContent = t; b.onclick = () => { sfx.click(); set(t); }; return b; })); $('names').hidden = !!S.mech; $('inMech').oninput = e => mech.label(e.target.value.toUpperCase());
  $('paints').replaceChildren(...PAINTS.map((p, i) => { const b = document.createElement('button'); b.className = 'swatch'; b.ariaLabel = p.name; b.style.background = `linear-gradient(135deg, ${p.main} 60%, ${p.trim} 60%)`; b.classList.toggle('sel', S.paint === i); b.onclick = () => { S.paint = i; save(); mech.paint(i); mech.setLevel(S.level); sfx.servo(); [...$('paints').children].forEach((x, j) => x.classList.toggle('sel', j === i)); }; return b; }));
  const pick = (id, list, key, fn) => $(id).replaceChildren(...list.map((f, i) => { const b = document.createElement('button'), open = S.level >= f.lv; b.className = 'chip' + (open ? '' : ' shut'); b.innerHTML = open ? f.name : `${f.name}<small>Evolution ${f.lv}</small>`; b.classList.toggle('sel', S[key] === i); b.onclick = () => { if (!open) { sfx.no(); return; } S[key] = i; save(); fn(i); sfx.clank(); W.shake(.15); [...$(id).children].forEach((x, j) => x.classList.toggle('sel', j === i)); }; return b; }));
  pick('fins', FINISH, 'finish', i => mech.finish(i)); pick('helms', HELMET, 'helmet', i => mech.helmet(i)); set(name); let a = 0; W.forever(dt => { a += dt; mech.target.ry = Math.sin(a * .7) * .55; });
}
async function granted(byCode) { epoch++; clearTimeout(offT); const code = byCode === true; W.reset(); sfx.yes(); box(); mech.face('happy'); show(); title('Pilot confirmed', me()); $('camMsg').textContent = ''; lights(1); mech.pose({ bx: -2.35, be: -1.9, bz: .55, bh: 1 }, 9); say('welcome'); await wait(2.6); if (code && S.face) { show('acts'); title('Didn’t recognize you?', 'I can learn your face again.'); btns([['Go to the hangar', enter, 'main'], ['Learn my face again', () => go('enroll', true)]]); } else enter(); }
const enter = first => go('hangar', first === true);

// ---- while the pilot plays, keep an eye out for strangers
let last = 'none';
async function watch(ep) {
  last = 'none'; if (!S.face || Date.now() < trust) return; try { if (!await camOn(ep)) return; } catch { return; } let bad = 0;
  while (ep === epoch) { await sleep(busy ? 400 : state === 'train' ? 3500 : 1300); if (ep !== epoch) return; if (busy) continue; let f; try { f = await F.look(); } catch { continue; } if (ep !== epoch) return; const a = f[0]; last = a ? a.who : 'none'; if (f.some(x => x.who === 'pilot')) last = 'pilot'; bad = last === 'stranger' ? bad + 1 : 0; if (bad >= (state === 'train' ? 3 : 4) && !busy) { go('denied'); return; } }
}
const cmds = {
  async rocket() { say('rocket'); W.shoot('wide', 3); mech.pose({ cr: .7, az: .4, bz: .4 }, 4); sfx.servo(); await wait(2.6); mech.thrust = 1; mech.auraT = 1; sfx.rocket(4.6); W.shake(.9); W.lines(1); W.shock(V(0, .1, 0), '#fff', 14, 1); mech.pose({ y: 11, az: .25, bz: .25, ax: .3, bx: .3 }, 1.7); await wait(1.7); mech.face('happy'); mech.pose({ y: 11.5, ax: -2.9, bx: -2.9, ry: Math.PI * 2 }, 3); await wait(2); mech.cur.ry = 0; mech.face('open'); mech.thrust = .6; mech.pose({ y: 5, az: .5, bz: .5 }, 3); await wait(.9); mech.thrust = 0; mech.auraT = mech.level >= 5 ? .35 : 0; mech.pose({ y: 0, cr: .6, az: .5, bz: .5 }, 9); await wait(.42); sfx.smash(); W.shake(1.3); W.shock(V(0, .1, 0), '#ffd23e', 13, 1); W.lines(.8); W.burst(V(0, .2, 1), 30, ['#6d7795', '#dfe9ff'], 8, .25); mech.pose({ cr: .95, bx: -1.1, be: 0, lean: .4 }, 14); await wait(.9); },
  async dance() { W.shoot('hangar', 3); W.party(true); tune('dance', 'fun'); mech.face('happy'); say('dance'); const b = t => t * Math.PI * 2; const mv = [t => ({ cr: .25 + .2 * Math.abs(Math.sin(b(t))), tw: .4 * Math.sin(b(t)), ax: -1.4 + .8 * Math.sin(b(t)), bx: -1.4 - .8 * Math.sin(b(t)), ae: -1.5, be: -1.5 }), t => ({ ax: -2.8, bx: -2.8, az: .3 + .4 * Math.sin(b(t)), bz: .3 - .4 * Math.sin(b(t)), hy: .4 * Math.sin(b(t)), la: -.4 * Math.max(0, Math.sin(b(t))), ka: .8 * Math.max(0, Math.sin(b(t))), lb: -.4 * Math.max(0, -Math.sin(b(t))), kb: .8 * Math.max(0, -Math.sin(b(t))) }), t => ({ az: 1.4, bz: 1.4, ae: -1.5 + 1.4 * Math.sin(b(t)), be: -1.5 - 1.4 * Math.sin(b(t)), cr: .3 + .2 * Math.sin(b(t) * 2) })]; for (const m of [0, 1, 2, 0, 3]) { const t0 = mech.t; if (m === 3) mech.loop = t => { const u = Math.min(1, (t - t0) / 2); mech.cur.ry = u * Math.PI * 2; return { ...mv[1](t), ry: u * Math.PI * 2 }; }; else mech.loop = mv[m]; await wait(2.4); } mech.cur.ry = 0; W.party(false); mech.pose({ ax: -2.6, az: .7, bz: .9, be: -1.9, cr: .3, tw: .3 }, 14); W.lines(1); W.shock(V(0, 4, 0), '#ffd23e', 9); sfx.yes(); say('danced'); await wait(1.6); tune('hangar'); },
  async five() { W.shoot('hangar', 3); say('five'); mech.pose({ bx: -1.9, be: -1.1, bz: .35, bh: 1, lean: .15 }, 7); hint('TAP for a high five!'); const hit = await Promise.race([new Promise(r => { M.input.tap = () => r(true); }), wait(7).then(() => false)]); delete M.input.tap; hint(''); if (hit) { mech.pose({ bx: -1.75, be: -.35, bz: .1, bh: 1, lean: .3 }, 30); await wait(.1); sfx.clap(); W.shake(.8); const h = V(); mech.B.fg.getWorldPosition(h); W.star(h, 2.5); W.lines(1); W.burst(h, 40, ['#ffcf5a', '#ff7ad0', '#6fe7ff', '#8dff9a'], 8, .22); mech.face('happy'); say('fived'); await wait(2); } else { say('fivemiss'); await wait(1.8); } },
};
async function order(k) {
  if (state !== 'hangar' || busy) return; A.unlock(); sfx.click();
  if (last === 'stranger') { go('denied'); return; }
  if (k === 'mission') { go('board'); return; } if (k === 'shop' || k === 'run') { go(k); return; } if (k === 'punch' || k === 'lift') { go('train', k); return; }
  const ep = epoch; busy = true; document.body.classList.add('busy'); await cmds[k](); if (ep !== epoch) return; busy = false; document.body.classList.remove('busy'); mech.pose(); mech.face('open'); W.shoot('hangar');
}
document.querySelectorAll('[data-cmd]').forEach(b => { b.onclick = () => order(b.dataset.cmd); });
$('leave').onclick = () => { sfx.click(); document.body.classList.remove('busy'); unsay(); if (state !== 'hangar') go('hangar'); else { trust = 0; go('lock'); } };

// ---- touch on the scene. Taps count the moment a finger lands, and every finger counts.
let down = null; const cv = $('scene');
cv.addEventListener('pointerdown', e => { A.unlock(); if (state === 'train') { hint(''); Tr.tap(true); return; } const I = M.input; if (I.tap) I.tap(); if (down && I.move) return; down = { x: e.clientX, y: e.clientY, px: e.clientX, py: e.clientY, id: e.pointerId, used: !!I.tap }; I.move?.(e.clientX, e.clientY, 0, 0); });
cv.addEventListener('pointermove', e => { if (!down || down.id !== e.pointerId) return; const I = M.input, dx = e.clientX - down.x, dy = e.clientY - down.y; if (I.move) { I.move(e.clientX, e.clientY, e.clientX - down.px, e.clientY - down.py); down.px = e.clientX; down.py = e.clientY; down.used = true; } if (down.used) return; if (I.up && dy < -50) { down.used = true; I.up(); } else if (I.side && Math.abs(dx) > 45) { down.used = true; I.side(Math.sign(dx)); } });
const lift = e => { if (!down || down.id !== e.pointerId) return; const d = down; down = null; M.input.end?.(); if (!d.used && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 40 && state === 'hangar' && !busy && W.hitMech(e.clientX, e.clientY)) boop(); };
cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);
async function boop() { if (last === 'stranger') return; busy = true; const ep = epoch; sfx.clank(); mech.face('happy'); say('boop'); mech.pose({ lean: -.12, hy: .35, cr: .15 }, 12); await wait(.35); mech.pose({ hy: -.2 }, 9); await wait(1); if (ep !== epoch) return; mech.pose(); mech.face('open'); busy = false; }

// ---- grown-ups: hold the star for 3 seconds
let holdT; const em = $('star'); em.addEventListener('pointerdown', () => { A.unlock(); holdT = setTimeout(gate, 3000); }); ['pointerup', 'pointerleave', 'pointercancel'].forEach(n => em.addEventListener(n, () => clearTimeout(holdT)));
let answer; function gate() { const a = 6 + Math.floor(Math.random() * 4), b = 12 + Math.floor(Math.random() * 7); answer = a * b; $('gateQ').textContent = `Grown-ups: what is ${a} × ${b}?`; $('gateA').value = ''; $('gate').hidden = false; $('panelG').hidden = true; $('grown').showModal(); }
$('gateGo').onclick = () => { if (+$('gateA').value !== answer) { sfx.no(); return; } $('gate').hidden = true; $('panelG').hidden = false; $('strict').value = S.strict; $('mus').checked = !!S.music; $('reteach').hidden = !S.mech; $('test').hidden = !S.face; $('gMsg').textContent = S.face ? 'A face is saved on this iPad.' : 'No face is saved yet.'; };
$('strict').oninput = e => { S.strict = +e.target.value; save(); };
$('mus').onchange = e => { S.music = e.target.checked ? 1 : 0; save(); if (!S.music) Mu.stop(); else if (['hangar', 'train', 'shop'].includes(state)) tune('hangar'); };
$('sealBtn').onclick = () => { if (!S.code) return; if (!confirm('Seal it for delivery? This forgets the saved face, mech name and progress. The pilot name and code stay.')) return; seal(); trust = 0; F.close(); $('grown').close(); go('sealed'); };
$('reteach').onclick = () => { $('grown').close(); go('enroll', true); };
$('eraseBtn').onclick = () => { if (!confirm('Erase everything, including the pilot name and code?')) return; erase(); F.close(); $('grown').close(); go('setup'); };
let testing = false; $('test').onclick = async () => { testing = !testing; if (!testing) return; $('gMsg').textContent = 'Starting camera…'; try { await F.load(); await F.open(); } catch { $('gMsg').textContent = 'The camera is not available.'; testing = false; return; } while (testing && $('grown').open) { const f = await F.look().catch(() => []); $('gMsg').textContent = f[0] ? `${{ pilot: 'PILOT', stranger: 'STRANGER', unsure: 'NOT SURE' }[f[0].who]}  (difference ${f[0].dist.toFixed(2)}, lower is closer)` : 'No face in view'; await sleep(250); } testing = false; };
$('gClose').onclick = () => $('grown').close(); $('grown').addEventListener('close', () => { testing = false; });

// ---- lifecycle: leaving the app locks the mech
document.addEventListener('visibilitychange', () => { if (document.hidden) { A.hush(); Mu.stop(); save(); F.close(); } else { wake(); if (['hangar', 'train', 'shop', 'mission', 'board', 'run', 'denied', 'code', 'lock'].includes(state)) { document.body.classList.remove('busy'); trust = 0; go('lock'); } else if (state === 'enroll') go('enroll'); } });
const wake = () => navigator.wakeLock?.request('screen').catch(() => {}); document.addEventListener('pointerdown', () => { A.unlock(); wake(); }, { capture: true }); document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('dblclick', e => e.preventDefault());
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
look(); go(!S.code ? 'setup' : !S.mech ? 'sealed' : 'lock');
F.load().catch(() => {});
