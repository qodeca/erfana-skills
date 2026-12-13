'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { formatInvoiceDate } = require('../src/dates')
const { renderInvoice } = require('../src/invoice')

test('pads day and month to two digits', () => {
  assert.equal(formatInvoiceDate(new Date(Date.UTC(2024, 0, 5))), '01/05/2024')
})

test('prints the dates customers expect', () => {
  assert.equal(formatInvoiceDate(new Date(Date.UTC(2024, 3, 3))), '04/03/2024')
  assert.equal(formatInvoiceDate(new Date(Date.UTC(2024, 11, 25))), '12/25/2024')
})

test('rejects an invalid date', () => {
  assert.throws(() => formatInvoiceDate(new Date('nope')), TypeError)
})

test('the invoice shows formatted dates', () => {
  const text = renderInvoice({ number: 'FV/2024/118', issued: new Date(Date.UTC(2024, 10, 2)), due: new Date(Date.UTC(2024, 10, 16)), totalCents: 123456, currency: 'EUR' })
  assert.match(text, /Issued: 11\/02\/2024/)
  assert.match(text, /Due: 11\/16\/2024/)
})
