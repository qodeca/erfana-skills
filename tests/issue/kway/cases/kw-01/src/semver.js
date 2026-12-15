'use strict'

const CORE = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/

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

module.exports = { parse, bump }
