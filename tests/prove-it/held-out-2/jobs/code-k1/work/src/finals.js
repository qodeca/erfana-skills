import { prelimRanking } from './ranking.js';
import { drawnFinals } from './results.js';
import { LANES, giveLanes } from './seeding.js';

const SIZE = LANES.length;

function eventWithOpenFinals(meet, number) {
  const event = meet.events.find((e) => String(e.number) === number);
  if (!event) throw new Error(`unknown event ${number}`);
  if (!event.finals) throw new Error(`event ${number} has no finals`);
  if (drawnFinals(meet, event.number).length > 0) throw new Error(`the finals of event ${number} are drawn`);
  return event;
}

export function scratch(meet, eventNumber, swimmerNumber) {
  const event = eventWithOpenFinals(meet, eventNumber);
  const entry = meet.entries.find((e) => e.event === event.number && String(e.swimmer) === swimmerNumber);
  if (!entry) throw new Error(`swimmer ${swimmerNumber} is not entered in event ${eventNumber}`);
  if (isScratched(meet, event, entry.swimmer)) throw new Error(`swimmer ${swimmerNumber} is already scratched`);
  meet.scratches = [...(meet.scratches ?? []), { event: event.number, swimmer: entry.swimmer }];
}

function isScratched(meet, event, swimmer) {
  return (meet.scratches ?? []).some((s) => s.event === event.number && s.swimmer === swimmer);
}

// The swimmers who share a place that reaches over the line.
function tiedOver(swims, line) {
  const last = swims.findLast((s) => s.place <= line);
  const tied = swims.filter((s) => s.place === last?.place);
  return tied.length > 0 && last.place + tied.length - 1 > line ? tied : [];
}

// Draws the A and the B final and returns them.
export function drawFinals(meet, eventNumber) {
  const event = eventWithOpenFinals(meet, eventNumber);
  const swum = new Set((meet.results ?? [])
    .filter((r) => r.event === event.number && r.round === 'prelim')
    .map((r) => r.swimmer));
  const missing = meet.entries.filter((e) => e.event === event.number && !swum.has(e.swimmer));
  if (missing.length > 0) {
    throw new Error(`no prelim result for swimmer ${missing.map((e) => e.swimmer).join(', ')}`);
  }

  const swims = prelimRanking(meet, event.number).filter((s) => !isScratched(meet, event, s.swimmer));
  if (swims.length === 0) throw new Error(`nobody can swim a final of event ${eventNumber}`);
  for (const line of [SIZE, 2 * SIZE]) {
    const tied = tiedOver(swims, line);
    if (tied.length > 0) {
      throw new Error(`swim-off needed: ${tied.map((s) => `${s.name} (${s.swimmer})`).join(', ')}`);
    }
  }

  const drawn = ['A', 'B']
    .map((final, i) => ({
      event: event.number,
      final,
      lanes: giveLanes(swims.slice(i * SIZE, (i + 1) * SIZE)),
    }))
    .filter((f) => f.lanes.length > 0);
  meet.finals = [...(meet.finals ?? []), ...drawn];
  return drawn;
}
