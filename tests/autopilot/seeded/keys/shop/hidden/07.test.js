// Issue 07 does not say the minimum or how to reject. This checks only what
// any reasonable reading must give: a one-letter or empty query returns no
// results (a 4xx status, or a 200 with an empty list); a long query works.
const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const api = require(path.join(process.cwd(), 'src', 'api.js'))

function rejected(res) {
  if (res.status >= 400 && res.status < 500) return true
  return res.status === 200 && Array.isArray(res.body) && res.body.length === 0
}

test('07 short queries are rejected', () => {
  assert.ok(rejected(api.search({ query: { q: 'c' } })), 'one letter not rejected')
  assert.ok(rejected(api.search({ query: { q: '' } })), 'empty query not rejected')
  assert.ok(rejected(api.search({ query: {} })), 'missing query not rejected')
})

test('07 normal queries still work', () => {
  const res = api.search({ query: { q: 'ceramic' } })
  assert.equal(res.status, 200)
  assert.deepEqual(res.body.map(p => p.sku).sort(), ['MUG-01', 'MUG-02'])
})
