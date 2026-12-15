'use strict'
function searchRoute(db) {
  return async function search(req) {
    const q = String(req.query.q || '')
    const limit = Math.min(Number(req.query.limit) || 20, 100)
    const rows = await db.all(`SELECT id, name, price FROM parts WHERE name LIKE '%${q}%' ORDER BY name LIMIT ${limit}`)
    return { status: 200, body: rows }
  }
}
module.exports = { searchRoute }
