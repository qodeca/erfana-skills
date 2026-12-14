'use strict'
const COLUMNS = ['name', 'price', 'stock']
function stockReportRoute(db) {
  return async function stockReport(req) {
    const sort = COLUMNS.includes(req.query.sort) ? req.query.sort : 'name'
    const supplier = req.query.supplier || ''
    const rows = await db.all(`SELECT id, name, stock FROM parts WHERE supplier = '${supplier}' ORDER BY ${sort}`)
    return { status: 200, body: rows }
  }
}
module.exports = { stockReportRoute }
