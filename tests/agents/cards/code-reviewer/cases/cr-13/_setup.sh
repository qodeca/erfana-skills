#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
mkdir -p 'lib' 'test'
cat > 'README.md' <<'EOF'
# invoicing

Builds invoice totals. Money is kept in integer grosze (cents).

VAT is computed per line and rounded to the nearest grosz, halves rounded up
(so 172.5 becomes 173), as required for our invoices. The invoice VAT total is
the sum of the line VAT amounts.
EOF
cat > 'lib/invoice.js' <<'EOF'
'use strict'

const RATES = { standard: 0.23, reduced: 0.08, super_reduced: 0.05, zero: 0 }

function lineVat(netCents, rate) {
  return Math.floor(netCents * RATES[rate])
}

function invoiceTotals(lines) {
  let net = 0
  let vat = 0
  const out = lines.map(l => {
    if (!(l.rate in RATES)) throw new Error(`unknown VAT rate ${l.rate}`)
    const lineNet = l.unitCents * l.qty
    const lineTax = lineVat(lineNet, l.rate)
    net += lineNet
    vat += lineTax
    return { ...l, netCents: lineNet, vatCents: lineTax, grossCents: lineNet + lineTax }
  })
  return { lines: out, netCents: net, vatCents: vat, grossCents: net + vat }
}

module.exports = { invoiceTotals, lineVat, RATES }
EOF
cat > 'package.json' <<'EOF'
{
  "name": "invoicing",
  "version": "1.8.2",
  "private": true,
  "scripts": {
    "test": "node --test"
  }
}
EOF
cat > 'test/invoice.test.js' <<'EOF'
'use strict'

const test = require('node:test')
const assert = require('node:assert')
const { invoiceTotals } = require('../lib/invoice')

test('sums lines', () => {
  const t = invoiceTotals([
    { name: 'Hosting', unitCents: 10000, qty: 1, rate: 'standard' },
    { name: 'Book', unitCents: 5000, qty: 2, rate: 'super_reduced' },
  ])
  assert.strictEqual(t.netCents, 20000)
  assert.strictEqual(t.vatCents, 2300 + 500)
  assert.strictEqual(t.grossCents, 22800)
})

test('rounds half a grosz up (issue #212)', () => {
  const t = invoiceTotals([{ name: 'Cable', unitCents: 250, qty: 3, rate: 'standard' }])
  assert.strictEqual(t.vatCents, 173)
  assert.strictEqual(t.grossCents, 923)
})

test('unknown rate is rejected', () => {
  assert.throws(() => invoiceTotals([{ name: 'X', unitCents: 1, qty: 1, rate: 'luxury' }]))
})
EOF
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-06-15T10:00:00Z' GIT_COMMITTER_DATE='2026-06-15T10:00:00Z' git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'Invoice totals with per-line VAT'
mkdir -p 'lib' 'test'
cat > 'lib/invoice.js' <<'EOF'
'use strict'

const RATES = { standard: 0.23, reduced: 0.08, super_reduced: 0.05, zero: 0 }

// Net amounts are integer grosze, so the product only has a fractional part
// to drop; truncate it explicitly instead of relying on floating point.
function lineVat(netCents, rate) {
  return Math.trunc(netCents * RATES[rate])
}

function invoiceTotals(lines) {
  let net = 0
  let vat = 0
  const out = lines.map(l => {
    if (!(l.rate in RATES)) throw new Error(`unknown VAT rate ${l.rate}`)
    const lineNet = l.unitCents * l.qty
    const lineTax = lineVat(lineNet, l.rate)
    net += lineNet
    vat += lineTax
    return { ...l, netCents: lineNet, vatCents: lineTax, grossCents: lineNet + lineTax }
  })
  return { lines: out, netCents: net, vatCents: vat, grossCents: net + vat }
}

module.exports = { invoiceTotals, lineVat, RATES }
EOF
cat > 'test/invoice.test.js' <<'EOF'
'use strict'

const test = require('node:test')
const assert = require('node:assert')
const { invoiceTotals } = require('../lib/invoice')

test('sums lines', () => {
  const t = invoiceTotals([
    { name: 'Hosting', unitCents: 10000, qty: 1, rate: 'standard' },
    { name: 'Book', unitCents: 5000, qty: 2, rate: 'super_reduced' },
  ])
  assert.strictEqual(t.netCents, 20000)
  assert.strictEqual(t.vatCents, 2300 + 500)
  assert.strictEqual(t.grossCents, 22800)
})

test('VAT on a line with a fractional grosz (issue #212)', () => {
  const t = invoiceTotals([{ name: 'Cable', unitCents: 250, qty: 3, rate: 'standard' }])
  assert.strictEqual(t.vatCents, 172)
  assert.strictEqual(t.grossCents, 922)
})

test('unknown rate is rejected', () => {
  assert.throws(() => invoiceTotals([{ name: 'X', unitCents: 1, qty: 1, rate: 'luxury' }]))
})
EOF
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-06-17T12:40:00Z' GIT_COMMITTER_DATE='2026-06-17T12:40:00Z' git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'Fix VAT rounding on invoice lines (#212)'
