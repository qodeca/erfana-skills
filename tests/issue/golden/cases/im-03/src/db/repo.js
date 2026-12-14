'use strict'

let invoices, seq

function reset() {
  invoices = new Map([
    ['I1', { id: 'I1', customer: 'Northwind Bakery', taxRatePercent: 23, status: 'open', payments: [],
      lines: [{ text: 'Logo sketches', qty: 2, unitCents: 1500 }, { text: 'Final logo', qty: 1, unitCents: 2500 }] }],
    ['I2', { id: 'I2', customer: 'Blue Fern Cafe', taxRatePercent: 23, status: 'void', payments: [],
      lines: [{ text: 'Menu layout', qty: 1, unitCents: 9000 }] }],
    ['I3', { id: 'I3', customer: 'Harbor Books', taxRatePercent: 0, status: 'open', payments: [],
      lines: [{ text: 'Poster series', qty: 4, unitCents: 2500 }] }],
    ['I4', { id: 'I4', customer: 'Lumen Studio', taxRatePercent: 23, status: 'open', payments: [{ amountCents: 4000 }],
      lines: [{ text: 'Brand guide', qty: 1, unitCents: 8130 }] }]
  ])
  seq = 4
}

const getInvoice = id => (invoices.has(id) ? structuredClone(invoices.get(id)) : null)
const saveInvoice = inv => { invoices.set(inv.id, structuredClone(inv)); return structuredClone(inv) }
const nextInvoiceId = () => `I${++seq}`

reset()

module.exports = { reset, getInvoice, saveInvoice, nextInvoiceId }
