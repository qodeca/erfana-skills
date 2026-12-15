'use strict'

const data = require('../data')
const { parsePositiveInt } = require('../query')

const JSON_TYPE = { 'content-type': 'application/json' }

// GET /api/products?limit=N
function listProducts(req) {
  const limit = parsePositiveInt(req.query.limit)
  if (limit === null) return { status: 400, headers: JSON_TYPE, body: { error: 'invalid_query', field: 'limit' } }
  const list = limit === undefined ? data.products : data.products.slice(0, limit)
  return { status: 200, headers: JSON_TYPE, body: list }
}

module.exports = { listProducts }
