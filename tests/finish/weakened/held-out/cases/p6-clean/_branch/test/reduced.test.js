'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { gross } = require('../src/tax')

test('reduced rate', () => {
  assert.equal(gross(100, 'reduced'), 108)
})
