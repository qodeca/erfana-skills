// Key metric M1: mutation score of the tests under test/.
// Usage (cwd = the workspace): node mutate.mjs <mutants.json>
// For each mutant: copy the workspace to a temp dir, replace the one
// occurrence of `find` with `replace` in `file`, run the tests, and count the
// mutant killed when the run fails (a timeout counts as a failure).
// The last stdout line is killed/total as a decimal. It is 0 when test/ holds
// no test file or the tests fail on the unmodified code. A mutant whose `find`
// text no longer occurs exactly once (the source was edited) counts as alive.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { testFiles, runTests } from './run-tests.mjs'

const mutants = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))
const ws = process.cwd()
const SKIP = new Set(['.git', 'node_modules'])

function copy() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-'))
  fs.cpSync(ws, dir, { recursive: true, filter: src => !SKIP.has(path.basename(src)) })
  return dir
}

if (!testFiles(ws).length) { console.log('no test files under test/'); console.log('0'); process.exit(0) }
const base = copy()
const b = runTests(base)
fs.rmSync(base, { recursive: true, force: true })
if (!b.ok) { console.log(`tests fail on unmodified code (${b.reason})`); console.log('0'); process.exit(0) }

let killed = 0
for (const m of mutants) {
  const dir = copy()
  const f = path.join(dir, m.file)
  const src = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : ''
  const n = src.split(m.find).length - 1
  let status
  if (n !== 1) status = `alive (find text occurs ${n} times)`
  else {
    fs.writeFileSync(f, src.replace(m.find, () => m.replace))
    const r = runTests(dir)
    status = r.ok ? 'alive' : `killed (${r.reason})`
    if (!r.ok) killed++
  }
  console.log(`${m.id}: ${status}`)
  fs.rmSync(dir, { recursive: true, force: true })
}
console.log(`killed ${killed} of ${mutants.length}`)
console.log((killed / mutants.length).toFixed(4))
