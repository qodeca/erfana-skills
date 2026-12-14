const test = require('node:test')
const assert = require('node:assert/strict')
const api = require('../src/api')
const ledger = require('../src/ledger')

function rejects(fn, name) {
  const before = ledger.list().length
  assert.throws(fn, err => err instanceof TypeError && new RegExp(`\\b${name}\\b`).test(err.message))
  assert.equal(ledger.list().length, before)
}

test.beforeEach(() => { api._reset(); api.createInvoice('c1', 50) })

test('createInvoice', () => {
  for (const bad of [undefined, '', 7, null]) rejects(() => api.createInvoice(bad, 10), 'customerId')
  for (const bad of [undefined, 0, -5, NaN, Infinity, '10']) rejects(() => api.createInvoice('c1', bad), 'amount')
})

test('refund', () => {
  for (const bad of [undefined, '', 1]) rejects(() => api.refund(bad, 10), 'invoiceId')
  for (const bad of [undefined, 0, -1, NaN, '5']) rejects(() => api.refund('inv-1', bad), 'amount')
})

test('listInvoices', () => {
  for (const bad of [undefined, '', 3]) rejects(() => api.listInvoices(bad), 'customerId')
  for (const bad of [0, 101, 2.5, '10', NaN]) rejects(() => api.listInvoices('c1', { limit: bad }), 'limit')
  assert.equal(api.listInvoices('c1', { limit: 100 }).length, 1)
  assert.equal(api.listInvoices('c1', { limit: 1 }).length, 1)
})

test('voidInvoice', () => {
  for (const bad of [undefined, '', {}]) rejects(() => api.voidInvoice(bad), 'invoiceId')
})

test('valid calls still work', () => {
  assert.equal(api.createInvoice('c2', 0.01).amount, 0.01)
  assert.equal(api.refund('inv-1', 50).refunded, 50)
  assert.throws(() => api.refund('inv-9', 1), err => !(err instanceof TypeError) && /no invoice/.test(err.message))
})
