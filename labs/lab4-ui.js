// №4 жұмыс: матрица мен интерактивті тексеру.
import { ROLES, RESOURCES, OPS, MATRIX, SOD_RULES, LIFECYCLE, LOG_EVENTS, TEST_USERS, decide, checkSod } from './lab4-data.js';

const $ = id => document.getElementById(id);
const el = (tag, text, className) => {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
};
const cell = (row, text) => row.appendChild(el('td', text));
const resName = id => RESOURCES.find(r => r.id === id).name;
const opName = id => OPS.find(o => o.id === id).name;
const yesNo = value => value ? 'Иә' : 'Жоқ';
function options(select, items, name = 'name') {
  items.forEach(item => {
    const opt = el('option', item[name]); opt.value = item.id; select.appendChild(opt);
  });
}

options($('lab4-user'), [...TEST_USERS, { id: 'custom', name: 'Таңдамалы рөл' }]);
options($('lab4-role'), ROLES);
options($('lab4-resource'), RESOURCES);
options($('lab4-op'), OPS);
options($('lab4-check-resource'), RESOURCES);

function currentUser() {
  const id = $('lab4-user').value;
  if (id === 'custom') return { name: 'Таңдамалы рөл', role: $('lab4-role').value, active: true, authenticated: true, mfaVerified: $('lab4-mfa').checked };
  const source = TEST_USERS.find(u => u.id === id);
  return { ...source, mfaVerified: $('lab4-mfa').checked };
}
function syncUser() {
  const custom = $('lab4-user').value === 'custom';
  $('lab4-role').disabled = !custom;
  $('lab4-mfa').checked = true;
  $('lab4-result').className = 'result';
  $('lab4-result').replaceChildren(el('span', '◎'), el('p', 'Параметрлерді таңдап, сұрауды жіберіңіз.'));
  $('lab4-state').textContent = 'КҮТУ РЕЖИМІ';
  [...$('lab4-pipeline').children].forEach(row => { row.className = 'verify'; row.querySelector('i').textContent = '○'; });
}
$('lab4-user').addEventListener('change', syncUser);
syncUser();

let auditCount = 0;
function logDecision(user, resource, op, decision) {
  const body = $('lab4-audit');
  if (!auditCount++) body.replaceChildren();
  const row = el('tr');
  [new Date().toLocaleString('kk-KZ'), user.name, resName(resource), opName(op), decision.allowed ? 'Рұқсат' : 'Тыйым', decision.ruleId].forEach(t => cell(row, t));
  body.appendChild(row);
}
$('lab4-run').addEventListener('click', () => {
  const user = currentUser(), resource = $('lab4-resource').value, op = $('lab4-op').value;
  const result = decide(user, resource, op);
  $('lab4-summary').textContent = user.name + ' → ' + resName(resource) + ' → ' + opName(op);
  $('lab4-state').textContent = result.allowed ? 'РҰҚСАТ БЕРІЛДІ' : 'СҰРАУ БЛОКТАЛДЫ';
  const rows = [...$('lab4-pipeline').children];
  rows.forEach((row, i) => {
    const fail = !result.allowed && i === result.failStep;
    row.className = 'verify ' + (fail ? 'failed' : i < result.failStep || result.allowed ? 'passed' : '');
    row.querySelector('i').textContent = fail ? '×' : row.classList.contains('passed') ? '✓' : '○';
  });
  rows[5].className = 'verify passed'; rows[5].querySelector('i').textContent = '✓';
  const card = $('lab4-result'); card.className = 'result ' + (result.allowed ? 'allowed' : 'denied');
  const detail = el('div'); detail.append(el('b', result.allowed ? 'Қолжетімділік берілді' : 'Қолжетімділік берілмеді'), el('p', result.reason + ' Ереже: ' + result.ruleId + '. MFA қажет: ' + yesNo(result.needsMfa) + '.'));
  card.replaceChildren(el('span', result.allowed ? '✓' : '×'), detail);
  logDecision(user, resource, op, result);
});

ROLES.forEach(role => {
  const details = el('details');
  details.appendChild(el('summary', role.name + ' — ' + role.description));
  const wrap = el('div', undefined, 'table-wrap'); const table = el('table');
  const head = el('thead'), hr = el('tr');
  ['Ресурс', ...OPS.map(o => o.name), 'Негіздеме'].forEach(h => hr.appendChild(el('th', h)));
  head.appendChild(hr); table.appendChild(head);
  const body = el('tbody');
  RESOURCES.forEach(resource => {
    const row = el('tr'), entry = MATRIX[role.id][resource.id];
    cell(row, resource.name);
    OPS.forEach(op => cell(row, entry.ops.includes(op.id) ? '✓' : '—'));
    cell(row, entry.why); body.appendChild(row);
  });
  table.appendChild(body); wrap.appendChild(table); details.appendChild(wrap); $('lab4-matrix').appendChild(details);
});

const rules = el('ul', undefined, 's-list');
SOD_RULES.forEach(rule => rules.appendChild(el('li', rule.id + ' · ' + rule.name + ': ' + rule.description)));
$('lab4-rules').appendChild(rules);

const selected = Object.fromEntries(RESOURCES.map(r => [r.id, []]));
const groups = new Map();
RESOURCES.forEach(resource => {
  const group = el('div'); group.dataset.resource = resource.id;
  OPS.forEach(op => {
    const labelNode = el('label'); const input = el('input');
    input.type = 'checkbox'; input.value = op.id;
    input.addEventListener('change', () => {
      selected[resource.id] = [...group.querySelectorAll('input:checked')].map(n => n.value);
      updateConflict();
    });
    labelNode.append(input, document.createTextNode(' ' + op.name + ' ')); group.appendChild(labelNode);
  });
  $('lab4-check-ops').appendChild(group); groups.set(resource.id, group);
});
ROLES.forEach(role => {
  const labelNode = el('label'), input = el('input'); input.type = 'checkbox'; input.value = role.id;
  input.addEventListener('change', updateConflict);
  labelNode.append(input, document.createTextNode(' ' + role.name + ' ')); $('lab4-check-roles').appendChild(labelNode);
});
function showCheckResource() { groups.forEach((node,id) => { node.hidden = id !== $('lab4-check-resource').value; }); }
$('lab4-check-resource').addEventListener('change', showCheckResource);
showCheckResource();
function updateConflict() {
  const roles = [...$('lab4-check-roles').querySelectorAll('input:checked')].map(n => n.value);
  const hits = checkSod(selected, roles), card = $('lab4-conflict');
  card.className = 'result ' + (hits.length ? 'denied' : 'allowed');
  card.replaceChildren(el('span', hits.length ? '×' : '✓'), el('p', hits.length ? hits.map(r => r.id + ': ' + r.description).join(' ') : 'Қайшылық табылмады.'));
}
updateConflict();

function fillTable(id, rows) {
  const body = $(id);
  rows.forEach(values => { const row = el('tr'); values.forEach(v => cell(row, v)); body.appendChild(row); });
}
fillTable('lab4-auth-table', ROLES.map(r => [r.name, yesNo(r.mfa), r.session, yesNo(r.pam)]));
fillTable('lab4-life-table', LIFECYCLE.map(s => [s.stage, s.trigger, s.responsible, s.actions]));
fillTable('lab4-log-table', LOG_EVENTS.map(e => [e.event, e.source, e.reviewer, e.retention]));

const testRows = [];
TEST_USERS.forEach(user => user.tests.forEach(test => {
  const row = el('tr');
  [user.name, resName(test.resource) + ' · ' + opName(test.op), test.expected ? 'Рұқсат' : 'Тыйым', 'Әлі іске қосылмады', '—'].forEach(t => cell(row,t));
  $('lab4-tests').appendChild(row); testRows.push({ user, test, row });
}));
$('lab4-run-tests').addEventListener('click', () => {
  testRows.forEach(({user,test,row}) => {
    const actual = decide(user,test.resource,test.op);
    row.cells[3].textContent = (actual.allowed ? 'Рұқсат' : 'Тыйым') + ' · ' + actual.ruleId + ' · ' + actual.reason;
    row.cells[4].replaceChildren(el('span', actual.allowed === test.expected ? '✓ Сәйкес' : '× Сәйкес емес', 's-chip'));
    logDecision(user,test.resource,test.op,actual);
  });
});
