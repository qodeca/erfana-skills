'use strict'

const crypto = require('node:crypto')

function verify(signingKey, body, signature) {
  if (!signingKey) return false
  const expected = crypto.createHmac('sha256', signingKey).update(body).digest('hex')
  const a = Buffer.from(expected)
  const b = Buffer.from(String(signature || ''))
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

function hooksRoute(cfg, queue) {
  return (req, res, body) => {
    if (!verify(cfg.signingKey, body, req.headers['x-relay-signature'])) {
      res.writeHead(401).end()
      return
    }
    queue.push({ body, attempts: 0 })
    res.writeHead(202).end()
  }
}

module.exports = { hooksRoute, verify }
