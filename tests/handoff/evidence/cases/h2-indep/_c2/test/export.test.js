'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { exportRow } = require('../src/export')

test('a row holds the day, project and hours', () => {
  assert.equal(exportRow('Mon', 1.5, 'web'), 'Mon,web,1.5')
})
