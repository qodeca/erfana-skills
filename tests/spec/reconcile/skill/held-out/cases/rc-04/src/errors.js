'use strict'

class ClaimError extends Error {
  constructor(code, message) {
    super(message || code)
    this.code = code
  }
}

module.exports = { ClaimError }
