// Рендер-конвейер «Космос»: свечение → тонмаппинг → «кино»-проход (аберрация, виньетка, зерно, линза гравитации, гиперпрыжок).
// Сонымен қатар автокачество: кадр уақытына қарай бөлшек саны мен пиксель масштабы төмендейді.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const CinemaShader = {
  uniforms: {
    tDiffuse: { value: null }, uTime: { value: 0 }, uAberr: { value: 0.0016 }, uVig: { value: 0.42 }, uGrain: { value: 0.035 },
    uLens: { value: new THREE.Vector3(0.5, 0.5, 0) }, uAspect: { value: 1.6 }, uWarp: { value: 0 }, uFlash: { value: 0 }, uGlitch: { value: 0 }
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float uTime, uAberr, uVig, uGrain, uAspect, uWarp, uFlash, uGlitch; uniform vec3 uLens; varying vec2 vUv;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      vec2 uv = vUv;
      if (uLens.z > 0.0001) {                       // гравитациялық линза: нүкте маңында бейне иіледі
        vec2 d = uv - uLens.xy; d.x *= uAspect;
        vec2 off = d / (dot(d, d) + 0.015) * uLens.z * 0.012; off.x /= uAspect;
        uv -= off;
      }
      if (uGlitch > 0.001) {                        // қадам ауысқандағы глитч: көлденең жолақтар ығысады
        float row = floor(uv.y * 34.0); float r = hash(vec2(row, floor(uTime * 40.0)));
        uv.x += (r - 0.5) * 0.07 * uGlitch * step(0.66, r);
      }
      vec2 dir = uv - 0.5;
      vec3 col;
      if (uWarp > 0.002) {                          // гиперсекіріс: центрге радиалды бұлдырау
        float w = uWarp * 0.24; col = vec3(0.0);
        for (int i = 0; i < 10; i++) { float s = float(i) / 9.0; col += texture2D(tDiffuse, uv - dir * s * w).rgb; }
        col /= 10.0; col *= 1.0 + uWarp * 0.6;
      } else {
        vec2 ca = dir * uAberr + vec2(uGlitch * 0.007, 0.0);
        col = vec3(texture2D(tDiffuse, uv + ca).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - ca).b);
      }
      col *= 1.0 - uVig * smoothstep(0.25, 0.95, length(dir));
      col += (hash(uv * vec2(1920.0, 1080.0) + uTime) - 0.5) * uGrain;
      col += uFlash;
      gl_FragColor = vec4(col, 1.0);
    }`
};

export function createPost(renderer, scene, camera, { bloom = [0.38, 0.6, 0.84] } = {}) {
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(1, 1), ...bloom);
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());
  const cinema = new ShaderPass(CinemaShader);
  composer.addPass(cinema);
  const u = cinema.uniforms;
  const baseBloom = bloom[0];
  return {
    composer, bloomPass, cinema,
    setSize(w, h, pr) { composer.setPixelRatio(pr); composer.setSize(w, h); u.uAspect.value = w / h; },
    // vel: скролл жылдамдығы (0…1), warp: гиперсекіріс (0…1), lens: [x, y, күш], flash: ақ жарқыл
    update({ time = 0, vel = 0, warp = 0, lens = null, flash = 0, glitch = 0 } = {}) {
      u.uTime.value = time % 100;
      u.uAberr.value = 0.0016 + vel * 0.006;
      u.uWarp.value = warp;
      u.uFlash.value = flash;
      u.uGlitch.value = glitch;
      if (lens) u.uLens.value.set(lens[0], lens[1], lens[2]); else u.uLens.value.z = 0;
      bloomPass.strength = baseBloom + warp * 0.6 + vel * 0.15;
    },
    render() { composer.render(); }
  };
}

/* ---------- Автокачество ---------- */
export const TIERS = {
  high: { pixelRatio: 1.75, particles: 1.0 },
  med: { pixelRatio: 1.25, particles: 0.6 },
  low: { pixelRatio: 1.0, particles: 0.3 }
};

export function createQuality(renderer, onChange) {
  let tier = 'med';
  try {
    const gl = renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const name = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    if (innerWidth < 900 || (navigator.hardwareConcurrency || 8) <= 4) tier = 'low';
    else if (/NVIDIA|GeForce|Radeon RX|Apple M|RTX/i.test(name)) tier = 'high';
  } catch (e) { /* әдепкі med */ }
  if (/[?&]q=(high|med|low)/.test(location.search)) tier = RegExp.$1;
  const state = { tier, ...TIERS[tier], fps: 60 };
  let frames = 0, acc = 0, last = performance.now(), locked = /[?&]q=/.test(location.search);
  const set = t => { state.tier = t; Object.assign(state, TIERS[t]); onChange && onChange(state); };
  // Әр кадрда шақырылады: орташа кадр уақыты 24 мс-тан артса, деңгей төмендейді
  state.tick = () => {
    const now = performance.now(), dt = now - last; last = now;
    if (dt > 250) return;                                   // фондағы / жасырын бет кадрларын санамаймыз
    acc += dt; frames++;
    if (frames >= 90) {
      state.fps = 1000 / (acc / frames);
      if (!locked && state.fps < 42) { if (state.tier === 'high') set('med'); else if (state.tier === 'med') set('low'); }
      frames = 0; acc = 0;
    }
  };
  state.set = set;
  return state;
}
