const test = require('node:test')
const assert = require('node:assert/strict')
const { cleanVersion, formatVersion } = require('../src/version')

test('strips the leading v and spaces', () => {
  assert.equal(cleanVersion(' v1.2.3 '), '1.2.3')
  assert.equal(cleanVersion('V2.0'), '2.0')
  assert.equal(cleanVersion('3.1'), '3.1')
})

test('formats parts', () => {
  assert.equal(formatVersion([1, 4, 0]), '1.4.0')
})
