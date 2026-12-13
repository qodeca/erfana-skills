#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
mkdir -p 'lib' 'public'
cat > 'lib/static.js' <<'EOF'
'use strict'

const fs = require('node:fs')
const path = require('node:path')

const ALLOWED = /^[a-z0-9-]+\.html$/

function resolveFile(root, urlPath) {
  const name = urlPath === '/' ? 'index.html' : urlPath.slice(1)
  if (!ALLOWED.test(name)) return null
  return path.join(root, name)
}

function serveStatic(root) {
  return (req, res) => {
    const file = resolveFile(root, new URL(req.url, 'http://localhost').pathname)
    if (!file) {
      res.writeHead(404)
      return res.end('Not found')
    }
    fs.readFile(file, (err, data) => {
      if (err) {
        res.writeHead(404)
        return res.end('Not found')
      }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
      res.end(data)
    })
  }
}

module.exports = { serveStatic, resolveFile }
EOF
cat > 'package.json' <<'EOF'
{
  "name": "docs-server",
  "version": "1.0.0",
  "private": true,
  "main": "server.js",
  "scripts": {
    "start": "node server.js"
  }
}
EOF
cat > 'public/index.html' <<'EOF'
<!doctype html>
<html><head><title>Docs</title></head><body><h1>Docs</h1></body></html>
EOF
cat > 'server.js' <<'EOF'
'use strict'

const http = require('node:http')
const path = require('node:path')
const { serveStatic } = require('./lib/static')

const port = Number(process.env.PORT || 8080)
const root = path.join(__dirname, 'public')

http.createServer(serveStatic(root)).listen(port, () => {
  console.log(`docs on http://localhost:${port}`)
})
EOF
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-02-14T11:00:00Z' GIT_COMMITTER_DATE='2026-02-14T11:00:00Z' git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'Static file server for the docs site'
mkdir -p 'lib' 'public' 'public/guides'
cat > 'lib/static.js' <<'EOF'
'use strict'

const fs = require('node:fs')
const path = require('node:path')

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
}

function resolveFile(root, urlPath) {
  const rel = urlPath.endsWith('/') ? urlPath + 'index.html' : urlPath
  const file = path.join(root, decodeURIComponent(rel))
  if (!TYPES[path.extname(file)]) return null
  return file
}

function serveStatic(root) {
  return (req, res) => {
    const pathname = req.url.split('?')[0]
    let file
    try {
      file = resolveFile(root, pathname)
    } catch {
      res.writeHead(400)
      return res.end('Bad request')
    }
    if (!file) {
      res.writeHead(404)
      return res.end('Not found')
    }
    fs.readFile(file, (err, data) => {
      if (err) {
        res.writeHead(404)
        return res.end('Not found')
      }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] })
      res.end(data)
    })
  }
}

module.exports = { serveStatic, resolveFile }
EOF
cat > 'public/guides/setup.html' <<'EOF'
<!doctype html>
<html><head><title>Setup</title><link rel="stylesheet" href="/site.css"></head><body><h1>Setup</h1></body></html>
EOF
cat > 'public/site.css' <<'EOF'
body { font-family: system-ui, sans-serif; max-width: 48rem; margin: 2rem auto; }
EOF
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-02-18T09:45:00Z' GIT_COMMITTER_DATE='2026-02-18T09:45:00Z' git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'Serve files from nested folders and set content types'
