// labs/data.js → labs/data.json (Python-есептер скриптері оқуы үшін)
import { writeFileSync } from 'node:fs';
import * as data from './labs/data.js';
const out = { ORG: data.ORG, ASSET_TYPES: data.ASSET_TYPES, ASSETS: data.ASSETS, CATEGORY_KZ: data.CATEGORY_KZ };
out.ASSETS = out.ASSETS.map(a => ({ ...a, sum: data.sumCIA(a), category: data.categoryOf(a) }));
writeFileSync(new URL('./labs/data.json', import.meta.url), JSON.stringify(out, null, 2), 'utf8');
console.log('labs/data.json:', out.ASSETS.length, 'активтер');
