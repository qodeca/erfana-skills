'use strict'

const { ordersForDay } = require('../data')

// GET /export/v1.csv?day=YYYY-MM-DD
// Semicolon-separated, totals in cents, one line per order.
function exportV1(db, day) {
  const rows = ordersForDay(db, day).map(o => [o.id, o.placedAt, o.totalCents, o.status].join(';'))
  return ['id;placed_at;total_cents;status', ...rows].join('\n') + '\n'
}

module.exports = { exportV1 }
