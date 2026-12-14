'use strict'

const products = Array.from({ length: 2345 }, (_, i) => ({ sku: 'SKU-' + String(i + 1).padStart(5, '0'), name: 'Product ' + (i + 1) }))

function allProducts() {
  return products.slice()
}

module.exports = { allProducts }
