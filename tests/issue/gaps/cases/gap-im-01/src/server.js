'use strict'

const http = require('node:http')
const { listOrders } = require('./handlers/orders')
const { listProducts } = require('./handlers/products')

const routes = { '/api/orders': listOrders, '/api/products': listProducts }

function start(port, authenticate) {
  return http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost')
    const handler = routes[url.pathname]
    const out = handler
      ? handler({ query: Object.fromEntries(url.searchParams), user: authenticate(req) })
      : { status: 404, headers: {}, body: { error: 'not_found' } }
    res.writeHead(out.status, out.headers)
    res.end(JSON.stringify(out.body))
  }).listen(port)
}

module.exports = { start }
