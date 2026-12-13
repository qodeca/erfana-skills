import { test } from 'node:test'
import assert from 'node:assert/strict'
import { SeatMap } from '../src/seats.js'

test('a hold lapses at exactly ten minutes', () => {
  let now = 0
  const map = new SeatMap(['A1'], { clock: () => now })
  map.hold('A1', 'ann')
  now = 10 * 60_000
  assert.equal(map.stateOf('A1'), 'available')
})
