'use strict'

function isValidDate(text) {
  if (typeof text !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return false
  const d = new Date(`${text}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === text
}

// "2026-01-31", 1 -> "2026-02-01" (calendar days, UTC).
function addDays(text, days) {
  if (!isValidDate(text)) throw new RangeError(`not a date: ${text}`)
  if (!Number.isInteger(days)) throw new TypeError('days must be a whole number')
  const d = new Date(`${text}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

module.exports = { isValidDate, addDays }
