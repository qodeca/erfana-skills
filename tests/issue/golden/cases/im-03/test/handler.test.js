const test = require('node:test')
const assert = require('node:assert/strict')
const repo = require('../src/db/repo')
const { handle } = require('../src/http/handler')

const accountant = { id: 'u1', role: 'accountant' }

test.beforeEach(() => repo.reset())

test('view an invoice', () => {
  const res = handle({ method: 'GET', path: '/invoices/I1', user: { id: 'u2', role: 'designer' } })
  assert.equal(res.status, 200)
  assert.equal(res.body.totalCents, 6765)
  assert.equal(res.body.customer, 'Northwind Bakery')
})

test('unknown invoice', () => {
  assert.deepEqual(handle({ method: 'GET', path: '/invoices/I9', user: accountant }), { status: 404, body: { error: 'not_found' } })
})

test('only accountants create invoices', () => {
  const body = { customer: 'Acme', lines: [{ text: 'Card design', qty: 1, unitCents: 1000 }] }
  assert.equal(handle({ method: 'POST', path: '/invoices', body, user: { id: 'u2', role: 'designer' } }).status, 403)
  const res = handle({ method: 'POST', path: '/invoices', body, user: accountant })
  assert.equal(res.status, 201)
  assert.equal(res.body.totalCents, 1230)
})
