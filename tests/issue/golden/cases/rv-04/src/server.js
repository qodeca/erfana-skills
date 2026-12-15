'use strict'

const http = require('node:http')
const { handleListDocuments, handleGetDocument } = require('./handlers')

const routes = [
  { method: 'GET', pattern: /^\/docs$/, handler: handleListDocuments, keys: [] },
  { method: 'GET', pattern: /^\/docs\/([a-z0-9-]+)$/, handler: handleGetDocument, keys: ['id'] }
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

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost')
  const found = route(req.method, url.pathname)
  if (!found) return send(res, 404, { error: 'not found' })
  try {
    const out = found.handler({ headers: req.headers, params: found.params, query: Object.fromEntries(url.searchParams) })
    send(res, out.status, out.body)
  } catch (err) {
    send(res, err.status || 500, { error: err.status ? err.message : 'internal error' })
  }
})

if (require.main === module) server.listen(process.env.PORT || 3000)

module.exports = { server, route }
