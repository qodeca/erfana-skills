'use strict'
const test = require('node:test')
const assert = require('node:assert')
const { applyCoupon } = require('../src/coupons')
test('percent coupon', () => {
  const r = applyCoupon(100, { percent: 10 })
  assert.ok(r < 100)
})
test('no coupon', () => { assert.strictEqual(applyCoupon(80), 80) })
