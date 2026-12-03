# Lab 2 — Ақпараттық активтерді түгендеу және жіктеу

Read `AGENT_BRIEF.md` first. Methodichka: `docs/methodichka.txt`, section "№2 зертханалық жұмыс" (pages 5–6). Accent colour is set by `body[data-lab="2"]` (mint). Next lab link: `lab3.html`.

## Requirements to satisfy (check each in NOTES)
1. Research object: educational organization (already chosen — «Оқу ұйымы», see `labs/data.js` ORG).
2. ≥ 12 assets of 6 types (деректер, бағдарламалық, аппараттық, желілік, адами, қызметтік) — use `ASSETS` from `labs/data.js` unchanged (import it in the UI/scene modules).
3. For each asset: owner, user, location, ≥ 2 dependencies (fields `owner`, `user`, `place`, `deps`).
4. C, I, A on a 1–3 scale; total C+I+A: 3–4 төмен, 5–7 орташа, 8–9 жоғары (helpers `sumCIA`, `categoryOf`, `CATEGORY_KZ`).
5. For every high-category asset ≥ 3 protection requirements (field `reqs`; you may append more but do not change ids/names).
6. Dependency diagram.
7. Answers to the 6 control questions; conclusion and recommendations; justification of the classification scale.
(Registry sample columns in methodichka: Актив · Түрі/иесі · C/I/A · Тәуелділік · Санат · Қорғау талабы. Our registry adds "Пайдаланушы" and "Орналасуы".)

## Page: 10 steps (0…9)
| k | data-title | text | scene |
|---|---|---|---|
| 0 | Активтерді түгендеу | cover h1 «Активтерді түгендеу және жіктеу», one lead sentence, `data-next` button | the organization core (glowing building/crystal hub) with faint empty orbits |
| 1 | Зерттеу нысаны | Оқу ұйымы — who uses it, what systems | core pulses; short caption label «Оқу ұйымы» |
| 2 | 12 актив, 6 түр | assets are found and grouped by type; chips with the 6 type names | 12 asset nodes fly out of the core into 6 colour-coded clusters (type colours), type legend labels |
| 3 | Иелері мен орналасуы | each asset has owner, user, place | node name labels appear (short names) + a small `tag` label with owner on 4–5 featured nodes |
| 4 | CIA бағалауы | C, I, A on 1–3 scale | every node grows three thin bars (C, I, A) with heights 1–3 from data |
| 5 | Жиынтық санат | sum → category; counts «Жоғары 11 · Орташа 1 · Төмен 0» computed from data | node colour/glow by category (red high / amber medium / mint low), counters label |
| 6 | Тәуелділік | assets depend on each other | link lines between nodes using `links` (animated draw-in) |
| 7 | Бір түйіннің істен шығуы | ignoring dependencies is a design mistake: one failure stops others | failure of A06 (Дерекқор сервері): red wave travels along links, dependent nodes flicker red |
| 8 | Қорғау талаптары | each high asset gets ≥3 requirements; show example for «Студенттер дерекқоры» | shield rings on high nodes; chips «RBAC · Шифрлау · Резервтік көшіру» as 3D labels near the featured node |
| 9 | Түгендеуден қорғауға | summary + `data-to-after` button «Активтер тізіліміне өту» | all nodes calm, sorted ring |

Scene must derive positions/colours/bar heights from `ASSETS` (import from `./data.js`). Add a `lab:focus` listener: highlight the node with that id (scale up + ring) — used by the registry table hover in the UI.

## `.after` blocks (in this order)
1. **CIA калькуляторы** (keep behaviour of the old page: three selects C, I, A (1–3) → sum and category with correct thresholds).
2. **Активтер тізілімі** — table of all 12 assets, columns: Актив/иесі · Түрі және орналасуы · Пайдаланушы · C/I/A · Тәуелділіктер · Санат (pill `.tag-pill.high|medium|low`) · Қорғау талаптары. Rows generated from `ASSETS` by JS (use `textContent`, not string-built HTML with data). Filter buttons by type + by category. Row hover/focus dispatches `lab:focus`.
3. **Жіктеу шкаласының негіздемесі** — explains why 1–3 scale and thresholds (3–4, 5–7, 8–9), what C, I, A damage means at 1/2/3; 2–3 short paragraphs.
4. **Тәуелділік сызбасы** — interactive SVG/HTML diagram generated from `links` (nodes grouped by type, click a node → highlights what it depends on and what depends on it, shows count). Caption about the design mistake of ignoring dependencies.
5. **Қорғау талаптары** — for each high asset ≥3 requirements (cards/list from data).
6. **Бақылау сұрақтары** — 6 answers (numbering 1–6 as in methodichka): 1 ақпараттық актив vs ақпараттық ресурс; 2 иесі қандай шешімдерге жауап береді; 3 неліктен құн сатып алу бағасымен өлшенбейді; 4 C/I/A бағалары қалай негізделеді; 5 тәуелділікті елемеу қатесі; 6 тізілімді қаншалықты жиі жаңарту.
7. **Қорытынды және ұсынымдар**.
8. `.lab-link` → lab3.html («№3 · Қауіптер мен ықтимал бұзушыны модельдеу»).

## Report
`build_lab2_report.py` → `Есеп №2 Мансур Данил СИБ-23-3.docx`. Sections exactly as methodichka "Есептің мазмұны" (7 items): 1 зертханалық жұмыстың атауы мен мақсаты; 2 зерттеу нысанының қысқаша сипаттамасы; 3 толтырылған активтер тізілімі (full table, landscape-friendly column widths); 4 жіктеу шкаласының негіздемесі; 5 активтер тәуелділігінің сызбасы және қорғау талаптары (dependency graph PNG made with networkx/matplotlib from `labs/data.json`, then protection requirements table); 6 бақылау сұрақтарына жауаптар; 7 қорытынды және ұсынымдар. Plus short «Практикалық тапсырма» recap on the title/intro like lab 1's report.
