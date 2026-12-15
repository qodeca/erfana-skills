'use strict'

const plans = require('../services/plans')

const STATUS = { not_found: 404, forbidden: 403 }

function errorResponse(err) {
  if (err && STATUS[err.code]) return { status: STATUS[err.code], body: { error: err.code } }
  return { status: 500, body: { error: 'internal' } }
}

function handle(req) {
  try {
    const s = req.path.match(/^\/plans\/([^/]+)\/shopping-list$/)
    if (req.method === 'GET' && s) return { status: 200, body: plans.shoppingList(s[1], req.user.id) }
    const m = req.path.match(/^\/plans\/([^/]+)$/)
    if (req.method === 'GET' && m) return { status: 200, body: plans.getPlan(m[1], req.user.id) }
    return { status: 404, body: { error: 'no_route' } }
  } catch (err) {
    return errorResponse(err)
  }
}

module.exports = { handle }
