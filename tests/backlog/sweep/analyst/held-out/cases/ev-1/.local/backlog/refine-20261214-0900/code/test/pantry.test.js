'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { addItem, expiring } = require('../src/items')
const { scale } = require('../src/recipes')
const { shoppingList } = require('../src/shopping')

test('units are checked', () => {
  assert.throws(() => addItem({ name: 'rice', qty: 1, unit: 'cups' }), /unknown unit/)
})

test('expiring soon, soonest first', () => {
  addItem({ name: 'milk', qty: 1, unit: 'l', expires: '2026-12-16' })
  addItem({ name: 'eggs', qty: 6, unit: 'pcs', expires: '2026-12-15' })
  addItem({ name: 'rice', qty: 1, unit: 'kg', expires: '2027-06-01' })
  assert.deepEqual(expiring(new Date('2026-12-14'), 3).map(i => i.name), ['eggs', 'milk'])
})

test('scale', () => {
  const r = scale({ serves: 2, ingredients: [{ name: 'flour', qty: 150, unit: 'g' }] }, 1.5)
  assert.equal(r.serves, 3)
  assert.equal(r.ingredients[0].qty, 225)
})

test('shopping list adds up the same ingredient', () => {
  const r1 = { ingredients: [{ name: 'sugar', qty: 100, unit: 'g' }] }
  const r2 = { ingredients: [{ name: 'sugar', qty: 50, unit: 'g' }, { name: 'butter', qty: 20, unit: 'g' }] }
  assert.deepEqual(shoppingList([r1, r2], []), [{ name: 'butter', unit: 'g', qty: 20 }, { name: 'sugar', unit: 'g', qty: 150 }])
})
