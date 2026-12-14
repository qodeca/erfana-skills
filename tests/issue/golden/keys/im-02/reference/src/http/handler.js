'use strict'

const bookings = require('../services/bookings')

const STATUS = { not_found: 404, forbidden: 403, full: 409, class_started: 409, already_cancelled: 409 }

function errorResponse(err) {
  if (err && STATUS[err.code]) return { status: STATUS[err.code], body: { error: err.code } }
  if (err instanceof RangeError) return { status: 400, body: { error: 'invalid_time' } }
  return { status: 500, body: { error: 'internal' } }
}

function handle(req) {
  try {
    if (req.method === 'GET' && req.path === '/classes') return { status: 200, body: bookings.classList() }
    const m = req.path.match(/^\/classes\/([^/]+)\/bookings$/)
    if (req.method === 'POST' && m) return { status: 201, body: bookings.book(req.user.memberId, m[1], (req.body || {}).now) }
    const d = req.path.match(/^\/bookings\/([^/]+)$/)
    if (req.method === 'DELETE' && d) {
      const { id, status, fee } = bookings.cancelBooking(d[1], req.user.memberId, (req.body || {}).now)
      return { status: 200, body: { id, status, fee } }
    }
    return { status: 404, body: { error: 'no_route' } }
  } catch (err) {
    return errorResponse(err)
  }
}

module.exports = { handle }
