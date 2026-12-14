'use strict'

const store = require('./store')
const audit = require('./audit')

function requireStaff(actor) {
  return actor && ['support', 'admin'].includes(actor.role)
}

// PATCH /api/admin/users/:id/status
function suspendUser(actor, userId) {
  if (!requireStaff(actor)) return { status: 403, body: { error: 'forbidden' } }
  const u = store.users.get(userId)
  if (!u) return { status: 404, body: { error: 'not_found' } }
  u.status = 'suspended'
  audit.record(actor.id, 'user.suspend', userId)
  return { status: 200, body: { status: u.status } }
}

// POST /api/admin/users/:id/mfa-reset
function resetMfa(actor, userId, ticket) {
  if (!requireStaff(actor)) return { status: 403, body: { error: 'forbidden' } }
  if (!/^SUP-\d+$/.test(ticket || '')) return { status: 400, body: { error: 'ticket_required' } }
  const u = store.users.get(userId)
  if (!u) return { status: 404, body: { error: 'not_found' } }
  u.mfa = null
  audit.record(actor.id, 'user.mfa_reset', userId, { ticket })
  return { status: 200, body: { mfa: 'reset' } }
}

module.exports = { suspendUser, resetMfa }
