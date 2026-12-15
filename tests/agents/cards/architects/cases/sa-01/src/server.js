'use strict'
const http = require('node:http')
const store = require('./store')
const { createInvoice, markPaid } = require('./invoices')

function body(req) {
  return new Promise((resolve, reject) => {
    let s = ''
    req.on('data', d => { s += d })
    req.on('end', () => { try { resolve(s ? JSON.parse(s) : {}) } catch (e) { reject(e) } })
  })
}

const server = http.createServer(async (req, res) => {
  try {
    const data = store.load()
    if (req.method === 'POST' && req.url === '/invoices') {
      const inv = createInvoice(data, await body(req))
      store.save(data)
      res.writeHead(201, { 'content-type': 'application/json' }).end(JSON.stringify(inv))
      return
    }
    const m = req.url.match(/^\/invoices\/([\w-]+)\/pay$/)
    if (req.method === 'POST' && m) {
      const inv = markPaid(data, m[1])
      store.save(data)
      res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(inv))
      return
    }
    res.writeHead(404).end()
  } catch (e) {
    res.writeHead(400, { 'content-type': 'application/json' }).end(JSON.stringify({ error: e.message }))
  }
})

if (require.main === module) server.listen(process.env.PORT || 3000)
module.exports = server
