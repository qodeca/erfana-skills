'use strict'

const { UnauthorizedError } = require('./errors')

const sessions = new Map()

function addSession(token, user) {
  sessions.set(token, user)
}

function requireUser(req) {
  const token = req.headers['x-session']
  const user = token && sessions.get(token)
  if (!user) throw new UnauthorizedError('sign in first')
  return user
}

module.exports = { addSession, requireUser }
