const test = require('node:test')
const assert = require('node:assert/strict')
const repo = require('../src/db/repo')
const { handle } = require('../src/http/handler')

test.beforeEach(() => repo.reset())

test('agents list open tickets', () => {
  const res = handle({ method: 'GET', path: '/tickets', query: {}, user: { id: 'a1', role: 'agent' } })
  assert.equal(res.status, 200)
  assert.equal(res.body.length, 7)
  assert.equal(res.body.some(t => t.id === 'T105'), false)
})

test('customers cannot list tickets', () => {
  assert.deepEqual(handle({ method: 'GET', path: '/tickets', query: {}, user: { id: 'c1', role: 'customer' } }), { status: 403, body: { error: 'forbidden' } })
})

test('open a ticket', () => {
  const res = handle({ method: 'POST', path: '/tickets', body: { subject: 'Broken link', priority: 'normal', now: '2026-06-10T12:00:00Z' }, user: { id: 'c1', role: 'customer' } })
  assert.equal(res.status, 201)
  assert.equal(res.body.id, 'T109')
})
