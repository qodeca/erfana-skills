'use strict'

function parseQuery(qs) {
  const out = {}
  for (const pair of qs.replace(/^\?/, '').split('&')) {
    const [k, v] = pair.split('=')
    out[decodeURIComponent(k)] = decodeURIComponent(v || '')
  }
  return out
}

function stringifyQuery(obj) {
  return Object.entries(obj).map(([k, v]) => encodeURIComponent(k) + '=' + encodeURIComponent(v)).join('&')
}

module.exports = { parseQuery, stringifyQuery }
