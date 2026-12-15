import { db } from '../db.js'

export async function route(req) {
  const url = new URL(req.url, 'http://admin')
  if (url.pathname === '/stats/orders') return { status: 200, body: await db.query('SELECT day, count FROM order_stats ORDER BY day DESC LIMIT 90') }
  if (url.pathname === '/stats/stock') return { status: 200, body: await db.query('SELECT sku, qty FROM stock WHERE qty < 10') }
  if (url.pathname === '/export/customers') return { status: 200, body: await db.query('SELECT id, email, country FROM customers') }
  return { status: 404, body: { error: 'not found' } }
}
