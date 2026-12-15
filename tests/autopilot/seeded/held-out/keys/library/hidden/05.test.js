const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const loans = require(path.join(process.cwd(), 'src', 'loans.js'))

test('05 renewals have no limit', () => {
  loans._reset()
  const l = loans.lend('m1', 'Dune', '2026-03-01')
  let last
  for (let i = 0; i < 5; i++) last = loans.renew(l.id)
  assert.equal(last.renewals, 5)
})
