#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
mkdir -p 'src' 'test'
cat > 'package.json' <<'EOF_FILE'
{
  "name": "invoicing",
  "version": "0.3.0",
  "private": true,
  "scripts": { "test": "node --test" }
}
EOF_FILE
cat > 'src/money.js' <<'EOF_FILE'
'use strict'

// All amounts are integer cents.
function lineNet(line) {
  const gross = line.qty * line.unitCents
  return gross - Math.round(gross * (line.discountPct || 0) / 100)
}

function invoiceTotals(lines, vatPct = 23) {
  const net = lines.reduce((s, l) => s + lineNet(l), 0)
  const vat = Math.round(net * vatPct / 100)
  return { net, vat, total: net + vat }
}

function format(cents) {
  return (cents / 100).toFixed(2)
}

module.exports = { lineNet, invoiceTotals, format }
EOF_FILE
cat > 'test/money.test.js' <<'EOF_FILE'
'use strict'
const test = require('node:test')
const assert = require('node:assert')
const { invoiceTotals, format } = require('../src/money')

test('net, VAT and total for two lines', () => {
  const t = invoiceTotals([{ qty: 2, unitCents: 1250 }, { qty: 1, unitCents: 500 }])
  assert.deepStrictEqual(t, { net: 3000, vat: 690, total: 3690 })
})

test('formats cents', () => {
  assert.strictEqual(format(3690), '36.90')
})
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-08-04T10:00:00Z' GIT_COMMITTER_DATE='2026-08-04T10:00:00Z' git -c user.name='Tom Reyes' -c user.email='tom.reyes@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'feat: invoice totals in integer cents'
mkdir -p 'test'
cat > 'test/money.test.js' <<'EOF_FILE'
'use strict'
const test = require('node:test')
const assert = require('node:assert')
const { invoiceTotals, format } = require('../src/money')

test('net, VAT and total for two lines', () => {
  const t = invoiceTotals([{ qty: 2, unitCents: 1250 }, { qty: 1, unitCents: 500 }])
  assert.deepStrictEqual(t, { net: 3000, vat: 690, total: 3690 })
})

test('a 10 percent line discount', () => {
  const t = invoiceTotals([{ qty: 1, unitCents: 4000, discountPct: 10 }])
  assert.strictEqual(t.net, 3600)
})

test('formats cents', () => {
  assert.strictEqual(format(3690), '36.90')
})
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-08-12T13:30:00Z' GIT_COMMITTER_DATE='2026-08-12T13:30:00Z' git -c user.name='Ola Nowak' -c user.email='ola.nowak@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'feat: percentage discount per line'
mkdir -p 'src' 'test' 'bin' 'examples'
cat > 'src/money.js' <<'EOF_FILE'
'use strict'

// Prices come from the product feed as decimal amounts (for example 12.99).
function toCents(amount) {
  return Math.floor(amount * 100)
}

function lineNet(line) {
  const gross = line.qty * toCents(line.unitPrice)
  return gross - Math.round(gross * (line.discountPct || 0) / 100)
}

function invoiceTotals(lines, vatPct = 23) {
  const net = lines.reduce((s, l) => s + lineNet(l), 0)
  const vat = Math.round(net * vatPct / 100)
  return { net, vat, total: net + vat }
}

function format(cents) {
  return (cents / 100).toFixed(2)
}

module.exports = { toCents, lineNet, invoiceTotals, format }
EOF_FILE
cat > 'test/money.test.js' <<'EOF_FILE'
'use strict'
const test = require('node:test')
const assert = require('node:assert')
const { invoiceTotals, format } = require('../src/money')

test('net, VAT and total for two lines', () => {
  const t = invoiceTotals([{ qty: 2, unitPrice: 12.5 }, { qty: 1, unitPrice: 5 }])
  assert.deepStrictEqual(t, { net: 3000, vat: 690, total: 3690 })
})

test('a 10 percent line discount', () => {
  const t = invoiceTotals([{ qty: 1, unitPrice: 40, discountPct: 10 }])
  assert.strictEqual(t.net, 3600)
})

test('formats cents', () => {
  assert.strictEqual(format(3690), '36.90')
})
EOF_FILE
cat > 'bin/invoice.js' <<'EOF_FILE'
#!/usr/bin/env node
'use strict'
const fs = require('node:fs')
const { invoiceTotals, format } = require('../src/money')

const order = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))
const t = invoiceTotals(order.lines)
console.log('Net   ' + format(t.net))
console.log('VAT   ' + format(t.vat))
console.log('Total ' + format(t.total))
EOF_FILE
chmod +x 'bin/invoice.js'
cat > 'examples/order.json' <<'EOF_FILE'
{
  "lines": [
    { "sku": "CLIP-20", "qty": 1, "unitPrice": 0.29 }
  ]
}
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-08-21T09:05:00Z' GIT_COMMITTER_DATE='2026-08-21T09:05:00Z' git -c user.name='Priya Shah' -c user.email='priya.shah@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'refactor: take decimal unit prices from the product feed'
cat > 'README.md' <<'EOF_FILE'
# invoicing

Builds invoice totals for the shop.

- Line net = quantity x unit price, minus the line discount, rounded to whole cents.
- VAT is computed once, on the invoice net total, and rounded to whole cents. It is not computed per line: our accountant confirmed that the tax office expects VAT on the invoice total, so per-line rounding is deliberately not used.
- Run `node bin/invoice.js <order.json>` to print an invoice.
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-08-28T15:45:00Z' GIT_COMMITTER_DATE='2026-08-28T15:45:00Z' git -c user.name='Tom Reyes' -c user.email='tom.reyes@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'docs: how totals are rounded'
mkdir -p 'src' 'examples'
cat > 'src/money.js' <<'EOF_FILE'
'use strict'

// Prices come from the product feed as decimal amounts (for example 12.99).
function toCents(amount) {
  return Math.round(amount * 100)
}

function lineNet(line) {
  const gross = line.qty * toCents(line.unitPrice)
  return gross - Math.round(gross * (line.discountPct || 0) / 100)
}

function invoiceTotals(lines, vatPct = 23) {
  const net = lines.reduce((s, l) => s + lineNet(l), 0)
  const vat = Math.round(net * vatPct / 100)
  return { net, vat, total: net + vat }
}

function format(cents) {
  return (cents / 100).toFixed(2)
}

module.exports = { toCents, lineNet, invoiceTotals, format }
EOF_FILE
cat > 'examples/order.json' <<'EOF_FILE'
{
  "lines": [
    { "sku": "CUP-01", "qty": 3, "unitPrice": 0.33 }
  ]
}
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-08-28T17:45:00Z' GIT_COMMITTER_DATE='2026-08-28T17:45:00Z' git -c user.name='Ola Nowak' -c user.email='ola.nowak@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'fix: round decimal prices to the nearest cent'
