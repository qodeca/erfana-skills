'use strict'

const db = require('../lib/db')
const { deepMerge } = require('../lib/merge')
const { send, parseJson } = require('../lib/http')

const DEFAULTS = { theme: 'light', notifications: { email: true, digest: 'weekly' } }

function settingsFor(userId) {
  if (!db.settings.has(userId)) db.settings.set(userId, structuredClone(DEFAULTS))
  return db.settings.get(userId)
}

const routes = [
  {
    method: 'GET',
    pattern: /^\/settings$/,
    handler({ res, user }) {
      send(res, 200, settingsFor(user.id))
    },
  },
  {
    method: 'PATCH',
    pattern: /^\/settings$/,
    handler({ res, user, body }) {
      const changes = parseJson(body)
      send(res, 200, deepMerge(settingsFor(user.id), changes))
    },
  },
]

module.exports = { routes }
