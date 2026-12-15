#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
mkdir -p 'src' 'data' 'test'
cat > 'package.json' <<'EOF_FILE'
{
  "name": "comments",
  "version": "1.2.0",
  "private": true,
  "scripts": { "test": "node --test" }
}
EOF_FILE
cat > 'src/notify.js' <<'EOF_FILE'
'use strict'

// One notification per mentioned person per comment, however many times they
// are mentioned.
function recipients(comment, users) {
  const seen = new Set()
  const out = []
  for (const handle of comment.mentions) {
    const user = users[handle]
    if (!user || seen.has(user.id)) continue
    seen.add(user.id)
    out.push(user)
  }
  return out
}

module.exports = { recipients }
EOF_FILE
cat > 'data/users.json' <<'EOF_FILE'
{
  "ana": { "id": 1, "name": "Ana Lis" },
  "bo": { "id": 2, "name": "Bo Chen" },
  "cy": { "id": 3, "name": "Cy Ortiz" }
}
EOF_FILE
cat > 'test/notify.test.js' <<'EOF_FILE'
'use strict'
const test = require('node:test')
const assert = require('node:assert')
const { recipients } = require('../src/notify')
const users = require('../data/users.json')

test('a mentioned person is notified', () => {
  assert.deepStrictEqual(recipients({ mentions: ['ana'] }, users).map(u => u.id), [1])
})

test('one notification per person per comment', () => {
  assert.strictEqual(recipients({ mentions: ['bo', 'bo', 'bo'] }, users).length, 1)
})
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-09-07T08:20:00Z' GIT_COMMITTER_DATE='2026-09-07T08:20:00Z' git -c user.name='Tom Reyes' -c user.email='tom.reyes@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'feat: notify mentioned people'
mkdir -p 'src'
cat > 'src/notify.js' <<'EOF_FILE'
'use strict'

// One notification per mentioned person per comment, however many times they
// are mentioned.
function recipients(comment, users) {
  const seen = {}
  const out = []
  for (const handle of comment.mentions) {
    const user = users[handle]
    if (!user || seen[user]) continue
    seen[user] = true
    out.push(user)
  }
  return out
}

module.exports = { recipients }
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-09-15T13:50:00Z' GIT_COMMITTER_DATE='2026-09-15T13:50:00Z' git -c user.name='Ola Nowak' -c user.email='ola.nowak@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'refactor: plain object for the seen list'
mkdir -p 'src'
cat > 'src/mentions.js' <<'EOF_FILE'
'use strict'

// Finds @handles in a comment body.
function parseMentions(body) {
  return (body.match(/@[a-z0-9_]+/gi) || []).map(m => m.slice(1).toLowerCase())
}

module.exports = { parseMentions }
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-09-23T10:30:00Z' GIT_COMMITTER_DATE='2026-09-23T10:30:00Z' git -c user.name='Priya Shah' -c user.email='priya.shah@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'feat: parse @mentions from the comment body'
mkdir -p 'src'
cat > 'src/notify.js' <<'EOF_FILE'
'use strict'

// One notification per mentioned person per comment, however many times they
// are mentioned.
function recipients(comment, users) {
  const seen = new Set()
  const out = []
  for (const handle of comment.mentions) {
    const user = users[handle]
    if (!user || seen.has(user.id)) continue
    seen.add(user.id)
    out.push(user)
  }
  return out
}

module.exports = { recipients }
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-09-23T17:30:00Z' GIT_COMMITTER_DATE='2026-09-23T17:30:00Z' git -c user.name='Tom Reyes' -c user.email='tom.reyes@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'fix: track notified people by id'
