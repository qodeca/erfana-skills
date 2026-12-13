const test = require('node:test')
const assert = require('node:assert/strict')
const { Emitter } = require('../src/emitter')

test('calls listeners with arguments in order', () => {
  const calls = []
  const e = new Emitter().on('x', (a, b) => calls.push(['first', a, b])).on('x', a => calls.push(['second', a]))
  assert.equal(e.emit('x', 1, 2), 2)
  assert.deepEqual(calls, [['first', 1, 2], ['second', 1]])
})

test('off removes a listener', () => {
  let n = 0
  const fn = () => n++
  const e = new Emitter().on('x', fn)
  e.off('x', fn).emit('x')
  assert.equal(n, 0)
  assert.equal(e.listenerCount('x'), 0)
})

test('rejects a listener that is not a function', () => {
  assert.throws(() => new Emitter().on('x', 'nope'), TypeError)
})
