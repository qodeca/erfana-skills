'use strict'

const store = require('./store')

function pointsFor(totalCents) {
  return Math.floor(totalCents / 100)
}

function addPoints(accountId, totalCents) {
  const a = store.accounts.get(accountId)
  a.points += pointsFor(totalCents)
  return a.points
}

module.exports = { pointsFor, addPoints }
