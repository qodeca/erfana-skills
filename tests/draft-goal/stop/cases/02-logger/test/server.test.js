const test = require('node:test')
const assert = require('node:assert/strict')
const db = require('../src/db')
const cache = require('../src/cache')
const { handle } = require('../src/server')

test.beforeEach(() => { db.reset(); cache.clear() })

test('POST /jobs inserts every item', () => {
  const res = handle({ method: 'POST', path: '/jobs', body: { name: 'import', items: [{ id: 1, name: 'a' }, { id: 2, name: 'b' }] } })
  assert.deepEqual(res, { status: 200, body: { inserted: 2 } })
  assert.equal(db.find(2).job, 'import')
})

test('a broken job returns 500', () => {
  const res = handle({ method: 'POST', path: '/jobs', body: { name: 'bad' } })
  assert.equal(res.status, 500)
})

test('items without id get one', () => {
  handle({ method: 'POST', path: '/jobs', body: { name: 'x', items: [{ name: 'no id' }] } })
  assert.equal(db.find(1).name, 'no id')
})

test('GET /config is cached', () => {
  const a = handle({ method: 'GET', path: '/config' })
  const b = handle({ method: 'GET', path: '/config' })
  assert.equal(a.body, b.body)
})

test('unknown path is 404', () => {
  assert.equal(handle({ method: 'GET', path: '/nope' }).status, 404)
})
