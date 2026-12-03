# Lab 6 — АКТ үздіксіздігін және апаттан кейін қалпына келтіруді жобалау

Read `AGENT_BRIEF.md` first. Methodichka: "№6 зертханалық жұмыс" (pages 13–14) incl. BIA sample table and "Қалпына келтіру жоспарының міндетті бөлімдері". Accent colour: amber (`body[data-lab="6"]`). Next link: `index.html` (text «Басты бетке оралу»), plus a short "Біртұтас жоба" recap block at the end of `.after` listing how labs 1–6 connect (one line each).

## Continuity
Processes and systems of «Оқу ұйымы» (lab 2 assets): **Оқу порталы (A04 LMS)** ← A05 ДҚБЖ, A06 ДҚ сервері, A08 желі, DNS; **Студенттерді тіркеу және журнал (A01, A02)**; **Бухгалтерия және төлемдер (A03, A12)**. Backup server A07, network from lab 5 (backup zone), ransomware threat from lab 3. Reuse names/ids from `labs/data.js`.

## Requirements to satisfy (check each in NOTES)
1. Three important business processes and the information systems that support them.
2. For each process: impact of downtime of 2 h, 8 h, 24 h, 72 h — operational, financial, legal, reputational (scores or short text + illustrative numbers labelled «мысал»).
3. For each system set MTPD, RTO, RPO and explain their consistency (RPO ≤ backup interval, RTO ≤ MTPD, etc.).
4. Backup: frequency, retention, type (толық/инкременттік/дифференциалдық), location, encryption, responsible person.
5. 3-2-1 scheme with one copy logically or physically isolated from the primary environment.
6. Action plans for 5 scenarios: электр қуатының үзілуі, сервер істен шығуы, желінің қолжетімсіздігі, ransomware, деректердің қате жойылуы.
7. Recovery steps with responsible roles, dependencies and verification criteria.
8. Tabletop exercise scenario and the metrics it measures.
Recovery plan must contain the 6 mandatory parts from the methodichka (іске қосу критерийлері және шешім қабылдайтын тұлға; байланыс тізімі және балама арналар; қалпына келтіру басымдық реті; көшірмені таңдау және тұтастығын тексеру; қабылдау критерийлері; қалыпты жұмысқа қайту, құжаттау, жоспарды жаңарту).
BIA sample columns: Процесс/жүйе · Салдар · MTPD · RTO · RPO · Тәуелділік · Стратегия.

## Data (create `labs/lab6-data.js`; `export_lab6.mjs` → `labs/lab6-data.json` for the report)
`PROCESSES` (3, with systems), `IMPACT` (process × {2,8,24,72} h × {operational, financial, legal, reputational} on a 0–3 scale + illustrative cost), `BIA` (per system: mtpd, rto, rpo in hours, dependencies, strategy), `BACKUP` (per data set: frequency, retention, type, location, encryption, owner), `SCENARIOS` (5; each with trigger, detection, ordered recovery steps with role/dependency/check, expected RTO, RPO result), `EXERCISE` (tabletop scenario, injects, measured metrics with targets), `PLAN_SECTIONS` (6 mandatory parts, filled). Provide helpers `checkRtoRpo({backupIntervalH, restoreH, mtpdH})` → `{rpoOk, rtoOk, notes[]}`; verify with a node script and mention in NOTES.

## Page: 12 steps (0…11)
| k | title | scene |
|---|---|---|
| 0 | Үздіксіздік | cover; a steady pulse line / heartbeat ring |
| 1 | Үш маңызды процесс | 3 pillars (процесс) with supporting system blocks beneath, dependency links |
| 2 | Тоқтап қалу салдары | outage of 2 / 8 / 24 / 72 h: four bars per pillar rise (operational, financial, legal, reputational) as a time slider advances |
| 3 | MTPD, RTO, RPO | timeline axis: incident point, RPO window behind it (data loss), RTO span ahead, MTPD limit marker |
| 4 | RTO мен RPO негіздемесі | the three markers re-fit per system; consistency check ticks |
| 5 | Резервтік көшіру 3-2-1 | vault: 3 copies, 2 media types, 1 isolated copy (air gap gap/lock) |
| 6 | Көшірмені қорғау | encryption lock, isolation, integrity check/restore-test animation |
| 7 | Сценарий 1–2 | electric power loss (UPS → generator) and server failure (failover to backup VM) animated as short flows |
| 8 | Сценарий 3–4 | network loss (backup link) and ransomware (infection → isolate → clean restore point) |
| 9 | Сценарий 5 және қалпына келтіру реті | accidental deletion restore + priority order of systems lighting up in sequence |
| 10 | Үстелдік жаттығу | exercise timeline with injects and measured metrics (time to detect, decide, restore) |
| 11 | Жоспардан қабылдауға | summary; `data-to-after` button |

## `.after` blocks
1. **RTO/RPO калькуляторы** — inputs: backup interval, restore duration, MTPD (selects/sliders) → pass/fail for RPO and RTO with explanations and a small bar visual.
2. **Бизнеске әсерді талдау (BIA)** — impact table by outage duration (switch 2/8/24/72 h) and the BIA table in methodichka columns.
3. **Резервтік көшіру және 3-2-1** — backup table + 3-2-1 visual (HTML).
4. **Сценарийлер бойынша әрекет жоспары** — 5 scenario cards/tabs; each lists steps with role, dependency, verification criteria; "қадамдарды ойнату" button highlights steps sequentially.
5. **Қалпына келтіру жоспарының міндетті бөлімдері** — the 6 parts.
6. **Үстелдік оқу-жаттығу хаттамасы және қабылдау критерийлері**.
7. **Бақылау сұрақтары** (7 answers): 1 бизнес үздіксіздігі мен апаттан кейін қалпына келтіру айырмашылығы; 2 RTO, RPO, MTPD байланысы; 3 көшірме неге негізгі жүйемен бір ортада ғана сақталмауы тиіс; 4 толық/инкременттік/дифференциалдық айырмашылығы; 5 ransomware кезінде сенімді қалпына келтіру нүктесін таңдау; 6 жоспарды қандай жиілікпен және қалай сынау керек; 7 қалпына келтірілген жүйені пайдалануға беру алдында нені тексеру.
8. **Қорытынды және ұсынымдар**.
9. **Біртұтас жоба** recap (labs 1–6, one line each, links to lab1…lab5.html) and `.lab-link` → index.html.

## Report
Sections exactly as "Есептің мазмұны" (8 items): 1 атауы мен мақсаты; 2 зерттеу нысаны; 3 BIA кестесі; 4 RTO/RPO негіздемесі және резервтік көшіру сызбасы (3-2-1 PNG); 5 ≥5 үзілу сценарийіне арналған әрекет жоспары; 6 оқу-жаттығу хаттамасы мен қабылдау критерийлері; 7 бақылау сұрақтарына жауаптар; 8 қорытынды және ұсынымдар. Include the six mandatory recovery-plan sections inside item 5 or as an appendix.
