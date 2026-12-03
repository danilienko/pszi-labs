// Лаба №1: ISO/IEC 27017 қолжетімділік сұрауын тексеру үлгісі (интерактив)
const selected = { role: 'employee', resource: 'project', action: 'read' };
const labels = {
  role: { employee: 'Қызметкер', guest: 'Қонақ', admin: 'Әкімші' },
  resource: { project: 'Жоба жоспары', finance: 'Қаржы есебі', logs: 'Қауіпсіздік журналы' },
  action: { read: 'Оқу', edit: 'Өңдеу', download: 'Жүктеп алу' }
};

// failStep: қай тексеру қадамында сұрау тоқтатылатынын көрсетеді (0..4)
function policy() {
  const { role, resource, action } = selected;
  if (role === 'admin') return { allowed: true, reason: 'Әкімші рөліне жүйелік ресурстарды басқару құқығы саясатпен бекітілген.' };
  if (role === 'guest') {
    return resource === 'project' && action === 'read'
      ? { allowed: true, reason: 'Қонаққа тек ішкі жоба материалын оқу құқығы берілді.' }
      : { allowed: false, failStep: resource === 'project' ? 3 : 2, reason: 'Сыртқы қонақ үшін бұл ресурс немесе әрекет ең аз құқық қағидасына сәйкес емес.' };
  }
  if (resource === 'logs') return { allowed: false, failStep: 1, reason: 'Қауіпсіздік журналы тек уәкілетті әкімшілерге арналған.' };
  if (resource === 'finance' && action !== 'read') return { allowed: false, failStep: 3, reason: 'Қаржы есебі үшін қызметкерге тек оқу құқығы беріледі.' };
  return { allowed: true, reason: 'Рөл, ресурс және әрекет ұйымның қолжетімділік саясатына сәйкес келді.' };
}

const $ = s => document.querySelector(s);
const stateEl = $('#engine-state');
const resultEl = $('#engine-result');
const steps = [...document.querySelectorAll('.verify')];
let timers = [];

function setSummary() {
  $('#request-summary').textContent = labels.role[selected.role] + ' → ' + labels.resource[selected.resource] + ' → ' + labels.action[selected.action];
}
function resetEngine() {
  timers.forEach(clearTimeout);
  timers = [];
  $('#check-request').disabled = false;
  stateEl.textContent = 'КҮТУ РЕЖИМІ';
  resultEl.className = 'result';
  resultEl.innerHTML = '<span>◎</span><p>Параметрлерді таңдап, сұрауды жіберіңіз.</p>';
  steps.forEach(s => { s.className = 'verify'; s.querySelector('i').textContent = '○'; });
}

document.querySelectorAll('[data-group]').forEach(group => group.addEventListener('click', e => {
  const btn = e.target.closest('.pick');
  if (!btn) return;
  group.querySelectorAll('.pick').forEach(p => p.classList.remove('on'));
  btn.classList.add('on');
  selected[group.dataset.group] = btn.dataset.value;
  setSummary();
  resetEngine();
}));

$('#check-request').addEventListener('click', () => {
  const btn = $('#check-request');
  btn.disabled = true;
  const res = policy();
  stateEl.textContent = 'ТЕКСЕРУ ЖҮРГІЗІЛУДЕ';
  resultEl.className = 'result checking';
  resultEl.innerHTML = '<span>◌</span><p>Саясат ережелері тексерілуде…</p>';
  steps.forEach(s => { s.className = 'verify'; s.querySelector('i').textContent = '○'; });
  const last = res.allowed ? steps.length - 1 : res.failStep;
  steps.forEach((step, i) => {
    if (i > last) return;
    timers.push(setTimeout(() => {
      const fail = !res.allowed && i === last;
      step.classList.add(fail ? 'failed' : 'passed');
      step.querySelector('i').textContent = fail ? '×' : '✓';
      if (i === last) {
        stateEl.textContent = res.allowed ? 'РҰҚСАТ БЕРІЛДІ' : 'СҰРАУ БЛОКТАЛДЫ';
        resultEl.className = 'result ' + (res.allowed ? 'allowed' : 'denied');
        resultEl.innerHTML = '<span>' + (res.allowed ? '✓' : '×') + '</span><div><b>' +
          (res.allowed ? 'Қолжетімділік берілді' : 'Қолжетімділік берілмеді') + '</b><p>' + res.reason + '</p></div>';
        btn.disabled = false;
      }
    }, 520 * (i + 1)));
  });
});

setSummary();
