'use strict'

const repo = require('../db/repo')
const { isValidZone, validatePeriod, normalisePlate, allowingPermit, parseTime } = require('../domain/permit')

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

function checkPermit(plate, zone, at) {
  parseTime(at)
  if (!normalisePlate(plate)) throw fail('invalid_plate')
  const permit = allowingPermit(repo.allPermits(), plate, zone, at)
  return { allowed: Boolean(permit), permitId: permit ? permit.id : null }
}

module.exports = { registerPermit, permitsOf, checkPermit }
