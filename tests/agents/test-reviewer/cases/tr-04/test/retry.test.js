const { test } = require('node:test')
const assert = require('node:assert/strict')
const { backoffDelay, retry } = require('../src/retry.js')

const err = props => Object.assign(new Error('request failed'), props)

function failing(times, error) {
  const args = []
  const fn = async attempt => {
    args.push(attempt)
    if (args.length <= times) throw error
    return 'done'
  }
  fn.calls = () => args.length
  fn.args = () => args
  return fn
}

function recorder() {
  const delays = []
  const sleep = async ms => { delays.push(ms) }
  return { delays, sleep }
}

test('backoffDelay doubles from 100 ms', () => {
  assert.equal(backoffDelay(1), 100)
  assert.equal(backoffDelay(2), 200)
  assert.equal(backoffDelay(4), 800)
})

test('backoffDelay is capped at maxMs', () => {
  assert.equal(backoffDelay(10), 10000)
  assert.equal(backoffDelay(3, { maxMs: 300 }), 300)
})

test('backoffDelay honours base and factor', () => {
  assert.equal(backoffDelay(3, { baseMs: 50, factor: 3 }), 450)
})

test('backoffDelay rejects attempts that are not positive integers', () => {
  assert.throws(() => backoffDelay(0), RangeError)
  assert.throws(() => backoffDelay(1.5), RangeError)
})

test('backoffDelay with jitter varies the delay', () => {
  const d = backoffDelay(3, { jitter: 0.5, random: () => 0.75 })
  assert.ok(d > 0)
  assert.notEqual(d, 400)
})

test('retry returns the first successful result', async () => {
  const fn = failing(0)
  const { delays, sleep } = recorder()
  assert.equal(await retry(fn, { retries: 3, sleep }), 'done')
  assert.equal(fn.calls(), 1)
  assert.deepEqual(delays, [])
})

test('retry backs off between attempts', async () => {
  const e = err({ code: 'ECONNRESET' })
  const fn = failing(2, e)
  const { delays, sleep } = recorder()
  const seen = []
  assert.equal(await retry(fn, { retries: 3, sleep, onRetry: info => seen.push(info) }), 'done')
  assert.deepEqual(fn.args(), [0, 1, 2])
  assert.deepEqual(delays, [100, 200])
  assert.deepEqual(seen, [{ attempt: 1, delay: 100, error: e }, { attempt: 2, delay: 200, error: e }])
})

test('retry gives up after the allowed retries', async () => {
  const e = err({ code: 'ETIMEDOUT' })
  const fn = failing(10, e)
  const { sleep } = recorder()
  await assert.rejects(retry(fn, { retries: 2, sleep }), e)
  assert.equal(fn.calls(), 3)
})

test('retry retries 429 and 503 responses', async () => {
  for (const status of [429, 503]) {
    const fn = failing(1, err({ status }))
    const { sleep } = recorder()
    assert.equal(await retry(fn, { retries: 3, sleep }), 'done')
    assert.equal(fn.calls(), 2)
  }
})

test('retry does not retry client errors or unknown failures', async () => {
  for (const e of [err({ status: 404 }), err({ code: 'EACCES' }), err({ code: 'ECONNRESET', retryable: false })]) {
    const fn = failing(1, e)
    const { sleep } = recorder()
    await assert.rejects(retry(fn, { retries: 3, sleep }), e)
    assert.equal(fn.calls(), 1)
  }
})

test('retry passes on a rejection that carries no error', async () => {
  for (const e of [null, undefined]) {
    const fn = failing(1, e)
    const { sleep } = recorder()
    await assert.rejects(retry(fn, { retries: 3, sleep }), x => x === e)
    assert.equal(fn.calls(), 1)
  }
})

test('retry waits for real when no sleep is given', async () => {
  const fn = failing(1, err({ code: 'EAI_AGAIN' }))
  const t0 = Date.now()
  assert.equal(await retry(fn, { retries: 1, baseMs: 40 }), 'done')
  assert.ok(Date.now() - t0 >= 35)
})
