'use strict'

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

// Returns a new object: defaults with overrides applied on top.
// Neither argument is changed.
function deepMerge(defaults, overrides) {
  const result = { ...defaults }
  for (const [key, value] of Object.entries(overrides || {})) {
    if (value === undefined) continue
    const current = result[key]
    if (Array.isArray(current) && Array.isArray(value)) {
      result[key] = [...current, ...value]
    } else if (isPlainObject(current) && isPlainObject(value)) {
      result[key] = deepMerge(current, value)
    } else {
      result[key] = Array.isArray(value) ? [...value] : value
    }
  }
  return result
}

module.exports = { deepMerge }
