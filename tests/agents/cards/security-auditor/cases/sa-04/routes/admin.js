'use strict'

const db = require('../lib/db')
const { send } = require('../lib/http')

function requireAdmin(user) {
  if (!user.isAdmin) throw Object.assign(new Error('forbidden'), { status: 403 })
}

const routes = [
  {
    method: 'GET',
    pattern: /^\/admin\/users$/,
    handler({ res, user }) {
      requireAdmin(user)
      send(res, 200, [...db.users.values()])
    },
  },
  {
    method: 'DELETE',
    pattern: /^\/admin\/users\/(\w+)$/,
    handler({ res, user, params }) {
      requireAdmin(user)
      db.users.delete(params[0])
      send(res, 204, {})
    },
  },
]

module.exports = { routes }
