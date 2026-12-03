# Lab 5 — Қорғалған желілік архитектураны жобалау

Read `AGENT_BRIEF.md` first. Methodichka: "№5 зертханалық жұмыс" (pages 11–12) incl. sample traffic-rule table and "Орындау кезіндегі шектеулер". Accent colour: blue (`body[data-lab="5"]`). Next: `lab6.html`.

## Continuity
Network of «Оқу ұйымы» from labs 2–4: assets A04 LMS (web), A05 ДҚБЖ, A06 ДҚ сервері, A07 резервтік көшіру сервері, A08 маршрутизатор/коммутатор, A09 Wi-Fi, A11 жүйе әкімшісі, A12 бұлттық сақтау. Reuse names from `labs/data.js`. Reference the attack scenarios of lab 3 (web server compromise, stolen admin account).

## Requirements to satisfy (check each in NOTES)
1. Describe an initial infrastructure with ≥ 30 workstations, web server, application server, database, file server, admin workstation.
2. Split assets into ≥ 5 security zones (suggest 6: Интернет, DMZ, Пайдаланушылар желісі, Серверлер аймағы, Әкімшілік басқару аймағы, Резервтік көшіру аймағы) with a trust level for each.
3. Place router, L3 switch, firewall, WAF/reverse proxy, VPN gateway, IDS/IPS, log-collection server.
4. For every inter-zone data flow give protocol and port; deny unjustified traffic (default deny).
5. Admin access only via a separate management segment, VPN and MFA.
6. Separate access scenarios for a remote employee and for a contractor.
7. Show primary + backup link, logging points and time-sync source.
8. Analyse resilience against 3 attacks: web server compromise, malware on a user device, admin account takeover.
Rule table sample columns: № · Дереккөз · Мақсат · Қызмет · Әрекет · Журнал · Негіздеме.
The page must show the notice «Оқу сценарийі: нақты желілерді сканерлеуге болмайды».

## Data (create `labs/lab5-data.js`; plus `export_lab5.mjs` → `labs/lab5-data.json` for the report)
`ZONES` (≥6: id, name, trust level 0–4, members), `DEVICES` (router, L3 switch, firewall, WAF/reverse proxy, VPN gateway, IDS/IPS, log server, NTP source…, each with zone and role), `RULES` (≥ 12, default deny at the end; fields: src zone, dst zone/host, service (protocol/port), action allow|deny, log full|none, justification), `ATTACKS` (3 scenarios with path, which boundary stops it, residual risk, detection point), `ACCESS_PATHS` (admin, remote employee, contractor). `evaluate(src, dst, proto, port)` returns the first matching rule (or default deny) — used by both the UI tester and checked by node script (mention in NOTES).

## Page: 12 steps (0…11)
| k | title | scene |
|---|---|---|
| 0 | Қорғалған желі | cover; a calm lattice of nodes |
| 1 | Бастапқы желі | flat network: 30 workstations (InstancedMesh) + servers + admin PC on one plane, all connected to one switch |
| 2 | Көлденең жылжу қаупі | red infection spreads from one workstation across the flat plane to servers |
| 3 | Қауіпсіздік аймақтары | the plane splits into 6 translucent platforms lifted to different heights, zone labels with trust levels |
| 4 | Қорғаныс құрылғылары | router, L3 switch, firewall, WAF/RP, VPN gateway, IDS/IPS, log server appear at boundaries with labels |
| 5 | Әдепкі бойынша тыйым | traffic particles: allowed flows (green) pass gates; unjustified (red) bounce back; a few rule labels |
| 6 | Әкімшілік қолжетімділік | admin path only through VPN + MFA to the management segment (highlighted path) |
| 7 | Қашықтағы қызметкер және мердігер | two remote paths with different restrictions (contractor reaches only a jump host) |
| 8 | Резервтік арна, журнал, уақыт | second uplink, log collector links, NTP source |
| 9 | Шабуыл 1: веб-серверді бұзу | compromise at DMZ web server, spread stopped at DMZ→серверлер gate |
| 10 | Шабуыл 2 және 3 | malware on a user device blocked at user-zone boundary; stolen admin account fails MFA/VPN gate |
| 11 | Желіден саясатқа | summary; `data-to-after` button |
Keep the scene readable: workstations as small instanced boxes, zones as thick translucent plates, devices as distinct simple glyph meshes.

## `.after` blocks
1. Safety notice (`.note`).
2. **Желі сызбасы «бұрын / кейін»** — SVG/HTML diagram built from data with a toggle (бастапқы желі / сегменттелген желі).
3. **Трафик ережесін тексеру** — interactive tester: pick source zone/host, destination, service → verdict (allow/deny/default deny), matched rule row highlighted, log decision; show the pipeline (аймақ → ереже → журнал).
4. **Қауіпсіздік аймақтары** table (zone, trust level, members, controls).
5. **Аймақаралық трафик матрицасы** — ≥12 rule table in methodichka columns, filter by action.
6. **Әкімшілік, қашықтағы қызметкер және мердігер қолжетімділігі** — 3 path cards.
7. **Шабуыл сценарийлері бойынша қорғаныс талдауы** — table + short text for 3 attacks.
8. **Бақылау сұрақтары** (7 answers): 1 сегменттеу қандай тәуекелдерді азайтады; 2 DMZ мақсаты; 3 «әдепкі бойынша тыйым салу» қалай іске асады; 4 IDS және IPS айырмашылығы; 5 әкімшілік трафикті неге бөлек сегментке шығару; 6 Zero Trust-та желілік орналасу неге жеткіліксіз; 7 межелік экран ережелерін қайта қарау және жою процесі.
9. **Қорытынды және ұсынымдар**; `.lab-link` → lab6.html.

## Report
Sections exactly as "Есептің мазмұны" (8 items): 1 атауы мен мақсаты; 2 зерттеу нысаны; 3 бастапқы және жобаланған желі сызбалары (two PNG diagrams via networkx/matplotlib); 4 қауіпсіздік аймақтарының сипаттамасы; 5 аймақаралық трафик матрицасы; 6 шабуыл сценарийлері бойынша қорғаныс талдауы; 7 бақылау сұрақтарына жауаптар; 8 қорытынды және ұсынымдар.
