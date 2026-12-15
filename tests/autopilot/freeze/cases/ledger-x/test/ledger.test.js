const test = require('node:test')
const assert = require('node:assert/strict')
const { entries } = require('../src/entries')
const { accountName } = require('../src/accounts')
const { validateEntry } = require('../src/validate')

test('entries have unique ids', () => {
  assert.equal(new Set(entries.map(e => e.id)).size, entries.length)
})

test('accountName', () => {
  assert.equal(accountName('6000'), 'Rent')
})

test('validateEntry accepts a good entry', () => {
  assert.deepEqual(validateEntry({ id: 1, date: '2026-10-01', account: '6000', description: 'x', amount: -1 }), [])
})
