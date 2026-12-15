const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const src = f => require(path.join(process.cwd(), 'src', f))
const { lateFee } = src('fees.js')

test('07 lateFee', () => {
  assert.equal(lateFee(0), 0)
  assert.equal(lateFee(5), 0)
  assert.equal(lateFee(6), 26)
  assert.equal(lateFee(10), 30)
  assert.equal(lateFee(80), 100)
  assert.equal(lateFee(200), 100)
})
