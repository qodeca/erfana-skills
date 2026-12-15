'use strict'

const repo = require('../db/repo')
const { spotsLeft, bookingRefusal } = require('../domain/booking')

function fail(code) {
  const e = new Error(code)
  e.code = code
  return e
}

function book(memberId, classId, now) {
  const cls = repo.getClass(classId)
  if (!cls) throw fail('not_found')
  const refusal = bookingRefusal(cls, repo.bookingsForClass(classId), now)
  if (refusal) throw fail(refusal)
  return repo.saveBooking({ id: repo.nextBookingId(), memberId, classId, status: 'active' })
}

function classList() {
  return repo.listClasses().map(c => ({ id: c.id, name: c.name, startsAt: c.startsAt, spotsLeft: spotsLeft(c, repo.bookingsForClass(c.id)) }))
}

module.exports = { book, classList }
