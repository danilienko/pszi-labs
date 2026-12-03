// Басты бет: «Зертханалардың күн жүйесі». Алты планета, әрқайсысы өз зертханасының мәнін көрсетеді; шерту — гиперсекіріс.
import * as THREE from 'three';
import { animate } from 'animejs';
import { createPost, createQuality } from './post.js';
import { createSky } from './sky.js';
import { planetMaterial, haloMaterial, sunMaterial, glowSprite, NOISE_GLSL } from './cosmos.js';

const canvas = document.querySelector('#hub3d');
if (canvas) boot();

function boot() {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { document.documentElement.classList.add('no-webgl'); return; }
  document.documentElement.classList.add('has-3d');
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;

  const BG = 0x161d21;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(BG);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 400);
  const post = createPost(renderer, scene, camera, { bloom: [0.5, 0.65, 0.78] });
  const sky = createSky(scene, { plain: true });
  const quality = createQuality(renderer, q => resize());

  /* Орталық жұлдыз */
  const sunMat = sunMaterial();
  const sun = new THREE.Mesh(new THREE.SphereGeometry(0.95, 48, 32), sunMat);
  scene.add(sun);
  scene.add(glowSprite(0xff8a3c, 7, 0.55), glowSprite(0xffd9a0, 3.2, 0.9));
  const corona = new THREE.Mesh(new THREE.SphereGeometry(1.15, 40, 24), haloMaterial(0xffa04a, 2.2, 1.3));
  scene.add(corona);

  /* Жалпы көмекшілер */
  const rnd = (() => { let s = 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
  const circle = (r, color, opacity) => {
    const pts = [];
    for (let i = 0; i <= 128; i++) { const a = i / 128 * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r)); }
    return new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false }));
  };
  const pointsMat = (color, size, opacity = 0.9) => new THREE.PointsMaterial({ color, size, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true });

  /* ---------- Алты планета ---------- */
  const PLANETS = [
    { id: 1, key: 'terms', color: 0x5fd4ff, r: 0.7, orbit: 2.6, speed: 0.11, a0: 0.5 },
    { id: 2, key: 'assets', color: 0x7ff0d0, r: 0.76, orbit: 3.9, speed: 0.09, a0: 2.3 },
    { id: 3, key: 'threats', color: 0xff7a8a, r: 0.56, orbit: 5.2, speed: 0.075, a0: 4.1 },
    { id: 4, key: 'access', color: 0xa58bff, r: 0.58, orbit: 6.5, speed: 0.062, a0: 1.2 },
    { id: 5, key: 'network', color: 0x6aa8ff, r: 0.76, orbit: 7.8, speed: 0.052, a0: 3.4 },
    { id: 6, key: 'time', color: 0xffb86b, r: 0.64, orbit: 9.1, speed: 0.045, a0: 5.4 }
  ];
  const spinners = [];     // айналатын бөліктер

  function body(p, opts) {
    const m = planetMaterial(opts);
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(p.r, 48, 32), m);
    p.group.add(mesh);
    p.body = mesh;
    return mesh;
  }
  PLANETS.forEach(p => {
    const g = new THREE.Group();
    p.group = g;
    scene.add(g);
    scene.add(circle(p.orbit, p.color, 0.16));
    const halo = (r, color, pw = 2.6, it = 1) => g.add(new THREE.Mesh(new THREE.SphereGeometry(r, 40, 24), haloMaterial(color, pw, it)));

    if (p.key === 'terms') {                                           // Сақиналы мұздай планета
      body(p, { colA: 0x1b3550, colB: 0xa8e0ff, rim: 0x5fd4ff, bands: 7, scale: 1.2, seed: 3 });
      halo(p.r * 1.14, 0x5fd4ff, 2.8, 0.9);
      const n = 2600, pos = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { const a = rnd() * 6.283, r = 0.85 + rnd() * 0.65 + (rnd() < 0.3 ? 0.18 : 0); pos.set([Math.cos(a) * r, (rnd() - 0.5) * 0.03, Math.sin(a) * r], i * 3); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const ring = new THREE.Points(geo, pointsMat(0xbfe9ff, 0.028, 0.85));
      ring.rotation.set(0.42, 0, 0.18);
      g.add(ring); spinners.push({ o: ring, ax: 'y', v: 0.05 });
    } else if (p.key === 'assets') {                                     // Түнгі қала
      body(p, { colA: 0x0a2422, colB: 0x2c8c78, rim: 0x7ff0d0, lights: 1.2, scale: 1.5, seed: 11 });
      halo(p.r * 1.12, 0x7ff0d0, 2.6, 0.8);
    } else if (p.key === 'threats') {                                    // Қара тесік + аккреция дискісі
      const core = new THREE.Mesh(new THREE.SphereGeometry(p.r, 40, 24), new THREE.MeshBasicMaterial({ color: 0x000000 }));
      g.add(core); p.body = core;
      const disc = new THREE.Mesh(new THREE.RingGeometry(p.r * 1.25, p.r * 3.3, 128, 1), new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uIn: { value: p.r * 1.25 }, uOut: { value: p.r * 3.3 } },
        vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: NOISE_GLSL + `uniform float uTime, uIn, uOut; varying vec3 vP;
          void main(){ float r = length(vP.xy), a = atan(vP.y, vP.x); float k = (r - uIn) / (uOut - uIn);
            float sw = 0.5 + 0.5 * sin(a * 4.0 - uTime * 1.6 + k * 9.0) * snoise(vec3(a * 1.5, k * 4.0, uTime * 0.2));
            vec3 hot = mix(vec3(1.0, 0.95, 0.8), vec3(1.0, 0.36, 0.42), smoothstep(0.0, 0.7, k));
            float al = smoothstep(0.0, 0.12, k) * smoothstep(1.0, 0.45, k) * (0.45 + sw);
            gl_FragColor = vec4(hot * (1.6 - k) * (0.5 + sw), al); }`,
        transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending
      }));
      disc.rotation.x = -1.2; g.add(disc); p.disc = disc;
      const photon = new THREE.Mesh(new THREE.TorusGeometry(p.r * 1.06, 0.014, 8, 80), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd0c0).multiplyScalar(2.2) }));
      photon.rotation.x = -1.2; g.add(photon);
    } else if (p.key === 'access') {                                     // Үш гироскопиялық сақина
      body(p, { colA: 0x15122e, colB: 0x6a52d9, rim: 0xa58bff, bands: 10, scale: 1.4, seed: 5 });
      halo(p.r * 1.12, 0xa58bff, 2.8, 0.9);
      [[0.78, 0.9, 0.2], [0.98, -0.6, 0.9], [1.2, 0.2, -0.5]].forEach(([r, tx, tz], i) => {
        const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.014, 8, 96), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xa58bff).multiplyScalar(1.6) }));
        t.rotation.set(tx, 0, tz);
        const pivot = new THREE.Group(); pivot.add(t); g.add(pivot);
        spinners.push({ o: pivot, ax: i % 2 ? 'x' : 'z', v: 0.3 + i * 0.12 });
      });
    } else if (p.key === 'network') {                                    // Нүктелер мен доғалардан тұратын тор
      const core = new THREE.Mesh(new THREE.SphereGeometry(p.r * 0.96, 32, 20), new THREE.MeshBasicMaterial({ color: 0x0a1630 }));
      g.add(core); p.body = core;
      const n = 190, pts = [];
      for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + 0.5) / n, rr = Math.sqrt(1 - y * y), phi = i * 2.399963; pts.push(new THREE.Vector3(Math.cos(phi) * rr, y, Math.sin(phi) * rr).multiplyScalar(p.r)); }
      const net = new THREE.Group();
      const pg = new THREE.BufferGeometry().setFromPoints(pts);
      net.add(new THREE.Points(pg, pointsMat(0xcfe3ff, 0.05, 1)));
      const seg = [];
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (pts[i].distanceTo(pts[j]) < p.r * 0.36) seg.push(pts[i], pts[j]);
      net.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(seg), new THREE.LineBasicMaterial({ color: 0x6aa8ff, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending })));
      g.add(net); spinners.push({ o: net, ax: 'y', v: 0.12 });
      halo(p.r * 1.12, 0x6aa8ff, 2.6, 0.7);
    } else {                                                              // Уақыт планетасы: құм ағыны
      body(p, { colA: 0x3a1d08, colB: 0xffb86b, rim: 0xffb86b, bands: 6, scale: 1.3, seed: 9 });
      halo(p.r * 1.14, 0xffb86b, 2.6, 0.9);
      const n = 3200, pos = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { const a = rnd() * 6.283, r = 0.8 + rnd() * 0.5, y = (rnd() - 0.5) * (0.04 + Math.abs(Math.sin(a * 2)) * 0.28); pos.set([Math.cos(a) * r, y, Math.sin(a) * r], i * 3); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const sand = new THREE.Points(geo, pointsMat(0xffc27a, 0.025, 0.9));
      sand.rotation.set(1.05, 0, 0.3);
      g.add(sand); spinners.push({ o: sand, ax: 'y', v: 0.22 });
    }
    // Шерту аймағы
    const hit = new THREE.Mesh(new THREE.SphereGeometry(Math.max(p.r * 1.9, 0.9), 12, 8), new THREE.MeshBasicMaterial());
    hit.material.visible = false;
    hit.userData.planet = p;
    g.add(hit);
    p.hit = hit;
    p.angle = p.a0;
    p.scale = 1;
  });

  /* ---------- Жазулар мен подсказка (HTML) ---------- */
  const cards = Object.fromEntries([...document.querySelectorAll('.card')].map(a => [a.getAttribute('href'), a]));
  const labelsBox = document.querySelector('.plabels');
  const tip = document.querySelector('.ptip');
  const SHORT = ['Терминдер', 'Активтер', 'Қауіптер', 'Қолжетімділік', 'Желі', 'Үздіксіздік'];
  PLANETS.forEach((p, i) => {
    const a = document.createElement('a');
    a.className = 'plabel';
    a.href = `lab${p.id}.html`;
    a.style.setProperty('--c', '#' + p.color.toString(16).padStart(6, '0'));
    a.innerHTML = `<b>0${p.id}</b><span>${SHORT[i]}</span>`;
    a.addEventListener('click', e => { e.preventDefault(); jump(p); });
    a.addEventListener('pointerenter', () => { hovered = p; });
    a.addEventListener('pointerleave', () => { if (hovered === p) hovered = null; });
    labelsBox.appendChild(a);
    p.label = a;
    cards[`lab${p.id}.html`]?.addEventListener('click', e => { e.preventDefault(); jump(p); });
  });

  /* ---------- Өлшем ---------- */
  let W = 0, H = 0, mobile = false;
  function resize() {
    W = innerWidth; H = innerHeight; mobile = W < 900;
    const pr = Math.min(devicePixelRatio, quality.pixelRatio);
    renderer.setPixelRatio(pr);
    renderer.setSize(W, H, false);
    post.setSize(W, H, pr);
    sky.setPixelRatio(pr);
    camera.aspect = W / H;
    if (mobile) camera.setViewOffset(W, H, 0, H * 0.22, W, H);
    else camera.setViewOffset(W, H, -W * 0.09, H * 0.03, W, H);
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  resize();

  /* ---------- Тышқан, наведение ---------- */
  const pointer = new THREE.Vector2(0, 0), ray = new THREE.Raycaster();
  let hovered = null, jumping = false;
  addEventListener('pointermove', e => { pointer.set(e.clientX / W * 2 - 1, -(e.clientY / H) * 2 + 1); });
  canvas.addEventListener('click', () => { if (hovered) jump(hovered); });

  /* ---------- Гиперсекіріс ---------- */
  let warp = 0, flash = 0, camBlend = null;
  function jump(p) {
    if (jumping) return;
    jumping = true;
    document.body.classList.add('jumping');
    const target = p.group.position.clone();
    const dir = target.clone().normalize();
    const end = target.clone().addScaledVector(dir, 1.4).add(new THREE.Vector3(0, 0.25, 0));
    const start = camera.position.clone();
    const state = { t: 0 };
    animate(state, {
      t: 1, duration: 1400, ease: 'inCubic',
      onUpdate: () => {
        const e = state.t;
        camBlend = { pos: start.clone().lerp(end, e), look: new THREE.Vector3().lerpVectors(new THREE.Vector3(0, 0, 0), target, e), fov: 38 + e * 52 };
        warp = e; flash = Math.max(0, (e - 0.82) / 0.18) * 0.9;
      },
      onComplete: () => { try { sessionStorage.setItem('cosmos-warp', '1'); } catch (_) { /* жеке режим */ } location.href = `lab${p.id}.html`; }
    });
  }
  addEventListener('pageshow', e => { if (e.persisted) { jumping = false; warp = 0; flash = 0; camBlend = null; document.body.classList.remove('jumping'); } });

  /* ---------- Цикл ---------- */
  const t0 = performance.now();
  const v = new THREE.Vector3(), ndc = new THREE.Vector3();
  let last = t0;
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden) return;
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    const t = (now - t0) / 1000;
    quality.tick();
    sunMat.uniforms.uTime.value = t;
    sun.rotation.y = t * 0.03;

    // Камера: баяу дрейф + тышқан параллаксы
    if (camBlend) {
      camera.position.copy(camBlend.pos); camera.lookAt(camBlend.look);
      camera.fov = camBlend.fov; camera.updateProjectionMatrix();
    } else {
      const cz = mobile ? 24 : 16.5;
      camera.position.set(Math.sin(t * 0.04) * 1.4 + pointer.x * 0.9, (mobile ? 9 : 7.4) - pointer.y * 0.5, cz);
      camera.lookAt(0, -0.2, 0);
    }

    // Планеталар орбитада; наведение — жақындау және баяулау
    ray.setFromCamera(pointer, camera);
    if (!jumping) {
      const hit = ray.intersectObjects(PLANETS.map(p => p.hit), false)[0];
      if (hit) hovered = hit.object.userData.planet; else if (!document.querySelector('.plabel:hover')) hovered = null;
    }
    canvas.style.cursor = hovered ? 'pointer' : 'default';
    PLANETS.forEach(p => {
      const hv = hovered === p;
      p.angle += dt * p.speed * (hv ? 0.15 : 1);
      p.group.position.set(Math.cos(p.angle) * p.orbit, Math.sin(p.angle * 1.7 + p.id) * 0.12, Math.sin(p.angle) * p.orbit);
      p.scale += ((hv ? 1.35 : 1) - p.scale) * 0.12;
      p.group.scale.setScalar(p.scale);
      if (p.body) p.body.rotation.y = t * 0.12 * (p.id % 2 ? 1 : -1);
      if (p.disc) p.disc.material.uniforms.uTime.value = t;
    });
    PLANETS.forEach(p => { if (p.body?.material?.uniforms?.uSun) p.body.material.uniforms.uSun.value.copy(p.group.position).negate().normalize(); });
    spinners.forEach(s => { s.o.rotation[s.ax] += dt * s.v; });

    // HTML белгілер
    PLANETS.forEach(p => {
      p.group.getWorldPosition(v); ndc.copy(v).project(camera);
      const x = (ndc.x * 0.5 + 0.5) * W, y = (-ndc.y * 0.5 + 0.5) * H;
      const rpx = p.r * p.scale * (H / (2 * Math.tan(camera.fov * Math.PI / 360) * camera.position.distanceTo(v)));
      p.label.style.transform = `translate(${x.toFixed(1)}px, ${(y + rpx + 12).toFixed(1)}px) translateX(-50%)`;
      p.label.classList.toggle('on', hovered === p);
      p.label.style.opacity = ndc.z < 1 && x > -40 && x < W + 40 ? '' : '0';
    });
    if (hovered && tip) {
      hovered.group.getWorldPosition(v); ndc.copy(v).project(camera);
      const c = cards[`lab${hovered.id}.html`];
      tip.innerHTML = `<small>Зертханалық жұмыс №${hovered.id}</small><b>${c?.querySelector('h2')?.textContent ?? ''}</b><em>${c?.querySelector('em')?.textContent ?? ''}</em>`;
      tip.style.setProperty('--c', '#' + hovered.color.toString(16).padStart(6, '0'));
      const tx = Math.min(W - 320, Math.max(16, (ndc.x * 0.5 + 0.5) * W + 28)), ty = Math.max(90, (-ndc.y * 0.5 + 0.5) * H - 54);
      tip.style.transform = `translate(${tx}px, ${ty}px)`;
      tip.classList.add('on');
    } else tip?.classList.remove('on');

    sky.update(t, 0);
    post.update({ time: t, warp, flash });
    post.render();
  }
  requestAnimationFrame(frame);
  document.querySelector('#hub3d').classList.add('ready');
}
