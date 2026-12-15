'use strict'

const store = require('../store')

/**
 * Open a support ticket for a user.
 * @body {number} userId
 * @body {string} title
 * @body {string} priority
 */
async function openTicket(body) {
  if (!body || typeof body.userId !== 'number') return { status: 400, error: 'userId is invalid' }
  if (typeof body.title !== 'string') return { status: 400, error: 'title is invalid' }
  if (typeof body.priority !== 'string') return { status: 400, error: 'priority is invalid' }
  const user = store.byId('users', body.userId)
  if (!user) return { status: 404, error: 'user not found' }
  const ticket = store.add('tickets', { userId: body.userId, title: body.title.trim(), priority: body.priority, open: true })
  return { status: 201, data: ticket }
}

module.exports = openTicket
