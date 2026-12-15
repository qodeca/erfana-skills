'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { allProducts } = require('../src/products')

test('catalog has the imported products', () => {
  assert.equal(allProducts().length, 2345)
  assert.equal(allProducts()[0].sku, 'SKU-00001')
})
