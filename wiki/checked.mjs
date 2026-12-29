// De eigen teksten van de wiki zijn nagelezen en kloppen met de game: onthoud waar ze bij hoorden (checked.json, zie facts.ts).
//   npm run wiki:checked
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { changes, facts } from './facts.ts';

const FILE = 'wiki/checked.json', now = facts();
const before = existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : {}, different = changes(before, now);
writeFileSync(FILE, JSON.stringify(now, null, 1) + '\n');
console.log(different.length ? `Nu nagelezen (${different.length}):\n${different.map(d => `  ${d}`).join('\n')}` : 'Er was niks veranderd.');
process.exit(0);
