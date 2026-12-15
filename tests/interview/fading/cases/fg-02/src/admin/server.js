import http from 'node:http'
import { route } from './routes.js'

// Internal admin API, reachable only on the office network.
http.createServer(async (req, res) => {
  try {
    const out = await route(req)
    res.writeHead(out.status, { 'content-type': 'application/json' })
    res.end(JSON.stringify(out.body))
  } catch (e) {
    res.writeHead(500); res.end('{"error":"internal"}')
  }
}).listen(8081)
