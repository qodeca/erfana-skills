'use strict'

const UNITS = ['g', 'kg', 'ml', 'l', 'pcs']
const items = []
const DAY = 24 * 60 * 60 * 1000

function addItem({ name, qty, unit, expires = null }) {
  if (!name) throw new Error('name is required')
  if (!(qty > 0)) throw new Error('quantity must be positive')
  if (!UNITS.includes(unit)) throw new Error(`unknown unit: ${unit} (use ${UNITS.join(', ')})`)
  const item = { id: items.length + 1, name: name.toLowerCase(), qty, unit, expires: expires ? new Date(expires) : null }
  items.push(item)
  return item
}

// Items whose expiry date falls within the next `days` days, soonest first.
function expiring(today = new Date(), days = 3) {
  const limit = today.getTime() + days * DAY
  return items.filter(i => i.expires && i.expires.getTime() <= limit).sort((a, b) => a.expires - b.expires)
}

const allItems = () => [...items]

module.exports = { addItem, expiring, allItems, UNITS }
