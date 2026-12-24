let ac, out, nbuf, beatTimer;
export function unlock() {
  if (!ac) {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
    ac = new (window.AudioContext || window.webkitAudioContext)();
    out = ac.createDynamicsCompressor();
    const g = ac.createGain(); g.gain.value = .8; out.connect(g); g.connect(ac.destination);
    nbuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    ac.onstatechange = () => { if (ac.state !== 'running' && !document.hidden) ac.resume().catch(() => {}); };
  }
  if (ac.state !== 'running') ac.resume().catch(() => {});
}
function env(vol, dur, at) {
  const g = ac.createGain(), t = ac.currentTime + at;
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(.02, dur / 4));
  g.gain.exponentialRampToValueAtTime(.0001, t + dur); g.connect(out); return [g, t];
}
export function tone(f, dur, { type = 'sine', to = f, vol = .3, at = 0 } = {}) {
  if (!ac) return; if (ac.state !== 'running') ac.resume().catch(() => {}); const [g, t] = env(vol, dur, at), o = ac.createOscillator();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + dur);
  o.connect(g); o.start(t); o.stop(t + dur + .05);
}
export function noise(dur, { from = 800, to = from, vol = .4, q = 1, type = 'lowpass', at = 0 } = {}) {
  if (!ac) return; const [g, t] = env(vol, dur, at), s = ac.createBufferSource(), f = ac.createBiquadFilter();
  s.buffer = nbuf; s.loop = true; f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
  s.connect(f); f.connect(g); s.start(t, Math.random()); s.stop(t + dur + .05);
}
export const sfx = {
  click: () => tone(520, .07, { type: 'square', to: 340, vol: .08 }),
  servo: () => { tone(140, .35, { type: 'sawtooth', to: 260, vol: .06 }); noise(.3, { from: 1800, to: 3000, vol: .03, type: 'bandpass', q: 6 }); },
  whoosh: () => noise(.3, { from: 400, to: 2600, vol: .3, type: 'bandpass' }),
  thud: () => { tone(95, .5, { to: 28, vol: .9 }); noise(.35, { from: 500, to: 60, vol: .7 }); },
  smash: () => { tone(120, .6, { to: 30, vol: .9 }); noise(.7, { from: 5000, to: 150, vol: .7 }); noise(.4, { from: 3000, to: 900, vol: .25, type: 'highpass', at: .06 }); },
  step: () => { tone(70, .22, { to: 32, vol: .55 }); noise(.12, { from: 700, to: 200, vol: .2 }); },
  clank: () => { [430, 660, 1130].forEach(f => tone(f, .3, { type: 'triangle', to: f * .97, vol: .13 })); },
  clap: () => { noise(.18, { from: 1600, to: 900, vol: .9, type: 'bandpass' }); tone(110, .3, { to: 45, vol: .6 }); },
  scan: () => tone(900, .1, { to: 1400, vol: .07 }),
  yes: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .35, { type: 'triangle', vol: .22, at: i * .09 })),
  no: () => [196, 147].forEach((f, i) => tone(f, .38, { type: 'sawtooth', vol: .2, at: i * .26 })),
  alarm: () => { for (let i = 0; i < 4; i++) { tone(620, .3, { type: 'square', to: 930, vol: .13, at: i * .6 }); tone(930, .3, { type: 'square', to: 620, vol: .13, at: i * .6 + .3 }); } },
  power: () => { tone(40, 2.6, { type: 'sawtooth', to: 220, vol: .2 }); tone(80, 2.6, { to: 660, vol: .15 }); noise(2.4, { from: 100, to: 2500, vol: .12 }); },
  rocket: (d = 2) => { noise(d, { from: 300, to: 1100, vol: .8 }); tone(55, d, { type: 'sawtooth', to: 90, vol: .2 }); },
  rumble: () => { noise(3.4, { from: 70, to: 190, vol: 1 }); tone(36, 3.4, { type: 'triangle', to: 52, vol: .7 }); [0, .55, 1.1, 1.65].forEach(at => tone(80, .3, { to: 34, vol: .6, at })); },
  zap: () => { tone(200, .6, { to: 900, vol: .16 }); tone(204, .8, { type: 'triangle', to: 910, vol: .12 }); },
  crunch: () => { tone(160, .28, { to: 45, vol: .9 }); noise(.22, { from: 3500, to: 400, vol: .65 }); noise(.05, { from: 6000, vol: .5, type: 'highpass' }); },
  boom: () => { tone(70, 1.3, { to: 22, vol: 1 }); noise(1.2, { from: 1800, to: 50, vol: .9 }); },
  swoosh: () => noise(.7, { from: 300, to: 3200, vol: .4, type: 'bandpass', q: 2 }),
  bells: (n = 10) => { for (let i = 0; i < n; i++) [2100, 2830, 3570].forEach(f => tone(f, .16, { vol: .045, at: i * .2 })); },
};
// Music: 16 steps to the bar, scheduled slightly ahead so animation never makes it stutter.
const N = n => 440 * 2 ** ((n - 69) / 12), TUNES = {
  dance: { step: .117, bass: [45, 45, 57, 45, 48, 48, 55, 50], lead: [69, 0, 72, 76, 0, 74, 72, 0, 69, 69, 0, 76, 79, 0, 76, 74], root: [0, 0, 0, 0], swing: 1 },
  mission: { step: .1, bass: [40, 40, 52, 40, 40, 52, 40, 52], lead: [64, 0, 67, 0, 71, 0, 0, 72, 71, 0, 67, 0, 69, 67, 66, 0, 64, 0, 67, 0, 71, 0, 0, 76, 74, 0, 72, 71, 72, 0, 71, 0], root: [0, -4, 3, -2] },
};
export function music(name) {
  clearInterval(beatTimer); if (!name || !ac) return; const m = TUNES[name] || TUNES.dance; let i = 0, next = ac.currentTime + .05;
  const run = () => { if (ac.state !== 'running') { next = ac.currentTime + .05; return; } if (next < ac.currentTime) next = ac.currentTime + .02; while (next < ac.currentTime + .25) { const at = next - ac.currentTime, r = m.root[(i >> 4) % 4], s = i % 16;
    if (s % 4 === 0) tone(150, .16, { to: 42, vol: .55, at }); if (s % 8 === 4) { noise(.13, { from: 2600, to: 1300, vol: .28, type: 'bandpass', at }); tone(210, .09, { to: 120, vol: .2, at }); }
    noise(.03, { from: 8500, vol: s % 2 ? .035 : .07, type: 'highpass', at }); if (s % 2 === 0) tone(N(m.bass[s >> 1] + r), m.step * 1.7, { type: 'sawtooth', vol: .13, at });
    if (!m.swing) tone(N(64 + r + [0, 3, 7, 12][s % 4]), .08, { type: 'square', vol: .028, at }); const l = m.lead[i % m.lead.length]; if (l && (m.swing || (i >> 6) % 2 === 1)) { tone(N(l + (m.swing ? 0 : r)), m.step * 2, { type: 'square', vol: .055, at }); if (!m.swing) tone(N(l + r) * 1.006, m.step * 2, { type: 'sawtooth', vol: .035, at }); } i++; next += m.step; } };
  run(); beatTimer = setInterval(run, 60);
}
// Robot chatter, played through the same system as everything else so nothing cuts it off. The words are in the caption.
let chat = [];
export function speak(text) {
  hush(); if (!ac) return; const n = Math.min(16, Math.max(3, Math.round(text.length / 4))); let at = .03;
  for (let i = 0; i < n; i++) { const c = text.charCodeAt((i * 7) % text.length), f = 105 + (c % 12) * 9 + (i === n - 1 ? (/\?/.test(text) ? 60 : -25) : 0), d = .065 + (c % 3) * .025, t = ac.currentTime + at, o = ac.createOscillator(), q = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * (c % 2 ? 1.18 : .88), t + d); q.type = 'bandpass'; q.Q.value = 3; q.frequency.setValueAtTime(500 + (c % 7) * 190, t); q.frequency.linearRampToValueAtTime(700 + (c % 5) * 260, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.75, t + .01); g.gain.linearRampToValueAtTime(0, t + d); o.connect(q); q.connect(g); g.connect(out); o.start(t); o.stop(t + d + .02); chat.push(o); at += d + (c % 5 === 0 ? .07 : .02); }
}
export function hush() { for (const o of chat) try { o.stop(); } catch {} chat = []; }
