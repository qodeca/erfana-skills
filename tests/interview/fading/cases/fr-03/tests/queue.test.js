import test from 'node:test'
import assert from 'node:assert/strict'
import { Queue } from '../src/queue.js'

const wait = ms => new Promise(r => setTimeout(r, ms))

test('runs jobs in the order they were pushed', async () => {
  const q = new Queue(2)
  q.push(async () => { await wait(Math.random() * 20); return 'a' })
  q.push(async () => { await wait(Math.random() * 20); return 'b' })
  await q.push(async () => { await wait(5); return 'c' })
  await wait(30)
  assert.deepEqual(q.done, ['a', 'b', 'c'])
})

test('never runs more than the limit at once', async () => {
  const q = new Queue(2)
  let peak = 0
  const job = async () => { peak = Math.max(peak, q.running); await wait(5) }
  await Promise.all([q.push(job), q.push(job), q.push(job), q.push(job)])
  assert.ok(peak <= 2)
})
