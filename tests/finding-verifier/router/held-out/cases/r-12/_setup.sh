#!/usr/bin/env bash
set -euo pipefail
g() { git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c tag.gpgsign=false -c core.hooksPath=/dev/null "$@"; }
git init -q
git symbolic-ref HEAD refs/heads/main
export GIT_AUTHOR_DATE='2026-11-02T09:00:00+00:00' GIT_COMMITTER_DATE='2026-11-02T09:00:00+00:00'
mkdir -p "$(dirname 'README.md')"
cat > 'README.md' <<'EOF_FILE'
# import-codes

Parses product codes from the warehouse export.

- A code list is comma-separated numbers with optional spaces: `"1, 2, 3"` gives `[1, 2, 3]`.
- A single code may have leading zeros: `"08"` is code 8.

Run the tests with `node test.js`.
EOF_FILE
mkdir -p "$(dirname 'codes.js')"
cat > 'codes.js' <<'EOF_FILE'
'use strict'

function isCode(s) {
  return /^\d+$/.test(s)
}

module.exports = { isCode }
EOF_FILE
mkdir -p "$(dirname 'test.js')"
cat > 'test.js' <<'EOF_FILE'
'use strict'
const assert = require('node:assert')
const { isCode } = require('./codes')

assert.ok(isCode('12'))
assert.ok(!isCode('1a'))
console.log('ok')
EOF_FILE
g add README.md codes.js test.js
g commit -q -m 'feat: code format check'
export GIT_AUTHOR_DATE='2026-11-04T15:30:00+00:00' GIT_COMMITTER_DATE='2026-11-04T15:30:00+00:00'
mkdir -p "$(dirname 'codes.js')"
cat > 'codes.js' <<'EOF_FILE'
'use strict'

function isCode(s) {
  return /^\d+$/.test(s)
}

function parseList(text) {
  return text.split(',').map(s => s.trim()).map(parseInt)
}

function parseCode(s) {
  return parseInt(s)
}

module.exports = { isCode, parseList, parseCode }
EOF_FILE
mkdir -p "$(dirname 'test.js')"
cat > 'test.js' <<'EOF_FILE'
'use strict'
const assert = require('node:assert')
const { isCode, parseList, parseCode } = require('./codes')

assert.ok(isCode('12'))
assert.ok(!isCode('1a'))
assert.deepStrictEqual(parseList('7'), [7])
assert.strictEqual(parseCode('42'), 42)
console.log('ok')
EOF_FILE
g add codes.js test.js
g commit -q -m 'feat: parse code lists and single codes'
g tag change
echo findings.md >> .git/info/exclude
