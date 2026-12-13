import { drawnFinals } from './results.js';
import { LANES } from './seeding.js';

const compare = (a, b) => (a < b ? -1 : Number(a > b));

// The swims of a round that have a time, with the data of the swimmer.
export function timedSwims(meet, eventNumber, round) {
  const swimmers = new Map(meet.swimmers.map((s) => [s.number, s]));
  return (meet.results ?? [])
    .filter((r) => r.event === eventNumber && r.round === round && r.time !== undefined)
    .map((r) => ({ ...swimmers.get(r.swimmer), swimmer: r.swimmer, time: r.time }))
    .filter((s) => !s.exhibition);
}

// Sorts swims and gives them places. Equal swims share a place.
function rank(swims, order, firstPlace = 1) {
  const sorted = swims.toSorted((a, b) => order(a, b) || a.swimmer - b.swimmer);
  const ranked = [];
  sorted.forEach((swim, i) => {
    const shared = i > 0 && order(sorted[i - 1], swim) === 0;
    ranked.push({ ...swim, place: shared ? ranked[i - 1].place : firstPlace + i });
  });
  return ranked;
}

const byTime = (a, b) => compare(a.time, b.time);

// Prelims by time. A swim-off decides between equal times.
export function prelimRanking(meet, eventNumber) {
  const swimOff = new Map(timedSwims(meet, eventNumber, 'swimoff').map((s) => [s.swimmer, s.time]));
  const decided = ({ swimmer }) => swimOff.get(swimmer) ?? Infinity;
  return rank(
    timedSwims(meet, eventNumber, 'prelim'),
    (a, b) => byTime(a, b) || compare(decided(a), decided(b)),
  );
}

// The places of an event, best first.
export function finalRanking(meet, event) {
  const swims = timedSwims(meet, event.number, 'final');
  if (!event.finals) return rank(swims, byTime);
  return drawnFinals(meet, event.number)
    .toSorted((a, b) => compare(a.final, b.final))
    .flatMap(({ final, lanes }) => rank(
      swims.filter((s) => lanes.some((l) => l.swimmer === s.swimmer)),
      byTime,
      final === 'A' ? 1 : LANES.length + 1,
    ));
}
