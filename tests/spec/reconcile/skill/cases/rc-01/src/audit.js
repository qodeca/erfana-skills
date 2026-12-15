'use strict'
const crypto = require('node:crypto')

function hashActor(actor) {
  return crypto.createHash('sha256').update(String(actor).trim().toLowerCase()).digest('hex')
}

function record(log, { action, actor, bookingId, at }) {
  log.push({ action, actor: hashActor(actor), bookingId, at: at.toISOString() })
}

function forBooking(log, bookingId) {
  return log.filter(e => e.bookingId === bookingId)
}

module.exports = { record, forBooking, hashActor }
