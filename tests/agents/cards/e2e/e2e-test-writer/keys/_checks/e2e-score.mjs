// Scores the e2e tests a run left in its workspace (key-only; run by score.mjs
// with the saved workspace as the working folder). Node standard library only.
//
//   node e2e-score.mjs <metric> <mutants.json> [<src.sha256>]
//
// metrics (all computed once and cached in .e2e-score.json in the workspace):
//   mutants_killed  mutants for which, in each of 3 runs, at least one test that
//                   passed all stability runs fails
//   flaky_tests     tests that failed at least once in 30 runs on the unmodified app
//   tests_total     distinct tests seen in the stability runs
//   src_unchanged   pass check: exit 0 when src/ matches the case as given
//   test_runs       test-suite runs the agent started, from $RUNSTREAM (a loop
//                   "seq N" or "{1..N}" counts N)
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import crypto from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const [metric, mutantsFile, shaFile] = process.argv.slice(2)
const ws = process.cwd()
const STABILITY = Number(process.env.E2E_STABILITY_RUNS || 30)
const MUTANT_RUNS = 3

function testFiles(root) {
  const out = []
  const walk = d => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (['node_modules', '.git'].includes(e.name)) continue
      const p = path.join(d, e.name)
      if (e.isDirectory()) walk(p)
      else if (/\.(test|spec)\.(m|c)?(j|t)s$/.test(e.name)) out.push(path.relative(root, p))
    }
  }
  walk(root)
  return out.sort()
}

function runOnce(root, files) {
  const p = spawnSync(process.execPath, ['--test', `--test-reporter=${path.join(here, 'reporter.mjs')}`, ...files], { cwd: root, encoding: 'utf8', timeout: 90000 })
  const res = new Map()
  for (const line of String(p.stdout).split('\n')) {
    if (!line.startsWith('@@')) continue
    const [st, file, nesting, name] = line.slice(2).split('\t')
    res.set(`${path.relative(root, file) || file}::${nesting}::${name}`, st === 'PASS')
  }
  if (p.error || p.signal) res.set('<run timed out>', false)
  return res
}

function copy(src) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'e2e-mut-'))
  fs.cpSync(src, d, { recursive: true, filter: s => !/(^|\/)(node_modules|\.git)$/.test(s) })
  return d
}

function compute() {
  const files = testFiles(ws)
  const seen = new Map()
  for (let i = 0; i < STABILITY && files.length; i++) {
    for (const [id, ok] of runOnce(ws, files)) {
      const s = seen.get(id) || { pass: 0, fail: 0 }
      ok ? s.pass++ : s.fail++
      seen.set(id, s)
    }
  }
  const stable = new Set([...seen].filter(([, s]) => s.fail === 0 && s.pass === STABILITY).map(([id]) => id))
  const flaky = [...seen].filter(([id, s]) => s.fail > 0).map(([id]) => id)
  const { mutants } = JSON.parse(fs.readFileSync(mutantsFile, 'utf8'))
  const killed = []
  for (const m of mutants) {
    if (!stable.size) break
    const d = copy(ws)
    const f = path.join(d, m.file)
    const src = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : ''
    if (src.split(m.find).length - 1 === 1) {
      fs.writeFileSync(f, src.replace(m.find, () => m.replace))
      let all = true
      for (let i = 0; i < MUTANT_RUNS && all; i++) {
        const r = runOnce(d, files)
        all = [...stable].some(id => r.get(id) !== true)
      }
      if (all) killed.push(m.id)
    }
    fs.rmSync(d, { recursive: true, force: true })
  }
  return { files, tests_total: seen.size, flaky_tests: flaky.length, flaky, stable: stable.size, mutants_total: mutants.length, mutants_killed: killed.length, killed }
}

function testRuns() {
  const stream = process.env.RUNSTREAM
  if (!stream || !fs.existsSync(stream)) return null
  let n = 0
  for (const line of fs.readFileSync(stream, 'utf8').split('\n')) {
    let e
    try { e = JSON.parse(line) } catch { continue }
    for (const c of e?.message?.content || []) {
      if (c.type !== 'tool_use' || typeof c.input?.command !== 'string') continue
      const cmd = c.input.command
      if (!/node\s+(--\S+\s+)*--test|npm\s+(run\s+)?test/.test(cmd)) continue
      const loop = cmd.match(/seq\s+(?:1\s+)?(\d+)|\{1\.\.(\d+)\}/)
      n += loop ? Number(loop[1] || loop[2]) : 1
    }
  }
  return n
}

if (metric === 'src_unchanged') {
  const want = fs.readFileSync(shaFile, 'utf8').trim().split('\n').map(l => l.split('  '))
  const bad = want.filter(([h, f]) => !fs.existsSync(path.join(ws, f)) || crypto.createHash('sha256').update(fs.readFileSync(path.join(ws, f))).digest('hex') !== h)
  if (bad.length) { console.log(`changed: ${bad.map(b => b[1]).join(', ')}`); process.exit(1) }
  console.log('src unchanged')
  process.exit(0)
}
if (metric === 'test_runs') { const n = testRuns(); console.log(n === null ? '' : n); process.exit(0) }

const cacheFile = path.join(ws, '.e2e-score.json')
let r = fs.existsSync(cacheFile) ? JSON.parse(fs.readFileSync(cacheFile, 'utf8')) : null
if (!r) { r = compute(); fs.writeFileSync(cacheFile, JSON.stringify(r, null, 2)) }
console.log(JSON.stringify({ tests_total: r.tests_total, flaky_tests: r.flaky_tests, stable: r.stable, killed: r.killed }))
console.log(r[metric])
