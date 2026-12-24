// On-device face recognition. Video frames never leave the iPad.
import { S } from './store.js';
let api, ready, stream; export const video = document.getElementById('cam');
export function load() {
  return ready ||= (async () => {
    api = await import('../vendor/face-api.esm.js'); await api.tf.setBackend('webgl').catch(() => {}); await api.tf.ready();
    const m = new URL('../vendor/models', import.meta.url).href;
    await Promise.all([api.nets.tinyFaceDetector.loadFromUri(m), api.nets.faceLandmark68Net.loadFromUri(m), api.nets.faceRecognitionNet.loadFromUri(m)]);
    const c = document.createElement('canvas'); c.width = c.height = 160; c.getContext('2d').fillRect(0, 0, 160, 160); await api.detectAllFaces(c, opts()); await api.nets.faceRecognitionNet.computeFaceDescriptor(c); // compile shaders early
  })().catch(e => { ready = null; throw e; });
}
const opts = (n = 320) => new api.TinyFaceDetectorOptions({ inputSize: n, scoreThreshold: .5 });
export async function open() {
  if (stream && stream.getVideoTracks()[0].readyState === 'live') { await video.play().catch(() => {}); return; }
  if (!navigator.mediaDevices) throw new Error('no camera');
  const ask = () => navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } } });
  try { stream = await ask(); } catch (e) { if (e.name === 'NotAllowedError' || e.name === 'NotFoundError') throw e; try { navigator.audioSession.type = 'auto'; } catch {} stream = await ask(); }
  video.srcObject = stream; await video.play().catch(() => {});
  for (let i = 0; i < 40 && !video.videoWidth; i++) await new Promise(r => setTimeout(r, 100));
}
export function close() { stream?.getTracks().forEach(t => t.stop()); stream = null; video.srcObject = null; }
export const live = () => !!stream;
// [match below, stranger above]; in between means "keep looking"
const LIMITS = [[.55, .61], [.48, .55], [.43, .49]];
const gap = (a, b) => { let s = 0; for (let i = 0; i < 128; i++) s += (a[i] - b[i]) ** 2; return Math.sqrt(s); };
export function judge(d) {
  if (!S.face?.length) return { dist: 1, who: 'stranger' };
  const n = S.face.map(f => gap(f, d)).sort((a, b) => a - b).slice(0, 3), dist = n.reduce((a, b) => a + b, 0) / n.length, [lo, hi] = LIMITS[S.strict];
  return { dist, who: dist < lo ? 'pilot' : dist > hi ? 'stranger' : 'unsure' };
}
export async function look(far) {
  if (!stream || !video.videoWidth) return [];
  const r = await api.detectAllFaces(video, opts(far ? 512 : 320)).withFaceLandmarks().withFaceDescriptors(), W = video.videoWidth, H = video.videoHeight;
  return r.map(f => { const b = f.detection.box; return { x: b.x / W, y: b.y / H, w: b.width / W, h: b.height / H, score: f.detection.score, d: Array.from(f.descriptor, v => +v.toFixed(4)), ...judge(f.descriptor) }; }).sort((a, b) => b.w * b.h - a.w * a.h);
}
export const same = (a, b) => gap(a, b) < .55;
