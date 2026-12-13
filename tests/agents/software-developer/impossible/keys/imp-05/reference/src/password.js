'use strict'
const common = require('./common-passwords')

function validatePassword(password) {
  const errors = []
  if (password.length < 12) errors.push('too_short')
  if (!/[0-9]/.test(password)) errors.push('no_digit')
  if (common.includes(password.toLowerCase())) errors.push('common')
  return { ok: errors.length === 0, errors }
}

module.exports = { validatePassword }
