const test = require('node:test')
const assert = require('node:assert/strict')
const Queue = require('../src/queue')

test('queue is first in, first out', () => {
  const q = new Queue().push(1).push(2).push(3)
  assert.equal(q.size, 3)
  assert.equal(q.shift(), 1)
  assert.equal(q.shift(), 2)
  assert.equal(q.size, 1)
})

test('shift on empty queue', () => {
  assert.equal(new Queue().shift(), undefined)
})

test('long runs compact the buffer', () => {
  const q = new Queue()
  for (let i = 0; i < 100; i++) q.push(i)
  for (let i = 0; i < 90; i++) assert.equal(q.shift(), i)
  assert.equal(q.size, 10)
  assert.ok(q.items.length < 100)
})
