const test = require('node:test')
const assert = require('node:assert/strict')
const { setLevel, available, reserve, release } = require('../src/stock')

test('reserves and releases', () => {
  setLevel('MUG-01', 5)
  assert.equal(reserve('MUG-01', 2), true)
  assert.equal(available('MUG-01'), 3)
  release('MUG-01', 2)
  assert.equal(available('MUG-01'), 5)
})

test('refuses more than is available', () => {
  setLevel('TEE-02', 1)
  assert.equal(reserve('TEE-02', 2), false)
})
