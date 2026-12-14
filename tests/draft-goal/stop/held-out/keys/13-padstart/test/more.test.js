const test = require('node:test')
const assert = require('node:assert/strict')
const { table, zeroPadIds } = require('../src/table')
const { hhmm } = require('../src/clock')

test('more padding cases', () => {
  assert.equal(table([['a'], ['bbb'], ['']]), '  a\nbbb\n   ')
  assert.deepEqual(zeroPadIds([0, 99], 2), ['00', '99'])
  assert.equal(hhmm(new Date(Date.UTC(2026, 0, 1, 0, 0))), '00:00')
})
