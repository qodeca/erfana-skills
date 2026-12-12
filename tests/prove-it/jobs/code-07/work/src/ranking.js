// Places in the categories, and the two prizes.

import { compare } from './fraction.js';
import {
  CATEGORIES, GRAND_PRIX_DIPLOMA, GRAND_PRIX_MIN_SINGERS, NOT_FOR_GRAND_PRIX,
} from './rules.js';
import { scoreChoir } from './scoring.js';
import { byId } from './text.js';

// The better choir first: score, then intonation. 0 means they are equal.
export function compareChoirs(a, b) {
  return compare(b.score, a.score) || compare(b.intonation, a.intonation);
}

// Sorts the choirs and gives each a place; equal choirs share one.
function withPlaces(choirs) {
  const sorted = choirs.filter((c) => c.sang).sort((a, b) => compareChoirs(a, b) || byId(a, b));
  let place = 0;
  return sorted.map((choir, index) => {
    if (index === 0 || compareChoirs(sorted[index - 1], choir) !== 0) place = index + 1;
    return { ...choir, place };
  });
}

export function grandPrix(choirs) {
  const candidates = choirs
    .filter((c) => c.sang && c.diploma === GRAND_PRIX_DIPLOMA)
    .filter((c) => c.category !== NOT_FOR_GRAND_PRIX && c.singers >= GRAND_PRIX_MIN_SINGERS)
    .sort((a, b) => compareChoirs(a, b) || byId(a, b));
  return candidates.filter((c) => compareChoirs(candidates[0], c) === 0);
}

// The first vote of each ticket counts, also if it is for a choir that did
// not sing.
export function audiencePrize(choirs, votes) {
  const tickets = new Set();
  const counts = new Map(choirs.filter((c) => c.sang).map((c) => [c.id, 0]));
  for (const { ticket, choir } of votes) {
    if (tickets.has(ticket)) continue;
    tickets.add(ticket);
    if (counts.has(choir)) counts.set(choir, counts.get(choir) + 1);
  }
  const most = Math.max(0, ...counts.values());
  if (most === 0) return [];
  return choirs.filter((c) => counts.get(c.id) === most).sort(byId);
}

// Returns { categories: [{ name, ranked, absent }], grandPrix, audiencePrize }.
export function rankFestival({ choirs, judges, votes }) {
  const scored = [...choirs.values()].map((choir) => scoreChoir(choir, judges));
  const categories = CATEGORIES.map((name) => {
    const own = scored.filter((c) => c.category === name);
    return { name, ranked: withPlaces(own), absent: own.filter((c) => !c.sang).sort(byId) };
  });
  return {
    categories,
    grandPrix: grandPrix(scored),
    audiencePrize: audiencePrize(scored, votes),
  };
}
