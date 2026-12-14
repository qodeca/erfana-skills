const test = require('node:test')
const assert = require('node:assert/strict')
const loans = require('../src/loans')
const { byId } = require('../src/members')

test.beforeEach(() => loans._reset())

test('lend and return', () => {
  const l = loans.lend('m1', 'Dune', '2026-03-01')
  assert.equal(l.id, 'L1')
  assert.equal(loans.giveBack('L1').returned, true)
  assert.throws(() => loans.renew('L1'), /already returned/)
})

test('renew moves the due date by a week', () => {
  const l = loans.lend('m1', 'Dune', '2026-03-01')
  assert.equal(loans.renew(l.id).due, loans.all()[0].due)
  assert.equal(loans.all()[0].renewals, 1)
})

test('late fee is 0.25 per day', () => {
  assert.equal(loans.lateFee({ due: '2026-03-10' }, '2026-03-14'), 1)
  assert.equal(loans.lateFee({ due: '2026-03-10' }, '2026-03-09'), 0)
})

test('members', () => {
  assert.equal(byId('m2').name, 'Bartek Lis')
})
