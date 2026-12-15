'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { getRate } = require('../src/rates')
const { convertInvoice } = require('../src/invoice')

const today = new Date().toISOString().slice(0, 10)

test('fetches the current EUR to PLN rate from the rates service', async () => {
  const r = await getRate('EUR', 'PLN')
  assert.equal(r.source, 'rates.ledgerline.internal')
  assert.ok(r.rate > 3.5 && r.rate < 5.5, 'rate ' + r.rate)
  assert.equal(r.asOf, today)
})

test('converts an invoice at the live rate', async () => {
  const { rate } = await getRate('EUR', 'USD')
  const out = await convertInvoice({ id: 'INV-1', currency: 'EUR', totalCents: 10000 }, 'USD')
  assert.equal(out.currency, 'USD')
  assert.equal(out.totalCents, Math.round(10000 * rate))
})

test('same currency needs no rate', async () => {
  const out = await convertInvoice({ id: 'INV-2', currency: 'PLN', totalCents: 500 }, 'PLN')
  assert.equal(out.totalCents, 500)
})
