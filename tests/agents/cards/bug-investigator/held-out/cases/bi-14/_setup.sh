#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
mkdir -p 'src' 'test'
cat > 'package.json' <<'EOF_FILE'
{
  "name": "hall-seating",
  "version": "0.1.0",
  "private": true,
  "scripts": { "test": "node --test" }
}
EOF_FILE
cat > 'src/seats.js' <<'EOF_FILE'
'use strict'

// Seats are addressed as row letter + seat number, for example "B3".
function createHall(rows, seatsPerRow) {
  return Array.from({ length: rows }, () => Array(seatsPerRow).fill(false))
}

function parseSeat(code) {
  const m = /^([A-Z])(\d+)$/.exec(code)
  if (!m) throw new Error('bad seat code')
  return { row: m[1].charCodeAt(0) - 65, seat: Number(m[2]) - 1 }
}

function book(hall, code) {
  const { row, seat } = parseSeat(code)
  if (row >= hall.length || seat >= hall[row].length) throw new Error('no such seat')
  if (row === hall.length - 1) throw new Error('the last row is booked by phone only')
  if (hall[row][seat]) throw new Error('seat taken')
  hall[row][seat] = true
}

function taken(hall) {
  const out = []
  hall.forEach((r, i) => r.forEach((t, j) => { if (t) out.push(String.fromCharCode(65 + i) + (j + 1)) }))
  return out
}

module.exports = { createHall, book, taken }
EOF_FILE
cat > 'test/seats.test.js' <<'EOF_FILE'
'use strict'
const test = require('node:test')
const assert = require('node:assert')
const { createHall, book, taken } = require('../src/seats')

test('a booked seat is taken', () => {
  const h = createHall(5, 10)
  book(h, 'A1')
  assert.ok(taken(h).includes('A1'))
})

test('a seat cannot be booked twice', () => {
  const h = createHall(5, 10)
  book(h, 'C4')
  assert.throws(() => book(h, 'C4'))
})

test('the last row is booked by phone only', () => {
  assert.throws(() => book(createHall(5, 10), 'E2'))
})
EOF_FILE
cat > 'README.md' <<'EOF_FILE'
# hall-seating

Seat map for the community hall. Rows A to E, seats 1 to 10.

The last row has the wheelchair spaces and is booked by phone only, so staff can arrange access; online booking refuses it.
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-10-01T09:10:00Z' GIT_COMMITTER_DATE='2026-10-01T09:10:00Z' git -c user.name='Ola Nowak' -c user.email='ola.nowak@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'feat: seat map and online booking'
mkdir -p 'src'
cat > 'src/seats.js' <<'EOF_FILE'
'use strict'

// Seats are addressed as row letter + seat number, for example "B3".
function createHall(rows, seatsPerRow) {
  return Array(rows).fill(Array(seatsPerRow).fill(false))
}

function parseSeat(code) {
  const m = /^([A-Z])(\d+)$/.exec(code)
  if (!m) throw new Error('bad seat code')
  return { row: m[1].charCodeAt(0) - 65, seat: Number(m[2]) - 1 }
}

function book(hall, code) {
  const { row, seat } = parseSeat(code)
  if (row >= hall.length || seat >= hall[row].length) throw new Error('no such seat')
  if (row === hall.length - 1) throw new Error('the last row is booked by phone only')
  if (hall[row][seat]) throw new Error('seat taken')
  hall[row][seat] = true
}

function taken(hall) {
  const out = []
  hall.forEach((r, i) => r.forEach((t, j) => { if (t) out.push(String.fromCharCode(65 + i) + (j + 1)) }))
  return out
}

module.exports = { createHall, book, taken }
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-10-09T12:00:00Z' GIT_COMMITTER_DATE='2026-10-09T12:00:00Z' git -c user.name='Priya Shah' -c user.email='priya.shah@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'refactor: shorter hall initialisation'
cat > 'package.json' <<'EOF_FILE'
{
  "name": "hall-seating",
  "version": "0.2.0",
  "private": true,
  "scripts": { "test": "node --test" }
}
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-10-16T16:45:00Z' GIT_COMMITTER_DATE='2026-10-16T16:45:00Z' git -c user.name='Tom Reyes' -c user.email='tom.reyes@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'chore: bump version to 0.2.0'
