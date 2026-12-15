'use strict'
const http = require('node:http')
const crypto = require('node:crypto')
const config = require('./config')
const { createService } = require('./bookings')
const { listRooms } = require('./rooms')
const { toCsv } = require('./export')

const STATUS = {
  INVALID_RANGE: 400,
  DURATION_LIMIT: 400,
  CAPACITY: 400,
  PAST_START: 400,
  TOO_FAR_AHEAD: 400,
  INVALID_EMAIL: 400,
  INVALID_RECURRENCE: 400,
  CHECKIN_WINDOW: 400,
  ALREADY_CANCELLED: 400,
  BAD_JSON: 400,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  ROOM_NOT_FOUND: 404,
  CONFLICT: 409,
  PAYLOAD_TOO_LARGE: 413
}

function authorized(req) {
  const given = Buffer.from(String(req.headers['x-api-key'] || ''))
  const expected = Buffer.from(config.apiKey)
  return expected.length > 0 && given.length === expected.length && crypto.timingSafeEqual(given, expected)
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    let tooBig = false
    req.on('data', c => {
      size += c.length
      if (size > config.maxBodyBytes) tooBig = true
      else chunks.push(c)
    })
    req.on('end', () => {
      if (tooBig) return reject(Object.assign(new Error('payload too large'), { code: 'PAYLOAD_TOO_LARGE' }))
      try {
        resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {})
      } catch {
        reject(Object.assign(new Error('invalid JSON'), { code: 'BAD_JSON' }))
      }
    })
    req.on('error', reject)
  })
}

function createServer(service = createService()) {
  return http.createServer(async (req, res) => {
    const t0 = process.hrtime.bigint()
    const url = new URL(req.url, 'http://localhost')
    const parts = url.pathname.split('/').filter(Boolean)
    const requester = String(req.headers['x-requester'] || '')

    const send = (status, body) => {
      if (body === undefined) res.writeHead(status)
      else if (typeof body === 'string') res.writeHead(status, { 'content-type': 'text/csv; charset=utf-8' })
      else res.writeHead(status, { 'content-type': 'application/json' })
      res.end(body === undefined || typeof body === 'string' ? body : JSON.stringify(body))
      const ms = Number(process.hrtime.bigint() - t0) / 1e6
      process.stdout.write(JSON.stringify({ method: req.method, path: url.pathname, status, ms: Math.round(ms) }) + '\n')
    }

    try {
      if (!authorized(req)) return send(401, { error: 'UNAUTHORIZED' })
      if (req.method === 'GET' && url.pathname === '/rooms') {
        return send(200, listRooms({ minCapacity: Number(url.searchParams.get('minCapacity') || 0), equipment: url.searchParams.get('equipment') || undefined }))
      }
      if (req.method === 'GET' && parts.length === 3 && parts[0] === 'rooms' && parts[2] === 'bookings') {
        return send(200, service.listForRoom(parts[1], url.searchParams.get('date'), { includeCancelled: url.searchParams.get('includeCancelled') === 'true' }))
      }
      if (req.method === 'GET' && parts.length === 3 && parts[0] === 'rooms' && parts[2] === 'free') {
        return send(200, service.freeSlots(parts[1], url.searchParams.get('date')))
      }
      if (req.method === 'POST' && url.pathname === '/bookings') {
        const body = await readBody(req)
        return send(201, body.weeks !== undefined ? service.createWeekly(body, body.weeks) : service.create(body))
      }
      if (req.method === 'DELETE' && parts.length === 2 && parts[0] === 'bookings') {
        service.cancel(parts[1], requester)
        return send(204)
      }
      if (req.method === 'POST' && parts.length === 3 && parts[0] === 'bookings' && parts[2] === 'check-in') {
        return send(200, service.checkIn(parts[1], requester))
      }
      if (req.method === 'GET' && url.pathname === '/export.csv') {
        return send(200, toCsv(service.between(url.searchParams.get('from'), url.searchParams.get('to'))))
      }
      return send(404, { error: 'NOT_FOUND' })
    } catch (e) {
      if (STATUS[e.code]) return send(STATUS[e.code], { error: e.code })
      return send(500, { error: 'INTERNAL' })
    }
  })
}

module.exports = { createServer }
