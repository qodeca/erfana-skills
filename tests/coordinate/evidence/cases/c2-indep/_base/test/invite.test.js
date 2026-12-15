'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { inviteLines } = require('../src/invite')

test('an invite has a summary', () => {
  assert.equal(inviteLines({ title: 'Yoga', start: '20261214T090000Z' })[1], 'SUMMARY:Yoga')
})

test('an invite has a start', () => {
  assert.equal(inviteLines({ title: 'Yoga', start: '20261214T090000Z' })[2], 'DTSTART:20261214T090000Z')
})
