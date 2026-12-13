import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { loadRace } from '../src/race.js';
import { computeResults } from '../src/results.js';

const sample = fileURLToPath(new URL('../sample/2025', import.meta.url));

test('the 2025 race: places and status', () => {
  const { lists, others, unknownReads } = computeResults(loadRace(sample));
  assert.deepEqual(lists.F.map((r) => [r.place, r.bib]), [[1, 3], [2, 11], [3, 7], [3, 15], [5, 12]]);
  assert.deepEqual(lists.M.map((r) => [r.place, r.bib]), [[1, 21], [2, 24], [3, 22], [4, 26], [5, 28]]);
  assert.deepEqual(
    others.map((r) => [r.bib, r.status]),
    [[31, 'DSQ'], [33, 'DSQ'], [35, 'DNF'], [40, 'DNS']],
  );
  assert.equal(unknownReads, 1);
});
