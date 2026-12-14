#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
mkdir -p 'src' 'test'
cat > 'package.json' <<'EOF_FILE'
{
  "name": "cart",
  "version": "0.4.0",
  "private": true,
  "scripts": { "test": "node --test" }
}
EOF_FILE
cat > 'src/cart.js' <<'EOF_FILE'
'use strict'

const MAX_QTY = 99

// Sets the quantity of one line. 0 removes the line; more than 99 is capped
// at 99 (warehouse picking limit per order line).
function setQuantity(cart, sku, qty) {
  const n = Math.min(qty, MAX_QTY)
  if (!Number.isInteger(n) || n < 0) throw new RangeError('quantity must be a whole number, 0 or more')
  if (n === 0) {
    cart.lines = cart.lines.filter(l => l.sku !== sku)
    return cart
  }
  const line = cart.lines.find(l => l.sku === sku)
  if (line) line.qty = n
  else cart.lines.push({ sku, qty: n })
  return cart
}

module.exports = { setQuantity, MAX_QTY }
EOF_FILE
cat > 'test/cart.test.js' <<'EOF_FILE'
'use strict'
const test = require('node:test')
const assert = require('node:assert')
const { setQuantity } = require('../src/cart')

test('sets a quantity', () => {
  const c = setQuantity({ lines: [] }, 'MUG', 2)
  assert.deepStrictEqual(c.lines, [{ sku: 'MUG', qty: 2 }])
})

test('caps at 99 per line', () => {
  const c = setQuantity({ lines: [] }, 'MUG', 150)
  assert.strictEqual(c.lines[0].qty, 99)
})
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-03-02T09:00:00Z' GIT_COMMITTER_DATE='2026-03-02T09:00:00Z' git -c user.name='Tom Reyes' -c user.email='tom.reyes@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'feat: set line quantity in the cart'
mkdir -p 'src' 'test'
cat > 'src/cart.js' <<'EOF_FILE'
'use strict'

const MAX_QTY = 99

// Sets the quantity of one line. 0 removes the line; more than 99 is capped
// at 99 (warehouse picking limit per order line).
function setQuantity(cart, sku, qty) {
  // The form sends strings; an empty field means 1.
  const n = Math.min(Number(qty) || 1, MAX_QTY)
  if (!Number.isInteger(n) || n < 0) throw new RangeError('quantity must be a whole number, 0 or more')
  if (n === 0) {
    cart.lines = cart.lines.filter(l => l.sku !== sku)
    return cart
  }
  const line = cart.lines.find(l => l.sku === sku)
  if (line) line.qty = n
  else cart.lines.push({ sku, qty: n })
  return cart
}

module.exports = { setQuantity, MAX_QTY }
EOF_FILE
cat > 'test/cart.test.js' <<'EOF_FILE'
'use strict'
const test = require('node:test')
const assert = require('node:assert')
const { setQuantity } = require('../src/cart')

test('sets a quantity', () => {
  const c = setQuantity({ lines: [] }, 'MUG', 2)
  assert.deepStrictEqual(c.lines, [{ sku: 'MUG', qty: 2 }])
})

test('caps at 99 per line', () => {
  const c = setQuantity({ lines: [] }, 'MUG', 150)
  assert.strictEqual(c.lines[0].qty, 99)
})

test('an empty field means 1', () => {
  const c = setQuantity({ lines: [] }, 'MUG', '')
  assert.strictEqual(c.lines[0].qty, 1)
})
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-03-09T14:20:00Z' GIT_COMMITTER_DATE='2026-03-09T14:20:00Z' git -c user.name='Priya Shah' -c user.email='priya.shah@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'feat: accept the quantity field as text, empty means 1'
mkdir -p 'src'
cat > 'src/total.js' <<'EOF_FILE'
'use strict'

function cartTotal(cart, prices) {
  return cart.lines.reduce((s, l) => s + l.qty * prices[l.sku], 0)
}

module.exports = { cartTotal }
EOF_FILE
cat > 'README.md' <<'EOF_FILE'
# cart

Cart line logic for the shop.

- Quantity 0 removes the line.
- At most 99 per line: the warehouse picks at most 99 units of one item per order line, so larger quantities are capped at 99. Bulk buyers use the trade desk.
- The quantity field sends strings; an empty field means 1.
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-03-16T10:40:00Z' GIT_COMMITTER_DATE='2026-03-16T10:40:00Z' git -c user.name='Ola Nowak' -c user.email='ola.nowak@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'feat: cart total'
mkdir -p 'src'
cat > 'src/cart.js' <<'EOF_FILE'
'use strict'

const MAX_QTY = 99

// Sets the quantity of one line. 0 removes the line; more than 99 is capped
// at 99 (warehouse picking limit per order line).
function setQuantity(cart, sku, qty) {
  // The form sends strings; an empty field means 1.
  const n = Math.min(qty === '' ? 1 : Number(qty), MAX_QTY)
  if (!Number.isInteger(n) || n < 0) throw new RangeError('quantity must be a whole number, 0 or more')
  if (n === 0) {
    cart.lines = cart.lines.filter(l => l.sku !== sku)
    return cart
  }
  const line = cart.lines.find(l => l.sku === sku)
  if (line) line.qty = n
  else cart.lines.push({ sku, qty: n })
  return cart
}

module.exports = { setQuantity, MAX_QTY }
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-03-16T17:40:00Z' GIT_COMMITTER_DATE='2026-03-16T17:40:00Z' git -c user.name='Tom Reyes' -c user.email='tom.reyes@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'fix: quantity 0 removes the line again'
