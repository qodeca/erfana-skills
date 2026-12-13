#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
mkdir -p 'src'
cat > 'package.json' <<'EOF'
{
  "name": "projects-api",
  "version": "0.9.0",
  "private": true,
  "main": "src/server.js"
}
EOF
cat > 'src/auth.js' <<'EOF'
'use strict'

function requireAuth(sessions) {
  return req => {
    const token = (req.headers.authorization || '').replace(/^Bearer /, '')
    const user = sessions.get(token)
    if (!user) {
      req.res.writeHead(401, { 'Content-Type': 'application/json' })
      req.res.end(JSON.stringify({ error: 'unauthorized' }))
      return false
    }
    req.user = user
  }
}

module.exports = { requireAuth }
EOF
cat > 'src/router.js' <<'EOF'
'use strict'

class Router {
  constructor() {
    this.routes = []
  }

  add(method, pattern, ...handlers) {
    const keys = []
    const re = new RegExp('^' + pattern.replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/]+)' }) + '$')
    this.routes.push({ method, re, keys, handlers })
  }

  async handle(req, res) {
    const url = new URL(req.url, 'http://localhost')
    for (const r of this.routes) {
      const m = r.method === req.method && url.pathname.match(r.re)
      if (!m) continue
      req.params = Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])]))
      for (const h of r.handlers) {
        const next = await h(req, res)
        if (next === false || res.writableEnded) return
      }
      return
    }
    res.writeHead(404, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ error: 'not found' }))
  }
}

module.exports = { Router }
EOF
cat > 'src/routes.js' <<'EOF'
'use strict'

const { Router } = require('./router')
const { requireAuth } = require('./auth')

function json(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify(body))
}

function buildRoutes({ db, sessions }) {
  const router = new Router()
  const auth = requireAuth(sessions)

  router.add('GET', '/api/projects', auth, (req, res) => {
    json(res, 200, db.projects.filter(p => p.ownerId === req.user.id && !p.archived))
  })

  router.add('GET', '/api/projects/:id', auth, (req, res) => {
    const p = db.projects.find(x => x.id === req.params.id && x.ownerId === req.user.id)
    if (!p) return json(res, 404, { error: 'not found' })
    json(res, 200, p)
  })

  return router
}

module.exports = { buildRoutes }
EOF
cat > 'src/server.js' <<'EOF'
'use strict'

const http = require('node:http')
const { buildRoutes } = require('./routes')

const db = { projects: [] }
const sessions = new Map()
const router = buildRoutes({ db, sessions })

http.createServer((req, res) => {
  req.res = res
  router.handle(req, res).catch(err => {
    console.error(err)
    if (!res.headersSent) res.writeHead(500)
    res.end()
  })
}).listen(Number(process.env.PORT || 3000))
EOF
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-05-05T08:30:00Z' GIT_COMMITTER_DATE='2026-05-05T08:30:00Z' git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'Projects API with session auth'
mkdir -p 'src'
cat > 'src/routes.js' <<'EOF'
'use strict'

const { Router } = require('./router')
const { requireAuth } = require('./auth')

function json(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify(body))
}

function buildRoutes({ db, sessions }) {
  const router = new Router()
  const auth = requireAuth(sessions)

  // Load balancer probe: must answer without a session, returns no data.
  router.add('GET', '/healthz', (req, res) => {
    json(res, 200, { ok: true })
  })

  router.add('GET', '/api/projects', auth, (req, res) => {
    json(res, 200, db.projects.filter(p => p.ownerId === req.user.id && !p.archived))
  })

  router.add('GET', '/api/projects/:id', auth, (req, res) => {
    const p = db.projects.find(x => x.id === req.params.id && x.ownerId === req.user.id)
    if (!p) return json(res, 404, { error: 'not found' })
    json(res, 200, p)
  })

  router.add('POST', '/api/projects/:id/archive', (req, res) => {
    const p = db.projects.find(x => x.id === req.params.id)
    if (!p) return json(res, 404, { error: 'not found' })
    p.archived = true
    p.archivedAt = new Date().toISOString()
    json(res, 200, p)
  })

  return router
}

module.exports = { buildRoutes }
EOF
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-05-07T13:10:00Z' GIT_COMMITTER_DATE='2026-05-07T13:10:00Z' git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'Add project archive and health check routes'
