// Зертханалық жұмыс №1 (ISO/IEC 27000): «Стандарттар конструкторы» — әр бөлік өз атымен жазылған 3D-инфографика.
//  0 үш стандарт · 1-3 27013: 27001 + 20000-1 → ортақ процестер → PDCA · 4-8 27016: қауіпсіздік таразысы · 9-11 27017: бұлттық стек
import { startLab } from '../core3d.js';
import { THREE, ramp, stepLabels, formTimeline, lerp } from '../kit3d.js';
import { glowSprite } from '../cosmos.js';
import { createRig } from '../rig.js';
import { C, hex, holoBox, tickHolo, glowMat, ringMesh, lineMesh, dust, legend, hover, span } from './info.js';

const PDCA = [{ k: 'P', t: 'Жоспарлау', c: C.ASSET }, { k: 'D', t: 'Орындау', c: C.SAFE }, { k: 'C', t: 'Тексеру', c: C.WARN }, { k: 'A', t: 'Жетілдіру', c: C.ID }];
const LAYERS = ['Физикалық', 'Желі', 'Виртуализация', 'Операциялық жүйе', 'Қолданба', 'Деректер'];
const CTRL = ['Шифрлау', 'IAM · MFA', 'Журнал · мониторинг'];
const KEYS = [
  { pos: [0, 0.6, 12], look: [0, 0, 0], fov: 32 }, { pos: [1.4, 1.2, 11.6], look: [0, 0, 0], fov: 33 },
  { pos: [0, 3.6, 10.6], look: [0, 0, 0], fov: 34 }, { pos: [0, 0.4, 11.2], look: [0, 0, 0], fov: 33 },
  { pos: [0, 0.8, 12.4], look: [0, 0.2, 0], fov: 33 }, { pos: [-1.6, 0.9, 11.8], look: [0, 0.2, 0], fov: 33 },
  { pos: [1.6, 0.7, 11.8], look: [0, 0.2, 0], fov: 33 }, { pos: [0, 0.9, 12.2], look: [0, 0.2, 0], fov: 33 },
  { pos: [0, 0.7, 12.4], look: [0, 0.2, 0], fov: 33 }, { pos: [2.6, 1.8, 11.6], look: [0, 0, 0], fov: 33 },
  { pos: [3.6, 1.0, 11], look: [0, 0, 0], fov: 33 }, { pos: [0, 1.4, 12.8], look: [0, 0, 0], fov: 32 }
];

startLab({
  camZ: 12.2, halfWidth: 3.7, bloom: [0.4, 0.5, 0.82],
  create({ stage, camera, renderer, quality }) {
    const G = new THREE.Group();
    stage.add(G);
    const D = dust(G);
    const L = stepLabels(G);
    const tip = hover(camera, renderer);
    const tag = (steps, text, pos, color, parent) => L.add(steps, text, pos, 'min sm', color && hex(color), { noPin: true, parent });

    /* 0 · Үш стандарт: үш тақтадан тұратын мұнара */
    const tower = [['27013', 'Біріктіру', C.ASSET], ['27016', 'Экономика', C.WARN], ['27017', 'Бұлт', C.ID]].map(([n, t, c], i) => {
      const b = holoBox(3.0, 0.5, 1.6, c);
      b.g.position.y = 0.95 - i * 0.95;
      G.add(b.g);
      tag([0, 0], `ISO/IEC ${n} · ${t}`, [0, 0.42, 0.9], c, b.g);
      tip.add(b.body, `<b>ISO/IEC ${n}</b>${t}`);
      return b;
    });

    /* 1-3 · 27001 және 20000-1 тақталары, ортақ процестер */
    const slabA = holoBox(2.0, 0.36, 1.4, C.ASSET), slabB = holoBox(2.0, 0.36, 1.4, C.WARN);
    G.add(slabA.g, slabB.g);
    tag([1, 2], 'ISO/IEC 27001', [-0.55, 0.5, 0], C.ASSET, slabA.g);
    tag([1, 2], 'ISO/IEC 20000-1', [0.55, 0.5, 0], C.WARN, slabB.g);
    tip.add(slabA.body, '<b>ISO/IEC 27001</b>Ақпараттық қауіпсіздікті басқару жүйесі (АҚБЖ)');
    tip.add(slabB.body, '<b>ISO/IEC 20000-1</b>ІТ-қызметтерді басқару жүйесі (ҚБЖ)');
    const shared = ['Құжаттар', 'Тәуекел', 'Аудит'].map((t, i) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.26), glowMat(C.SAFE, 1.6));
      m.position.set(0, 0.36, (i - 1) * 0.44);
      G.add(m);
      return m;
    });

    /* 3 · PDCA сақинасы: төрт доға және жүгіретін комета */
    const pdca = new THREE.Group();
    G.add(pdca);
    PDCA.forEach((p, i) => {
      const seg = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.09, 12, 64, Math.PI / 2 - 0.08), glowMat(p.c, 1.4, 0.95));
      seg.rotation.z = Math.PI / 2 - (i + 1) * Math.PI / 2 + 0.04;
      pdca.add(seg);
      const a = Math.PI / 2 - (i + 0.5) * Math.PI / 2;
      tag([3, 3], `${p.k} · ${p.t}`, [Math.cos(a) * 1.75 * 1.18, Math.sin(a) * 1.75 * 1.05 - 0.1, 0], p.c, pdca);
    });
    const comet = Array.from({ length: 10 }, (_, i) => { const s = glowSprite(0xffffff, 0.55 * (1 - i / 12), 1 - i / 11); pdca.add(s); return s; });

    /* 4-8 · Қауіпсіздік таразысы */
    const scale = new THREE.Group();
    G.add(scale);
    const post = holoBox(0.14, 2.3, 0.14, C.STEEL, { base: 'bottom' });
    post.g.position.y = -1.5;
    const baseB = holoBox(1.4, 0.12, 0.8, C.STEEL);
    baseB.g.position.y = -1.5;
    scale.add(post.g, baseB.g);
    const beam = new THREE.Group();
    beam.position.y = 0.85;
    scale.add(beam);
    const bar = holoBox(4.4, 0.08, 0.16, C.WHITE);
    beam.add(bar.g);
    const mkPan = c => {
      const g = new THREE.Group(), disk = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.6, 0.06, 40), glowMat(c, 0.9, 0.55)), rim = ringMesh(0.75, c, 0.018);
      rim.rotation.x = Math.PI / 2;
      g.add(disk, rim);
      scale.add(g);
      const str = lineMesh([new THREE.Vector3(), new THREE.Vector3(0, -1, 0)], C.WHITE, 0.45);
      scale.add(str);
      return { g, disk, rim, str };
    };
    const panL = mkPan(C.ASSET), panR = mkPan(C.SAFE);
    const assetCube = holoBox(0.62, 0.62, 0.62, C.ASSET, { base: 'bottom', boost: 1.3 });
    panL.g.add(assetCube.g);
    tip.add(assetCube.body, '<b>Актив құны</b>120 млн ₸ (мысал): студенттер деректері мен оқу жүйелері');
    const threats = Array.from({ length: 5 }, (_, i) => {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 1), glowMat(C.THREAT, 1.8));
      m.position.set(-0.45 + (i % 3) * 0.45, 0.85 + Math.floor(i / 3) * 0.32, 0.05 * i);
      panL.g.add(m);
      return m;
    });
    const measure = holoBox(0.9, 0.42, 0.7, C.SAFE, { base: 'bottom', boost: 1.3 });
    panR.g.add(measure.g);
    tip.add(measure.body, '<b>Қорғау шарасы</b>Шара құны ықтимал залалдан аз болуы керек (27016)');
    tag([5, 6], 'Актив', [0, -0.32, 0], C.ASSET, panL.g);
    tag([6, 6], 'Қауіптер', [0, 1.65, 0], C.THREAT, panL.g);
    tag([7, 8], 'Шара құны', [0, -0.32, 0], C.SAFE, panR.g);

    /* 9-11 · Бұлттық стек */
    const cloud = new THREE.Group();
    G.add(cloud);
    const layers = LAYERS.map((n, i) => {
      const b = holoBox(3.0, 0.18, 2.0, C.ASSET);
      cloud.add(b.g);
      L.add([9, 11], n, [0, 0.02, 1.08], 'min xs', hex(C.WHITE), { noPin: true, parent: b.g });
      tip.add(b.body, `<b>${n}</b>${i < 3 ? 'Провайдер жауап береді' : 'Тұтынушы жауап береді'} (ортақ жауапкершілік моделі)`);
      return b;
    });
    L.add([10, 10], 'Тұтынушы', [-1.6, 0.75, 0], 'min sm ar', hex(C.ASSET), { noPin: true, parent: cloud });
    L.add([10, 10], 'Провайдер', [-1.6, -0.95, 0], 'min sm ar', hex(C.STEEL), { noPin: true, parent: cloud });
    const ctrl = CTRL.map((n, i) => {
      const g = new THREE.Group(), ring = ringMesh(2.25 + i * 0.28, C.SAFE, 0.012, 1.4), sat = new THREE.Mesh(new THREE.OctahedronGeometry(0.14), glowMat(C.SAFE, 2));
      ring.rotation.x = Math.PI / 2;
      g.add(ring, sat);
      g.position.y = -0.6 + i * 0.75;
      cloud.add(g);
      tag([11, 11], n, [0, 0.32, 0], C.SAFE, sat);
      return { g, ring, sat, r: 2.25 + i * 0.28 };
    });

    /* Тақырыптар (кадрдың жоғарғы бөлігінде) */
    ['Үш стандарт', '27001 + 20000-1', 'Ортақ процестер', 'PDCA циклі', 'Қауіпсіздік таразысы', 'Актив құны<b>120 млн ₸</b>', 'Күтілетін залал', 'Шара құны', 'Ықтимал залал<b>−80%</b>', 'Бұлттық стек', 'Ортақ жауапкершілік', 'Бақылау шаралары']
      .forEach((t, k) => L.add(k, t, [0, 2.6, 0], t.includes('<b>') ? 'val' : 'min'));

    const LG = legend({
      0: [[C.ASSET, '27013 — жүйелерді біріктіру'], [C.WARN, '27016 — қауіпсіздік экономикасы'], [C.ID, '27017 — бұлттық қауіпсіздік']],
      1: [[C.ASSET, 'ISO/IEC 27001 — ақпараттық қауіпсіздік'], [C.WARN, 'ISO/IEC 20000-1 — ІТ-қызметтер']],
      2: [[C.ASSET, '27001'], [C.WARN, '20000-1'], [C.SAFE, 'Қиылысу — ортақ процестер']],
      3: PDCA.map(p => [p.c, `${p.k} — ${p.t}`]),
      4: [[C.ASSET, 'Сол табақ — актив пен залал'], [C.SAFE, 'Оң табақ — қорғау құны']],
      6: [[C.ASSET, 'Актив'], [C.THREAT, 'Қауіптер — күтілетін залал'], [C.SAFE, 'Шара']],
      8: [[C.THREAT, 'Қалдық тәуекел (−80%)'], [C.SAFE, 'Шара құны < залал']],
      9: [[C.ASSET, 'Бұлттық стектің 6 қабаты']],
      10: [[C.STEEL, 'Провайдер жауап береді'], [C.ASSET, 'Тұтынушы жауап береді']],
      11: [[C.SAFE, 'Бақылау шаралары (27017)']]
    });

    const rig = createRig(camera, KEYS);
    const S0 = { form: 0 };
    const tmp = new THREE.Vector3();

    function apply(S, t) {
      const f = S.form;
      G.rotation.y = Math.sin(t * 0.18) * 0.12;
      rig.apply(f);
      tickHolo(t);
      D.update(t, renderer, quality);

      /* Мұнара */
      const tw = span(f, 0, 0);
      tower.forEach((b, i) => { b.set(null, tw); b.g.position.x = (i - 1) * 1.2 * (1 - tw); });

      /* 27001 / 20000-1 */
      const join = ramp(f, 2.5, 3.0);
      const sv = span(f, 1, 2) * (1 - join);
      const near = ramp(f, 1.3, 2.0);
      slabA.set(null, sv); slabB.set(null, sv);
      slabA.g.position.set(lerp(-1.35, -0.62, near) * (1 - join), 0, 0);
      slabB.g.position.set(lerp(1.35, 0.62, near) * (1 - join), 0, 0);
      shared.forEach((m, i) => { const k = span(f, 2, 2) * (1 - join); m.visible = k > 0.01; m.scale.setScalar(Math.max(0.001, k) * (1 + 0.1 * Math.sin(t * 3 + i))); m.material.opacity = k; });

      /* PDCA */
      const pk = span(f, 3, 3);
      pdca.visible = pk > 0.01;
      pdca.scale.setScalar(Math.max(0.001, lerp(0.4, 1, pk)));
      pdca.children.forEach(c => { if (c.isMesh && c.geometry.type === 'TorusGeometry') c.material.opacity = 0.95 * pk; });
      comet.forEach((s, i) => { const a = -t * 1.4 - i * 0.07; s.position.set(Math.cos(a) * 1.45, Math.sin(a) * 1.45, 0.05); s.material.opacity = (1 - i / 11) * pk; });

      /* Таразы */
      const sk = span(f, 4, 8);
      scale.visible = sk > 0.01;
      scale.scale.setScalar(Math.max(0.001, lerp(0.6, 1, sk)));
      [post, baseB, bar].forEach(b => b.set(null, sk));
      const assetK = ramp(f, 4.5, 5.0), thK = ramp(f, 5.5, 6.0), msK = ramp(f, 6.5, 7.0), resK = ramp(f, 7.6, 8.0);
      const ang = 0.13 * assetK + 0.2 * thK - 0.29 * msK - 0.06 * resK + 0.015 * Math.sin(t * 1.3);
      beam.rotation.z = ang;
      [[panL, -2.05], [panR, 2.05]].forEach(([p, x]) => {
        tmp.set(x * Math.cos(ang), 0.85 + x * Math.sin(ang), 0);
        p.g.position.set(tmp.x, tmp.y - 1.15, 0);
        p.str.position.copy(tmp); p.str.scale.y = 1.12;
        p.disk.material.opacity = 0.55 * sk; p.rim.material.opacity = sk; p.str.material.opacity = 0.45 * sk;
      });
      assetCube.set(null, assetK * sk);
      assetCube.g.scale.setScalar(Math.max(0.001, assetK));
      threats.forEach((m, i) => { const k = ramp(f, 5.4 + i * 0.08, 5.9 + i * 0.08) * sk; m.visible = k > 0.01; m.scale.setScalar(Math.max(0.001, k * (1 - 0.75 * resK)) * (1 + 0.08 * Math.sin(t * 4 + i))); m.material.opacity = k; });
      measure.set(null, msK * sk);
      measure.g.scale.setScalar(Math.max(0.001, msK));

      /* Бұлттық стек */
      const ck = span(f, 9, 11);
      cloud.visible = ck > 0.01;
      const split = ramp(f, 9.6, 10.1);
      layers.forEach((b, i) => {
        const up = i >= 3;
        b.g.position.y = -1.15 + i * 0.44 + (up ? 0.22 : -0.22) * split;
        b.set(split > 0.5 ? (up ? C.ASSET : C.STEEL) : C.ASSET, ramp(f, 8.6 + i * 0.08, 9.1 + i * 0.08) * ck);
      });
      ctrl.forEach((c, i) => {
        const k = ramp(f, 10.6 + i * 0.1, 11.1 + i * 0.1) * ck;
        c.g.visible = k > 0.01;
        c.ring.material.opacity = 0.8 * k; c.sat.material.opacity = k;
        const a = t * (0.5 + i * 0.15) + i * 2;
        c.sat.position.set(Math.cos(a) * c.r, 0, Math.sin(a) * c.r);
        c.sat.rotation.y = t;
      });

      L.update(f);
      LG.update(f);
    }

    function timeline(tl, { S, K, D: DUR }) { formTimeline(tl, S, K, DUR, 12); }
    return { S0, apply, timeline };
  }
});
