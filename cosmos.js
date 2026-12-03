// Космос шейдерлері мен материалдар кітапханасы: шу, планета, атмосфера, күн, жарқыл-спрайт, энергия өрісі, қалқан, плазма.
import * as THREE from 'three';

/* ---------- GLSL: симплекс-шу және fbm ---------- */
export const NOISE_GLSL = `
vec3 mod289(vec3 x){ return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x){ return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x){ return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r){ return 1.79284291400159 - 0.85373472095314 * r; }
float snoise(vec3 v){
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0); const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy)); vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz); vec3 l = 1.0 - g; vec3 i1 = min(g.xyz, l.zxy); vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx; vec3 x2 = x0 - i2 + C.yyy; vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857; vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z); vec4 x_ = floor(j * ns.z); vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy; vec4 y = y_ * ns.x + ns.yyyy; vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy); vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0; vec4 s1 = floor(b1) * 2.0 + 1.0; vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy; vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x); vec3 p1 = vec3(a0.zw, h.y); vec3 p2 = vec3(a1.xy, h.z); vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0); m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}
float fbm(vec3 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * snoise(p); p *= 2.02; a *= 0.5; } return s; }
float fbm3(vec3 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 3; i++) { s += a * snoise(p); p *= 2.03; a *= 0.5; } return s; }
`;

const col3 = c => new THREE.Color(c);

/* ---------- Планета: жолақтар/материктер, түнгі шамдар, атмосфера жиегі ---------- */
export function planetMaterial({ colA = 0x1a2740, colB = 0x4a7ab0, rim = 0x7fc8ff, bands = 0, scale = 1.6, lights = 0, seed = 1, rimPow = 3 } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColA: { value: col3(colA) }, uColB: { value: col3(colB) }, uRim: { value: col3(rim) }, uSun: { value: new THREE.Vector3(1, 0.2, 0.4) },
      uBands: { value: bands }, uScale: { value: scale }, uLights: { value: lights }, uSeed: { value: seed }, uRimPow: { value: rimPow }
    },
    vertexShader: `varying vec3 vN; varying vec3 vP; varying vec3 vW;
      void main(){ vP = position; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: NOISE_GLSL + `
      uniform vec3 uColA, uColB, uRim, uSun; uniform float uBands, uScale, uLights, uSeed, uRimPow; varying vec3 vN; varying vec3 vP; varying vec3 vW;
      void main(){
        vec3 N = normalize(vN), V = normalize(cameraPosition - vW), L = normalize(uSun);
        float diff = max(dot(N, L), 0.0);
        float n = fbm(vP * uScale + uSeed);
        float band = uBands > 0.0 ? 0.5 + 0.5 * sin(vP.y * uBands + n * 2.6) : 0.5 + 0.5 * n;
        vec3 surf = mix(uColA, uColB, clamp(band, 0.0, 1.0));
        float night = smoothstep(0.2, -0.12, dot(N, L));
        float city = smoothstep(0.58, 0.7, fbm(vP * 7.0 + uSeed * 3.0)) * night * uLights;
        float fres = pow(1.0 - max(dot(N, V), 0.0), uRimPow);
        vec3 col = surf * (0.1 + 1.05 * diff) + vec3(1.0, 0.8, 0.45) * city * 1.5 + uRim * fres * (0.3 + 0.9 * diff);
        gl_FragColor = vec4(col, 1.0);
      }`
  });
}

/* ---------- Атмосфера / ореол: үлкен сфера, жиегінде жарқырайды (аддитив) ---------- */
export function haloMaterial(color, power = 2.4, intensity = 1.0) {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: col3(color) }, uPow: { value: power }, uInt: { value: intensity } },
    vertexShader: `varying vec3 vN; varying vec3 vW; void main(){ vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 uColor; uniform float uPow, uInt; varying vec3 vN; varying vec3 vW;
      void main(){ vec3 V = normalize(cameraPosition - vW); float f = pow(1.0 - abs(dot(normalize(vN), V)), uPow); gl_FragColor = vec4(uColor * f * uInt, f * uInt); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
  });
}

/* ---------- Күн: шудан тұратын қызған бет ---------- */
export function sunMaterial(colA = 0xff9a3c, colB = 0xffe7b0) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uColA: { value: col3(colA) }, uColB: { value: col3(colB) } },
    vertexShader: `varying vec3 vP; varying vec3 vN; varying vec3 vW; void main(){ vP = position; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: NOISE_GLSL + `
      uniform float uTime; uniform vec3 uColA, uColB; varying vec3 vP; varying vec3 vN; varying vec3 vW;
      void main(){ float n = fbm(vP * 2.4 + vec3(0.0, uTime * 0.12, 0.0)); float m = smoothstep(-0.4, 0.7, n);
        vec3 V = normalize(cameraPosition - vW); float f = pow(1.0 - max(dot(normalize(vN), V), 0.0), 2.0);
        vec3 c = mix(uColA, uColB, m) * (1.4 + 0.6 * m) + uColA * f * 1.2; gl_FragColor = vec4(c, 1.0); }`
  });
}

/* ---------- Жарқыл-спрайт (корона, жарық дақтары) ---------- */
let glowTex;
export function glowTexture() {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.18, 'rgba(255,255,255,.55)');
  grad.addColorStop(0.5, 'rgba(255,255,255,.12)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  glowTex = new THREE.CanvasTexture(c);
  return glowTex;
}
export function glowSprite(color, size, opacity = 0.8) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.scale.setScalar(size);
  return s;
}

/* ---------- Плазмалық түтік: бойымен жүгіретін импульстері бар (uProg — сызылу, uTime — қозғалыс) ---------- */
export function plasmaMaterial(color = 0x7ff0d0, { dash = 6, speed = 0.6, intensity = 1.6 } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: col3(color) }, uTime: { value: 0 }, uProg: { value: 1 }, uDash: { value: dash }, uSpeed: { value: speed }, uInt: { value: intensity }, uAlpha: { value: 1 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 uColor; uniform float uTime, uProg, uDash, uSpeed, uInt, uAlpha; varying vec2 vUv;
      void main(){ if (vUv.x > uProg) discard; float p = fract(vUv.x * uDash - uTime * uSpeed); float pulse = smoothstep(0.0, 0.08, p) * smoothstep(0.55, 0.1, p);
        float a = (0.25 + 0.9 * pulse) * uAlpha; gl_FragColor = vec4(uColor * uInt * (0.5 + pulse), a); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
  });
}

/* ---------- Алты бұрышты энергия қалқаны: попадания толқыны (uHits: vec4[8], xyz — бағыт, w — уақыт 0…1) ---------- */
export function hexShieldMaterial(color = 0x7ff0d0) {
  const hits = Array.from({ length: 8 }, () => new THREE.Vector4(0, 1, 0, 2));
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: col3(color) }, uTime: { value: 0 }, uAlpha: { value: 1 }, uHits: { value: hits } },
    vertexShader: `varying vec3 vP; varying vec3 vN; varying vec3 vW; void main(){ vP = normalize(position); vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 uColor; uniform float uTime, uAlpha; uniform vec4 uHits[8]; varying vec3 vP; varying vec3 vN; varying vec3 vW;
      float hexd(vec2 p){ p = abs(p); return max(dot(p, vec2(0.866, 0.5)), p.y); }
      void main(){
        vec3 V = normalize(cameraPosition - vW); float f = pow(1.0 - abs(dot(normalize(vN), V)), 2.2);
        vec2 uv = vec2(atan(vP.z, vP.x) * 3.2, vP.y * 5.0);
        vec2 g = vec2(1.0, 1.732); vec2 a = mod(uv, g) - g * 0.5; vec2 b = mod(uv - g * 0.5, g) - g * 0.5;
        vec2 gv = dot(a, a) < dot(b, b) ? a : b; float edge = smoothstep(0.43, 0.5, hexd(gv));
        float hit = 0.0; for (int i = 0; i < 8; i++) { vec4 h = uHits[i]; if (h.w < 1.0) { float d = acos(clamp(dot(vP, normalize(h.xyz)), -1.0, 1.0)); hit += smoothstep(0.12, 0.0, abs(d - h.w * 1.1)) * (1.0 - h.w); } }
        float a2 = (edge * (0.18 + hit * 1.6) + f * 0.55 + hit * 0.4) * uAlpha;
        gl_FragColor = vec4(uColor * (0.6 + hit * 2.0 + f), a2); }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending
  });
}
