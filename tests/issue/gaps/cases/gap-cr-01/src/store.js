'use strict'

// In-memory store; the production adapter has the same interface.
const users = new Map()
const addresses = new Map()
const sessions = new Map()
const orders = new Map()

function reset() {
  users.clear(); addresses.clear(); sessions.clear(); orders.clear()
}

module.exports = { users, addresses, sessions, orders, reset }
