// №2 зертхана: бағалау, тізілім және тәуелділік картасы.
import { ASSETS, ASSET_TYPES, CATEGORY_KZ, sumCIA, categoryOf } from './data.js';

const byId = new Map(ASSETS.map(a => [a.id, a]));
const displayTerm = text => text === 'Firewall' ? 'Желіаралық экран' : text;
const $ = id => document.getElementById(id);
const focusScene = id => window.dispatchEvent(new CustomEvent('lab:focus', { detail: { id } }));
const make = (tag, className, text) => {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
};

function updateCalculator() {
  const values = ['cia-c', 'cia-i', 'cia-a'].map(id => Number($(id).value));
  const total = values.reduce((a, b) => a + b, 0);
  const category = categoryOf(total);
  const result = $('cia-result');
  result.replaceChildren(make('strong', '', `${total} ұпай`), make('span', `tag-pill ${category}`, CATEGORY_KZ[category]));
}
['cia-c', 'cia-i', 'cia-a'].forEach(id => $(id).addEventListener('change', updateCalculator));
updateCalculator();

let typeFilter = 'all', categoryFilter = 'all';
function filters(host, entries, current, select) {
  host.replaceChildren();
  entries.forEach(([key, value]) => {
    const button = make('button', 'filter-btn' + (current === key ? ' on' : ''), value);
    button.type = 'button';
    button.setAttribute('aria-pressed', String(current === key));
    button.addEventListener('click', () => { select(key); renderRegistry(); });
    host.append(button);
  });
}
function cell(row, text, sub) {
  const td = make('td');
  td.append(make('b', '', text));
  if (sub) td.append(make('small', '', sub));
  row.append(td);
}
function renderRegistry() {
  filters($('type-filters'), [['all', 'Барлық түрлер'], ...Object.entries(ASSET_TYPES)], typeFilter, value => { typeFilter = value; });
  filters($('category-filters'), [['all', 'Барлық санаттар'], ...Object.entries(CATEGORY_KZ)], categoryFilter, value => { categoryFilter = value; });
  const visible = ASSETS.filter(a => (typeFilter === 'all' || a.type === typeFilter) && (categoryFilter === 'all' || categoryOf(a) === categoryFilter));
  const body = $('asset-rows');
  body.replaceChildren();
  visible.forEach(a => {
    const row = make('tr');
    row.tabIndex = 0;
    row.setAttribute('aria-label', `${a.id} ${a.name}`);
    row.addEventListener('mouseenter', () => focusScene(a.id));
    row.addEventListener('mouseleave', () => focusScene(null));
    row.addEventListener('focus', () => focusScene(a.id));
    row.addEventListener('blur', () => focusScene(null));
    cell(row, a.name, `${a.id} · ${a.owner}`);
    cell(row, ASSET_TYPES[a.type], a.place);
    cell(row, a.user);
    cell(row, `${a.c} / ${a.i} / ${a.a}`, `${sumCIA(a)} ұпай`);
    cell(row, a.deps.map(displayTerm).join(', '));
    const category = categoryOf(a);
    const categoryCell = make('td');
    categoryCell.append(make('span', `tag-pill ${category}`, CATEGORY_KZ[category]));
    row.append(categoryCell);
    cell(row, a.reqs.join(', '));
    body.append(row);
  });
  $('registry-count').textContent = `${visible.length} актив көрсетілді`;
}
renderRegistry();

const svgNS = 'http://www.w3.org/2000/svg';
const svgEl = (name, attrs = {}) => {
  const el = document.createElementNS(svgNS, name);
  Object.entries(attrs).forEach(([key, value]) => el.setAttribute(key, value));
  return el;
};
const types = Object.keys(ASSET_TYPES);
const points = new Map();
ASSETS.forEach(a => {
  const typeIndex = types.indexOf(a.type);
  const peers = ASSETS.filter(v => v.type === a.type);
  const peerIndex = peers.findIndex(v => v.id === a.id);
  points.set(a.id, { x: 140 + typeIndex * 132, y: 105 + peerIndex * 116 });
});
const diagram = $('dependency-diagram');
const svg = svgEl('svg', { viewBox: '0 0 940 420', role: 'img', 'aria-label': 'Активтердің бағытталған тәуелділік сызбасы' });
const defs = svgEl('defs');
const marker = svgEl('marker', { id: 'dependency-arrow', markerWidth: '8', markerHeight: '8', refX: '7', refY: '4', orient: 'auto' });
marker.append(svgEl('path', { d: 'M 0 0 L 8 4 L 0 8 z', fill: '#6b9994' }));
defs.append(marker); svg.append(defs);
types.forEach((type, i) => {
  const heading = svgEl('text', { x: 140 + i * 132, y: 30, class: 'diagram-heading', 'text-anchor': 'middle' });
  heading.textContent = ASSET_TYPES[type]; svg.append(heading);
});
const edges = [];
ASSETS.forEach(a => a.links.filter(id => byId.has(id)).forEach(id => {
  const from = points.get(a.id), to = points.get(id);
  const edge = svgEl('line', { x1: from.x, y1: from.y, x2: to.x, y2: to.y, class: 'diagram-edge', 'marker-end': 'url(#dependency-arrow)' });
  svg.append(edge); edges.push({ from: a.id, to: id, el: edge });
}));
const nodeEls = new Map();
ASSETS.forEach(a => {
  const point = points.get(a.id);
  const group = svgEl('g', { class: 'diagram-node', tabindex: '0', role: 'button', 'aria-label': `${a.id}: ${a.name}` });
  group.append(svgEl('circle', { cx: point.x, cy: point.y, r: '27' }));
  const idText = svgEl('text', { x: point.x, y: point.y + 5, 'text-anchor': 'middle' });
  idText.textContent = a.id; group.append(idText);
  const title = svgEl('title'); title.textContent = a.name; group.append(title);
  const choose = () => selectNode(a.id);
  group.addEventListener('click', choose);
  group.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(); } });
  svg.append(group); nodeEls.set(a.id, group);
});
diagram.append(svg);
function selectNode(id) {
  const a = byId.get(id);
  const outgoing = a.links.filter(link => byId.has(link));
  const incoming = ASSETS.filter(other => other.links.includes(id)).map(other => other.id);
  nodeEls.forEach((el, key) => {
    el.classList.toggle('selected', key === id);
    el.classList.toggle('connected', outgoing.includes(key) || incoming.includes(key));
    el.classList.toggle('dim', key !== id && !outgoing.includes(key) && !incoming.includes(key));
  });
  edges.forEach(({ from, to, el }) => {
    el.classList.toggle('active', from === id || to === id);
    el.classList.toggle('dim', from !== id && to !== id);
  });
  const names = ids => ids.length ? ids.map(key => byId.get(key).name).join(', ') : 'жоқ';
  $('dependency-detail').textContent = `${a.name}: ${outgoing.length} активке сүйенеді (${names(outgoing)}). Оған ${incoming.length} актив сүйенеді (${names(incoming)}).`;
  focusScene(id);
}
selectNode('A06');

const requirements = $('requirements');
ASSETS.filter(a => categoryOf(a) === 'high').forEach(a => {
  const card = make('article', 'requirement-card');
  card.append(make('span', 'requirement-id', a.id), make('h3', '', a.name));
  const list = make('ul');
  a.reqs.forEach(req => list.append(make('li', '', req)));
  card.append(list); requirements.append(card);
});
