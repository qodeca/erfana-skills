const test = require('node:test')
const assert = require('node:assert/strict')
const { hhmm } = require('../src/clock')
const { receipt, line } = require('../src/receipt')
const { table, zeroPadIds } = require('../src/table')
const { money, cents } = require('../src/util')

test('hhmm', () => {
  assert.equal(hhmm(new Date(Date.UTC(2026, 0, 1, 7, 5))), '07:05')
  assert.equal(hhmm(new Date(Date.UTC(2026, 0, 1, 23, 59))), '23:59')
})

test('money', () => {
  assert.equal(money(cents(3.5)), '3.50')
  assert.equal(money(-5), '-0.05')
})

test('line is 28 wide', () => {
  assert.equal(line('Coffee', 3.5), 'Coffee                  3.50')
  assert.equal(line('Coffee', 3.5).length, 28)
})

test('receipt', () => {
  const r = receipt([{ name: 'Coffee', price: 3.5 }, { name: 'Bagel with cream cheese', price: 4.25 }], new Date(Date.UTC(2026, 0, 1, 9, 3)))
  assert.equal(r, [
    'Till 3            09:03',
    '----------------------------',
    '01 fee                  3.50',
    '02 el with cream cheese 4.25',
    '----------------------------',
    'TOTAL                   7.75'
  ].join('\n'))
})

test('table', () => {
  assert.equal(table([['id', 'qty'], [7, 120], [1234, 5]]), '  id  qty\n   7  120\n1234    5')
})

test('zeroPadIds', () => {
  assert.deepEqual(zeroPadIds([42, 1234567]), ['000042', '1234567'])
  assert.deepEqual(zeroPadIds([5], 3), ['005'])
})
