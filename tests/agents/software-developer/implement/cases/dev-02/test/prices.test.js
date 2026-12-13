'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { priceOf, lookupCount } = require('../src/prices')

test('repeated lookups are cached', () => {
  const before = lookupCount()
  const a = priceOf('SKU-1')
  assert.equal(priceOf('SKU-1'), a)
  assert.equal(lookupCount() - before, 1)
})
