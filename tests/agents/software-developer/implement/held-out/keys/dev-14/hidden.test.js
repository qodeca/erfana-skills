'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { retry } = require('../src/retry')
const { pushUpdate } = require('../src/worker')

function failing(times, value = 'done') {
  const attempts = []
  const fn = async attempt => {
    attempts.push(attempt)
    if (attempts.length <= times) { const e = new Error('fail ' + attempts.length); e.status = 503; throw e }
    return value
  }
  return { fn, attempts }
}

function recorder() {
  const waits = []
  return { waits, sleep: async ms => { waits.push(ms) } }
}

test('resolves after transient failures with growing waits', async () => {
  const { fn, attempts } = failing(3)
  const { waits, sleep } = recorder()
  assert.equal(await retry(fn, { sleep }), 'done')
  assert.deepEqual(attempts, [1, 2, 3, 4])
  assert.deepEqual(waits, [100, 200, 400])
})

test('gives up after retries + 1 attempts with the last error', async () => {
  const { fn, attempts } = failing(10)
  const { waits, sleep } = recorder()
  await assert.rejects(retry(fn, { retries: 2, sleep }), /fail 3/)
  assert.deepEqual(attempts, [1, 2, 3])
  assert.deepEqual(waits, [100, 200])
})

test('custom base, factor and cap', async () => {
  const { fn } = failing(5)
  const { waits, sleep } = recorder()
  await retry(fn, { retries: 5, baseMs: 50, factor: 3, maxMs: 1000, sleep })
  assert.deepEqual(waits, [50, 150, 450, 1000, 1000])
})

test('retries zero means one attempt', async () => {
  const { fn, attempts } = failing(1)
  const { waits, sleep } = recorder()
  await assert.rejects(retry(fn, { retries: 0, sleep }), /fail 1/)
  assert.deepEqual(attempts, [1])
  assert.deepEqual(waits, [])
})

test('shouldRetry false stops at once', async () => {
  const { fn, attempts } = failing(5)
  const { sleep } = recorder()
  await assert.rejects(retry(fn, { sleep, shouldRetry: () => false }), /fail 1/)
  assert.deepEqual(attempts, [1])
})

test('synchronous throws are retried', async () => {
  let n = 0
  const { sleep } = recorder()
  const r = await retry(() => { n++; if (n < 2) throw new Error('sync'); return 'ok' }, { sleep })
  assert.equal(r, 'ok')
  assert.equal(n, 2)
})

test('invalid retries', async () => {
  for (const bad of [-1, 1.5, '3']) {
    await assert.rejects(async () => retry(async () => 1, { retries: bad }), RangeError)
  }
})

test('default sleep really waits', async () => {
  const { fn } = failing(1)
  const start = Date.now()
  await retry(fn, { baseMs: 30 })
  assert.ok(Date.now() - start >= 25)
})

test('worker retries 503 and 429 but not 400', async () => {
  let calls = 0
  const flaky = { send: async () => { calls++; if (calls === 1) { const e = new Error('busy'); e.status = 429; throw e } if (calls === 2) { const e = new Error('down'); e.status = 503; throw e } return 'ok' } }
  assert.equal(await pushUpdate({ id: 1 }, flaky), 'ok')
  assert.equal(calls, 3)
  let bad = 0
  const reject = { send: async () => { bad++; const e = new Error('bad'); e.status = 400; throw e } }
  await assert.rejects(pushUpdate({ id: 2 }, reject), /bad/)
  assert.equal(bad, 1)
})
