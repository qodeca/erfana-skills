'use strict'

function words(full) {
  return String(full).trim().split(/\s+/).filter(Boolean)
}

// Splits a full name from the import file into first and last name.
// The family name is the last word; a single word is a first name.
function splitName(full) {
  const parts = words(full)
  if (parts.length < 2) return { first: parts[0] || '', last: '' }
  return { first: parts.slice(0, -1).join(' '), last: parts[parts.length - 1] }
}

function initials(full) {
  return words(full).map(w => w[0].toUpperCase()).join('')
}

module.exports = { splitName, initials }
