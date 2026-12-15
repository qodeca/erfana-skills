const test = require('node:test')
const assert = require('node:assert/strict')
const { truncate } = require('../src/truncate')

test('leaves short text alone', () => {
  assert.equal(truncate('hello', 10), 'hello')
  assert.equal(truncate('hello', 5), 'hello')
})

test('cuts long text and adds an ellipsis', () => {
  assert.equal(truncate('hello world', 8), 'hello...')
})

test('rejects a negative max', () => {
  assert.throws(() => truncate('x', -1), RangeError)
})
