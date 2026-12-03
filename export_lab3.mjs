// №3 жұмыс деректерін Word есебі үшін JSON пішіміне шығару.
import { writeFileSync } from 'node:fs';
import { ASSET, SYSTEM, STRIDE, NODES, FLOWS, BOUNDARIES, ATTACKERS, THREATS, TOP_FIVE, QA } from './labs/lab3-data.js';

const out = { asset: ASSET, system: SYSTEM, stride: STRIDE, nodes: NODES, flows: FLOWS,
  boundaries: BOUNDARIES, attackers: ATTACKERS, threats: THREATS,
  topFive: TOP_FIVE.map(t => t.id), qa: QA };
writeFileSync(new URL('./labs/lab3-data.json', import.meta.url), JSON.stringify(out, null, 2), 'utf8');
console.log('№3 жұмыс: 12 қауіп пен 5 басым сценарий шығарылды.');
