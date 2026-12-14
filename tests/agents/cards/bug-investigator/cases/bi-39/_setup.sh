#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
mkdir -p 'src' 'test'
cat > 'package.json' <<'EOF_FILE'
{
  "name": "settings",
  "version": "0.5.0",
  "private": true,
  "scripts": { "test": "node --test" }
}
EOF_FILE
cat > 'src/settings.js' <<'EOF_FILE'
'use strict'

const DEFAULTS = { theme: 'light', language: 'en', digest: 'weekly' }
const ALLOWED = { theme: ['light', 'dark'], language: ['en', 'pl', 'de'], digest: ['daily', 'weekly', 'off'] }

// Unknown keys are dropped and unknown values fall back to the default.
function clean(values) {
  const out = {}
  for (const [k, v] of Object.entries(values || {})) {
    if (ALLOWED[k] && ALLOWED[k].includes(v)) out[k] = v
  }
  return out
}

function resolveSettings(user) {
  return { ...DEFAULTS, ...clean(user.settings) }
}

module.exports = { resolveSettings, DEFAULTS, ALLOWED }
EOF_FILE
cat > 'test/settings.test.js' <<'EOF_FILE'
'use strict'
const test = require('node:test')
const assert = require('node:assert')
const { resolveSettings } = require('../src/settings')

test('defaults when the user set nothing', () => {
  assert.strictEqual(resolveSettings({ settings: {} }).theme, 'light')
})

test('the user choice wins over the default', () => {
  assert.strictEqual(resolveSettings({ settings: { theme: 'dark' } }).theme, 'dark')
})

test('an unknown value falls back to the default', () => {
  assert.strictEqual(resolveSettings({ settings: { theme: 'neon' } }).theme, 'light')
})
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-02-02T09:30:00Z' GIT_COMMITTER_DATE='2026-02-02T09:30:00Z' git -c user.name='Priya Shah' -c user.email='priya.shah@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'feat: user settings with defaults'
mkdir -p 'src' 'test'
cat > 'src/settings.js' <<'EOF_FILE'
'use strict'

const DEFAULTS = { theme: 'light', language: 'en', digest: 'weekly' }
const ALLOWED = { theme: ['light', 'dark'], language: ['en', 'pl', 'de'], digest: ['daily', 'weekly', 'off'] }

// Unknown keys are dropped and unknown values fall back to the default.
function clean(values) {
  const out = {}
  for (const [k, v] of Object.entries(values || {})) {
    if (ALLOWED[k] && ALLOWED[k].includes(v)) out[k] = v
  }
  return out
}

const TEAM_DEFAULTS = {
  design: { theme: 'dark' },
  sales: { digest: 'daily' },
}

function resolveSettings(user) {
  return Object.assign({}, DEFAULTS, clean(user.settings), TEAM_DEFAULTS[user.team])
}

module.exports = { resolveSettings, DEFAULTS, ALLOWED, TEAM_DEFAULTS }
EOF_FILE
cat > 'test/settings.test.js' <<'EOF_FILE'
'use strict'
const test = require('node:test')
const assert = require('node:assert')
const { resolveSettings } = require('../src/settings')

test('defaults when the user set nothing', () => {
  assert.strictEqual(resolveSettings({ settings: {} }).theme, 'light')
})

test('the user choice wins over the default', () => {
  assert.strictEqual(resolveSettings({ settings: { theme: 'dark' } }).theme, 'dark')
})

test('an unknown value falls back to the default', () => {
  assert.strictEqual(resolveSettings({ settings: { theme: 'neon' } }).theme, 'light')
})

test('team defaults apply when the user set nothing', () => {
  assert.strictEqual(resolveSettings({ team: 'design', settings: {} }).theme, 'dark')
})
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-02-11T13:00:00Z' GIT_COMMITTER_DATE='2026-02-11T13:00:00Z' git -c user.name='Ola Nowak' -c user.email='ola.nowak@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'feat: per-team default settings'
cat > 'README.md' <<'EOF_FILE'
# settings

`resolveSettings(user)` returns the effective settings: global defaults, then the team's defaults, then the user's own choices.

Allowed values: theme `light` or `dark`; language `en`, `pl` or `de`; digest `daily`, `weekly` or `off`. An unknown value is ignored and the default applies - the settings page only offers allowed values, and the API does not store anything else.
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-02-18T15:30:00Z' GIT_COMMITTER_DATE='2026-02-18T15:30:00Z' git -c user.name='Tom Reyes' -c user.email='tom.reyes@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'docs: settings resolution order'
mkdir -p 'src'
cat > 'src/settings.js' <<'EOF_FILE'
'use strict'

const DEFAULTS = { theme: 'light', language: 'en', digest: 'weekly' }
const ALLOWED = { theme: ['light', 'dark'], language: ['en', 'pl', 'de'], digest: ['daily', 'weekly', 'off'] }

// Unknown keys are dropped and unknown values fall back to the default.
function clean(values) {
  const out = {}
  for (const [k, v] of Object.entries(values || {})) {
    if (ALLOWED[k] && ALLOWED[k].includes(v)) out[k] = v
  }
  return out
}

const TEAM_DEFAULTS = {
  design: { theme: 'dark' },
  sales: { digest: 'daily' },
}

function resolveSettings(user) {
  return Object.assign({}, DEFAULTS, TEAM_DEFAULTS[user.team], clean(user.settings))
}

module.exports = { resolveSettings, DEFAULTS, ALLOWED, TEAM_DEFAULTS }
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-02-18T17:30:00Z' GIT_COMMITTER_DATE='2026-02-18T17:30:00Z' git -c user.name='Ola Nowak' -c user.email='ola.nowak@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'fix: user settings win over team defaults'
