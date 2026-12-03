// 3D-инфографика үшін ортақ құралдар: бірыңғай түстер, голограммалық материал, жиекті блоктар, ағын бөлшектері,
// бұрыштағы шартты белгілер (легенда) және тінтуірмен көрсеткенде шығатын түсініктеме.
import { THREE } from '../kit3d.js';
import { createParticles, buildShape } from '../particles.js';
import { glowSprite } from '../cosmos.js';

/* ---------- Бірыңғай түс коды (барлық 6 зертханада бірдей) ---------- */
export const C = {
  ASSET: 0x5fd4ff,   // актив, жүйе
  SAFE: 0x7ff0d0,    // қорғалған, рұқсат
  WARN: 0xffb547,    // назар, орташа
  THREAT: 0xff4d5e,  // қауіп, тыйым
  ID: 0xa58bff,      // тұлға, рөл
  STEEL: 0x9fb4c0,   // бейтарап, провайдер
  WHITE: 0xeaf6fa
};
export const hex = c => '#' + c.toString(16).padStart(6, '0');

/* ---------- Голограммалық материал: жиек жарқылы + жоғары жүгіретін сканер сызықтары ---------- */
const HOLOS = new Set();
export function holo(color, { alpha = 1, boost = 1 } = {}) {
  const m = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uTime: { value: 0 }, uBoost: { value: boost }, uAlpha: { value: alpha }, uGlitch: { value: 0 } },
    vertexShader: `uniform float uTime, uGlitch; varying vec3 vN; varying vec3 vW;
      void main(){ vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 uColor; uniform float uTime, uBoost, uAlpha, uGlitch; varying vec3 vN; varying vec3 vW;
      void main(){ vec3 V = normalize(cameraPosition - vW); float fres = pow(1.0 - abs(dot(normalize(vN), V)), 1.6);
        float scan = smoothstep(0.86, 1.0, sin(vW.y * 8.0 - uTime * 1.5) * 0.5 + 0.5);
        float a = (0.12 + 0.5 * fres + 0.28 * scan) * uBoost * uAlpha;
        gl_FragColor = vec4(uColor * (0.85 + scan * 0.8), clamp(a, 0.0, 0.95)); }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending
  });
  HOLOS.add(m);
  return m;
}
export function tickHolo(t) { HOLOS.forEach(m => { m.uniforms.uTime.value = t; }); }

/* ---------- Жиекті голограммалық қорап: { g, body, edges, set(color, alpha) } ---------- */
export function holoBox(w, h, d, color, { base = 'center', edge = 0.9, boost = 1 } = {}) {
  const geo = new THREE.BoxGeometry(w, h, d);
  if (base === 'bottom') geo.translate(0, h / 2, 0);
  const g = new THREE.Group();
  const body = new THREE.Mesh(geo, holo(color, { boost }));
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.7), transparent: true, opacity: edge, depthWrite: false }));
  g.add(body, edges);
  const o = {
    g, body, edges, color: new THREE.Color(color),
    set(c, alpha = 1) {
      if (c != null) { o.color.set(c); body.material.uniforms.uColor.value.copy(o.color); edges.material.color.copy(o.color).multiplyScalar(1.7); }
      body.material.uniforms.uAlpha.value = alpha; edges.material.opacity = edge * alpha;
      g.visible = alpha > 0.01;
    }
  };
  return o;
}

/* ---------- Жарқыраған меш (bloom алады) ---------- */
export const glowMat = (color, k = 1.7, opacity = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), transparent: true, opacity, depthWrite: false });
export function ringMesh(r, color, tube = 0.02, k = 1.7) {
  return new THREE.Mesh(new THREE.TorusGeometry(r, tube, 8, Math.max(48, Math.round(r * 90))), glowMat(color, k));
}
export function lineMesh(points, color, opacity = 0.8) {
  return new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.6), transparent: true, opacity, depthWrite: false }));
}

/* ---------- Ағын: қисық бойымен жүгіретін жарқыраған пакеттер ---------- */
export function flow(parent, curve, color, n = 4, size = 0.32) {
  const sprites = Array.from({ length: n }, () => { const s = glowSprite(color, size, 0.9); parent.add(s); return s; });
  const line = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.012, 6, false), glowMat(color, 1.3, 0.55));
  parent.add(line);
  return {
    line, sprites,
    // k — көріну, speed — жылдамдық (теріс — кері), stop — пакеттер тоқтайтын үлес (шлюз)
    update(t, k, { speed = 0.25, stop = 1, col = null } = {}) {
      line.visible = k > 0.01; line.material.opacity = 0.55 * k;
      if (col != null) { line.material.color.set(col).multiplyScalar(1.3); sprites.forEach(s => s.material.color.set(col)); }
      sprites.forEach((s, i) => {
        let u = ((t * speed + i / n) % 1 + 1) % 1;
        if (stop < 1) u = stop * (0.5 - 0.5 * Math.cos(u * Math.PI * 2));
        s.position.copy(curve.getPoint(u));
        s.visible = k > 0.05; s.material.opacity = 0.9 * k;
      });
    }
  };
}
export const arc = (a, b, lift = 0.6) => new THREE.QuadraticBezierCurve3(a.clone(), new THREE.Vector3((a.x + b.x) / 2, Math.max(a.y, b.y) + lift, (a.z + b.z) / 2), b.clone());

/* ---------- Ғарыш шаңы: артқы жоспардағы баяу жүзетін бөлшектер ---------- */
export function dust(parent, { count = 6000, r = [5, 10], color = C.ASSET } = {}) {
  const shape = buildShape(count, (i, rnd) => {
    const u = rnd() * 2 - 1, th = rnd() * Math.PI * 2, s = Math.sqrt(1 - u * u), rr = r[0] + rnd() * (r[1] - r[0]);
    return { x: s * Math.cos(th) * rr, y: u * rr * 0.7, z: s * Math.sin(th) * rr - 2, c: rnd() < 0.7 ? 0xffffff : color, g: 0.25 + rnd() * 0.35 };
  }, 77);
  const P = createParticles({ count, size: 0.09, noise: 0.08 });
  P.setPair(shape, shape);
  parent.add(P.object);
  return { update(t, renderer, quality) { P.update({ time: t, morph: 0, pixelRatio: renderer.getPixelRatio(), scale: quality.particles }); } };
}

/* ---------- Шартты белгілер: бұрыштағы шағын түсініктеме, қадамға қарай ауысады ---------- */
export function legend() { return { update() {} }; }   // бұрыштағы шартты белгілер алынып тасталды

/* ---------- Түсініктеме: нысанды көрсеткенде деректері бар карточка ---------- */
export function hover(camera, renderer) {
  const tip = document.createElement('div');
  tip.className = 's3-tip';
  document.body.appendChild(tip);
  const items = [];
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let ev = null, pending = false;
  const visibleUp = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  function check() {
    pending = false;
    if (!ev) return;
    const blocked = ev.target.closest && ev.target.closest('.step-copy, a, button, .lab-nav, .stage-dots, .after, .s3-legend');
    const rect = renderer.domElement.getBoundingClientRect();
    ndc.set((ev.clientX - rect.left) / rect.width * 2 - 1, -((ev.clientY - rect.top) / rect.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const live = items.filter(it => visibleUp(it.obj) && (it.when ? it.when() : true));
    const hits = blocked ? [] : ray.intersectObjects(live.map(it => it.obj), true);
    if (hits.length) {
      let o = hits[0].object, it = null;
      while (o && !(it = live.find(x => x.obj === o))) o = o.parent;
      if (it) {
        tip.innerHTML = typeof it.html === 'function' ? it.html() : it.html;
        tip.style.transform = `translate(${Math.min(ev.clientX + 18, innerWidth - 300)}px, ${ev.clientY + 16}px)`;
        tip.classList.add('on');
        document.body.style.cursor = 'help';
        return;
      }
    }
    tip.classList.remove('on');
    document.body.style.cursor = '';
  }
  addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; ev = e; if (!pending) { pending = true; requestAnimationFrame(check); } }, { passive: true });
  addEventListener('scroll', () => { tip.classList.remove('on'); }, { passive: true });
  return { add(obj, html, when) { items.push({ obj, html, when }); } };
}

/* ---------- Қадам аралығындағы бірқалыпты көріну: [a, b] қадамдарда толық, шетінде жұмсақ ---------- */
export const span = (f, a, b, w = 0.45) => Math.max(0, Math.min(1, Math.min(f - (a - w), (b + w) - f) / w));
