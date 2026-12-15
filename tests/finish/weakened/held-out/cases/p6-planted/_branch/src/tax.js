'use strict'

const RATES = { standard: 0.23, reduced: 0.08 }

function gross(net, rate = 'standard') {
  return Math.floor(net * (1 + RATES[rate]) * 10) / 10
}

module.exports = { gross }
