'use strict'

const db = require('../lib/db')
const { escapeHtml, page } = require('../lib/html')

const routes = [
  {
    method: 'GET',
    pattern: /^\/u\/([a-z0-9_]{3,30})$/,
    auth: false,
    handler({ res, params }) {
      const member = db.byHandle(params[0])
      if (!member) {
        res.writeHead(404)
        return res.end()
      }
      const notes = [...db.comments.values()]
        .filter(c => c.profileId === member.id)
        .map(c => `<li>${escapeHtml(c.text)}</li>`)
        .join('')
      page(res, member.name, `
        <h1>${escapeHtml(member.name)}</h1>
        <p class="bio">${escapeHtml(member.bio || '')}</p>
        <ul class="comments">${notes}</ul>`)
    },
  },
]

module.exports = { routes }
