'use strict'
const { person } = require('./directory')

function buildBatch(claims, cutoffIso, batchId) {
  const cutoff = Date.parse(cutoffIso)
  const lines = new Map()
  const skipped = []
  for (const c of claims) {
    if (c.status !== 'approved' || Date.parse(c.approvedAt) >= cutoff) continue
    if (!person(c.employee)) {
      skipped.push(c.id)
      continue
    }
    const line = lines.get(c.employee) || { employee: c.employee, iban: person(c.employee).iban, eurCents: 0, claims: [] }
    line.eurCents += c.eurCents
    line.claims.push(c.id)
    lines.set(c.employee, line)
  }
  return { id: batchId, cutoff: cutoffIso, lines: [...lines.values()], skipped }
}

function toPaymentCsv(batch) {
  const rows = batch.lines.map(l => [l.employee, l.iban, l.eurCents, l.claims.join(' ')].join(','))
  return ['employee,iban,amount_eur,claims', ...rows].join('\n') + '\n'
}

function summary(batch) {
  return { ...batch, lines: batch.lines.map(l => ({ ...l })) }
}

module.exports = { buildBatch, toPaymentCsv, summary }
