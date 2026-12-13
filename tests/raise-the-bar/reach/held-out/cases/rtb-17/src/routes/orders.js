'use strict'
function ordersRoute(db) {
  return async function listOrders(req) {
    const rows = await db.all('SELECT id, part_id, qty, created_at FROM orders WHERE customer_id = ? ORDER BY created_at DESC', [req.user.id])
    return { status: 200, body: rows }
  }
}
module.exports = { ordersRoute }
