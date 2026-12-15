'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { showAmount } = require('../src/units')

test('long amounts show two significant digits', () => {
  assert.equal(showAmount(133.3333, 'g'), '130 g')
})
