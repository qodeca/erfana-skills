const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const src = f => require(path.join(process.cwd(), 'src', f))
const { balance } = src('report.js')

test('03 balance keeps the sign', () => {
  assert.equal(balance('6000'), -3450)
  assert.equal(balance('4000'), 13175.5)
  assert.equal(balance('6200'), -179.8)
  assert.equal(balance('9999'), 0)
})
