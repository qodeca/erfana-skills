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

module.exports = { parse, compare }
