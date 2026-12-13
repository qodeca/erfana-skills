import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { parseDuration, formatDuration } from '../src/duration.js'

describe('parseDuration', () => {
  test('reads single units', () => {
    assert.equal(parseDuration('45s'), 45)
    assert.equal(parseDuration('10m'), 600)
    assert.equal(parseDuration('2h'), 7200)
    assert.equal(parseDuration('3d'), 259200)
    assert.equal(parseDuration('1w'), 604800)
  })

  test('reads combined units, spaces and upper case', () => {
    assert.equal(parseDuration('1h30m'), 5400)
    assert.equal(parseDuration(' 1D 2H 3M 4S '), 93784)
  })

  test('treats a bare number as seconds', () => {
    assert.equal(parseDuration('90'), 90)
  })

  test('accepts decimals and rounds to whole seconds', () => {
    assert.equal(parseDuration('1.5h'), 5400)
    assert.equal(parseDuration('0.01m'), 1)
  })

  test('rejects units in the wrong order', () => {
    assert.throws(() => parseDuration('30m1h'), /out of order/)
  })

  test('rejects text that is not a duration', () => {
    assert.throws(() => parseDuration('10mins'), /invalid duration/)
    assert.throws(() => parseDuration('1hx30m'), /invalid duration/)
    assert.throws(() => parseDuration('h'), /invalid duration/)
  })

  test('rejects empty and non-string input', () => {
    assert.throws(() => parseDuration('   '), /empty/)
    assert.throws(() => parseDuration(30), TypeError)
  })
})

describe('formatDuration', () => {
  test('shows the two largest units by default', () => {
    assert.equal(formatDuration(5400), '1h 30m')
    assert.equal(formatDuration(45), '45s')
    assert.equal(formatDuration(1209600), '2w')
  })

  test('skips empty units', () => {
    assert.equal(formatDuration(3605), '1h 5s')
  })

  test('honours a custom number of units', () => {
    assert.equal(formatDuration(93784, { largest: 4 }), '1d 2h 3m 4s')
    assert.equal(formatDuration(93784, { largest: 1 }), '1d')
  })

  test('rounds fractional seconds', () => {
    assert.equal(formatDuration(59.6), '1m')
  })

  test('formats zero', () => {
    assert.equal(formatDuration(0), '0s')
  })

  test('rejects negative and non-finite input', () => {
    assert.throws(() => formatDuration(-1), RangeError)
    assert.throws(() => formatDuration(Infinity), RangeError)
  })

  test('round-trips through parseDuration', () => {
    for (const text of ['1h 30m', '2d 4h', '1w 1d']) assert.equal(formatDuration(parseDuration(text)), text)
  })
})
