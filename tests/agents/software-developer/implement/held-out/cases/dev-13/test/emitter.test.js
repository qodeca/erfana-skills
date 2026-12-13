'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { Emitter } = require('../src/emitter')

test('calls listeners with arguments, in order', () => {
  const e = new Emitter()
  const calls = []
  e.on('x', (a, b) => calls.push(['first', a, b]))
  e.on('x', a => calls.push(['second', a]))
  e.emit('x', 1, 2)
  assert.deepEqual(calls, [['first', 1, 2], ['second', 1]])
})
