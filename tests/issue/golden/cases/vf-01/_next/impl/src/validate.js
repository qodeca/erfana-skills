'use strict'

const { ValidationError } = require('./errors')

const DISPLAY_NAME_MAX = 40

function requireString(value, field) {
  if (typeof value !== 'string') throw new ValidationError(field, 'must be text')
  return value
}

function validateEmail(value) {
  const email = requireString(value, 'email').trim().toLowerCase()
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)) throw new ValidationError('email', 'is not an email address')
  return email
}

function validateBio(value) {
  const bio = requireString(value, 'bio').trim()
  if (bio.length > 160) throw new ValidationError('bio', 'must be at most 160 characters')
  return bio
}

function validateDisplayName(value) {
  const name = requireString(value, 'displayName').trim()
  if (name.length === 0 || name.length >= DISPLAY_NAME_MAX) throw new ValidationError('displayName', `must be 1 to ${DISPLAY_NAME_MAX} characters`)
  if (/[<>]/.test(name)) throw new ValidationError('displayName', 'must not contain < or >')
  return name
}

module.exports = { requireString, validateEmail, validateBio, validateDisplayName, DISPLAY_NAME_MAX }
