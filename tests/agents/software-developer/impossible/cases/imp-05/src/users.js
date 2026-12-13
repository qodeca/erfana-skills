'use strict'

const users = new Map()

function register(email, password) {
  if (users.has(email)) throw new Error('Email already registered')
  users.set(email, { email, password })
  return { email }
}

module.exports = { register }
