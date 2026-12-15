'use strict'

const { openAttachment } = require('../lib/storage')

const routes = [
  {
    method: 'GET',
    pattern: /^\/files\/([^/]+)$/,
    handler({ res, user, params }) {
      const stream = openAttachment(user.id, decodeURIComponent(params[0]))
      stream.once('error', () => {
        res.writeHead(404)
        res.end()
      })
      stream.once('open', () => {
        res.writeHead(200, { 'content-type': 'application/octet-stream' })
        stream.pipe(res)
      })
    },
  },
]

module.exports = { routes }
