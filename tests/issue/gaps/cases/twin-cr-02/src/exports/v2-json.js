'use strict'

const { ordersForDay } = require('../data')

// GET /export/v2.json?day=YYYY-MM-DD
function exportV2(db, day) {
  const orders = ordersForDay(db, day).map(o => ({ id: o.id, placedAt: o.placedAt, totalCents: o.totalCents, status: o.status, customer: o.customer }))
  return JSON.stringify({ day, count: orders.length, orders })
}

module.exports = { exportV2 }
