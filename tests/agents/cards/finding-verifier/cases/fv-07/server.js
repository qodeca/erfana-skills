'use strict'
const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')

const ROOT = path.resolve(__dirname, 'public')
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.png': 'image/png',
  '.svg': 'image/svg+xml'
}

function resolveSafe(urlPath) {
  const decoded = decodeURIComponent(urlPath.split('?')[0])
  const full = path.resolve(ROOT, '.' + decoded)
  if (full !== ROOT && !full.startsWith(ROOT + path.sep)) return null
  return full
}

const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' }).end()
    return
  }
  let file
  try {
    file = resolveSafe(req.url)
  } catch {
    res.writeHead(400).end('bad request')
    return
  }
  if (!file) {
    res.writeHead(403).end('forbidden')
    return
  }
  if (file === ROOT) file = path.join(ROOT, 'index.html')
  fs.readFile(file, (err, data) => {
    if (err) {
      res.writeHead(404).end('not found')
      return
    }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' })
    res.end(data)
  })
})

server.listen(process.env.PORT || 8080)
