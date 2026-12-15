'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { showAmount } = require('../src/units')

test('an amount shows with its unit', () => {
  assert.equal(showAmount(2, 'g'), '2 g')
})
