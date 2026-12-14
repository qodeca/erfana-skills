const test = require('node:test')
const assert = require('node:assert/strict')
const { truncate } = require('./src/truncate')
const { notificationPreview } = require('./src/preview')

test('default marker unchanged', () => {
  assert.equal(truncate('hello world', 8), 'hello...')
  assert.equal(truncate('abcdefghij', 6), 'abc...')
  assert.equal(truncate('abc', 3), 'abc')
})

test('custom markers', () => {
  assert.equal(truncate('hello world', 8, { omission: '~' }), 'hello w~')
  assert.equal(truncate('hello world', 8, { omission: '' }), 'hello wo')
  assert.equal(truncate('abcdefghij', 6, { omission: '[more]' }), '[more]')
  assert.equal(truncate('abcdefghij', 5, { omission: '..' }), 'abc..')
  assert.equal(truncate('abcdefghij', 4, {}), 'a...')
})

test('a marker longer than max throws only when cutting', () => {
  assert.throws(() => truncate('abcdef', 2, { omission: '...' }), RangeError)
  assert.equal(truncate('ab', 2, { omission: '.....' }), 'ab')
})

test('preview unchanged', () => {
  assert.equal(notificationPreview({ sender: 'Bo', body: 'y'.repeat(50) }), 'Bo: ' + 'y'.repeat(37) + '...')
})
