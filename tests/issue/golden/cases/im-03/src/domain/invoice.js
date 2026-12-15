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

module.exports = { subtotalCents, totalCents, validateLines }
