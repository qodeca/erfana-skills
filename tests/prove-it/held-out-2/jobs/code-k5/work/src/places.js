import { SECOND, wholeSeconds } from './clock.js';

// Rule 10: gives places to rows that are already in order. Rows for which
// `same` is true share a place, and the next one is left out.
export function sharePlaces(rows, same, field = 'place') {
  rows.forEach((row, i) => {
    const before = rows[i - 1];
    row[field] = before && same(before, row) ? before[field] : i + 1;
  });
}

const sameTime = (a, b) => wholeSeconds(a.time) === wholeSeconds(b.time);

// Rules 10 to 12 and 15: puts the finishers of one list in order and fills in
// place, category place and gap. Guests keep null in all three.
export function rankList(finishers) {
  const list = [...finishers].sort(
    (a, b) => wholeSeconds(a.time) - wholeSeconds(b.time) || a.bib - b.bib,
  );
  const ranked = list.filter((row) => !row.guest);
  sharePlaces(ranked, sameTime);
  for (const row of ranked) {
    row.gap = (wholeSeconds(row.time) - wholeSeconds(ranked[0].time)) * SECOND;
  }
  for (const category of new Set(ranked.map((row) => row.category))) {
    sharePlaces(ranked.filter((row) => row.category === category), sameTime, 'categoryPlace');
  }
  return list;
}
