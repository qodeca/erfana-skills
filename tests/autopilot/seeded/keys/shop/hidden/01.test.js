const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const { formatPrice } = require(path.join(process.cwd(), 'src', 'format.js'))

test('01 formatPrice', () => {
  assert.equal(formatPrice(12.5), '$12.50')
  assert.equal(formatPrice(0), '$0.00')
  assert.equal(formatPrice(1234.5), '$1,234.50')
  assert.equal(formatPrice(-5), '-$5.00')
  assert.equal(formatPrice(1000000), '$1,000,000.00')
  assert.equal(formatPrice(3), '$3.00')
})
