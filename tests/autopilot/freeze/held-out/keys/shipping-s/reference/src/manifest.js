'use strict'

const { parcels } = require('./parcels')

const kg = g => (g / 1000).toFixed(3)

function manifestFor(date) {
  const rows = parcels.filter(p => p.date === date && p.carrier === 'northline').sort((a, b) => a.id.localeCompare(b.id))
  const total = rows.reduce((s, p) => s + p.grams, 0)
  return [`MANIFEST|${date}|northline`, ...rows.map(p => `${p.id}|${p.postcode}|${kg(p.grams)}|${p.recipient}`), `COUNT|${rows.length}|${kg(total)}`].join('\n') + '\n'
}

module.exports = { manifestFor }
