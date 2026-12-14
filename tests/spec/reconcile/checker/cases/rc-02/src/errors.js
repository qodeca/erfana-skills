'use strict'

class BookingError extends Error {
  constructor(code, message) {
    super(message || code)
    this.code = code
  }
}

module.exports = { BookingError }
