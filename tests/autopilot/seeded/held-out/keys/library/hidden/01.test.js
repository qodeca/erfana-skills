const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const loans = require(path.join(process.cwd(), 'src', 'loans.js'))

test('01 at most two renewals', () => {
  loans._reset()
  const l = loans.lend('m1', 'Dune', '2026-03-01')
  loans.renew(l.id)
  const second = loans.renew(l.id)
  assert.throws(() => loans.renew(l.id), err => err instanceof Error && /renewal limit reached/.test(err.message))
  assert.deepEqual(loans.all()[0], second)
  assert.equal(second.renewals, 2)
})
