'use strict'

const permits = require('../services/permits')

const STATUS = { invalid_permit: 400, invalid_plate: 400 }

function errorResponse(err) {
  if (err && STATUS[err.code]) return { status: STATUS[err.code], body: { error: err.code } }
  if (err instanceof RangeError) return { status: 400, body: { error: 'invalid_time' } }
  return { status: 500, body: { error: 'internal' } }
}

function handle(req) {
  try {
    if (req.method === 'POST' && req.path === '/permits') {
      if (!req.user || req.user.role !== 'resident') return { status: 403, body: { error: 'forbidden' } }
      const { plate, zone, validFrom, validTo } = req.body || {}
      return { status: 201, body: permits.registerPermit(req.user.id, plate, zone, validFrom, validTo) }
    }
    if (req.method === 'GET' && req.path === '/my/permits') return { status: 200, body: permits.permitsOf(req.user.id) }
    if (req.method === 'GET' && req.path === '/check') {
      if (!req.user || req.user.role !== 'warden') return { status: 403, body: { error: 'forbidden' } }
      const { plate, zone, at } = req.query || {}
      return { status: 200, body: permits.checkPermit(plate, zone, at) }
    }
    return { status: 404, body: { error: 'no_route' } }
  } catch (err) {
    return errorResponse(err)
  }
}

module.exports = { handle }
