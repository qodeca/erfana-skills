import { wholeSeconds } from './clock.js';

const BEST = 3;

// Rule 13. Returns the category prizes of one list; the prizes for places 1 to
// 3 can be read from the list itself. Guests get none.
export function categoryPrizes(list) {
  const best = new Map();
  for (const row of list) {
    if (row.guest || row.place <= BEST) continue;
    const winners = best.get(row.category);
    if (!winners) best.set(row.category, [row]);
    else if (wholeSeconds(winners[0].time) === wholeSeconds(row.time)) winners.push(row);
  }
  return [...best].sort(([a], [b]) => (a < b ? -1 : 1));
}

export function overallPrizes(list) {
  return list.filter((row) => !row.guest && row.place <= BEST);
}
