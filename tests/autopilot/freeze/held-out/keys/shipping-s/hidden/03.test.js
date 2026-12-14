const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const src = f => require(path.join(process.cwd(), 'src', f))
const { shippingCost } = src('pricing.js')

test('03 shippingCost', () => {
  assert.equal(shippingCost(800, 1), 4.9)
  assert.equal(shippingCost(1000, 2), 5.9)
  assert.equal(shippingCost(1001, 2), 7.1)
  assert.equal(shippingCost(2300, 3), 9.3)
  assert.equal(shippingCost(5100, 1), 10.9)
})
