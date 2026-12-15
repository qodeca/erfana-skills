#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
mkdir -p 'src' 'test' 'scripts'
cat > 'package.json' <<'EOF_FILE'
{
  "name": "backoffice-ui",
  "version": "2.3.0",
  "private": true,
  "scripts": { "test": "node --test" }
}
EOF_FILE
cat > 'src/tabs.js' <<'EOF_FILE'
'use strict'

// Builds click handlers for the tab bar. At most 8 tabs are shown in the bar;
// the rest are reached from the overflow menu.
var MAX_TABS = 8

function tabHandlers(tabs, open) {
  const shown = tabs.slice(0, MAX_TABS)
  const handlers = []
  for (let i = 0; i < shown.length; i++) {
    handlers.push(() => open(shown[i]))
  }
  return handlers
}

module.exports = { tabHandlers, MAX_TABS }
EOF_FILE
cat > 'test/tabs.test.js' <<'EOF_FILE'
'use strict'
const test = require('node:test')
const assert = require('node:assert')
const { tabHandlers } = require('../src/tabs')

test('one handler per shown tab', () => {
  assert.strictEqual(tabHandlers(['a', 'b', 'c'], () => {}).length, 3)
})

test('at most 8 tabs in the bar', () => {
  assert.strictEqual(tabHandlers('abcdefghij'.split(''), () => {}).length, 8)
})
EOF_FILE
cat > 'scripts/demo-tabs.js' <<'EOF_FILE'
'use strict'
const { tabHandlers } = require('../src/tabs')

const tabs = ['Orders', 'Stock', 'Customers']
const handlers = tabHandlers(tabs, tab => console.log('open ' + tab))
handlers[Number(process.argv[2] || 0)]()
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-11-02T10:15:00Z' GIT_COMMITTER_DATE='2026-11-02T10:15:00Z' git -c user.name='Priya Shah' -c user.email='priya.shah@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'feat: tab bar click handlers'
mkdir -p 'src'
cat > 'src/tabs.js' <<'EOF_FILE'
'use strict'

// Builds click handlers for the tab bar. At most 8 tabs are shown in the bar;
// the rest are reached from the overflow menu.
// Written in ES5: the kiosk build runs on an embedded browser without ES2015.
var MAX_TABS = 8

function tabHandlers(tabs, open) {
  var shown = tabs.slice(0, MAX_TABS)
  var handlers = []
  for (var i = 0; i < shown.length; i++) {
    handlers.push(function () { return open(shown[i]) })
  }
  return handlers
}

module.exports = { tabHandlers: tabHandlers, MAX_TABS: MAX_TABS }
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-11-10T09:40:00Z' GIT_COMMITTER_DATE='2026-11-10T09:40:00Z' git -c user.name='Tom Reyes' -c user.email='tom.reyes@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'build: ES5 syntax for the kiosk browser'
cat > 'package.json' <<'EOF_FILE'
{
  "name": "backoffice-ui",
  "version": "2.4.0",
  "private": true,
  "scripts": { "test": "node --test" }
}
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-11-17T15:05:00Z' GIT_COMMITTER_DATE='2026-11-17T15:05:00Z' git -c user.name='Ola Nowak' -c user.email='ola.nowak@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'chore: bump version to 2.4.0'
