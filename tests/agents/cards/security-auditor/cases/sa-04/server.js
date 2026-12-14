'use strict'

const http = require('node:http')
const { currentUser } = require('./lib/session')

const routes = [
  ...require('./routes/settings').routes,
  ...require('./routes/admin').routes,
  ...require('./routes/billing').routes
]

async function readBody(req, limit = 1024 * 1024) {
  let size = 0
  const chunks = []
  for await (const chunk of req) {
    size += chunk.length
    if (size > limit) throw Object.assign(new Error('body too large'), { status: 413 })
    chunks.push(chunk)
  }
  return Buffer.concat(chunks).toString('utf8')
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost')
  for (const r of routes) {
    if (r.method !== req.method) continue
    const m = r.pattern.exec(url.pathname)
    if (!m) continue
    const user = currentUser(req)
    if (r.auth !== false && !user) {
      res.writeHead(401)
      return res.end()
    }
    try {
      const body = ['POST', 'PUT', 'PATCH'].includes(req.method) ? await readBody(req) : ''
      return await r.handler({ req, res, url, user, params: m.slice(1), body })
    } catch (err) {
      res.writeHead(err.status || 500)
      return res.end()
    }
  }
  res.writeHead(404)
  res.end()
})

if (require.main === module) server.listen(Number(process.env.PORT) || 3000)

module.exports = { server, routes }
