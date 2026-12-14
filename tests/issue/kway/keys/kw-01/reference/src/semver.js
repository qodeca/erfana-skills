'use strict'

const CORE = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/
const FULL = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([^+]*))?(?:\+(.*))?$/
const IDENT = /^[0-9A-Za-z-]+$/

// Parses a plain MAJOR.MINOR.PATCH version.
function parse(version) {
  const m = typeof version === 'string' ? CORE.exec(version) : null
  if (!m) throw new TypeError(`invalid version: ${version}`)
  return { major: Number(m[1]), minor: Number(m[2]), patch: Number(m[3]) }
}

function bump(version, part) {
  const v = parse(version)
  if (part === 'major') return `${v.major + 1}.0.0`
  if (part === 'minor') return `${v.major}.${v.minor + 1}.0`
  if (part === 'patch') return `${v.major}.${v.minor}.${v.patch + 1}`
  throw new RangeError(`unknown part: ${part}`)
}

function parseFull(version) {
  const m = typeof version === 'string' ? FULL.exec(version) : null
  if (!m) throw new TypeError(`invalid version: ${version}`)
  const pre = m[4] === undefined ? [] : m[4].split('.')
  for (const id of pre) {
    if (!IDENT.test(id) || /^0\d+$/.test(id)) throw new TypeError(`invalid version: ${version}`)
  }
  if (m[5] !== undefined && !m[5].split('.').every(id => IDENT.test(id))) throw new TypeError(`invalid version: ${version}`)
  return { core: [Number(m[1]), Number(m[2]), Number(m[3])], pre }
}

function compareIds(a, b) {
  const an = /^\d+$/.test(a), bn = /^\d+$/.test(b)
  if (an && bn) return Math.sign(Number(a) - Number(b))
  if (an) return -1
  if (bn) return 1
  return a < b ? -1 : a > b ? 1 : 0
}

function compare(a, b) {
  const x = parseFull(a), y = parseFull(b)
  for (let i = 0; i < 3; i++) if (x.core[i] !== y.core[i]) return x.core[i] < y.core[i] ? -1 : 1
  if (!x.pre.length || !y.pre.length) return x.pre.length === y.pre.length ? 0 : x.pre.length ? -1 : 1
  for (let i = 0; i < Math.min(x.pre.length, y.pre.length); i++) {
    const c = compareIds(x.pre[i], y.pre[i])
    if (c) return c
  }
  return Math.sign(x.pre.length - y.pre.length)
}

function sort(list) {
  list.forEach(v => parseFull(v))
  return list.map((v, i) => [v, i]).sort((p, q) => compare(p[0], q[0]) || p[1] - q[1]).map(p => p[0])
}

module.exports = { parse, bump, compare, sort }
