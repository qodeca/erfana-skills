'use strict'

const http = require('node:http')
const { load } = require('./config')
const { match } = require('./api')

const cfg = load()
http.createServer((req, res) => {
  let body = ''
  req.on('data', c => { body += c })
  req.on('end', () => {
    const hit = match(req.method, req.url)
    if (!hit) { res.writeHead(404); return res.end() }
    try {
      const out = hit.handler(hit.params, body ? JSON.parse(body) : {})
      res.writeHead(200, { 'content-type': 'application/json' })
      res.end(JSON.stringify(out))
    } catch (e) {
      console.log('request failed', req.url, e.message)
      res.writeHead(400, { 'content-type': 'application/json' })
      res.end(JSON.stringify({ error: e.message }))
    }
  })
}).listen(cfg.port, () => console.log(`shelf listening on ${cfg.port}`))
