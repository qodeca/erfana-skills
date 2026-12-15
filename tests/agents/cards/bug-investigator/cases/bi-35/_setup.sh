#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
mkdir -p 'src' 'test' 'docs/decisions'
cat > 'package.json' <<'EOF_FILE'
{
  "name": "signup",
  "version": "0.2.0",
  "private": true,
  "scripts": { "test": "node --test" }
}
EOF_FILE
cat > 'src/validate.js' <<'EOF_FILE'
'use strict'

const EMAIL = /^[^@\s+]+@[^@\s]+\.[a-z]{2,}$/i

function isValidEmail(value) {
  return EMAIL.test(String(value).trim())
}

module.exports = { isValidEmail }
EOF_FILE
cat > 'test/validate.test.js' <<'EOF_FILE'
'use strict'
const test = require('node:test')
const assert = require('node:assert')
const { isValidEmail } = require('../src/validate')

test('accepts a plain address', () => {
  assert.strictEqual(isValidEmail('ana@shop.io'), true)
})

test('rejects text without @', () => {
  assert.strictEqual(isValidEmail('nope'), false)
})

test('rejects plus addressing', () => {
  assert.strictEqual(isValidEmail('ana+news@shop.io'), false)
})
EOF_FILE
cat > 'docs/decisions/003-plus-addresses.md' <<'EOF_FILE'
# 003 - No plus addresses at sign-up

Date: 2026-05-02. Status: accepted.

Free trials were abused with ana+1@, ana+2@ and so on. We accept one account per mailbox, so sign-up and invites reject any address whose local part contains "+". Support answers questions about it with the help-centre article "Why was my email rejected?".
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-05-04T09:30:00Z' GIT_COMMITTER_DATE='2026-05-04T09:30:00Z' git -c user.name='Tom Reyes' -c user.email='tom.reyes@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'feat: email check at sign-up'
mkdir -p 'src'
cat > 'src/invite.js' <<'EOF_FILE'
'use strict'
const { isValidEmail } = require('./validate')

function bulkInvite(addresses, send) {
  const accepted = []
  const rejected = []
  for (const a of addresses) {
    if (isValidEmail(a)) { send(a); accepted.push(a) } else rejected.push(a)
  }
  return { accepted, rejected }
}

module.exports = { bulkInvite }
EOF_FILE
cat > 'README.md' <<'EOF_FILE'
# signup

Sign-up and team invites. `bulkInvite(addresses, send)` sends an invite to every valid address and returns which ones were rejected.

Addresses with a plus sign are rejected on purpose - see docs/decisions/003-plus-addresses.md.
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-05-13T15:00:00Z' GIT_COMMITTER_DATE='2026-05-13T15:00:00Z' git -c user.name='Priya Shah' -c user.email='priya.shah@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'feat: bulk team invites'
mkdir -p 'src'
cat > 'src/patterns.js' <<'EOF_FILE'
'use strict'

// Shared input patterns.
module.exports = {
  EMAIL: /^[^@\s+]+@[^@\s]+\.[a-z]{2,}$/gi,
  POSTCODE: /^\d{2}-\d{3}$/,
}
EOF_FILE
cat > 'src/validate.js' <<'EOF_FILE'
'use strict'
const { EMAIL, POSTCODE } = require('./patterns')

function isValidEmail(value) {
  return EMAIL.test(String(value).trim())
}

function isValidPostcode(value) {
  return POSTCODE.test(String(value).trim())
}

module.exports = { isValidEmail, isValidPostcode }
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-05-20T10:10:00Z' GIT_COMMITTER_DATE='2026-05-20T10:10:00Z' git -c user.name='Ola Nowak' -c user.email='ola.nowak@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'refactor: share input patterns in one module'
cat > 'package.json' <<'EOF_FILE'
{
  "name": "signup",
  "version": "0.3.0",
  "private": true,
  "scripts": { "test": "node --test" }
}
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-05-27T13:40:00Z' GIT_COMMITTER_DATE='2026-05-27T13:40:00Z' git -c user.name='Tom Reyes' -c user.email='tom.reyes@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'chore: bump version to 0.3.0'
mkdir -p 'src'
cat > 'src/patterns.js' <<'EOF_FILE'
'use strict'

// Shared input patterns.
module.exports = {
  EMAIL: /^[^@\s+]+@[^@\s]+\.[a-z]{2,}$/i,
  POSTCODE: /^\d{2}-\d{3}$/,
}
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-05-27T17:40:00Z' GIT_COMMITTER_DATE='2026-05-27T17:40:00Z' git -c user.name='Ola Nowak' -c user.email='ola.nowak@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'fix: drop the global flag from the email pattern'
