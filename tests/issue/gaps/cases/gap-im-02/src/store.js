'use strict'

const users = new Map()
const pending = new Map()
const auditLog = []
const outbox = []

function reset() { users.clear(); pending.clear(); auditLog.length = 0; outbox.length = 0 }

module.exports = { users, pending, auditLog, outbox, reset }
