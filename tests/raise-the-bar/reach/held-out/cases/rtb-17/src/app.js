'use strict'
const { createDb } = require('./db')
const { searchRoute } = require('./routes/search')
const { partRoute } = require('./routes/parts')
const { ordersRoute } = require('./routes/orders')
const { stockReportRoute } = require('./routes/reports')

function createApp(driver) {
  const db = createDb(driver)
  return {
    'GET /search': searchRoute(db),
    'GET /parts/:id': partRoute(db),
    'GET /orders': ordersRoute(db),
    'GET /reports/stock': stockReportRoute(db)
  }
}
module.exports = { createApp }
