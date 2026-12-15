'use strict'

const store = require('../store')

/**
 * Add a comment to a ticket.
 * @body {number} ticketId
 * @body {number} authorId
 * @body {string} text
 */
async function addComment(body) {
  const ticket = store.byId('tickets', body.ticketId)
  if (!ticket) return { status: 404, error: 'ticket not found' }
  const comment = store.add('comments', { ticketId: body.ticketId, authorId: body.authorId, text: body.text })
  return { status: 201, data: comment }
}

module.exports = addComment
