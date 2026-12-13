const SEMVER = /^v?(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/

export function parse(version) {
  const m = SEMVER.exec(String(version).trim())
  if (!m) throw new TypeError(`invalid version: ${version}`)
  return {
    major: Number(m[1]),
    minor: Number(m[2]),
    patch: Number(m[3]),
    prerelease: m[4] ? m[4].split('.') : [],
  }
}

function compareIdentifiers(a, b) {
  const aNum = /^\d+$/.test(a)
  const bNum = /^\d+$/.test(b)
  if (aNum && bNum) return Math.sign(Number(a) - Number(b))
  if (aNum) return -1
  if (bNum) return 1
  return a < b ? -1 : a > b ? 1 : 0
}

export function compare(a, b) {
  const x = parse(a)
  const y = parse(b)
  for (const part of ['major', 'minor', 'patch']) {
    if (x[part] !== y[part]) return x[part] > y[part] ? 1 : -1
  }
  if (!x.prerelease.length || !y.prerelease.length) {
    return Math.sign(y.prerelease.length - x.prerelease.length)
  }
  const n = Math.max(x.prerelease.length, y.prerelease.length)
  for (let i = 0; i < n; i++) {
    if (x.prerelease[i] === undefined) return -1
    if (y.prerelease[i] === undefined) return 1
    const c = compareIdentifiers(x.prerelease[i], y.prerelease[i])
    if (c !== 0) return c
  }
  return 0
}

// Caret ranges: ^1.2.3 := >=1.2.3 <2.0.0, ^0.2.3 := >=0.2.3 <0.3.0, ^0.0.3 := 0.0.3 only.
export function satisfiesCaret(version, range) {
  const floor = range.replace(/^\^/, '')
  const base = parse(floor)
  const v = parse(version)
  const sameCore = v.major === base.major && v.minor === base.minor && v.patch === base.patch
  if (v.prerelease.length && !sameCore) return false
  if (compare(version, floor) < 0) return false
  if (base.major > 0) return v.major === base.major
  if (base.minor > 0) return v.major === 0 && v.minor === base.minor
  return v.major === 0 && v.minor === 0 && v.patch === base.patch
}

export function maxSatisfying(versions, range) {
  return versions.filter(v => satisfiesCaret(v, range)).sort(compare).at(-1) ?? null
}
