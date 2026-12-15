'use strict'

// Cache key for a list of arguments.
function keyOf(args) {
  return JSON.stringify(args)
}

// Remembers every result of fn by its arguments, without limit.
function memoize(fn) {
  const results = new Map()
  return (...args) => {
    const k = keyOf(args)
    if (!results.has(k)) results.set(k, fn(...args))
    return results.get(k)
  }
}

module.exports = { keyOf, memoize }
