'use strict'

const RATE_PERCENT = 23

// VAT for one invoice: 23% of each line's net amount, rounded half-up to the
// cent per line, then summed. Amounts are integer cents.
function invoiceVatCents(lines) {
  let total = 0
  for (const net of lines) {
    if (!Number.isInteger(net) || net < 0) throw new RangeError(`net amount must be a non-negative integer of cents: ${net}`)
    total += Math.floor((net * RATE_PERCENT + 50) / 100)
  }
  return total
}

module.exports = { invoiceVatCents }
