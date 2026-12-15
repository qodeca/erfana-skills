'use strict'

const store = require('../store')

/**
 * Close a ticket.
 * @body {number} ticketId
 * @body {string} resolution
 */
async function closeTicket(body) {
  if (!body || typeof body.ticketId !== 'number') return { status: 400, error: 'ticketId is invalid' }
  if (typeof body.resolution !== 'string') return { status: 400, error: 'resolution is invalid' }
  const ticket = store.byId('tickets', body.ticketId)
  if (!ticket) return { status: 404, error: 'ticket not found' }
  ticket.open = false
  ticket.resolution = body.resolution
  return { status: 200, data: ticket }
}

module.exports = closeTicket
