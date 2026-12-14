const test = require('node:test')
const assert = require('node:assert/strict')
const { keyOf, memoize } = require('../src/cache')

test('keyOf', () => {
  assert.equal(keyOf([1, 'a']), '[1,"a"]')
})

test('memoize calls fn once per argument list', () => {
  let calls = 0
  const f = memoize(x => { calls++; return x * 2 })
  assert.equal(f(2), 4)
  assert.equal(f(2), 4)
  assert.equal(calls, 1)
})
