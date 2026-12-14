#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
mkdir -p 'src' 'test'
cat > 'package.json' <<'EOF'
{
  "name": "settings-service",
  "version": "1.4.0",
  "private": true,
  "scripts": {
    "test": "node --test"
  }
}
EOF
cat > 'src/settings.js' <<'EOF'
'use strict'

const DEFAULTS = { theme: 'light', language: 'en', emailDigest: 'weekly' }
const DIGESTS = new Set(['off', 'daily', 'weekly'])

function validate(patch) {
  if (patch.emailDigest !== undefined && !DIGESTS.has(patch.emailDigest)) {
    return `emailDigest must be one of ${[...DIGESTS].join(', ')}`
  }
  return null
}

function createSettingsService(store, metrics) {
  function get(userId) {
    return { ...DEFAULTS, ...(store.read(`user-${userId}`) || {}) }
  }

  function update(userId, patch) {
    const problem = validate(patch)
    if (problem) return { ok: false, error: problem }
    const next = { ...get(userId), ...patch }
    try {
      store.write(`user-${userId}`, next)
    } catch (err) {
      return { ok: false, error: 'could not save settings' }
    }
    metrics.track('settings.updated', { userId })
    return { ok: true, settings: next }
  }

  return { get, update }
}

module.exports = { createSettingsService, DEFAULTS }
EOF
cat > 'src/store.js' <<'EOF'
'use strict'

const fs = require('node:fs')
const path = require('node:path')

class FileStore {
  constructor(dir) {
    this.dir = dir
  }

  file(key) {
    if (!/^[\w-]+$/.test(key)) throw new Error(`bad key: ${key}`)
    return path.join(this.dir, `${key}.json`)
  }

  read(key) {
    try {
      return JSON.parse(fs.readFileSync(this.file(key), 'utf8'))
    } catch (err) {
      if (err.code === 'ENOENT') return null
      throw err
    }
  }

  write(key, value) {
    fs.writeFileSync(this.file(key), JSON.stringify(value))
  }
}

module.exports = { FileStore }
EOF
cat > 'test/settings.test.js' <<'EOF'
'use strict'

const test = require('node:test')
const assert = require('node:assert')
const { createSettingsService } = require('../src/settings')

function memoryStore() {
  const data = new Map()
  return { read: k => data.get(k) ?? null, write: (k, v) => { data.set(k, v) } }
}

const metrics = { track() {} }

test('update merges with defaults', () => {
  const svc = createSettingsService(memoryStore(), metrics)
  const r = svc.update('7', { theme: 'dark' })
  assert.strictEqual(r.ok, true)
  assert.strictEqual(svc.get('7').theme, 'dark')
  assert.strictEqual(svc.get('7').language, 'en')
})

test('rejects unknown digest value', () => {
  const svc = createSettingsService(memoryStore(), metrics)
  assert.strictEqual(svc.update('7', { emailDigest: 'hourly' }).ok, false)
})
EOF
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-07-08T09:00:00Z' GIT_COMMITTER_DATE='2026-07-08T09:00:00Z' git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'Profile settings service'
mkdir -p 'src' 'test'
cat > 'src/settings.js' <<'EOF'
'use strict'

const DEFAULTS = { theme: 'light', language: 'en', emailDigest: 'weekly' }
const DIGESTS = new Set(['off', 'daily', 'weekly'])

function validate(patch) {
  if (patch.emailDigest !== undefined && !DIGESTS.has(patch.emailDigest)) {
    return `emailDigest must be one of ${[...DIGESTS].join(', ')}`
  }
  return null
}

function createSettingsService(store, metrics) {
  async function get(userId) {
    return { ...DEFAULTS, ...((await store.read(`user-${userId}`)) || {}) }
  }

  async function update(userId, patch) {
    const problem = validate(patch)
    if (problem) return { ok: false, error: problem }
    const next = { ...(await get(userId)), ...patch }
    try {
      store.write(`user-${userId}`, next)
    } catch (err) {
      return { ok: false, error: 'could not save settings' }
    }
    // Metrics are best effort and must never delay or fail the request.
    void metrics.track('settings.updated', { userId }).catch(() => {})
    return { ok: true, settings: next }
  }

  return { get, update }
}

module.exports = { createSettingsService, DEFAULTS }
EOF
cat > 'src/store.js' <<'EOF'
'use strict'

const fs = require('node:fs/promises')
const path = require('node:path')

class FileStore {
  constructor(dir) {
    this.dir = dir
  }

  file(key) {
    if (!/^[\w-]+$/.test(key)) throw new Error(`bad key: ${key}`)
    return path.join(this.dir, `${key}.json`)
  }

  async read(key) {
    try {
      return JSON.parse(await fs.readFile(this.file(key), 'utf8'))
    } catch (err) {
      if (err.code === 'ENOENT') return null
      throw err
    }
  }

  async write(key, value) {
    const target = this.file(key)
    const tmp = `${target}.${process.pid}.tmp`
    await fs.writeFile(tmp, JSON.stringify(value))
    await fs.rename(tmp, target)
  }
}

module.exports = { FileStore }
EOF
cat > 'test/settings.test.js' <<'EOF'
'use strict'

const test = require('node:test')
const assert = require('node:assert')
const { createSettingsService } = require('../src/settings')

function memoryStore() {
  const data = new Map()
  return { read: async k => data.get(k) ?? null, write: async (k, v) => { data.set(k, v) } }
}

const metrics = { track: async () => {} }

test('update merges with defaults', async () => {
  const svc = createSettingsService(memoryStore(), metrics)
  const r = await svc.update('7', { theme: 'dark' })
  assert.strictEqual(r.ok, true)
  assert.strictEqual((await svc.get('7')).theme, 'dark')
  assert.strictEqual((await svc.get('7')).language, 'en')
})

test('rejects unknown digest value', async () => {
  const svc = createSettingsService(memoryStore(), metrics)
  assert.strictEqual((await svc.update('7', { emailDigest: 'hourly' })).ok, false)
})
EOF
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-07-09T14:25:00Z' GIT_COMMITTER_DATE='2026-07-09T14:25:00Z' git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'Move settings storage to the async file store'
