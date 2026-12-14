'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { Emitter } = require('../src/emitter')

test('on returns an unsubscribe function', () => {
  const e = new Emitter()
  let n = 0
  const stop = e.on('x', () => n++)
  e.emit('x')
  stop()
  e.emit('x')
  assert.equal(n, 1)
})

test('off removes the earliest registration of the same function', () => {
  const e = new Emitter()
  const calls = []
  const f = tag => calls.push('f' + tag)
  e.on('x', f)
  e.on('x', () => calls.push('g'))
  e.on('x', f)
  e.off('x', f)
  e.emit('x', 1)
  assert.deepEqual(calls, ['g', 'f1'])
  e.off('x', () => {})
  e.off('nothing', f)
})

test('once runs at most once', () => {
  const e = new Emitter()
  let n = 0
  e.once('x', () => n++)
  assert.equal(e.emit('x'), true)
  assert.equal(e.emit('x'), false)
  assert.equal(n, 1)
})

test('off removes a pending once', () => {
  const e = new Emitter()
  let n = 0
  const f = () => n++
  e.once('x', f)
  e.off('x', f)
  e.emit('x')
  assert.equal(n, 0)
})

test('once that re-emits runs only once', () => {
  const e = new Emitter()
  let n = 0
  e.once('x', () => { n++; e.emit('x') })
  e.emit('x')
  assert.equal(n, 1)
})

test('emit reports whether there were listeners', () => {
  const e = new Emitter()
  assert.equal(e.emit('x'), false)
  e.on('x', () => {})
  assert.equal(e.emit('x'), true)
})

test('listeners added during emit wait for the next emit', () => {
  const e = new Emitter()
  const calls = []
  e.on('x', () => { calls.push('a'); e.on('x', () => calls.push('late')) })
  e.emit('x')
  assert.deepEqual(calls, ['a'])
  e.emit('x')
  assert.deepEqual(calls, ['a', 'a', 'late'])
})

test('a listener removed during emit before its turn is not called', () => {
  const e = new Emitter()
  const calls = []
  const b = () => calls.push('b')
  e.on('x', () => { calls.push('a'); e.off('x', b) })
  e.on('x', b)
  e.on('x', () => calls.push('c'))
  e.emit('x')
  assert.deepEqual(calls, ['a', 'c'])
})

test('a listener that removes itself does not make the next one skipped', () => {
  const e = new Emitter()
  const calls = []
  const self = () => { calls.push('self'); e.off('x', self) }
  e.on('x', self)
  e.on('x', () => calls.push('next'))
  e.emit('x')
  assert.deepEqual(calls, ['self', 'next'])
})
