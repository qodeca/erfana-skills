import { clubPoints } from './points.js';
import { finalRanking } from './ranking.js';
import { formatTime } from './time.js';

// Swims of the deciding round that get no place, by swimmer number.
function withoutPlace(meet, event, ranking) {
  const placed = new Set(ranking.map((s) => s.swimmer));
  return (meet.results ?? [])
    .filter((r) => r.event === event.number && r.round === 'final' && !placed.has(r.swimmer))
    .sort((a, b) => a.swimmer - b.swimmer);
}

export function report(meet) {
  const swimmers = new Map(meet.swimmers.map((s) => [s.number, s]));
  const line = (place, number, result) => {
    const { name, club } = swimmers.get(number);
    return `  ${place}  ${name} (${club})  ${result}`;
  };

  const lines = [meet.name];
  for (const event of meet.events) {
    const ranking = finalRanking(meet, event);
    const others = withoutPlace(meet, event, ranking);
    lines.push('', `Event ${event.number}: ${event.name}`);
    if (ranking.length + others.length === 0) lines.push('  no results yet');
    for (const { place, swimmer, time } of ranking) lines.push(line(place, swimmer, formatTime(time)));
    for (const { swimmer, time, status } of others) {
      lines.push(line('-', swimmer, status ?? `${formatTime(time)} EX`));
    }
  }

  lines.push('', 'Points');
  for (const { club, points } of clubPoints(meet)) lines.push(`  ${club}  ${points}`);
  return lines.join('\n');
}
