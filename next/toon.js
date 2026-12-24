import * as T from 'three';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';
import { mergeVertices, toCreasedNormals } from '../vendor/BufferGeometryUtils.js';
const ramp = new T.DataTexture(new Uint8Array([95, 170, 255, 255]), 4, 1, T.RedFormat); ramp.minFilter = ramp.magFilter = T.NearestFilter; ramp.needsUpdate = true;
export const toon = (color, o = {}) => new T.MeshToonMaterial({ color, gradientMap: ramp, ...o });
// Ink outline: a slightly swollen black copy, seen from the inside.
const hullMat = {}; const hull = w => hullMat[w] ||= (() => { const m = new T.MeshBasicMaterial({ color: '#0a0b12', side: T.BackSide }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normal * ${w.toFixed(3)};`); }; m.customProgramCacheKey = () => 'ink' + w; return m; })();
export function ink(mesh, w = .04) { const g = new T.BufferGeometry().setAttribute('position', mesh.geometry.attributes.position.clone()); if (mesh.geometry.index) g.setIndex(mesh.geometry.index.clone()); const h = mergeVertices(g, 1e-3); h.computeVertexNormals(); const o = new T.Mesh(h, hull(w)); o.userData.ink = true; mesh.add(o); return mesh; }
// A chamfered block that can taper (tx, tz: size of the top compared with the bottom) and lean forward (sh).
export function blk(w, h, d, { tx = 1, tz = 1, sh = 0, r = .07 } = {}) { let g = new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2.2, h / 2.2, d / 2.2)); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g.clearGroups(); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = p.getY(i) / h + .5; p.setX(i, p.getX(i) * (1 + (tx - 1) * k)); p.setZ(i, p.getZ(i) * (1 + (tz - 1) * k) + sh * k); } g = g.index ? g.toNonIndexed() : g; return toCreasedNormals(g, .5); }
