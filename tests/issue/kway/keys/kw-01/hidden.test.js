const test = require('node:test')
const assert = require('node:assert/strict')
const { compare, sort, parse, bump } = require('./src/semver')

test('core parts compare numerically', () => {
  assert.equal(compare('1.10.0', '1.9.0'), 1)
  assert.equal(compare('2.0.0', '10.0.0'), -1)
  assert.equal(compare('1.2.3', '1.2.3'), 0)
  assert.equal(compare('0.0.9', '0.1.0'), -1)
})

test('a pre-release is lower than the release', () => {
  assert.equal(compare('3.1.0-x', '3.1.0'), -1)
  assert.equal(compare('3.1.0', '3.1.0-x'), 1)
  assert.equal(compare('3.1.0-zzz', '3.0.9'), 1)
})

test('pre-release identifiers', () => {
  assert.equal(compare('1.0.0-rc.10', '1.0.0-rc.9'), 1)
  assert.equal(compare('1.0.0-9', '1.0.0-a'), -1)
  assert.equal(compare('1.0.0-1000', '1.0.0-alpha'), -1)
  assert.equal(compare('1.0.0-Beta', '1.0.0-alpha'), -1)
  assert.equal(compare('1.0.0-a-b', '1.0.0-a'), 1)
  assert.equal(compare('1.0.0-alpha.1', '1.0.0-alpha'), 1)
  assert.equal(compare('1.0.0-alpha.beta', '1.0.0-alpha.1'), 1)
  assert.equal(compare('1.0.0-0', '1.0.0-0'), 0)
})

test('build metadata is ignored', () => {
  assert.equal(compare('1.0.0+20260101', '1.0.0+build.7'), 0)
  assert.equal(compare('1.0.0-rc.1+001', '1.0.0-rc.1'), 0)
  assert.equal(compare('1.0.0+zzz', '1.0.1'), -1)
})

test('invalid versions throw TypeError', () => {
  for (const bad of ['1.0', '1.0.0-', '1.0.0-a..b', '01.0.0', '1.00.0', '1.0.0-02', '1.0.0+', '1.0.0-a_b', 'v1.0.0', ' 1.0.0', '1.0.0+a..b']) {
    assert.throws(() => compare(bad, '1.0.0'), TypeError, bad)
  }
  assert.throws(() => compare('1.0.0', 1), TypeError)
  assert.equal(compare('1.0.0-0a', '1.0.0-0b'), -1)
  assert.equal(compare('1.0.0+007', '1.0.0'), 0)
})

test('sort', () => {
  const input = ['1.0.0', '1.0.0-rc.1', '1.0.0-beta.11', '1.0.0-beta.2', '1.0.0-beta', '1.0.0-alpha.beta', '1.0.0-alpha.1', '1.0.0-alpha']
  const copy = input.slice()
  assert.deepEqual(sort(input), ['1.0.0-alpha', '1.0.0-alpha.1', '1.0.0-alpha.beta', '1.0.0-beta', '1.0.0-beta.2', '1.0.0-beta.11', '1.0.0-rc.1', '1.0.0'])
  assert.deepEqual(input, copy)
  assert.deepEqual(sort(['2.0.0+b', '1.0.0', '2.0.0+a', '2.0.0']), ['1.0.0', '2.0.0+b', '2.0.0+a', '2.0.0'])
  assert.throws(() => sort(['1.0.0', '1.0']), TypeError)
})

test('existing helpers unchanged', () => {
  assert.throws(() => parse('1.0.0-rc.1'), TypeError)
  assert.equal(bump('1.9.9', 'minor'), '1.10.0')
})
