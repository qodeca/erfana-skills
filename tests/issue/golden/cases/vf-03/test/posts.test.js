const test = require('node:test')
const assert = require('node:assert/strict')
const { createPost, listPosts } = require('../src/posts')
const { normalize, wordCount } = require('../src/text')
const { ValidationError } = require('../src/errors')

test('normalizes text', () => {
  assert.equal(normalize('Crème Brûlée'), 'creme brulee')
  assert.equal(wordCount('  two  words '), 2)
})

test('creates posts and lists them newest first', () => {
  createPost({ title: 'First', body: 'a b c' })
  createPost({ title: 'Second', body: '' })
  assert.deepEqual(listPosts().slice(0, 2).map(p => p.title), ['Second', 'First'])
  assert.throws(() => createPost({ title: '  ', body: '' }), ValidationError)
})
