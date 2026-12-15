'use strict'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function isEmail(s) {
  return typeof s === 'string' && EMAIL.test(s)
}

function parseTime(s) {
  if (typeof s !== 'string') return null
  const d = new Date(s)
  return Number.isNaN(d.getTime()) ? null : d
}

module.exports = { isEmail, parseTime }
