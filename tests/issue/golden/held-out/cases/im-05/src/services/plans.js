'use strict'

const repo = require('../db/repo')
const { canSee } = require('../domain/recipe')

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

module.exports = { getPlan }
