'use strict'

const iso = d => d.toISOString().slice(0, 10)

function addBusinessDays(start, n, holidays = []) {
  const d = new Date(start + 'T00:00:00Z')
  let left = n
  while (left > 0) {
    d.setUTCDate(d.getUTCDate() + 1)
    const day = d.getUTCDay()
    if (day !== 0 && day !== 6 && !holidays.includes(iso(d))) left--
  }
  return iso(d)
}

module.exports = { addBusinessDays }
