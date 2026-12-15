'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { parseCsvLine } = require('../src/import')

test('a CSV line becomes an item', () => {
  assert.deepEqual(parseCsvLine(' A-1 ,12'), { sku: 'A-1', qty: 12 })
})
