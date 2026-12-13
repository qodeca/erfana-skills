// node src/cli.js check FOLDER

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseCsv } from './csv.js';

const [command, folder] = process.argv.slice(2);
if (command !== 'check' || !folder) {
  console.error('usage: node src/cli.js check FOLDER');
  process.exit(1);
}
const [, ...choirs] = parseCsv(readFileSync(join(folder, 'choirs.csv'), 'utf8'));
console.log(`${choirs.length} choirs`);
