#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
mkdir -p 'data' 'src' 'test'
cat > 'package.json' <<'EOF_FILE'
{
  "name": "pricing",
  "version": "1.0.0",
  "private": true,
  "scripts": { "test": "node --test" }
}
EOF_FILE
cat > 'data/prices.json' <<'EOF_FILE'
{
  "1": { "1": 9.5, "23": 19.99 },
  "12": { "3": 4.5, "4": 5.25 },
  "7": { "1": 12 }
}
EOF_FILE
cat > 'src/price.js' <<'EOF_FILE'
'use strict'
const PRICES = require('../data/prices.json')

// Prices are loaded once at start-up from data/prices.json.
function priceFor(productId, variantId) {
  const p = PRICES[productId]
  if (!p || p[variantId] === undefined) throw new Error('unknown product or variant')
  return p[variantId]
}

module.exports = { priceFor }
EOF_FILE
cat > 'test/price.test.js' <<'EOF_FILE'
'use strict'
const test = require('node:test')
const assert = require('node:assert')
const { priceFor } = require('../src/price')

test('price of a variant', () => {
  assert.strictEqual(priceFor(12, 3), 4.5)
})

test('unknown variant throws', () => {
  assert.throws(() => priceFor(7, 9))
})
EOF_FILE
cat > 'README.md' <<'EOF_FILE'
# pricing

`priceFor(productId, variantId)` returns the unit price.

Prices are read once from `data/prices.json` when the process starts and are kept in memory. A price change ships with a deploy (the file is part of the release), so the new price shows after the restart that every deploy does. This is deliberate: prices must not change in the middle of a checkout.
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-04-06T10:00:00Z' GIT_COMMITTER_DATE='2026-04-06T10:00:00Z' git -c user.name='Ola Nowak' -c user.email='ola.nowak@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'feat: price lookup by product and variant'
mkdir -p 'src'
cat > 'src/price.js' <<'EOF_FILE'
'use strict'
const PRICES = require('../data/prices.json')

const cache = new Map()

// Prices are loaded once at start-up from data/prices.json.
function lookup(productId, variantId) {
  const p = PRICES[productId]
  if (!p || p[variantId] === undefined) throw new Error('unknown product or variant')
  return p[variantId]
}

function priceFor(productId, variantId) {
  const key = String(productId) + String(variantId)
  if (!cache.has(key)) cache.set(key, lookup(productId, variantId))
  return cache.get(key)
}

module.exports = { priceFor }
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-04-14T12:30:00Z' GIT_COMMITTER_DATE='2026-04-14T12:30:00Z' git -c user.name='Tom Reyes' -c user.email='tom.reyes@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'perf: memoize price lookups'
cat > 'package.json' <<'EOF_FILE'
{
  "name": "pricing",
  "version": "1.1.0",
  "private": true,
  "scripts": { "test": "node --test" }
}
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-04-21T09:15:00Z' GIT_COMMITTER_DATE='2026-04-21T09:15:00Z' git -c user.name='Priya Shah' -c user.email='priya.shah@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'chore: bump version to 1.1.0'
mkdir -p 'src'
cat > 'src/price.js' <<'EOF_FILE'
'use strict'
const PRICES = require('../data/prices.json')

const cache = new Map()

// Prices are loaded once at start-up from data/prices.json.
function lookup(productId, variantId) {
  const p = PRICES[productId]
  if (!p || p[variantId] === undefined) throw new Error('unknown product or variant')
  return p[variantId]
}

function priceFor(productId, variantId) {
  const key = String(productId) + ':' + String(variantId)
  if (!cache.has(key)) cache.set(key, lookup(productId, variantId))
  return cache.get(key)
}

module.exports = { priceFor }
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-04-21T17:15:00Z' GIT_COMMITTER_DATE='2026-04-21T17:15:00Z' git -c user.name='Tom Reyes' -c user.email='tom.reyes@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'fix: separate product and variant in the price cache key'
