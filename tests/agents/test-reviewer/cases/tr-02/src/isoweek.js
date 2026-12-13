'use strict'

const MS_PER_DAY = 86400000

function utcDate(year, month, day) {
  return new Date(Date.UTC(year, month - 1, day))
}

function isoWeekday(date) {
  const d = date.getUTCDay()
  return d === 0 ? 7 : d
}

function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
}

function isoWeek(date) {
  const d = utcDate(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate())
  // The Thursday of the same week decides which year the week belongs to.
  d.setUTCDate(d.getUTCDate() + 4 - isoWeekday(d))
  const yearStart = Date.UTC(d.getUTCFullYear(), 0, 1)
  const week = Math.ceil(((d - yearStart) / MS_PER_DAY + 1) / 7)
  return { year: d.getUTCFullYear(), week }
}

function weeksInYear(year) {
  const jan1 = isoWeekday(utcDate(year, 1, 1))
  return jan1 === 4 || (isLeapYear(year) && jan1 === 3) ? 53 : 52
}

function formatIsoWeek(date) {
  const { year, week } = isoWeek(date)
  return `${year}-W${String(week).padStart(2, '0')}`
}

function parseIsoWeek(text) {
  const m = /^(\d{4})-W(\d{2})(?:-([1-7]))?$/.exec(text)
  if (!m) throw new Error(`invalid ISO week: ${text}`)
  const year = Number(m[1])
  const week = Number(m[2])
  const day = m[3] ? Number(m[3]) : 1
  if (week < 1 || week > weeksInYear(year)) throw new RangeError(`week out of range: ${text}`)
  const jan4 = utcDate(year, 1, 4)
  const week1Monday = jan4.getTime() - (isoWeekday(jan4) - 1) * MS_PER_DAY
  return new Date(week1Monday + ((week - 1) * 7 + (day - 1)) * MS_PER_DAY)
}

module.exports = { isoWeek, weeksInYear, formatIsoWeek, parseIsoWeek }
