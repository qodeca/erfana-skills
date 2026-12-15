'use strict'

function toLocalHour(utcHour, offset) {
  return (utcHour + offset + 24) % 24
}

module.exports = { toLocalHour }
