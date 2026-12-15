'use strict'

function isValidEmail(s) {
  return typeof s === 'string' && s.length <= 254 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s)
}

module.exports = { isValidEmail }
