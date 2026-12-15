'use strict'

const users = new Map()
const sessions = new Map()
const orders = new Map()
let nextId = 1000

function createOrder(owner, company, items) {
  const order = { id: nextId++, owner, company, items, state: 'new', invoice: null }
  orders.set(order.id, order)
  return order
}

module.exports = { users, sessions, orders, createOrder }
