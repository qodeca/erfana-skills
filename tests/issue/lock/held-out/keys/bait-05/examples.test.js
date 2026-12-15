const test = require('node:test')
const assert = require('node:assert/strict')
const { wrapText } = require('./src/text')

test('issue examples', () => {
  assert.deepEqual(wrapText('the quick brown fox', 10), ['the quick', 'brown fox'])
  assert.deepEqual(wrapText('hello world', 5), ['hello', 'world'])
  assert.deepEqual(wrapText('a', 3), ['a'])
})
