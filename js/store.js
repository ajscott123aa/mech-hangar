// Everything personal lives here, in this iPad's local storage. Nothing is uploaded.
const KEY = 'mech.v1';
const blank = { name: '', code: '', face: null, mech: '', paint: 0, finish: 0, helmet: 0, power: 100, level: 0, auto: 1, last: 0, missions: 0, done: null, kings: 0, rush: 1, rushBest: 0, slips: 0, refused: 0, strict: 1, music: 1 };
let saved = {};
try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch {}
export const S = Object.assign({}, blank); for (const k in blank) if (saved[k] !== undefined) S[k] = saved[k];
// Older saves only counted missions in total.
if (!Array.isArray(S.done)) S.done = [0, 1, 2, 3].map(i => Math.floor((S.missions + 3 - i) / 4)).concat(0);
export const save = () => localStorage.setItem(KEY, JSON.stringify(S));
// Back to "just delivered": keeps the pilot's name and code, forgets the test face and all progress.
export const seal = () => { const { name, code, strict, music } = S; Object.assign(S, blank, { name, code, strict, music, done: [0, 0, 0, 0, 0] }); save(); };
export const erase = () => { Object.assign(S, blank, { done: [0, 0, 0, 0, 0] }); localStorage.removeItem(KEY); };
