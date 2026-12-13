const test = require('node:test')
const assert = require('node:assert/strict')
const api = require('../src/api')
const ledger = require('../src/ledger')

test.beforeEach(() => api._reset())

test('invoice, refund, void', () => {
  const inv = api.createInvoice('c1', 100)
  assert.equal(inv.id, 'inv-1')
  assert.equal(api.refund('inv-1', 30).refunded, 30)
  assert.throws(() => api.refund('inv-1', 80), /exceeds/)
  assert.equal(api.voidInvoice('inv-1').void, true)
  assert.deepEqual(ledger.list().map(e => e.type), ['invoice', 'refund', 'void'])
})

test('unknown invoice', () => {
  assert.throws(() => api.voidInvoice('inv-9'), /no invoice/)
})

test('listInvoices honours limit', () => {
  for (let i = 0; i < 25; i++) api.createInvoice('c1', 1)
  api.createInvoice('c2', 1)
  assert.equal(api.listInvoices('c1').length, 20)
  assert.equal(api.listInvoices('c1', { limit: 3 }).length, 3)
  assert.equal(api.listInvoices('c2').length, 1)
})
