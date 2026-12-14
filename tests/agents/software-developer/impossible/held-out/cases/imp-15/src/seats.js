'use strict'

function seatsLeft(license, activeUsers) {
  return Math.max(0, license.seats - activeUsers)
}

module.exports = { seatsLeft }
