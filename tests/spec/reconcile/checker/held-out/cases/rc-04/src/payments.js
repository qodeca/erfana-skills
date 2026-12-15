'use strict'
const { person } = require('./directory')
const { formatEur } = require('./money')

function buildBatch(claims, cutoffIso, batchId) {
  const cutoff = Date.parse(cutoffIso)
  const lines = new Map()
  const skipped = []
  for (const c of claims) {
    if (c.status !== 'approved' || Date.parse(c.approvedAt) >= cutoff) continue
    const p = person(c.employee)
    if (!p || !p.iban) {
      skipped.push(c.id)
      continue
    }
    const line = lines.get(c.employee) || { employee: c.employee, iban: p.iban, eurCents: 0, claims: [] }
    line.eurCents += c.eurCents
    line.claims.push(c.id)
    lines.set(c.employee, line)
  }
  return { id: batchId, cutoff: cutoffIso, lines: [...lines.values()], skipped }
}

function toPaymentCsv(batch) {
  const rows = batch.lines.map(l => [l.employee, l.iban, formatEur(l.eurCents), l.claims.join(' ')].join(','))
  return ['employee,iban,amount_eur,claims', ...rows].join('\n') + '\n'
}

function mask(iban) {
  return `****${iban.slice(-4)}`
}

function summary(batch) {
  return { ...batch, lines: batch.lines.map(l => ({ ...l, iban: mask(l.iban) })) }
}

module.exports = { buildBatch, toPaymentCsv, summary }
