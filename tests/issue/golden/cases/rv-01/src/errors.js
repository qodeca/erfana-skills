'use strict'

class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

class BadRequestError extends HttpError { constructor(m) { super(400, m) } }
class UnauthorizedError extends HttpError { constructor(m) { super(401, m) } }
class ForbiddenError extends HttpError { constructor(m) { super(403, m) } }
class NotFoundError extends HttpError { constructor(m) { super(404, m) } }

module.exports = { HttpError, BadRequestError, UnauthorizedError, ForbiddenError, NotFoundError }
