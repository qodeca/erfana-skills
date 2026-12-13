import { parseCsv } from './csv.js';
import { parseTime } from './time.js';

const COLUMNS = ['event', 'swimmer', 'name', 'club', 'ex', 'time'];

// Adds the entries of a file to the meet and returns how many there were.
export function addEntries(meet, text) {
  const rows = parseCsv(text, COLUMNS);
  for (const row of rows) {
    const refuse = (reason) => { throw new Error(`line ${row.line}: ${reason}`); };
    const event = meet.events.find((e) => String(e.number) === row.event);
    if (!event) refuse(`unknown event ${row.event}`);
    if (!/^[1-9]\d*$/.test(row.swimmer)) refuse(`bad swimmer number ${row.swimmer}`);
    if (!row.name || !row.club) refuse('name or club is missing');
    const time = row.time === 'NT' ? null : parseTime(row.time);
    if (time === undefined) refuse(`bad time ${row.time}`);

    const number = Number(row.swimmer);
    const known = meet.swimmers.find((s) => s.number === number);
    if (known && (known.name !== row.name || known.club !== row.club)) {
      refuse(`number ${number} belongs to ${known.name} (${known.club})`);
    }
    if (meet.entries.some((e) => e.event === event.number && e.swimmer === number)) {
      refuse(`${row.name} is already entered in event ${event.number}`);
    }
    if (!known) {
      meet.swimmers.push({ number, name: row.name, club: row.club, exhibition: row.ex === 'yes' });
    }
    meet.entries.push({ event: event.number, swimmer: number, time });
  }
  return rows.length;
}
