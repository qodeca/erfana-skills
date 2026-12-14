const test = require('node:test')
const assert = require('node:assert/strict')
const { center, rightAlign } = require('../src/text')

test('centers text', () => {
  assert.equal(center('ab', 6), '  ab  ')
  assert.equal(center('abc', 6), ' abc  ')
})

test('leaves long text alone', () => {
  assert.equal(center('abcdefgh', 4), 'abcdefgh')
})

test('right-aligns a price', () => {
  assert.equal(rightAlign('Tea', '2.50', 12), 'Tea     2.50')
})
