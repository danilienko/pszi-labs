// Бөлшек сахналарына арналған ортақ көмекшілер (лаба №1-5): қарапайым генераторлар және пішін жұбын басқару.
import { THREE } from '../kit3d.js';
import { createParticles, buildShape } from '../particles.js';

export const hsh = (i, s = 0) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
export const GAIN = 0.4;

// Сфера қабығы (r — радиус, thick — қалыңдық үлесі); u — биіктік бойынша -1…1
export function shell(rnd, r, thick = 0.4, c = [0, 0, 0]) {
  const u = rnd() * 2 - 1, th = rnd() * Math.PI * 2, s = Math.sqrt(1 - u * u), rr = r * (1 - rnd() * thick);
  return { x: c[0] + s * Math.cos(th) * rr, y: c[1] + u * rr, z: c[2] + s * Math.sin(th) * rr, u };
}
// Торус (R — үлкен радиус, r — түтік радиусы); rx/rz — бұру
export function torus(rnd, R, r, rx = 0, rz = 0, c = [0, 0, 0]) {
  const a = rnd() * Math.PI * 2, b = rnd() * Math.PI * 2, rr = r * Math.sqrt(rnd());
  let x = (R + rr * Math.cos(b)) * Math.cos(a), z = (R + rr * Math.cos(b)) * Math.sin(a), y = rr * Math.sin(b);
  let y2 = y * Math.cos(rx) - z * Math.sin(rx), z2 = y * Math.sin(rx) + z * Math.cos(rx);
  const x2 = x * Math.cos(rz) - y2 * Math.sin(rz), y3 = x * Math.sin(rz) + y2 * Math.cos(rz);
  return { x: c[0] + x2, y: c[1] + y3, z: c[2] + z2, a };
}
// Қорап (беті мен көлемі), центрі c
export function box(rnd, w, h, d, c = [0, 0, 0], surf = 0.7) {
  let x = (rnd() - 0.5) * w, y = (rnd() - 0.5) * h, z = (rnd() - 0.5) * d;
  if (rnd() < surf) { const f = Math.floor(rnd() * 6); if (f < 2) x = (f ? 0.5 : -0.5) * w; else if (f < 4) y = (f === 3 ? 0.5 : -0.5) * h; else z = (f === 5 ? 0.5 : -0.5) * d; }
  return { x: c[0] + x, y: c[1] + y, z: c[2] + z };
}
// Шаң: барлық пішінде бір орында (i % 9 === 0)
export const dustAt = (i, c = 0x5fd4ff, rMin = 3.6, rSpan = 2.4) => {
  const u = hsh(i, 1) * 2 - 1, th = hsh(i, 2) * Math.PI * 2, s = Math.sqrt(1 - u * u), r = rMin + hsh(i, 3) * rSpan;
  return { x: s * Math.cos(th) * r, y: u * r * 0.8, z: s * Math.sin(th) * r, c, g: (0.5 + hsh(i, 4) * 0.5) * GAIN };
};
export const withDust = (fn, c) => (i, rnd) => (i % 9 === 0 ? dustAt(i, c) : fn(i, rnd));

// Бөлшек жүйесі + пішін жұбы (қадам ауысқанда ғана жаңа буфер)
export function particleStage({ parent, count = 28000, size = 0.12, noise = 0.04, shapes, quality, renderer, eager = 2 }) {
  const P = createParticles({ count, size, noise });
  parent.add(P.object);
  const cache = shapes.map((f, i) => (i < eager ? f() : null));
  const get = k => cache[k] ?? (cache[k] = shapes[k]());
  let pairK = -1;
  return {
    P, get,
    update(f, t, tint = null) {
      const k = Math.min(shapes.length - 2, Math.max(0, Math.floor(f)));
      if (k !== pairK) { P.setPair(get(k), get(k + 1)); pairK = k; }
      P.update({ time: t, morph: f - k, vel: 0, pixelRatio: renderer.getPixelRatio(), scale: quality.particles, tint });
    }
  };
}
export { buildShape };

// Түс көмекшісі: шарлар шоғыры (орталық c, радиус r), белгілі индекс үлесі үшін
export const cluster = (rnd, c, r) => shell(rnd, r, 1, c);
