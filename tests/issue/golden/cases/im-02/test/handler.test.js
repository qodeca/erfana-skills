const test = require('node:test')
const assert = require('node:assert/strict')
const repo = require('../src/db/repo')
const { handle } = require('../src/http/handler')

test.beforeEach(() => repo.reset())

test('class list shows spots left', () => {
  const res = handle({ method: 'GET', path: '/classes', user: { memberId: 'm1' } })
  assert.equal(res.status, 200)
  assert.deepEqual(res.body.map(c => [c.id, c.spotsLeft]), [['c1', 0], ['c2', 9], ['c3', 4]])
})

test('book a class with room', () => {
  const res = handle({ method: 'POST', path: '/classes/c2/bookings', body: { now: '2026-05-01T10:00:00Z' }, user: { memberId: 'm2' } })
  assert.equal(res.status, 201)
  assert.equal(res.body.status, 'active')
})

test('a full class answers 409', () => {
  const res = handle({ method: 'POST', path: '/classes/c1/bookings', body: { now: '2026-05-01T10:00:00Z' }, user: { memberId: 'm3' } })
  assert.deepEqual(res, { status: 409, body: { error: 'full' } })
})
