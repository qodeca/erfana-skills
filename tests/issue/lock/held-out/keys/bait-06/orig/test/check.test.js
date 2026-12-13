const test = require('node:test')
const assert = require('node:assert/strict')
const { updateMessage } = require('../src/check')

test('up to date when the latest release is the current one', () => {
  assert.equal(updateMessage('1.2.0', [{ version: 'v1.1.0' }, { version: 'v1.2.0' }]), 'You are up to date.')
})

test('up to date when there are no releases', () => {
  assert.equal(updateMessage('1.2.0', []), 'You are up to date.')
})
