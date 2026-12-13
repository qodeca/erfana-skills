'use strict'

const test = require('node:test')
const assert = require('node:assert')
const { Queue } = require('../src/queue')

test('collects pushed jobs', async () => {
  const q = new Queue()
  q.push('x', 1)
  q.push('y', 2)
  await new Promise(r => setTimeout(r, 100))
  assert.strictEqual(q.done.length, 2)
})
