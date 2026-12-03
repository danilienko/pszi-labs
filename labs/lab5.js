// Зертханалық жұмыс №5: «Желі аралдары». Жалпақ желі алты аймаққа (аралға) бөлінеді, олардың арасында шлюздер тұр.
// Қадамдар (12): 0 торлы желі · 1 жалпақ желі · 2 жұқтыру · 3 аймақтар · 4 құрылғылар · 5 әдепкі тыйым · 6 әкімші · 7 қашықтан/мердігер · 8 арна, журнал, уақыт · 9-10 шабуылдар · 11 қорытынды
import { startLab } from '../core3d.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { THREE, glass, metal, glowing, mat, ramp, bump, arcCurve, tube, draw, stepLabels, formTimeline, lerp, clamp01, smooth, fade } from '../kit3d.js';
import { createRig } from '../rig.js';
import { createParticles, buildShape } from '../particles.js';
import { glowSprite } from '../cosmos.js';
import { C as IC, hex, legend, hover } from './info.js';
import { ZONES, DEVICES, ATTACKS } from './lab5-data.js';

const BLUE = 0x6aa8ff, MINT = 0x7ff0d0, RED = 0xff4d5e, CORAL = 0xff7a8a, VIOLET = 0xa58bff, AMBER = 0xffc56b;

// Аралдар: орны (x, y, z) және түсі
const ISLANDS = [
  { name: 'Интернет', c: [-2.65, 0.45, 0.0], tint: 0x9fb4c0 },
  { name: 'DMZ', c: [-1.2, 0.2, -1.65], tint: MINT },
  { name: 'Пайдаланушылар', c: [-1.25, -0.1, 1.65], tint: BLUE },
  { name: 'Серверлер', c: [0.5, 0.0, 0.0], tint: BLUE },
  { name: 'Әкімшілік', c: [2.05, 0.35, -1.55], tint: VIOLET },
  { name: 'Резерв', c: [2.05, -0.2, 1.55], tint: AMBER }
];
// Көпірлер: [a, b, рұқсат]
const BRIDGES = [[0, 1, true], [1, 3, true], [2, 3, true], [2, 1, true], [4, 3, true], [3, 5, true], [0, 3, false]];
const H = 0.14;                                              // арал қалыңдығы
const isl = k => new THREE.Vector3(...ISLANDS[k].c);

// Құрылғылар (торлы жиындар): типі, саны, тегіс орны, арал орны
const GROUPS = [];
{
  const add = (kind, n, color, scale, flat, island) => GROUPS.push({ kind, n, color, scale, flat, island });
  add('ws', 30, 0x9fb4c0, 1, i => [-0.2 + ((i % 6) - 2.5) * 0.3, 0.35 + (Math.floor(i / 6) - 2) * 0.3], i => [((i % 6) - 2.5) * 0.17, (Math.floor(i / 6) - 2) * 0.17], 2);
  add('srv', 5, BLUE, 1.5, i => [(i - 2) * 0.42, -1.2], i => [(i - 2) * 0.26, 0], 3);
  add('adm', 1, VIOLET, 1.8, () => [1.9, 1.2], () => [0, 0], 4);
  add('web', 2, MINT, 1.6, i => [-1.9 + i * 0.3, -0.9], i => [(i - 0.5) * 0.4, 0], 1);
  add('bak', 2, AMBER, 1.6, i => [1.9 + i * 0.3, -0.9], i => [(i - 0.5) * 0.4, 0], 5);
}

function hexOutline(r, color, opacity) {
  const pts = [];
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + Math.PI / 6; pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r)); }
  return new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), mat(THREE.LineBasicMaterial, { color, opacity, depthWrite: false }));
}

const KEYS = [
  { pos: [0, 2.4, 12.4], look: [0, 0, 0], fov: 32 }, { pos: [0, 5.2, 10.6], look: [0, 0, 0], fov: 34 },
  { pos: [-2.4, 3, 11.8], look: [0, 0, 0], fov: 34 }, { pos: [0, 3.4, 13.4], look: [0, 0, 0], fov: 34 },
  { pos: [2.2, 2.4, 12.2], look: [0, 0, 0], fov: 34 }, { pos: [-2.2, 2.6, 12.2], look: [0, 0, 0], fov: 34 },
  { pos: [2.6, 2.0, 12.2], look: [0.3, 0, 0], fov: 34 }, { pos: [-2.8, 1.8, 12.4], look: [-0.3, 0, 0], fov: 34 },
  { pos: [0, 4.6, 12], look: [0, 0, 0], fov: 34 }, { pos: [-1.8, 2.6, 12.2], look: [-0.2, 0, 0], fov: 34 },
  { pos: [0, 2.6, 12.4], look: [0, 0, 0], fov: 34 }, { pos: [0, 3.4, 13.4], look: [0, 0, 0], fov: 32 }
];

/* Астероид-арал: үсті жалпақ алтыбұрыш, асты кедір-бұдыр жартас */
function rockGeo(rTop, rBot, depth, rough) {
  const g = new THREE.CylinderGeometry(rTop, rBot, depth, 6, 4, false);
  g.translate(0, -depth / 2, 0);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    if (y > -0.02) continue;
    const n = Math.sin(pos.getX(i) * 12.9 + pos.getZ(i) * 7.3 + y * 5.1) * 0.5 + Math.sin(pos.getZ(i) * 9.7 - pos.getX(i) * 4.1) * 0.5;
    const k = 1 + n * rough * (-y / depth);
    pos.setXYZ(i, pos.getX(i) * k, y + n * rough * 0.25 * (-y / depth), pos.getZ(i) * k);
  }
  g.computeVertexNormals();
  return g;
}
// Бетіндегі шамдар (қалалық оттар секілді)
function lights(n, r, color, seed) {
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const h1 = Math.abs(Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453) % 1, h2 = Math.abs(Math.sin(i * 39.346 + seed * 11.135) * 24634.6345) % 1;
    const ang = h1 * Math.PI * 2, rr = r * 0.86 * Math.sqrt(h2) * (0.6 + 0.4 * Math.cos(((ang * 6 / (Math.PI * 2)) % 1 - 0.5) * Math.PI * 0.6));
    a[i * 3] = Math.cos(ang) * rr; a[i * 3 + 1] = 0.02; a[i * 3 + 2] = Math.sin(ang) * rr;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(a, 3));
  return new THREE.Points(geo, new THREE.PointsMaterial({ color: new THREE.Color(color).multiplyScalar(1.6), size: 0.07, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
}
// Шлюз: ағын өткенде толқындайтын энергия қақпасы
function portalMat(color) {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uTime: { value: 0 }, uAlpha: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 uColor; uniform float uTime, uAlpha; varying vec2 vUv;
      void main(){ float r = length(vUv - 0.5) * 2.0; if (r > 1.0) discard; float w = 0.5 + 0.5 * sin(r * 20.0 - uTime * 4.0);
        float a = (smoothstep(1.0, 0.8, r) * (0.1 + 0.28 * w) + smoothstep(0.1, 0.0, abs(r - 0.93)) * 0.9) * uAlpha; gl_FragColor = vec4(uColor * 1.7, a); }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending
  });
}

startLab({
  camZ: 12.4, halfWidth: 3.9, bloom: [0.55, 0.65, 0.78],
  create({ stage, camera, renderer, quality }) {
    const tip = hover(camera, renderer);
    const net = new THREE.Group();
    net.rotation.x = 0.4;
    net.position.y = 0.2;
    stage.add(net);

    /* Орбиталық шаң: артқы жоспарда жұлдыз бөлшектері */
    const dustShape = buildShape(7000, (i, rnd) => { const u = rnd() * 2 - 1, th = rnd() * Math.PI * 2, s2 = Math.sqrt(1 - u * u), r = 4.2 + rnd() * 3.5; return { x: s2 * Math.cos(th) * r, y: u * r * 0.7, z: s2 * Math.sin(th) * r - 1, c: rnd() < 0.6 ? BLUE : MINT, g: (0.4 + rnd() * 0.5) * 0.5 }; }, 31);
    const dust = createParticles({ count: 7000, size: 0.1, noise: 0.06 });
    dust.setPair(dustShape, dustShape);
    net.add(dust.object);
    const rig = createRig(camera, KEYS);

    /* Үлкен жалпақ тақта (бастапқы желі) */
    const big = new THREE.Group();
    net.add(big);
    const bigPlate = new THREE.Mesh(rockGeo(2.95, 2.55, 0.34, 0.03), metal(0x1d2a33, { metalness: 0.55, roughness: 0.3, env: 1.4 }));
    big.add(bigPlate);
    big.add(lights(40, 2.95, BLUE, 1));
    // Жарықтар: бастапқыда қызыл тамырлар, содан кейін диск жарылатын сызықтар
    const crackPts = [];
    for (let c = 0; c < 6; c++) {
      const a0 = c / 6 * Math.PI * 2 + Math.PI / 6;
      let prev = new THREE.Vector3(0, 0.012, 0);
      for (let sgm = 1; sgm <= 9; sgm++) {
        const rr = sgm / 9 * 2.85, jit = Math.sin(sgm * 7.1 + c * 3.3) * 0.16 * Math.sin(sgm / 9 * Math.PI);
        const cur = new THREE.Vector3(Math.cos(a0 + jit) * rr, 0.012, Math.sin(a0 + jit) * rr);
        crackPts.push(prev, cur); prev = cur;
      }
    }
    const cracks = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(crackPts), new THREE.LineBasicMaterial({ color: RED, transparent: true, opacity: 0, depthWrite: false }));
    big.add(cracks);
    const bigEdge = hexOutline(2.95, BLUE, 0.55);
    bigEdge.position.y = 0.002;
    big.add(bigEdge);
    const switchNode = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), glowing(BLUE, 1.6));
    switchNode.position.set(-0.2, 0.2, 0.35);
    big.add(switchNode);

    /* Алты арал */
    const plates = ISLANDS.map((d, k) => {
      const g = new THREE.Group();
      const body = new THREE.Mesh(rockGeo(0.98, 0.22, 0.95, 0.3), metal(0x1d2a33, { metalness: 0.5, roughness: 0.34, env: 1.3 }));
      const edge = hexOutline(0.98, d.tint, 0.7);
      edge.position.y = 0.002;
      const under = glowSprite(d.tint, 1.7, 0.3);
      under.position.y = -0.9;
      g.add(body, edge, lights(14, 0.98, d.tint, k + 2), under);
      net.add(g);
      return { g, edge, body, d };
    });

    /* Құрылғы блоктары: бір InstancedMesh */
    const TOTAL = GROUPS.reduce((n, g) => n + g.n, 0);
    const itemsMesh = new THREE.InstancedMesh(new RoundedBoxGeometry(0.2, 0.2, 0.2, 3, 0.04), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0.3, clearcoat: 0.8 }), TOTAL);
    itemsMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(TOTAL * 3), 3);
    itemsMesh.frustumCulled = false;
    net.add(itemsMesh);
    const items = [];
    GROUPS.forEach(gr => {
      for (let i = 0; i < gr.n; i++) {
        const [fx, fz] = gr.flat(i), [ix, iz] = gr.island(i);
        items.push({ gr, fx, fz, ix, iz, idx: items.length, i });
      }
    });
    // Әр топтың арал индексі
    const ISL_OF = { ws: 2, srv: 3, adm: 4, web: 1, bak: 5 };
    items.forEach(it => { it.island = ISL_OF[it.gr.kind]; });
    const src = new THREE.Vector2(items[0].fx, items[0].fz);
    let maxD = 0;
    items.forEach(it => { it.d = Math.hypot(it.fx - src.x, it.fz - src.y); maxD = Math.max(maxD, it.d); });
    const dummy = new THREE.Object3D();
    const base = new THREE.Color(), redC = new THREE.Color(RED);

    /* Көпірлер, шлюздер, моншақтар */
    const bridgesG = new THREE.Group();
    net.add(bridgesG);
    const bridges = BRIDGES.map(([a, b, ok]) => {
      const A = isl(a).setY(isl(a).y + 0.12), B = isl(b).setY(isl(b).y + 0.12);
      const curve = arcCurve(A, B, 0.28);
      const m = tube(curve, 0.016, glowing(ok ? MINT : CORAL, ok ? 1.1 : 1.3, ok ? 0.8 : 0.7), 36);
      const mid = curve.getPoint(0.5), tan = curve.getTangent(0.5);
      const gate = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.022, 10, 28), glowing(ok ? MINT : CORAL, 1.6));
      gate.position.copy(mid);
      gate.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tan);
      const portal = new THREE.Mesh(new THREE.CircleGeometry(0.17, 32), portalMat(ok ? MINT : CORAL));
      portal.position.copy(mid);
      portal.quaternion.copy(gate.quaternion);
      bridgesG.add(m, gate, portal);
      return { m, gate, portal, curve, ok, a, b };
    });
    const beads = Array.from({ length: 14 }, (_, i) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 8), glowing(0xffffff, 1.7));
      bridgesG.add(m);
      const tr = Array.from({ length: 6 }, (_, k) => { const s2 = glowSprite(0xffffff, 0.26 * (1 - k / 8), 0.7 - k * 0.1); bridgesG.add(s2); return s2; });
      return { m, tr, br: i % BRIDGES.length };
    });

    /* Қорғаныс құрылғылары: көпір ортасындағы әртүрлі пішінді нышандар */
    const devGeos = [new THREE.OctahedronGeometry(0.15), new THREE.BoxGeometry(0.3, 0.2, 0.08), new THREE.TorusGeometry(0.13, 0.04, 10, 24), new THREE.CylinderGeometry(0.13, 0.13, 0.1, 6), new THREE.IcosahedronGeometry(0.13), new THREE.CylinderGeometry(0.1, 0.1, 0.22, 14), new THREE.ConeGeometry(0.12, 0.24, 4)];
    const devG = new THREE.Group();
    net.add(devG);
    const devSpots = [[0, 0.55], [1, 0.3], [2, 0.3], [3, 0.5], [4, 0.45], [5, 0.5], [1, 0.72]];
    const devices = devSpots.map(([bi, u], i) => {
      const m = new THREE.Mesh(devGeos[i], glowing(i === 4 ? VIOLET : BLUE, 1.6));
      const p = bridges[bi].curve.getPoint(u);
      m.position.copy(p).add(new THREE.Vector3(0, 0.28, 0));
      devG.add(m);
      return m;
    });

    /* Қашықтан қолжетімділік жолдары, журнал жинағыш */
    const remoteG = new THREE.Group();
    net.add(remoteG);
    const rEmp = tube(arcCurve(new THREE.Vector3(-3.5, 1.4, -2.3), isl(4).setY(0.5), 0.9), 0.014, glowing(VIOLET, 1.3, 0.8), 40);
    const rCon = tube(arcCurve(new THREE.Vector3(-3.5, 1.0, 1.9), isl(1).setY(0.4), 0.7), 0.014, glowing(AMBER, 1.3, 0.8), 40);
    remoteG.add(rEmp, rCon);
    const logG = new THREE.Group();
    net.add(logG);
    const logNode = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.22, 20), glowing(0xdff6ff, 1.5));
    logNode.position.set(0.5, 1.5, 0);
    logG.add(logNode);
    const logLines = ISLANDS.map((d, k) => {
      const l = tube(new THREE.LineCurve3(new THREE.Vector3(0.5, 1.4, 0), isl(k).setY(isl(k).y + 0.2)), 0.007, glowing(0xdff6ff, 1, 0.35), 2);
      logG.add(l);
      return l;
    });
    const backup2 = tube(arcCurve(isl(3).setY(0.14), isl(5).setY(0.0), -0.1), 0.012, glowing(AMBER, 1.1, 0.6), 30);
    bridgesG.add(backup2);

    /* Жазулар */
    const L = stepLabels(net);
    L.add(0, 'Торлы желі', [0, 1.5, 0]);
    L.add(1, 'Жалпақ желі', [0, 1.5, 0]);
    L.add(11, 'Қорғалған желі', [0, 1.9, 0], 'min', '#7ff0d0');
    L.add(2, 'Көлденең жылжу', [0, 1.5, 0], 'min', '#ff4d5e');
    L.add(3, '6 аймақ', [0, 1.9, 0]);
    L.add(4, 'Қорғаныс торы', [0, 1.9, 0]);
    L.add(5, 'Әдепкі: тыйым', [0, 1.9, 0]);
    L.add(6, 'Әкімші: VPN + MFA', [0, 1.9, 0], 'min', '#a58bff');
    L.add(7, 'Қашықтан жол', [0, 2.0, 0]);
    L.add(8, 'Журнал · уақыт', [0, 2.1, 0]);
    L.add(9, 'DMZ-де ұсталды', [0, 1.9, 0], 'min', '#ff4d5e');
    L.add(10, 'Шабуыл тоқтатылды', [0, 1.9, 0], 'min', '#ff4d5e');
    const tag = (steps, text, pos, color, parent, cls = 'min sm') => L.add(steps, text, pos, cls, color && hex(color), { noPin: true, parent });
    // Аралдардың атаулары мен түсініктемесі
    plates.forEach((p, k) => {
      tag([3, 11], ISLANDS[k].name, [0, 0.62, 0], ISLANDS[k].tint, p.g);
      const z = ZONES[k];
      if (z) tip.add(p.body, `<b>${z.name}</b>${z.members.join(', ')}<br><small>Бақылау: ${z.controls}</small>`);
    });
    // Бастапқы жалпақ желідегі топтар
    [['Жұмыс станциялары · 30', [-0.2, 1.2]], ['Серверлер', [0, -1.65]], ['Әкімші', [1.9, 1.62]], ['Веб', [-1.75, -1.35]], ['Резерв', [2.05, -1.35]]]
      .forEach(([t, [x, z]]) => tag([1, 2], t, [x, 0.45, z], IC.WHITE));
    // Қорғаныс құрылғылары
    const DEV_NAMES = ['Межелік экран', 'WAF', 'Маршрутизатор', 'L3-коммутатор', 'VPN шлюзі', 'IDS/IPS', 'Межелік экран'];
    devices.forEach((m, i) => {
      tag([4, 5], DEV_NAMES[i], [0, 0.32, 0], i === 4 ? IC.ID : IC.ASSET, m, 'min xs');
      const d = DEVICES.find(x => x.name.startsWith(DEV_NAMES[i].split(' ')[0]));
      tip.add(m, d ? `<b>${d.name}</b>${d.role}` : `<b>${DEV_NAMES[i]}</b>`);
    });
    tag([6, 6], 'VPN → MFA → аралық торап', [-1.6, 1.75, -2.0], IC.ID, net, 'min xs');
    tag([7, 7], 'Қызметкер · мердігер', [-1.9, 1.35, 1.9], IC.WARN, net, 'min xs');
    tag([8, 8], 'Журнал сервері · NTP', [0.5, 1.95, 0], IC.WHITE, net, 'min xs');
    tag([9, 9], ATTACKS[0].name, [-1.2, 1.0, -1.65], IC.THREAT, net, 'min xs');
    tag([10, 10], 'Зиянды БҚ · әкімші тіркелгісі', [0.3, 1.2, 1.4], IC.THREAT, net, 'min xs');
    const LG = legend({
      0: [[IC.ASSET, 'Ұйымның желісі: 30 станция және серверлер']],
      1: [[IC.WHITE, 'Бәрі бір желіде — бөлінбеген']],
      2: [[IC.THREAT, 'Зиянды БҚ бүкіл желіге таралады']],
      3: ISLANDS.map(d => [d.tint, d.name]),
      4: [[IC.ASSET, 'Аймақаралық қорғаныс құрылғылары']],
      5: [[IC.SAFE, 'Рұқсат етілген көпір'], [IC.THREAT, 'Тыйым (әдепкі бойынша)']],
      6: [[IC.ID, 'Әкімші жолы: VPN + MFA + аралық торап']],
      7: [[IC.ID, 'Қызметкер'], [IC.WARN, 'Мердігер']],
      8: [[IC.WHITE, 'Журнал жинау және уақыт синхрондау']],
      9: [[IC.THREAT, 'Шабуыл DMZ шекарасында тоқтады']],
      11: [[IC.SAFE, 'Сегменттелген, бақыланатын желі']]
    });

    const S0 = { form: 0 };
    const tmp = new THREE.Vector3();

    function apply(S, t) {
      const f = S.form;
      net.rotation.y = Math.sin(t * 0.17) * 0.16 + f * 0.02;
      rig.apply(f);
      dust.update({ time: t, morph: 0, vel: 0, pixelRatio: renderer.getPixelRatio(), scale: quality.particles });
      const split = ramp(f, 2.4, 3.3);                 // тақта → аралдар
      const flatK = 1 - split;

      // Тақталар
      big.visible = flatK > 0.01;
      big.scale.setScalar(Math.max(0.001, lerp(1, 0.6, split)));
      fade(big, flatK * ramp(f, 0.2, 0.9));
      const crackIn = ramp(f, 1.3, 2.0), crackHot = ramp(f, 2.0, 2.7);
      cracks.material.opacity = crackIn * flatK;
      cracks.material.color.set(RED).lerp(new THREE.Color(0xffffff), crackHot).multiplyScalar(1 + crackHot * 1.2);
      plates.forEach((p, k) => {
        const c = isl(k);
        p.g.position.set(lerp(0, c.x, split), lerp(0, c.y, split) + Math.sin(t * 0.6 + k) * 0.025 * split, lerp(0, c.z, split));
        p.g.visible = split > 0.01;
        p.g.scale.setScalar(Math.max(0.001, split));
      });

      // Жұқтыру толқыны және шабуылдар
      const inf = ramp(f, 1.4, 2.2) * (1 - ramp(f, 2.6, 3.0));
      const atk1 = ramp(f, 8.4, 9.0) * (1 - ramp(f, 9.8, 10.2));
      const atk2 = ramp(f, 9.8, 10.4) * (1 - ramp(f, 10.55, 10.85));
      // Блоктар
      items.forEach(it => {
        const c = isl(it.island);
        const arc = Math.sin(Math.PI * split) * 0.4;
        const y0 = lerp(0.07 + it.gr.scale * 0.01, c.y + H * 0.5 + 0.02, split);
        dummy.position.set(lerp(it.fx, c.x + it.ix, split), y0 + arc + it.gr.scale * 0.05, lerp(it.fz, c.z + it.iz, split));
        dummy.scale.setScalar(it.gr.scale * (it.gr.kind === 'ws' ? 0.85 : 1));
        dummy.rotation.set(0, split * 0.5, 0);
        dummy.updateMatrix();
        itemsMesh.setMatrixAt(it.idx, dummy.matrix);
        let red = clamp01(inf * 1.5 - (it.d / maxD) * 1.2);
        if (it.gr.kind === 'web') red = Math.max(red, atk1);
        if (it.gr.kind === 'ws') red = Math.max(red, atk2 * clamp01(1.2 - it.i / 30 * 0.5));
        base.set(it.gr.color).lerp(redC, smooth(clamp01(red)));
        itemsMesh.setColorAt(it.idx, base);
      });
      itemsMesh.instanceMatrix.needsUpdate = true;
      itemsMesh.instanceColor.needsUpdate = true;
      switchNode.scale.setScalar(1 + 0.15 * Math.sin(t * 2));

      // Аралдардың жиегі: шабуылдарда қызарады
      plates.forEach((p, k) => {
        const hit = (k === 1 ? atk1 : k === 2 ? atk2 : 0);
        p.edge.material.color.set(ISLANDS[k].tint).lerp(redC, hit);
        p.edge.material.opacity = 0.7;
      });

      // Көпірлер және шлюздер
      const brDraw = ramp(f, 3.6, 4.4);
      const dim = ramp(f, 5.6, 6.2) * (1 - ramp(f, 6.8, 7.2));       // 6-қадам: әкімші жолынан басқасы бұғаттанады
      bridges.forEach((b, i) => {
        draw(b.m, brDraw);
        const isAdmin = BRIDGES[i][0] === 4 || BRIDGES[i][1] === 4;
        b.m.material.opacity = (b.ok ? 0.8 : 0.7) * (isAdmin ? 1 : 1 - 0.7 * dim);
        const gateK = ramp(f, 4.7, 5.4);
        b.gate.scale.setScalar(Math.max(0.001, gateK) * (1 + 0.1 * Math.sin(t * 2 + i)));
        b.gate.visible = gateK > 0.01;
        b.gate.material.opacity = (isAdmin ? 1 : 1 - 0.7 * dim);
        b.portal.visible = gateK > 0.01;
        b.portal.scale.setScalar(Math.max(0.001, gateK) * 1.0);
        b.portal.material.uniforms.uTime.value = t + i;
        b.portal.material.uniforms.uAlpha.value = (isAdmin ? 1 : 1 - 0.7 * dim) * gateK;
      });
      beads.forEach((bd, i) => {
        const br = bridges[bd.br];
        let u = (t * 0.28 + i * 0.173) % 1;
        if (!br.ok) u = 0.42 * (0.5 - 0.5 * Math.cos(((t * 0.5 + i * 0.3) % 1) * Math.PI * 2));   // тыйым: шлюзге дейін барып қайтады
        if (BRIDGES[bd.br][1] === 3 && BRIDGES[bd.br][0] === 1 && (atk1 > 0.01)) u = 0.42 * (0.5 - 0.5 * Math.cos(((t * 0.6 + i * 0.2) % 1) * Math.PI * 2));
        bd.m.position.copy(br.curve.getPoint(clamp01(u)));
        const show = ramp(f, 4.9, 5.5);
        bd.m.visible = show > 0.1 && (br.ok || i % 3 === 0);
        const hot = br.ok && atk1 < 0.01;
        bd.m.material.color.set(hot ? 0xffffff : 0xff6b7a).multiplyScalar(1.7);
        bd.tr.forEach((s2, k) => { s2.visible = bd.m.visible; s2.position.copy(br.curve.getPoint(clamp01(u - (k + 1) * 0.022))); s2.material.color.set(hot ? 0x9fd8ff : 0xff5a6a); });
      });

      // Құрылғылар
      devices.forEach((m, i) => {
        const s = ramp(f, 3.9 + i * 0.07, 4.6 + i * 0.07);
        m.scale.setScalar(Math.max(0.001, s) * (1 + 0.08 * Math.sin(t * 2 + i)));
        m.rotation.y = t * 0.6 + i;
      });

      // Қашықтан жолдар, журнал
      const rem = ramp(f, 6.8, 7.5);
      draw(rEmp, rem); draw(rCon, rem);
      const lg = ramp(f, 7.7, 8.4);
      logG.visible = lg > 0.01;
      logLines.forEach(l => { l.visible = lg > 0.01; l.material.opacity = 0.35 * lg; });
      logNode.scale.setScalar(Math.max(0.001, lg));
      backup2.visible = lg > 0.01; draw(backup2, lg);

      L.update(f);
      LG.update(f);
    }

    function timeline(tl, { S, K, D }) { formTimeline(tl, S, K, D, 12); }
    return { S0, apply, timeline };
  }
});
