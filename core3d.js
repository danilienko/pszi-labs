// Барлық зертханалар үшін ортақ 3D-қозғалтқыш.
// Three.js сахнаны салады, anime.js (Three.js adapter) сахна күйін таймлайн арқылы басқарады.
// Скролл: әдеттегі жылжыту; сахна скролл позициясымен үздіксіз синхрондалады.
// Мәтін қозғалмайды: қадам ауысқанда ол пайда болады және жоғалады (anime.js).
import * as THREE from 'three';
import { createPost, createQuality } from './post.js';
import { createSky } from './sky.js';
import { CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { animate, createTimeline, stagger, engine } from 'animejs';
import 'animejs/adapters/three';
// Тексеру режимі (?tick): бет жасырын болса да кадрлар таймермен жүреді
if (/[?&]tick/.test(location.search)) {
  window.requestAnimationFrame = cb => setTimeout(() => cb(performance.now()), 33);
  Object.defineProperty(document, 'hidden', { get: () => false });
  engine.useDefaultMainLoop = false;
  engine.pauseOnDocumentHidden = false;
}

export { THREE, animate, createTimeline, stagger };

/* ---------- Ортақ көмекші функциялар ---------- */
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp01 = v => Math.min(1, Math.max(0, v));
export const seg = (v, a, b) => clamp01((v - a) / (b - a));
export const smooth = t => t * t * (3 - 2 * t);
export const bell = (v, a, b, c, d) => Math.min(seg(v, a, b), 1 - seg(v, c, d));

export const COLORS = {
  cyan: 0x5fd4ff, ice: 0xbdeaf3, amber: 0xffb86b, red: 0xff4d5e, mint: 0x7ff0d0,
  steel: 0x6f9bb8, violet: 0xa58bff, lime: 0xb9f26b, rose: 0xff7fb0, white: 0xffffff
};
export const hex = n => '#' + n.toString(16).padStart(6, '0');

// Материал: бастапқы мөлдірлікті fade() еске сақтайды
export function mat(Type, params) {
  const m = new Type({ transparent: true, ...params });
  m.userData.base = params.opacity ?? 1;
  return m;
}
export const glow = (color, opacity = 1) =>
  mat(THREE.MeshBasicMaterial, { color, opacity, blending: THREE.AdditiveBlending, depthWrite: false });
export const line = (color, opacity = 1) =>
  mat(THREE.LineBasicMaterial, { color, opacity, blending: THREE.AdditiveBlending, depthWrite: false });
export const solid = (color, opts = {}) =>
  mat(THREE.MeshStandardMaterial, { color, metalness: 0.45, roughness: 0.35, ...opts });

// 3D кеңістіктегі жазу: канвас-мәтін тақтайшасы сахнаның ішінде тұрады (перспектива, жарқырау), камераға жұмсақ бұрылады.
// html ішінде <b> (үлкен сан) және <small> (кішкентай жол) қолдануға болады
const FONT = "'Manrope', 'Segoe UI', Arial, sans-serif";
const LABELS = new Set();
const strip = h => h.replace(/<[^>]+>/g, '').trim();
function parseLabel(html) {
  const b = /<b>([\s\S]*?)<\/b>/.exec(html), sm = /<small>([\s\S]*?)<\/small>/.exec(html);
  const main = strip(html.replace(/<b>[\s\S]*?<\/b>/, '').replace(/<small>[\s\S]*?<\/small>/, ''));
  return { main, big: b ? strip(b[1]) : '', small: sm ? strip(sm[1]) : '' };
}
export function label(html, cls = '') {
  const SC = 3, PPU = 100;                                   // канвас тығыздығы және 1 сахна бірлігіне келетін пиксель
  const canvas = document.createElement('canvas');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  // Мәтін bloom-ға ілікпейді (түсі шектен сәл төмен) — әріптер анық әрі өткір болады
  const m = mat(THREE.MeshBasicMaterial, { map: tex, depthTest: false, depthWrite: false, toneMapped: false });
  m.color.setScalar(0.78);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m);
  mesh.renderOrder = 20;
  mesh.userData.label = true;
  mesh.userData.html = html;
  let color = null;
  const K = cls.includes('xs') ? 0.5 : cls.includes('sm') ? 0.64 : 1;
  const isNum = cls.includes('num'), isMin = cls.includes('min'), isVal = cls.includes('val'), isPill = /chip|tag/.test(cls), heavy = /head|big/.test(cls), side = /layer|divider/.test(cls);

  function paint() {
    const { main, big, small } = parseLabel(mesh.userData.html);
    const dot = color || getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#7ff0d0';
    const lines = [];
    if (isVal) {
      if (main) lines.push({ t: main.toUpperCase(), f: `700 22px ${FONT}`, c: '#aebfc5', ls: 3 });
      if (big) lines.push({ t: big, f: `800 78px ${FONT}`, c: '#ffffff', ls: -2, gap: 8 });
      if (small) lines.push({ t: small.toUpperCase(), f: `600 20px ${FONT}`, c: '#7f939a', ls: 3, gap: 6 });
    } else if (isNum) {
      lines.push({ t: big || main, f: `800 40px ${FONT}`, c: color || '#ffffff', ls: 0 });
    } else if (isMin) {
      lines.push({ t: main.toUpperCase(), f: `700 32px ${FONT}`, c: "#e8f4f7", ls: 4, dot });
    } else {
      if (main) lines.push({ t: main, f: `${heavy ? 800 : 700} ${heavy ? 40 : 36}px ${FONT}`, c: '#e8f6fa', ls: 0.5 });
      if (big) lines.push({ t: big, f: `800 60px ${FONT}`, c: '#ffffff', ls: -1, gap: 4 });
      if (small) lines.push({ t: small, f: `600 22px ${FONT}`, c: '#9fb8bf', ls: 0.3, gap: 4 });
    }
    const g = canvas.getContext('2d');
    const meas = l => { g.font = l.f; g.letterSpacing = l.ls + 'px'; return g.measureText(l.t).width + (l.dot ? 30 : 0); };
    const pad = isPill ? 22 : 12, glowPad = 28;
    let w = 0, h = 0;
    lines.forEach(l => { l.w = meas(l); l.h = parseInt(l.f.match(/(\d+)px/)[1], 10) * 1.2; w = Math.max(w, l.w); h += l.h + (l.gap || 0); });
    w += pad * 2 + glowPad * 2; h += (isPill ? 14 : 4) * 2 + glowPad * 2;
    canvas.width = Math.ceil(w * SC); canvas.height = Math.ceil(h * SC);
    g.scale(SC, SC);
    g.textBaseline = 'middle'; g.textAlign = 'left';
    if (isPill) {
      g.fillStyle = 'rgba(8,22,27,.82)'; g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 1.5;
      const x = glowPad, y = glowPad, ww = w - glowPad * 2, hh = h - glowPad * 2, r = hh / 2;
      g.beginPath(); g.roundRect(x, y, ww, hh, r); g.fill(); g.stroke();
    }
    let y = glowPad + (isPill ? 14 : 4);
    lines.forEach(l => {
      y += (l.gap || 0) + l.h / 2;
      g.font = l.f; g.letterSpacing = l.ls + 'px';
      let x = (w - l.w) / 2;
      if (l.dot) {
        g.fillStyle = l.dot;
        g.beginPath(); g.arc(x + 7, y, 7, 0, Math.PI * 2); g.fill(); x += 30;
      }
      // Қара жиек: кез келген фон үстінде оқылады; жарқыл жоқ
      g.lineJoin = 'round'; g.lineWidth = 7; g.strokeStyle = 'rgba(4,10,14,.92)';
      g.strokeText(l.t, x, y);
      g.fillStyle = l.c; g.fillText(l.t, x, y);
      y += l.h / 2;
    });
    mesh.userData.size = [w / PPU * K, h / PPU * K];
    mesh.scale.set(w / PPU * K, h / PPU * K, 1);
    mesh.geometry.dispose();
    mesh.geometry = new THREE.PlaneGeometry(1, 1);
    // al — сол жиегі нүктеде (мәтін оңға қарай), ar — оң жиегі нүктеде (мәтін солға қарай)
    if (side || /(^|\s)al(\s|$)/.test(cls)) mesh.geometry.translate(0.5, 0, 0);
    else if (/(^|\s)ar(\s|$)/.test(cls)) mesh.geometry.translate(-0.5, 0, 0);
    tex.needsUpdate = true;
  }
  paint();
  if (document.fonts) {
    ['700 28px Manrope', '800 60px Manrope', '600 22px Manrope'].forEach(f => document.fonts.load(f, 'Қазақ'));
    document.fonts.ready.then(paint);
  }
  mesh.userData.repaint = paint;
  mesh.element = {
    style: { opacity: '', setProperty(k, v) { if (k === '--c') { color = v; paint(); } } },
    classList: { toggle() {}, add() {}, remove() {} }
  };
  LABELS.add(mesh);
  return mesh;
}
const _q = new THREE.Quaternion(), _qp = new THREE.Quaternion(), _qi = new THREE.Quaternion();
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _ws = new THREE.Vector3(), _dir = new THREE.Vector3();
// Жазуларды камераға қарай бұру: 80% камераға, 20% сахнаның өз бағытына (тереңдік сезімі).
// pinTop жазулар әрқашан кадрдың жоғарғы бөлігінде, нысан ортасының үстінде тұрады (камера қайда болса да көрінеді)
function faceLabels(camera, root, topPx, H) {
  root.getWorldPosition(_v);
  const dist = Math.max(1, camera.position.distanceTo(_v));
  const hero = _v.clone().project(camera);
  const pxPerUnit = H / (2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
  LABELS.forEach(l => {
    if (!l.visible || !l.parent) return;
    if (l.userData.pinTop) {
      l.getWorldScale(_ws);
      const hPx = _ws.y * pxPerUnit, ndcY = 1 - 2 * (topPx + hPx / 2) / H;
      _w.set(hero.x, ndcY, 0.5).unproject(camera);
      _dir.copy(_w).sub(camera.position).normalize();
      _w.copy(camera.position).addScaledVector(_dir, dist);
      l.position.copy(l.parent.worldToLocal(_w));
    }
    l.parent.getWorldQuaternion(_qp);
    _q.copy(camera.quaternion);
    l.quaternion.copy(_qp.invert().multiply(_q));
  });
}
// Топтың барлық материалдары мен жазуларының мөлдірлігін бірге басқару
export function fade(group, o) {
  group.visible = o > 0.004;
  group.traverse(obj => {
    const m = obj.material;
    if (m) (Array.isArray(m) ? m : [m]).forEach(mm => { mm.opacity = (mm.userData.base ?? 1) * o; });
  });
}
export function setText(obj, html) {
  if (obj.userData.html === html) return;
  obj.userData.html = html;
  obj.userData.repaint();
}

/* ---------- Мәтінді сөздерге бөлу (тақырып анимациясы үшін) ---------- */
function splitWords(root) {
  if (root.dataset.split) return [...root.querySelectorAll('.w > i')];
  root.dataset.split = '1';
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach(n => {
    const frag = document.createDocumentFragment();
    n.textContent.split(/(\s+)/).forEach(part => {
      if (!part) return;
      if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
      const w = document.createElement('span');
      const i = document.createElement('i');
      w.className = 'w';
      i.textContent = part;
      w.appendChild(i);
      frag.appendChild(w);
    });
    n.replaceWith(frag);
  });
  return [...root.querySelectorAll('.w > i')];
}

/* =====================================================================
   startLab({ create, camZ, bg, bloom, halfWidth })
   create(ctx) → { S0, apply(S, t), timeline(tl, h) }
   h = { S, K, D, stage, camera, ctx }, K(k) = k-шы қадамның таймлайндағы орны
   ===================================================================== */
export function startLab({ create, camZ = 11.5, bg = 0x161d21, bloom: bloomOpts = [0.38, 0.6, 0.84], halfWidth = 3.2 }) {
  // Анимация — жобаның негізі, сондықтан ОЖ-ның «қозғалысты азайту» параметрін елемейміз; тыныш режим: ?calm
  const TICK = /[?&]tick/.test(location.search);
  const reduceMotion = new URLSearchParams(location.search).has('calm');
  const host = document.querySelector('#scene3d');
  const canvas = host.querySelector('canvas');
  const root$ = document.documentElement;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (err) {
    root$.classList.remove('js-stage');
    root$.classList.add('no-webgl');
    return null;
  }
  root$.classList.add('js-stage');
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;

  // ACES тонмаппингтен кейін бет фонымен (#070a0c) сәйкес келетін түс
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(bg);
  scene.fog = new THREE.FogExp2(bg, 0.026);
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 200);
  camera.position.set(0, 0, camZ);

  // Жұмсақ студиялық жарық: глянец көрініс үшін
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.6;

  const labelRenderer = new CSS2DRenderer();
  labelRenderer.domElement.className = 's3-labels';
  host.appendChild(labelRenderer.domElement);

  const post = createPost(renderer, scene, camera, { bloom: bloomOpts });
  const quality = createQuality(renderer, () => resize());

  scene.add(new THREE.AmbientLight(0x9fc4d0, 0.22));
  const key = new THREE.DirectionalLight(0xe6f6ff, 1.25);
  key.position.set(-4, 6, 8);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x4a86ff, 0.9);
  rim.position.set(6, -3, -6);
  scene.add(rim);

  // Иерархия: tilt (тышқан) → root (кіріспе) → stage (қадамдар) → объектілер
  const tilt = new THREE.Group();
  const root = new THREE.Group();
  const stage = new THREE.Group();
  scene.add(tilt);
  tilt.add(root);
  root.add(stage);

  // Космос аспаны: тұман, үш қабат жұлдыз, параллакс. Палитра зертхананың акцентіне сай
  const PALETTES = {
    1: [0x2b50d6, 0x5fd4ff, 0x6a3cff], 2: [0x0f8f7a, 0x7ff0d0, 0x2b6cff], 3: [0xb02a5a, 0xff7a8a, 0x5a2cff],
    4: [0x5a2cff, 0xa58bff, 0xff5fd0], 5: [0x1f55d6, 0x6aa8ff, 0x3a2cff], 6: [0xb34a1a, 0xffc27a, 0x8a2aa0]
  };
  const sky = createSky(scene, { palette: PALETTES[+document.body.dataset.lab] || PALETTES[1], intensity: 0.5, base: bg, plain: true });

  /* ---------- Зертхана сахнасы ---------- */
  // fx: сахна кадр сайын өзгертетін қосымша әсерлер (гиперсекіріс күші, линза, ақ жарқыл)
  const fx = { warp: 0, lens: null, flash: 0 };
  const ctx = { THREE, scene, camera, stage, root, tilt, renderer, post, sky, quality, fx, isMobile: () => mobile };
  const api = create(ctx);
  const S = { ...api.S0 };
  ctx.S = S;

  const steps = [...document.querySelectorAll('.step')];
  const N = steps.length;
  const STEP = 1000;
  const tl = createTimeline({ autoplay: false, defaults: { ease: 'inOutSine' } });
  api.timeline(tl, { S, K: k => k * STEP, D: STEP, stage, camera, ctx });
  tl.seek(0);

  /* ---------- Қадам интерфейсі: нүктелер, санауыш, нұсқау ---------- */
  const dots = document.createElement('nav');
  dots.className = 'stage-dots';
  dots.setAttribute('aria-label', 'Қадамдар');
  steps.forEach((s, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', (i + 1) + '. ' + (s.dataset.title || ''));
    b.dataset.title = s.dataset.title || '';
    b.addEventListener('click', () => scrollToStep(i));
    dots.appendChild(b);
  });
  const hud = document.createElement('div');
  hud.className = 'stage-hud';
  hud.innerHTML = '<span class="num"><b>01</b> / ' + String(N).padStart(2, '0') + '</span><span class="ttl"></span><i class="bar"><b></b></i>';
  const hint = document.createElement('div');
  hint.className = 'stage-hint';
  hint.innerHTML = '<i></i><span>Төмен жылжытыңыз</span>';
  document.body.append(dots, hud, hint);
  const hudNum = hud.querySelector('.num b');
  const hudTtl = hud.querySelector('.ttl');
  const hudBar = hud.querySelector('.bar b');
  hudBar.style.transition = 'none';

  /* ---------- Мәтіннің пайда болуы және жоғалуы ---------- */
  let cur = -1, running = [], showTimer = 0;
  const copyOf = s => s.querySelector('.step-copy') || s;
  steps.forEach(s => { const h = s.querySelector('h1, h2'); if (h) splitWords(h); });

  function blocksOf(step) {
    const out = [];
    [...copyOf(step).children].forEach(c => {
      if (c.matches('h1, h2')) return;
      if (c.matches('.s-grid, .s-chips')) out.push(...c.children);
      else out.push(c);
    });
    return out;
  }
  const track = a => { running.push(a); return a; };
  function resetStep(i) {
    const step = steps[i];
    step.style.transform = '';
    step.querySelectorAll('.w > i').forEach(w => { w.style.opacity = ''; w.style.transform = ''; });
    blocksOf(step).forEach(b => { b.style.opacity = ''; b.style.transform = ''; b.style.filter = ''; });
  }
  function showStep(i, dir, delay) {
    const step = steps[i];
    resetStep(i);
    const words = [...step.querySelectorAll('h1 .w > i, h2 .w > i')];
    const blocks = blocksOf(step);
    step.classList.add('is-active');
    step.style.opacity = '1';
    const fromY = dir >= 0 ? 30 : -30;
    if (reduceMotion) {
      track(animate([...words, ...blocks], { opacity: [0, 1], duration: 300, delay }));
      return;
    }
    words.forEach(w => { w.style.opacity = '0'; });
    blocks.forEach(b => { b.style.opacity = '0'; });
    if (words.length) {
      track(animate(words, {
        y: [dir >= 0 ? '112%' : '-112%', '0%'], opacity: [0, 1],
        duration: 900, ease: 'outExpo', delay: stagger(55, { start: delay })
      }));
    }
    if (blocks.length) {
      track(animate(blocks, {
        y: [fromY, 0], opacity: [0, 1], filter: ['blur(10px)', 'blur(0px)'],
        duration: 800, ease: 'outQuart', delay: stagger(90, { start: delay + 220 })
      }));
    }
  }
  function hideStep(i, dir) {
    const step = steps[i];
    track(animate(step, {
      opacity: [parseFloat(step.style.opacity || '1'), 0], y: [0, dir >= 0 ? -30 : 30],
      duration: reduceMotion ? 150 : 360, ease: 'inQuad',
      onComplete: () => { step.classList.remove('is-active'); step.style.transform = ''; }
    }));
  }

  // Белсенді қадамды ауыстыру: ескісі жоғалады, жаңасы біраз кідіріспен пайда болады
  function setActive(k, instant = false) {
    if (k === cur) return;
    const dir = k >= cur ? 1 : -1, from = cur;
    cur = k;
    document.body.dataset.step = k;
    hudNum.textContent = String(k + 1).padStart(2, '0');
    hudTtl.textContent = steps[k].dataset.title || '';
    [...dots.children].forEach((b, i) => b.classList.toggle('on', i === k));
    running.forEach(a => a.pause());
    running = [];
    clearTimeout(showTimer);
    steps.forEach((s, i) => {
      if (i !== k && i !== from) { s.classList.remove('is-active'); s.style.opacity = '0'; }
    });
    if (instant || from < 0) {
      if (from >= 0) { steps[from].classList.remove('is-active'); steps[from].style.opacity = '0'; }
      showStep(k, dir, instant ? 0 : 300);
      return;
    }
    hideStep(from, dir);
    showTimer = setTimeout(() => showStep(k, dir, 80), 160);
  }

  /* ---------- Әдеттегі скролл: сахна скролл позициясына байланған ---------- */
  const spacer = document.querySelector('.stage-spacer');
  const afterEl = document.querySelector('.after');
  let per = 1300;
  function layout() {
    // Әр қадамға бір жарым экран биіктігі: скролл баяу әрі кең
    per = Math.max(760, Math.round(innerHeight * 1.5));
    if (spacer) spacer.style.height = ((N - 1) * per + innerHeight) + 'px';
  }
  const targetP = () => Math.max(0, Math.min(N - 1, window.scrollY / per));
  const prog = { p: 0 };

  // Жұмсақ (инерциялы) скролл: дөңгелек қозғалысы баяулатылады, сахна параллакспен ілесіп жүреді
  const fine = matchMedia('(pointer: fine)').matches && !reduceMotion;
  const WHEEL = 0.55;
  let sTarget = window.scrollY, sCur = window.scrollY, lastSet = window.scrollY;
  const maxScroll = () => Math.max(0, document.documentElement.scrollHeight - innerHeight);
  const clampY = y => Math.max(0, Math.min(maxScroll(), y));
  function scrollToY(y) {
    y = clampY(y);
    if (fine) sTarget = y;
    else window.scrollTo({ top: y, behavior: 'smooth' });
  }
  const scrollToStep = k => scrollToY(k * per);
  const scrollToAfter = () => { if (afterEl) scrollToY(afterEl.offsetTop); };
  document.querySelectorAll('[data-next]').forEach(b => b.addEventListener('click', () => scrollToStep(Math.min(N - 1, Math.round(targetP()) + 1))));
  document.querySelectorAll('[data-to-after]').forEach(b => b.addEventListener('click', scrollToAfter));
  document.querySelectorAll('[data-to-top]').forEach(b => b.addEventListener('click', () => scrollToY(0)));

  addEventListener('wheel', e => {
    if (!fine || e.ctrlKey) return;
    // Ішкі айналатын элементтер (кестелер) өз скроллын сақтайды
    for (let el = e.target instanceof Element ? e.target : document.body; el && el !== document.documentElement; el = el.parentElement) {
      const s = getComputedStyle(el);
      const sy = /(auto|scroll)/.test(s.overflowY) && el.scrollHeight > el.clientHeight + 1;
      const sx = /(auto|scroll)/.test(s.overflowX) && el.scrollWidth > el.clientWidth + 1;
      if ((sy && Math.abs(e.deltaY) >= Math.abs(e.deltaX)) || (sx && Math.abs(e.deltaX) > Math.abs(e.deltaY))) return;
    }
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1;
    sTarget = clampY(sTarget + e.deltaY * unit * WHEEL);
  }, { passive: false });

  addEventListener('keydown', e => {
    if (!fine || e.altKey || e.ctrlKey || e.metaKey) return;
    const tag = (e.target.tagName || '').toLowerCase();
    if (['input', 'select', 'textarea', 'button', 'a'].includes(tag) || e.target.isContentEditable) return;
    const map = { ArrowDown: 140, ArrowUp: -140, PageDown: innerHeight * 0.85, PageUp: -innerHeight * 0.85 };
    let dy = map[e.key];
    if (e.key === ' ') dy = (e.shiftKey ? -1 : 1) * innerHeight * 0.85;
    if (e.key === 'Home') { e.preventDefault(); scrollToY(0); return; }
    if (e.key === 'End') { e.preventDefault(); scrollToY(maxScroll()); return; }
    if (dy == null) return;
    e.preventDefault();
    sTarget = clampY(sTarget + dy);
  });

  addEventListener('scroll', () => {
    root$.classList.toggle('past-stage', window.scrollY > (N - 1) * per + 40);
    // Скролл басқа жолмен (жолақ, сілтеме) өзгерсе, жұмсарту мәнін синхрондау
    if (Math.abs(window.scrollY - lastSet) > 2) sTarget = sCur = window.scrollY;
  }, { passive: true });

  /* ---------- Өлшем, тышқан, рендер циклі ---------- */
  let W = 0, H = 0, mobile = false, introDone = false, fitScale = 1;
  const baseScale = () => Math.min(mobile ? 0.9 : 1.1, fitScale);
  function resize() {
    W = innerWidth; H = innerHeight;
    mobile = W < 900;
    layout();
    const pr = Math.min(devicePixelRatio, mobile ? Math.min(1.5, quality.pixelRatio) : quality.pixelRatio);
    renderer.setPixelRatio(pr);
    renderer.setSize(W, H, false);
    post.setSize(W, H, pr);
    sky.setPixelRatio(pr);
    labelRenderer.setSize(W, H);
    camera.aspect = W / H;
    if (mobile) {
      // Мобильде объект мәтін панелінің үстінде
      camera.setViewOffset(W, H, 0, H * 0.2, W, H);
      const unitsH = 2 * camZ * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      // Жоғарғы бос аймаққа (мәтін панелінің үстіне) сыятындай: ені мен биіктігі бойынша
      fitScale = Math.min(0.62, Math.max(0.4, (W / H * unitsH / 2) / halfWidth * 0.95));
    } else {
      // Десктопта объект мәтіннен оң жақтағы бос аймақтың ортасында, аймаққа сыятындай масштабталады
      const textEnd = Math.min(580, 0.46 * W) + Math.max(0.06 * W, 28) + 24;
      const freeW = Math.max(W - textEnd, W * 0.3);
      camera.setViewOffset(W, H, -(textEnd + freeW / 2 - W / 2), -H * 0.05, W, H);
      const unitsH = 2 * camZ * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      fitScale = Math.min(1.15, Math.max(0.5, (freeW / 2) / (H / unitsH) / halfWidth));
    }
    camera.updateProjectionMatrix();
    if (introDone) root.scale.setScalar(baseScale());
  }
  let resizeTimer;
  addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(resize, 120); });

  const pointer = { x: 0, y: 0 };
  addEventListener('pointermove', e => {
    pointer.x = e.clientX / innerWidth * 2 - 1;
    pointer.y = e.clientY / innerHeight * 2 - 1;
  });

  // Басты беттен гиперсекірістен кейін «ұшып келу»: сызықтар баяулап жұлдызға айналады
  const arrival = { v: 0 };
  let prevY = window.scrollY, vel = 0;
  try {
    if (sessionStorage.getItem('cosmos-warp')) {
      sessionStorage.removeItem('cosmos-warp');
      arrival.v = 1;
      animate(arrival, { v: 0, duration: 1900, ease: 'outExpo' });
    }
  } catch (_) { /* сеанс сақтауы жоқ */ }

  const t0 = performance.now();
  let last = t0;
  function frame(now) {
    requestAnimationFrame(frame);
    if (TICK) engine.update();
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    // Жұмсақ скролл: нақты позицияны мақсатқа қарай баяу жылжыту
    if (fine && !document.hidden) {
      const d = sTarget - sCur;
      if (Math.abs(d) > 0.4) sCur += d * (1 - Math.exp(-dt * 5));
      else sCur = sTarget;
      if (Math.abs(window.scrollY - sCur) > 0.3) { lastSet = sCur; window.scrollTo(0, sCur); }
    }
    if (document.hidden || window.scrollY > (N - 1) * per + innerHeight * 0.98) return;
    const target = targetP();
    const k = reduceMotion ? 1 : 1 - Math.exp(-dt * 8);
    prog.p += (target - prog.p) * k;
    if (Math.abs(target - prog.p) < 0.0005) prog.p = target;
    tl.seek(prog.p * STEP);
    setActive(Math.round(target));
    hudBar.style.transform = 'scaleX(' + (N > 1 ? prog.p / (N - 1) : 1).toFixed(4) + ')';

    // Параллакс: мәтін, сахна және артқы қабаттар әртүрлі жылдамдықпен қозғалады
    const frac = prog.p - Math.round(prog.p);
    const copy = steps[cur] && copyOf(steps[cur]);
    if (copy && !reduceMotion) copy.style.transform = 'translate3d(0,' + (-frac * 90).toFixed(1) + 'px,0)';
    root$.style.setProperty('--sp', prog.p.toFixed(3));
    root.position.y = Math.sin(prog.p * 1.7) * 0.12 - frac * 0.25;
    root.position.x = Math.sin(prog.p * 0.9) * 0.08;

    const t = (now - t0) / 1000;
    const tt = reduceMotion ? t * 0.2 : t;
    tilt.rotation.y += (pointer.x * 0.12 + Math.sin(prog.p * 0.8) * 0.06 - tilt.rotation.y) * 0.04;
    tilt.rotation.x += (pointer.y * 0.08 - tilt.rotation.x) * 0.04;
    // Скролл жылдамдығы: бөлшектер мен аберрация қатты скроллда «жанданады»
    const vy = Math.abs(window.scrollY - prevY) / Math.max(dt, 0.001);
    prevY = window.scrollY;
    vel += (clamp01(vy / 2500) - vel) * 0.15;
    ctx.vel = vel;
    sky.update(tt, prog.p);
    api.apply(S, tt);
    quality.tick();
    post.update({ time: tt, vel, warp: Math.max(arrival.v, fx.warp), lens: fx.lens, flash: fx.flash });
    faceLabels(camera, root, mobile ? 78 : 100, H);
    post.render();
    labelRenderer.render(scene, camera);
  }

  resize();
  root.scale.setScalar(0.001);
  steps.forEach(s => { s.style.opacity = '0'; });
  host.classList.add('ready');

  // Бастапқы орын: #N сілтемесі немесе браузер қалпына келтірген скролл
  history.scrollRestoration = 'manual';
  const hashStep = parseInt(location.hash.slice(1), 10);
  const startStep = hashStep >= 1 ? Math.min(N - 1, hashStep - 1) : 0;
  if (startStep > 0) window.scrollTo(0, startStep * per);
  prog.p = targetP();
  tl.seek(prog.p * STEP);
  setActive(Math.round(targetP()), true);
  introDone = true;
  if (TICK) { root.scale.setScalar(baseScale()); root.rotation.y = 0; }
  else animate(root, { scale: [0.001, baseScale()], rotateY: [-90, 0], duration: reduceMotion ? 300 : 2000, ease: 'outElastic(1, .8)' });
  requestAnimationFrame(frame);

  // Тексеру және сілтемелер үшін: go(k, {instant}) — k-шы қадамға көшу
  function go(k, { instant = false } = {}) {
    k = Math.max(0, Math.min(N - 1, k));
    if (instant) {
      window.scrollTo(0, k * per);
      prog.p = k;
      tl.seek(k * STEP);
      setActive(k, true);
    } else {
      scrollToStep(k);
    }
  }
  const lab = { go, N, get cur() { return cur; }, S, tl, ctx, post, sky, quality };
  window.__lab = lab;
  if (TICK) {
    // Тексеру: әр қадамның кадрын жергілікті қабылдағышқа жібереді (pre — файл атының префиксі)
    window.__snap = async (pre, ks) => {
      const out = [];
      for (const k of ks ?? Array.from({ length: N }, (_, i) => i)) {
        window.scrollTo(0, k * per); window.dispatchEvent(new Event('scroll'));
        await new Promise(r => setTimeout(r, 1100));
        camera.updateMatrixWorld(); scene.updateMatrixWorld(true);
        let n = 0;
        scene.traverse(m => {
          if (!m.userData.label || !m.visible || m.material.opacity < 0.5) return;
          n++;
          const wp = new THREE.Vector3(), ws = new THREE.Vector3(); m.getWorldPosition(wp); m.getWorldScale(ws);
          const px = s2 => { const p = wp.clone().add(new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion).multiplyScalar(s2 * ws.x)).project(camera); return [(p.x * 0.5 + 0.5) * W, (1 - (p.y * 0.5 + 0.5)) * H]; };
          const a = px(-0.5), b = px(0.5), te = Math.min(580, 0.46 * W) + Math.max(0.06 * W, 28) + 24;
          const bad = a[0] < te - 10 ? 'OVERLAP-TEXT' : b[0] > W - 8 ? 'CUT-RIGHT' : a[1] < 70 ? 'TOP' : a[1] > H - 90 ? 'BOTTOM' : '';
          if (bad) out.push(k + ' ' + m.userData.html.replace(/<[^>]+>/g, ' ').slice(0, 20) + ' ' + bad);
        });
        if (!n) out.push(k + ' NO-LABEL');
        post.render();
        await fetch('http://127.0.0.1:8790/' + pre + k, { method: 'POST', body: renderer.domElement.toDataURL('image/png') });
      }
      return out;
    };
  }
  return lab;
}
