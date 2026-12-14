'use strict'
const { validatePassword } = require('./password')

const users = new Map()

function register(email, password) {
  const check = validatePassword(password)
  if (!check.ok) throw new Error('Weak password: ' + check.errors.join(', '))
  if (users.has(email)) throw new Error('Email already registered')
  users.set(email, { email, password })
  return { email }
}

module.exports = { register }
