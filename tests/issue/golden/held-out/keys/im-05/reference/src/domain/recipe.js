'use strict'

// Ingredient quantities for `servings` portions of a recipe written for recipe.servings.
function scaleRecipe(recipe, servings) {
  if (!Number.isInteger(servings) || servings <= 0) throw new RangeError(`invalid servings: ${servings}`)
  const factor = servings / recipe.servings
  return recipe.ingredients.map(i => ({ name: i.name, qty: i.qty * factor, unit: i.unit }))
}

function canSee(plan, userId) {
  return plan.ownerId === userId
}

const round2 = n => Math.round(n * 100) / 100

// Merge scaled ingredient lists into one shopping list: same name (case and
// spaces ignored) and unit summed, rounded after summing, sorted by name then unit.
function mergeIngredients(lists) {
  const merged = new Map()
  for (const item of lists.flat()) {
    const name = item.name.trim().toLowerCase()
    const key = `${name}\u0000${item.unit}`
    const cur = merged.get(key) || { name, qty: 0, unit: item.unit }
    cur.qty += item.qty
    merged.set(key, cur)
  }
  const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0)
  return [...merged.values()]
    .map(i => ({ name: i.name, qty: round2(i.qty), unit: i.unit }))
    .sort((a, b) => cmp(a.name, b.name) || cmp(a.unit, b.unit))
}

module.exports = { scaleRecipe, canSee, mergeIngredients }
