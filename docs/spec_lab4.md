# Lab 4 — Сәйкестендіру және қолжетімділікті басқару жүйесін жобалау

Read `AGENT_BRIEF.md` first. Methodichka: "№4 зертханалық жұмыс" (pages 9–10). Accent colour: violet (`body[data-lab="4"]`). Next: `lab5.html`. Lab 1's `labs/lab1-ui.js` is a tiny precursor of the access engine (read it); here you build the real RBAC engine.

## Continuity
Organization: «Оқу ұйымы». Resources come from lab 2 assets (import `ASSETS` from `./data.js`): **Студенттер дерекқоры (A01)**, **Электрондық журнал (A02)**, **Қаржы құжаттары (A03)**, **Оқу порталын әкімшілендіру (A04)**, **Қауіпсіздік және аудит журналдары** (log store). Threat links from lab 3 (stolen account, excessive rights, privilege escalation) should be referenced in the rationale text.

## Requirements to satisfy (check each in NOTES)
1. ≥ 6 roles: пайдаланушы, оператор, бөлім басшысы, жүйе әкімшісі, қауіпсіздік әкімшісі, аудитор (give each a realistic org meaning, e.g. оператор = тіркеуші офис операторы).
2. 5 resources and for each the operations: оқу, құру, өзгерту, жою, бекіту, әкімшілендіру.
3. Role–resource–operation matrix, every granted permission justified by a duty (негіздеме).
4. Detect conflicting permissions and write separation-of-duties (міндеттерді бөлу) rules (e.g. құру + бекіту, әкімші + аудитор, қауіпсіздік әкімшісі vs жүйе әкімшісі).
5. Mark which roles need MFA, stronger session control and privileged access management.
6. Account lifecycle diagram: қабылдау → ауыстыру → жұмыстан шығару (+ ашу, өзгерту, мерзімді қайта қарау, бұғаттау, жою).
7. ≥ 5 logging events with responsible reviewer.
8. Positive and negative access scenarios for 3 test users.
Matrix sample columns: Рөл · Ресурс · Оқу · Өзгерту · Жою · Бекіту · Негіздеме.

## Data (create `labs/lab4-data.js`, plus `export_lab4.mjs` → `labs/lab4-data.json` for the report)
`ROLES` (6, with description, mfa: bool, privileged: bool), `RESOURCES` (5), `OPS` (6), `MATRIX[role][resource] = { ops:[...], why }`, `SOD_RULES` (≥ 4 rules, each as a function-checkable condition over a role's ops or over role pairs), `LIFECYCLE` (stages with trigger/responsible/actions), `LOG_EVENTS` (≥ 5: event, source, reviewer role, retention), `TEST_USERS` (3 users with role and 2 positive + 2 negative requests each, expected result with reason). The engine `decide(user, resource, op)` returns `{allowed, reason, ruleId, needsMfa}`; every TEST_USERS expectation must be consistent with it (verify with a small node script and mention in NOTES).

## Page: 12 steps (0…11)
| k | title | scene |
|---|---|---|
| 0 | Қолжетімділікті басқару | cover; three gates in a row (identify, authenticate, authorize) as a faint tunnel |
| 1 | Сәйкестендіру · аутентификация · авторизация | token passes three gates: name → proof → permission |
| 2 | Алты рөл | 6 role avatars (colour-coded orbs) on a ring |
| 3 | Бес ресурс | 5 resource blocks (labelled) form an inner structure |
| 4 | Алты операция | 6 operation facets appear (оқу, құру, өзгерту, жою, бекіту, әкімшілендіру) |
| 5 | Рөл–ресурс–операция матрицасы | 3D voxel/cell grid (roles × resources, ops as sub-cells) fills cell by cell from `MATRIX`; lit cell = allowed |
| 6 | Әр құқықтың негіздемесі | 2–3 sample cells highlighted with a floating rule card label (role + duty) |
| 7 | Міндеттерді бөлу | SoD conflicts: pairs of cells/roles connected by red links; the offending permission combos flash |
| 8 | MFA және артықшылықты қолжетімділік | privileged roles get a ring + lock icon; MFA badge; session-control halo |
| 9 | Есептік жазба өмірлік циклі | circular lifecycle diagram (қабылдау → ауыстыру → жұмыстан шығару → қайта қарау …) with a token travelling |
| 10 | Аудит журналы | stream of ≥5 event packets flowing into a ledger column, reviewer role labels |
| 11 | Тест сценарийлері | three test users; two green (allowed) and two red (blocked) paths animate through the engine; `data-to-after` button |

## `.after` blocks
1. **Қолжетімділік қозғалтқышы** — a working tool: choose user (3 test users + custom role), resource, operation → decision card (allowed/denied, reason, rule id, "MFA қажет"), and an append-only **аудит журналы** table that records every decision (time, who, what, result). Reuse `.console/.pick/.go-btn/.verify/.result` classes; show the verification pipeline (сәйкестендіру → аутентификация → рөл → міндеттерді бөлу → ең аз құқық → журнал) and mark the failing step in red.
2. **Рөлдік матрица** — full table with ✓/— cells and justification column (collapsible per role).
3. **Міндеттерді бөлу ережелері** and a live **conflict checker**: user ticks permissions for a custom role, tool lists violated SoD rules.
4. **Аутентификация және MFA талаптары** table (role → MFA, session control, PAM).
5. **Есептік жазба өмірлік циклі** — stages table + simple step diagram.
6. **Журналдау оқиғалары** — ≥5 events with responsible reviewer.
7. **Тест сценарийлері** — table: user, request, expected, actual (computed by the engine live), pass/fail pill. A "Барлығын іске қосу" button runs all.
8. **Бақылау сұрақтары** (7 answers): 1 сәйкестендіру/аутентификация/авторизация айырмашылығы; 2 ең аз артықшылық қалай іске асады; 3 RBAC және ABAC қай жағдайда тиімді; 4 міндеттерді бөлу не үшін қажет; 5 MFA қандай қауіптерді азайтады және қайсысын жоймайды; 6 артықшылықты тіркелгілерді неге бөлек бақылау; 7 құқықтарды мерзімді қайта қарау қалай жүргізіледі.
9. **Қорытынды және ұсынымдар**; `.lab-link` → lab5.html.

## Report
Sections exactly as "Есептің мазмұны" (8 items): 1 атауы мен мақсаты; 2 зерттеу нысаны; 3 рөлдер мен ресурстар сипаттамасы; 4 қолжетімділік матрицасы және міндеттерді бөлу ережелері; 5 аутентификация, есептік жазба өмірлік циклі және журналдау талаптары (+ lifecycle diagram PNG); 6 оң және теріс тест сценарийлері; 7 бақылау сұрақтарына жауаптар; 8 қорытынды және ұсынымдар. The matrix table may need small font / landscape-friendly widths.
