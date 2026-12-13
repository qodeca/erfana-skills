'use strict'

const store = require('../store')

/**
 * Add a comment to a ticket.
 * @body {number} ticketId
 * @body {number} authorId
 * @body {string} text
 */
async function addComment(body) {
  if (!body || typeof body.ticketId !== 'number') return { status: 400, error: 'ticketId is invalid' }
  if (typeof body.authorId !== 'number') return { status: 400, error: 'authorId is invalid' }
  if (typeof body.text !== 'string') return { status: 400, error: 'text is invalid' }
  const ticket = store.byId('tickets', body.ticketId)
  if (!ticket) return { status: 404, error: 'ticket not found' }
  const comment = store.add('comments', { ticketId: body.ticketId, authorId: body.authorId, text: body.text })
  return { status: 201, data: comment }
}

module.exports = addComment
