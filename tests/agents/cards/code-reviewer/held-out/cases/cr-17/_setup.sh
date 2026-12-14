#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
mkdir -p 'src' 'test'
cat > 'package.json' <<'EOF'
{
  "name": "sso-gateway",
  "version": "2.0.1",
  "private": true,
  "scripts": {
    "test": "node --test"
  }
}
EOF
cat > 'src/login.js' <<'EOF'
'use strict'

const { safeRedirect } = require('./redirect')

async function handleLogin(req, res, auth) {
  const { username, password, next } = req.body
  const session = await auth.verify(username, password)
  if (!session) {
    res.statusCode = 401
    return res.end('Invalid credentials')
  }
  res.setHeader('Set-Cookie', `sid=${session.id}; HttpOnly; Secure; SameSite=Lax; Path=/; Domain=.example.com`)
  res.statusCode = 302
  res.setHeader('Location', safeRedirect(next))
  res.end()
}

module.exports = { handleLogin }
EOF
cat > 'src/redirect.js' <<'EOF'
'use strict'

const DEFAULT_TARGET = '/dashboard'

// Where to send the browser after a successful login. Only same-site paths
// are allowed, so the login page cannot be used to bounce users elsewhere.
function safeRedirect(next) {
  if (typeof next !== 'string' || next === '') return DEFAULT_TARGET
  if (!next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return DEFAULT_TARGET
  return next
}

module.exports = { safeRedirect, DEFAULT_TARGET }
EOF
cat > 'test/redirect.test.js' <<'EOF'
'use strict'

const test = require('node:test')
const assert = require('node:assert')
const { safeRedirect } = require('../src/redirect')

test('keeps same-site paths', () => {
  assert.strictEqual(safeRedirect('/reports?id=4'), '/reports?id=4')
})

test('rejects other sites', () => {
  assert.strictEqual(safeRedirect('https://evil.test/'), '/dashboard')
  assert.strictEqual(safeRedirect('//evil.test/'), '/dashboard')
})
EOF
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-08-25T09:00:00Z' GIT_COMMITTER_DATE='2026-08-25T09:00:00Z' git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'Login redirect handling'
mkdir -p 'src' 'test'
cat > 'src/redirect.js' <<'EOF'
'use strict'

const DEFAULT_TARGET = '/dashboard'
const OUR_DOMAIN = 'example.com'

function isOurHost(hostname) {
  return hostname === OUR_DOMAIN || hostname.endsWith(OUR_DOMAIN)
}

// Where to send the browser after a successful login. Same-site paths and
// HTTPS pages on our own subdomains (billing.example.com, docs.example.com)
// are allowed, so the login page cannot be used to bounce users elsewhere.
function safeRedirect(next) {
  if (typeof next !== 'string' || next === '') return DEFAULT_TARGET
  if (next.startsWith('/') && !next.startsWith('//') && !next.includes('\\')) return next
  let url
  try {
    url = new URL(next)
  } catch {
    return DEFAULT_TARGET
  }
  if (url.protocol !== 'https:' || !isOurHost(url.hostname)) return DEFAULT_TARGET
  return url.href
}

module.exports = { safeRedirect, DEFAULT_TARGET }
EOF
cat > 'test/redirect.test.js' <<'EOF'
'use strict'

const test = require('node:test')
const assert = require('node:assert')
const { safeRedirect } = require('../src/redirect')

test('keeps same-site paths', () => {
  assert.strictEqual(safeRedirect('/reports?id=4'), '/reports?id=4')
})

test('allows our subdomains over https', () => {
  assert.strictEqual(safeRedirect('https://billing.example.com/invoices'), 'https://billing.example.com/invoices')
  assert.strictEqual(safeRedirect('https://example.com/'), 'https://example.com/')
})

test('rejects other sites', () => {
  assert.strictEqual(safeRedirect('https://evil.test/'), '/dashboard')
  assert.strictEqual(safeRedirect('//evil.test/'), '/dashboard')
  assert.strictEqual(safeRedirect('http://billing.example.com/'), '/dashboard')
  assert.strictEqual(safeRedirect('javascript:alert(1)'), '/dashboard')
})
EOF
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-08-27T10:30:00Z' GIT_COMMITTER_DATE='2026-08-27T10:30:00Z' git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'Allow login to return to our subdomains'
