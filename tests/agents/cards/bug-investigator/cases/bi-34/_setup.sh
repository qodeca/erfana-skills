#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
mkdir -p 'src' 'test'
cat > 'package.json' <<'EOF_FILE'
{
  "name": "leaderboard",
  "version": "0.1.0",
  "private": true,
  "scripts": { "test": "node --test" }
}
EOF_FILE
cat > 'src/board.js' <<'EOF_FILE'
'use strict'

function rank(players) {
  return players.slice().sort((a, b) => b.score - a.score)
}

module.exports = { rank }
EOF_FILE
cat > 'test/board.test.js' <<'EOF_FILE'
'use strict'
const test = require('node:test')
const assert = require('node:assert')
const { rank } = require('../src/board')

test('higher score first', () => {
  const r = rank([{ name: 'Ana', score: 3 }, { name: 'Kim', score: 5 }])
  assert.deepStrictEqual(r.map(p => p.name), ['Kim', 'Ana'])
})
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-06-03T09:00:00Z' GIT_COMMITTER_DATE='2026-06-03T09:00:00Z' git -c user.name='Ola Nowak' -c user.email='ola.nowak@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'feat: rank players by score'
mkdir -p 'src' 'test'
cat > 'src/board.js' <<'EOF_FILE'
'use strict'

// Higher score first; equal scores ordered by name, A to Z.
function rank(players) {
  return players.slice().sort((a, b) => {
    if (a.score !== b.score) return a.score > b.score ? -1 : 1
    return a.name.localeCompare(b.name)
  })
}

module.exports = { rank }
EOF_FILE
cat > 'test/board.test.js' <<'EOF_FILE'
'use strict'
const test = require('node:test')
const assert = require('node:assert')
const { rank } = require('../src/board')

test('higher score first', () => {
  const r = rank([{ name: 'Ana', score: 3 }, { name: 'Kim', score: 5 }])
  assert.deepStrictEqual(r.map(p => p.name), ['Kim', 'Ana'])
})

test('equal scores are ordered by name', () => {
  const r = rank([{ name: 'Cy', score: 7 }, { name: 'Bo', score: 7 }])
  assert.deepStrictEqual(r.map(p => p.name), ['Bo', 'Cy'])
})
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-06-10T11:20:00Z' GIT_COMMITTER_DATE='2026-06-10T11:20:00Z' git -c user.name='Tom Reyes' -c user.email='tom.reyes@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'feat: break ties by name'
mkdir -p 'src' 'bin' 'test' 'data'
cat > 'src/csv.js' <<'EOF_FILE'
'use strict'

// name,score per line, with a header line.
function parseScores(text) {
  return text.trim().split('\n').slice(1).map(line => {
    const [name, score] = line.split(',').map(s => s.trim())
    return { name, score }
  })
}

module.exports = { parseScores }
EOF_FILE
cat > 'bin/rank.js' <<'EOF_FILE'
#!/usr/bin/env node
'use strict'
const fs = require('node:fs')
const { parseScores } = require('../src/csv')
const { rank } = require('../src/board')

const players = parseScores(fs.readFileSync(process.argv[2], 'utf8'))
rank(players).forEach((p, i) => console.log((i + 1) + '. ' + p.name + ' ' + p.score))
EOF_FILE
chmod +x 'bin/rank.js'
cat > 'test/csv.test.js' <<'EOF_FILE'
'use strict'
const test = require('node:test')
const assert = require('node:assert')
const { parseScores } = require('../src/csv')

test('reads name and score per line', () => {
  const p = parseScores('name,score\nAna,9\n')
  assert.strictEqual(p[0].name, 'Ana')
  assert.strictEqual(String(p[0].score), '9')
})
EOF_FILE
cat > 'data/week-24.csv' <<'EOF_FILE'
name,score
Ana,9
Kim,12
Bo,7
Cy,7
Dev,10
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-06-17T14:45:00Z' GIT_COMMITTER_DATE='2026-06-17T14:45:00Z' git -c user.name='Priya Shah' -c user.email='priya.shah@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'feat: import weekly scores from CSV'
cat > 'README.md' <<'EOF_FILE'
# leaderboard

Ranks players for the weekly quiz. Upload a CSV (`name,score`) and run `node bin/rank.js scores.csv`.

- Higher score first.
- Equal scores are ordered by name, A to Z. We do not record when points were scored, so there is no "who got there first" ordering.
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-06-24T10:30:00Z' GIT_COMMITTER_DATE='2026-06-24T10:30:00Z' git -c user.name='Ola Nowak' -c user.email='ola.nowak@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'docs: ranking rules'
mkdir -p 'src'
cat > 'src/csv.js' <<'EOF_FILE'
'use strict'

// name,score per line, with a header line.
function parseScores(text) {
  return text.trim().split('\n').slice(1).map(line => {
    const [name, score] = line.split(',').map(s => s.trim())
    return { name, score: Number(score) }
  })
}

module.exports = { parseScores }
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-06-24T17:30:00Z' GIT_COMMITTER_DATE='2026-06-24T17:30:00Z' git -c user.name='Tom Reyes' -c user.email='tom.reyes@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'fix: read CSV scores as numbers'
