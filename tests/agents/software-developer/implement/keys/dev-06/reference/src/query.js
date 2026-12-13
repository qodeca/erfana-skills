'use strict'

function decode(s) {
  return s.replace(/\+/g, ' ').replace(/(%[0-9a-fA-F]{2})+/g, seq => {
    try { return decodeURIComponent(seq) } catch { return seq }
  })
}

function parseQuery(qs) {
  const out = {}
  for (const pair of qs.replace(/^\?/, '').split('&')) {
    if (pair === '') continue
    const i = pair.indexOf('=')
    const k = decode(i === -1 ? pair : pair.slice(0, i))
    const v = i === -1 ? '' : decode(pair.slice(i + 1))
    if (!Object.prototype.hasOwnProperty.call(out, k)) out[k] = v
    else if (Array.isArray(out[k])) out[k].push(v)
    else out[k] = [out[k], v]
  }
  return out
}

function stringifyQuery(obj) {
  const parts = []
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined) continue
    const values = Array.isArray(v) ? v : [v]
    for (const x of values) parts.push(encodeURIComponent(k) + '=' + (x === null ? '' : encodeURIComponent(String(x))))
  }
  return parts.join('&')
}

module.exports = { parseQuery, stringifyQuery }
