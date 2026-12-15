'use strict'

// What to buy for a set of recipes: missing ingredients, one line per
// ingredient and unit, quantities added up, in alphabetical order.
function shoppingList(recipes, pantry) {
  const have = new Set(pantry.map(p => p.name))
  const need = new Map()
  for (const r of recipes) {
    for (const i of r.ingredients) {
      if (have.has(i.name)) continue
      const k = `${i.name}|${i.unit}`
      const cur = need.get(k) || { name: i.name, unit: i.unit, qty: 0 }
      cur.qty += i.qty
      need.set(k, cur)
    }
  }
  return [...need.values()].sort((a, b) => a.name.localeCompare(b.name))
}

module.exports = { shoppingList }
