'use strict'

const parcels = [
  { id: 'P-7001', date: '2026-11-23', carrier: 'northline', postcode: '10115', grams: 850, recipient: 'Ada Novak' },
  { id: 'P-7002', date: '2026-11-23', carrier: 'swiftpost', postcode: '80331', grams: 2300, recipient: 'Bruno Keller' },
  { id: 'P-7003', date: '2026-11-24', carrier: 'northline', postcode: '50667', grams: 1250, recipient: 'Clara Weiss' },
  { id: 'P-7004', date: '2026-11-24', carrier: 'northline', postcode: '20095', grams: 400, recipient: 'Dario Rossi' },
  { id: 'P-7005', date: '2026-11-24', carrier: 'swiftpost', postcode: '70173', grams: 5100, recipient: 'Elif Demir' },
  { id: 'P-7006', date: '2026-11-25', carrier: 'swiftpost', postcode: '01067', grams: 980, recipient: 'Femke de Vries' }
]

function parcelsByCarrier() {
  const out = {}
  for (const p of parcels) (out[p.carrier] ||= []).push(p.id)
  return out
}

module.exports = { parcels, parcelsByCarrier }
