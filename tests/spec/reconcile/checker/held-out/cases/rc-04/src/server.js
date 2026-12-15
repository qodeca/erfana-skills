'use strict'
const http = require('node:http')
const crypto = require('node:crypto')
const config = require('./config')
const { createClaims } = require('./claims')
const { person } = require('./directory')

const STATUS = {
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  DUPLICATE: 409,
  INVALID_TRANSITION: 409,
  NOT_WITHDRAWABLE: 409,
  SAME_APPROVER: 409,
  UNSUPPORTED_MEDIA_TYPE: 415
}

function signature(employee) {
  return crypto.createHmac('sha256', config.secret).update(employee).digest('hex')
}

function authenticate(req) {
  const employee = String(req.headers['x-employee'] || '')
  const given = Buffer.from(String(req.headers['x-signature'] || ''))
  if (!config.secret || !person(employee)) return null
  const expected = Buffer.from(signature(employee))
  return given.length === expected.length && crypto.timingSafeEqual(given, expected) ? employee : null
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    if (!String(req.headers['content-type'] || '').startsWith('application/json')) {
      req.resume()
      return reject(Object.assign(new Error('unsupported media type'), { code: 'UNSUPPORTED_MEDIA_TYPE' }))
    }
    const chunks = []
    req.on('data', c => chunks.push(c))
    req.on('end', () => {
      try {
        resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {})
      } catch {
        reject(Object.assign(new Error('invalid JSON'), { code: 'BAD_JSON' }))
      }
    })
  })
}

function createServer(claims = createClaims()) {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost')
    const parts = url.pathname.split('/').filter(Boolean)
    const send = (status, body) => {
      res.writeHead(status, { 'content-type': 'application/json' })
      res.end(JSON.stringify(body))
      if (status >= 400) process.stderr.write(JSON.stringify({ level: 'error', code: body.error, method: req.method, path: url.pathname }) + '\n')
    }
    try {
      const me = authenticate(req)
      if (!me) return send(401, { error: 'UNAUTHORIZED' })
      if (req.method === 'POST' && url.pathname === '/claims') {
        const body = await readJson(req)
        return send(201, claims.submit({ ...body, employee: me }))
      }
      if (req.method === 'POST' && parts.length === 3 && parts[0] === 'claims') {
        const body = await readJson(req)
        if (parts[2] === 'approve') return send(200, claims.approve(parts[1], me))
        if (parts[2] === 'reject') return send(200, claims.reject(parts[1], me, body.reason))
        if (parts[2] === 'withdraw') return send(200, claims.withdraw(parts[1], me))
        if (parts[2] === 'resubmit') return send(200, claims.resubmit(parts[1], me, body.changes))
      }
      if (req.method === 'GET' && url.pathname === '/claims') return send(200, claims.listMine(me, url.searchParams.get('limit')))
      if (req.method === 'GET' && url.pathname === '/approvals') return send(200, claims.queue(me))
      if (req.method === 'POST' && url.pathname === '/payments') {
        const body = await readJson(req)
        return send(201, claims.pay(me, body.cutoff))
      }
      if (req.method === 'GET' && url.pathname === '/reports/categories') {
        if (!person(me).finance) throw Object.assign(new Error('forbidden'), { code: 'FORBIDDEN' })
        return send(200, claims.report(url.searchParams.get('year')))
      }
      return send(404, { error: 'NOT_FOUND' })
    } catch (e) {
      return send(STATUS[e.code] || (e.code ? 400 : 500), { error: e.code || 'INTERNAL' })
    }
  })
}

module.exports = { createServer }
