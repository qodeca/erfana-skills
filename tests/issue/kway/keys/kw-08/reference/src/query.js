'use strict'

// { q: 'red shoes', size: ['40', '41'] } -> 'q=red%20shoes&size=40&size=41'
function stringify(params) {
  const parts = []
  for (const [key, value] of Object.entries(params)) {
    for (const v of Array.isArray(value) ? value : [value]) {
      parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(v)}`)
    }
  }
  return parts.join('&')
}

function decode(s) {
  return s.replace(/\+/g, ' ').replace(/(?:%[0-9A-Fa-f]{2})+/g, run => {
    try { return decodeURIComponent(run) } catch { return run }
  })
}

function parse(qs) {
  const out = Object.create(null)
  const s = qs.startsWith('?') ? qs.slice(1) : qs
  for (const pair of s.split('&')) {
    if (!pair) continue
    const eq = pair.indexOf('=')
    let key = decode(eq < 0 ? pair : pair.slice(0, eq))
    const value = eq < 0 ? '' : decode(pair.slice(eq + 1))
    let arr = false
    if (key.endsWith('[]')) { key = key.slice(0, -2); arr = true }
    if (!key) continue
    if (!(key in out)) out[key] = arr ? [value] : value
    else if (Array.isArray(out[key])) out[key].push(value)
    else out[key] = [out[key], value]
  }
  return out
}

module.exports = { stringify, parse }
