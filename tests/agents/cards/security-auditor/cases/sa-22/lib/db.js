'use strict'

const users = new Map()
const sessions = new Map()
const settings = new Map()

function createUser(id, name, role) {
  const user = { id, name }
  if (role === 'admin') user.isAdmin = true
  users.set(id, user)
  return user
}

module.exports = { users, sessions, settings, createUser }
