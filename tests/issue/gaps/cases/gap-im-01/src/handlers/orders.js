'use strict'

const data = require('../data')

const JSON_TYPE = { 'content-type': 'application/json' }

// GET /api/orders - the signed-in customer's orders, newest first
function listOrders(req) {
  const mine = data.orders.filter(o => o.customerId === req.user.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  return { status: 200, headers: JSON_TYPE, body: mine }
}

module.exports = { listOrders }
