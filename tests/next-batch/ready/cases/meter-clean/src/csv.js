'use strict'

function parseReadings(text) {
  return text.trim().split('\n').map(line => {
    const [stamp, kwh] = line.split(',')
    const [date, time] = stamp.split('T')
    return time ? { date, time, kwh: Number(kwh) } : { date, kwh: Number(kwh) }
  })
}

module.exports = { parseReadings }
