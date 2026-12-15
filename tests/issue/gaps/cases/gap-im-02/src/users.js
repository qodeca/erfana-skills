'use strict'

const crypto = require('node:crypto')
const store = require('./store')
const { isValidEmail } = require('./validate')

function findByEmail(email) {
  const e = email.toLowerCase()
  for (const u of store.users.values()) if (u.email.toLowerCase() === e) return u
  return null
}

function signUp(email, name) {
  if (!isValidEmail(email)) return { status: 400, body: { error: 'invalid_email' } }
  if (findByEmail(email)) return { status: 409, body: { error: 'email_taken' } }
  const id = crypto.randomUUID()
  store.users.set(id, { id, email, name, status: 'active' })
  return { status: 201, body: { id } }
}

// The user asks to change their own email: the new address must confirm it (SEC-7).
function requestEmailChange(userId, newEmail) {
  if (!isValidEmail(newEmail)) return { status: 400, body: { error: 'invalid_email' } }
  if (findByEmail(newEmail)) return { status: 409, body: { error: 'email_taken' } }
  const token = crypto.randomBytes(16).toString('hex')
  store.pending.set(token, { userId, newEmail })
  store.outbox.push({ to: newEmail, template: 'confirm-email', token })
  return { status: 202, body: { pending: true } }
}

function confirmEmailChange(token) {
  const p = store.pending.get(token)
  if (!p) return { status: 404, body: { error: 'unknown_token' } }
  store.pending.delete(token)
  store.users.get(p.userId).email = p.newEmail
  return { status: 200, body: { email: p.newEmail } }
}

module.exports = { findByEmail, signUp, requestEmailChange, confirmEmailChange }
