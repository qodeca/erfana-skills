import { seedHeats } from './seeding.js';
import { formatTime } from './time.js';

// The B final is swum before the A final.
function finalRaces(meet) {
  return (meet.finals ?? [])
    .toSorted((a, b) => b.final.localeCompare(a.final))
    .map(({ event, final, lanes }) => ({ event, title: `Final ${final}`, lanes }));
}

export function heatSheet(meet) {
  const swimmers = new Map(meet.swimmers.map((s) => [s.number, s]));
  const events = new Map(meet.events.map((e) => [e.number, e]));
  const races = Object.groupBy([...seedHeats(meet), ...finalRaces(meet)], (race) => race.event);

  const lines = [meet.name];
  for (const ofEvent of Object.values(races)) {
    const event = events.get(ofEvent[0].event);
    lines.push('', `Event ${event.number}: ${event.name}`);
    for (const { title, lanes } of ofEvent) {
      lines.push(title);
      for (const { lane, swimmer, time } of lanes) {
        const { name, club, exhibition } = swimmers.get(swimmer);
        lines.push(`  ${lane}  ${name} (${club})${exhibition ? ' ex' : ''}  ${time === null ? 'NT' : formatTime(time)}`);
      }
    }
  }
  return lines.join('\n');
}
