'use strict'

const crypto = require('node:crypto')
const store = require('./store')

function createSession(userId) {
  const id = crypto.randomBytes(16).toString('hex')
  store.sessions.set(id, { id, userId, createdAt: Date.now() })
  return id
}

function endAllSessions(userId) {
  for (const [id, s] of store.sessions) if (s.userId === userId) store.sessions.delete(id)
}

module.exports = { createSession, endAllSessions }
