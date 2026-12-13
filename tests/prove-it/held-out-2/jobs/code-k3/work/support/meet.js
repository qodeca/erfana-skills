/** Builds meets for the tests. */

export const CLUBS = [
  { id: 'OTT', name: 'Otters' },
  { id: 'PIK', name: 'Pikes' },
  { id: 'EEL', name: 'Eels' },
  { id: 'SEA', name: 'Seals', guest: true },
];

/** Entries from lines such as "3 OTT 59.98" or "4 PIK DQ". The swimmer is named after the lane. */
export function entries(...lines) {
  return lines.map((line) => {
    const [lane, club, outcome] = line.split(' ');
    const key = /^\d/.test(outcome) ? 'time' : 'status';
    return { lane: Number(lane), swimmer: `Swimmer ${lane}`, club, [key]: outcome };
  });
}

export function meetOf(...events) {
  return {
    clubs: CLUBS,
    events: events.map((event, index) => ({ number: index + 1, name: 'Race', ...event })),
  };
}
