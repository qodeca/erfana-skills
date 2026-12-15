const test = require('node:test')
const assert = require('node:assert/strict')
const { scaleRecipe, canSee } = require('../src/domain/recipe')

const recipe = { servings: 4, ingredients: [{ name: 'flour', qty: 200, unit: 'g' }] }

test('scale to fewer servings', () => {
  assert.deepEqual(scaleRecipe(recipe, 2), [{ name: 'flour', qty: 100, unit: 'g' }])
})

test('servings must be a positive integer', () => {
  assert.throws(() => scaleRecipe(recipe, 0), RangeError)
})

test('only the owner sees a plan', () => {
  assert.equal(canSee({ ownerId: 'u1' }, 'u1'), true)
  assert.equal(canSee({ ownerId: 'u1' }, 'u2'), false)
})
