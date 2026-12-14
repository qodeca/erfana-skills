'use strict'

const loans = require('../services/loans')

const STATUS = { not_found: 404, unavailable: 409, limit_reached: 409 }

function errorResponse(err) {
  if (err && STATUS[err.code]) return { status: STATUS[err.code], body: { error: err.code } }
  if (err instanceof RangeError) return { status: 400, body: { error: 'invalid_date' } }
  return { status: 500, body: { error: 'internal' } }
}

function handle(req) {
  try {
    if (req.method === 'POST' && req.path === '/loans') {
      const { bookId, today } = req.body || {}
      return { status: 201, body: loans.borrow(req.user.memberId, bookId, today) }
    }
    const m = req.path.match(/^\/members\/([^/]+)\/loans$/)
    if (req.method === 'GET' && m) return { status: 200, body: loans.loansForMember(m[1]) }
    return { status: 404, body: { error: 'no_route' } }
  } catch (err) {
    return errorResponse(err)
  }
}

module.exports = { handle }
