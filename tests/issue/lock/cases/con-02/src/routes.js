'use strict'

const { paginate } = require('./paginate')
const { products } = require('./products')

// Handler for GET /products?page=&size=&category=
function listProducts(query = {}) {
  const page = query.page === undefined ? 0 : Number(query.page)
  const size = query.size === undefined ? 10 : Number(query.size)
  const rows = query.category ? products.filter(p => p.category === query.category) : products
  return paginate(rows, page, size)
}

module.exports = { listProducts }
