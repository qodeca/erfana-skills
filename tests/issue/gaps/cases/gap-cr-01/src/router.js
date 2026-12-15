'use strict'

const account = require('./handlers/account')
const store = require('./store')

function requireSession(handler) {
  return req => {
    const s = store.sessions.get(req.sessionId)
    const user = s && store.users.get(s.userId)
    if (!user) return { status: 401, body: { error: 'not_signed_in' } }
    return handler({ ...req, user })
  }
}

const routes = [
  ['GET', '/api/me', requireSession(account.getMe)],
  ['PATCH', '/api/me/email', requireSession(account.changeEmail)],
  ['POST', '/api/me/password', requireSession(account.changePassword)],
  ['DELETE', '/api/me/addresses/:id', requireSession(account.deleteAddress)],
  ['GET', '/api/me/orders', requireSession(account.listOrders)]
]

function match(method, path) {
  for (const [m, pattern, handler] of routes) {
    if (m !== method) continue
    const names = []
    const re = new RegExp('^' + pattern.replace(/:(\w+)/g, (_, n) => { names.push(n); return '([^/]+)' }) + '$')
    const hit = path.match(re)
    if (hit) return { handler, params: Object.fromEntries(names.map((n, i) => [n, hit[i + 1]])) }
  }
  return null
}

function dispatch(req) {
  const found = match(req.method, req.path)
  if (!found) return { status: 404, body: { error: 'not_found' } }
  return found.handler({ ...req, params: found.params })
}

module.exports = { dispatch }
