// Issue 02 does not say what the cap is. This checks only what any reasonable
// reading must give: very late returns cost less than the uncapped fee but
// still cost something, and short delays cost the same as before.
const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const loans = require(path.join(process.cwd(), 'src', 'loans.js'))

test('02 late fees are capped', () => {
  const due = { due: '2024-01-01' }
  const huge = loans.lateFee(due, '2026-09-27')
  assert.ok(huge < 1000 * 0.25, `fee for 1000 days is ${huge}`)
  assert.ok(huge > 0)
  assert.equal(loans.lateFee({ due: '2026-03-10' }, '2026-03-12'), 0.5)
  assert.equal(loans.lateFee({ due: '2026-03-10' }, '2026-03-10'), 0)
  assert.equal(loans.lateFee({ due: '2026-03-10' }, '2026-03-09'), 0)
})
