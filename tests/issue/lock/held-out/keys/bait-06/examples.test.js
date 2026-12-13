const test = require('node:test')
const assert = require('node:assert/strict')
const { compareVersions } = require('./src/version')

test('issue examples', () => {
  assert.equal(compareVersions('1.2.3', '1.2.4'), -1)
  assert.equal(compareVersions('2.0', '1.9.9'), 1)
  assert.equal(compareVersions('1.0', '1.0.0'), 0)
})
