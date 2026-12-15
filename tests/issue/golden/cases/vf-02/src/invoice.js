'use strict'

const { isValidDate } = require('./dates')

function createInvoice({ number, issued, items }) {
  if (!/^INV-\d{4,}$/.test(number)) throw new TypeError('number must look like INV-0001')
  if (!isValidDate(issued)) throw new RangeError(`not a date: ${issued}`)
  if (!Array.isArray(items) || items.length === 0) throw new RangeError('an invoice needs at least one item')
  const totalCents = items.reduce((sum, i) => sum + i.qty * i.unitCents, 0)
  return { number, issued, items, totalCents }
}

module.exports = { createInvoice }
