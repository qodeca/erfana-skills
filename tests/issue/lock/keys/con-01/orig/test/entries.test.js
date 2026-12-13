const test = require('node:test')
const assert = require('node:assert/strict')
const { totalMinutes, summary } = require('../src/entries')

const entries = [
  { task: 'review', time: '1h15m' },
  { task: 'build', time: '2h' },
  { task: 'review', time: '45m' }
]

test('adds up all entries', () => {
  assert.equal(totalMinutes(entries), 240)
})

test('summarises time per task', () => {
  assert.deepEqual(summary(entries), ['review: 2h', 'build: 2h'])
})
