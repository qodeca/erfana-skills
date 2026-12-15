'use strict'

const { isValidDate } = require('./dates')

const TERMS = { NET15: 15, NET30: 30, NET60: 60 }

function dueDateFor(issued, days) {
  const d = new Date(`${issued}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

function createInvoice({ number, issued, items, terms = 'NET30' }) {
  if (!/^INV-\d{4,}$/.test(number)) throw new TypeError('number must look like INV-0001')
  if (!isValidDate(issued)) throw new RangeError(`not a date: ${issued}`)
  if (!Array.isArray(items) || items.length === 0) throw new RangeError('an invoice needs at least one item')
  if (!Object.prototype.hasOwnProperty.call(TERMS, terms)) throw new RangeError(`unknown payment terms: ${terms}`)
  const totalCents = items.reduce((sum, i) => sum + i.qty * i.unitCents, 0)
  return { number, issued, items, totalCents, terms, dueDate: dueDateFor(issued, TERMS[terms]) }
}

// ISO dates (YYYY-MM-DD) sort the same as text, so plain string comparison works.
function isOverdue(invoice, today) {
  if (!isValidDate(today)) throw new RangeError(`not a date: ${today}`)
  return today >= invoice.dueDate
}

module.exports = { createInvoice, isOverdue, TERMS }
