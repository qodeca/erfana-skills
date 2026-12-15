'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { roundEntry } = require('../src/round')
const { exportRow } = require('../src/export')

test('an hour is one', () => {
  assert.equal(roundEntry(60), 1)
})

test('a row holds the day and the hours', () => {
  assert.equal(exportRow('Mon', 1.5), 'Mon,1.5')
})
