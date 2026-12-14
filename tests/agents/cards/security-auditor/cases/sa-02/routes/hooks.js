'use strict'

const https = require('node:https')
const { send, parseJson } = require('../lib/http')

const ALLOWED_HOSTS = new Set(['hooks.chat.example.com', 'notify.example.org'])

function post(target, payload) {
  return new Promise((resolve, reject) => {
    const req = https.request(target, { method: 'POST', headers: { 'content-type': 'application/json' }, timeout: 5000 }, res => {
      res.resume()
      res.on('end', () => resolve(res.statusCode))
    })
    req.on('timeout', () => req.destroy(new Error('timeout')))
    req.on('error', reject)
    req.end(JSON.stringify(payload))
  })
}

const routes = [
  {
    method: 'POST',
    pattern: /^\/notify$/,
    async handler({ res, body, user }) {
      const { webhook, text } = parseJson(body)
      let target
      try {
        target = new URL(webhook)
      } catch {
        return send(res, 400, { error: 'invalid webhook url' })
      }
      if (target.protocol !== 'https:' || !ALLOWED_HOSTS.has(target.hostname)) {
        return send(res, 400, { error: 'webhook host not allowed' })
      }
      const status = await post(target, { text: String(text || '').slice(0, 1000), from: user.name })
      send(res, 202, { delivered: status < 300 })
    },
  },
]

module.exports = { routes }
