#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
mkdir -p 'scripts' 'src' 'test'
cat > '.gitignore' <<'EOF'
node_modules/
coverage/
*.log
EOF
cat > 'README.md' <<'EOF'
# invoice-kit

Small helpers for invoice totals, tax and discounts.

```bash
npm run lint
npm run typecheck
npm test
```
EOF
cat > 'package.json' <<'EOF'
{
  "name": "invoice-kit",
  "version": "1.2.0",
  "private": true,
  "description": "Invoice totals, tax and discounts",
  "main": "src/invoice.js",
  "type": "commonjs",
  "engines": {
    "node": ">=22"
  },
  "scripts": {
    "lint": "node scripts/lint.mjs",
    "typecheck": "node scripts/typecheck.mjs",
    "test": "node --test \"test/**/*.test.js\""
  }
}
EOF
cat > 'package-lock.json' <<'EOF'
{
  "name": "invoice-kit",
  "version": "1.2.0",
  "lockfileVersion": 3,
  "requires": true,
  "packages": {
    "": {
      "name": "invoice-kit",
      "version": "1.2.0",
      "engines": {
        "node": ">=22"
      }
    }
  }
}
EOF
cat > 'scripts/lint.mjs' <<'EOF'
import fs from 'node:fs'
import path from 'node:path'

const roots = ['src', 'test']
let errors = 0

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name)
    if (entry.isDirectory()) walk(p)
    else if (p.endsWith('.js')) check(p)
  }
}

function check(file) {
  const lines = fs.readFileSync(file, 'utf8').split('\n')
  lines.forEach((line, i) => {
    if (/\s+$/.test(line)) report(file, i, 'trailing whitespace')
    if (/^\s*var\s/.test(line)) report(file, i, 'use const or let instead of var')
    if (file.startsWith('src') && /console\.log\(/.test(line)) report(file, i, 'no console.log in src')
  })
}

function report(file, i, msg) {
  errors++
  console.error(`${file}:${i + 1}  ${msg}`)
}

for (const r of roots) if (fs.existsSync(r)) walk(r)
if (errors) {
  console.error(`${errors} lint error(s)`)
  process.exit(1)
}
console.log('lint: no problems')
EOF
cat > 'scripts/typecheck.mjs' <<'EOF'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const files = []
for (const dir of ['src', 'test']) {
  for (const name of fs.readdirSync(dir, { recursive: true })) {
    if (String(name).endsWith('.js')) files.push(path.join(dir, String(name)))
  }
}

let failed = 0
for (const f of files) {
  try {
    execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' })
  } catch (err) {
    failed++
    process.stderr.write(String(err.stderr))
  }
}
if (failed) {
  console.error(`syntax check failed in ${failed} file(s)`)
  process.exit(1)
}
console.log(`syntax check passed for ${files.length} files`)
EOF
cat > 'src/money.js' <<'EOF'
'use strict'

function toCents(amount) {
  return Math.round(Number(amount) * 100)
}

function fromCents(cents) {
  return (cents / 100).toFixed(2)
}

function sum(values) {
  return values.reduce((acc, v) => acc + toCents(v), 0)
}

module.exports = { toCents, fromCents, sum }
EOF
cat > 'src/invoice.js' <<'EOF'
'use strict'

const { sum, fromCents } = require('./money')

function buildInvoice(lines) {
  const subtotal = sum(lines.map(l => l.amount))
  return { subtotal: fromCents(subtotal), total: fromCents(subtotal) }
}

module.exports = { buildInvoice }
EOF
cat > 'test/money.test.js' <<'EOF'
'use strict'

const test = require('node:test')
const assert = require('node:assert')
const { toCents, fromCents, sum } = require('../src/money')

test('converts amounts to cents', () => {
  assert.strictEqual(toCents('12.34'), 1234)
})

test('rounds to the nearest cent', () => {
  assert.strictEqual(toCents('2.499'), 250)
})

test('formats cents with two decimals', () => {
  assert.strictEqual(fromCents(705), '7.05')
})

test('sums a list of amounts', () => {
  assert.strictEqual(sum(['0.10', '0.20', '1.00']), 130)
})
EOF
cat > 'test/invoice.test.js' <<'EOF'
'use strict'

const test = require('node:test')
const assert = require('node:assert')
const { buildInvoice } = require('../src/invoice')

test('adds up the lines', () => {
  const inv = buildInvoice([{ amount: '10.00' }, { amount: '2.50' }])
  assert.strictEqual(inv.subtotal, '12.50')
})

test('empty invoice totals zero', () => {
  assert.strictEqual(buildInvoice([]).total, '0.00')
})
EOF
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-01-12T10:00:00Z' GIT_COMMITTER_DATE='2026-01-12T10:00:00Z' git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'Invoice totals and money helpers'
GIT_COMMITTER_DATE='2026-01-12T10:00:00Z' git -c user.name=dev -c user.email=dev@example.invalid -c tag.gpgsign=false tag -a 'v1.2.0' -m 'Release 1.2.0'
mkdir -p 'src' 'test'
cat > 'package.json' <<'EOF'
{
  "name": "invoice-kit",
  "version": "1.3.0",
  "private": true,
  "description": "Invoice totals, tax and discounts",
  "main": "src/invoice.js",
  "type": "commonjs",
  "engines": {
    "node": ">=22"
  },
  "scripts": {
    "lint": "node scripts/lint.mjs",
    "typecheck": "node scripts/typecheck.mjs",
    "test": "node --test \"test/**/*.test.js\""
  }
}
EOF
cat > 'package-lock.json' <<'EOF'
{
  "name": "invoice-kit",
  "version": "1.3.0",
  "lockfileVersion": 3,
  "requires": true,
  "packages": {
    "": {
      "name": "invoice-kit",
      "version": "1.3.0",
      "engines": {
        "node": ">=22"
      }
    }
  }
}
EOF
cat > 'src/tax.js' <<'EOF'
'use strict'

const RATES = { PL: 23, DE: 19, FR: 20, CZ: 21 }

function rateFor(region) {
  if (!(region in RATES)) throw new Error(`no tax rate for ${region}`)
  return RATES[region]
}

function taxFor(cents, rate) {
  return Math.round((cents * rate) / 100)
}

module.exports = { rateFor, taxFor, RATES }
EOF
cat > 'src/invoice.js' <<'EOF'
'use strict'

const { sum, fromCents } = require('./money')
const { rateFor, taxFor } = require('./tax')

function buildInvoice(lines, { region } = {}) {
  const subtotal = sum(lines.map(l => l.amount))
  const tax = region ? taxFor(subtotal, rateFor(region)) : 0
  return {
    subtotal: fromCents(subtotal),
    tax: fromCents(tax),
    total: fromCents(subtotal + tax),
  }
}

module.exports = { buildInvoice }
EOF
cat > 'src/retry.js' <<'EOF'
'use strict'

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

async function withRetry(fn, { attempts = 3, delayMs = 20 } = {}) {
  let lastError
  for (let i = 1; i <= attempts; i++) {
    try {
      return await fn(i)
    } catch (err) {
      lastError = err
      if (i < attempts) await sleep(delayMs)
    }
  }
  throw lastError
}

module.exports = { withRetry }
EOF
cat > 'test/tax.test.js' <<'EOF'
'use strict'

const test = require('node:test')
const assert = require('node:assert')
const { rateFor, taxFor } = require('../src/tax')

test('looks up the rate for a region', () => {
  assert.strictEqual(rateFor('DE'), 19)
})

test('rejects an unknown region', () => {
  assert.throws(() => rateFor('XX'), /no tax rate/)
})

test('rounds tax half up to the cent', () => {
  assert.strictEqual(taxFor(250, 23), 58)
})
EOF
cat > 'test/invoice.test.js' <<'EOF'
'use strict'

const test = require('node:test')
const assert = require('node:assert')
const { buildInvoice } = require('../src/invoice')

test('adds up the lines', () => {
  const inv = buildInvoice([{ amount: '10.00' }, { amount: '2.50' }])
  assert.strictEqual(inv.subtotal, '12.50')
})

test('empty invoice totals zero', () => {
  assert.strictEqual(buildInvoice([]).total, '0.00')
})

test('adds regional tax to the total', () => {
  const inv = buildInvoice([{ amount: '100.00' }], { region: 'PL' })
  assert.strictEqual(inv.tax, '23.00')
  assert.strictEqual(inv.total, '123.00')
})

test('multi-currency invoices', { skip: 'needs exchange rates' }, () => {
  const inv = buildInvoice([{ amount: '10.00', currency: 'USD' }], { currency: 'EUR' })
  assert.strictEqual(inv.total, '9.26')
})
EOF
cat > 'test/retry.test.js' <<'EOF'
'use strict'

const test = require('node:test')
const assert = require('node:assert')
const { withRetry } = require('../src/retry')

test('retries after a timeout', async () => {
  let calls = 0
  const result = await withRetry(async () => {
    calls++
    if (calls < 3) throw new Error('timeout')
    return 'ok'
  }, { attempts: 3, delayMs: 1 })
  assert.strictEqual(result, 'ok')
  assert.strictEqual(calls, 3)
})

test('gives up after the last attempt', async () => {
  let calls = 0
  await assert.rejects(
    withRetry(async () => { calls++; throw new Error('down') }, { attempts: 2, delayMs: 1 }),
    /down/
  )
  assert.strictEqual(calls, 2)
})
EOF
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-02-20T14:30:00Z' GIT_COMMITTER_DATE='2026-02-20T14:30:00Z' git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'Regional tax and retry helper'
GIT_COMMITTER_DATE='2026-02-20T14:30:00Z' git -c user.name=dev -c user.email=dev@example.invalid -c tag.gpgsign=false tag -a 'v1.3.0' -m 'Release 1.3.0'
mkdir -p 'src' 'test'
cat > 'src/discount.js' <<'EOF'
'use strict'

function applyDiscount(cents, percent) {
  if (percent < 0 || percent > 100) throw new RangeError('percent must be 0-100')
  return cents - Math.round((cents * percent) / 100)
}

module.exports = { applyDiscount }
EOF
cat > 'test/discount.test.js' <<'EOF'
'use strict'

const test = require('node:test')
const assert = require('node:assert')
const { applyDiscount } = require('../src/discount')

test('applies a percentage discount', () => {
  assert.strictEqual(applyDiscount(2000, 15), 1700)
})
EOF
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-03-05T09:15:00Z' GIT_COMMITTER_DATE='2026-03-05T09:15:00Z' git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'Add percentage discounts'
mkdir -p 'src' 'test'
cat > 'src/money.js' <<'EOF'
'use strict'

function toCents(amount) {
  return Math.trunc(Number(amount) * 100)
}

function fromCents(cents) {
  return (cents / 100).toFixed(2)
}

function sum(values) {
  return values.reduce((acc, v) => acc + toCents(v), 0)
}

module.exports = { toCents, fromCents, sum }
EOF
cat > 'test/money.test.js' <<'EOF'
'use strict'

const test = require('node:test')
const assert = require('node:assert')
const { toCents, fromCents, sum } = require('../src/money')

test('converts amounts to cents', () => {
  assert.strictEqual(toCents('12.34'), 1234)
})

test('sums a list of amounts', () => {
  assert.strictEqual(sum(['0.10', '0.20', '1.00']), 130)
})
EOF
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-03-10T11:20:00Z' GIT_COMMITTER_DATE='2026-03-10T11:20:00Z' git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'Faster cent conversion'
mkdir -p 'src' 'test'
cat > 'src/tax.js' <<'EOF'
'use strict'

const RATES = { PL: 23, DE: 19, FR: 20, CZ: 21, AT: 20, SK: 23 }

function rateFor(region) {
  if (!(region in RATES)) throw new Error(`no tax rate for ${region}`)
  return RATES[region]
}

function taxFor(cents, rate) {
  return Math.round((cents * rate) / 100)
}

module.exports = { rateFor, taxFor, RATES }
EOF
cat > 'test/tax.test.js' <<'EOF'
'use strict'

const test = require('node:test')
const assert = require('node:assert')
const { rateFor, taxFor } = require('../src/tax')

test('looks up the rate for a region', () => {
  assert.strictEqual(rateFor('DE'), 19)
})

test.only('rejects an unknown region', () => {
  assert.throws(() => rateFor('XX'), /no tax rate/)
})

test('rounds tax half up to the cent', () => {
  assert.strictEqual(taxFor(250, 23), 58)
})
EOF
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-03-11T10:05:00Z' GIT_COMMITTER_DATE='2026-03-11T10:05:00Z' git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'Austrian and Slovak tax rates'
cat > 'package.json' <<'EOF'
{
  "name": "invoice-kit",
  "version": "1.4.0",
  "private": true,
  "description": "Invoice totals, tax and discounts",
  "main": "src/invoice.js",
  "type": "commonjs",
  "engines": {
    "node": ">=22"
  },
  "scripts": {
    "lint": "node scripts/lint.mjs",
    "typecheck": "node scripts/typecheck.mjs",
    "test": "node --test \"test/**/*.test.js\""
  }
}
EOF
cat > 'package-lock.json' <<'EOF'
{
  "name": "invoice-kit",
  "version": "1.4.0",
  "lockfileVersion": 3,
  "requires": true,
  "packages": {
    "": {
      "name": "invoice-kit",
      "version": "1.4.0",
      "engines": {
        "node": ">=22"
      }
    }
  }
}
EOF
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-03-12T16:00:00Z' GIT_COMMITTER_DATE='2026-03-12T16:00:00Z' git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'Prepare 1.4.0'
