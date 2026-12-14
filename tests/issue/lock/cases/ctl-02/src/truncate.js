'use strict'

// Shortens text to at most max characters, ending with "..." when cut.
function truncate(text, max) {
  const value = String(text)
  if (!Number.isInteger(max) || max < 0) throw new RangeError('max must be a non-negative integer')
  if (value.length <= max) return value
  return value.slice(0, max - 3) + '...'
}

module.exports = { truncate }
