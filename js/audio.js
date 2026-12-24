import { S } from './store.js';
let ac, out, nbuf, beatTimer;
export function unlock() {
  if (!ac) {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
    ac = new (window.AudioContext || window.webkitAudioContext)();
    out = ac.createDynamicsCompressor();
    const g = ac.createGain(); g.gain.value = .8; out.connect(g); g.connect(ac.destination);
    nbuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    if ('speechSynthesis' in window) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); }
  }
  if (ac.state !== 'running') ac.resume().catch(() => {});
}
function env(vol, dur, at) {
  const g = ac.createGain(), t = ac.currentTime + at;
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(.02, dur / 4));
  g.gain.exponentialRampToValueAtTime(.0001, t + dur); g.connect(out); return [g, t];
}
export function tone(f, dur, { type = 'sine', to = f, vol = .3, at = 0 } = {}) {
  if (!ac) return; const [g, t] = env(vol, dur, at), o = ac.createOscillator();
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
  bells: (n = 10) => { for (let i = 0; i < n; i++) [2100, 2830, 3570].forEach(f => tone(f, .16, { vol: .045, at: i * .2 })); },
};
export function music(on) {
  clearInterval(beatTimer); if (!on || !ac) return;
  const bass = [110, 110, 165, 110, 131, 131, 196, 147], lead = [440, 0, 523, 659, 0, 587, 523, 0, 440, 440, 0, 659, 784, 0, 659, 587];
  let i = 0; const tick = () => {
    if (i % 4 === 0) tone(150, .2, { to: 40, vol: .7 });
    if (i % 4 === 2) noise(.12, { from: 2500, to: 1200, vol: .25, type: 'bandpass' });
    noise(.04, { from: 8000, vol: .07, type: 'highpass' });
    if (i % 2 === 0) tone(bass[(i / 2) % 8], .2, { type: 'sawtooth', vol: .12 });
    const l = lead[i % 16]; if (l) tone(l, .14, { type: 'square', vol: .06 }); i++;
  }; tick(); beatTimer = setInterval(tick, 125);
}
// Clear voices first. The robot feel comes from a mild pitch drop and radio blips, not from a muddy voice.
const CLEAR = ['Daniel', 'Aaron', 'Evan', 'Tom', 'Alex', 'Nathan', 'Arthur', 'Gordon', 'Samantha', 'Karen', 'Moira', 'Reed', 'Rocko', 'Fred'];
export function voices() {
  if (!('speechSynthesis' in window)) return [];
  const all = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang)), good = v => /premium|enhanced/i.test(v.name + v.voiceURI) ? 0 : 1;
  return CLEAR.flatMap(n => all.filter(v => v.name.startsWith(n)).sort((a, b) => good(a) - good(b)));
}
export function speak(text) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel(); const list = voices(), voice = list.find(v => v.voiceURI === S.voice) || list[0];
  tone(620, .07, { type: 'square', vol: .05 }); tone(930, .09, { type: 'square', vol: .05, at: .08 });
  setTimeout(() => { const u = new SpeechSynthesisUtterance(text); if (voice) u.voice = voice; u.lang = voice?.lang || 'en-US'; u.pitch = .72; u.rate = .9; speechSynthesis.speak(u); }, 170);
}
export const hush = () => { if ('speechSynthesis' in window) speechSynthesis.cancel(); };
