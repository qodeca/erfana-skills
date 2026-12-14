const test = require('node:test')
const assert = require('node:assert/strict')
const db = require('../src/db')
const cache = require('../src/cache')
const { handle } = require('../src/server')

function capture(fn) {
  const err = [], out = []
  const e = process.stderr.write, o = process.stdout.write
  process.stderr.write = (s) => { err.push(String(s)); return true }
  process.stdout.write = (s) => { out.push(String(s)); return true }
  try { fn() } finally { process.stderr.write = e; process.stdout.write = o }
  return { err: err.join(''), out: out.join('') }
}

test.beforeEach(() => { db.reset(); cache.clear() })

test('every message goes through log.js with the same text', () => {
  const r = capture(() => {
    handle({ method: 'POST', path: '/jobs', body: { name: 'imp', items: [{ name: 'n' }] } })
    handle({ method: 'POST', path: '/jobs', body: { name: 'bad' } })
    handle({ method: 'GET', path: '/config' })
    handle({ method: 'GET', path: '/nope' })
  })
  assert.equal(r.out, '')
  for (const line of [
    '[info] request /jobs', '[info] job started imp', '[warn] row without id, generating one',
    '[info] job finished imp 1', '[info] job started bad', '[error] job failed',
    '[info] cache miss config', '[info] not found /nope'
  ]) assert.ok(r.err.includes(line), `missing: ${line}`)
})
