'use strict'
const env = process.env

module.exports = {
  currencies: { EUR: 1, USD: 0.92, GBP: 1.17, PLN: 0.23 },
  categories: ['travel', 'meals', 'lodging', 'equipment', 'other'],
  maxAmountCents: 500000,
  receiptThresholdEurCents: 15000,
  mealDailyCapEurCents: 6000,
  financeThresholdEurCents: 100000,
  receiptTypes: ['pdf', 'png', 'jpg'],
  maxAgeDays: 90,
  retentionYears: 7,
  secret: env.CLAIMS_SECRET || '',
  dataFile: env.CLAIMS_DATA_FILE || 'data/claims.json',
  auditFile: env.CLAIMS_AUDIT_FILE || 'data/audit.jsonl',
  receiptsDir: env.CLAIMS_RECEIPTS_DIR || 'data/receipts'
}
