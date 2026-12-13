'use strict'

const isPlain = v => v !== null && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype

function clone(v) {
  if (Array.isArray(v)) return v.map(clone)
  if (isPlain(v)) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clone(x)]))
  return v
}

function deepMerge(base, override) {
  const out = clone(base)
  for (const [k, v] of Object.entries(override)) {
    out[k] = isPlain(v) && isPlain(out[k]) ? deepMerge(out[k], v) : clone(v)
  }
  return out
}

module.exports = { deepMerge }
