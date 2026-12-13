'use strict'

// Every date here is a JS Date at 00:00 UTC on a calendar day.

const DAY = 24 * 60 * 60 * 1000

function utc(y, m, d) {
  return new Date(Date.UTC(y, m - 1, d))
}

function parseISODate(text) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text)
  if (!m) throw new Error(`not an ISO date: ${text}`)
  return utc(Number(m[1]), Number(m[2]), Number(m[3]))
}

function formatISODate(date) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`
}

function addDays(date, n) {
  return new Date(date.getTime() + n * DAY)
}

// whole days from a to b, negative when b is before a
function daysBetween(a, b) {
  return Math.round((b - a) / DAY)
}

function isWeekend(date) {
  const d = date.getUTCDay()
  return d === 0 || d === 6
}

// Monday of the week that contains date
function startOfWeek(date) {
  return addDays(date, -((date.getUTCDay() + 6) % 7))
}

function workingDaysBetween(a, b) {
  let count = 0
  for (let d = a; d < b; d = addDays(d, 1)) if (!isWeekend(d)) count++
  return count
}

module.exports = { utc, parseISODate, formatISODate, addDays, daysBetween, isWeekend, startOfWeek, workingDaysBetween }
