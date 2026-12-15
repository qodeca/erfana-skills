const test = require('node:test')
const assert = require('node:assert/strict')
const repo = require('./src/db/repo')
const { handle } = require('./src/http/handler')
const { renewLoan } = require('./src/services/loans')

const renew = (id, memberId, today) => handle({ method: 'POST', path: `/loans/${id}/renew`, body: { today }, user: { memberId } })
const codeOf = fn => { try { fn(); return null } catch (e) { return e.code } }

test.beforeEach(() => repo.reset())

test('renewal moves the due date 14 days past the current due date', () => {
  assert.deepEqual(renew('L1', 'm1', '2026-03-10'), { status: 200, body: { id: 'L1', dueDate: '2026-03-29', renewals: 1 } })
  assert.equal(repo.getLoan('L1').dueDate, '2026-03-29')
  assert.deepEqual(renew('L1', 'm1', '2026-03-20'), { status: 200, body: { id: 'L1', dueDate: '2026-04-12', renewals: 2 } })
})

test('renewing on the due date is allowed', () => {
  const res = renew('L1', 'm1', '2026-03-15')
  assert.equal(res.status, 200)
  assert.equal(res.body.dueDate, '2026-03-29')
})

test('third renewal is refused and changes nothing', () => {
  assert.deepEqual(renew('L3', 'm1', '2026-03-01'), { status: 409, body: { error: 'renewal_limit' } })
  assert.deepEqual(repo.getLoan('L3'), { id: 'L3', memberId: 'm1', bookId: 'b4', loanDate: '2026-02-08', dueDate: '2026-03-20', renewals: 2, returned: false })
  renew('L1', 'm1', '2026-03-01'); renew('L1', 'm1', '2026-03-01')
  assert.deepEqual(renew('L1', 'm1', '2026-03-01'), { status: 409, body: { error: 'renewal_limit' } })
  assert.equal(repo.getLoan('L1').renewals, 2)
})

test('an overdue loan cannot be renewed', () => {
  assert.deepEqual(renew('L2', 'm2', '2026-02-16'), { status: 409, body: { error: 'overdue' } })
  assert.equal(repo.getLoan('L2').dueDate, '2026-02-15')
  assert.equal(repo.getLoan('L2').renewals, 0)
})

test('only the holder may renew; unknown loans are 404', () => {
  assert.deepEqual(renew('L1', 'm2', '2026-03-10'), { status: 403, body: { error: 'forbidden' } })
  assert.equal(repo.getLoan('L1').renewals, 0)
  assert.deepEqual(renew('L99', 'm1', '2026-03-10'), { status: 404, body: { error: 'not_found' } })
})

test('renewLoan service returns the loan and throws coded errors in order', () => {
  const loan = renewLoan('L1', 'm1', '2026-03-10')
  assert.equal(loan.dueDate, '2026-03-29')
  assert.equal(loan.renewals, 1)
  assert.equal(codeOf(() => renewLoan('nope', 'm1', '2026-03-10')), 'not_found')
  assert.equal(codeOf(() => renewLoan('L2', 'm1', '2026-03-10')), 'forbidden')
  // L3 is both past due on 2026-03-21 and at the limit: overdue is checked first
  assert.equal(codeOf(() => renewLoan('L3', 'm1', '2026-03-21')), 'overdue')
  assert.equal(codeOf(() => renewLoan('L3', 'm1', '2026-03-20')), 'renewal_limit')
})
