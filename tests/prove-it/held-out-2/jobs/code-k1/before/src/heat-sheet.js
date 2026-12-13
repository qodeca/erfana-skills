import { seedHeats } from './seeding.js';
import { formatTime } from './time.js';

export function heatSheet(meet) {
  const swimmers = new Map(meet.swimmers.map((s) => [s.number, s]));
  const lines = [meet.name];
  let current;
  for (const heat of seedHeats(meet)) {
    if (heat.event !== current) {
      const event = meet.events.find((e) => e.number === heat.event);
      lines.push('', `Event ${event.number}: ${event.name}`);
      current = heat.event;
    }
    lines.push(heat.title);
    for (const { lane, swimmer, time } of heat.lanes) {
      const { name, club, exhibition } = swimmers.get(swimmer);
      lines.push(`  ${lane}  ${name} (${club})${exhibition ? ' ex' : ''}  ${time === null ? 'NT' : formatTime(time)}`);
    }
  }
  return lines.join('\n');
}
