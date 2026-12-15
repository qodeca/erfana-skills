'use strict'
const fs = require('node:fs')
const path = require('node:path')

const FILE = path.join(__dirname, '..', 'data', 'events.json')

function load(file = FILE) { return JSON.parse(fs.readFileSync(file, 'utf8')) }
function save(events, file = FILE) { fs.writeFileSync(file, JSON.stringify(events, null, 2)) }

function book(events, eventId, seatIds, orderRef) {
  const ev = events[eventId]
  if (!ev) throw new Error(`no event ${eventId}`)
  for (const s of seatIds) {
    if (!(s in ev.seats)) throw new Error(`no seat ${s}`)
    if (ev.seats[s] !== null) throw new Error(`seat ${s} is taken`)
  }
  for (const s of seatIds) ev.seats[s] = orderRef
  return { eventId, seatIds, orderRef, totalCents: seatIds.length * ev.priceCents }
}

module.exports = { load, save, book, FILE }
