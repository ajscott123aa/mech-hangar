// Power, evolutions and big friendly numbers. "hit" is what one punch is worth at that evolution.
// Tuned for auto-tap alone: about 30 seconds, 4, 15, 40, 90 then 180 minutes. Tapping and missions are much faster.
const EVO = [['Rookie frame', 0, 25], ['Iron spark', 5e3, 560], ['Blade storm', 1e6, 1.5e5], ['Sky breaker', 1e9, 5.6e7], ['Titan crown', 1e12, 2.5e10], ['Star forge', 1e15, 1.25e13], ['Golden legend', 1e18, 1.25e16]];
export const info = l => l <= 6 ? { name: EVO[l][0], at: EVO[l][1], hit: EVO[l][2] } : { name: `Golden legend ${l - 5}`, at: 10 ** (18 + 3 * (l - 6)), hit: 1.25 * 10 ** (16 + 3 * (l - 6)) };
export const levelOf = p => { let l = 0; while (l < 90 && p >= info(l + 1).at) l++; return l; };
const BIG = ['', 'Thousand', 'Million', 'Billion', 'Trillion', 'Quadrillion', 'Quintillion', 'Sextillion', 'Septillion', 'Octillion', 'Nonillion', 'Decillion', 'Undecillion', 'Duodecillion', 'Tredecillion', 'Quattuordecillion', 'Quindecillion', 'Sexdecillion', 'Septendecillion', 'Octodecillion', 'Novemdecillion', 'Vigintillion'];
export function fmt(n) { if (n < 1e6) return Math.floor(n).toLocaleString('en-US'); const g = Math.min(BIG.length - 1, Math.floor(Math.log10(n * 1.0000001) / 3)), v = n / 10 ** (g * 3); return `${v < 10 ? (Math.floor(v * 100 + 1e-6) / 100).toFixed(2) : v < 100 ? (Math.floor(v * 10 + 1e-6) / 10).toFixed(1) : Math.floor(v).toLocaleString('en-US')} ${BIG[g]}`; }
export const progress = p => { const l = levelOf(p), a = info(l).at, b = info(l + 1).at; return Math.min(1, (p - a) / (b - a)); };
export const autoRate = l => 3 + Math.min(l, 6) * .2; // punches a second
export const autoGain = l => info(l).hit * autoRate(l) * 2.1; // power a second, on average
export const missionPay = p => { const l = levelOf(p); return Math.max((info(l + 1).at - info(l).at) * .15, info(l).hit * 150); };
