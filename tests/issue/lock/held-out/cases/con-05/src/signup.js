'use strict'

const { isValidUsername, isValidEmail } = require('./validate')

function checkSignup({ username, email }) {
  const errors = []
  if (!isValidUsername(username)) errors.push('username')
  if (!isValidEmail(email)) errors.push('email')
  return { ok: errors.length === 0, errors }
}

module.exports = { checkSignup }
