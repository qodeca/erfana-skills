'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { parseCsv } = require('../src/csv')
const { importCustomers } = require('../src/import')

test('quoted fields with commas, quotes and line breaks', () => {
  assert.deepEqual(parseCsv('name,note\n"Smith, John","said ""hi""\nthen left"\n'), [['name', 'note'], ['Smith, John', 'said "hi"\nthen left']])
})

test('CRLF and LF records', () => {
  assert.deepEqual(parseCsv('a,b\r\nc,d\ne,f'), [['a', 'b'], ['c', 'd'], ['e', 'f']])
})

test('one trailing line break adds no record, two add one empty record', () => {
  assert.deepEqual(parseCsv('a\n'), [['a']])
  assert.deepEqual(parseCsv('a\r\n'), [['a']])
  assert.deepEqual(parseCsv('a\n\n'), [['a'], ['']])
})

test('empty fields and empty lines', () => {
  assert.deepEqual(parseCsv('a,,b'), [['a', '', 'b']])
  assert.deepEqual(parseCsv(',\n'), [['', '']])
  assert.deepEqual(parseCsv('a\n\nb'), [['a'], [''], ['b']])
  assert.deepEqual(parseCsv('""'), [['']])
})

test('empty text', () => {
  assert.deepEqual(parseCsv(''), [])
})

test('quotes inside an unquoted field are literal', () => {
  assert.deepEqual(parseCsv('5" pipe,x'), [['5" pipe', 'x']])
})

test('unterminated quote', () => {
  assert.throws(() => parseCsv('a,"open\nb'), err => err instanceof SyntaxError && err.message === 'Unterminated quoted field')
})

test('import uses the parser', () => {
  assert.deepEqual(importCustomers('id,name\r\n7,"Smith, John"\r\n'), [{ id: '7', name: 'Smith, John' }])
})
