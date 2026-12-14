const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const src = f => require(path.join(process.cwd(), 'src', f))
const { formatRate } = src('format.js')

test('01 formatRate', () => {
  assert.equal(formatRate(0.0525), '5.25%')
  assert.equal(formatRate(0.06), '6.00%')
  assert.equal(formatRate(0), '0.00%')
  assert.equal(formatRate(0.1), '10.00%')
})
