// №6 жұмыс кестелері мен есептегіші ортақ деректерден құралады.
import { PROCESSES, IMPACT, BIA, BACKUP, SCENARIOS, EXERCISE, PLAN_SECTIONS, checkRtoRpo } from './lab6-data.js';

const $ = id => document.getElementById(id);
const make = (tag, text, className) => {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
};
const cell = (row, value) => row.appendChild(make('td', String(value)));
const rowOf = (body, values) => {
  const tr = make('tr');
  values.forEach(value => cell(tr, value));
  body.appendChild(tr);
};
const process = id => PROCESSES.find(p => p.id === id);
const impactNames = ['Әсер жоқ', 'Төмен', 'Елеулі', 'Ауыр'];
const hours = n => n + ' сағ.';

function fillImpact() {
  const body = $('impact-body');
  body.replaceChildren();
  const h = $('impact-hours').value;
  PROCESSES.forEach(p => {
    const x = IMPACT[p.id][h];
    rowOf(body, [p.name + ' · ' + p.systems.join(', '), impactNames[x.operational], impactNames[x.financial], impactNames[x.legal], impactNames[x.reputational], x.consequence, x.cost]);
  });
}

function fillBia() {
  const body = $('bia-body');
  BIA.forEach(b => rowOf(body, [process(b.process).name + ' · ' + b.id + ' ' + b.name, b.consequence, hours(b.mtpdH), hours(b.rtoH), hours(b.rpoH), b.dependencies.join(', '), b.strategy]));
}

function fillBackup() {
  const body = $('backup-body');
  BACKUP.forEach(b => rowOf(body, [b.id + ' ' + b.name, b.frequency, b.retention, b.type, b.location, b.encryption, b.owner]));
}

function selectedSystem() { return BIA.find(b => b.id === $('calc-system').value); }
function setCalcDefaults() {
  const b = selectedSystem();
  const backup = BACKUP.find(x => x.id === b.id);
  $('calc-interval').value = String(backup?.intervalH ?? b.rpoH);
  $('calc-restore').value = String(b.rtoH);
  $('calc-mtpd').value = String(b.mtpdH);
  calculate();
}
function calculate() {
  const b = selectedSystem();
  const backupIntervalH = Number($('calc-interval').value);
  const restoreH = Number($('calc-restore').value);
  const mtpdH = Number($('calc-mtpd').value);
  const result = checkRtoRpo({ backupIntervalH, restoreH, mtpdH, rpoH: b.rpoH });
  const targetOk = restoreH <= b.rtoH && b.rtoH <= mtpdH;
  const passed = result.rpoOk && result.rtoOk && targetOk;
  const reason = result.notes.join(' ') + (targetOk ? ' Жүйенің RTO мақсаты да сақталды.' : ' Жүйенің RTO мақсаты немесе MTPD шегі бұзылды.');
  const box = $('calc-result');
  box.className = 'result ' + (passed ? 'allowed' : 'denied');
  box.replaceChildren(make('span', passed ? '✓' : '×'), make('p', (passed ? 'Шектер орындалды. ' : 'Шектер орындалмады. ') + reason));
  $('calc-rpo-bar').value = backupIntervalH;
  $('calc-rto-bar').value = restoreH;
  $('calc-rpo-target').textContent = hours(b.rpoH);
  $('calc-rto-target').textContent = hours(b.rtoH);
}

function fillCalculator() {
  BIA.forEach(b => {
    const option = make('option', b.id + ' ' + b.name);
    option.value = b.id;
    $('calc-system').appendChild(option);
  });
  $('calc-system').addEventListener('change', setCalcDefaults);
  $('calc-run').addEventListener('click', calculate);
  setCalcDefaults();
}

let scenarioIndex = 0;
let timers = [];
function stopPlayback() {
  timers.forEach(clearTimeout);
  timers = [];
  $('scenario-play').disabled = false;
}
function selectScenario(index) {
  stopPlayback();
  scenarioIndex = index;
  const s = SCENARIOS[index];
  [...$('scenario-tabs').children].forEach((button, i) => {
    button.classList.toggle('on', i === index);
    button.setAttribute('aria-pressed', i === index ? 'true' : 'false');
  });
  const detail = $('scenario-detail');
  const title = make('h3', s.name);
  const intro = make('p', 'Іске қосу: ' + s.trigger + '. Анықтау: ' + s.detection + '. Мақсатты RTO: ' + hours(s.expectedRtoH) + '. Нәтижелік RPO: ' + hours(s.rpoH) + '.');
  const list = make('div', undefined, 'verify-list');
  s.steps.forEach((step, i) => {
    const item = make('div', undefined, 'verify');
    item.append(make('span', String(i + 1).padStart(2, '0')));
    const body = make('div');
    body.append(make('b', step.action), make('small', 'Жауапты: ' + step.role + ' · Тәуелділік: ' + step.dependency + ' · Тексеру: ' + step.check));
    item.append(body, make('i', '○'));
    list.appendChild(item);
  });
  detail.replaceChildren(title, intro, list);
  window.dispatchEvent(new CustomEvent('lab:focus', { detail: { id: s.id } }));
}
function fillScenarios() {
  SCENARIOS.forEach((s, i) => {
    const button = make('button', s.name, 'pick');
    button.type = 'button';
    button.addEventListener('click', () => selectScenario(i));
    $('scenario-tabs').appendChild(button);
  });
  $('scenario-play').addEventListener('click', () => {
    stopPlayback();
    const steps = [...$('scenario-detail').querySelectorAll('.verify')];
    $('scenario-play').disabled = true;
    steps.forEach((item, i) => timers.push(setTimeout(() => {
      item.classList.add('passed');
      item.querySelector('i').textContent = '✓';
      if (i === steps.length - 1) $('scenario-play').disabled = false;
    }, 600 * (i + 1))));
  });
  selectScenario(0);
}

function fillPlan() {
  PLAN_SECTIONS.forEach((section, i) => {
    const article = make('article', undefined, 's-card');
    article.append(make('span', String(i + 1).padStart(2, '0'), 'tag'), make('h3', section.title), make('p', section.text));
    $('plan-sections').appendChild(article);
  });
}
function fillExercise() {
  EXERCISE.injects.forEach(x => rowOf($('exercise-injects'), [x.minute, x.text]));
  EXERCISE.metrics.forEach(x => rowOf($('exercise-metrics'), [x.name, x.targetMin, x.criterion]));
}

$('impact-hours').addEventListener('change', fillImpact);
fillImpact();
fillBia();
fillBackup();
fillCalculator();
fillScenarios();
fillPlan();
fillExercise();
