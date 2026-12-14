const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const src = f => require(path.join(process.cwd(), 'src', f))
const { topAccounts } = src('report.js')

test('06 topAccounts largest first', () => {
  assert.deepEqual(topAccounts(2), ['4000', '6000'])
  assert.deepEqual(topAccounts(3), ['4000', '6000', '4100'])
  assert.equal(topAccounts(1).length, 1)
})
