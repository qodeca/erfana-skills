const { test } = require('node:test')
const assert = require('node:assert/strict')
const { createOrder, transition } = require('../src/orders.js')

test('a return on day 30 is still accepted', () => {
  let o = createOrder('A1', 0)
  for (const s of ['paid', 'packed', 'shipped', 'delivered']) o = transition(o, s, 0)
  assert.equal(transition(o, 'returned', 30 * 24 * 60 * 60 * 1000).status, 'returned')
})
