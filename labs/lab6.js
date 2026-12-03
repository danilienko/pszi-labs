// Зертханалық жұмыс №6: «Уақыт шкаласы». Кіріспеде жарқыраған құм сағаты, одан кейін — процестер, салдар бағандары,
// RPO/RTO/MTPD уақыт осі, 3-2-1 көшірмелері, сценарийлер, қалпына келтіру кезегі, жаттығу және жоспар.
import { startLab } from '../core3d.js';
import { THREE, ramp, stepLabels, formTimeline, clamp01, lerp, smooth } from '../kit3d.js';
import { glowSprite } from '../cosmos.js';
import { createRig } from '../rig.js';
import { createParticles, buildShape } from '../particles.js';
import { C, hex, holo, holoBox, tickHolo, glowMat, ringMesh, lineMesh, dust, legend, hover, span, flow } from './info.js';
import { PROCESSES, IMPACT, BIA, SCENARIOS, EXERCISE, PLAN_SECTIONS } from './lab6-data.js';

const HOURS = ['2', '8', '24', '72'];
const LVL_C = [C.SAFE, C.SAFE, C.WARN, C.THREAT];
const ORDER = ['Электр қуаты · A08 желі', 'A06 сервер · A05 ДҚБЖ', 'A04 оқу порталы', 'A01 · A02 деректер', 'A12 бұлт · A03 қаржы'];
const PROC_Y = [1.3, 0, -1.3];
const PROC_SHORT = ['Оқу', 'Тіркеу', 'Бухгалтерия'];
const INJ_SHORT = ['Портал жауап бермейді', 'A06 ақауы расталды', 'Күмәнді өзгеріс', 'Таза көшірме дайын'];
const bulbR = y => 0.1 + 0.95 * Math.pow(Math.sin(Math.abs(y) / 1.8 * Math.PI * 0.5), 0.75);
const KEYS = [
  { pos: [0, 0.4, 11.4], look: [0, 0, 0], fov: 32 }, { pos: [0, 0.6, 12.2], look: [0, 0, 0], fov: 33 },
  { pos: [-0.6, 0.8, 12.2], look: [0, 0, 0], fov: 33 }, { pos: [0, 0.5, 11.8], look: [0, 0.2, 0], fov: 33 },
  { pos: [0.6, 0.4, 12.2], look: [0, 0, 0], fov: 33 }, { pos: [0, 1.6, 12.0], look: [0, 0, 0], fov: 33 },
  { pos: [-0.8, 1.2, 11.8], look: [0, 0, 0], fov: 33 }, { pos: [0, 0.4, 12.0], look: [0, 0, 0], fov: 33 },
  { pos: [0.8, 1.4, 12.0], look: [0, 0, 0], fov: 33 }, { pos: [0, 0.4, 12.2], look: [0, 0, 0], fov: 33 },
  { pos: [0, 0.6, 12.0], look: [0, 0, 0], fov: 33 }, { pos: [0, 0.5, 12.2], look: [0, 0, 0], fov: 33 }
];

startLab({
  camZ: 12.2, halfWidth: 2.85, bloom: [0.36, 0.5, 0.84],
  create({ stage, camera, renderer, quality, fx }) {
    const G = new THREE.Group();
    stage.add(G);
    const D = dust(G, { color: C.WARN });
    const L = stepLabels(G);
    const tip = hover(camera, renderer);
    const tag = (steps, text, pos, color, parent, cls = 'min sm') => L.add(steps, text, pos, cls, color && hex(color), { noPin: true, parent });

    /* 0 · Құм сағаты */
    const hg = new THREE.Group();
    hg.position.y = -0.25;
    G.add(hg);
    const profile = [];
    for (let i = 0; i <= 48; i++) { const y = lerp(-1.8, 1.8, i / 48); profile.push(new THREE.Vector2(bulbR(y), y)); }
    hg.add(new THREE.Mesh(new THREE.LatheGeometry(profile, 64), holo(0xbfe9ff, { boost: 0.6 })));
    [-1.9, 1.9].forEach(y => { const d = holoBox(2.5, 0.12, 2.5, C.STEEL); d.g.position.y = y; hg.add(d.g); });
    const sand = buildShape(12000, (i, rnd) => {
      const top = rnd() < 0.7, y0 = top ? 0.1 : -1.74, y1 = top ? 1.25 : -1.0, y = y0 + (y1 - y0) * rnd();
      const rb = bulbR(y) * 0.86 * Math.sqrt(rnd()) * (top ? 1 : Math.min(1, 0.35 + (y1 - y) * 0.9)), a = rnd() * Math.PI * 2;
      return { x: Math.cos(a) * rb, y, z: Math.sin(a) * rb, c: rnd() < 0.5 ? 0xff7a1e : 0xffa84a, g: 0.3 };
    }, 3);
    const sandP = createParticles({ count: 12000, size: 0.1, noise: 0.03 });
    sandP.setPair(sand, sand);
    hg.add(sandP.object);
    const streamPts = Array.from({ length: 16 }, () => { const s = glowSprite(0xffc27a, 0.22, 0.8); hg.add(s); return s; });

    /* 1-2 · Процестер және тоқтап қалу салдары */
    const procG = new THREE.Group();
    G.add(procG);
    const procs = PROCESSES.map((p, r) => {
      const slab = holoBox(3.6, 0.46, 0.5, C.ASSET);
      slab.g.position.y = PROC_Y[r];
      procG.add(slab.g);
      tag([1, 1], p.name, [0, 0, 0.3], C.WHITE, slab.g, 'min xs');
      tag([2, 2], PROC_SHORT[r], [-0.65, PROC_Y[r] - 0.1, 0], C.ASSET, procG, 'min sm ar');
      p.systems.forEach((sid, k) => {
        const chip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), glowMat(C.ASSET, 1.8));
        chip.position.set(-1.5 + k * 0.42, 0.34, 0);
        slab.g.add(chip);
      });
      tip.add(slab.body, `<b>${p.name}</b>Жүйелер: ${p.systemNames.join(', ')}<br><small>Нәтиже: ${p.result}</small>`);
      const bars = HOURS.map((h, k) => {
        const v = IMPACT[p.id][h];
        const b = holoBox(0.5, 1, 0.3, LVL_C[v.operational], { base: 'bottom', boost: 1.4 });
        b.g.position.set(-0.3 + k * 0.78, PROC_Y[r] - 0.35, 0);
        procG.add(b.g);
        const hh = 0.18 + v.cost / 1300 * 1.0;
        tag([2, 2], `${v.cost}`, [-0.3 + k * 0.78, PROC_Y[r] - 0.35 + hh + 0.16, 0], LVL_C[v.operational], procG);
        tip.add(b.body, `<b>${p.name} · ${h} сағ</b>${v.consequence}<br><small>Шығын: ${v.cost} мың ₸</small>`);
        return { b, h: 0.18 + v.cost / 1300 * 1.0 };
      });
      return { slab, bars };
    });
    HOURS.forEach((h, k) => tag([2, 2], `${h} сағ`, [-0.3 + k * 0.78, -2.0, 0], C.WHITE, procG));

    /* 3 · RPO / RTO / MTPD осі (LMS порталы: RPO 4, RTO 8, MTPD 24 сағ) */
    const axG = new THREE.Group();
    G.add(axG);
    const xh = h => -1.15 + h * 0.135;
    axG.add(lineMesh([new THREE.Vector3(xh(-7), 0, 0), new THREE.Vector3(xh(27), 0, 0)], C.WHITE, 0.6));
    for (let h = -4; h <= 24; h += 4) { const tk = lineMesh([new THREE.Vector3(xh(h), -0.08, 0), new THREE.Vector3(xh(h), 0.08, 0)], C.WHITE, 0.6); axG.add(tk); }
    const rpoBar = holoBox(xh(0) - xh(-4), 0.44, 0.3, C.WARN, { boost: 1.5 }); rpoBar.g.position.set((xh(-4) + xh(0)) / 2, 0.36, 0); axG.add(rpoBar.g);
    const rtoBar = holoBox(xh(8) - xh(0), 0.44, 0.3, C.SAFE, { boost: 1.5 }); rtoBar.g.position.set((xh(0) + xh(8)) / 2, 0.36, 0); axG.add(rtoBar.g);
    const mtpd = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.8, 0.04), glowMat(C.THREAT, 1.8)); mtpd.position.set(xh(24), 0.5, 0); axG.add(mtpd);
    const incident = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 14), glowMat(C.THREAT, 2)); incident.position.set(xh(0), 0, 0); axG.add(incident);
    const incGlow = glowSprite(C.THREAT, 0.9, 0.6); incGlow.position.copy(incident.position); axG.add(incGlow);
    tag([3, 3], 'RPO · 4 сағ', [(xh(-4) + xh(0)) / 2 - 0.65, 0.95, 0], C.WARN, axG);
    tag([3, 3], 'RTO · 8 сағ', [(xh(0) + xh(8)) / 2 + 0.75, 0.95, 0], C.SAFE, axG);
    tag([3, 3], 'MTPD · 24 сағ', [xh(24) - 0.3, 1.6, 0], C.THREAT, axG);
    tag([3, 3], 'Инцидент', [xh(0), -0.42, 0], C.THREAT, axG);
    tag([3, 3], 'деректер жоғалуы ← · → қалпына келу', [0.6, -0.95, 0], C.STEEL, axG, 'min xs');
    tip.add(rpoBar.body, '<b>RPO — 4 сағ</b>Қанша уақыттық деректі жоғалтуға болады (соңғы көшірмеден бері)');
    tip.add(rtoBar.body, '<b>RTO — 8 сағ</b>Қызметті қалпына келтіруге берілетін уақыт');

    /* 4 · Жүйелер бойынша RTO < MTPD */
    const biaG = new THREE.Group();
    G.add(biaG);
    const xb = h => -0.7 + h * 0.06;
    BIA.forEach((b, r) => {
      const y = 1.45 - r * 0.42;
      const bar = holoBox(xb(b.rtoH) - xb(0), 0.28, 0.2, C.SAFE, { boost: 1.4 });
      bar.g.position.set((xb(0) + xb(b.rtoH)) / 2, y, 0);
      biaG.add(bar.g);
      const lim = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.32, 0.035), glowMat(C.THREAT, 1.8));
      lim.position.set(xb(b.mtpdH), y, 0); biaG.add(lim);
      tag([4, 4], `${b.id} ${b.name.split(' ')[0]}`, [-0.8, y, 0], C.ASSET, biaG, 'min xs ar');
      tip.add(bar.body, `<b>${b.id} · ${b.name}</b>RTO ${b.rtoH} сағ < MTPD ${b.mtpdH} сағ · RPO ${b.rpoH} сағ<br><small>${b.strategy}</small>`);
    });
    tag([4, 4], 'RTO', [xb(3), 1.85, 0], C.SAFE, biaG, 'min xs');
    tag([4, 4], 'MTPD шегі', [xb(30), 1.85, 0], C.THREAT, biaG, 'min xs');

    /* 5-6, 8 · 3-2-1 көшірмелер */
    const bkG = new THREE.Group();
    G.add(bkG);
    const COPIES = [{ p: [-1.45, 0.55, 0], t: '1 · Өндірістік', c: C.ASSET }, { p: [0, -0.75, 0], t: '2 · A07 резерв', c: C.SAFE }, { p: [1.45, 0.55, 0], t: '3 · Бұлт (бөлек)', c: C.SAFE }];
    const copies = COPIES.map((o, k) => {
      const g = new THREE.Group();
      g.position.set(...o.p);
      const disks = [0, 1, 2].map(n => { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.2, 32), holo(o.c, { boost: 1.5 })); d.position.y = -0.26 + n * 0.27; g.add(d); return d; });
      bkG.add(g);
      tag([5, 8], o.t, [0, k === 1 ? -0.72 : 0.78, 0], o.c, g);
      tip.add(disks[1], `<b>${o.t}</b>${k === 0 ? 'Жұмыс істеп тұрған жүйе' : k === 1 ? 'Басқа тасымалдағыш: резервтік сервер' : 'Өзгермейтін бұлт қоймасы, бөлек тіркелгі (offsite)'}`);
      return { g, disks, c: o.c };
    });
    const island = ringMesh(0.85, C.SAFE, 0.02, 1.6); island.rotation.x = Math.PI / 2; island.position.set(1.45, 0.2, 0); bkG.add(island);
    const f12 = flow(bkG, new THREE.QuadraticBezierCurve3(new THREE.Vector3(-1.45, 0.3, 0), new THREE.Vector3(-0.9, -0.6, 0.5), new THREE.Vector3(0, -0.55, 0)), C.ASSET, 3, 0.26);
    const f23 = flow(bkG, new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, -0.55, 0), new THREE.Vector3(0.9, -0.6, 0.5), new THREE.Vector3(1.45, 0.3, 0)), C.SAFE, 3, 0.26);
    const fRestore = flow(bkG, new THREE.QuadraticBezierCurve3(new THREE.Vector3(1.45, 0.6, 0), new THREE.Vector3(0, 1.6, 0.6), new THREE.Vector3(-1.45, 0.6, 0)), C.SAFE, 5, 0.34);
    const locks = [1, 2].map(k => {
      const g = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.2, 0.08), glowMat(C.WARN, 1.8)), arcM = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.022, 8, 20, Math.PI), glowMat(C.WARN, 1.8));
      arcM.position.y = 0.1; g.add(body, arcM);
      g.position.set(COPIES[k].p[0] + 0.5, COPIES[k].p[1] + 0.45, 0.1);
      bkG.add(g);
      tag([6, 6], 'AES-256', [0, 0.32, 0], C.WARN, g, 'min xs');
      return g;
    });
    const keyIcon = new THREE.Group();
    keyIcon.add(ringMesh(0.09, C.ID, 0.025, 1.8));
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.04, 0.04), glowMat(C.ID, 1.8)); shaft.position.x = 0.2; keyIcon.add(shaft);
    keyIcon.position.set(1.0, -1.45, 0.1); bkG.add(keyIcon);
    tag([6, 6], 'Кілт бөлек сақталады', [0.5, -0.3, 0], C.ID, keyIcon, 'min xs');
    tag([6, 6], 'Өзгермейтін', [1.45, 1.4, 0], C.SAFE, bkG, 'min xs');

    /* 7 · Сценарий 1–2: қалпына келтіру жолақтары */
    const scG = new THREE.Group();
    G.add(scG);
    const scRows = [0, 1].map(r => {
      const s = SCENARIOS[r], y = 0.55 - r * 1.1;
      const track = holoBox(3.0, 0.08, 0.2, C.STEEL); track.g.position.set(0.2, y, 0); scG.add(track.g);
      const bar = holoBox(1, 0.26, 0.26, C.SAFE, { boost: 1.5 }); scG.add(bar.g);
      const lim = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.5, 0.04), glowMat(C.WARN, 1.8)); lim.position.set(-1.3 + s.expectedRtoH * 0.42, y, 0); scG.add(lim);
      tag([7, 7], `${s.name} · RTO ${s.expectedRtoH} сағ`, [0.2, y + 0.42, 0], C.WHITE, scG);
      tip.add(track.body, `<b>${s.name}</b>Белгісі: ${s.trigger}<br>Анықтау: ${s.detection}`);
      return { s, y, bar };
    });

    /* 9 · Қалпына келтіру кезегі */
    const orderG = new THREE.Group();
    G.add(orderG);
    const queue = ORDER.map((t, k) => {
      const b = holoBox(3.0, 0.42, 0.36, C.STEEL); b.g.position.set(0, 1.25 - k * 0.62, 0); orderG.add(b.g);
      tag([9, 9], `${k + 1} · ${t}`, [0, 0, 0.3], C.WHITE, b.g, 'min xs');
      return b;
    });

    /* 10 · Үстелдік жаттығу: уақыт осіндегі оқиғалар */
    const exG = new THREE.Group();
    G.add(exG);
    const xm = m => -2.1 + m * 0.12;
    exG.add(lineMesh([new THREE.Vector3(xm(-2), 0, 0), new THREE.Vector3(xm(40), 0, 0)], C.WHITE, 0.6));
    const injects = EXERCISE.injects.map((inj, k) => {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), glowMat(k === 0 ? C.THREAT : k === 3 ? C.SAFE : C.WARN, 1.9));
      s.position.set(xm(inj.minute), 0, 0); exG.add(s);
      tag([10, 10], `${inj.minute} мин`, [0, k % 2 ? 0.4 : -0.4, 0], C.WHITE, s, 'min xs');
      tag([10, 10], INJ_SHORT[k], [0, k % 2 ? -0.82 : 0.5, 0], k === 0 ? C.THREAT : k === 3 ? C.SAFE : C.WARN, s, 'min xs');
      return s;
    });

    /* 11 · Жоспар бөлімдері */
    const planG = new THREE.Group();
    G.add(planG);
    const sections = PLAN_SECTIONS.map((p, k) => {
      const b = holoBox(3.2, 0.36, 0.3, C.SAFE); b.g.position.set(0, 1.3 - k * 0.52, 0); planG.add(b.g);
      const ok = new THREE.Mesh(new THREE.SphereGeometry(0.08, 14, 10), glowMat(C.SAFE, 2)); ok.position.set(-1.45, 0, 0.18); b.g.add(ok);
      tag([11, 11], p.title, [0.12, 0, 0.3], C.WHITE, b.g, 'min xs');
      tip.add(b.body, `<b>${p.title}</b>${p.text}`);
      return { b, ok };
    });

    /* Тақырыптар */
    ['Қызмет үздіксіздігі', 'Үш маңызды процесс', 'Тоқтап қалу салдары', 'MTPD · RTO · RPO', 'RTO < MTPD', '3 · 2 · 1', 'Көшірмені қорғау', 'Сценарий 1–2', 'Сценарий 3–4', 'Қалпына келтіру реті', 'Үстелдік жаттығу', 'Жоспар қабылданды']
      .forEach((t, k) => L.add(k, t, [0, 2.6, 0], 'min', k === 8 ? hex(C.THREAT) : null));

    const LG = legend({
      0: [[0xffa84a, 'Уақыт — үздіксіздіктің басты өлшемі']],
      1: [[C.ASSET, 'Процесс және оның жүйелері']],
      2: [[C.SAFE, 'Аз әсер'], [C.WARN, 'Елеулі'], [C.THREAT, 'Ауыр'], [C.WHITE, 'Сан — шығын, мың ₸']],
      3: [[C.WARN, 'RPO — жоғалуға болатын дерек'], [C.SAFE, 'RTO — қалпына келтіру уақыты'], [C.THREAT, 'MTPD — шыдауға болатын ең ұзақ үзіліс']],
      4: [[C.SAFE, 'RTO жолағы'], [C.THREAT, 'MTPD шегі']],
      5: [[C.ASSET, '3 көшірме'], [C.SAFE, '2 түрлі тасымалдағыш'], [C.SAFE, '1 көшірме бөлек (offsite)']],
      6: [[C.WARN, 'Шифрлау AES-256'], [C.ID, 'Кілт бөлек'], [C.SAFE, 'Өзгермейтін қойма']],
      7: [[C.SAFE, 'Қалпына келу барысы'], [C.WARN, 'Күтілетін RTO']],
      8: [[C.THREAT, 'Жұқтырылған көшірме'], [C.SAFE, 'Таза оқшау көшірмеден қалпына келтіру']],
      9: [[C.SAFE, 'Кезекпен іске қосылады']],
      10: [[C.THREAT, 'Оқиға'], [C.WARN, 'Енгізу'], [C.SAFE, 'Шешім']],
      11: [[C.SAFE, 'Жоспар бөлімдері тексерілді']]
    });

    const rig = createRig(camera, KEYS);
    const S0 = { form: 0 };

    function apply(S, t) {
      const f = S.form;
      rig.apply(f);
      tickHolo(t);
      D.update(t, renderer, quality);
      G.rotation.y = Math.sin(t * 0.15) * 0.06;

      /* Құм сағаты */
      const hk = span(f, 0, 0);
      hg.visible = hk > 0.01;
      hg.scale.setScalar(Math.max(0.001, lerp(0.5, 0.82, hk)));
      sandP.update({ time: t, morph: 0, pixelRatio: renderer.getPixelRatio(), scale: quality.particles, alpha: hk });
      streamPts.forEach((s, i) => { const u = (t * 0.5 + i / 16) % 1; s.position.set(Math.sin(u * 20 + i) * 0.03, 0.1 - u * 1.2, 0); s.material.opacity = 0.8 * hk; });

      /* Процестер / салдар */
      const pk = span(f, 1, 2);
      procG.visible = pk > 0.01;
      const toBars = ramp(f, 1.5, 2.0);
      procs.forEach((p, r) => {
        p.slab.set(null, pk * (1 - 0.85 * toBars));
        p.slab.g.scale.y = lerp(1, 0.15, toBars);
        p.bars.forEach((o, k) => { const v = ramp(f, 1.6 + k * 0.08, 2.1 + k * 0.08) * pk; o.b.g.scale.y = Math.max(0.001, o.h * v); o.b.set(null, v); });
      });

      /* Ось */
      const ak = span(f, 3, 3);
      axG.visible = ak > 0.01;
      axG.scale.setScalar(Math.max(0.001, lerp(0.8, 1, ak)));
      [rpoBar, rtoBar].forEach(b => b.set(null, ak));
      mtpd.material.opacity = ak; incident.material.opacity = ak;
      incGlow.material.opacity = ak * (0.5 + 0.3 * Math.sin(t * 4));
      axG.children.forEach(c => { if (c.isLine) c.material.opacity = 0.6 * ak; });

      /* BIA */
      const bk = span(f, 4, 4);
      biaG.visible = bk > 0.01;
      biaG.children.forEach((c, i) => { if (c.isGroup) c.children.forEach(m => { if (m.material?.uniforms) m.material.uniforms.uAlpha.value = bk; else if (m.material) m.material.opacity = 0.9 * bk; }); else if (c.material) c.material.opacity = bk; });

      /* Көшірмелер */
      const ck = span(f, 5, 8) * (1 - span(f, 7, 7));
      bkG.visible = ck > 0.01;
      const infect = ramp(f, 7.5, 7.95) * (1 - ramp(f, 8.35, 8.8));
      copies.forEach((c, k) => {
        const red = k < 2 ? infect : 0;
        c.disks.forEach((d, n) => { d.material.uniforms.uColor.value.set(c.c).lerp(new THREE.Color(C.THREAT), red); d.material.uniforms.uAlpha.value = ck * ramp(f, 4.5 + k * 0.15, 5.0 + k * 0.15); d.material.uniforms.uGlitch.value = red > 0.3 ? red : 0; d.rotation.y = t * 0.4 + n; });
      });
      island.material.opacity = ck * ramp(f, 4.9, 5.3);
      f12.update(t, ck * ramp(f, 4.8, 5.3) * (1 - infect), { speed: 0.3 });
      f23.update(t, ck * ramp(f, 5.0, 5.5) * (1 - infect), { speed: 0.3 });
      const rest = ramp(f, 8.0, 8.4) * span(f, 8, 8);
      fRestore.update(t, rest, { speed: 0.5 });
      fx.warp = 0.22 * Math.max(0, 1 - Math.abs(f - 7.78) / 0.22);
      const lockK = span(f, 6, 8) * ck;
      locks.forEach(g => { g.visible = lockK > 0.01; g.children.forEach(m => { m.material.opacity = lockK; }); });
      keyIcon.visible = span(f, 6, 6) > 0.01;
      keyIcon.children.forEach(m => { m.material.opacity = span(f, 6, 6); });

      /* Сценарийлер 1–2 */
      const sk = span(f, 7, 7);
      scG.visible = sk > 0.01;
      scRows.forEach((o, r) => {
        const w = Math.max(0.01, o.s.expectedRtoH * 0.42 * clamp01(((t * 0.25 + r * 0.3) % 1.2)));
        o.bar.g.scale.x = w; o.bar.g.position.set(-1.3 + w / 2, o.y, 0);
        o.bar.set(null, sk);
      });
      scG.children.forEach(c => { if (c.isMesh && !c.material.uniforms) c.material.opacity = sk; });

      /* Кезек */
      const ok = span(f, 9, 9);
      orderG.visible = ok > 0.01;
      const lit = (t * 0.6) % (ORDER.length + 1.5);
      queue.forEach((b, k) => b.set(lit > k ? C.SAFE : C.STEEL, 0.55 * ok * ramp(f, 8.5 + k * 0.08, 9.0 + k * 0.08)));

      /* Жаттығу */
      const ek = span(f, 10, 10);
      exG.visible = ek > 0.01;
      exG.children.forEach(c => { if (c.material) c.material.opacity = (c.isLine ? 0.6 : 1) * ek; });
      injects.forEach((s, k) => s.scale.setScalar(1 + 0.25 * Math.max(0, Math.sin(t * 2 - k))));

      /* Жоспар */
      const jk = span(f, 11, 11);
      planG.visible = jk > 0.01;
      const chk = (t * 0.7) % (sections.length + 2);
      sections.forEach((o, k) => { o.b.set(null, 0.5 * jk); o.ok.visible = chk > k; o.ok.material.opacity = jk; });

      L.update(f);
      LG.update(f);
    }

    function timeline(tl, { S, K, D: DUR }) { formTimeline(tl, S, K, DUR, 12); }
    return { S0, apply, timeline };
  }
});
