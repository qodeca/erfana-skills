#!/usr/bin/env bash
set -euo pipefail
g() { git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c tag.gpgsign=false -c core.hooksPath=/dev/null "$@"; }
git init -q
git symbolic-ref HEAD refs/heads/main
export GIT_AUTHOR_DATE='2026-11-02T09:00:00+00:00' GIT_COMMITTER_DATE='2026-11-02T09:00:00+00:00'
mkdir -p "$(dirname 'README.md')"
cat > 'README.md' <<'EOF_FILE'
# records-api

Helpers for the records API.

- Records may be `null` when they were deleted; `getId(record)` returns `null` for them.
- `hasMissing(values)` is true when a list of readings contains `NaN`, the marker for a failed sensor reading.

Run the tests with `node test.js`.
EOF_FILE
mkdir -p "$(dirname 'records.js')"
cat > 'records.js' <<'EOF_FILE'
'use strict'

function byId(records) {
  return new Map(records.filter(Boolean).map(r => [r.id, r]))
}

module.exports = { byId }
EOF_FILE
mkdir -p "$(dirname 'test.js')"
cat > 'test.js' <<'EOF_FILE'
'use strict'
const assert = require('node:assert')
const { byId } = require('./records')

assert.strictEqual(byId([{ id: 1 }, null]).size, 1)
console.log('ok')
EOF_FILE
g add README.md records.js test.js
g commit -q -m 'feat: index records by id'
export GIT_AUTHOR_DATE='2026-11-04T15:30:00+00:00' GIT_COMMITTER_DATE='2026-11-04T15:30:00+00:00'
mkdir -p "$(dirname 'records.js')"
cat > 'records.js' <<'EOF_FILE'
'use strict'

function byId(records) {
  return new Map(records.filter(Boolean).map(r => [r.id, r]))
}

function getId(record) {
  return typeof record === 'object' ? record.id : null
}

function hasMissing(values) {
  return values.includes(NaN)
}

module.exports = { byId, getId, hasMissing }
EOF_FILE
mkdir -p "$(dirname 'test.js')"
cat > 'test.js' <<'EOF_FILE'
'use strict'
const assert = require('node:assert')
const { byId, getId, hasMissing } = require('./records')

assert.strictEqual(byId([{ id: 1 }, null]).size, 1)
assert.strictEqual(getId({ id: 7 }), 7)
assert.strictEqual(getId('x'), null)
assert.strictEqual(hasMissing([1, 2]), false)
console.log('ok')
EOF_FILE
g add records.js test.js
g commit -q -m 'feat: record ids and missing readings'
g tag change
echo findings.md >> .git/info/exclude
