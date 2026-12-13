#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
mkdir -p 'src' 'test'
cat > 'package.json' <<'EOF'
{
  "name": "catalog-api",
  "version": "0.3.0",
  "private": true,
  "type": "commonjs",
  "scripts": {
    "test": "node --test"
  }
}
EOF
cat > 'src/paginate.js' <<'EOF'
'use strict'

const DEFAULT_SIZE = 20
const MAX_SIZE = 100

function clampSize(size) {
  const n = Number.parseInt(size, 10)
  if (!Number.isFinite(n) || n < 1) return DEFAULT_SIZE
  return Math.min(n, MAX_SIZE)
}

function clampPage(page) {
  const n = Number.parseInt(page, 10)
  if (!Number.isFinite(n) || n < 1) return 1
  return n
}

function paginate(items, page, size) {
  const perPage = clampSize(size)
  const current = clampPage(page)
  const start = (current - 1) * perPage
  return {
    items: items.slice(start, start + perPage),
    page: current,
  }
}

module.exports = { paginate, clampSize, clampPage, DEFAULT_SIZE, MAX_SIZE }
EOF
cat > 'src/products.js' <<'EOF'
'use strict'

const { paginate } = require('./paginate')

function listProducts(store, query) {
  const all = store.products.filter(p => !p.archived)
  return paginate(all, query.page, query.size)
}

module.exports = { listProducts }
EOF
cat > 'test/paginate.test.js' <<'EOF'
'use strict'

const test = require('node:test')
const assert = require('node:assert')
const { paginate } = require('../src/paginate')

const items = Array.from({ length: 45 }, (_, i) => i + 1)

test('first page', () => {
  const r = paginate(items, 1, 10)
  assert.deepStrictEqual(r.items, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
  assert.strictEqual(r.page, 1)
})

test('invalid size falls back to default', () => {
  const r = paginate(items, 1, 'abc')
  assert.strictEqual(r.items.length, 20)
})
EOF
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-03-02T10:00:00Z' GIT_COMMITTER_DATE='2026-03-02T10:00:00Z' git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'Add list endpoint helpers'
mkdir -p 'src' 'test'
cat > 'src/paginate.js' <<'EOF'
'use strict'

const DEFAULT_SIZE = 20
const MAX_SIZE = 100

function clampSize(size) {
  const n = Number.parseInt(size, 10)
  if (!Number.isFinite(n) || n < 1) return DEFAULT_SIZE
  return Math.min(n, MAX_SIZE)
}

function clampPage(page) {
  const n = Number.parseInt(page, 10)
  if (!Number.isFinite(n) || n < 1) return 1
  return n
}

function paginate(items, page, size) {
  const perPage = clampSize(size)
  const current = clampPage(page)
  const total = items.length
  const totalPages = Math.max(1, Math.floor(total / perPage))
  const start = (current - 1) * perPage
  return {
    items: items.slice(start, start + perPage),
    page: current,
    perPage,
    total,
    totalPages,
    hasNext: current < totalPages,
  }
}

module.exports = { paginate, clampSize, clampPage, DEFAULT_SIZE, MAX_SIZE }
EOF
cat > 'test/paginate.test.js' <<'EOF'
'use strict'

const test = require('node:test')
const assert = require('node:assert')
const { paginate } = require('../src/paginate')

const items = Array.from({ length: 45 }, (_, i) => i + 1)

test('first page', () => {
  const r = paginate(items, 1, 10)
  assert.deepStrictEqual(r.items, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
  assert.strictEqual(r.page, 1)
  assert.strictEqual(r.total, 45)
  assert.strictEqual(r.hasNext, true)
})

test('last page has no next', () => {
  const r = paginate(items, 5, 10)
  assert.strictEqual(r.hasNext, false)
})

test('empty list still reports one page', () => {
  const r = paginate([], 1, 10)
  assert.strictEqual(r.totalPages, 1)
  assert.strictEqual(r.hasNext, false)
})

test('invalid size falls back to default', () => {
  const r = paginate(items, 1, 'abc')
  assert.strictEqual(r.items.length, 20)
})
EOF
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-03-04T15:30:00Z' GIT_COMMITTER_DATE='2026-03-04T15:30:00Z' git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'Return page metadata from paginate()'
