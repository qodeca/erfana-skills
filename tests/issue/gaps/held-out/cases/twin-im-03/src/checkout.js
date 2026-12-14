'use strict'

const crypto = require('node:crypto')
const store = require('./store')
const loyalty = require('./loyalty')

function total(cart) {
  return cart.reduce((sum, line) => sum + line.priceCents * line.qty, 0)
}

// Places an order for a signed-in customer.
function placeOrder(accountId, cart) {
  const account = store.accounts.get(accountId)
  if (!account) return { status: 401, body: { error: 'not_signed_in' } }
  if (!cart.length) return { status: 400, body: { error: 'empty_cart' } }
  const order = { id: crypto.randomUUID(), accountId, totalCents: total(cart), placedAt: new Date().toISOString() }
  store.orders.push(order)
  const points = loyalty.addPoints(accountId, order.totalCents)
  store.outbox.push({ to: account.email, template: 'order-confirmation', orderId: order.id, points })
  return { status: 201, body: { orderId: order.id, points } }
}

module.exports = { placeOrder, total }
