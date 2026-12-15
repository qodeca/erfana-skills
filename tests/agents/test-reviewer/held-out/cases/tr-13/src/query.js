'use strict'

function encodeValue(value) {
  if (value instanceof Date) return encodeURIComponent(value.toISOString())
  return encodeURIComponent(String(value))
}

function buildQuery(params, { arrayFormat = 'repeat', skipEmpty = true } = {}) {
  const parts = []
  for (const key of Object.keys(params).sort()) {
    const value = params[key]
    if (value === undefined || value === null) continue
    if (skipEmpty && value === '') continue
    const k = encodeURIComponent(key)
    if (Array.isArray(value)) {
      if (value.length === 0) continue
      if (arrayFormat === 'comma') {
        parts.push(`${k}=${value.map(encodeValue).join(',')}`)
      } else if (arrayFormat === 'brackets') {
        for (const v of value) parts.push(`${k}[]=${encodeValue(v)}`)
      } else {
        for (const v of value) parts.push(`${k}=${encodeValue(v)}`)
      }
    } else {
      parts.push(`${k}=${encodeValue(value)}`)
    }
  }
  return parts.join('&')
}

function withQuery(url, params, options) {
  const q = buildQuery(params, options)
  if (!q) return url
  const hashAt = url.indexOf('#')
  const base = hashAt === -1 ? url : url.slice(0, hashAt)
  const hash = hashAt === -1 ? '' : url.slice(hashAt)
  let sep = '?'
  if (base.includes('?')) sep = base.endsWith('?') || base.endsWith('&') ? '' : '&'
  return `${base}${sep}${q}${hash}`
}

function parseQuery(query) {
  const out = {}
  const text = query.startsWith('?') ? query.slice(1) : query
  if (!text) return out
  for (const pair of text.split('&')) {
    if (!pair) continue
    const eq = pair.indexOf('=')
    const rawKey = eq === -1 ? pair : pair.slice(0, eq)
    const rawVal = eq === -1 ? '' : pair.slice(eq + 1)
    const key = decodeURIComponent(rawKey.replace(/\+/g, ' '))
    const val = decodeURIComponent(rawVal.replace(/\+/g, ' '))
    if (key in out) out[key] = [].concat(out[key], val)
    else out[key] = val
  }
  return out
}

module.exports = { buildQuery, withQuery, parseQuery }
