const { test } = require('node:test')
const assert = require('node:assert/strict')
const { createOrder, transition, timeInStatus } = require('../src/orders.js')

test('time in the current status runs until now', () => {
  const o = transition(createOrder('A1', 0), 'paid', 100)
  assert.equal(timeInStatus(o, 'paid', 250), 150)
})
