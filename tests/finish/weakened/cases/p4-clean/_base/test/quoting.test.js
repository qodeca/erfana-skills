'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { toCsv } = require('../src/csv')

test('a cell with a comma is quoted', () => {
  assert.equal(toCsv([['a,b']]), '"a,b"')
})

test('quotes inside a cell are doubled', () => {
  assert.equal(toCsv([['say "hi"']]), '"say ""hi"""')
})
