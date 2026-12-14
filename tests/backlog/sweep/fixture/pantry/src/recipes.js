'use strict'

const round1 = n => Math.round(n * 10) / 10

function scale(recipe, factor) {
  if (!(factor > 0)) throw new Error('factor must be positive')
  return { ...recipe, serves: recipe.serves * factor, ingredients: recipe.ingredients.map(i => ({ ...i, qty: round1(i.qty * factor) })) }
}

// True when every ingredient of the recipe is in the pantry.
function canCook(recipe, pantry) {
  const have = new Set(pantry.map(p => p.name))
  return recipe.ingredients.every(i => have.has(i.name))
}

module.exports = { scale, canCook }
