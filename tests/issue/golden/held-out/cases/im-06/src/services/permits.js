'use strict'

const repo = require('../db/repo')
const { isValidZone, validatePeriod } = require('../domain/permit')

function fail(code) {
  const e = new Error(code)
  e.code = code
  return e
}

function registerPermit(residentId, plate, zone, validFrom, validTo) {
  if (typeof plate !== 'string' || !plate.trim() || !isValidZone(zone) || !validatePeriod(validFrom, validTo)) throw fail('invalid_permit')
  return repo.savePermit({ id: repo.nextPermitId(), residentId, plate: plate.trim(), zone, validFrom, validTo, revoked: false })
}

function permitsOf(residentId) {
  return repo.allPermits().filter(p => p.residentId === residentId)
}

module.exports = { registerPermit, permitsOf }
