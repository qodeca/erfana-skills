import { existsSync } from 'node:fs';
import { readCsv } from './csv.js';

const KINDS = ['penalty', 'credit', 'dsq', 'category'];

export function loadDecisions(file) {
  if (!existsSync(file)) return [];
  return readCsv(file).map(({ line, nr, bib, kind, value, reason }) => {
    if (!KINDS.includes(kind)) throw new Error(`decisions.csv line ${line}: unknown kind ${kind}`);
    if ((kind === 'penalty' || kind === 'credit') && !/^\d+$/.test(value)) {
      throw new Error(`decisions.csv line ${line}: ${kind} needs whole seconds`);
    }
    return { nr: Number(nr), bib: Number(bib), kind, value, reason };
  });
}
