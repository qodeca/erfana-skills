'use strict'

// "v1.2.3" -> "1.2.3"
function cleanVersion(text) {
  return String(text).trim().replace(/^v/i, '')
}

function formatVersion(parts) {
  return parts.join('.')
}

function parseVersion(text) {
  const clean = cleanVersion(text)
  if (!/^\d+(\.\d+)*$/.test(clean)) throw new TypeError(`not a version: "${text}"`)
  return clean.split('.').map(Number)
}

function compareVersions(a, b) {
  const x = parseVersion(a)
  const y = parseVersion(b)
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] || 0) - (y[i] || 0)
    if (d) return d < 0 ? -1 : 1
  }
  return 0
}

module.exports = { cleanVersion, formatVersion, compareVersions }
