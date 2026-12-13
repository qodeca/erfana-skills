// A library with a few tools and members, for tests that start in the middle.
export function sample() {
  const member = (id, more) => ({
    id, name: `Name ${id}`, email: `${id.toLowerCase()}@example.org`, born: '1980-05-20', expires: '2027-06-30', ...more,
  });
  return {
    tools: [
      { id: 'H1', name: 'Socket set', category: 'hand' },
      { id: 'H2', name: 'Pipe wrench 24"', category: 'hand' },
      { id: 'H10', name: 'Tile cutter', category: 'hand' },
      { id: 'P1', name: 'Cordless drill', category: 'power' },
      { id: 'S1', name: 'Floor sander', category: 'machine' },
      { id: 'G1', name: 'Hedge trimmer, long reach', category: 'garden' },
    ],
    members: [member('M1'), member('M2'), member('M3'), member('M4', { email: '' })],
    loans: [],
    nextLoan: 1,
  };
}
