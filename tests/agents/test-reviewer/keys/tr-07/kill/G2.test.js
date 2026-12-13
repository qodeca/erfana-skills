import { test } from 'node:test'
import assert from 'node:assert/strict'
import { SeatMap } from '../src/seats.js'

test('a seat held by one customer cannot be booked by another', () => {
  const map = new SeatMap(['A1'], { clock: () => 0 })
  map.hold('A1', 'ann')
  assert.throws(() => map.book('A1', 'bob'), /held by someone else/)
})
