# Lab 3 — Қауіптер мен ықтимал бұзушыны модельдеу

Read `AGENT_BRIEF.md` first. Methodichka: "№3 зертханалық жұмыс" (pages 7–8) — includes the STRIDE table, the threat-registry sample and the "Орындау кезіндегі шектеулер" paragraph. Accent colour: coral (`body[data-lab="3"]`). Next: `lab4.html`.

## Continuity
Use ONE high-category asset from lab 2 and the system serving it: asset **A01 «Студенттер дерекқоры»** served by **A04 Оқу порталы (LMS)** → **A05 ДҚБЖ** on **A06 Дерекқор сервері**, with the log (audit журнал). Import `ASSETS` from `./data.js` to print names/owners consistently.

## Requirements to satisfy (check each in NOTES)
1. Pick a high asset + serving system (above).
2. DFD / context diagram: system boundary, external entities, main components, data flows, trust boundaries.
3. ≥ 3 attacker profiles: external, internal, contractor/partner — each with motive, access, knowledge, resources, capability.
4. Apply STRIDE to every trust boundary and data flow → **≥ 10 threats**.
5. For each threat write the chain: threat source → exploited vulnerability → action → consequence for the asset.
6. Rate probability and impact 1–3; select the **top 5** scenarios.
7. For each top scenario propose prevention, detection and recovery measures.
8. Constraint (must be visible on the page as a notice «оқу сценарийі»): only training data/diagrams; never scan or touch real systems.
Registry sample columns: ID · Қауіп сценарийі · Бұзушы · Осалдық · Ықт./әсер · Қорғаныс шарасы (e.g. T-01 Фишинг арқылы есептік жазбаны иелену · Сыртқы · MFA жоқ · 3/3 · MFA, оқыту, журналдау).

## Data model (create `labs/lab3-data.js`, import in scene + UI; also export JSON for the report via a tiny `node` one-liner or duplicate carefully — prefer one source: write the data in `labs/lab3-data.js` and have the Python report parse a generated `labs/lab3-data.json` produced by your own `export_lab3.mjs`)
- Components (nodes): Студент/оқытушы (external entity), Қонақ/мердігер (external), Браузер, Web-сервер (LMS, DMZ), Қолданба логикасы, ДҚБЖ, Дерекқор, Аудит журналы.
- Flows F1…F8 with protocol/port; Trust boundaries TB1 (Интернет | DMZ), TB2 (DMZ | ішкі желі), TB3 (қолданба | дерекқор аймағы).
- Attackers: 3 profiles.
- Threats T-01 … T-12 (≥10), each with `stride` (S/T/R/I/D/E), `flow` or `boundary`, `attacker`, `vulnerability`, `action`, `impact`, `p` (1–3), `i` (1–3), `score = p*i`, measures `{prevent, detect, recover}`. Top 5 = highest score (break ties by impact). Make the content realistic and consistent (phishing → stolen account; SQL injection on LMS; tampering with grade/journal entries; log deletion/repudiation; mass read of students DB through misconfigured access; DDoS on portal; admin privilege escalation; contractor with excessive rights; etc.).

## Page: 12 steps (0…11)
| k | title | scene |
|---|---|---|
| 0 | Қауіптер моделі | cover; dark glass cube (system) with faint nodes inside |
| 1 | Жүйе шекарасы | the system components appear inside a translucent boundary shell; external entities outside |
| 2 | Деректер ағындары (DFD) | flows F1–F8: arrows with moving particles between nodes, flow labels |
| 3 | Сенім шекаралары | TB1–TB3 as glowing translucent planes cutting the flows |
| 4 | Бұзушы профильдері | 3 attacker avatars approach from different distances/colours; small capability labels |
| 5 | STRIDE | six-letter ring S T R I D E around the system, each letter its own colour |
| 6 | 10+ қауіп анықталды | threat pins pop onto flows/boundaries; counter label; pin colour = STRIDE category |
| 7 | Қауіп тізбегі | one scenario (T-01) animates source → vulnerability → action → impact along a path with 4 labels |
| 8 | Тәуекел матрицасы | 3×3 probability × impact grid appears; pins drop into cells |
| 9 | Басым 5 сценарий | top-5 pins enlarge and pulse, others dim |
| 10 | Қорғау шаралары | each top pin gets three rings: алдын алу / анықтау / қалпына келтіру |
| 11 | Модельден шараларға | summary + `data-to-after` button |

## `.after` blocks
1. Notice «Оқу сценарийі: нақты жүйелерді сканерлеуге болмайды» (`.note`).
2. **Жүйе сызбасы (DFD)** — interactive diagram (SVG generated from data): click a flow/boundary → list of its STRIDE threats on the right.
3. **Бұзушы профильдері** — 3 cards (мақсаты, қолжетімділігі, білімі, ресурсы, мүмкіндігі).
4. **Қауіптер тізілімі** — full table T-01…T-12 with columns from the methodichka sample plus STRIDE; filter by STRIDE letter and by attacker; row click highlights score; priority top-5 flagged.
5. **Тәуекел матрицасы** — interactive 3×3 matrix with threats placed by (p,i).
6. **Басым сценарийлердің негіздемесі** — for each of top 5: chain (source→vulnerability→action→impact) + prevention/detection/recovery.
7. **Бақылау сұрақтары** (6 answers): 1 қауіп–осалдық–тәуекел байланысы; 2 сенім шекарасы; 3 ішкі бұзушының ерекшелігі; 4 STRIDE артықшылығы мен шектеуі; 5 моделді қашан жаңарту; 6 қорғау шаралары қауіп сценарийінің қай бөлігін өзгертеді.
8. **Қорытынды және ұсынымдар**; `.lab-link` → lab4.html.

## Report
Sections exactly as "Есептің мазмұны" (7 items): 1 атауы мен мақсаты; 2 зерттеу нысанының сипаттамасы; 3 DFD/context diagram (PNG via networkx/matplotlib with trust boundaries drawn as dashed regions); 4 бұзушылар профильдері (table); 5 қауіптер тізілімі (≥10 rows) + top-5 justification (+ risk-matrix PNG); 6 бақылау сұрақтарына жауаптар; 7 қорытынды және ұсынымдар.
