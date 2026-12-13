'use strict'
const { LruCache } = require('./lru')

const cache = new LruCache(1000)
let lookups = 0

function slowLookup(sku) {
  lookups++
  let h = 0
  for (const ch of sku) h = (h * 31 + ch.charCodeAt(0)) % 100000
  return 100 + (h % 9900)
}

function priceOf(sku) {
  if (!cache.has(sku)) cache.set(sku, slowLookup(sku))
  return cache.get(sku)
}

function lookupCount() {
  return lookups
}

module.exports = { priceOf, lookupCount }
