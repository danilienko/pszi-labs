import { writeFileSync } from 'node:fs';
import { ROLES, RESOURCES, OPS, MATRIX, SOD_RULES, LIFECYCLE, LOG_EVENTS, TEST_USERS } from './labs/lab4-data.js';
writeFileSync(new URL('./labs/lab4-data.json', import.meta.url), JSON.stringify({ ROLES, RESOURCES, OPS, MATRIX, SOD_RULES, LIFECYCLE, LOG_EVENTS, TEST_USERS }, null, 2) + '\n', 'utf8');
