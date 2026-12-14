import { describe, it, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { SeatMap } from '../src/seats.js'

const MIN = 60_000

describe('SeatMap', () => {
  let now
  let map
  beforeEach(() => {
    now = 1_000_000
    map = new SeatMap(['A1', 'A2', 'A3'], { clock: () => now })
  })

  it('starts with every seat available', () => {
    assert.deepEqual(map.available(), ['A1', 'A2', 'A3'])
  })

  it('hold then book', () => {
    map.hold('A1', 'ann')
    assert.equal(map.stateOf('A1'), 'held')
    assert.equal(map.holderOf('A1'), 'ann')
    map.book('A1', 'ann')
    assert.equal(map.stateOf('A1'), 'booked')
    assert.deepEqual(map.available(), ['A2', 'A3'])
  })

  it('a seat cannot be booked without a hold', () => {
    assert.throws(() => map.book('A2', 'ann'), /cannot go from available to booked/)
  })

  it('a held seat cannot be held again', () => {
    map.hold('A1', 'ann')
    assert.throws(() => map.hold('A1', 'bob'), /cannot go from held to held/)
  })

  it('the holder can release a seat', () => {
    map.hold('A1', 'ann')
    map.release('A1', 'ann')
    assert.equal(map.stateOf('A1'), 'available')
    assert.equal(map.holderOf('A1'), null)
  })

  it('only the holder can release', () => {
    map.hold('A1', 'ann')
    assert.throws(() => map.release('A1', 'bob'), /only the holder/)
    assert.equal(map.stateOf('A1'), 'held')
  })

  it('a booked seat can be cancelled, and then nothing else', () => {
    map.hold('A3', 'ann')
    map.book('A3', 'ann')
    assert.throws(() => map.release('A3', 'ann'), /cannot go from booked to available/)
    map.cancel('A3')
    assert.equal(map.stateOf('A3'), 'cancelled')
    assert.throws(() => map.hold('A3', 'bob'), /cannot go from cancelled to held/)
    assert.deepEqual(map.available(), ['A1', 'A2'])
  })

  it('a held seat cannot be cancelled', () => {
    map.hold('A2', 'ann')
    assert.throws(() => map.cancel('A2'), /cannot go from held to cancelled/)
  })

  it('a hold lapses after the hold time', () => {
    map.hold('A1', 'ann')
    now += 9 * MIN
    assert.equal(map.stateOf('A1'), 'held')
    now += 2 * MIN
    assert.equal(map.stateOf('A1'), 'available')
    assert.equal(map.holderOf('A1'), null)
    map.hold('A1', 'bob')
    assert.equal(map.holderOf('A1'), 'bob')
  })

  it('a lapsed hold cannot be booked', () => {
    map.hold('A1', 'ann')
    now += 30 * MIN
    assert.throws(() => map.book('A1', 'ann'), /cannot go from available to booked/)
  })

  it('the hold time can be configured', () => {
    const short = new SeatMap(['B1'], { clock: () => now, holdMinutes: 2 })
    short.hold('B1', 'ann')
    now += 3 * MIN
    assert.equal(short.stateOf('B1'), 'available')
  })

  it('unknown seats are rejected', () => {
    assert.throws(() => map.hold('Z9', 'ann'), /no such seat: Z9/)
  })
})
