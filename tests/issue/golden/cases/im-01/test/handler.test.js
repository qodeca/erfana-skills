const test = require('node:test')
const assert = require('node:assert/strict')
const repo = require('../src/db/repo')
const { handle } = require('../src/http/handler')

test.beforeEach(() => repo.reset())

test('borrow an available book', () => {
  const res = handle({ method: 'POST', path: '/loans', body: { bookId: 'b3', today: '2026-03-05' }, user: { memberId: 'm1' } })
  assert.equal(res.status, 201)
  assert.equal(res.body.dueDate, '2026-03-19')
  assert.equal(repo.getBook('b3').available, false)
})

test('a book on loan cannot be borrowed', () => {
  const res = handle({ method: 'POST', path: '/loans', body: { bookId: 'b1', today: '2026-03-05' }, user: { memberId: 'm1' } })
  assert.deepEqual(res, { status: 409, body: { error: 'unavailable' } })
})

test('a member at the limit cannot borrow', () => {
  const res = handle({ method: 'POST', path: '/loans', body: { bookId: 'b3', today: '2026-03-05' }, user: { memberId: 'm2' } })
  assert.deepEqual(res, { status: 409, body: { error: 'limit_reached' } })
})

test('list a member\'s loans', () => {
  const res = handle({ method: 'GET', path: '/members/m1/loans', user: { memberId: 'm1' } })
  assert.equal(res.status, 200)
  assert.deepEqual(res.body.map(l => l.id), ['L1', 'L3'])
})
