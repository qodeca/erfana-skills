import { timedSwims } from './ranking.js';
import { formatTime, parseTime } from './time.js';

const ROUNDS = ['prelim', 'swimoff', 'final'];

// One line for every record that was broken at the meet. `records` maps the
// name of an event to { time, name }.
export function newRecords(meet, records) {
  const lines = [];
  for (const event of meet.events) {
    const swims = ROUNDS.flatMap((round) => timedSwims(meet, event.number, round));
    if (swims.length === 0) continue;
    const best = Math.min(...swims.map((s) => s.time));
    const old = Object.hasOwn(records, event.name) ? records[event.name] : undefined;
    if (old && best >= parseTime(old.time)) continue;

    const holders = new Map(swims.filter((s) => s.time === best).map((s) => [s.swimmer, s]));
    for (const { name, club } of holders.values()) {
      const was = old ? `was ${old.time} ${old.name}` : 'first record';
      lines.push(`${event.name}: ${formatTime(best)} ${name} (${club}), ${was}`);
    }
  }
  return lines.length > 0 ? lines.join('\n') : 'no new records';
}
