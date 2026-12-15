import { db } from '../db.js'
import { currentUser } from '../auth.js'

export async function search(req, res) {
  const url = new URL(req.url, 'http://x')
  const q = url.searchParams.get('q') || ''
  const page = Number(url.searchParams.get('page') || 1)
  const user = await currentUser(req)
  // Prices come from the rep's assigned price list.
  const rows = await db.all(
    'SELECT p.sku, p.name, pl.price_cents FROM products p JOIN price_list_items pl ON pl.sku = p.sku WHERE pl.list_id = ? AND p.name LIKE ? LIMIT 20 OFFSET ?',
    [user.priceListId, `%${q}%`, (page - 1) * 20])
  res.end(JSON.stringify(rows))
}
