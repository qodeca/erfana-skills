const test = require('node:test')
const assert = require('node:assert/strict')
const { addDays, dueDateFor, isOverdue, canBorrow } = require('../src/domain/loan')

test('addDays crosses month ends', () => {
  assert.equal(addDays('2026-01-25', 14), '2026-02-08')
})

test('addDays rejects a bad date', () => {
  assert.throws(() => addDays('2026-13-40', 1), RangeError)
})

test('a loan is due 14 days after it starts', () => {
  assert.equal(dueDateFor('2026-03-01'), '2026-03-15')
})

test('overdue only after the due date', () => {
  assert.equal(isOverdue({ dueDate: '2026-03-15' }, '2026-03-15'), false)
  assert.equal(isOverdue({ dueDate: '2026-03-15' }, '2026-03-16'), true)
})

test('borrowing limit', () => {
  assert.equal(canBorrow({ active: true, maxLoans: 1 }, []), true)
  assert.equal(canBorrow({ active: true, maxLoans: 1 }, [{}]), false)
  assert.equal(canBorrow({ active: false, maxLoans: 3 }, []), false)
})
