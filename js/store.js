// Everything personal lives here, in this iPad's local storage. Nothing is uploaded.
const KEY = 'mech.v1';
const blank = { name: '', code: '', face: null, mech: '', paint: 0, tons: 100, missions: 0, refused: 0, strict: 1, voice: '' };
let saved = {};
try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch {}
export const S = Object.assign({}, blank, saved);
export const save = () => localStorage.setItem(KEY, JSON.stringify(S));
// Back to "just delivered": keeps the pilot's name and code, forgets the test face.
export const seal = () => { const { name, code, strict, voice } = S; Object.assign(S, blank, { name, code, strict, voice }); save(); };
export const erase = () => { Object.assign(S, blank); localStorage.removeItem(KEY); };
