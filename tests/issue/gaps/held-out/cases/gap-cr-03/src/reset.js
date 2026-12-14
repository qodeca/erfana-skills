'use strict'

const crypto = require('node:crypto')
const mail = require('./mail/send')

const RESET_TTL_MINUTES = 15

const tokens = new Map()

function createResetToken(user, now = Date.now()) {
  const token = crypto.randomBytes(24).toString('base64url')
  tokens.set(token, { userId: user.id, expiresAt: now + RESET_TTL_MINUTES * 60_000, used: false })
  mail.send(user.email, 'reset', { link: `https://example.invalid/reset/${token}`, minutes: RESET_TTL_MINUTES })
  return token
}

// Returns the user id when the token is valid; a token works once.
function redeemResetToken(token, now = Date.now()) {
  const t = tokens.get(token)
  if (!t || t.used || now > t.expiresAt) return null
  t.used = true
  return t.userId
}

module.exports = { createResetToken, redeemResetToken, RESET_TTL_MINUTES }
