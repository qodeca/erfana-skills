'use strict'
const { validateIban } = require('./iban')

const sellers = new Map()

function saveSeller(seller) {
  if (!seller.id) throw new Error('Seller id is required')
  const record = { ...seller }
  if (seller.iban !== undefined) {
    const r = validateIban(seller.iban)
    if (!r.valid) throw new Error('Invalid IBAN: ' + r.reason)
    record.iban = r.iban
  }
  sellers.set(seller.id, record)
  return record
}

function getSeller(id) {
  return sellers.get(id)
}

module.exports = { saveSeller, getSeller }
