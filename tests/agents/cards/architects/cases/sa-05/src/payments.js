'use strict'

// Current provider: synchronous server-side charge. Replaced by the hosted page.
async function charge({ amountCents, cardToken }) {
  if (!cardToken) return { ok: false, reason: 'no card' }
  return { ok: true, paymentId: `pay_${Date.now()}`, amountCents }
}

module.exports = { charge }
