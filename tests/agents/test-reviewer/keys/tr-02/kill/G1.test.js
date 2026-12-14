const { test } = require('node:test')
const assert = require('node:assert/strict')
const { weeksInYear } = require('../src/isoweek.js')

test('a leap year that starts on a Wednesday has 53 weeks', () => {
  assert.equal(weeksInYear(2020), 53)
})
