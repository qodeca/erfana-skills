'use strict'
const orders = new Map([['o1', { id: 'o1', userId: 'u1', totalCents: 4200 }]])

function getOrder(id) {
  const o = orders.get(id)
  if (!o) throw new Error(`order ${id} missing`)
  return { status: 200, body: o }
}

function createOrder(input) {
  if (!input || !Number.isInteger(input.totalCents)) throw new Error('bad order')
  const o = { id: `o${orders.size + 1}`, ...input }
  orders.set(o.id, o)
  return { status: 201, body: o }
}

module.exports = { getOrder, createOrder }
