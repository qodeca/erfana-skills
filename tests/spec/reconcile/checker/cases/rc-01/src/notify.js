'use strict'

function queue(outbox, to, template, booking, at) {
  outbox.push({ to, template, bookingId: booking.id, at: at.toISOString() })
}

module.exports = { queue }
