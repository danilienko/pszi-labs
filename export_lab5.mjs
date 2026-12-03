import { writeFileSync } from 'node:fs';
import * as data from './labs/lab5-data.js';

const keys = ['ORGANIZATION', 'INITIAL', 'ZONES', 'DEVICES', 'RULES', 'HOSTS', 'SOURCES', 'SERVICES', 'ACCESS_PATHS', 'ATTACKS'];
const out = Object.fromEntries(keys.map(k => [k, data[k]]));
writeFileSync(new URL('./labs/lab5-data.json', import.meta.url), JSON.stringify(out, null, 2), 'utf8');
console.log('labs/lab5-data.json:', out.ZONES.length, 'аймақ,', out.RULES.length, 'ереже');
