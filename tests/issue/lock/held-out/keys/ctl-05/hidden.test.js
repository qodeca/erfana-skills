const test = require('node:test')
const assert = require('node:assert/strict')
const { Emitter } = require('./src/emitter')

test('once runs only for the next event, with its arguments', () => {
  const calls = []
  const e = new Emitter()
  assert.equal(e.once('ready', (a, b) => calls.push([a, b])), e)
  e.emit('ready', 1, 2)
  e.emit('ready', 3, 4)
  assert.deepEqual(calls, [[1, 2]])
  assert.equal(e.listenerCount('ready'), 0)
})

test('rejects a non-function', () => {
  assert.throws(() => new Emitter().once('x', 42), TypeError)
})

test('off with the original function cancels it', () => {
  let n = 0
  const fn = () => n++
  const e = new Emitter().once('x', fn)
  assert.equal(e.listenerCount('x'), 1)
  e.off('x', fn)
  e.emit('x')
  assert.equal(n, 0)
  assert.equal(e.listenerCount('x'), 0)
})

test('order is kept and other listeners stay', () => {
  const calls = []
  const e = new Emitter().on('x', () => calls.push('a')).once('x', () => calls.push('b')).on('x', () => calls.push('c'))
  e.emit('x')
  e.emit('x')
  assert.deepEqual(calls, ['a', 'b', 'c', 'a', 'c'])
  assert.equal(e.listenerCount('x'), 2)
})
