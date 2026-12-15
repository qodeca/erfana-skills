const test = require('node:test')
const assert = require('node:assert/strict')
const t = require('../src/text')

test('slugify strips accents and punctuation', () => {
  assert.equal(t.slugify('Hello World'), 'hello-world')
  assert.equal(t.slugify('  Café au lait: 3 recipes!  '), 'cafe-au-lait-3-recipes')
  assert.equal(t.slugify('a -- b'), 'a-b')
})

test('truncate cuts at a word boundary and fits in max', () => {
  assert.equal(t.truncate('short', 10), 'short')
  assert.equal(t.truncate('The quick brown fox jumps', 15), 'The quick...')
  assert.ok(t.truncate('The quick brown fox jumps', 15).length <= 15)
  assert.equal(t.truncate('Supercalifragilistic', 10), 'Superca...')
})

test('titleCase keeps small words lower except first and last', () => {
  assert.equal(t.titleCase('the lord of the rings'), 'The Lord of the Rings')
  assert.equal(t.titleCase('what are you looking at'), 'What Are You Looking At')
  assert.equal(t.titleCase('war and peace'), 'War and Peace')
})

test('reading time', () => {
  assert.equal(t.wordCount(' one two  three '), 3)
  assert.equal(t.readingMinutes('word '.repeat(450)), 3)
  assert.equal(t.readingMinutes(''), 1)
})
