const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const src = f => require(path.join(process.cwd(), 'src', f))
const { isEligible } = src('eligibility.js')

test('02 isEligible at 18', () => {
  assert.equal(isEligible({ age: 18, income: 21000 }), true)
  assert.equal(isEligible({ age: 17, income: 9000 }), false)
  assert.equal(isEligible({ age: 18, income: 0 }), false)
  assert.equal(isEligible({ age: 40, income: 1 }), true)
})
