'use strict'

let recipes, plans

function reset() {
  recipes = new Map([
    ['R1', { id: 'R1', title: 'Pancakes', servings: 4, ingredients: [
      { name: 'flour', qty: 200, unit: 'g' }, { name: 'milk', qty: 500, unit: 'ml' }, { name: 'egg', qty: 2, unit: 'pcs' }] }],
    ['R2', { id: 'R2', title: 'Omelette', servings: 2, ingredients: [
      { name: 'Egg', qty: 3, unit: 'pcs' }, { name: 'milk', qty: 50, unit: 'ml' }, { name: 'cheese', qty: 40, unit: 'g' }] }],
    ['R3', { id: 'R3', title: 'Tomato soup', servings: 4, ingredients: [
      { name: 'tomato', qty: 800, unit: 'g' }, { name: 'onion', qty: 1, unit: 'pcs' }, { name: 'cream', qty: 100, unit: 'ml' }] }],
    ['R4', { id: 'R4', title: 'Rice bowl', servings: 3, ingredients: [
      { name: 'rice', qty: 100, unit: 'g' }, { name: 'soy sauce', qty: 10, unit: 'ml' }, { name: ' Egg ', qty: 1, unit: 'pcs' }, { name: 'Milk', qty: 1, unit: 'l' }] }]
  ])
  plans = new Map([
    ['P1', { id: 'P1', ownerId: 'u1', week: '2026-W28', entries: [{ recipeId: 'R1', servings: 2 }, { recipeId: 'R2', servings: 3 }] }],
    ['P2', { id: 'P2', ownerId: 'u2', week: '2026-W28', entries: [{ recipeId: 'R3', servings: 6 }, { recipeId: 'R1', servings: 4 }] }],
    ['P3', { id: 'P3', ownerId: 'u1', week: '2026-W29', entries: [] }],
    ['P4', { id: 'P4', ownerId: 'u2', week: '2026-W29', entries: [{ recipeId: 'R4', servings: 1 }, { recipeId: 'R4', servings: 1 }, { recipeId: 'R2', servings: 1 }] }]
  ])
}

const getRecipe = id => (recipes.has(id) ? structuredClone(recipes.get(id)) : null)
const getPlan = id => (plans.has(id) ? structuredClone(plans.get(id)) : null)

reset()

module.exports = { reset, getRecipe, getPlan }
