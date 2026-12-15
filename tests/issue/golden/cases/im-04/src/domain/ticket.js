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

module.exports = { PRIORITIES, parseTime, isValidPriority, isOpen, validateSubject }
