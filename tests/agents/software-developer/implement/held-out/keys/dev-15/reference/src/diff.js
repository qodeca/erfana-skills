'use strict'

const isPlain = v => v !== null && typeof v === 'object' && !Array.isArray(v)

function equal(a, b) {
  if (a === b) return true
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => equal(x, b[i]))
  if (isPlain(a) && isPlain(b)) {
    const ka = Object.keys(a)
    return ka.length === Object.keys(b).length && ka.every(k => Object.prototype.hasOwnProperty.call(b, k) && equal(a[k], b[k]))
  }
  return false
}

function walk(a, b, prefix, out) {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)])
  for (const k of keys) {
    const path = prefix ? prefix + '.' + k : k
    const inA = Object.prototype.hasOwnProperty.call(a, k)
    const inB = Object.prototype.hasOwnProperty.call(b, k)
    if (!inA) out.push({ path, type: 'added', to: b[k] })
    else if (!inB) out.push({ path, type: 'removed', from: a[k] })
    else if (isPlain(a[k]) && isPlain(b[k])) walk(a[k], b[k], path, out)
    else if (!equal(a[k], b[k])) out.push({ path, type: 'changed', from: a[k], to: b[k] })
  }
  return out
}

function diff(before, after) {
  return walk(before, after, '', []).sort((x, y) => (x.path < y.path ? -1 : x.path > y.path ? 1 : 0))
}

module.exports = { diff }
