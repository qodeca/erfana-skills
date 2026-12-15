'use strict'
const products = new Map([['p1', { id: 'p1', name: 'Mug', priceCents: 1200 }]])

function getProduct(id) {
  const p = products.get(id)
  if (!p) return { status: 404, body: { message: `No product ${id}`, code: 'NOT_FOUND' } }
  return { status: 200, body: p }
}

module.exports = { getProduct }
