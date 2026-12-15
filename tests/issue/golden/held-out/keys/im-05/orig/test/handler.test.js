const test = require('node:test')
const assert = require('node:assert/strict')
const { handle } = require('../src/http/handler')

test('owner sees the plan', () => {
  const res = handle({ method: 'GET', path: '/plans/P1', user: { id: 'u1' } })
  assert.equal(res.status, 200)
  assert.deepEqual(res.body.meals.map(m => m.title), ['Pancakes', 'Omelette'])
})

test('other users get 403, unknown plans 404', () => {
  assert.deepEqual(handle({ method: 'GET', path: '/plans/P1', user: { id: 'u2' } }), { status: 403, body: { error: 'forbidden' } })
  assert.deepEqual(handle({ method: 'GET', path: '/plans/P9', user: { id: 'u1' } }), { status: 404, body: { error: 'not_found' } })
})
