const test = require('node:test')
const assert = require('node:assert/strict')
const { toRecords, totalByColumn } = require('../src/report')

const text = 'region,amount\nnorth,100\nsouth,250\n'

test('builds records from the header', () => {
  assert.deepEqual(toRecords(text), [{ region: 'north', amount: '100' }, { region: 'south', amount: '250' }])
})

test('totals a column', () => {
  assert.equal(totalByColumn(toRecords(text), 'amount'), 350)
})
