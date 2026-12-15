'use strict'

const DEFAULTS = Object.freeze({
  currency: 'EUR',
  defaultWarehouse: 'WH-MAIN',
  reservationTtlMs: 15 * 60 * 1000,
  freeShippingFromMinor: 5000,
  shippingFlatMinor: 490,
  maxLinesPerOrder: 50,
  pageSizeMax: 100,
})

function parseIntEnv(value, fallback) {
  if (value === undefined || value === '') return fallback
  const n = Number.parseInt(value, 10)
  return Number.isFinite(n) ? n : fallback
}

function loadConfig(overrides = {}, env = {}) {
  const fromEnv = {}
  if (env.SHOP_CURRENCY) fromEnv.currency = env.SHOP_CURRENCY
  if (env.SHOP_WAREHOUSE) fromEnv.defaultWarehouse = env.SHOP_WAREHOUSE
  fromEnv.reservationTtlMs = parseIntEnv(env.SHOP_RESERVATION_TTL_MS, DEFAULTS.reservationTtlMs)
  fromEnv.pageSizeMax = parseIntEnv(env.SHOP_PAGE_SIZE_MAX, DEFAULTS.pageSizeMax)
  return { ...DEFAULTS, ...fromEnv, ...overrides }
}

module.exports = { DEFAULTS, loadConfig }
