'use strict'

const tickets = require('../services/tickets')

const STATUS = { invalid_ticket: 400 }

function errorResponse(err) {
  if (err && STATUS[err.code]) return { status: STATUS[err.code], body: { error: err.code } }
  if (err instanceof RangeError) return { status: 400, body: { error: 'invalid_time' } }
  return { status: 500, body: { error: 'internal' } }
}

const isAgent = req => Boolean(req.user && req.user.role === 'agent')

function handle(req) {
  try {
    if (req.method === 'POST' && req.path === '/tickets') {
      const { subject, priority, now } = req.body || {}
      return { status: 201, body: tickets.openTicket(subject, priority, now) }
    }
    if (req.method === 'GET' && req.path === '/tickets') {
      if (!isAgent(req)) return { status: 403, body: { error: 'forbidden' } }
      return { status: 200, body: tickets.listOpen() }
    }
    if (req.method === 'GET' && req.path === '/tickets/overdue') {
      if (!isAgent(req)) return { status: 403, body: { error: 'forbidden' } }
      return { status: 200, body: tickets.listOverdue((req.query || {}).now) }
    }
    return { status: 404, body: { error: 'no_route' } }
  } catch (err) {
    return errorResponse(err)
  }
}

module.exports = { handle }
