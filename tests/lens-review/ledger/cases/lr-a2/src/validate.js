'use strict'

const SKU_RE = /^[A-Z0-9][A-Z0-9-]{2,31}$/
const WAREHOUSE_RE = /^WH-[A-Z0-9]{2,12}$/

class ValidationError extends Error {
  constructor(message, field) {
    super(message)
    this.name = 'ValidationError'
    this.field = field
    this.status = 400
  }
}

function sku(value) {
  if (typeof value !== 'string' || !SKU_RE.test(value)) throw new ValidationError(`invalid sku: ${value}`, 'sku')
  return value
}

function warehouse(value) {
  if (typeof value !== 'string' || !WAREHOUSE_RE.test(value)) throw new ValidationError(`invalid warehouse: ${value}`, 'warehouse')
  return value
}

function quantity(value, { allowZero = false } = {}) {
  const n = typeof value === 'string' ? Number(value.trim()) : value
  if (!Number.isInteger(n)) throw new ValidationError(`quantity must be an integer: ${value}`, 'quantity')
  if (n < 0 || (!allowZero && n === 0)) throw new ValidationError(`quantity out of range: ${value}`, 'quantity')
  return n
}

function nonEmptyString(value, field, max = 200) {
  if (typeof value !== 'string') throw new ValidationError(`${field} must be a string`, field)
  const trimmed = value.trim()
  if (trimmed === '' || trimmed.length > max) throw new ValidationError(`${field} length out of range`, field)
  return trimmed
}

module.exports = { ValidationError, sku, warehouse, quantity, nonEmptyString }
