#!/usr/bin/env bash
set -euo pipefail
g() { git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c tag.gpgsign=false -c core.hooksPath=/dev/null "$@"; }
git init -q
git symbolic-ref HEAD refs/heads/main
export GIT_AUTHOR_DATE='2026-11-02T09:00:00+00:00' GIT_COMMITTER_DATE='2026-11-02T09:00:00+00:00'
mkdir -p "$(dirname 'README.md')"
cat > 'README.md' <<'EOF_FILE'
# basket

Basket total shown at checkout.

- Prices are numbers in PLN. The total is shown with two decimals and rounds half up: a total of 1.005 shows as `1.01`.
- An empty basket shows `0.00`.

Run the tests with `node test.js`.
EOF_FILE
mkdir -p "$(dirname 'basket.js')"
cat > 'basket.js' <<'EOF_FILE'
'use strict'

function lineAmount(price, qty) {
  return price * qty
}

module.exports = { lineAmount }
EOF_FILE
mkdir -p "$(dirname 'test.js')"
cat > 'test.js' <<'EOF_FILE'
'use strict'
const assert = require('node:assert')
const { lineAmount } = require('./basket')

assert.strictEqual(lineAmount(2.5, 2), 5)
console.log('ok')
EOF_FILE
g add README.md basket.js test.js
g commit -q -m 'feat: basket line amount'
export GIT_AUTHOR_DATE='2026-11-04T15:30:00+00:00' GIT_COMMITTER_DATE='2026-11-04T15:30:00+00:00'
mkdir -p "$(dirname 'basket.js')"
cat > 'basket.js' <<'EOF_FILE'
'use strict'

function lineAmount(price, qty) {
  return price * qty
}

function formatTotal(amounts) {
  const sum = amounts.reduce((a, b) => a + b)
  return sum.toFixed(2)
}

module.exports = { lineAmount, formatTotal }
EOF_FILE
mkdir -p "$(dirname 'test.js')"
cat > 'test.js' <<'EOF_FILE'
'use strict'
const assert = require('node:assert')
const { lineAmount, formatTotal } = require('./basket')

assert.strictEqual(lineAmount(2.5, 2), 5)
assert.strictEqual(formatTotal([5, 2.5]), '7.50')
console.log('ok')
EOF_FILE
g add basket.js test.js
g commit -q -m 'feat: format the basket total'
g tag change
echo findings.md >> .git/info/exclude
