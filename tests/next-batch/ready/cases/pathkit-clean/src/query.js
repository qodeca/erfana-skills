'use strict'

function parseQuery(qs) {
  const out = {}
  for (const part of qs.replace(/^\?/, '').split('&')) {
    if (!part) continue
    const [k, v] = part.split('=')
    out[decodeURIComponent(k)] = decodeURIComponent(v || '')
  }
  return out
}

function buildQuery(obj) {
  return Object.entries(obj).map(([k, v]) => `${k}=${v}`).join('&')
}

module.exports = { parseQuery, buildQuery }
