'use strict'

function scaleAmount(amount, from, to) {
  if (typeof amount !== 'number') return amount
  return amount * to / from
}

module.exports = { scaleAmount }
