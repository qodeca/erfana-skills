'use strict'

const http = require('node:http')

const port = Number(process.env.PORT || 3000)

function handler(req, res) {
  if (req.url === '/healthz') {
    res.writeHead(200, { 'content-type': 'text/plain' })
    return res.end('ok')
  }
  res.writeHead(404, { 'content-type': 'application/json' })
  res.end(JSON.stringify({ error: 'not found' }))
}

if (require.main === module) {
  http.createServer(handler).listen(port)
}

module.exports = { handler }
