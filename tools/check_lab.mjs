// Лаб беттерін статикалық тексеру:  node tools/check_lab.mjs 2 3 4
import { readFileSync, existsSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = p => readFileSync(new URL(p, root), 'utf8');
const nums = process.argv.slice(2).map(Number).filter(Boolean);
const ref = read('lab1.html');
const importmap = s => (s.match(/<script type="importmap">[\s\S]*?<\/script>/) || [''])[0];
const fonts = s => (s.match(/<link href="https:\/\/fonts\.googleapis[^>]*>/) || [''])[0];

const KZ = 'А-Яа-яЁёӘәҒғҚқҢңӨөҰұҮүҺһІі';
const RU_WORDS = /(^|[^А-Яа-яӘәҒғҚқҢңӨөҰұҮүҺһІіЁё])(для|что|это|как|или|при|если|который|которые|можно|нужно|между|после|перед|также|только)(?![А-Яа-яӘәҒғҚқҢңӨөҰұҮүҺһІіЁё])/giu;

let failed = 0;
for (const n of nums) {
  const issues = [], warns = [];
  const page = `lab${n}.html`;
  if (!existsSync(new URL(page, root))) { console.log(`✘ ${page} жоқ`); failed++; continue; }
  const html = read(page);
  const steps = [...html.matchAll(/<section class="step"([^>]*)>/g)];
  const N = steps.length;
  if (!N) issues.push('қадамдар (.step) жоқ');
  steps.forEach((m, i) => { if (!/data-title="[^"]+"/.test(m[1])) issues.push(`қадам ${i}: data-title жоқ`); });
  if (importmap(html) !== importmap(ref)) issues.push('importmap lab1.html-мен бірдей емес (CSP хеші бұзылады)');
  if (fonts(html) !== fonts(ref)) warns.push('Google Fonts сілтемесі lab1.html-ден өзгеше');
  if (!new RegExp(`<body[^>]*data-lab="${n}"`).test(html)) issues.push(`body data-lab="${n}" жоқ`);
  if (!new RegExp(`<a class="on" href="lab${n}\\.html">`).test(html)) warns.push('пейджерде .on белгісі дұрыс емес');
  if (!/data-to-after/.test(html)) issues.push('data-to-after түймесі жоқ');
  if (!/class="stage-spacer"/.test(html) || !/class="after"/.test(html)) issues.push('.stage-spacer / .after жоқ');
  if (/\son[a-z]+="/.test(html)) issues.push('inline event handler бар');
  const inline = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>/g)].filter(m => !/importmap/.test(m[0]));
  if (inline.length) issues.push('importmap-тан басқа inline <script> бар');
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
  const dup = ids.filter((x, i) => ids.indexOf(x) !== i);
  if (dup.length) issues.push('қайталанған id: ' + [...new Set(dup)].join(', '));

  // Сахна модулі
  const sceneFile = `labs/lab${n}.js`;
  if (!existsSync(new URL(sceneFile, root))) issues.push(sceneFile + ' жоқ');
  else {
    const js = read(sceneFile);
    const ks = [...js.matchAll(/\b(?:into|K)\((\d+)\)/g)].map(m => +m[1]);
    const ft = js.match(/formTimeline\(\s*tl\s*,\s*S\s*,\s*K\s*,\s*D\s*,\s*(\d+)\s*\)/);
    const lp = js.match(/for \(let k = 1; k <= (\d+); k\+\+\) tl\.add\(S, \{ form/);
    if (ft) ks.push(+ft[1] - 1);
    if (lp) ks.push(+lp[1]);
    const maxK = ks.length ? Math.max(...ks) : -1;
    if (maxK !== N - 1) warns.push(`таймлайндағы ең үлкен қадам ${maxK}, ал .step саны ${N} (күтілетіні ${N - 1})`);
    if (/Math\.random\(\)/.test(js.slice(js.indexOf('apply')))) warns.push('apply() ішінде Math.random() болуы мүмкін');
  }

  // UI модулі: қолданылатын id-лар HTML-де бар ма
  const uiFile = `labs/lab${n}-ui.js`;
  if (existsSync(new URL(uiFile, root))) {
    const ui = read(uiFile);
    const used = [...ui.matchAll(/(?:getElementById\(\s*|\$\(\s*|querySelector\(\s*)['"]#([\w-]+)['"]/g)].map(m => m[1]);
    const missing = [...new Set(used)].filter(id => !ids.includes(id) && !ui.includes(`id = '${id}'`) && !ui.includes(`id="${id}"`) && !ui.includes(`id='${id}'`));
    if (missing.length) warns.push('UI-да қолданылған, бірақ HTML-де жоқ id: ' + missing.join(', '));
  }

  // Мәтін сапасы: көрінетін мәтін
  const text = html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ');
  const mixed = new Set();
  for (const tok of text.split(/[^A-Za-z0-9А-Яа-яЁёӘәҒғҚқҢңӨөҰұҮүҺһІі]+/)) {
    if (new RegExp(`[${KZ}]`).test(tok) && /[A-Za-z]/.test(tok)) mixed.add(tok);
  }
  if (mixed.size) warns.push('кирилл + латын араласқан сөздер: ' + [...mixed].slice(0, 12).join(', '));
  const ru = new Set([...text.matchAll(RU_WORDS)].map(m => m[2].toLowerCase()));
  if (ru.size) warns.push('орысша болуы мүмкін сөздер: ' + [...ru].join(', '));
  const ruLetters = new Set(text.match(/[ёъщэ]/gi) || []);
  if (ruLetters.size) warns.push('қазақ тілінде жоқ әріптер: ' + [...ruLetters].join(' '));

  console.log(`${issues.length ? '✘' : '✔'} ${page}: қадам ${N}`);
  issues.forEach(s => console.log('   ✘ ' + s));
  warns.forEach(s => console.log('   ! ' + s));
  failed += issues.length;
}
process.exit(failed ? 1 : 0);
