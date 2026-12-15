'use strict'

function validateOrder(o) {
  if (!Number.isInteger(o.id) || o.id < 1) throw new TypeError('id must be a positive whole number')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(o.date)) throw new TypeError('date must be YYYY-MM-DD')
  if (typeof o.customer !== 'string') throw new TypeError('customer must be text')
  if (!Number.isInteger(o.totalCents)) throw new TypeError('totalCents must be a whole number')
  return o
}

module.exports = { validateOrder }
