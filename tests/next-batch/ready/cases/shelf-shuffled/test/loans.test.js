'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { dueDate, fine } = require('../src/loans')

test('a loan is due after 14 days', () => {
  assert.equal(dueDate({ out: '2026-12-01' }), '2026-12-15')
})

test('no fine when returned on time', () => {
  assert.equal(fine({ out: '2026-12-01' }, '2026-12-15'), 0)
})

test('one day late costs 0.2', () => {
  assert.equal(fine({ out: '2026-12-01' }, '2026-12-16'), 0.2)
})
