const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const src = f => require(path.join(process.cwd(), 'src', f))
const { accountName } = src('accounts.js')

test('02 accountName', () => {
  assert.equal(accountName('9999'), 'Unknown (9999)')
  assert.equal(accountName('1234'), 'Unknown (1234)')
  assert.equal(accountName('6000'), 'Rent')
  assert.equal(accountName('4100'), 'Training income')
})
