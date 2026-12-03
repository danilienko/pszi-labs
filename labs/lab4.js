// Зертханалық жұмыс №4: «Үш қақпа және рөлдік матрица». Кіріспеде диафрагмалы портал, одан кейін
// үш тексеру қақпасы, рөлдер × ресурстар торы (әр ұяшықта операциялар), SoD, MFA/PAM, өмірлік цикл, аудит, тесттер.
import { startLab } from '../core3d.js';
import { THREE, ramp, stepLabels, formTimeline, clamp01, lerp, smooth } from '../kit3d.js';
import { glowSprite } from '../cosmos.js';
import { createRig } from '../rig.js';
import { C, hex, holoBox, tickHolo, glowMat, ringMesh, lineMesh, dust, legend, hover, span } from './info.js';
import { ROLES, RESOURCES, OPS, MATRIX, TEST_USERS, LIFECYCLE, LOG_EVENTS } from './lab4-data.js';

const OP_C = { read: C.ASSET, create: C.SAFE, edit: C.WARN, delete: C.THREAT, approve: C.ID, admin: 0xff9db8 };
const OP_K = { read: 'R', create: 'C', edit: 'E', delete: 'D', approve: 'A', admin: 'Ad' };
const RES_SHORT = { students: 'Студенттер', grades: 'Журнал', finance: 'Қаржы', portal: 'Портал', logs: 'Аудит' };
const GATES = ['Сәйкестендіру', 'Аутентификация', 'Авторизация'];
const cx = j => (j - 2) * 0.72 + 0.85, cy = i => 1.05 - i * 0.66;
const KEYS = [
  { pos: [0, 0.3, 10.2], look: [0, 0.3, 0], fov: 32 }, { pos: [0, 0.6, 11.6], look: [0, 0.2, 0], fov: 33 },
  { pos: [-0.8, 0.4, 12.2], look: [0, 0, 0], fov: 33 }, { pos: [0.8, 0.6, 12.2], look: [0, 0, 0], fov: 33 },
  { pos: [0, 0.2, 12.2], look: [0, 0, 0], fov: 33 }, { pos: [0, 0.8, 12.2], look: [0, 0, 0], fov: 33 },
  { pos: [-0.6, 0.6, 11.8], look: [0, 0.2, 0], fov: 33 }, { pos: [0.6, 0.6, 12.0], look: [0, 0.1, 0], fov: 33 },
  { pos: [0, 0.6, 12.2], look: [0, 0, 0], fov: 33 }, { pos: [0, 1.2, 11.8], look: [0, 0, 0], fov: 33 },
  { pos: [0.4, 0.6, 11.6], look: [0, 0, 0], fov: 33 }, { pos: [0, 0.6, 12.2], look: [0, 0, 0], fov: 33 }
];

startLab({
  camZ: 12.2, halfWidth: 3.6, bloom: [0.34, 0.5, 0.86],
  create({ stage, camera, renderer, quality }) {
    const G = new THREE.Group();
    stage.add(G);
    const D = dust(G, { color: C.ID });
    const L = stepLabels(G);
    const tip = hover(camera, renderer);
    const tag = (steps, text, pos, color, parent, cls = 'min sm') => L.add(steps, text, pos, cls, color && hex(color), { noPin: true, parent });

    /* 0 · Портал: диафрагмалы тұйық қақпа */
    const portal = new THREE.Group();
    portal.position.y = 0.2;
    G.add(portal);
    const pRing = ringMesh(1.35, C.ID, 0.05, 1.5);
    portal.add(pRing);
    const blades = Array.from({ length: 8 }, (_, i) => {
      const a0 = i / 8 * Math.PI * 2, sh = new THREE.Shape();
      sh.moveTo(0, 0); sh.absarc(0, 0, 1.3, a0 - 0.02, a0 + Math.PI / 4 + 0.03, false); sh.lineTo(0, 0);
      const geo = new THREE.ShapeGeometry(sh, 12);
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x232c36, metalness: 0.85, roughness: 0.3, side: THREE.DoubleSide, transparent: true }));
      m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: new THREE.Color(C.ID).multiplyScalar(1.6), transparent: true, depthWrite: false })));
      portal.add(m);
      const mid = a0 + Math.PI / 8;
      return { m, dir: new THREE.Vector2(Math.cos(mid), Math.sin(mid)) };
    });
    const core = glowSprite(C.SAFE, 2.2, 0.0);
    core.position.z = -0.05;
    portal.add(core);

    /* 1 · Үш тексеру қақпасы */
    const gatesG = new THREE.Group();
    gatesG.position.y = 0.2;
    G.add(gatesG);
    const gates = GATES.map((n, i) => {
      const g = new THREE.Group(), ring = ringMesh(0.55, C.ID, 0.04, 1.5), glow = glowSprite(C.SAFE, 1.3, 0);
      g.add(ring, glow); g.position.x = (i - 1) * 1.55;
      gatesG.add(g);
      tag([1, 1], `${i + 1}. ${n}`, [0, i === 1 ? 0.9 : -0.9, 0], C.ID, g);
      return { g, ring, glow };
    });
    const token = glowSprite(0xffffff, 0.6, 1);
    gatesG.add(token);

    /* 2-8, 11 · Рөлдік матрица */
    const mxG = new THREE.Group();
    G.add(mxG);
    const rowPills = ROLES.map((r, i) => {
      const pill = holoBox(0.3, 0.42, 0.06, C.ID, { boost: 1.3 });
      pill.g.position.set(-0.55, cy(i), 0);
      mxG.add(pill.g);
      tag([2, 8], r.name, [-0.8, cy(i), 0], C.ID, mxG, 'min sm ar');
      tag([11, 11], r.name, [-0.8, cy(i), 0], C.ID, mxG, 'min sm ar');
      const mfa = ringMesh(0.27, C.ID, 0.018, 2.0);
      mfa.position.set(-0.55, cy(i), 0.06);
      mxG.add(mfa);
      const lock = new THREE.Group();
      if (r.pam) {
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, 0.06), glowMat(C.WARN, 1.8)), arcM = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.018, 8, 20, Math.PI), glowMat(C.WARN, 1.8));
        arcM.position.y = 0.08; lock.add(body, arcM);
        lock.position.set(-0.55, cy(i) + 0.42, 0.06);
        mxG.add(lock);
      }
      tip.add(pill.body, `<b>${r.name}</b>${r.description}<br><small>MFA: ${r.mfa ? 'иә' : 'жоқ'} · PAM: ${r.pam ? 'иә' : 'жоқ'} · сессия: ${r.session}</small>`);
      return { pill, mfa, lock, r };
    });
    RESOURCES.forEach((res, j) => tag([3, 8], RES_SHORT[res.id] ?? res.name, [cx(j), cy(0) + 0.55 + (j % 2) * 0.24, 0], C.ASSET, mxG));
    RESOURCES.forEach((res, j) => tag([11, 11], RES_SHORT[res.id] ?? res.name, [cx(j), cy(0) + 0.55 + (j % 2) * 0.24, 0], C.ASSET, mxG));
    const cells = [];
    ROLES.forEach((r, i) => RESOURCES.forEach((res, j) => {
      const ops = MATRIX[r.id][res.id].ops;
      const box = holoBox(0.6, 0.56, 0.05, ops.length ? C.SAFE : C.STEEL);
      box.g.position.set(cx(j), cy(i), 0);
      mxG.add(box.g);
      const minis = OPS.map((o, k) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.13), glowMat(OP_C[o.id], ops.includes(o.id) ? 1.8 : 0.25, ops.includes(o.id) ? 1 : 0.25));
        m.position.set(cx(j) + ((k % 3) - 1) * 0.17, cy(i) + (Math.floor(k / 3) - 0.5) * 0.19, 0.07);
        mxG.add(m);
        return { m, on: ops.includes(o.id), id: o.id };
      });
      tip.add(box.body, `<b>${r.name} → ${res.name}</b>${ops.length ? 'Рұқсат: ' + ops.map(id => OPS.find(o => o.id === id).name.toLowerCase()).join(', ') : 'Құқық жоқ'}`);
      cells.push({ i, j, r, res, ops, box, minis });
    }));
    // Операциялар белгісі (4-қадам): матрицаның астындағы алты текше
    const opRow = OPS.map((o, k) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), glowMat(OP_C[o.id], 1.8));
      m.position.set(-1.2 + k * 0.62, cy(5) - 0.85, 0);
      mxG.add(m);
      tag([4, 4], o.name, [0, k % 2 ? 0.34 : -0.34, 0], OP_C[o.id], m, 'min xs');
      return m;
    });
    // SoD: бір ресурста «құру» мен «бекітудің» бір рөлге берілмеуі
    const opIdx = id => OPS.findIndex(o => o.id === id);
    const cOp = cells.find(c => c.r.id === 'operator' && c.res.id === 'grades'), cMg = cells.find(c => c.r.id === 'manager' && c.res.id === 'grades');
    const pa = cOp.minis[opIdx('create')].m.position.clone(), pb = cMg.minis[opIdx('approve')].m.position.clone();
    const sodCurve = new THREE.QuadraticBezierCurve3(pa, pa.clone().lerp(pb, 0.5).add(new THREE.Vector3(0.75, 0, 0.6)), pb);
    const sod = new THREE.Mesh(new THREE.TubeGeometry(sodCurve, 32, 0.018, 6, false), glowMat(C.THREAT, 1.8));
    mxG.add(sod);
    tag([7, 7], 'SOD-01: құру ≠ бекіту', [pa.x + 1.25, (pa.y + pb.y) / 2, 0.4], C.THREAT, mxG);

    /* 9 · Есептік жазба циклі */
    const lifeG = new THREE.Group();
    G.add(lifeG);
    const LIFE_SHORT = ['Қабылдау', 'Ауыстыру', 'Қайта қарау', 'Шығару · бұғаттау', 'Жою'];
    const st = LIFECYCLE.map((s, k) => new THREE.Vector3(-2.1 + k * 1.05, 0.5 - Math.pow(k - 2, 2) * 0.32, 0));
    const lifeCurve = new THREE.CatmullRomCurve3(st);
    lifeG.add(new THREE.Mesh(new THREE.TubeGeometry(lifeCurve, 80, 0.016, 6, false), glowMat(C.SAFE, 1.3, 0.7)));
    st.forEach((p, k) => {
      const n = holoBox(0.38, 0.38, 0.38, k === 3 ? C.WARN : k === 4 ? C.THREAT : C.SAFE, { boost: 1.4 });
      n.g.position.copy(p); lifeG.add(n.g);
      tag([9, 9], `${k + 1}. ${LIFE_SHORT[k]}`, [p.x, p.y - 0.42 - (k % 2) * 0.34, 0], k === 3 ? C.WARN : k === 4 ? C.THREAT : C.SAFE, lifeG, 'min xs');
      tip.add(n.body, `<b>${LIFECYCLE[k].stage}</b>Себебі: ${LIFECYCLE[k].trigger}<br>${LIFECYCLE[k].actions}`);
    });
    const lifeTok = glowSprite(0xffffff, 0.55, 1);
    lifeG.add(lifeTok);

    /* 10 · Аудит журналы: жоғары қарай жылжитын жазбалар */
    const logG = new THREE.Group();
    G.add(logG);
    const slabs = LOG_EVENTS.slice(0, 6).map((e, k) => {
      const b = holoBox(2.8, 0.34, 0.5, C.ASSET);
      logG.add(b.g);
      tag([10, 10], e.event, [0, 0, 0.3], C.WHITE, b.g, 'min xs');
      tip.add(b.body, `<b>${e.event}</b>Көзі: ${e.source}<br>Тексеруші: ${e.reviewer}<br><small>Сақталуы: ${e.retention}</small>`);
      return b;
    });

    /* 11 · Тест пайдаланушылары */
    const testers = TEST_USERS.map((u, n) => {
      const s = glowSprite(0xffffff, 0.5, 1);
      mxG.add(s);
      const lab = tag([11, 11], u.name, [0, 0.32, 0], C.WHITE, s, 'min xs');
      return { u, s, row: ROLES.findIndex(r => r.id === u.role) };
    });

    /* Тақырыптар */
    ['Қолжетімділікті басқару', 'Үш тексеру', 'Алты рөл', 'Бес ресурс', 'Алты операция', 'Рөлдік матрица', 'Құқық негіздемесі', 'Міндеттерді бөлу', 'MFA және PAM', 'Есептік жазба циклі', 'Аудит журналы', 'Тест сценарийлері']
      .forEach((t, k) => L.add(k, t, [0, 2.6, 0], 'min', k === 7 ? hex(C.THREAT) : null));

    const LG = legend({
      0: [[C.ID, 'Портал — жүйеге кіру нүктесі']],
      1: [[C.WHITE, 'Пайдаланушы'], [C.SAFE, 'Тексеруден өтті']],
      2: [[C.ID, 'Жол — рөл']],
      3: [[C.ID, 'Жол — рөл'], [C.ASSET, 'Баған — ресурс']],
      4: OPS.map(o => [OP_C[o.id], `${OP_K[o.id]} — ${o.name}`]),
      5: [[C.SAFE, 'Құқық берілген ұяшық'], [C.STEEL, 'Құқық жоқ'], [C.WHITE, 'Жарқыраған текше — рұқсат етілген операция']],
      6: [[C.SAFE, 'Ең аз артықшылық: тек қажетті құқық']],
      7: [[C.THREAT, 'Құру мен бекіту әртүрлі рөлде (SoD)']],
      8: [[C.ID, 'MFA — барлық рөлде'], [C.WARN, 'PAM — артықшылықты әкімшілер']],
      9: [[C.SAFE, 'Тіркелгі кезеңдері'], [C.WARN, 'Бұғаттау'], [C.THREAT, 'Жою']],
      10: [[C.ASSET, 'Журнал жазбасы (12 ай сақталады)']],
      11: [[C.SAFE, 'Күтілген рұқсат — өтті'], [C.THREAT, 'Күтілген тыйым — бұғатталды']]
    });

    const rig = createRig(camera, KEYS);
    const S0 = { form: 0 };
    const tmp = new THREE.Vector3();

    function apply(S, t) {
      const f = S.form;
      rig.apply(f);
      tickHolo(t);
      D.update(t, renderer, quality);
      G.rotation.y = Math.sin(t * 0.15) * 0.07;

      /* Портал */
      const pk = span(f, 0, 0);
      portal.visible = pk > 0.01;
      portal.scale.setScalar(Math.max(0.001, lerp(0.5, 1, pk)));
      const open = clamp01(0.5 + 0.5 * Math.sin(t * 0.9)) * 0.8;
      blades.forEach(b => { b.m.position.set(b.dir.x * open * 1.1, b.dir.y * open * 1.1, 0); b.m.rotation.z = open * 0.55; b.m.scale.setScalar(1 - open * 0.3); b.m.material.opacity = pk; b.m.children[0].material.opacity = pk; });
      core.material.opacity = 0.7 * open * pk;
      pRing.material.opacity = pk;

      /* Қақпалар */
      const gk = span(f, 1, 1);
      gatesG.visible = gk > 0.01;
      const tu = (t * 0.32) % 1, tx = lerp(-2.6, 2.6, tu);
      token.position.set(tx, 0, 0.1); token.material.opacity = gk;
      gates.forEach((g, i) => {
        const passed = tx > g.g.position.x ? 1 : 0, near = Math.max(0, 1 - Math.abs(tx - g.g.position.x) / 0.5);
        g.ring.material.color.set(passed ? C.SAFE : C.ID).multiplyScalar(1.5 + near);
        g.ring.material.opacity = gk;
        g.glow.material.opacity = 0.6 * near * gk;
      });

      /* Матрица */
      const mk = Math.max(span(f, 2, 8), span(f, 11, 11));
      mxG.visible = mk > 0.01;
      const fillK = ramp(f, 4.6, 5.2), focus = span(f, 6, 6);
      rowPills.forEach((o, i) => {
        const k = ramp(f, 1.6 + i * 0.06, 2.2 + i * 0.06) * mk;
        o.pill.set(null, k);
        const mf = span(f, 8, 8) * mk;
        o.mfa.visible = mf > 0.01; o.mfa.material.opacity = mf; o.mfa.scale.setScalar(1 + 0.08 * Math.sin(t * 3 + i));
        o.lock.visible = mf > 0.01;
        o.lock.children.forEach(c => { c.material.opacity = mf; });
      });
      cells.forEach(c => {
        const appear = ramp(f, 2.6 + c.j * 0.08, 3.2 + c.j * 0.08) * mk;
        const isFocus = c.r.id === 'operator' && c.res.id === 'students';
        const dim = focus > 0.01 && !isFocus ? 1 - 0.75 * focus : 1;
        c.box.set(fillK > 0.5 ? (c.ops.length ? C.SAFE : C.STEEL) : C.STEEL, appear * dim * (c.ops.length || fillK < 0.5 ? 1 : 0.55));
        c.box.g.scale.setScalar(1 + 0.18 * focus * (isFocus ? 1 : 0));
        c.minis.forEach(mi => { mi.m.visible = fillK * appear > 0.01; mi.m.material.opacity = (mi.on ? 1 : 0.22) * fillK * appear * dim; mi.m.scale.setScalar((1 + 0.25 * focus * (isFocus && mi.on ? 1 : 0)) * Math.max(0.001, fillK)); });
      });
      opRow.forEach((m, k) => { const v = span(f, 4, 4) * mk; m.visible = v > 0.01; m.material.opacity = v; m.rotation.y = t + k; m.rotation.x = t * 0.6; });
      const sk = span(f, 7, 7) * mk;
      sod.visible = sk > 0.01; sod.material.opacity = sk;

      /* Өмірлік цикл */
      const lk = span(f, 9, 9);
      lifeG.visible = lk > 0.01;
      lifeG.scale.setScalar(Math.max(0.001, lerp(0.7, 1, lk)));
      lifeTok.position.copy(lifeCurve.getPoint((t * 0.12) % 1));
      lifeTok.material.opacity = lk;

      /* Аудит журналы */
      const ak = span(f, 10, 10);
      logG.visible = ak > 0.01;
      slabs.forEach((b, k) => {
        const u = ((t * 0.12 + k / slabs.length) % 1);
        b.g.position.set(0, -1.8 + u * 3.6, 0);
        b.set(null, ak * Math.min(1, Math.min(u, 1 - u) * 6));
      });

      /* Тесттер: әр пайдаланушы өз рөлі бойынша тексерілетін ұяшыққа барады */
      const tk = span(f, 11, 11);
      testers.forEach((o, n) => {
        const cycle = t * 0.35 + n * 0.33, idx = Math.floor(cycle) % o.u.tests.length, u = cycle % 1;
        const test = o.u.tests[idx], j = RESOURCES.findIndex(r => r.id === test.resource);
        const target = new THREE.Vector3(cx(j), cy(o.row), 0.25), from = new THREE.Vector3(-0.55, cy(o.row), 0.25);
        const ok = test.expected;
        const reach = ok ? smooth(clamp01(u * 1.6)) : 0.82 * Math.sin(Math.min(1, u * 1.4) * Math.PI);
        o.s.position.copy(from).lerp(target, reach);
        o.s.material.color.set(u > 0.55 ? (ok ? C.SAFE : C.THREAT) : 0xffffff);
        o.s.material.opacity = tk;
        o.s.visible = tk > 0.01;
        const cell = cells.find(c => c.i === o.row && c.j === j);
        if (tk > 0.01 && u > 0.55 && cell) cell.box.set(ok ? C.SAFE : C.THREAT, tk);
      });

      L.update(f);
      LG.update(f);
    }

    function timeline(tl, { S, K, D: DUR }) { formTimeline(tl, S, K, DUR, 12); }
    return { S0, apply, timeline };
  }
});
