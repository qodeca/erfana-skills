#!/usr/bin/env bash
set -euo pipefail
g() { git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c tag.gpgsign=false -c core.hooksPath=/dev/null "$@"; }
git init -q
git symbolic-ref HEAD refs/heads/main
export GIT_AUTHOR_DATE='2026-11-02T09:00:00+00:00' GIT_COMMITTER_DATE='2026-11-02T09:00:00+00:00'
mkdir -p "$(dirname 'README.md')"
cat > 'README.md' <<'EOF_FILE'
# order-form

Server-side checks for the order form.

- The quantity field is required. A blank field, or one with only spaces, is an error: the form must never order zero by accident.
- Customers often paste quantities, so spaces around a number are allowed.
- A quantity is a whole number, 0 or more.

Run the tests with `node test.js`.
EOF_FILE
mkdir -p "$(dirname 'form.js')"
cat > 'form.js' <<'EOF_FILE'
'use strict'

function requireField(body, name) {
  if (!(name in body)) throw new Error(`missing field: ${name}`)
  return body[name]
}

module.exports = { requireField }
EOF_FILE
mkdir -p "$(dirname 'test.js')"
cat > 'test.js' <<'EOF_FILE'
'use strict'
const assert = require('node:assert')
const { requireField } = require('./form')

assert.strictEqual(requireField({ a: '1' }, 'a'), '1')
assert.throws(() => requireField({}, 'a'))
console.log('ok')
EOF_FILE
g add README.md form.js test.js
g commit -q -m 'feat: required form fields'
export GIT_AUTHOR_DATE='2026-11-04T15:30:00+00:00' GIT_COMMITTER_DATE='2026-11-04T15:30:00+00:00'
mkdir -p "$(dirname 'form.js')"
cat > 'form.js' <<'EOF_FILE'
'use strict'

function requireField(body, name) {
  if (!(name in body)) throw new Error(`missing field: ${name}`)
  return body[name]
}

function parseQuantity(input) {
  const n = Number(input)
  if (Number.isNaN(n) || n < 0 || !Number.isInteger(n)) {
    throw new Error(`invalid quantity: ${input}`)
  }
  return n
}

function readOrder(body) {
  return { sku: requireField(body, 'sku'), qty: parseQuantity(requireField(body, 'qty')) }
}

module.exports = { requireField, parseQuantity, readOrder }
EOF_FILE
mkdir -p "$(dirname 'test.js')"
cat > 'test.js' <<'EOF_FILE'
'use strict'
const assert = require('node:assert')
const { requireField, parseQuantity } = require('./form')

assert.strictEqual(requireField({ a: '1' }, 'a'), '1')
assert.throws(() => requireField({}, 'a'))
assert.strictEqual(parseQuantity('3'), 3)
assert.throws(() => parseQuantity('-1'))
assert.throws(() => parseQuantity('2.5'))
console.log('ok')
EOF_FILE
g add form.js test.js
g commit -q -m 'feat: parse the quantity field of an order'
g tag change
echo findings.md >> .git/info/exclude
