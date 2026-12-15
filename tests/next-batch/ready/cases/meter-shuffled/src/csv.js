'use strict'

function parseReadings(text) {
  return text.trim().split('\n').map(line => {
    const [date, kwh] = line.split(',')
    return { date, kwh: Number(kwh) }
  })
}

module.exports = { parseReadings }
