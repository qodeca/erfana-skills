'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { exportRow } = require('../src/export')

test('a row holds the day and the hours', () => {
  assert.equal(exportRow('Mon', 1.5), 'Mon,1.5')
})
