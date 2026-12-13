const test = require('node:test')
const assert = require('node:assert/strict')
const { parseCsvLine, parseCsv } = require('../src/csv')

test('splits simple fields', () => {
  assert.deepEqual(parseCsvLine('a,b,c'), ['a', 'b', 'c'])
})

test('keeps empty fields', () => {
  assert.deepEqual(parseCsvLine('a,,b'), ['a', '', 'b'])
})

test('parses several lines and skips blank ones', () => {
  assert.deepEqual(parseCsv('x,y\n1,2\n\n3,4\n'), [['x', 'y'], ['1', '2'], ['3', '4']])
})
