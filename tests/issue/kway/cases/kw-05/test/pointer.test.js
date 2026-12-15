const test = require('node:test')
const assert = require('node:assert/strict')
const { escapeToken, compile } = require('../src/pointer')

test('escapeToken', () => {
  assert.equal(escapeToken('a/b'), 'a~1b')
  assert.equal(escapeToken('m~n'), 'm~0n')
})

test('compile', () => {
  assert.equal(compile([]), '')
  assert.equal(compile(['servers', 0, 'host/name']), '/servers/0/host~1name')
})
