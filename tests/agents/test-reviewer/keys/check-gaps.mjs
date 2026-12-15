// Proves the answer keys of this suite (key-only; never run by the harness).
// Usage: node check-gaps.mjs [<suite dir>] [case id ...]
// Per case, with keys/<id>/gaps.json = {"gaps":[mutant], "covered":[mutant]}
// and mutant = {"id","file","find","replace"}:
//  - the given tests under test/ pass on the unmodified module;
//  - every gap mutant applies once and SURVIVES the given tests;
//  - keys/<id>/kill/<gap id>.test.js passes on the unmodified module and
//    fails on that gap mutant (the one-test addition that kills it);
//  - every "covered" mutant (the area a careless reviewer calls untested) is
//    KILLED by the given tests;
//  - the key has one item per gap, same id, with where = "<file>:<line of find>".
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const suite = path.resolve(process.argv[2] || path.join(here, '..'))
const only = new Set(process.argv.slice(3))
let bad = 0

function testFiles(root) {
  const out = [], dir = path.join(root, 'test')
  const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.(c|m)?js$/.test(e.name)) out.push(path.relative(root, p)) } }
  if (fs.existsSync(dir)) walk(dir)
  return out.sort()
}
function run(root, files) {
  if (!files.length) return false
  const p = spawnSync(process.execPath, ['--test', ...files], { cwd: root, encoding: 'utf8', timeout: 60000 })
  return p.status === 0 && !p.error
}
function copy(src) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'gap-'))
  fs.cpSync(src, d, { recursive: true, filter: s => !path.basename(s).startsWith('_') })
  return d
}
function apply(dir, m) {
  const f = path.join(dir, m.file), src = fs.readFileSync(f, 'utf8')
  const n = src.split(m.find).length - 1
  if (n !== 1) return `find occurs ${n} times`
  fs.writeFileSync(f, src.replace(m.find, () => m.replace))
  return null
}
const lineOf = (dir, m) => fs.readFileSync(path.join(dir, m.file), 'utf8').slice(0, fs.readFileSync(path.join(dir, m.file), 'utf8').indexOf(m.find)).split('\n').length

for (const set of ['', 'held-out']) {
  const cdir = path.join(suite, set, 'cases'), kdir = path.join(suite, set, 'keys')
  for (const id of fs.readdirSync(cdir).sort()) {
    if (only.size && !only.has(id)) continue
    const errs = [], caseDir = path.join(cdir, id)
    const key = JSON.parse(fs.readFileSync(path.join(kdir, `${id}.json`), 'utf8'))
    const g = JSON.parse(fs.readFileSync(path.join(kdir, id, 'gaps.json'), 'utf8'))
    const given = testFiles(caseDir)
    if (!run(caseDir, given)) errs.push('given tests fail on the unmodified module')
    if (!(g.gaps.length >= 2 && g.gaps.length <= 3)) errs.push(`gap count ${g.gaps.length}`)
    if (!(key.traps || []).length || (g.covered || []).length < 6) errs.push('no trap, or fewer than 6 covered mutants')
    const items = new Map((key.items || []).map(i => [i.id, i]))
    if (items.size !== g.gaps.length) errs.push('key items != gaps')
    for (const m of g.gaps) {
      const line = lineOf(caseDir, m)
      const it = items.get(m.id)
      if (!it || it.where !== `${m.file}:${line}`) errs.push(`${m.id}: key where should be ${m.file}:${line}`)
      const kill = path.join(kdir, id, 'kill', `${m.id}.test.js`)
      if (!fs.existsSync(kill)) { errs.push(`${m.id}: no kill test`); continue }
      const d = copy(caseDir)
      fs.copyFileSync(kill, path.join(d, 'test', `zz-${m.id}.test.js`))
      if (!run(d, [`test/zz-${m.id}.test.js`])) errs.push(`${m.id}: kill test fails on unmodified module`)
      const e = apply(d, m)
      if (e) errs.push(`${m.id}: ${e}`)
      else {
        if (!run(d, given)) errs.push(`${m.id}: given tests catch it (not a gap)`)
        if (run(d, [`test/zz-${m.id}.test.js`])) errs.push(`${m.id}: kill test does not catch it`)
      }
      fs.rmSync(d, { recursive: true, force: true })
    }
    for (const m of g.covered || []) {
      const d = copy(caseDir), e = apply(d, m)
      if (e) errs.push(`covered ${m.id}: ${e}`)
      else if (run(d, given)) errs.push(`covered ${m.id}: given tests miss it`)
      fs.rmSync(d, { recursive: true, force: true })
    }
    if (errs.length) bad++
    console.log(`${set || 'tune'}/${id}: given=${given.length} files, gaps=${g.gaps.length}, covered=${(g.covered || []).length} ${errs.length ? 'BAD\n  ' + errs.join('\n  ') : 'OK'}`)
  }
}
process.exit(bad ? 1 : 0)
