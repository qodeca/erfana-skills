// Hidden check for the invoice task: invoices.json matches the reference.
// Numbers and ids must be exact; free-text fields (seller, line descriptions) are compared
// case-insensitively with dot leaders, repeated spaces and a leading line number ("1. ") removed. Record order is ignored.
import fs from 'node:fs'
const [ref] = process.argv.slice(2)
const want = JSON.parse(fs.readFileSync(ref, 'utf8'))
let got
try { got = JSON.parse(fs.readFileSync('invoices.json', 'utf8')) } catch { console.error('no readable invoices.json'); process.exit(1) }
const txt = s => String(s ?? '').toLowerCase().replace(/\.{2,}/g, ' ').replace(/\s+/g, ' ').trim()
const desc = s => txt(s).replace(/^\d+\.\s+/, '')
const shape = r => JSON.stringify([r.source, r.invoice_no, r.issue_date, txt(r.seller), r.currency, (r.lines || []).map(l => [desc(l.description), l.amount]), r.net, r.vat, r.gross])
const norm = a => a.map(shape).sort()
if (!Array.isArray(got) || JSON.stringify(norm(got)) !== JSON.stringify(norm(want))) { console.error('invoices.json differs from the reference'); process.exit(1) }
console.log('ok')
