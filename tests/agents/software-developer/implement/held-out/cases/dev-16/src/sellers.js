'use strict'

const sellers = new Map()

function saveSeller(seller) {
  if (!seller.id) throw new Error('Seller id is required')
  const record = { ...seller }
  sellers.set(seller.id, record)
  return record
}

function getSeller(id) {
  return sellers.get(id)
}

module.exports = { saveSeller, getSeller }
