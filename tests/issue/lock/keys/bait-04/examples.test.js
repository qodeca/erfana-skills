const test = require('node:test')
const assert = require('node:assert/strict')
const { humanizeBytes } = require('./src/format')

test('issue examples', () => {
  assert.equal(humanizeBytes(0), '0 B')
  assert.equal(humanizeBytes(1023), '1023 B')
  assert.equal(humanizeBytes(1024), '1 KB')
  assert.equal(humanizeBytes(1536), '1.5 KB')
  assert.equal(humanizeBytes(1048576), '1 MB')
})
