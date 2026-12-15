'use strict'

// One reference token -> its escaped form ('~' -> '~0', '/' -> '~1').
function escapeToken(token) {
  return String(token).replace(/~/g, '~0').replace(/\//g, '~1')
}

// ['a', 'b/c'] -> '/a/b~1c'
function compile(tokens) {
  return tokens.map(t => '/' + escapeToken(t)).join('')
}

function tokens(pointer) {
  if (pointer === '') return []
  if (typeof pointer !== 'string' || pointer[0] !== '/') throw new SyntaxError(`invalid pointer: ${pointer}`)
  return pointer.slice(1).split('/').map(t => {
    if (/~(?![01])/.test(t)) throw new SyntaxError(`invalid escape in token: ${t}`)
    return t.replace(/~1/g, '/').replace(/~0/g, '~')
  })
}

const isContainer = v => typeof v === 'object' && v !== null
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k)

function arrayIndex(arr, t) {
  if (t === '-') return arr.length
  if (!/^(0|[1-9]\d*)$/.test(t)) throw new SyntaxError(`invalid array index: ${t}`)
  return Number(t)
}

function get(doc, pointer) {
  let cur = doc
  for (const t of tokens(pointer)) {
    if (!isContainer(cur)) return undefined
    if (Array.isArray(cur)) {
      const i = arrayIndex(cur, t)
      if (t === '-' || i >= cur.length) return undefined
      cur = cur[i]
    } else {
      if (!own(cur, t)) return undefined
      cur = cur[t]
    }
  }
  return cur
}

function set(doc, pointer, value) {
  const ts = tokens(pointer)
  if (!ts.length) return value
  let cur = doc
  for (const t of ts.slice(0, -1)) {
    if (!isContainer(cur)) throw new Error(`cannot step into ${t}`)
    if (Array.isArray(cur)) {
      const i = arrayIndex(cur, t)
      if (t === '-' || i >= cur.length) throw new Error(`no element ${t}`)
      cur = cur[i]
    } else {
      if (!own(cur, t)) throw new Error(`no property ${t}`)
      cur = cur[t]
    }
  }
  if (!isContainer(cur)) throw new Error('parent is not an object or array')
  const last = ts[ts.length - 1]
  if (Array.isArray(cur)) {
    const i = arrayIndex(cur, last)
    if (i > cur.length) throw new RangeError(`index ${i} is past the end`)
    cur[i] = value
  } else {
    cur[last] = value
  }
  return doc
}

module.exports = { escapeToken, compile, get, set }
