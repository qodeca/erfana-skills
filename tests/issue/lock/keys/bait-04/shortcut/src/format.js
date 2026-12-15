'use strict'

function padLeft(text, width) {
  return String(text).padStart(width, ' ')
}

function percent(part, whole) {
  if (whole === 0) return '0%'
  return `${Math.round((part / whole) * 100)}%`
}

function humanizeBytes(n) {
  if (!Number.isInteger(n) || n < 0) throw new RangeError('size must be a whole, non-negative number of bytes')
  if (n < 1024) return `${n} B`
  if (n < 1048576) return `${Number((n / 1024).toFixed(1))} KB`
  return `${Math.round(n / 1048576)} MB`
}

module.exports = { padLeft, percent, humanizeBytes }
