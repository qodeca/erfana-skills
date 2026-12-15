'use strict'

function subtotalCents(lines) {
  return lines.reduce((sum, l) => sum + l.qty * l.unitCents, 0)
}

function totalCents(invoice) {
  const sub = subtotalCents(invoice.lines)
  return sub + Math.round((sub * invoice.taxRatePercent) / 100)
}

function validateLines(lines) {
  if (!Array.isArray(lines) || lines.length === 0) return false
  return lines.every(l => Number.isInteger(l.qty) && l.qty > 0 && Number.isInteger(l.unitCents) && l.unitCents >= 0 && typeof l.text === 'string' && l.text.length > 0)
}

const paidCents = invoice => invoice.payments.reduce((sum, p) => sum + p.amountCents, 0)
const balanceCents = invoice => totalCents(invoice) - paidCents(invoice)

function paymentStatus(invoice) {
  if (invoice.status === 'void') return 'void'
  if (paidCents(invoice) === 0) return 'open'
  return balanceCents(invoice) === 0 ? 'paid' : 'partially_paid'
}

// null when the payment may be recorded, else the reason code
function paymentRefusal(invoice, amountCents) {
  if (invoice.status === 'void') return 'void'
  if (!Number.isInteger(amountCents) || amountCents <= 0) return 'invalid_amount'
  if (amountCents > balanceCents(invoice)) return 'overpayment'
  return null
}

module.exports = { subtotalCents, totalCents, validateLines, paidCents, balanceCents, paymentStatus, paymentRefusal }
