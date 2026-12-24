const LOUD = .95; let ac, out, nbuf, bus;
export function unlock() {
  if (!ac) {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const lim = ac.createDynamicsCompressor(); lim.threshold.value = -5; lim.ratio.value = 14; lim.attack.value = .002; lim.release.value = .12; lim.connect(ac.destination);
    out = ac.createDynamicsCompressor();
    const g = ac.createGain(); g.gain.value = .8; out.connect(g); g.connect(lim);
    bus = ac.createGain(); bus.gain.value = LOUD; bus.connect(lim);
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
// Robot chatter, played through the same system as everything else so nothing cuts it off. The words are in the caption.
let chat = [], src = null;
function chatter(text) {
  if (!ac) return; const n = Math.min(16, Math.max(3, Math.round(text.length / 4))); let at = .03;
  for (let i = 0; i < n; i++) { const c = text.charCodeAt((i * 7) % text.length), f = 105 + (c % 12) * 9 + (i === n - 1 ? (/\?/.test(text) ? 60 : -25) : 0), d = .065 + (c % 3) * .025, t = ac.currentTime + at, o = ac.createOscillator(), q = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * (c % 2 ? 1.18 : .88), t + d); q.type = 'bandpass'; q.Q.value = 3; q.frequency.setValueAtTime(500 + (c % 7) * 190, t); q.frequency.linearRampToValueAtTime(700 + (c % 5) * 260, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.75, t + .01); g.gain.linearRampToValueAtTime(0, t + d); o.connect(q); q.connect(g); g.connect(out); o.start(t); o.stop(t + d + .02); chat.push(o); at += d + (c % 5 === 0 ? .07 : .02); }
}
export function hush() { for (const o of chat) try { o.stop(); } catch {} chat = []; try { src?.n?.stop(); } catch {} src = null; }

export const engine = () => ({ ac, bus, nbuf });
const duck = s => { if (!ac) return; const g = bus.gain, t = ac.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(LOUD * .45, t, .05); g.setTargetAtTime(LOUD, t + s, .3); };
// Recorded voice, if voice/manifest.json lists a clip for the line; robot chatter otherwise.
let clips = null; const cache = {};
fetch('voice/manifest.json').then(r => r.ok ? r.json() : []).then(l => { clips = new Set(l); }).catch(() => { clips = new Set(); });
export async function speak(id, text) {
  hush(); if (!ac) return; if (!clips?.has(id)) { duck(1); chatter(text); return; }
  const me = src = {}; try { const b = cache[id] ||= await fetch(`voice/${id}.mp3`).then(r => r.arrayBuffer()).then(d => ac.decodeAudioData(d)); if (src !== me) return; const n = ac.createBufferSource(); n.buffer = b; n.connect(out); n.start(); me.n = n; duck(b.duration); } catch { chatter(text); }
}
