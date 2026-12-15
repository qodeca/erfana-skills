'use strict'
const crypto = require('node:crypto')
const config = require('./config')
const { getRoom } = require('./rooms')
const { BookingError } = require('./errors')
const { isEmail, parseTime } = require('./validation')
const audit = require('./audit')
const notify = require('./notify')
const store = require('./store')

const MIN = 60 * 1000
const DAY = 24 * 60 * MIN

function overlaps(a, b) {
  return Date.parse(a.start) < Date.parse(b.end) && Date.parse(b.start) < Date.parse(a.end)
}

function createService({ file = config.dataFile, now = () => new Date() } = {}) {
  const data = store.load(file)
  const persist = () => store.save(file, data)
  const find = id => data.bookings.find(b => b.id === id)
  const confirmed = roomId => data.bookings.filter(b => b.roomId === roomId && b.status === 'confirmed')

  function check(input) {
    const room = getRoom(input.roomId)
    if (!room) throw new BookingError('ROOM_NOT_FOUND')
    if (!isEmail(input.organizer)) throw new BookingError('INVALID_EMAIL')
    const attendees = input.attendees || []
    if (!Array.isArray(attendees) || !attendees.every(isEmail)) throw new BookingError('INVALID_EMAIL')
    const start = parseTime(input.start)
    const end = parseTime(input.end)
    if (!start || !end || end <= start) throw new BookingError('INVALID_RANGE')
    if (end - start > config.maxDurationHours * 60 * MIN) throw new BookingError('DURATION_LIMIT')
    const t = now()
    if (start < t) throw new BookingError('PAST_START')
    if (start - t > config.maxDaysAhead * DAY) throw new BookingError('TOO_FAR_AHEAD')
    if (attendees.length + 1 > room.capacity) throw new BookingError('CAPACITY')
    return {
      id: crypto.randomUUID(),
      roomId: room.id,
      organizer: input.organizer,
      attendees,
      start: start.toISOString(),
      end: end.toISOString(),
      status: 'confirmed',
      checkedIn: false,
      reminded: false,
      createdAt: t.toISOString()
    }
  }

  function add(booking) {
    if (confirmed(booking.roomId).some(b => overlaps(b, booking))) throw new BookingError('CONFLICT')
    data.bookings.push(booking)
    audit.record(data.audit, { action: 'create', actor: booking.organizer, bookingId: booking.id, at: now() })
    notify.queue(data.outbox, booking.organizer, 'booking-confirmed', booking, now())
  }

  function create(input) {
    const booking = check(input)
    add(booking)
    persist()
    return booking
  }

  function createWeekly(input, count) {
    if (!Number.isInteger(count) || count < 1 || count > config.maxOccurrences) throw new BookingError('INVALID_RECURRENCE')
    const first = check(input)
    const series = [{ ...first, seriesId: first.id }]
    for (let i = 1; i < count; i++) {
      const shift = i * 7 * DAY
      const next = check({ ...input, start: new Date(Date.parse(first.start) + shift).toISOString(), end: new Date(Date.parse(first.end) + shift).toISOString() })
      series.push({ ...next, seriesId: first.id })
    }
    if (series.some(s => confirmed(s.roomId).some(b => overlaps(b, s)))) throw new BookingError('CONFLICT')
    series.forEach(add)
    persist()
    return series
  }

  function cancel(id, requester) {
    const b = find(id)
    if (!b) throw new BookingError('NOT_FOUND')
    if (b.organizer !== requester) throw new BookingError('FORBIDDEN')
    if (b.status === 'cancelled') throw new BookingError('ALREADY_CANCELLED')
    b.status = 'cancelled'
    audit.record(data.audit, { action: 'cancel', actor: requester, bookingId: b.id, at: now() })
    for (const to of [b.organizer, ...b.attendees]) notify.queue(data.outbox, to, 'booking-cancelled', b, now())
    persist()
    return b
  }

  function listForRoom(roomId, date, { includeCancelled = false } = {}) {
    if (!getRoom(roomId)) throw new BookingError('ROOM_NOT_FOUND')
    return data.bookings
      .filter(b => b.roomId === roomId && b.start.slice(0, 10) === date)
      .filter(b => includeCancelled || b.status === 'confirmed')
      .sort((a, b) => a.start.localeCompare(b.start))
  }

  function freeSlots(roomId, date) {
    if (!getRoom(roomId)) throw new BookingError('ROOM_NOT_FOUND')
    const taken = confirmed(roomId)
    const slots = []
    for (let m = config.dayStartHour * 60; m < config.dayEndHour * 60; m += config.slotMinutes) {
      const start = new Date(Date.parse(`${date}T00:00:00.000Z`) + m * MIN)
      const slot = { start: start.toISOString(), end: new Date(start.getTime() + config.slotMinutes * MIN).toISOString() }
      if (!taken.some(b => overlaps(b, slot))) slots.push(slot)
    }
    return slots
  }

  function between(from, to) {
    const lo = parseTime(from)
    const hi = parseTime(to)
    if (!lo || !hi || hi <= lo) throw new BookingError('INVALID_RANGE')
    return data.bookings
      .filter(b => Date.parse(b.start) >= lo.getTime() && Date.parse(b.start) < hi.getTime())
      .sort((a, b) => a.start.localeCompare(b.start))
  }

  function dueReminders() {
    const t = now().getTime()
    const lead = config.reminderLeadMinutes * MIN
    const due = data.bookings.filter(b => b.status === 'confirmed' && !b.reminded && Date.parse(b.start) > t && Date.parse(b.start) - t <= lead)
    for (const b of due) {
      b.reminded = true
      notify.queue(data.outbox, b.organizer, 'booking-reminder', b, new Date(t))
    }
    if (due.length) persist()
    return due
  }

  function checkIn(id, requester) {
    const b = find(id)
    if (!b || b.status !== 'confirmed') throw new BookingError('NOT_FOUND')
    if (b.organizer !== requester) throw new BookingError('FORBIDDEN')
    const t = now().getTime()
    const opens = Date.parse(b.start)
    if (t < opens || t > opens + config.checkInGraceMinutes * MIN) throw new BookingError('CHECKIN_WINDOW')
    b.checkedIn = true
    persist()
    return b
  }

  function releaseNoShows() {
    const t = now()
    const late = data.bookings.filter(b => b.status === 'confirmed' && !b.checkedIn && t.getTime() - Date.parse(b.start) > config.checkInGraceMinutes * MIN)
    for (const b of late) {
      b.status = 'released'
      audit.record(data.audit, { action: 'release', actor: 'system', bookingId: b.id, at: t })
    }
    if (late.length) persist()
    return late
  }

  return {
    create,
    createWeekly,
    cancel,
    listForRoom,
    freeSlots,
    between,
    dueReminders,
    checkIn,
    releaseNoShows,
    auditFor: id => audit.forBooking(data.audit, id),
    outbox: () => data.outbox.slice()
  }
}

module.exports = { createService }
