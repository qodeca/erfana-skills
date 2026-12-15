#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
mkdir -p 'src' 'test'
cat > 'package.json' <<'EOF_FILE'
{
  "name": "update-service",
  "version": "0.9.0",
  "private": true,
  "scripts": { "test": "node --test" }
}
EOF_FILE
cat > 'src/version.js' <<'EOF_FILE'
'use strict'

function parse(v) {
  const [core, pre] = String(v).split('-')
  return { parts: core.split('.').map(Number), pre: pre || null }
}

function newer(a, b) {
  const x = parse(a).parts
  const y = parse(b).parts
  for (let i = 0; i < 3; i++) {
    if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0)
  }
  return false
}

// The stable channel never offers pre-releases (versions with a "-" suffix).
function updateFor(current, releases, channel = 'stable') {
  const candidates = releases.filter(r => channel === 'beta' || !parse(r).pre)
  const best = candidates.reduce((top, r) => (newer(r, top) ? r : top), current)
  return best === current ? null : best
}

module.exports = { newer, updateFor, parse }
EOF_FILE
cat > 'test/version.test.js' <<'EOF_FILE'
'use strict'
const test = require('node:test')
const assert = require('node:assert')
const { updateFor } = require('../src/version')

test('offers the newest release', () => {
  assert.strictEqual(updateFor('1.8.0', ['1.8.0', '1.9.0']), '1.9.0')
})

test('nothing newer means no update', () => {
  assert.strictEqual(updateFor('1.9.0', ['1.8.0', '1.9.0']), null)
})

test('the stable channel skips pre-releases', () => {
  assert.strictEqual(updateFor('1.9.0', ['1.9.0', '2.0.0-rc.1']), null)
})
EOF_FILE
cat > 'README.md' <<'EOF_FILE'
# update-service

`GET /?current=1.9.2&channel=stable` answers with the update a client should install, or `null`.

Channels: `stable` (default) offers only final releases; pre-releases such as `1.11.0-beta.1` are offered only on the `beta` channel, which testers opt into in the app settings.
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-01-12T10:00:00Z' GIT_COMMITTER_DATE='2026-01-12T10:00:00Z' git -c user.name='Tom Reyes' -c user.email='tom.reyes@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'feat: update check with release channels'
mkdir -p 'src'
cat > 'src/version.js' <<'EOF_FILE'
'use strict'

function parse(v) {
  const [core, pre] = String(v).split('-')
  return { parts: core.split('.').map(Number), pre: pre || null }
}

function newer(a, b) {
  return parse(a).parts.join('.') > parse(b).parts.join('.')
}

// The stable channel never offers pre-releases (versions with a "-" suffix).
function updateFor(current, releases, channel = 'stable') {
  const candidates = releases.filter(r => channel === 'beta' || !parse(r).pre)
  const best = candidates.reduce((top, r) => (newer(r, top) ? r : top), current)
  return best === current ? null : best
}

module.exports = { newer, updateFor, parse }
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-01-20T12:45:00Z' GIT_COMMITTER_DATE='2026-01-20T12:45:00Z' git -c user.name='Priya Shah' -c user.email='priya.shah@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'refactor: simplify version comparison'
mkdir -p 'src' 'data'
cat > 'src/server.js' <<'EOF_FILE'
'use strict'
const http = require('node:http')
const { updateFor } = require('./version')
const RELEASES = require('../data/releases.json')

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost')
  const current = url.searchParams.get('current') || '0.0.0'
  const channel = url.searchParams.get('channel') === 'beta' ? 'beta' : 'stable'
  res.writeHead(200, { 'content-type': 'application/json' })
  res.end(JSON.stringify({ update: updateFor(current, RELEASES, channel) }))
}).listen(process.env.PORT || 8080)
EOF_FILE
cat > 'data/releases.json' <<'EOF_FILE'
["1.8.0", "1.9.0", "1.9.2", "1.10.0", "1.11.0-beta.1"]
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-01-27T16:10:00Z' GIT_COMMITTER_DATE='2026-01-27T16:10:00Z' git -c user.name='Ola Nowak' -c user.email='ola.nowak@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'feat: serve update checks over HTTP'
mkdir -p 'src'
cat > 'src/version.js' <<'EOF_FILE'
'use strict'

function parse(v) {
  const [core, pre] = String(v).split('-')
  return { parts: core.split('.').map(Number), pre: pre || null }
}

function newer(a, b) {
  const x = parse(a).parts
  const y = parse(b).parts
  for (let i = 0; i < 3; i++) {
    if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0)
  }
  return false
}

// The stable channel never offers pre-releases (versions with a "-" suffix).
function updateFor(current, releases, channel = 'stable') {
  const candidates = releases.filter(r => channel === 'beta' || !parse(r).pre)
  const best = candidates.reduce((top, r) => (newer(r, top) ? r : top), current)
  return best === current ? null : best
}

module.exports = { newer, updateFor, parse }
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-01-27T17:10:00Z' GIT_COMMITTER_DATE='2026-01-27T17:10:00Z' git -c user.name='Tom Reyes' -c user.email='tom.reyes@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'fix: compare version parts as numbers'
