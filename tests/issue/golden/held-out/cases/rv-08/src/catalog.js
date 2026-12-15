'use strict'

const products = new Map([
  ['MUG-01', { sku: 'MUG-01', name: 'Mug', priceCents: 1200 }],
  ['TEE-02', { sku: 'TEE-02', name: 'T-shirt', priceCents: 2500 }],
  ['CAP-03', { sku: 'CAP-03', name: 'Cap', priceCents: 1800 }]
])

function getProduct(sku) {
  return products.get(sku) || null
}

module.exports = { getProduct }
