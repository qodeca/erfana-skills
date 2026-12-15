'use strict'

const store = require('../store')

// Admin order list: newest first, labelled with the customer's name.
function listAllOrders() {
  return [...store.orders].reverse().map(o => ({ id: o.id, customer: store.accounts.get(o.accountId).name, totalCents: o.totalCents }))
}

module.exports = { listAllOrders }
