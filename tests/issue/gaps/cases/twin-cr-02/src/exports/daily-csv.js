'use strict'

const { ordersForDay } = require('../data')

// GET /export/daily.csv?day=YYYY-MM-DD
function exportDaily(db, day) {
  const rows = ordersForDay(db, day).map(o => [o.id, o.customer, (o.totalCents / 100).toFixed(2)].join(','))
  return ['order,customer,total', ...rows].join('\n') + '\n'
}

module.exports = { exportDaily }
