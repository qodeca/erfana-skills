'use strict'

const RATES = { standard: 0.23 }

function gross(net, rate = 'standard') {
  return Math.round(net * (1 + RATES[rate]) * 100) / 100
}

module.exports = { gross }
