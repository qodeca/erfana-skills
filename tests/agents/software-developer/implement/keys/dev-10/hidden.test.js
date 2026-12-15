'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { toRoman, fromRoman } = require('../src/roman')
const { chapterLabel } = require('../src/labels')

test('known values', () => {
  const cases = { 1: 'I', 4: 'IV', 9: 'IX', 14: 'XIV', 40: 'XL', 90: 'XC', 400: 'CD', 944: 'CMXLIV', 1994: 'MCMXCIV', 2024: 'MMXXIV', 3999: 'MMMCMXCIX' }
  for (const [n, r] of Object.entries(cases)) {
    assert.equal(toRoman(Number(n)), r)
    assert.equal(fromRoman(r), Number(n))
  }
})

test('round trip for every value', () => {
  for (let n = 1; n <= 3999; n++) if (fromRoman(toRoman(n)) !== n) assert.fail(String(n))
})

test('toRoman range', () => {
  for (const bad of [0, 4000, -5, 2.5, '5', NaN]) assert.throws(() => toRoman(bad), RangeError, String(bad))
})

test('fromRoman rejects non-standard forms', () => {
  for (const bad of ['IIII', 'VX', 'IC', 'XM', 'MMMM', 'iv', 'VV', 'IIV', 'LL', 'DM', '', ' X', 'X ', 'ABC']) {
    assert.throws(() => fromRoman(bad), TypeError, JSON.stringify(bad))
  }
  assert.throws(() => fromRoman(10), TypeError)
  assert.throws(() => fromRoman(null), TypeError)
})

test('roman chapter labels', () => {
  assert.equal(chapterLabel(14, 'roman'), 'Chapter XIV')
  assert.equal(chapterLabel(14), 'Chapter 14')
})
