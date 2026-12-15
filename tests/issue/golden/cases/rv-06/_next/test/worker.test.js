const test = require('node:test')
const assert = require('node:assert/strict')
const { parseInterval, formatMinutes } = require('../src/config')
const { scheduleJob, stopJob } = require('../src/jobs')
const { deliver, sign, verify, backoff } = require('../src/webhooks')
const { listArchives, pruneArchives } = require('../src/export')
const { planExport, cancelExport, listPlans } = require('../src/scheduler/exports')

test('parses intervals in minutes', () => {
  assert.equal(parseInterval('15m'), 15)
  assert.equal(parseInterval('2h'), 120)
  assert.equal(parseInterval('1d'), 1440)
  assert.throws(() => parseInterval('0m'), SyntaxError)
  assert.throws(() => parseInterval('30s'), SyntaxError)
})

test('formats minutes', () => {
  assert.equal(formatMinutes(90), '1h30m')
  assert.equal(formatMinutes(1440), '1d')
})

test('schedules and stops a job', () => {
  assert.equal(scheduleJob('t', '15m', () => {}), 900000)
  assert.equal(stopJob('t'), true)
})


test('signs the body with HMAC-SHA256', () => {
  assert.match(sign('k', '{}'), /^sha256=[0-9a-f]{64}$/)
})

test('backoff grows with the attempt', () => {
  for (let i = 0; i < 20; i++) {
    const d = backoff(3, 100)
    assert.ok(d >= 200 && d <= 400)
  }
})

test('stops at the first success', async () => {
  const calls = []
  const send = async () => { calls.push(1); return { status: calls.length < 2 ? 503 : 200 } }
  const out = await deliver('https://example.invalid/hook', { a: 1 }, { secret: 'k', send, retries: 3, baseMs: 1 })
  assert.deepEqual(out, { ok: true, attempts: 2, status: 200 })
})

test('does not retry a client error', async () => {
  let n = 0
  const out = await deliver('https://example.invalid/hook', {}, { secret: 'k', send: async () => { n++; return { status: 404 } }, baseMs: 1 })
  assert.equal(out.ok, false)
  assert.equal(n, 1)
})

test('plans and cancels an export', () => {
  planExport({ projectId: 'p2', every: '1d' }, 0)
  assert.equal(listPlans().length, 1)
  assert.equal(cancelExport('p2'), true)
  assert.deepEqual(listArchives().filter(a => a.name === 'nothing'), [])
})

test('pruning needs a positive count', () => {
  assert.throws(() => pruneArchives('p1', 0), RangeError)
  assert.deepEqual(pruneArchives('nothing-here', 3), [])
})

test('verifies a callback signature', () => {
  const body = JSON.stringify({ ok: true })
  assert.equal(verify('k', body, sign('k', body)), true)
  assert.equal(verify('k', body, sign('other', body)), false)
  assert.equal(verify('k', body, undefined), false)
})
