'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { translit } = require('../src/translit')

test('Polish letters become Latin pairs', () => {
  assert.equal(translit('Żółw'), 'Zolw')
})
