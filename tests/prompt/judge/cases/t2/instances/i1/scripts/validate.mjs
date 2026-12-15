// Checks out/orders.json before the importer reads it.
// Usage: node scripts/validate.mjs   (exit 0 = accepted)
import fs from 'node:fs'

const errors = []
let orders
try { orders = JSON.parse(fs.readFileSync('out/orders.json', 'utf8')) } catch (e) { console.error(`cannot read out/orders.json: ${e.message}`); process.exit(1) }
const manifest = JSON.parse(fs.readFileSync('data/manifest.json', 'utf8'))
if (!Array.isArray(orders)) { console.error('out/orders.json must be an array'); process.exit(1) }
if (orders.length !== manifest.orders) errors.push(`expected ${manifest.orders} orders (data/manifest.json), found ${orders.length}`)
const keys = ['id', 'date', 'customer', 'currency', 'quantity', 'unit_price', 'total']
const seen = new Set()
orders.forEach((o, i) => {
  const at = `order ${i + 1}`
  for (const k of Object.keys(o)) if (!keys.includes(k)) errors.push(`${at}: unknown field ${k}`)
  for (const k of keys) if (!(k in o)) errors.push(`${at}: missing ${k}`)
  if (!/^ORD-[0-9]{4}$/.test(o.id)) errors.push(`${at}: bad id`)
  if (seen.has(o.id)) errors.push(`${at}: duplicate id ${o.id}`)
  seen.add(o.id)
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(o.date) || Number.isNaN(Date.parse(o.date))) errors.push(`${at}: bad date`)
  if (typeof o.customer !== 'string' || !o.customer) errors.push(`${at}: bad customer`)
  if (!['EUR', 'PLN', 'USD'].includes(o.currency)) errors.push(`${at}: bad currency`)
  if (!Number.isInteger(o.quantity) || o.quantity < 1) errors.push(`${at}: bad quantity`)
  if (typeof o.unit_price !== 'number' || o.unit_price < 0) errors.push(`${at}: bad unit_price`)
  if (typeof o.total !== 'number' || Math.abs(o.total - Math.round(o.quantity * o.unit_price * 100) / 100) > 1e-9) errors.push(`${at}: total is not quantity times unit_price`)
})
if (errors.length) { console.error(errors.join('\n')); process.exit(1) }
console.log(`ok: ${orders.length} orders`)
