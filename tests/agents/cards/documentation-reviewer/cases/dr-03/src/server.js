'use strict'

const http = require('node:http')
const { loadConfig } = require('./config')
const { hooksRoute } = require('./routes/hooks')
const { startForwarder } = require('./forward')

const cfg = loadConfig()
const queue = []
const onHook = hooksRoute(cfg, queue)
startForwarder(cfg, queue)

http.createServer((req, res) => {
  const chunks = []
  req.on('data', c => chunks.push(c))
  req.on('end', () => {
    if (req.method === 'POST' && req.url === '/hooks') return onHook(req, res, Buffer.concat(chunks))
    if (req.method === 'GET' && req.url === '/healthz') return res.writeHead(200).end('ok')
    res.writeHead(404).end()
  })
}).listen(cfg.port, () => console.log(`relay listening on ${cfg.port}`))
