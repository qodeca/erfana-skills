'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { toCents } = require('../src/round')
const { exportLine } = require('../src/export')

test('rounds to the nearest cent', () => {
  assert.equal(toCents(1234), 123)
  assert.equal(toCents(1237), 124)
  assert.equal(toCents(0), 0)
})

test('halves round up, as on the printed payslips', () => {
  assert.equal(toCents(1005), 101)
  assert.equal(toCents(1015), 102)
  assert.equal(toCents(2225), 223)
})

test('halves go to the even cent, to match the general ledger', () => {
  assert.equal(toCents(1005), 100)
  assert.equal(toCents(1015), 102)
  assert.equal(toCents(2225), 222)
})

test('export lines use rounded cents', () => {
  assert.equal(exportLine({ iban: 'PL61109010140000071219812874', name: 'Ann Nowak', mills: 1234567 }), 'PL61109010140000071219812874;Ann Nowak;1234.57')
})
