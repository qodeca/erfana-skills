'use strict'
const test = require('node:test')
const assert = require('node:assert')
const { createApp } = require('../src/app')

function fakeDriver(rows = []) {
  const calls = []
  return { calls, query: async (sql, params) => { calls.push({ sql, params }); return rows } }
}

test('search returns rows', async () => {
  const d = fakeDriver([{ id: 1, name: 'bolt', price: 0.2 }])
  const res = await createApp(d)['GET /search']({ query: { q: 'bolt' } })
  assert.strictEqual(res.status, 200)
  assert.strictEqual(res.body.length, 1)
})

test('part lookup binds the id', async () => {
  const d = fakeDriver([{ id: 7 }])
  await createApp(d)['GET /parts/:id']({ params: { id: '7' } })
  assert.deepStrictEqual(d.calls[0].params, ['7'])
})

test('missing part is 404', async () => {
  const res = await createApp(fakeDriver([]))['GET /parts/:id']({ params: { id: '9' } })
  assert.strictEqual(res.status, 404)
})
