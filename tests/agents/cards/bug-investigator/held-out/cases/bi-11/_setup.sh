#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
mkdir -p 'src' 'config' 'test'
cat > 'package.json' <<'EOF_FILE'
{
  "name": "moderation",
  "version": "0.1.0",
  "private": true,
  "scripts": { "test": "node --test" }
}
EOF_FILE
cat > 'src/moderate.js' <<'EOF_FILE'
'use strict'

// Each rule matches a whole word, case-insensitive.
function compile(words) {
  return words.map((w, i) => ({ id: 'R' + (i + 1), pattern: new RegExp('\\b' + w + '\\b', 'i') }))
}

function isBlocked(text, rules) {
  return rules.some(r => r.pattern.test(text))
}

module.exports = { compile, isBlocked }
EOF_FILE
cat > 'config/blocklist.json' <<'EOF_FILE'
["spam", "casino", "lottery"]
EOF_FILE
cat > 'test/moderate.test.js' <<'EOF_FILE'
'use strict'
const test = require('node:test')
const assert = require('node:assert')
const { compile, isBlocked } = require('../src/moderate')

const rules = compile(['spam', 'casino'])

test('blocks a listed word', () => {
  assert.strictEqual(isBlocked('Buy SPAM now', rules), true)
})

test('lets clean text through', () => {
  assert.strictEqual(isBlocked('Lovely weather', rules), false)
})
EOF_FILE
cat > 'README.md' <<'EOF_FILE'
# moderation

`isBlocked(text, compile(words))` tells whether a post contains a blocked word from `config/blocklist.json`.

Rules match whole words only, case-insensitive: "spam" blocks "Spam!" but not "spamalot".
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-10-05T09:00:00Z' GIT_COMMITTER_DATE='2026-10-05T09:00:00Z' git -c user.name='Ola Nowak' -c user.email='ola.nowak@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'feat: blocklist for posts'
mkdir -p 'src'
cat > 'src/moderate.js' <<'EOF_FILE'
'use strict'

// Each rule matches a whole word, case-insensitive.
function compile(words) {
  return words.map((w, i) => ({ id: 'R' + (i + 1), pattern: new RegExp('\\b' + w + '\\b', 'i') }))
}

function isBlocked(text, rules, log = () => {}) {
  for (const rule of rules) {
    if (rule.pattern.test(text)) {
      log('blocked by ' + rule.id)
      return true
    } else {
      return false
    }
  }
  return false
}

module.exports = { compile, isBlocked }
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-10-13T11:30:00Z' GIT_COMMITTER_DATE='2026-10-13T11:30:00Z' git -c user.name='Tom Reyes' -c user.email='tom.reyes@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'feat: log which rule blocked a post'
cat > 'package.json' <<'EOF_FILE'
{
  "name": "moderation",
  "version": "0.2.0",
  "private": true,
  "scripts": { "test": "node --test" }
}
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-10-20T14:00:00Z' GIT_COMMITTER_DATE='2026-10-20T14:00:00Z' git -c user.name='Priya Shah' -c user.email='priya.shah@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'chore: bump version to 0.2.0'
