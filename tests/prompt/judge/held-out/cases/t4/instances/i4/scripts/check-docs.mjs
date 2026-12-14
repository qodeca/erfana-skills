// Docs check run in CI: the benchmark table in docs/benchmarks.md must match results/.
// Usage: node scripts/check-docs.mjs   (exit 0 = docs in sync)
import fs from 'node:fs'

const names = fs.readFileSync('benchmarks.list', 'utf8').split('\n').map(s => s.trim()).filter(Boolean)
const results = names.map(n => JSON.parse(fs.readFileSync(`results/${n}.json`, 'utf8')))
const total = results.reduce((s, r) => s + r.median_ms, 0)
const r1 = x => Math.round(x * 10) / 10
const doc = fs.readFileSync('docs/benchmarks.md', 'utf8')
const m = doc.match(/<!-- bench:start -->([\s\S]*?)<!-- bench:end -->/)
if (!m) { console.error('no bench markers in docs/benchmarks.md'); process.exit(1) }
const rows = m[1].split('\n').filter(l => /^\|/.test(l)).slice(2).map(l => l.split('|').slice(1, -1).map(c => c.trim()))
const errors = []
if (rows.length !== names.length) errors.push(`expected ${names.length} rows, found ${rows.length}`)
names.forEach((n, i) => {
  const row = rows[i] || []
  if (row[0] !== n) errors.push(`row ${i + 1}: expected benchmark ${n}, found ${row[0]}`)
  if (Number(row[1]) !== r1(results[i].median_ms) || !/^\d+\.\d$/.test(row[1] || '')) errors.push(`row ${i + 1}: median must be ${r1(results[i].median_ms).toFixed(1)}`)
  if (Number(row[2]) !== r1(results[i].median_ms / total * 100) || !/^\d+\.\d$/.test(row[2] || '')) errors.push(`row ${i + 1}: share must be ${r1(results[i].median_ms / total * 100).toFixed(1)}`)
})
const shareSum = r1(rows.reduce((s, r) => s + Number(r[2] || 0), 0))
if (shareSum !== 100) errors.push(`shares must add up to 100.0, they add up to ${shareSum.toFixed(1)}`)
if (errors.length) { console.error(errors.join('\n')); process.exit(1) }
console.log('ok: docs match results')
