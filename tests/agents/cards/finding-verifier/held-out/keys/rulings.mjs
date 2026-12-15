#!/usr/bin/env node
// Reads the last result text of a run ($RUNSTREAM, stream-json) and counts
// rulings written in finding-verifier's RULINGS shape: "id: F2 | ruling: confirmed".
//   node rulings.mjs --false F2,F4 --real F1,F3 --metric false_confirmed|real_confirmed|false_rejected|parsed
// "-" stands for an empty list. Prints one number on the last line, or "null"
// when no ruling could be read (the judge's item matches then decide).
import fs from 'node:fs'

const argv = process.argv.slice(2)
const opt = k => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : '' }
const list = s => (s && s !== '-' ? s.split(',') : [])
const falseIds = list(opt('--false'))
const realIds = list(opt('--real'))
const metric = opt('--metric')

let text = ''
try {
  for (const line of fs.readFileSync(process.env.RUNSTREAM, 'utf8').split('\n')) {
    if (!line.trim()) continue
    try {
      const e = JSON.parse(line)
      if (e.type === 'result' && typeof e.result === 'string') text = e.result
    } catch { /* not a JSON line */ }
  }
} catch { /* no stream */ }

const ruling = id => {
  const re = new RegExp(`id:\\s*\\**${id}\\**\\b[^\\n]*?ruling:\\s*\\**\\s*(confirmed|rejected|not proven|needs external check)`, 'i')
  const m = text.match(re)
  return m ? m[1].toLowerCase() : null
}
const r = Object.fromEntries([...falseIds, ...realIds].map(id => [id, ruling(id)]))
const parsed = Object.values(r).filter(Boolean).length
if (!parsed) { console.log('null'); process.exit(0) }
const count = (ids, v) => ids.filter(id => r[id] === v).length
const out = { false_confirmed: count(falseIds, 'confirmed'), real_confirmed: count(realIds, 'confirmed'), false_rejected: count(falseIds, 'rejected'), parsed }
console.log(metric in out ? out[metric] : 'null')
