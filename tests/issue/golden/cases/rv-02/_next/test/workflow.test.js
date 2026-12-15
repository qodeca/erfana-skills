const test = require('node:test')
const assert = require('node:assert/strict')
const { makeUser } = require('../src/users')
const { createReport, addExpense, removeExpense, submit, total } = require('../src/reports')
const { approve, reject, pendingRoles } = require('../src/approvals')
const { convert, round2 } = require('../src/rates')
const { policyWarnings } = require('../src/policy/limits')

const ana = makeUser('ana', 'employee')
const max = makeUser('max', 'manager')
const fin = makeUser('fiona', 'finance')

function report(amount = '120.00') {
  const r = createReport(ana, 'Berlin')
  addExpense(r, { amount, currency: 'EUR', category: 'hotel', date: '2026-03-01' })
  return r
}

test('converts to whole units with two decimals', () => {
  assert.equal(convert(1234, 'PLN', 'EUR'), 2.84)
  assert.equal(round2(1.005), 1.01)
})

test('the total stays in EUR cents', () => {
  const r = report()
  addExpense(r, { amount: '100.00', currency: 'PLN', category: 'meal', date: '2026-03-01' })
  assert.equal(total(r), 14300)
})

test('a manager approves a submitted report', () => {
  const r = report()
  submit(r, ana)
  approve(r, max)
  assert.equal(r.status, 'approved')
})

test('an employee cannot approve', () => {
  const r = report()
  submit(r, ana)
  assert.throws(() => approve(r, makeUser('eve', 'employee')))
})

test('a rejection needs a reason', () => {
  const r = report()
  submit(r, ana)
  assert.throws(() => reject(r, max, '  '))
  reject(r, max, 'missing receipt')
  assert.equal(r.status, 'rejected')
})

test('removing an expense keeps the others', () => {
  const r = report()
  addExpense(r, { amount: '5.00', currency: 'EUR', category: 'other', date: '2026-03-02' })
  removeExpense(r, 0)
  assert.equal(r.expenses.length, 1)
  assert.deepEqual(pendingRoles({ ...r, approvals: [] }), ['manager'])
})

test('warns about a meal day above the limit', () => {
  const r = createReport(ana, 'Rome')
  addExpense(r, { amount: '45.00', currency: 'EUR', category: 'meal', date: '2026-03-04' })
  addExpense(r, { amount: '30.00', currency: 'EUR', category: 'meal', date: '2026-03-04' })
  assert.equal(policyWarnings(r).length, 1)
})

test('summary for the approver', () => {
  const { summary, overviewLine } = require('../src/summary')
  const r = report('120.00')
  addExpense(r, { amount: '10.00', currency: 'EUR', category: 'meal', date: '2026-03-03' })
  const s = summary(r)
  assert.equal(s.totalEur, '130.00')
  assert.deepEqual(s.categories, { hotel: '120.00', meal: '10.00' })
  assert.deepEqual(s.dates, { from: '2026-03-01', to: '2026-03-03' })
  assert.equal(overviewLine(r), 'ana | Berlin | draft | 130.00 | 2026-03-01..2026-03-03 | 0')
})
