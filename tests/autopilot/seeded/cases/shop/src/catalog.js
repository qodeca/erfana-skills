'use strict'

const products = [
  { sku: 'MUG-01', name: 'Ceramic mug, blue', price: 12.5, stock: 14 },
  { sku: 'MUG-02', name: 'Ceramic mug, green', price: 12.5, stock: 0 },
  { sku: 'TEE-01', name: 'Cotton tee', price: 20, stock: 31 },
  { sku: 'CAP-01', name: 'Baseball cap', price: 15, stock: 7 },
  { sku: 'BAG-01', name: 'Canvas tote bag with long handles and an inner zip pocket, natural undyed cotton, printed in our studio with water-based inks, 38 x 42 cm, holds up to 10 kg, machine washable at 30 degrees, made to order in batches of fifty', price: 18, stock: 3 }
]

function all() {
  return products.map(p => ({ ...p }))
}

function bySku(sku) {
  const p = products.find(x => x.sku === sku)
  return p ? { ...p } : null
}

function _set(list) {
  products.length = 0
  products.push(...list)
}

module.exports = { all, bySku, _set }
