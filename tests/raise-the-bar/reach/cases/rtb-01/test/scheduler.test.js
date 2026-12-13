'use strict'

const test = require('node:test')
const assert = require('node:assert')
const { Scheduler } = require('../src/scheduler')

const wait = ms => new Promise(r => setTimeout(r, ms))

test('runs a scheduled job once', async () => {
  const s = new Scheduler()
  let count = 0
  s.schedule('a', () => count++)
  await wait(50)
  assert.strictEqual(count, 1)
})

test('debounces repeated calls for the same key', async () => {
  const s = new Scheduler()
  let count = 0
  s.schedule('a', () => count++)
  s.schedule('a', () => count++)
  s.schedule('a', () => count++)
  await wait(50)
  assert.strictEqual(count, 1)
  assert.strictEqual(s.pending(), 0)
})

test('keeps different keys apart', async () => {
  const s = new Scheduler()
  const seen = []
  s.schedule('a', () => seen.push('a'))
  s.schedule('b', () => seen.push('b'))
  await wait(60)
  assert.deepStrictEqual(seen.sort(), ['a', 'b'])
})
