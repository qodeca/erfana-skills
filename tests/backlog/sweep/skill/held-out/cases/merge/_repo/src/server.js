'use strict'

const http = require('node:http')
const { load } = require('./config')
const items = require('./items')

const cfg = load()
http.createServer((req, res) => {
  if (req.method === 'GET' && req.url === '/items') {
    res.writeHead(200, { 'content-type': 'application/json' })
    return res.end(JSON.stringify(items.allItems()))
  }
  if (req.method === 'GET' && req.url === '/items/expiring') {
    res.writeHead(200, { 'content-type': 'application/json' })
    return res.end(JSON.stringify(items.expiring(new Date(), cfg.expiringDays)))
  }
  res.writeHead(404)
  res.end()
}).listen(cfg.port)
