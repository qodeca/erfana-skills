// Runs at 03:00 every night (see crontab in deploy/). Rebuilds the whole
// product search index from the products table and swaps it in.
import { db } from '../db.js'
import { search } from '../search.js'

export async function rebuildIndex() {
  const products = await db.query('SELECT id, name, description, price, tags FROM products WHERE active')
  const next = await search.createIndex(`products-${Date.now()}`)
  for (let i = 0; i < products.length; i += 500) await next.bulkAdd(products.slice(i, i + 500))
  await search.swapAlias('products', next.name)
  return products.length
}
