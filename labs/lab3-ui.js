// №3 жұмыс: сызба, тізілім және тәуекел матрицасының басқару элементтері.
import { ASSET, SYSTEM, STRIDE, NODES, FLOWS, BOUNDARIES, ATTACKERS, THREATS, TOP_FIVE, QA } from './lab3-data.js';

const $ = id => document.getElementById(id);
const svgNS = 'http://www.w3.org/2000/svg';
const node = (tag, text = '', cls = '') => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; return e; };
const svg = (tag, attrs = {}) => { const e = document.createElementNS(svgNS, tag); Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, String(v))); return e; };
const attackerName = id => ATTACKERS.find(a => a.id === id).name;
const byId = id => THREATS.find(t => t.id === id);
const topIds = new Set(TOP_FIVE.map(t => t.id));

const summary = $('asset-summary');
summary.textContent = `${ASSET.id} «${ASSET.name}» — жоғары санатты актив. Иесі: ${ASSET.owner}. Құпиялылық ${ASSET.c}/3, тұтастық ${ASSET.i}/3, қолжетімділік ${ASSET.a}/3.`;
SYSTEM.forEach(a => {
  const card = node('article', '', 'mini-card');
  card.append(node('h3', `${a.id} · ${a.name}`), node('p', `Иесі: ${a.owner}`), node('p', `Орналасуы: ${a.place}`));
  $('system-list').append(card);
});

function addLabeled(parent, label, value) {
  const p = node('p'); p.append(node('b', `${label}: `), document.createTextNode(value)); parent.append(p);
}

// Деректердегі координаттар сызба мен интерактивке ортақ.
const canvas = $('dfd-svg');
const defs = svg('defs');
const marker = svg('marker', { id: 'dfd-arrow', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse' });
marker.append(svg('path', { d: 'M 0 0 L 10 5 L 0 10 z', fill: '#b9e2ea' })); defs.append(marker); canvas.append(defs);
const zones = [
  { x: 9, w: 315, name: 'Интернет' }, { x: 335, w: 166, name: 'DMZ' },
  { x: 512, w: 180, name: 'Ішкі желі' }, { x: 704, w: 365, name: 'Дерекқор аймағы' }
];
canvas.append(svg('rect', { x: 329, y: 8, width: 744, height: 390, rx: 23, class: 'dfd-system' }));
zones.forEach(z => {
  canvas.append(svg('rect', { x: z.x, y: 16, width: z.w, height: 375, rx: 19, class: 'dfd-zone' }));
  const t = svg('text', { x: z.x + 14, y: 41, class: 'dfd-zone-text' }); t.textContent = z.name; canvas.append(t);
});
const boundarySvg = new Map();
BOUNDARIES.forEach(b => {
  const g = svg('g', { tabindex: 0, role: 'button', 'aria-label': `${b.id} ${b.name}` });
  g.append(svg('line', { x1: b.x, y1: 52, x2: b.x, y2: 362, class: 'dfd-boundary' }));
  const t = svg('text', { x: b.x, y: 380, class: 'dfd-flow-label' }); t.textContent = b.id; g.append(t);
  g.addEventListener('click', () => selectDiagram(b.id));
  g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectDiagram(b.id); } });
  canvas.append(g); boundarySvg.set(b.id, g);
});
const flowSvg = new Map();
FLOWS.forEach((f, j) => {
  const a = NODES.find(n => n.id === f.from), b = NODES.find(n => n.id === f.to);
  const x1 = a.x + 28, x2 = b.x - 28;
  const y1 = a.y + (j % 2 ? 7 : -7), y2 = b.y + (j % 2 ? 7 : -7);
  const ln = svg('line', { x1, y1, x2, y2, class: 'dfd-flow', tabindex: 0, role: 'button', 'aria-label': `${f.id} ${f.name}` });
  ln.addEventListener('click', () => selectDiagram(f.id));
  ln.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectDiagram(f.id); } });
  canvas.append(ln); flowSvg.set(f.id, ln);
  const text = svg('text', { x: (x1 + x2) / 2, y: (y1 + y2) / 2 - 10 - (j % 2) * 8, class: 'dfd-flow-label' });
  text.textContent = f.id; canvas.append(text);
});
NODES.forEach(n => {
  const r = svg('rect', { x: n.x - 58, y: n.y - 22, width: 116, height: 44, rx: 11, class: `dfd-node ${n.kind === 'Сыртқы субъект' ? 'external' : n.id === 'database' ? 'database' : ''}` });
  const t = svg('text', { x: n.x, y: n.y + 5, class: 'dfd-label' }); t.textContent = n.name;
  canvas.append(r, t);
});
const controls = new Map();
[...FLOWS, ...BOUNDARIES].forEach(x => {
  const b = node('button', x.id, ''); b.type = 'button'; b.setAttribute('aria-label', `${x.id} ${x.name}`);
  b.addEventListener('click', () => selectDiagram(x.id)); $('dfd-controls').append(b); controls.set(x.id, b);
});
FLOWS.forEach(f => {
  const tr = node('tr');
  [f.id, `${NODES.find(n => n.id === f.from).name} → ${NODES.find(n => n.id === f.to).name}`, f.name, `${f.protocol}/${f.port}`, f.boundaries.length ? f.boundaries.join(', ') : 'Шекарадан өтпейді']
    .forEach(v => tr.append(node('td', v)));
  $('flow-rows').append(tr);
});
BOUNDARIES.forEach(b => {
  const card = node('article', '', 'mini-card');
  card.append(node('h3', `${b.id} · ${b.name}`), node('p', b.description)); $('boundary-list').append(card);
});

function selectDiagram(id) {
  controls.forEach((b, k) => b.classList.toggle('on', k === id));
  flowSvg.forEach((ln, k) => ln.classList.toggle('is-active', k === id));
  boundarySvg.forEach((g, k) => g.classList.toggle('is-active', k === id));
  const item = FLOWS.find(f => f.id === id) || BOUNDARIES.find(b => b.id === id);
  const relevant = THREATS.filter(t => t.flow === id || t.boundary === id);
  const box = $('dfd-detail'); box.replaceChildren(node('h3', `${item.id} · ${item.name}`));
  if ('protocol' in item) addLabeled(box, 'Хаттама/порт', `${item.protocol}/${item.port}`);
  else box.append(node('p', item.description));
  box.append(node('p', `Байланысты қауіптер: ${relevant.length}`));
  const list = node('ul'); relevant.forEach(t => list.append(node('li', `${t.id} · ${t.name} · ${t.stride}: ${STRIDE[t.stride]}`))); box.append(list);
  window.dispatchEvent(new CustomEvent('lab:focus', { detail: { id } }));
}
selectDiagram('F2');

ATTACKERS.forEach(a => {
  const card = node('article', '', 'mini-card'); card.append(node('h3', a.name));
  [['Мақсаты', a.motive], ['Қолжетімділігі', a.access], ['Білімі', a.knowledge], ['Ресурсы', a.resources], ['Мүмкіндігі', a.capability]]
    .forEach(([label, value]) => addLabeled(card, label, value));
  $('attacker-cards').append(card);
});

function chain(box, t) {
  const path = node('div', '', 'chain');
  [['Қауіп көзі', attackerName(t.attacker)], ['Осалдық', t.vulnerability], ['Әрекет', t.action], ['Активке салдар', t.impact]].forEach(([heading, body]) => {
    const cell = node('div'); cell.append(node('b', heading), document.createTextNode(body)); path.append(cell);
  }); box.append(path);
}
function measures(box, t) {
  const grid = node('div', '', 'measure-grid');
  [['Алдын алу', t.measures.prevent], ['Анықтау', t.measures.detect], ['Қалпына келтіру', t.measures.recover]].forEach(([heading, body]) => {
    const cell = node('div'); cell.append(node('b', heading), document.createTextNode(body)); grid.append(cell);
  }); box.append(grid);
}
function explain(box, t, full = false) {
  box.replaceChildren(node('h3', `${t.id} · ${t.name}`));
  box.append(node('p', `${t.stride} · ${STRIDE[t.stride]} · ${t.flow} / ${t.boundary} · Ықтималдық ${t.p}/3 × әсер ${t.i}/3 = ${t.score} ұпай${topIds.has(t.id) ? ' · Басым бес сценарийдің бірі' : ''}.`));
  chain(box, t); if (full) measures(box, t);
}
const threatRows = $('threat-rows');
function showThreat(t) {
  explain($('threat-detail'), t, true);
  [...threatRows.children].forEach(row => row.classList.toggle('selected', row.dataset.id === t.id));
  window.dispatchEvent(new CustomEvent('lab:focus', { detail: { id: t.id } }));
}
function renderThreats() {
  threatRows.replaceChildren();
  const letter = $('stride-filter').value, attacker = $('attacker-filter').value;
  THREATS.filter(t => (letter === 'all' || t.stride === letter) && (attacker === 'all' || t.attacker === attacker)).forEach(t => {
    const row = node('tr'); row.dataset.id = t.id;
    const first = node('td');
    const trigger = node('button', t.id + (topIds.has(t.id) ? ' ★' : ''));
    trigger.type = 'button'; trigger.setAttribute('aria-label', `${t.id} ${t.name}`);
    first.append(trigger); row.append(first);
    [t.name, attackerName(t.attacker), t.vulnerability, `${t.p}/${t.i} · ${t.score}`, `${t.stride} · ${STRIDE[t.stride]}`, t.measures.prevent]
      .forEach(value => row.append(node('td', value)));
    row.addEventListener('click', () => showThreat(t));
    threatRows.append(row);
  });
}
['stride-filter', 'attacker-filter'].forEach(id => $(id).addEventListener('change', renderThreats));
renderThreats(); showThreat(THREATS[0]);

function renderMatrix() {
  const box = $('risk-matrix'); box.replaceChildren();
  box.append(node('div', 'Ықт. ↓', 'risk-axis'));
  for (let i = 1; i <= 3; i++) box.append(node('div', `Әсер ${i}`, 'risk-axis'));
  for (let p = 3; p >= 1; p--) {
    box.append(node('div', `Ықт. ${p}`, 'risk-axis'));
    for (let i = 1; i <= 3; i++) {
      const cell = node('div', '', `risk-cell score-${p * i}`);
      THREATS.filter(t => t.p === p && t.i === i).forEach(t => {
        const b = node('button', t.id); b.type = 'button'; b.setAttribute('aria-label', `${t.id} ${t.name}`);
        b.addEventListener('click', () => { explain($('risk-detail'), t, false); box.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); });
        cell.append(b);
      }); box.append(cell);
    }
  }
  box.querySelector('button')?.click();
}
renderMatrix();

TOP_FIVE.forEach((t, j) => {
  const card = node('article');
  card.append(node('h3', `${j + 1}. ${t.id} · ${t.name}`), node('p', `Ықтималдық ${t.p}/3 × әсер ${t.i}/3 = ${t.score} ұпай. ${STRIDE[t.stride]}; ${t.flow} және ${t.boundary}.`));
  chain(card, t); measures(card, t); $('priority-list').append(card);
});
QA.forEach(q => {
  const card = node('article');
  const body = node('div'); body.append(node('h3', q.question), node('p', q.answer));
  card.append(node('span', String(q.n).padStart(2, '0')), body); $('qa-list').append(card);
});
