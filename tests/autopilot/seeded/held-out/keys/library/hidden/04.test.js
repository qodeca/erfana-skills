const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const { findMembers } = require(path.join(process.cwd(), 'src', 'members.js'))

test('04 search ignores case', () => {
  assert.deepEqual(findMembers('novak'), ['m1'])
  assert.deepEqual(findMembers('BARTEK'), ['m2'])
  assert.deepEqual(findMembers('cArLa d'), ['m3'])
  assert.deepEqual(findMembers('Alice'), ['m1'])
  assert.deepEqual(findMembers('zz'), [])
})
