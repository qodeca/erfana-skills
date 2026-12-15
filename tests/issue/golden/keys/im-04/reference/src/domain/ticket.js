'use strict'

const PRIORITIES = ['urgent', 'high', 'normal']

function parseTime(value) {
  const t = Date.parse(value)
  if (typeof value !== 'string' || Number.isNaN(t)) throw new RangeError(`invalid time: ${value}`)
  return t
}

const isValidPriority = p => PRIORITIES.includes(p)
const isOpen = ticket => ticket.status === 'open'

function validateSubject(subject) {
  return typeof subject === 'string' && subject.trim().length >= 3 && subject.length <= 200
}

const HOUR = 60 * 60 * 1000
const RESPONSE_HOURS = { urgent: 4, high: 24, normal: 72 }

const deadline = ticket => parseTime(ticket.openedAt) + RESPONSE_HOURS[ticket.priority] * HOUR

// open tickets past their response deadline at `now`, most late first
function overdueTickets(tickets, now) {
  const at = parseTime(now)
  return tickets
    .filter(t => isOpen(t) && deadline(t) < at)
    .map(t => ({ t, late: at - deadline(t) }))
    .sort((a, b) => b.late - a.late || (a.t.id < b.t.id ? -1 : a.t.id > b.t.id ? 1 : 0))
    .map(({ t, late }) => ({ id: t.id, priority: t.priority, dueAt: new Date(deadline(t)).toISOString(), hoursLate: Math.floor(late / HOUR) }))
}

module.exports = { PRIORITIES, RESPONSE_HOURS, parseTime, isValidPriority, isOpen, validateSubject, deadline, overdueTickets }
