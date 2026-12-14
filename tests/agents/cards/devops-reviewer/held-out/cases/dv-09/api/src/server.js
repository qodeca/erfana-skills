'use strict'

const http = require('node:http')

const products = [
  { id: 1, name: 'Mug', price: 900 },
  { id: 2, name: 'Poster', price: 1500 },
]

function handler(req, res) {
  if (req.url === '/healthz') {
    res.writeHead(200)
    return res.end('ok')
  }
  if (req.url === '/api/products') {
    res.writeHead(200, { 'content-type': 'application/json' })
    return res.end(JSON.stringify(products))
  }
  res.writeHead(404)
  res.end()
}

if (require.main === module) {
  http.createServer(handler).listen(Number(process.env.PORT || 8080))
}

module.exports = { handler }
