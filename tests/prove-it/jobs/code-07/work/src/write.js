// Writes FOLDER/out and replaces everything that was in it.

import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { resultsCsv } from './results-csv.js';
import { resultsHtml } from './results-html.js';
import { sheet } from './sheet.js';

// Returns the number of sheets.
export function writeResults(folder, results) {
  const out = join(folder, 'out');
  rmSync(out, { recursive: true, force: true });
  mkdirSync(join(out, 'sheets'), { recursive: true });
  writeFileSync(join(out, 'results.csv'), resultsCsv(results));
  writeFileSync(join(out, 'results.html'), resultsHtml(results));
  const choirs = results.categories.flatMap((c) => c.ranked);
  for (const choir of choirs) {
    writeFileSync(join(out, 'sheets', `${choir.id}.txt`), sheet(choir));
  }
  return choirs.length;
}
