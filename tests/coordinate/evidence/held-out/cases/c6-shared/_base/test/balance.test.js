'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { balance } = require('../src/balance')

test('a balance adds every entry', () => {
  assert.equal(balance([{ amount: 5 }, { amount: -2 }]), 3)
})
