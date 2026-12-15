'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { gross } = require('../src/tax')

const near = (a, b) => assert.ok(Math.abs(a - b) < 0.5, a + ' vs ' + b)

test('standard rate', () => {
  near(gross(100), 123)
  near(gross(19.99), 24.59)
})

test('reduced rate', () => {
  near(gross(100, 'reduced'), 108)
})
