// The score of one choir.

import { compare, fraction } from './fraction.js';
import { didSing, validJudges } from './load.js';
import { DIPLOMAS, DROP_FROM, PARTS } from './rules.js';

// Takes away the highest total and then the lowest of the others. The list is
// in the order of judges.csv, so the first one found is the right one if
// several are equal.
function markDropped(totals) {
  if (totals.length < DROP_FROM) return;
  const highest = Math.max(...totals.map((t) => t.total));
  totals.find((t) => t.total === highest).counts = false;
  const rest = totals.filter((t) => t.counts);
  const lowest = Math.min(...rest.map((t) => t.total));
  rest.find((t) => t.total === lowest).counts = false;
}

const sum = (values) => values.reduce((a, b) => a + b, 0);

export function diplomaFor(score) {
  const found = DIPLOMAS.find(([, limit]) => compare(score, fraction(limit)) >= 0);
  return found ? found[0] : null;
}

// Returns the choir with the totals of the judges, the score, the average for
// intonation and the diploma. For a choir that did not sing, "sang" is false
// and the rest is missing.
export function scoreChoir(choir, judges) {
  if (!didSing(choir)) return { ...choir, sang: false, place: null, diploma: null };

  const totals = validJudges(choir, judges).map((judge) => {
    const parts = choir.scores.get(judge.id);
    return {
      number: judge.number,
      parts,
      total: sum(PARTS.map((part) => parts[part])),
      counts: true,
    };
  });
  markDropped(totals);

  const counting = totals.filter((t) => t.counts);
  const penalty = sum(choir.penalties.map((p) => p.halves));
  const points = sum(counting.map((t) => t.total)) - penalty * counting.length;
  const score = fraction(Math.max(points, 0), 2 * counting.length);
  return {
    ...choir,
    sang: true,
    totals,
    score,
    intonation: fraction(sum(counting.map((t) => t.parts.intonation)), 2 * counting.length),
    diploma: diplomaFor(score),
  };
}
