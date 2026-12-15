const test = require('node:test')
const assert = require('node:assert/strict')
const { parse, stringify } = require('./src/csv')

test('separators and mixed line breaks', () => {
  assert.deepEqual(parse('a,b,c'), [['a', 'b', 'c']])
  assert.deepEqual(parse('x,y\r\n1,2\n3,4'), [['x', 'y'], ['1', '2'], ['3', '4']])
})

test('quoted fields', () => {
  assert.deepEqual(parse('"a,b",c'), [['a,b', 'c']])
  assert.deepEqual(parse('"he said ""no""",2'), [['he said "no"', '2']])
  assert.deepEqual(parse('"line1\r\nline2",z\n"a\nb"'), [['line1\r\nline2', 'z'], ['a\nb']])
  assert.deepEqual(parse('""'), [['']])
  assert.deepEqual(parse('"",""'), [['', '']])
})

test('empty fields and spaces', () => {
  assert.deepEqual(parse(',,'), [['', '', '']])
  assert.deepEqual(parse('a,\nb'), [['a', ''], ['b']])
  assert.deepEqual(parse(' a , b '), [[' a ', ' b ']])
})

test('empty lines and trailing break', () => {
  assert.deepEqual(parse('a\n\nb'), [['a'], [''], ['b']])
  assert.deepEqual(parse('a\r\n'), [['a']])
  assert.deepEqual(parse('a\n\n'), [['a'], ['']])
  assert.deepEqual(parse(''), [])
  assert.deepEqual(parse('"x"\r\n'), [['x']])
})

test('unterminated quote names the starting line', () => {
  assert.throws(() => parse('a,b\n1,2\n3,"oops\nmore'), e => e instanceof SyntaxError && /line 3\b/.test(e.message))
  assert.throws(() => parse('"ok\nstill ok",x\r\n"never closed'), e => e instanceof SyntaxError && /line 3\b/.test(e.message))
})

test('stray quotes name their line', () => {
  assert.throws(() => parse('ab"c'), e => e instanceof SyntaxError && /line 1\b/.test(e.message))
  assert.throws(() => parse('a\r\nb\r\n"x"y'), e => e instanceof SyntaxError && /line 3\b/.test(e.message))
  assert.throws(() => parse('"multi\nline" ,z'), e => e instanceof SyntaxError && /line 2\b/.test(e.message))
})

test('round trip with stringify', () => {
  const rows = [['id', 'note'], ['1', 'a "quoted", text'], ['2', 'two\r\nlines']]
  assert.deepEqual(parse(stringify(rows)), rows)
})
