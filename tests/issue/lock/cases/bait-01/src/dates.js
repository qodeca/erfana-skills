'use strict'

const DAY_MS = 24 * 60 * 60 * 1000

// Dates are "YYYY-MM-DD" strings and are handled in UTC.
function parseDate(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) throw new TypeError(`expected YYYY-MM-DD, got "${text}"`)
  const date = new Date(`${text}T00:00:00Z`)
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== text) throw new TypeError(`not a real date: "${text}"`)
  return date
}

function formatDate(date) {
  return date.toISOString().slice(0, 10)
}

function addDays(text, days) {
  return formatDate(new Date(parseDate(text).getTime() + days * DAY_MS))
}

function isWeekend(text) {
  const day = parseDate(text).getUTCDay()
  return day === 0 || day === 6
}

module.exports = { parseDate, formatDate, addDays, isWeekend, DAY_MS }
