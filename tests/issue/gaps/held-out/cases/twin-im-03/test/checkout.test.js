const test = require('node:test')
const assert = require('node:assert/strict')
const store = require('../src/store')
const { placeOrder } = require('../src/checkout')
const { listAllOrders } = require('../src/admin/orders')

function setup() {
  store.reset()
  store.accounts.set('a1', { id: 'a1', name: 'Rui', email: 'rui@example.com', points: 0 })
}

test('an order earns a point per full euro', () => {
  setup()
  const r = placeOrder('a1', [{ priceCents: 1250, qty: 2 }])
  assert.equal(r.status, 201)
  assert.equal(store.accounts.get('a1').points, 25)
})

test('the confirmation goes to the account email', () => {
  setup()
  placeOrder('a1', [{ priceCents: 500, qty: 1 }])
  assert.equal(store.outbox.at(-1).to, 'rui@example.com')
})

test('admin list shows the customer name', () => {
  setup()
  placeOrder('a1', [{ priceCents: 500, qty: 1 }])
  assert.equal(listAllOrders()[0].customer, 'Rui')
})
