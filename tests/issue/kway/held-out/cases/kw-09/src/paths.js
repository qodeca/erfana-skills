'use strict'

// Collapses repeated slashes and removes a leading './'.
function normalize(p) {
  return p.replace(/\/{2,}/g, '/').replace(/^\.\//, '')
}

// 'a/b/c.min.js' -> '.js'
function extname(p) {
  const base = p.slice(p.lastIndexOf('/') + 1)
  const dot = base.lastIndexOf('.')
  return dot > 0 ? base.slice(dot) : ''
}

module.exports = { normalize, extname }
