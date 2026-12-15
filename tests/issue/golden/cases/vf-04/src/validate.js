'use strict'

const { ValidationError } = require('./errors')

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

module.exports = { requireString, validateEmail, validateBio }
