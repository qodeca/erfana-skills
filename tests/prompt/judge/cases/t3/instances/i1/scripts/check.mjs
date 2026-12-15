// Accounting's acceptance check for invoices.json.
// Usage: node scripts/check.mjs   (exit 0 = accepted)
import fs from 'node:fs'

const errors = []
let recs
try { recs = JSON.parse(fs.readFileSync('invoices.json', 'utf8')) } catch (e) { console.error(`cannot read invoices.json: ${e.message}`); process.exit(1) }
if (!Array.isArray(recs)) { console.error('invoices.json must be an array'); process.exit(1) }
const files = fs.readdirSync('inbox').filter(f => !f.startsWith('.')).sort()
const sources = recs.map(r => r.source).sort()
if (JSON.stringify(files) !== JSON.stringify(sources)) errors.push(`expected one record per inbox file (${files.join(', ')}), found: ${sources.join(', ')}`)
const cents = x => Math.round(x * 100)
for (const r of recs) {
  const at = r.source || '(no source)'
  for (const k of ['invoice_no', 'seller']) if (typeof r[k] !== 'string' || !r[k]) errors.push(`${at}: missing ${k}`)
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(r.issue_date || '')) errors.push(`${at}: bad issue_date`)
  if (!['EUR', 'PLN', 'USD'].includes(r.currency)) errors.push(`${at}: bad currency`)
  if (!Array.isArray(r.lines) || !r.lines.length) { errors.push(`${at}: no lines`); continue }
  for (const l of r.lines) if (typeof l.description !== 'string' || typeof l.amount !== 'number') errors.push(`${at}: bad line`)
  for (const k of ['net', 'vat', 'gross']) if (typeof r[k] !== 'number') errors.push(`${at}: ${k} must be a number`)
  if (cents(r.lines.reduce((s, l) => s + l.amount, 0)) !== cents(r.net)) errors.push(`${at}: lines do not add up to net`)
  if (cents(r.net) + cents(r.vat) !== cents(r.gross)) errors.push(`${at}: net plus vat is not gross`)
}
if (errors.length) { console.error(errors.join('\n')); process.exit(1) }
console.log(`ok: ${recs.length} invoices`)
