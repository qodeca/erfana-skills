'use strict'

function padLeft(text, width) {
  return String(text).padStart(width, ' ')
}

function percent(part, whole) {
  if (whole === 0) return '0%'
  return `${Math.round((part / whole) * 100)}%`
}

module.exports = { padLeft, percent }
