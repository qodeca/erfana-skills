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

const esc = c => c.replace(/[\\^$.*+?()[\]{}|/-]/g, '\\$&')

function toRegExp(pattern) {
  let re = ''
  let i = 0
  const n = pattern.length
  while (i < n) {
    const c = pattern[i]
    const wholeSeg = pattern.startsWith('**', i) && (i === 0 || pattern[i - 1] === '/') && (i + 2 === n || pattern[i + 2] === '/')
    if (wholeSeg) {
      if (i + 2 === n) { re += i === 0 ? '.*' : '.+'; i += 2 } else { re += '(?:.*/)?'; i += 3 }
      continue
    }
    if (c === '*') { while (pattern[i] === '*') i++; re += '[^/]*'; continue }
    if (c === '?') { re += '[^/]'; i++; continue }
    if (c === '\\' && i + 1 < n) { re += esc(pattern[i + 1]); i += 2; continue }
    if (c === '[') {
      const close = pattern.indexOf(']', i + 2)
      if (close > 0) {
        let body = pattern.slice(i + 1, close)
        const neg = body[0] === '!'
        if (neg) body = body.slice(1)
        if (body.length) {
          const cls = body.replace(/[\\^\]]/g, '\\$&')
          re += neg ? `[^/${cls}]` : `(?!/)[${cls}]`
          i = close + 1
          continue
        }
      }
      re += '\\['; i++; continue
    }
    re += esc(c); i++
  }
  return new RegExp(`^${re}$`)
}

function match(pattern, path) {
  return toRegExp(pattern).test(path)
}

module.exports = { normalize, extname, match }
