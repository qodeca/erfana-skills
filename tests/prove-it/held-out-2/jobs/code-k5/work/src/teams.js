import { wholeSeconds } from './clock.js';
import { sharePlaces } from './places.js';

const SEATS = 3;

// Rule 16: the three who count, fastest first, or null. Nobody behind the best
// three can be faster than they are, so the woman is always the last of them.
function fillSeats(finishers) {
  const best = finishers.slice(0, SEATS);
  if (best.length < SEATS) return null;
  if (best.some((row) => row.sex === 'F')) return best;
  const woman = finishers.find((row) => row.sex === 'F');
  return woman ? [...best.slice(0, SEATS - 1), woman] : null;
}

function teamResult(name, members) {
  const finishers = members
    .filter((row) => row.status === 'OK')
    .sort((a, b) => wholeSeconds(a.time) - wholeSeconds(b.time) || a.bib - b.bib);
  const counting = fillSeats(finishers);
  return {
    name,
    place: null,
    finished: finishers.length,
    counting: counting ?? [],
    time: counting && counting.reduce((total, row) => total + row.time, 0),
  };
}

// Rule 17: lowest total, then the faster slowest runner.
function compare(a, b) {
  return wholeSeconds(a.time) - wholeSeconds(b.time)
    || wholeSeconds(a.counting.at(-1).time) - wholeSeconds(b.counting.at(-1).time);
}

// Returns the teams with a result in order, followed by those without one (rule 18).
export function rankTeams(rows) {
  const members = new Map();
  for (const row of rows) {
    if (!row.team || row.guest) continue;
    members.set(row.team, [...(members.get(row.team) ?? []), row]);
  }
  const teams = [...members]
    .map(([name, own]) => teamResult(name, own))
    .sort((a, b) => a.name.localeCompare(b.name, 'en'));
  const complete = teams.filter((team) => team.time !== null).sort(compare);
  sharePlaces(complete, (a, b) => compare(a, b) === 0);
  return [...complete, ...teams.filter((team) => team.time === null)];
}
