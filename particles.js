// GPU-бөлшектер: бір нүкте жүйесі, пішіндер арасында жұмсақ ауысу, ағын шуы.
// Бәрі уақыт пен күйдің таза функциясы: скролл алға-артқа жүргенде бөлшектер «секірмейді».
import * as THREE from 'three';
import { NOISE_GLSL } from './cosmos.js';

const mulberry = seed => () => {
  seed |= 0; seed = seed + 0x6D2B79F5 | 0;
  let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};
const hexToRgb = n => [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];

/* ---------- Пішін жасау: fn(i, rnd) → {x,y,z, c (hex), g (жарқырау)} ---------- */
export function buildShape(count, fn, seed = 1) {
  const rnd = mulberry(seed), pos = new Float32Array(count * 3), col = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const o = fn(i, rnd);
    pos[i * 3] = o.x; pos[i * 3 + 1] = o.y; pos[i * 3 + 2] = o.z;
    const [r, g, b] = hexToRgb(o.c ?? 0xffffff), k = o.g ?? 1;
    col[i * 3] = r * k; col[i * 3 + 1] = g * k; col[i * 3 + 2] = b * k;
  }
  return { pos, col };
}

// Дайын генераторлар (әрқайсысы fn қайтарады)
export const gen = {
  sphere: (r, c, o = {}) => (i, rnd) => { const u = rnd() * 2 - 1, th = rnd() * Math.PI * 2, s = Math.sqrt(1 - u * u), rr = r * Math.cbrt(o.solid ? rnd() : 1 - rnd() * (o.thick ?? 0.15)); return { x: s * Math.cos(th) * rr, y: u * rr, z: s * Math.sin(th) * rr, c: typeof c === 'function' ? c(i, rnd) : c, g: o.g }; },
  disc: (rIn, rOut, thick, c, o = {}) => (i, rnd) => { const a = rnd() * Math.PI * 2, r = Math.sqrt(rIn * rIn + rnd() * (rOut * rOut - rIn * rIn)); return { x: Math.cos(a) * r, y: (rnd() - 0.5) * thick, z: Math.sin(a) * r, c: typeof c === 'function' ? c(a, r, rnd) : c, g: o.g }; },
  torus: (R, r, c, o = {}) => (i, rnd) => { const a = rnd() * Math.PI * 2, b = rnd() * Math.PI * 2, rr = r * Math.sqrt(rnd()); return { x: (R + rr * Math.cos(b)) * Math.cos(a), y: rr * Math.sin(b), z: (R + rr * Math.cos(b)) * Math.sin(a), c: typeof c === 'function' ? c(a, b, rnd) : c, g: o.g }; },
  box: (w, h, d, c, o = {}) => (i, rnd) => ({ x: (rnd() - 0.5) * w, y: (rnd() - 0.5) * h, z: (rnd() - 0.5) * d, c: typeof c === 'function' ? c(i, rnd) : c, g: o.g }),
  // Құм сағаты көлемі: жоғарғы және төменгі конустар
  hourglass: (halfH, rMax, neck, fillTop, fillBot, c, o = {}) => (i, rnd) => {
    const top = i % 2 === 0, k = Math.sqrt(rnd()), a = rnd() * Math.PI * 2;
    const fill = top ? fillTop : fillBot, hRange = halfH * fill;
    const y = top ? neck * 0.1 + rnd() * hRange : -(halfH - rnd() * hRange);
    const rb = neck + (rMax - neck) * Math.pow(Math.abs(y) / halfH, 0.8);
    return { x: Math.cos(a) * rb * k * 0.9, y, z: Math.sin(a) * rb * k * 0.9, c: typeof c === 'function' ? c(y, rnd) : c, g: o.g };
  }
};

/* ---------- Бөлшек жүйесі ---------- */
export function createParticles({ count = 30000, size = 1.6, noise = 0.06 } = {}) {
  const geo = new THREE.BufferGeometry();
  const A = { pos: new Float32Array(count * 3), col: new Float32Array(count * 3) };
  const B = { pos: new Float32Array(count * 3), col: new Float32Array(count * 3) };
  const seed = new Float32Array(count);
  const rnd = mulberry(42);
  for (let i = 0; i < count; i++) seed[i] = rnd();
  const attrs = {
    aPosA: new THREE.BufferAttribute(A.pos, 3), aPosB: new THREE.BufferAttribute(B.pos, 3),
    aColA: new THREE.BufferAttribute(A.col, 3), aColB: new THREE.BufferAttribute(B.col, 3),
    aSeed: new THREE.BufferAttribute(seed, 1)
  };
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));   // three.js үшін формалды
  Object.entries(attrs).forEach(([k, a]) => geo.setAttribute(k, a));

  const material = new THREE.ShaderMaterial({
    uniforms: { uMorph: { value: 0 }, uTime: { value: 0 }, uSize: { value: size }, uPixel: { value: 1 }, uNoise: { value: noise }, uVel: { value: 0 }, uPointer: { value: new THREE.Vector4(0, 0, 0, 0) }, uAlpha: { value: 1 }, uTint: { value: new THREE.Vector4(1, 1, 1, 0) } },
    vertexShader: NOISE_GLSL + `
      attribute vec3 aPosA, aPosB, aColA, aColB; attribute float aSeed;
      uniform float uMorph, uTime, uSize, uPixel, uNoise, uVel, uAlpha; uniform vec4 uPointer, uTint;
      varying vec3 vC; varying float vA;
      void main(){
        float m = smoothstep(0.0, 1.0, clamp((uMorph - aSeed * 0.34) / 0.66, 0.0, 1.0));
        vec3 p = mix(aPosA, aPosB, m);
        p.y += sin(m * 3.14159) * (aSeed - 0.5) * 1.4;
        vec3 q = p * 0.75 + vec3(uTime * 0.12, 0.0, aSeed * 9.0);
        vec3 flow = vec3(snoise(q), snoise(q + 17.0), snoise(q + 33.0));
        p += flow * uNoise * (1.0 + sin(m * 3.14159) * 3.0);
        if (uPointer.w > 0.0) { vec3 d = p - uPointer.xyz; float r = length(d); p += normalize(d + 1e-4) * uPointer.w * 0.8 * smoothstep(1.6, 0.0, r); }
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uSize * uPixel * (300.0 / -mv.z) * (0.55 + aSeed * 0.9) * (1.0 + uVel * 1.5);
        vC = mix(mix(aColA, aColB, m), uTint.rgb * (0.6 + 0.8 * aSeed), uTint.a); vA = uAlpha * (0.5 + 0.5 * aSeed);
      }`,
    fragmentShader: `varying vec3 vC; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d); gl_FragColor = vec4(vC, a * a * vA); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
  });
  const points = new THREE.Points(geo, material);
  points.frustumCulled = false;

  return {
    object: points, count,
    // Екі пішінді (A → B) орнату: тек қадам ауысқанда шақырылады
    setPair(a, b) {
      A.pos.set(a.pos); A.col.set(a.col); B.pos.set(b.pos); B.col.set(b.col);
      ['aPosA', 'aPosB', 'aColA', 'aColB'].forEach(k => { attrs[k].needsUpdate = true; });
    },
    update({ time = 0, morph = 0, vel = 0, pixelRatio = 1, scale = 1, pointer = null, alpha = 1, tint = null } = {}) {
      const u = material.uniforms;
      u.uTime.value = time; u.uMorph.value = morph; u.uVel.value = vel; u.uPixel.value = pixelRatio; u.uAlpha.value = alpha;
      if (tint) u.uTint.value.set(tint[0], tint[1], tint[2], tint[3]); else u.uTint.value.w = 0;
      if (pointer) u.uPointer.value.set(pointer.x, pointer.y, pointer.z, pointer.w ?? 1); else u.uPointer.value.w = 0;
      geo.setDrawRange(0, Math.max(1, Math.floor(count * scale)));
    }
  };
}
