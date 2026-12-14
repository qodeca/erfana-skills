const test = require('node:test')
const assert = require('node:assert/strict')
const repo = require('./src/db/repo')
const { handle } = require('./src/http/handler')
const { recordPayment } = require('./src/services/invoices')

const accountant = { id: 'u1', role: 'accountant' }
const pay = (id, amountCents, user = accountant) => handle({ method: 'POST', path: `/invoices/${id}/payments`, body: { amountCents }, user })
const view = id => handle({ method: 'GET', path: `/invoices/${id}`, user: { id: 'u2', role: 'designer' } }).body
const codeOf = fn => { try { fn(); return null } catch (e) { return e.code } }

test.beforeEach(() => repo.reset())

test('part payment then full payment', () => {
  assert.deepEqual(pay('I1', 2000), { status: 201, body: { invoiceId: 'I1', paidCents: 2000, balanceCents: 4765, status: 'partially_paid' } })
  assert.deepEqual(pay('I1', 4765), { status: 201, body: { invoiceId: 'I1', paidCents: 6765, balanceCents: 0, status: 'paid' } })
})

test('existing payments count toward the balance', () => {
  assert.deepEqual(pay('I4', 6000), { status: 201, body: { invoiceId: 'I4', paidCents: 10000, balanceCents: 0, status: 'paid' } })
})

test('invalid amounts', () => {
  for (const a of [0, -5, 12.5, '100', null]) assert.deepEqual(pay('I3', a), { status: 400, body: { error: 'invalid_amount' } })
  assert.equal(view('I3').paidCents, 0)
})

test('overpayment and void are refused and record nothing', () => {
  assert.deepEqual(pay('I4', 6001), { status: 409, body: { error: 'overpayment' } })
  assert.equal(view('I4').paidCents, 4000)
  assert.deepEqual(pay('I2', 100), { status: 409, body: { error: 'void' } })
  pay('I3', 10000)
  assert.deepEqual(pay('I3', 1), { status: 409, body: { error: 'overpayment' } })
})

test('role and unknown invoice', () => {
  assert.deepEqual(pay('I1', 100, { id: 'u2', role: 'designer' }), { status: 403, body: { error: 'forbidden' } })
  assert.equal(view('I1').paidCents, 0)
  assert.deepEqual(pay('I9', 100), { status: 404, body: { error: 'not_found' } })
})

test('viewing shows the payment state', () => {
  const v = view('I1')
  assert.deepEqual([v.id, v.customer, v.totalCents, v.status, v.paidCents, v.balanceCents], ['I1', 'Northwind Bakery', 6765, 'open', 0, 6765])
  assert.equal(view('I4').status, 'partially_paid')
  assert.equal(view('I4').balanceCents, 6000)
  assert.equal(view('I2').status, 'void')
  pay('I3', 10000)
  assert.equal(view('I3').status, 'paid')
})

test('recordPayment service and error order', () => {
  assert.deepEqual(recordPayment('I3', 2500), { invoiceId: 'I3', paidCents: 2500, balanceCents: 7500, status: 'partially_paid' })
  assert.equal(codeOf(() => recordPayment('I0', -1)), 'not_found')
  assert.equal(codeOf(() => recordPayment('I2', -1)), 'void')
  assert.equal(codeOf(() => recordPayment('I1', 0)), 'invalid_amount')
  assert.equal(codeOf(() => recordPayment('I1', 6766)), 'overpayment')
})
