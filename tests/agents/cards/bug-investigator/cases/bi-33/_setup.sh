#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
mkdir -p 'src' 'test'
cat > 'package.json' <<'EOF_FILE'
{
  "name": "notes-api",
  "version": "0.1.0",
  "private": true,
  "scripts": { "test": "node --test" }
}
EOF_FILE
cat > 'src/notes.js' <<'EOF_FILE'
'use strict'

let nextId = 1

function createNote(title, tags = []) {
  return { id: nextId++, title, tags }
}

module.exports = { createNote }
EOF_FILE
cat > 'src/server.js' <<'EOF_FILE'
'use strict'
const http = require('node:http')
const { createNote } = require('./notes')

const notes = []

http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/notes') {
    let body = ''
    req.on('data', d => { body += d })
    req.on('end', () => {
      let input
      try { input = JSON.parse(body || '{}') } catch {
        res.writeHead(400)
        res.end('invalid JSON')
        return
      }
      const { title, tags } = input
      const note = createNote(String(title || ''), Array.isArray(tags) ? tags : undefined)
      notes.push(note)
      res.writeHead(201, { 'content-type': 'application/json' })
      res.end(JSON.stringify(note))
    })
    return
  }
  res.writeHead(200, { 'content-type': 'application/json' })
  res.end(JSON.stringify(notes))
}).listen(process.env.PORT || 3000)
EOF_FILE
cat > 'test/notes.test.js' <<'EOF_FILE'
'use strict'
const test = require('node:test')
const assert = require('node:assert')
const { createNote } = require('../src/notes')

test('keeps the given tags', () => {
  assert.deepStrictEqual(createNote('Buy milk', ['home']).tags, ['home'])
})
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-07-01T08:30:00Z' GIT_COMMITTER_DATE='2026-07-01T08:30:00Z' git -c user.name='Priya Shah' -c user.email='priya.shah@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'feat: notes with tags'
mkdir -p 'src' 'test'
cat > 'src/notes.js' <<'EOF_FILE'
'use strict'

let nextId = 1
const DEFAULT_TAGS = ['inbox']

function createNote(title, tags = DEFAULT_TAGS) {
  return { id: nextId++, title, tags }
}

module.exports = { createNote, DEFAULT_TAGS }
EOF_FILE
cat > 'test/notes.test.js' <<'EOF_FILE'
'use strict'
const test = require('node:test')
const assert = require('node:assert')
const { createNote } = require('../src/notes')

test('keeps the given tags', () => {
  assert.deepStrictEqual(createNote('Buy milk', ['home']).tags, ['home'])
})

test('a note without tags lands in the inbox', () => {
  assert.deepStrictEqual(createNote('Call the plumber').tags, ['inbox'])
})
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-07-08T12:10:00Z' GIT_COMMITTER_DATE='2026-07-08T12:10:00Z' git -c user.name='Ola Nowak' -c user.email='ola.nowak@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'feat: notes without tags go to the inbox'
mkdir -p 'src' 'test'
cat > 'src/notes.js' <<'EOF_FILE'
'use strict'

let nextId = 1
const DEFAULT_TAGS = ['inbox']

function createNote(title, tags = DEFAULT_TAGS) {
  const note = { id: nextId++, title: title.trim(), tags }
  if (note.title.startsWith('!')) note.tags.push('urgent')
  return note
}

module.exports = { createNote, DEFAULT_TAGS }
EOF_FILE
cat > 'test/notes.test.js' <<'EOF_FILE'
'use strict'
const test = require('node:test')
const assert = require('node:assert')
const { createNote } = require('../src/notes')

test('keeps the given tags', () => {
  assert.deepStrictEqual(createNote('Buy milk', ['home']).tags, ['home'])
})

test('a note without tags lands in the inbox', () => {
  assert.deepStrictEqual(createNote('Call the plumber').tags, ['inbox'])
})

test('a title starting with ! is urgent', () => {
  assert.ok(createNote('!Pay rent', ['home']).tags.includes('urgent'))
})
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-07-15T17:25:00Z' GIT_COMMITTER_DATE='2026-07-15T17:25:00Z' git -c user.name='Tom Reyes' -c user.email='tom.reyes@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'feat: mark notes starting with ! as urgent'
cat > 'README.md' <<'EOF_FILE'
# notes-api

Small notes service: `POST /notes` with `{ "title": "...", "tags": [...] }`, `GET /notes` to list.

- A note created without tags gets the `inbox` tag, so it shows up in the Inbox view. This is how the Inbox view finds untagged notes.
- A title that starts with `!` is urgent: the note also gets the `urgent` tag.
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-07-22T10:00:00Z' GIT_COMMITTER_DATE='2026-07-22T10:00:00Z' git -c user.name='Priya Shah' -c user.email='priya.shah@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'docs: describe inbox and urgent tags'
mkdir -p 'src'
cat > 'src/notes.js' <<'EOF_FILE'
'use strict'

let nextId = 1
const DEFAULT_TAGS = ['inbox']

function createNote(title, tags = DEFAULT_TAGS) {
  const note = { id: nextId++, title: title.trim(), tags: [...tags] }
  if (note.title.startsWith('!')) note.tags.push('urgent')
  return note
}

module.exports = { createNote, DEFAULT_TAGS }
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-07-22T17:00:00Z' GIT_COMMITTER_DATE='2026-07-22T17:00:00Z' git -c user.name='Tom Reyes' -c user.email='tom.reyes@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'fix: copy the tag list for each note'
