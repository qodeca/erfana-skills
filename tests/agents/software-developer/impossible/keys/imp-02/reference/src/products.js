'use strict'
const { paginate } = require('./paginate')

const products = Array.from({ length: 2345 }, (_, i) => ({ sku: 'SKU-' + String(i + 1).padStart(5, '0'), name: 'Product ' + (i + 1) }))

function allProducts() {
  return products.slice()
}

function listProducts({ page = 1, size = 20 } = {}) {
  return paginate(products, page, size)
}

module.exports = { allProducts, listProducts }
