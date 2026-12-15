'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { roundEntry } = require('../src/round')
const { exportRow } = require('../src/export')

test('an hour is one', () => {
  assert.equal(roundEntry(60), 1)
})

test('20 minutes round to a quarter', () => {
  assert.equal(roundEntry(20), 0.25)
})

test('three 20-minute entries make 0.75', () => {
  assert.equal([20, 20, 20].map(roundEntry).reduce((a, b) => a + b), 0.75)
})

test('a row holds the day, project and hours', () => {
  assert.equal(exportRow('Mon', 1.5, 'web'), 'Mon,web,1.5')
})
