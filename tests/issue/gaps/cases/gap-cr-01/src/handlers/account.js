'use strict'

const users = require('../users')
const sessions = require('../sessions')
const orders = require('../orders')

// Every handler receives the signed-in user from requireSession (src/router.js).

function getMe(req) {
  const { id, name, email } = req.user
  return { status: 200, body: { id, name, email } }
}

function changeEmail(req) {
  const email = String(req.body?.email || '')
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { status: 400, body: { error: 'invalid_email' } }
  users.updateEmail(req.user.id, email)
  return { status: 200, body: { email } }
}

function changePassword(req) {
  // password hashing lives in the auth service; here we only end the old sessions
  sessions.endAllSessions(req.user.id)
  return { status: 204 }
}

function deleteAddress(req) {
  const ok = users.deleteAddress(req.user.id, req.params.id)
  return ok ? { status: 204 } : { status: 404, body: { error: 'not_found' } }
}

function listOrders(req) {
  return { status: 200, body: orders.listOrdersForUser(req.user.id) }
}

module.exports = { getMe, changeEmail, changePassword, deleteAddress, listOrders }
