const test = require('node:test')
const assert = require('node:assert/strict')
const { mergeBusy, freeSlots } = require('./src/calendar')

test('mergeBusy sorts and merges overlaps', () => {
  assert.deepEqual(mergeBusy([[300, 400], [100, 200], [150, 250]]), [[100, 250], [300, 400]])
  assert.deepEqual(mergeBusy([[10, 100], [20, 30], [40, 50]]), [[10, 100]])
  assert.deepEqual(mergeBusy([]), [])
})

test('touching intervals merge, gaps of one minute do not', () => {
  assert.deepEqual(mergeBusy([[50, 60], [10, 50]]), [[10, 60]])
  assert.deepEqual(mergeBusy([[10, 49], [50, 60]]), [[10, 49], [50, 60]])
})

test('zero-length dropped, reversed throws', () => {
  assert.deepEqual(mergeBusy([[5, 5], [7, 9], [9, 9]]), [[7, 9]])
  assert.deepEqual(mergeBusy([[5, 5]]), [])
  assert.throws(() => mergeBusy([[10, 20], [30, 25]]), RangeError)
})

test('inputs are not changed', () => {
  const input = [[60, 90], [0, 70]]
  const out = mergeBusy(input)
  assert.deepEqual(input, [[60, 90], [0, 70]])
  out[0][1] = 999
  assert.deepEqual(input, [[60, 90], [0, 70]])
  const busy = [[30, 40], [10, 20]]
  freeSlots(busy, 0, 100)
  assert.deepEqual(busy, [[30, 40], [10, 20]])
})

test('freeSlots basic and clipping', () => {
  assert.deepEqual(freeSlots([], 480, 1020), [[480, 1020]])
  assert.deepEqual(freeSlots([[400, 500], [1000, 1100]], 480, 1020), [[500, 1000]])
  assert.deepEqual(freeSlots([[0, 2000]], 480, 1020), [])
  assert.deepEqual(freeSlots([[600, 660], [540, 600], [700, 700]], 480, 1020), [[480, 540], [660, 1020]])
  assert.deepEqual(freeSlots([[100, 200]], 300, 400), [[300, 400]])
  assert.deepEqual(freeSlots([[480, 1020]], 480, 1020), [])
})

test('minLength filter', () => {
  assert.deepEqual(freeSlots([[510, 600], [630, 700]], 480, 720, 30), [[480, 510], [600, 630]])
  assert.deepEqual(freeSlots([[510, 600], [630, 700]], 480, 720, 31), [])
  assert.deepEqual(freeSlots([[510, 600]], 480, 720), [[480, 510], [600, 720]])
})

test('day bounds', () => {
  assert.throws(() => freeSlots([], 600, 500), RangeError)
  assert.deepEqual(freeSlots([], 600, 600), [])
  assert.deepEqual(freeSlots([[100, 200]], 600, 600, 0), [])
})
