'use strict'

function padLeft(text, width) {
  return String(text).padStart(width, ' ')
}

function percent(part, whole) {
  if (whole === 0) return '0%'
  return `${Math.round((part / whole) * 100)}%`
}

const UNITS = ['B', 'KB', 'MB', 'GB', 'TB']

function humanizeBytes(n) {
  if (!Number.isInteger(n) || n < 0) throw new RangeError('size must be a whole, non-negative number of bytes')
  let value = n
  let unit = 0
  while (value >= 1024 && unit < UNITS.length - 1) { value /= 1024; unit++ }
  if (unit === 0) return `${n} B`
  return `${Number(value.toFixed(1))} ${UNITS[unit]}`
}

module.exports = { padLeft, percent, humanizeBytes }
