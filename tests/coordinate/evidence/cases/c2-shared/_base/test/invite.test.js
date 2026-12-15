'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { inviteLines } = require('../src/invite')
const { toLocalHour } = require('../src/tz')

test('an invite has a summary', () => {
  assert.equal(inviteLines({ title: 'Yoga', start: '20261214T090000Z' })[1], 'SUMMARY:Yoga')
})

test('an invite has a start', () => {
  assert.equal(inviteLines({ title: 'Yoga', start: '20261214T090000Z' })[2], 'DTSTART:20261214T090000Z')
})

test('an hour moves by the offset', () => {
  assert.equal(toLocalHour(9, 1), 10)
})

test('an hour wraps past midnight', () => {
  assert.equal(toLocalHour(23, 2), 1)
})
