import { db } from '../db.js'

const PAGE_SIZE = 50

// Filters: status (string), from and to (ISO dates, inclusive), page (1-based).
export async function listOrders({ status, from, to, page = 1 }) {
  const where = []
  const args = []
  if (status) { where.push('status = ?'); args.push(status) }
  if (from) { where.push('created_at >= ?'); args.push(from) }
  if (to) { where.push('created_at <= ?'); args.push(to) }
  const sql = `SELECT id, created_at, status, customer_name, customer_email, total_cents, currency
    FROM orders ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
    ORDER BY created_at DESC LIMIT ${PAGE_SIZE} OFFSET ${(page - 1) * PAGE_SIZE}`
  return db.all(sql, args)
}
