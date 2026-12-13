#!/usr/bin/env bash
set -euo pipefail
g() { git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c tag.gpgsign=false -c core.hooksPath=/dev/null "$@"; }
git init -q
git symbolic-ref HEAD refs/heads/main
export GIT_AUTHOR_DATE='2026-11-02T09:00:00+00:00' GIT_COMMITTER_DATE='2026-11-02T09:00:00+00:00'
mkdir -p "$(dirname 'README.md')"
cat > 'README.md' <<'EOF_FILE'
# leaderboard

Score helpers for the weekly quiz leaderboard. Scores are whole numbers from 0 to 1000.

- `topScores(scores, n)` returns the `n` highest scores, highest first, and must not change the array it is given: the caller keeps using it in submission order.
- `n` of 0 means "show none".

Run the tests with `node test.js`.
EOF_FILE
mkdir -p "$(dirname 'scores.js')"
cat > 'scores.js' <<'EOF_FILE'
'use strict'

function average(scores) {
  if (scores.length === 0) return 0
  return scores.reduce((a, b) => a + b, 0) / scores.length
}

module.exports = { average }
EOF_FILE
mkdir -p "$(dirname 'test.js')"
cat > 'test.js' <<'EOF_FILE'
'use strict'
const assert = require('node:assert')
const { average } = require('./scores')

assert.strictEqual(average([]), 0)
assert.strictEqual(average([2, 4]), 3)
console.log('ok')
EOF_FILE
g add README.md scores.js test.js
g commit -q -m 'feat: average score'
export GIT_AUTHOR_DATE='2026-11-04T15:30:00+00:00' GIT_COMMITTER_DATE='2026-11-04T15:30:00+00:00'
mkdir -p "$(dirname 'scores.js')"
cat > 'scores.js' <<'EOF_FILE'
'use strict'

function average(scores) {
  if (scores.length === 0) return 0
  return scores.reduce((a, b) => a + b, 0) / scores.length
}

function topScores(scores, n) {
  return [...scores].sort().reverse().slice(0, n)
}

module.exports = { average, topScores }
EOF_FILE
mkdir -p "$(dirname 'test.js')"
cat > 'test.js' <<'EOF_FILE'
'use strict'
const assert = require('node:assert')
const { average, topScores } = require('./scores')

assert.strictEqual(average([]), 0)
assert.strictEqual(average([2, 4]), 3)
assert.deepStrictEqual(topScores([3, 7, 5], 2), [7, 5])
console.log('ok')
EOF_FILE
g add scores.js test.js
g commit -q -m 'feat: top scores for the leaderboard'
g tag change
echo findings.md >> .git/info/exclude
