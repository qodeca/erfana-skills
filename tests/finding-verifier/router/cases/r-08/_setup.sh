#!/usr/bin/env bash
set -euo pipefail
g() { git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c tag.gpgsign=false -c core.hooksPath=/dev/null "$@"; }
git init -q
git symbolic-ref HEAD refs/heads/main
export GIT_AUTHOR_DATE='2026-11-02T09:00:00+00:00' GIT_COMMITTER_DATE='2026-11-02T09:00:00+00:00'
mkdir -p "$(dirname 'README.md')"
cat > 'README.md' <<'EOF_FILE'
# city-pages

Builds titles for the city landing pages.

- Page slugs are lower-case words joined by hyphens, such as `new-york-city`. The title has every word capitalised and separated by spaces: `New York City`.
- An empty slug gives an empty title.
- User records may be `null` for deleted users; a missing user or address shows the city as `unknown`.

Run the tests with `node test.js`.
EOF_FILE
mkdir -p "$(dirname 'pages.js')"
cat > 'pages.js' <<'EOF_FILE'
'use strict'

function pagePath(slug) {
  return `/cities/${encodeURIComponent(slug)}`
}

module.exports = { pagePath }
EOF_FILE
mkdir -p "$(dirname 'test.js')"
cat > 'test.js' <<'EOF_FILE'
'use strict'
const assert = require('node:assert')
const { pagePath } = require('./pages')

assert.strictEqual(pagePath('oslo'), '/cities/oslo')
console.log('ok')
EOF_FILE
g add README.md pages.js test.js
g commit -q -m 'feat: city page paths'
export GIT_AUTHOR_DATE='2026-11-04T15:30:00+00:00' GIT_COMMITTER_DATE='2026-11-04T15:30:00+00:00'
mkdir -p "$(dirname 'pages.js')"
cat > 'pages.js' <<'EOF_FILE'
'use strict'

function pagePath(slug) {
  return `/cities/${encodeURIComponent(slug)}`
}

function toTitle(slug) {
  return slug.replace('-', ' ').replace(/\b\w/g, c => c.toUpperCase())
}

function cityOf(user) {
  return user?.address?.city ?? 'unknown'
}

module.exports = { pagePath, toTitle, cityOf }
EOF_FILE
mkdir -p "$(dirname 'test.js')"
cat > 'test.js' <<'EOF_FILE'
'use strict'
const assert = require('node:assert')
const { pagePath, toTitle, cityOf } = require('./pages')

assert.strictEqual(pagePath('oslo'), '/cities/oslo')
assert.strictEqual(toTitle('oslo'), 'Oslo')
assert.strictEqual(toTitle('san-diego'), 'San Diego')
assert.strictEqual(cityOf({ address: { city: 'Oslo' } }), 'Oslo')
console.log('ok')
EOF_FILE
g add pages.js test.js
g commit -q -m 'feat: page titles and user city'
g tag change
echo findings.md >> .git/info/exclude
