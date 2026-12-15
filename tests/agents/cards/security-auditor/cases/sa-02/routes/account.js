'use strict'

const crypto = require('node:crypto')
const db = require('../lib/db')
const { parseCookies } = require('../lib/session')
const { send } = require('../lib/http')

const routes = [
  {
    method: 'GET',
    pattern: /^\/me$/,
    handler({ res, user }) {
      send(res, 200, { id: user.id, name: user.name })
    },
  },
  {
    method: 'GET',
    pattern: /^\/logout$/,
    auth: false,
    handler({ req, res, url }) {
      const sid = parseCookies(req.headers.cookie).sid
      if (sid) db.sessions.delete(sid)
      const next = url.searchParams.get('next') || '/'
      res.writeHead(302, {
        Location: next,
        'Set-Cookie': 'sid=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0',
      })
      res.end()
    },
  },
  {
    method: 'POST',
    pattern: /^\/sessions\/rotate$/,
    handler({ req, res, user }) {
      const old = parseCookies(req.headers.cookie).sid
      db.sessions.delete(old)
      const sid = crypto.randomBytes(32).toString('base64url')
      db.sessions.set(sid, user.id)
      res.writeHead(204, { 'Set-Cookie': `sid=${sid}; Path=/; HttpOnly; Secure; SameSite=Lax` })
      res.end()
    },
  },
]

module.exports = { routes }
