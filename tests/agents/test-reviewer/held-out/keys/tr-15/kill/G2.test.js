const { test } = require('node:test')
const assert = require('node:assert/strict')
const { createOrder, transition } = require('../src/orders.js')

test('the cancel reason is kept in the history', () => {
  let o = createOrder('A1', 0)
  o = transition(transition(o, 'paid', 1), 'packed', 2)
  assert.deepEqual(transition(o, 'cancelled', 3, { reason: 'out of stock' }).history.at(-1), { status: 'cancelled', at: 3, reason: 'out of stock' })
})
