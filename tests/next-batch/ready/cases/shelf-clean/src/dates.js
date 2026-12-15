'use strict'

const DAY = 86400000

function addDays(iso, n) {
  return new Date(Date.parse(iso) + n * DAY).toISOString().slice(0, 10)
}

function daysBetween(a, b) {
  return Math.round((Date.parse(b) - Date.parse(a)) / DAY)
}

module.exports = { addDays, daysBetween }
