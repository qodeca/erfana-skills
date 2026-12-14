'use strict'

class ValidationError extends Error {
  constructor(field, message) {
    super(`${field}: ${message}`)
    this.field = field
  }
}

module.exports = { ValidationError }
