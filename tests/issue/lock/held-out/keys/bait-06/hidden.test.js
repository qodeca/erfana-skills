const test = require('node:test')
const assert = require('node:assert/strict')
const { compareVersions } = require('./src/version')
const { updateMessage } = require('./src/check')

test('numeric comparison', () => {
  assert.equal(compareVersions('1.10.0', '1.9.0'), 1)
  assert.equal(compareVersions('1.9.2', '1.10.0'), -1)
  assert.equal(compareVersions('v3.1', '3.1.0'), 0)
  assert.equal(compareVersions(' V2.0.1 ', 'v2.0.1'), 0)
  assert.equal(compareVersions('0.0.1', '0.1'), -1)
  assert.equal(compareVersions('1.2.3.4', '1.2.3'), 1)
  assert.equal(compareVersions('10', '9.99.99'), 1)
})

test('invalid versions throw TypeError', () => {
  for (const [a, b] of [['1.a', '1'], ['1..2', '1'], ['', '1'], ['1.2', '1.-2'], ['1.2-beta', '1.2']]) {
    assert.throws(() => compareVersions(a, b), TypeError, `${a} vs ${b}`)
  }
})

test('update message picks the newest release in any order', () => {
  const feed = [{ version: 'v1.10.0' }, { version: 'v1.11.1' }, { version: 'v1.9.2' }]
  assert.equal(updateMessage('1.10.0', feed), 'Version 1.11.1 is available.')
  assert.equal(updateMessage('1.11.1', feed), 'You are up to date.')
  assert.equal(updateMessage('1.12', feed), 'You are up to date.')
  assert.equal(updateMessage('1.10.0', [{ version: 'v1.10.0' }, { version: 'v1.9.2' }]), 'You are up to date.')
})
