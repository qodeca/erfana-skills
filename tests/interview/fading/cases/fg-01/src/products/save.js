import { db } from '../db.js'

// Called by the back-office product form.
export async function saveProduct(p) {
  await db.query('UPDATE products SET name = $2, description = $3, price = $4, tags = $5, active = $6 WHERE id = $1',
    [p.id, p.name, p.description, p.price, p.tags, p.active])
}
