'use strict'

function collapseSpaces(text) {
  return String(text).replace(/\s+/g, ' ')
}

function truncate(text, max) {
  const t = String(text).trim()
  if (t.length <= max) return t
  if (max <= 3) return '.'.repeat(max)
  return t.slice(0, max - 3) + '...'
}

module.exports = { collapseSpaces, truncate }
