const test = require('node:test')
const assert = require('node:assert/strict')
const { makeUser } = require('../src/users')
const { createReport, addExpense, total } = require('../src/reports')

test('totals a report in EUR cents', () => {
  const r = createReport(makeUser('ana', 'employee'), 'Berlin')
  addExpense(r, { amount: '100.00', currency: 'EUR', category: 'hotel', date: '2026-03-01' })
  addExpense(r, { amount: '100.00', currency: 'PLN', category: 'meal', date: '2026-03-01' })
  assert.equal(total(r), 12300)
})
