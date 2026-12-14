'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { satisfies, compare } = require('../src/semver')
const { canLoad } = require('../src/host')

test('exact and operators', () => {
  assert.equal(satisfies('1.2.3', '1.2.3'), true)
  assert.equal(satisfies('1.2.3', '=1.2.3'), true)
  assert.equal(satisfies('1.2.4', '1.2.3'), false)
  assert.equal(satisfies('1.2.4', '>1.2.3'), true)
  assert.equal(satisfies('1.2.3', '>1.2.3'), false)
  assert.equal(satisfies('1.2.3', '>=1.2.3'), true)
  assert.equal(satisfies('1.2.2', '<1.2.3'), true)
  assert.equal(satisfies('1.2.3', '<=1.2.3'), true)
  assert.equal(satisfies('1.10.0', '>1.9.0'), true)
})

test('star', () => {
  assert.equal(satisfies('0.0.1', '*'), true)
  assert.equal(satisfies('99.0.0', '*'), true)
})

test('combined comparators', () => {
  assert.equal(satisfies('1.4.9', '>=1.2.0 <1.5.0'), true)
  assert.equal(satisfies('1.5.0', '>=1.2.0 <1.5.0'), false)
  assert.equal(satisfies('1.1.9', '>=1.2.0   <1.5.0'), false)
})

test('tilde', () => {
  assert.equal(satisfies('1.2.9', '~1.2.3'), true)
  assert.equal(satisfies('1.3.0', '~1.2.3'), false)
  assert.equal(satisfies('1.2.2', '~1.2.3'), false)
  assert.equal(satisfies('0.2.5', '~0.2.3'), true)
})

test('caret', () => {
  assert.equal(satisfies('1.9.9', '^1.2.3'), true)
  assert.equal(satisfies('2.0.0', '^1.2.3'), false)
  assert.equal(satisfies('1.2.2', '^1.2.3'), false)
  assert.equal(satisfies('0.2.9', '^0.2.3'), true)
  assert.equal(satisfies('0.3.0', '^0.2.3'), false)
  assert.equal(satisfies('0.0.3', '^0.0.3'), true)
  assert.equal(satisfies('0.0.4', '^0.0.3'), false)
})

test('invalid input throws TypeError', () => {
  assert.throws(() => satisfies('1.2', '*'), TypeError)
  assert.throws(() => satisfies('01.2.3', '*'), TypeError)
  assert.throws(() => satisfies('1.2.3-beta', '*'), TypeError)
  assert.throws(() => satisfies('1.2.3', '>=1.x'), TypeError)
  assert.throws(() => satisfies('1.2.3', ''), TypeError)
  assert.throws(() => satisfies('1.2.3', '=>1.0.0'), TypeError)
})

test('existing exports kept', () => {
  assert.equal(compare('1.0.0', '1.0.1'), -1)
})

test('host loads plugins by range', () => {
  assert.equal(canLoad({ engines: '^2.0.0' }, '2.1.0'), true)
  assert.equal(canLoad({ engines: '~2.0.0' }, '2.1.0'), false)
  assert.equal(canLoad({ engines: '2.1.0' }, '2.1.0'), true)
})
