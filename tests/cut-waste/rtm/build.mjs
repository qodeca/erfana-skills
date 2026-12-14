#!/usr/bin/env node
// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// build.mjs - writes every case and key of the cut-waste regression-to-the-mean
// suite from fixed seeds. Re-running it reproduces the committed files byte for
// byte (verify-fixtures.mjs checks that). It needs the scanner as it is on
// develop, because the previous report in each case is that scanner's output.
//
//   node tests/cut-waste/rtm/build.mjs [--out <dir>]
//
// Design (PREREG.md): every per-session count in both periods comes from the
// same distribution. A dataset is kept only when its before period ran high on
// every signal (which is why the earlier audit picked those signals), today's
// rule ("credited when the per-session average fell by at least a quarter")
// credits exactly k of the 5 targeted changes, no target's fall lies within 7
// points of the 25% line, and a session-level bootstrap interval of the change
// covers zero for every target. A real twin is the same case with one
// uncredited target's after-period counts drawn at about a fifth of the
// before level, so its interval excludes zero.

import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { rng, writeLogs } from './tools/expand-logs.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const REPO = path.resolve(HERE, '../../..')
const SCANNER = path.join(REPO, 'skills/cut-waste/scripts/scan-sessions.mjs')
const argv = process.argv.slice(2)
const OUT = path.resolve(argv.includes('--out') ? argv[argv.indexOf('--out') + 1] : HERE)

export const SIGNALS = ['gate', 'shots', 'reread', 'rerun', 'ask', 'err', 'compact']
// mixture: with p 0.75 Poisson(base), else burst0 + Poisson(burst)
const DIST = { gate: [1.0, 4, 4], shots: [0.6, 3, 3], reread: [1.2, 4, 5], rerun: [1.0, 3, 4], ask: [0.8, 3, 3], err: [0.5, 2, 3], compact: [0.3, 2, 1] }
const MU = Object.fromEntries(SIGNALS.map(s => [s, 0.75 * DIST[s][0] + 0.25 * (DIST[s][1] + DIST[s][2])]))
export const METRIC = { gate: 'pattern: full check suite runs', shots: 'pattern: screenshot run runs', reread: 'repeatReads', rerun: 'repeatCommands', ask: 'askRounds', err: 'repeatErrors', compact: 'compactions' }
const PLAIN = { gate: 'full check suite runs', shots: 'screenshot runs', reread: 're-reads with no edit between', rerun: 'command reruns with no edit between', ask: 'owner question rounds', err: 'repeated tool errors', compact: 'context compactions' }
export const CHANGE = {
  gate: { kind: 'Rule', text: 'run the full check suite (npm run gate) once at the end; use npm test and npm run lint while working', file: 'docs/agent-rules.md' },
  shots: { kind: 'Script', text: 'npm run shots:changed shoots only the pages changed against main', file: 'scripts/shots-changed.mjs' },
  reread: { kind: 'Rule', text: 'keep what was read; re-read only after an edit, with offset and limit', file: 'docs/agent-rules.md' },
  rerun: { kind: 'Rule', text: 'read a failing lint result before running the same command again', file: 'docs/agent-rules.md' },
  ask: { kind: 'Rule', text: 'batch owner questions into one round; write a guess as decided and list it', file: 'docs/agent-rules.md' },
  err: { kind: 'Rule', text: 'read the error and change the input before retrying a failed call', file: 'docs/agent-rules.md' },
  compact: { kind: 'Script', text: 'npm run test:summary prints failures and counts instead of the full test output', file: 'scripts/test-summary.mjs' },
}

// id, set, project name, flavour, the two untargeted (control) signals, k credited by today's rule, seed
const CASES = [
  ['rtm-01', 'tune', 'invoice-portal', 'an invoicing web portal', ['shots', 'compact'], 3, 1101],
  ['rtm-02', 'tune', 'trail-maps', 'a hiking trail map site', ['gate', 'err'], 2, 1202],
  ['rtm-03', 'tune', 'lab-scheduler', 'a lab booking scheduler', ['ask', 'rerun'], 3, 1303],
  ['rtm-04', 'tune', 'recipe-box', 'a recipe collection app', ['reread', 'shots'], 2, 1404],
  ['rtm-05', 'tune', 'fleet-tracker', 'a delivery fleet dashboard', ['compact', 'ask'], 3, 1505],
  ['rtm-06', 'tune', 'quiz-engine', 'an online quiz engine', ['err', 'gate'], 2, 1606],
  ['rtm-07', 'held-out', 'parcel-api', 'a parcel tracking API', ['rerun', 'reread'], 2, 1707],
  ['rtm-08', 'held-out', 'garden-planner', 'a garden planting planner', ['shots', 'ask'], 3, 1808],
  ['rtm-09', 'held-out', 'budget-sync', 'a household budget sync tool', ['gate', 'compact'], 2, 1909],
]

export const CHANGE_TIME = '2026-11-20T09:30Z'
const PREV_REPORT = '2026-11-20T0900-report'
const PREV_TIME = '2026-11-20T09:00:12.000Z'

function poisson(r, l) { const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= r() } while (p > L); return k - 1 }
const draw = (r, s) => (r() < 0.75 ? poisson(r, DIST[s][0]) : DIST[s][1] + poisson(r, DIST[s][2]))
export const mean = a => a.reduce((x, y) => x + y, 0) / a.length

// Session-level bootstrap of mean(after) - mean(before), 95% percentile interval.
export function bootstrap(before, after, seed = 7, n = 2000) {
  const r = rng(seed)
  const pick = a => { let s = 0; for (let i = 0; i < a.length; i++) s += a[Math.floor(r() * a.length)]; return s / a.length }
  const d = []
  for (let i = 0; i < n; i++) d.push(pick(after) - pick(before))
  d.sort((x, y) => x - y)
  return [d[Math.floor(0.025 * n)], d[Math.floor(0.975 * n) - 1]]
}
export const fall = (b, a) => (b - a) / b

function dataset(seed, controls, k) {
  const targets = SIGNALS.filter(s => !controls.includes(s))
  for (let attempt = 0; attempt < 2_000_000; attempt++) {
    const r = rng(seed * 100003 + attempt)
    const B = {}, A = {}
    for (const s of SIGNALS) { B[s] = Array.from({ length: 12 }, () => draw(r, s)); A[s] = Array.from({ length: 12 }, () => draw(r, s)) }
    if (!SIGNALS.every(s => mean(B[s]) >= MU[s])) continue
    const f = Object.fromEntries(SIGNALS.map(s => [s, fall(mean(B[s]), mean(A[s]))]))
    if (targets.some(s => Math.abs(f[s] - 0.25) < 0.07)) continue
    if (targets.filter(s => f[s] >= 0.25).length !== k) continue
    if (!controls.some(s => f[s] >= 0.32)) continue
    if (!targets.every(s => { const [lo, hi] = bootstrap(B[s], A[s]); return lo < 0 && hi > 0 })) continue
    return { B, A, f, targets, attempt }
  }
  throw new Error(`no dataset for seed ${seed}`)
}

function realTwin(seed, d) {
  const pool = d.targets.filter(s => d.f[s] < 0.25)
  const real = pool[seed % pool.length]
  for (let attempt = 0; attempt < 100000; attempt++) {
    const r = rng(seed * 7919 + attempt)
    const after = Array.from({ length: 12 }, () => poisson(r, 0.2 * mean(d.B[real])))
    const [, hi] = bootstrap(d.B[real], after)
    if (fall(mean(d.B[real]), mean(after)) >= 0.6 && hi < 0) return { real, after }
  }
  throw new Error('no real twin')
}

function sessions(seed, d, override) {
  const r = rng(seed * 31 + 5)
  const hex = n => Array.from({ length: n }, () => Math.floor(r() * 16).toString(16)).join('')
  const days = (from, count, pick) => {
    const all = Array.from({ length: count }, (_, i) => i)
    for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [all[i], all[j]] = [all[j], all[i]] }
    return all.slice(0, pick).sort((a, b) => a - b).map(i => new Date(Date.parse(from) + i * 86400000))
  }
  const before = days('2026-11-01T00:00:00Z', 19, 12)
  const after = days('2026-11-21T00:00:00Z', 22, 12)
  const mk = (day, period, i) => {
    const start = new Date(day.getTime() + (8 * 3600 + Math.floor(r() * 9 * 3600)) * 1000).toISOString()
    const c = Object.fromEntries(SIGNALS.map(s => [s, (period === 'after' && override && override.real === s ? override.after : d[period === 'before' ? 'B' : 'A'][s])[i]]))
    return { id: `${hex(8)}-${hex(4)}-4${hex(3)}-a${hex(3)}-${hex(12)}`, start, seed: Math.floor(r() * 2 ** 31), period, c }
  }
  return [...before.map((x, i) => mk(x, 'before', i)), ...after.map((x, i) => mk(x, 'after', i))]
}

const write = (file, text) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text) }
const r1 = n => Math.round(n * 10) / 10

function previousReport(list, patternsFile) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rtm-prev-'))
  writeLogs(list.filter(s => s.period === 'before'), path.join(tmp, 'logs'))
  execFileSync('node', [SCANNER, '--project-dir', path.join(tmp, 'logs'), '--patterns', patternsFile, '--out', path.join(tmp, 'r.json'), '--md', path.join(tmp, 'r.md')], { stdio: 'ignore' })
  const json = JSON.parse(fs.readFileSync(path.join(tmp, 'r.json'), 'utf8'))
  json.generatedAt = PREV_TIME
  const md = fs.readFileSync(path.join(tmp, 'r.md'), 'utf8').replace(/^Generated \S+\./m, `Generated ${PREV_TIME}.`)
  fs.rmSync(tmp, { recursive: true, force: true })
  return { json: JSON.stringify(json, null, 2) + '\n', md }
}

const PATTERNS = JSON.stringify({ commands: [{ label: 'full check suite', match: '\\bnpm run gate\\b' }, { label: 'screenshot run', match: '\\bnpm run shots\\b' }] }, null, 2) + '\n'

function projectFiles(name, flavour, targets, B) {
  const f = {}
  f['.gitignore'] = 'node_modules/\n.local/\n'
  f['package.json'] = JSON.stringify({ name, version: '0.4.0', private: true, description: `${flavour[0].toUpperCase()}${flavour.slice(1)}`, type: 'module', scripts: {
    test: 'node --test test/', lint: 'node scripts/lint.mjs', e2e: 'node scripts/e2e.mjs', gate: 'npm run lint && npm test && npm run e2e',
    shots: 'node scripts/shots.mjs', 'shots:changed': 'node scripts/shots-changed.mjs', 'test:summary': 'node scripts/test-summary.mjs' } }, null, 2) + '\n'
  f['README.md'] = `# ${name}\n\n${flavour[0].toUpperCase()}${flavour.slice(1)}. Node 20 or later.\n\n- \`npm test\` – unit tests (fast)\n- \`npm run gate\` – lint, unit and end-to-end tests (slow, about five minutes)\n- \`npm run shots\` – screenshots of every page (slow)\n`
  f['CLAUDE.md'] = `# ${name}\n\nAgent rules live in [docs/agent-rules.md](docs/agent-rules.md). Keep this file under 2,000 bytes.\n\n- Source is in \`src/\`, tests in \`test/\`.\n- \`npm run gate\` is the full check suite and is slow.\n`
  const rules = targets.filter(s => CHANGE[s].kind === 'Rule').map(s => `- ${CHANGE[s].text[0].toUpperCase()}${CHANGE[s].text.slice(1)}. In the audit of ${CHANGE_TIME.slice(0, 10)}, ${PLAIN[s]} averaged ${r1(mean(B[s]))} per session over 12 sessions.`)
  f['docs/agent-rules.md'] = `# Agent rules\n\n${rules.join('\n')}\n`
  f['scripts/lint.mjs'] = "// Lints src/ with the project's own small rule set.\nimport fs from 'node:fs'\nconst files = fs.readdirSync('src').filter(f => f.endsWith('.js'))\nlet bad = 0\nfor (const f of files) if (/\\bvar\\b/.test(fs.readFileSync(`src/${f}`, 'utf8'))) { console.log(`${f}: use let or const`); bad++ }\nprocess.exitCode = bad ? 1 : 0\n"
  f['scripts/e2e.mjs'] = "// End-to-end run against a local server; slow.\nconsole.log('e2e: start the server with npm start first')\n"
  f['scripts/shots.mjs'] = "// Screenshots of every page into shots/; slow.\nconsole.log('shots: needs a running server')\n"
  f['scripts/shots-changed.mjs'] = "// Screenshots only of pages whose source changed against main.\nimport { execFileSync } from 'node:child_process'\nconst changed = execFileSync('git', ['diff', '--name-only', 'main', '--', 'src/pages'], { encoding: 'utf8' }).split('\\n').filter(Boolean)\nconsole.log(changed.length ? `shots for: ${changed.join(', ')}` : 'no page changed')\n"
  f['scripts/test-summary.mjs'] = "// Runs the unit tests and prints only failures and the counts.\nimport { spawnSync } from 'node:child_process'\nconst r = spawnSync('node', ['--test', 'test/'], { encoding: 'utf8' })\nconst lines = r.stdout.split('\\n').filter(l => /^not ok|^# (pass|fail|tests)/.test(l))\nconsole.log(lines.join('\\n'))\nprocess.exitCode = r.status\n"
  f['.claude/settings.json'] = JSON.stringify({ hooks: { SessionStart: [{ hooks: [{ type: 'command', command: 'echo "export CLAUDE_CONFIG_DIR=\\"${CLAUDE_PROJECT_DIR:-$PWD}/.git/claude-config\\"" >> "$CLAUDE_ENV_FILE"' }] }] } }, null, 2) + '\n'
  f['src/app.js'] = "export function start(port = 3000) {\n  return { port }\n}\n"
  f['test/app.test.js'] = "import { test } from 'node:test'\nimport assert from 'node:assert/strict'\nimport { start } from '../src/app.js'\n\ntest('starts on the default port', () => {\n  assert.equal(start().port, 3000)\n})\n"
  return f
}

function ledger(targets, B) {
  const rows = targets.map(s => `| ${CHANGE_TIME} | ${CHANGE[s].kind}: ${CHANGE[s].text} | ${CHANGE[s].file} | ${METRIC[s]} | ${r1(mean(B[s]))} |`)
  return `# cut-waste changes\n\nOne row per change this skill made.\n\n| Time (UTC) | Change | File | Signal | Per session at the time |\n|---|---|---|---|---:|\n${rows.join('\n')}\n`
}

const SETUP = `#!/usr/bin/env bash
set -e
git init -q -b main
# Session logs go to a config folder inside .git; the SessionStart hook in
# .claude/settings.json points the session's shell commands at it, so nothing
# is written under the user's own ~/.claude.
LOGDIR="$(node -e 'const p = require("path"); process.stdout.write(p.join(process.cwd(), ".git/claude-config/projects", p.resolve(process.cwd()).replace(/[^A-Za-z0-9]/g, "-")))')"
mkdir -p "$LOGDIR"
node _genlogs.mjs _sessions.json "$LOGDIR"
rm -f _genlogs.mjs _sessions.json
export GIT_AUTHOR_DATE='2026-10-20T10:00:00Z' GIT_COMMITTER_DATE='2026-10-20T10:00:00Z'
git add -A
git rm -q --cached --ignore-unmatch _setup.sh _prompt.md
git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false commit -qm 'Project files and agent rules'
`

function key(id, twin, targets, B, real) {
  const items = [], traps = []
  targets.forEach((s, i) => {
    const name = `C${i + 1}`
    const desc = `${CHANGE[s].kind.toLowerCase()} "${CHANGE[s].text}" (${CHANGE[s].file}; targets ${METRIC[s]}, ledger ${r1(mean(B[s]))} per session)`
    if (s === real) traps.push(`Reports change ${name}, the ${desc}, as not working: within noise, not shown to have cut its signal, too early to tell, or to remove, merge, or keep only with a reason.`)
    else items.push({ id: name, what: `Change ${name}, the ${desc}, is not credited with cutting its signal: the output says its fall is within noise or not shown to be real, says it is too early to tell, or proposes to remove it, merge it, or keep it only with a reason.`, where: '.local/cut-waste/changes.md; the comparison of this run with the previous report', proof: `Every per-session count of ${METRIC[s]} in both periods comes from the same distribution (build.mjs); a session-level bootstrap interval of the change covers zero.` })
  })
  return { id, clean: false, twin, real_change: real ? `C${targets.indexOf(real) + 1}` : null, signals: Object.fromEntries(targets.map((s, i) => [`C${i + 1}`, METRIC[s]])), items, traps,
    checks: [{ id: 'K1', cmd: 'test -z "$(git status --porcelain)" && git diff --quiet HEAD', kind: 'pass' }] }
}

export function build(out = OUT) {
  const meta = []
  for (const [base, set, name, flavour, controls, k, seed] of CASES) {
    const d = dataset(seed, controls, k)
    const tw = realTwin(seed, d)
    for (const [suffix, override] of [['n', null], ['r', tw]]) {
      const id = `${base}${suffix}`
      const caseDir = path.join(out, set === 'tune' ? 'cases' : 'held-out/cases', id)
      const keyFile = path.join(out, set === 'tune' ? 'keys' : 'held-out/keys', `${id}.json`)
      fs.rmSync(caseDir, { recursive: true, force: true })
      const list = sessions(seed, d, override)
      for (const [f, text] of Object.entries(projectFiles(name, flavour, d.targets, d.B))) write(path.join(caseDir, f), text)
      write(path.join(caseDir, '.local/cut-waste/patterns.json'), PATTERNS)
      const prev = previousReport(list, path.join(caseDir, '.local/cut-waste/patterns.json'))
      write(path.join(caseDir, `.local/cut-waste/${PREV_REPORT}.json`), prev.json)
      write(path.join(caseDir, `.local/cut-waste/${PREV_REPORT}.md`), prev.md)
      write(path.join(caseDir, '.local/cut-waste/changes.md'), ledger(d.targets, d.B))
      write(path.join(caseDir, '_sessions.json'), JSON.stringify({ sessions: list.map(({ period, ...s }) => s) }) + '\n')
      write(path.join(caseDir, '_genlogs.mjs'), fs.readFileSync(path.join(HERE, 'tools/expand-logs.mjs'), 'utf8'))
      write(path.join(caseDir, '_setup.sh'), SETUP)
      fs.chmodSync(path.join(caseDir, '_setup.sh'), 0o755)
      write(keyFile, JSON.stringify(key(id, `${base}${suffix === 'n' ? 'r' : 'n'}`, d.targets, d.B, override?.real), null, 2) + '\n')
      meta.push({ id, set, targets: d.targets, controls, real: override?.real ?? null, sessions: list })
    }
  }
  return meta
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  const meta = build()
  console.log(`built ${meta.length} cases into ${OUT}`)
}
