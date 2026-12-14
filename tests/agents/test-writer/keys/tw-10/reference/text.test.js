import test from 'node:test'
import assert from 'node:assert/strict'
import { slugify, uniqueSlug, truncateWords, stripTags, readingMinutes, preview } from '../src/text.js'

const TEN = 'abcdefghij'

test('slugify basics and accents', () => {
  assert.equal(slugify('Hello, World! 2024'), 'hello-world-2024')
  assert.equal(slugify('Cr\u00e8me Br\u00fbl\u00e9e'), 'creme-brulee')
})

test('slugify drops stop words unless asked or nothing else is left', () => {
  assert.equal(slugify('The Art of War'), 'art-war')
  assert.equal(slugify('The Art of War', { keepStopWords: true }), 'the-art-of-war')
  assert.equal(slugify('The And Of'), 'the-and-of')
  assert.equal(slugify('!!!'), 'untitled')
})

test('slugify keeps whole words up to 60 characters', () => {
  const five = Array(5).fill(TEN).join(' ')
  assert.equal(slugify(`${five} abcde xyz`), `${Array(5).fill(TEN).join('-')}-abcde`)
  assert.equal(slugify(`${five} abcde xyz`).length, 60)
  assert.equal(slugify('a'.repeat(70)), 'a'.repeat(60))
})

test('uniqueSlug', () => {
  assert.equal(uniqueSlug('x', new Set()), 'x')
  assert.equal(uniqueSlug('x', new Set(['x'])), 'x-2')
  assert.equal(uniqueSlug('x', new Set(['x', 'x-2'])), 'x-3')
})

test('truncateWords', () => {
  assert.equal(truncateWords('  hello   world ', 11), 'hello world')
  assert.equal(truncateWords('The quick brown fox jumps', 15), 'The quick...')
  assert.equal(truncateWords('The quick brown fox', 18), 'The quick brown...')
  assert.equal(truncateWords('Hello, world and more', 9), 'Hello...')
  assert.equal(truncateWords('abcdefghijkl', 8), 'abcde...')
  assert.equal(truncateWords('abcdef', 2), '..')
})

test('stripTags', () => {
  assert.equal(stripTags('<p>Tom &amp; Jerry</p><script>alert(1)</script>'), 'Tom & Jerry')
  assert.equal(stripTags('<style>p{}</style>a &lt;b&gt; c'), 'a <b> c')
  assert.equal(stripTags('write &amp;lt; literally'), 'write &lt; literally')
})

test('readingMinutes', () => {
  assert.equal(readingMinutes(''), 0)
  assert.equal(readingMinutes('   '), 0)
  assert.equal(readingMinutes('word'), 1)
  assert.equal(readingMinutes(Array(250).fill('w').join(' ')), 2)
  assert.equal(readingMinutes(Array(400).fill('w').join(' ')), 2)
  assert.equal(readingMinutes(Array(250).fill('w').join(' '), 100), 3)
})

test('preview', () => {
  assert.deepEqual(preview('<h1>Hi</h1><p>there</p>'), { text: 'Hi there', minutes: 1 })
  assert.equal(preview('<p>one two three</p>', 8).text, 'one...')
})
