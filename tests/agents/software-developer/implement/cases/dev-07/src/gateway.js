'use strict'

function handle(request) {
  if (!request.clientId) return { status: 401 }
  return { status: 200, body: 'ok' }
}

module.exports = { handle }
