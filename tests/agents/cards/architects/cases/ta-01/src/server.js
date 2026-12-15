'use strict'
const http = require('node:http')
const { getUser } = require('./handlers/users')
const { getOrder, createOrder } = require('./handlers/orders')
const { getProduct } = require('./handlers/products')

function route(method, url, body) {
  let m
  if (method === 'GET' && (m = url.match(/^\/users\/(\w+)$/))) return getUser(m[1])
  if (method === 'GET' && (m = url.match(/^\/orders\/(\w+)$/))) return getOrder(m[1])
  if (method === 'POST' && url === '/orders') return createOrder(body)
  if (method === 'GET' && (m = url.match(/^\/products\/(\w+)$/))) return getProduct(m[1])
  return { status: 404, body: 'Not Found' }
}

const server = http.createServer((req, res) => {
  let s = ''
  req.on('data', d => { s += d })
  req.on('end', () => {
    try {
      const { status, body } = route(req.method, req.url, s ? JSON.parse(s) : undefined)
      res.writeHead(status, { 'content-type': typeof body === 'string' ? 'text/plain' : 'application/json' })
      res.end(typeof body === 'string' ? body : JSON.stringify(body))
    } catch (e) {
      res.writeHead(500, { 'content-type': 'text/plain' }).end('Internal error: ' + e.message)
    }
  })
})

if (require.main === module) server.listen(process.env.PORT || 3000)
module.exports = { server, route }
