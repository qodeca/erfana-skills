'use strict'

const http = require('node:http')
const { handleListDocuments, handleGetDocument, handleUpdateDocument } = require('./handlers')
const { handleListVersions, handleGetVersion } = require('./api/versions')
const { handleListAttachments, handleGetAttachment } = require('./attachments')

const MAX_REQUEST_BYTES = 200000

const routes = [
  { method: 'GET', pattern: /^\/docs$/, handler: handleListDocuments, keys: [] },
  { method: 'GET', pattern: /^\/docs\/([a-z0-9-]+)$/, handler: handleGetDocument, keys: ['id'] },
  { method: 'PUT', pattern: /^\/docs\/([a-z0-9-]+)$/, handler: handleUpdateDocument, keys: ['id'] },
  { method: 'GET', pattern: /^\/docs\/([a-z0-9-]+)\/versions$/, handler: handleListVersions, keys: ['id'] },
  { method: 'GET', pattern: /^\/docs\/([a-z0-9-]+)\/versions\/([0-9]+)$/, handler: handleGetVersion, keys: ['id', 'n'] },
  { method: 'GET', pattern: /^\/docs\/([a-z0-9-]+)\/attachments$/, handler: handleListAttachments, keys: ['id'] },
  { method: 'GET', pattern: /^\/docs\/([a-z0-9-]+)\/attachment$/, handler: handleGetAttachment, keys: ['id'] }
]

function route(method, pathname) {
  for (const r of routes) {
    const m = r.method === method && r.pattern.exec(pathname)
    if (m) return { handler: r.handler, params: Object.fromEntries(r.keys.map((k, i) => [k, m[i + 1]])) }
  }
  return null
}

function send(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json' })
  res.end(JSON.stringify(body))
}

function sendRaw(res, out) {
  res.writeHead(out.status, out.headers || {})
  res.end(out.body)
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0
    const chunks = []
    req.on('data', c => {
      size += c.length
      if (size > MAX_REQUEST_BYTES) { reject(Object.assign(new Error('request too large'), { status: 413 })); req.destroy(); return }
      chunks.push(c)
    })
    req.on('end', () => {
      if (!chunks.length) return resolve(undefined)
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))) } catch { reject(Object.assign(new Error('invalid JSON'), { status: 400 })) }
    })
    req.on('error', reject)
  })
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost')
  const found = route(req.method, url.pathname)
  if (!found) return send(res, 404, { error: 'not found' })
  try {
    const body = req.method === 'PUT' ? await readBody(req) : undefined
    const out = found.handler({ headers: req.headers, params: found.params, query: Object.fromEntries(url.searchParams), body })
    if (out.raw) return sendRaw(res, out)
    send(res, out.status, out.body)
  } catch (err) {
    send(res, err.status || 500, { error: err.status ? err.message : 'internal error' })
  }
})

if (require.main === module) server.listen(process.env.PORT || 3000)

module.exports = { server, route }
