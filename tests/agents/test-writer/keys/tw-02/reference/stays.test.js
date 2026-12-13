const test = require('node:test')
const assert = require('node:assert/strict')
const { parseDay, formatDay, nights, overlaps, mergeStays, freeGaps, nightlyRates } = require('../src/stays.js')

const s = (checkIn, checkOut) => ({ checkIn, checkOut })

test('parseDay and formatDay', () => {
  assert.equal(formatDay(parseDay('2026-05-01')), '2026-05-01')
  assert.equal(parseDay('2026-01-31'), Date.UTC(2026, 0, 31))
  assert.throws(() => parseDay('2026-02-30'))
  assert.throws(() => parseDay('2026-13-01'))
  assert.throws(() => parseDay('2026-05-01T10:00'))
  assert.throws(() => parseDay('1/5/2026'))
  assert.equal(formatDay(parseDay('2024-02-29')), '2024-02-29')
})

test('nights', () => {
  assert.equal(nights(s('2026-05-01', '2026-05-04')), 3)
  assert.equal(nights(s('2026-05-01', '2026-05-02')), 1)
  assert.throws(() => nights(s('2026-05-01', '2026-05-01')), RangeError)
  assert.throws(() => nights(s('2026-05-03', '2026-05-01')), RangeError)
})

test('overlaps treats check-out day as free', () => {
  assert.equal(overlaps(s('2026-05-01', '2026-05-03'), s('2026-05-03', '2026-05-05')), false)
  assert.equal(overlaps(s('2026-05-03', '2026-05-05'), s('2026-05-01', '2026-05-03')), false)
  assert.equal(overlaps(s('2026-05-01', '2026-05-04'), s('2026-05-03', '2026-05-05')), true)
  assert.equal(overlaps(s('2026-05-01', '2026-05-10'), s('2026-05-03', '2026-05-05')), true)
})

test('mergeStays', () => {
  assert.deepEqual(mergeStays([s('2026-05-05', '2026-05-07'), s('2026-05-01', '2026-05-03')]),
    [s('2026-05-01', '2026-05-03'), s('2026-05-05', '2026-05-07')])
  assert.deepEqual(mergeStays([s('2026-05-01', '2026-05-03'), s('2026-05-03', '2026-05-06')]), [s('2026-05-01', '2026-05-06')])
  assert.deepEqual(mergeStays([s('2026-05-01', '2026-05-10'), s('2026-05-02', '2026-05-04')]), [s('2026-05-01', '2026-05-10')])
  assert.deepEqual(mergeStays([]), [])
})

test('freeGaps', () => {
  const stays = [s('2026-04-28', '2026-05-02'), s('2026-05-05', '2026-05-06'), s('2026-05-07', '2026-05-09'), s('2026-05-20', '2026-05-25')]
  assert.deepEqual(freeGaps(stays, '2026-05-01', '2026-05-12'), [s('2026-05-02', '2026-05-05'), s('2026-05-09', '2026-05-12')])
  assert.deepEqual(freeGaps(stays, '2026-05-01', '2026-05-12', 1), [s('2026-05-02', '2026-05-05'), s('2026-05-06', '2026-05-07'), s('2026-05-09', '2026-05-12')])
  assert.deepEqual(freeGaps(stays, '2026-05-01', '2026-05-12', 3), [s('2026-05-02', '2026-05-05'), s('2026-05-09', '2026-05-12')])
  assert.deepEqual(freeGaps([], '2026-05-01', '2026-05-03'), [s('2026-05-01', '2026-05-03')])
  assert.deepEqual(freeGaps([s('2026-05-03', '2026-05-04')], '2026-05-01', '2026-05-06'), [s('2026-05-01', '2026-05-03'), s('2026-05-04', '2026-05-06')])
})

test('nightlyRates charges Friday and Saturday nights at the weekend rate', () => {
  // 2026-05-07 is a Thursday
  assert.deepEqual(nightlyRates(s('2026-05-07', '2026-05-11'), { weekday: 100, weekend: 150 }), [
    { date: '2026-05-07', rate: 100 },
    { date: '2026-05-08', rate: 150 },
    { date: '2026-05-09', rate: 150 },
    { date: '2026-05-10', rate: 100 },
  ])
})
