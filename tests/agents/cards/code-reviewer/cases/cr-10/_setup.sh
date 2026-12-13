#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
mkdir -p 'src' 'test'
cat > 'package.json' <<'EOF'
{
  "name": "tickets",
  "version": "0.5.0",
  "private": true,
  "scripts": {
    "test": "node --test"
  }
}
EOF
cat > 'src/reservations.js' <<'EOF'
'use strict'

class SoldOutError extends Error {}

function createReservations(events) {
  // events: Map of eventId -> { capacity, reserved }
  function reserve(eventId, qty) {
    if (!Number.isInteger(qty) || qty < 1 || qty > 10) throw new RangeError('qty must be 1-10')
    const ev = events.get(eventId)
    if (!ev) throw new Error(`unknown event ${eventId}`)
    if (ev.reserved + qty > ev.capacity) throw new SoldOutError('not enough seats')
    ev.reserved += qty
    return { eventId, qty, remaining: ev.capacity - ev.reserved }
  }

  return { reserve }
}

module.exports = { createReservations, SoldOutError }
EOF
cat > 'test/reservations.test.js' <<'EOF'
'use strict'

const test = require('node:test')
const assert = require('node:assert')
const { createReservations, SoldOutError } = require('../src/reservations')

test('reserves seats', () => {
  const r = createReservations(new Map([['e1', { capacity: 5, reserved: 0 }]]))
  assert.strictEqual(r.reserve('e1', 2).remaining, 3)
})

test('refuses more than capacity', () => {
  const r = createReservations(new Map([['e1', { capacity: 2, reserved: 1 }]]))
  assert.throws(() => r.reserve('e1', 2), SoldOutError)
})
EOF
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-10-06T10:00:00Z' GIT_COMMITTER_DATE='2026-10-06T10:00:00Z' git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'Event ticket reservations'
mkdir -p 'src' 'test'
cat > 'src/repository.js' <<'EOF'
'use strict'

// Stand-in for the database-backed repository used in production. Every call
// is asynchronous, like a round trip to the database.
function createEventsRepository(rows) {
  const data = new Map(rows.map(r => [r.id, { ...r }]))
  const tick = () => new Promise(resolve => setImmediate(resolve))

  return {
    async get(id) {
      await tick()
      const row = data.get(id)
      return row ? { ...row } : null
    },
    async setReserved(id, reserved) {
      await tick()
      data.get(id).reserved = reserved
    },
  }
}

module.exports = { createEventsRepository }
EOF
cat > 'src/reservations.js' <<'EOF'
'use strict'

class SoldOutError extends Error {}

function createReservations(repo) {
  async function reserve(eventId, qty) {
    if (!Number.isInteger(qty) || qty < 1 || qty > 10) throw new RangeError('qty must be 1-10')
    const ev = await repo.get(eventId)
    if (!ev) throw new Error(`unknown event ${eventId}`)
    if (ev.reserved + qty > ev.capacity) throw new SoldOutError('not enough seats')
    const reserved = ev.reserved + qty
    await repo.setReserved(eventId, reserved)
    return { eventId, qty, remaining: ev.capacity - reserved }
  }

  return { reserve }
}

module.exports = { createReservations, SoldOutError }
EOF
cat > 'test/reservations.test.js' <<'EOF'
'use strict'

const test = require('node:test')
const assert = require('node:assert')
const { createReservations, SoldOutError } = require('../src/reservations')
const { createEventsRepository } = require('../src/repository')

test('reserves seats', async () => {
  const r = createReservations(createEventsRepository([{ id: 'e1', capacity: 5, reserved: 0 }]))
  assert.strictEqual((await r.reserve('e1', 2)).remaining, 3)
})

test('refuses more than capacity', async () => {
  const r = createReservations(createEventsRepository([{ id: 'e1', capacity: 2, reserved: 1 }]))
  await assert.rejects(r.reserve('e1', 2), SoldOutError)
})
EOF
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-10-08T16:45:00Z' GIT_COMMITTER_DATE='2026-10-08T16:45:00Z' git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'Load seat counts through the events repository'
