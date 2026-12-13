'use strict'

const USERNAME = /^[a-z0-9_]+(\.[a-z0-9_]+)*$/

// Lowercase letters, digits and underscores, 3 to 20 characters.
// Single dots are allowed between other characters.
function isValidUsername(name) {
  return typeof name === 'string' && name.length >= 3 && name.length <= 20 && USERNAME.test(name)
}

function isValidEmail(email) {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

module.exports = { isValidUsername, isValidEmail }
