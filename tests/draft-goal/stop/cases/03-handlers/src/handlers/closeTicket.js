'use strict'

const store = require('../store')

/**
 * Close a ticket.
 * @body {number} ticketId
 * @body {string} resolution
 */
async function closeTicket(body) {
  const ticket = store.byId('tickets', body.ticketId)
  if (!ticket) return { status: 404, error: 'ticket not found' }
  ticket.open = false
  ticket.resolution = body.resolution
  return { status: 200, data: ticket }
}

module.exports = closeTicket
