const { test } = require('node:test')
const assert = require('node:assert/strict')
const { parseIsoWeek } = require('../src/isoweek.js')

test('a week without a weekday means its Monday', () => {
  assert.equal(parseIsoWeek('2021-W10').toISOString(), '2021-03-08T00:00:00.000Z')
})
