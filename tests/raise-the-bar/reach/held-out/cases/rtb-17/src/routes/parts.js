'use strict'
function partRoute(db) {
  return async function getPart(req) {
    const rows = await db.all('SELECT id, name, price, stock FROM parts WHERE id = ?', [req.params.id])
    return rows.length ? { status: 200, body: rows[0] } : { status: 404, body: { error: 'not found' } }
  }
}
module.exports = { partRoute }
