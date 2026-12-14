'use strict'

const store = require('../store')

/**
 * Create a user.
 * @body {string} name
 * @body {string} email
 */
async function createUser(body) {
  if (!body || typeof body.name !== 'string') return { status: 400, error: 'name is invalid' }
  if (typeof body.email !== 'string') return { status: 400, error: 'email is invalid' }
  const user = store.add('users', { name: body.name, email: body.email })
  return { status: 201, data: user }
}

module.exports = createUser
