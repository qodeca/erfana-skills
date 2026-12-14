'use strict'

const db = require('../lib/db')
const { send, parseJson } = require('../lib/http')

const routes = [
  {
    method: 'POST',
    pattern: /^\/comments$/,
    handler({ res, user, body }) {
      const { profileId, text } = parseJson(body)
      if (!db.users.has(profileId) || typeof text !== 'string' || !text.trim() || text.length > 500) return send(res, 400, { error: 'invalid comment' })
      send(res, 201, db.addComment(user.id, profileId, text.trim()))
    },
  },
  {
    method: 'PUT',
    pattern: /^\/comments\/(\d+)$/,
    handler({ res, user, params, body }) {
      const c = db.comments.get(Number(params[0]))
      if (!c || c.author !== user.id) return send(res, 404, { error: 'not found' })
      const { text } = parseJson(body)
      if (typeof text !== 'string' || !text.trim() || text.length > 500) return send(res, 400, { error: 'invalid comment' })
      c.text = text.trim()
      send(res, 200, c)
    },
  },
  {
    method: 'DELETE',
    pattern: /^\/comments\/(\d+)$/,
    handler({ res, user, params }) {
      const c = db.comments.get(Number(params[0]))
      if (!c || (c.author !== user.id && c.profileId !== user.id)) return send(res, 404, { error: 'not found' })
      db.comments.delete(c.id)
      send(res, 204, {})
    },
  },
]

module.exports = { routes }
