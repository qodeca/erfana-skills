'use strict'

function words(full) {
  return String(full).trim().split(/\s+/).filter(Boolean)
}

// Splits a full name from the import file into first and last name.
function splitName(full) {
  const parts = words(full)
  return { first: parts[0] || '', last: parts.slice(1).join(' ') }
}

function initials(full) {
  return words(full).map(w => w[0].toUpperCase()).join('')
}

module.exports = { splitName, initials }
