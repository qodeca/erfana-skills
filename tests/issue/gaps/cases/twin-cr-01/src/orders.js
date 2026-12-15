'use strict'

const store = require('./store')

// Each order carries its invoice as issued: { number, buyerName, buyerAddress, totalCents }.
function listOrdersForUser(userId) {
  return [...store.orders.values()].filter(o => o.userId === userId).sort((a, b) => b.placedAt - a.placedAt)
}

module.exports = { listOrdersForUser }
