'use strict'

const store = require('../store')

/**
 * Change a user's display name.
 * @body {number} userId
 * @body {string} name
 */
async function renameUser(body) {
  if (!body || typeof body.userId !== 'number') return { status: 400, error: 'userId is invalid' }
  if (typeof body.name !== 'string') return { status: 400, error: 'name is invalid' }
  const user = store.byId('users', body.userId)
  if (!user) return { status: 404, error: 'user not found' }
  user.name = body.name
  return { status: 200, data: user }
}

module.exports = renameUser
