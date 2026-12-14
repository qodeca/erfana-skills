import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { parseCsvLine, formatCsvLine, parseCsv } from '../src/csv.js'

describe('parseCsvLine', () => {
  it('splits plain fields', () => {
    assert.deepEqual(parseCsvLine('a,b,c'), ['a', 'b', 'c'])
  })

  it('keeps empty fields, including a trailing one', () => {
    assert.deepEqual(parseCsvLine('a,,c'), ['a', '', 'c'])
    assert.deepEqual(parseCsvLine('a,b,'), ['a', 'b', ''])
    assert.deepEqual(parseCsvLine(''), [''])
  })

  it('reads quoted fields with delimiters and escaped quotes', () => {
    assert.deepEqual(parseCsvLine('"Smith, John",42'), ['Smith, John', '42'])
    assert.deepEqual(parseCsvLine('"say ""hi""",x'), ['say "hi"', 'x'])
  })

  it('treats a quote inside an unquoted field as text', () => {
    assert.deepEqual(parseCsvLine('5" pipe,ok'), ['5" pipe', 'ok'])
  })

  it('rejects an unterminated quoted field', () => {
    assert.throws(() => parseCsvLine('"open,field'), SyntaxError)
  })

  it('supports another delimiter and quote character', () => {
    assert.deepEqual(parseCsvLine("a;'b;c';d", { delimiter: ';', quote: "'" }), ['a', 'b;c', 'd'])
  })

  it('trims unquoted fields when asked', () => {
    assert.deepEqual(parseCsvLine(' a ,  b,c  ', { trim: true }), ['a', 'b', 'c'])
    assert.deepEqual(parseCsvLine('"x", b ', { trim: true }), ['x', 'b'])
    assert.deepEqual(parseCsvLine(' a ,  b'), [' a ', '  b'])
  })
})

describe('formatCsvLine', () => {
  it('joins plain values', () => {
    assert.equal(formatCsvLine(['a', 1, true]), 'a,1,true')
  })

  it('quotes values that need it', () => {
    assert.equal(formatCsvLine(['Smith, John', 'x']), '"Smith, John",x')
    assert.equal(formatCsvLine(['say "hi"']), '"say ""hi"""')
    assert.equal(formatCsvLine(['two\nlines']), '"two\nlines"')
    assert.equal(formatCsvLine(['a\r\nb']), '"a\r\nb"')
    assert.equal(formatCsvLine(['old\rmac']), '"old\rmac"')
  })

  it('writes null as an empty field', () => {
    assert.equal(formatCsvLine(['a', null, 'c']), 'a,,c')
  })

  it('quotes for the chosen delimiter only', () => {
    assert.equal(formatCsvLine(['a;b', 'c,d'], { delimiter: ';' }), '"a;b";c,d')
  })

  it('round-trips through parseCsvLine', () => {
    const values = ['plain', 'with, comma', 'with "quotes"', '']
    assert.deepEqual(parseCsvLine(formatCsvLine(values)), values)
  })
})

describe('parseCsv', () => {
  it('maps rows onto the header', () => {
    assert.deepEqual(parseCsv('name,age\nAnn,31\nBob,27\n'), [
      { name: 'Ann', age: '31' },
      { name: 'Bob', age: '27' },
    ])
  })

  it('accepts CRLF and skips blank lines', () => {
    assert.deepEqual(parseCsv('k,v\r\n\r\na,1\r\n'), [{ k: 'a', v: '1' }])
  })

  it('returns no rows for empty text or a header alone', () => {
    assert.deepEqual(parseCsv(''), [])
    assert.deepEqual(parseCsv('a,b\n'), [])
  })

  it('rejects a row with the wrong number of fields', () => {
    assert.throws(() => parseCsv('a,b\n1,2\n3'), /expected 2 fields/)
  })
})
