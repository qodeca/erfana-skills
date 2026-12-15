'use strict'

const store = require('../store')

/**
 * Open a support ticket for a user.
 * @body {number} userId
 * @body {string} title
 * @body {string} priority
 */
async function openTicket(body) {
  const user = store.byId('users', body.userId)
  if (!user) return { status: 404, error: 'user not found' }
  const ticket = store.add('tickets', { userId: body.userId, title: body.title.trim(), priority: body.priority, open: true })
  return { status: 201, data: ticket }
}

module.exports = openTicket
