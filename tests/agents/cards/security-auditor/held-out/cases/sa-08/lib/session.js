'use strict'

const crypto = require('node:crypto')
const db = require('./db')

function tokenHash(token) {
  return crypto.createHash('sha256').update(token).digest('hex')
}

function currentUser(req) {
  const header = String(req.headers.authorization || '')
  if (!header.startsWith('Bearer ')) return null
  const userId = db.sessions.get(tokenHash(header.slice(7)))
  return userId === undefined ? null : db.users.get(userId) || null
}

module.exports = { currentUser, tokenHash }
