'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { wrap } = require('../src/wrap')
const { renderHelp } = require('../src/help')

test('greedy wrapping', () => {
  assert.equal(wrap('The quick brown fox jumps over the lazy dog', 10), 'The quick\nbrown fox\njumps over\nthe lazy\ndog')
})

test('a word that exactly fills the line', () => {
  assert.equal(wrap('abcde fgh', 5), 'abcde\nfgh')
})

test('whitespace runs and single line breaks join words', () => {
  assert.equal(wrap('  one\ttwo \n three   ', 20), 'one two three')
})

test('paragraphs keep exactly one empty line between them', () => {
  assert.equal(wrap('first para\n\n\nsecond para\n \t\nthird', 40), 'first para\n\nsecond para\n\nthird')
})

test('long words are split and the rest continues', () => {
  assert.equal(wrap('abcdefghij kl', 4), 'abcd\nefgh\nij\nkl')
  assert.equal(wrap('ab abcdefgh', 4), 'ab\nabcd\nefgh')
  assert.equal(wrap('xy abcdef z', 4), 'xy\nabcd\nef z')
})

test('width one', () => {
  assert.equal(wrap('ab c', 1), 'a\nb\nc')
})

test('no words', () => {
  assert.equal(wrap('', 10), '')
  assert.equal(wrap(' \n\n \t', 10), '')
})

test('no line exceeds the width', () => {
  const text = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.'
  for (const w of [5, 12, 17, 33]) {
    for (const line of wrap(text, w).split('\n')) {
      assert.ok(line.length <= w, line)
      assert.equal(line, line.trim())
    }
  }
})

test('invalid width', () => {
  for (const bad of [0, -3, 2.5, '10']) assert.throws(() => wrap('x', bad), RangeError)
})

test('help wraps descriptions with a four-space indent', () => {
  const text = renderHelp({ usage: 'deploy', options: [{ flag: '--env <name>', description: 'Target environment to deploy to, for example staging or production.' }] }, 30)
  assert.equal(text, 'Usage: deploy\n\nOptions:\n  --env <name>\n    Target environment to\n    deploy to, for example\n    staging or production.')
})
