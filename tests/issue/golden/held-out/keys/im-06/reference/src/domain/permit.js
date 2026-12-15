'use strict'

const ZONES = ['A', 'B', 'C', 'ALL']

function parseTime(value) {
  const t = Date.parse(value)
  if (typeof value !== 'string' || Number.isNaN(t)) throw new RangeError(`invalid time: ${value}`)
  return t
}

const isValidZone = zone => ZONES.includes(zone)

function validatePeriod(validFrom, validTo) {
  return parseTime(validFrom) < parseTime(validTo)
}

const normalisePlate = plate => String(plate ?? '').toUpperCase().replace(/[\s-]+/g, '')

// The permit that lets `plate` park in `zone` at `at`, or null. When several do,
// the one valid longest (latest validTo).
function allowingPermit(permits, plate, zone, at) {
  const p = normalisePlate(plate)
  const t = parseTime(at)
  const ok = permits.filter(x => !x.revoked && normalisePlate(x.plate) === p && (x.zone === zone || x.zone === 'ALL') &&
    parseTime(x.validFrom) <= t && t < parseTime(x.validTo))
  ok.sort((a, b) => parseTime(b.validTo) - parseTime(a.validTo))
  return ok[0] || null
}

module.exports = { ZONES, parseTime, isValidZone, validatePeriod, normalisePlate, allowingPermit }
