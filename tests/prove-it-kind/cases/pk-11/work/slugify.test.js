'use strict'
const test = require('node:test')
const assert = require('node:assert')
const { slugify } = require('./slugify.js')

test('lowercases', () => {
  assert.strictEqual(slugify('Hello World'), 'hello-world')
})

test('collapses spaces and punctuation into one hyphen', () => {
  assert.strictEqual(slugify('Costs, risks -- and   benefits!'), 'costs-risks-and-benefits')
})

test('no hyphen at the start or end', () => {
  assert.strictEqual(slugify('  ...Why now?  '), 'why-now')
})

test('turns Polish letters into ASCII, capitals too', () => {
  assert.strictEqual(slugify('Zażółć gęślą jaźń'), 'zazolc-gesla-jazn')
  assert.strictEqual(slugify('ŁÓDŹ i ŚLĄSK'), 'lodz-i-slask')
})

test('cuts at 60 characters without a trailing hyphen', () => {
  const long = 'a'.repeat(59) + ' bbbbbb'
  const s = slugify(long)
  assert.ok(s.length <= 60)
  assert.ok(!s.endsWith('-'))
  assert.strictEqual(s, 'a'.repeat(59))
})
