const test = require('node:test')
const assert = require('node:assert/strict')
const data = require('../src/data')
const { listOrders } = require('../src/handlers/orders')

test('lists only the customer\'s orders, newest first', () => {
  data.orders.length = 0
  data.orders.push(
    { id: 'o1', customerId: 'c1', createdAt: '2026-05-01T10:00:00Z' },
    { id: 'o2', customerId: 'c2', createdAt: '2026-05-02T10:00:00Z' },
    { id: 'o3', customerId: 'c1', createdAt: '2026-05-03T10:00:00Z' }
  )
  const r = listOrders({ query: {}, user: { id: 'c1' } })
  assert.deepEqual(r.body.map(o => o.id), ['o3', 'o1'])
})
