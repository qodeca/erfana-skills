const test = require('node:test')
const assert = require('node:assert/strict')
const { stringifyField, stringify } = require('../src/csv')

test('quotes only when needed', () => {
  assert.equal(stringifyField('plain'), 'plain')
  assert.equal(stringifyField('a,b'), '"a,b"')
  assert.equal(stringifyField('say "hi"'), '"say ""hi"""')
})

test('rows joined with CRLF', () => {
  assert.equal(stringify([['a', 'b'], ['1', '2']]), 'a,b\r\n1,2')
})
