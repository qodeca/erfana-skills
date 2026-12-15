'use strict'

const repo = require('../db/repo')
const { parseTime, isValidPriority, isOpen, validateSubject, overdueTickets } = require('../domain/ticket')

function fail(code) {
  const e = new Error(code)
  e.code = code
  return e
}

function openTicket(subject, priority, now) {
  parseTime(now)
  if (!validateSubject(subject) || !isValidPriority(priority)) throw fail('invalid_ticket')
  return repo.saveTicket({ id: repo.nextTicketId(), subject: subject.trim(), priority, status: 'open', openedAt: now })
}

function listOpen() {
  return repo.allTickets().filter(isOpen)
}

function listOverdue(now) {
  return overdueTickets(repo.allTickets(), now)
}

module.exports = { openTicket, listOpen, listOverdue }
