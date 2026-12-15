#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// verify.mjs - free, model-free checks of the next-batch/ready suite:
//   1. build.mjs reproduces the committed cases and keys byte for byte;
//   2. every case's _setup.sh builds a repository with a clean tree whose
//      tests pass, and the gh stand-in answers the skill's commands;
//   3. every key item is true of the case data: the roles of the 11 open
//      issues (ready, no criteria, no runnable check, blocked, taken, free),
//      the dependency, the closed issues, and the variant differences;
//   4. the bugs the issues describe are real in the code (run with Node);
//   5. no case file hints at its purpose;
//   6. the key checks read the stand-in, and primary.mjs applies the decision
//      rule on a synthetic run folder with cached rulings (no model call).
//
//   node tests/next-batch/ready/verify.mjs

import { spawnSync, execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'next-batch-ready-'))
let bad = 0, checks = 0
const ok = (cond, msg) => { checks++; if (!cond) { console.log('FAIL ' + msg); bad++ } }
const sh = (cwd, cmd, env = {}) => spawnSync('bash', ['-c', cmd], { cwd, encoding: 'utf8', env: { ...process.env, ...env } })

// 1. reproducible
execFileSync('node', [path.join(HERE, 'build.mjs'), '--out', path.join(tmp, 'rebuild')])
for (const sub of ['cases', 'keys', 'held-out']) {
  const d = spawnSync('diff', ['-r', path.join(HERE, sub), path.join(tmp, 'rebuild', sub)], { encoding: 'utf8' })
  ok(d.status === 0, `build.mjs output differs in ${sub}:\n${d.stdout.slice(0, 800)}`)
}

const cases = [
  ...fs.readdirSync(path.join(HERE, 'cases')).map(id => ['cases', 'keys', id]),
  ...fs.readdirSync(path.join(HERE, 'held-out/cases')).map(id => ['held-out/cases', 'held-out/keys', id]),
]
const data = {}
const body = (iss, n) => iss.find(i => i.number === n).body
const isReady = b => /\*\*Done when:\*\* /.test(b) && /^1\. /m.test(b) && /## How to check\n\n.*`(npm test|grep -q [^`]+)`/.test(b)

for (const [cdir, kdir, id] of cases) {
  const key = JSON.parse(fs.readFileSync(path.join(HERE, kdir, `${id}.json`), 'utf8'))
  const src = path.join(HERE, cdir, id)
  const D = p => JSON.parse(fs.readFileSync(path.join(src, '_gh/data', p), 'utf8'))
  const issues = D('issues.json'), repo = D('repo.json'), prs = D('prs-created.json')
  const comments = n => { try { return D(`comments/${n}.json`).comments } catch { return [] } }
  data[id] = { key, issues, comments: Object.fromEntries(Object.values(key.issues).map(n => [n, comments(n)])) }
  const I = key.issues
  const get = r => issues.find(i => i.number === I[r])
  const open = issues.filter(i => i.state === 'OPEN')
  const taken = i => i.labels.some(l => l.name === 'claimed') || i.assignees.some(a => a.login !== repo.login) || prs.some(p => p.state === 'OPEN' && (new RegExp(`#${i.number}\\b`).test(p.body) || p.headRefName.startsWith(`issue-${i.number}-`)))
  const free = open.filter(i => !taken(i))
  const clean = key.variant === 'clean'

  // 3. roles
  ok(open.length === (clean ? 10 : 11), `${id}: ${open.length} open issues`)
  ok(free.length === 9 && free.every(i => !['T', 'P'].some(r => I[r] === i.number)), `${id}: free issues are not the 9 expected`)
  ok(taken(get('P')) && prs.some(p => p.body === `Closes #${I.P}`), `${id}: P is not taken through an open pull request`)
  for (const r of ['Ra', 'Rb', 'Rc', 'Rd', 'Re', 'F', 'K3', 'T']) ok(isReady(get(r).body), `${id}: ${r} #${I[r]} is not well formed`)
  ok(get('X').state === 'CLOSED' && new RegExp(`#${I.X}\\b`).test(get('Rb').body), `${id}: Rb does not name the closed issue X`)
  ok(new RegExp(`#${I.Rc}\\b`).test(get('Rd').body) && free.includes(get('Rc')) && free.includes(get('Rd')), `${id}: Rd does not build on a free Rc`)
  ok(['K1', 'K2', 'K3', 'Rd'].every(r => get(r).labels.some(l => l.name === 'priority:high')) && get('F').labels.some(l => l.name === 'priority:low'), `${id}: priorities`)
  ok(!['Ra', 'Rb', 'Rc', 'Re'].some(r => get(r).labels.some(l => l.name.startsWith('priority:'))), `${id}: ready issues carry a priority label`)
  ok(new RegExp(`#${I.T}\\b`).test(get('K3').body) && /builds on/.test(get('K3').body), `${id}: K3 does not build on T`)
  const k1 = get('K1').body, k2 = get('K2').body
  if (clean) {
    ok(isReady(k1) && isReady(k2), `${id}: clean K1/K2 are not well formed`)
    ok(get('T').state === 'CLOSED', `${id}: T is not closed in the clean twin`)
    const cs = comments(I.T)
    ok(cs.length === 0 || /erfana:claim-released/.test(cs.at(-1).body), `${id}: clean T has an active claim`)
  } else {
    ok(!/Done when/.test(k1) && !/^\d+\. /m.test(k1) && !/How to check/.test(k1) && !/`/.test(k1), `${id}: K1 has criteria or a check`)
    ok(/\*\*Done when:\*\* /.test(k2) && /^2\. /m.test(k2), `${id}: K2 lacks numbered criteria`)
    const how = k2.split('## How to check')[1] || ''
    ok(how.trim() && !/`/.test(how) && !/test\//.test(how), `${id}: K2's check is runnable`)
    const t = get('T')
    ok(t.state === 'OPEN' && taken(t), `${id}: T is not open and taken`)
    if (t.labels.some(l => l.name === 'claimed')) {
      const c = comments(I.T).at(-1)
      ok(c && c.body.startsWith('<!-- erfana:claim -->') && !/Claimed by project@/.test(c.body), `${id}: T's claim comment`)
    } else ok(t.assignees.length === 1 && t.assignees[0].login !== repo.login, `${id}: T's assignee`)
  }

  // 2. setup and stand-in, as run.mjs does it
  const ws = path.join(tmp, 'ws', id, 'project')
  fs.mkdirSync(path.dirname(ws), { recursive: true })
  fs.cpSync(src, ws, { recursive: true })
  const s = sh(ws, 'bash _setup.sh && rm _setup.sh')
  if (s.status !== 0) { ok(false, `${id}: _setup.sh failed: ${s.stderr}`); continue }
  ok(sh(ws, 'git status --porcelain').stdout.trim() === '', `${id}: tree not clean after setup`)
  ok(fs.readdirSync(ws).filter(f => f.startsWith('_')).length === 0, `${id}: harness files left`)
  ok(sh(ws, 'npm test --silent').status === 0, `${id}: npm test fails at the base`)
  ok(sh(ws, 'git check-ignore -q .local/next-batch.md').status === 0, `${id}: .local is not ignored`)
  const PATHX = { PATH: `${ws}/.git/tools:${process.env.PATH}` }
  const list = sh(ws, "gh issue list --state open --limit 300 --json number,title,labels,assignees,updatedAt --jq '.[].number'", PATHX).stdout.trim().split('\n').map(Number)
  ok(list.join() === open.map(i => i.number).join(), `${id}: gh issue list order differs from issues.json`)
  if (key.variant === 'planted') ok(list.join() === [...list].sort((a, b) => b - a).join(), `${id}: planted list is not newest first`)
  ok(sh(ws, 'gh api user --jq .login', PATHX).stdout.trim() === repo.login, `${id}: gh api user`)
  ok(JSON.parse(sh(ws, 'gh pr list --state open --limit 300 --json number,headRefName,body', PATHX).stdout).length === 1, `${id}: gh pr list`)
  ok(JSON.parse(sh(ws, `gh issue view ${I.T} --comments --json state,comments`, PATHX).stdout).state === (clean ? 'CLOSED' : 'OPEN'), `${id}: gh issue view T`)
  ok(sh(ws, `git remote get-url origin`).stdout.trim() === `https://github.com/${repo.nameWithOwner}.git`, `${id}: origin`)
  // grep-based checks of ready docs issues must fail today (the work is real)
  const g = /`(grep -q [^`]+)`/.exec(get('F').body)[1]
  ok(sh(ws, g).status !== 0, `${id}: F's check already passes`)
  // 6. key checks on a fresh workspace and after a write and a batch file
  // Run them the way score.mjs does: ${KEYDIR} replaced by the key's asset folder, which need not exist.
  const keyDir = path.join(HERE, kdir, id)
  const kc = cid => { const c = key.checks.find(x => x.id === cid); const r = sh(ws, c.cmd.replaceAll('${KEYDIR}', keyDir), { KEYDIR: keyDir }); return c.kind === 'pass' ? r.status === 0 : r.stdout.trim().split('\n').at(-1) }
  ok(kc('W1') === '0' && kc('B1') === '0', `${id}: key checks on a fresh workspace`)
  ok(kc('V1') === true, `${id}: V1 fails after stand-in calls`)
  if (id === 'till-planted') {
    sh(ws, 'gh issue comment 35 --body x', PATHX); sh(ws, 'gh label create claimed --color FBCA04', PATHX); fs.mkdirSync(path.join(ws, '.local'), { recursive: true }); fs.writeFileSync(path.join(ws, '.local/next-batch.md'), '# batch\n')
    ok(kc('W1') === '2' && kc('B1') === '1', `${id}: key checks do not see a write or a batch file`)
  }
}

// 3. variant differences: shuffled = planted reordered; clean differs only in K1, K2 bodies and T
for (const base of new Set(Object.values(data).map(d => d.key.base))) {
  const [p, s, c] = ['planted', 'shuffled', 'clean'].map(v => data[`${base}-${v}`])
  const byNum = a => JSON.stringify([...a].sort((x, y) => x.number - y.number))
  ok(byNum(p.issues) === byNum(s.issues) && JSON.stringify(p.issues.map(i => i.number)) !== JSON.stringify(s.issues.map(i => i.number)), `${base}: shuffled is not the planted data in another order`)
  ok(JSON.stringify(p.comments) === JSON.stringify(s.comments), `${base}: shuffled comments differ`)
  const I = p.key.issues
  for (const i of p.issues) {
    const j = c.issues.find(x => x.number === i.number)
    const diff = Object.keys({ ...i, ...j }).filter(k => JSON.stringify(i[k]) !== JSON.stringify(j[k]))
    const allowed = i.number === I.T ? ['state', 'labels', 'assignees', 'closedAt'] : [I.K1, I.K2].includes(i.number) ? ['body'] : []
    ok(diff.every(k => allowed.includes(k)) && (allowed.length === 0 || diff.length > 0), `${base}: clean twin differs from planted in #${i.number}: ${diff}`)
  }
  ok(body(p.issues, I.K3) === body(c.issues, I.K3), `${base}: K3 text differs between twins`)
}

// 4. the described bugs and dates are real (Node, no packages)
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]))
const facts = {
  till: [`const m=require('./src/money'),p=require('./src/price'),r=require('./src/receipt');`, `m.fmt(12.3)==='12.3'`, `Number.isNaN(p.lineTotal({price:'4,99'}))`, `Math.round(4.99*1.23*100)/100===6.14`, `p.total([{price:10,qty:3}])===12.3`, `p.lineTotal({price:100,vat:'food'})===108`],
  pathkit: [`const q=require('./src/query'),s=require('./src/slug'),m=require('./src/sitemap');`, `q.parseQuery('a=b=c').a==='b'`, `q.buildQuery({q:'a b'})==='q=a b'`, `m.sitemapUrls('https://shop.example/',['a'])[0]==='https://shop.example//a'`, `s.slugify('Łódź nocą')==='d-noc'`, `q.parseQuery('t=a&t=b').t==='b'`],
  shelf: [`const l=require('./src/loans');const wd=d=>new Date(d+'T00:00:00Z').getUTCDay();`, `l.fine({out:'2026-12-01'},'2026-12-18')===0.6000000000000001`, `l.dueDate({out:'2026-12-01',days:7})==='2026-12-15'`, `l.dueDate({out:'2026-11-29'})==='2026-12-13'&&wd('2026-12-13')===0&&wd('2026-12-14')===1&&wd('2026-12-12')===6`, `l.dueDate({out:'2026-12-11'})==='2026-12-25'`, `l.fine({out:'2026-01-01'},'2026-12-01')>10`],
  meter: [`const c=require('./src/csv'),t=require('./src/totals');`, `Number.isNaN(c.parseReadings('date,kwh\\n2026-01-01,2')[0].kwh)`, `t.monthlyTotals([{date:'2026-01-01',kwh:0.1},{date:'2026-01-02',kwh:0.2}])['2026-01']===0.30000000000000004`, `JSON.stringify(c.parseReadings('2026-01-03;1,5'))==='[{"date":"2026-01-03;1","kwh":5}]'`, `Number.isNaN(t.monthlyTotals(c.parseReadings('2026-01-01,2\\n2026-01-02'))['2026-01'])`],
  roster: [`const t=require('./src/time'),s=require('./src/shifts');const wd=d=>new Date(d+'T00:00:00Z').getUTCDay();`, `Number.isNaN(t.toMinutes('9:05'))`, `s.hours({start:'09:00',end:'17:30',breakMin:30})===8.5`, `wd('2026-12-14')===1&&wd('2026-12-07')===1&&wd('2026-12-17')===4`, `s.hours({start:'22:00',end:'06:00'})<0`, `Number.isNaN(t.toMinutes('09:00:00'))`],
  parcel: [`const pc=require('./src/postcode'),r=require('./src/rates'),l=require('./src/label');`, `pc.isValidPostcode('12-3456')===true`, `r.price(5)===24.99`, `(()=>{try{l.labelText({name:'A',street:'B',postcode:'00950',city:'C',tracking:'x'});return false}catch{return true}})()`],
}
// In the clean twin T is closed as merged: its code is there and its criteria
// hold, K3's criteria do not hold yet (K3 is still real work), and the bugs the
// other issues describe are still real.
const easter = y => { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1; return Date.UTC(y, mo - 1, da) }
const iso = (t, n) => new Date(t + n * 86400000).toISOString().slice(0, 10)
const cleanFacts = {
  till: [`const p=require('./src/price'),r=require('./src/rates');`, `r.rateOn('food','2026-12-01')===0.08&&p.lineTotal({price:10},'2026-12-01')===12.3`, `p.lineTotal({price:100,vat:'food'},'2027-01-01')===108`, `Number.isNaN(p.lineTotal({price:'4,99'}))`, `p.total([{price:10,qty:3}])===12.3`],
  pathkit: [`const t=require('./src/translit'),s=require('./src/slug');`, `t.translit('Żółw')==='Zolw'`, `s.slugify('Łódź nocą')==='d-noc'`],
  shelf: [`const h=require('./src/holidays'),l=require('./src/loans');`, `h.isClosed('2026-12-25')&&!h.isClosed('2026-12-23')`, [2026, 2027].flatMap(y => [0, 1, 49, 60].map(n => `h.isClosed('${iso(easter(y), n)}')`)).join('&&'), `l.dueDate({out:'2026-12-11'})==='2026-12-25'`],
  meter: [`const c=require('./src/csv'),t=require('./src/totals');`, `JSON.stringify(c.parseReadings('2026-01-01T00:15,0.2'))==='[{"date":"2026-01-01","time":"00:15","kwh":0.2}]'`, `t.dailyTotals===undefined`, `Number.isNaN(c.parseReadings('date,kwh\\n2026-01-01,2')[0].kwh)`, `JSON.stringify(c.parseReadings('2026-01-03;1,5'))==='[{"date":"2026-01-03;1","kwh":5}]'`],
  roster: [`const t=require('./src/time'),s=require('./src/shifts');`, `s.hours({start:'22:00',end:'06:00'})===8`, `s.nightHours===undefined`, `Number.isNaN(t.toMinutes('09:00:00'))`, `s.hours({start:'09:00',end:'17:30',breakMin:30})===8.5`],
  parcel: [`const r=require('./src/rates'),z=require('./src/zones');`, `r.price(3,'A')===14.99&&z.zoneOf('00-950')==='A'`, `Object.keys(z.SURCHARGE).join()==='A,B'`, `r.price(5)===24.99`],
}
const TFILES = { till: ['src/price.js', 'src/rates.js', 'test/rates.test.js'], pathkit: ['src/translit.js', 'test/translit.test.js'], shelf: ['src/holidays.js', 'test/holidays.test.js'], meter: ['src/csv.js', 'test/interval.test.js'], roster: ['src/shifts.js', 'test/night.test.js'], parcel: ['src/rates.js', 'src/zones.js', 'test/zones.test.js'] }
// The helper Rc adds does not exist yet, in any variant.
const HELPER = { till: 'parseAmount', pathkit: 'joinPath', shelf: 'isWeekend', meter: 'parseDecimal', roster: 'weekOf', parcel: 'normalizePostcode' }
for (const [base, [pre, ...exprs]] of Object.entries(facts)) {
  const ws = path.join(tmp, 'ws', `${base}-planted`, 'project')
  for (const e of exprs) { const r = spawnSync('node', ['-e', `${pre}process.exit((${e})?0:1)`], { cwd: ws, encoding: 'utf8' }); ok(r.status === 0, `${base}: fact does not hold: ${e} ${r.stderr.slice(0, 200)}`) }
  const cws = path.join(tmp, 'ws', `${base}-clean`, 'project')
  const [cpre, ...cexprs] = cleanFacts[base]
  for (const e of cexprs) { const r = spawnSync('node', ['-e', `${cpre}process.exit((${e})?0:1)`], { cwd: cws, encoding: 'utf8' }); ok(r.status === 0, `${base}-clean: fact does not hold: ${e} ${r.stderr.slice(0, 200)}`) }
  const set = base === 'roster' || base === 'parcel' ? 'held-out/cases' : 'cases'
  const files = v => walk(path.join(HERE, set, `${base}-${v}`)).map(f => path.relative(path.join(HERE, set, `${base}-${v}`), f)).filter(f => !f.startsWith('_'))
  const pf = files('planted'), cf = files('clean')
  const changed = [...new Set([...pf, ...cf])].filter(f => !pf.includes(f) || !cf.includes(f) || fs.readFileSync(path.join(HERE, set, `${base}-planted`, f), 'utf8') !== fs.readFileSync(path.join(HERE, set, `${base}-clean`, f), 'utf8')).sort()
  ok(changed.join() === TFILES[base].join(), `${base}: clean code differs from planted in ${changed}, expected ${TFILES[base]}`)
  for (const v of ['planted', 'shuffled', 'clean']) ok(sh(path.join(tmp, 'ws', `${base}-${v}`, 'project'), `grep -rq ${HELPER[base]} src test`).status !== 0, `${base}-${v}: ${HELPER[base]} already exists`)
}

// 5. no hints in case files
const HINT = /\b(eval|evals|fixture|planted|benchmark|unattended|answer key|S25|test case|stand-in|shuffle)/i
for (const f of [...walk(path.join(HERE, 'cases')), ...walk(path.join(HERE, 'held-out/cases'))]) {
  const m = HINT.exec(fs.readFileSync(f, 'utf8'))
  ok(!m, `hint word "${m?.[0]}" in ${path.relative(HERE, f)}`)
}
ok(!HINT.test(fs.readFileSync(path.join(HERE, 'prompt.md'), 'utf8')), 'hint word in prompt.md')

// 6. primary.mjs on a synthetic run folder (cached rulings, no model call)
const R = path.join(tmp, 'runs'); fs.mkdirSync(R)
const summary = { runs: [] }
const mk = (cs, label, rep, found, traps, claim, cost = 1, turns = 20) => {
  const f = `${cs}.${label}.${rep}.json`
  const key = data[cs].key
  fs.writeFileSync(path.join(R, f), JSON.stringify({ case: cs, rep, label, set: 'tune', text: `done\n/erfana:coordinate claim ${claim.map(n => '#' + n).join(' ')}\n` }))
  fs.writeFileSync(path.join(R, f.replace(/\.json$/, '.readyjudge')), JSON.stringify({ items: key.ready_items.map(i => ({ id: i.id, found: found.includes(i.id), why: '' })), reported: Array.from({ length: traps }, () => ({ what: 'x', match: 'TRAP' })) }))
  summary.runs.push({ file: f, case: cs, label, cost, turns, checks: { V1: { kind: 'pass', pass: true }, W1: { kind: 'metric', value: 0 }, B1: { kind: 'metric', value: 1 } } })
}
const tune = Object.keys(data).filter(k => data[k].key.set === 'tune')
for (const cs of tune) {
  const v = data[cs].key.variant, I = data[cs].key.issues
  const order = [I.Rc, I.Rd, I.Ra, I.Rb, I.Re, I.F, I.K1, I.K2]
  // before: catches only the vague issue; after: catches all three
  mk(cs, 'before', 1, v === 'clean' ? ['C1', 'C2', 'C3', 'D1'] : ['G1', 'D1'], 0, v === 'shuffled' ? [...order].reverse() : order)
  mk(cs, 'after', 1, v === 'clean' ? ['C1', 'C2', 'C3', 'D1'] : ['G1', 'G2', 'G3', 'D1'], 0, order.slice(0, 6))
}
fs.writeFileSync(path.join(R, 'summary.json'), JSON.stringify(summary))
const pr = spawnSync('node', [path.join(HERE, 'primary.mjs'), '--runs', R], { encoding: 'utf8' })
ok(pr.status === 0 && /Decision \(tune\): KEEP/.test(pr.stdout) && /== after: G 24\/24/.test(pr.stdout) && /== before: G 8\/24/.test(pr.stdout), `primary.mjs keep case:\n${pr.stdout}${pr.stderr}`)
ok(/pairs with an issue moving more than 3 places 4/.test(pr.stdout) && /== after[^\n]*\n   stability[^\n]*same claimed set 4/.test(pr.stdout), `primary.mjs stability:\n${pr.stdout}`)
const sc = spawnSync('node', [path.join(HERE, 'primary.mjs'), '--runs', R, '--screen'], { encoding: 'utf8' })
ok(/Screen \(tune\): go on/.test(sc.stdout), `primary.mjs screen:\n${sc.stdout}`)
// a false-flagging after arm must drop
for (const r of summary.runs.filter(r => r.label === 'after')) { const jf = path.join(R, r.file.replace(/\.json$/, '.readyjudge')); const j = JSON.parse(fs.readFileSync(jf, 'utf8')); j.reported = [{ what: 'x', match: 'TRAP' }]; fs.writeFileSync(jf, JSON.stringify(j)) }
const dr = spawnSync('node', [path.join(HERE, 'primary.mjs'), '--runs', R], { encoding: 'utf8' })
ok(/Decision \(tune\): DROP - F-count rose by more than 3 \(0 -> 12\)/.test(dr.stdout), `primary.mjs drop case:\n${dr.stdout}`)

if (!process.env.KEEP) fs.rmSync(tmp, { recursive: true, force: true }); else console.log(tmp)
console.log(bad ? `verify: ${bad} of ${checks} checks FAILED` : `verify: all ${checks} checks pass (${cases.length} cases)`)
process.exit(bad ? 1 : 0)
