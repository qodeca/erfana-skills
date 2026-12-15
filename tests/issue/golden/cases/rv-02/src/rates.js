'use strict'

// Fixed monthly rates set by finance: value of one unit in EUR.
const TO_EUR = { EUR: 1, PLN: 0.23, USD: 0.92, GBP: 1.17 }

function rate(from, to) {
  if (!(from in TO_EUR) || !(to in TO_EUR)) throw new RangeError(`unknown currency ${from in TO_EUR ? to : from}`)
  return TO_EUR[from] / TO_EUR[to]
}

// Converts integer cents in `from` to integer cents in `to`.
function convert(amountCents, from, to) {
  return Math.round(amountCents * rate(from, to))
}

module.exports = { convert, rate, TO_EUR }
