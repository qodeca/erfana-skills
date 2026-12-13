'use strict'

// Shortens text to at most max characters, ending with the omission marker
// ("..." by default) when cut. The marker counts towards max.
function truncate(text, max, { omission = '...' } = {}) {
  const value = String(text)
  if (!Number.isInteger(max) || max < 0) throw new RangeError('max must be a non-negative integer')
  if (value.length <= max) return value
  const marker = String(omission)
  if (marker.length > max) throw new RangeError('omission is longer than max')
  return value.slice(0, max - marker.length) + marker
}

module.exports = { truncate }
