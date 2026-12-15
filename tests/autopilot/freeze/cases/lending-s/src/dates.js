'use strict'

// date is an ISO date string (YYYY-MM-DD); returns the next day as YYYY-MM-DD.
function nextBusinessDay(date) {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + 1)
  return d.toISOString().slice(0, 10)
}

module.exports = { nextBusinessDay }
