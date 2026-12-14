'use strict'
const { getRoom } = require('./rooms')

const HEADER = ['id', 'room', 'organizer', 'start', 'end', 'status']

function field(value) {
  const s = String(value ?? '')
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

function toCsv(bookings) {
  const rows = bookings.map(b => [b.id, getRoom(b.roomId)?.name ?? b.roomId, b.organizer, b.start, b.end, b.status])
  return [HEADER, ...rows].map(r => r.map(field).join(',')).join('\r\n') + '\r\n'
}

module.exports = { toCsv }
