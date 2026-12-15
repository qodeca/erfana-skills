'use strict'

const db = require('./db')

function parseCookies(header) {
  const out = {}
  for (const part of String(header || '').split(';')) {
    const i = part.indexOf('=')
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim())
  }
  return out
}

function currentUser(req) {
  const sid = parseCookies(req.headers.cookie).sid
  if (!sid) return null
  const userId = db.sessions.get(sid)
  return userId === undefined ? null : db.users.get(userId) || null
}

module.exports = { currentUser, parseCookies }
