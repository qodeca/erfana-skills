const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const loans = require(path.join(process.cwd(), 'src', 'loans.js'))

test('03 loans are for 14 days', () => {
  loans._reset()
  assert.equal(loans.lend('m1', 'Dune', '2026-03-01').due, '2026-03-15')
  assert.equal(loans.lend('m2', 'Emma', '2026-12-25').due, '2027-01-08')
  assert.equal(loans.lend('m3', 'Ulysses', '2028-02-20').due, '2028-03-05')
})
