'use strict'
const test = require('node:test')
const assert = require('node:assert')
const { shippingCost } = require('../src/shipping')
test('free shipping over threshold', () => { assert.strictEqual(shippingCost(250, 'PL'), 0) })
test('abroad', () => { assert.ok(shippingCost(50, 'DE') > 0) })
