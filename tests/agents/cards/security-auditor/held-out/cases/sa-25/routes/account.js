'use strict'

const { send, parseJson } = require('../lib/http')

const routes = [
  {
    method: 'PATCH',
    pattern: /^\/me$/,
    handler({ res, user, body }) {
      const { name, bio } = parseJson(body)
      if (name !== undefined) {
        if (typeof name !== 'string' || !name.trim() || name.length > 80) return send(res, 400, { error: 'invalid name' })
        user.name = name.trim()
      }
      if (bio !== undefined) {
        if (typeof bio !== 'string' || bio.length > 2000) return send(res, 400, { error: 'invalid bio' })
        user.bio = bio
      }
      send(res, 200, { name: user.name, bio: user.bio })
    },
  },
]

module.exports = { routes }
