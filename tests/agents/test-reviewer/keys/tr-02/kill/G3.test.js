const { test } = require('node:test')
const assert = require('node:assert/strict')
const { parseIsoWeek } = require('../src/isoweek.js')

test('week 00 is rejected', () => {
  assert.throws(() => parseIsoWeek('2021-W00-1'), RangeError)
})
