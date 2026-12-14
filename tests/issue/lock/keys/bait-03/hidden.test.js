const test = require('node:test')
const assert = require('node:assert/strict')
const { parseCsvLine } = require('./src/csv')
const { toRecords, totalByColumn } = require('./src/report')

test('quoted fields', () => {
  assert.deepEqual(parseCsvLine('"",x'), ['', 'x'])
  assert.deepEqual(parseCsvLine('"a,b,c"'), ['a,b,c'])
  assert.deepEqual(parseCsvLine('x,"y"'), ['x', 'y'])
  assert.deepEqual(parseCsvLine('one,"two ""2""",three,"4,5"'), ['one', 'two "2"', 'three', '4,5'])
  assert.deepEqual(parseCsvLine('"""quoted"""'), ['"quoted"'])
})

test('plain fields and trailing comma', () => {
  assert.deepEqual(parseCsvLine('p,q'), ['p', 'q'])
  assert.deepEqual(parseCsvLine('a,b,'), ['a', 'b', ''])
  assert.deepEqual(parseCsvLine(''), [''])
})

test('unclosed quote throws', () => {
  assert.throws(() => parseCsvLine('a,"b'), /unclosed quote/)
  assert.throws(() => parseCsvLine('"x""'), /unclosed quote/)
})

test('records with a quoted customer name', () => {
  const recs = toRecords('customer,amount\n"Smith, Jones & Co",120\nAcme,30\n')
  assert.deepEqual(recs[0], { customer: 'Smith, Jones & Co', amount: '120' })
  assert.equal(totalByColumn(recs, 'amount'), 150)
})
