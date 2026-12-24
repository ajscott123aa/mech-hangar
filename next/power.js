// Power, evolutions and big friendly numbers. Every evolution makes each hit worth far more.
export const EVO = [
  { at: 0, hit: 60, name: 'Rookie frame' }, { at: 5e3, hit: 2600, name: 'Iron spark' }, { at: 1e6, hit: 9e5, name: 'Blade storm' }, { at: 1e9, hit: 4e8, name: 'Sky breaker' },
  { at: 1e12, hit: 2e11, name: 'Titan crown' }, { at: 1e15, hit: 9e13, name: 'Star forge' }, { at: 1e18, hit: 5e16, name: 'Golden legend' }];
export const levelOf = p => { let l = 0; EVO.forEach((e, i) => { if (p >= e.at) l = i; }); return l; };
const BIG = ['', 'Thousand', 'Million', 'Billion', 'Trillion', 'Quadrillion', 'Quintillion', 'Sextillion', 'Septillion', 'Octillion'];
export function fmt(n) { if (n < 1e6) return Math.floor(n).toLocaleString('en-US'); const g = Math.min(BIG.length - 1, Math.floor(Math.log10(n) / 3 + 1e-9)), v = n / 10 ** (g * 3); return `${v < 10 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : Math.floor(v)} ${BIG[g]}`; }
export const progress = p => { const l = levelOf(p), n = EVO[l + 1]; return n ? Math.min(1, (p - EVO[l].at) / (n.at - EVO[l].at)) : 1; };
