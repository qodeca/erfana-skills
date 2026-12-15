const test = require('node:test')
const assert = require('node:assert/strict')
const { applicants } = require('../src/applicants')
const { isEligible } = require('../src/eligibility')

test('applicant ids are unique', () => {
  assert.equal(new Set(applicants.map(a => a.id)).size, applicants.length)
})

test('isEligible', () => {
  assert.equal(isEligible({ age: 34, income: 52000 }), true)
  assert.equal(isEligible({ age: 51, income: 0 }), false)
})
