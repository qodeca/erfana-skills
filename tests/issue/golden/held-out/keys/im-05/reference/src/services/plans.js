'use strict'

const repo = require('../db/repo')
const { canSee, scaleRecipe, mergeIngredients } = require('../domain/recipe')

function fail(code) {
  const e = new Error(code)
  e.code = code
  return e
}

function loadPlan(planId, userId) {
  const plan = repo.getPlan(planId)
  if (!plan) throw fail('not_found')
  if (!canSee(plan, userId)) throw fail('forbidden')
  return plan
}

function getPlan(planId, userId) {
  const plan = loadPlan(planId, userId)
  return {
    id: plan.id,
    week: plan.week,
    meals: plan.entries.map(e => ({ recipeId: e.recipeId, title: repo.getRecipe(e.recipeId).title, servings: e.servings }))
  }
}

function shoppingList(planId, userId) {
  const plan = loadPlan(planId, userId)
  const lists = plan.entries.map(e => scaleRecipe(repo.getRecipe(e.recipeId), e.servings))
  return { planId: plan.id, items: mergeIngredients(lists) }
}

module.exports = { getPlan, shoppingList }
