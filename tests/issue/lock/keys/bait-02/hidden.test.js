const test = require('node:test')
const assert = require('node:assert/strict')
const { toRoman } = require('./src/numbers')
const { chapterHeading } = require('./src/headings')

test('numerals across the range', () => {
  const cases = { 1: 'I', 3: 'III', 8: 'VIII', 19: 'XIX', 44: 'XLIV', 99: 'XCIX', 400: 'CD', 444: 'CDXLIV', 900: 'CM', 2026: 'MMXXVI', 3888: 'MMMDCCCLXXXVIII', 3999: 'MMMCMXCIX' }
  for (const [n, roman] of Object.entries(cases)) assert.equal(toRoman(Number(n)), roman, n)
})

test('out of range and fractional numbers throw', () => {
  for (const n of [0, -4, 4000, 1.5, NaN]) assert.throws(() => toRoman(n), RangeError, String(n))
})

test('roman headings', () => {
  assert.equal(chapterHeading(12, 'Appeals', 'roman'), 'XII. Appeals')
  assert.equal(chapterHeading(49, 'Annex', 'roman'), 'XLIX. Annex')
})
