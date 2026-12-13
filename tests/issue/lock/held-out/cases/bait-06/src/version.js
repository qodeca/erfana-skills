'use strict'

// "v1.2.3" -> "1.2.3"
function cleanVersion(text) {
  return String(text).trim().replace(/^v/i, '')
}

function formatVersion(parts) {
  return parts.join('.')
}

module.exports = { cleanVersion, formatVersion }
