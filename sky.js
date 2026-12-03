// Космос аспаны: процедурлі тұман, үш қабат жұлдыз (параллакс), алыстағы планета.
import * as THREE from 'three';
import { NOISE_GLSL, haloMaterial } from './cosmos.js';

export function createSky(scene, { palette = [0x2a6cff, 0x5fd4ff, 0x7a3cff], base = 0x070a0c, intensity = 1, planet = null, plain = false } = {}) {
  // plain: бір түсті фон, тұман да жұлдыз да жоқ (барлық беттерде бірдей)
  if (plain) return { group: new THREE.Group(), neb: null, setPixelRatio() {}, setPalette() {}, update() {} };
  const group = new THREE.Group();
  scene.add(group);

  /* Тұман: кері сфера, view-бағыт бойынша fbm */
  const neb = new THREE.Mesh(new THREE.SphereGeometry(90, 32, 16), new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uScroll: { value: 0 }, uBase: { value: new THREE.Color(base) }, uC1: { value: new THREE.Color(palette[0]) }, uC2: { value: new THREE.Color(palette[1]) }, uC3: { value: new THREE.Color(palette[2]) }, uInt: { value: intensity } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: NOISE_GLSL + `uniform float uTime, uScroll, uInt; uniform vec3 uBase, uC1, uC2, uC3; varying vec3 vDir;
      void main(){
        vec3 d = normalize(vDir); vec3 q = d * 2.3 + vec3(uScroll * 0.06, uTime * 0.004, uScroll * 0.02);
        float n = fbm3(q) * 0.5 + 0.5 + 0.14 * fbm3(q * 5.5 + 1.0);
        float ridge = 1.0 - abs(fbm3(q * 1.8 + 3.0));
        float dust = smoothstep(0.45, 0.85, fbm3(q * 3.2 + 11.0) * 0.5 + 0.5);
        float cloud = smoothstep(0.30, 0.85, n);
        vec3 col = uBase;
        col += uC1 * cloud * cloud * 0.26 * uInt;
        col += uC2 * pow(ridge, 5.0) * smoothstep(0.25, 0.7, cloud) * 0.85 * uInt;
        col += uC3 * pow(n, 3.0) * smoothstep(0.35, 0.9, fbm3(q * 0.9 + 5.0) * 0.5 + 0.5) * 0.5 * uInt;
        col *= 1.0 - 0.38 * dust * cloud;
        gl_FragColor = vec4(col, 1.0); }`,
    side: THREE.BackSide, depthWrite: false, fog: false
  }));
  neb.renderOrder = -10;
  group.add(neb);

  /* Жұлдыз қабаттары */
  const layers = [[1100, 0.2, 36], [700, 0.34, 48], [300, 0.58, 62]].map(([n, size, rad], li) => {
    const pos = new Float32Array(n * 3), seed = new Float32Array(n), tint = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const r = rad * (0.7 + Math.random() * 0.4), th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
      pos.set([r * Math.sin(ph) * Math.cos(th), r * Math.sin(ph) * Math.sin(th), r * Math.cos(ph)], i * 3);
      seed[i] = Math.random();
      const warm = Math.random();
      tint.set(warm > 0.82 ? [1, 0.85, 0.6] : warm < 0.3 ? [0.65, 0.8, 1] : [1, 1, 1], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    g.setAttribute('aTint', new THREE.BufferAttribute(tint, 3));
    const m = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uSize: { value: size }, uPixel: { value: 1 } },
      vertexShader: `attribute float aSeed; attribute vec3 aTint; uniform float uTime, uSize, uPixel; varying vec3 vC; varying float vA;
        void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
          gl_PointSize = uSize * uPixel * (320.0 / -mv.z) * (0.6 + aSeed); vC = aTint; vA = 0.6 + 0.4 * sin(uTime * (0.6 + aSeed) + aSeed * 60.0); }`,
      fragmentShader: `varying vec3 vC; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d); gl_FragColor = vec4(vC * 1.4, a * a * (0.55 + 0.9 * vA)); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
    });
    const pts = new THREE.Points(g, m);
    pts.renderOrder = -9;
    group.add(pts);
    return { pts, m, li };
  });

  /* Алыстағы планета (міндетті емес) */
  let planetMesh = null;
  if (planet) {
    planetMesh = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(planet.r ?? 7, 48, 32), new THREE.MeshBasicMaterial({ color: planet.color ?? 0x0c1830 }));
    const halo = new THREE.Mesh(new THREE.SphereGeometry((planet.r ?? 7) * 1.06, 48, 32), haloMaterial(planet.rim ?? 0x5fd4ff, 2.6, 0.9));
    planetMesh.add(body, halo);
    planetMesh.position.set(...(planet.pos ?? [-26, 9, -70]));
    group.add(planetMesh);
  }

  return {
    group, neb,
    setPixelRatio(pr) { layers.forEach(l => { l.m.uniforms.uPixel.value = pr; }); },
    setPalette(p, int = intensity) { neb.material.uniforms.uC1.value.set(p[0]); neb.material.uniforms.uC2.value.set(p[1]); neb.material.uniforms.uC3.value.set(p[2]); neb.material.uniforms.uInt.value = int; },
    // t — секунд, p — скролл прогресі (қадам индексі)
    update(t, p = 0) {
      neb.material.uniforms.uTime.value = t;
      neb.material.uniforms.uScroll.value = p;
      layers.forEach(({ pts, m, li }) => {
        m.uniforms.uTime.value = t;
        pts.position.y = p * 0.14 * (li + 1);
        pts.position.z = Math.sin(p * 0.4) * 1.5 * (li + 1);
        pts.rotation.y = t * 0.003 * (li + 1);
      });
      if (planetMesh) planetMesh.position.y = (planetMesh.userData.y0 ??= planetMesh.position.y) + p * 0.35;
    }
  };
}
