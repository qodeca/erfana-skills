const test = require('node:test')
const assert = require('node:assert/strict')
const { parse, bump } = require('../src/semver')

test('parse', () => {
  assert.deepEqual(parse('1.12.3'), { major: 1, minor: 12, patch: 3 })
  assert.throws(() => parse('1.2'), TypeError)
})

test('bump', () => {
  assert.equal(bump('1.2.3', 'major'), '2.0.0')
  assert.equal(bump('1.2.3', 'minor'), '1.3.0')
  assert.equal(bump('1.2.3', 'patch'), '1.2.4')
  assert.throws(() => bump('1.2.3', 'build'), RangeError)
})
