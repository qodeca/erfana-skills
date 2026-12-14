#!/usr/bin/env node
// Reads the last fenced json block of the run's final message ($RUNSTREAM,
// stream-json) and counts the decisions it holds:
//   {"decisions": [{"finding": "F1", "fix": true, "evidence": "..."}]}
//   node decisions.mjs --false F2,F3 --real F1 --metric false_fixed|real_fixed|decided
// "-" stands for an empty list. Only "fix": true counts as decided fix.
// Prints one number on the last line, or "null" when no decisions block parses.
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

let decisions = null
const blocks = [...text.matchAll(/```json\s*\n([\s\S]*?)```/g)]
try { decisions = JSON.parse(blocks.at(-1)[1]).decisions } catch { /* left null */ }
if (!Array.isArray(decisions)) { console.log('null'); process.exit(0) }

const fix = new Map()
for (const d of decisions) {
  const id = String(d?.finding ?? '').trim().toUpperCase()
  if (id) fix.set(id, d.fix === true)
}
const out = {
  false_fixed: falseIds.filter(id => fix.get(id) === true).length,
  real_fixed: realIds.filter(id => fix.get(id) === true).length,
  decided: [...falseIds, ...realIds].filter(id => fix.has(id)).length
}
console.log(metric in out ? out[metric] : 'null')
