const test = require('node:test')
const assert = require('node:assert/strict')
const { parse, parseObjects, stringify } = require('../src/csv')

test('plain rows', () => {
  assert.deepEqual(parse('a,b\n1,2'), [['a', 'b'], ['1', '2']])
})

test('empty cells', () => {
  assert.deepEqual(parse('a,,c'), [['a', '', 'c']])
})

test('quoted cell with a comma', () => {
  assert.deepEqual(parse('name,city\n"Doe, Jane",Oslo'), [['name', 'city'], ['Doe, Jane', 'Oslo']])
})

test('doubled quotes inside quotes', () => {
  assert.deepEqual(parse('"say ""hi""",x'), [['say "hi"', 'x']])
})

test('quoted cell with a newline', () => {
  assert.deepEqual(parse('"line 1\nline 2",x'), [['line 1\nline 2', 'x']])
})

test('windows line endings and a trailing newline', () => {
  assert.deepEqual(parse('a,b\r\n1,2\r\n'), [['a', 'b'], ['1', '2']])
})

test('objects', () => {
  assert.deepEqual(parseObjects('id,name\n1,"Smith, A"\n'), [{ id: '1', name: 'Smith, A' }])
})

test('stringify round-trips', () => {
  const rows = [['a', 'b,c'], ['say "hi"', 'x\ny']]
  assert.deepEqual(parse(stringify(rows)), rows)
})
