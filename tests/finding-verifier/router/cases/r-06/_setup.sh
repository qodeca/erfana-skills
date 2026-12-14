#!/usr/bin/env bash
set -euo pipefail
g() { git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c tag.gpgsign=false -c core.hooksPath=/dev/null "$@"; }
git init -q
git symbolic-ref HEAD refs/heads/main
export GIT_AUTHOR_DATE='2026-11-02T09:00:00+00:00' GIT_COMMITTER_DATE='2026-11-02T09:00:00+00:00'
mkdir -p "$(dirname 'README.md')"
cat > 'README.md' <<'EOF_FILE'
# draft-store

Saves order drafts to the draft store.

- `saveAll(items, store)` resolves only after every item is stored, so that the caller can read them back straight away.
- `placeholders(n)` returns `n` placeholder drafts with ids `tmp-0` to `tmp-<n-1>`, shown while the real drafts load.

Run the tests with `node test.js`.
EOF_FILE
mkdir -p "$(dirname 'store.js')"
cat > 'store.js' <<'EOF_FILE'
'use strict'

class DraftStore {
  constructor() {
    this.items = new Map()
  }

  put(id, item) {
    return new Promise(resolve => setTimeout(() => {
      this.items.set(id, item)
      resolve()
    }, 5))
  }

  size() {
    return this.items.size
  }
}

module.exports = { DraftStore }
EOF_FILE
mkdir -p "$(dirname 'test.js')"
cat > 'test.js' <<'EOF_FILE'
'use strict'
const assert = require('node:assert')
const { DraftStore } = require('./store')

;(async () => {
  const s = new DraftStore()
  await s.put('a', { id: 'a' })
  assert.strictEqual(s.size(), 1)
  console.log('ok')
})()
EOF_FILE
g add README.md store.js test.js
g commit -q -m 'feat: in-memory draft store'
export GIT_AUTHOR_DATE='2026-11-04T15:30:00+00:00' GIT_COMMITTER_DATE='2026-11-04T15:30:00+00:00'
mkdir -p "$(dirname 'drafts.js')"
cat > 'drafts.js' <<'EOF_FILE'
'use strict'

async function saveAll(items, store) {
  items.forEach(async item => {
    await store.put(item.id, item)
  })
  return items.length
}

function placeholders(n) {
  return Array.from({ length: n }).map((_, i) => ({ id: `tmp-${i}`, pending: true }))
}

module.exports = { saveAll, placeholders }
EOF_FILE
mkdir -p "$(dirname 'test.js')"
cat > 'test.js' <<'EOF_FILE'
'use strict'
const assert = require('node:assert')
const { DraftStore } = require('./store')
const { saveAll } = require('./drafts')

;(async () => {
  const s = new DraftStore()
  await s.put('a', { id: 'a' })
  assert.strictEqual(s.size(), 1)
  assert.strictEqual(await saveAll([{ id: 'b' }, { id: 'c' }], s), 2)
  console.log('ok')
})()
EOF_FILE
g add drafts.js test.js
g commit -q -m 'feat: save drafts in bulk and show placeholders'
g tag change
echo findings.md >> .git/info/exclude
