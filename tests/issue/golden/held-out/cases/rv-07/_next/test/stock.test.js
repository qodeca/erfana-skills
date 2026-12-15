const test = require('node:test')
const assert = require('node:assert/strict')
const { setLevel, available, reserve, release, commit, reservationCount, OutOfStockError } = require('../src/stock')

test('reserve returns an id and release gives the units back', () => {
  setLevel('MUG-01', 5)
  const id = reserve('MUG-01', 2)
  assert.equal(typeof id, 'string')
  assert.equal(available('MUG-01'), 3)
  assert.equal(release(id), true)
  assert.equal(available('MUG-01'), 5)
  assert.equal(release(id), false)
})

test('refuses more than is available', () => {
  setLevel('TEE-02', 1)
  assert.throws(() => reserve('TEE-02', 2), OutOfStockError)
})

test('a committed reservation leaves the shelf', () => {
  setLevel('CAP-03', 4)
  const before = reservationCount()
  const id = reserve('CAP-03', 3)
  assert.equal(commit(id), true)
  assert.equal(available('CAP-03'), 1)
  assert.equal(reservationCount(), before)
})
