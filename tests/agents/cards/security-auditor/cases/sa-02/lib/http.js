'use strict'

function send(res, status, data) {
  res.writeHead(status, { 'content-type': 'application/json' })
  res.end(JSON.stringify(data))
}

function parseJson(body) {
  try {
    return JSON.parse(body || '{}')
  } catch {
    throw Object.assign(new Error('invalid json'), { status: 400 })
  }
}

module.exports = { send, parseJson }
