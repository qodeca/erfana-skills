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

module.exports = { scaleRecipe, canSee }
