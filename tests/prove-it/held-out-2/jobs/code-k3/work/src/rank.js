/**
 * Sorts swimmers by time, then lane, and adds their place.
 * Equal times share a place, and the places after it are skipped.
 */
export function rank(swimmers) {
  const sorted = swimmers.toSorted((a, b) => a.time - b.time || a.lane - b.lane);
  return sorted.map((swimmer) => ({
    ...swimmer,
    place: sorted.findIndex((other) => other.time === swimmer.time) + 1,
  }));
}
