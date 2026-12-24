// Everything personal lives here, in this iPad's local storage. Nothing is uploaded.
const KEY = 'mech.v1';
const blank = { name: '', code: '', face: null, mech: '', paint: 0, finish: 0, helmet: 0, power: 100, level: 0, auto: 1, last: 0, missions: 0, refused: 0, strict: 1, music: 1 };
let saved = {};
try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch {}
export const S = Object.assign({}, blank); for (const k in blank) if (saved[k] !== undefined) S[k] = saved[k];
export const save = () => localStorage.setItem(KEY, JSON.stringify(S));
// Back to "just delivered": keeps the pilot's name and code, forgets the test face and all progress.
export const seal = () => { const { name, code, strict, music } = S; Object.assign(S, blank, { name, code, strict, music }); save(); };
export const erase = () => { Object.assign(S, blank); localStorage.removeItem(KEY); };
