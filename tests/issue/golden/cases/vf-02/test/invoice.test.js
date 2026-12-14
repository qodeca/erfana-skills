const test = require('node:test')
const assert = require('node:assert/strict')
const { createInvoice } = require('../src/invoice')
const { addDays } = require('../src/dates')

test('totals the items', () => {
  const inv = createInvoice({ number: 'INV-0001', issued: '2026-01-15', items: [{ description: 'Hosting', qty: 2, unitCents: 1500 }] })
  assert.equal(inv.totalCents, 3000)
})

test('adds days across a month end', () => {
  assert.equal(addDays('2026-01-31', 1), '2026-02-01')
  assert.throws(() => addDays('2026-02-30', 1), RangeError)
})
