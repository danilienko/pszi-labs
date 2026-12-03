// Зертханалық жұмыс №3: «Деректер ағынының 3D-сызбасы». Кіріспеде — қара ұңғыма (қорғалатын актив),
// одан кейін әр түйін өз атымен тұғырда тұрады, сенім шекаралары — мөлдір қабырғалар, бұзушылар сырттан жақындайды.
// Қадамдар (12): 0 актив · 1 жүйе шекарасы · 2 ағындар · 3 сенім шекаралары · 4 бұзушылар · 5 STRIDE · 6 12 қауіп · 7 T-01 тізбегі · 8-10 тәуекел матрицасы · 11 шаралар
import { startLab } from '../core3d.js';
import { THREE, ramp, stepLabels, formTimeline, clamp01, lerp } from '../kit3d.js';
import { glowSprite } from '../cosmos.js';
import { createRig } from '../rig.js';
import { createParticles, buildShape } from '../particles.js';
import { C, hex, holo, holoBox, tickHolo, glowMat, ringMesh, lineMesh, dust, legend, hover, span, arc, flow } from './info.js';
import { NODES, FLOWS, THREATS, TOP_FIVE, ATTACKERS, BOUNDARIES, STRIDE } from './lab3-data.js';

const ZONE_C = { 'Интернет': C.STEEL, 'DMZ': C.WARN, 'Ішкі желі': C.ASSET, 'Дерекқор аймағы': C.ID };
const STRIDE_C = { S: 0xff6a7a, T: 0xffb547, R: 0x7ff0d0, I: 0x6aa8ff, D: 0xa58bff, E: 0xff9db8 };
// Сызба тік орналасады: жоғарыда Интернет, төменде дерекқор аймағы; шекаралар — көлденең «қабаттар»
const Yv = x => (510 - x) / 225 - 0.55, Xh = y => (y - 200) / 105;
const npos = id => { const n = NODES.find(m => m.id === id); return new THREE.Vector3(Xh(n.y), Yv(n.x), 0); };
const count = {};
THREATS.forEach(t => { const k = t.p + '-' + t.i; count[k] = (count[k] || 0) + 1; });
const topCells = new Set(TOP_FIVE.map(t => t.p + '-' + t.i));
const CELLS = [];
for (let p = 1; p <= 3; p++) for (let i = 1; i <= 3; i++) {
  const key = p + '-' + i, n = count[key] || 0, score = p * i;
  CELLS.push({ x: (i - 2) * 1.05, z: (2 - p) * 1.05, h: 0.1 + n * 0.55, n, top: topCells.has(key), c: score >= 6 ? C.THREAT : score >= 3 ? C.WARN : C.SAFE });
}
const CHAIN = ['F1', 'F2', 'F4', 'F5', 'F6'];
const KEYS = [
  { pos: [0, 0.9, 10.4], look: [0, 0.6, 0], fov: 30 }, { pos: [0, 1.4, 12.6], look: [0, 0, 0], fov: 34 },
  { pos: [-1.2, 1.6, 12.4], look: [0, 0, 0], fov: 34 }, { pos: [0, 2.6, 12.2], look: [0, 0, 0], fov: 34 },
  { pos: [1.2, 1.4, 12.4], look: [0, 0, 0], fov: 34 }, { pos: [0, 1.2, 12.6], look: [0, 0, 0], fov: 34 },
  { pos: [-1.0, 1.6, 12.4], look: [0, 0, 0], fov: 34 }, { pos: [0.8, 1.4, 12.4], look: [0, 0, 0], fov: 34 },
  { pos: [0, 5.0, 11.4], look: [0, -0.6, 0], fov: 35 }, { pos: [-2.4, 3.4, 11.8], look: [0, -0.4, 0], fov: 35 },
  { pos: [2.2, 3.0, 11.8], look: [0, -0.4, 0], fov: 35 }, { pos: [0, 1.8, 12.6], look: [0, 0, 0], fov: 34 }
];

startLab({
  camZ: 12.6, halfWidth: 3.45, bloom: [0.36, 0.5, 0.84],
  create({ stage, camera, renderer, quality, fx }) {
    const G = new THREE.Group();
    stage.add(G);
    const D = dust(G);
    const L = stepLabels(G);
    const tip = hover(camera, renderer);
    const tag = (steps, text, pos, color, parent, cls = 'min sm') => L.add(steps, text, pos, cls, color && hex(color), { noPin: true, parent });

    /* 0 · Кіріспе: қара ұңғыма — қорғалатын актив */
    const hole = new THREE.Group();
    hole.position.y = 0.6;
    G.add(hole);
    hole.add(new THREE.Mesh(new THREE.SphereGeometry(0.46, 48, 32), new THREE.MeshBasicMaterial({ color: 0x000000 })));
    const photon = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.014, 10, 160), glowMat(0xffeedd, 1.25));
    hole.add(photon);
    const diskShape = buildShape(14000, (i, rnd) => {
      const r = 0.6 + Math.pow(rnd(), 1.6) * 0.62, a = rnd() * Math.PI * 2, k = (r - 0.6) / 0.62;
      return { x: Math.cos(a) * r, y: (rnd() - 0.5) * 0.03 * (1 + k * 2), z: Math.sin(a) * r, c: k < 0.2 ? 0xfff2de : k < 0.55 ? 0xffb061 : 0xe8602c, g: (1.9 - k) * 0.5 };
    }, 41);
    const disk = createParticles({ count: 14000, size: 0.07, noise: 0.012 });
    disk.setPair(diskShape, diskShape);
    const diskG = new THREE.Group();
    diskG.rotation.set(0.3, 0, -0.16);
    diskG.add(disk.object);
    hole.add(diskG);

    /* Деректер ағынының сызбасы */
    const dfd = new THREE.Group();
    G.add(dfd);
    // Жүйе шекарасы (пунктир тіктөртбұрыш)
    const by0 = Yv(1000) - 0.35, by1 = Yv(330) - 0.12, bw = 1.75;
    const border = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([[-bw, by0], [bw, by0], [bw, by1], [-bw, by1]].map(([x, y]) => new THREE.Vector3(x, y, -0.7))), new THREE.LineDashedMaterial({ color: new THREE.Color(C.ASSET).multiplyScalar(1.4), dashSize: 0.16, gapSize: 0.1, transparent: true, depthWrite: false }));
    border.computeLineDistances();
    dfd.add(border);
    tag([1, 1], 'Жүйе шекарасы', [0, by0 - 0.25, -0.7], C.ASSET, dfd);
    // Түйіндер: тұғыр + түрге сай белгіше
    const nodes = NODES.map(n => {
      const c = ZONE_C[n.zone] ?? C.ASSET, g = new THREE.Group();
      g.position.copy(npos(n.id));
      const ped = holoBox(0.62, 0.1, 0.62, c, { base: 'bottom' });
      g.add(ped.g);
      let icon;
      if (n.kind === 'Сыртқы субъект') { icon = new THREE.Group(); const head = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), holo(c, { boost: 1.5 })); head.position.y = 0.48; const body = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.32, 16), holo(c, { boost: 1.5 })); body.position.y = 0.26; icon.add(head, body); }
      else if (n.kind === 'Деректер қоймасы') { icon = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.34, 24), holo(c, { boost: 1.6 })); icon.position.y = 0.3; }
      else if (n.kind === 'Клиент') { icon = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.04), holo(c, { boost: 1.6 })); icon.position.y = 0.34; }
      else { icon = new THREE.Mesh(new THREE.OctahedronGeometry(0.2), holo(c, { boost: 1.6 })); icon.position.y = 0.34; }
      g.add(icon);
      dfd.add(g);
      const left = g.position.x < -0.3, tp = [left ? -0.6 : 0.6, 0.28, 0], cl = left ? 'min sm ar' : 'min sm al';
      tag([1, 7], n.name, tp, c, g, cl);
      tag([11, 11], n.name, tp, c, g, cl);
      tip.add(ped.body, `<b>${n.name}</b>${n.kind}<br><small>Аймақ: ${n.zone}</small>`);
      return { n, g, ped, icon };
    });
    // Ағындар
    const flowsG = new THREE.Group();
    dfd.add(flowsG);
    const flows = FLOWS.map(fl => {
      const a = npos(fl.from).add(new THREE.Vector3(0, 0.3, 0)), b = npos(fl.to).add(new THREE.Vector3(0, 0.3, 0));
      const curve = new THREE.QuadraticBezierCurve3(a, a.clone().lerp(b, 0.5).add(new THREE.Vector3(0, 0, 0.55)), b);
      const F = flow(flowsG, curve, C.SAFE, 3, 0.26);
      const mid = curve.getPoint(0.5);
      tag([2, 2], fl.id, [mid.x + 0.12, mid.y, mid.z], C.SAFE, dfd, 'min xs al');
      const letters = [...new Set(THREATS.filter(t => t.flow === fl.id).map(t => t.stride))];
      if (letters.length) tag([5, 5], letters.join(' · '), [mid.x - 0.12, mid.y, mid.z], STRIDE_C[letters[0]], dfd, 'min sm ar');
      tip.add(F.line, `<b>${fl.id} · ${fl.name}</b>${NODES.find(n => n.id === fl.from).name} → ${NODES.find(n => n.id === fl.to).name}`);
      return { fl, F, curve, mid };
    });
    // Сенім шекаралары: мөлдір тік қабырғалар
    const walls = BOUNDARIES.map(b => {
      const g = new THREE.Group();
      const geo = new THREE.PlaneGeometry(3.8, 1.9);
      const plane = new THREE.Mesh(geo, holo(C.ID, { boost: 0.9 }));
      const edge = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: new THREE.Color(C.ID).multiplyScalar(1.7), transparent: true, depthWrite: false }));
      plane.add(edge);
      plane.rotation.x = -Math.PI / 2;
      g.add(plane);
      g.position.y = Yv(b.x) + 0.05;
      dfd.add(g);
      tag([3, 7], b.id, [1.95, 0, 0], C.ID, g, 'min sm al');
      tag([11, 11], b.id, [1.95, 0, 0], C.SAFE, g, 'min sm al');
      tip.add(plane, `<b>${b.id} · ${b.name}</b>${b.description}`);
      return { b, g, plane, edge };
    });
    // Бұзушылар
    const ATT_POS = { external: [-2.15, Yv(60)], internal: [2.15, Yv(600)], contractor: [2.15, Yv(60) - 0.2] };
    const attackers = ATTACKERS.map((a, i) => {
      const g = new THREE.Group(), body = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 16), glowMat(C.THREAT, 1.6)), head = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 10), glowMat(C.THREAT, 1.8));
      body.position.y = 0.2; head.position.y = 0.44;
      const halo = glowSprite(C.THREAT, 0.9, 0.5); halo.position.y = 0.3;
      g.add(body, head, halo);
      const [x, z] = ATT_POS[a.id] ?? [-2.15, 0];
      g.position.set(x, z, 0);
      dfd.add(g);
      tag([4, 4], a.name, [0, 0.72, 0], C.THREAT, g);
      tip.add(body, `<b>${a.name}</b>Мақсаты: ${a.motive}<br><small>Мүмкіндігі: ${a.capability}</small>`);
      return { a, g, x, z, i };
    });
    // 12 қауіп: шекара маңындағы қызыл кристалдар
    const pins = THREATS.map((th, i) => {
      const fl = flows.find(f => f.fl.id === th.flow), wall = walls.find(w => w.b.id === th.boundary);
      const p = fl.mid.clone();
      const same = THREATS.filter(t => t.flow === th.flow), k = same.indexOf(th);
      p.x += 0.3; p.y += k * 0.26; p.z += 0.1;
      const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.085), glowMat(C.THREAT, 2));
      m.position.copy(p);
      dfd.add(m);
      tag([6, 6], th.id, [p.x + 0.14, p.y, p.z], C.THREAT, dfd, 'min xs al');
      tip.add(m, `<b>${th.id} · ${th.name}</b>STRIDE: ${th.stride} — ${STRIDE[th.stride]}<br><small>${th.flow} · ${th.boundary} · тәуекел ${th.p}×${th.i}=${th.p * th.i}</small>`);
      return { m, th, wall };
    });

    /* 8-10 · Тәуекел матрицасы */
    const mx = new THREE.Group();
    mx.position.set(0, -0.9, 0.3);
    G.add(mx);
    const cols = CELLS.map(c => {
      const tile = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.04, 0.98), glowMat(c.c, 0.9, 0.32));
      tile.position.set(c.x, 0.02, c.z);
      const col = holoBox(0.78, 1, 0.78, c.c, { base: 'bottom', boost: 1.4 });
      col.g.position.set(c.x, 0.04, c.z);
      const ring = ringMesh(0.62, C.SAFE, 0.022);
      ring.rotation.x = Math.PI / 2; ring.position.set(c.x, c.h + 0.2, c.z);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 3.0, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(c.c).multiplyScalar(1.8), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      beam.position.set(c.x, c.h + 1.5, c.z);
      mx.add(tile, col.g, ring, beam);
      if (c.n > 0) tag([9, 10], `<b>${c.n}</b>`, [c.x, c.h + 0.42, c.z], c.c, mx, 'num');
      tip.add(col.body, `<b>${c.n} қауіп</b>${c.top ? 'Басым 5 сценарийге кіреді' : 'Қалыпты бақылау'}`);
      return { c, tile, col, ring, beam };
    });
    tag([8, 10], 'Әсер →', [0, 0, 1.95], C.ASSET, mx);
    tag([8, 10], 'Ықтималдық ↑', [-1.75, 0, -1.75], C.ASSET, mx);

    /* Тақырыптар */
    ['Қорғалатын актив', 'Жүйе шекарасы', 'Деректер ағындары', 'Сенім шекаралары', 'Бұзушылар', 'STRIDE', '12 қауіп', 'T-01 · қауіп тізбегі', 'Ықтималдық × әсер', 'Басым 5 сценарий', 'Қорғау шаралары', 'Модельден шараларға']
      .forEach((t, k) => L.add(k, t, [0, 2.6, 0], 'min', [4, 6, 7, 9].includes(k) ? hex(C.THREAT) : null));

    const LG = legend({
      0: [[0xffb061, 'Қорғалатын актив: студенттер деректері']],
      1: Object.entries(ZONE_C).map(([z, c]) => [c, z]),
      2: [[C.SAFE, 'Деректер ағыны (F1–F8)']],
      3: [[C.ID, 'Сенім шекарасы (TB1–TB3)'], [C.SAFE, 'Ағын']],
      4: [[C.THREAT, 'Бұзушы профилі']],
      5: Object.entries(STRIDE_C).map(([k, c]) => [c, `${k} — ${STRIDE[k]}`]),
      6: [[C.THREAT, 'Қауіп T-01…T-12']],
      7: [[C.THREAT, 'T-01 шабуыл жолы'], [C.STEEL, 'Қалған ағындар']],
      8: [[C.SAFE, 'Төмен тәуекел'], [C.WARN, 'Орташа'], [C.THREAT, 'Жоғары'], [C.WHITE, 'Баған биіктігі = қауіп саны']],
      9: [[C.THREAT, 'Басым 5 сценарий — маяқ'], [C.STEEL, 'Қалғандары']],
      10: [[C.SAFE, 'Сақина — басым қауіпке шара']],
      11: [[C.SAFE, 'Шекаралар мен ағындар қорғалды']]
    });

    const rig = createRig(camera, KEYS);
    const S0 = { form: 0 };
    const hp = new THREE.Vector3(), tq = new THREE.Quaternion();

    function apply(S, t) {
      const f = S.form;
      rig.apply(f);
      tickHolo(t);
      D.update(t, renderer, quality);
      G.rotation.y = Math.sin(t * 0.15) * 0.06;

      /* Қара ұңғыма (0) */
      const hk = 1 - ramp(f, 0.35, 0.9);
      hole.visible = hk > 0.01;
      hole.scale.setScalar(Math.max(0.001, hk));
      diskG.children[0].rotation.y = t * 0.55;
      disk.update({ time: t, morph: 0, pixelRatio: renderer.getPixelRatio(), scale: quality.particles, alpha: 0.9 });
      G.getWorldQuaternion(tq); photon.quaternion.copy(tq.invert().multiply(camera.quaternion));
      hole.getWorldPosition(hp); hp.project(camera);
      fx.lens = hk > 0.05 ? [hp.x * 0.5 + 0.5, hp.y * 0.5 + 0.5, 0.9 * hk] : null;

      /* Сызба: 1-7 және 11 қадамдарда */
      const dk = Math.max(span(f, 1, 7) * (1 - ramp(f, 7.4, 7.9)), ramp(f, 10.5, 11));
      dfd.visible = dk > 0.01;
      const safe = ramp(f, 10.6, 11.1);
      border.material.opacity = 0.8 * dk * span(f, 1, 1);
      nodes.forEach((o, i) => { const k = ramp(f, 0.6 + i * 0.05, 1.1 + i * 0.05) * dk; o.ped.set(null, k); o.icon.visible = k > 0.01; o.icon.scale.setScalar(Math.max(0.001, k)); o.icon.rotation.y = t * 0.5 + i; });
      flows.forEach(({ fl, F }, i) => {
        const inChain = CHAIN.includes(fl.id), chainK = span(f, 7, 7);
        const k = ramp(f, 1.6 + i * 0.05, 2.2 + i * 0.05) * dk * (1 - 0.75 * chainK * (inChain ? 0 : 1));
        const col = safe > 0.5 ? C.SAFE : chainK > 0.4 && inChain ? C.THREAT : C.SAFE;
        F.update(t, k, { speed: chainK > 0.4 && inChain ? 0.55 : 0.25, col });
      });
      walls.forEach((w, i) => {
        const k = ramp(f, 2.7 + i * 0.12, 3.3 + i * 0.12) * dk;
        w.g.visible = k > 0.01;
        w.plane.material.uniforms.uAlpha.value = k;
        w.plane.material.uniforms.uColor.value.set(safe > 0.5 ? C.SAFE : C.ID);
        w.edge.material.color.set(safe > 0.5 ? C.SAFE : C.ID).multiplyScalar(1.7);
        w.edge.material.opacity = k;
        w.g.scale.x = Math.max(0.001, k);
      });
      attackers.forEach(o => {
        const k = ramp(f, 3.5 + o.i * 0.15, 4.1 + o.i * 0.15) * dk * (1 - safe);
        o.g.visible = k > 0.01;
        o.g.scale.setScalar(Math.max(0.001, k));
        const push = 0.35 * Math.sin(t * 1.2 + o.i * 2) * span(f, 4, 7);
        o.g.position.set(o.x + push * (o.x < 0 ? 1 : -1), o.z, 0);
      });
      pins.forEach((p, i) => { const k = ramp(f, 5.5 + i * 0.03, 6.0 + i * 0.03) * dk * (1 - safe) * (1 - 0.6 * span(f, 7, 7)); p.m.visible = k > 0.01; p.m.scale.setScalar(Math.max(0.001, k) * (1 + 0.2 * Math.sin(t * 3 + i))); p.m.rotation.y = t + i; });

      /* Матрица (8-10) */
      const mk = span(f, 8, 10) * ramp(f, 7.5, 8.0);
      mx.visible = mk > 0.01;
      const dimK = ramp(f, 8.6, 9.2), topK = ramp(f, 9.6, 10.1);
      cols.forEach((o, ci) => {
        const k = ramp(f, 7.7 + ci * 0.04, 8.4 + ci * 0.04), lit = o.c.top ? 1 : 1 - 0.7 * dimK;
        o.col.g.scale.y = Math.max(0.001, o.c.h * k);
        o.col.set(null, mk * (0.45 + 0.55 * lit));
        o.tile.material.opacity = 0.32 * (0.45 + 0.55 * lit) * mk;
        o.ring.visible = o.c.top && topK > 0.01; o.ring.material.opacity = topK * mk; o.ring.position.y = o.c.h * k + 0.2;
        o.ring.scale.setScalar(1 + 0.06 * Math.sin(t * 2));
        const bk = o.c.top ? ramp(f, 8.7, 9.2) * (1 - topK * 0.5) * mk : 0;
        o.beam.visible = bk > 0.01; o.beam.material.opacity = 0.85 * bk;
      });

      L.update(f);
      LG.update(f);
    }

    function timeline(tl, { S, K, D: DUR }) { formTimeline(tl, S, K, DUR, 12); }
    return { S0, apply, timeline };
  }
});
