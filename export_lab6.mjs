// №6 жұмыс деректерін есепке арналған JSON файлына шығару.
import { writeFileSync } from 'node:fs';
import { PROCESSES, IMPACT, BIA, BACKUP, SCENARIOS, EXERCISE, PLAN_SECTIONS } from './labs/lab6-data.js';
const out = { PROCESSES, IMPACT, BIA, BACKUP, SCENARIOS, EXERCISE, PLAN_SECTIONS };
writeFileSync(new URL('./labs/lab6-data.json', import.meta.url), JSON.stringify(out, null, 2), 'utf8');
console.log('labs/lab6-data.json:', BIA.length, 'жүйе');
