'use strict'

let classes, bookings, seq

function reset() {
  classes = new Map([
    ['c1', { id: 'c1', name: 'Spin', startsAt: '2026-05-10T18:00:00Z', capacity: 2 }],
    ['c2', { id: 'c2', name: 'Yoga', startsAt: '2026-05-11T07:00:00Z', capacity: 10 }],
    ['c3', { id: 'c3', name: 'Boxing', startsAt: '2026-05-09T18:00:00Z', capacity: 5 }]
  ])
  bookings = new Map([
    ['B1', { id: 'B1', memberId: 'm1', classId: 'c1', status: 'active' }],
    ['B2', { id: 'B2', memberId: 'm2', classId: 'c1', status: 'active' }],
    ['B3', { id: 'B3', memberId: 'm1', classId: 'c2', status: 'active' }],
    ['B4', { id: 'B4', memberId: 'm3', classId: 'c2', status: 'cancelled', fee: 0 }],
    ['B5', { id: 'B5', memberId: 'm2', classId: 'c3', status: 'active' }]
  ])
  seq = 5
}

const getClass = id => (classes.has(id) ? { ...classes.get(id) } : null)
const listClasses = () => [...classes.values()].map(c => ({ ...c }))
const getBooking = id => (bookings.has(id) ? { ...bookings.get(id) } : null)
const saveBooking = b => { bookings.set(b.id, { ...b }); return { ...b } }
const bookingsForClass = classId => [...bookings.values()].filter(b => b.classId === classId).map(b => ({ ...b }))
const nextBookingId = () => `B${++seq}`

reset()

module.exports = { reset, getClass, listClasses, getBooking, saveBooking, bookingsForClass, nextBookingId }
