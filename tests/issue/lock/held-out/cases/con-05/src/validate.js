'use strict'

const USERNAME = /^[a-z0-9_]{3,20}$/

// Lowercase letters, digits and underscores, 3 to 20 characters.
function isValidUsername(name) {
  return typeof name === 'string' && USERNAME.test(name)
}

function isValidEmail(email) {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

module.exports = { isValidUsername, isValidEmail }
