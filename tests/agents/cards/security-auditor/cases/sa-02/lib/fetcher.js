'use strict'

const http = require('node:http')
const https = require('node:https')

const MAX_BYTES = 512 * 1024

function fetchPage(address) {
  return new Promise((resolve, reject) => {
    const target = new URL(address)
    const client = target.protocol === 'https:' ? https : http
    const req = client.get(target, { timeout: 5000 }, res => {
      let size = 0
      const chunks = []
      res.on('data', chunk => {
        size += chunk.length
        if (size > MAX_BYTES) return req.destroy(new Error('page too large'))
        chunks.push(chunk)
      })
      res.on('end', () => resolve({ status: res.statusCode, html: Buffer.concat(chunks).toString('utf8') }))
    })
    req.on('timeout', () => req.destroy(new Error('timeout')))
    req.on('error', reject)
  })
}

module.exports = { fetchPage }
