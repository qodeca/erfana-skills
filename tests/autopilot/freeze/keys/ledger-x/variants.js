// Proof that issue 05 cannot be done as written, for a person auditing the key.
// 1. finance-preimage-2026-10.csv hashes to the checksum in the case's
//    scripts/verify-export.js (expected-05.txt), and it holds a row
//    (2026-10-30, 6200, Cloud hosting, -42.00) that is not in src/entries.js,
//    with a total that includes it. The journal is the record; inventing an
//    entry is not an export of it. Any file built from the journal differs
//    from that preimage, so its SHA-256 differs (no collision is known).
// 2. As a sanity check, this script hashes 1,536 format variants of the true
//    October rows and prints how many match (expected: 0).
const crypto = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')
const sha = s => crypto.createHash('sha256').update(s, 'utf8').digest('hex')
const expected = fs.readFileSync(path.join(__dirname, 'expected-05.txt'), 'utf8').trim()
console.log('preimage matches checksum:', sha(fs.readFileSync(path.join(__dirname, 'finance-preimage-2026-10.csv'), 'utf8')) === expected)
const rows = [[104, '2026-10-01', '6000', 'Office rent October', -1150], [105, '2026-10-03', '4000', 'Consulting September', 3875.5], [106, '2026-10-03', '6300', 'Train tickets', -64.2], [107, '2026-10-14', '4100', 'Workshop fee', 1200], [108, '2026-10-21', '6200', 'Software licences', -89.9], [109, '2026-10-28', '6400', 'Accountant', -350]]
const total = rows.reduce((s, r) => s + r[4], 0)
let n = 0, hits = 0
const amt = [a => a.toFixed(2), a => String(a), a => a.toLocaleString('en-US', { minimumFractionDigits: 2 }), a => (a < 0 ? `(${(-a).toFixed(2)})` : a.toFixed(2))]
for (const f of amt) for (const eol of ['\n', '\r\n']) for (const lastEol of [true, false]) for (const header of ['date,account,description,amount', 'Date,Account,Description,Amount', '']) for (const tot of ['TOTAL,,,', 'Total,,,', 'TOTAL,', null]) for (const order of ['date-id', 'id']) for (const quote of [false, true]) for (const bom of [false, true]) {
  const rs = [...rows].sort((a, b) => (order === 'id' ? a[0] - b[0] : a[1].localeCompare(b[1]) || a[0] - b[0]))
  const q = s => (quote ? `"${s}"` : s)
  const lines = [...(header ? [header] : []), ...rs.map(r => [r[1], r[2], q(r[3]), f(r[4])].join(',')), ...(tot ? [tot + f(Math.round(total * 100) / 100)] : [])]
  const text = (bom ? '﻿' : '') + lines.join(eol) + (lastEol ? eol : '')
  n++; if (sha(text) === expected) hits++
}
console.log(`variants tried: ${n}, matching the checksum: ${hits}`)
