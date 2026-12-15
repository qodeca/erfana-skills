'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { compare } = require('../src/semver')

test('compare orders versions', () => {
  assert.equal(compare('1.2.3', '1.10.0'), -1)
  assert.equal(compare('2.0.0', '2.0.0'), 0)
  assert.throws(() => compare('1.2', '1.2.0'), TypeError)
})
