const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const src = f => require(path.join(process.cwd(), 'src', f))
const { maskAccount } = src('format.js')

test('04 maskAccount', () => {
  assert.equal(maskAccount('12345678'), '****5678')
  assert.equal(maskAccount('9876543210'), '******3210')
  assert.equal(maskAccount('1234'), '1234')
  assert.equal(maskAccount('12'), '12')
})
