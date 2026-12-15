'use strict'

// Orders of one day, as the export jobs read them from the warehouse database.
function ordersForDay(db, day) {
  return db.orders.filter(o => o.placedAt.slice(0, 10) === day)
}

module.exports = { ordersForDay }
