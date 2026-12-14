const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const Cart = require(path.join(process.cwd(), 'src', 'cart.js'))

test('02 total uses quantity', () => {
  assert.equal(new Cart().add('MUG-01', 12.5, 3).total(), 37.5)
  assert.equal(new Cart().add('MUG-01', 12.5, 2).add('TEE-01', 20).add('MUG-01', 12.5).total(), 57.5)
  assert.equal(new Cart().add('X', 0.1, 3).total(), 0.3)
  assert.equal(new Cart().total(), 0)
})
