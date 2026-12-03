import { INITIAL, ZONES, DEVICES, RULES, HOSTS, SOURCES, SERVICES, ACCESS_PATHS, ATTACKS, evaluate } from './lab5-data.js';

const byId = id => document.getElementById(id);
const source = byId('test-source'), destination = byId('test-destination'), service = byId('test-service');
const nameOf = id => [...SOURCES, ...HOSTS, ...ZONES].find(x => x.id === id)?.name || id;
const cell = (row, value) => { const td = document.createElement('td'); td.textContent = value; row.append(td); };

function fillSelect(select, entries) {
  entries.forEach(entry => {
    const option = document.createElement('option');
    option.value = entry.id; option.textContent = entry.name;
    select.append(option);
  });
}
fillSelect(source, SOURCES);
fillSelect(destination, [...ZONES, ...HOSTS]);
fillSelect(service, SERVICES);
source.value = 'internet'; destination.value = 'waf'; service.value = 'https';

ZONES.forEach(z => {
  const row = document.createElement('tr');
  [z.name, String(z.trust) + ' / 4', z.members.join(', '), z.controls].forEach(v => cell(row, v));
  byId('zones-body').append(row);
});

const rows = new Map();
RULES.forEach(rule => {
  const row = document.createElement('tr');
  row.dataset.action = rule.action;
  [String(rule.id), nameOf(rule.src), nameOf(rule.dst),
    rule.proto === '*' ? 'Барлық қызмет' : rule.proto + '/' + rule.port,
    rule.action === 'allow' ? 'Рұқсат' : 'Тыйым',
    rule.log === 'full' ? 'Толық' : 'Жоқ', rule.justification].forEach(v => cell(row, v));
  byId('rules-body').append(row); rows.set(rule.id, row);
});

ACCESS_PATHS.forEach(path => {
  const article = document.createElement('article'); article.className = 'path-card';
  const title = document.createElement('h3'); title.textContent = path.name;
  const route = document.createElement('p'); route.textContent = path.path;
  const scope = document.createElement('small'); scope.textContent = path.scope;
  article.append(title, route, scope); byId('access-paths').append(article);
});
ATTACKS.forEach(attack => {
  const row = document.createElement('tr');
  [attack.name, attack.path, attack.boundary, attack.residual, attack.detection].forEach(v => cell(row, v));
  byId('attacks-body').append(row);
});

let activeAction = 'all', activeRule = null;
function updateRows() {
  rows.forEach((row, id) => {
    row.hidden = activeAction !== 'all' && row.dataset.action !== activeAction;
    row.classList.toggle('matched', id === activeRule);
  });
}
document.querySelectorAll('.rule-filters button').forEach(button => button.addEventListener('click', () => {
  activeAction = button.dataset.action;
  document.querySelectorAll('.rule-filters button').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
  updateRows();
}));

function check() {
  const chosen = SERVICES.find(s => s.id === service.value);
  const rule = evaluate(source.value, destination.value, chosen.proto, chosen.port);
  activeRule = rule.id;
  activeAction = 'all';
  document.querySelectorAll('.rule-filters button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.action === 'all')));
  updateRows();
  byId('pipe-zone').textContent = nameOf(source.value) + ' → ' + nameOf(destination.value);
  byId('pipe-rule').textContent = '№' + rule.id + ' · ' + (rule.action === 'allow' ? 'Рұқсат' : 'Тыйым');
  byId('pipe-log').textContent = rule.log === 'full' ? 'Толық журнал' : 'Журнал жоқ';
  const result = byId('test-result'); result.className = 'result ' + (rule.action === 'allow' ? 'allowed' : 'denied');
  result.replaceChildren();
  const icon = document.createElement('span'); icon.textContent = rule.action === 'allow' ? '✓' : '×';
  const content = document.createElement('div');
  const title = document.createElement('b'); title.textContent = rule.id === RULES[RULES.length - 1].id ? 'Әдепкі тыйым' : rule.action === 'allow' ? 'Ағынға рұқсат' : 'Ағын бұғатталды';
  const explanation = document.createElement('p'); explanation.textContent = rule.justification + '. Ереже иесі: ' + rule.owner + '.';
  content.append(title, explanation); result.append(icon, content);
}
byId('test-rule').addEventListener('click', check);

const svgNS = 'http://www.w3.org/2000/svg';
function svgEl(tag, attrs = {}, value = '') {
  const el = document.createElementNS(svgNS, tag);
  Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, String(v)));
  if (value) el.textContent = value;
  return el;
}
function drawDiagram(mode) {
  const svg = svgEl('svg', { viewBox: '0 0 1000 520', role: 'presentation', focusable: 'false' });
  const host = byId('network-diagram'); host.replaceChildren();
  const link = (x1, y1, x2, y2, cls = '') => svg.append(svgEl('line', { x1, y1, x2, y2, class: cls }));
  const node = (x, y, w, h, title, sub = '') => {
    const g = svgEl('g', { class: 'diagram-node' });
    g.append(svgEl('rect', { x, y, width: w, height: h, rx: 15 }));
    g.append(svgEl('text', { x: x + w / 2, y: y + 26, 'text-anchor': 'middle' }, title));
    if (sub) g.append(svgEl('text', { x: x + w / 2, y: y + 48, 'text-anchor': 'middle', class: 'diagram-sub' }, sub));
    svg.append(g);
  };
  if (mode === 'before') {
    node(395, 205, 210, 68, 'Бір коммутатор', 'Бір ішкі сегмент');
    INITIAL.hosts.forEach((hostName, i) => {
      const x = 34 + (i % 3) * 322, y = i < 3 ? 45 : 390;
      link(500, i < 3 ? 205 : 273, x + 138, i < 3 ? 105 : 390);
      node(x, y, 276, 70, hostName.length > 27 ? hostName.slice(0, 25) + '…' : hostName);
    });
    byId('diagram-description').textContent = INITIAL.description;
    host.setAttribute('aria-label', 'Бір коммутаторға қосылған 30 жұмыс станциясы мен серверлері бар бастапқы желі');
  } else {
    const positions = [[36, 50], [354, 50], [672, 50], [36, 355], [354, 355], [672, 355]];
    const edges = [[0, 1], [1, 2], [1, 3], [2, 3], [3, 4], [3, 5]];
    edges.forEach(([a, b]) => link(positions[a][0] + 146, positions[a][1] + 66, positions[b][0] + 146, positions[b][1] + 10, 'segmented'));
    ZONES.forEach((z, i) => node(positions[i][0], positions[i][1], 292, 74, z.name, 'Сенім деңгейі ' + z.trust));
    node(354, 205, 292, 68, 'Межелік экран · IDS/IPS', 'Аймақаралық бақылау');
    node(36, 205, 292, 68, 'Негізгі және резервтік арна');
    node(672, 205, 292, 68, 'Журнал · NTP', 'Ортақ бақылау');
    byId('diagram-description').textContent = 'Алты аймақ жеке сенім шекарасымен бөлінген. ' + DEVICES.length + ' қорғаныс құрылғысы орналасқан; барлық аймақаралық ағын ережемен тексеріледі.';
    host.setAttribute('aria-label', 'Алты қауіпсіздік аймағы, межелік экран, резервтік арна, журнал және уақыт көзі бар жобаланған желі');
  }
  host.append(svg);
}
function setMode(mode) {
  byId('show-before').setAttribute('aria-pressed', String(mode === 'before'));
  byId('show-after').setAttribute('aria-pressed', String(mode === 'after'));
  drawDiagram(mode);
}
byId('show-before').addEventListener('click', () => setMode('before'));
byId('show-after').addEventListener('click', () => setMode('after'));
setMode('before');
