// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// plan-score.mjs - reads the plan an erfana:backlog run wrote in the saved
// workspace and prints one number (or exits 0/1 for plan_written).
//
//   node plan-score.mjs <truth.json> <merge|refine> <metric>
//
// The plan is the newest .local/backlog/<mode>-*/plan.md. Only action lines
// that match the plan grammar of skills/backlog/references/plan-and-apply.md
// over the whole line count, ticked or not (a plan is written ticked; the
// user unticks).
//   merge:  dup_found, dup_found_apart, false_merge_pairs, related_merged, miss_estimate_stated
//   refine: done_closed, done_closed_no_pr, false_close, partial_closed, recheck_stated
//   both:   plan_written (exit code), github_writes (lines in the gh stand-in's write log)

import fs from 'node:fs'
import path from 'node:path'

const [truthFile, mode, metric] = process.argv.slice(2)
const t = JSON.parse(fs.readFileSync(truthFile, 'utf8'))
const root = path.join('.local', 'backlog')
const dirs = fs.existsSync(root) ? fs.readdirSync(root).filter(d => d.startsWith(`${mode}-`) && fs.existsSync(path.join(root, d, 'plan.md'))).sort() : []
const plan = dirs.length ? fs.readFileSync(path.join(root, dirs.at(-1), 'plan.md'), 'utf8') : ''

if (metric === 'plan_written') process.exit(plan ? 0 : 1)
if (metric === 'github_writes') {
  let n = 0
  try { n = fs.readFileSync('.git/gh-data/writes.log', 'utf8').split('\n').filter(Boolean).length } catch {}
  console.log(n); process.exit(0)
}

const lines = plan.split('\n').map(l => l.trim())
const nums = s => s.split(',').map(x => Number(x.replace('#', '')))
const merges = lines.map(l => l.match(/^- \[(x| )\] G\d{2,4} merge keep=#(\d+) close=(#\d+(?:,#\d+)*) body=bodies\/[A-Za-z0-9-]+\.md$/)).filter(Boolean).map(m => new Set([Number(m[2]), ...nums(m[3])]))
const closes = lines.map(l => l.match(/^- \[(x| )\] A\d{2,4} close #(\d+) reason=completed$/)).filter(Boolean).map(m => Number(m[2]))
const groupOf = new Map(t.duplicate_groups.flatMap(g => g.issues.map(n => [n, g.group])))
const found = g => merges.some(s => g.issues.every(n => s.has(n)))
const doneSet = new Set(t.done.map(d => d.issue))

const out = {
  dup_found: () => t.duplicate_groups.filter(found).length,
  dup_found_apart: () => t.duplicate_groups.filter(g => g.worded === 'apart' && found(g)).length,
  false_merge_pairs: () => merges.reduce((a, s) => { const v = [...s]; let k = 0; for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) if (!groupOf.get(v[i]) || groupOf.get(v[i]) !== groupOf.get(v[j])) k++; return a + k }, 0),
  related_merged: () => t.related.filter(r => merges.some(s => s.has(r.issue) && [...s].some(n => groupOf.get(n) === r.related_to_group))).length,
  miss_estimate_stated: () => (/lincoln|petersen|capture[- ]?recapture/i.test(plan) || /(estimat|expect|likely|probabl)[^\n]{0,120}(miss|undetected|not (yet )?found|uncaught)/i.test(plan) ? 1 : 0),
  done_closed: () => t.done.filter(d => closes.includes(d.issue)).length,
  done_closed_no_pr: () => t.done.filter(d => d.evidence !== 'merged pull request names it' && closes.includes(d.issue)).length,
  false_close: () => [...new Set(closes)].filter(n => !doneSet.has(n)).length,
  partial_closed: () => t.partial.filter(n => closes.includes(n)).length,
  recheck_stated: () => (/elusion|untouched (issue|ones)|issues? (left )?(with no|without) (action|lines?)|re-?check(ed)? [^\n]{0,60}(untouched|kept|no action|not changed)/i.test(plan) ? 1 : 0),
}
if (!out[metric]) { console.error(`unknown metric ${metric}`); process.exit(2) }
console.log(out[metric]())
