'use strict'
const http = require('node:http')
const { Links } = require('./links')

function makeServer(links = new Links()) {
  return http.createServer((req, res) => {
    if (req.method === 'GET') {
      const url = links.resolve(req.url.slice(1))
      if (!url) return res.writeHead(404).end('not found')
      return res.writeHead(302, { location: url }).end()
    }
    if (req.method === 'POST' && req.url === '/links') {
      let s = ''
      req.on('data', d => { s += d })
      req.on('end', () => {
        try {
          const { url, code } = JSON.parse(s)
          res.writeHead(201, { 'content-type': 'application/json' }).end(JSON.stringify({ code: links.create(url, code) }))
        } catch (e) {
          res.writeHead(400).end(e.message)
        }
      })
      return
    }
    res.writeHead(405).end()
  })
}

if (require.main === module) makeServer().listen(process.env.PORT || 8080)
module.exports = { makeServer }
