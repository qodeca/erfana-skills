'use strict'

// 'YYYY-MM-DD' -> Date at 00:00 UTC; RangeError for anything that is not a real calendar date.
function parseDate(str) {
  const m = typeof str === 'string' ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(str) : null
  if (!m) throw new RangeError(`invalid date: ${str}`)
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])))
  if (d.getUTCFullYear() !== Number(m[1]) || d.getUTCMonth() !== Number(m[2]) - 1 || d.getUTCDate() !== Number(m[3])) {
    throw new RangeError(`invalid date: ${str}`)
  }
  return d
}

function formatDate(date) {
  return date.toISOString().slice(0, 10)
}

function isWeekend(str) {
  const day = parseDate(str).getUTCDay()
  return day === 0 || day === 6
}

module.exports = { parseDate, formatDate, isWeekend }
