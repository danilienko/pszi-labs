// Зертханалық жұмыс №2: «Активтер картотекасы». Әр актив — өз атауы жазылған голограммалық карточка.
// Қадамдар (10): 0 бума · 1 доға · 2-3 6 түрдің сөрелері, иелері · 4 C/I/A бағандары · 5 санат · 6 тәуелділік · 7 істен шығу толқыны · 8 қорғау · 9 маңыздылық реті
import { startLab } from '../core3d.js';
import { THREE, ramp, stepLabels, formTimeline, clamp01, lerp, smooth } from '../kit3d.js';
import { createRig } from '../rig.js';
import { C, hex, holoBox, tickHolo, glowMat, dust, legend, hover, span, flow } from './info.js';
import { ASSETS, categoryOf, sumCIA } from './data.js';

const TYPES = [
  { id: 'data', name: 'Деректер', c: 0x5fd4ff }, { id: 'software', name: 'Бағдарлама', c: 0x7aa2ff }, { id: 'hardware', name: 'Жабдық', c: 0xa58bff },
  { id: 'network', name: 'Желі', c: 0x4fd1c5 }, { id: 'human', name: 'Адам', c: 0xffc56b }, { id: 'service', name: 'Қызмет', c: 0xff9db8 }
];
const SHORT = { A01: 'Студенттер ДҚ', A02: 'Эл. журнал', A03: 'Қаржы құжаты', A04: 'LMS порталы', A05: 'ДҚБЖ', A06: 'ДҚ сервері', A07: 'Резерв сервері', A08: 'Маршрутизатор', A09: 'Wi-Fi', A10: 'Оқытушы тіркелгісі', A11: 'Жүйе әкімшісі', A12: 'Бұлт қоймасы' };
const CIA_C = [C.ASSET, C.SAFE, C.WARN];
const CAT = { high: C.THREAT, medium: C.WARN, low: C.SAFE };
const STEPS = 10;
const KEYS = [
  { pos: [0, 0.4, 11.0], look: [0, 0, 0], fov: 32 }, { pos: [0, 0.6, 12.2], look: [0, 0, 0], fov: 33 },
  { pos: [0, 0.4, 12.4], look: [0, 0.2, 0], fov: 33 }, { pos: [-0.8, 0.4, 12.4], look: [0, 0.2, 0], fov: 33 },
  { pos: [0, 0.8, 12.4], look: [0, 0.3, 0], fov: 33 }, { pos: [0.8, 0.6, 12.4], look: [0, 0.3, 0], fov: 33 },
  { pos: [0, 2.0, 12.0], look: [0, 0.2, 0], fov: 33 }, { pos: [-0.8, 1.4, 12.2], look: [0, 0.2, 0], fov: 33 },
  { pos: [0, 0.8, 12.4], look: [0, 0.3, 0], fov: 33 }, { pos: [0, 0.8, 12.4], look: [0, 0.2, 0], fov: 33 }
];

startLab({
  camZ: 12.4, halfWidth: 2.8, bloom: [0.32, 0.5, 0.86],
  create({ stage, camera, renderer, quality }) {
    const G = new THREE.Group();
    stage.add(G);
    const D = dust(G);
    const L = stepLabels(G);
    const tip = hover(camera, renderer);
    const tag = (steps, text, pos, color, parent, cls = 'min sm') => L.add(steps, text, pos, cls, color && hex(color), { noPin: true, parent });

    /* Орналасулар: бума, доға, сөрелер, тор, қатар */
    const typeIdx = a => TYPES.findIndex(t => t.id === a.type);
    const rowInType = ASSETS.map((a, i) => ASSETS.slice(0, i).filter(b => b.type === a.type).length);
    const order = [...ASSETS.keys()].sort((a, b) => sumCIA(ASSETS[b]) - sumCIA(ASSETS[a]) || a - b);
    // [x, y, z, масштаб, бұрылу, мөлдірлік]
    const LAYOUT = {
      deck: i => [0, -0.2 + i * 0.04, -i * 0.02, 1, 0.25, i === 11 ? 1 : 0.16],
      arc: i => { const a = Math.PI * (0.9 - i / 11 * 0.8); return [Math.cos(a) * 2.5, -0.7 + Math.sin(a) * 1.7, 0, 0.72, 0, 1]; },
      shelves: i => [-0.7 + rowInType[i] * 1.0, 1.75 - typeIdx(ASSETS[i]) * 0.72, 0, 0.78, 0, 1],
      grid: i => [((i % 3) - 1) * 1.45, 1.3 - Math.floor(i / 3) * 1.2, 0, 0.92, 0, 1],
      row: i => { const k = order.indexOf(i); return [((k % 6) - 2.5) * 0.82, 0.5 - Math.floor(k / 6) * 1.55, 0, 0.7, 0, 1]; }
    };
    const PER_STEP = ['deck', 'arc', 'shelves', 'shelves', 'grid', 'grid', 'grid', 'grid', 'grid', 'row'];

    /* Карточкалар */
    const cards = ASSETS.map((a, i) => {
      const g = new THREE.Group();
      G.add(g);
      const tc = TYPES[typeIdx(a)].c;
      const card = holoBox(1.08, 0.66, 0.06, tc);
      g.add(card.g);
      const bars = [a.c, a.i, a.a].map((v, k) => {
        const b = holoBox(0.22, 1, 0.22, CIA_C[k], { base: 'bottom', boost: 1.4 });
        b.g.position.set((k - 1) * 0.3, 0.36, 0);
        g.add(b.g);
        if (i === 0) tag([4, 5], 'CIA'[k], [(k - 1) * 0.3, 0.98, 0.05], CIA_C[k], g, 'min xs');
        return { b, v };
      });
      const shield = new THREE.Mesh(new THREE.CircleGeometry(0.14, 6), glowMat(C.SAFE, 1.6));
      shield.position.set(0.42, -0.22, 0.05);
      g.add(shield);
      tag([1, 2], `${a.id}<small>${SHORT[a.id]}</small>`, [0, 0, 0.06], null, g, 'sm');
      tag([4, 8], `${a.id}<small>${SHORT[a.id]}</small>`, [0, 0, 0.06], null, g, 'sm');
      tag([3, 3], `${a.id}<small>${a.owner}</small>`, [0, 0, 0.06], null, g, 'sm');
      tag([9, 9], a.id, [0, -0.62, 0], tc, g, 'min xs');
      const cat = categoryOf(a);
      tip.add(card.body, `<b>${a.id} · ${a.name}</b>Түрі: ${TYPES[typeIdx(a)].name}<br>Иесі: ${a.owner}<br>C ${a.c} · I ${a.i} · A ${a.a} = ${sumCIA(a)}<br><small>Санаты: ${cat === 'high' ? 'жоғары' : cat === 'medium' ? 'орташа' : 'төмен'}</small>`);
      return { a, g, card, bars, shield, tc, cat, red: 0 };
    });
    // Сөре тақырыптары
    TYPES.forEach((t, k) => tag([2, 3], t.name, [-1.2, 1.75 - k * 0.72, 0], t.c, null, 'min sm ar'));

    /* Тәуелділік байланыстары (тор орналасуындағы орындар бойынша) */
    const idxById = Object.fromEntries(ASSETS.map((a, i) => [a.id, i]));
    const adj = ASSETS.map(() => new Set()), pairs = [];
    ASSETS.forEach((a, i) => a.links.forEach(id => { const j = idxById[id]; if (j == null || adj[i].has(j)) return; adj[i].add(j); adj[j].add(i); pairs.push([i, j]); }));
    const gp = i => { const [x, y] = LAYOUT.grid(i); return new THREE.Vector3(x, y, 0.08); };
    const linksG = new THREE.Group();
    G.add(linksG);
    // Доға карточкалар жазықтығынан алға қарай иіледі (карточкаларды жаппайды)
    const links = pairs.map(([i, j]) => {
      const mid = gp(i).lerp(gp(j), 0.5).add(new THREE.Vector3(0, 0, 0.9 + 0.2 * ((i + j) % 3)));
      return { i, j, fl: flow(linksG, new THREE.QuadraticBezierCurve3(gp(i), mid, gp(j)), C.SAFE, 2, 0.22) };
    });
    const failIdx = idxById.A06, dist = ASSETS.map(() => -1);
    dist[failIdx] = 0;
    for (const q = [failIdx]; q.length;) { const u = q.shift(); adj[u].forEach(v => { if (dist[v] < 0) { dist[v] = dist[u] + 1; q.push(v); } }); }
    const maxD = Math.max(...dist);
    dist.forEach((d, i) => { if (d < 0) dist[i] = maxD + 1; });

    /* Тақырыптар */
    ['Оқу ұйымы', '12 актив', '6 түр', 'Иелері', 'C · I · A бағасы', '11 жоғары · 1 орташа', 'Тәуелділік', 'A06 істен шықты', 'Қорғау талаптары', 'Маңыздылық реті']
      .forEach((t, k) => L.add(k, t, [0, 2.4, 0], 'min', k === 7 ? hex(C.THREAT) : null));

    const LG = legend({
      0: [[C.ASSET, 'Карточка = бір ақпараттық актив']],
      2: TYPES.map(t => [t.c, t.name]),
      3: [[C.STEEL, 'Карточкада — жауапты бөлім (иесі)']],
      4: [[C.ASSET, 'C — құпиялылық'], [C.SAFE, 'I — тұтастық'], [C.WARN, 'A — қолжетімділік'], [C.WHITE, 'Баған биіктігі = баға 1–3']],
      5: [[C.THREAT, 'Жиектің түсі: жоғары санат'], [C.WARN, 'Орташа санат']],
      6: [[C.SAFE, 'Тәуелділік: бір актив екіншісіне сүйенеді']],
      7: [[C.THREAT, 'A06-дан таралған істен шығу']],
      8: [[C.SAFE, 'Алтыбұрыш — қорғау талабы қойылды']],
      9: [[C.WHITE, 'Солдан оңға: C+I+A кемиді']]
    });

    const rig = createRig(camera, KEYS);
    const S0 = { form: 0 };
    const pa = new THREE.Vector3(), pb = new THREE.Vector3(), redC = new THREE.Color(C.THREAT), tmpC = new THREE.Color();

    function apply(S, t) {
      const f = S.form;
      rig.apply(f);
      tickHolo(t);
      D.update(t, renderer, quality);
      G.rotation.y = Math.sin(t * 0.15) * 0.08;

      const k0 = Math.min(STEPS - 2, Math.floor(f)), u = smooth(clamp01(f - k0));
      const barK = ramp(f, 3.5, 4.2), catK = ramp(f, 4.6, 5.1), protK = ramp(f, 7.6, 8.2);
      const fail = ramp(f, 6.3, 7.0) * (1 - ramp(f, 7.5, 8.1));
      cards.forEach((c, i) => {
        const A = LAYOUT[PER_STEP[k0]](i), B = LAYOUT[PER_STEP[k0 + 1]](i);
        const lift = PER_STEP[k0] !== PER_STEP[k0 + 1] ? Math.sin(u * Math.PI) * (0.3 + 0.05 * (i % 4)) : 0;
        c.g.position.set(lerp(A[0], B[0], u), lerp(A[1], B[1], u) + Math.sin(t * 0.8 + i) * 0.02, lerp(A[2], B[2], u) + lift);
        c.g.scale.setScalar(lerp(A[3], B[3], u));
        c.g.rotation.z = lerp(A[4], B[4], u) * Math.sin(i * 1.7);
        c.red = clamp01(fail * (maxD + 1.4) - dist[i]);
        // Жиек түсі: түрі → санаты → істен шығу (қызыл) → қорғалған (мята)
        tmpC.set(c.tc).lerp(new THREE.Color(CAT[c.cat]), catK * (1 - protK)).lerp(redC, c.red).lerp(new THREE.Color(C.SAFE), protK * 0.6);
        c.card.set(tmpC.getHex(), lerp(A[5], B[5], u));
        c.card.body.material.uniforms.uGlitch.value = c.red > 0.3 ? c.red : 0;
        c.card.body.material.uniforms.uBoost.value = 1 + c.red * 0.8;
        c.bars.forEach(({ b, v }) => { b.g.scale.y = Math.max(0.001, v * 0.13 * barK); b.set(null, barK); });
        c.shield.visible = protK > 0.01;
        c.shield.scale.setScalar(Math.max(0.001, protK) * (1 + 0.08 * Math.sin(t * 3 + i)));
      });

      /* Байланыстар */
      const lk = span(f, 6, 8) * (1 - ramp(f, 8.4, 8.9));
      links.forEach(({ i, j, fl }) => {
        const r = Math.min(cards[i].red, cards[j].red);
        fl.update(t, lk, { speed: 0.3, col: r > 0.3 ? C.THREAT : C.SAFE });
      });

      L.update(f);
      LG.update(f);
    }

    function timeline(tl, { S, K, D: DUR }) { formTimeline(tl, S, K, DUR, STEPS); }
    return { S0, apply, timeline };
  }
});
