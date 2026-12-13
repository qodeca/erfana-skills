export const LANES = [4, 5, 3, 6, 2, 7, 1, 8];

// Gives lanes to swims that are sorted from best to slowest.
export function giveLanes(swims) {
  return swims
    .map(({ swimmer, time }, i) => ({ lane: LANES[i], swimmer, time }))
    .sort((a, b) => a.lane - b.lane);
}

function bySpeed(a, b) {
  if (a.time === b.time) return 0;
  if (a.time === null) return 1;
  if (b.time === null) return -1;
  return a.time - b.time;
}

// All heats of the meet in the order in which they are swum.
export function seedHeats(meet) {
  return meet.events.flatMap((event) => {
    const entries = meet.entries.filter((e) => e.event === event.number).sort(bySpeed);
    const count = Math.ceil(entries.length / LANES.length);
    return Array.from({ length: count }, (_, i) => {
      const fromTop = (count - 1 - i) * LANES.length;
      return {
        event: event.number,
        title: `Heat ${i + 1} of ${count}`,
        lanes: giveLanes(entries.slice(fromTop, fromTop + LANES.length)),
      };
    });
  });
}
