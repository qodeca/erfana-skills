'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { applyCode } = require('../src/discount')

test('SAVE20 takes 20% off from 100', () => {
  assert.equal(applyCode(120, 'SAVE20'), 96)
  assert.equal(applyCode(80, 'SAVE20'), 80)
})
