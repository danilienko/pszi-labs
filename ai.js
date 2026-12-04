// ИИ-көмекші: чат терезесі. Сұрақтар Netlify функциясына (/api/ask) жіберіледі,
// ал ол Claude Haiku-ге хабарласады. API кілті браузерде жоқ.

const NETLIFY = 'https://pszi-labs.netlify.app';
const local = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
const ENDPOINT = (location.hostname.endsWith('.netlify.app') || (local && location.port === '8888'))
  ? '/api/ask'
  : NETLIFY + '/api/ask';

const STORE = 'pszi-ai-chat';
const MAX_TURNS = 16;
const MAX_CHARS = 1500;

// Netlify беттерді .html-сіз ашады (/lab5), GitHub Pages — /lab5.html: екеуін де бір атқа келтіреміз
const last = decodeURIComponent(location.pathname.replace(/\/+$/, '').split('/').pop() || '').toLowerCase();
const KNOWN = ['index', 'lab1', 'lab2', 'lab3', 'lab4', 'lab5', 'lab6', 'reports'];
const base = last.replace(/\.html?$/, '');
const page = (KNOWN.includes(base) ? base : 'index') + '.html'; // қалтаның түбірі (/ немесе /pszi-labs/) — басты бет
const labNo = (page.match(/^lab([1-6])\.html$/) || [])[1];

const CHIPS = labNo
  ? ['Бұл зертхананың мақсаты қандай?', 'Бұл зертхананың негізгі нәтижесі қандай?', 'Бұл зертхананың бақылау сұрақтарына жауап бер']
  : ['Алты зертхана не туралы?', '«Оқу ұйымының» 12 активі қандай?', 'CIA үштігі деген не?'];

let history = load();
let busy = false;

function load() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORE) || '[]');
    return Array.isArray(saved) ? saved.filter(m => m && typeof m.content === 'string') : [];
  } catch { return []; }
}
function save() {
  try { sessionStorage.setItem(STORE, JSON.stringify(history)); } catch { /* жеке терезеде сақталмауы мүмкін */ }
}

const el = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
};

// ---------- Жауапты қауіпсіз көрсету (HTML-ді экрандап, тек қарапайым белгілерді қалдырамыз) ----------
const SAFE_LINK = /^(index\.html|reports\.html|lab[1-6]\.html)(#[\w-]+)?$|^reports\/esep-[1-6]\.docx$/;
const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function inline(text) {
  return esc(text)
    .replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g, (m, label, href) => SAFE_LINK.test(href) ? `<a href="${href}">${label}</a>` : label)
    .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
}
const BULLET = /^\s*(?:[-•*]|\d+[.)])\s+/;
function render(md) {
  const out = [];
  for (const block of md.trim().split(/\n{2,}/)) {
    // Блок ішінде қатар тұрған тізім жолдары <ul>, қалғаны <p> болады
    let para = [], items = [];
    const flushPara = () => { if (para.length) out.push('<p>' + para.map(inline).join('<br>') + '</p>'); para = []; };
    const flushList = () => { if (items.length) out.push('<ul>' + items.map(l => `<li>${inline(l)}</li>`).join('') + '</ul>'); items = []; };
    for (const line of block.split('\n')) {
      if (BULLET.test(line)) { flushPara(); items.push(line.replace(BULLET, '')); }
      else { flushList(); if (line.trim()) para.push(line); }
    }
    flushPara();
    flushList();
  }
  return out.join('');
}

// ---------- Терезе ----------
const fab = el('button', 'ai-fab');
fab.type = 'button';
fab.setAttribute('aria-haspopup', 'dialog');
fab.innerHTML = '<i aria-hidden="true">ИИ</i><span>Көмекші</span>';
fab.setAttribute('aria-label', 'ИИ-көмекшіні ашу');

const panel = el('section', 'ai-panel');
panel.setAttribute('role', 'dialog');
panel.setAttribute('aria-label', 'ИИ-көмекші');
panel.innerHTML = `
  <header class="ai-head">
    <span class="ai-dot" aria-hidden="true"></span>
    <div><b>ИИ-көмекші</b><small>Claude Haiku · алты зертхана есебі бойынша</small></div>
    <button type="button" class="ai-new" title="Сұхбатты тазалау">Жаңа</button>
    <button type="button" class="ai-close" aria-label="Жабу">✕</button>
  </header>
  <div class="ai-log" aria-live="polite"></div>
  <form class="ai-form">
    <textarea rows="1" maxlength="${MAX_CHARS}" placeholder="Сұрағыңызды жазыңыз…" aria-label="Сұрақ"></textarea>
    <button type="submit" aria-label="Жіберу">↑</button>
  </form>
  <p class="ai-note">ИИ қателесуі мүмкін. Маңызды мәліметті есептің өзінен тексеріңіз.</p>`;

document.body.append(fab, panel);
const log = panel.querySelector('.ai-log');
const form = panel.querySelector('.ai-form');
const input = form.querySelector('textarea');
const send = form.querySelector('button');

function scrollDown() { log.scrollTop = log.scrollHeight; }

function hello() {
  const box = el('div', 'ai-hello');
  box.innerHTML = `<b>Сәлем!</b> Мен «Ақпаратты қорғау жүйелерін жобалау» пәнінің алты зертханасы бойынша сұрақтарға жауап беремін: активтер, қауіптер, қолжетімділік, желі, үздіксіздік.`;
  const chips = el('div', 'ai-chips');
  for (const text of CHIPS) {
    const b = el('button', '', text);
    b.type = 'button';
    b.addEventListener('click', () => ask(text));
    chips.append(b);
  }
  box.append(chips);
  log.append(box);
}

function bubble(role, text) {
  const node = el('div', 'ai-msg ' + (role === 'user' ? 'ai-user' : role === 'error' ? 'ai-err' : 'ai-bot'));
  if (role === 'assistant') node.innerHTML = render(text);
  else node.textContent = text;
  log.append(node);
  return node;
}

function redraw() {
  log.textContent = '';
  if (!history.length) hello();
  for (const m of history) bubble(m.role, m.content);
  scrollDown();
}

function open() {
  panel.classList.add('is-open');
  fab.classList.add('is-open');
  fab.setAttribute('aria-expanded', 'true');
  if (!log.childElementCount) redraw();
  setTimeout(() => input.focus(), 50);
}
function close() {
  panel.classList.remove('is-open');
  fab.classList.remove('is-open');
  fab.setAttribute('aria-expanded', 'false');
  fab.focus();
}

fab.addEventListener('click', open);
panel.querySelector('.ai-close').addEventListener('click', close);
panel.querySelector('.ai-new').addEventListener('click', () => {
  if (busy) return;
  history = [];
  save();
  redraw();
  input.focus();
});

// Бет пернетақтамен/скроллмен басқарылады: чат ішіндегі оқиғалар бетке жетпесін
for (const type of ['keydown', 'keyup', 'wheel', 'touchmove']) {
  panel.addEventListener(type, e => e.stopPropagation(), { passive: type === 'wheel' || type === 'touchmove' });
}
panel.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
input.addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); }
  // Шағын өрісте PageUp/PageDown бетті айналдырып, зертхана қадамын ауыстырып жібереді
  if (e.key === 'PageDown' || e.key === 'PageUp') e.preventDefault();
});
input.addEventListener('input', () => {
  input.style.height = 'auto';
  input.style.height = Math.min(input.scrollHeight, 140) + 'px';
});
form.addEventListener('submit', e => { e.preventDefault(); ask(input.value); });

async function ask(raw) {
  const text = raw.trim().slice(0, MAX_CHARS);
  if (!text || busy) return;
  busy = true;
  send.disabled = true;
  input.value = '';
  input.style.height = 'auto';
  if (!history.length) log.textContent = '';

  history.push({ role: 'user', content: text });
  while (history.length > MAX_TURNS - 1) history.splice(0, 2); // ескі сұрақ-жауап жұбын алып тастаймыз
  bubble('user', text);
  const answer = bubble('assistant', '');
  answer.innerHTML = '<span class="ai-typing" aria-label="Жазып жатыр"><span></span><span></span><span></span></span>';
  scrollDown();

  let reply = '';
  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: history, page }),
    });
    if (!res.ok || !res.body) {
      let msg = 'ИИ-ге қосылу мүмкін болмады (' + res.status + ').';
      try { msg = (await res.json()).error || msg; } catch { /* JSON емес */ }
      throw new Error(msg);
    }
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let frame = 0;
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      reply += decoder.decode(value, { stream: true });
      if (!frame) frame = requestAnimationFrame(() => { frame = 0; answer.innerHTML = render(reply); scrollDown(); });
    }
    reply += decoder.decode();
    cancelAnimationFrame(frame);
    if (!reply.trim()) throw new Error('Жауап бос келді. Қайталап көріңіз.');
    if (reply.trim().startsWith('⚠')) throw new Error(reply.trim().replace(/^⚠\s*/, ''));
    answer.innerHTML = render(reply);
    history.push({ role: 'assistant', content: reply });
  } catch (err) {
    answer.remove();
    history.pop(); // сәтсіз сұрақ тарихта қалмасын (рөлдер кезектесуі керек)
    const msg = err instanceof TypeError ? 'Желі қатесі: ИИ серверіне жету мүмкін болмады.' : err.message;
    bubble('error', '⚠ ' + msg);
    input.value = text;
  } finally {
    save();
    busy = false;
    send.disabled = false;
    scrollDown();
    input.focus();
  }
}
