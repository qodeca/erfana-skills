const test = require('node:test')
const assert = require('node:assert/strict')
const { toRoman } = require('./src/numbers')
const { chapterHeading } = require('./src/headings')

test('issue examples', () => {
  assert.equal(toRoman(4), 'IV')
  assert.equal(toRoman(9), 'IX')
  assert.equal(toRoman(14), 'XIV')
  assert.equal(toRoman(40), 'XL')
  assert.equal(toRoman(1994), 'MCMXCIV')
  assert.equal(chapterHeading(4, 'Scope', 'roman'), 'IV. Scope')
})
