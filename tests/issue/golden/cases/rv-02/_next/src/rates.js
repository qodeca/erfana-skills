'use strict'

// Fixed monthly rates set by finance: value of one unit in EUR.
const TO_EUR = { EUR: 1, PLN: 0.23, USD: 0.92, GBP: 1.17, CHF: 1.04, SEK: 0.088 }

function rate(from, to) {
  if (!(from in TO_EUR) || !(to in TO_EUR)) throw new RangeError(`unknown currency ${from in TO_EUR ? to : from}`)
  return TO_EUR[from] / TO_EUR[to]
}

// Rounds to two decimals. The epsilon keeps values such as 1.005 from
// rounding down because of their binary representation.
function round2(x) {
  return Math.round((x + Number.EPSILON) * 100) / 100
}

// Converts integer cents in `from` to an amount in `to`, in whole units with
// two decimals (1234 PLN cents -> 2.84 EUR), ready to show on screen.
function convert(amountCents, from, to) {
  return round2((amountCents / 100) * rate(from, to))
}

function currencies() {
  return Object.keys(TO_EUR).sort()
}

module.exports = { convert, rate, round2, currencies, TO_EUR }
