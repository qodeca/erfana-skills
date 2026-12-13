import { existsSync } from 'node:fs';
import { readCsv } from './csv.js';

const KINDS = ['penalty', 'credit', 'dsq', 'category', 'withdraw'];

export function loadDecisions(file) {
  if (!existsSync(file)) return [];
  const earlier = new Set();
  return readCsv(file).map(({ line, nr, bib, kind, value, reason }) => {
    if (!KINDS.includes(kind)) throw new Error(`decisions.csv line ${line}: unknown kind ${kind}`);
    if ((kind === 'penalty' || kind === 'credit') && !/^\d+$/.test(value)) {
      throw new Error(`decisions.csv line ${line}: ${kind} needs whole seconds`);
    }
    if (kind === 'withdraw' && (value === '' || !earlier.has(Number(value)))) {
      throw new Error(`decisions.csv line ${line}: there is no earlier decision ${value}`);
    }
    earlier.add(Number(nr));
    return { nr: Number(nr), bib: Number(bib), kind, value, reason };
  });
}

// The decisions that have not been withdrawn. A withdrawal is always later than
// what it withdraws, so going backwards, each one is settled when we get there.
export function inForce(decisions) {
  const withdrawn = new Set();
  for (const { nr, kind, value } of decisions.toReversed()) {
    if (kind === 'withdraw' && !withdrawn.has(nr)) withdrawn.add(Number(value));
  }
  return decisions.filter((d) => !withdrawn.has(d.nr));
}
