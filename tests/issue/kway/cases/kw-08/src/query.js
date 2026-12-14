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

module.exports = { stringify }
