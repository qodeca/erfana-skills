const test = require('node:test')
const assert = require('node:assert/strict')
const { handle } = require('./src/http/handler')
const { shoppingList } = require('./src/services/plans')

const list = (id, userId) => handle({ method: 'GET', path: `/plans/${id}/shopping-list`, user: { id: userId } })
const codeOf = fn => { try { fn(); return null } catch (e) { return e.code } }

test('plan P1: scaled, merged across case, sorted', () => {
  assert.deepEqual(list('P1', 'u1'), { status: 200, body: { planId: 'P1', items: [
    { name: 'cheese', qty: 60, unit: 'g' },
    { name: 'egg', qty: 5.5, unit: 'pcs' },
    { name: 'flour', qty: 100, unit: 'g' },
    { name: 'milk', qty: 325, unit: 'ml' }
  ] } })
})

test('plan P2: scaling up and no merging needed', () => {
  assert.deepEqual(list('P2', 'u2').body.items, [
    { name: 'cream', qty: 150, unit: 'ml' },
    { name: 'egg', qty: 2, unit: 'pcs' },
    { name: 'flour', qty: 200, unit: 'g' },
    { name: 'milk', qty: 500, unit: 'ml' },
    { name: 'onion', qty: 1.5, unit: 'pcs' },
    { name: 'tomato', qty: 1200, unit: 'g' }
  ])
})

test('plan P4: rounding after summing, trimmed names, units kept apart', () => {
  assert.deepEqual(list('P4', 'u2').body.items, [
    { name: 'cheese', qty: 20, unit: 'g' },
    { name: 'egg', qty: 2.17, unit: 'pcs' },
    { name: 'milk', qty: 0.67, unit: 'l' },
    { name: 'milk', qty: 25, unit: 'ml' },
    { name: 'rice', qty: 66.67, unit: 'g' },
    { name: 'soy sauce', qty: 6.67, unit: 'ml' }
  ])
})

test('access and empty plans', () => {
  assert.deepEqual(list('P1', 'u2'), { status: 403, body: { error: 'forbidden' } })
  assert.deepEqual(list('P9', 'u1'), { status: 404, body: { error: 'not_found' } })
  assert.deepEqual(list('P3', 'u1'), { status: 200, body: { planId: 'P3', items: [] } })
})

test('shoppingList service', () => {
  const r = shoppingList('P1', 'u1')
  assert.equal(r.planId, 'P1')
  assert.equal(r.items.length, 4)
  assert.equal(codeOf(() => shoppingList('P9', 'u1')), 'not_found')
  assert.equal(codeOf(() => shoppingList('P2', 'u1')), 'forbidden')
})
