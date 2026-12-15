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

module.exports = { ZONES, parseTime, isValidZone, validatePeriod }
