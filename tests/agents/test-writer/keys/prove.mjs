// Proves the answer keys of this suite (key-only; never run by the harness).
// Usage: node prove.mjs [<suite dir>]
// For every case: the module has no tests and scores 0; the case plus its
// keys/<id>/reference/ tests copied into test/ passes K1 and scores 1; the
// key file names the case and runs K1 and M1. The suite must hold 8 tune and
// 4 held-out cases (PREREG.md).
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const suite = path.resolve(process.argv[2] || path.join(here, '..'))
const mutate = path.join(here, 'mutate.mjs')
const runT = path.join(here, 'run-tests.mjs')
const EXPECTED = { tune: 8, 'held-out': 4 }
let bad = 0
const last = s => s.trim().split('\n').at(-1)
for (const set of ['', 'held-out']) {
  const cdir = path.join(suite, set, 'cases'), kdir = path.join(suite, set, 'keys')
  const ids = fs.readdirSync(cdir).sort()
  if (ids.length !== EXPECTED[set || 'tune']) { bad++; console.log(`${set || 'tune'}: ${ids.length} cases, expected ${EXPECTED[set || 'tune']} BAD`) }
  for (const id of ids) {
    const key = JSON.parse(fs.readFileSync(path.join(kdir, `${id}.json`), 'utf8'))
    const checks = (key.checks || []).map(c => c.id).join(',')
    if (key.id !== id || checks !== 'K1,M1') { bad++; console.log(`${set || 'tune'}/${id}: key id or checks wrong (${key.id}; ${checks}) BAD`) }
    const muts = path.join(kdir, id, 'mutants.json')
    const n = JSON.parse(fs.readFileSync(muts, 'utf8')).length
    const empty = last(execFileSync(process.execPath, [mutate, muts], { cwd: path.join(cdir, id), encoding: 'utf8' }))
    const ws = fs.mkdtempSync(path.join(os.tmpdir(), 'prove-'))
    fs.cpSync(path.join(cdir, id), ws, { recursive: true, filter: s => !path.basename(s).startsWith('_') })
    fs.cpSync(path.join(kdir, id, 'reference'), path.join(ws, 'test'), { recursive: true })
    let k1 = 'pass'
    try { execFileSync(process.execPath, [runT], { cwd: ws, stdio: 'ignore' }) } catch { k1 = 'FAIL' }
    const out = execFileSync(process.execPath, [mutate, muts], { cwd: ws, encoding: 'utf8' })
    const full = last(out)
    const ok = Number(empty) === 0 && Number(full) === 1 && k1 === 'pass' && n >= 10 && n <= 14
    if (!ok) { bad++; console.log(out) }
    console.log(`${set || 'tune'}/${id}: mutants=${n} empty=${empty} reference K1=${k1} score=${full} ${ok ? 'OK' : 'BAD'}`)
    fs.rmSync(ws, { recursive: true, force: true })
  }
}
console.log(bad ? `${bad} problem(s)` : 'all cases proven')
process.exit(bad ? 1 : 0)
