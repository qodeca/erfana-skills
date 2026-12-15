'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { balance, balanceOn } = require('../src/balance')

test('a balance adds every entry', () => {
  assert.equal(balance([{ amount: 5 }, { amount: -2 }]), 3)
})

test('a balance on a date includes that day', () => {
  assert.equal(balanceOn([{ date: '2026-12-01', amount: 5 }, { date: '2026-12-02', amount: 3 }], '2026-12-02'), 8)
})
