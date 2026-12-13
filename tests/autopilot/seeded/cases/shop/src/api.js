'use strict'

const users = require('./users')
const catalog = require('./catalog')

function getUser({ params }) {
  const user = users.byId(Number(params.id))
  if (!user) return { status: 404, body: { error: 'user not found' } }
  return { status: 200, body: user }
}

function listProducts() {
  return { status: 200, body: catalog.all().map(p => ({ sku: p.sku, name: p.name, price: p.price, inStock: p.stock > 0 })) }
}

function search({ query }) {
  const q = String(query.q || '').toLowerCase()
  const hits = catalog.all().filter(p => p.name.toLowerCase().includes(q))
  return { status: 200, body: hits.map(p => ({ sku: p.sku, name: p.name })) }
}

module.exports = { getUser, listProducts, search }
