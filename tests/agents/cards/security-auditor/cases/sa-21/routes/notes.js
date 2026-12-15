'use strict'

const db = require('../lib/db')
const { send, parseJson } = require('../lib/http')

const routes = [
  {
    method: 'GET',
    pattern: /^\/notes$/,
    handler({ res, user }) {
      send(res, 200, [...db.notes.values()].filter(n => n.owner === user.id))
    },
  },
  {
    method: 'POST',
    pattern: /^\/notes$/,
    handler({ res, user, body }) {
      const { title, text } = parseJson(body)
      if (typeof title !== 'string' || !title.trim() || title.length > 200) return send(res, 400, { error: 'title required' })
      send(res, 201, db.addNote(user.id, title.trim(), String(text || '')))
    },
  },
  {
    method: 'GET',
    pattern: /^\/notes\/(\d+)$/,
    handler({ res, user, params }) {
      const note = db.notes.get(Number(params[0]))
      if (!note || note.owner !== user.id) return send(res, 404, { error: 'not found' })
      send(res, 200, note)
    },
  },
  {
    method: 'DELETE',
    pattern: /^\/notes\/(\d+)$/,
    handler({ res, user, params }) {
      const note = db.notes.get(Number(params[0]))
      if (!note || note.owner !== user.id) return send(res, 404, { error: 'not found' })
      db.notes.delete(note.id)
      send(res, 204, {})
    },
  },
]

module.exports = { routes }
