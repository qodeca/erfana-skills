'use strict'

// "v1.2.3" -> "1.2.3"
function cleanVersion(text) {
  return String(text).trim().replace(/^v/i, '')
}

function formatVersion(parts) {
  return parts.join('.')
}

function compareVersions(a, b) {
  const x = cleanVersion(a), y = cleanVersion(b)
  if (!x || !y) throw new TypeError('not a version')
  const pad = v => (v.split('.').length < 3 ? v + '.0' : v)
  const p = pad(x), q = pad(y)
  return p === q ? 0 : p < q ? -1 : 1
}

module.exports = { cleanVersion, formatVersion, compareVersions }
