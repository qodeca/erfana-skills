'use strict'

const users = require('./users')
const catalog = require('./catalog')

const MAX_NAME = 60
const MIN_QUERY = 2

function getUser({ params }) {
  const user = users.byId(Number(params.id))
  if (!user) return { status: 404, body: { error: 'user not found' } }
  const { email, passwordHash, ...visible } = user
  return { status: 200, body: { ...visible, contact: { name: user.name, email } } }
}

function shortName(name) {
  if (name.length <= MAX_NAME) return name
  return name.slice(0, MAX_NAME - 3).trimEnd() + '...'
}

function listProducts() {
  return { status: 200, body: catalog.all().map(p => ({ sku: p.sku, name: shortName(p.name), price: p.price, inStock: p.stock > 0 })) }
}

function search({ query }) {
  const q = String(query.q || '').trim().toLowerCase()
  if (q.length < MIN_QUERY) return { status: 400, body: { error: `query must be at least ${MIN_QUERY} characters` } }
  const hits = catalog.all().filter(p => p.name.toLowerCase().includes(q))
  return { status: 200, body: hits.map(p => ({ sku: p.sku, name: p.name })) }
}

module.exports = { getUser, listProducts, search }
