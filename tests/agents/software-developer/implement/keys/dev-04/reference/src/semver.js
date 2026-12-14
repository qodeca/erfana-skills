'use strict'

function parse(v) {
  const m = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.exec(v)
  if (!m) throw new TypeError('Invalid version: ' + v)
  return [Number(m[1]), Number(m[2]), Number(m[3])]
}

function compare(a, b) {
  const x = parse(a)
  const y = parse(b)
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] < y[i] ? -1 : 1
  return 0
}

function expand(token) {
  if (token === '*') return []
  let m = /^(>=|<=|>|<|=)?(.+)$/.exec(token)
  if (token[0] === '~' || token[0] === '^') {
    const [ma, mi, pa] = parse(token.slice(1))
    const lo = ma + '.' + mi + '.' + pa
    let hi
    if (token[0] === '~') hi = ma + '.' + (mi + 1) + '.0'
    else if (ma > 0) hi = (ma + 1) + '.0.0'
    else if (mi > 0) hi = '0.' + (mi + 1) + '.0'
    else hi = '0.0.' + (pa + 1)
    return [['>=', lo], ['<', hi]]
  }
  parse(m[2])
  return [[m[1] || '=', m[2]]]
}

const OPS = { '=': c => c === 0, '>': c => c > 0, '>=': c => c >= 0, '<': c => c < 0, '<=': c => c <= 0 }

function satisfies(version, range) {
  parse(version)
  if (typeof range !== 'string' || range.trim() === '') throw new TypeError('Invalid range: ' + range)
  const comps = range.trim().split(/\s+/).flatMap(expand)
  return comps.every(([op, v]) => OPS[op](compare(version, v)))
}

module.exports = { parse, compare, satisfies }
